/**
 * The finished video's sound against the script, as a listener hears it. Every clip can have said its line and every
 * cut can lie in a pause, and the video still says a phrase twice: when one use of a take ends with the words the next
 * begins with, when a window plays a clip on into lines another shot says, when a file holds more than its line. So
 * the rendered video is transcribed whole and its words are held, in order, against the lines the project plays
 * (sound/soundtrack-script.ts): words said twice in a row where the script says them once, a line not heard or cut
 * off, and words no line has. Each finding names its time in the video, the segments playing then and their clips.
 * Matching is tolerant of a recogniser (sound/script-match.ts). Pure: the command hears the video and reads the files.
 */
import type { Problem } from '../types';
import { align, findRun, joinedTokens, lineFault, linesHeard, MIN_RUN_UNITS, runsOf, saidAgain, spokenTokens, unitsOf, type LineFault } from './script-match';

/** A line the finished video should say: where on the timeline (frames), by which use, of which clip. */
export interface ScriptLine {
  text: string;
  start: number;
  end: number;
  /** The use that says it: a segment or a window (its id), or an audio track. */
  use: string;
  file?: string;
  /** Its number in its clip's speech receipt (from 1). */
  line?: number;
  /** What the clip itself was heard saying in this line's place ('' when nothing); absent when not measured, and for a voice-over. */
  clipHeard?: string;
}

/**
 * A sound of the timeline that speaks: frames start .. end-1 of the video. heard: all its clip was heard saying;
 * source: how the use plays the clip (the second it starts at, its speed) and the clip's words in seconds of the clip.
 */
export interface SpeakingUse { id: string; file?: string; start: number; end: number; heard?: string; source?: { from: number; speed: number; words: readonly { text: string; start: number; end: number }[] } }

export interface ProjectScript { lines: ScriptLine[]; uses: SpeakingUse[] }

/** A word heard in the finished video, in frames of the video. */
export interface HeardWord { text: string; start: number; end: number }

export interface Timeline { fps: number; segments: readonly { id: string; start: number; end: number }[] }

export type FindingKind = 'repeat' | 'missing' | 'cut' | 'extra';

export interface SoundtrackFinding {
  kind: FindingKind;
  level: 'error' | 'warning';
  /** Where it is heard (or, for a line not heard, where it should be): seconds of the video. */
  seconds: number;
  words: string;
  segments: string[];
  files: string[];
  message: string;
  fix: string;
}

interface Token { t: string; start: number; end: number }

const AGAIN = ' Then render and run popost video speech-check <project> --final <render> again.';
const NO_TOOLS = 'A speaking clip is never cut into files with another tool: use the whole take and let each use play its own lines ("follow", video-project.md).';

const s2 = (frame: number, fps: number): string => (frame / fps).toFixed(2) + ' s';

const segmentsIn = (tl: Timeline, a: number, b: number): string[] => tl.segments.filter((s) => s.start < Math.max(b, a + 1) && s.end > a).map((s) => s.id);
const usesIn = (uses: readonly SpeakingUse[], a: number, b: number): SpeakingUse[] => uses.filter((u) => u.start < Math.max(b, a + 1) && u.end > a);
const useAt = (uses: readonly SpeakingUse[], frame: number): SpeakingUse | undefined => uses.find((u) => frame >= u.start && frame < u.end);
const filesOf = (uses: readonly SpeakingUse[]): string[] => [...new Set(uses.flatMap((u) => (u.file ? [u.file] : [])))];
const named = (u: SpeakingUse): string => '"' + u.id + '"' + (u.file ? ' (' + u.file + ')' : '');

/**
 * A transcriber's times of words said twice in a row are not exact (it may put both sayings on one side of the cut), so
 * the uses that may have said them are looked for this far around them, and told apart by what their clips say.
 */
const NEAR_SECONDS = 0.5;

