/**
 * An in-memory popost.ai Open API for the hosted voice, transcription and music tests: the voice catalog, speech with
 * word times, new voices, transcription jobs and music jobs, with the signed addresses they hand out, and the account's
 * balance (GET /me), which every charge takes from. It records every request. Nothing leaves the process.
 */
import { expect } from 'vitest';
import type { FileSystem, LocalPrograms } from '../../src/runtime';

export const BASE = 'https://platform.example.test/api/open/v1';
export const UPLOADS = 'https://uploads.example.test';
export const AUDIO = 'https://audio.example.test';
export const ENV = { POPOST_API_KEY: 'test-platform-credential', POPOST_BASE_URL: BASE };

/** A PCM WAV of `seconds` of silence; `list` adds a LIST chunk before the sound, as ffmpeg writes one. */
export const wav = (o: { rate?: number; channels?: number; bits?: number; seconds?: number; list?: boolean } = {}): Uint8Array => {
  const rate = o.rate ?? 16000, channels = o.channels ?? 1, bits = o.bits ?? 16, block = (channels * bits) / 8;
  const data = Math.round((o.seconds ?? 1) * rate) * block, list = o.list ? 26 : 0;
  const bytes = new Uint8Array(44 + list + data), view = new DataView(bytes.buffer);
  const text = (at: number, s: string) => [...s].forEach((c, i) => (bytes[at + i] = c.charCodeAt(0)));
  text(0, 'RIFF'); view.setUint32(4, 36 + list + data, true); text(8, 'WAVE'); text(12, 'fmt '); view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); view.setUint16(22, channels, true); view.setUint32(24, rate, true); view.setUint32(28, rate * block, true);
  view.setUint16(32, block, true); view.setUint16(34, bits, true);
  if (o.list) { text(36, 'LIST'); view.setUint32(40, 18, true); text(44, 'INFOISFT'); }
  text(36 + list, 'data'); view.setUint32(40 + list, data, true);
  return bytes;
};

export interface Sent { method: string; path: string; body: Record<string, unknown> | null; authorization: string | null; task: string | null }

/** A file that starts as an MP3 does (an ID3 tag), `size` bytes long. */
export const mp3 = (size = 512): Uint8Array => {
  const bytes = new Uint8Array(size).fill(7);
  bytes.set([0x49, 0x44, 0x33, 4, 0]);
  return bytes;
};

/** An MP3 as mp3() makes it that carries its length, for fakeAudioPrograms: what a decoder would measure of it, in seconds. */
export const timedMp3 = (seconds: number): Uint8Array => {
  const bytes = mp3();
  bytes.set(new TextEncoder().encode('len=' + seconds.toFixed(3) + ';'), 16);
  return bytes;
};

const lengthIn = (bytes: Uint8Array): number | undefined => {
  const m = /len=([\d.]+);/.exec(new TextDecoder('latin1').decode(bytes.slice(0, 64)));
  return m ? Number(m[1]) : undefined;
};

/**
 * Programs whose ffmpeg reads the length of a timedMp3 (a run to the null muxer answers `time=` on stderr, as ffmpeg
 * does) and cuts one (`-t N`: the output is a timedMp3 of N s); any other file cannot be read. ran: every argv.
 */
export const fakeAudioPrograms = (fs: FileSystem): { programs: LocalPrograms; ran: string[][] } => {
  const ran: string[][] = [];
  const done = (stderr: string, code = 0) => ({ code, stdout: new Uint8Array(), stderr });
  const run = async (argv: readonly string[]) => {
    ran.push([...argv]);
    const input = argv[argv.indexOf('-i') + 1] ?? '';
    const seconds = await fs.readFile(input).then(lengthIn, () => undefined);
    if (seconds === undefined) return done(input + ': Invalid data found when processing input', 1);
    const t = argv.indexOf('-t');
    if (t < 0) return done('size=N/A time=00:00:' + seconds.toFixed(2) + ' bitrate=N/A speed=500x\n');
    await fs.writeFile(argv[argv.length - 1] ?? '', timedMp3(Number(argv[t + 1])));
    return done('');
  };
  return { programs: { parallelism: 1, tempDir: async () => '/scratch', run }, ran };
};
export interface Put { url: string; bytes: Uint8Array; contentType: string | null; authorization: string | null }

