/**
 * `popost video upscale quote` and `make`: super-resolution of a finished video, paid as music is. The price first
 * (exit code 3 without --confirm or above --max-credits, nothing uploaded), then one job per order under the project's
 * task: the MP4 uploaded to the job's signed address, the job run once, waited for and its result downloaded beside a
 * receipt; the same command again pays nothing twice; a target not above the video and a service switched off charge
 * nothing and say what to do. The platform is an in-memory fake, and ffmpeg a fake that reads the size written into
 * the fake's MP4s.
 */
import { describe, expect, it } from 'vitest';
import type { FileSystem, LocalPrograms } from '../../src/runtime';
import { createMemoryFileSystem, createTestRuntime, runCli } from '../../src/testing/memory';

const BASE = 'https://platform.example.test/api/open/v1';
const UPLOADS = 'https://uploads.example.test';
const FILES = 'https://files.example.test';
const ENV = { POPOST_API_KEY: 'test-platform-credential', POPOST_BASE_URL: BASE };
const VIDEO = '/work/p/out/video.mp4', OUT = '/work/p/out/video-1080p.mp4';
const RATES: Record<string, number> = { '720p': 15, '1080p': 30, '2k': 60 };

/** A file that starts as an MP4 does and carries what a probe would read of it. */
const mp4 = (width: number, height: number, seconds: number): Uint8Array => {
  const bytes = new Uint8Array(2048).fill(1);
  bytes.set(new TextEncoder().encode('\0\0\0\x18ftypisom size=' + width + 'x' + height + ';len=' + seconds + ';'));
  return bytes;
};

const fakeProbe = (fs: FileSystem): LocalPrograms => ({
  parallelism: 1,
  tempDir: async () => '/scratch',
  run: async (argv) => {
    const input = argv[argv.indexOf('-i') + 1] ?? '';
    const text = await fs.readFile(input).then((b) => new TextDecoder('latin1').decode(b.slice(0, 80)), () => '');
    const m = /size=(\d+x\d+);len=([\d.]+);/.exec(text);
    if (!m) return { code: 1, stdout: new Uint8Array(), stderr: input + ': Invalid data found when processing input' };
    const s = Number(m[2]);
    return { code: 0, stdout: new Uint8Array(), stderr: '  Duration: 00:00:' + s.toFixed(2).padStart(5, '0') + ', start: 0.000000\n  Stream #0:0: Video: h264, yuv420p, ' + m[1] + ', 30 fps, 30 tbr\n' };
  },
});

interface Job { id: string; key: string; size: number; to: string; state: 'pending' | 'running' | 'ready' | 'failed'; reads: number; charged: number; uploaded?: Uint8Array }

