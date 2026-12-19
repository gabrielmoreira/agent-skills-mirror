/**
 * What retarget needs to know of the footage of a plan, read from the files (retarget itself reads none): each footage
 * file's own frame rate and length ("in": "continue" counts on them), and what each clip made with speech says, in
 * seconds of the clip (runs.ts holds the shots that sound it to it). The words come from what was heard in this very
 * clip: popost video speech-check's measurement in its receipt (sound/speech-check.ts, keptMeasurement), else an
 * observation of its speech (replication/speech-observed.ts); without either, from the slots its lines were asked for
 * (<clip>.speech.json, lines[].at / to). A receipt with neither lines nor a measurement says nothing about when the
 * clip speaks, and a clip measured silent says nothing: neither is held. Its lines as the build reads them
 * (project/said.ts) go with them: the shots that sound a clip take their lengths from them (speech-lengths.ts).
 */
import type { Runtime } from '../../runtime';
import { probe } from '../media/ffmpeg';
import { generatedClip } from '../native-audio';
import { readObservedSpeech } from '../replication/speech-observed';
import { keptMeasurement } from '../sound/speech-check';
import type { RetargetPlan } from './index';
import type { ClipSpeech, FootageClock } from './runs';
import { saidByClip } from '../project/said';
import type { SaidClip } from '../timeline/follow';

interface Line { beat?: unknown; at?: unknown; to?: unknown }

const footageFiles = (plan: RetargetPlan): string[] =>
  [...new Set([
    ...(Array.isArray(plan.shots) ? plan.shots : []).flatMap((s) => {
      if (!s || typeof s !== 'object') return [];
      const out: string[] = [];
      if ('footage' in s && typeof s.footage === 'string') out.push(s.footage);
      if (Array.isArray(s.items)) for (const item of s.items) if (item && typeof item === 'object' && 'video' in item && typeof item.video === 'string') out.push(item.video);
      return out;
    }),
    ...(Array.isArray(plan.beds) ? plan.beds : []).flatMap((b) => (b && typeof b === 'object' && typeof b.footage === 'string' ? [b.footage] : [])),
  ])];

const asked = (lines: readonly Line[]): [number, number][] =>
  lines.flatMap((l): [number, number][] => (typeof l.at === 'number' && typeof l.to === 'number' && l.to > l.at ? [[l.at, l.to]] : []));

/** What one clip says, or undefined when nothing tells when it speaks. */
const speechOf = async (rt: Runtime, dir: string, file: string): Promise<ClipSpeech | undefined> => {
  const receipt = await rt.fs.readText(rt.path.resolve(dir, file) + '.speech.json').then((t) => JSON.parse(t) as { lines?: unknown }, () => undefined);
  if (!receipt || typeof receipt !== 'object') return undefined;
  const lines: Line[] = Array.isArray(receipt.lines) ? receipt.lines.filter((l): l is Line => !!l && typeof l === 'object') : [];
  const measured = await keptMeasurement(rt, dir, file).catch(() => undefined);
  if (measured?.silent) return undefined;
  const observed = measured ? undefined : (await readObservedSpeech(rt, dir, file).catch(() => undefined))?.spans;
  const words = measured ? measured.words.flatMap((w): [number, number][] => (w.end > w.start ? [[w.start, w.end]] : [])) : observed ?? asked(lines);
  if (!words.length) return undefined;
  const beats: Record<number, { at: number; to: number }> = {};
  lines.forEach((l, j) => {
    const heard = measured?.lines?.[j];
    if (typeof l.beat !== 'number') return;
    if (heard) beats[l.beat] = { at: heard.at, to: heard.to };
    else if (typeof l.at === 'number' && typeof l.to === 'number') beats[l.beat] = { at: l.at, to: l.to };
  });
  return { spans: words, heard: Boolean(measured || observed), beats };
};

/** The clocks of the plan's footage files, what its speaking clips say, and which files are AI-generated clips (files in dir). */
export const clipFacts = async (rt: Runtime, dir: string, plan: RetargetPlan): Promise<{ footage: Record<string, FootageClock>; clipSpeech: Record<string, ClipSpeech>; said?: Record<string, SaidClip>; nativeClips?: string[] }> => {
  const footage: Record<string, FootageClock> = {}, clipSpeech: Record<string, ClipSpeech> = {}, said: Record<string, SaidClip> = {}, nativeClips: string[] = [];
  for (const file of footageFiles(plan)) {
    if (await generatedClip(rt, dir, file)) nativeClips.push(file);
    const full = rt.path.resolve(dir, file);
    // A file that is missing or not a video is the template check's to report: it has no clock here.
    const p = (await rt.fs.stat(full)) ? await probe(rt, full).catch(() => undefined) : undefined;
    if (!p || !(p.fps > 0) || !(p.frames > 0)) continue;
    footage[file] = { fps: p.fps, frames: p.frames };
    const speech = p.hasAudio ? await speechOf(rt, dir, file) : undefined;
    if (speech) clipSpeech[file] = speech;
    // Its lines as the build reads them, for the lengths that follow speech (retarget/speech-lengths.ts).
    const lines = speech ? await saidByClip(rt, dir, file).catch(() => undefined) : undefined;
    if (lines) said[file] = lines;
  }
  return { footage, clipSpeech, ...(Object.keys(said).length ? { said } : {}), ...(nativeClips.length ? { nativeClips } : {}) };
};
