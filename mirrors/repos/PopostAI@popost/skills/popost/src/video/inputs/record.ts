/**
 * What the user confirms before anything is paid for: the inputs of a video. Before the first paid generation the
 * user is shown, in one message, the cost and everything that was prepared as the input of a model: every prompt as it
 * will be sent, the product picture exactly as it will be sent, the cast's pictures, the frames and references of
 * each clip, and the voice with its script (popost video inputs show). Their answer is recorded with a hash of each
 * item that was shown (production/inputs.json). Paid work on an item that was not shown, or that changed since, is
 * refused with exit code 3 and a `confirm` block until the user has seen it: a changed request, reference picture,
 * product picture, cast picture or voice plan asks again for that item only.
 *
 * An item's hash is built from what decides the text and the files that are sent: the request as written with the
 * model and resolution of the environment, the bytes of every file it names, the product's pictures, facts and block,
 * each cast role with its picture, the voice with its speed and lines. It needs no network, so every paid command
 * can check it.
 */
import { sha256, writeJson } from '../../core/util';
import { isRecord } from '../../providers/base';
import type { Runtime } from '../../runtime';
import { requestHash } from '../generate/approved';
import { inputKey, type MaterialRequest } from '../generate/index';
import { sittingIdOf, sittingsOf } from '../generate/sitting';
import { PRODUCT_FILE, inferredFacts, productBody, readProductSheet, type ProductSheet } from '../product/sheet';

export const INPUTS_FILE = 'production/inputs.json';
export const VOICE_PLAN_FILE = 'production/voice-plan.json';
/** Where the input sheet, the summary and the voice samples go. */
export const INPUTS_DIR = 'production/inputs';

/** One voice of the video: who speaks, in which voice, how fast, and the lines it will say. */
export interface PlannedVoice { speaker: string; voice: string; speed?: number; language?: string; lines: string[] }
export interface VoicePlan { version: 1; voices: PlannedVoice[] }

/** A text shown to the user in their language beside the text that is sent; sent: the hash of the text it renders. */
export interface DisplayText { sent: string; lang: string; text: string }

export interface InputsRecord {
  version: 1;
  /** What the last `inputs show` built: the items with their hashes, the sent texts' hashes, and where the list was read from. */
  shown?: { at: string; requests?: string; anchor?: string; lang?: string; items: Record<string, string>; texts: Record<string, string>; sheets: string[]; summary: string; missing?: string[] };
  /** The user's answer (or who authorised going on unattended), with the items it was given for. */
  confirmed?: { by: 'user' | 'unattended'; quote: string; at: string; items: Record<string, string> };
  display?: Record<string, DisplayText>;
}

export const readInputs = async (rt: Runtime, dir: string): Promise<InputsRecord> => {
  const data: unknown = await rt.fs.readText(rt.path.join(dir, INPUTS_FILE)).then((t) => JSON.parse(t) as unknown, () => undefined);
  return isRecord(data) && data.version === 1 ? (data as unknown as InputsRecord) : { version: 1 };
};

export const writeInputs = async (rt: Runtime, dir: string, record: InputsRecord): Promise<void> => {
  await rt.fs.mkdir(rt.path.join(dir, 'production'));
  await writeJson(rt, rt.path.join(dir, INPUTS_FILE), record);
};

export const readVoicePlan = async (rt: Runtime, dir: string): Promise<VoicePlan | undefined> => {
  const text = await rt.fs.readText(rt.path.join(dir, VOICE_PLAN_FILE)).catch(() => undefined);
  if (text === undefined) return undefined;
  let data: unknown;
  try { data = JSON.parse(text) as unknown; } catch { data = undefined; }
  const ok = isRecord(data) && Array.isArray(data.voices) && data.voices.every((v) => isRecord(v) && typeof v.speaker === 'string' && typeof v.voice === 'string' && Array.isArray(v.lines) && v.lines.every((l) => typeof l === 'string'));
  if (!ok) throw new Error(VOICE_PLAN_FILE + ' is { "version": 1, "voices": [{ "speaker", "voice", "speed"?, "language"?, "lines": ["..."] }] }; write it with popost video inputs voice.');
  return data as unknown as VoicePlan;
};

const tidy = (text: string): string => text.replace(/\s+/g, ' ').trim();
const hashOf = (value: unknown): string => sha256(JSON.stringify(value));
const bytesHash = (rt: Runtime, dir: string, file: string): Promise<string | null> => rt.fs.readFile(rt.path.resolve(dir, file)).then(sha256, () => null);

export const voiceKey = (speaker: string): string => 'voice:' + speaker;
export const voiceHash = (v: PlannedVoice): string => hashOf([v.voice, v.speed ?? 1, v.language ?? null, v.lines.map(tidy).filter(Boolean)]);

