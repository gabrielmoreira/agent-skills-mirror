/**
 * Captions and the words they show stay together. A fill draws every line where it is said ("captionShow": "all"):
 * in the clip that says it (a shot's footage, lengthened to hold its speech, or a clip laid over a shot), else in the
 * voice-over. Check holds any caption track against every word heard in the video, the voice's and the clips'.
 */
import { describe, expect, it } from 'vitest';
import { checkProject } from '../../src/video/project/check';
import { retarget, type RetargetPlan } from '../../src/video/retarget/index';
import type { CaptionCue, FootageInfo, Measure, Project, Track, WordsInfo } from '../../src/video/types';

const still = { kind: 'static' as const, zoomPerS: 0, panPerS: [0, 0] as [number, number], confidence: 1 };
const measure: Measure = {
  version: 1,
  source: { width: 1280, height: 720, fps: 30, frames: 300, duration: 10, hasAudio: true },
  boundaries: [{ frame: 90, kind: 'cut', start: 89, end: 90, confidence: 1 }, { frame: 200, kind: 'cut', start: 199, end: 200, confidence: 1 }],
  shots: [
    { index: 0, start: 0, end: 90, camera: still, background: '', palette: [], events: [] },
    { index: 1, start: 90, end: 200, camera: still, background: '', palette: [], events: [] },
    { index: 2, start: 200, end: 300, camera: still, background: '', palette: [], events: [] },
  ],
  rhythm: { step: 3, change: [] },
  signature: { every: 3, width: 16, height: 16, count: 0, data: '' },
};
// No caption of the reference was read: every beat is spoken only.
const beats = [{ start: 0, end: 90, shown: false }, { start: 90, end: 130, shown: false }, { start: 130, end: 200, shown: false }, { start: 200, end: 300, shown: false }];
const plan = (more: Partial<RetargetPlan> = {}): RetargetPlan => ({
  captions: ['Said by the host', 'Narrated before the inset', 'Said by the inset', 'Narrated at the end'],
  shots: [{ footage: 'assets/host.mp4' }, { color: '#101010', items: [{ video: 'assets/pip.mp4', box: [0.6, 0.6, 0.3, 0.3], span: [0.4, 1] }] }, { color: '#202020' }],
  sound: 'assets/voice.m4a', ...more,
});
const input = (more: Partial<RetargetPlan> = {}) => ({
  measure, beats, plan: plan(more), dialogue: [0, 2], wordsFile: 'assets/voice.words.json',
  spoken: { frames: [0, 36, 0, 60] },
  footage: { 'assets/host.mp4': { fps: 30, frames: 300 }, 'assets/pip.mp4': { fps: 30, frames: 120 } },
  // The host's clip speaks until 8 s: its 3 s shot is lengthened by 5 s. The inset says its line 0.5 to 1.5 s into itself.
  clipSpeech: {
    'assets/host.mp4': { spans: [[1, 8] as const], heard: true, beats: { 0: { at: 1, to: 8 } } },
    'assets/pip.mp4': { spans: [[0.5, 1.5] as const], heard: true, beats: { 2: { at: 0.5, to: 1.5 } } },
  },
});
const captions = (tracks: Track[] | undefined): CaptionCue[] => { const t = (tracks ?? []).find((x) => x.id === 'captions'); return t && t.type === 'caption' ? t.cues : []; };

describe('a fill draws every line where it is said', () => {
  it('draws nothing for a reference whose captions were not read, and says how to draw them', () => {
    const r = retarget(input());
    expect(r.problems.filter((p) => p.level === 'error')).toEqual([]);
    expect(captions(r.project?.tracks)).toEqual([]);
    expect(r.notes.join(' ')).toContain('"captionShow": "all"');
  });

  it('with captionShow all: clip lines on the clips\' own speech, narrated lines on the voice, after a lengthened shot too', () => {
    const r = retarget(input({ captionShow: 'all' }));
    expect(r.problems.filter((p) => p.level === 'error')).toEqual([]);
    const cues = captions(r.project?.tracks), segs = r.project?.segments ?? [];
    expect(cues.map((c) => c.text)).toEqual(plan().captions);
    // The host's shot holds its speech: 8 s and a tail, not the reference's 3 s.
    expect(segs[0]?.frames).toBeGreaterThanOrEqual(240);
    expect(cues[0]?.during).toMatchObject({ from: 30, to: 240 });
    // The narrated lines lie where the voice's lines are laid (the sound track's lines), 5 s later than a linear scale would put them.
    const sound = r.project?.tracks.find((t) => t.id === 'sound');
    const lines = sound?.type === 'audio' ? sound.lines ?? [] : [];
    expect(lines.length).toBe(2);
    expect(cues[1]?.during.from).toBe(lines[0]?.[0]);
    expect(cues[3]?.during.from).toBe(lines[1]?.[0]);
    expect(lines[0]?.[0]).toBeGreaterThanOrEqual(240);
    // The inset's line lies where the inset says it: its start in the shot, and 0.5 s into the clip.
    const shot2 = segs[0]?.frames ?? 0, pip = r.project?.tracks.find((t) => t.id === 'shot-02-video-1');
    const pipFrom = pip && 'during' in pip ? pip.during?.from ?? 0 : 0;
    expect(cues[2]?.during.from).toBe(shot2 + pipFrom + 15);
    // In order, none over another.
    cues.forEach((c, i) => { if (i) expect(c.during.from ?? 0).toBeGreaterThanOrEqual(cues[i - 1]?.during.to ?? 0); });
    expect(r.project?.tracks.find((t) => t.id === 'captions')).toMatchObject({ box: [0.08, expect.any(Number), 0.84, expect.any(Number)] });
  });

  it('refuses another value', () => {
    expect(retarget(input({ captionShow: 'yes' as never })).problems).toMatchObject([{ level: 'error', at: 'captionShow' }]);
  });
});

