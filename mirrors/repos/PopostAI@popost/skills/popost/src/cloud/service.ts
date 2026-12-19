/**
 * The cloud-sync state of one running editor service. It owns what a request cannot: the account connection that was
 * started from the editor and is waiting for the user's approval, the phase the editor button shows, and the debounced,
 * serialized pushes after local saves.
 *
 * - keyed (an account is connected: a popost key or a device connection): saves are synced in the background, 3 s after
 *   the last save, and once at start.
 * - paused (connected, but the account's cloud-sync switch on popost.ai is off): nothing is sent; the button links to the
 *   page where the user turns it on. The switch is read from `GET /me`, at most every 30 s.
 * - anonymous (no account): nothing is sent. The button starts the same device authorization as `popost auth login`
 *   (`device-login.ts`): the user approves the code on popost.ai, the service polls for it, saves the grant where the CLI
 *   keeps it, and is keyed from then on. Approving turns the account's switch on.
 * - off (`--cloud off`): no button, no routes that do anything.
 *
 * Nothing here ever fails or delays a local save. Neither the grant nor a token is ever returned, printed or logged.
 */
import { Project } from '../core/project';
import { errorText } from '../core/util';
import type { DeckSession } from '../deck/types';
import { canvasRevision } from '../editor/canvas-state';
import { PopostClient } from '../providers/api';
import { PopostApiError } from '../providers/errors';
import { msg } from '../i18n';
import type { Runtime } from '../runtime';
import { UsageError } from '../args';
import {
  deviceTarget,
  deviceVerificationUrl,
  finishDevice,
  isTransientDeviceError,
  pollDevice,
  readDevicePending,
  startDevice,
  DeviceRequestError,
  type DeviceTarget,
} from '../device-login';
import type { PendingLogin } from '../device-pending';
import { CLOUD_SYNC_OFF, cloudSyncOffText, manageUrlOf, readAccount } from './account';
import { openInSystemBrowser } from './entitlement';
import { CloudError } from './errors';
import { pushProject } from './push';
import type { CloudRecord } from './state';
import { isSynced, readCloudRecord } from './state';

export type CloudMode = 'keyed' | 'paused' | 'anonymous' | 'off';
export type CloudPhase = 'idle' | 'waiting' | 'uploading' | 'saved' | 'failed' | 'conflict';
export type CloudLang = 'en' | 'zh';

export interface CloudStatus {
  readonly ok: boolean;
  readonly mode: CloudMode;
  readonly state: CloudPhase;
  readonly dirty: boolean;
  readonly deckId?: string;
  readonly webUrl?: string;
  readonly syncedAt?: string;
  /** Keyed and paused: the page on popost.ai where the account's cloud-sync switch is. */
  readonly manageUrl?: string;
  /** Waiting: the account connection the user has to approve on popost.ai. Never a credential. */
  readonly connect?: CloudConnect;
  /** This process can open the approval page in the system browser (`start` with `open`). */
  readonly canOpenExternal?: boolean;
  readonly error?: { readonly code: string; readonly message: string };
}

export interface CloudConnect {
  /** The approval page with the code filled in. */
  readonly authorizeUrl: string;
  /** The code the page shows, for the user to compare. */
  readonly userCode: string;
  readonly expiresAt: string;
}

/** What `start` answers: the connection to approve, or that an approval given earlier was found and the account is connected. */
export type CloudStart = ({ readonly connected: false; /** Asked to open the approval page: whether the system browser was launched. */ readonly opened?: boolean } & CloudConnect) | { readonly connected: true };

export interface CloudProjectAdapter {
  info(): Promise<{ projectId: string; title: string; pages: number }>;
  record(): Promise<CloudRecord | null>;
  revision(): Promise<string>;
  push(client: PopostClient, force: boolean, lang: CloudLang): Promise<void>;
}
export interface CloudOptions {
  readonly project?: CloudProjectAdapter;
  /** `--cloud off` passes false. */
  readonly enabled?: boolean;
  /** Allow browser login only, even when the CLI has a key. */
  readonly loginOnly?: boolean;
  readonly session?: DeckSession;
  /** Quiet time after the last local save before a keyed push. */
  readonly debounceMs?: number;
}

