/**
 * The user's request for a problem report: the words the user typed that started the task, so the team can read what
 * was asked without unpacking the transcript. Taken from the cleaned transcript (clean.ts: secrets redacted, pictures
 * omitted, home as `~`), so it holds nothing the transcript does not: the first REQUEST_MESSAGES messages the user
 * typed in the session, text only, joined by a rule, at most REQUEST_MAX_CHARS characters.
 *
 * The message that asked for the report, and whatever the user typed after it (their yes to the dry run), are not part
 * of the task: the words stop before the message that led to the first `popost feedback` call of the session. A session
 * whose only message is that one keeps it.
 *
 * - Claude Code: `{"type":"user","message":{"content": "<text>" | [{"type":"text","text":…}, …]}}`. Tool results, meta
 *   lines (`isMeta`), side chains, compaction summaries, local command output and `<system-reminder>` blocks are not the
 *   user's words; a slash command counts by its arguments (`/popost make a video of this bag`).
 * - Codex: `{"type":"event_msg","payload":{"type":"user_message","message":…}}`, the user's input as Codex shows it; a
 *   rollout without those falls back to user messages of `response_item` lines (or the older top-level `message` lines),
 *   without the environment and instruction blocks Codex adds as user messages. Codex stores a typed link with its
 *   punctuation escaped (`https\://a\.b`) and an answer to a question the Agent asked inside
 *   `<send_user_message_question_reply>`: the link is given as typed, the answer with its question.
 * - WorkBuddy, Antigravity, Doubao Work: request-hosts.ts.
 */
import { isRecord } from '../providers/base';
import { antigravityWords, chatWords, toolCallInputs, workbuddyWords } from './request-hosts';
import type { TranscriptFormat } from './transcript';

export const REQUEST_MESSAGES = 3;
/** UTF-16 units, as the platform counts them. */
export const REQUEST_MAX_CHARS = 4000;
const SEPARATOR = '\n\n---\n\n';
/** A transcript of the largest size sent has fewer lines than this; past it, the request is not looked for further. */
const MAX_LINES_SCANNED = 400_000;
/** A command line that runs this CLI's `feedback`, as a tool call carries it. */
const FEEDBACK_CALL = /\bpopost\b[^\n;&|]{0,200}?\sfeedback(?![\w.-])/;
const QUESTION_REPLY = /^<send_user_message_question_reply>\s*([\s\S]*?)\s*<\/send_user_message_question_reply>$/;

