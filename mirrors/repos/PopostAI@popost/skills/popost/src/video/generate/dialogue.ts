/**
 * Lines a person says in a generated clip, with their times. The integrated video models speak lines written into
 * the prompt, with matching mouths, and keep to times given as "0.0-2.3 s ... says": so a request names the lines, who
 * says each, and their language, and this program writes the times and the dialogue block of the prompt. The times
 * come from the template: a line names the beat it re-makes ("beat"), the clip starts where a shot of the template
 * starts ("shot", from 1; default: the shot in which the first named beat begins), and a line's slot is its beat's
 * time counted from that shot's start. A fill then shows the clip from "in": 0 in that shot, and the person speaks
 * where the reference's did. Seconds written by hand ("at", "to") are for a project without a template's beats only.
 * Everything here is checked before a clip is paid for. Pure.
 */
import { pl } from '../prompt-lang';
import { OVERRUN, spokenChars, type Pace } from '../retarget/pace';
import { error } from '../project/check-common';
import type { Problem } from '../types';

/** One line of a request: who says what, in which beat of the template (or, without beats, from when to when in the clip). */
export interface SpeechLine { speaker: string; text: string; beat?: number; at?: number; to?: number; offscreen?: boolean }
/** Native speech with timed lines: the model speaks them, lips and voice made together. */
export interface DialogueSpeech {
  mode: 'native'; language: string; lines: SpeechLine[]; shot?: number;
  /**
   * "line": the clip starts with its first line (a short lead before its beat), not with the shot that beat is in: a
   * take that begins in the middle of a shot, where a longer run of speech was cut for the model's longest clip.
   */
  start?: 'line';
  /** A delivery the user asked for (speech-budget.ts): "slow", or characters a second, with their words in paceAsked. */ pace?: 'slow' | number; paceAsked?: string;
}
/** A line with its slot in the clip, in seconds from the clip's first frame. */
export interface TimedLine { speaker: string; text: string; at: number; to: number; beat?: number; offscreen?: true }
export interface TimedDialogue { mode: 'native'; language: string; lines: TimedLine[] }

/** What the times are read from: the template's shots and beats on its clock, and how fast its speaker spoke. */
export interface BeatTimes {
  fps: number;
  /** The frame each shot starts at. */
  shots: readonly number[];
  beats: readonly { start: number; end: number; speech?: 'on-camera' }[];
  /** true: the template says which beats are said on camera (a template saved with the kinds of its speech). */
  kinds: boolean;
  pace?: Pace;
  /** The length of the template in frames (the end of its last shot); absent in times built before it was kept. */
  frames?: number;
}

export const isDialogue = (v: unknown): v is DialogueSpeech =>
  typeof v === 'object' && v !== null && (v as DialogueSpeech).mode === 'native' && Array.isArray((v as DialogueSpeech).lines);

const NAMES: Readonly<Record<string, string>> = {
  en: 'English', 'en-us': 'American English', 'en-gb': 'British English', 'en-au': 'Australian English', 'en-in': 'Indian English',
  zh: 'Mandarin Chinese', 'zh-cn': 'Mandarin Chinese', 'zh-hans': 'Mandarin Chinese', 'zh-tw': 'Mandarin Chinese as spoken in Taiwan', 'zh-hk': 'Cantonese', yue: 'Cantonese',
  ja: 'Japanese', ko: 'Korean', es: 'Spanish', 'es-mx': 'Mexican Spanish', pt: 'Portuguese', 'pt-br': 'Brazilian Portuguese', fr: 'French', de: 'German', it: 'Italian',
  ru: 'Russian', ar: 'Arabic', hi: 'Hindi', id: 'Indonesian', ms: 'Malay', th: 'Thai', vi: 'Vietnamese', tr: 'Turkish', nl: 'Dutch', pl: 'Polish', fil: 'Filipino',
};
const TAG = /^[A-Za-z]{2,3}(-[A-Za-z0-9]{2,8})*$/;
/** Languages written in Han characters, kana or hangul. */
const WIDE_LANGUAGES = ['zh', 'yue', 'ja', 'ko'];
const WIDE = /[\u{3040}-\u{30ff}\u{3400}-\u{9fff}\u{ac00}-\u{d7af}]/u;

