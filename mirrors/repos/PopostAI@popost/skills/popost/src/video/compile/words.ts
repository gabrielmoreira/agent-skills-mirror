/**
 * The build step of words: before check and resolve, read the words file of every audio material that names one
 * (types.ts WordsFile) and check its content (project/words.ts). A file outside the project or missing is left out;
 * check reports it with the other files. A video material whose clip was measured (popost video speech-check wrote
 * the words heard in it into <clip>.speech.json) gets those words too, by its id: check holds the captions against
 * every word heard in the video (timeline/spoken.ts). Only audio tracks make words addressable by phrase.
 */
import type { Runtime } from '../../runtime';
import type { Project, WordsInfo } from '../types';
import { isOutside } from '../project/check';
import { parseWordsFile } from '../project/words';
import { tokenize } from '../align/index';

/** The rate the words measured in a clip (seconds) are kept at as a words file. */
const CLIP_WORDS_FPS = 100;

/**
 * The words measured in a clip, one token per unit (a recogniser's word of several characters shares its time evenly).
 * The receipt is read as it is: the clip's hash is not taken again here, check runs on every edit.
 */
const clipWords = async (rt: Runtime, clip: string): Promise<WordsInfo | undefined> => {
  const receipt = await rt.fs.readText(clip + '.speech.json').then((t) => JSON.parse(t) as { measured?: { silent?: unknown; words?: { text?: unknown; start?: unknown; end?: unknown }[] } } | null, () => undefined);
  const words = receipt?.measured?.words;
  if (!Array.isArray(words) || receipt?.measured?.silent) return undefined;
  const tokens = words.flatMap((w) => {
    if (typeof w?.text !== 'string' || typeof w.start !== 'number' || typeof w.end !== 'number' || !(w.end > w.start)) return [];
    const units = tokenize(w.text), step = (w.end - w.start) / Math.max(1, units.length);
    return units.map((text, k) => ({ text, start: Math.round(((w.start as number) + k * step) * CLIP_WORDS_FPS), end: Math.max(Math.round(((w.start as number) + k * step) * CLIP_WORDS_FPS) + 1, Math.round(((w.start as number) + (k + 1) * step) * CLIP_WORDS_FPS)), confidence: 1, matched: true }));
  });
  return tokens.length ? { fps: CLIP_WORDS_FPS, tokens } : undefined;
};

const readOne = async (rt: Runtime, file: string, name: string): Promise<WordsInfo> => {
  let text: string;
  try {
    text = await rt.fs.readText(file);
  } catch (e) {
    return { error: 'The words file "' + name + '" could not be read (' + (e instanceof Error ? e.message : String(e)).split('\n')[0] + ').', fix: 'Check that it is a readable JSON file in the project directory.' };
  }
  try {
    return parseWordsFile(JSON.parse(text) as unknown, name);
  } catch (e) {
    return { error: 'The words file "' + name + '" is not valid JSON: ' + (e instanceof Error ? e.message : String(e)) + '.', fix: 'Correct the JSON syntax; the format is { "fps": 30, "tokens": [...] } as src/align writes it.' };
  }
};

/** What every words file says, by material id: for check (problems) and resolve (frames). projectDir: as typed. */
export const loadWords = async (rt: Runtime, project: Project, projectDir: string): Promise<Record<string, WordsInfo>> => {
  const root = rt.path.resolve(rt.cwd, projectDir);
  const named = project.materials.filter((m) => m.kind === 'audio' && m.words && !isOutside(m.words));
  const read = await Promise.all(named.map(async (m) => {
    const file = rt.path.resolve(root, m.words ?? '');
    return (await rt.fs.stat(file)) === null ? [] : [[m.id, await readOne(rt, file, m.words ?? '')] as const];
  }));
  const clips = await Promise.all(project.materials.filter((m) => m.kind === 'video' && m.file && !isOutside(m.file)).map(async (m) => {
    const words = await clipWords(rt, rt.path.resolve(root, m.file ?? ''));
    return words ? [[m.id, words] as const] : [];
  }));
  return Object.fromEntries([...read.flat(), ...clips.flat()]);
};
