/** The paid export options of the local editor service: the entitlement state, its refresh, and the pages it opens in the system browser. */
import { describe, expect, it, vi } from 'vitest';
import { ENTITLEMENT_FRESH_MS, ENTITLEMENT_TTL_MS, ExportEntitlement, planOf } from '../src/cloud/entitlement';
import { cloudEditor, deviceEditor, settled, USER_CODE, type CloudEditor, type DeviceEditor } from './cloud-helpers';
import { bodyJson, get, post, ORIGIN } from './editor-helpers';
import { KEY, type Json } from './image-helpers';

const SITE = 'https://stub.popost.test';
const options = async (e: CloudEditor, query = ''): Promise<Json> => bodyJson(await get(e.rt, e.state, '/api/export-options', { query }));
const meCalls = (e: CloudEditor) => e.stub.calls('GET', '/me').length;
const user = { id: 'u1', name: 'Tester' };

/** A clock the test moves, and a system browser that records what it was asked to open. */
const desk = (opens = true) => {
  const state = { at: Date.parse('2026-12-02T10:00:00Z'), opened: [] as string[] };
  return { state, now: () => new Date(state.at), openExternal: vi.fn(async (url: string) => (state.opened.push(url), opens)) };
};

describe('the plan of GET /me', () => {
  it('follows the platform\'s own answer when it gives one, and otherwise any tier other than free is paid', () => {
    expect(planOf({ plan: { tier: 'free', premiumExport: false } })).toEqual({ tier: 'free', premium: false });
    expect(planOf({ plan: { tier: 'pro', premiumExport: true } })).toEqual({ tier: 'pro', premium: true });
    // the platform decides: a tier name this version has never heard of, and one it would have guessed wrong
    expect(planOf({ plan: { tier: 'team', premiumExport: true } })).toEqual({ tier: 'team', premium: true });
    expect(planOf({ plan: { tier: 'trial', premiumExport: false } })).toEqual({ tier: 'trial', premium: false });
    // a platform from before the field
    expect(planOf({ plan: { tier: 'free' } })).toEqual({ tier: 'free', premium: false });
    for (const tier of ['basic', 'standard', 'pro', 'max', 'team']) expect(planOf({ plan: { tier } })).toEqual({ tier, premium: true });
    expect(planOf({ tier: 'pro' })).toEqual({ tier: 'pro', premium: true });
    expect(planOf({ user: { tier: 'free' } })).toEqual({ tier: 'free', premium: false });
    expect(planOf({ user: { id: 'u1' } })).toBeNull();
    expect(planOf(null)).toBeNull();
  });
});