// A 30 s video: a speaking clip for 10 s, then 20 s under a voice-over. Words: one unit each, 10 frames apart.
const words = (texts: string[], first: number, step = 10): WordsInfo => ({ fps: 30, tokens: texts.map((text, k) => ({ text, start: first + k * step, end: first + k * step + 8, confidence: 1, matched: true })) });
const CLIP = ['alpha', 'bravo', 'charlie', 'delta', 'echo', 'foxtrot'];
const VOICE = ['golf', 'hotel', 'india', 'juliet', 'kilo', 'lima', 'mike', 'november', 'oscar', 'papa', 'quebec', 'romeo'];
const FACTS: Record<string, FootageInfo> = { host: { width: 320, height: 180, fps: 30, frames: 300, hasAudio: true } };
const TABLE: Record<string, WordsInfo> = { host: words(CLIP, 30, 30), voice: words(VOICE, 330, 40) };
// Cues of three words each: two in the clip (frames 30-120, 120-210), four in the voice (330.., 450.., 570.., 690..).
const cueAt = (text: string, from: number, to: number): CaptionCue => ({ text, during: { segment: 'shot-01', from, to } });
const synced = (): CaptionCue[] => [
  cueAt('alpha bravo charlie', 30, 118), cueAt('delta echo foxtrot', 120, 208),
  cueAt('golf hotel india', 330, 448), cueAt('juliet kilo lima', 450, 568), cueAt('mike november oscar', 570, 688), cueAt('papa quebec romeo', 690, 780),
];
const project = (cues: CaptionCue[]): Project => ({
  version: 1, canvas: { width: 320, height: 180, fps: 30 },
  materials: [{ id: 'host', kind: 'video', file: 'assets/host.mp4' }, { id: 'voice', kind: 'audio', file: 'assets/voice.m4a', words: 'assets/voice.words.json' }],
  segments: [{ id: 'shot-01', frames: 300, base: { material: 'host', audio: 0 } }, { id: 'shot-02', frames: 600, base: { color: '#101010' } }],
  tracks: [{ id: 'sound', type: 'audio', material: 'voice', role: 'voice' }, { id: 'captions', type: 'caption', box: [0.08, 0.8, 0.84, 0.12], cues }],
});
const drift = (p: Project) => checkProject(p, { footage: FACTS, words: TABLE }).filter((x) => /heard at/.test(x.message));
const early = (cues: CaptionCue[], which: number[], by = 90): CaptionCue[] => cues.map((c, n) => (which.includes(n) ? cueAt(c.text, (c.during.from ?? 0) - by, (c.during.to ?? 0) - by) : c));

describe('check holds captions against every word heard', () => {
  it('passes captions laid on the clip\'s and the voice\'s words, with no "words" on the track', () => {
    expect(drift(project(synced()))).toEqual([]);
  });

  it('refuses three cues in a row shown 3 s before their words, naming the first and where it is heard', () => {
    const found = drift(project(early(synced(), [2, 3, 4, 5])));
    expect(found.map((p) => p.level)).toEqual(['error']);
    expect(found[0]?.at).toBe('tracks[1].cues[2].during');
    expect(found[0]?.message).toMatch(/Cue 2 \("golf hotel india"\).*shown at 8\.00-11\.93 s.*heard at 11\.00-13\.93 s \(\+3\.00 s\).*4 cues in a row/);
    expect(found[0]?.fix).toContain('"captionShow": "all"');
  });

  it('refuses drift in a clip\'s lines too: the words measured in the clip count', () => {
    const cues = early(synced(), [0, 1], -150).concat();
    const found = drift(project([...cues.slice(0, 2), ...early(synced(), [2], -100).slice(2)]));
    expect(found.map((p) => p.level)).toEqual(['error']);
  });

  it('only warns of one cue off its words, and of nothing for a line that is heard nowhere', () => {
    const one = drift(project(early(synced(), [3])));
    expect(one.map((p) => p.level + ' ' + p.at)).toEqual(['warning tracks[1].cues[3].during']);
    const title = synced().map((c, n) => (n === 3 ? cueAt('Popost Studio', c.during.from ?? 0, c.during.to ?? 0) : c));
    expect(drift(project(title))).toEqual([]);
  });
});
