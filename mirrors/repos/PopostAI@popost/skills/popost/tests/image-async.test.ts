/**
 * `popost image run --no-wait`: the picture is sent to the platform's image task endpoint and the run returns while it
 * is being made (exit code 4, `pending`). A later `image run` or `image status` picks it up: the task is read, never
 * sent again; the picture is saved and the ledger settled. A task that fails is settled once (refunded, or held), a
 * server without the endpoint gets the synchronous call under the same key, and the ledger never says "ambiguous" for a
 * picture that is merely being made.
 */
import { describe, expect, it } from 'vitest';
import { Project } from '../src/core/project';
import { API, cli, err, newScene, type Json } from './image-helpers';

const JOBS = '/work/project/production/jobs';
const LEDGER = '/work/project/production/ledger.jsonl';
const PRICE = 12;

const setup = async (ids: readonly string[] = ['hero']) => {
  const files: Record<string, string> = {};
  for (const id of ids) files[`/work/${id}.txt`] = `picture ${id}`;
  const { rt, stub } = await newScene({ files });
  const project = await Project.create(rt, 'project', 'brief', 'original');
  project.manifest.provider = { channel: 'official', model: null };
  await project.saveManifest();
  const image = (...args: string[]) => cli(rt, 'image', ...args, '--dir', 'project');
  const job = async (id = 'hero') => JSON.parse(await rt.fs.readText(`${JOBS}/${id}.json`)) as Json;
  const ledger = async (): Promise<Json[]> => (await rt.fs.readText(LEDGER)).split('\n').filter(Boolean).map((line) => JSON.parse(line) as Json);
  const quote = async (id = 'hero'): Promise<string> => {
    const r = await image('quote', '--id', id);
    expect(r.code, JSON.stringify(r.data)).toBe(0);
    return r.data.quote.quoteId as string;
  };
  for (const id of ids) expect((await image('prepare', '--purpose', 'material', '--id', id, '--prompt-file', `/work/${id}.txt`, '--aspect', '3:4')).code).toBe(0);
  return { rt, stub, image, job, ledger, quote };
};

type T = Awaited<ReturnType<typeof setup>>;

const states = (rows: readonly Json[]): string[] => rows.map((row) => String(row.state));

/** Sends the job without waiting: exit code 4, the job and the ledger say it is being made. */
const sendWithoutWaiting = async (t: T, id = 'hero') => {
  const q = await t.quote(id);
  const r = await t.image('run', '--quote-id', q, '--confirm', '--no-wait');
  expect(r.code, JSON.stringify(r.data)).toBe(4);
  return { q, r };
};