export const AUTO_PUSH_DELAY_MS = 3000;
/** How long an answer of `GET /me` about the account's switch is trusted. */
export const SWITCH_TTL_MS = 30_000;
/** A status poll waits this long for the switch; a slower answer is used by the next poll. */
const SWITCH_WAIT_MS = 400;
const LOGIN_REQUIRED = 'LOGIN_REQUIRED';
const loginRequired = () => ({
  code: LOGIN_REQUIRED,
  message: msg('connect your popost.ai account to save this project to the cloud', '请先连接 popost.ai 账号，才能把这个工程保存到云端'),
});
const connectDenied = () => ({ code: 'CONNECT_DENIED', message: msg('The connection was declined on popost.ai.', '连接已在 popost.ai 被拒绝。') });
const connectExpired = () => ({ code: 'CONNECT_EXPIRED', message: msg('The code expired before it was approved. Start again.', '验证码在批准前已过期，请重新开始。') });

/** One account connection waiting for approval: only the loop holding the current one may change the service. */
interface Connecting {
  readonly target: DeviceTarget;
  readonly pending: PendingLogin;
}

/** The mode a runtime is in: keyed when a popost key is configured, anonymous otherwise, off when disabled or unusable. */
export const resolveCloudMode = (rt: Runtime, enabled = true, loginOnly = false): CloudMode => {
  if (!enabled) return 'off';
  try {
    return new PopostClient(rt).hasKey() && !loginOnly ? 'keyed' : 'anonymous';
  } catch {
    return 'off'; // an unusable POPOST_BASE_URL: nothing could be sent anyway
  }
};

const failureOf = (error: unknown): { code: string; message: string } => {
  if (error instanceof PopostApiError) return { code: error.code ?? 'ERROR', message: error.message };
  if (error instanceof CloudError) return { code: error.code, message: error.message };
  const named = (error as { code?: unknown } | null)?.code;
  return { code: typeof named === 'string' ? named : error instanceof Error ? error.name : 'ERROR', message: errorText(error) };
};

export class CloudService {
  /** The project last served; read lazily, the state that owns `rootOf` is still being built when this is constructed. */
  private known: string | undefined;
  private phase: CloudPhase = 'idle';
  private error: { code: string; message: string } | undefined;
  private connecting: Connecting | undefined;
  /** An account was connected from this service: `--cloud login` no longer holds the service in anonymous mode. */
  private connectedHere = false;
  private tail: Promise<unknown> = Promise.resolve();
  private timer: ReturnType<typeof setTimeout> | undefined;
  private lastMode?: CloudMode;
  private get runtime(): Runtime {
    return this.rt.refreshAccount ? { ...this.rt, ...this.rt.refreshAccount() } : this.rt;
  }
  private lang: CloudLang = 'en';
  /** The account's cloud-sync switch as last read; on until the platform says otherwise. */
  private switchOn = true;
  private switchAt: number | undefined;
  private switchScope: string | undefined;
  private switchRead: Promise<void> | undefined;

  constructor(
    private readonly rt: Runtime,
    private readonly rootOf: () => string,
    private readonly options: CloudOptions = {},
  ) {}

  private get root(): string {
    return this.known ?? this.rootOf();
  }

  /** The mode by the credential alone: the account's switch is not looked at. */
  private credentialMode(): CloudMode {
    return resolveCloudMode(this.runtime, this.options.enabled !== false, this.options.loginOnly && !this.connectedHere);
  }

  /** Synchronous: `paused` comes from the switch as last read (`refreshSwitch` reads it). */
  mode = (): CloudMode => {
    const mode = this.credentialMode();
    return mode === 'keyed' && !this.switchOn ? 'paused' : mode;
  };

  private pausedError(): { code: string; message: string } {
    return { code: CLOUD_SYNC_OFF, message: `${cloudSyncOffText(manageUrlOf(new PopostClient(this.runtime)))} [${CLOUD_SYNC_OFF}]` };
  }

