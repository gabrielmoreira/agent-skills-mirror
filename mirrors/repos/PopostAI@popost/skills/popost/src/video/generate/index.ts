/**
 * Materials that are made, not found: a picture or a clip generated from a prompt. Generation needs a model, which
 * does not live in this package: a Generator is the interface, and POPOST_GEN_CMD names a command that implements it,
 * called as
 *   <command> video|image <request.json> <out-file>
 * with request.json = { "prompt", "seconds"?, "aspect"?, "images"?, "videos"?, "audios"?, "firstFrame"?, "lastFrame"?, "audio"?: false }
 * (references and frames as paths; frames never together with references; "audio": false asks for a clip without a
 * sound track, which a generator may ignore: materials takes the track out of a silent clip that still has one); on
 * success it prints one JSON line, { "credits"?: number }. A command that wants the user to agree to a price first
 * makes nothing, charges nothing, prints { "confirm": { "credits": n, ... } } and exits with 3 (ConfirmNeeded). With
 * POPOST_GEN_NO_WAIT=1 in its environment a command may send the request and return before the file is made: it
 * prints { "pending": { "task"?, "state"?, "chargedCredits"? } } and exits with 4 (StillMaking); the same call later
 * picks the file up, without paying again (a command that does not know POPOST_GEN_NO_WAIT waits, as before). Such a
 * command answers a request with "priceOnly": true the same way whatever budget it has: only the price is wanted. A
 * command that failed may print { "error": { "code", "retryable"?, "reason"?, "refundedCredits"? } } with its non-zero
 * exit code (GenerationFailed, failure.ts): materials then gives refunded credits back to the budget of its call and
 * does not send that request again in the same call.
 * `popost video generate` is such a command on popost.ai (cloud.ts); skills/popost/tools/video/ has examples of tools
 * of your own. Which model runs, at what resolution and under what spending limit is the command's business (and its
 * environment's), never the request's. materials also sets POPOST_GEN_PROJECT (the project: the built-in generator books
 * its charges under the project's task), for a clip POPOST_GEN_FILE and POPOST_GEN_REQUEST (the clip's file, the hash of
 * its request as written), and under --confirm --max-credits N, POPOST_GEN_MAX_CREDITS to what is left of N: the
 * built-in generator holds a clip to the agreement of the project with them (approved.ts); a tool of yours may ignore
 * them. On success the built-in generator prints
 * { "credits", "chargedCredits", "key" }: what the clip cost, what this call charged (0 when it was paid before), and
 * its request key.
 *
 * makeMaterials turns a list of requests into files of a project and writes what each one shows into materials.json,
 * where the plan step reads it. A file that exists is never made again: asking twice costs once.
 */
import { recordNativeClips } from '../native-audio';
import type { Runtime } from '../../runtime';
import { programsOf, toolCommand, withTempDir } from '../host';
import { toolEnv } from '../tool';
import { extractFrame } from '../media/decode';
import { probe } from '../media/ffmpeg';
import { clipAmount } from '../measure/index';
import { error, warning } from '../project/check-common';
import type { Problem } from '../types';
import { sha256, sha256File, writeJson } from '../../core/util';
import { requestHash, startPlan, unplannedNext, type UnplannedClip } from './approved';
import { castImages, personPrompt, readCast } from './cast';
import { finalizeSpeech, isVisibleSpeech, speakersOf, speechAudio, speechPrompt, type SentSpeech, type VisibleSpeech } from './speech';
import { coverageProblems, dialogueProblems, isDialogue, noMusic, timedDialogue, type BeatTimes } from './dialogue';
import { speechBudget, speechBudgetProblems, type MeasuredPace, type SpeechRate } from './speech-budget';
import { LIST_LONGEST } from './takes';
import { measuredPaces } from './speech-pace';
import { referenceBudget } from './reference-budget';
import { readLengthAsked, referenceSeconds } from '../project/length-asked';
import { pl, readProjectLang, withPromptLang, type PromptPolicy } from '../prompt-lang';
import { readClipRecord } from './approved';
import { readVoices, voiceProfile, type VoiceProfile } from '../voice/profile';
import { audioSeconds } from '../voice/index';
import { materialReplicationProblems } from '../replication/production';
import { materialReceiptFile, materialSignatures, readMaterialReceipt, type MaterialProvider, type MaterialReceipt } from './provenance';
import { writeCastReceipt } from '../project/subject-cast';
import { clipMusicExceptions, readMusicPlan } from '../music/provenance';
import { modeProblems, readModeReceipt, silentWithSoundProblems, writeModeReceipt, type ClipMusicBasis, type ModeContext, type RecordedException, type SoundMode } from '../sound/modes';
import { VOICE_NAMED, type VoiceBindingMeta } from '../voice/sample';
import { clipSoundOf, speakerSamples, stripSound, type ClipMusicUse } from './clip-sound';
import { clipVoices, VOICE_FIRST, VOICE_LATE, voicesOwed } from './voice-clips';
import { castPictureCount, productRequestProblems, receiptFile, withProducts, type ReferenceLimits } from '../product/requests';
import { readProductSheet } from '../product/sheet';
import { failedProblem, failureOf, GenerationFailed, referencesSent, withPart, type Failure, type SentReferences } from './failure';
import { fittedList, type FittedPicture } from './picture-fit';
import { guideSoundProblems, guidesAmong, withGuides } from '../media/motion-guide';
import { spansAmong, withSpans } from '../media/reference-span';
import { soundlessProblems } from './soundless';
import { shotListProblems, shotListPrompt, type ShotList } from './shot-list';
import { anchored, anchorIndex, grabAnchor, takesAnchor, takesClipAnchor, ANCHOR_FILE, type AnchorPicture, type AnchorSource } from './anchor';
import { leadOf, recordSittings, silenceProblems, sittingIdOf, sittingPaths, sittingProblems, sittingSentence, sittingsOf, takeSittingFrame, type Sitting, type SittingDeclaration } from './sitting';

export type GenerateKind = 'video' | 'image';

export interface GenerateRequest {
  prompt: string;
  /** Video: whole seconds. */
  seconds?: number;
  /** "16:9", "9:16", "1:1", another W:H, or "adaptive"; which ones a model takes is the generator's business. */
  aspect?: string;
  /** Reference pictures, as paths the command can read. */
  images?: string[];
  /** Reference clips and sounds, as paths, for a clip; a generator that cannot use them refuses the request. */
  videos?: string[];
  audios?: string[];
  /**
   * The picture the clip starts from, and the one it ends on (a path; lastFrame only with firstFrame). A clip made from
   * frames takes no references: a generator refuses a request that has both, and one whose model takes no frames.
   */
  firstFrame?: string;
  lastFrame?: string;
  /**
   * false: the clip is used without its sound ("sound": "silent"). A generator makes it without a sound track where
   * its model can, at that model's price for it; materials takes the sound out of any clip that still has one.
   */
  audio?: false;
  /**
   * Only the price is wanted: a generator that asks before it charges answers with the price (ConfirmNeeded) and makes
   * nothing, whatever budget it has. Sent only to a generator that has just asked for another clip of the same list.
   */
  priceOnly?: true;
}

/** A price the user has not agreed to: what a generator answers instead of charging, with exit code 3. */
export interface PriceToConfirm {
  credits: number;
  model?: string;
  resolution?: string;
  seconds?: number;
  aspectRatio?: string;
  balance?: number | null;
  /** "unplanned": a paid clip that is not one of the clips the user agreed to; clip says which. */
  reason?: 'unplanned';
  clip?: UnplannedClip;
}

/** Nothing was made or charged: the user has to agree to the price first. */
export class ConfirmNeeded extends Error {
  override name = 'ConfirmNeeded';
  constructor(
    readonly confirm: PriceToConfirm,
    message: string,
  ) {
    super(message);
  }
}

/** The exit code of a generator that asks for the user's agreement to a price. */
export const CONFIRM_EXIT = 3;

/**
 * What a generator says of a request it sent and that is still being made: its task, how it stands, what this call
 * charged, and the pictures it fitted to the model before it sent them (picture-fit.ts).
 */
export interface Pending { task?: string; state?: string; chargedCredits?: number; fitted?: FittedPicture[] }

/** The request was sent and is paid for; the file is still being made. The same call later picks it up without a new charge. */
export class StillMaking extends Error {
  override name = 'StillMaking';
  constructor(
    readonly pending: Pending,
    message: string,
  ) {
    super(message);
  }
}

/** The exit code of a generator that sent the request and returned before the file was made (POPOST_GEN_NO_WAIT=1). */
export const PENDING_EXIT = 4;

/**
 * What a generator says it made: what the file cost and, when it says so, what this call charged, the request key and
 * the pictures it fitted to the model before it sent them.
 */
export interface Made { credits?: number; chargedCredits?: number; key?: string; task?: string; fitted?: FittedPicture[] }

export interface Generator {
  /** Makes one file at out, with `env` added to its environment. Resolves with what it cost, when the command says. */
  make(kind: GenerateKind, request: GenerateRequest, out: string, env?: Readonly<Record<string, string>>): Promise<Made>;
}

/** Runs the generator's words with the arguments of its contract; standard error is kept, as before, to its last 4000 characters. */
const run = async (rt: Runtime, words: string[], args: string[], env: Readonly<Record<string, string>> = {}): Promise<{ code: number; stdout: string; stderr: string }> => {
  const r = await programsOf(rt).run([...words, ...args], { env: { ...toolEnv(rt), ...env }, lowPriority: true }).catch((e: unknown) => {
    throw new Error('The generator could not be started (' + (e instanceof Error ? e.message : String(e)) + '). Check POPOST_GEN_CMD.');
  });
  return { code: r.code, stdout: new TextDecoder().decode(r.stdout).slice(-8000), stderr: r.stderr.slice(-4000) };
};

