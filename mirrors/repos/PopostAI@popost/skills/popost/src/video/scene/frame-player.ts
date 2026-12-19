/**
 * A scene that plays a clip's frames itself: it loads a long run of pictures numbered one after another from one folder
 * (f000.jpg, f001.jpg, ...), the frames of a clip drawn one by one. Those frames are not in step with the video's (a
 * clip of another frame rate repeats some of them unevenly, and nothing interpolates), what is drawn over them is timed
 * by the scene's own clock and slips against the picture, and every scene that loads them loads them all. Footage is a
 * base or a video item, and what lies over it is an overlay (types.ts Overlay). Read from the files the page asked for
 * (render/session.ts served), so pictures a script creates are found too.
 */
import { warning } from '../project/check-common';
import type { Problem } from '../types';

/** A run of at least this many numbered pictures is a clip's frames (a second of a 24 fps clip), not a sprite or a gallery. */
export const FRAME_RUN = 24;

const NUMBERED = /^(.*?)(\d+)\.(png|jpe?g|webp|avif|gif|bmp)$/i;

/** One run: the folder (from the project directory), its first and last picture, and how many follow one another. */
export interface FrameRun { dir: string; first: string; last: string; count: number }

/** The longest runs of consecutively numbered pictures, per folder and name, of at least FRAME_RUN; the engine's own frames (.cache) left out. */
export const frameRuns = (files: readonly string[]): FrameRun[] => {
  const groups = new Map<string, { dir: string; names: Map<number, string> }>();
  for (const file of files) {
    if (file.startsWith('.cache/') || file.startsWith('.')) continue;
    const slash = file.lastIndexOf('/');
    const dir = slash < 0 ? '' : file.slice(0, slash), name = file.slice(slash + 1);
    const m = NUMBERED.exec(name);
    if (!m) continue;
    const key = dir + '\u0000' + (m[1] ?? '') + '\u0000' + (m[3] ?? '').toLowerCase();
    const group = groups.get(key) ?? { dir, names: new Map<number, string>() };
    group.names.set(Number(m[2]), name);
    groups.set(key, group);
  }
  return [...groups.values()].flatMap(({ dir, names }) => {
    const numbers = [...names.keys()].sort((a, b) => a - b);
    let best = { from: 0, count: 0 }, from = 0;
    numbers.forEach((n, i) => {
      if (i > 0 && n !== (numbers[i - 1] as number) + 1) from = i;
      if (i - from + 1 > best.count) best = { from, count: i - from + 1 };
    });
    if (best.count < FRAME_RUN) return [];
    return [{ dir, first: names.get(numbers[best.from] as number) ?? '', last: names.get(numbers[best.from + best.count - 1] as number) ?? '', count: best.count }];
  });
};

/** The warning of one run, at the scene that names its folder (at, src), or at the scenes in general when none does. */
export const framePlayerProblem = (run: FrameRun, scene: { at: string; src: string } | undefined): Problem =>
  warning(scene?.at ?? 'segments', (scene ? 'The scene "' + scene.src + '"' : 'A scene') + ' loads ' + run.count + ' pictures numbered one after another (' + (run.dir ? run.dir + '/' : '') + run.first + ' … ' + run.last + '): it plays the frames of a clip itself. A scene never plays a clip: the frames are not shown in step with the video\'s (a clip of another frame rate repeats some of them unevenly), whatever is drawn over them slips against the picture, and every scene that loads them loads them all.',
    'Show the clip as footage: the segment\'s base { "material": "<id of the video material>", "in": <its first source frame> } (or a video item, for a window), with "resample": "interpolate" when its rate is not the canvas\'s and it moves steadily; and draw what lies over it (a box that follows an object, a title, a pointer) in an overlay on that base: "overlay": { "scene": "scenes/<name>.html" }, which is told on every frame which source frame is on screen (references/video-overlays.md).');