describe('image run --no-wait', () => {
  it('returns while the picture is being made, and a later run picks it up without sending or charging again', async () => {
    const t = await setup();
    const { q, r } = await sendWithoutWaiting(t);
    expect(r.data).toMatchObject({ ok: true, quoteId: q, pending: { state: 'running', chargedCredits: PRICE, task: expect.stringMatching(/^[0-9a-f-]{36}$/) }, billing: { charged: true } });
    expect(r.data.next).toContain('image run --dir /work/project --id hero');
    expect(r.data.next).toContain('image status --dir /work/project --id hero');
    expect(t.stub.calls('POST', '/images/tasks')[0]!.json).toMatchObject({ prompt: 'picture hero', aspectRatio: '3:4', maxCredits: PRICE, idempotencyKey: expect.stringMatching(/^skill-/) });
    expect(t.stub.calls('POST', '/images/generations')).toEqual([]);
    expect(await t.job()).toMatchObject({ status: 'submitted', runAttempted: true, pending: { quoteId: q, task: r.data.pending.task } });
    expect(states(await t.ledger())).toEqual(['reserved', 'submitted']); // being made is never "ambiguous"
    expect(t.stub.balance).toBe(500 - PRICE);

    // The same job again: no --confirm needed, nothing is sent, the picture is saved and the ledger settled.
    const picked = await t.image('run', '--id', 'hero');
    expect(picked.code, JSON.stringify(picked.data)).toBe(0);
    expect(picked.data).toMatchObject({ ok: true, quoteId: q, pickedUp: true, materials: [{ mimeType: 'image/png' }] });
    expect(t.stub.calls('POST', '/images/tasks')).toHaveLength(1);
    expect(t.stub.calls('GET', `/images/tasks/${r.data.pending.task}`)).toHaveLength(1);
    const job = await t.job();
    expect(job).toMatchObject({ status: 'generated' });
    expect(job.pending).toBeUndefined();
    expect(await t.rt.fs.readFile(job.result[0].localPath)).toEqual(t.stub.files.get('gen-1.png'));
    expect(states(await t.ledger())).toEqual(['reserved', 'submitted', 'consumed']);
    expect(t.stub.balance).toBe(500 - PRICE);

    // Generated: a run again sends nothing.
    expect((await t.image('run', '--id', 'hero', '--quote-id', q, '--confirm')).code).toBe(2);
    expect(t.stub.calls('POST', '/images/tasks')).toHaveLength(1);
  });

  it('image status looks once: still being made (exit 4), then done', async () => {
    const t = await setup();
    t.stub.taskReadyAfter = 2;
    const { q } = await sendWithoutWaiting(t);
    const first = await t.image('status', '--id', 'hero');
    expect(first.code, JSON.stringify(first.data)).toBe(4);
    expect(first.data).toMatchObject({ pending: { state: 'running' }, job: { status: 'submitted' }, jobFile: `${JOBS}/hero.json` });
    const second = await t.image('status', '--id', 'hero');
    expect(second.code, JSON.stringify(second.data)).toBe(0);
    expect(second.data).toMatchObject({ quoteId: q, pickedUp: true, job: { status: 'generated' } });
    expect(states(await t.ledger())).toEqual(['reserved', 'submitted', 'consumed']);
    expect(t.stub.calls('POST', '/images/tasks')).toHaveLength(1);
    // A job that is not being made: status only prints it, and reads nothing from the platform.
    const before = t.stub.requests.length;
    expect((await t.image('status', '--id', 'hero')).code).toBe(0);
    expect(t.stub.requests.length).toBe(before);
  });

  it('a run without --no-wait waits for a picture that is being made', async () => {
    const t = await setup();
    t.stub.taskReadyAfter = 3;
    await sendWithoutWaiting(t);
    const waited: number[] = [];
    const r = await cli({ ...t.rt, sleep: async (ms: number) => void waited.push(ms) }, 'image', 'run', '--id', 'hero', '--dir', 'project');
    expect(r.code, JSON.stringify(r.data)).toBe(0);
    expect(waited).toEqual([5000, 5000]);
    expect((await t.job()).status).toBe('generated');
  });

  it('never sends a job that is being made again: a quote is refused, a run of the same quote picks it up, also after a cut-off run', async () => {
    const t = await setup();
    t.stub.taskReadyAfter = 2;
    const { q } = await sendWithoutWaiting(t);
    const again = await t.image('quote', '--id', 'hero');
    expect(again.code).toBe(2);
    expect(again.data.error).toContain("job 'hero' is being made on popost.ai");
    const prepared = await t.image('prepare', '--purpose', 'material', '--id', 'hero', '--prompt-file', '/work/hero.txt');
    expect(prepared.data.error).toContain('never replaced or sent twice');
    // The run was cut off before the job was saved: the ledger still says the quote is being made.
    const job = await t.job();
    delete job.pending;
    await t.rt.fs.writeFile(`${JOBS}/hero.json`, JSON.stringify({ ...job, status: 'quoted' }));
    const r = await t.image('run', '--quote-id', q, '--confirm', '--no-wait');
    expect(r.code, JSON.stringify(r.data)).toBe(4);
    expect(await t.job()).toMatchObject({ status: 'submitted', pending: { quoteId: q } });
    expect((await t.image('run', '--quote-id', q, '--confirm')).code).toBe(0);
    expect(t.stub.calls('POST', '/images/tasks')).toHaveLength(1);
    expect(t.stub.balance).toBe(500 - PRICE);
  });

  it('keeps a picture whose status cannot be read now as being made', async () => {
    const t = await setup();
    const { r } = await sendWithoutWaiting(t);
    t.stub.set('GET', `/images/tasks/${r.data.pending.task}`, err(503, 'SERVICE_UNAVAILABLE'));
    const look = await t.image('status', '--id', 'hero');
    expect(look.code, JSON.stringify(look.data)).toBe(4);
    expect(look.data.note).toContain('could not be read now');
    expect(states(await t.ledger())).toEqual(['reserved', 'submitted']);
    t.stub.clear('GET', `/images/tasks/${r.data.pending.task}`);
    expect((await t.image('status', '--id', 'hero')).code).toBe(0);
  });
});

