import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const adapter = fileURLToPath(new URL('../scripts/gemini-media.mjs', import.meta.url));
// Minimal 16 kHz mono fixture, with two silent samples.
const wave = Buffer.from('524946462800000057415645666d74201000000001000100803e0000007d000002001000646174610400000000000000', 'hex');
const pcm = wave.subarray(44);
const mock = `
  globalThis.fetch = async () => {
    console.error('mock request');
    const inlineData = {mimeType: process.env.MIME, data: process.env.PAYLOAD};
    return Response.json({candidates: [{content: {parts: [{inlineData}]}}]});
  };
`;

function request(t, mimeType, payload, filename = 'out.wav') {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'gemini-speech-'));
  t.after(() => fs.rmSync(dir, {recursive: true, force: true}));
  const input = path.join(dir, 'text.txt'), output = path.join(dir, filename);
  fs.writeFileSync(input, 'Offline test');
  const run = () => spawnSync(process.execPath, [
    '--import', 'data:text/javascript,' + encodeURIComponent(mock), adapter, 'speech',
    '--text', input, '--output', output, '--model', 'offline', '--voice', 'test', '--allow-network'
  ], {
    encoding: 'utf8', timeout: 10000,
    env: {...process.env, GEMINI_API_KEY: 'offline-only', MIME: mimeType, PAYLOAD: payload.toString('base64')}
  });
  const {status, stderr} = run();
  const receipt = output + '.request.json';
  return {status, stderr, run, bytes: fs.existsSync(output) && fs.readFileSync(output),
    record: fs.existsSync(receipt) && JSON.parse(fs.readFileSync(receipt, 'utf8'))};
}

test('Gemini saves native WAV unchanged and records the exact file digest', t => {
  const r = request(t, 'audio/wav', wave, 'speech.WAV');
  assert.equal(r.status, 0, r.stderr);
  assert.deepEqual(r.bytes, wave);
  assert.equal(r.record.status, 'complete');
  assert.equal(r.record.sha256, createHash('sha256').update(wave).digest('hex'));
  const retry = r.run();
  assert.equal(retry.status, 1);
  assert.match(retry.stderr, /prior request receipt/);
  assert.doesNotMatch(retry.stderr, /mock request/);
});

test('WAV preserves unknown metadata chunks including their alignment padding', t => {
  const tagged = Buffer.concat([wave.subarray(0, 36), Buffer.from('JUNK\x01\0\0\0x\0'), wave.subarray(36)]);
  tagged.writeUInt32LE(tagged.length - 8, 4);
  const r = request(t, 'Audio/X-Wav; codecs=1', tagged);
  assert.equal(r.status, 0, r.stderr);
  assert.deepEqual(r.bytes, tagged);
});

test('raw L16 uses the supplied rate and raw PCM retains the 24 kHz default', t => {
  assert.deepEqual(request(t, 'audio/L16;codec=pcm;rate=16000', pcm).bytes, wave);
  const {bytes} = request(t, 'audio/pcm', pcm);
  assert.equal(bytes.readUInt32LE(24), 24000);
  assert.equal(bytes.readUInt32LE(28), 48000);
  assert.deepEqual(bytes.subarray(44), pcm);
});

test('invalid speech destination stops before a request or receipt', t => {
  const r = request(t, 'audio/wav', wave, 'wrong.mp3');
  assert.equal(r.status, 1);
  assert.match(r.stderr, /\.wav/);
  assert.doesNotMatch(r.stderr, /mock request/);
  assert.equal(r.record, false);
  assert.equal(r.bytes, false);
});

test('truncated, empty and unsupported responses leave a failed receipt and no file', t => {
  const empty = Buffer.from(wave.subarray(0, 44));
  empty.writeUInt32LE(36, 4);
  empty.writeUInt32LE(0, 40);
  const oversizedChunk = Buffer.from(wave);
  oversizedChunk.writeUInt32LE(8, 40);
  for (const [type, data] of [['audio/wav', wave.subarray(0, 46)], ['audio/wav', empty],
    ['audio/wav', oversizedChunk], ['audio/wav', pcm], ['audio/mpeg', pcm], ['audio/pcm-extra', pcm],
    ['audio/L16;rate=0', pcm]]) {
    const r = request(t, type, data);
    assert.equal(r.status, 1);
    assert.ok(r.stderr.includes(type), r.stderr);
    assert.equal(r.record.status, 'failed_or_unknown');
    assert.equal(r.bytes, false);
  }
});
