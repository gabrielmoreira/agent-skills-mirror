import { afterAll, describe, expect, it } from 'vitest';
import { chromium } from 'playwright-core';
import { createDiskRuntime } from '../../src/testing/disk';
import { findChromium } from '../../src/render/browser';
import { startPreview } from '../../src/video/preview/index';
import { serverProcesses } from './make-fixtures';

const rt = await createDiskRuntime({ processes: serverProcesses });
const chrome = findChromium(process.env);
afterAll(() => rt.cleanup());

describe.skipIf(!chrome)('on-demand preview scenes', () => {
  it('opens only the current scene, prepares a sought scene and keeps full preparation for rendering', async () => {
    const dir = rt.path.join(rt.cwd, 'lazy-scenes');
    await rt.fs.mkdir(dir);
    const html = '<!doctype html><html><head></head><body><h1 data-slot="label">Default</h1><script>window.__popostScene={render:(seconds)=>document.body.dataset.time=seconds.toFixed(3)}</script></body></html>';
    for (const file of ['first.html', 'second.html']) await rt.fs.writeFile(rt.path.join(dir, file), html);
    await rt.fs.writeFile(rt.path.join(dir, 'video.json'), JSON.stringify({ version: 1, canvas: { width: 180, height: 320, fps: 30 }, materials: [], tracks: [], segments: [
      { id: 'a', frames: 30, base: { scene: 'first.html', slots: { label: 'First' } } },
      { id: 'b', frames: 30, base: { scene: 'second.html', slots: { label: 'Second' } }, in: { transition: 'fade', frames: 10 } },
    ] }));
    const preview = await startPreview(rt, { projectDir: dir, edit: true });
    const browser = await chromium.launch({ executablePath: chrome!, headless: true });
    try {
      const page = await browser.newPage(), requests: string[] = [];
      await page.route('**/api/thumbnail?*', (route) => route.fulfill({ contentType: 'image/svg+xml', body: '<svg xmlns="http://www.w3.org/2000/svg"/>' }));
      page.on('request', (request) => { if (/\/project\/(first|second)\.html$/.test(request.url())) requests.push(request.url()); });
      await page.goto(preview.url);
      await page.waitForSelector('body[data-ready="1"][data-applied="0"]');
      expect(requests.filter((url) => url.endsWith('/first.html'))).toHaveLength(1);
      expect(requests.filter((url) => url.endsWith('/second.html'))).toHaveLength(0);
      await page.locator('#slider').evaluate((element) => { (element as HTMLInputElement).value = '25'; element.dispatchEvent(new Event('input')); });
      await page.waitForSelector('body[data-applied="25"]');
      expect(requests.filter((url) => url.endsWith('/second.html'))).toHaveLength(1);
      await page.locator('#slider').evaluate((element) => { (element as HTMLInputElement).value = '35'; element.dispatchEvent(new Event('input')); });
      await page.waitForSelector('body[data-applied="35"]');
      expect(requests.filter((url) => url.endsWith('/second.html'))).toHaveLength(1);
      const scene = page.frames().find((frame) => frame.url().endsWith('/second.html'))!;
      expect(await scene.locator('h1').textContent()).toBe('Second');
      expect(await scene.locator('body').getAttribute('data-time')).toBe('0.167');
      const full = await browser.newPage();
      const loaded: string[] = [];
      full.on('request', (request) => { if (/\/project\/(first|second)\.html$/.test(request.url())) loaded.push(request.url()); });
      await full.goto(preview.url + 'page');
      await full.evaluate(async () => { await window.__popostVideo!.prepare(); window.__popostVideo!.applyFrame(35); await window.__popostVideo!.settle(); });
      expect(loaded.filter((url) => /\/(first|second)\.html$/.test(url))).toHaveLength(2);
      const rendered = full.frames().find((frame) => frame.url().endsWith('/second.html'))!;
      expect(await rendered.locator('h1').textContent()).toBe('Second');
      expect(await rendered.locator('body').getAttribute('data-time')).toBe('0.167');
    } finally { await browser.close(); await preview.close(); }
  });
});