describe('a picture task that fails', () => {
  it('is settled as refunded and reported once; the job opens again and a new quote runs under a new key', async () => {
    const t = await setup();
    t.stub.taskFailWith = { code: 'CONTENT_REJECTED', message: 'flagged' };
    const { q } = await sendWithoutWaiting(t);
    const told = await t.image('run', '--id', 'hero');
    expect(told.code).toBe(1);
    expect(told.data).toMatchObject({ ok: false, charged: false, chargedCredits: 0, failure: { code: 'CONTENT_REJECTED' } });
    expect(told.data.error).toContain('could not be made');
    expect(told.data.error).toContain('[CONTENT_REJECTED]');
    expect(told.data.error).toContain('refunded');
    const rows = await t.ledger();
    expect(states(rows)).toEqual(['reserved', 'submitted', 'refunded']);
    expect(rows[2]!.meta).toMatchObject({ charged: false, chargedCredits: 0 });
    expect(t.stub.balance).toBe(500);
    const job = await t.job();
    expect(job).toMatchObject({ status: 'quoted', quoteId: q });
    expect([job.pending, job.runAttempted, job.attemptedQuoteId]).toEqual([undefined, undefined, undefined]);
    // Told once: the spent quote is now refused like any refused run, not reported again.
    const spent = await t.image('run', '--quote-id', q, '--confirm');
    expect(spent.data.error).toContain('was already submitted and refused without a charge');
    t.stub.taskFailWith = null;
    const q2 = await t.quote();
    const made = await t.image('run', '--quote-id', q2, '--confirm', '--no-wait');
    expect(made.code).toBe(4);
    const keys = t.stub.calls('POST', '/images/tasks').map((c) => c.json!.idempotencyKey);
    expect(keys).toHaveLength(2);
    expect(keys[1]).not.toBe(keys[0]);
  });

  it('whose credits the platform still holds closes the job until the account has been checked', async () => {
    const t = await setup();
    t.stub.taskFailWith = { code: 'UPSTREAM_ERROR', message: 'upstream down', held: true };
    const { q } = await sendWithoutWaiting(t);
    const told = await t.image('status', '--id', 'hero');
    expect(told.code).toBe(1);
    expect(told.data).toMatchObject({ charged: true, chargedCredits: PRICE });
    expect(told.data.error).toContain('has not refunded its 12 credits yet');
    expect(states(await t.ledger())).toEqual(['reserved', 'submitted', 'failed']);
    expect(await t.job()).toMatchObject({ status: 'quoted', runAttempted: true, attemptedQuoteId: q });
    const q2 = await t.quote();
    const refused = await t.image('run', '--quote-id', q2, '--confirm');
    expect(refused.code).toBe(2);
    expect(refused.data.error).toContain('submission already attempted');
    expect(t.stub.calls('POST', '/images/tasks')).toHaveLength(1);
  });
});

