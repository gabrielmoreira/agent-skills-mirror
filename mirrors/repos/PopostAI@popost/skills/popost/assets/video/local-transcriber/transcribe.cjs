#!/usr/bin/env node
/**
 * The local transcriber of `popost video`: speech to words with times, on this machine, with no account.
 *
 *   node transcribe.cjs <audio.wav> <out.json> [language]
 *   out.json  { "language": "zh", "words": [{ "text": "...", "start": 1.02, "end": 1.16, "confidence": 1 }] }
 *
 * The same contract as a transcriber of the user's own (POPOST_ASR_CMD). It runs the models that
 * `popost video transcriber prepare` put in POPOST_TRANSCRIBER_HOME on the sherpa-onnx runtime installed there, on the
 * CPU. Two models hear every stretch of speech: Qwen3-ASR writes the text (it spells names and mixed Chinese and
 * English best) and SenseVoice gives the clock (a time for every character, which a text model does not have); the
 * words of the first take their times from the characters of the second. With the light set only SenseVoice runs.
 * Nothing is downloaded here: a model that is missing is an error that names the prepare command.
 */
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { createRequire } = require('node:module');

const RATE = 16000;
const fail = (message) => { process.stderr.write(message + '\n'); process.exit(1); };

/** 16 kHz mono 16-bit PCM WAV (what the engine hands a transcriber) as samples in -1..1. */
const readWav = (file) => {
  const b = fs.readFileSync(file);
  if (b.length < 44 || b.toString('latin1', 0, 4) !== 'RIFF' || b.toString('latin1', 8, 12) !== 'WAVE') fail('The sound is not a WAV file: ' + file);
  let at = 12, fmt, data;
  while (at + 8 <= b.length) {
    const id = b.toString('latin1', at, at + 4), size = b.readUInt32LE(at + 4);
    if (id === 'fmt ') fmt = { format: b.readUInt16LE(at + 8), channels: b.readUInt16LE(at + 10), rate: b.readUInt32LE(at + 12), bits: b.readUInt16LE(at + 22) };
    if (id === 'data') { data = b.subarray(at + 8, Math.min(b.length, at + 8 + size)); break; }
    at += 8 + size + (size % 2);
  }
  if (!fmt || !data || fmt.format !== 1 || fmt.channels !== 1 || fmt.rate !== RATE || fmt.bits !== 16) fail('The local transcriber reads 16 kHz mono 16-bit WAV; this file is something else: ' + file);
  const out = new Float32Array(Math.floor(data.length / 2));
  for (let i = 0; i < out.length; i += 1) out[i] = data.readInt16LE(i * 2) / 32768;
  return out;
};

/**
 * Stretches of speech: the voice activity detector's, and a long one (speech over music never pauses) cut at its
 * quietest point between 8 and 14 s, so that no stretch is longer than a text model reads in one go.
 */
const stretches = (sherpa, vadModel, samples, threads) => {
  const config = { sileroVad: { model: vadModel, threshold: 0.5, minSilenceDuration: 0.25, minSpeechDuration: 0.25, maxSpeechDuration: 20, windowSize: 512 }, sampleRate: RATE, numThreads: Math.min(2, threads), provider: 'cpu', debug: 0 };
  const vad = new sherpa.Vad(config, 120);
  const found = [];
  const take = () => { while (!vad.isEmpty()) { const s = vad.front(false); found.push({ start: s.start, samples: Float32Array.from(s.samples) }); vad.pop(); } };
  for (let i = 0; i + 512 <= samples.length; i += 512) { vad.acceptWaveform(samples.subarray(i, i + 512)); take(); }
  vad.flush(); take();
  const out = [];
  for (let { start, samples: seg } of found) {
    while (seg.length > 14 * RATE) {
      const from = 8 * RATE, frame = 320;
      let best = from, least = Infinity;
      for (let i = from; i + frame <= 14 * RATE; i += frame) {
        let sum = 0;
        for (let k = i; k < i + frame; k += 1) sum += Math.abs(seg[k]);
        if (sum < least) { least = sum; best = i + frame / 2; }
      }
      out.push({ start, samples: seg.subarray(0, best) }); start += best; seg = seg.subarray(best);
    }
    out.push({ start, samples: seg });
  }
  return out;
};

