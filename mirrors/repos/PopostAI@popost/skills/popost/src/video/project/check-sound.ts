import { generatedClip, requestedSound, uploadedSound } from '../native-audio';
/**
 * What the sound of a project is held to once its files are at hand (the build step, so render, preview and check all
 * ask): the voice-over never speaks while the person of a clip speaks, and in a project made from a reference every
 * audio track has a record of where its sound came from: the voice template fill --speak mixed, generated music, or a
 * file the user gave (music/provenance.ts). An audio track written into video.json by hand with a file of another
 * origin (a narration put together with other tools, the reference's own sound) is refused. A video with music has it
 * to its end, unless its music plan says it ends without on purpose (musicEnding, a warning). A bed follows the music
 * breaks its plan records (musicBreakGaps, a warning). The edit never cuts off or skips what a person says in a clip
 * (nativeSpeechSplices), and speaking clips join by hard cuts (speakingCuts).
 */
import { sha256 } from '../../core/util';
import type { Runtime } from '../../runtime';
import { clipMusicExceptions, effectRecorded, readMusicPlan, recordedMusicSeconds, SOUND_FIX, soundSource } from '../music/provenance';
import { breaksSaid, type MusicBreak } from '../sound/breaks';
import { overlapOf } from '../timeline/mix';
import { materialSrc, type FootageTable } from '../timeline/resolve';
import type { Problem, Project, Resolved, SpeechBasis } from '../types';
import { audioSeconds } from '../voice/index';
import { error, warning } from './check-common';
import { checkReplicationSound, REFERENCE_SOUND_RECEIPT, replicationSoundSource } from '../replication/audio-provenance';
import { holdingLength, unknownSpeechOnce, type Holding } from './check-speech-cut';

/** The record beside the voice a spoken fill mixed (retarget/speak.ts): <voice file>.mix.json with the file's hash. */
export const VOICE_RECEIPT = '.mix.json';
/** The files that say a project was made from a reference (template fill, retarget). */
const FROM_REFERENCE = ['reference.facts.json', 'reference.measure.json'];

export const writeVoiceReceipt = async (rt: Runtime, file: string, lines: number): Promise<void> =>
  rt.fs.writeFile(file + VOICE_RECEIPT, JSON.stringify({ version: 1, tool: 'popost video --speak', lines, audioSha256: sha256(await rt.fs.readFile(file)) }, null, 2) + '\n');

const voiceMixed = async (rt: Runtime, file: string): Promise<boolean> => {
  const receipt = await rt.fs.readText(file + VOICE_RECEIPT).then((t) => JSON.parse(t) as { audioSha256?: unknown }, () => undefined);
  return receipt !== undefined && receipt.audioSha256 === (await rt.fs.readFile(file).then(sha256, () => undefined));
};

const seconds = (frame: number, fps: number): string => (frame / fps).toFixed(2) + ' s';

/** The voice-over's lines against the lines people say in clips: one speech at a time. */
export const speechOverlap = (r: Resolved): Problem[] => {
  const s = r.speech;
  if (!s?.voice.length) return [];
  return s.dialogue.flatMap((d): Problem[] => {
    const hit = overlapOf(s.voice, d.spans);
    if (!hit) return [];
    const [voice, line] = hit, fps = r.canvas.fps;
    return [error('tracks.' + d.id.replace(/\.audio$/, ''), 'The voice-over speaks from ' + seconds(voice[0], fps) + ' to ' + seconds(voice[1], fps) + ' while the person of the clip speaks (' + seconds(line[0], fps) + ' to ' + seconds(line[1], fps) + '): two speeches are heard at once.',
      'Leave the voice-over\'s line of that beat empty, or move it to a beat in which nobody speaks; a line a person says on camera belongs to the clip alone.')];
  });
};

const overlap = (a: readonly [number, number], b: readonly [number, number]): [number, number] | undefined => {
  const span: [number, number] = [Math.max(a[0], b[0]), Math.min(a[1], b[1])];
  return span[1] > span[0] ? span : undefined;
};

/**
 * One music source at any moment (video-sound.md, R2 and R4). The video's music track gives way by itself to a clip
 * that brings music (timeline/mix.ts), so what is refused is what the mix cannot settle: two music tracks at once, a
 * music track whose "gain" keeps it up under such a clip, and two clips with music heard together.
 */