const setup = async (o: { off?: true; absent?: true; reads?: number; fail?: true; balance?: number } = {}) => {
  const jobs = new Map<string, Job>();
  const sent: { method: string; path: string; body: Record<string, unknown> | null; task: string | null }[] = [];
  const account = { balance: o.balance ?? 500, charged: 0 };
  const ok = (data: unknown) => Response.json({ success: true, data, error: null });
  const refuse = (code: string, status: number, details: Record<string, unknown> = {}) => Response.json({ success: false, data: null, error: { code, message: code, details } }, { status });
  const view = (j: Job) => ({
    id: j.id, state: j.state, resolution: j.to, seconds: j.state === 'pending' ? null : 12.4, chargedCredits: j.state === 'failed' ? 0 : j.charged,
    videoUrl: j.state === 'ready' ? FILES + '/' + j.id + '.mp4' : null, width: j.state === 'ready' ? 1080 : null, height: j.state === 'ready' ? 1920 : null, failure: j.state === 'failed' ? 'unavailable' : null,
  });
  const handler = async (request: Request): Promise<Response> => {
    const url = new URL(request.url);
    if (url.origin === UPLOADS) {
      const job = jobs.get(url.pathname.slice(1));
      expect(request.method).toBe('PUT');
      expect(request.headers.get('content-type')).toBe('video/mp4');
      expect(request.headers.get('authorization')).toBeNull();
      if (job) job.uploaded = new Uint8Array(await request.arrayBuffer());
      return new Response(null, { status: 200 });
    }
    if (url.origin === FILES) return new Response(mp4(1080, 1920, 12.4) as Uint8Array<ArrayBuffer>, { headers: { 'content-type': 'video/mp4' } });
    const path = url.pathname.replace(new URL(BASE).pathname, '');
    if (path === '/me') return ok({ credits: { balance: account.balance } });
    const body = request.method === 'GET' ? null : ((await request.text().then((t) => (t ? JSON.parse(t) : null))) as Record<string, unknown> | null);
    sent.push({ method: request.method, path, body, task: request.headers.get('x-popost-task') });
    if (o.off && request.method === 'POST') return refuse('UPSTREAM_ERROR', 503);
    if (o.absent) return refuse('NOT_FOUND', 404);
    if (path === '/video-enhancements/quote') return ok({ credits: Math.ceil(Number(body?.seconds) / 10) * (RATES[String(body?.resolution)] ?? 0) });
    if (path === '/video-enhancements') {
      const key = String(body?.operationKey);
      const known = [...jobs.values()].find((j) => j.key === key);
      const job = known ?? { id: 'e-' + (jobs.size + 1), key, size: Number(body?.sizeBytes), to: String(body?.resolution), state: 'pending' as const, reads: o.reads ?? 0, charged: 0 };
      jobs.set(job.id, job);
      return ok({ id: job.id, uploadUrl: job.state === 'pending' ? UPLOADS + '/' + job.id : null, state: job.state });
    }
    const run = /^\/video-enhancements\/([^/]+)\/run$/.exec(path), read = /^\/video-enhancements\/([^/]+)$/.exec(path);
    const job = jobs.get((run ?? read)?.[1] ?? '');
    if (!job) return refuse('NOT_FOUND', 404);
    if (run && job.state === 'pending') {
      if (job.uploaded?.length !== job.size) return refuse('INVALID_REQUEST', 400, { issues: [{ path: 'video' }] });
      const credits = 2 * (RATES[job.to] ?? 0);
      if (credits > Number(body?.maxCredits)) return refuse('CREDIT_LIMIT_EXCEEDED', 402, { required: credits, maxCredits: body?.maxCredits });
      job.state = 'running';
      job.charged = credits;
      account.balance -= credits;
      account.charged += credits;
      return ok(view(job));
    }
    if (read && job.state === 'running') {
      if (job.reads > 0) job.reads -= 1;
      else if (o.fail) void ((job.state = 'failed'), (account.balance += job.charged), (account.charged -= job.charged));
      else job.state = 'ready';
    }
    return ok(view(job));
  };
  const { fs } = createMemoryFileSystem();
  const sleeps: number[] = [];
  let t = Date.UTC(2026, 11, 13);
  const rt = createTestRuntime({ fs, programs: fakeProbe(fs), env: ENV, fetchHandler: handler, now: () => new Date(t), sleep: async (ms) => { sleeps.push(ms); t += ms; } });
  await fs.mkdir('/work/p/out');
  await fs.writeFile(VIDEO, mp4(720, 1280, 12.4));
  const make = (...more: string[]) => runCli(rt, ['video', 'upscale', 'make', '--video', VIDEO, '--to', '1080p', '--out', OUT, ...more]);
  const runs = () => sent.filter((s) => s.path.endsWith('/run'));
  return { rt, fs, sent, jobs, account, sleeps, make, runs };
};