const says = (u: SpeakingUse, run: readonly string[]): boolean => u.heard === undefined || findRun(spokenTokens(u.heard), run) >= 0;

/** Where a use says a run, from the words measured in its clip: the frame of the video and the second of the file; undefined when not known. */
const saidAt = (u: SpeakingUse, run: readonly string[], fps: number): { frame: number; seconds: number } | undefined => {
  if (!u.source) return undefined;
  const pieces = u.source.words.flatMap((w) => spokenTokens(w.text).map((t) => ({ t, start: w.start })));
  const text = pieces.map((x) => x.t);
  // The last saying the use plays: the words it ends with.
  let at = -1;
  for (let i = findRun(text, run); i >= 0; i = findRun(text, run, i + 1)) at = i;
  if (at < 0) return undefined;
  const seconds = (pieces[at] as { start: number }).start;
  const frame = u.start + Math.floor(((seconds - u.source.from) / u.source.speed) * fps);
  return frame > u.start && frame < u.end ? { frame, seconds } : undefined;
};

/** Words said twice in a row: the two sayings, who plays each, and whether one clip says both itself. */
const repeatFinding = (script: ProjectScript, tl: Timeline, first: readonly Token[], second: readonly Token[]): SoundtrackFinding => {
  const a0 = (first[0] as Token).start, a1 = (first[first.length - 1] as Token).end, b0 = (second[0] as Token).start, b1 = (second[second.length - 1] as Token).end;
  const run = second.map((x) => x.t), words = joinedTokens(run), fps = tl.fps, slack = Math.round(NEAR_SECONDS * fps);
  const near = usesIn(script.uses, a0 - slack, b1 + slack).sort((x, y) => x.start - y.start);
  const heard = 'At ' + s2(b0, fps) + ' of the video "' + words + '" is heard twice in a row (' + s2(a0, fps) + ' to ' + s2(a1, fps) + ', and again ' + s2(b0, fps) + ' to ' + s2(b1, fps) + ') where the script says it once';
  const base = { kind: 'repeat' as const, seconds: Math.round((b0 / fps) * 100) / 100, words };
  const own = near.find((u) => u.heard !== undefined && findRun(spokenTokens(u.heard), [...first, ...second].map((x) => x.t)) >= 0);
  if (own) return { ...base, level: 'warning', segments: segmentsIn(tl, a0, b1), files: filesOf([own]), message: heard + ': ' + named(own) + ' says it twice itself.',
    fix: 'Listen to it. When the take really says it twice, say so in the delivery notes, or end the use before the second saying and start the next after it at a pause. ' + NO_TOOLS };
  // Two uses in a row whose clips both say the words: the first ends with them, the second begins with them.
  const k = near.findIndex((u, i) => i + 1 < near.length && says(u, run) && says(near[i + 1] as SpeakingUse, run));
  if (k >= 0) {
    const one = near[k] as SpeakingUse, two = near[k + 1] as SpeakingUse;
    const known = saidAt(one, run, fps), from = known?.frame ?? Math.min(a0, one.end - 1);
    const where = known ? ' (its clip says them from ' + known.seconds.toFixed(2) + ' s of the file)' : '';
    return { ...base, level: 'error', segments: segmentsIn(tl, Math.min(a0, one.end - 1), Math.max(b1, two.start + 1)), files: filesOf([one, two]),
      message: heard + ': ' + named(one) + ' ends with the words ' + named(two) + ' begins with.',
      fix: 'End ' + named(one) + ' before those words: ' + Math.max(1, one.end - from) + ' frames shorter (its sound to ' + s2(from, fps) + ')' + where + ', or let its segment follow its own line ("follow": { "until": n } in place of "frames"). When the file itself holds the first words of the next line, it was cut from a longer take past the pause. ' + NO_TOOLS + AGAIN };
  }
  return { ...base, level: 'error', segments: segmentsIn(tl, a0, b1), files: filesOf(near), message: heard + (near.length ? ', while ' + near.map(named).join(' and ') + ' play' + (near.length === 1 ? 's' : '') : '') + '.',
    fix: 'Listen at that time: another sound of the project says the same words there (a second use of the clip that is not muted, a bed, a voice-over line). Mute or move the one that should not speak ("audio": false on a window that only shows the clip).' + AGAIN };
};

