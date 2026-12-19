/**
 * The Studio in a narrow window (an agent's side panel): the side panel is a drawer that a rail button opens over the
 * stage, the properties are one below 640 px, and the app never grows wider than the window.
 */
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { chromium, type Browser, type Page } from 'playwright-core';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { serverProcesses } from './make-fixtures';
import { createDiskRuntime } from '../../src/testing/disk';
import type { Project } from '../../src/video/types';
import { startPreview, type PreviewServer } from '../../src/video/preview/index';
import { findChromium } from '../../src/render/browser';

const rt = await createDiskRuntime({ processes: serverProcesses });
afterAll(async () => { await rt.cleanup(); });
const chrome = findChromium(process.env) ?? undefined;

const project = (): Project => ({
  version: 1,
  canvas: { width: 180, height: 320, fps: 30 },
  materials: [],
  segments: [{ id: 'a', frames: 20, base: { color: '#e01010' } }, { id: 'b', frames: 20, base: { color: '#1030e0' } }],
  tracks: [{ id: 'title', type: 'text', text: 'Hello', box: [0.1, 0.2, 0.8, 0.1], during: { segment: 'a', from: 0, to: 20 }, style: { size: 0.05 } }],
});

const PANELS = [['media', 'Shots'], ['elements', 'Elements'], ['script', 'Script'], ['code', 'Draft JSON']] as const;
type Box = { x: number; y: number; width: number; height: number };

