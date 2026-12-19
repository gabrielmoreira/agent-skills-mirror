/**
 * Share links the CLI resolves on the user's own machine before a link is submitted to the platform.
 *
 * A share link carries no post id: it only redirects to the post. The platform follows such links from its servers, and
 * some sites refuse those requests while a request from the user's machine gets through, so the CLI follows the
 * redirects here first and submits the post link it ends at. Nothing is charged for this and nothing but the link
 * itself is requested: https only, only hosts of the same site, at most MAX_HOPS hops of HOP_TIMEOUT_MS each, no
 * cookies. A hop is a 3xx with a Location header, or an HTML page that stands for one (meta refresh,
 * `location.replace("…")`, a link in `<noscript>`; at most the first HTML_HOP_MAX_BYTES of it are read); every other
 * response body is discarded. When the walk fails for any reason the original link is submitted unchanged and the
 * platform resolves it (or says why it cannot).
 *
 * The table mirrors the platform's own rules for the same links; short links the platform hands to its data source
 * (Douyin, TikTok, Xiaohongshu, Instagram, Kuaishou, WeChat) are not resolved here.
 */
import type { Runtime } from '../runtime';

export const MAX_HOPS = 5;
export const HOP_TIMEOUT_MS = 10_000;
export const HTML_HOP_MAX_BYTES = 64 * 1024;
/** Reddit answers 403 to a request without a User-Agent. */
const USER_AGENT = 'Mozilla/5.0 (compatible; link-preview)';

interface LocalShareRule {
  readonly platform: string;
  /** Domains (and their sub-domains) the link and every hop must be on. */
  readonly hosts: readonly string[];
  /** Whether `url` (https, on `hosts`) is a share link to resolve; a link that already names its post is not. */
  readonly isShareLink: (url: URL, host: string) => boolean;
  /** The post link to submit when `url` is a post page, without tracking parameters, else null (keep following). */
  readonly postLink: (url: URL, host: string) => string | null;
}

const hostIs = (host: string, domain: string): boolean => host === domain || host.endsWith(`.${domain}`);
const onHosts = (host: string, domains: readonly string[]): boolean => domains.some((domain) => hostIs(host, domain));
/** `https://<host><path>` with no query, fragment or trailing slash. */
const bare = (host: string, path: string): string => `https://${host}${path.replace(/\/+$/, '')}`;

const REDDIT_SHARE = /^\/(?:r|u|user)\/[A-Za-z0-9_-]{1,32}\/s\/[A-Za-z0-9]{4,32}\/?$/i;
const REDDIT_POST = /^\/(?:(?:r|u|user)\/[A-Za-z0-9_-]{1,32}\/)?comments\/[A-Za-z0-9]{1,12}(?:\/[^/]*)?/i;

const reddit: LocalShareRule = {
  platform: 'reddit',
  hosts: ['reddit.com'],
  isShareLink: (url) => REDDIT_SHARE.test(url.pathname),
  // /r/<sub>/comments/<id>/<title>/ without the tracking query the redirect adds
  postLink: (url, host) => {
    const path = REDDIT_POST.exec(url.pathname)?.[0];
    return path ? `${bare(host, path)}/` : null;
  },
};

const X_SHORT = /^\/[A-Za-z0-9]{4,40}\/?$/;
const X_STATUS = /^\/(?:(?<handle>[A-Za-z0-9_]{1,15})|i(?:\/web)?)\/status(?:es)?\/(?<id>\d{1,25})(?:\/|$)/;

/** t.co wraps every link posted on X; only one that leads to a post is resolved. */
const x: LocalShareRule = {
  platform: 'x',
  hosts: ['t.co', 'x.com', 'twitter.com'],
  isShareLink: (url, host) => host === 't.co' && X_SHORT.test(url.pathname),
  postLink: (url, host) => {
    const groups = host === 't.co' ? undefined : X_STATUS.exec(url.pathname)?.groups;
    return groups?.id ? `https://x.com/${groups.handle ? `${groups.handle}/status` : 'i/status'}/${groups.id}` : null;
  },
};