const CJK = /[\u3400-\u9fff\u3040-\u30ff\uac00-\ud7af]/;
const UNIT = /[\u3400-\u9fff\u3040-\u30ff\uac00-\ud7af]|[A-Za-z0-9']+/g;
/** How far a time model's last character of a stretch may run when nothing follows it. */
const LAST = 0.4, LONGEST = 0.6;

/** Loudness of a stretch in 10 ms frames, and the level under which a frame is a pause: a tenth of the usual voiced frame. */
const FRAME = 160;
const loudness = (samples) => {
  const frames = new Float32Array(Math.floor(samples.length / FRAME));
  for (let f = 0; f < frames.length; f += 1) {
    let sum = 0;
    for (let k = f * FRAME; k < (f + 1) * FRAME; k += 1) sum += samples[k] * samples[k];
    frames[f] = Math.sqrt(sum / FRAME);
  }
  const sorted = Float32Array.from(frames).sort();
  return { frames, quiet: 0.1 * (sorted[Math.floor(sorted.length * 0.7)] || 0) };
};

/**
 * A time model marks a character a little after it starts and has no end for it, so each character runs to the next.
 * Where the sound says otherwise the sound wins: a character does not run through a pause (it ends where a pause of
 * 60 ms or more starts), and one that follows a pause starts where the pause ends when that is at most 150 ms earlier.
 * Speech over music has no pauses and keeps the model's times.
 */
const byTheSound = (chars, samples) => {
  const { frames, quiet } = loudness(samples);
  if (!quiet) return chars;
  const silent = (f) => f < 0 || f >= frames.length || frames[f] < quiet;
  return chars.map((ch, i) => {
    let { start, end } = ch;
    const first = Math.round(start * 100), last = Math.round(end * 100);
    for (let f = first + 8, run = 0; f < last; f += 1) {
      run = silent(f) ? run + 1 : 0;
      if (run >= 6) { end = (f - run + 1) / 100 + 0.02; break; }
    }
    const before = i ? Math.round(chars[i - 1].end * 100) : first - 15;
    for (let f = first; f >= Math.max(first - 15, before); f -= 1) {
      if (silent(f)) { if (f < first) start = (f + 1) / 100; break; }
      if (f === Math.max(first - 15, before)) break;
    }
    return { ...ch, start: Math.max(0, Math.min(start, ch.start)), end: Math.max(end, start + 0.03) };
  });
};

/** The time model's tokens as characters with times (seconds in the stretch): a piece of several characters shares its time evenly. */
const timedChars = (tokens, times, seconds) => {
  const chars = [];
  if (!times || times.length !== tokens.length) return chars;
  for (let i = 0; i < tokens.length; i += 1) {
    const token = String(tokens[i]);
    if (token.startsWith('<|')) continue;
    const start = times[i];
    const end = Math.min(i + 1 < times.length ? times[i + 1] : Math.min(seconds, start + LAST), start + LONGEST, seconds);
    const letters = [...token.normalize('NFKC')].filter((c) => /[\p{L}\p{N}']/u.test(c));
    letters.forEach((c, k) => chars.push({ c: c.toLowerCase(), start: start + ((end - start) * k) / letters.length, end: start + ((end - start) * (k + 1)) / letters.length, head: k === 0 && /^[\u2581 ]/.test(token) }));
  }
  return chars;
};

/** Index pairs of equal items on a longest common subsequence of two short lists. */
const matches = (a, b) => {
  const n = a.length, m = b.length, w = m + 1;
  const d = new Uint16Array((n + 1) * w);
  for (let i = n - 1; i >= 0; i -= 1) for (let j = m - 1; j >= 0; j -= 1) d[i * w + j] = a[i] === b[j] ? d[(i + 1) * w + j + 1] + 1 : Math.max(d[(i + 1) * w + j], d[i * w + j + 1]);
  const pairs = [];
  for (let i = 0, j = 0; i < n && j < m;) {
    if (a[i] === b[j]) { pairs.push([i, j]); i += 1; j += 1; } else if (d[(i + 1) * w + j] >= d[i * w + j + 1]) i += 1; else j += 1;
  }
  return pairs;
};

/**
 * The words of `text` (a character of Chinese, Japanese or Korean each; a run of Latin letters and digits each) with
 * the times of the characters they share with the time model. A word with no shared character lies between its timed
 * neighbours, evenly, and is marked with a lower confidence.
 */
const wordsOnClock = (text, chars, seconds) => {
  const units = text.normalize('NFKC').match(UNIT) || [];
  const flat = [];
  units.forEach((u, i) => { for (const c of u) flat.push({ i, c: c.toLowerCase() }); });
  const start = new Array(units.length).fill(null), end = new Array(units.length).fill(null);
  for (const [a, b] of matches(flat.map((x) => x.c), chars.map((x) => x.c))) {
    const i = flat[a].i;
    start[i] = start[i] === null ? chars[b].start : Math.min(start[i], chars[b].start);
    end[i] = end[i] === null ? chars[b].end : Math.max(end[i], chars[b].end);
  }
  const words = [];
  for (let i = 0; i < units.length;) {
    if (start[i] !== null) { words.push({ text: units[i], start: start[i], end: Math.max(end[i], start[i]), confidence: 1 }); i += 1; continue; }
    let j = i;
    while (j < units.length && start[j] === null) j += 1;
    const lo = words.length ? words[words.length - 1].end : 0;
    const hi = Math.max(lo, j < units.length ? start[j] : seconds);
    for (let k = i; k < j; k += 1) words.push({ text: units[k], start: lo + ((hi - lo) * (k - i)) / (j - i), end: lo + ((hi - lo) * (k - i + 1)) / (j - i), confidence: 0.5 });
    i = j;
  }
  return words;
};

/** The time model alone: its characters as words, Latin pieces joined into the word they spell. */
const wordsOfChars = (chars) => {
  const words = [];
  for (const ch of chars) {
    const last = words[words.length - 1];
    if (last && !CJK.test(ch.c) && !ch.head && !CJK.test(last.text)) { last.text += ch.c; last.end = ch.end; } else words.push({ text: ch.c, start: ch.start, end: ch.end, confidence: 1 });
  }
  return words;
};

/** What the words are mostly written in, when the caller did not say: by script, which is what the engine joins words by. */
const languageOf = (words) => {
  if (!words.length) return 'unknown';
  const count = (re) => words.filter((w) => re.test(w.text.trim())).length;
  const kana = count(/[\u3040-\u30ff]/), hangul = count(/[\uac00-\ud7af]/), han = count(/[\u3400-\u9fff]/), latin = count(/^[A-Za-z0-9']+$/);
  if (kana && kana + han >= latin) return 'ja';
  if (hangul > han && hangul >= latin) return 'ko';
  return han >= latin ? 'zh' : 'en';
};

const main = () => {
  const [audio, out, language] = process.argv.slice(2);
  if (!audio || !out) fail('usage: transcribe.cjs <audio.wav> <out.json> [language]');
  const home = process.env.POPOST_TRANSCRIBER_HOME;
  const state = home && fs.existsSync(path.join(home, 'state.json')) ? JSON.parse(fs.readFileSync(path.join(home, 'state.json'), 'utf8')) : null;
  if (!state) fail('The local transcriber is not prepared: run popost video transcriber prepare.');
  const sherpa = createRequire(path.join(home, 'package.json'))('sherpa-onnx-node');
  const threads = Math.max(1, Math.floor(Number(process.env.POPOST_TOOL_THREADS) || 4));
  const model = (...parts) => path.join(home, 'models', ...parts);
  const timer = new sherpa.OfflineRecognizer({
    featConfig: { sampleRate: RATE, featureDim: 80 },
    modelConfig: { senseVoice: { model: model(state.clock, 'model.int8.onnx'), language: '', useInverseTextNormalization: 0 }, tokens: model(state.clock, 'tokens.txt'), numThreads: threads, provider: 'cpu', debug: 0 },
  });
  const writer = state.text ? new sherpa.OfflineRecognizer({
    featConfig: { sampleRate: RATE, featureDim: 128 },
    modelConfig: { qwen3Asr: { convFrontend: model(state.text, 'conv_frontend.onnx'), encoder: model(state.text, 'encoder.int8.onnx'), decoder: model(state.text, 'decoder.int8.onnx'), tokenizer: model(state.text, 'tokenizer'), maxNewTokens: 256 }, numThreads: threads, provider: 'cpu', debug: 0 },
  }) : null;
  const hear = (recognizer, samples) => { const s = recognizer.createStream(); s.acceptWaveform({ samples, sampleRate: RATE }); recognizer.decode(s); return recognizer.getResult(s); };
  const samples = readWav(audio);
  const words = [];
  for (const stretch of stretches(sherpa, model('silero_vad.onnx'), samples, threads)) {
    const seconds = stretch.samples.length / RATE, t0 = stretch.start / RATE;
    const clock = hear(timer, stretch.samples);
    const chars = byTheSound(timedChars(clock.tokens || [], clock.timestamps || [], seconds), stretch.samples);
    const text = writer ? String(hear(writer, stretch.samples).text || '') : '';
    const found = writer && text.trim() ? wordsOnClock(text, chars, seconds) : wordsOfChars(chars);
    // A word in Latin letters starts with a space: the engine joins a piece without one to the word before it.
    for (const w of found) words.push({ text: (/^[A-Za-z0-9]/.test(w.text) ? ' ' : '') + w.text, start: Math.round((t0 + w.start) * 1000) / 1000, end: Math.round((t0 + Math.max(w.end, w.start + 0.02)) * 1000) / 1000, confidence: w.confidence });
  }
  fs.writeFileSync(out, JSON.stringify({ language: language || languageOf(words), words }));
};

main();
