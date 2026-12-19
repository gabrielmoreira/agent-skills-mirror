/**
 * What a problem report (`popost feedback`) removes before anything leaves the machine, the same in the dry run and the
 * upload, so the counts the dry run shows are the counts of what is sent:
 *
 * - pictures and other binary data: a `data:` URL, or a string of only base64 characters longer than 1 KB, becomes
 *   `[omitted: <mime or 'binary'> <N> KB]` (counted in `omittedImages`);
 * - secrets: known token shapes (popost keys and device tokens, `sk-…`, AWS, GitHub, Slack, `Bearer …`, JWTs, PEM private
 *   keys), the signature and token parameters of signed URLs, values under a secret's name (isSecretName: a word of the
 *   name is secret, token, password, passwd, pwd, credential(s) or apikey, or `key` after api, access, secret, private,
 *   client, auth, signing, encryption, master, service or account) when the value is quoted (`"name": "value"`) or the
 *   name is a variable's (`NAME=value`), a credential pasted in prose or chat (`secret：…`, `密钥: …`, PROSE_CREDENTIAL;
 *   a full-width `：` or `＝` also separates a name from its value), and the exact values of such variables of this process's
 *   environment (counted in `redactions`). A bare `key` (a map key, a storage key) and code (`token: params.token`) are left alone, so the
 *   source an agent read stays readable;
 * - the user's home directory, written as `~`.
 *
 * It is a best effort over text the user agreed to send, not a guarantee: the dry run shows the user what goes.
 */
import type { Runtime } from '../runtime';

export const REDACTED = '[redacted]';
/** A string longer than this that is only base64 characters is binary data, not text. */
export const BINARY_MIN_CHARS = 1024;

export interface CleanStats {
  redactions: number;
  omittedImages: number;
}

export interface Cleaner {
  readonly stats: CleanStats;
  /** One string: pictures out, secrets out, home as `~`. */
  readonly text: (value: string) => string;
  /** A parsed JSON value, every string and every value under a secret's name cleaned. */
  readonly json: (value: unknown) => unknown;
}

const SECRET_WORDS = new Set(['apikey', 'secret', 'secrets', 'token', 'password', 'passwd', 'pwd', 'credential', 'credentials']);
/** `key` is a secret's only after one of these: `API_KEY`, `accessKey`, `client-key`; `operationKey`, `storageKey` are not. */
const KEY_QUALIFIERS = new Set(['api', 'access', 'secret', 'private', 'client', 'auth', 'signing', 'encryption', 'master', 'service', 'account']);
/** A variable's name: `POPOST_API_KEY`. Only after one does an unquoted value count (`NAME=value`). */
const VARIABLE = /^[A-Z][A-Z0-9_]*$/;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** The words of a name: `POPOST_API_KEY` → popost, api, key; `accessToken` → access, token. */
const wordsOf = (name: string): string[] =>
  name
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .split(/[^A-Za-z0-9]+/)
    .filter(Boolean)
    .map((word) => word.toLowerCase());

export const isSecretName = (name: string): boolean =>
  wordsOf(name).some((word, i, words) => SECRET_WORDS.has(word) || ((word === 'key' || word === 'keys') && i > 0 && KEY_QUALIFIERS.has(words[i - 1]!)));

/** A value under a secret's name that is worth hiding: long enough, one word, not an id or a reference to a variable. */
const isSecretValue = (value: string): boolean =>
  value.length >= 8 && !/\s/.test(value) && !UUID.test(value) && value !== REDACTED && !value.startsWith('$') && !value.includes('process.env') && !value.startsWith('[omitted');

