import { createPrivateKey, generateKeyPairSync, randomUUID, sign } from 'node:crypto';
import { UsageError } from './args';
import { readPending, savePrivate, type PendingLogin } from './device-pending';
import { credentialsDir, type CredentialsLocation } from './credentials';
import { checkUrl, DEFAULT_BASE_URL } from './providers/api';
import { printJson } from './core/util';
import { msg } from './i18n';
import { agentLabel } from './install/agents';
import { PROFILE_NAME, profileNameHint } from './profile';
import type { Runtime } from './runtime';

export interface DeviceGrant {
  baseUrl: string;
  deviceCode: string;
  publicKey: string;
  privateKey: string;
}
const profileName = (env: Runtime['env']): string => {
  const configured = env.POPOST_AGENT_PROFILE?.trim();
  if (configured && !PROFILE_NAME.test(configured)) throw new UsageError(profileNameHint());
  return (
    configured ||
    (env.CLAUDECODE || env.CLAUDE_CODE_ENTRYPOINT
      ? 'claude-code'
      : env.CODEX_THREAD_ID || env.CODEX_CI
        ? 'codex'
        : 'terminal')
  );
};
export const deviceLocation = (rt: CredentialsLocation) => {
  const root = credentialsDir(rt);
  return root
    ? rt.path.join(
        root,
        'connections',
        encodeURIComponent(rt.env.POPOST_DISTRIBUTION_SITE || 'default'),
        profileName(rt.env) + '.json',
      )
    : undefined;
};
export const parseDeviceGrant = (value: string): DeviceGrant => {
  const data = JSON.parse(value) as DeviceGrant;
  if (
    !data ||
    ![data.baseUrl, data.privateKey, data.publicKey, data.deviceCode].every(
      (x) => typeof x === 'string' && x.length > 0,
    )
  )
    throw new Error('Invalid connection file');
  return data;
};
export class DeviceRequestError extends UsageError {
  constructor(message: string, readonly retryable: boolean) { super(message); }
}

export const deviceApi = async <T>(
  fetcher: Runtime['fetch'],
  baseUrl: string,
  route: string,
  payload: unknown,
): Promise<T> => {
  const origin = new URL(checkUrl(baseUrl, 'base URL')).origin;
  const result = await fetcher(origin + '/api/device/' + route, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(15000),
    redirect: 'error',
  });
  if (result.status === 401 || result.status === 403)
    throw new DeviceRequestError(msg('Account connection is unavailable. Run popost auth login to reconnect.', '账号连接不可用。请运行 popost auth login 重新连接。'), false);
  if (!result.ok)
    throw new DeviceRequestError(msg(`Could not reach the account service (${result.status}). Please try again.`, `无法连接账号服务（${result.status}）。请重试。`), result.status === 429 || result.status >= 500);
  const envelope = (await result.json()) as { success: boolean; data: T };
  if (!envelope.success) throw new UsageError(msg('The account service could not complete this request.', '账号服务无法完成这次请求。'));
  return envelope.data;
};

export const deviceTokenProvider = (grant: DeviceGrant, fetcher: Runtime['fetch']) => {
  let cached: { token: string; until: number } | undefined;
  let pending: Promise<string> | undefined;
  const renew = async () => {
    const nonce = randomUUID();
    const time = Math.floor(Date.now() / 1000);
    const message = ['device-access-v1', grant.deviceCode, grant.publicKey, time, nonce].join('\n');
    const key = createPrivateKey({ key: Buffer.from(grant.privateKey, 'base64url'), format: 'der', type: 'pkcs8' });
    const signature = sign(null, Buffer.from(message), key).toString('base64url');
    const result = await deviceApi<{ accessToken: string; expiresIn: number }>(fetcher, grant.baseUrl, 'access', {
      deviceCode: grant.deviceCode,
      publicKey: grant.publicKey,
      nonce,
      time,
      signature,
    });
    if (!/^pat_device_[A-Za-z0-9_-]{43}$/.test(result.accessToken))
      throw new UsageError(msg('Unexpected connection response.', '连接返回了意料之外的结果。'));
    cached = { token: result.accessToken, until: Date.now() + (result.expiresIn - 30) * 1000 };
    return result.accessToken;
  };
  return async (baseUrl: string) => {
    if (baseUrl.replace(/\/+$/, '') !== grant.baseUrl)
      throw new UsageError(msg('This connection belongs to another site. Check the selected API address.', '这个连接属于另一个站点。请检查所选的 API 地址。'));
    if (cached && cached.until > Date.now()) return cached.token;
    pending ??= renew().finally(() => {
      pending = undefined;
    });
    return pending;
  };
};
const codeExpired = (): string => msg('Code expired. Run popost auth login again.', '验证码已过期。请重新运行 popost auth login。');

