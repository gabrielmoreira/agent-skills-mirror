/**
 * The references are a small wiki an agent reads a page at a time: video.md holds the rules and the index (the steps,
 * each a page of its own, and every other video page with when to open it). Every video page is in that index, every
 * relative link and anchor of the references and SKILL.md reaches what it names, a step page links back and to its
 * neighbours, and no hand-written page grows past what an agent should read at once.
 */
import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { PACKAGE_ROOT } from '../../src/testing/memory';

const REF = path.join(PACKAGE_ROOT, 'references');
const MAX_LINES = 450;
/** Pages allowed past MAX_LINES, with the reason: split one when it grows. */
const LONG: Record<string, string> = {
  'video-effects.md': 'generated from the catalogue, and searched with scene example --search rather than read',
  'video-tools.md': 'the table of common failures; split it by tool when it grows',
};

const pages = async (): Promise<Record<string, string>> => {
  const names = (await readdir(REF)).filter((f) => f.endsWith('.md'));
  const texts = await Promise.all(names.map((f) => readFile(path.join(REF, f), 'utf8')));
  return { ...Object.fromEntries(names.map((f, i) => ['references/' + f, texts[i] ?? ''])), 'SKILL.md': await readFile(path.join(PACKAGE_ROOT, 'SKILL.md'), 'utf8') };
};

/** A heading's anchor as GitHub writes it. */
const slug = (heading: string): string => heading.trim().toLowerCase().replace(/[^\p{L}\p{N}\s_-]/gu, '').replace(/\s/g, '-');
const anchors = (text: string): Set<string> => new Set(text.split('\n').filter((l) => /^#{1,6} /.test(l)).map((l) => slug(l.replace(/^#+ /, ''))));
const links = (text: string): string[] => [...text.replace(/```[\s\S]*?```/g, '').matchAll(/\]\(([^)\s]+)\)/g)].map((m) => m[1] ?? '').filter((t) => !/^(https?|mailto):/.test(t));

describe('the references as a wiki', () => {
  it('video.md lists every step page and every other video page, each once, and only pages that are there', async () => {
    const all = await pages();
    const hub = all['references/video.md'] ?? '';
    const video = Object.keys(all).filter((f) => /^references\/video-.*\.md$/.test(f)).map((f) => f.replace('references/', '')).sort();
    const listed = [...hub.matchAll(/^\| (?:\d \| )?\[[^\]]+\]\((video-[^)#]+\.md)\)/gm)].map((m) => m[1] ?? '').sort();
    expect(listed).toEqual(video);
    expect(video.filter((f) => /^video-step-\d-/.test(f))).toHaveLength(8);
  });

  it('every relative link of the references and SKILL.md reaches a file, and its anchor a heading there', async () => {
    const all = await pages();
    const broken: string[] = [];
    for (const [from, text] of Object.entries(all)) {
      const dir = path.posix.dirname(from);
      for (const target of links(text)) {
        const [file = '', anchor] = target.split('#');
        const to = file ? path.posix.normalize(path.posix.join(dir, file)) : from;
        const there = all[to] ?? (await readFile(path.join(PACKAGE_ROOT, to), 'utf8').catch(() => undefined));
        if (there === undefined) broken.push(from + ': ' + target);
        else if (anchor && to.endsWith('.md') && !anchors(there).has(anchor)) broken.push(from + ': ' + target + ' (no such heading)');
      }
    }
    expect(broken).toEqual([]);
  });

  it('a step page links back to video.md and to the steps before and after it', async () => {
    const all = await pages();
    const steps = Object.keys(all).filter((f) => /^references\/video-step-\d-/.test(f)).sort();
    steps.forEach((f, n) => {
      const head = (all[f] ?? '').split('\n').slice(0, 4).join('\n');
      expect(head, f).toMatch(new RegExp('^# Step ' + n + '\\. '));
      expect(head, f).toContain('](video.md)');
      if (n > 0) expect(head, f).toContain('](' + steps[n - 1]?.replace('references/', '') + ')');
      if (n < steps.length - 1) expect(head, f).toContain('](' + steps[n + 1]?.replace('references/', '') + ')');
    });
  });

  it('no hand-written page is longer than an agent should read at once', async () => {
    const all = await pages();
    const long = Object.entries(all).filter(([f, t]) => t.split('\n').length > MAX_LINES && !LONG[f.replace('references/', '')]).map(([f, t]) => f + ': ' + t.split('\n').length + ' lines');
    expect(long).toEqual([]);
  });
});