export const voice = (id: string, extra: Record<string, unknown> = {}) => ({
  id, name: 'Voice ' + id, description: '', language: 'zh', official: false, sampleUrl: AUDIO + '/sample-' + id + '.wav', defaultFor: null, cloneState: 'pending', ...extra,
});
export const MALE = voice('40ae377c-7f86-4a57-ab15-aa2bd917cf37', { name: 'Default male', official: true, defaultFor: 'male', cloneState: 'ready' });

export interface FakeOptions {
  /** Words the speech answer carries (null: the field is null). */
  speechWords?: unknown;
  /** Bytes served for every audio address (speech results, voice samples). */
  audio?: Uint8Array;
  /** Downloads of an audio address (the first is 0) that fail: 'drop' drops the connection, a number is the HTTP status answered. */
  audioFaults?: ('drop' | number | null)[];
  /** Credits a transcription of `seconds` costs. Default: one per started 10 s. */
  price?: (seconds: number) => number;
  /** The words a finished transcription has. */
  heard?: { text: string; start: number; end: number }[];
  /** Run answers with something that is not an envelope (the outcome is unknown). */
  runBroken?: boolean;
  /** A run takes long: it answers `running`, and the job is ready (or failed) after this many reads. */
  runningReads?: number;
  /** Run requests (1 for the first, every run sent) whose answer is cut off after the platform handled them (a proxy ends it): the outcome is unknown. */
  cutRuns?: number[];
  /** Runs (1 for the first) whose job ends `failed` instead of `ready`. */
  failRuns?: number[];
  /** Uploads of a transcription's sound (the first is 0) that fail: 'drop' drops the connection, a number is the HTTP status answered. */
  uploadFaults?: ('drop' | number | null)[];
  /** Every new job has failed by the time it is made. */
  failAtCreate?: boolean;
  /** POST /voices/{id}/complete refuses the uploaded sample. */
  refuseSample?: boolean;
  /** The first read is rate limited, with a Retry-After of this many seconds. */
  limitFirstRead?: number;
  /** POST /voices refuses with this code. */
  voiceRefusal?: string;
  /** What one designed voice costs (default 2); designRefusal: the platform does not take the description or the line. */
  designPrice?: number;
  designRefusal?: boolean;
  /** The account's balance at the start (GET /me); unset, GET /me is not answered and the balance is unknown. */
  balance?: number;
  /** Credits one line of speech costs. Default 1. */
  speechPrice?: number;
  /** Speech requests (1 for the first) whose connection drops after the platform handled them: the outcome is unknown. */
  dropSpeech?: number[];
  /** Speech requests (1 for the first) answered as busy (RATE_LIMITED), as the platform answers a key whose line it is still speaking. */
  busySpeech?: number[];
  /** Credits a music track of `seconds` costs. Default: 1.8 a second, rounded up. */
  musicPrice?: (seconds: number) => number;
  /** A new music job answers `running`, and is done after this many reads. */
  musicReads?: number;
  /** How each new music job ends, in order (the first for the first job): null or absent, ready. */
  musicFailures?: ('rejected' | 'unavailable' | null)[];
  /** The rewritten prompt a rejected job carries. */
  musicSuggestion?: string;
  /** POST /music refuses with this code, before any job is made. */
  musicRefusal?: string;
  /** POST /music requests (1 for the first) whose connection drops after the platform handled them: the outcome is unknown. */
  dropMusic?: number[];
  /** Bytes served for a music address. */
  music?: Uint8Array;
  /** Bytes served for the address of a music job, by the seconds it was asked for (before `music`). */
  musicFile?: (seconds: number) => Uint8Array;
  /** The tier a music job and its quote name (the generator returns a whole track of trackSeconds); unset: neither is named. */
  musicModel?: (seconds: number) => { model: string; maxTrackSeconds: number };
  /** The longest track the platform makes: a quote or a job asking for more is INVALID_REQUEST with details.maxSeconds. Default 180. */
  musicMaxSeconds?: number;
  /** The platform's music switch is off: the quote and the job answer UPSTREAM_ERROR with HTTP 503 and charge nothing. */
  musicOff?: boolean;
  /** musicOff answered as a gateway's plain-text page with this status instead of the platform's 503 envelope */
  musicOffPage?: number;
  /** The sound analysis: its result, or 'missing' for a server that does not have the endpoints (404), or 'fails' for a job that fails. */
  soundAnalysis?: Record<string, unknown> | 'missing' | 'fails';
  /** Credits an analysis of `seconds` costs. Default: 5 and 0.02 a second, rounded up. */
  soundPrice?: (seconds: number) => number;
  /** The sound separation: the tracks a job returns by kind (their WAV bytes); 'off' for the platform's 503, 'missing' for a server without it (404), 'fails' or 'rejected' for a job that ends so. Unset: missing. */
  separation?: Readonly<Record<string, Uint8Array>> | 'off' | 'missing' | 'fails' | 'rejected';
  /** A separation answers `running`, and is done after this many reads. */
  separationReads?: number;
}