describe('GET /api/export-options', () => {
  it('no account: unknown, connectable, with the pricing page of the configured site in the editor\'s language', async () => {
    const d = desk();
    const e = await deviceEditor(d);
    expect(await options(e, 'lang=zh')).toEqual({ ok: true, state: 'unknown', connected: false, premium: false, verified: false, pricingUrl: `${SITE}/zh/pricing`, canOpenExternal: true, canConnect: true });
    expect((await options(e)).pricingUrl).toBe(`${SITE}/en/pricing`);
    // the language is one of two; nothing else of the request reaches the address
    expect((await options(e, 'lang=../../evil&pricingUrl=https://evil.test&site=evil.test')).pricingUrl).toBe(`${SITE}/en/pricing`);
    expect(e.stub.requests).toHaveLength(0);
  });

  it('a host that cannot open a browser says so; with cloud save off the account cannot be connected from the editor', async () => {
    const remote = await deviceEditor();
    expect(await options(remote)).toMatchObject({ canOpenExternal: false, canConnect: true });
    const off = await cloudEditor({ enabled: false, env: { POPOST_API_KEY: '' } });
    expect(await options(off)).toMatchObject({ state: 'unknown', connected: false, canConnect: false });
  });

  it('connected: free or paid by the platform\'s answer, keeping the fields older editors read', async () => {
    const e = await cloudEditor();
    e.stub.me = { user, plan: { tier: 'free', premiumExport: false } };
    expect(await options(e)).toEqual({ ok: true, state: 'free', connected: true, premium: false, verified: true, tier: 'free', pricingUrl: `${SITE}/en/pricing`, canOpenExternal: false, canConnect: false });
    const paid = await cloudEditor();
    paid.stub.me = { user, plan: { tier: 'pro', premiumExport: true } };
    expect(await options(paid)).toMatchObject({ state: 'paid', connected: true, premium: true, verified: true, tier: 'pro' });
    expect(JSON.stringify(await options(paid))).not.toContain(KEY);
  });

  it('the plan is kept for a few minutes; a fresh request reads it again, a few seconds apart at most', async () => {
    const d = desk();
    const e = await cloudEditor(d);
    e.stub.me = { user, plan: { tier: 'free', premiumExport: false } };
    expect((await options(e)).state).toBe('free');
    expect(meCalls(e)).toBe(1);
    e.stub.me = { user, plan: { tier: 'pro', premiumExport: true } };
    d.state.at += 60_000;
    expect((await options(e)).state).toBe('free'); // a plain request trusts the answer of a minute ago
    expect(meCalls(e)).toBe(1);
    expect((await options(e, 'fresh=1')).state).toBe('paid'); // the user just paid: the editor asks afresh
    expect(meCalls(e)).toBe(2);
    d.state.at += ENTITLEMENT_FRESH_MS - 1;
    await options(e, 'fresh=1');
    expect(meCalls(e)).toBe(2);
    d.state.at += ENTITLEMENT_TTL_MS;
    await options(e);
    expect(meCalls(e)).toBe(3);
  });

  it('several windows asking at once share one request', async () => {
    const e = await cloudEditor();
    e.stub.me = { user, plan: { tier: 'pro', premiumExport: true } };
    const all = await Promise.all([options(e, 'fresh=1'), options(e, 'fresh=1'), options(e)]);
    expect(all.map((a) => a.state)).toEqual(['paid', 'paid', 'paid']);
    expect(meCalls(e)).toBe(1);
  });

  it('connected but the platform cannot be reached: unknown, never "free"; a later failure keeps what was known', async () => {
    const d = desk();
    const e = await cloudEditor(d); // the stub has no /me yet: the read fails
    expect(await options(e)).toMatchObject({ state: 'unknown', connected: true, premium: false, verified: false, canConnect: false });
    e.stub.me = { user, plan: { tier: 'pro', premiumExport: true } };
    expect((await options(e, 'fresh=1')).state).toBe('paid');
    e.stub.me = undefined;
    d.state.at += ENTITLEMENT_TTL_MS + 1;
    expect((await options(e)).state).toBe('paid');
  });
});

describe('connecting from a paid option', () => {
  const poll = async (e: DeviceEditor) => {
    const before = e.site.polls;
    await settled(() => e.waiting() > 0, 'the wait before a poll');
    e.tick();
    await settled(() => e.site.polls > before, 'the poll');
  };

  it('start with open: the approval page opens in the system browser; approval resolves the entitlement by itself', async () => {
    const d = desk();
    const e = await deviceEditor(d);
    expect((await options(e)).state).toBe('unknown');
    const started = bodyJson(await post(e.rt, e.state, '/api/cloud/start', { lang: 'en', open: true }));
    const link = `${SITE}/workspace/device?code=${USER_CODE}`;
    expect(started).toMatchObject({ ok: true, connected: false, authorizeUrl: link, userCode: USER_CODE, opened: true });
    expect(d.state.opened).toEqual([link]);
    expect(await options(e)).toMatchObject({ state: 'unknown', connected: false });
    e.site.outcome = 'approved';
    await poll(e);
    await settled(async () => (await options(e)).connected === true, 'the connection');
    // as the platform answers for this account
    e.stub.me = { user, cloudSync: { enabled: true }, plan: { tier: 'free', premiumExport: false } };
    d.state.at += ENTITLEMENT_FRESH_MS;
    expect(await options(e, 'fresh=1')).toMatchObject({ state: 'free', connected: true, canConnect: false });
    e.stub.me = { user, cloudSync: { enabled: true }, plan: { tier: 'pro', premiumExport: true } };
    d.state.at += ENTITLEMENT_FRESH_MS;
    expect(await options(e, 'fresh=1')).toMatchObject({ state: 'paid', premium: true });
    e.state.cloud.dispose();
  });

  it('without open nothing is launched (the cloud button of a host that cannot open a browser), and a failed launch is reported', async () => {
    const d = desk(false);
    const e = await deviceEditor(d);
    const plain = bodyJson(await post(e.rt, e.state, '/api/cloud/start', { lang: 'en' }));
    expect(plain).not.toHaveProperty('opened');
    expect(d.state.opened).toEqual([]);
    expect(bodyJson(await post(e.rt, e.state, '/api/cloud/start', { lang: 'en', open: true }))).toMatchObject({ connected: false, opened: false });
    expect((await bodyJson(await get(e.rt, e.state, '/api/cloud/status'))).canOpenExternal).toBe(true);
    e.state.cloud.dispose();
  });
});