/** Token shapes that are secrets wherever they appear. The whole match is replaced. */
const TOKEN_PATTERNS: readonly RegExp[] = [
  /-----BEGIN [A-Z0-9 ]*PRIVATE KEY-----[\s\S]*?-----END [A-Z0-9 ]*PRIVATE KEY-----/g,
  /\bpopost_[A-Za-z0-9_-]{43}(?![A-Za-z0-9_-])/g,
  /\bpat_device_[A-Za-z0-9_-]{43}(?![A-Za-z0-9_-])/g,
  /\bsk-[A-Za-z0-9_-]{20,}/g,
  /\b(?:AKIA|ASIA)[0-9A-Z]{16}\b/g,
  /\bgh[pousr]_[A-Za-z0-9]{30,}\b/g,
  /\bgithub_pat_[A-Za-z0-9_]{40,}\b/g,
  /\bxox[abposr]-[A-Za-z0-9-]{10,}/g,
  /\beyJ[A-Za-z0-9_-]{8,}\.eyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}/g,
];
/** `Bearer <token>`: the word stays. */
const BEARER = /\b(Bearer)\s+[A-Za-z0-9._~+/=-]{12,}/gi;
/** The signature and token parameters of a signed or keyed URL: the parameter name stays. */
const URL_PARAM = /([?&](?:X-Amz-Signature|X-Amz-Credential|X-Amz-Security-Token|Signature|sig|token|access_token|api_key|apikey|key)=)[^&\s"'<>#]+/gi;
/** `NAME=value`, `NAME: value`, `"name": "value"`: the name and the quotes stay when the name is a secret's. */
const ASSIGNMENT = /(["']?)\b([A-Za-z_][A-Za-z0-9_.-]*)\1(\s*[:=：＝]\s*)(["']?)([^\s"'`,;&<>，；、。）]+)\4/g;
/**
 * A credential pasted in prose or chat: a secret's word (secret, token, password, api key, app secret, client secret, or
 * 密钥, 秘钥, 密码, 口令, 令牌, 私钥), `:` or `=` (also the full-width `：` `＝`), then at least 12 letters and digits with both in
 * them. Code (`token: params.token`, `secret = readSecret()`) does not match: the value stops at a dot or a bracket.
 */
const PROSE_CREDENTIAL = /((?:\b(?:app[ _-]?secret|client[ _-]?secret|secret|token|password|passwd|pwd|api[ _-]?key|access[ _-]?key)\b|密钥|秘钥|密码|口令|令牌|私钥)\s*[:=：＝]\s*)([A-Za-z0-9_+/=-]{12,})(?![A-Za-z0-9_.([])/gi;
const MIXED = /[A-Za-z]/;
const DIGIT = /[0-9]/;
/** `data:<mime>;base64,<at least 1 KB>` inside a longer text (an HTML page with an inline picture). */
const INLINE_DATA_URL = /data:([\w.+/-]+)?(?:;[\w=.+-]+)*;base64,[A-Za-z0-9+/=]{1024,}/g;
const DATA_URL = /^data:([\w.+/-]+)?[;,]/;
const BASE64_ONLY = /^[A-Za-z0-9+/=_\-\r\n]+$/;

const kb = (chars: number): number => Math.max(1, Math.round((chars * 3) / 4 / 1024));
const omitted = (mime: string | undefined, chars: number): string => `[omitted: ${mime || 'binary'} ${kb(chars)} KB]`;

/** The picture type of base64 data by its first bytes. */
const sniffBase64 = (data: string): string | undefined => {
  if (data.startsWith('iVBOR')) return 'image/png';
  if (data.startsWith('/9j/')) return 'image/jpeg';
  if (data.startsWith('R0lGOD')) return 'image/gif';
  if (data.startsWith('UklGR')) return 'image/webp';
  return undefined;
};

const escapeRegExp = (text: string): string => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** The values of this process's variables named like secrets, longest first (a key inside a longer value goes with it). */
export const environmentSecrets = (env: Runtime['env']): string[] =>
  [...new Set(Object.entries(env).filter(([name, value]) => isSecretName(name) && typeof value === 'string' && isSecretValue(value)).map(([, value]) => value as string))].sort(
    (a, b) => b.length - a.length,
  );

export const createCleaner = (options: { readonly homeDir?: string; readonly secrets?: readonly string[] } = {}): Cleaner => {
  const stats: CleanStats = { redactions: 0, omittedImages: 0 };
  const home = options.homeDir && options.homeDir.length > 1 ? new RegExp(`${escapeRegExp(options.homeDir.replace(/[\\/]+$/, ''))}(?=[\\\\/"'\\s]|$)`, 'g') : null;
  const secrets = (options.secrets ?? []).filter((value) => value.length >= 8);
  const redact = (value: string): string => {
    let out = value;
    for (const secret of secrets)
      if (out.includes(secret)) {
        stats.redactions += out.split(secret).length - 1;
        out = out.split(secret).join(REDACTED);
      }
    for (const pattern of TOKEN_PATTERNS)
      out = out.replace(pattern, () => {
        stats.redactions += 1;
        return REDACTED;
      });
    out = out.replace(BEARER, (_all, word: string) => {
      stats.redactions += 1;
      return `${word} ${REDACTED}`;
    });
    out = out.replace(URL_PARAM, (_all, name: string) => {
      stats.redactions += 1;
      return name + REDACTED;
    });
    out = out.replace(PROSE_CREDENTIAL, (all, head: string, value: string) => {
      if (!MIXED.test(value) || !DIGIT.test(value)) return all;
      stats.redactions += 1;
      return head + REDACTED;
    });
    return out.replace(ASSIGNMENT, (all, quote: string, name: string, sep: string, valueQuote: string, secret: string, at: number, whole: string) => {
      // `NAME = envName(…)` is code that names a variable, not its value.
      const call = !valueQuote && (/[(){}]/.test(secret) || whole[at + all.length] === '(');
      if (call || !isSecretName(name) || !isSecretValue(secret) || (!valueQuote && !VARIABLE.test(name))) return all;
      stats.redactions += 1;
      return `${quote}${name}${quote}${sep}${valueQuote}${REDACTED}${valueQuote}`;
    });
  };
  /** A whole string that is binary data, or undefined. `mime`: what the object around it says the data is. */
  const binary = (value: string, mime?: string): string | undefined => {
    if (value.length <= BINARY_MIN_CHARS) return undefined;
    const url = DATA_URL.exec(value);
    if (url) return omitted(url[1], value.length - value.indexOf(',') - 1);
    if (!BASE64_ONLY.test(value)) return undefined;
    return omitted(mime ?? sniffBase64(value), value.length);
  };
  const text = (value: string, mime?: string): string => {
    const whole = binary(value, mime);
    if (whole !== undefined) {
      stats.omittedImages += 1;
      return whole;
    }
    const inline = value.replace(INLINE_DATA_URL, (all, type: string | undefined) => {
      stats.omittedImages += 1;
      return omitted(type, all.length - all.indexOf(',') - 1);
    });
    const clean = redact(inline);
    return home ? clean.replace(home, '~') : clean;
  };
  const json = (value: unknown): unknown => {
    if (typeof value === 'string') return text(value);
    if (Array.isArray(value)) return value.map(json);
    if (value === null || typeof value !== 'object') return value;
    const record = value as Record<string, unknown>;
    const mime = [record.media_type, record.mediaType, record.mime_type, record.mimeType].find((m): m is string => typeof m === 'string');
    return Object.fromEntries(
      Object.entries(record).map(([key, item]) => {
        if (typeof item === 'string' && isSecretName(key) && isSecretValue(item)) {
          stats.redactions += 1;
          return [key, REDACTED];
        }
        return [key, typeof item === 'string' ? text(item, mime) : json(item)];
      }),
    );
  };
  return { stats, text: (value) => text(value), json };
};

/** A JSONL text cleaned line by line: a line that parses is cleaned as JSON and written back compact; any other stays text. */
export const cleanJsonl = (cleaner: Cleaner, raw: string): { text: string; lines: number } => {
  const out: string[] = [];
  let lines = 0;
  for (const line of raw.split('\n')) {
    if (line.trim() === '') {
      out.push(line);
      continue;
    }
    lines += 1;
    let parsed: unknown;
    try {
      parsed = JSON.parse(line);
    } catch {
      out.push(cleaner.text(line));
      continue;
    }
    out.push(JSON.stringify(cleaner.json(parsed)));
  }
  return { text: out.join('\n'), lines };
};