  /**
   * Read the account's switch when the last answer is older than 30 s or belongs to another credential. A failure keeps
   * the last known value (on, when there is none) and is not asked again before the 30 s are over.
   */
  private refreshSwitch(): Promise<void> {
    if (this.credentialMode() !== 'keyed') return Promise.resolve();
    const runtime = this.runtime;
    const scope = runtime.credentialScope ?? runtime.env.POPOST_API_KEY ?? '';
    if (scope !== this.switchScope) {
      this.switchScope = scope;
      this.switchOn = true;
      this.switchAt = undefined;
      this.switchRead = undefined;
    }
    if (this.switchRead) return this.switchRead;
    if (this.switchAt !== undefined && this.now() - this.switchAt < SWITCH_TTL_MS) return Promise.resolve();
    const read = readAccount(new PopostClient(runtime))
      .then((account) => {
        if (this.switchScope === scope) this.switchOn = account.cloudSync;
      })
      .catch(() => undefined)
      .finally(() => {
        if (this.switchScope !== scope) return;
        this.switchAt = this.now();
        if (this.switchRead === read) this.switchRead = undefined;
      });
    this.switchRead = read;
    return read;
  }

  /** For a status poll: the switch when it answers quickly, the last known value otherwise (the read goes on). */
  private async switchSoon(): Promise<void> {
    const read = this.refreshSwitch();
    if (!this.switchRead) return read;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const late = new Promise<void>((resolve) => {
      timer = setTimeout(resolve, SWITCH_WAIT_MS);
      timer.unref?.();
    });
    await Promise.race([read, late]);
    clearTimeout(timer);
  }

  /** The platform refused a sync because the switch is off: the cache learns it without another request. */
  private switchRefused(): void {
    this.switchOn = false;
    this.switchAt = this.now();
  }

  /** A different project is being served (`import-project`): nothing of the old one carries over. */
  private sync(): void {
    const root = this.rootOf();
    const before = this.known;
    this.known = root;
    if (before === undefined || root === before) return;
    // The account connection belongs to the user, not to a project: a wait for its approval goes on.
    this.phase = this.connecting ? 'waiting' : 'idle';
    this.error = undefined;
    clearTimeout(this.timer);
  }

  private now = (): number => this.rt.now().getTime();

  // ---------- status ----------
  async status(): Promise<CloudStatus> {
    this.sync();
    await this.switchSoon();
    const mode = this.mode();
    const connected = this.lastMode === 'anonymous' && mode === 'keyed';
    const resumed = this.lastMode === 'paused' && mode === 'keyed';
    this.lastMode = mode;
    if (connected) {
      // Connected elsewhere (`popost auth login`, another editor waiting on the same request): this wait is over.
      this.connecting = undefined;
      if (this.phase === 'waiting' || this.phase === 'failed') {
        this.phase = 'idle';
        this.error = undefined;
      }
    }
    if (connected || resumed) queueMicrotask(() => this.autoStart());
    const linked = mode === 'keyed' || mode === 'paused';
    if (this.phase === 'waiting' && !this.connecting) this.phase = 'idle';
    const project = this.options.project ? undefined : await Project.load(this.rt, this.root);
    const record = this.options.project ? await this.options.project.record() : await readCloudRecord(project!);
    const synced = mode !== 'off' && isSynced(record) && (linked || !record.accountScope);
    const dirty = !synced || !record.fingerprint || record.fingerprint !== (this.options.project ? await this.options.project.revision() : await canvasRevision(project!));
    let state = this.phase;
    if (state === 'idle' || state === 'saved') state = synced && !dirty ? 'saved' : 'idle';
    // Paused: nothing is in progress and nothing is promised; an upload still running when the switch went off shows itself.
    if (mode === 'paused' && state !== 'uploading') state = 'idle';
    return {
      ok: true,
      mode,
      state,
      dirty,
      ...(synced ? { deckId: record.deckId, webUrl: record.webUrl, ...(record.syncedAt ? { syncedAt: record.syncedAt } : {}) } : {}),
      ...(linked ? { manageUrl: manageUrlOf(new PopostClient(this.runtime)) } : {}),
      ...(this.rt.openExternal ? { canOpenExternal: true } : {}),
      ...(state === 'waiting' && this.connecting ? { connect: this.connectOf(this.connecting) } : {}),
      ...(state === 'failed' || state === 'conflict' ? { error: this.error } : {}),
    };
  }