describe('POST /api/open-pricing', () => {
  it('opens the pricing page of the configured site in the system browser, in one of the two languages', async () => {
    const d = desk();
    const e = await cloudEditor(d);
    expect(bodyJson(await post(e.rt, e.state, '/api/open-pricing', { lang: 'zh' }))).toEqual({ ok: true, opened: true, url: `${SITE}/zh/pricing` });
    expect(bodyJson(await post(e.rt, e.state, '/api/open-pricing', {}))).toEqual({ ok: true, opened: true, url: `${SITE}/en/pricing` });
    expect(d.state.opened).toEqual([`${SITE}/zh/pricing`, `${SITE}/en/pricing`]);
  });

  it('never opens an address from the request', async () => {
    const d = desk();
    const e = await cloudEditor(d);
    const forged = { lang: 'https://evil.test', url: 'https://evil.test/pay', pricingUrl: 'https://evil.test', href: 'file:///etc/passwd', site: 'evil.test', baseUrl: 'https://evil.test/api/open/v1', path: '//evil.test' };
    expect(bodyJson(await post(e.rt, e.state, '/api/open-pricing', forged)).url).toBe(`${SITE}/en/pricing`);
    expect(d.state.opened).toEqual([`${SITE}/en/pricing`]);
  });

  it('is origin-checked like every write', async () => {
    const d = desk();
    const e = await cloudEditor(d);
    expect((await post(e.rt, e.state, '/api/open-pricing', { lang: 'en' }, { origin: 'https://evil.test' })).status).toBe(403);
    expect((await post(e.rt, e.state, '/api/open-pricing', { lang: 'en' }, {})).status).toBe(403);
    expect((await post(e.rt, e.state, '/api/open-pricing', { lang: 'en' }, { origin: ORIGIN, host: 'evil.test' })).status).toBe(403);
    expect(d.state.opened).toEqual([]);
  });

  it('a host that cannot open a browser, or a launch that fails, answers opened: false with the address to show', async () => {
    const none = await cloudEditor();
    expect(bodyJson(await post(none.rt, none.state, '/api/open-pricing', { lang: 'en' }))).toEqual({ ok: true, opened: false, url: `${SITE}/en/pricing` });
    const failing = await cloudEditor({ openExternal: async () => { throw new Error('no display'); } });
    expect(bodyJson(await post(failing.rt, failing.state, '/api/open-pricing', { lang: 'en' }))).toMatchObject({ opened: false });
  });
});

describe('ExportEntitlement', () => {
  it('a different account is never answered with the plan of the one before', async () => {
    const e = await cloudEditor();
    e.stub.me = { user, plan: { tier: 'pro', premiumExport: true } };
    let scope = 'a';
    const entitlement = new ExportEntitlement({ ...e.rt, refreshAccount: () => ({ env: e.rt.env, credentialScope: scope }) });
    expect((await entitlement.status('en')).state).toBe('paid');
    scope = 'b';
    e.stub.me = { user: { id: 'u2' }, plan: { tier: 'free', premiumExport: false } };
    expect((await entitlement.status('en')).state).toBe('free');
  });
});
