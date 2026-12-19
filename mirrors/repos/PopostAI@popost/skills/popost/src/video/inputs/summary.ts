/**
 * The summary of the inputs, for the agent's one message to the user: per clip or picture the prompt as it is sent,
 * its references by name, the model, resolution, seconds, aspect ratio and credits; the voice with its lines; totals.
 * As data (summary.json) and as text ready to paste (summary.md). Labels are English or Chinese (`--lang`).
 *
 * Two versions of a text. A model that takes prompts in the user's language is sent what the user reads: one text.
 * A model whose prompts are English (`promptLanguage: "en"` in the model list) is sent English, and a user who writes
 * another language is shown a faithful version in their language first, with the sent text underneath. The program
 * cannot translate: the agent supplies that version (popost video inputs translate), bound to the hash of the sent
 * text, so a changed prompt asks for it again; until then the summary marks it as missing.
 */
import { sha256 } from '../../core/util';
import { msg } from '../../i18n';
import type { PromptPolicy } from '../prompt-lang';
import type { Gathered, ShownClip, ShownVoice } from './collect';
import type { DisplayText } from './record';

/** The script most of a text is written in: enough to tell whether it can be the user's language. */
export const scriptOf = (text: string): 'han' | 'kana' | 'hangul' | 'cyrillic' | 'arabic' | 'latin' => {
  const count = (re: RegExp): number => (text.match(re) ?? []).length;
  const letters = count(/\p{L}/gu) || 1;
  if (count(/[぀-ヿ]/g) / letters > 0.1) return 'kana';
  if (count(/[가-힯]/g) / letters > 0.3) return 'hangul';
  if (count(/\p{Script=Han}/gu) / letters > 0.3) return 'han';
  if (count(/\p{Script=Cyrillic}/gu) / letters > 0.3) return 'cyrillic';
  if (count(/\p{Script=Arabic}/gu) / letters > 0.3) return 'arabic';
  return 'latin';
};

const SCRIPT_OF_LANG: Readonly<Record<string, string>> = { zh: 'han', yue: 'han', ja: 'kana', ko: 'hangul', ru: 'cyrillic', uk: 'cyrillic', bg: 'cyrillic', ar: 'arabic', fa: 'arabic' };

/**
 * Whether a text sent in English needs a version in the user's language beside it: never for an English user; for any
 * other language unless the text is already written in that language's own script.
 */
export const needsDisplay = (text: string, lang: string | undefined, policy: PromptPolicy): boolean => {
  const base = (lang ?? '').toLowerCase().split('-')[0] ?? '';
  if (policy !== 'en' || !base || base === 'en' || !text.trim()) return false;
  return SCRIPT_OF_LANG[base] !== scriptOf(text);
};

/** Whether a text is plainly not in the user's language: written in another script than that language uses. */
export const otherScript = (text: string, lang: string | undefined): boolean => {
  const base = (lang ?? '').toLowerCase().split('-')[0] ?? '';
  return Boolean(base) && Boolean(text.trim()) && (SCRIPT_OF_LANG[base] ?? 'latin') !== scriptOf(text);
};

/** A text as the user is shown it: `display` first when there is one, `sent` always; displayMissing: a version in the user's language is owed. */
export interface ShownText { sent: string; display?: string; displayMissing?: true }

export const textHash = (text: string): string => sha256(text);

/** The version in the user's language of a sent text: the stored one while it renders this very text in this language. */
export const shownText = (sent: string, lang: string | undefined, policy: PromptPolicy, stored: DisplayText | undefined, script = false): ShownText => {
  if (!(script ? otherScript(sent, lang) : needsDisplay(sent, lang, policy))) return { sent };
  return stored && stored.sent === textHash(sent) && stored.lang === lang && stored.text.trim() ? { sent, display: stored.text } : { sent, displayMissing: true };
};

export interface SummaryItem extends Omit<ShownClip, 'prompt'> { prompt: ShownText; confirmed: boolean }
export interface SummaryVoice extends Omit<ShownVoice, 'lines'> { lines: string[]; script: ShownText; confirmed: boolean }

export interface Summary {
  version: 1;
  lang?: string;
  policy: PromptPolicy;
  model?: string;
  products: (Gathered['products'][number] & { confirmed: boolean })[];
  /** The facts of the product the user did not state, in one line, to correct or agree to. */
  inferred?: string;
  cast: (Gathered['cast'][number] & { confirmed: boolean })[];
  anchor?: Gathered['anchor'];
  sittings?: Gathered['sittings'];
  items: SummaryItem[];
  kept: string[];
  voices: SummaryVoice[];
  totals: { clips: number; pictures: number; seconds: number; credits: number; unpriced: number; balance?: number };
  sheets: string[];
  /** The keys whose text in the user's language is still owed. */
  displayMissing: string[];
  notes: string[];
}