  // ---------- connecting the account ----------
  private connectOf({ target, pending }: Connecting): CloudConnect {
    return { authorizeUrl: deviceVerificationUrl(target, pending.userCode), userCode: pending.userCode, expiresAt: new Date(pending.expiresAt).toISOString() };
  }

  private pause(ms: number): Promise<void> {
    if (this.rt.sleep) return this.rt.sleep(ms);
    return new Promise((resolve) => setTimeout(resolve, ms).unref?.());
  }

  /** The account is connected: the service is keyed from here on, and the project is synced once. */
  private connected(lang: CloudLang): void {
    this.connecting = undefined;
    this.connectedHere = true;
    this.lang = lang;
    this.phase = 'idle';
    this.error = undefined;
    this.lastMode = this.mode();
    this.autoStart();
  }

  /**
   * Anonymous mode: start the device authorization of `popost auth login`, or resume the request that command or another
   * editor left in the same `.pending` file, and poll for the user's approval in the background. Returns the approval page
   * and the code; when an earlier request turns out to be approved already, the account is connected at once. Refused
   * (`CONNECT_UNAVAILABLE`) where no connection can be kept: a host without persistent user storage, or an explicit
   * `POPOST_API_KEY`, which selects the account. With `open`, this process opens the approval page in the system browser
   * (as `popost auth login` does), so an editor shown in an agent's side panel does not open it there; `opened` says whether
   * a browser was launched.
   */
  async start(lang: CloudLang, open = false): Promise<CloudStart> {
    this.sync();
    const rt = this.runtime;
    let target: DeviceTarget;
    let previous: PendingLogin | null;
    try {
      target = deviceTarget(rt);
      previous = await readDevicePending(rt, target);
    } catch (error) {
      if (error instanceof UsageError) throw new CloudError('CONNECT_UNAVAILABLE', error.message);
      throw error;
    }
    if (previous) {
      // An approval outlives its code: the grant of a request approved earlier is recovered instead of asking again.
      try {
        await finishDevice(rt, target, previous);
        this.connected(lang);
        return { connected: true };
      } catch (error) {
        const refused = error instanceof DeviceRequestError && !error.retryable;
        if (!refused && previous.expiresAt <= Date.now())
          throw new CloudError('NETWORK', msg('The saved browser authorization could not be checked. Try again in a moment.', '暂时无法检查已保存的浏览器授权，请稍后重试。'));
      }
    }
    const connecting: Connecting = { target, pending: await startDevice(rt, target, previous) };
    this.connecting = connecting;
    this.lang = lang;
    this.phase = 'waiting';
    this.error = undefined;
    void this.awaitApproval(connecting, lang);
    const connect = this.connectOf(connecting);
    return { connected: false, ...connect, ...(open ? { opened: await openInSystemBrowser(this.rt, connect.authorizeUrl) } : {}) };
  }

  /** Poll at the site's interval until the request is approved, declined or expired, or another request replaced it. */
  private async awaitApproval(connecting: Connecting, lang: CloudLang): Promise<void> {
    const { target, pending } = connecting;
    const mine = (): boolean => this.connecting === connecting;
    // Another editor waiting on the same request, or `popost auth login`, may connect the account first: then this wait
    // is over as well, and whatever the site says about the used-up request is not a failure.
    const elsewhere = (): boolean => {
      if (this.credentialMode() === 'anonymous') return false;
      if (mine()) this.connected(lang);
      return true;
    };
    const end = (error: { code: string; message: string }): void => {
      if (!mine() || elsewhere()) return;
      this.connecting = undefined;
      this.phase = 'failed';
      this.error = error;
    };
    while (mine() && !elsewhere()) {
      if (Date.now() >= pending.expiresAt) return end(connectExpired());
      await this.pause(pending.interval * 1000);
      if (!mine() || elsewhere()) return;
      try {
        const status = await pollDevice(this.runtime, target, pending);
        if (status === 'denied') return end(connectDenied());
        if (status === 'expired') return end(connectExpired());
        if (status !== 'approved') continue;
        await finishDevice(this.runtime, target, pending);
        if (mine()) this.connected(lang);
        return;
      } catch (error) {
        if (isTransientDeviceError(error)) continue;
        return end(failureOf(error));
      }
    }
  }

