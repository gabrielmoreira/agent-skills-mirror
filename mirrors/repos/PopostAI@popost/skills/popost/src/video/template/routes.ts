/**
 * How each thing of a mixed shot is made. On a designed ground (flat colour, lettering, drawn shapes) a reference may
 * also show something photographed or rendered: a hand, a key ring, a product that turns. Code draws the first kind
 * exactly and the second kind badly, a video model the other way round. So the reading says of each layer what it is
 * made of ("matter") and what a living thing works on ("worksOn"), and the Agent decides each such shot from that:
 * a thing that only shares the page is a clip under drawn lettering; a thing that pulls, rolls or turns the lettering
 * is made together with it from the reference's own span, because made apart the two never touch. The decision is
 * recorded (routes-record.ts) before a fill. Drawing a living thing in code is the one choice left to the user.
 *
 * Filmed footage and flat motion graphics have one sensible method, so nothing is asked of them. Pure.
 */
import { warning } from '../project/check-common';
import type { Problem } from '../types';
import type { Matter } from '../elements/types';
import type { Template, TemplateLayer } from './types';

/**
 * scene: drawn in code. picture: a still picture moved as a layer. clip: a generated clip under the drawn layers.
 * follow: a generated clip that re-makes the reference's own span (media/reference-span.ts), lettering and all.
 */
export const METHODS = ['scene', 'picture', 'clip', 'follow'] as const;
export type Method = (typeof METHODS)[number];
export const METHOD_OF: Readonly<Record<Matter, Method>> = { flat: 'scene', still: 'picture', live: 'clip' };

export interface ShotRoute {
  /** From 1. */
  shot: number;
  seconds: number;
  layout: string;
  /** The living things in it, as the reading names them. */
  live: { id: string; what: string; worksOn?: string[] }[];
  /** The method each layer's matter suits, flat layers left out. */
  layers: { id: string; matter: Matter; method: Method }[];
  recommended: Extract<Method, 'clip' | 'follow'>;
  /** Why, for the record and for the user. */
  why: string;
  /** A person is in sight: never "follow". */
  person?: true;
}

const shown = (l: TemplateLayer): string => (l.content ?? l.look).replace(/\s+/g, ' ').trim().slice(0, 120);

/** The shots of a template whose method is to be decided: a living thing on a designed ground. A person in sight is never followed: the clip would show the creator's face. */
export const openRoutes = (t: Template): ShotRoute[] =>
  t.shots.flatMap((s, k): ShotRoute[] => {
    const e = s.elements;
    if (!e || e.frame === 'full') return [];
    const layers = [...e.design, ...e.content];
    const live = layers.filter((l) => l.matter === 'live');
    // Without a ground or a frame that is drawn, the shot is footage: a clip is the only method.
    if (!live.length || !layers.some((l) => (l.kind === 'ground' || l.kind === 'frame') && l.matter !== 'live')) return [];
    const worked = live.some((l) => l.worksOn?.some((id) => layers.some((x) => x.id === id && x.matter !== 'live')));
    const person = live.some((l) => l.kind === 'person');
    return [{
      shot: k + 1, seconds: Number((s.frames / t.canvas.fps).toFixed(2)), layout: e.layout, live: live.map((l) => ({ id: l.id, what: shown(l), ...(l.worksOn?.length ? { worksOn: l.worksOn } : {}) })),
      layers: layers.flatMap((l) => (l.matter && l.matter !== 'flat' ? [{ id: l.id, matter: l.matter, method: METHOD_OF[l.matter] }] : [])),
      recommended: worked && !person ? 'follow' : 'clip',
      why: !worked ? 'it only shares the page with the lettering' : person ? 'it works on the lettering, but a person is in sight and the reference would bring their face along' : 'it works on the lettering, and the two stay together only when they are made together',
      ...(person ? { person: true as const } : {}),
    }];
  });

/** What a filled shot shows of a method: a clip or a picture as its base or among its items. */
const shows = (shot: unknown, method: Method): boolean => {
  const s = (typeof shot === 'object' && shot !== null ? shot : {}) as { footage?: unknown; picture?: unknown; items?: unknown };
  const items = (Array.isArray(s.items) ? s.items : []) as { video?: unknown; image?: unknown }[];
  if (method === 'clip' || method === 'follow') return typeof s.footage === 'string' || items.some((i) => typeof i?.video === 'string');
  return method === 'scene' || shows(shot, 'clip') || typeof s.picture === 'string' || items.some((i) => typeof i?.image === 'string');
};

/** The shots a fill makes with less than the chosen method: the user chose a clip and the fill draws it. */
export const routeFillProblems = (routes: readonly ShotRoute[], chosen: Readonly<Record<string, Method>>, shots: unknown): Problem[] =>
  routes.flatMap((r) => {
    const method = chosen[String(r.shot)];
    const shot: unknown = Array.isArray(shots) ? shots[r.shot - 1] : undefined;
    if (!method || shot === undefined || shows(shot, method)) return [];
    return [{
      ...warning('shots[' + (r.shot - 1) + ']', 'Shot ' + r.shot + ' was agreed to show ' + r.live.map((l) => l.what).join(', ') + ' as ' + (method === 'picture' ? 'a picture' : 'a generated clip') + ', and the fill draws it in code.',
        method !== 'picture'
          ? 'Make the clip (popost video materials) and fill the shot with it: "footage" with the lettering and shapes as its "overlay", or a scene with the clip among its "items". To draw it in code instead, ask the user and record their words: popost video routes confirm.'
          : 'Fill the shot with the picture ("picture" with an "overlay", or among its "items"), or ask the user and record their words: popost video routes confirm.'),
      level: 'error' as const,
    }];
  });