export const summarize = (g: Gathered, o: { lang?: string; display?: Readonly<Record<string, DisplayText>>; confirmed?: Readonly<Record<string, string>>; items: Readonly<Record<string, string>>; inferred?: string; sheets: string[] }): Summary => {
  const done = (key: string): boolean => o.confirmed?.[key] !== undefined && o.confirmed[key] === o.items[key];
  const items = g.clips.map(({ prompt, ...c }): SummaryItem => ({ ...c, prompt: shownText(prompt, o.lang, g.policy, o.display?.[c.key]), confirmed: done(c.key) }));
  // A script in another language than the user writes (an English advertisement for a Chinese user) is shown in both too.
  const voices = g.voices.map((v): SummaryVoice => ({ ...v, script: shownText(v.lines.join('\n'), o.lang, g.policy, o.display?.[v.key], true), confirmed: done(v.key) }));
  // Under "user" the prompt is what the user reads: one written in another script than their language is said, not translated.
  const stray = g.policy === 'user' ? g.clips.filter((c) => otherScript(c.what, o.lang)).map((c) => c.file) : [];
  const priced = [...items.map((i) => i.credits), ...voices.map((v) => v.credits)];
  return {
    version: 1, ...(o.lang ? { lang: o.lang } : {}), policy: g.policy, ...(g.model ? { model: g.model } : {}),
    products: g.products.map((p) => ({ ...p, confirmed: done(p.key) })), ...(o.inferred ? { inferred: o.inferred } : {}),
    cast: g.cast.map((c) => ({ ...c, confirmed: done(c.key) })), ...(g.anchor ? { anchor: g.anchor } : {}), ...(g.sittings.length ? { sittings: g.sittings } : {}),
    items, kept: g.kept, voices,
    totals: {
      clips: items.filter((i) => i.kind === 'video').length, pictures: items.filter((i) => i.kind === 'image').length,
      seconds: items.reduce((n, i) => n + (i.kind === 'video' ? i.seconds ?? 0 : 0), 0),
      credits: priced.reduce((n: number, c) => n + (c ?? 0), 0), unpriced: priced.filter((c) => c === null).length,
      ...(g.balance !== undefined ? { balance: g.balance } : {}),
    },
    sheets: o.sheets, displayMissing: [...items.filter((i) => i.prompt.displayMissing).map((i) => i.key), ...voices.filter((v) => v.script.displayMissing).map((v) => v.key)],
    notes: [...g.notes, ...(stray.length ? ['The prompt of ' + stray.join(', ') + ' is not written in the language of the conversation (' + o.lang + '). This model takes prompts in the user\'s language, and the user confirms the prompt as it is sent: write it in their language (model ids, file names, brand names and text printed on the product stay as they are).'] : [])],
  };
};

/** The summary with the display texts as they are stored now (after `inputs translate`). */
export const withDisplay = (s: Summary, display: Readonly<Record<string, DisplayText>>): Summary => {
  const items = s.items.map((i) => ({ ...i, prompt: shownText(i.prompt.sent, s.lang, s.policy, display[i.key]) }));
  const voices = s.voices.map((v) => ({ ...v, script: shownText(v.script.sent, s.lang, s.policy, display[v.key], true) }));
  return { ...s, items, voices, displayMissing: [...items.filter((i) => i.prompt.displayMissing).map((i) => i.key), ...voices.filter((v) => v.script.displayMissing).map((v) => v.key)] };
};

const credits = (n: number | null, note?: string): string => (n === null ? msg('price ', '价格') + (note ?? msg('unknown', '未知')) : n + msg(' credits', ' 积分'));
const state = (ok: boolean): string => (ok ? msg('confirmed', '已确认') : msg('to confirm', '待确认'));
const quoted = (text: string): string => text.split('\n').map((l) => '> ' + l).join('\n');

const textBlock = (t: ShownText, label: string): string[] => t.display
  ? [quoted(t.display), '', msg('As sent to the model (' + label + '):', '实际发送给模型的原文（' + label + '）：'), quoted(t.sent)]
  : [...(t.displayMissing ? [msg('**[A version in the user\'s language is missing: write one with `popost video inputs translate` before showing this.]**', '**［缺少用户语言的版本：展示前先用 `popost video inputs translate` 写入。］**'), ''] : []), quoted(t.sent)];

