/**
 * The script of a project as its timeline plays it, for the check of the finished sound track (sound/soundtrack.ts):
 * every line a speaking clip is asked to say (its speech receipt, <clip>.speech.json) where a use of the clip that
 * sounds plays it, and every line of the voice-over (the words file of its track), in the order they are heard. A
 * clip's line is placed by the words heard in the clip (popost video speech-check, or its observation), else by the
 * slot it was asked for, and counts as played when the use plays at least half of it. With it goes what each clip was
 * heard saying, so that a finding can tell the edit's fault from the clip's own.
 */
import type { Runtime } from '../../runtime';
import { observedWords } from '../replication/speech-observed';
import { joinWords } from '../speech/index';
import { materialSrc } from '../timeline/resolve';
import type { FootageInfo, Project, Resolved } from '../types';
import { saidByClip } from '../project/said';
import type { SaidLine } from '../timeline/follow';
import { keptMeasurement, SPAN_GAP_SECONDS } from './speech-check';
import type { ProjectScript, ScriptLine, SpeakingUse } from './soundtrack';

type Word = { text: string; start: number; end: number };

/** What a clip is asked to say and was heard saying; undefined for a clip without a script. */
interface ClipScript { lines: { text: string; at: number; to: number; heard: boolean }[]; words?: Word[]; language?: string }

/** Air around a line's own words that still belongs to it when the clip's words are sorted to lines (seconds). */
const LINE_AIR = 0.1;

const clipScript = async (rt: Runtime, dir: string, file: string, seconds: number): Promise<ClipScript | undefined> => {
  const receipt = await rt.fs.readText(rt.path.resolve(dir, file) + '.speech.json').then((t) => JSON.parse(t) as { text?: unknown; language?: unknown } | null, () => undefined);
  if (!receipt || typeof receipt.text !== 'string' || !receipt.text.trim()) return undefined;
  const measured = await keptMeasurement(rt, dir, file).catch(() => undefined);
  const words = measured ? (measured.silent ? [] : measured.words) : await observedWords(rt, dir, file).catch(() => undefined);
  const said = await saidByClip(rt, dir, file).catch(() => undefined);
  const language = typeof receipt.language === 'string' ? receipt.language.split('-')[0] : undefined;
  const common = { ...(words ? { words } : {}), ...(language ? { language } : {}) };
  if (!said) {
    // A receipt without lines: its text is one line, where the clip speaks.
    const at = words?.length ? Math.min(...words.map((w) => w.start)) : 0, to = words?.length ? Math.max(...words.map((w) => w.end)) : seconds;
    return { lines: [{ text: receipt.text, at, to, heard: Boolean(words?.length) }], ...common };
  }
  const lines = said.lines.flatMap((line, j) => {
    const slot: SaidLine | null | undefined = line ?? said.asked[j];
    return slot && slot.text?.trim() ? [{ text: slot.text, at: slot.at, to: slot.to, heard: line !== null && said.basis === 'measured' }] : [];
  });
  return { lines, ...common };
};

/** What the clip was heard saying in a line's place: its words from the line's start to the next line's. */
const heardInLine = (clip: ClipScript, k: number): string | undefined => {
  if (!clip.words) return undefined;
  const line = clip.lines[k] as ClipScript['lines'][number];
  if (!line.heard) return '';
  const next = clip.lines.slice(k + 1).find((l) => l.heard)?.at ?? Infinity;
  return joinWords(clip.words.filter((w) => w.start >= line.at - LINE_AIR && w.start < next - LINE_AIR));
};

/** The lines a use of a clip plays, on the frames of the video. */
const linesOfUse = (clip: ClipScript, use: { id: string; file: string; start: number; end: number; from: number; speed: number }, fps: number): ScriptLine[] => {
  const until = use.from + ((use.end - use.start) / fps) * use.speed;
  return clip.lines.flatMap((line, k): ScriptLine[] => {
    const played = Math.min(line.to, until) - Math.max(line.at, use.from);
    if (played < (line.to - line.at) / 2) return [];
    const frame = (t: number): number => Math.max(use.start, Math.min(use.end, use.start + Math.round(((t - use.from) / use.speed) * fps)));
    const heard = heardInLine(clip, k);
    return [{ text: line.text, start: frame(line.at), end: Math.max(frame(line.at) + 1, frame(line.to)), use: use.id, file: use.file, line: k + 1, ...(heard !== undefined ? { clipHeard: heard } : {}) }];
  });
};