export const musicOverlap = (r: Resolved): Problem[] => {
  const m = r.music;
  if (!m) return [];
  const fps = r.canvas.fps, out: Problem[] = [];
  const said = (s: readonly [number, number]): string => seconds(s[0], fps) + ' to ' + seconds(s[1], fps);
  m.tracks.forEach((a, i) => m.tracks.slice(i + 1).forEach((b) => {
    const hit = overlap(a.span, b.span);
    if (hit) out.push(error('tracks.' + b.id, 'Two music tracks are heard at once from ' + said(hit) + ' ("' + a.id + '" and "' + b.id + '"): a video has one music source at any moment.', 'Keep one bed for the whole video; when the music changes on purpose, end one track ("during") where the next begins.'));
  }));
  for (const c of m.clips) {
    const id = c.id.replace(/\.audio$/, '');
    for (const t of m.tracks.filter((x) => x.fixed)) {
      const hit = overlap(c.span, t.span);
      if (hit) out.push(error('tracks.' + t.id, 'The music track "' + t.id + '" keeps its level ("gain") from ' + said(hit) + ' while "' + id + '" brings ' + (c.exhibit ? 'its own sound as an exhibit' : 'music of its own') + ': two musics are heard at once.', 'Remove "gain" from the music track: it then gives way for the clip and comes back after it. Or make the clip\'s sound "ambience" or "silent" where it should not bring its own.'));
    }
  }
  m.clips.forEach((a, i) => m.clips.slice(i + 1).forEach((b) => {
    const hit = overlap(a.span, b.span);
    if (hit) out.push(error('tracks.' + b.id.replace(/\.audio$/, ''), 'Two clips that bring music of their own are heard at once from ' + said(hit) + ' ("' + a.id.replace(/\.audio$/, '') + '" and "' + b.id.replace(/\.audio$/, '') + '").', 'Give one of them "sound": "silent" (or "audio": false) for that stretch.'));
  }));
  return out;
};

/**
 * Music inside a clip rests on a recorded basis (R4): every clip made with music names an exception the project's
 * music plan records for it (or for the whole video). Music that changes by segment (b) lets the bed give way under
 * those clips (the mix does it); recorded for the whole video, like one continuous clip (a), it leaves no room for a
 * bed at all.
 */
export const clipMusicRecords = async (rt: Runtime, dir: string, r: Resolved): Promise<Problem[]> => {
  const recorded = await clipMusicExceptions(rt, dir);
  const name = (id: string): string => id.replace(/\.audio$/, '');
  const carrying = (r.music?.clips ?? []).filter((c) => !c.exhibit && c.basis);
  const out = carrying.filter((c) => c.basis !== 'model-native' && !recorded.some((e) => e.basis === c.basis && (e.clip === c.file || e.clip === 'all'))).map((c) =>
    error('tracks.' + name(c.id), 'The clip of "' + name(c.id) + '" (' + c.file + ') was made with music of its own ("' + c.basis + '"), and the project\'s music plan records no such exception for it.',
      'Record what it rests on and show it to the user with the plan: popost video music plan --project <dir> --clip-music ' + c.file + ' --basis ' + c.basis + ' --why "<the reference reading, or the user\'s words>". Or use the clip without its sound ("soundMode": "silent").'));
  const whole = recorded.find((e) => e.clip === 'all' && (e.basis === 'single-clip' || e.basis === 'per-segment'));
  const bed = r.music?.tracks[0];
  if (whole && bed)
    out.push(error('tracks.' + bed.id, 'The music plan records "' + whole.basis + '" for the whole video (' + (whole.basis === 'single-clip' ? 'one continuous clip keeps its own soundtrack' : 'the music changes with its segments') + '), and the video has a music track as well.', 'Remove the music track: such a video has no bed. Or drop the exception (popost video music plan --project <dir> --drop-clip-music all) when the plan changed.'));
  return out;
};

/** A clip in which a person speaks, as the build read it: its rate, where its speech is (seconds) and on what basis. */
export interface SpeakingClip { fps: number; spans: readonly [number, number][]; basis: SpeechBasis }

/** Stretches in order, those that touch joined: the slots of two lines said one after the other are one stretch. */
const joined = (spans: readonly [number, number][]): [number, number][] =>
  [...spans].sort((a, b) => a[0] - b[0]).reduce<[number, number][]>((out, [s, e]) => {
    const last = out[out.length - 1];
    return last && s <= last[1] + 1e-6 ? [...out.slice(0, -1), [last[0], Math.max(last[1], e)]] : [...out, [s, e]];
  }, []);