const productHash = (sheet: ProductSheet, id: string): string | null => {
  const p = sheet.products.find((x) => x.id === id);
  return p ? hashOf([p.pictures.map((x) => [x.file, x.sha256, x.original?.sha256 ?? null]), (p.stills ?? []).map((x) => x.sha256), productBody(p), inferredFacts(sheet).filter((f) => f.product === id).map((f) => [f.fact, f.value])]) : null;
};

/** The cast of a project as written (cast.json), without what a strict re-make adds to it: enough to tell a change. */
const castRoles = async (rt: Runtime, dir: string): Promise<Record<string, unknown>[]> => {
  const data: unknown = await rt.fs.readText(rt.path.join(dir, 'cast.json')).then((t) => JSON.parse(t) as unknown, () => undefined);
  return isRecord(data) && Array.isArray(data.roles) ? data.roles.filter(isRecord) : [];
};

export interface CurrentInputs {
  /** Every item of the project as it stands, by key, with its hash. */
  items: Record<string, string>;
  /** The keys of the requested files that do not exist yet: what a paid run would make. */
  toMake: string[];
}

const FILES = ['images', 'videos', 'audios'] as const;

/**
 * The inputs of a project as they stand: its products, cast and voices, the anchor picture when one is given, and
 * every request of the list (when one is given) with all it depends on.
 */
export const currentInputs = async (rt: Runtime, dir: string, o: { requests?: readonly MaterialRequest[]; anchor?: string } = {}): Promise<CurrentInputs> => {
  const items: Record<string, string> = {};
  const sheet = (await readProductSheet(rt, dir)).sheet;
  for (const p of sheet?.products ?? []) items['product:' + p.id] = productHash(sheet as ProductSheet, p.id) ?? '';
  const roles = await castRoles(rt, dir);
  for (const r of roles) if (typeof r.id === 'string') items['cast:' + r.id] = hashOf([r, typeof r.image === 'string' ? await bytesHash(rt, dir, r.image) : null]);
  for (const v of (await readVoicePlan(rt, dir).catch(() => undefined))?.voices ?? []) items[voiceKey(v.speaker)] = voiceHash(v);
  const anchor = o.anchor ? await bytesHash(rt, dir, o.anchor) : null;
  if (o.anchor) items.anchor = hashOf([anchor]);
  const toMake: string[] = [];
  const sittings = sittingsOf(o.requests);
  for (const r of (Array.isArray(o.requests) ? o.requests : []) as MaterialRequest[]) {
    if (!r || typeof r !== 'object' || typeof r.file !== 'string') continue;
    const named = [...FILES.flatMap((k) => (Array.isArray(r[k]) ? (r[k] as string[]) : [])), r.firstFrame, r.lastFrame].filter((f): f is string => typeof f === 'string');
    const files = await Promise.all(named.map(async (f) => [f, await bytesHash(rt, dir, f)]));
    const key = inputKey(r.file);
    // Its sitting is shown with it: what they share and the look picture (the moment a frame is taken at is not: it is chosen once the clip is there).
    const s = sittings.get(sittingIdOf(r) ?? '');
    const sitting = s ? [[s.id, s.shares, s.picture ? [s.picture, await bytesHash(rt, dir, s.picture)] : null, s.frame?.clip ?? null]] : [];
    items[key] = hashOf([requestHash(rt, r), files, (r.products ?? []).map((id: string) => items['product:' + id] ?? null), (r.cast ?? []).map((id: string) => items['cast:' + id] ?? null), anchor, ...sitting]);
    if (!(await rt.fs.stat(rt.path.resolve(dir, r.file)))) toMake.push(key);
  }
  return { items, toMake };
};

/** The keys among `needed` whose item was not confirmed as it stands. */
export const pendingOf = (record: InputsRecord, current: CurrentInputs, needed: readonly string[]): string[] =>
  needed.filter((k) => current.items[k] === undefined || record.confirmed?.items[k] !== current.items[k]);

