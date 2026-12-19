/** CSS helpers the page's builders share: numbers, elements, and how a part of a text looks. */
import type { ResolvedTextStyle, TextSpanStyle } from '../types';
import { objectPosition } from '../timeline/clock';

export const n4 = (v: number): string => String(Math.round(v * 1e4) / 1e4);
export const px = (v: number): string => n4(v) + 'px';

/** A picture's own size and the size of the box it is drawn in, in the same units (pixels). */
export interface Placement { width: number; height: number; boxWidth: number; boxHeight: number; fit: 'cover' | 'contain' }

/**
 * object-position of a picture with a focus (types.ts Focus): the crop centred on that point of the picture, clamped at
 * its edges (timeline/clock.ts fitRect). Nothing for the middle, the browser's default, nor while the picture's size is
 * not known yet (a picture is placed once it is decoded, dom.ts placeFocus).
 */
export const focusCss = (focus: readonly [number, number] | undefined, at: Placement | undefined): string => {
  if (!focus || !at || !(at.width > 0 && at.height > 0 && at.boxWidth > 0 && at.boxHeight > 0)) return '';
  const [x, y] = objectPosition(at.width, at.height, at.boxWidth, at.boxHeight, at.fit, [focus[0], focus[1]]);
  return 'object-position:' + n4(x * 100) + '% ' + n4(y * 100) + '%;';
};

export const element = <K extends keyof HTMLElementTagNameMap>(doc: Document, tag: K, css: string, parent: Element): HTMLElementTagNameMap[K] => {
  const el = doc.createElement(tag);
  el.style.cssText = css;
  parent.appendChild(el);
  return el;
};

/** A background behind characters; edges: which outer sides get the padding and the rounded corners. */
export const backgroundCss = (bg: NonNullable<ResolvedTextStyle['background']>, size: number, left: boolean, right: boolean): string => {
  const pad = (bg.padding ?? 0.3) * size;
  const rad = (bg.radius ?? 0) * size;
  return 'background:' + bg.color + ';padding:' + [pad, right ? pad : 0, pad, left ? pad : 0].map(px).join(' ') +
    ';border-radius:' + [left ? rad : 0, right ? rad : 0, right ? rad : 0, left ? rad : 0].map(px).join(' ') + ';';
};

/** Colour, weight and slant of characters set by a span. */
export const spanCss = (span: TextSpanStyle | undefined): string =>
  !span ? '' : (span.color ? 'color:' + span.color + ';' : '') + (span.weight ? 'font-weight:' + span.weight + ';' : '') +
    (span.italic !== undefined ? 'font-style:' + (span.italic ? 'italic' : 'normal') + ';' : '');