/** The speaking clips of a project by their src: the video materials whose facts have speech (media/footage.ts). */
export const speakingClipsOf = (project: Project, footage: FootageTable): Map<string, SpeakingClip> =>
  new Map(project.materials.flatMap((m) => {
    const f = footage[m.id];
    if (m.kind !== 'video' || !m.file || !f || 'error' in f || !f.speech?.length) return [];
    return [[materialSrc(m), { fps: f.fps, spans: joined(f.speech), basis: f.speechObserved ? 'measured' : f.speechBasis ?? 'asked' }] as const];
  }));

const BASIS_SAID: Readonly<Record<SpeechBasis, string>> = {
  measured: 'speech times measured from what the clip says',
  asked: 'speech times are the slots its lines were asked for, not measured',
  whole: 'its speech times are not known, so the whole clip counts as speech',
};
/** What the fix of a problem on unmeasured speech adds. */
const MEASURE = ' The times are not measured yet: popost video speech-check <project> measures where the words really are (priced first), and this check then follows them.';

/**
 * Speaking clips join by hard cuts. A transition mixes two pictures and takes time; over a spoken word it shows a
 * mouth that is half another picture. Refused: a transition whose frames lie on a line a person says on camera.
 * clips: the speaking clips by src (speakingClipsOf), to say on what basis the times of the line are known.
 */
export const speakingCuts = (r: Resolved, clips: ReadonlyMap<string, SpeakingClip> = new Map()): Problem[] => {
  const dialogue = r.speech?.dialogue ?? [];
  if (!dialogue.length) return [];
  return r.segments.flatMap((s): Problem[] => {
    const t = s.transition;
    if (!t) return [];
    const during: [number, number] = [t.a, t.a + t.frames];
    const hit = dialogue.find((d) => d.spans.some((span) => overlap(span, during)));
    if (!hit) return [];
    const basis = clips.get(r.audio.find((a) => a.id === hit.id)?.src ?? '')?.basis;
    return [error('segments.' + s.id + '.in', 'The ' + t.kind + ' into "' + s.id + '" (' + seconds(during[0], r.canvas.fps) + ' to ' + seconds(during[1], r.canvas.fps) + ') lies over words a person says on camera' + (basis ? ' (' + BASIS_SAID[basis] + ')' : '') + '.',
      'Join speaking clips by a hard cut ("transition": "cut"), or cut where nobody speaks. The sound of a line may run on under the next picture instead: an audio track with "bed": true over that span (video-sound.md, "Sound that runs past its picture").' + (basis && basis !== 'measured' ? MEASURE : ''))];
  });
};

export interface SpeechUse { id: string; start: number; end: number; sourceStart: number; sourceEnd: number }

/** The sound of a use is not speech here: the use (or the clip's receipt) makes it an exhibit or an ambience. */
const notSpeech = (r: Resolved, project: Project, footage: FootageTable, id: string): boolean => {
  const name = id.replace(/\.audio$/, '');
  const k = r.segments.findIndex((s) => s.id === name);
  const base = k >= 0 ? project.segments[k]?.base : undefined;
  const track = project.tracks.find((t) => t.id === name);
  const spec = base && 'material' in base ? base : track?.type === 'video' ? track : undefined;
  const f = spec ? footage[spec.material] : undefined;
  const mode = spec?.soundMode ?? (f && !('error' in f) ? f.sound : undefined);
  return mode === 'exhibit' || mode === 'ambience';
};

/** Every heard play of a speaking clip's sound, by src: the shots that show it, and a bed that carries it under others. */
export const speechUses = (r: Resolved, project: Project, footage: FootageTable, clips: ReadonlyMap<string, SpeakingClip>): Map<string, SpeechUse[]> => {
  const dialogue = new Set(r.speech?.dialogue.map((d) => d.id));
  const bySource = new Map<string, SpeechUse[]>();
  for (const a of r.audio) {
    if (!clips.has(a.src) || (!dialogue.has(a.id) && a.id.endsWith('.audio') && notSpeech(r, project, footage, a.id))) continue;
    const sourceStart = a.from ? a.from.frame / a.from.fps : 0;
    const end = Math.min(a.end ?? r.frames, r.frames);
    const use = { id: a.id, start: a.start, end, sourceStart, sourceEnd: sourceStart + (end - a.start) / r.canvas.fps * (a.speed ?? 1) };
    bySource.set(a.src, [...(bySource.get(a.src) ?? []), use]);
  }
  return bySource;
};

