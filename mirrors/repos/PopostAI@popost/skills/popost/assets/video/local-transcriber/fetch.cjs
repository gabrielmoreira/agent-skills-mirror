#!/usr/bin/env node
/**
 * Downloads one file for `popost video transcriber prepare`, to the end or not at all.
 *
 *   node fetch.cjs <url> <file> <sha256> <bytes>
 *
 * The bytes go to <file>.part and the file appears only once all of them are there and their SHA-256 is the one asked
 * for. A download that stops is taken up where it stopped (an HTTP range), now or on the next run, eight times with a
 * growing wait; a server that ignores the range starts over. Progress is a line on standard output every few seconds.
 * Exit code 0: the file is there and checked. 1: it is not (the reason is on standard error; the part is kept for the
 * next try unless its checksum was wrong).
 */
'use strict';
const fs = require('node:fs');
const { createHash } = require('node:crypto');

const TRIES = 8;
const EVERY_MS = 5000;
const MB = 1024 * 1024;
const say = (line) => process.stdout.write(line + '\n');
const sleep = (ms) => new Promise((done) => setTimeout(done, ms));

const hashOf = (file) => new Promise((resolve, reject) => {
  const hash = createHash('sha256');
  fs.createReadStream(file).on('data', (chunk) => hash.update(chunk)).on('error', reject).on('end', () => resolve(hash.digest('hex')));
});

const sizeOf = (file) => { try { return fs.statSync(file).size; } catch { return 0; } };

/** One request from where the part ends; resolves when the response ends, however far it got. */
const pull = async (url, part, bytes) => {
  const have = sizeOf(part);
  const response = await fetch(url, { redirect: 'follow', headers: have ? { range: 'bytes=' + have + '-' } : {}, signal: AbortSignal.timeout(30 * 60 * 1000) });
  if (response.status === 416) return;
  if (!response.ok || !response.body) throw new Error('the server answered ' + response.status);
  const resumed = response.status === 206;
  const out = fs.createWriteStream(part, { flags: resumed ? 'a' : 'w' });
  let got = resumed ? have : 0, told = Date.now();
  try {
    for await (const chunk of response.body) {
      if (!out.write(chunk)) await new Promise((drained) => out.once('drain', drained));
      got += chunk.length;
      if (Date.now() - told >= EVERY_MS) { told = Date.now(); say('  ' + Math.round(got / MB) + ' of ' + Math.round(bytes / MB) + ' MB'); }
    }
  } finally {
    await new Promise((closed) => out.end(closed));
  }
};

const main = async () => {
  const [url, file, sha256, size] = process.argv.slice(2);
  const bytes = Number(size);
  if (!url || !file || !/^[0-9a-f]{64}$/.test(sha256 || '') || !(bytes > 0)) { process.stderr.write('usage: fetch.cjs <url> <file> <sha256> <bytes>\n'); return 2; }
  const part = file + '.part';
  if (sizeOf(part) > bytes) fs.rmSync(part, { force: true });
  let last = '';
  for (let attempt = 1; attempt <= TRIES && sizeOf(part) < bytes; attempt += 1) {
    try {
      await pull(url, part, bytes);
    } catch (error) {
      last = error instanceof Error ? (error.cause instanceof Error ? error.cause.message : error.message) : String(error);
    }
    if (sizeOf(part) < bytes && attempt < TRIES) { say('  the download stopped at ' + Math.round(sizeOf(part) / MB) + ' MB (' + (last || 'the connection closed') + '); going on in ' + attempt * 3 + ' s'); await sleep(attempt * 3000); }
  }
  if (sizeOf(part) !== bytes) { process.stderr.write('The download did not finish: ' + Math.round(sizeOf(part) / MB) + ' of ' + Math.round(bytes / MB) + ' MB' + (last ? ' (' + last + ')' : '') + '. Run the same command again: it goes on from there.\n'); return 1; }
  const found = await hashOf(part);
  if (found !== sha256) { fs.rmSync(part, { force: true }); process.stderr.write('The downloaded file is not the expected one (its checksum differs), so it was deleted. Run the same command again.\n'); return 1; }
  fs.renameSync(part, file);
  return 0;
};

main().then((code) => process.exit(code), (error) => { process.stderr.write((error instanceof Error ? error.message : String(error)) + '\n'); process.exit(1); });
