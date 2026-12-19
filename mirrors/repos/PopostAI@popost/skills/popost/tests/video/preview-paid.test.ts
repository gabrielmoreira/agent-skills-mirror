/**
 * The paid export options of the Studio (4K), in a window as narrow as an agent's side panel: not connected -> connect
 * the account -> free plan -> the pricing page in the system browser -> paid, and 4K selects itself without a reload.
 * The platform and the system browser are fakes: what the service was asked to open is recorded.
 */
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { chromium, type Browser, type Page } from 'playwright-core';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { serverProcesses } from './make-fixtures';
import { deviceLocation } from '../../src/device-login';
import { createDiskRuntime } from '../../src/testing/disk';
import type { Runtime } from '../../src/runtime';
import type { Project } from '../../src/video/types';
import { startPreview, type PreviewServer } from '../../src/video/preview/index';
import { findChromium } from '../../src/render/browser';

const SITE = 'https://stub.popost.test';
const TOKEN = 'pat_device_' + 'a'.repeat(43);
const site = { outcome: 'pending' as 'pending' | 'approved', plan: { tier: 'free', premiumExport: false }, meCalls: 0, opened: [] as string[] };
const data = (value: unknown): Response => Response.json({ success: true, data: value });

const base = await createDiskRuntime({
  processes: serverProcesses,
  env: { POPOST_BASE_URL: SITE + '/api/open/v1' },
  fetchHandler: async (request) => {
    const route = new URL(request.url).pathname;
    if (route === '/api/device/start') return data({ userCode: 'BBBB-2222', deviceCode: 'device-id', expiresIn: 600, interval: 1 });
    if (route === '/api/device/poll') return data({ status: site.outcome });
    if (route === '/api/device/access') return site.outcome === 'approved' ? data({ accessToken: TOKEN, expiresIn: 900 }) : Response.json({ success: false }, { status: 401 });
    if (route === '/api/open/v1/me') {
      site.meCalls += 1;
      return data({ user: { id: 'u1' }, credits: { balance: 0 }, plan: site.plan, cloudSync: { enabled: true } });
    }
    if (route === '/api/open/v1/projects/sync') return data({ deckId: 'deck-1', version: 1, webUrl: SITE + '/en/workspace/projects/deck-1', assetsUrl: SITE + '/en/assets' });
    return Response.json({ success: false, error: { code: 'NOT_FOUND', message: 'not found' } }, { status: 404 });
  },
});
afterAll(async () => { await base.cleanup(); });
const chrome = findChromium(process.env) ?? undefined;

/** A desktop: a home for the connection, a system browser that records, and the saved grant as the account from then on. */
const desktop = (home = 'home'): Runtime => {
  const homeDir = path.join(base.dir, home);
  const grantFile = deviceLocation({ ...base, homeDir })!;
  let granted = false;
  const fs = { ...base.fs, rename: async (from: string, to: string) => { await base.fs.rename(from, to); if (to === grantFile) granted = true; } };
  return {
    ...base, fs, homeDir, deviceName: 'test-machine',
    openExternal: async (url: string) => { site.opened.push(url); return true; },
    refreshAccount: () => ({ env: base.env, credentialScope: granted ? 'device' : 'none', ...(granted ? { deviceAccess: async () => TOKEN } : {}) }),
  };
};

const project = (): Project => ({
  version: 1,
  canvas: { width: 180, height: 320, fps: 30 },
  materials: [],
  segments: [{ id: 'a', frames: 20, base: { color: '#e01010' } }],
  tracks: [],
});

describe('Studio export-options and open-pricing routes', () => {
  let dir = '';
  let preview: PreviewServer | undefined;
  beforeAll(async () => {
    dir = await mkdtemp(path.join(tmpdir(), 'preview-paid-routes-'));
    await writeFile(path.join(dir, 'video.json'), JSON.stringify(project(), null, 2));
    preview = await startPreview({ ...base, openExternal: async (url: string) => { site.opened.push(url); return true; } }, { projectDir: dir, edit: true });
  }, 60_000);
  afterAll(async () => { await preview?.close(); await rm(dir, { recursive: true, force: true }); });
  const url = (route: string): string => (preview as PreviewServer).url + route;

  it('no account: unknown, with the pricing page of the configured site in the asked language', async () => {
    expect(await (await fetch(url('api/export-options?lang=zh'))).json()).toEqual({ ok: true, state: 'unknown', connected: false, premium: false, verified: false, pricingUrl: SITE + '/zh/pricing', canOpenExternal: true, canConnect: true });
    expect((await (await fetch(url('api/export-options?lang=../x'))).json() as { pricingUrl: string }).pricingUrl).toBe(SITE + '/en/pricing');
  });

  it('open-pricing opens only this site\'s pricing page, and refuses another origin', async () => {
    site.opened.length = 0;
    const post = (body: unknown, headers: Record<string, string> = {}): Promise<Response> => fetch(url('api/open-pricing'), { method: 'POST', headers: { 'content-type': 'application/json', ...headers }, body: JSON.stringify(body) });
    expect(await (await post({ lang: 'zh', url: 'https://evil.test', pricingUrl: 'https://evil.test' })).json()).toEqual({ ok: true, opened: true, url: SITE + '/zh/pricing' });
    expect((await post({ lang: 'en' }, { origin: 'https://evil.test' })).status).toBe(403);
    expect(site.opened).toEqual([SITE + '/zh/pricing']);
  });
});

