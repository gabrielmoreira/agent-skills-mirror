/**
 * `popost feedback`: the dry run shows what a problem report would send, `--confirm` sends it through the open API
 * (`POST /feedback`, the presigned PUT, `POST /feedback/{id}/complete`). Transcripts of Claude Code and Codex are found
 * in their own folders; secrets and pictures never leave.
 */
import { randomBytes } from 'node:crypto';
import { gunzipSync } from 'fflate';
import { describe, expect, it } from 'vitest';
import { createTestRuntime, type TestRuntime } from '../src/testing/memory';
import type { Runtime } from '../src/runtime';
import { BASE_URL, cli, err, KEY, ok, ORIGIN, PopostStub } from './image-helpers';

const HOME = '/home/u';
const SID = '38d0dc6d-bd08-44ef-a865-dec2a35772e5';
const THREAD = '019a1b2c-3d4e-7f60-8a9b-0c1d2e3f4a5b';
const FB_ID = '6f0c7a52-0d4e-4b8a-9a43-5f1e2d3c4b5a';
const KEY_BODY = 'Q'.repeat(43);
const PICTURE = 'iVBORw0KGgo' + Buffer.alloc(3000, 9).toString('base64');

const claudeLines = [
  { type: 'user', cwd: '/work/proj', message: { role: 'user', content: 'remake this video' } },
  { type: 'assistant', message: { content: [{ type: 'tool_use', name: 'Bash', input: { command: 'popost video doctor' } }] } },
  { type: 'user', message: { content: [{ type: 'tool_result', content: [{ type: 'image', source: { type: 'base64', media_type: 'image/png', data: PICTURE } }] }] } },
  { type: 'user', message: { content: [{ type: 'tool_result', content: `POPOST_API_KEY=popost_${KEY_BODY} in ${HOME}/.zshrc` }] } },
];
const transcript = claudeLines.map((line) => JSON.stringify(line)).join('\n') + '\n';

const projectFiles: Record<string, string | Uint8Array> = {
  '/work/proj/production/task.json': JSON.stringify({ id: 'task0123456789', title: 'Summer promo' }),
  '/work/proj/video.json': JSON.stringify({ fps: 30 }),
  '/work/proj/notes.md': 'client wants it louder; key sk-abcdefghijklmnopqrstuvwxyz',
  '/work/proj/assets/clip.mp4': new Uint8Array(4096),
  '/work/proj/.env': 'OPENAI_API_KEY=sk-should-never-be-read-0000000',
  '/work/proj/secrets/token.txt': 'never',
  '/work/proj/node_modules/x/index.js': 'never listed',
};

interface Scene {
  readonly rt: TestRuntime;
  readonly stub: PopostStub;
}

const scene = (options: { env?: Record<string, string>; files?: Record<string, string | Uint8Array>; runtime?: Partial<Runtime> } = {}): Scene => {
  const stub = new PopostStub();
  const rt = createTestRuntime({
    fetchHandler: stub.fetch,
    env: { POPOST_API_KEY: KEY, POPOST_BASE_URL: BASE_URL, CLAUDE_CODE_SESSION_ID: SID, ...options.env },
    files: { [`${HOME}/.claude/projects/-work-proj/${SID}.jsonl`]: transcript, ...projectFiles, ...options.files },
    homeDir: HOME,
    platform: 'linux',
    arch: 'x64',
    nodeVersion: 'v22.12.0',
    cwd: '/work/proj/production',
    ...options.runtime,
  });
  return { rt, stub };
};

const bundleOf = (bytes: Uint8Array) => JSON.parse(new TextDecoder().decode(gunzipSync(bytes)));

/** The platform's side: a reservation with an upload address, then the check. */
const serve = (stub: PopostStub, options: { state?: 'pending' | 'received' } = {}) => {
  stub.set('POST', '/feedback', ok({ id: FB_ID, reference: '6F0C7A52', uploadUrl: options.state === 'received' ? null : `${ORIGIN}/storage/fb-${FB_ID}`, state: options.state ?? 'pending' }));
  stub.set('POST', `/feedback/${FB_ID}/complete`, ok({ id: FB_ID, reference: '6F0C7A52', state: 'received', receivedAt: '2026-12-04T03:00:00.000Z' }));
};