  // ---------- pushing ----------
  private enqueue<T>(fn: () => Promise<T>): Promise<T> {
    const result = this.tail.then(fn, fn);
    this.tail = result.catch(() => undefined);
    return result;
  }

  private clientFor(mode: CloudMode): PopostClient | null {
    return mode === 'keyed' ? new PopostClient(this.runtime) : null;
  }

  private async runPush(force: boolean): Promise<void> {
    const mode = this.mode();
    if (mode === 'paused') {
      this.phase = 'idle';
      this.error = undefined;
      return;
    }
    const client = this.clientFor(mode);
    if (!client) {
      this.phase = 'failed';
      this.error = loginRequired();
      return;
    }
    this.phase = 'uploading';
    this.error = undefined;
    try {
      if (this.options.project) await this.options.project.push(client, force, this.lang);
      else await pushProject(this.runtime, { dir: this.root, client, force, locale: this.lang, session: this.options.session });
      this.phase = 'saved';
    } catch (error) {
      const failure = failureOf(error);
      if (failure.code === CLOUD_SYNC_OFF && mode === 'keyed') {
        // The user turned the switch off on popost.ai since it was last read: this is the paused mode, not a failure.
        this.switchRefused();
        this.phase = 'idle';
        this.error = undefined;
        return;
      }
      this.phase = failure.code === 'DECK_CONFLICT' ? 'conflict' : 'failed';
      this.error = failure;
    }
  }

  /**
   * Push now and wait for the outcome. Paused answers `ok: false` with `CLOUD_SYNC_OFF` and sends nothing. Anonymous mode
   * answers `LOGIN_REQUIRED`: the account must be connected first (`start`).
   */
  async push(options: { force?: boolean; lang?: CloudLang }): Promise<CloudStatus> {
    this.sync();
    if (options.lang) this.lang = options.lang;
    await this.refreshSwitch();
    if (this.mode() === 'paused') return { ...(await this.status()), ok: false, error: this.pausedError() };
    if (this.mode() === 'anonymous') return { ...(await this.status()), ok: false, error: loginRequired() };
    clearTimeout(this.timer);
    this.phase = 'uploading';
    await this.enqueue(() => this.runPush(options.force === true));
    const status = await this.status();
    return status.mode === 'paused' ? { ...status, ok: false, error: this.pausedError() } : status;
  }

  /**
   * For a command that has just finished the project's output: wait for the account's switch, then sync unless the web
   * copy already has this very state. Answers like `push`.
   */
  async deliver(lang?: CloudLang): Promise<CloudStatus> {
    this.sync();
    await this.refreshSwitch();
    if (this.mode() === 'keyed') {
      const status = await this.status();
      if (status.state === 'saved' && !status.dirty) return status;
    }
    return this.push({ lang });
  }

  // ---------- background ----------
  /** After a local save (keyed only): push once the project has been quiet for a moment. Never throws, never waits. */
  scheduleAutoPush(): void {
    this.sync();
    if (this.mode() !== 'keyed' || this.phase === 'conflict') return;
    clearTimeout(this.timer);
    this.timer = setTimeout(() => void this.enqueue(() => this.autoPush()), this.options.debounceMs ?? AUTO_PUSH_DELAY_MS);
    this.timer.unref?.();
  }

  /** Once at service start (keyed only): bring the web copy up to date when the project changed since the last sync. */
  autoStart(): void {
    if (this.credentialMode() !== 'keyed') return;
    void this.enqueue(() => this.autoPush());
  }

  private async autoPush(): Promise<void> {
    try {
      await this.refreshSwitch();
      if (this.mode() !== 'keyed' || this.phase === 'conflict') return;
      const status = await this.status();
      if (!status.dirty) return;
      await this.runPush(false);
    } catch (error) {
      this.phase = 'failed';
      this.error = failureOf(error);
    }
  }

  /** Stops the pending debounce and the wait for an approval (the service is closing); the request stays resumable. */
  dispose(): void {
    clearTimeout(this.timer);
    this.connecting = undefined;
  }
}