describe.skipIf(!chrome)('Studio in a narrow window (Chrome)', () => {
  let dir = '';
  let preview: PreviewServer | undefined;
  let browser: Browser | undefined;
  const errors: string[] = [];

  const open = async (width: number, height: number): Promise<Page> => {
    const context = await (browser as Browser).newContext({ viewport: { width, height }, locale: 'en-US' });
    const page = await context.newPage();
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto((preview as PreviewServer).url);
    await page.waitForSelector('body.editing[data-ready="1"]', { timeout: 20_000 });
    return page;
  };
  const box = async (page: Page, selector: string): Promise<Box> => {
    const b = await page.locator(selector).first().boundingBox();
    if (!b) throw new Error(selector + ' is not on screen');
    return b;
  };
  const shown = (page: Page, selector: string): Promise<boolean> => page.locator(selector).first().isVisible();
  const rail = (page: Page, panel: string): ReturnType<Page['locator']> => page.locator('.studio-rail button[data-panel="' + panel + '"]');
  /** Nothing of the app lies outside the window, and the three parts a user works in are there. */
  const usable = async (page: Page, width: number): Promise<void> => {
    expect(await page.evaluate(() => Math.max(document.documentElement.scrollWidth, document.getElementById('app')?.scrollWidth ?? 0))).toBeLessThanOrEqual(width);
    const [top, stage, picture, timeline] = [await box(page, '.studio-topbar'), await box(page, '#stage'), await box(page, '#render-view .frame-box'), await box(page, '#timeline')];
    for (const b of [top, stage, picture, timeline]) expect(b.x + b.width).toBeLessThanOrEqual(width + 0.5);
    expect(picture.width).toBeGreaterThan(60);
    expect(picture.height).toBeGreaterThan(100);
    expect(timeline.height).toBeGreaterThan(80);
    const exportButton = await box(page, '#studio-export-open');
    expect(exportButton.x + exportButton.width).toBeLessThanOrEqual(width + 0.5);
  };

  beforeAll(async () => {
    dir = await mkdtemp(path.join(tmpdir(), 'preview-narrow-'));
    await writeFile(path.join(dir, 'video.json'), JSON.stringify(project(), null, 2));
    preview = await startPreview(rt, { projectDir: dir, edit: true, cloud: false });
    browser = await chromium.launch({ executablePath: chrome, headless: true });
  }, 60_000);
  afterAll(async () => {
    await browser?.close();
    await preview?.close();
    await rm(dir, { recursive: true, force: true });
  });

  it.each([[400, 700], [600, 800], [820, 900]])('at %ix%i every rail button opens its panel over the stage, and the close button, Escape and a click outside close it', async (width, height) => {
    const page = await open(width, height);
    try {
      await usable(page, width);
      expect(await shown(page, '#studio-content')).toBe(false);
      // No button is lit while no panel is on screen.
      expect(await page.locator('.studio-rail button.active').count()).toBe(0);
      const closers = [
        () => page.locator('#studio-drawer-close').click(),
        () => page.keyboard.press('Escape'),
        // The part of the stage beside the drawer (or below it, when the drawer is as wide as the window).
        () => page.mouse.click(width - 6, height - 40),
        () => page.locator('#studio-drawer-close').click(),
      ];
      for (const [i, [panel, heading]] of PANELS.entries()) {
        await rail(page, panel).click();
        await page.waitForSelector('body.drawer-open #studio-content', { state: 'visible' });
        const drawer = await box(page, '#studio-content');
        expect(await page.locator('#studio-content').innerText()).toContain(heading);
        expect([drawer.x, drawer.x + drawer.width <= width + 0.5, drawer.width >= Math.min(300, width - 48), drawer.height > height * 0.6]).toEqual([48, true, true, true]);
        expect(await rail(page, panel).getAttribute('aria-pressed')).toBe('true');
        // The drawer is in front: what is at its middle is the drawer, not the stage.
        expect(await page.evaluate(([x, y]) => Boolean(document.elementFromPoint(x as number, y as number)?.closest('#studio-content')), [drawer.x + drawer.width / 2, drawer.y + drawer.height / 2])).toBe(true);
        await (closers[i] as () => Promise<void>)();
        await page.waitForSelector('#studio-content', { state: 'hidden' });
        expect(await page.evaluate(() => document.body.classList.contains('drawer-open'))).toBe(false);
        expect(await rail(page, panel).getAttribute('aria-pressed')).toBe('false');
      }
      // The same button again closes its drawer; another button switches the panel without closing.
      await rail(page, 'media').click();
      await rail(page, 'elements').click();
      expect(await page.locator('#studio-content').innerText()).toContain('Elements');
      await rail(page, 'elements').click();
      await page.waitForSelector('#studio-content', { state: 'hidden' });
      // Closed again, the stage plays: the transport is reachable.
      await page.locator('#fwd1').click();
      await page.waitForSelector('body[data-applied="1"]');
      await usable(page, width);
    } finally {
      await page.context().close();
    }
  }, 60_000);

  it('at 400x700 a selection keeps the stage: the properties open from their button, and Escape closes them before it clears the selection', async () => {
    const page = await open(400, 700);
    try {
      const before = await box(page, '#stage');
      await page.locator('.blk.seg').first().click();
      await page.waitForSelector('body.inspecting');
      expect(await shown(page, '#panel')).toBe(false);
      expect((await box(page, '#stage')).width).toBe(before.width);
      // Selecting does not throw a drawer over the stage either.
      expect(await shown(page, '#studio-content')).toBe(false);
      await page.locator('#studio-inspector-toggle').click();
      await page.waitForSelector('#panel', { state: 'visible' });
      const sheet = await box(page, '#panel');
      expect([sheet.x + sheet.width, sheet.width >= 280]).toEqual([400, true]);
      await page.keyboard.press('Escape');
      await page.waitForSelector('#panel', { state: 'hidden' });
      expect(await page.evaluate(() => document.body.classList.contains('inspecting'))).toBe(true);
      await page.locator('#studio-inspector-toggle').click();
      await page.locator('#studio-inspector-close').click();
      await page.waitForSelector('#panel', { state: 'hidden' });
      // Opening the side panel closes the properties: one drawer at a time.
      await page.locator('#studio-inspector-toggle').click();
      await rail(page, 'media').click();
      await page.waitForSelector('#panel', { state: 'hidden' });
      expect(await shown(page, '#studio-content')).toBe(true);
    } finally {
      await page.context().close();
    }
  }, 60_000);

  it.each([[360, 640], [400, 480]])('stays usable at %ix%i (the narrowest panel, a short one)', async (width, height) => {
    const page = await open(width, height);
    try {
      await usable(page, width);
      await rail(page, 'code').click();
      const drawer = await box(page, '#studio-content');
      expect(drawer.x + drawer.width).toBeLessThanOrEqual(width + 0.5);
      await page.keyboard.press('Escape');
      await page.waitForSelector('#studio-content', { state: 'hidden' });
    } finally {
      await page.context().close();
    }
  }, 60_000);

  it('at 1280x720 nothing changes: the panel is a column beside the stage, a rail button switches it, and there is no drawer', async () => {
    const page = await open(1280, 720);
    try {
      const column = await box(page, '#studio-content');
      const stage = await box(page, '#stage');
      expect([column.x, column.y, Math.round(column.width)]).toEqual([64, 52, 238]);
      expect(Math.round(stage.x)).toBe(302);
      expect(await page.evaluate(() => getComputedStyle(document.getElementById('studio-content') as HTMLElement).position)).toBe('static');
      expect(await rail(page, 'media').getAttribute('aria-pressed')).toBe('true');
      for (const [panel, heading] of PANELS) {
        await rail(page, panel).click();
        expect(await page.locator('#studio-content').innerText()).toContain(heading);
        expect(await rail(page, panel).getAttribute('aria-pressed')).toBe('true');
        expect(await shown(page, '#studio-drawer-close')).toBe(false);
      }
      // The same button again leaves the panel where it is, and Escape does not hide it.
      await rail(page, 'media').click();
      await rail(page, 'media').click();
      await page.keyboard.press('Escape');
      expect(await shown(page, '#studio-content')).toBe(true);
      expect(await page.evaluate(() => document.body.classList.contains('drawer-open'))).toBe(false);
      expect(await shown(page, '#studio-inspector-toggle')).toBe(false);
      await page.locator('.blk.seg').first().click();
      await page.waitForSelector('#panel', { state: 'visible' });
      expect(await shown(page, '#studio-inspector-toggle')).toBe(false);
      expect((await box(page, '#panel')).width).toBeGreaterThan(250);
    } finally {
      await page.context().close();
    }
  }, 60_000);

  it('throws no script error', () => {
    expect(errors).toEqual([]);
  });
});