/** A line not heard, or with words of it not heard; a warning when the clip itself does not say them. */
const lineFinding = (line: ScriptLine, fault: LineFault, tl: Timeline, uses: readonly SpeakingUse[]): SoundtrackFinding => {
  const tokens = spokenTokens(line.text);
  const own = line.clipHeard === undefined ? undefined : lineFault(tokens, linesHeard([tokens], align(tokens, spokenTokens(line.clipHeard)))[0] as ReturnType<typeof linesHeard>[number]);
  const use = uses.find((u) => u.id === line.use);
  const who = use ? named(use) : '"' + line.use + '"';
  const from = s2(line.start, tl.fps), to = s2(line.end, tl.fps);
  const what = fault.kind === 'missing'
    ? 'The line "' + line.text + '" is not heard in the video: ' + who + ' should say it from ' + from + ' to ' + to
    : 'The line "' + line.text + '" is cut off in the video: "' + fault.words + '" (its ' + (fault.where === 'inside' ? 'middle' : fault.where) + ') is not heard where ' + who + ' says it, ' + from + ' to ' + to;
  const base = { kind: fault.kind, seconds: Math.round((line.start / tl.fps) * 100) / 100, words: fault.kind === 'cut' ? fault.words : line.text, segments: segmentsIn(tl, line.start, line.end), files: line.file ? [line.file] : [] };
  if (own) return { ...base, level: 'warning', message: what + '. The clip itself does not say ' + (fault.kind === 'missing' ? 'it' : 'them') + ' (popost video speech-check heard the same).', fix: 'A limit of the clip, not of the edit: say so in the delivery notes and let the caption show what is said; nothing is made again by itself.' };
  const fix = fault.kind === 'cut' && fault.where !== 'inside'
    ? 'The clip says those words and the video does not: the use ' + (fault.where === 'end' ? 'ends before the line does. Let its segment last as long as the line ("follow": { "until": ' + (line.line ?? 'n') + ' } in place of "frames"), or lengthen it' : 'starts after the line does. Start it earlier ("in", frames of the clip at its own rate)') + '; check that no other sound covers them.' + AGAIN
    : 'Listen at that time: the use may be muted ("audio": false), covered by another sound, or start or end outside the line. Play the line whole' + (line.line ? ' ("follow": { "until": ' + line.line + ' })' : '') + '.' + AGAIN;
  return { ...base, level: 'error', message: what + '.', fix };
};

