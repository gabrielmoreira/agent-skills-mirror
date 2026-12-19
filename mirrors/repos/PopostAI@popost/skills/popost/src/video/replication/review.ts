/**
 * The review of a final video, bound by the CLI (`replication review`): replication.review.json gets the video's
 * SHA-256 and clock, the source's fingerprint and revision, and for the sound, the look and every required event the
 * frames of this very file to inspect: an event's lead-in, middle and resolved frame of its target span in the plan.
 * A verdict stays the agent's: a finding bound to a new video, or to a changed source reading, is pending again.
 */
import type { ReplicationAudioUse, ReplicationContract, ReplicationEvidence, ReplicationFinding, ReplicationReview } from './contract';
import { sourceRevision } from './revision';
import type { ReplicationPlan } from './production';
import type { Resolved, ResolvedSegment } from '../types';

/** The final video as the review binds it: its path in the project, SHA-256 and clock. */
export interface ReviewedVideo { file: string; fingerprint: string; fps: number; frames: number }

export interface BuiltReview {
  review: ReplicationReview;
  /** The video or the source reading changed since the review before: every finding is pending again. */
  changed: boolean;
  /** The frames each finding binds (audio: none, it binds the whole sound). */
  frames: { name: string; frames: number[] }[];
  /** Required events with no frames: not in the plan and not given. */
  missing: string[];
}

/** Sample both sides of each cut and the middle of any transition between them. */
export const joinFrames = (segments: readonly Pick<ResolvedSegment, 'start' | 'end' | 'transition'>[], fps: number) => {
  const offset = Math.max(1, Math.round(fps / 4));
  return segments.slice(1).map((next, index) => {
    const before = segments[index]!;
    const start = next.transition?.a ?? next.start;
    const end = start + (next.transition?.frames ?? 0);
    return {
      at: next.start,
      frames: [...new Set([
        Math.max(before.start, start - offset), Math.max(before.start, start - 1),
        ...(end > start ? [Math.floor((start + end - 1) / 2)] : []),
        Math.min(next.end - 1, end), Math.min(next.end - 1, end + offset - 1),
      ])].sort((a, b) => a - b),
    };
  });
};

/** Equal frame counts plus less than a quarter-frame accumulated clock drift preserve frame identity. */
export const matchingReviewClock = (clock: { frames: number; fps: number }, video: Pick<ReviewedVideo, 'frames' | 'fps'>): boolean =>
  clock.frames === video.frames && Math.abs(clock.frames / clock.fps - video.frames / video.fps) * clock.fps < 0.25;

/** Layer visibility can introduce a cut inside a segment, including a static picture used over a generated clip. */
export const timelineJoins = (r: Pick<Resolved, 'segments' | 'items' | 'frames' | 'canvas'>, extra: readonly number[] = []) => {
  const joins = new Map(joinFrames(r.segments, r.canvas.fps).map(join => [join.at, join]));
  const boundaries = [...extra, ...r.items.filter(item => item.type === 'image' || item.type === 'video').flatMap(item => [item.start, item.end])];
  const offset = Math.max(1, Math.round(r.canvas.fps / 4));
  for (const at of boundaries) {
    if (at <= 0 || at >= r.frames || joins.has(at)) continue;
    joins.set(at, { at, frames: [...new Set([Math.max(0, at - offset), at - 1, at, Math.min(r.frames - 1, at + offset - 1)])] });
  }
  return [...joins.values()].sort((a, b) => a.at - b.at);
};

/** n frames spread over total, one in the middle of each nth. */
export const spreadFrames = (total: number, n: number): number[] =>
  [...new Set(Array.from({ length: Math.min(n, total) }, (_, k) => Math.floor(((2 * k + 1) * total) / (2 * Math.min(n, total)))))];

/** The lead-in, middle and resolved frame of a target span [a, b), inside the video; two at least where it has two. */
export const spanFrames = (span: readonly [number, number], total: number): number[] => {
  const last = Math.max(0, Math.min(span[1], total) - 1), first = Math.min(span[0], last);
  const picked = [...new Set([first, Math.floor((first + last) / 2), last])];
  if (picked.length < 2 && total > 1) picked.push(first > 0 ? first - 1 : first + 1);
  return picked.sort((a, b) => a - b);
};

const same = (a: string | undefined, b: string | undefined): boolean => !!a && !!b && a.toLowerCase() === b.toLowerCase();

const frameEvidence = (v: ReviewedVideo, frame: number, what: string): ReplicationEvidence =>
  ({ kind: 'observed', detail: 'Frame ' + frame + ' of the final video: ' + what, file: v.file, sha256: v.fingerprint, media: 'video', frame });

const short = (s: string): string => (s.length > 90 ? s.slice(0, 89) + '…' : s);

/**
 * A finding with the frames of v: what it had of other files stays; what it had of a former video goes when the video
 * changed (and the verdict with it), and is kept beside the new frames when it did not.
 */
const rebind = (old: ReplicationFinding | undefined, bound: ReplicationEvidence[], v: ReviewedVideo, oldVideo: string | undefined, changed: boolean): ReplicationFinding => {
  const ofVideo = (e: ReplicationEvidence): boolean => same(e.sha256, oldVideo) || same(e.sha256, v.fingerprint) || e.file === v.file;
  const kept = (old?.evidence ?? []).filter((e) => !changed || !ofVideo(e));
  const key = (e: ReplicationEvidence): string => [e.file, e.sha256, e.frame, JSON.stringify(e.at)].join('|');
  const seen = new Set(kept.map(key));
  return { status: changed ? 'pending' : old?.status ?? 'pending', evidence: [...kept, ...bound.filter((e) => !seen.has(key(e)))] };
};