/** The summary as text for the agent's message. */
export const summaryText = (s: Summary): string => {
  const out: string[] = ['# ' + msg('Inputs to confirm before anything is generated', '生成前请确认的输入内容'), ''];
  const t = s.totals;
  out.push(msg('**Total: ', '**合计：') + t.credits + msg(' credits', ' 积分') + '**' + (t.unpriced ? msg(' (plus ' + t.unpriced + ' item(s) without a known price)', '（另有 ' + t.unpriced + ' 项价格未知）') : '')
    + ' · ' + t.clips + msg(' clip(s), ', ' 个视频片段，') + t.seconds + msg(' s', ' 秒') + ' · ' + t.pictures + msg(' picture(s)', ' 张图片') + ' · ' + s.voices.length + msg(' voice(s)', ' 个配音')
    + (t.balance !== undefined ? ' · ' + msg('balance ', '余额 ') + t.balance : ''), '');
  if (s.sheets.length) out.push(msg('Input sheet (show it with this text): ', '输入总览图（与本文一起展示）：') + s.sheets.join(', '), '');
  if (s.products.length) {
    out.push('## ' + msg('Product', '商品'), '');
    for (const p of s.products) {
      out.push('- **' + p.id + '** (' + state(p.confirmed) + '): ' + p.what);
      for (const x of p.pictures) out.push('  - ' + msg('picture sent: ', '发送的图片：') + x.file + (x.original ? msg(' (a crop of ', '（裁剪自 ') + x.original + msg(', box ', '，区域 ') + x.crop + msg(')', '）') : msg(' (the user\'s picture, whole)', '（用户原图，未裁剪）')));
    }
    if (s.inferred) out.push('', s.inferred);
    out.push('');
  }
  if (s.cast.length || s.anchor) {
    out.push('## ' + msg('People', '出镜人物'), '');
    for (const c of s.cast) out.push('- **' + c.id + '** (' + state(c.confirmed) + '): ' + c.description + (c.picture ? ' · ' + msg('picture: ', '图片：') + c.picture : ' · ' + (c.note ?? '')));
    if (s.anchor) out.push('- ' + s.anchor.note + ': ' + s.anchor.file);
    out.push('');
  }
  if (s.sittings?.length) {
    out.push('## ' + msg('Filmed in one sitting', '同一场拍摄'), '');
    for (const x of s.sittings) out.push('- **' + x.id + '**: ' + x.shares + ' · ' + (x.picture ? msg('picture: ', '图片：') + x.picture : msg('a frame of ', '取自 ') + (x.frame?.clip ?? '') + msg(' once it is made', ' 生成后的一帧')) + ' · ' + x.files.join(', '));
    out.push('');
  }
  if (s.items.length) out.push('## ' + msg('Clips and pictures to generate', '待生成的视频片段和图片'), '');
  s.items.forEach((i, n) => {
    const spec = [i.model ? msg('model ', '模型 ') + i.model : '', i.resolution ?? '', i.seconds !== undefined && i.kind === 'video' ? i.seconds + msg(' s', ' 秒') : '', i.aspect ?? '', credits(i.credits, i.priceNote)].filter(Boolean).join(' · ');
    out.push('### ' + (n + 1) + '. ' + i.file + ' (' + state(i.confirmed) + ')', '', spec, '');
    if (i.pictures.length) out.push(msg('Pictures sent with it: ', '随请求发送的图片：') + i.pictures.map((p) => p.name + ' = ' + p.file + ' (' + p.role + ')').join('; '));
    if (i.sounds.length) out.push(msg('Sounds sent with it: ', '随请求发送的声音：') + i.sounds.join(', '));
    if (i.clips.length) out.push(msg('Clips sent with it: ', '随请求发送的视频：') + i.clips.join(', '));
    for (const note of i.notes) out.push(msg('Note: ', '说明：') + note);
    out.push('', msg('Prompt:', '提示词：'), ...textBlock(i.prompt, 'prompt'), '');
  });
  if (s.kept.length) out.push(msg('Already made, not generated again: ', '已有文件，不会重新生成：') + s.kept.join(', '), '');
  if (s.voices.length) out.push('## ' + msg('Voice', '配音'), '');
  for (const v of s.voices) {
    out.push('- **' + v.speaker + '** (' + state(v.confirmed) + '): ' + (v.name ? v.name + ' (' + v.voice + (v.id ? ', id ' + v.id : '') + ')' : v.voice) + (v.language ? ' · ' + v.language : '') + ' · ' + msg('speed ', '语速 ') + v.speed + ' · ' + credits(v.credits, v.priceNote));
    if (v.sample) out.push('  - ' + msg('Listen: ', '试听：') + v.sample.file + ' (' + v.sample.from + ')');
    if (v.paidSample) out.push('  - ' + msg('No free sample. A one-sentence sample ("', '没有免费试听。一句话的试听（“') + v.paidSample.text + msg('") would cost ', '”）需要 ') + (v.paidSample.credits ?? '?') + msg(' credits; made only if you ask for it.', ' 积分；只有你要求时才会生成。'));
    if (v.note) out.push('  - ' + v.note);
    if (v.lines.length) out.push('', msg('Script:', '台词：'), ...textBlock(v.script, 'script'), '');
  }
  if (s.notes.length) out.push('## ' + msg('Notes', '说明'), '', ...s.notes.map((n) => '- ' + n), '');
  out.push(msg('Reply yes to go on, or say what to change. Nothing has been generated or charged.', '回复“可以”即开始生成，或告诉我要改什么。目前没有生成任何内容，也没有扣费。'));
  return out.join('\n') + '\n';
};
