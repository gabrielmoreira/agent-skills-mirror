/**
 * How fast the speakers of a project's generated clips were heard to speak: the characters heard, divided by the
 * seconds they were spoken in (the stretches of speech, without the pauses between them). Read from what
 * speech-check kept beside each clip: the words in its speech receipt (<clip>.speech.json, "measured") and the
 * stretches in its observation (<clip>.speech-observed.json), else the receipt's own. The next clips of the same
 * speaker are sized by it (speech-budget.ts), so the estimate of a project corrects itself after its first clips.
 * A project has one video model and one voice per speaker, so "the same speaker of this project" stands for both. A
 * clip that was made again keeps counting until it is measured again: this is a rate, not a proof.
 */
import type { Runtime } from '../../runtime';
import { OBSERVED_SPEECH } from '../replication/speech-observed';
import { spokenChars } from '../retarget/pace';
import { speakingClips } from '../sound/speech-check';
import { wideText } from './dialogue';
import type { MeasuredPace } from './speech-budget';

/** Fewer heard seconds than this say little about a pace. */
const LEAST_SECONDS = 2;

interface Heard { speaker: string; wide: boolean; characters: number; seconds: number }

const spanSeconds = (spans: unknown): number =>
  Array.isArray(spans) ? spans.reduce((n: number, s: unknown) => n + (Array.isArray(s) && typeof s[0] === 'number' && typeof s[1] === 'number' && s[1] > s[0] ? s[1] - s[0] : 0), 0) : 0;

const json = (rt: Runtime, file: string): Promise<Record<string, unknown> | undefined> =>
  rt.fs.readText(file).then((t) => { const v: unknown = JSON.parse(t); return v !== null && typeof v === 'object' ? (v as Record<string, unknown>) : undefined; }, () => undefined);

/** What one clip was heard to say; undefined when it was not measured, is silent, or has several speakers. */
const heardIn = async (rt: Runtime, clip: string): Promise<Heard | undefined> => {
  const receipt = await json(rt, clip + '.speech.json');
  const measured = receipt?.measured as { words?: { text?: unknown }[]; spans?: unknown; silent?: unknown } | undefined;
  if (!receipt || !measured || measured.silent || !Array.isArray(measured.words)) return undefined;
  const lines = Array.isArray(receipt.lines) ? (receipt.lines as { speaker?: unknown }[]) : [];
  const speakers = new Set(lines.length ? lines.map((l) => String(l?.speaker ?? '')) : [String(receipt.speaker ?? '')]);
  if (speakers.size !== 1) return undefined;
  const text = measured.words.map((w) => (typeof w?.text === 'string' ? w.text : '')).join(' ');
  const observed = await json(rt, clip + OBSERVED_SPEECH);
  const seconds = spanSeconds(observed?.spansSeconds) || spanSeconds(measured.spans);
  const characters = spokenChars(text).length;
  return characters && seconds > 0 ? { speaker: [...speakers][0] ?? '', wide: wideText(text), characters, seconds } : undefined;
};

/** The paces heard in the project's speaking clips, one per speaker and script; [] when none was measured. */
export const measuredPaces = async (rt: Runtime, dir: string): Promise<MeasuredPace[]> => {
  const groups = new Map<string, Heard & { clips: number }>();
  for (const file of await speakingClips(rt, dir).catch(() => [])) {
    const h = await heardIn(rt, rt.path.resolve(dir, file));
    if (!h) continue;
    const key = h.speaker + '\n' + h.wide, g = groups.get(key);
    groups.set(key, g ? { ...g, characters: g.characters + h.characters, seconds: g.seconds + h.seconds, clips: g.clips + 1 } : { ...h, clips: 1 });
  }
  return [...groups.values()].filter((g) => g.seconds >= LEAST_SECONDS)
    .map((g) => ({ speaker: g.speaker, wide: g.wide, charactersPerSecond: Math.round((g.characters / g.seconds) * 10) / 10, clips: g.clips }));
};