/**
 * Native speech is never cut off or skipped by the edit, in any project that plays a clip with speech (a speech receipt
 * beside it, or a strict observation): checked on what the mix actually plays, a bed under other pictures included.
 * Refused: a play that starts or ends inside a stretch of speech unless the play next to it on the timeline continues
 * the same take seamlessly (within one source frame: a visual split rounds its offset), and two plays of a clip back
 * to back whose source jumps forward over speech (words skipped) or back over it (words heard twice). An error when
 * the times were measured or are the slots the lines were asked for: a model speaks near its slots, so a cut inside
 * one most likely cuts a word, and speech-check measures the real times; a play that ends inside a line also gets the
 * length its segment or window needs (check-speech-cut.ts). When no time is known (a receipt without lines, an
 * unobserved strict draft) the whole clip counts as speech, and nothing tells a trimmed silence from a cut word: one
 * warning names those clips and says what to run; the final render asks for the measurement (sound/speech-gate.ts).
 */
export const nativeSpeechSplices = (r: Resolved, project: Project, footage: FootageTable): Problem[] => {
  const clips = speakingClipsOf(project, footage);
  const all = [...speechUses(r, project, footage, clips)].map(([src, uses]) => {
    const clip = clips.get(src) as SpeakingClip;
    return { src, whole: clip.basis === 'whole', problems: uses.flatMap((use) => speechSpliceProblems(r, src, use, uses, clip, project)) };
  });
  // Clips whose speech times are not known are named once, with what to run (check-speech-cut.ts).
  const unknown = all.filter((x) => x.whole && x.problems.length);
  return [...all.filter((x) => !x.whole).flatMap((x) => x.problems), ...unknownSpeechOnce(unknown.flatMap((x) => x.problems), unknown.map((x) => x.src))];
};

const atOf = (r: Resolved, id: string): string => {
  const name = id.replace(/\.audio$/, '');
  return (r.segments.some((s) => s.id === name) ? 'segments.' : 'tracks.') + name;
};

/** The stretches of speech inside [a, b] (seconds of the source), and how long they are together. */
export const speechWithin = (spans: readonly [number, number][], a: number, b: number): { said: [number, number][]; seconds: number } => {
  const said = spans.flatMap(([s, e]): [number, number][] => (Math.min(e, b) - Math.max(s, a) > 1e-6 ? [[Math.max(s, a), Math.min(e, b)]] : []));
  return { said, seconds: said.reduce((n, [s, e]) => n + e - s, 0) };
};

const range = (s: number, e: number): string => s.toFixed(2) + '-' + e.toFixed(2) + ' s';
const rate = (fps: number): string => String(Number(fps.toFixed(3)));

/** The junction of two plays of a clip back to back whose source does not continue: the speech it skips or repeats. */
const jumpProblem = (r: Resolved, src: string, before: SpeechUse, use: SpeechUse, clip: SpeakingClip): Problem | undefined => {
  const forward = use.sourceStart > before.sourceEnd;
  const jumped = speechWithin(clip.spans, Math.min(use.sourceStart, before.sourceEnd), Math.max(use.sourceStart, before.sourceEnd));
  if (!jumped.said.length) return undefined;
  const name = (u: SpeechUse): string => '"' + u.id.replace(/\.audio$/, '') + '"';
  const what = forward ? 'it skips ' + jumped.seconds.toFixed(2) + ' s of its speech, ' : jumped.seconds.toFixed(2) + ' s of its speech is heard twice, ';
  return (clip.basis === 'whole' ? warning : error)(atOf(r, use.id),
    name(before) + ' and ' + name(use) + ' play "' + src + '" back to back, and ' + name(use) + ' starts ' + Math.abs(use.sourceStart - before.sourceEnd).toFixed(2) + ' s ' + (forward ? 'later' : 'earlier') + ' in the source than ' + name(before) + ' ends (' + before.sourceEnd.toFixed(2) + ' s, then ' + use.sourceStart.toFixed(2) + ' s): ' + what + jumped.said.map(([s, e]) => range(s, e)).join(', ') + ' in the source (' + BASIS_SAID[clip.basis] + ').',
    'Continue the take where ' + name(before) + ' ends: "in": ' + Math.round(before.sourceEnd * clip.fps) + ' on ' + name(use) + ' ("in" counts frames of the clip itself, at its own ' + rate(clip.fps) + ' fps, not frames of the video). To leave words out on purpose, end and start the two plays at a pause.' + (clip.basis === 'measured' ? '' : MEASURE));
};