/** The last line of a generator's standard output as the object it should be; {} when it is not one. */
const lastObject = (stdout: string): Record<string, unknown> => {
  try {
    const value: unknown = JSON.parse(stdout.trim().split('\n').pop() ?? '');
    return value !== null && typeof value === 'object' && !Array.isArray(value) ? (value as Record<string, unknown>) : {};
  } catch {
    return {};
  }
};

const isPrice = (value: unknown): value is PriceToConfirm => value !== null && typeof value === 'object' && typeof (value as { credits?: unknown }).credits === 'number';
const isPending = (value: unknown): value is Pending => value !== null && typeof value === 'object' && !Array.isArray(value);
/** A pending answer with its fitted pictures as the contract has them, or without them. */
const withFitted = ({ fitted: listed, ...rest }: Pending): Pending => {
  const fitted = fittedList(listed);
  return { ...rest, ...(fitted ? { fitted } : {}) };
};

/** The generator behind POPOST_GEN_CMD, or undefined when it is not set. It runs its command through `rt`. */
export const commandGenerator = (rt: Runtime): Generator | undefined => {
  const words = toolCommand(rt, 'POPOST_GEN_CMD');
  if (!words) return undefined;
  return {
    make: (kind, request, out, env) =>
      withTempDir(rt, 'popost-video-gen-', async (dir) => {
        const file = rt.path.join(dir, 'request.json');
        await rt.fs.writeFile(file, JSON.stringify(request));
        const r = await run(rt, words, [kind, file, out], env);
        const said = lastObject(r.stdout);
        const why = r.stderr.trim().split('\n').slice(-2).join(' | ');
        if (r.code === CONFIRM_EXIT && isPrice(said.confirm)) throw new ConfirmNeeded(said.confirm, why || 'It costs ' + said.confirm.credits + ' credits and needs the user\'s agreement first; nothing was charged.');
        if (r.code === PENDING_EXIT && isPending(said.pending)) throw new StillMaking(withFitted(said.pending), why || 'It is still being made.');
        const failure = r.code !== 0 ? failureOf(said.error) : undefined;
        if (failure) throw new GenerationFailed(failure, why || 'The generator exited with ' + r.code + ' [' + failure.code + '].');
        if (r.code !== 0) throw new Error(why || 'The generator exited with ' + r.code + '.');
        const count = (v: unknown): number | undefined => (typeof v === 'number' ? v : undefined);
        const [credits, chargedCredits, fitted] = [count(said.credits), count(said.chargedCredits), fittedList(said.fitted)];
        return { ...(credits !== undefined ? { credits } : {}), ...(chargedCredits !== undefined ? { chargedCredits } : {}), ...(typeof said.key === 'string' ? { key: said.key } : {}), ...(typeof said.task === 'string' ? { task: said.task } : {}), ...(fitted ? { fitted } : {}) };
      }),
  };
};

/** One material to make: where it goes in the project, and what it should show. */
export interface MaterialRequest extends GenerateRequest {
  /** Visible role ids from cast.json; [] explicitly declares a shot without people. */
  cast?: string[];
  /**
   * The products of the project's product sheet this file shows (production/product.json; product/requests.ts); []
   * declares that it shows none. Every picture the user gave of them goes with the request as a reference picture,
   * and the sheet's product block into its prompt. A project with a sheet refuses a request without this.
   */
  products?: string[];
  speech?: VisibleSpeech;
  /**
   * The role of the clip's own sound in the video (sound/modes.ts; video-sound.md): "speech", "exhibit", "ambience"
   * or "silent". Left out: speech for a clip with lines, else ambience; narration never implies silence.
   */
  sound?: SoundMode;
  /** Why this clip carries music of its own: one of the exceptions the project's music plan records (music plan --clip-music). */
  clipMusic?: ClipMusicBasis;
  /** Path in the project, for example "assets/desk.mp4". Its extension says what it is. */
  file: string;
  /** What the material shows, for whoever chooses materials later. Default: the prompt. */
  note?: string;
  /** false: this clip shares nothing with the others, so it neither gives nor takes the anchor picture. */
  anchor?: boolean;
  /** The file of another clip (of this list, or of the project): this clip starts from its last frame, as its firstFrame. */
  continues?: string;
  /** A reviewed source frame to continue from; omitted means the last frame. */
  continueAt?: number;
  /**
   * The sitting this clip was filmed in, or why it shares none with the others (sitting.ts): its clips get the
   * sitting's picture with a sentence built from what they share. Kept out of the clip's signature and request hash,
   * as the anchor is: declaring it later neither disowns a clip already made nor makes an agreed clip unplanned.
   */
  sitting?: SittingDeclaration;
  /**
   * Why this speaking clip stays a call of its own where it could go on in the take of its neighbours (takes.ts): each
   * shot another outfit or place, say. Kept out of the clip's signature and request hash, as the sitting is.
   */
  ownTake?: string;
  /** What each shot of the template this clip plays over shows; the program writes their seconds (shot-list.ts). "continuous": one shot on purpose. */
  shots?: ShotList;
}

/** What a clip that was not sent waits for, and why: the anchor's frame, the clip it starts from, a voice, its sitting's first clip or frame. */
export interface ClipWait { file: string; why: 'anchor' | 'continues' | 'sitting-first' | 'sitting-frame'; sitting?: string; at?: number }

/** motionAmount: how much a clip's picture moves (measure/amount.ts), to hold against the reference shot it is for. */
/**
 * pending: sent and paid for, still being made (submitOnly); task is its task on the platform. queued: not sent yet,
 * because what it starts from (waitsFor) is still being made; a later run sends it. failure: what the generator said of
 * a request that failed (its code, whether it may pass again, the model's reason, what was refunded). fitted: the
 * pictures the generator fitted to the model before it sent them (paths in the project where they are in it).
 */
export interface MadeMaterial { receipt?: string; file: string; kind: GenerateKind; made: boolean; credits?: number; chargedCredits?: number; seconds?: number; motionAmount?: number; error?: string; failure?: Failure; fitted?: FittedPicture[]; anchor?: true; waiting?: true; waitsFor?: string; unanchored?: true; confirm?: PriceToConfirm; pending?: true; task?: string; queued?: true; /** Not sent: the first clip of its sitting came in during this command, to be looked at first (sitting.ts); look: the frame the clip would get. */ held?: true; sitting?: string; look?: string; /** What a clip that waited waits for, and why. */ awaits?: ClipWait[] }
/**
 * toConfirm: the prices the user has to agree to before the files that wait for them are made. anchor: the picture the
 * clips got as a reference, and where it came from. A material with waiting was not made because the anchor clip is
 * not there yet: priced only (confirm) when the anchor clip's price waits for the user, not sent at all when it failed.
 */
export interface MaterialsReport { materials: MadeMaterial[]; credits: number; chargedCredits: number; problems: Problem[]; anchor?: { picture: string; from: AnchorSource }; toConfirm?: { credits: number; materials: number }; notes?: string[]; /** The clips of the list that carry music under a recorded exception (R4), for the user with the price. */ clipMusic?: ClipMusicUse[] }

/**
 * What the requests are held to beyond their own shape. times: the template's shots and beats, which give lines that
 * name a beat their times (dialogue.ts); with them, every beat the reference said on camera must be said by one clip
 * of the list, or by a clip the project already has (covered).
 */
export interface RequestPolicy { frames?: boolean; selectedIdentity?: boolean; times?: BeatTimes; covered?: ReadonlySet<number>; /** The exceptions the project records for music inside clips. */ clipMusic?: readonly RecordedException[] }

const VIDEOS = ['.mp4', '.mov', '.webm'];
const PICTURES = ['.png', '.jpg', '.jpeg', '.webp'];
export const NOTES = 'materials.json';
/** The reference lists of a request, and what one entry of each is called. */
const REFERENCES = { images: 'picture', videos: 'clip', audios: 'sound' } as const;
const LISTS = Object.keys(REFERENCES) as (keyof typeof REFERENCES)[];
const ASPECT = /^(\d{1,2}:\d{1,2}|adaptive)$/;

/** The extension of a path as node:path's extname gives it ("" for none, and for a name that starts with its only dot). */
const extOf = (file: string): string => {
  const base = file.split(/[\\/]/).pop() ?? '';
  const dot = base.lastIndexOf('.');
  return dot > 0 ? base.slice(dot) : '';
};