describe.skipIf(!chrome)('Studio paid export option in a narrow window (Chrome)', () => {
  let dir = '';
  let preview: PreviewServer | undefined;
  let browser: Browser | undefined;
  const errors: string[] = [];

  beforeAll(async () => {
    dir = await mkdtemp(path.join(tmpdir(), 'preview-paid-'));
    await writeFile(path.join(dir, 'video.json'), JSON.stringify(project(), null, 2));
    preview = await startPreview(desktop(), { projectDir: dir, edit: true });
    browser = await chromium.launch({ executablePath: chrome, headless: true });
  }, 60_000);
  afterAll(async () => { await browser?.close(); await preview?.close(); await rm(dir, { recursive: true, force: true }); });

  it('not connected -> connect -> free -> pricing -> paid: 4K selects itself and the other settings stay', async () => {
    site.opened.length = 0;
    const context = await (browser as Browser).newContext({ viewport: { width: 420, height: 760 }, locale: 'en-US' });
    const page: Page = await context.newPage();
    page.on('pageerror', (e) => errors.push(e.message));
    const popups: string[] = [];
    context.on('page', (p) => popups.push(p.url()));
    await page.goto((preview as PreviewServer).url);
    await page.waitForSelector('body.editing[data-ready="1"]', { timeout: 20_000 });
    await page.click('#studio-export-open');
    const dialog = page.locator('#studio-export');
    const option = (name: string): ReturnType<Page['locator']> => dialog.locator('.studio-segments button', { hasText: name });
    await dialog.locator('select[aria-label="Frame rate"]').selectOption('24');
    await expect.poll(() => option('4K').locator('.export-lock').count()).toBe(1);
    expect(await dialog.locator('.export-lock').count()).toBe(1); // 4K is the one paid option of the dialog

    await option('4K').click();
    await expect.poll(() => dialog.locator('.studio-paid-info').textContent()).toContain('Connect your popost.ai account to use paid options.');
    expect(await option('1080p').getAttribute('aria-pressed')).toBe('true'); // locked: not selected
    expect(await dialog.getByRole('button', { name: 'Export', exact: true }).isEnabled()).toBe(true);

    await dialog.getByRole('button', { name: 'Connect account' }).click();
    await expect.poll(() => dialog.locator('.studio-paid-info code').textContent()).toBe('BBBB-2222');
    expect(site.opened).toEqual([SITE + '/workspace/device?code=BBBB-2222']);
    expect(await dialog.locator('.studio-paid-info').textContent()).toContain('Approve the connection in your browser.');

    site.outcome = 'approved';
    await expect.poll(() => dialog.locator('.studio-paid-info').textContent(), { timeout: 20_000 }).toContain('4K is a paid feature.');
    expect(await option('1080p').getAttribute('aria-pressed')).toBe('true');

    await dialog.getByRole('button', { name: 'See plans' }).click();
    await expect.poll(() => dialog.locator('.studio-paid-info').textContent()).toContain('Plans opened in your browser.');
    expect(site.opened.at(-1)).toBe(SITE + '/en/pricing');
    expect(await dialog.locator('.studio-paid-info a').count()).toBe(0);

    // the user pays; the editor notices by its poll or when its window gets the focus back
    site.plan = { tier: 'pro', premiumExport: true };
    await page.evaluate(() => window.dispatchEvent(new Event('focus')));
    await expect.poll(() => option('4K').getAttribute('aria-pressed'), { timeout: 20_000 }).toBe('true');
    expect(await dialog.locator('.export-lock').count()).toBe(0);
    expect(await dialog.locator('.studio-paid-info').isVisible()).toBe(false);
    expect(await dialog.locator('select[aria-label="Frame rate"]').inputValue()).toBe('24');
    expect(await dialog.getByRole('button', { name: 'Export', exact: true }).isEnabled()).toBe(true);
    // nothing was opened in the editor's own window, and nothing of the dialog is wider than it
    expect(popups).toEqual([]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(420);
    expect(errors).toEqual([]);
    await context.close();
  }, 90_000);

  it('the cloud control connects the same way: the approval page opens in the system browser, not in a window of the Studio', async () => {
    site.outcome = 'pending';
    site.opened.length = 0;
    const other = await startPreview(desktop('home-cloud'), { projectDir: dir, edit: true });
    const context = await (browser as Browser).newContext({ viewport: { width: 1280, height: 720 }, locale: 'en-US' });
    try {
      const page: Page = await context.newPage();
      const popups: string[] = [];
      context.on('page', (p) => popups.push(p.url()));
      await page.goto(other.url);
      await page.waitForSelector('body.editing[data-ready="1"]', { timeout: 20_000 });
      await page.click('#studio-cloud-save');
      await expect.poll(() => page.locator('#studio-cloud code').textContent()).toBe('BBBB-2222');
      expect(site.opened).toEqual([SITE + '/workspace/device?code=BBBB-2222']);
      expect(popups).toEqual([]);
      expect(await page.locator('#studio-cloud input').count()).toBe(0); // the browser opened: no link field is needed
    } finally {
      await context.close();
      await other.close();
    }
  }, 60_000);
});