/** The voice-over's words as lines: split at the pauses of its track. */
const voiceLines = (project: Project, r: Resolved): { lines: ScriptLine[]; uses: SpeakingUse[] } => {
  const lines: ScriptLine[] = [], uses: SpeakingUse[] = [];
  const pause = Math.round(SPAN_GAP_SECONDS * r.canvas.fps);
  for (const w of r.words ?? []) {
    const track = project.tracks.find((t) => t.id === w.track);
    const material = track?.type === 'audio' ? project.materials.find((m) => m.id === track.material) : undefined;
    // A bed of a clip is heard through the clip's own script.
    if (!track || track.type !== 'audio' || material?.kind !== 'audio') continue;
    const tokens = w.tokens.filter((t) => t.start < r.frames && t.text.trim());
    let run: typeof tokens = [];
    const flush = (): void => {
      if (!run.length) return;
      const first = run[0] as (typeof tokens)[number], last = run[run.length - 1] as (typeof tokens)[number];
      lines.push({ text: joinWords(run), start: first.start, end: last.end, use: w.track, ...(material.file ? { file: material.file } : {}) });
      run = [];
    };
    for (const t of tokens) {
      const last = run[run.length - 1];
      if (last && t.start - last.end > pause) flush();
      run.push(t);
    }
    flush();
    if (tokens.length) uses.push({ id: w.track, ...(material.file ? { file: material.file } : {}), start: (tokens[0] as (typeof tokens)[number]).start, end: (tokens[tokens.length - 1] as (typeof tokens)[number]).end });
  }
  return { lines, uses };
};

/**
 * The script of the project and its speaking uses. dir: the project directory (absolute); footage: what the build read
 * of each video material (its rate and length). languages: what the clips' receipts say they speak, most frequent first.
 */
export const projectScript = async (rt: Runtime, dir: string, project: Project, r: Resolved, footage: Readonly<Record<string, FootageInfo>>): Promise<ProjectScript & { languages: string[] }> => {
  const lines: ScriptLine[] = [], uses: SpeakingUse[] = [], spoken = new Map<string, number>();
  const clips = new Map<string, ClipScript | undefined>();
  for (const a of r.audio) {
    const m = project.materials.find((x) => x.kind === 'video' && x.file && materialSrc(x) === a.src);
    const facts = m ? footage[m.id] : undefined;
    if (!m?.file || !facts || 'error' in facts) continue;
    if (!clips.has(m.file)) clips.set(m.file, await clipScript(rt, dir, m.file, facts.frames / facts.fps));
    const clip = clips.get(m.file);
    if (!clip) continue;
    const from = a.from ? a.from.frame / a.from.fps : 0, speed = a.speed ?? 1;
    // The clip stops sounding where its file ends, whatever the use's length.
    const end = Math.min(a.end ?? r.frames, r.frames, a.start + Math.ceil(((facts.frames / facts.fps - from) / speed) * r.canvas.fps));
    if (end <= a.start) continue;
    const use = { id: a.id.replace(/\.audio$/, ''), file: m.file, start: a.start, end, from, speed };
    uses.push({ id: use.id, file: use.file, start: use.start, end: use.end, ...(clip.words ? { heard: joinWords(clip.words), source: { from, speed, words: clip.words } } : {}) });
    lines.push(...linesOfUse(clip, use, r.canvas.fps));
    if (clip.language) spoken.set(clip.language, (spoken.get(clip.language) ?? 0) + 1);
  }
  const voice = voiceLines(project, r);
  const ordered = [...lines, ...voice.lines].sort((x, y) => x.start - y.start || x.end - y.end);
  return { lines: ordered, uses: [...uses, ...voice.uses], languages: [...spoken].sort((x, y) => y[1] - x[1]).map(([l]) => l) };
};