/** How much longer a play that ends inside a stretch of speech must last: to its end, and to the end of all the clip says. */
const holding = (clip: SpeakingClip, span: readonly [number, number], source: number, frames: (s: number) => number): Holding => {
  const last = Math.max(...clip.spans.map(([, e]) => e));
  return { more: frames(span[1] - source), ...(last > span[1] + 1e-6 ? { all: { more: frames(last - source), until: last } } : {}) };
};

/** A play that starts or ends inside a stretch of speech, with no play of the clip next to it on the timeline. */
const edgeProblem = (r: Resolved, src: string, use: SpeechUse, edge: 'starts' | 'ends', span: readonly [number, number], clip: SpeakingClip, project: Project): Problem => {
  const fps = r.canvas.fps, name = '"' + use.id.replace(/\.audio$/, '') + '"';
  const source = edge === 'starts' ? use.sourceStart : use.sourceEnd;
  const speed = use.end > use.start ? (use.sourceEnd - use.sourceStart) / ((use.end - use.start) / fps) : 1;
  const frames = (s: number): number => Math.ceil((Math.abs(s) * fps) / Math.max(1e-6, speed));
  // The other way out, where the play keeps a part of its own: start after the words, or end before them.
  const fix = edge === 'starts'
    ? 'Start it where the clip is silent: "in": ' + Math.floor(span[0] * clip.fps) + ' (before the words)' + (span[1] < use.sourceEnd ? ' or ' + Math.ceil(span[1] * clip.fps) + ' (after them)' : '') + ', in frames of the clip at its own ' + rate(clip.fps) + ' fps'
    : 'End it where the clip is silent: ' + frames(span[1] - source) + ' frames longer (to ' + span[1].toFixed(2) + ' s of the source; shorten the shot after it by as much to keep the length)' + (span[0] > use.sourceStart ? ', or ' + frames(source - span[0]) + ' frames shorter (before ' + span[0].toFixed(2) + ' s)' : '');
  return (clip.basis === 'whole' ? warning : error)(atOf(r, use.id),
    'The sound of ' + name + ' ' + edge + ' inside speech at ' + seconds(edge === 'starts' ? use.start : use.end, fps) + ' of the video: "' + src + '" is at ' + source.toFixed(2) + ' s, inside its speech ' + range(span[0], span[1]) + ' (' + BASIS_SAID[clip.basis] + '), so ' + (edge === 'starts' ? 'its first' : 'its last') + ' words are cut off.' +
      (edge === 'ends' && clip.basis !== 'whole' ? holdingLength(r, project, use.id, holding(clip, span, source, frames)) : ''),
    fix + '; or keep the take audible across the picture cut (an audio track with "bed": true, video-sound.md, "Sound that runs past its picture").' + (clip.basis === 'measured' ? '' : MEASURE));
};

const speechSpliceProblems = (r: Resolved, src: string, use: SpeechUse, uses: SpeechUse[], clip: SpeakingClip, project: Project): Problem[] => {
  const tolerance = 1 / clip.fps + 1e-6;
  const within = (time: number) => clip.spans.find(([s, e]) => time > s + 1e-6 && time < e - 1e-6);
  // A play back to back with another play of the clip: their junction is checked once, as a jump of the source.
  const before = uses.find((u) => u !== use && u.end === use.start);
  const after = uses.find((u) => u !== use && u.start === use.end);
  const jump = before && Math.abs(before.sourceEnd - use.sourceStart) > tolerance ? jumpProblem(r, src, before, use, clip) : undefined;
  const start = before ? undefined : within(use.sourceStart);
  const end = after ? undefined : within(use.sourceEnd);
  return [...(jump ? [jump] : []), ...(start ? [edgeProblem(r, src, use, 'starts', start, clip, project)] : []), ...(end ? [edgeProblem(r, src, use, 'ends', end, clip, project)] : [])];
};