const WEIBO_SHORT = /^\/[A-Za-z0-9]{5,20}\/?$/;
const WEIBO_FX = /^\/fx\/[\w-]+\.html$/;
/** /detail/<id>, /status/<id>, /<uid>/<id>: the id is 12 to 20 digits or its 7 to 12 character base-62 form */
const WEIBO_POST = /^\/(?:detail|status|\d{4,20})\/(?:\d{12,20}|[A-Za-z0-9]{7,12})\/?$/;
const WEIBO_ID = /^\d{12,20}$/;

const weibo: LocalShareRule = {
  platform: 'weibo',
  hosts: ['t.cn', 'weibo.com', 'weibo.cn'],
  isShareLink: (url, host) =>
    (host === 't.cn' && WEIBO_SHORT.test(url.pathname)) || (host === 'mapp.api.weibo.cn' && WEIBO_FX.test(url.pathname)),
  postLink: (url, host) => {
    if (host === 't.cn') return null;
    if (WEIBO_POST.test(url.pathname)) return bare(host, url.pathname);
    const shared = host === 'share.api.weibo.cn' && url.pathname.startsWith('/share/') ? url.searchParams.get('weibo_id') : null;
    return shared && WEIBO_ID.test(shared) ? `https://m.weibo.cn/detail/${shared}` : null;
  },
};