describe('popost feedback: dry run', () => {
  it('finds the Claude Code transcript, cleans it and lists what would go, sending nothing', async () => {
    const t = scene();
    const { code, data } = await cli(t.rt, 'feedback', '--message', 'the render froze at 80%', '--out', '/work/report.json.gz');
    expect(code, JSON.stringify(data)).toBe(0);
    expect(t.stub.requests).toHaveLength(0);
    expect(data).toMatchObject({
      ok: true,
      dryRun: true,
      out: '/work/report.json.gz',
      wouldSend: {
        message: 'the render froze at 80%',
        agent: { id: 'claude-code', label: 'Claude Code', sessionId: SID },
        transcript: { status: 'found', path: `~/.claude/projects/-work-proj/${SID}.jsonl`, format: 'claude-code-jsonl', lines: 4, truncated: false, omittedImages: 1 },
        project: { dir: '/work/proj', task: { id: 'task0123456789', title: 'Summer promo', kind: 'video' }, listedOnly: 2 },
        omittedImages: 1,
      },
    });
    expect(data.wouldSend.project.sent.map((f: { path: string }) => f.path)).toEqual(['notes.md', 'video.json', 'production/task.json']);
    expect(data.wouldSend.redactions).toBe(2);
    expect(data.next).toBe("popost feedback --message 'the render froze at 80%' --out /work/report.json.gz --confirm");
    const written = bundleOf(await t.rt.fs.readFile('/work/report.json.gz'));
    expect(written.wouldSend).toBeUndefined();
    expect(written.format).toBe('popost-feedback/1');
    expect(data.wouldSend.bytes).toBe((await t.rt.fs.readFile('/work/report.json.gz')).length);
  });

  it('writes a bundle without secrets, pictures, private files or the home folder, and never makes a task id', async () => {
    const t = scene({ files: { '/work/proj/production/task.json': JSON.stringify({ title: 'No id yet' }) } });
    await cli(t.rt, 'feedback', '--message', 'it broke', '--dir', '/work/proj', '--out', '/work/r.gz');
    const raw = new TextDecoder().decode(gunzipSync(await t.rt.fs.readFile('/work/r.gz')));
    for (const secret of [KEY_BODY, 'sk-abcdefghij', 'sk-should-never', 'never listed', PICTURE.slice(0, 200), HOME]) expect(raw).not.toContain(secret);
    const bundle = JSON.parse(raw);
    expect(bundle).toMatchObject({
      message: 'it broke',
      client: { platform: 'linux', arch: 'x64', node: 'v22.12.0', lang: 'en' },
      agent: { id: 'claude-code', sessionId: SID, transcriptPath: `~/.claude/projects/-work-proj/${SID}.jsonl` },
      task: { dir: '/work/proj', title: 'No id yet', kind: 'video' },
      transcript: { status: 'found', format: 'claude-code-jsonl', lines: 4, truncated: false, omittedImages: 1 },
    });
    expect(bundle.task.id).toBeUndefined();
    expect(Object.keys(bundle.project.documents).sort()).toEqual(['notes.md', 'production/task.json', 'video.json']);
    expect(bundle.project.files.map((f: { path: string }) => f.path)).toContain('assets/clip.mp4');
    expect(bundle.project.files.map((f: { path: string }) => f.path)).toContain('.env');
    expect(bundle.transcript.text).toContain('~/.zshrc');
    expect(JSON.parse(await t.rt.fs.readText('/work/proj/production/task.json'))).toEqual({ title: 'No id yet' });
  });

  it('finds a Codex rollout by its thread id, newest day first, and in the archive', async () => {
    const codex = { type: 'session_meta', payload: { id: THREAD } };
    const t = scene({
      env: { CLAUDE_CODE_SESSION_ID: '', CODEX_THREAD_ID: THREAD },
      files: {
        [`${HOME}/.codex/sessions/2026/12/03/rollout-2026-12-03T10-00-00-${THREAD}.jsonl`]: JSON.stringify(codex),
        [`${HOME}/.codex/sessions/2026/11/30/rollout-2026-11-30T10-00-00-other.jsonl`]: '{}',
      },
    });
    const { data } = await cli(t.rt, 'feedback', '--message', 'x', '--no-transcript');
    expect(data.wouldSend.transcript).toMatchObject({ status: 'skipped' });
    const found = await cli(t.rt, 'feedback', '--message', 'x');
    expect(found.data.wouldSend).toMatchObject({ agent: { id: 'codex', sessionId: THREAD }, transcript: { status: 'found', format: 'codex-jsonl', path: `~/.codex/sessions/2026/12/03/rollout-2026-12-03T10-00-00-${THREAD}.jsonl` } });
    const archived = scene({ env: { CLAUDE_CODE_SESSION_ID: '', CODEX_THREAD_ID: THREAD, CODEX_HOME: '/opt/codex' }, files: { [`/opt/codex/archived_sessions/rollout-2026-10-01T00-00-00-${THREAD}.jsonl`]: '{}' } });
    const old = await cli(archived.rt, 'feedback', '--message', 'x');
    expect(old.data.wouldSend.transcript).toMatchObject({ status: 'found', path: `/opt/codex/archived_sessions/rollout-2026-10-01T00-00-00-${THREAD}.jsonl` });
  });

  it("refuses a file of the agent's own in place of the session it found, unless the user asked for that file", async () => {
    const rollout = `${HOME}/.codex/sessions/2026/12/03/rollout-2026-12-03T10-00-00-${THREAD}.jsonl`;
    const t = scene({ env: { CLAUDE_CODE_SESSION_ID: '', CODEX_THREAD_ID: THREAD }, files: { [rollout]: JSON.stringify({ type: 'session_meta', payload: { id: THREAD } }) } });
    await t.rt.fs.writeFile('/work/summary.jsonl', '{"step":"render","seconds":120}');
    const refused = await cli(t.rt, 'feedback', '--message', 'x', '--transcript', '/work/summary.jsonl');
    expect(refused.data).toMatchObject({ ok: false, code: 'NOT_THIS_SESSION' });
    expect(refused.data.error).toContain('Leave out --transcript');
    const own = await cli(t.rt, 'feedback', '--message', 'x', '--transcript', rollout);
    expect(own.data.wouldSend.transcript).toMatchObject({ status: 'found', source: 'named' });
    const asked = await cli(t.rt, 'feedback', '--message', 'x', '--transcript', '/work/summary.jsonl', '--other-transcript', '--out', '/work/r.gz');
    expect(asked.data.wouldSend.transcript).toMatchObject({ status: 'found', source: 'other', path: '/work/summary.jsonl' });
    expect(bundleOf(await t.rt.fs.readFile('/work/r.gz')).transcript).toMatchObject({ source: 'other' });
    const found = await cli(t.rt, 'feedback', '--message', 'x');
    expect(found.data.wouldSend.transcript).toMatchObject({ source: 'session' });
    expect((await cli(t.rt, 'feedback', '--message', 'x', '--other-transcript')).data).toMatchObject({ ok: false, code: 'BAD_ARGUMENT' });
  });

  it('says why there is no transcript, and takes one named with --transcript', async () => {
    const t = scene({ env: { CLAUDE_CODE_SESSION_ID: 'not-here' } });
    const missing = await cli(t.rt, 'feedback', '--message', 'x');
    expect(missing.data.wouldSend.transcript).toMatchObject({ status: 'missing', reason: expect.stringContaining('--transcript FILE') });
    await t.rt.fs.writeFile('/work/log.txt', 'plain log Bearer abcdefghijklmnop');
    const named = await cli(t.rt, 'feedback', '--message', 'x', '--transcript', '/work/log.txt', '--out', '/work/r.gz');
    expect(named.data.wouldSend.transcript).toMatchObject({ status: 'found', format: 'text', path: '/work/log.txt' });
    expect(bundleOf(await t.rt.fs.readFile('/work/r.gz')).transcript.text).toBe('plain log Bearer [redacted]');
    const none = scene({ env: { CLAUDE_CODE_SESSION_ID: '' }, runtime: { homeDir: undefined } });
    const sandbox = await cli(none.rt, 'feedback', '--message', 'x');
    expect(sandbox.data.wouldSend).toMatchObject({ agent: { id: 'unknown' }, transcript: { status: 'missing' } });
  });

  it('refuses an empty message, a bad session id, both transcript switches, and a report that is too large', async () => {
    const t = scene();
    expect((await cli(t.rt, 'feedback', '--message', '   ')).data).toMatchObject({ ok: false, code: 'EMPTY_MESSAGE' });
    expect((await cli(t.rt, 'feedback', '--message', 'x', '--session', '../../etc')).data).toMatchObject({ ok: false, code: 'BAD_SESSION' });
    expect((await cli(t.rt, 'feedback', '--message', 'x', '--no-transcript', '--transcript', 'f')).data).toMatchObject({ ok: false, code: 'BAD_ARGUMENT' });
    // Random text that does not compress: base64 broken by spaces, so it is not taken for a picture and omitted.
    const noise = randomBytes(27 * 1024 * 1024).toString('base64').replace(/(.{76})/g, '$1 ');
    const big = scene({ files: { '/work/big.txt': noise } });
    const result = await cli(big.rt, 'feedback', '--message', 'x', '--transcript', '/work/big.txt', '--other-transcript', '--confirm');
    expect(result.code).toBe(2);
    expect(result.data).toMatchObject({ ok: false, code: 'TOO_LARGE' });
    expect(big.stub.requests).toHaveLength(0);
  });
});