/**
 * The review of v for contract c: old is the review before (its other evidence, verdicts and audio uses are kept
 * while the video and the source reading are the same); visual and events are the frames to bind (events by id,
 * given or from the plan); audioUses fill in what the old review did not have.
 */
export const buildReview = (o: {
  contract: ReplicationContract; old?: ReplicationReview; plan?: ReplicationPlan; video: ReviewedVideo;
  visual: number[]; joins?: ReturnType<typeof joinFrames>; events: Readonly<Record<string, number[]>>; audioUses?: ReplicationAudioUse[];
}): BuiltReview => {
  const { contract: c, old, video: v } = o;
  const revision = sourceRevision(c);
  const changed = !!old && (!same(old.artifactFingerprint, v.fingerprint) || !same(old.sourceRevision, revision));
  const seconds = Math.round((v.frames / v.fps) * 1000) / 1000;
  const audio = rebind(old?.audio, [{ kind: 'observed', detail: 'The sound of the final video, all ' + seconds + ' s: its voices, music and effects against the reference.', file: v.file, sha256: v.fingerprint, media: 'video', at: [0, seconds] }], v, old?.artifactFingerprint, changed);
  const visualFrames = o.visual.map((frame) => frameEvidence(v, frame, 'its medium, finish and layout against the reference.'));
  const continuity = (o.joins ?? []).flatMap((join) => join.frames.map((frame) =>
    frameEvidence(v, frame, 'the continuity of the cut or transition at frame ' + join.at + '.')));
  const visual = rebind(old?.visual, [...visualFrames, ...continuity], v, old?.artifactFingerprint, changed);
  const joins = (o.joins ?? []).map(join => ({
    at: join.at,
    ...rebind(old?.joins?.find(item => item.at === join.at), [
      ...join.frames.map(frame => frameEvidence(v, frame, 'pose, action phase, framing, camera direction and product state across join ' + join.at + '.')),
      { kind: 'observed' as const, detail: 'Watch and listen at normal speed across join ' + join.at + ': action, speech, speaker timbre and ambience.', file: v.file, sha256: v.fingerprint, media: 'video' as const,
        at: [Math.max(0, join.at / v.fps - 1.25), Math.min(v.frames / v.fps, join.at / v.fps + 1.25)] as [number, number] },
    ], v, old?.artifactFingerprint, changed),
  }));
  const missing: string[] = [];
  const events = c.events.map((e) => {
    const planned = o.plan?.events.find((p) => p.id === e.id);
    const frames = o.events[e.id] ?? (planned ? spanFrames(planned.span, v.frames) : undefined);
    if (!frames) missing.push(e.id);
    const names = ['lead-in', 'middle', 'resolved state'];
    const bound = (frames ?? []).map((f, k, all) => frameEvidence(v, f, (all.length === 3 ? names[k] : 'a state') + ' of "' + short(e.description) + '" (' + e.id + ').'));
    return { id: e.id, ...rebind(old?.events?.find((x) => x.id === e.id), bound, v, old?.artifactFingerprint, changed), frames: frames ?? [] };
  });
  const review: ReplicationReview = {
    sourceFingerprint: c.source.fingerprint, sourceRevision: revision, production: 'rendered', artifactFingerprint: v.fingerprint,
    target: { fps: v.fps, frames: v.frames }, audio, visual,
    ...(o.joins !== undefined ? { joins } : {}),
    events: events.map(({ frames: _frames, ...finding }) => finding),
    ...(old?.audioUses ? { audioUses: old.audioUses } : o.audioUses ? { audioUses: o.audioUses } : {}),
  };
  return { review, changed, missing, frames: [{ name: 'audio', frames: [] }, { name: 'visual', frames: o.visual }, ...joins.map(join => ({ name: 'join-' + join.at, frames: [] })), ...events.map((e) => ({ name: e.id, frames: e.frames }))] };
};

/** Verdicts given by name (audio, visual or an event id); a name the review does not have is the caller's mistake. */
export const withVerdicts = (r: ReplicationReview, passed: readonly string[], failed: readonly string[]): { review: ReplicationReview; unknown: string[] } => {
  const names = new Set(['audio', 'visual', ...(r.events ?? []).map((e) => e.id), ...(r.joins ?? []).map(join => 'join-' + join.at)]);
  const unknown = [...passed, ...failed].filter((n) => !names.has(n));
  const status = (name: string, s: ReplicationFinding['status']): ReplicationFinding['status'] => (passed.includes(name) ? 'passed' : failed.includes(name) ? 'failed' : s);
  return {
    unknown,
    review: {
      ...r,
      ...(r.audio ? { audio: { ...r.audio, status: status('audio', r.audio.status) } } : {}),
      ...(r.visual ? { visual: { ...r.visual, status: status('visual', r.visual.status) } } : {}),
      ...(r.joins ? { joins: r.joins.map(join => ({ ...join, status: status('join-' + join.at, join.status) })) } : {}),
      ...(r.events ? { events: r.events.map((e) => ({ ...e, status: status(e.id, e.status) })) } : {}),
    },
  };
};
