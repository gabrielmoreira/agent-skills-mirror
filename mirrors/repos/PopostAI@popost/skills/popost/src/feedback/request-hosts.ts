/**
 * The user's words and the Agent's commands in the transcripts of the apps in hosts.ts, one line at a time, for
 * request.ts:
 *
 * - WorkBuddy: `{"type":"message","role":"user","sessionId":…,"content":[{"type":"input_text","text":…}]}`. The words sit
 *   in `<user_query>`; reminders, attached pictures' paths and, after a compaction, a summary that quotes earlier
 *   messages stand around them, and the app itself writes a message to go on after a summary.
 * - Antigravity: `{"step_index":…,"type":"USER_INPUT","content":"<USER_REQUEST>…</USER_REQUEST>…"}`.
 * - Doubao Work and other plain chat transcripts: `{"role":"user","content":"…"}`.
 */
import { isRecord } from '../providers/base';

type Line = Record<string, unknown>;

const inside = (text: string, tag: string): string =>
  [...text.matchAll(new RegExp(`<${tag}>([\\s\\S]*?)</${tag}>`, 'g'))]
    .map((match) => (match[1] ?? '').trim())
    .filter(Boolean)
    .join('\n\n');

/** The text without a block the app put in: to its last closing tag, since a summary may quote the tag itself. */
const without = (text: string, tag: string): string => {
  const start = text.search(new RegExp(`<${tag}[\\s>]`));
  if (start < 0) return text;
  const close = `</${tag}>`;
  const end = text.lastIndexOf(close);
  return end < start ? text.slice(0, start) : text.slice(0, start) + text.slice(end + close.length);
};

const textOf = (content: unknown): string => {
  if (typeof content === 'string') return content;
  const parts = Array.isArray(content) ? content.filter(isRecord) : [];
  return parts.map((part) => (typeof part.text === 'string' ? part.text : '')).filter(Boolean).join('\n');
};

const SUMMARY_TAGS = ['cb_summary', 'conversation_history_summary'] as const;
const AFTER_SUMMARY = /^Please continue with the conversation based on the summarized context/;

export const workbuddyWords = (line: Line): string | undefined => {
  if (line.type !== 'message' || line.role !== 'user' || typeof line.sessionId !== 'string') return undefined;
  const raw = textOf(line.content);
  const own = SUMMARY_TAGS.reduce(without, raw);
  const words = inside(own, 'user_query');
  if (words) return words;
  const plain = ['system-reminder', 'image_local_path'].reduce(without, own).trim();
  return own !== raw || AFTER_SUMMARY.test(plain) ? undefined : plain || undefined;
};

export const antigravityWords = (line: Line): string | undefined => {
  if (line.type !== 'USER_INPUT' || typeof line.content !== 'string') return undefined;
  return inside(line.content, 'USER_REQUEST') || ['ADDITIONAL_METADATA', 'USER_SETTINGS_CHANGE'].reduce(without, line.content).trim() || undefined;
};

export const chatWords = (line: Line): string | undefined =>
  line.type === undefined && line.role === 'user' ? textOf(line.content).trim() || undefined : undefined;

/** What the calls of an Antigravity step or a chat message were given: `tool_calls: [{args} | {function: {arguments}}]`. */
export const toolCallInputs = (line: Line): unknown[] =>
  (Array.isArray(line.tool_calls) ? line.tool_calls : []).filter(isRecord).map((call) => (isRecord(call.function) ? call.function.arguments : (call.args ?? call.arguments)));