/** The name of a requested file among the inputs the user confirms (inputs/record.ts): "clip:assets/a.mp4", "picture:assets/a.png". */
export const inputKey = (file: string): string => (VIDEOS.includes(extOf(file).toLowerCase()) ? 'clip:' : 'picture:') + file.replace(/\\/g, '/').replace(/^\.\//, '');

const kindOf = (file: string): GenerateKind | undefined => {
  const ext = extOf(file).toLowerCase();
  return VIDEOS.includes(ext) ? 'video' : PICTURES.includes(ext) ? 'image' : undefined;
};

const FRAME_FIX = 'Use frames for a shot that goes on from another clip or needs an exact first picture, and reference pictures ("images") for who or what is in the clip.';

/** What is wrong with the frames of a request: firstFrame, lastFrame and continues. found: the files that exist; clips: the list's clips by file. */
const frameProblems = (r: Partial<MaterialRequest>, at: string, found: ReadonlySet<string>, clips: ReadonlyMap<string, Partial<MaterialRequest>>): Problem[] => {
  if (r.continueAt !== undefined && (!r.continues || !Number.isInteger(r.continueAt) || r.continueAt < 0))
    return [error(at + '.continueAt', '"continueAt" needs "continues" and a nonnegative source frame index.', 'Select the actual cut-out frame of the preceding clip.')];
  if (!usesFrames(r)) return [];
  const out: Problem[] = [];
  const key = r.continues !== undefined ? 'continues' : r.firstFrame !== undefined ? 'firstFrame' : 'lastFrame';
  if (typeof r.file === 'string' && kindOf(r.file) === 'image') return [error(at + '.' + key, 'Only a clip starts from a frame or continues another clip; "' + r.file + '" is a picture.', 'Remove "' + key + '"; a picture takes reference pictures in "images".')];
  if (LISTS.some((k) => Array.isArray(r[k]) && (r[k] as unknown[]).length > 0))
    out.push(error(at + '.' + key, '"firstFrame", "lastFrame" and "continues" cannot be combined with "images", "videos" or "audios": a model starts from a frame or follows references, not both.', FRAME_FIX));
  if (r.continues !== undefined && r.firstFrame !== undefined) out.push(error(at + '.firstFrame', 'A clip that continues another starts from that clip\'s last frame; it cannot name a "firstFrame" too.', 'Remove "firstFrame" or "continues".'));
  if (r.lastFrame !== undefined && r.firstFrame === undefined && r.continues === undefined) out.push(error(at + '.lastFrame', '"lastFrame" is where a clip ends; it needs the picture the clip starts from.', 'Add "firstFrame" (or "continues"), or remove "lastFrame".'));
  for (const k of ['firstFrame', 'lastFrame'] as const) {
    const p = r[k];
    if (p === undefined) continue;
    if (typeof p !== 'string' || !found.has(p) || !PICTURES.includes(extOf(p).toLowerCase())) out.push(error(at + '.' + k, '"' + k + '" is a picture of the project (.png, .jpg or .webp) that exists; ' + JSON.stringify(p) + ' is not.', 'Put the picture into the project and write its path, or remove "' + k + '".'));
  }
  const c = r.continues;
  if (c === undefined) return out;
  const fix = 'Write the "file" of the clip this one goes on from: another clip of this list, or a clip that is already in the project.';
  if (typeof c !== 'string' || kindOf(c) !== 'video' || !(clips.has(c) || found.has(c))) return [...out, error(at + '.continues', '"continues" names a clip of this list or of the project; ' + JSON.stringify(c) + ' is neither.', fix)];
  // Followed back through the list, a chain must end: a clip cannot go on from itself.
  let seen = 0;
  for (let from: string | undefined = c; from !== undefined && seen <= clips.size; seen++) {
    if (from === r.file) return [...out, error(at + '.continues', '"' + r.file + '" would continue itself' + (c === r.file ? '' : ' (through ' + c + ')') + '.', fix)];
    from = clips.get(from)?.continues;
  }
  return out;
};

/** A clip this short is near the shortest a model makes. */
export const SHORT_CLIP = 5;
/** From this many short clips on, a list is asked whether they could be one call. */
export const MANY_SHORT = 3;

/**
 * Advice on how a list is cut into calls: several short clips that could be made in one call. Each call has a sound
 * of its own, so shots made one by one do not sound like one film. Clips that need a call of their own are left out:
 * one with frames, with reference clips or sounds, or that says "anchor": false (another world than the rest).
 */
export const groupingAdvice = (requests: unknown): Problem[] => {
  if (!Array.isArray(requests)) return [];
  const short = requests.flatMap((r: Partial<MaterialRequest> | null, i) =>
    r && typeof r === 'object' && typeof r.file === 'string' && kindOf(r.file) === 'video' && (r.seconds ?? SHORT_CLIP) <= SHORT_CLIP && !usesFrames(r) && r.anchor !== false && !r.videos?.length && !r.audios?.length ? [i] : []);
  if (short.length < MANY_SHORT) return [];
  const seconds = short.reduce((n, i) => n + ((requests[i] as MaterialRequest).seconds ?? SHORT_CLIP), 0);
  return [warning('[' + short[0] + ']', short.length + ' clips of ' + SHORT_CLIP + ' s or less are asked for one by one (' + seconds + ' s in all). Every call has a sound of its own, so shots made one by one do not sound like one film, and a shot shorter than the shortest clip is paid for at the shortest.',
    'When they are consecutive shots of one look, ask for them in one clip up to the model\'s longest: one prompt that lists the shots in order with their lengths and "hard cuts" and asks for one continuous soundtrack; then popost video shots finds the cuts. Keep a clip on its own only for lip-synced speech, an exact first frame, or other reference pictures (video-tools.md, "How many calls").')];
};

/** What is wrong with a list of requests, before anything is paid for. */
export const checkRequests = async (rt: Runtime, requests: unknown, dir: string, policy: RequestPolicy = {}): Promise<Problem[]> => {
  if (!Array.isArray(requests)) return [error('(root)', 'The requests are a JSON list: one entry per material to make.', 'Write [{ "file": "assets/desk.mp4", "prompt": "...", "seconds": 5 }].')];
  const seen = new Set<string>();
  // The reference files that exist, looked up first: the checks below stay one pass over the list.
  const listed = (r: Partial<MaterialRequest>, k: keyof typeof REFERENCES): unknown[] => {
    const list = r[k];
    return Array.isArray(list) ? list : [];
  };
  const named = requests.flatMap((r: Partial<MaterialRequest> | null) => (r && typeof r === 'object' ? [...LISTS.flatMap((k) => listed(r, k)), r.firstFrame, r.lastFrame, r.continues,speechAudio(r.speech), ...sittingPaths(r)].filter((p): p is string => typeof p === 'string') : []));
  const clips = new Map(requests.flatMap((r: Partial<MaterialRequest> | null) => (r && typeof r === 'object' && typeof r.file === 'string' && kindOf(r.file) === 'video' ? [[r.file, r] as const] : [])));
  const found = new Set<string>();
  for (const p of named) if ((await rt.fs.stat(rt.path.resolve(dir, p))) !== null) found.add(p);
  // The files of the list that are there already: a role whose files are all made is not asked about its sittings again.
  const made = new Set<string>();
  for (const r of requests as Partial<MaterialRequest>[]) if (r && typeof r.file === 'string' && (await rt.fs.stat(rt.path.resolve(dir, r.file))) !== null) made.add(r.file);
  const durations=new Map<string,number>();
  for(const r of requests as Partial<MaterialRequest>[]){
    const audio=isVisibleSpeech(r?.speech)&&r.speech.mode==='lip-sync'?speechAudio(r.speech):undefined;
    if(!audio||!found.has(audio))continue;
    try {durations.set(audio,await audioSeconds(rt,rt.path.resolve(dir,audio)));}catch{durations.set(audio,NaN);}
  }
  const preserved=new Set<string>();
  if(requests.some((r:Partial<MaterialRequest>|null)=>r?.cast?.length && r.videos?.length)) {
    try { for(const role of (await readCast(rt,dir)).roles)if(role.identity==='user'||role.identity==='reference')preserved.add(role.id); }
    catch { /* The cast preflight reports missing or invalid manifests before generation. */ }
  }
  // The motion guides among the reference clips: nobody can be recognised in them, so a new cast may follow them.
  const guides = await guidesAmong(rt, dir, requests.flatMap((r: Partial<MaterialRequest> | null) => (r ? listed(r, 'videos') : [])));
  // Spans of the reference as it is (drawn lettering a hand works on): their sound is the clip's to make, as after a guide.
  const followed = new Set([...guides, ...(await spansAmong(rt, dir, requests.flatMap((r: Partial<MaterialRequest> | null) => (r ? listed(r, 'videos') : []))))]);
  const musicPlan = followed.size ? (await readMusicPlan(rt, dir))?.music : undefined;
  // How fast this project's speakers were heard to speak: the lines of their next clips are sized by it (speech-budget.ts).
  const paces = requests.some((r: Partial<MaterialRequest> | null) => r?.speech) ? await measuredPaces(rt, dir) : [];
  const each = requests.flatMap((r: Partial<MaterialRequest> | null, i): Problem[] => {
    const at = '[' + i + ']';
    if (!r || typeof r !== 'object') return [error(at, 'A request is an object with "file" and "prompt".', 'Write { "file": "assets/desk.mp4", "prompt": "..." }.')];
    const out: Problem[] = [];
    const file = r.file;
    if (typeof file !== 'string' || !file.trim()) out.push(error(at + '.file', 'A request names the file it makes, inside the project.', 'Write "file": "assets/desk.mp4" (a clip) or "assets/desk.png" (a picture).'));
    else {
      const inside = rt.path.relative(rt.path.resolve(dir), rt.path.resolve(dir, file));
      if (rt.path.isAbsolute(file) || inside.startsWith('..')) out.push(error(at + '.file', '"' + file + '" lies outside the project directory.', 'Write a path under assets/.'));
      else if (!kindOf(file)) out.push(error(at + '.file', '"' + file + '" is neither a clip nor a picture by its extension.', 'End it with .mp4 for a clip, or .png, .webp or .jpg for a picture.', [...VIDEOS, ...PICTURES]));
      if (seen.has(file)) out.push(error(at + '.file', '"' + file + '" is asked for twice.', 'Give every request its own file.'));
      seen.add(file);
    }
    if (typeof r.prompt !== 'string' || !r.prompt.trim()) out.push(error(at + '.prompt', 'A request says what the material should show.', 'Write "prompt": "a tidy desk by a window, slow push-in".'));
    if (r.cast !== undefined && (!Array.isArray(r.cast) || r.cast.some(id => typeof id !== 'string' || !id.trim()) || new Set(r.cast).size !== r.cast.length)) out.push(error(at + '.cast', 'Cast is a list of unique role ids.', 'Use role ids from cast.json, or [] for a shot without people.'));
    if (!policy.selectedIdentity && typeof r.prompt === 'string' && personPrompt.test(r.prompt) && r.cast === undefined && kindOf(String(r.file)) === 'video') out.push(error(at + '.cast', 'This clip describes visible people but has no identity policy.', 'Prepare and complete cast.json, then list its role ids in "cast". Use [] only when no person is visible. New identities are the default.'));
    if (Array.isArray(r.cast) && r.cast.length && listed(r, 'videos').some((v) => !guides.has(v as string)) && r.cast.some(id=>!preserved.has(id))) out.push(error(at + '.videos', 'A raw reference video can copy its creator’s face even when a cast image is supplied.', 'For a dance, gestures or another movement words cannot carry, name a motion guide instead: popost video motion-guide <reference> --from <s> --to <s> --out assets/<name>.guide.mp4 redraws the span without faces. Otherwise describe the measured motion. The reference itself is allowed only when all visible identities are explicitly user-selected or preserved.'));
    // Timed lines (dialogue.ts) are held to their language, their beats and their slots; the first form to its one speaker.
    if (isDialogue(r.speech)) out.push(...dialogueProblems(r.speech, { at, cast: Array.isArray(r.cast) ? r.cast : [], ...(typeof r.seconds === 'number' ? { seconds: r.seconds } : {}), ...(policy.times ? { times: policy.times } : {}) }));
    else if (r.speech !== undefined && (!isVisibleSpeech(r.speech) || !r.cast?.includes(r.speech.speaker))) out.push(error(at + '.speech', 'Visible speech needs native or lip-sync mode, final text and a speaker listed in this clip’s cast.', 'Set speech: {"mode":"native","language":"en-US","lines":[{"speaker":"host","text":"Exact spoken words","beat":3}]} (timed lines), or {"mode":"native","speaker":"host","text":"Exact spoken words"}. Replacement voices require mode lip-sync and audio.'));
    if (!out.length && !(typeof r.file === 'string' && made.has(r.file))) out.push(...shotListProblems(r, at, policy.times), ...guideSoundProblems(r, at, followed, musicPlan), ...silentWithSoundProblems(r, at));
    // A clip still to pay for is not ordered longer than its lines need; one that is made is left to the timeline.
    if (!out.length && typeof r.file === 'string' && !made.has(r.file) && kindOf(r.file) === 'video') out.push(...speechBudgetProblems(r, { at, measured: paces, ...(policy.times ? { times: policy.times } : {}) }));
    const audio = speechAudio(r.speech);
    if (r.speech?.mode === 'lip-sync' && (!audio || !toolCommand(rt, 'POPOST_LIPSYNC_CMD'))) out.push(error(at + '.speech', 'Replacement dialogue needs a final audio file and a real lip-sync tool.', 'Configure POPOST_LIPSYNC_CMD, or keep native speech and its original audio.'));
    if(r.speech?.mode==='lip-sync'&&audio){const seconds=durations.get(audio);if(!found.has(audio)||!Number.isFinite(seconds))out.push(error(at+'.speech.audio','The final voice is missing or unreadable.','Generate/import the final audio before requesting the visible performance.'));else if(r.seconds===undefined||r.seconds<(seconds??0))out.push(error(at+'.seconds','The performance must be at least as long as the final voice.','Set seconds to at least '+Math.ceil(seconds??0)+'; do not stretch mouth motion independently.'));}
    if (r.seconds !== undefined && !(Number.isInteger(r.seconds) && r.seconds >= 1 && r.seconds <= LIST_LONGEST)) out.push(error(at + '.seconds', '"seconds" is a whole number from 1 to ' + LIST_LONGEST + '; it is ' + JSON.stringify(r.seconds) + '.', 'Write "seconds": 5.'));
    if (r.anchor !== undefined && typeof r.anchor !== 'boolean') out.push(error(at + '.anchor', '"anchor" is false for a clip that shares nothing with the others; it is ' + JSON.stringify(r.anchor) + '.', 'Write "anchor": false, or remove it.'));
    if (r.aspect !== undefined && !(typeof r.aspect === 'string' && ASPECT.test(r.aspect))) out.push(error(at + '.aspect', '"aspect" is a ratio such as "16:9", "9:16" or "1:1", or "adaptive"; it is ' + JSON.stringify(r.aspect) + '.', 'Write "aspect": "16:9".', ['16:9', '9:16', '1:1', 'adaptive']));
    out.push(...frameProblems(r, at, found, clips));
    if (usesFrames(r) && policy.frames === false) {
      const field = r.continues !== undefined ? 'continues' : r.firstFrame !== undefined ? 'firstFrame' : 'lastFrame';
      out.push(error(at + '.' + field, 'The selected generator takes no first frame or last frame as an exact constraint.', 'Keep the action in one request, or cut at a real shot boundary and use identity, product and location references.'));
    }
    out.push(...modeProblems(r, at, policy.clipMusic ?? [], kindOf(String(r.file)) !== 'image'));
    for (const k of LISTS) {
      for (const [j, p] of listed(r, k).entries()) {
        if (typeof p !== 'string' || !found.has(p)) out.push(error(at + '.' + k + '[' + j + ']', 'The reference ' + REFERENCES[k] + ' ' + JSON.stringify(p) + ' does not exist in ' + dir + '.', 'Put the file there, or remove it from "' + k + '".'));
      }
    }
    return out;
  });
  // With the template: every beat the reference said on camera is said by exactly one clip (dialogue.ts).
  const whole = policy.times ? coverageProblems(requests.filter((r): r is Partial<MaterialRequest> => r !== null && typeof r === 'object'), policy.times, policy.covered) : [];
  // Sittings (sitting.ts): each declaration and each sitting as a whole, then a role in several files that none declares.
  // The speaking clips together against the reference, or the length the user asked for (reference-budget.ts).
  const length = each.length ? [] : (await lengthBudget(rt, requests, dir, policy.times, made)).problems.filter((p) => p.level === 'error');
  const mute = each.length ? [] : await soundlessProblems(rt, dir, [...clips.values()], made, followed.size > 0);
  // One voice per speaker of several clips, set before any clip is made (voice-clips.ts).
  const voiced = new Set((await readVoices(rt, dir).catch(() => ({ speakers: [] }))).speakers.map((v) => v.id));
  const owed = each.length ? [] : voicesOwed(requests as MaterialRequest[], voiced, (r) => kindOf(r.file) === 'video' && !usesFrames(r), made).owed;
  const voice = owed.length ? [error('speech', VOICE_FIRST(owed), 'Design or register the voice of ' + owed.map((v) => v.speaker).join(', ') + ' first, then run this again.')] : [];
  return [...each, ...mute, ...sittingProblems(requests, found, new Set(clips.keys())), ...silenceProblems(requests, made), ...whole, ...length, ...voice];
};

/** The list's speaking clips against the reference the project was made from; made: the files of the list that exist. */
const lengthBudget = async (rt: Runtime, requests: readonly unknown[], dir: string, times: BeatTimes | undefined, made: ReadonlySet<string>) =>
  referenceBudget(requests, { made, ...(times ? { times } : {}), referenceSeconds: await referenceSeconds(rt, dir), asked: await readLengthAsked(rt, dir) });

/**
 * What a list is told about its lengths without being refused: a speaking clip that is made already and was ordered
 * longer than its lines need, and what the reference budget only warns of. Shown by materials beside its problems.
 */
export const lengthAdvice = async (rt: Runtime, requests: unknown, dir: string, times?: BeatTimes): Promise<Problem[]> => {
  if (!Array.isArray(requests)) return [];
  const made = new Set<string>();
  for (const r of requests as Partial<MaterialRequest>[]) if (r && typeof r.file === 'string' && (await rt.fs.stat(rt.path.resolve(dir, r.file))) !== null) made.add(r.file);
  const paces = await measuredPaces(rt, dir);
  const long = requests.flatMap((r: Partial<MaterialRequest> | null, i) => (r && typeof r.file === 'string' && made.has(r.file) ? speechBudgetProblems(r, { at: '[' + i + ']', measured: paces, made: true, ...(times ? { times } : {}) }).filter((p) => p.level === 'warning') : []));
  return [...long, ...(await lengthBudget(rt, requests, dir, times, made)).problems.filter((p) => p.level === 'warning')];
};

/** What the lines of one speaking clip of a list need against what it is ordered for (speech-budget.ts), for whoever reads a check. */
export interface ClipBudget { file: string; seconds?: number; needs: number; most: number; charactersPerSecond: number; from: SpeechRate['from']; over?: true }

/** The speaking clips of a list with the seconds their lines need: shown by materials --check, so that "seconds" is written from it. */
export const speechBudgets = async (rt: Runtime, requests: unknown, dir: string, times?: BeatTimes, measured?: readonly MeasuredPace[]): Promise<ClipBudget[]> => {
  if (!Array.isArray(requests)) return [];
  const paces = measured ?? await measuredPaces(rt, dir);
  return requests.flatMap((r: Partial<MaterialRequest> | null): ClipBudget[] => {
    if (!r || typeof r !== 'object' || typeof r.file !== 'string' || kindOf(r.file) !== 'video') return [];
    const b = speechBudget(r.speech, { measured: paces, ...(times ? { times } : {}) });
    if (!b) return [];
    return [{ file: r.file, ...(typeof r.seconds === 'number' ? { seconds: r.seconds } : {}), needs: b.needs, most: b.most, charactersPerSecond: b.rate.charactersPerSecond, from: b.rate.from, ...(typeof r.seconds === 'number' && r.seconds > b.most ? { over: true as const } : {}) }];
  });
};

/** The beats the clips a project already has say: the lines of their speech receipts (<clip>.speech.json) that name a beat. */
export const beatsSaid = async (rt: Runtime, dir: string, files: readonly string[]): Promise<Map<number, string[]>> => {
  const out = new Map<number, string[]>();
  for (const file of new Set(files)) {
    const receipt = await rt.fs.readText(rt.path.resolve(dir, file) + '.speech.json').then((t) => JSON.parse(t) as { lines?: { beat?: unknown }[] }, () => undefined);
    for (const l of Array.isArray(receipt?.lines) ? receipt.lines : []) if (Number.isInteger(l?.beat)) out.set(l.beat as number, [...(out.get(l.beat as number) ?? []), file]);
  }
  return out;
};

/** The beats said by clips of the project that this list does not ask for: its agreed clips' receipts. */
const saidBefore = async (rt: Runtime, dir: string, requests: readonly MaterialRequest[]): Promise<Set<number>> => {
  const record = await readClipRecord(rt, dir).catch(() => undefined);
  const listed = new Set(requests.map((r) => r.file));
  const others = [...(record?.plan ?? []), ...(record?.clips ?? [])].map((c) => c.file).filter((f): f is string => typeof f === 'string' && !listed.has(f));
  return new Set((await beatsSaid(rt, dir, others)).keys());
};

export { ANCHOR_FILE, anchorIndex, anchorSentence, type AnchorPicture, type AnchorSource } from './anchor';

/** A clip made from frames: it starts from a picture (its own, or the last frame of the clip it continues). */
const usesFrames = (r: Partial<MaterialRequest>): boolean => r.firstFrame !== undefined || r.lastFrame !== undefined || r.continues !== undefined;

const readNotes = (rt: Runtime, dir: string): Promise<Record<string, string>> =>
  rt.fs.readText(rt.path.join(dir, NOTES)).then((t) => JSON.parse(t) as Record<string, string>, () => ({}));

/**
 * The requests in the order they are made: the anchor clip first, and a clip after the files it needs (after(r): the
 * clip it continues, the first clip of its sitting).
 */
const inOrder = (requests: MaterialRequest[], first: number, after: (r: MaterialRequest) => readonly string[]): MaterialRequest[] => {
  const out = first >= 0 ? [requests[first] as MaterialRequest] : [];
  const listed = new Set(requests.map((r) => r.file));
  const placed = new Set(out.map((r) => r.file));
  let left = requests.filter((_r, i) => i !== first);
  while (left.length) {
    const ready = left.filter((r) => after(r).every((f) => placed.has(f) || !listed.has(f)));
    // checkRequests refuses a circle; should one get here, the rest goes in the order written.
    for (const r of ready.length ? ready : left) {
      out.push(r);
      placed.add(r.file);
    }
    left = left.filter((r) => !placed.has(r.file));
  }
  return out;
};

/** The fitted pictures a generator reported, with the paths of the project's own pictures relative to it. */
const inProject = (rt: Runtime, dir: string, fitted: readonly FittedPicture[]): FittedPicture[] =>
  fitted.map((f) => {
    const inside = rt.path.relative(dir, f.file);
    return inside && !inside.startsWith('..') && !rt.path.isAbsolute(inside) ? { ...f, file: inside.split(rt.path.sep).join('/') } : f;
  });

/** A failure with the references it can be of named as the project names them: the generator was given their full paths. */
const ownNames = (rt: Runtime, dir: string, f: Failure): Failure =>
  f.files ? { ...f, files: f.files.map((p) => { const inside = rt.path.isAbsolute(p) ? rt.path.relative(dir, p) : ''; return inside && !inside.startsWith('..') && !rt.path.isAbsolute(inside) ? inside.split(rt.path.sep).join('/') : p; }) } : f;

/** Where the last frame of a clip is kept, beside it: "assets/walk.mp4" -> "assets/walk.last.png". */
export const lastFrameFile = (clip: string): string => clip.slice(0, clip.length - extOf(clip).length) + '.last.png';

/** The last frame of a clip of the project as a picture beside it, taken again when the clip is newer than the picture. */
const lastFrameOf = async (rt: Runtime, dir: string, clip: string, frame?: number): Promise<string> => {
  const from = rt.path.resolve(dir, clip);
  const to = rt.path.resolve(dir, frame === undefined ? lastFrameFile(clip) : lastFrameFile(clip).replace('.last.png', '.frame-' + frame + '.png'));
  const p = await probe(rt, from);
  const index = frame ?? Math.max(0, p.frames - 1);
  if (index >= p.frames) throw new Error('continueAt ' + index + ' lies outside ' + clip + ' (' + p.frames + ' frames). Nothing was sent.');
  // Re-extract the selected frame so replacing source bytes cannot reuse a stale anchor with an unchanged timestamp.
  await extractFrame(rt, from, index, to);
  return to;
};

/**
 * Makes every requested material that does not exist yet, one after another, and records what each shows. A request
 * that fails is reported and the others go on: what was made stays made.
 *
 * The anchor keeps what the clips share the same (text alone does not: "the same young woman" gave a different woman
 * in every clip). Every clip that does not say "anchor": false gets one picture as a reference, with a sentence that
 * points at it (anchorSentence). The picture is o.picture when the caller gives one. Otherwise one of the requested
 * clips is made first (anchorIndex) and a frame of it is saved beside the clips (ANCHOR_FILE): no clip is made that
 * was not asked for. That is the default for two or more such clips (o.anchor undefined), off with o.anchor false,
 * and on for a single clip too with o.anchor true (a later run then finds the picture).
 *
 * A clip that continues another starts from that clip's last frame (lastFrameOf), so it is made after it. A clip
 * with frames takes no anchor: a model starts from a frame or follows references, never both.
 *
 * While a clip another one needs is not there (the anchor clip, the clip it continues), the one that needs it is
 * not made: without it, it would be paid for and not match. When the needed clip failed it is not sent at all; when
 * the needed clip's price waits for the user it is sent for its price only (GenerateRequest.priceOnly, without the
 * frames or the anchor, which do not change a price), so that the user is shown the total of the whole list at once.
 *
 * Every file is sent with its project (POPOST_GEN_PROJECT: its charges join the project's task) and every clip with its
 * file and request hash (POPOST_GEN_FILE, _REQUEST), so that the built-in generator holds it to the clips the user agreed
 * to (approved.ts). o.plan (materials --confirm): the clips of
 * this list become the agreed clips when the project has none yet.
 */
export const makeMaterials = async (rt: Runtime, o: MaterialsRun): Promise<MaterialsReport> =>
  withPromptLang(o.lang ?? (await readProjectLang(rt, o.dir)), o.policy ?? 'user', () => makeMaterialsIn(rt, o));

type MaterialsRun = Parameters<typeof makeMaterialsIn>[1] & { /** The language of the program's own prompt sentences; default: the project's (production/language.json). */ lang?: string; /** How the model in use takes prompts (prompt-lang.ts); default "user". */ policy?: PromptPolicy };

const makeMaterialsIn = async (rt: Runtime, o: { requests: MaterialRequest[]; dir: string; generator: Generator; anchor?: boolean; picture?: AnchorPicture; plan?: boolean; /** The product rules' view of the run: the model's reference limits, and whether files are paid for now (product/requests.ts). */ product?: { limits?: ReferenceLimits; unread?: string; paying?: boolean }; times?: BeatTimes; music?: boolean; modes?: ModeContext; frames?: boolean; provider?: MaterialProvider; submitOnly?: boolean; onStep?: (file: string, done: number, total: number) => void; /** The first clips of sittings that came in during this command (one set across its runs): the rest of their sittings wait for the next command. */ fresh?: Set<string> }): Promise<MaterialsReport> => {
  const replication = await materialReplicationProblems(rt, o.dir, o.requests);
  if (replication.problems.some(p => p.level === 'error')) return { materials: [], credits: 0, chargedCredits: 0, problems: replication.problems };
  if (replication.forbidNewSpeech) o = { ...o, requests: o.requests.map(r => ({ ...r, prompt: r.prompt + pl(' Do not add dialogue, voice-over, spoken narration or lip-synced speech. Preserve the requested music, effects and ambience; absence of narration does not mean silence.', ' 不要添加对白、画外音、旁白或对口型的语音。保留所要求的音乐、音效和环境声；没有旁白不等于没有声音。') })) };
  else if (replication.forbidNewNarration) o = { ...o, requests: o.requests.map(r => ({ ...r, prompt: r.prompt + pl(' Do not add a voice-over or narrator. Preserve only the planned source-role dialogue, music/vocals, effects and ambience.', ' 不要添加画外音或旁白。只保留计划中的原角色对白、音乐/人声、音效和环境声。') })) };
  const before = Array.isArray(o.requests) && o.times ? await saidBefore(rt, o.dir, o.requests) : undefined;
  const problems = await checkRequests(rt, o.requests, o.dir, {selectedIdentity:!!o.picture, frames: o.frames, ...(o.times ? { times: o.times } : {}), ...(before ? { covered: before } : {}), clipMusic: await clipMusicExceptions(rt, o.dir)});
  if (problems.length) return { materials: [], credits: 0, chargedCredits: 0, problems };
  if (o.requests.some(r => r.speech?.mode === 'lip-sync')) return { materials: [], credits: 0, chargedCredits: 0, problems: [error('speech.mode', 'AI-generated video uses native speech, not independently synthesized dubbing.', 'Register uploaded timbre as a native voice reference and use speech.mode=native. The separate audio/lip-sync workflow remains available for non-AI footage.')] };
  const said: string[] = [];
  // One voice per speaker of several clips, set before any clip is made (voice-clips.ts): a list that owes one stops here.
  const madeAlready = new Set<string>();
  for (const r of o.requests) if ((await rt.fs.stat(rt.path.resolve(o.dir, r.file))) !== null) madeAlready.add(r.file);
  const voiceGap = voicesOwed(o.requests, new Set((await readVoices(rt, o.dir).catch(() => ({ speakers: [] }))).speakers.map((v) => v.id)), (r) => kindOf(r.file) === 'video' && !usesFrames(r), madeAlready);
  said.push(...VOICE_LATE(voiceGap.late));
  // The video's music is one separate track (o.music): its clips are asked for without music of their own, unless the
  // video is one generated clip, whose own continuous soundtrack may stay.
  const clipFiles = new Set([...o.requests.filter((r) => kindOf(r.file) === 'video').map((r) => r.file), ...((await readClipRecord(rt, o.dir).catch(() => undefined))?.plan ?? []).map((c) => c.file)]);
  // What the signature of an existing clip was made with: the sentence about music it got before the modes existed.
  const separateMusic = o.music === true && clipFiles.size > 1;
  // A strict remake of a reference keeps the sound its contract plans: the modes then apply only where a request names one.
  const strict = replication.forbidNewSpeech === true || replication.forbidNewNarration === true;
  const sound = await clipSoundOf(rt, o.dir, { strict, clips: clipFiles.size > 0, ...(o.modes ? { modes: o.modes } : {}) });
  said.push(...sound.notes);
  const locked = new Map<string, Awaited<ReturnType<typeof castImages>>>();
  const voices = new Map<string, VoiceProfile>();
  const uses = new Map<string, number>();
  for (const r of o.requests) for (const id of r.cast ?? []) uses.set(id, (uses.get(id) ?? 0) + 1);
  for (const r of o.requests) if (r.cast?.length) {
    try {
      const cast=await castImages(rt,o.dir,r.cast,uses);
      const hashes=await Promise.all(cast.images.map(p=>rt.fs.readFile(rt.path.resolve(o.dir,p)).then(sha256)));
      for(const frame of [r.firstFrame,r.lastFrame])if(frame&&!hashes.includes(sha256(await rt.fs.readFile(rt.path.resolve(o.dir,frame)))))throw new Error('A cast-conditioned first/last frame must be a completed cast image. Import the real generated scene anchor; do not start from an unregistered reference creator frame.');
      if(r.continues){const parent=o.requests.find(p=>p.file===r.continues);if(!parent||r.cast.some(id=>!parent.cast?.includes(id)))throw new Error('A continued cast performance must name a request with the same declared cast in this list.');}
      locked.set(r.file,cast);
    }
    catch (e) { problems.push(error(r.file + '.cast', String(e), 'Complete every identity image before generating any clip.')); }
  }
  // Native speech takes its registered voices clip by clip (clipVoices).
  for (const r of o.requests) if (r.speech && r.speech.mode !== 'native') {
    const speaker = speakersOf(r.speech)[0] ?? '';
    try {
      const profile = await voiceProfile(rt,o.dir,speaker);
      if (!profile) continue;
      const audio = speechAudio(r.speech) ?? '';
      const receipt = JSON.parse(await rt.fs.readText(rt.path.resolve(o.dir,audio)+'.voice.json')) as {speaker?:string;voiceReferenceHash?:string;audioSha256?:string};
      if (receipt.speaker!==profile.id || receipt.voiceReferenceHash!==profile.sha256 || receipt.audioSha256!==sha256(await rt.fs.readFile(rt.path.resolve(o.dir,audio)))) throw new Error('The final dialogue does not match this project’s shared voice. Generate it with video voice speak.');
      voices.set(r.file,profile);
    } catch(e) { problems.push(error(r.file+'.speech.voice',String(e),'Use the registered voice for every lip-synced shot and the voice-over.')); }
  }
  if (problems.length) return { materials: [], credits: 0, chargedCredits: 0, problems };
  // The product: every request that shows it carries the user's pictures and the sheet's block, or nothing is made.
  const sheet = await readProductSheet(rt, o.dir);
  const productProblems = await productRequestProblems(rt, o.requests, o.dir, { loaded: sheet, castPictures: await castPictureCount(rt, o.dir), ...o.product });
  if (productProblems.some((p) => p.level === 'error')) return { materials: [], credits: 0, chargedCredits: 0, problems: productProblems };
  await recordNativeClips(rt, o.dir, o.requests.map(r => r.file));
  const pictureHash = o.picture ? await rt.fs.readFile(rt.path.resolve(o.dir, o.picture.file)).then(sha256, () => undefined) : undefined;
  /** The caller's anchor picture is one of the product's own pictures: a request that shows the product has it already. */
  const anchorIsProduct = (r: MaterialRequest): boolean => pictureHash !== undefined && (sheet.sheet?.products ?? []).some((p) => r.products?.includes(p.id) && p.pictures.some((x) => x.sha256.toLowerCase() === pictureHash));
  const limit = o.product?.limits?.maxReferenceImages;
  if (o.plan) await startPlan(rt, o.dir, o.requests.filter((r) => kindOf(r.file) === 'video').map((r) => ({ file: r.file, request: requestHash(rt, r) })));
  const guides = await guidesAmong(rt, o.dir, o.requests.flatMap((r) => r.videos ?? [])), spans = await spansAmong(rt, o.dir, o.requests.flatMap((r) => r.videos ?? []));
  const notes = await readNotes(rt, o.dir);
  const exists = async (p: string): Promise<boolean> => (await rt.fs.stat(p)) !== null;
  const materials: MadeMaterial[] = [];
  const takers = o.requests.filter(takesClipAnchor).length;
  const fromClip = !o.picture && o.anchor !== false && takers >= (o.anchor ? 1 : 2);
  const first = fromClip ? anchorIndex(o.requests) : -1;
  // Sittings (sitting.ts): recorded for their review; the first clip of each is made before the rest of it.
  await recordSittings(rt, o.dir, o.requests);
  const sittings = sittingsOf(o.requests);
  const sittingOf = (r: MaterialRequest): Sitting | undefined => sittings.get(sittingIdOf(r) ?? '');
  /** The first clip of the request's sitting, when the request is another clip of it. */
  const leadBefore = (r: MaterialRequest): string | undefined => { const s = sittingOf(r); const lead = s ? leadOf(s) : undefined; return lead !== r.file ? lead : undefined; };
  const leads = new Set([...sittings.values()].flatMap((s) => leadOf(s) ?? []));
  const fresh = o.fresh ?? new Set<string>();
  const order = inOrder(o.requests, first, (r) => [r.continues, leadBefore(r)].filter((f): f is string => f !== undefined));
  const anchorFile = first >= 0 ? (o.requests[first] as MaterialRequest).file : undefined;
  const source: AnchorSource | undefined = o.picture ? (o.picture.person ? 'character' : 'image') : fromClip ? 'clip' : undefined;
  let picture: string | undefined = o.picture?.file;
  /** The clips that were asked for and are not there: failed (or waiting themselves), or priced and waiting for the user. */
  const absent = new Map<string, 'failed' | 'priced' | 'pending'>();
  for (const [i, original] of order.entries()) {
    const cast = locked.get(original.file);
    // Every speaker's sample as a reference sound, named in the prompt: one voice per character, on camera and off.
    const refs = original.speech?.mode === 'native' ? await clipVoices(rt, o.dir, original, usesFrames(original), said) : [];
    const voice = voices.get(original.file) ?? (original.speech && refs[0]?.id === speakersOf(original.speech)[0] ? refs[0]?.profile : undefined);
    // The product's pictures and block come right after the request's own words and pictures; the cast's stay the final ones.
    const listedShots = shotListPrompt(original, o.times);
    const shown = withProducts(listedShots ? { ...original, prompt: original.prompt + listedShots } : original, sheet.sheet);
    const base = withSpans(withGuides(shown?.request ?? (listedShots ? { ...original, prompt: original.prompt + listedShots } : original), guides), spans);
    const withCast = cast ? { ...base, ...(!usesFrames(base) ? { images: [...(base.images ?? []), ...cast.images] } : {}), prompt: base.prompt + ' ' + cast.instruction } : base;
    const { ids, samples } = await speakerSamples(rt, o.dir, original.file, refs, said);
    const voiceMetaFor = (castOffset: number): Record<string, VoiceBindingMeta> => {
      const out: Record<string, VoiceBindingMeta> = {};
      for (const id of ids) {
        const ref = refs.find((r) => r.id === id);
        const castPos = cast && !usesFrames(base) ? cast.imageRoleIds.indexOf(id) : -1;
        const imageIndex = castPos >= 0 ? castOffset + castPos + 1 : undefined;
        const accent = ref?.profile.accent;
        if (imageIndex !== undefined || accent) out[id] = { ...(imageIndex !== undefined ? { imageIndex } : {}), ...(accent ? { accent } : {}) };
      }
      return out;
    };
    const prependVoice = (r: MaterialRequest, castOffset: number): MaterialRequest => {
      if (!ids.length) return r;
      const head = VOICE_NAMED(ids, (r.audios?.length ?? 0) + 1, voiceMetaFor(castOffset)).trim();
      return { ...r, audios: [...(r.audios ?? []), ...samples], prompt: head + ' ' + r.prompt.trimStart() };
    };
    const asked = prependVoice(withCast, base.images?.length ?? 0);
    /**
     * The request with its sitting's picture: after the request's own and the product's pictures, before the cast's
     * (which stay the final ones), with the sentence built from what the sitting shares. The clip a sitting's frame
     * comes from takes none, and a frame that cannot be taken yet is left out of a run that only prices.
     */
    const inSitting = async (s: Sitting, file: string, priceOnly: boolean): Promise<MaterialRequest> => {
      if (s.frame?.clip === file) return asked;
      const frame = s.frame ? { ...s, frame: s.frame } : undefined;
      const ref = s.picture ?? (frame && priceOnly ? await takeSittingFrame(rt, o.dir, frame).catch(() => undefined) : frame ? await takeSittingFrame(rt, o.dir, frame) : undefined);
      if (ref === undefined || (asked.images ?? []).includes(ref)) return asked;
      if (limit !== undefined && (asked.images?.length ?? 0) >= limit) { said.push(file + ': made without the picture of sitting "' + s.id + '": the video model takes ' + limit + ' reference pictures, and the request\'s own, the product\'s and the cast\'s fill them.'); return asked; }
      const b = { ...base, images: [...(base.images ?? []), ref], prompt: base.prompt + ' ' + sittingSentence((base.images?.length ?? 0) + 1, s.shares, (cast?.images.length ?? 0) > 0, shown !== undefined) };
      const c = cast ? { ...b, images: [...(b.images ?? []), ...cast.images], prompt: b.prompt + ' ' + cast.instruction } : b;
      return prependVoice(c, b.images?.length ?? 0);
    };
    // Speech as it is sent: timed lines get their slots from the template here (checkRequests made sure each has one).
    const sent: SentSpeech | undefined = isDialogue(original.speech) ? timedDialogue(original.speech, o.times) : original.speech;
    const hashed = (paths: readonly (string | undefined)[]) => Promise.all(paths.filter((p): p is string => typeof p === 'string').map(async p => [p, await rt.fs.readFile(rt.path.resolve(o.dir,p)).then(sha256,()=>null)] as const));
    const dependenciesOf = (r: MaterialRequest) => hashed([...LISTS.flatMap(k=>r[k]??[]),r.firstFrame,r.lastFrame,r.continues,speechAudio(r.speech)]);
    // The role of the sound is kept in the clip's mode receipt, not in its signature: naming it later does not disown a clip.
    const signed = ({ sound: _sound, clipMusic: _music, sitting: _sitting, ownTake: _own, ...r }: MaterialRequest): MaterialRequest => r;
    const rest = { ...(sent && 'lines' in sent ? { lines: sent.lines } : {}), ...(separateMusic ? { separateMusic: true as const } : {}) };
    const voiceHead = ids.length ? VOICE_NAMED(ids, (withCast.audios?.length ?? 0) + 1, voiceMetaFor(base.images?.length ?? 0)).trim() : '';
    const signatures = materialSignatures({ request: signed(asked), voiceHash: voice?.sha256, dependencies: await dependenciesOf(asked), ...rest },
      cast?.legacyInstructions?.map(instruction => ({ ...signed(asked), prompt: (voiceHead ? voiceHead + ' ' : '') + original.prompt + ' ' + instruction })) ?? []);
    // A clip made before voice binding moved to the prompt front, or before every speaking clip took a voice sample,
    // keeps its signature.
    if (refs.length) {
      const suffixVoice = { ...withCast, audios: [...(withCast.audios ?? []), ...samples], prompt: withCast.prompt + VOICE_NAMED(ids, (withCast.audios?.length ?? 0) + 1) };
      const first = refs[0]!.profile;
      const before = { ...withCast, audios:[...(withCast.audios??[]),first.reference], prompt:withCast.prompt+' @audio'+((withCast.audios?.length??0)+1)+' defines the voice identity and timbre only. Speak the exact new dialogue with that voice, never the reference recording’s words. Keep the speaker’s voice stable across all shots.' };
      signatures.push(
        ...materialSignatures({ request: signed(suffixVoice), voiceHash: voice?.sha256, dependencies: await dependenciesOf(suffixVoice), ...rest },
          cast?.legacyInstructions?.map(instruction => ({ ...signed(suffixVoice), prompt: original.prompt + ' ' + instruction + VOICE_NAMED(ids, (withCast.audios?.length ?? 0) + 1) })) ?? []),
        ...materialSignatures({ request: signed(before), voiceHash: first.sha256, dependencies: await dependenciesOf(before), ...rest },
          cast?.legacyInstructions?.map(instruction => ({ ...signed(before), prompt: original.prompt + ' ' + instruction + before.prompt.slice(withCast.prompt.length) })) ?? []),
        ...materialSignatures({ request: signed(withCast), dependencies: await dependenciesOf(withCast), ...rest }, cast?.legacyInstructions?.map(instruction => ({ ...signed(withCast), prompt: original.prompt + ' ' + instruction })) ?? []),
      );
    }
    const signature = signatures[0]!;
    const isAnchor = first >= 0 && i === 0;
    const takes = source !== undefined && (source === 'clip' ? takesClipAnchor(asked) : takesAnchor(asked)) && !isAnchor;
    const sat = sittingOf(original);
    const lead = leadBefore(original);
    const waits: ClipWait[] = [...(takes && anchorFile ? [{ file: anchorFile, why: 'anchor' as const }] : []), ...(asked.continues ? [{ file: asked.continues, why: 'continues' as const }] : []),
      ...(sat && lead ? [{ file: lead, why: sat.frame ? 'sitting-frame' as const : 'sitting-first' as const, sitting: sat.id, ...(sat.frame?.at !== undefined ? { at: sat.frame.at } : {}) }] : [])];
    const needs = waits.map((w) => w.file);
    /** What of it is still to come, for a clip that waits. */
    const awaits = (): { awaits?: ClipWait[] } => { const left = waits.filter((w) => absent.has(w.file) || fresh.has(w.file)); return left.length ? { awaits: left } : {}; };
    const kind = kindOf(asked.file) as GenerateKind;
    const mode = sound.modeOf(original);
    const basis = mode ? sound.basisOf(original) : undefined;
    const target = rt.path.resolve(o.dir, asked.file);
    o.onStep?.(asked.file, i, o.requests.length);
    let entry: MadeMaterial = { file: asked.file, kind, made: false };
    if ((cast || asked.speech) && await exists(target)) {
      const previous = await rt.fs.readText(target + '.generation.json').catch(() => '');
      if (!signatures.includes(previous)) { materials.push({ ...entry, error: 'Existing clip has different or missing cast/speech provenance. Keep it and choose a new output filename for this request.' }); continue; }
    }
    if (shown && await exists(target)) {
      const previous = await rt.fs.readText(receiptFile(target)).catch(() => '');
      if (previous !== JSON.stringify(shown.receipt, null, 2)) { materials.push({ ...entry, error: 'Existing file was not made with the product sheet as it stands (' + receiptFile(asked.file) + ' is missing or differs): it was made without the product\'s pictures, or the sheet changed since. Keep it and choose a new output filename for this request.' }); continue; }
    }
    if (!(await exists(target))) {
      const failed = needs.find((f) => absent.get(f) === 'failed');
      if (failed) {
        absent.set(asked.file, 'failed');
        materials.push({ ...entry, waiting: true, waitsFor: failed, ...awaits() });
        continue;
      }
      // What it starts from is still being made: it is sent by a later run, once that file is there.
      const making = needs.find((f) => absent.get(f) === 'pending');
      if (making) {
        absent.set(asked.file, 'pending');
        materials.push({ ...entry, queued: true, waitsFor: making, ...awaits() });
        continue;
      }
      // Its sitting's first clip came in during this command: it is looked at before the rest of the sitting is paid for.
      if (sat && lead && fresh.has(lead)) {
        const look = sat.frame ? await takeSittingFrame(rt, o.dir, { ...sat, frame: sat.frame }).catch(() => undefined) : undefined;
        materials.push({ ...entry, held: true, waitsFor: lead, sitting: sat.id, ...(look ? { look } : {}), ...awaits() });
        continue;
      }
      const priced = needs.find((f) => absent.get(f) === 'priced');
      const priceOnly = priced !== undefined;
      await rt.fs.mkdir(rt.path.dirname(target));
      const partial = target + '.partial' + rt.path.extname(target);
      // The references the request really goes out with (the anchor and the sitting's picture among them), once it is built.
      let sentWith: SentReferences | undefined;
      try {
        const r0 = sat ? await inSitting(sat, original.file, priceOnly) : asked;
        // The anchor is the last in the order of reference pictures (product, cast, the request's own, anchor): it is left out when the model has no room for it.
        const full = limit !== undefined && (r0.images?.length ?? 0) >= limit;
        const gets = takes && picture !== undefined && !priceOnly && !(r0.images ?? []).includes(picture) && !anchorIsProduct(r0) && !full;
        if (takes && picture !== undefined && !priceOnly && full) said.push(asked.file + ': made without the anchor picture: the video model takes ' + limit + ' reference pictures and the request\'s own (the product\'s first) fill them.');
        const r = gets && picture && source ? anchored(r0, picture, source, o.picture?.person, shown !== undefined) : r0;
        const at = (p: string): string => rt.path.resolve(o.dir, p);
        const references = Object.fromEntries(LISTS.flatMap((k) => (r[k]?.length ? [[k, (r[k] ?? []).map(at)]] : [])));
        const start = priceOnly ? undefined : asked.continues ? await lastFrameOf(rt, o.dir, asked.continues, asked.continueAt) : asked.firstFrame ? at(asked.firstFrame) : undefined;
        const frames = { ...(start ? { firstFrame: start } : {}), ...(start && asked.lastFrame ? { lastFrame: at(asked.lastFrame) } : {}) };
        const tail = mode ? sound.tailOf(original, mode) : separateMusic && kind === 'video' ? noMusic() : '';
        const request: GenerateRequest = { prompt: r.prompt + (sent ? speechPrompt(sent) : '') + tail, ...(mode === 'silent' ? { audio: false as const } : {}), ...(r.seconds ? { seconds: r.seconds } : {}), ...(r.aspect ? { aspect: r.aspect } : {}), ...references, ...frames, ...(priceOnly ? { priceOnly: true as const } : {}) };
        // The project (its task, for pictures too) and, for a clip, which agreed clip it is.
        // POPOST_GEN_WHAT: the clip in the request's own words, for the agreed list and the user (not the sentences added here).
        const agreement: Record<string, string> = { POPOST_GEN_PROJECT: o.dir, POPOST_GEN_INPUT: inputKey(original.file), ...(kind === 'video' ? { POPOST_GEN_FILE: original.file, POPOST_GEN_REQUEST: requestHash(rt, original), POPOST_GEN_WHAT: original.prompt } : {}), ...(o.submitOnly ? { POPOST_GEN_NO_WAIT: '1' } : {}) };
        sentWith = referencesSent(request);
        const made = await o.generator.make(kind, request, partial, agreement);
        const charged = made.chargedCredits ?? made.credits;
        if(made.credits!==undefined)entry={...entry,credits:made.credits};
        if (charged !== undefined) entry = { ...entry, chargedCredits: charged };
        if (!(await exists(partial))) throw new Error('The generator finished without writing the file.');
        if (sent) { const limitation = await finalizeSpeech(rt, partial, sent, o.dir, target); if (limitation) said.push(asked.file + ': ' + limitation); }
        // A silent clip is never heard: a model that made a sound track anyway loses it here.
        const stripped = mode === 'silent' && (await probe(rt, partial).then((p) => p.hasAudio, () => false)) ? await stripSound(rt, partial) : false;
        const receipt = o.provider ? materialReceiptFile(asked.file) : undefined;
        const provenance: MaterialReceipt | undefined = o.provider ? {
          version: 1, pipeline: 'popost video materials', provider: o.provider,
          sha256: await sha256File(rt, partial), requestHash: requestHash(rt, original),
          ...(asked.continues ? { continues: asked.continues, ...(asked.continueAt !== undefined ? { continueAt: asked.continueAt } : {}) } : {}),
        } : undefined;
        await rt.fs.rename(partial, target);
        if (receipt && provenance) {
          await writeJson(rt, rt.path.resolve(o.dir, receipt), provenance);
          entry = { ...entry, receipt };
        }
        if (made.task) entry = { ...entry, task: made.task };
        if (made.fitted) entry = { ...entry, fitted: inProject(rt, o.dir, made.fitted) };
        if (mode) await writeModeReceipt(rt, target, { sound: mode, ...(basis ? { clipMusic: basis } : {}), ...(stripped ? { stripped: true as const } : {}) });
        if (asked.speech) for (const ext of ['.speech.wav','.speech.json']) if (await exists(partial + ext)) await rt.fs.rename(partial + ext, target + ext);
        if (cast || asked.speech) await rt.fs.writeFile(target + '.generation.json', signature);
        if (shown) await rt.fs.writeFile(receiptFile(target), JSON.stringify(shown.receipt, null, 2));
        // A generator that does not know "priceOnly" and had the budget made the clip: it is there, without what it waited for.
        entry = { ...entry, made: true, ...(priceOnly ? { unanchored: true as const, waitsFor: priced } : {}) };
        if (leads.has(asked.file)) fresh.add(asked.file);
      } catch (e) {
        await rt.fs.rm(partial);
        for(const ext of ['.speech.wav','.speech.json'])await rt.fs.rm(partial+ext);
        if (e instanceof StillMaking) {
          absent.set(asked.file, 'pending');
          const charged = e.pending.chargedCredits;
          materials.push({ ...entry, pending: true, ...(e.pending.task ? { task: e.pending.task } : {}), ...(charged !== undefined ? { chargedCredits: charged } : {}), ...(e.pending.fitted ? { fitted: inProject(rt, o.dir, e.pending.fitted) } : {}) });
          continue;
        }
        absent.set(asked.file, e instanceof ConfirmNeeded ? 'priced' : 'failed');
        materials.push({ ...entry, error: e instanceof Error ? e.message : String(e), ...(e instanceof ConfirmNeeded ? { confirm: e.confirm } : {}), ...(e instanceof GenerationFailed ? { failure: ownNames(rt, o.dir, withPart(e.failure, sentWith ?? referencesSent(asked))) } : {}), ...(priceOnly ? { waiting: true as const, waitsFor: priced, ...awaits() } : {}) });
        continue;
      }
    }
    if (!entry.made && o.provider && await readMaterialReceipt(rt, target)) entry = { ...entry, receipt: materialReceiptFile(asked.file) };
    // Who the file shows, as its request says (role ids, [] for no one): the checks of windows read it (project/subject-cast.ts).
    if (original.cast !== undefined && await exists(target)) await writeCastReceipt(rt, target, original.cast);
    // A clip that was there before its request named the role of its sound gets the receipt the mix reads; the file stays as it is.
    if (mode && original.sound !== undefined && !(await readModeReceipt(rt, target))) await writeModeReceipt(rt, target, { sound: mode, ...(basis ? { clipMusic: basis } : {}) });
    if (kind === 'video') {
      const p = await probe(rt, target).catch(() => undefined);
      if (p) entry = { ...entry, seconds: Math.round((p.frames / p.fps) * 100) / 100 };
      const amount = p ? await clipAmount(rt, target).catch(() => undefined) : undefined;
      if (amount !== undefined) entry = { ...entry, motionAmount: amount };
    }
    if (isAnchor && kind === 'video') {
      // The anchor's frame is taken once and kept: a second run uses the same picture.
      const rel = rt.path.join(rt.path.dirname(asked.file), ANCHOR_FILE);
      // A clip no frame can be taken from (a damaged file) leaves the others waiting, like a clip that was not made.
      const got = (await exists(rt.path.resolve(o.dir, rel))) || (await grabAnchor(rt, target, rt.path.resolve(o.dir, rel)).then(() => true, () => false));
      if (got) picture = rel;
      else absent.set(asked.file, 'failed');
      entry = { ...entry, anchor: true };
    }
    notes[asked.file] = asked.note ?? asked.prompt;
    await rt.fs.writeFile(rt.path.join(o.dir, NOTES), JSON.stringify(notes, null, 1) + '\n');
    materials.push(entry);
  }
  const failedError = (m: MadeMaterial) => {
    const request = o.requests.find((r) => r.file === m.file);
    const { message, fix } = failedProblem(m, referencesSent(request));
    return error(m.file, message, fix + (source && m.file !== anchorFile && request && (source === 'clip' ? takesClipAnchor(request) : takesAnchor(request)) ? ' It was sent with the anchor picture as a reference picture: a generator that takes none needs --no-anchor.' : ''));
  };
  const sittingWhy = (w: ClipWait | undefined): string | undefined => (w?.why === 'sitting-frame' ? 'a frame of it is the picture of sitting "' + w.sitting + '", which goes to this clip' : w?.why === 'sitting-first' ? 'it is the first clip of sitting "' + w.sitting + '", made and looked at before the rest of it' : undefined);
  const why = (m: MadeMaterial): string => sittingWhy(m.awaits?.find((w) => w.file === m.waitsFor && w.why.startsWith('sitting'))) ?? (m.waitsFor === anchorFile && !o.requests.some((r) => r.file === m.file && r.continues === m.waitsFor) ? 'a frame of it goes to this clip as a reference picture, so that the clips show the same person, product and place' : 'this clip starts from its last frame');
  // A sitting whose clips are all there now, one of them made in this call: they are looked at side by side before use.
  const there = (f: string): boolean => materials.some((m) => m.file === f && (m.made || (!m.error && !m.waiting && !m.pending && !m.queued && !m.held)));
  for (const s of sittings.values()) if (s.files.some((f) => materials.some((m) => m.file === f && m.made)) && s.files.every(there))
    said.push('Sitting "' + s.id + '": its clips are all made. Before they are used, look at them side by side: popost video sitting sheet ' + o.dir + ' --sitting ' + s.id + ', open the sheet, hold every row against what the sitting shares, then popost video sitting review ' + o.dir + ' --sitting ' + s.id + ' --passed|--failed --note "<what you compared and found>".');
  const failed = materials.filter((m) => m.error).map((m) =>
    m.confirm
      ? m.confirm.reason === 'unplanned'
        ? error(m.file, 'It was not made: it is outside the recorded clip plan and costs ' + m.confirm.credits + ' credits. Nothing was charged for it.', unplannedNext(m.confirm.clip?.key))
        : error(m.file, 'It was not made: it costs ' + m.confirm.credits + ' credits, and the user has not agreed to that price. Nothing was charged.', 'Show the user the price with what it buys (confirm has the total and each clip\'s model, resolution, seconds and aspect ratio). Only after they agree, or when it fits what is left of the agreed budget, run again with --confirm --max-credits N.')
      : failedError(m),
  );
  const held = materials.filter((m) => m.waiting && !m.confirm && !m.queued).map((m) =>
    error(m.file, 'It was not sent: it waits for ' + m.waitsFor + ' (' + why(m) + '), and that clip is not there' + (materials.some((x) => x.file === m.waitsFor && !x.error && !x.waiting) ? ' as a file a frame can be read from' : '') + '. Nothing was charged for it.',
      'Get ' + m.waitsFor + ' made first (its own problem says how; a file no frame can be read from is deleted and made again), then run the command again.' + (m.waitsFor === anchorFile ? ' --no-anchor makes the clips now, without a shared picture.' : '')));
  const loose = materials.filter((m) => m.unanchored).map((m) => warning(m.file, 'It was made without ' + (o.requests.some((r) => r.file === m.file && r.continues) ? 'the frame it should start from' : 'the anchor picture') + ': the generator was asked for its price only ("priceOnly": true in the request) while ' + m.waitsFor + ' waited for the user\'s agreement, and made the clip.', 'Look at it beside the other clips; when it does not match them, delete the file and run the command again once ' + m.waitsFor + ' exists.'));
  const asked = materials.filter((m) => m.confirm);
  const toConfirm = asked.length ? { toConfirm: { credits: asked.reduce((n, m) => n + (m.confirm?.credits ?? 0), 0), materials: asked.length } } : {};
  const clipMusic = sound.uses(o.requests);
  return { materials, credits: materials.reduce((n, m) => n + (m.credits ?? 0), 0), chargedCredits: materials.reduce((n, m) => n + (m.chargedCredits ?? 0), 0), problems: [...failed, ...held, ...loose, ...productProblems], ...(source && picture ? { anchor: { picture, from: source } } : {}), ...toConfirm, ...(said.length ? { notes: said } : {}), ...(clipMusic.length ? { clipMusic } : {}) };
};
