/**
 * What a program printed, or an error said, before it is put into a message an agent or a user reads (the outcome of
 * an update, the attempt record, the log): without credentials, without the name of the home directory, and short.
 */
import { scrub, secretValues } from '../providers/secrets';
import type { Runtime } from '../runtime';

/** npm's stderr in a message is cut to this many characters (its end, where npm says what went wrong). */
export const DETAIL_MAX = 300;

const TOKENS: readonly [RegExp, string][] = [
  [/\bnpm_[A-Za-z0-9]{20,}\b/g, '[REDACTED]'],
  [/((?:_authToken|_auth|_password|password|token)\s*[=:]\s*)[^\s"']+/gi, '$1[REDACTED]'],
  [/\b(Bearer|Basic)\s+[A-Za-z0-9._~+/=-]{8,}/g, '$1 [REDACTED]'],
  [/(https?:\/\/)[^/\s:@]+:[^/\s@]+@/g, '$1[REDACTED]@'],
];

/** `text` without credential values, tokens in the forms npm prints them, and the user's home directory (shown as `~`). */
export const safeText = (rt: Runtime, text: string): string => {
  let out = scrub(text, secretValues(rt, {}));
  for (const [pattern, replacement] of TOKENS) out = out.replace(pattern, replacement);
  const home = rt.homeDir;
  if (home !== undefined && home.length > 3) out = out.split(home).join('~');
  return out;
};

/** npm ends its errors by naming its log file: two lines that say nothing about what went wrong. */
const NPM_TRAILER = /^npm (?:ERR!|error)\s*(?:A complete log of this run can be found in:.*|\S*[\\/]_logs[\\/]\S+\.log)?\s*$/;

/** The end of what a program wrote to stderr, safe and at most `max` characters. */
export const safeDetail = (rt: Runtime, text: string, max = DETAIL_MAX): string => {
  const lines = text.split(/\r?\n/).map((line) => line.trimEnd()).filter((line) => line !== '' && !NPM_TRAILER.test(line));
  const clean = safeText(rt, lines.join('\n')).trim();
  return clean.length > max ? `…${clean.slice(-max)}` : clean;
};
