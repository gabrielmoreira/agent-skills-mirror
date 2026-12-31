/** Maps a platform error envelope code to a user-facing message (port of `describe_error` in popost_api.py). */
import { msg } from '../i18n';
import { VERSION } from '../version';
import { platformNameList } from '../workflow/post-bundle';
import { isRecord } from './base';

export const DEFAULT_KEY_ENV = 'POPOST_API_KEY';
/** The key page of the official service; `PopostClient` swaps in the page of the origin it talks to. */
export const DEFAULT_KEY_PAGE = 'https://popost.ai/account/api-keys';

/**
 * The pricing page of the official service; `PopostClient` swaps in the page of the origin it talks to. A refusal that
 * names its own page (`details.pricingUrl`) is quoted as it is.
 */
export const DEFAULT_PRICING_PAGE = 'https://popost.ai/pricing';

const pricingPageOf = (details: Record<string, unknown>): string =>
  typeof details.pricingUrl === 'string' && /^https?:\/\/\S{1,200}$/.test(details.pricingUrl) ? details.pricingUrl : DEFAULT_PRICING_PAGE;

/** English, for the commands that speak English only. */
export const creditsHelpEn = (page: string = DEFAULT_PRICING_PAGE): string =>
  `Tell the user both ways to go on, in the same message, and let them choose. (1) Plans and credits: ${page} . Give the user this address; buying is their choice. (2) Without popost credits: they can connect a model service of their own with their own API key (for generated clips, their own video model API key; references/video-tools.md, "Bring a video provider"; references/own-services.md is the adapter contract), or use the image or video tools their Agent already has. A message that gives only the price and the purchase page is incomplete`;

/**
 * Said with every refusal for lack of credits or of a plan: where to buy, and that the user may go on without buying,
 * with a model service and API key of their own or their Agent's own tools. Worded as what to tell the user: an Agent
 * that read the second way as a remark passed on only the price and the address. The choice stays with the user.
 */
export const creditsHelp = (page: string = DEFAULT_PRICING_PAGE): string =>
  msg(
    creditsHelpEn(page),
    `请在同一条消息里把两种继续方式都告诉用户，由用户选择。(1) 套餐与积分购买页面：${page} 。请把这个地址发给用户，是否购买由用户决定。(2) 不用 popost 积分：可以接入用户自己的模型服务和 API Key（生成视频片段就是用户自己的视频模型 API Key；接法见 references/video-tools.md 的「Bring a video provider」，适配器约定见 references/own-services.md），或改用用户 Agent 自带的生图、生视频能力。只给价格和购买页面的回复是不完整的`,
  );

/** Where a user without a speech service can create a free key; the steps are in references/own-services.md. */
const FREE_TTS_PAGE = 'https://mimo.mi.com/';
/**
 * The ways to go on with a voice-over that popost.ai cannot speak for free or for lack of credits, in the order they
 * are offered. All of them are said, so that the user chooses; the Agent neither switches to a paid voice nor to
 * another speaker by itself.
 */
export const voiceWaysEn = (page: string = DEFAULT_PRICING_PAGE): string =>
  `Stop the voice-over here, tell the user why, and give them these two ways in one message; they choose, and nothing is switched or charged before they do. (1) Recommended: a paid popost voice of the same kind (paid-male, paid-female, or the paidVoiceId that popost video voice list gives beside a free voice). Quote it first (popost video voice quote) and show the credits and the balance; plans and credits: ${page} . (2) Their own speech API key. Without one, they can create a key at a free speech platform, such as Xiaomi MiMo (${FREE_TTS_PAGE} , free at present), and you connect it through POPOST_TTS_CMD: references/own-services.md, "A free key of the user's own", has the steps and a ready adapter. When the busy voice is the user's own ("sharedWith" in voice list), say with way (2) that such a service speaks in one of its own voices, not in theirs, so way (1), their own paid voice, is the one that keeps their voice. After the two, add in one short sentence what else is possible: their own recording of the words; and, only for a person who speaks on camera in a generated clip, the clip's own speech from the video model, no voice-over`;