/** Every audio track of a project made from a reference names a sound with a record; dir: the project directory. */
export const soundRecords = async (rt: Runtime, dir: string, project: Project): Promise<Problem[]> => {
  const made = await Promise.all(FROM_REFERENCE.map((f) => rt.fs.stat(rt.path.join(dir, f))));
  if (!made.some(Boolean)) return [];
  const out: Problem[] = [];
  for (const t of project.tracks) {
    if (t.type !== 'audio' || t.bed) continue;
    const file = project.materials.find((m) => m.id === t.material)?.file;
    if (!file) continue;
    const full = rt.path.resolve(dir, file);
    // A missing file is the project check's to report.
    if (!(await rt.fs.stat(full)) || (await voiceMixed(rt, full)) || (await soundSource(rt, full, dir))) continue;
    // An effect (role "sfx") plays a file with the record of the command that brought it in (music/provenance.ts).
    if (t.role === 'sfx' && await effectRecorded(rt, full)) continue;
    if (t.role === 'voice' && t.lines?.length && await replicationSoundSource(rt, dir, file) === 'registered-voice') continue;
    out.push(t.role === 'sfx'
      ? error('tracks.' + t.id, 'The effect "' + t.id + '" plays "' + file + '", which has no record of where it came from (' + rt.path.basename(file) + '.sfx.json, or the file changed after it was written).', 'Bring the effect in from the effects catalogue (popost video sfx get), which writes its record; or use a sound file the user gave (popost video music own).')
      : error('tracks.' + t.id, 'The audio track "' + t.id + '" plays "' + file + '", which has no record of where it came from: it is neither the voice template fill --speak mixed, nor generated music, nor a sound file the user gave.', SOUND_FIX));
  }
  return out;
};

/** Seconds of the end of a video that its music may leave without: the fade of a track cut to the video, frame rounding. */
export const MUSIC_TAIL_SECONDS = 1;

/** A music track's file and its length in seconds (undefined when it could not be read). */
export interface MusicFile { file: string; seconds?: number }

/** The frame on which a music track stops being heard: the end of its span, or where its file runs out before that. */
const heardUntil = (r: Resolved, track: { id: string; span: [number, number] }, f: MusicFile | undefined): { end: number; ranOut: boolean } => {
  const a = r.audio.find((x) => x.id === track.id);
  if (!a || f?.seconds === undefined) return { end: track.span[1], ranOut: false };
  const skipped = a.from ? a.from.frame / a.from.fps : 0;
  const runsOut = a.start + Math.round(((f.seconds - skipped) / (a.speed ?? 1)) * r.canvas.fps);
  return runsOut < track.span[1] ? { end: runsOut, ranOut: true } : { end: track.span[1], ranOut: false };
};

/**
 * A video with music has it to its end: a warning when the last music (a music track, or a clip that brings its own)
 * is heard more than MUSIC_TAIL_SECONDS before the video ends, because a file ran out (a generated track came back
 * shorter, the video became longer) or a track's span ends early. files: each music track's file, by track id.
 */
export const musicEnding = (r: Resolved, files: ReadonlyMap<string, MusicFile>): Problem[] => {
  const tracks = r.music?.tracks ?? [];
  if (!tracks.length) return [];
  const fps = r.canvas.fps;
  const heard = tracks.map((t) => ({ id: t.id, ...heardUntil(r, t, files.get(t.id)) }));
  const last = heard.reduce((a, b) => (b.end > a.end ? b : a));
  const end = Math.max(last.end, ...(r.music?.clips ?? []).map((c) => c.span[1]));
  const gap = (r.frames - end) / fps;
  if (!(gap > MUSIC_TAIL_SECONDS)) return [];
  const f = files.get(last.id);
  const why = last.end < end ? '' : last.ranOut && f ? ' (the file "' + f.file + '" of track "' + last.id + '" is ' + (f.seconds ?? 0).toFixed(2) + ' s long)' : ' (track "' + last.id + '" ends there)';
  return [warning('tracks.' + last.id, 'The music ends at ' + (end / fps).toFixed(2) + ' s, ' + gap.toFixed(2) + ' s before the video ends (' + (r.frames / fps).toFixed(2) + ' s): its last ' + gap.toFixed(2) + ' s have no music' + why + '.',
    'Give the video music to its end: a longer track (popost video music make with a larger --seconds is a new order, priced and agreed anew; or a longer file of the user\'s), or end the video with the music (shorten its last segment by ' + gap.toFixed(2) + ' s). When the video ends without music on purpose (the reference does, or the user asked), record it: popost video music plan --project <dir> --silent-end "<the words of the reading or of the user>".')];
};

/** The file of an audio track of the project, as video.json names it. */
const trackFile = (project: Project, id: string): string | undefined => {
  const t = project.tracks.find((x) => x.id === id);
  return t?.type === 'audio' ? project.materials.find((m) => m.id === t.material)?.file : undefined;
};

/**
 * musicEnding for a project directory: the length of a generated track from its receipt (music make measured the file
 * it wrote), else measured here; nothing when the music plan records a silent end.
 */