const BILIBILI_SHORT_HOSTS: readonly string[] = ['b23.tv', 'bili2233.cn', 'bili22.cn', 'bili23.cn', 'bili33.cn'];
const BILIBILI_MAIN_HOSTS: ReadonlySet<string> = new Set(['bilibili.com', 'www.bilibili.com', 'm.bilibili.com']);
/** "BV" + 10 base-58 characters, or "av" + digits: a short link with such a path already names its video. */
const BILIBILI_VIDEO_ID = /^(?:[Bb][Vv][1-9A-HJ-NP-Za-km-z]{10}|[Aa][Vv]\d{1,16})$/;
const BILIBILI_VIDEO = /^\/(?:s\/)?video\/([^/?#]+)/;
const BILIBILI_OPUS = /^\/(?:opus|dynamic)\/(\d{1,20})(?:\/|$)/;
const BILIBILI_T = /^\/(?:h5\/dynamic\/detail\/)?(\d{1,20})(?:\/|$)/;

const bilibiliVideo = (id: string | null | undefined): string | null =>
  id && BILIBILI_VIDEO_ID.test(id) ? `https://www.bilibili.com/video/${/^bv/i.test(id) ? `BV${id.slice(2)}` : `av${id.slice(2)}`}` : null;
const bilibiliOpus = (id: string | undefined): string | null => (id ? `https://www.bilibili.com/opus/${id}` : null);

const bilibili: LocalShareRule = {
  platform: 'bilibili',
  hosts: ['bilibili.com', ...BILIBILI_SHORT_HOSTS],
  isShareLink: (url, host) => {
    const code = url.pathname.split('/')[1] ?? '';
    return onHosts(host, BILIBILI_SHORT_HOSTS) && code !== '' && !BILIBILI_VIDEO_ID.test(code);
  },
  postLink: (url, host) => {
    if (onHosts(host, BILIBILI_SHORT_HOSTS)) return bilibiliVideo(url.pathname.split('/')[1]);
    if (host === 't.bilibili.com') return bilibiliOpus(BILIBILI_T.exec(url.pathname)?.[1]);
    if (!BILIBILI_MAIN_HOSTS.has(host)) return null;
    return (
      bilibiliVideo(BILIBILI_VIDEO.exec(url.pathname)?.[1]) ??
      bilibiliOpus(BILIBILI_OPUS.exec(url.pathname)?.[1]) ??
      bilibiliVideo(url.searchParams.get('bvid'))
    );
  },
};

const LINKEDIN_SHORT = /^\/[\w-]+\/?$/;
const LINKEDIN_POST = /^\/(?:feed\/update\/urn:li:(?:activity|share|ugcPost):\d{18,20}|posts\/[\w.%-]+-activity-\d{18,20}(?:-[\w-]+)?|pulse\/[\w%-]+)\/?$/;

const linkedin: LocalShareRule = {
  platform: 'linkedin',
  hosts: ['lnkd.in', 'linkedin.com'],
  isShareLink: (url, host) => host === 'lnkd.in' && LINKEDIN_SHORT.test(url.pathname),
  postLink: (url, host) => {
    const path = url.pathname.replace(/%3a/gi, ':');
    return host !== 'lnkd.in' && LINKEDIN_POST.test(path) ? bare('www.linkedin.com', path) : null;
  },
};

const LEMON8_SHORT = /^\/(?:al|s)\/[\w-]{4,64}\/?$/;
const LEMON8_POST = /^\/(?:[a-z]{2}(?:-[a-z]{2})?\/)?(?:@|%40)([\w.-]{1,64})\/(\d{18,20})\/?$/i;

const lemon8: LocalShareRule = {
  platform: 'lemon8',
  hosts: ['lemon8-app.com'],
  isShareLink: (url, host) => host === 'v.lemon8-app.com' && LEMON8_SHORT.test(url.pathname),
  postLink: (url, host) => {
    const match = host === 'v.lemon8-app.com' ? null : LEMON8_POST.exec(url.pathname);
    return match?.[1] && match[2] ? `https://www.lemon8-app.com/@${encodeURIComponent(match[1])}/${match[2]}` : null;
  },
};

/** One entry per site whose share links are resolved locally. */
const LOCAL_SHARE_RULES: readonly LocalShareRule[] = [reddit, x, weibo, bilibili, linkedin, lemon8];

const hostOf = (url: URL): string => url.hostname.toLowerCase();

const parse = (raw: string, base?: URL): URL | null => {
  try {
    return new URL(raw, base);
  } catch {
    return null;
  }
};

const ruleFor = (url: URL): LocalShareRule | undefined => {
  const host = hostOf(url);
  return url.protocol === 'https:' ? LOCAL_SHARE_RULES.find((rule) => onHosts(host, rule.hosts) && rule.isShareLink(url, host)) : undefined;
};

const ENTITIES: Readonly<Record<string, string>> = { amp: '&', quot: '"', apos: "'", lt: '<', gt: '>' };

const decodeEntities = (value: string): string =>
  value.replace(/&(?:#x([0-9a-f]{1,6})|#(\d{1,7})|([a-z]{2,4}));/gi, (whole: string, hex?: string, dec?: string, name?: string) => {
    if (name) return ENTITIES[name.toLowerCase()] ?? whole;
    const code = Number.parseInt(hex ?? dec ?? '', hex ? 16 : 10);
    return code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : whole;
  });

const attributeOf = (tag: string, name: string): string | null => {
  const match = new RegExp(`[\\s"']${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s"'>]+))`, 'i').exec(tag);
  const value = match?.[1] ?? match?.[2] ?? match?.[3];
  return value === undefined ? null : decodeEntities(value).trim();
};

/** content="0;URL=https://…" (the url may be quoted, "url=" may be missing) */
const REFRESH_CONTENT = /^\s*\d+(?:\.\d+)?\s*[;,]\s*(?:url\s*=\s*)?(["']?)(.+?)\1\s*$/i;
const JS_LOCATION = /\blocation(?:\.replace\(\s*|(?:\.href)?\s*=\s*)(?:"((?:[^"\\\n]|\\.)*)"|'((?:[^'\\\n]|\\.)*)')/;

const metaRefreshOf = (html: string): string | null => {
  for (const [tag] of html.matchAll(/<meta\b[^>]*>/gi)) {
    if (attributeOf(tag, 'http-equiv')?.toLowerCase() !== 'refresh') continue;
    const target = REFRESH_CONTENT.exec(attributeOf(tag, 'content') ?? '')?.[2];
    if (target) return target;
  }
  return null;
};

/** The string literal of a `location.replace("…")` / `location(.href) = "…"`, unescaped (\/, \uXXXX, \xXX). */
const jsLocationOf = (html: string): string | null => {
  const match = JS_LOCATION.exec(html);
  const literal = match?.[1] ?? match?.[2];
  if (!literal) return null;
  return literal.replace(/\\(?:u([0-9a-fA-F]{4})|x([0-9a-fA-F]{2})|(.))/g, (_whole: string, unicode?: string, hex?: string, char?: string) =>
    char === undefined ? String.fromCharCode(Number.parseInt(unicode ?? hex ?? '', 16)) : char,
  );
};

const noscriptLinkOf = (html: string): string | null => {
  for (const [, inner] of html.matchAll(/<noscript\b[^>]*>([\s\S]*?)<\/noscript>/gi)) {
    const anchor = /<a\b[^>]*>/i.exec(inner ?? '')?.[0];
    const href = anchor ? attributeOf(anchor, 'href') : null;
    if (href) return href;
  }
  return null;
};

/**
 * Where an HTML page sends its reader, or null: a meta refresh, then a `location.replace("…")` / `location = "…"` with
 * a string literal, then a link inside `<noscript>`. Nothing else is read as a redirect.
 */
export const htmlRedirectTarget = (html: string): string | null => metaRefreshOf(html) ?? jsLocationOf(html) ?? noscriptLinkOf(html);

/** The start of the body as text, at most `maxBytes` of it; the rest is not downloaded. */
const readHead = async (response: Response, maxBytes: number): Promise<string> => {
  const reader = response.body?.getReader();
  if (!reader) return '';
  const decoder = new TextDecoder();
  let text = '';
  let bytes = 0;
  try {
    while (bytes < maxBytes) {
      const { done, value } = await reader.read();
      if (done) break;
      const chunk = value.subarray(0, maxBytes - bytes);
      bytes += chunk.byteLength;
      text += decoder.decode(chunk, { stream: true });
    }
  } finally {
    void reader.cancel().catch(() => undefined);
  }
  return text;
};

/** Where the hop leads (a 3xx Location, or the redirect an HTML page stands for), or null (neither, refused, network error, timeout). */
const nextHop = async (rt: Runtime, current: URL): Promise<URL | null> => {
  try {
    const response = await rt.fetch(current.href, {
      method: 'GET',
      redirect: 'manual',
      credentials: 'omit',
      headers: { 'User-Agent': USER_AGENT, Accept: 'text/html', 'Accept-Encoding': 'identity' },
      signal: AbortSignal.timeout(HOP_TIMEOUT_MS),
    });
    if (response.status >= 200 && response.status < 300 && /html/i.test(response.headers.get('content-type') ?? '')) {
      const target = htmlRedirectTarget(await readHead(response, HTML_HOP_MAX_BYTES));
      return target ? parse(target, current) : null;
    }
    void response.body?.cancel().catch(() => undefined);
    const location = response.headers.get('location');
    return response.status >= 300 && response.status < 400 && location ? parse(location, current) : null;
  } catch {
    return null;
  }
};

/**
 * The post link a share link leads to, or null when `link` is not a share link resolved locally or the walk did not
 * reach a post (refused, failed, left the site, too many hops).
 */
export const resolveShareLink = async (rt: Runtime, link: string): Promise<string | null> => {
  const start = parse(link.trim().replace(/^http:\/\//i, 'https://'));
  const rule = start && ruleFor(start);
  if (!start || !rule) return null;
  let current: URL | null = start;
  for (let hop = 0; hop < MAX_HOPS; hop++) {
    current = await nextHop(rt, current);
    if (!current || current.protocol !== 'https:' || !onHosts(hostOf(current), rule.hosts)) return null;
    const post = rule.postLink(current, hostOf(current));
    if (post) return post;
  }
  return null;
};