export const voiceWays = (page: string = DEFAULT_PRICING_PAGE): string =>
  msg(
    voiceWaysEn(page),
    `请先停下配音，向用户说明原因，并在同一条消息里给出以下两种方式，由用户选择；用户选定前不切换、不扣费。(1) 推荐：改用同类的 popost 付费音色（paid-male、paid-female，或 popost video voice list 里免费音色旁的 paidVoiceId）。先报价（popost video voice quote），告诉用户所需积分和余额；套餐与积分：${page} 。(2) 使用用户自己的配音 API Key。还没有的话，可以到免费的语音合成平台创建一个，例如小米 MiMo（${FREE_TTS_PAGE} ，目前免费），再由你通过 POPOST_TTS_CMD 接入：步骤和现成的适配脚本见 references/own-services.md 的「A free key of the user's own」。如果繁忙的是用户自己的音色（voice list 里带 "sharedWith"），说明方式 (2) 用的是该平台的现成音色，不是用户自己的声音；要保持自己的声音，请选方式 (1)。这两种之后，再用一句话补充：也可以用用户自己录好的音频；仅当生成片段里有人出镜说话时，还可以直接用视频模型的原声，不另配音`,
  );
/** Refusals of a free voice, told apart by `details.reason` (the code is a general one). */
const FREE_VOICE_REASONS: ReadonlySet<unknown> = new Set(['members_only', 'free_voice_busy']);
const freeVoiceRefusal = (d: Record<string, unknown>): string | undefined => {
  const ways = voiceWays(pricingPageOf(d));
  if (d.reason === 'members_only')
    return msg(
      `The free voices are for accounts with a current plan, which this account does not have (credits alone do not count); nothing was spoken or charged. ${ways}`,
      `免费音色仅限套餐有效期内的会员使用，当前账户没有有效套餐（只有积分不算），未合成、未扣费。${ways}`,
    );
  if (d.reason === 'free_voice_busy')
    return msg(
      `Every free voice is busy right now; popost.ai already waited and tried them all, and nothing was charged. ${ways}. Waiting some minutes and running the same command again works too: the lines already spoken are kept`,
      `免费音色目前全部繁忙，popost.ai 已等待并逐一试过，未扣费。${ways}。也可以过几分钟再运行同一条命令：已配好的句子会保留`,
    );
  return undefined;
};

/** Python `"%d"` for whole numbers, `"%s"` otherwise; booleans and missing values print the fallback ("unknown"). */
export const num = (value: unknown, fallback = msg('unknown', '未知')): string => {
  if (typeof value === 'boolean' || value === null || value === undefined) return fallback;
  if (typeof value === 'number') return String(value);
  return String(value).slice(0, 40);
};

const issueLines = (details: Record<string, unknown>): string => {
  const issues = Array.isArray(details.issues) ? details.issues : [];
  const parts: string[] = [];
  for (const issue of issues.slice(0, 8)) {
    if (!isRecord(issue)) continue;
    const path = Array.isArray(issue.path) ? issue.path.map(String).join('.') : issue.path;
    parts.push(`${String(path || '-').slice(0, 80)}: ${String(issue.message || '').slice(0, 120)}`);
  }
  if (!parts.length) return '';
  return msg(`: ${parts.join('; ')}`, `：${parts.join('；')}`);
};

/** `details.issues[].code` of a refused deck, comma separated and bounded. */
const deckIssueCodes = (details: Record<string, unknown>): string => {
  const issues = Array.isArray(details.issues) ? details.issues : [];
  const codes = issues.slice(0, 8).flatMap((issue) => (isRecord(issue) && typeof issue.code === 'string' ? [issue.code.slice(0, 60)] : []));
  return codes.length ? codes.join(', ') : msg('no reason given', '未列出原因');
};

/** The account's cloud-sync switch is off (it lives on the Connections & API Key page, `manageUrl`). */
export const cloudSyncOffText = (manageUrl: string): string =>
  msg(
    `Cloud sync is turned off for this account, so nothing was synced. To turn it on, go to Connections & API Key on popost.ai (${manageUrl})`,
    `这个账号的云端同步已关闭，未同步。如需开启，请到 popost.ai 的「连接与 API Key」页面打开（${manageUrl}）`,
  );

