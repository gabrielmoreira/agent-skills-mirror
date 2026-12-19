/**
 * The downloader of `popost video transcriber prepare` (assets/video/local-transcriber/fetch.cjs), against a server
 * on this machine: a download whose connection is cut goes on from where it stopped, the file appears only when all
 * of it is there and its SHA-256 is the one asked for, and a wrong file is deleted.
 */
import { execFile } from 'node:child_process';
import { createHash, randomBytes } from 'node:crypto';
import { mkdtemp, readFile, rm, stat } from 'node:fs/promises';
import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

const SCRIPT = join(__dirname, '..', '..', 'assets', 'video', 'local-transcriber', 'fetch.cjs');
const BYTES = randomBytes(300_000);
const SHA = createHash('sha256').update(BYTES).digest('hex');

const run = (args: string[]): Promise<{ code: number; stdout: string; stderr: string }> =>
  new Promise((resolve) => execFile(process.execPath, [SCRIPT, ...args], (error, stdout, stderr) => resolve({ code: error ? Number(error.code ?? 1) : 0, stdout, stderr })));

describe('the model downloader', () => {
  let server: Server, dir: string, base: string;
  const ranges: (string | undefined)[] = [];
  let cut = 0;
  beforeAll(async () => {
    dir = await mkdtemp(join(tmpdir(), 'popost-fetch-'));
    server = createServer((request, response) => {
      const range = request.headers.range;
      ranges.push(range);
      const from = range ? Number(/bytes=(\d+)-/.exec(range)?.[1] ?? 0) : 0;
      response.writeHead(range ? 206 : 200, { 'content-length': BYTES.length - from, ...(range ? { 'content-range': 'bytes ' + from + '-' + (BYTES.length - 1) + '/' + BYTES.length } : {}) });
      if (cut > 0) {
        // The connection is cut after a third of the file.
        cut -= 1;
        response.write(BYTES.subarray(from, from + 100_000), () => response.destroy());
        return;
      }
      response.end(BYTES.subarray(from));
    });
    await new Promise<void>((listening) => server.listen(0, '127.0.0.1', listening));
    base = 'http://127.0.0.1:' + (server.address() as AddressInfo).port + '/model.bin';
  });
  afterAll(async () => { await new Promise((closed) => server.close(closed)); await rm(dir, { recursive: true, force: true }); });

  it('goes on from where a cut connection stopped, and leaves the checked file', async () => {
    cut = 1;
    const file = join(dir, 'a.bin');
    const r = await run([base, file, SHA, String(BYTES.length)]);
    expect([r.code, r.stderr]).toEqual([0, '']);
    expect(r.stdout).toContain('the download stopped at');
    // The second request asks for the rest, from what reached the disk (some of the 100,000 bytes sent may not have).
    expect(ranges).toHaveLength(2);
    const from = Number(/^bytes=(\d+)-$/.exec(ranges[1] ?? '')?.[1]);
    expect(from).toBeGreaterThan(0);
    expect(from).toBeLessThanOrEqual(100_000);
    expect((await readFile(file)).equals(BYTES)).toBe(true);
    expect(await stat(file + '.part').catch(() => null)).toBeNull();
  }, 60_000);

  it('deletes a file whose checksum is not the one asked for', async () => {
    const file = join(dir, 'b.bin');
    const r = await run([base, file, 'a'.repeat(64), String(BYTES.length)]);
    expect(r.code).toBe(1);
    expect(r.stderr).toContain('its checksum differs');
    expect([await stat(file).catch(() => null), await stat(file + '.part').catch(() => null)]).toEqual([null, null]);
  }, 60_000);
});
