import { describe, expect, it } from 'vitest';
import { PAID_CONNECT_POLL_MS, PAID_FOCUS_POLL_MS, PAID_POLL_LIMIT_MS, PAID_POLL_MS, PaidGate } from '../src/cloud/paid-gate';
import type { PaidAccess, PaidGateApi } from '../src/cloud/paid-gate';

const PRICING = 'https://popost.ai/en/pricing';
const LINK = 'https://popost.ai/workspace/device?code=BBBB-2222';
const access = (state: PaidAccess['state'], more: Partial<PaidAccess> = {}): PaidAccess => ({ state, connected: state !== 'unknown', pricingUrl: PRICING, canOpenExternal: true, canConnect: state === 'unknown', ...more });

/** A local editor's service as the tests steer it, with timers the test fires by hand. */
const scene = (first: PaidAccess, local = true) => {
  const world = {
    access: first,
    accessFails: false,
    reads: [] as boolean[],
    connects: 0,
    connectFails: '' as string,
    connectOpened: true,
    connection: { waiting: false } as { waiting: boolean; connect?: { authorizeUrl: string; userCode: string }; error?: string },
    opens: 0,
    pricingOpened: true,
    now: 0,
    timers: [] as { run: () => void; ms: number }[],
    unlocked: [] as string[],
    applied: [] as string[],
  };
  const api: PaidGateApi = {
    access: async (fresh) => {
      world.reads.push(fresh);
      if (world.accessFails) throw new Error('offline');
      return world.access;
    },
    ...(local
      ? {
          connect: async () => {
            world.connects += 1;
            if (world.connectFails) throw Object.assign(new Error('refused'), { code: world.connectFails });
            world.connection = { waiting: true, connect: { authorizeUrl: LINK, userCode: 'BBBB-2222' } };
            return { connected: false as const, authorizeUrl: LINK, userCode: 'BBBB-2222', opened: world.connectOpened };
          },
          connection: async () => world.connection,
          openPricing: async () => {
            world.opens += 1;
            return { opened: world.pricingOpened, url: PRICING };
          },
        }
      : {}),
  };
  const gate = new PaidGate<string>(api, {
    onUnlock: (id) => world.unlocked.push(id),
    setTimer: (run, ms) => {
      const timer = { run, ms };
      world.timers = [timer];
      return timer;
    },
    clearTimer: (timer) => {
      world.timers = world.timers.filter((item) => item !== timer);
    },
    now: () => world.now,
  });
  const settle = async () => {
    for (let i = 0; i < 20; i++) await Promise.resolve();
  };
  /** Fire the pending timer (one poll) and let its reads finish. */
  const tick = async () => {
    const timer = world.timers.shift();
    if (!timer) throw new Error('no poll is scheduled');
    world.now += timer.ms;
    timer.run();
    await settle();
  };
  const click = (id: string) => gate.request(id, () => world.applied.push(id));
  return { world, gate, settle, tick, click };
};