const message = (code: string | undefined, d: Record<string, unknown>, keyEnv: string): string => {
  const freeVoice = freeVoiceRefusal(d);
  if (freeVoice) return freeVoice;
  switch (code) {
    case 'UNAUTHORIZED':
      return msg(
        `The account connection is no longer valid. Run popost auth login --no-wait to reconnect; connections are managed at ${DEFAULT_KEY_PAGE}. If you choose API Key connection, create a Key and copy the one-time command from API Key step 2 into the Agent chat (5-minute expiry, one use; no long-lived Key in chat). Script environments may also configure ${keyEnv}.`,
        `账户连接已失效。请运行 popost auth login --no-wait 重新连接，可在 ${DEFAULT_KEY_PAGE} 管理连接。如选择 API Key 连接，请创建 Key 后复制 API Key 第 2 步的一次性指令到 Agent 聊天框（5 分钟有效、仅一次，长期 Key 不出现在聊天中）。脚本环境也可配置 ${keyEnv}。`,
      );
    case 'FORBIDDEN':
      return msg('popost.ai refused access: this account is not allowed to do that', 'popost.ai 拒绝访问：当前账户无权执行该操作');
    case 'NOT_FOUND':
      return msg('popost.ai cannot find the requested resource (check the baseUrl, the model or the object id)', 'popost.ai 找不到请求的资源（检查 baseUrl、模型或对象 id）');
    case 'LINK_UNSUPPORTED':
      return msg(
        `popost.ai does not support this link: only post links from ${platformNameList('and')} are supported (no task was created, no credits were charged)`,
        `popost.ai 不支持这个链接：只支持${platformNameList('and')}的帖子链接（未建任务，未扣积分）`,
      );
    case 'LINK_IMPORT_NOT_FOUND':
      return msg('popost.ai cannot find this parsing task (the id is wrong, or the task belongs to another account)', 'popost.ai 找不到这个解析任务（id 有误，或不是当前账户的任务）');
    case 'INVALID_REQUEST':
      return msg(`popost.ai rejected the request parameters and did nothing${issueLines(d)}`, `popost.ai 判定请求参数不合法，未执行${issueLines(d)}`);
    case 'INSUFFICIENT_CREDITS': {
      const help = creditsHelp(pricingPageOf(d));
      // A free account that is short: it is led to the plans. `limit`: its free link parses are used up too.
      if (d.reason === 'free_plan')
        return typeof d.limit === 'number'
          ? msg(
              `This free account ${d.limit === 0 ? 'has no free link parses' : `has used its ${num(d.limit)} free link parses`} and does not have the credits for one; no task was created and nothing was charged. ${help}; a screenshot or a screen recording of the post works as a reference too`,
              `当前免费账户${d.limit === 0 ? '没有免费链接解析次数' : `的 ${num(d.limit)} 次免费链接解析已用完`}，积分也不足以解析这一条，未建任务、未扣积分。${help}；也可以请用户提供帖子的截图或录屏作为参考`,
            )
          : msg(
              `This account is on the free plan and does not have the credits for this step; nothing was run or charged. ${help}`,
              `当前账户是免费版，积分不足以完成这一步，未执行、未扣费。${help}`,
            );
      return msg(
        `Not enough credits: this step needs ${num(d.required)} credits and the balance is ${num(d.balance)}. Nothing was charged; popost account shows the balance. ${help}`,
        `积分不足：本次需要 ${num(d.required)} 积分，当前余额 ${num(d.balance)}，未扣费；popost account 可查余额。${help}`,
      );
    }
    case 'CREDIT_LIMIT_EXCEEDED':
      return msg(
        `The platform price of ${num(d.required)} credits is above the confirmed limit of ${num(d.maxCredits)} (balance ${num(d.balance)}); refused, nothing was charged. Quote again and confirm the new price`,
        `平台计价 ${num(d.required)} 积分超过已确认上限 ${num(d.maxCredits)}（余额 ${num(d.balance)}），已拒绝且未扣费；请重新报价并确认新价格`,
      );
    case 'RATE_LIMITED': {
      const wait = d.retryAfterSeconds;
      return wait !== undefined && wait !== null
        ? msg(`Too many requests: popost.ai is rate limiting; try again in ${num(wait)} seconds`, `请求过于频繁，被 popost.ai 限流；请 ${num(wait)} 秒后再试`)
        : msg('Too many requests: popost.ai is rate limiting; try again later', '请求过于频繁，被 popost.ai 限流；请稍后再试');
    }
    case 'DECK_CONFLICT':
      return msg(
        `The cloud copy was changed on the website after the last sync (cloud version ${num(d.currentVersion)}) and was not overwritten; choose "Open" in the editor to see it. Overwriting replaces the web edits: ask the user first, and sync again with --force only if they choose this version`,
        `云端作品在上次同步后被网页端修改过（云端版本 ${num(d.currentVersion)}），未覆盖；在编辑器里选择“打开”查看。覆盖会替换网页端的修改：先问用户，用户选择保留本地版本时才加 --force 重新同步`,
      );
    case 'CLOUD_SYNC_OFF':
      return cloudSyncOffText(DEFAULT_KEY_PAGE);
    case 'DECK_INVALID':
      return msg(`The cloud refused this work (${deckIssueCodes(d)}) and nothing was synced; fix the pages as indicated and try again`, `云端拒绝了这份作品（${deckIssueCodes(d)}），未同步；请按提示修正页面后重试`);
    case 'STORAGE_FULL':
      return msg('Your popost.ai cloud storage is full and nothing was synced; free up space or upgrade your plan, then try again', 'popost.ai 云端存储空间已满，未同步；请清理素材或升级会员后重试');
    case 'CLI_VERSION_TOO_OLD':
      return msg(`This popost Skill version ${VERSION} is too old (the platform needs ≥ ${num(d.minVersion)}); update the popost Skill and try again`, `当前 popost Skill 版本 ${VERSION} 过旧（平台要求 ≥ ${num(d.minVersion)}），请更新 popost Skill 后重试`);
    case 'CONTENT_REJECTED':
      return msg('The content did not pass popost.ai moderation; change the prompt or the reference images and quote again', '内容未通过 popost.ai 审核，请调整提示词或参考图后重新报价');
    case 'VIDEO_GENERATION_DISABLED':
      return msg('Video generation on popost.ai is not available for this account yet; nothing was charged', 'popost.ai 视频生成暂未对当前账户开放，未扣费');
    case 'VIDEO_MODEL_UNAVAILABLE':
      return msg('popost.ai does not offer this video model now (popost video generate --models lists those it does); nothing was charged', 'popost.ai 目前不提供这个视频模型（popost video generate --models 列出可用模型），未扣费');
    case 'VIDEO_OPTION_UNSUPPORTED':
      return msg(
        'The video model does not take these settings (resolution, seconds, aspect ratio or references; popost video generate --models lists what each model takes); nothing was charged',
        '该视频模型不支持这些设置（分辨率、时长、画幅或参考素材；popost video generate --models 列出各模型支持的设置），未扣费',
      );
    case 'VIDEO_REQUEST_REJECTED':
      return msg(
        'The video model does not take this request as it is (a reference picture or frame of a shape or size it does not take, a reference sound or clip it does not take, or a setting it does not have); sent again unchanged it fails again, and nothing is charged for it',
        '该视频模型不接受这个请求（参考图或首尾帧的比例或尺寸、参考音频或视频，或某项设置不被支持）；原样重发仍会失败，不扣费',
      );
    case 'GENERATION_FAILED':
      return msg('popost.ai could not make it', 'popost.ai 未能生成');
    case 'QUOTE_EXPIRED':
      return msg('The price quote has expired; nothing was charged. Price it again', '报价已过期，未扣费；请重新报价');
    case 'QUOTE_MISMATCH':
      return msg('The request differs from its price quote; nothing was charged. Price it again', '请求与报价不一致，未扣费；请重新报价');
    case 'IDEMPOTENCY_KEY_REUSED':
      return msg('popost.ai already has a request with this idempotency key and other settings; nothing was charged', 'popost.ai 已有使用该幂等键但设置不同的请求，未扣费');
    case 'UPSTREAM_ERROR':
      return msg('The popost.ai generation service failed for now; try again later', 'popost.ai 生成服务暂时失败，请稍后重试');
    case 'SERVICE_UNAVAILABLE':
      return msg('popost.ai is temporarily unavailable; try again later', 'popost.ai 服务暂时不可用，请稍后重试');
    case 'TIMEOUT':
      return msg('popost.ai timed out while processing the request', 'popost.ai 处理超时');
    case 'NOT_IMPLEMENTED':
      return msg('popost.ai does not offer this feature yet', 'popost.ai 尚未开放该功能');
    case 'INTERNAL_ERROR':
      return msg('popost.ai internal error', 'popost.ai 内部错误');
    default:
      return msg('popost.ai returned an error', 'popost.ai 返回错误');
  }
};

/** Only known fields are read; the server's own text is appended as it is, truncated. */
export const describeError = (code: string | undefined, serverMessage?: unknown, details?: unknown, keyEnv = DEFAULT_KEY_ENV): string => {
  const known = isRecord(details) ? details : {};
  let text = message(code, known, keyEnv);
  // A refusal for lack of credits, or of a free voice, says the same as the text above: it is not repeated.
  if (serverMessage && code !== 'INSUFFICIENT_CREDITS' && !FREE_VOICE_REASONS.has(known.reason)) {
    const said = String(serverMessage).trim().slice(0, 200);
    text += msg(` (popost.ai says: ${said})`, `（平台说明：${said}）`);
  }
  return `${text} [${code || 'UNKNOWN'}]`;
};
