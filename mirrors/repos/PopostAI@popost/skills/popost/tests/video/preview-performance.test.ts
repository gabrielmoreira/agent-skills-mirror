import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { chromium } from 'playwright-core';
import { createDiskRuntime } from '../../src/testing/disk';
import { findChromium } from '../../src/render/browser';
import { startPreview } from '../../src/video/preview/index';
import { openSession } from '../../src/video/render/session';
import { serverProcesses } from './make-fixtures';

const rt = await createDiskRuntime({ processes: serverProcesses });
const chrome = findChromium(process.env);
const dir = rt.path.join(rt.cwd, 'preview-performance');
afterAll(() => rt.cleanup());

describe.skipIf(!chrome)('interactive Studio work stays bounded', () => {
  beforeAll(async () => {
    await rt.fs.mkdir(dir);
    for (let i = 0; i < 3; i++) await rt.fs.writeFile(rt.path.join(dir, 'scene-' + i + '.html'),
      '<!doctype html><html><head><style>html,body{margin:0;width:320px;height:180px}h1{position:absolute;left:20px;top:30px}</style></head><body><h1 data-slot="title">Scene ' + i + '</h1><p data-slot="hidden" style="display:none">Hidden</p></body></html>');
    await rt.fs.writeFile(rt.path.join(dir, 'video.json'), JSON.stringify({
      version: 1, canvas: { width: 320, height: 180, fps: 30 }, materials: [], tracks: [],
      segments: Array.from({ length: 3 }, (_, i) => ({ id: 'shot-' + i, frames: 60, base: { scene: 'scene-' + i + '.html' } })),
    }));
  });

  it('keeps each loaded scene index across panel changes and discovers newly loaded slots', async () => {
    const preview = await startPreview(rt, { projectDir: dir, edit: true, cloud: false });
    const browser = await chromium.launch({ executablePath: chrome!, headless: true });
    try {
      const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, locale: 'en-US' });
      const errors: string[] = [];
      page.on('pageerror', e => errors.push(e.message));
      await page.route('**/api/thumbnail?*', route => route.fulfill({ contentType: 'image/svg+xml', body: '<svg xmlns="http://www.w3.org/2000/svg"/>' }));
      await page.goto(preview.url);
      await page.waitForSelector('body[data-ready="1"][data-applied="0"]');
      await page.locator('[data-panel="elements"]').click();
      await page.getByRole('button', { name: 'Scene 0', exact: true }).waitFor();
      await page.locator('[data-panel="media"]').click();
      const search=page.locator('#studio-content input[type="text"]').first();
      await search.fill('shot');
      await page.locator('#jump').fill('65');
      await page.locator('#jump').press('Enter');
      await page.waitForSelector('body[data-applied="65"]');
      expect(await search.inputValue()).toBe('shot');
      await page.locator('[data-panel="elements"]').click();
      await page.getByRole('button', { name: 'Scene 1', exact: true }).waitFor();
      const stage = page.frames().find(frame => new URL(frame.url()).pathname === '/page')!;
      await stage.evaluate(`window.scanCalls=0;const apply=window.__popostVideo.applyFrame;window.__popostVideo.applyFrame=n=>{window.scanCalls++;return apply(n)}`);
      for (let i = 0; i < 4; i++) {
        await page.locator('[data-panel="media"]').click();
        await page.locator('[data-panel="elements"]').click();
      }
      expect(await stage.evaluate('window.scanCalls')).toBe(0);
      expect(await page.getByRole('button', { name: 'Hidden', exact: true }).count()).toBe(0);
      expect(await page.locator('body').getAttribute('data-applied')).toBe('65');
      expect(errors).toEqual([]);
    } finally { await browser.close(); await preview.close(); }
  });

  it('loads only requested thumbnail scenes with the same pixels as the full renderer', async () => {
    const lazy = await openSession(rt, dir, { scale: 0.5, lazyScenes: true });
    const full = await openSession(rt, dir, { scale: 0.5 });
    try {
      const actual = await lazy.frame(65);
      expect(lazy.served().filter(file => /scene-\d\.html/.test(file))).toEqual(['scene-1.html']);
      expect(actual.equals(await full.frame(65))).toBe(true);
      await lazy.frame(5);
      expect(lazy.served().filter(file => /scene-\d\.html/.test(file))).toEqual(['scene-0.html', 'scene-1.html']);
      expect(full.served().filter(file => /scene-\d\.html/.test(file))).toHaveLength(3);
      expect(lazy.errors()).toEqual([]);
    } finally { await lazy.close(); await full.close(); }
  });
});