export const musicEndingProblems = async (rt: Runtime, dir: string, project: Project, r: Resolved): Promise<Problem[]> => {
  const tracks = r.music?.tracks ?? [];
  if (!tracks.length || (await readMusicPlan(rt, dir))?.silentEnd) return [];
  const files = await Promise.all(tracks.map(async (t): Promise<[string, MusicFile] | undefined> => {
    const file = trackFile(project, t.id);
    if (!file) return undefined;
    const full = rt.path.resolve(dir, file);
    const seconds = (await recordedMusicSeconds(rt, full)) ?? (await audioSeconds(rt, full).catch(() => undefined));
    return [t.id, { file, ...(seconds !== undefined ? { seconds } : {}) }];
  }));
  return musicEnding(r, new Map(files.filter((x): x is [string, MusicFile] => x !== undefined)));
};

/**
 * The bed follows the reference's music breaks (sound/breaks.ts): a warning when there are breaks to follow and the
 * music tracks have fewer gaps than there are breaks. Only their number is compared, not their times: a fill re-timed
 * to its spoken lines moves the gaps with the shots.
 */
export const musicBreakGaps = (r: Resolved, project: Project, breaks: readonly MusicBreak[]): Problem[] => {
  const tracks = r.music?.tracks ?? [];
  const bed = tracks[0];
  if (!breaks.length || !bed) return [];
  const gaps = tracks.reduce((n, t) => { const x = project.tracks.find((y) => y.id === t.id); return n + (x?.type === 'audio' ? x.gaps?.length ?? 0 : 0); }, 0);
  if (gaps >= breaks.length) return [];
  const example = JSON.stringify(breaks.map((b) => [b.from, b.to]));
  return [warning('tracks.' + bed.id, 'The reference\'s music stops ' + breaks.length + (breaks.length === 1 ? ' time' : ' times') + ' (' + breaksSaid(breaks) + ', seconds of the reference) and the music plan follows it, but the music track has ' + (gaps ? 'only ' + gaps + ' "gaps"' : 'no "gaps"') + ': the bed plays straight through those stops.',
    'Run template fill again: it writes the gaps from the music plan, moved with the shots when the video is re-timed. Or add "gaps": ' + example + ' to the music track (seconds of this video: the reference\'s times when the video keeps its timing). When the bed should play straight through, record it: popost video music plan --project <dir> --breaks none.')];
};

/** musicBreakGaps for a project directory: the breaks its music plan records, unless it turns them off. */
/**
 * A re-make of a reference with no music and no word on record about music: most often the music step was passed
 * over, and the video comes out silent although its reference has a soundtrack to keep.
 */
export const musicUndecided = async (rt: Runtime, dir: string, r: Resolved): Promise<Problem[]> => {
  if (r.music?.tracks.length || (await readMusicPlan(rt, dir))) return [];
  // reference.facts.json is what template fill writes: the project is a re-make of a reference.
  if (!(await rt.fs.stat(rt.path.join(dir, FROM_REFERENCE[0]!)).then((x) => !!x?.isFile, () => false))) return [];
  return [warning('tracks', 'The video has no music and no music plan is on record.', 'Run popost video music plan --project <this project> --reading <what describe wrote>: where the reference has music and nobody speaks over it, its own soundtrack is kept by default (free, no agreement needed); --music none records a video without music. A video without any sound on purpose also needs --silent-end "<the user\'s words>".')];
};

/**
 * A re-make of a reference with no sound effect and no placement on record: most often the step was passed over.
 * popost video sfx place writes the record (sfx-placed.json) also when it places nothing, so this asks once.
 */
export const effectsUndecided = async (rt: Runtime, dir: string, project: Project): Promise<Problem[]> => {
  if (project.tracks.some((t) => t.type === 'audio' && t.role === 'sfx')) return [];
  const there = (f: string): Promise<boolean> => rt.fs.stat(rt.path.join(dir, f)).then((x) => !!x?.isFile, () => false);
  if (!(await there(FROM_REFERENCE[0]!)) || (await there('sfx-placed.json'))) return [];
  return [warning('tracks', 'The video has no sound effects and none were placed.', 'Run popost video sfx place <this project> (free): it sounds the transitions and the cues the scenes declare, and places nothing where the reference is known to have no effects. Run it also when the reference\'s effects are unknown.')];
};

