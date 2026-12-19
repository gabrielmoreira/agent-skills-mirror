/** The source-to-target clock written by a spoken fill, bound to its source reading and compiled timeline. */
import { z } from 'zod';
import { sha256 } from '../../core/util';
import type { Runtime } from '../../runtime';
import type { Problem, Project, Resolved } from '../types';
import type { RetargetTiming } from '../retarget/index';
import { error } from '../project/check-common';
import { probeFootage } from '../compile/footage';
import { settleOnDisk } from '../compile/settle';
import { resolve } from '../timeline/resolve';
import type { ReplicationContract } from './contract';
import { readReplication } from './io';
import { sourceRevision } from './revision';

export const RETIMING_FILE = 'replication.timing.json';
const count = z.number().int().nonnegative();
const schema = z.strictObject({
  format: z.literal('popost-video-retiming'), version: z.literal(1),
  sourceFingerprint: z.string(), sourceRevision: z.string(),
  input: z.strictObject({ fps: z.number().positive(), frames: count }),
  target: z.strictObject({ fps: z.number().positive(), frames: count, clock: z.string() }),
  frames: z.array(count).min(2).max(3_600_001),
});

/** Style, content and sound edits do not change this clock; segment boundaries and transitions do. */
const clockKey = (r: Resolved): string => sha256(JSON.stringify({
  fps: r.canvas.fps, frames: r.frames,
  segments: r.segments.map(s => ({ id: s.id, start: s.start, end: s.end, transition: s.transition })),
}));

/** Keep every integer input frame's mapped target frame, so serialization loses no rounding or beat boundary. */
export const writeRetimedClock = async (rt: Runtime, dir: string, input: { fps: number; frames: number }, project: Project, timing?: RetargetTiming): Promise<void> => {
  if (!timing) { await rt.fs.rm(rt.path.join(dir, RETIMING_FILE)); return; }
  const { contract } = await readReplication(rt, dir);
  if (!contract) return;
  // A video material needs its file's rate and length to resolve (a reference kept as a material, say); a length that
  // follows speech is settled first, as the build settles it.
  const info = (await probeFootage(rt, project, dir)).info;
  const r = resolve((await settleOnDisk(rt, project, dir, info)).project, info);
  await rt.fs.writeFile(rt.path.join(dir, RETIMING_FILE), JSON.stringify({
    format: 'popost-video-retiming', version: 1,
    sourceFingerprint: contract.source.fingerprint, sourceRevision: sourceRevision(contract), input,
    target: { fps: r.canvas.fps, frames: r.frames, clock: clockKey(r) },
    frames: Array.from({ length: input.frames + 1 }, (_, frame) => timing.map(frame)),
  }) + '\n');
};

export interface EventClock { map?: (sourceFrame: number) => number; problems: Problem[] }

/** An absent sidecar retains the original source clock; a stale or malformed one must never weaken validation. */
export const eventClock = async (rt: Runtime, dir: string, c: ReplicationContract, r: Resolved): Promise<EventClock> => {
  const file = rt.path.join(dir, RETIMING_FILE);
  if (!await rt.fs.stat(file)) return { problems: [] };
  const invalid = (message: string): EventClock => ({ problems: [error(RETIMING_FILE, message, 'Run template fill again with the current source and output FPS, then refresh event bindings from replication timeline.')] });
  try {
    const parsed = schema.safeParse(JSON.parse(await rt.fs.readText(file)));
    if (!parsed.success) return invalid('The source-to-target clock is malformed.');
    const data = parsed.data;
    if (data.sourceFingerprint !== c.source.fingerprint || data.sourceRevision !== sourceRevision(c)) return invalid('The source reading changed after this clock was written.');
    if (data.target.fps !== r.canvas.fps || data.target.frames !== r.frames || data.target.clock !== clockKey(r)) return invalid('The compiled target timeline changed after this clock was written.');
    const from = c.scope?.span[0] ?? 0, end = c.scope?.span[1] ?? c.source.frames;
    const inputFrames = Math.round((end - from) / c.source.fps * data.input.fps);
    if (Math.abs(inputFrames - data.input.frames) > 1 || data.frames.length !== data.input.frames + 1) return invalid('The clock does not cover the retained reference interval.');
    if (data.frames[0] !== 0 || data.frames.at(-1) !== r.frames || data.frames.some((frame, k) => frame > r.frames || (k > 0 && frame < data.frames[k - 1]!))) return invalid('The source-to-target clock must cover the whole output and move forward.');
    return { map: sourceFrame => data.frames[Math.round((sourceFrame - from) / c.source.fps * data.input.fps)] ?? NaN, problems: [] };
  } catch { return invalid('The source-to-target clock could not be read.'); }
};
