/**
 * How the Studio opens: a project with a reference (a replication) shows the reference beside the video, one without
 * does not, and the user's own switch for a project is kept and wins the next time.
 */
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { chromium, type Browser, type BrowserContext, type Page } from 'playwright-core';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { serverProcesses } from './make-fixtures';
import { createDiskRuntime } from '../../src/testing/disk';
import type { Project } from '../../src/video/types';
import { hasFfmpeg, runFfmpegOk } from '../../src/video/media/ffmpeg';
import { startPreview, type PreviewServer } from '../../src/video/preview/index';
import { findChromium } from '../../src/render/browser';

const rt = await createDiskRuntime({ processes: serverProcesses });
afterAll(async () => { await rt.cleanup(); });
const chrome = findChromium(process.env) ?? undefined;
const ready = Boolean(chrome) && (await hasFfmpeg(rt));

/** A landscape video, so that a narrow, tall window has a reason to stack the two pictures. */
const project = (): Project => ({
  version: 1,
  canvas: { width: 320, height: 180, fps: 30 },
  materials: [],
  segments: [{ id: 'a', frames: 30, base: { color: '#e01010' } }],
  tracks: [],
});

describe.skipIf(!ready)('Studio: a replication opens with its reference beside it (Chrome + ffmpeg)', () => {
  let withReference = '';
  let plain = '';
  let replica: PreviewServer | undefined;
  let other: PreviewServer | undefined;
  let browser: Browser | undefined;
  const errors: string[] = [];

  const context = (width = 1280, height = 720): Promise<BrowserContext> => (browser as Browser).newContext({ viewport: { width, height }, locale: 'en-US' });
  const open = async (c: BrowserContext, server: PreviewServer | undefined): Promise<Page> => {
    const page = await c.newPage();
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto((server as PreviewServer).url);
    await page.waitForSelector('body.editing[data-ready="1"]', { timeout: 20_000 });
    return page;
  };
  const pressed = (page: Page): Promise<string | null> => page.locator('#studio-compare').getAttribute('aria-pressed');
  const left = async (page: Page, selector: string): Promise<{ x: number; y: number }> => {
    const b = await page.locator(selector).boundingBox();
    if (!b) throw new Error(selector + ' is not on screen');
    return { x: b.x, y: b.y };
  };

  beforeAll(async () => {
    withReference = await mkdtemp(path.join(tmpdir(), 'compare-replica-'));
    plain = await mkdtemp(path.join(tmpdir(), 'compare-plain-'));
    for (const dir of [withReference, plain]) await writeFile(path.join(dir, 'video.json'), JSON.stringify(project(), null, 2));
    const reference = path.join(rt.dir, 'reference.mp4');
    await runFfmpegOk(rt, ['-loglevel', 'error', '-y', '-f', 'lavfi', '-i', 'smptebars=size=320x180:rate=30', '-t', '1', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', reference]);
    replica = await startPreview(rt, { projectDir: withReference, edit: true, cloud: false, reference });
    other = await startPreview(rt, { projectDir: plain, edit: true, cloud: false });
    browser = await chromium.launch({ executablePath: chrome, headless: true });
  }, 60_000);
  afterAll(async () => {
    await browser?.close();
    await replica?.close();
    await other?.close();
    await rm(withReference, { recursive: true, force: true });
    await rm(plain, { recursive: true, force: true });
  });

  it('with a reference: the comparison is on, the reference left and the video right', async () => {
    const c = await context();
    try {
      const page = await open(c, replica);
      await page.waitForSelector('#stage.comparing #reference-view');
      expect(await pressed(page)).toBe('true');
      expect((await left(page, '#reference-view')).x).toBeLessThan((await left(page, '#render-view')).x);
      expect(await page.locator('#reference-video').getAttribute('src')).toContain('/project/.studio/reference/reference.mp4');
      expect(await page.locator('#stage').evaluate((e) => e.classList.contains('stacked'))).toBe(false);
      // Nothing is written down until the user switches it.
      expect(await page.evaluate(() => localStorage.getItem('popost-studio-compare'))).toBeNull();
    } finally {
      await c.close();
    }
  }, 60_000);

  it('without a reference: the comparison is off, and the button says there is nothing to compare with', async () => {
    const c = await context();
    try {
      const page = await open(c, other);
      expect(await pressed(page)).toBe('false');
      expect(await page.locator('#reference-view').count()).toBe(0);
      await page.locator('#studio-compare').click();
      await page.locator('#studio-message.visible').waitFor();
      expect(await pressed(page)).toBe('false');
    } finally {
      await c.close();
    }
  }, 60_000);

  it('the user\'s switch is kept for that project and wins the next time it is opened; another project keeps its default', async () => {
    const c = await context();
    try {
      const page = await open(c, replica);
      await page.locator('#studio-compare').click();
      await page.waitForSelector('#reference-view', { state: 'detached' });
      expect(await pressed(page)).toBe('false');
      expect(await page.evaluate(() => JSON.parse(localStorage.getItem('popost-studio-compare') ?? '{}') as Record<string, string>)).toEqual({ [withReference]: 'off' });
      await page.reload();
      await page.waitForSelector('body.editing[data-ready="1"]');
      expect(await pressed(page)).toBe('false');
      expect(await page.locator('#reference-view').count()).toBe(0);
      // Switched on again by hand, it opens on again.
      await page.locator('#studio-compare').click();
      await page.waitForSelector('#stage.comparing #reference-view');
      await page.reload();
      await page.waitForSelector('#stage.comparing #reference-view');
      expect(await pressed(page)).toBe('true');
      await page.close();
    } finally {
      await c.close();
    }
  }, 60_000);

  it('a host that names the project keeps the switch under that name, whatever directory serves it', async () => {
    const c = await context();
    try {
      await c.addInitScript(() => sessionStorage.setItem('popost-studio-project', 'project-42'));
      const page = await open(c, replica);
      expect(await pressed(page)).toBe('true');
      await page.locator('#studio-compare').click();
      expect(await page.evaluate(() => localStorage.getItem('popost-studio-compare'))).toBe('{"project-42":"off"}');
      await page.reload();
      await page.waitForSelector('body.editing[data-ready="1"]');
      expect(await pressed(page)).toBe('false');
    } finally {
      await c.close();
    }
  }, 60_000);

  it('in a narrow, tall window the two pictures are stacked, the reference above; in a narrow, short one they stay side by side', async () => {
    const tall = await context(400, 900);
    const short = await context(400, 560);
    try {
      const page = await open(tall, replica);
      await page.waitForSelector('#stage.comparing.stacked #reference-view');
      const [reference, render] = [await left(page, '#reference-view'), await left(page, '#render-view')];
      expect([reference.x, reference.y < render.y]).toEqual([render.x, true]);
      const picture = await page.locator('#render-view .frame-box').boundingBox();
      expect(picture?.width).toBeGreaterThan(250);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(400);
      const low = await open(short, replica);
      await low.waitForSelector('#stage.comparing #reference-view');
      expect(await low.locator('#stage').evaluate((e) => e.classList.contains('stacked'))).toBe(false);
      expect((await left(low, '#reference-view')).x).toBeLessThan((await left(low, '#render-view')).x);
    } finally {
      await tall.close();
      await short.close();
    }
  }, 60_000);

  it('throws no script error', () => {
    expect(errors).toEqual([]);
  });
});