/** Where one device connection is requested and kept: the site, the grant's file and the pending request beside it. */
export interface DeviceTarget {
  readonly baseUrl: string;
  /** The site's origin, e.g. `https://popost.ai`. */
  readonly origin: string;
  readonly profile: string;
  /** The saved grant; `<file>.pending` is the request waiting for the user's approval. */
  readonly file: string;
  readonly pendingFile: string;
}

export type DevicePoll = 'approved' | 'pending' | 'denied' | 'expired';

/** A failure of the account service that may pass (a dropped connection, a timeout, 429, 5xx): ask again. */
export const isTransientDeviceError = (error: unknown): boolean =>
  error instanceof DeviceRequestError ? error.retryable : error instanceof TypeError || (error instanceof Error && ['TimeoutError', 'AbortError'].includes(error.name));

/**
 * Whether and where this runtime can connect an account in the browser. Refuses a host without persistent user storage and
 * an explicit `POPOST_API_KEY` (it selects the account); nothing is sent.
 */
export const deviceTarget = (rt: Runtime, requestedBase?: string): DeviceTarget => {
  const file = deviceLocation(rt);
  if (!file)
    throw new UsageError(
      msg(
        'Browser sign-in needs persistent user storage. Use your host secret settings for this environment.',
        '浏览器登录需要可持久保存的用户存储。当前环境请使用宿主的密钥设置。',
      ),
    );
  if (rt.explicitApiKey)
    throw new UsageError(
      msg(
        'POPOST_API_KEY is set and selects the account. Unset it before connecting another account.',
        '已设置 POPOST_API_KEY，账号由它决定。要连接其他账号，请先取消这个环境变量。',
      ),
    );
  const baseUrl = (requestedBase || rt.env.POPOST_BASE_URL || DEFAULT_BASE_URL).replace(/\/+$/, '');
  const site = new URL(checkUrl(baseUrl, '--base-url'));
  if (site.username || site.password || site.search || site.hash || site.pathname !== '/api/open/v1')
    throw new UsageError(msg('Use the full site API address ending in /api/open/v1.', '请使用以 /api/open/v1 结尾的完整站点 API 地址。'));
  return { baseUrl, origin: site.origin, profile: profileName(rt.env), file, pendingFile: file + '.pending' };
};

/** The request saved by an earlier `auth login --no-wait` or editor button, or `null`; one for another site is refused. */
export const readDevicePending = async (rt: Runtime, target: DeviceTarget): Promise<PendingLogin | null> => {
  const previous = await readPending(rt, target.pendingFile);
  if (previous && previous.baseUrl !== target.baseUrl)
    throw new UsageError(msg('A browser connection is pending for another site. Resume it with the same --base-url, or run auth clear first.', '另一个站点有待完成的浏览器连接。请用相同的 --base-url 续接，或先运行 auth clear。'));
  return previous;
};

/** Resume `previous` while its code is valid; otherwise ask the site for a new code and save the request before anything shows it. */
export const startDevice = async (rt: Runtime, target: DeviceTarget, previous: PendingLogin | null): Promise<PendingLogin> => {
  if (previous && previous.expiresAt > Date.now()) return previous;
  const pair = generateKeyPairSync('ed25519');
  const publicKey = pair.publicKey.export({ format: 'jwk' }).x!;
  const agent = target.profile === 'terminal' ? 'CLI' : agentLabel(target.profile);
  const label = [agent, rt.deviceName].filter(Boolean).join(' · ').slice(0, 80);
  const start = await deviceApi<{ userCode: string; deviceCode: string; expiresIn: number; interval: number }>(rt.fetch, target.baseUrl, 'start', { label, publicKey });
  const pending: PendingLogin = {
    baseUrl: target.baseUrl, publicKey, deviceCode: start.deviceCode, userCode: start.userCode,
    privateKey: pair.privateKey.export({ format: 'der', type: 'pkcs8' }).toString('base64url'),
    expiresAt: Date.now() + Math.min(600, start.expiresIn) * 1000,
    interval: Math.max(1, start.interval),
  };
  // Persist before printing the code or opening a browser: an Agent tool may stop at either point.
  await savePrivate(rt, target.pendingFile, pending);
  return pending;
};

/** Ask the site once what became of the request. A declined or expired request is forgotten. */
export const pollDevice = async (rt: Runtime, target: DeviceTarget, pending: PendingLogin): Promise<DevicePoll> => {
  const result = await deviceApi<{ status: string }>(rt.fetch, target.baseUrl, 'poll', { userCode: pending.userCode, deviceCode: pending.deviceCode });
  if (result.status === 'approved' || result.status === 'pending') return result.status;
  await rt.fs.rm(target.pendingFile);
  return result.status === 'denied' ? 'denied' : 'expired';
};

