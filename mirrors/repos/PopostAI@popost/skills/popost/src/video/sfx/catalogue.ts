/**
 * The effects catalogue (assets/video/sfx/catalogue.json): free sound effects (CC0) by id, each with the cue names it
 * serves (the names scenes declare, page/contract.ts CUE_NAMES, and a few of its own), its length, the moment in it
 * that meets the event it marks ("sync", seconds from its start), its loudness, and where popost.ai's public storage
 * serves it with the sha256 of its bytes. Read from the installed package through the Runtime; nothing here fetches.
 */
import type { Runtime } from '../../runtime';

export const SFX_CATALOGUE = 'assets/video/sfx/catalogue.json';
/** Where an effect brought into a project lives, from the project directory: assets/sfx/<id>.<wav|m4a>. */
export const SFX_DIR = 'assets/sfx';

export interface SfxSound {
  id: string;
  /** The cue names it serves, the first the main one. */
  cues: string[];
  category: string;
  name: string;
  description: string;
  url: string;
  sha256: string;
  bytes: number;
  seconds: number;
  channels: number;
  /** Seconds from the start of the file to the moment that meets the event (a whoosh's middle, a pop's hit). */
  sync: number;
  meets: string;
  peak: number;
  loudness: { lufs: number; truePeakDb: number; tier: string };
  /** The gain (dB) it suits under a voice, besides the mix's own duck. */
  underVoiceDb: number;
  /** The lengths of the events it fits, in seconds: only a sound that spans a move (a whoosh, a riser, typing) has it. */
  fitsSeconds?: [number, number];
  licence: string;
}

export interface SfxCatalogue {
  format: 'popost-video-sfx';
  version: number;
  base: string;
  source: { name: string; version: string; homepage: string; commit: string; licence: string };
  sounds: SfxSound[];
}

/** The catalogue of the installed package; an error that says so when it is missing or not a catalogue. */
export const readSfxCatalogue = async (rt: Runtime): Promise<SfxCatalogue> => {
  const file = rt.path.join(rt.skillRoot, SFX_CATALOGUE);
  const raw = await rt.fs.readText(file).then((t) => JSON.parse(t) as Partial<SfxCatalogue>, () => undefined);
  if (raw?.format !== 'popost-video-sfx' || !Array.isArray(raw.sounds)) throw new Error('The effects catalogue (' + SFX_CATALOGUE + ') is missing from the installed package or is not a catalogue: reinstall popost.');
  return raw as SfxCatalogue;
};

export const soundById = (cat: SfxCatalogue, id: string): SfxSound | undefined => cat.sounds.find((s) => s.id === id);

/** The sounds that serve a cue name and are of a category (either may be left out), in catalogue order. */
export const findSounds = (cat: SfxCatalogue, o: { cue?: string; category?: string } = {}): SfxSound[] =>
  cat.sounds.filter((s) => (!o.cue || s.cues.includes(o.cue)) && (!o.category || s.category === o.category));

/** The extension of a sound's file, from its address: ".wav" or ".m4a". */
export const extOf = (s: SfxSound): string => /\.[a-z0-9]+$/i.exec(new URL(s.url).pathname)?.[0].toLowerCase() ?? '.wav';

/** Where a sound goes in a project, from the project directory. */
export const effectPath = (s: SfxSound): string => SFX_DIR + '/' + s.id + extOf(s);

/** The ids nearest to a wrong one (same first word), for an error's fix. */
export const nearIds = (cat: SfxCatalogue, id: string): string[] => {
  const head = id.split('-')[0] ?? id;
  const near = cat.sounds.filter((s) => s.id.startsWith(head) || s.cues.includes(head)).map((s) => s.id);
  return near.slice(0, 6);
};
