/**
 * A shadow under outlined caption letters (text/shadow.ts), on lines drawn into pixel buffers (caption-synth.ts):
 * - read where lines sit over a light picture, white letters over a white page included, with its direction, and
 *   the captions of a fill cast it at the measured offset;
 * - sharp outlines with no shadow, and a video whose lines all sit over dark footage, give none.
 */
import { describe, expect, it } from 'vitest';
import { captionStyle } from '../../src/video/retarget/caption-look';
import { lookOf } from '../../src/video/text/look';
import type { CaptionLook } from '../../src/video/text/index';
import type { Rgb } from '../../src/video/text/frame';
import { drawLine, movingGround, type SynthStyle } from './caption-synth';

const LINES = ['THE FIRST LINE HERE', 'ANOTHER ONE COMES', 'AND THEN A THIRD', 'MORE WORDS FOLLOW', 'STILL ONE MORE', 'THE LAST OF THEM', 'BUT ONE CAME AFTER', 'AND THIS ONE'];
const WHITE: Rgb = [255, 255, 255];
const BLACK: Rgb = [0, 0, 0];
/** Dark footage behind most lines, a light picture behind every second, or a white page behind every third. */
const half = (k: number): ((x: number, y: number) => Rgb) => (k % 2 ? movingGround(k, 200, 40) : movingGround(k, 40, 30));
const page = (k: number): ((x: number, y: number) => Rgb) => (k % 3 ? movingGround(k, 40, 30) : () => [250, 250, 250]);
const dark = (k: number): ((x: number, y: number) => Rgb) => movingGround(k, 40, 30);
const outlined = (glyph: number, shadow?: SynthStyle['shadow']): SynthStyle => ({ fill: WHITE, outline: { color: BLACK, width: glyph * 0.06 }, ...(shadow ? { shadow } : {}) });

const look = (style: SynthStyle, ground: (k: number) => (x: number, y: number) => Rgb, glyph: number, soften: number): CaptionLook | undefined => {
  const made = LINES.map((text, k) => drawLine({ text, glyph, style, ground: ground(k), width: 640, soften }));
  return lookOf(made.map((m) => m.frame), made.map((m) => m.box), LINES);
};
const show = (l: unknown): string => JSON.stringify(l);

describe('the shadow under outlined caption letters', () => {
  for (const [glyph, soften] of [[40, 0], [40, 2], [30, 1]] as const) {
    it('reads a shadow cast down and to the right over light pictures, ' + glyph + ' px, softened ' + soften, () => {
      const l = look(outlined(glyph, { color: BLACK, dx: 1, dy: 3, blur: 3 }), half, glyph, soften);
      expect(l?.kind, show(l)).toBe('outline');
      expect(l?.shadow?.y, show(l)).toBeGreaterThan(0.03);
      expect(l?.shadow?.x ?? 0, show(l)).toBeGreaterThanOrEqual(0);
      expect(l?.shadow?.blur, show(l)).toBeGreaterThan(0);
    });
    it('reads none under a sharp outline, ' + glyph + ' px, softened ' + soften, () => {
      const l = look(outlined(glyph), half, glyph, soften);
      expect(l?.kind, show(l)).toBe('outline');
      expect(l?.shadow, show(l)).toBeUndefined();
    });
  }

  it('reads it over a white page too, where the letters have the page\'s colour', () => {
    // The shadow is read from the outline's cores, not from the fill, which a page of its colour can hide.
    const l = look(outlined(40, { color: BLACK, dx: 1, dy: 3, blur: 3 }), page, 40, 1);
    expect(l?.shadow?.y, show(l)).toBeGreaterThan(0.03);
  });

  it('says nothing when every line sits over dark footage, where a dark shadow cannot be seen', () => {
    const l = look(outlined(40, { color: BLACK, dx: 1, dy: 3, blur: 3 }), dark, 40, 1);
    expect(l?.shadow?.blur, show(l)).toBeUndefined();
  });

  it('gives the captions of a fill the measured shadow, and the soft default without a measurement', () => {
    const measured: CaptionLook = { kind: 'outline', color: '#ffffff', samples: 12, outline: { color: '#000000' }, shadow: { confidence: 1, x: 0.06, y: 0.04, blur: 0.13 } };
    expect(captionStyle(measured, {}, 0.05).shadow).toEqual({ color: '#000000', blur: 0.13, x: 0.06, y: 0.04 });
    expect(captionStyle(measured, { captionOutline: '#222222' }, 0.05).shadow).toEqual({ color: '#222222', blur: 0.13, x: 0.06, y: 0.04 });
    const told: CaptionLook = { kind: 'outline', color: '#ffffff', samples: 12, outline: { color: '#000000' }, shadow: { confidence: 1 } };
    expect(captionStyle(told, {}, 0.05).shadow).toEqual({ color: '#000000', blur: 0.3, x: 0, y: 0.05 });
  });
});