export const musicBreakProblems = async (rt: Runtime, dir: string, project: Project, r: Resolved): Promise<Problem[]> => {
  if (!r.music?.tracks.length) return [];
  const plan = await readMusicPlan(rt, dir);
  return plan && !plan.breaksOff && plan.music !== 'none' ? musicBreakGaps(r, project, plan.breaks ?? []) : [];
};


/** Keep a separated reference stem on one continuous music track, using silence inherent in that stem. */
export const referenceBedRecords = async (rt: Runtime, dir: string, project: Project, r: Resolved):
Promise<{ continuous: ReadonlySet<string>; problems: Problem[] }> => {
  const continuous = new Set<string>(), problems: Problem[] = [];
  for (const track of project.tracks) {
    if (track.type !== 'audio' || track.role !== 'music') continue;
    const file = project.materials.find(m => m.id === track.material)?.file;
    if (!file) continue;
    const full = rt.path.resolve(dir, file);
    if (!await rt.fs.stat(full + REFERENCE_SOUND_RECEIPT)) continue;
    const strict = await checkReplicationSound(rt, dir, file);
    problems.push(...strict.problems);
    if (strict.source !== 'reference-stem') continue;
    const mix = r.audio.find(a => a.id === track.id);
    const enough = mix && await audioSeconds(rt, full) + 0.01 >= (mix.from ? mix.from.frame / mix.from.fps : 0) + r.frames / r.canvas.fps;
    if (!mix || mix.start !== 0 || (mix.end ?? r.frames) !== r.frames || track.gain === undefined ||
        track.gaps?.length || mix.duck || !enough) {
      problems.push(error('tracks.' + track.id, 'The separated reference bed must cover the full video continuously at one base gain.',
        'Use one music track from start to end at an explicit gain, with no inserted gaps. Keep the reference breaks in the source stem.'));
      continue;
    }
    continuous.add(track.id);
  }
  return { continuous, problems };
};

/** Independent audio respects native speech and soundtrack ownership in mixed projects. */
export const nativeAudioRecords = async (rt: Runtime, dir: string, project: Project, r: Resolved, referenceBeds?: ReadonlySet<string>): Promise<Problem[]> => {
  const native: [number, number][] = [];
  const add = async (id: string, start: number, end: number): Promise<void> => {
    const file = project.materials.find(m => m.id === id)?.file;
    if (file && await generatedClip(rt, dir, file)) native.push([start, end]);
  };
  for (const segment of r.segments) if (segment.base.kind === 'video') await add(segment.base.play.material, segment.start, segment.end);
  for (const item of r.items) if (item.play) await add(item.play.material, item.start, item.end);
  if (!native.length) return [];
  const out: Problem[] = [];
  for (const track of project.tracks) {
    if (track.type !== 'audio' || track.role === 'sfx') continue;
    // A verified continuous reference bed is the music owner. musicOverlap still rejects any competing clip music.
    if (track.role === 'music' && referenceBeds?.has(track.id)) continue;
    const file = project.materials.find(m => m.id === track.material)?.file;
    if (!file || await generatedClip(rt, dir, file)) continue;
    const full = rt.path.resolve(dir, file);
    if (await uploadedSound(rt, full) || await requestedSound(rt, dir, full)) continue;
    const resolved = r.audio.find(a => a.id === track.id);
    if (!resolved) continue;
    // Voice lines and explicit gaps are audible windows; the padded mixed file need not speak throughout.
    const spans: [number, number][] = track.role === 'voice' && r.speech?.voice.length ? r.speech.voice : [[resolved.start, resolved.end ?? r.frames]];
    const audible = spans.flatMap(span => {
      let windows: [number, number][] = [span];
      for (const gap of track.gaps ?? []) {
        const a = Math.round(gap[0] * r.canvas.fps), b = Math.round(gap[1] * r.canvas.fps);
        windows = windows.flatMap(([from, to]): [number, number][] => {
          const parts: [number, number][] = [];
          if (from < Math.min(to, a)) parts.push([from, Math.min(to, a)]);
          if (Math.max(from, b) < to) parts.push([Math.max(from, b), to]);
          return parts;
        });
      }
      return windows;
    });
    if (audible.some(span => native.some(n => overlap(span, n)))) out.push(error('tracks.' + track.id,
      'Independent audio overlaps AI-generated video. Its speech and soundtrack must stay native.',
      'Use a verified user-uploaded audio file or the generated music the user asked for (music plan --music generated --asked), or restrict this track to non-AI spans with during/at/gaps. Do not replace model speech with TTS or model music with the standalone music service.'));
  }
  return out;
};