/** What fetch throws when the connection drops after the request went out (undici's "other side closed"). */
export const droppedConnection = (): TypeError => Object.assign(new TypeError('fetch failed'), { cause: Object.assign(new Error('other side closed'), { code: 'UND_ERR_SOCKET' }) });

export const fakePlatform = (o: FakeOptions = {}) => {
  const sent: Sent[] = [], puts: Put[] = [], downloads: string[] = [];
  const voices = [MALE];
  const made = new Map<string, { id: string; done: boolean }>();
  type Job = { id: string; key: string; language?: string; uploaded?: Uint8Array; state: 'created' | 'running' | 'ready' | 'failed'; reads: number; charged: number; fails?: boolean };
  const jobs = new Map<string, Job>();
  let runs = 0, runRequests = 0, reads = 0, speeches = 0, musicPosts = 0, soundUploads = 0;
  const account = { balance: o.balance ?? 0, charged: 0 };
  const charge = (credits: number): void => void ((account.balance -= credits), (account.charged += credits));
  const price = o.price ?? ((s: number) => Math.ceil(s / 10));
  const speechPrice = o.speechPrice ?? 1;
  const spoken = new Set<string>();
  type Track = { id: string; key: string; seconds: number; state: 'running' | 'ready' | 'failed'; reads: number; charged: number; failure: 'rejected' | 'unavailable' | null };
  const tracks = new Map<string, Track>();
  const musicPrice = o.musicPrice ?? ((s: number) => Math.ceil(s * 1.8));
  /** A track is charged when it is asked for; one that fails gives the credits back. */
  const settle = (t: Track): void => {
    t.state = t.failure ? 'failed' : 'ready';
    if (t.failure) void (charge(-t.charged), (t.charged = 0));
  };
  /** A failed job is final for its key: asking again with the key gets the same refusal, and nothing is made or charged. */
  const failedTrack = (t: Track): Response =>
    Response.json({ success: false, data: null, error: { code: t.failure === 'rejected' ? 'CONTENT_REJECTED' : 'UPSTREAM_ERROR', message: 'Failed.', details: t.failure === 'rejected' && o.musicSuggestion ? { suggestion: o.musicSuggestion } : {} } }, { status: t.failure === 'rejected' ? 422 : 502 });
  type Analysis = { id: string; key: string; uploaded?: Uint8Array; state: 'created' | 'ready' | 'failed'; charged: number };
  const analyses = new Map<string, Analysis>();
  const soundPrice = o.soundPrice ?? ((s: number) => Math.ceil(5 + 0.02 * s));
  const analysis = (a: Analysis) => ({ id: a.id, state: a.state, seconds: ((a.uploaded?.length ?? 44) - 44) / 32000, chargedCredits: a.charged, failure: a.state === 'failed' ? 'unavailable' : null, result: a.state === 'ready' ? o.soundAnalysis : null });
  const track = (t: Track) => ({
    ...(o.musicModel ? o.musicModel(t.seconds) : {}),
    id: t.id, state: t.state, seconds: t.seconds, chargedCredits: t.charged, audioUrl: t.state === 'ready' ? AUDIO + '/music/' + t.id + '.mp3' : null,
    failure: t.state === 'failed' ? t.failure : null, suggestion: t.state === 'failed' && t.failure === 'rejected' ? (o.musicSuggestion ?? null) : null,
  });
  const ok = (data: unknown) => Response.json({ success: true, data, error: null });
  const refuse = (code: string, message: string, status = 400) => Response.json({ success: false, data: null, error: { code, message } }, { status });
  const secondsOf = (j: Job): number => ((j.uploaded?.length ?? 44) - 44) / 32000;
  /** A running job moves on with every read; it is charged when it is ready. */
  const advance = (j: Job): void => {
    if (j.state !== 'running' || --j.reads > 0) return;
    if (j.fails) j.state = 'failed';
    else {
      Object.assign(j, { state: 'ready', charged: price(secondsOf(j)) });
      charge(j.charged);
    }
  };
  const result = (j: Job) => j.state !== 'ready' ? { id: j.id, state: j.state } : ({
    id: j.id, state: j.state, language: j.language ?? 'zh', seconds: secondsOf(j), chargedCredits: j.charged,
    words: o.heard ?? [{ text: '你', start: 0.1, end: 0.3 }, { text: '好', start: 0.3, end: 0.5 }, { text: '，', start: 0.5, end: 0.55 }, { text: 'Hello', start: 0.6, end: 0.9 }, { text: 'world', start: 0.9, end: 1.2 }],
  });
  /** POST /music: one operation key is one job; asked for again, it is answered as it is and never charged again. */
  const order = (body: Record<string, unknown> | null): Response => {
    const key = String(body?.operationKey);
    const known = [...tracks.values()].find((t) => t.key === key);
    if (known) return known.state === 'failed' ? failedTrack(known) : ok(track(known));
    if (o.musicRefusal) return Response.json({ success: false, data: null, error: { code: o.musicRefusal, message: 'Refused.', details: o.musicSuggestion ? { suggestion: o.musicSuggestion } : {} } }, { status: 422 });
    const seconds = Number(body?.seconds), credits = musicPrice(seconds);
    if (credits > Number(body?.maxCredits))
      return Response.json({ success: false, data: null, error: { code: 'CREDIT_LIMIT_EXCEEDED', message: 'The price is above maxCredits.', details: { required: credits, maxCredits: Number(body?.maxCredits) } } }, { status: 402 });
    const made: Track = { id: 'm-' + (tracks.size + 1), key, seconds, state: 'running', reads: o.musicReads ?? 0, charged: credits, failure: o.musicFailures?.[tracks.size] ?? null };
    tracks.set(made.id, made);
    charge(credits);
    if (!made.reads) settle(made);
    return made.state === 'failed' ? failedTrack(made) : ok(track(made));
  };
  type Split = { id: string; key: string; state: 'pending' | 'running' | 'ready' | 'failed'; reads: number; charged: number; seconds: number; uploaded?: Uint8Array };
  const separations = new Map<string, Split>();
  const endSplit = (s: Split): void => {
    s.state = o.separation === 'fails' || o.separation === 'rejected' ? 'failed' : 'ready';
    if (s.state === 'failed') void (charge(-s.charged), (s.charged = 0));
  };
  const splitView = (s: Split) => ({
    id: s.id, state: s.state, seconds: s.seconds, chargedCredits: s.charged, failure: s.state === 'failed' ? (o.separation === 'rejected' ? 'rejected' : 'unavailable') : null,
    tracks: s.state === 'ready' && typeof o.separation === 'object' ? Object.keys(o.separation).map((kind) => ({ kind, audioUrl: AUDIO + '/separated/' + kind + '.wav' })) : [],
  });
  /** /sound-separations: 1.2 credits a second, rounded up; only for a request the user made. */
  const separation = (path: string, body: Record<string, unknown> | null): Response => {
    if (o.separation === undefined || o.separation === 'missing') return refuse('NOT_FOUND', 'Not found.', 404);
    const fresh = path === '/sound-separations' || path === '/sound-separations/quote';
    if (fresh && (o.separation === 'off' || body?.userRequested !== true)) return Response.json({ success: false, data: null, error: { code: 'UPSTREAM_ERROR', message: 'Not available.' } }, { status: 503 });
    const cost = (seconds: number): number => Math.ceil(seconds * 1.2);
    if (path === '/sound-separations/quote') return ok({ credits: cost(Number(body?.seconds)) });
    if (path === '/sound-separations') {
      const key = String(body?.operationKey), known = [...separations.values()].find((s) => s.key === key);
      const s: Split = known ?? { id: 'ss-' + (separations.size + 1), key, state: 'pending', reads: o.separationReads ?? 0, charged: 0, seconds: 0 };
      separations.set(s.id, s);
      return ok({ id: s.id, uploadUrl: s.state === 'pending' ? UPLOADS + '/sound-separations/' + s.id : null, state: s.state });
    }
    const ran = /^\/sound-separations\/([^/]+)\/run$/.exec(path), got = /^\/sound-separations\/([^/]+)$/.exec(path);
    const s = separations.get((ran ?? got)?.[1] ?? '');
    if (!s) return refuse('NOT_FOUND', 'No such separation.', 404);
    if (ran && s.state === 'pending') {
      if (!s.uploaded) return refuse('INVALID_REQUEST', 'Upload the sound first.');
      s.seconds = Math.round((s.uploaded.length - 44) / 192) / 1000;
      s.charged = cost(s.seconds);
      charge(s.charged);
      s.state = 'running';
      if (!s.reads) endSplit(s);
    } else if (got && s.state === 'running' && --s.reads <= 0) endSplit(s);
    if (ran && s.state === 'failed') return Response.json({ success: false, data: null, error: { code: o.separation === 'rejected' ? 'CONTENT_REJECTED' : 'UPSTREAM_ERROR', message: 'Failed.' } }, { status: o.separation === 'rejected' ? 422 : 502 });
    return ok(splitView(s));
  };
  const handler = async (request: Request): Promise<Response> => {
    const url = new URL(request.url);
    if (url.origin === UPLOADS) {
      expect(request.method).toBe('PUT');
      const fault = url.pathname.startsWith('/transcriptions/') ? o.uploadFaults?.[soundUploads++] : undefined;
      if (fault === 'drop') throw droppedConnection();
      if (typeof fault === 'number') return new Response('<html>' + fault + '</html>', { status: fault, headers: { 'content-type': 'text/html' } });
      const bytes = new Uint8Array(await request.arrayBuffer());
      puts.push({ url: request.url, bytes, contentType: request.headers.get('content-type'), authorization: request.headers.get('authorization') });
      const job = [...jobs.values()].find((j) => request.url.endsWith('/' + j.id));
      if (job) job.uploaded = bytes;
      const split = [...separations.values()].find((s) => request.url.endsWith('/sound-separations/' + s.id));
      if (split) split.uploaded = bytes;
      const heard = [...analyses.values()].find((a) => request.url.endsWith('/sound-analyses/' + a.id));
      if (heard) heard.uploaded = bytes;
      return new Response(null, { status: 200 });
    }
    if (url.origin === AUDIO) {
      expect(request.headers.get('authorization')).toBeNull();
      const fault = o.audioFaults?.[downloads.push(request.url) - 1];
      if (fault === 'drop') throw droppedConnection();
      if (typeof fault === 'number') return new Response('<html>' + fault + '</html>', { status: fault, headers: { 'content-type': 'text/html' } });
      const part = /\/separated\/([a-z_]+)\.wav$/.exec(url.pathname)?.[1];
      if (part && typeof o.separation === 'object') return new Response(o.separation[part] as Uint8Array<ArrayBuffer>, { headers: { 'content-type': 'audio/wav' } });
      const asked = tracks.get(/\/music\/([^/]+)\.mp3$/.exec(url.pathname)?.[1] ?? '')?.seconds;
      const file = o.musicFile && asked !== undefined ? o.musicFile(asked) : o.music;
      if (url.pathname.endsWith('.mp3')) return new Response((file ?? mp3()) as Uint8Array<ArrayBuffer>, { headers: { 'content-type': 'audio/mpeg' } });
      return new Response((o.audio ?? wav({ rate: 24000 })) as Uint8Array<ArrayBuffer>, { headers: { 'content-type': 'audio/wav' } });
    }
    const path = url.pathname.replace(new URL(BASE).pathname, '');
    // The balance is read apart from the work: it is not in `sent`. Unset, the account answers without one.
    if (path === '/me' && request.method === 'GET') return o.balance === undefined ? refuse('NOT_FOUND', 'No balance here.', 404) : ok({ credits: { balance: account.balance } });
    const body = request.method === 'GET' ? null : ((await request.text().then((t) => (t ? JSON.parse(t) : null))) as Record<string, unknown> | null);
    sent.push({ method: request.method, path, body, authorization: request.headers.get('authorization'), task: request.headers.get('x-popost-task') });
    if (path === '/voices' && request.method === 'GET') {
      const scope = url.searchParams.get('scope');
      const items = voices.filter((v) => scope === 'all' || (scope === 'official') === v.official);
      return ok({ items, total: items.length });
    }
    if (path === '/voices/quote') return ok({ credits: speechPrice });
    if (path === '/voices/speech') {
      speeches += 1;
      if (o.busySpeech?.includes(speeches)) return Response.json({ success: false, data: null, error: { code: 'RATE_LIMITED', message: 'This line is still being spoken.' } }, { status: 429 });
      if (speechPrice > Number(body?.maxCredits))
        return Response.json({ success: false, data: null, error: { code: 'CREDIT_LIMIT_EXCEEDED', message: 'The price is above maxCredits.' } }, { status: 402 });
      // One operation key is charged once.
      const key = String(body?.operationKey);
      if (!spoken.has(key)) void (spoken.add(key), charge(speechPrice));
      if (o.dropSpeech?.includes(speeches)) throw droppedConnection();
      return ok({ audioUrl: AUDIO + '/speech.wav', chargedCredits: speechPrice, words: o.speechWords });
    }
    if (path === '/voices/design') {
      const credits = o.designPrice ?? 2;
      if (request.method === 'GET') return ok({ credits });
      if (o.designRefusal) return refuse('INVALID_REQUEST', 'A voice could not be made from this description or this line. Describe the voice in other words, or shorten the line, and try again. Nothing was charged.');
      if (credits > Number(body?.maxCredits)) return refuse('VOICE_CREDIT_LIMIT', 'The price is above maxCredits.', 402);
      // One operation key is charged once.
      const key = 'design:' + String(body?.operationKey);
      if (!spoken.has(key)) void (spoken.add(key), charge(credits));
      return ok({ audioUrl: AUDIO + '/designed.wav', seconds: 5, chargedCredits: credits });
    }
    if (path === '/voices' && request.method === 'POST') {
      if (o.voiceRefusal) return refuse(o.voiceRefusal, 'Your plan allows no more personal voices.');
      const key = String(body?.operationKey);
      const known = made.get(key);
      if (known) return ok({ id: known.id, uploadUrl: known.done ? null : UPLOADS + '/voices/' + known.id });
      const id = 'v-' + (made.size + 1);
      made.set(key, { id, done: false });
      return ok({ id, uploadUrl: UPLOADS + '/voices/' + id });
    }
    const complete = /^\/voices\/([^/]+)\/complete$/.exec(path);
    if (complete) {
      const entry = [...made.values()].find((m) => m.id === complete[1]);
      if (!entry || !puts.some((p) => p.url.endsWith('/voices/' + entry.id)) || o.refuseSample)
        return Response.json({ success: false, data: null, error: { code: 'INVALID_REQUEST', message: 'The sample is not usable.', details: { issues: [{ path: 'audio' }] } } }, { status: 400 });
      entry.done = true;
      const item = voice(entry.id, { name: 'Made ' + entry.id });
      if (!voices.some((v) => v.id === item.id)) voices.push(item);
      return ok(item);
    }
    if ((path === '/music/quote' || (path === '/music' && request.method === 'POST')) && o.musicOff && o.musicOffPage)
      return new Response('error code: ' + o.musicOffPage, { status: o.musicOffPage, headers: { 'content-type': 'text/plain' } });
    // A request the user did not make is answered as if music were switched off.
    if ((path === '/music/quote' || (path === '/music' && request.method === 'POST')) && (o.musicOff || body?.userRequested !== true))
      return Response.json({ success: false, data: null, error: { code: 'UPSTREAM_ERROR', message: 'Music generation is not available.' } }, { status: 503 });
    if ((path === '/music/quote' || (path === '/music' && request.method === 'POST')) && Number(body?.seconds) > (o.musicMaxSeconds ?? 180))
      return Response.json({ success: false, data: null, error: { code: 'INVALID_REQUEST', message: 'Too long.', details: { maxSeconds: o.musicMaxSeconds ?? 180 } } }, { status: 400 });
    if (path === '/music/quote') return ok({ credits: musicPrice(Number(body?.seconds)), ...(o.musicModel ? o.musicModel(Number(body?.seconds)) : {}) });
    if (path.startsWith('/sound-analyses')) {
      if (o.soundAnalysis === undefined || o.soundAnalysis === 'missing') return refuse('NOT_FOUND', 'Not found.', 404);
      if (path === '/sound-analyses/quote') return ok({ credits: soundPrice(Number(body?.seconds)) });
      if (path === '/sound-analyses') {
        const key = String(body?.operationKey);
        const known = [...analyses.values()].find((a) => a.key === key);
        if (known) return ok({ id: known.id, uploadUrl: known.state === 'created' ? UPLOADS + '/sound-analyses/' + known.id : null, state: known.state });
        const id = 'sa-' + (analyses.size + 1);
        analyses.set(id, { id, key, state: 'created', charged: 0 });
        return ok({ id, uploadUrl: UPLOADS + '/sound-analyses/' + id, state: 'created' });
      }
      const ran = /^\/sound-analyses\/([^/]+)\/run$/.exec(path), got = /^\/sound-analyses\/([^/]+)$/.exec(path);
      const a = analyses.get((ran ?? got)?.[1] ?? '');
      if (!a) return refuse('NOT_FOUND', 'No such analysis.', 404);
      if (ran && a.state === 'created') {
        if (!a.uploaded) return refuse('INVALID_REQUEST', 'Upload the sound first.');
        const credits = soundPrice((a.uploaded.length - 44) / 32000);
        if (credits > Number(body?.maxCredits)) return Response.json({ success: false, data: null, error: { code: 'CREDIT_LIMIT_EXCEEDED', message: 'The price is above maxCredits.', details: { required: credits } } }, { status: 402 });
        if (o.soundAnalysis === 'fails') a.state = 'failed';
        else { Object.assign(a, { state: 'ready', charged: credits }); charge(credits); }
      }
      return ok(analysis(a));
    }
    if (path.startsWith('/sound-separations')) return separation(path, body);
    if (path === '/music' && request.method === 'POST') {
      const answer = order(body);
      musicPosts += 1;
      if (o.dropMusic?.includes(musicPosts)) throw droppedConnection();
      return answer;
    }
    const song = /^\/music\/([^/]+)$/.exec(path);
    if (song && request.method === 'GET') {
      const t = tracks.get(song[1] ?? '');
      if (!t) return refuse('NOT_FOUND', 'No such music.', 404);
      if (t.state === 'running' && --t.reads <= 0) settle(t);
      return ok(track(t));
    }
    if (path === '/transcriptions/quote') return ok({ credits: price(Number(body?.seconds)) });
    if (path === '/transcriptions' && request.method === 'POST') {
      const key = String(body?.operationKey);
      const known = [...jobs.values()].find((j) => j.key === key);
      if (known) return ok({ id: known.id, uploadUrl: known.state === 'created' ? UPLOADS + '/transcriptions/' + known.id : null, state: known.state });
      const id = 't-' + (jobs.size + 1);
      jobs.set(id, { id, key, ...(typeof body?.language === 'string' ? { language: body.language } : {}), state: o.failAtCreate ? 'failed' : 'created', reads: 0, charged: 0 });
      if (o.failAtCreate) return ok({ id, uploadUrl: null, state: 'failed' });
      return ok({ id, uploadUrl: UPLOADS + '/transcriptions/' + id, state: 'created' });
    }
    const run = /^\/transcriptions\/([^/]+)\/run$/.exec(path);
    if (run) {
      if (o.runBroken) return new Response('<html>gateway timeout</html>', { status: 504 });
      const job = jobs.get(run[1] ?? '');
      if (!job?.uploaded) return Response.json({ success: false, data: null, error: { code: 'INVALID_REQUEST', message: 'Upload the sound first.', details: { issues: [{ path: 'audio' }] } } }, { status: 400 });
      runRequests += 1;
      const cut = o.cutRuns?.includes(runRequests) ?? false;
      if (job.state !== 'created') return cut ? new Response('<html>origin timed out</html>', { status: 524 }) : ok(result(job));
      const credits = price(secondsOf(job));
      if (credits > Number(body?.maxCredits))
        return Response.json({ success: false, data: null, error: { code: 'CREDIT_LIMIT_EXCEEDED', message: 'The price is above maxCredits.', details: { required: credits, maxCredits: Number(body?.maxCredits) } } }, { status: 402 });
      runs += 1;
      job.fails = o.failRuns?.includes(runs) ?? false;
      if (o.runningReads || cut) Object.assign(job, { state: 'running', reads: o.runningReads ?? 2 });
      else if (job.fails) job.state = 'failed';
      else {
        Object.assign(job, { state: 'ready', charged: credits });
        charge(credits);
      }
      if (cut) return new Response('<html>origin timed out</html>', { status: 524 });
      return ok(result(job));
    }
    const read = /^\/transcriptions\/([^/]+)$/.exec(path);
    if (read && request.method === 'GET') {
      const job = jobs.get(read[1] ?? '');
      if (!job) return refuse('NOT_FOUND', 'No such transcription.', 404);
      reads += 1;
      if (o.limitFirstRead && reads === 1)
        return Response.json({ success: false, data: null, error: { code: 'RATE_LIMITED', message: 'Slow down.' } }, { status: 429, headers: { 'retry-after': String(o.limitFirstRead) } });
      advance(job);
      return ok(result(job));
    }
    throw new Error('Unexpected test request ' + request.method + ' ' + path);
  };
  return { handler, sent, puts, downloads, voices, jobs, made, tracks, analyses, separations, account, paths: () => sent.map((s) => s.method + ' ' + s.path) };
};