describe('image run --no-wait on a server without the task endpoint', () => {
  it('makes the picture with the synchronous call under the same key, says so once, and charges once', async () => {
    const t = await setup();
    t.stub.imageTasksOn = false;
    const q = await t.quote();
    const r = await t.image('run', '--quote-id', q, '--confirm', '--no-wait');
    expect(r.code, JSON.stringify(r.data)).toBe(0);
    expect(r.stderr.trim().split('\n')).toHaveLength(1);
    expect(r.stderr).toContain('no image task endpoint');
    const [task] = t.stub.calls('POST', '/images/tasks');
    const [generation] = t.stub.calls('POST', '/images/generations');
    expect(generation!.json).toEqual(task!.json);
    expect(generation!.json!.idempotencyKey).toMatch(/^skill-/);
    expect(states(await t.ledger())).toEqual(['reserved', 'consumed']);
    expect((await t.job()).status).toBe('generated');
    expect(t.stub.balance).toBe(500 - PRICE);
  });

  it('falls back on an envelope NOT_FOUND too, but never after an unknown outcome or a refusal', async () => {
    const t = await setup(['a', 'b', 'c']);
    t.stub.set('POST', '/images/tasks', err(404, 'NOT_FOUND', 'no route'));
    expect((await t.image('run', '--quote-id', await t.quote('a'), '--confirm', '--no-wait')).code).toBe(0);
    expect(t.stub.calls('POST', '/images/generations')).toHaveLength(1);
    t.stub.set('POST', '/images/tasks', [502, '<html>bad gateway</html>']);
    const unknown = await t.image('run', '--quote-id', await t.quote('b'), '--confirm', '--no-wait');
    expect(unknown.code).toBe(1);
    expect(unknown.data.error).toContain('ambiguous');
    t.stub.set('POST', '/images/tasks', err(402, 'INSUFFICIENT_CREDITS', 'no', { required: PRICE, balance: 0 }));
    const poor = await t.image('run', '--quote-id', await t.quote('c'), '--confirm', '--no-wait');
    expect(poor.code).toBe(1);
    expect(t.stub.calls('POST', '/images/generations')).toHaveLength(1);
    expect(t.stub.calls(`POST`, '/images/tasks')).toHaveLength(3);
    expect(API).toBe('/api/open/v1');
  });
});

describe('image run of several jobs with --no-wait', () => {
  it('sends them all and returns (exit 4, pending), and the same batch picks them all up', async () => {
    const t = await setup(['a', 'b']);
    const quoted = await t.image('quote', '--all');
    expect(quoted.code, JSON.stringify(quoted.data)).toBe(0);
    const sent = await t.image('run', '--all-quoted', '--confirm', '--no-wait');
    expect(sent.code, JSON.stringify(sent.data)).toBe(4);
    expect(sent.data).toMatchObject({ ok: true, total: 2, succeeded: 0, failed: 0, pending: 2 });
    expect(sent.data.jobs.map((j: Json) => [j.id, j.outcome])).toEqual([['a', 'pending'], ['b', 'pending']]);
    expect(sent.data.next).toContain('image run --dir project --quote-id');
    expect(sent.data.jobs[0].next).toBeUndefined();
    const picked = await t.image('run', '--all-quoted', '--confirm');
    expect(picked.code, JSON.stringify(picked.data)).toBe(0);
    expect(picked.data).toMatchObject({ ok: true, total: 2, succeeded: 2 });
    expect((await t.job('a')).status).toBe('generated');
    expect((await t.job('b')).status).toBe('generated');
    expect(t.stub.calls('POST', '/images/tasks')).toHaveLength(2);
    expect(t.stub.balance).toBe(500 - 2 * PRICE);
  });
});

describe('provider cli generate --no-wait', () => {
  it('records the generation as submitted, answers pending with exit 4, and the same generate picks it up', async () => {
    const t = await setup();
    const q = await t.quote();
    const args = ['provider', 'cli', 'generate', '--quote-id', q, '--confirm', '--out-dir', '/work/out', '--quote-dir', '/work/project/production/quotes', '--ledger', LEDGER];
    const first = await cli(t.rt, ...args, '--no-wait');
    expect(first.code, JSON.stringify(first.data)).toBe(4);
    expect(first.data.pending).toMatchObject({ state: 'running', chargedCredits: PRICE });
    const again = await cli(t.rt, ...args);
    expect(again.code, JSON.stringify(again.data)).toBe(0);
    expect(again.data).toMatchObject({ pickedUp: true, billing: { totalAmount: String(PRICE) } });
    expect(states(await t.ledger())).toEqual(['reserved', 'submitted', 'consumed']);
    expect((await cli(t.rt, ...args)).code).toBe(1);
    expect(t.stub.calls('POST', '/images/tasks')).toHaveLength(1);
  });
});