/** Words heard that the lines do not have: said again from elsewhere in the script, or not of the script at all. */
const extraFinding = (script: ProjectScript, scriptTokens: readonly string[], owner: readonly number[], tl: Timeline, run: readonly Token[]): SoundtrackFinding => {
  const a = (run[0] as Token).start, b = (run[run.length - 1] as Token).end, fps = tl.fps, slack = Math.round(NEAR_SECONDS * fps);
  const tokens = run.map((x) => x.t), words = joinedTokens(tokens);
  const near = usesIn(script.uses, a - slack, b + slack);
  // The use whose clip says them; else one whose clip was never heard (it may); else whatever plays then.
  const holder = near.find((u) => u.heard !== undefined && says(u, tokens)) ?? near.find((u) => u.heard === undefined && u.file !== undefined);
  const use = holder ?? useAt(script.uses, Math.floor((a + b) / 2));
  const base = { seconds: Math.round((a / fps) * 100) / 100, words, segments: segmentsIn(tl, a, b), files: filesOf(use ? [use] : []) };
  const where = findRun(scriptTokens, tokens);
  const during = use ? ' while ' + named(use) + ' plays' : '';
  if (where >= 0) {
    const line = script.lines[owner[where] as number] as ScriptLine;
    return { ...base, kind: 'repeat', level: 'error', message: 'At ' + s2(a, fps) + ' of the video "' + words + '" is heard again' + during + ' (to ' + s2(b, fps) + '): the script says it once, in the line "' + line.text + '" at ' + s2(line.start, fps) + '.',
      fix: 'Two uses play the same words of a take, or a use plays on into lines another use says. End the use at its own last line ("follow": { "until": n }) and start the next at its own first line ("follow": { "from": n }, or "in": "continue" right after it); mute a window that only shows the clip ("audio": false). ' + NO_TOOLS + AGAIN };
  }
  if (holder) return { ...base, kind: 'extra', level: 'error', message: 'At ' + s2(a, fps) + ' of the video "' + words + '" is heard (to ' + s2(b, fps) + ') and no line of the script has it: ' + named(holder) + ' says more than its lines.',
    fix: 'End the use before those words or start it after them, at a pause (a length that follows its lines: "follow": { "from": a, "until": b }). When the words belong to the script, the clip\'s speech receipt lacks a line: make the clip with all its lines rather than editing the receipt. ' + NO_TOOLS + AGAIN };
  return { ...base, kind: 'extra', level: 'warning', message: 'At ' + s2(a, fps) + ' of the video the transcriber hears "' + words + '" (to ' + s2(b, fps) + ')' + during + ', and no line of the script has it.',
    fix: 'Listen at that time. Sung words of the music, a sound effect or a recogniser\'s slip need nothing; speech that should not be there is removed at its source (a clip whose own sound plays: "audio": false).' };
};

const byTime = (a: SoundtrackFinding, b: SoundtrackFinding): number => a.seconds - b.seconds;

/**
 * The findings of a finished video's heard words against the script of its project. Nothing for a project without a
 * script. heard: the transcriber's words of the whole video, in frames of the video.
 */
export const checkSoundtrack = (script: ProjectScript, heard: readonly HeardWord[], tl: Timeline): SoundtrackFinding[] => {
  if (!script.lines.length) return [];
  const lineTokens = script.lines.map((l) => spokenTokens(l.text));
  const scriptTokens = lineTokens.flat(), owner = lineTokens.flatMap((ts, k) => ts.map(() => k));
  const all: Token[] = heard.flatMap((w) => spokenTokens(w.text).map((t) => ({ t, start: w.start, end: w.end })));
  const again = saidAgain(scriptTokens, all.map((x) => x.t));
  const gone = new Set(again.flatMap((r) => Array.from({ length: r.length }, (_x, q) => r.at + q)));
  const kept = all.filter((_x, j) => !gone.has(j));
  const out: SoundtrackFinding[] = again.map((r) => repeatFinding(script, tl, all.slice(r.at - r.length, r.at), all.slice(r.at, r.at + r.length)));
  const a = align(scriptTokens, kept.map((x) => x.t));
  linesHeard(lineTokens, a).forEach((h, k) => {
    const fault = lineFault(lineTokens[k] as string[], h);
    if (fault) out.push(lineFinding(script.lines[k] as ScriptLine, fault, tl, script.uses));
  });
  for (const [x, y] of runsOf(a.extra)) {
    const run = kept.slice(x, y + 1);
    if (unitsOf(run.map((t) => t.t)) >= MIN_RUN_UNITS) out.push(extraFinding(script, scriptTokens, owner, tl, run));
  }
  return out.sort(byTime);
};

/** The findings as the problems a command prints: at the first segment playing then. */
export const soundtrackProblems = (findings: readonly SoundtrackFinding[]): Problem[] =>
  findings.map((f) => ({ level: f.level, at: f.segments.length ? 'segments.' + f.segments[0] : 'video', message: f.message, fix: f.fix }));