describe('popost video upscale', () => {
  it('quotes by the length and the target and charges nothing; a target not above the video is refused before anything is asked', async () => {
    const { rt, sent, account } = await setup();
    expect((await runCli(rt, ['video', 'upscale', 'quote', '--video', VIDEO, '--to', '2k'])).code).toBe(0);
    expect(rt.json()).toMatchObject({ ok: true, available: true, from: '720x1280', to: '2k', seconds: 12.4, credits: 120 });
    expect(sent.map((s) => [s.path, s.body])).toEqual([['/video-enhancements/quote', { seconds: 12.4, resolution: '2k' }]]);
    expect((await runCli(rt, ['video', 'upscale', 'quote', '--video', VIDEO, '--to', '720p'])).code).toBe(2);
    expect(rt.json()).toMatchObject({ ok: false, chargedCredits: 0, problems: [{ at: '--to', fix: 'Ask for --to 1080p or 2k.' }] });
    expect(sent).toHaveLength(1);
    expect(account.charged).toBe(0);
  });

  it('prints the price with exit code 3 until it is confirmed, then uploads, runs once, waits and writes the result with its receipt', async () => {
    const { rt, fs, sent, account, sleeps, make, runs, jobs } = await setup({ reads: 2 });
    expect((await make()).code).toBe(3);
    expect(rt.json()).toMatchObject({ ok: false, confirm: { credits: 60, balance: 500, items: [{ kind: 'upscale', credits: 60, seconds: 12.4 }] } });
    expect((await make('--confirm', '--max-credits', '59')).code).toBe(3);
    expect(sent.every((s) => s.path === '/video-enhancements/quote')).toBe(true);
    expect((await make('--confirm', '--max-credits', '100')).code).toBe(0);
    expect(rt.json()).toMatchObject({ ok: true, from: '720x1280', width: 1080, height: 1920, chargedCredits: 60 });
    expect(rt.json().note).toBeUndefined();
    expect(runs()).toHaveLength(1);
    expect(runs()[0]?.body).toEqual({ maxCredits: 100 });
    expect([...jobs.values()][0]?.uploaded?.length).toBe(2048);
    expect(sleeps.filter((ms) => ms === 15_000)).toHaveLength(3);
    expect(account.charged).toBe(60);
    const receipt = JSON.parse(await fs.readText(OUT + '.upscale.json')) as Record<string, unknown>;
    expect(receipt).toMatchObject({ tool: 'popost-hosted-upscale', to: '1080p', id: 'e-1', chargedCredits: 60, width: 1080, height: 1920 });
    // The same command again: the file is there, nothing is asked that could charge.
    const before = sent.length;
    expect((await make()).code).toBe(0);
    expect(rt.json()).toMatchObject({ ok: true, kept: true, chargedCredits: 0 });
    expect(sent.slice(before)).toHaveLength(0);
    // The result lost: it is downloaded again from the paid job, without a price to agree.
    await fs.rm(OUT);
    expect((await make()).code).toBe(0);
    expect(rt.json()).toMatchObject({ ok: true, kept: true, chargedCredits: 0, width: 1080 });
    expect(runs()).toHaveLength(1);
    expect(account.charged).toBe(60);
  });

  it('returns pending with --no-wait and picks the result up later without a new charge', async () => {
    const { rt, account, make, runs } = await setup({ reads: 1 });
    expect((await make('--confirm', '--max-credits', '60', '--no-wait')).code).toBe(0);
    expect(rt.json()).toMatchObject({ ok: true, pending: { job: 'e-1' }, chargedCredits: 60 });
    expect((await make('--no-wait')).code).toBe(0);
    expect(rt.json()).toMatchObject({ ok: true, pending: { job: 'e-1' }, chargedCredits: 0 });
    expect((await make()).code).toBe(0);
    expect(rt.json()).toMatchObject({ ok: true, kept: true, chargedCredits: 0, width: 1080, height: 1920 });
    expect(runs()).toHaveLength(1);
    expect(account.charged).toBe(60);
  });

  it('says a failed job was not charged and asks for a new job the next time', async () => {
    const { rt, account, make, jobs } = await setup({ fail: true });
    expect((await make('--confirm', '--max-credits', '60')).code).not.toBe(0);
    expect(String(rt.json().error)).toContain('nothing was charged');
    expect(account.charged).toBe(0);
    expect((await make('--confirm', '--max-credits', '60')).code).not.toBe(0);
    expect(jobs.size).toBe(2);
    expect(new Set([...jobs.values()].map((j) => j.key)).size).toBe(2);
  });

  it('says once that the service is not available, and charges nothing', async () => {
    const { rt, account, make, sent } = await setup({ off: true });
    expect((await runCli(rt, ['video', 'upscale', 'quote', '--video', VIDEO, '--to', '1080p'])).code).toBe(0);
    expect(rt.json()).toMatchObject({ ok: true, available: false });
    expect((await make('--confirm', '--max-credits', '60')).code).not.toBe(0);
    expect(String(rt.json().error)).toContain('not available');
    expect(sent.every((s) => s.path === '/video-enhancements/quote')).toBe(true);
    expect(account.charged).toBe(0);
  });

  it('takes a platform that does not have the service yet as not available', async () => {
    const { rt, account } = await setup({ absent: true });
    expect((await runCli(rt, ['video', 'upscale', 'quote', '--video', VIDEO, '--to', '1080p'])).code).toBe(0);
    expect(rt.json()).toMatchObject({ ok: true, available: false });
    expect(account.charged).toBe(0);
  });
});