const CLAUDE_NOT_WORDS = /^(<local-command-|<bash-(input|stdout|stderr)>|Caveat: |\[Request interrupted)/;
const CODEX_NOT_WORDS = /^(<environment_context>|<user_instructions>|<INSTRUCTIONS>|# AGENTS\.md instructions|<user_shell_command>)/;
const REMINDER = /<system-reminder>[\s\S]*?<\/system-reminder>/g;

const textParts = (content: unknown, kinds: readonly string[]): string | undefined => {
  if (typeof content === 'string') return content;
  if (!Array.isArray(content)) return undefined;
  if (content.some((part) => isRecord(part) && part.type === 'tool_result')) return undefined;
  const texts = content.filter((part) => isRecord(part) && kinds.includes(String(part.type)) && typeof part.text === 'string');
  return texts.map((part) => (part as { text: string }).text).join('\n');
};

/** A slash command's own line: its name and arguments, or nothing when it has none. */
const slashCommand = (text: string): string | undefined => {
  if (!text.startsWith('<command-')) return text;
  const name = /<command-name>([\s\S]*?)<\/command-name>/.exec(text)?.[1]?.trim();
  const args = /<command-args>([\s\S]*?)<\/command-args>/.exec(text)?.[1]?.trim();
  return name && args ? `${name} ${args}` : undefined;
};

const claudeWords = (line: Record<string, unknown>): string | undefined => {
  if (line.type !== 'user' || line.isMeta === true || line.isSidechain === true || line.isCompactSummary === true) return undefined;
  const message = line.message;
  if (!isRecord(message) || (message.role !== undefined && message.role !== 'user')) return undefined;
  const text = textParts(message.content, ['text'])?.replace(REMINDER, '').trim();
  if (!text || CLAUDE_NOT_WORDS.test(text)) return undefined;
  return slashCommand(text);
};

/** A link as the user typed it: Codex escapes its punctuation. */
const unescapeLinks = (text: string): string => text.replace(/https?\\?:\S+/g, (link) => link.replace(/\\([^\w\s\\])/g, '$1'));

/** An answer to a question the Agent asked, with the question; any other text as it is. */
const codexText = (text: string): string => {
  const reply = QUESTION_REPLY.exec(text)?.[1];
  if (reply === undefined) return unescapeLinks(text);
  try {
    const answers: unknown = JSON.parse(reply);
    const said = (Array.isArray(answers) ? answers : []).filter(isRecord).filter((a) => typeof a.answer === 'string' && a.answer.trim());
    if (said.length) return said.map((a) => (typeof a.question === 'string' && a.question.trim() ? `${a.question.trim()}\n> ` : '') + (a.answer as string).trim()).join('\n\n');
  } catch {
    // not the JSON it usually is: kept as the user's text
  }
  return text;
};

const codexEvent = (line: Record<string, unknown>): string | undefined => {
  const payload = line.payload;
  if (line.type !== 'event_msg' || !isRecord(payload) || payload.type !== 'user_message') return undefined;
  return typeof payload.message === 'string' && payload.message.trim() ? codexText(payload.message.trim()) : undefined;
};

const codexMessage = (line: Record<string, unknown>): string | undefined => {
  const item = line.type === 'response_item' && isRecord(line.payload) ? line.payload : line;
  if (item.type !== 'message' || item.role !== 'user') return undefined;
  const text = textParts(item.content, ['input_text', 'text'])?.trim();
  return text && !CODEX_NOT_WORDS.test(text) ? codexText(text) : undefined;
};

/** The JSON lines of a transcript, one at a time from its start, until `visit` says it has enough. */
const scanLines = (jsonl: string, visit: (line: Record<string, unknown>) => boolean): void => {
  let start = 0;
  for (let n = 0; n < MAX_LINES_SCANNED && start < jsonl.length; n++) {
    const end = jsonl.indexOf('\n', start);
    const raw = jsonl.slice(start, end < 0 ? jsonl.length : end);
    start = end < 0 ? jsonl.length : end + 1;
    let value: unknown;
    try {
      value = raw.trim() ? JSON.parse(raw) : undefined;
    } catch {
      value = undefined; // a broken line is skipped, as a reader of the transcript would
    }
    if (isRecord(value) && visit(value)) return;
  }
};

/** Whether this line is the Agent running `popost feedback` (Claude Code: a tool_use part; Codex, WorkBuddy: a call item; others: tool_calls). */
const runsFeedback = (line: Record<string, unknown>): boolean => {
  const message = line.type === 'assistant' && isRecord(line.message) ? line.message : undefined;
  const item = line.type === 'response_item' && isRecord(line.payload) ? line.payload : line;
  const calls: unknown[] = message
    ? (Array.isArray(message.content) ? message.content : []).filter((part) => isRecord(part) && part.type === 'tool_use').map((part) => (part as Record<string, unknown>).input)
    : ['function_call', 'custom_tool_call', 'local_shell_call'].includes(String(item.type))
      ? [item.arguments ?? item.input ?? item.action]
      : toolCallInputs(line);
  return calls.some((call) => FEEDBACK_CALL.test((typeof call === 'string' ? call : JSON.stringify(call ?? '')).replace(/\\n/g, '\n')));
};

type Pick = (line: Record<string, unknown>) => string | undefined;

/**
 * The first messages `pick` finds, up to the report: the message before the first `popost feedback` call asked for the
 * report, so it and everything after it are left out (unless nothing else was said).
 */
const firstWords = (jsonl: string, pick: Pick): string[] => {
  const found: string[] = [];
  scanLines(jsonl, (line) => {
    if (runsFeedback(line)) {
      if (found.length > 1) found.pop();
      return true;
    }
    const words = pick(line);
    if (words) found.push(words);
    return false;
  });
  return found.slice(0, REQUEST_MESSAGES);
};

/** At most `max` UTF-16 units, cut at a whole code point, with an ellipsis when cut. */
export const cutText = (text: string, max: number): string => {
  if (text.length <= max) return text;
  let out = '';
  for (const ch of text) {
    if (out.length + ch.length > max - 1) break;
    out += ch;
  }
  return out.trimEnd() + '…';
};

/** How each transcript says the user's words; the first way that finds some counts. */
const PICKS: Readonly<Partial<Record<TranscriptFormat, readonly Pick[]>>> = {
  'claude-code-jsonl': [claudeWords],
  'codex-jsonl': [codexEvent, codexMessage],
  'workbuddy-jsonl': [workbuddyWords],
  'antigravity-jsonl': [antigravityWords],
  'chat-jsonl': [chatWords],
};
/** A file --transcript named: told by its lines. WorkBuddy's look like Codex's older ones, so they are tried first. */
const ANY: readonly Pick[] = [claudeWords, workbuddyWords, antigravityWords, codexEvent, codexMessage, chatWords];

const wordsOf = (jsonl: string, format: TranscriptFormat): string[] => {
  for (const pick of PICKS[format] ?? ANY) {
    const words = firstWords(jsonl, pick);
    if (words.length) return words;
  }
  return [];
};

/** The user's first words in a cleaned transcript; undefined for a plain-text transcript or when there are none. */
export const extractRequest = (cleanedText: string, format: TranscriptFormat): string | undefined => {
  if (format === 'text') return undefined;
  const words = wordsOf(cleanedText, format);
  return words.length ? cutText(words.join(SEPARATOR), REQUEST_MAX_CHARS) : undefined;
};
