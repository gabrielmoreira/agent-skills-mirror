/** Default output rate; an explicit target rate is validated separately. */
export const HIGH_RATE = 40;

/** Rates a player expects; a measured rate within SNAP of one (a variable-rate source, 29.97, 58.65 / 2) becomes it. */
const STANDARD = [24, 25, 30, 50, 60];
const SNAP = 0.08;

export const projectFps = (sourceFps: number): number => {
  const fps = sourceFps > HIGH_RATE ? sourceFps / 2 : sourceFps;
  const near = STANDARD.find((s) => Math.abs(fps - s) <= s * SNAP && STANDARD.every((o) => Math.abs(fps - s) <= Math.abs(fps - o)));
  return near ?? Math.max(1, Math.round(fps));
};

/** Lock an output specification before converting any shots, events or speech to frames. */
export const targetFps = (sourceFps: number, requested?: number): number => {
  if (requested === undefined) return projectFps(sourceFps);
  if (!Number.isFinite(requested) || requested < 1 || requested > 120) throw new Error('Target fps must be a finite number from 1 to 120.');
  return requested;
};