/** The `confirm` block of exit code 3: what to show the user and how to record their answer. */
export const confirmBlock = (rt: Runtime, dir: string, record: InputsRecord, pending: readonly string[], project: string): { confirm: Record<string, unknown>; next: string } => {
  const shown = record.shown;
  const fresh = shown !== undefined && pending.every((k) => shown.items[k] !== undefined);
  const again = 'popost video inputs show ' + project + (shown?.requests ? ' --requests ' + shown.requests : ' --requests <the request list>');
  return {
    confirm: {
      reason: 'inputs', pending: [...pending],
      ...(fresh ? { sheets: shown.sheets.map((f) => rt.path.join(dir, f)), summary: rt.path.join(dir, shown.summary) } : {}),
      ...(record.confirmed ? { confirmedBefore: Object.keys(record.confirmed.items).filter((k) => !pending.includes(k)) } : {}),
    },
    next: 'Nothing was made or charged: the user has not confirmed these inputs as they stand (' + pending.join(', ') + '). '
      + (fresh ? '' : 'Build the input sheet and the summary first: ' + again + '. ')
      + 'Show the user the input sheet picture(s) and the summary in ONE message together with the cost (model, resolution, seconds, aspect ratio, count, credits, balance) and wait for their answer; then popost video inputs confirm ' + project + ' --quote "<the user\'s words>" and run this command again. Only for a batch the user commissioned to run with nobody to ask: popost video inputs confirm ' + project + ' --unattended "<who authorised that, in their words>". Never write an answer the user did not give.',
  };
};

/** Whether a project has anything that makes the paid voice commands wait for the user: inputs that were shown, a voice plan, or a product sheet. */
export const gatesVoice = async (rt: Runtime, dir: string): Promise<boolean> =>
  (await Promise.all([INPUTS_FILE, VOICE_PLAN_FILE, PRODUCT_FILE].map((f) => rt.fs.stat(rt.path.join(dir, f))))).some(Boolean);

/**
 * What stands between a paid voice command and its work: undefined when the voice (and the lines, when given) are in
 * the voice plan the user confirmed, else the pending keys and why. A project that never showed inputs, has no voice
 * plan and no product sheet is not held (a video that is only narrated).
 */
export const voicePending = async (rt: Runtime, dir: string, o: { voice?: string; speaker?: string; lines?: readonly string[] }): Promise<{ pending: string[]; why: string } | undefined> => {
  if (!(await gatesVoice(rt, dir))) return undefined;
  const plan = await readVoicePlan(rt, dir);
  const entry = plan?.voices.find((v) => (o.speaker !== undefined && v.speaker === o.speaker) || (o.voice !== undefined && v.voice === o.voice)) ?? (o.voice === undefined && o.speaker === undefined && plan?.voices.length === 1 ? plan.voices[0] : undefined);
  const what = o.voice ?? o.speaker ?? 'the default voice';
  if (!entry) return { pending: [voiceKey(o.speaker ?? '?')], why: 'The voice ' + what + ' is not in the voice plan (' + VOICE_PLAN_FILE + '), so the user was not shown who speaks. Write it with popost video inputs voice <project> --speaker <id> --voice ' + (o.voice ?? '<voice>') + ' --line "<each line>" (or --fill <fill.json>).' };
  const key = voiceKey(entry.speaker);
  if (o.voice !== undefined && entry.voice !== o.voice) return { pending: [key], why: 'The voice plan says ' + entry.speaker + ' speaks with ' + entry.voice + ', and this command speaks with ' + o.voice + '. Correct the plan (popost video inputs voice) or the command.' };
  const planned = new Set(entry.lines.map(tidy));
  const extra = (o.lines ?? []).map(tidy).filter((l) => l && !planned.has(l));
  if (extra.length) return { pending: [key], why: extra.length + ' line(s) of this command are not in the voice plan the user was shown (first: "' + (extra[0] ?? '').slice(0, 80) + '"). Write the lines as they are now into the plan (popost video inputs voice ... --fill <fill.json> or --line), then show the user the voice again.' };
  const record = await readInputs(rt, dir);
  return record.confirmed?.items[key] === voiceHash(entry) ? undefined : { pending: [key], why: 'The user has not confirmed the voice of ' + entry.speaker + ' (' + entry.voice + ') with its lines as they stand.' };
};

/** A paid command stopped before its work: the user has not confirmed these inputs. Printed as { ok: false, confirm, next } with exit code 3. */
export class InputsPending extends Error {
  override name = 'InputsPending';
  constructor(readonly block: { confirm: Record<string, unknown>; next: string }) {
    super('The user has not confirmed the inputs; nothing was made or charged.');
  }
}

/** Stops a paid voice command (paying: it was run with --confirm) whose voice or lines the user has not confirmed. */
export const holdVoice = async (rt: Runtime, dir: string, project: string, paying: boolean, o: { voice?: string; speaker?: string; lines?: readonly string[] }): Promise<void> => {
  if (!paying) return;
  const held = await voicePending(rt, dir, o);
  if (!held) return;
  const block = confirmBlock(rt, dir, await readInputs(rt, dir), held.pending, project);
  throw new InputsPending({ confirm: { ...block.confirm, why: held.why }, next: held.why + ' ' + block.next });
};