describe('PaidGate', () => {
  it('paid: the option is applied at once, with no prompt and no poll', async () => {
    const { world, gate, click } = scene(access('paid'));
    await gate.load();
    expect(gate.locked()).toBe(false);
    expect(click('2x')).toBe(true);
    expect(world.applied).toEqual(['2x']);
    expect(gate.snapshot().prompt).toBeNull();
    expect(world.timers).toHaveLength(0);
    expect(world.unlocked).toEqual([]);
  });

  it('locked until the access is known; a click before that shows "checking" and resolves by itself', async () => {
    const { world, gate, click, settle } = scene(access('paid'));
    expect(gate.locked()).toBe(true);
    expect(click('pdf')).toBe(false);
    expect(gate.snapshot().prompt).toEqual({ kind: 'checking', id: 'pdf' });
    await settle();
    expect(world.applied).toEqual(['pdf']);
    expect(world.unlocked).toEqual(['pdf']);
    expect(gate.snapshot().prompt).toBeNull();
  });

  it('free: the prompt asks the local service to open the pricing page, and says when it did', async () => {
    const { world, gate, click, settle } = scene(access('free'));
    await gate.load();
    expect(click('2x')).toBe(false);
    expect(world.applied).toEqual([]);
    expect(gate.snapshot().prompt).toEqual({ kind: 'pricing', id: '2x', url: PRICING, via: 'service', busy: false });
    await gate.openPricing();
    expect(world.opens).toBe(1);
    expect(gate.snapshot().prompt).toMatchObject({ kind: 'pricing', via: 'service', opened: true });
    await settle();
  });

  it('free, and no browser could be opened: the address is shown instead', async () => {
    const remote = scene(access('free', { canOpenExternal: false }));
    await remote.gate.load();
    remote.click('2x');
    expect(remote.gate.snapshot().prompt).toMatchObject({ kind: 'pricing', via: 'link', url: PRICING });
    const failed = scene(access('free'));
    failed.world.pricingOpened = false;
    await failed.gate.load();
    failed.click('2x');
    await failed.gate.openPricing();
    expect(failed.gate.snapshot().prompt).toMatchObject({ kind: 'pricing', via: 'service', opened: false });
  });

  it('free -> paid without a reload: the poll notices, selects what was clicked and stops', async () => {
    const { world, gate, click, tick, settle } = scene(access('free'));
    await gate.load();
    click('4x');
    await settle();
    expect(world.timers[0]?.ms).toBe(PAID_POLL_MS);
    await tick();
    expect(world.applied).toEqual([]);
    expect(world.reads.at(-1)).toBe(true); // a poll asks the platform again
    world.access = access('paid');
    await tick();
    expect(world.applied).toEqual(['4x']);
    expect(world.unlocked).toEqual(['4x']);
    expect(gate.locked()).toBe(false);
    expect(gate.snapshot().prompt).toBeNull();
    expect(world.timers).toHaveLength(0);
  });

  it('the window getting the focus back reads the access at once', async () => {
    const { world, gate, click, settle } = scene(access('free'));
    await gate.load();
    click('svg');
    await settle();
    // still free when the window comes back (the payment may not have landed yet): one more look soon
    await gate.recheck();
    expect(world.reads.at(-1)).toBe(true);
    expect(world.timers[0]?.ms).toBe(PAID_FOCUS_POLL_MS);
    world.access = access('paid');
    await gate.recheck();
    expect(world.applied).toEqual(['svg']);
    // nothing is remembered and the account is paid: the focus asks nothing more
    const reads = world.reads.length;
    await gate.recheck();
    expect(world.reads).toHaveLength(reads);
  });

  it('only the option clicked last is remembered; choosing a free one forgets it', async () => {
    const { world, gate, click, settle } = scene(access('free'));
    await gate.load();
    click('2x');
    click('3x');
    expect(gate.snapshot().prompt).toMatchObject({ id: '3x' });
    gate.dismiss();
    expect(gate.snapshot().prompt).toBeNull();
    expect(world.timers).toHaveLength(0);
    world.access = access('paid');
    await gate.recheck();
    await settle();
    expect(world.applied).toEqual([]);
  });

  it('not connected: connect -> the code and link -> approved on a free plan -> the pricing prompt', async () => {
    const { world, gate, click, tick, settle } = scene(access('unknown'));
    await gate.load();
    click('2x');
    await settle();
    expect(gate.snapshot().prompt).toEqual({ kind: 'connect', id: '2x', canConnect: true, busy: false, pricingUrl: PRICING });
    await gate.connect();
    expect(world.connects).toBe(1);
    expect(gate.snapshot().prompt).toEqual({ kind: 'waiting', id: '2x', authorizeUrl: LINK, userCode: 'BBBB-2222', opened: true });
    expect(world.timers[0]?.ms).toBe(PAID_CONNECT_POLL_MS);
    await tick();
    expect(gate.snapshot().prompt).toMatchObject({ kind: 'waiting' });
    // approved: the service is connected, on the free plan
    world.connection = { waiting: false };
    world.access = access('free');
    await tick();
    expect(gate.snapshot().prompt).toMatchObject({ kind: 'pricing', id: '2x', via: 'service' });
    expect(world.applied).toEqual([]);
    expect(world.timers[0]?.ms).toBe(PAID_POLL_MS);
  });

  it('not connected: approved on a paid plan selects the option straight away', async () => {
    const { world, gate, click, tick, settle } = scene(access('unknown'));
    await gate.load();
    click('pdf');
    await settle();
    await gate.connect();
    world.connection = { waiting: false };
    world.access = access('paid');
    await tick();
    expect(world.applied).toEqual(['pdf']);
    expect(gate.snapshot().prompt).toBeNull();
  });

  it('a connection that was declined or expired goes back to "connect" with the reason', async () => {
    const { world, gate, click, tick, settle } = scene(access('unknown'));
    await gate.load();
    click('2x');
    await settle();
    await gate.connect();
    world.connection = { waiting: false, error: 'CONNECT_DENIED' };
    await tick();
    expect(gate.snapshot().prompt).toMatchObject({ kind: 'connect', error: 'CONNECT_DENIED', canConnect: true });
  });

  it('a connection started by the cloud button is picked up: the same code, with its address shown', async () => {
    const { world, gate, click, settle } = scene(access('unknown'));
    world.connection = { waiting: true, connect: { authorizeUrl: LINK, userCode: 'BBBB-2222' } };
    await gate.load();
    click('2x');
    await settle();
    expect(gate.snapshot().prompt).toEqual({ kind: 'waiting', id: '2x', authorizeUrl: LINK, userCode: 'BBBB-2222', opened: false });
    expect(world.connects).toBe(0);
  });

  it('a refused connection shows its code; an account that cannot be connected here offers the pricing address', async () => {
    const refused = scene(access('unknown'));
    refused.world.connectFails = 'CONNECT_UNAVAILABLE';
    await refused.gate.load();
    refused.click('2x');
    await refused.settle();
    await refused.gate.connect();
    expect(refused.gate.snapshot().prompt).toMatchObject({ kind: 'connect', error: 'CONNECT_UNAVAILABLE' });
    const off = scene(access('unknown', { canConnect: false }));
    await off.gate.load();
    off.click('2x');
    await off.settle();
    expect(off.gate.snapshot().prompt).toMatchObject({ kind: 'connect', canConnect: false, pricingUrl: PRICING });
  });

  it('connected but the plan could not be read: retry', async () => {
    const { world, gate, click, settle } = scene(access('unknown', { connected: true, canConnect: false }));
    await gate.load();
    click('2x');
    await settle();
    expect(gate.snapshot().prompt).toEqual({ kind: 'retry', id: '2x', busy: false });
    world.access = access('paid');
    await gate.recheck();
    expect(world.applied).toEqual(['2x']);
  });

  it('a failed read keeps the last answer', async () => {
    const { world, gate, click, tick, settle } = scene(access('free'));
    await gate.load();
    click('2x');
    await settle();
    world.accessFails = true;
    await tick();
    expect(gate.snapshot().prompt).toMatchObject({ kind: 'pricing' });
    expect(world.timers).toHaveLength(1);
  });

  it('hosted: a plain link in a new tab, and the same unlock when the host says paid', async () => {
    const { world, gate, click, tick, settle } = scene(access('free', { canOpenExternal: false, pricingUrl: '/en/pricing' }), false);
    await gate.load();
    click('2x');
    await settle();
    expect(gate.snapshot().prompt).toEqual({ kind: 'pricing', id: '2x', url: '/en/pricing', via: 'tab', busy: false });
    world.access = access('paid');
    await tick();
    expect(world.applied).toEqual(['2x']);
  });

  it('the poll stops some time after the last action; listeners hear only changes', async () => {
    const { world, gate, click, tick, settle } = scene(access('free'));
    await gate.load();
    let heard = 0;
    gate.subscribe(() => void (heard += 1));
    click('2x');
    await settle();
    expect(heard).toBe(1);
    await tick();
    await tick();
    expect(heard).toBe(1);
    world.now += PAID_POLL_LIMIT_MS;
    await tick();
    expect(world.timers).toHaveLength(0);
    // still remembered: the focus coming back finds the paid plan
    world.access = access('paid');
    await gate.recheck();
    expect(world.applied).toEqual(['2x']);
  });
});