/**
 * The approved request becomes the saved connection: its first access token is fetched and checked against `GET /me`, then
 * the grant is written and the pending request removed. Throws a non-retryable `DeviceRequestError` while the request is
 * not approved. Neither the grant nor a token is returned or printed.
 */
export const finishDevice = async (rt: Runtime, target: DeviceTarget, pending: PendingLogin): Promise<{ account: string }> => {
  const { baseUrl, deviceCode, publicKey, privateKey } = pending;
  const grant: DeviceGrant = { baseUrl, deviceCode, publicKey, privateKey };
  const token = await deviceTokenProvider(grant, rt.fetch)(baseUrl);
  const { PopostClient } = await import('./providers/api');
  const account = (await new PopostClient(rt, { baseUrl, bearer: token }).request('GET', '/me')) as {
    user: { name: string };
  };
  await savePrivate(rt, target.file, grant);
  await rt.fs.rm(target.pendingFile);
  return { account: account.user.name };
};

/** The approval page of the site; with a code, the page opens on that request (the user still has to approve it). */
export const deviceVerificationUrl = (target: DeviceTarget, userCode?: string): string =>
  target.origin + '/workspace/device' + (userCode ? '?code=' + encodeURIComponent(userCode) : '');

export const login = async (rt: Runtime, requestedBase?: string, noOpen = false, noWait = false): Promise<number> => {
  const target = deviceTarget(rt, requestedBase);
  const { pendingFile, profile } = target;
  const previous = await readDevicePending(rt, target);
  const finish = async (pending: PendingLogin): Promise<number> => {
    const { account } = await finishDevice(rt, target, pending);
    printJson(rt, { ok: true, action: 'login', profile, account, manage: target.origin + '/account/api-keys' }, true);
    return 0;
  };
  // Browser approval now creates a durable grant. Recover it even after the device code expires.
  if (previous) {
    try { return await finish(previous); }
    catch (error) {
      if (!(error instanceof DeviceRequestError) || error.retryable)
        throw new UsageError(msg('The saved browser authorization could not be checked. Run the same auth login --no-wait command to resume; no new code is needed yet.', '暂时无法检查已保存的浏览器授权。请再次运行同一条 auth login --no-wait 命令续接；暂不需要新验证码。'));
    }
  }
  let pending = await startDevice(rt, target, previous);
  const verificationUrl = deviceVerificationUrl(target);
  if (!noOpen && !pending.browserOpened) {
    const opened = await rt.openExternal?.(verificationUrl).catch(() => false);
    pending = { ...pending, browserOpened: opened === true };
    await savePrivate(rt, pendingFile, pending);
  }
  printJson(rt, {
    status: 'waiting', verificationUrl, userCode: pending.userCode,
    browser: { target: 'system', opened: Boolean(pending.browserOpened), automatic: !noOpen },
    expiresIn: Math.max(0, Math.ceil((pending.expiresAt - Date.now()) / 1000)),
    next: msg('Continue in your desktop browser, enter this code and approve. If no browser opened, copy the verification URL into Chrome, Safari, Edge or Firefox outside the Agent. Do not open it in the Agent sidebar or use browser automation for sign-in. Signed-in users see the code form; otherwise sign in first. After approval rerun the same auth login --no-wait command to resume this request.', '请在独立桌面浏览器中输入验证码并允许连接。如果浏览器未打开，请把验证地址复制到 Agent 外的 Chrome、Safari、Edge 或 Firefox；不要在 Agent 侧边栏或浏览器自动化工具中打开。已登录会进入授权码页面，未登录请先登录。批准后再次运行同一条 auth login --no-wait 命令续接本次请求。'),
  }, true);
  while (Date.now() < pending.expiresAt) {
    if (!noWait) await (rt.sleep ?? ((ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms))))(pending.interval * 1000);
    try {
      const status = await pollDevice(rt, target, pending);
      if (status === 'approved') return await finish(pending);
      if (status !== 'pending') throw new UsageError(status === 'denied' ? msg('Connection declined.', '连接已被拒绝。') : codeExpired());
      if (noWait) return 0;
    } catch (error) {
      const transient = isTransientDeviceError(error);
      if (transient && !noWait) continue;
      if (transient) throw new UsageError(msg('Account service temporarily unavailable. Run the same auth login --no-wait command to resume; the request is saved.', '账号服务暂时不可用。请再次运行同一条 auth login --no-wait 命令续接；请求已保存。'));
      throw error;
    }
  }
  throw new UsageError(msg('Browser approval is still recoverable. Run the same auth login --no-wait command to check it before requesting another code.', '浏览器授权请求已保存。请再次运行同一条 auth login --no-wait 命令检查并续接，再决定是否需要新验证码。'));
};