const NAMES_ZH: Readonly<Record<string, string>> = {
  en: '英语', 'en-us': '美式英语', 'en-gb': '英式英语', 'en-au': '澳式英语', 'en-in': '印度英语',
  zh: '中文', 'zh-cn': '中文', 'zh-hans': '中文', 'zh-tw': '台湾中文', 'zh-hk': '粤语', yue: '粤语',
  ja: '日语', ko: '韩语', es: '西班牙语', 'es-mx': '墨西哥西班牙语', pt: '葡萄牙语', 'pt-br': '巴西葡萄牙语', fr: '法语', de: '德语', it: '意大利语',
  ru: '俄语', ar: '阿拉伯语', hi: '印地语', id: '印尼语', ms: '马来语', th: '泰语', vi: '越南语', tr: '土耳其语', nl: '荷兰语', pl: '波兰语', fil: '菲律宾语',
};

/** A language tag in plain words ("en-US": "American English"); a tag the list does not know is said as it is. */
export const languageName = (tag: string): string => {
  const t = tag.trim().toLowerCase();
  return NAMES[t] ?? NAMES[t.split('-')[0] ?? ''] ?? tag.trim();
};

/** Chinese label for a language tag ("zh-CN": "中文" — never forces standard broadcast Mandarin over a speaker's real accent). */
export const languageNameZh = (tag: string): string => {
  const t = tag.trim().toLowerCase();
  return NAMES_ZH[t] ?? NAMES_ZH[t.split('-')[0] ?? ''] ?? languageName(tag);
};

export const wideLanguage = (tag: string): boolean => WIDE_LANGUAGES.includes(tag.trim().toLowerCase().split('-')[0] ?? '');
/** Whether most of a line's characters are Han, kana or hangul. */
export const wideText = (text: string): boolean => {
  const chars = spokenChars(text);
  return chars.filter((c) => WIDE.test(c)).length * 2 >= chars.length;
};

/**
 * The fastest a line may have to be said: OVERRUN times the reference speaker's pace when it was measured in the
 * line's script, else OVERRUN times an ordinary pace (characters a second, counted as spokenChars counts them).
 */
export const ORDINARY_PACE = { wide: 5, latin: 15 } as const;
export const fastestPace = (text: string, pace?: Pace): number => {
  const wide = wideText(text);
  const measured = pace && pace.charactersPerSecond > 0 && wideLanguage(pace.language) === wide ? pace.charactersPerSecond : undefined;
  return OVERRUN * (measured ?? (wide ? ORDINARY_PACE.wide : ORDINARY_PACE.latin));
};

