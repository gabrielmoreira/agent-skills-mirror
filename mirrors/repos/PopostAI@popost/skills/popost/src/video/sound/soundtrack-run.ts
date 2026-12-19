/**
 * The check of a finished video's sound track, run on a render: the script of the project as built (soundtrack-script.ts),
 * the words a transcriber hears in the render, their findings (soundtrack.ts), and the record of the check in the
 * project (soundtrack.check.json), bound to the render's bytes. `popost video speech-check <project> --final <render>`
 * and `popost video readback` both run it and write the record; the transcript is the one readback keeps by the hash of
 * the render's sound (eval/readback-run.ts), so the two never pay for the same sound twice. A strict replication is
 * accepted only with the record of its very artifact and no error in it (finalSpeechGate).
 */
import { sha256File } from '../../core/util';
import type { Runtime } from '../../runtime';
import { joinWords } from '../speech/index';
import type { Transcript } from '../speech/types';
import type { FootageInfo, Problem, Project, Resolved } from '../types';
import { checkSoundtrack, soundtrackProblems, type ProjectScript, type SoundtrackFinding } from './soundtrack';
import { projectScript } from './soundtrack-script';

/** Where the last check of a finished video's sound track is kept, in the project. */
export const SOUNDTRACK_FILE = 'soundtrack.check.json';
const FORMAT = 'popost-video-soundtrack-check';

export interface SoundtrackRecord {
  format: typeof FORMAT;
  version: 1;
  /** The SHA-256 of the render that was heard. */
  artifactSha256: string;
  /** Lines of the script the render should say, and what was heard in it. */
  lines: number;
  heard: string;
  findings: SoundtrackFinding[];
  ok: boolean;
}

export interface SoundtrackRun { script: ProjectScript & { languages: string[] }; findings: SoundtrackFinding[]; problems: Problem[]; record: SoundtrackRecord }

/** The script of a built project (compile/index.ts, BuiltPage with timelineOnly or whole). */
export const scriptOfBuilt = (rt: Runtime, dir: string, built: { project: Project; resolved: Resolved; facts?: Readonly<Record<string, FootageInfo>> }): Promise<ProjectScript & { languages: string[] }> =>
  projectScript(rt, dir, built.project, built.resolved, built.facts ?? {});

/**
 * The findings of a render's transcript against the script, written as the project's record. transcript: undefined for
 * a render without sound (every line is then missing). Its frames are the render's; the timeline's may differ in rate.
 */
export const runSoundtrackCheck = async (rt: Runtime, o: { dir: string; video: string; resolved: Resolved; script: ProjectScript & { languages: string[] }; transcript?: Transcript }): Promise<SoundtrackRun> => {
  const fps = o.resolved.canvas.fps, scale = o.transcript ? fps / o.transcript.fps : 1;
  const heard = (o.transcript?.words ?? []).map((w) => ({ text: w.text, start: Math.round(w.start * scale), end: Math.max(Math.round(w.start * scale) + 1, Math.round(w.end * scale)) }));
  const findings = checkSoundtrack(o.script, heard, { fps, segments: o.resolved.segments.map((s) => ({ id: s.id, start: s.start, end: s.end })) });
  const record: SoundtrackRecord = { format: FORMAT, version: 1, artifactSha256: await sha256File(rt, o.video), lines: o.script.lines.length, heard: joinWords(o.transcript?.words ?? []), findings, ok: !findings.some((f) => f.level === 'error') };
  await rt.fs.writeFile(rt.path.join(o.dir, SOUNDTRACK_FILE), JSON.stringify(record, null, 2) + '\n');
  return { script: o.script, findings, problems: soundtrackProblems(findings), record };
};

const readRecord = async (rt: Runtime, dir: string): Promise<SoundtrackRecord | undefined> => {
  const r = await rt.fs.readText(rt.path.join(dir, SOUNDTRACK_FILE)).then((t) => JSON.parse(t) as Partial<SoundtrackRecord> | null, () => undefined);
  return r?.format === FORMAT && r.version === 1 && typeof r.artifactSha256 === 'string' && Array.isArray(r.findings) ? (r as SoundtrackRecord) : undefined;
};

/**
 * What a final review asks of a project that has a script: the sound track of this very artifact was checked and has
 * no error. Nothing for a project that says nothing. shown, artifact: as the user typed them, for the command.
 */
export const finalSpeechGate = async (rt: Runtime, o: { dir: string; shown: string; artifact: string; fingerprint: string; lines: number }): Promise<Problem[]> => {
  if (!o.lines) return [];
  const run = 'popost video speech-check ' + o.shown + ' --final ' + o.artifact;
  const record = await readRecord(rt, o.dir);
  if (!record || record.artifactSha256 !== o.fingerprint)
    return [{ level: 'error', at: SOUNDTRACK_FILE, message: 'The sound track of this artifact was not checked against the script: the project says ' + o.lines + ' line' + (o.lines === 1 ? '' : 's') + ', and ' + (record ? 'the last check heard another file' : 'no check has heard the finished video') + '.',
      fix: 'Run ' + run + ' (popost.ai\'s transcription is priced first, exit code 3; then the same command with --confirm --max-credits N; a sound heard before is free). It hears the whole video and reports words said twice, lines missing or cut off, and words no line has.' }];
  const errors = record.findings.filter((f) => f.level === 'error');
  if (!errors.length) return [];
  return [{ level: 'error', at: SOUNDTRACK_FILE, message: 'The check of this artifact\'s sound track found ' + errors.length + ' error' + (errors.length === 1 ? '' : 's') + ': ' + errors.map((f) => f.message).join(' '),
    fix: 'Fix each as its fix says (' + run + ' prints them), render again and run the check again on the new file.' }];
};