describe('popost feedback --confirm', () => {
  it('reserves, uploads the same bytes the dry run built, and completes', async () => {
    const t = scene();
    serve(t.stub);
    const { code, data } = await cli(t.rt, 'feedback', '--message', 'the render froze', '--confirm', '--out', '/work/r.gz');
    expect(code, JSON.stringify(data)).toBe(0);
    expect(data).toMatchObject({ ok: true, id: FB_ID, reference: '6F0C7A52', receivedAt: '2026-12-04T03:00:00.000Z' });
    const [reserve] = t.stub.calls('POST', '/feedback');
    const sent = t.stub.uploads.get(`fb-${FB_ID}`)!;
    expect(sent).toEqual(await t.rt.fs.readFile('/work/r.gz'));
    expect(reserve!.json).toMatchObject({
      message: 'the render froze',
      sizeBytes: sent.length,
      agent: { id: 'claude-code', sessionId: SID },
      task: { id: 'task0123456789', title: 'Summer promo', kind: 'video' },
      client: { os: 'linux' },
      contents: { transcript: 'found', transcriptLines: 4, projectFiles: 3, redactions: 2, omittedImages: 1, truncated: false },
    });
    expect(reserve!.json!.sha256).toMatch(/^[0-9a-f]{64}$/);
    expect(reserve!.headers.authorization).toBe(`Bearer ${KEY}`);
    expect(reserve!.headers['x-popost-task']).toBeUndefined();
    const put = t.stub.requests.find((r) => r.method === 'PUT')!;
    expect(put.headers['content-type']).toBe('application/gzip');
    expect(put.headers.authorization).toBeUndefined();
    expect(t.stub.calls('POST', `/feedback/${FB_ID}/complete`)).toHaveLength(1);
  });

  it('sends the bytes again under the same operation key when the platform did not get them', async () => {
    const t = scene();
    serve(t.stub);
    let checks = 0;
    t.stub.set('POST', `/feedback/${FB_ID}/complete`, () =>
      ++checks === 1 ? err(400, 'INVALID_REQUEST', 'missing', { issues: [{ path: 'upload' }] }) : ok({ id: FB_ID, reference: '6F0C7A52', state: 'received', receivedAt: '2026-12-04T03:00:00.000Z' }),
    );
    const { code } = await cli(t.rt, 'feedback', '--message', 'x', '--confirm');
    expect(code).toBe(0);
    const reservations = t.stub.calls('POST', '/feedback');
    expect(reservations).toHaveLength(2);
    expect(reservations[1]!.json!.operationKey).toBe(reservations[0]!.json!.operationKey);
    expect(t.stub.requests.filter((r) => r.method === 'PUT')).toHaveLength(2);
  });

  it('sends nothing more for a report the platform already has', async () => {
    const t = scene();
    serve(t.stub, { state: 'received' });
    const { code, data } = await cli(t.rt, 'feedback', '--message', 'x', '--confirm');
    expect(code).toBe(0);
    expect(data).toMatchObject({ ok: true, id: FB_ID, reference: '6F0C7A52' });
    expect(t.stub.requests.map((r) => r.method)).toEqual(['POST']);
  });

  it('waits out a rate limit, and reports any other refusal with its code', async () => {
    const t = scene({ runtime: { sleep: async () => undefined } });
    serve(t.stub);
    let tries = 0;
    t.stub.set('POST', '/feedback', () =>
      ++tries === 1 ? err(429, 'RATE_LIMITED', 'slow down', { retryAfterSeconds: 2 }) : ok({ id: FB_ID, reference: '6F0C7A52', uploadUrl: `${ORIGIN}/storage/fb-x`, state: 'pending' }),
    );
    expect((await cli(t.rt, 'feedback', '--message', 'x', '--confirm')).code).toBe(0);
    t.stub.set('POST', '/feedback', err(403, 'FORBIDDEN', 'no'));
    const refused = await cli(t.rt, 'feedback', '--message', 'x', '--confirm');
    expect(refused.code).toBe(1);
    expect(refused.data).toMatchObject({ ok: false, code: 'FORBIDDEN' });
  });

  it('asks for an account connection without one, having sent nothing', async () => {
    const t = scene({ env: { POPOST_API_KEY: '' } });
    const { code, data, stdout } = await cli(t.rt, 'feedback', '--message', 'x', '--confirm');
    expect(code).toBe(2);
    expect(data).toMatchObject({ ok: false, code: 'NO_API_KEY' });
    expect(data.error).toContain('popost auth login');
    expect(t.stub.requests).toHaveLength(0);
    expect(stdout).not.toContain(KEY);
  });
});