const r2 = (v: number): number => Math.round(v * 100) / 100;
const quote = (t: string): string => '"' + t.replace(/"/g, "'") + '"';

/** The shot (from 0) in which a frame lies. */
const shotAt = (shots: readonly number[], frame: number): number => Math.max(0, shots.reduce((k, start, i) => (start <= frame ? i : k), 0));

/** The first shot of the clip (from 0): the one the request names, else the one its first named beat begins in. */
const firstShot = (s: DialogueSpeech, times: BeatTimes): number | undefined => {
  if (s.shot !== undefined) return Number.isInteger(s.shot) && s.shot >= 1 && s.shot <= times.shots.length ? s.shot - 1 : undefined;
  const beats = s.lines.flatMap((l) => (Number.isInteger(l.beat) && times.beats[l.beat as number] ? [times.beats[l.beat as number]?.start ?? 0] : []));
  return beats.length ? shotAt(times.shots, Math.min(...beats)) : 0;
};

/**
 * The shots of the template (from 1) a clip with timed lines plays over when it is placed as its lines ask: from its
 * first shot for as long as the clip lasts. Undefined when the lines name no shot or beat of a template.
 */
export const shotsPlayed = (s: DialogueSpeech, times: BeatTimes | undefined, seconds: number | undefined): number[] | undefined => {
  if (!times || isFreeForm(s, times)) return undefined;
  const shot = firstShot(s, times);
  if (shot === undefined) return undefined;
  const start = times.shots[shot] ?? 0;
  const end = start + (seconds ?? 0) * times.fps;
  return times.shots.flatMap((at, k) => (k === shot || (at > start && at < end) ? [k + 1] : []));
};

/**
 * A free-form speaking clip (no template's beats, no seconds written): its lines get slots by an estimate of the
 * speaking rate, one after another: a third of a second before the first line and between lines, each line at an
 * ordinary pace (ORDINARY_PACE), never under 0.8 s. The clip is sized from them (estimatedSeconds); what the person
 * really says when is measured after the clip is made (sound/speech-check.ts), and the mix follows the measurement.
 */
export const ESTIMATE = { lead: 0.3, gap: 0.35, least: 0.8, tail: 0.5 } as const;

/** true: no line names a beat or seconds, and no template gives beats: the slots are estimated. */
export const isFreeForm = (s: DialogueSpeech, times: BeatTimes | undefined): boolean =>
  !(times?.beats.length) && s.lines.length > 0 && s.lines.every((l) => l && l.beat === undefined && l.at === undefined && l.to === undefined);

export const estimatedLines = (s: DialogueSpeech): TimedLine[] => {
  let t: number = ESTIMATE.lead;
  return s.lines.map((l) => {
    const text = typeof l.text === 'string' ? l.text : '';
    const length = Math.max(ESTIMATE.least, spokenChars(text).length / (wideText(text) ? ORDINARY_PACE.wide : ORDINARY_PACE.latin));
    const line: TimedLine = { speaker: l.speaker, text, at: r2(t), to: r2(t + length), ...(l.offscreen ? { offscreen: true } : {}) };
    t += length + ESTIMATE.gap;
    return line;
  });
};

/** The whole seconds a free-form clip needs for its lines: to the end of the last one and half a second more. */
export const estimatedSeconds = (s: DialogueSpeech): number => Math.ceil((estimatedLines(s).at(-1)?.to ?? 0) + ESTIMATE.tail - 1e-6);

/**
 * The frame of the template a clip with beats starts at: where its first shot starts, or where its first line's beat
 * starts when that is a little earlier. A reference cuts in the middle of a sentence as often as between two, so a
 * beat can begin a few frames before the shot most of it is said in; the clip of that shot ("shot") may say it, and
 * then starts with it. "A little": less than half of the beat. Undefined without a template or a first shot.
 */
export const clipZero = (s: DialogueSpeech, times: BeatTimes | undefined): number | undefined => {
  const shot = times ? firstShot(s, times) : undefined;
  if (!times || shot === undefined) return undefined;
  const start = times.shots[shot] ?? 0;
  const first = s.lines.flatMap((l) => (l && Number.isInteger(l.beat) && times.beats[l.beat as number] ? [times.beats[l.beat as number]] : []))[0];
  if (s.start === 'line' && first) return Math.max(Math.min(start, first.start), first.start - Math.round(ESTIMATE.lead * times.fps));
  return first && first.start < start && (start - first.start) * 2 < first.end - first.start ? first.start : start;
};

/** The lines with their slots in the clip; a line whose time cannot be told keeps none (the problems say why). */
export const timedLines = (s: DialogueSpeech, times: BeatTimes | undefined): (TimedLine | undefined)[] => {
  if (isFreeForm(s, times)) return estimatedLines(s);
  const shot = times ? firstShot(s, times) : undefined;
  const zero = clipZero(s, times) ?? 0;
  return s.lines.map((l): TimedLine | undefined => {
    const said = { speaker: l.speaker, text: l.text, ...(l.offscreen ? { offscreen: true as const } : {}) };
    if (l.beat !== undefined) {
      const b = times && shot !== undefined && Number.isInteger(l.beat) ? times.beats[l.beat] : undefined;
      return b && times ? { ...said, at: r2((b.start - zero) / times.fps), to: r2((b.end - zero) / times.fps), beat: l.beat } : undefined;
    }
    return typeof l.at === 'number' && typeof l.to === 'number' ? { ...said, at: r2(l.at), to: r2(l.to) } : undefined;
  });
};

/** The dialogue of a request with every line timed, or undefined when a line has no time (dialogueProblems says which). */
export const timedDialogue = (s: DialogueSpeech, times: BeatTimes | undefined): TimedDialogue | undefined => {
  const lines = timedLines(s, times);
  return lines.every((l): l is TimedLine => l !== undefined) ? { mode: 'native', language: s.language, lines } : undefined;
};

const EXAMPLE = '{"mode": "native", "language": "en-US", "lines": [{"speaker": "host", "text": "The exact words", "beat": 3}]}';

/**
 * What is wrong with the dialogue of one request, each with its fix: the language, the lines' shape, who speaks, the
 * times (a beat of the template, never seconds by hand when the template has beats), that each line can be said in
 * its slot, and that the lines follow one another inside the clip.
 */
export const dialogueProblems = (s: DialogueSpeech, o: { at: string; cast: readonly string[]; seconds?: number; times?: BeatTimes }): Problem[] => {
  const at = o.at + '.speech';
  const out: Problem[] = [];
  if (typeof s.language !== 'string' || !TAG.test(s.language.trim()))
    out.push(error(at + '.language', 'Lines a person says need their language, so that the model speaks it and not another: a tag such as en-US, zh-CN or ja.', 'Write "language": "<the language of the lines>", for example ' + EXAMPLE + '.'));
  if (!s.lines.length) return [...out, error(at + '.lines', '"lines" is empty: a clip with speech says at least one line.', 'Write the lines, for example ' + EXAMPLE + ', or remove "speech" for a clip nobody speaks in.')];
  const times = o.times;
  const hasBeats = (times?.beats.length ?? 0) > 0;
  const free = isFreeForm(s, times);
  if (s.shot !== undefined && !(times && Number.isInteger(s.shot) && s.shot >= 1 && s.shot <= times.shots.length))
    out.push(error(at + '.shot', '"shot" is the shot of the template the clip starts at, from 1' + (times ? ' to ' + times.shots.length : ' (it needs the template: --template <dir>)') + '; it is ' + JSON.stringify(s.shot) + '.', 'Write the number of the shot this clip fills first, or remove "shot": the clip then starts with the shot its first line\'s beat begins in.'));
  if (s.start !== undefined && s.start !== 'line')
    out.push(error(at + '.start', '"start" is "line" for a clip that begins with its first line in the middle of a shot; it is ' + JSON.stringify(s.start) + '.', 'Write "start": "line", or remove it: the clip then starts with the shot its first line\'s beat begins in.', ['line']));
  s.lines.forEach((l, i) => {
    const where = at + '.lines[' + i + ']';
    if (!l || typeof l !== 'object' || typeof l.text !== 'string' || !l.text.trim() || typeof l.speaker !== 'string' || !l.speaker.trim()) {
      out.push(error(where, 'A line says who speaks and the exact words.', 'Write {"speaker": "<a role of this clip\'s cast>", "text": "The exact words", "beat": <the beat it re-makes>}.'));
      return;
    }
    if (l.offscreen !== undefined && typeof l.offscreen !== 'boolean') out.push(error(where + '.offscreen', 'Offscreen is a boolean.', 'Set it to true only for dialogue heard from outside the frame.'));
    if (l.offscreen !== true && !o.cast.includes(l.speaker)) out.push(error(where + '.speaker', 'The speaker ' + quote(l.speaker) + ' is not in this clip\'s "cast" (' + (o.cast.join(', ') || 'empty') + ').', 'Name a role of the cast, or add the role to "cast" (cast.json has the roles).'));
    if (typeof s.language === 'string' && TAG.test(s.language.trim()) && spokenChars(l.text).length && wideLanguage(s.language) !== wideText(l.text))
      out.push(error(where + '.text', 'The line ' + quote(l.text) + ' is not written in the script of its language (' + languageName(s.language) + ').', 'Write the line in ' + languageName(s.language) + ', or correct "language" to the language the line is in.'));
    const timed = l.at !== undefined || l.to !== undefined;
    if (l.beat !== undefined && timed) out.push(error(where, 'A line names its beat or, without a template\'s beats, its seconds: not both.', 'Remove "at" and "to": the program takes the times from the beat.'));
    else if (l.beat !== undefined) {
      if (!times) out.push(error(where + '.beat', 'The time of beat ' + JSON.stringify(l.beat) + ' is the template\'s, and no template was given.', 'Run the command with --template <the template directory>.'));
      else if (!Number.isInteger(l.beat) || !times.beats[l.beat]) out.push(error(where + '.beat', 'The template has no beat ' + JSON.stringify(l.beat) + ' (its beats are 0 to ' + (times.beats.length - 1) + ').', 'Write the number of the beat this line re-makes, as timeline.md and TEMPLATE.md number them.'));
      else if (l.offscreen === true && times.beats[l.beat]?.speech === 'on-camera') out.push(error(where + '.beat', 'This reference beat has a visible speaker.', 'Use a visible cast role for this beat and move the offscreen line to its own original beat.'));
      else if (times.kinds && !l.offscreen && times.beats[l.beat]?.speech !== 'on-camera') out.push(error(where + '.beat', 'Beat ' + l.beat + ' is not said on camera in the reference: no person of a clip says it.', 'Name only beats TEMPLATE.md marks "on camera"; narration is the voice-over\'s (the fill\'s "voice").'));
    } else if (hasBeats) out.push(error(where, 'A line of a video made from a template names the beat it re-makes; its time is the program\'s, not written by hand.', 'Write "beat": <the number of its beat> and remove "at" and "to".'));
    else if (!free && !(typeof l.at === 'number' && typeof l.to === 'number' && l.at >= 0 && l.to > l.at)) out.push(error(where, 'Without a template\'s beats the lines of a clip either all say when they are spoken ("at" and "to" in seconds, "to" after "at") or none does: the program then gives them slots by an ordinary speaking rate.', 'Write "at": 0.5, "to": 2.8 on every line, or remove "at" and "to" from all of them.'));
  });
  if (out.length) return out;
  const lines = timedLines(s, times);
  if (o.seconds === undefined) out.push(error(o.at + '.seconds', 'A clip with lines says how long it is.', free ? 'Write "seconds": ' + estimatedSeconds(s) + ' (what these lines take at an ordinary speaking rate), or more.' : 'Write "seconds": the length of the clip, at least to the end of its last line.'));
  lines.forEach((l, i) => {
    if (!l) return;
    const where = at + '.lines[' + i + ']', prev = lines[i - 1];
    if (l.at < 0) { out.push(error(where, 'Line ' + i + (l.beat !== undefined ? ' (beat ' + l.beat + ')' : '') + ' begins ' + (-l.at).toFixed(2) + ' s before the clip does.', 'Start the clip at an earlier shot ("shot": the number of the shot the beat begins in), or give the line to the clip of that shot. (A first line may begin before its clip\'s shot by less than half of its beat: the clip then starts with it.)')); return; }
    if (prev && l.at < prev.to - 0.01) out.push(error(where, 'Line ' + i + ' begins at ' + l.at.toFixed(2) + ' s, before line ' + (i - 1) + ' ends (' + prev.to.toFixed(2) + ' s): the lines of a clip follow one another.', 'Write the lines in the order they are said, each in a beat of its own.'));
    if (o.seconds !== undefined && l.to > o.seconds + 0.01) out.push(error(where, 'Line ' + i + ' ends at ' + l.to.toFixed(2) + ' s; the clip is ' + o.seconds + ' s long.', 'Ask for a clip of at least ' + Math.ceil(l.to) + ' s, or give the line to the clip of the next shot.'));
    const chars = spokenChars(l.text).length, slot = l.to - l.at, most = Math.floor(fastestPace(l.text, times?.pace) * slot);
    if (slot > 0 && chars > most) out.push(error(where + '.text', 'Line ' + i + ' has ' + chars + ' characters for a slot of ' + slot.toFixed(2) + ' s: nobody says that in the time (about ' + most + ' at most).', 'Shorten it to about ' + most + ' characters, or move words to the line of a neighbouring beat.'));
  });
  return out;
};

/** The beats the lines of a list of requests name, each with the files that name it. */
export const beatsCovered = (requests: readonly { file?: string; speech?: unknown }[]): Map<number, string[]> => {
  const out = new Map<number, string[]>();
  for (const r of requests) {
    if (!isDialogue(r.speech)) continue;
    for (const l of r.speech.lines) if (l && Number.isInteger(l.beat)) out.set(l.beat as number, [...(out.get(l.beat as number) ?? []), String(r.file)]);
  }
  return out;
};

/**
 * Every beat the reference said on camera is said by exactly one clip: a beat two clips say, and a beat no clip of
 * the list (or of the project already: covered) says. A person who speaks on camera in the reference speaks on camera
 * in the re-make; leaving the line to a voice-over is not a way to make it.
 */
export const coverageProblems = (requests: readonly { file?: string; speech?: unknown }[], times: BeatTimes, covered: ReadonlySet<number> = new Set()): Problem[] => {
  const named = beatsCovered(requests);
  const twice = [...named.entries()].filter(([beat, files]) => files.length > 1 || covered.has(beat));
  const open = times.beats.flatMap((b, i) => (b.speech === 'on-camera' && !named.has(i) && !covered.has(i) ? [i] : []));
  return [
    ...twice.map(([beat, files]) => error('speech.lines', 'Beat ' + beat + ' is said by more than one clip (' + [...new Set(files)].join(', ') + (covered.has(beat) ? ', and a clip already in the project' : '') + ').', 'Give every beat to one clip.')),
    ...(open.length ? [error('speech.lines', 'No clip says the on-camera beat' + (open.length === 1 ? ' ' : 's ') + open.join(', ') + ': in the reference a visible person says ' + (open.length === 1 ? 'it' : 'them') + ', so the person of the re-make does too.',
      'Give each of these beats to the clip of its shot: "speech": {"mode": "native", "language": "...", "lines": [{"speaker": "...", "text": "...", "beat": ' + open[0] + '}]} (video-performers.md). Never replace a speaking person with silent footage and a voice-over; when the clips cost more than is left of the budget, stop and tell the user the price.')] : []),
  ];
};

/** The sentence that keeps music out of a clip of a video whose music is one separate track. */
export const NO_MUSIC = ' No background music and no score in this clip: only the ambient sound of the scene, its sound effects and any dialogue. The music of the video is a separate track.';

const stamp = (seconds: number): string => seconds.toFixed(1);

/** The dialogue block of a prompt: the language in plain words, native lip-synced speech, each line with its time, and what must not be heard or seen. English whatever the lines' language; the lines are verbatim. */
/** NO_MUSIC in the language of the prompt. */
export const noMusic = (): string => pl(NO_MUSIC, ' 本片段没有背景音乐，也没有配乐：只有场景的环境声、音效和对白。视频的音乐是单独的一条音轨。');

export const dialoguePrompt = (d: TimedDialogue): string => {
  const speakers = [...new Set(d.lines.map((l) => l.speaker))];
  if (d.lines.some((line) => line.offscreen)) {
    const zh = pl('', 'zh');
    const timeline = d.lines.map((line) => {
      const role = line.offscreen ? (zh ? '（画外，不出镜）' : ' (off camera, heard only)') : (zh ? '（出镜，对口型）' : ' (visible, lip-synced)');
      return stamp(line.at) + '-' + stamp(line.to) + (zh ? ' 秒 ' : ' s ') + line.speaker + role + (zh ? ' 说 ' : ' says ') + JSON.stringify(line.text);
    }).join(zh ? '；' : '; ');
    return zh
      ? ' 用' + languageNameZh(d.language) + '按时间原生录制以下对白：' + timeline
        + '。画外说话人的声音来自镜头后方，画面不出现画外说话人。出镜人物只在自己的台词时对口型，听对方时自然反应。没有额外对白、旁白、字幕或屏幕文字。'
      : ' Record this native dialogue in ' + languageName(d.language) + ': ' + timeline
        + '. Off-camera speakers are heard from behind the camera and are never shown in those lines. Visible speakers lip-sync only to their own lines and react naturally while listening. No extra dialogue, narrator, captions or on-screen text.';
  }
  if (pl('', 'zh')) return ' 对白：用' + languageNameZh(d.language) + '原生说出，与画面同时录制并对好口型，' + (speakers.length === 1 ? speakers[0] + '的嘴' : '每个说话人的嘴') + '与' + (speakers.length === 1 ? '台词' : '各自的台词') + '完全同步。台词的时间线，从片段开始算起，单位为秒：'
    + d.lines.map((l) => stamp(l.at) + '-' + stamp(l.to) + ' 秒 ' + l.speaker + ' 说 ' + JSON.stringify(l.text)).join('；')
    + '。这些时间之外没有人说话，两句台词之间嘴保持闭合。没有其他对白，没有旁白，没有字幕或屏幕文字，没有配音，也没有翻译后的语音。生成的语音就是最终音频，之后不会被替换。';
  const lines = d.lines.map((l) => stamp(l.at) + '-' + stamp(l.to) + ' s ' + l.speaker + ' says ' + JSON.stringify(l.text)).join('; ');
  return ' Dialogue: native speech in ' + languageName(d.language) + ', recorded with the picture and lip-synced, the mouth of ' + (speakers.length === 1 ? speakers[0] : 'each speaker') + ' moving exactly with ' + (speakers.length === 1 ? 'the' : 'their own') + ' words. Timeline of the lines, in seconds from the start of the clip: ' + lines
    + '. Nobody speaks outside these times, and mouths rest closed between the lines. No other dialogue, no narrator, no captions or on-screen text, no dubbing and no translated speech. The generated speech is the final audio and is not replaced afterwards.';
};
