import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
import {ROOT} from '../scripts/autopilot-core.mjs';

const python = process.env.B6_PYTHON || 'python3';
function fixture(t, stub) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'caption-tools-'));
  t.after(() => fs.rmSync(dir, {recursive: true, force: true}));
  fs.mkdirSync(path.join(dir, 'whisper'));
  fs.writeFileSync(path.join(dir, 'whisper', 'small.pt'), 'fixture');
  fs.writeFileSync(path.join(dir, 'whisper.py'), stub);
  return {cwd: dir, encoding: 'utf8', env: {...process.env, PYTHONPATH: dir, XDG_CACHE_HOME: dir}};
}

test('alignment writes UTF-8 even when the default is cp1252 and refuses overwrite', t => {
  const opts = fixture(t, `
from pathlib import Path
original = Path.open
def windows_open(self, mode='r', buffering=-1, encoding=None, **kwargs):
    if 'b' not in mode and encoding is None:
        encoding = 'cp1252'
    return original(self, mode, buffering, encoding, **kwargs)
Path.open = windows_open

def available_models(): return ['small']
def load_model(name, **kwargs):
    assert Path(name).is_file()
    class Model:
        def transcribe(self, *args, **kwargs):
            return {'segments': [{'words': [{'start': 0, 'end': 1, 'word': 'El niño está allí.'}]}]}
    return Model()
`);
  fs.writeFileSync(path.join(opts.cwd, 'es.wav'), '');
  const run = () => spawnSync(python, ['-B', path.join(ROOT, 'scripts/align_captions.py'),
    'es.wav', '--model', 'small', '--output', 'words.json'], opts);
  const result = run();
  assert.equal(result.status, 0, result.stderr);
  const json = fs.readFileSync(path.join(opts.cwd, 'words.json'), 'utf8');
  assert.equal(JSON.parse(json).words[0].word, 'El niño está allí.');
  assert.match(run().stderr, /will not overwrite/);
});

function doctor(opts, exe = python) {
  const result = spawnSync(process.execPath, [path.join(ROOT, 'scripts/autopilot.mjs'),
    'doctor', '--python', exe], opts);
  assert.equal(result.status, 0, result.stderr);
  const data = JSON.parse(result.stdout);
  assert.equal(data.network_checked, false);
  assert.ok(!('caption_aligner' in data.checks));
  assert.match(data.caption_aligner.note, /aligned/i);
  return data.caption_aligner;
}

test('doctor checks the optional adapter and cache without loading a model', t => {
  const opts = fixture(t, `
def available_models(): return ['small', 'base']
def load_model(*args, **kwargs): raise AssertionError('must not load')
`);
  const status = doctor(opts);
  assert.equal(status.whisper_importable, true);
  assert.deepEqual(status.cached_models, ['small']);
});

test('missing Whisper or Python is informational, even with a cached model', t => {
  const opts = fixture(t, 'raise ImportError("no whisper")');
  const status = doctor(opts);
  assert.equal(status.whisper_importable, false);
  assert.deepEqual(status.cached_models, ['small']);
  const unavailable = doctor(opts, path.join(opts.cwd, 'no-python'));
  assert.equal(unavailable.whisper_importable, null);
  assert.equal(unavailable.cached_models, null);
});
