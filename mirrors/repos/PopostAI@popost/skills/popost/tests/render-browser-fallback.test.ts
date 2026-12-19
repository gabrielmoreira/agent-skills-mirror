import { beforeEach, describe, expect, it, vi } from 'vitest';
const mocks = vi.hoisted(() => ({ launch: vi.fn(), launchServer: vi.fn(), connect: vi.fn(), paths: new Set<string>() }));
vi.mock('node:fs', async importOriginal => ({ ...await importOriginal<typeof import('node:fs')>(), existsSync: (p: string) => mocks.paths.has(p), readdirSync: () => ['chromium-9999'] }));
vi.mock('node:os', async importOriginal => ({ ...await importOriginal<typeof import('node:os')>(), homedir: () => '/test-home' }));
vi.mock('playwright-core', () => ({ chromium: { launch: mocks.launch, launchServer: mocks.launchServer, connect: mocks.connect } }));
import { launchChromium } from '../src/render/browser';
const system = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const root = '/test-home/.cache/ms-playwright';
const cached = root + '/chromium-9999/chrome-headless-shell-linux64/chrome-headless-shell';
beforeEach(() => { vi.resetAllMocks(); mocks.paths.clear(); for (const p of [system, root, cached]) mocks.paths.add(p); });
describe('installed renderer recovery', () => {
  it('uses another installed browser after a broken system browser without changing the pipeline', async () => {
    const browser = { close: vi.fn() };
    mocks.launch.mockRejectedValueOnce(new Error('Library load denied')).mockResolvedValueOnce(browser);
    expect(await launchChromium({})).toBe(browser);
    expect(mocks.launch.mock.calls.map(c => c[0].executablePath)).toEqual([system, cached]);
  });
  it('preserves an explicit executable instead of silently choosing another', async () => {
    mocks.launch.mockRejectedValue(new Error('EPERM'));
    await expect(launchChromium({ POPOST_CHROME: system })).rejects.toThrow('launch/runtime restriction');
    expect(mocks.launch).toHaveBeenCalledTimes(1);
  });
  it('kills an owned frame browser when connecting fails before trying the next installed candidate', async () => {
    const first = { wsEndpoint: () => 'ws://first', kill: vi.fn().mockResolvedValue(undefined) };
    const second = { wsEndpoint: () => 'ws://second', close: vi.fn().mockResolvedValue(undefined), kill: vi.fn() };
    const browser = { close: vi.fn() };
    mocks.launchServer.mockResolvedValueOnce(first).mockResolvedValueOnce(second);
    mocks.connect.mockRejectedValueOnce(new Error('connect failed')).mockResolvedValueOnce(browser);
    expect(await launchChromium({}, 'frames')).toBe(browser);
    expect(first.kill).toHaveBeenCalledTimes(1);
    await browser.close();
    expect(second.close).toHaveBeenCalledTimes(1);
  });
});
