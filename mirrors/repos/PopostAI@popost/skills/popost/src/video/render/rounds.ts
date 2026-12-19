/**
 * The rounds of a review (references/video-step-7-deliver.md), counted from the compares of the record of renders and
 * reviews (render/record.ts): a round is one state of the project's picture that was compared, and a shot that stays
 * among the worst with a similar score from round to round is named, so that it is fixed or written down with a reason
 * that holds. What compare's next says of the round comes from here.
 */
import type { CompareEntry } from './record';

/** Shot scores (0..1) this close in two rounds are the same: fixing what made a shot worst moves its score further. */
export const SIMILAR = 0.05;
/**
 * Rounds the review asks for at least, and at most (references/video-step-7-deliver.md). One round is enough when it
 * finds nothing to fix; a fix is always rendered and compared again, so every change is checked, and three rounds are
 * the most: a second round forced on a render that needed nothing, and a fourth, cost a render each without changing
 * what the viewer sees.
 */
export const ROUNDS = { least: 1, most: 3 } as const;
const roundsWord = (n: number): string => n + (n === 1 ? ' round' : ' rounds');

export interface StillWorst {
  shot: number;
  /** The first round of the run of rounds in which the shot was among the worst with a similar score, and that score. */
  since: number;
  then: number;
  now: number;
  by: string;
}

export interface RoundReview {
  round: number;
  /** This state of the project was compared before, by another render of it: the round does not advance. */
  again: boolean;
  stillWorst: StillWorst[];
}

/** The round of the last compare, and the shots that stayed worst with a similar score since an earlier round. */
export const roundsOf = (compares: readonly CompareEntry[]): RoundReview => {
  const current = compares.at(-1);
  if (!current) return { round: 0, again: false, stillWorst: [] };
  const order: string[] = [];
  for (const c of compares) if (!order.includes(c.picture)) order.push(c.picture);
  const roundOf = (c: CompareEntry): number => order.indexOf(c.picture) + 1;
  const round = roundOf(current);
  const earlier = compares.slice(0, -1);
  // The latest compare of each earlier round against the same reference: shot numbers are the reference's.
  const latest = new Map<number, CompareEntry>();
  for (const c of earlier) if (c.referenceHash === current.referenceHash && roundOf(c) < round) latest.set(roundOf(c), c);
  const stillWorst = current.worst.filter((w) => current.mean === undefined || w.score < current.mean).flatMap((w): StillWorst[] => {
    let since: { round: number; score: number } | undefined;
    for (let r = round - 1; r >= 1; r--) {
      const before = latest.get(r)?.worst.find((x) => x.shot === w.shot);
      if (!before || Math.abs(before.score - w.score) > SIMILAR) break;
      since = { round: r, score: before.score };
    }
    return since ? [{ shot: w.shot, since: since.round, then: since.score, now: w.score, by: w.by }] : [];
  });
  return { round, again: earlier.some((c) => c.picture === current.picture && c.video !== current.video), stillWorst };
};

const LOOK = 'look at each worst shot at full size (its look command: popost video look … --at …), fix it or write it down in the delivery notes with a reason that holds';
/** The reasons a difference may stay (references/video-step-7-deliver.md); anything else is fixed. */
const REASONS = 'the source lacks it, a tool or material is missing and the user was told, or the user asked for it; never "simplified", "no time", "the rounds are used up", "close enough" or "the effect is complex"';

/** What the round asks, for compare's next. */
export const roundNext = (r: RoundReview | undefined): string => {
  if (!r) {
    return LOOK.charAt(0).toUpperCase() + LOOK.slice(1) + ', render again and compare again: at least ' + roundsWord(ROUNDS.least) + '. Rounds are counted only for a video popost video render wrote from this working directory (or with the same POPOST_VIDEO_WORK), and this one is not in its record.';
  }
  const again = r.again ? 'Still round ' + r.round + ': this render shows the project as it was when it was compared in round ' + r.round + ' (no file that changes the picture changed). ' : '';
  const rounds = [...new Set(r.stillWorst.map((s) => s.since))];
  const many = r.stillWorst.length > 1;
  const still = r.stillWorst.length
    ? ' ' + rounds.map((k) => 'Still worst since round ' + k + ': ' + r.stillWorst.filter((s) => s.since === k).map((s) => 'shot ' + s.shot + ' (' + s.then + ' then, ' + s.now + ' now)').join(', ')).join('; ')
      + '. Fix ' + (many ? 'them' : 'it') + ' or write down why ' + (many ? 'they stay' : 'it stays') + '.'
    : '';
  if (r.round < ROUNDS.least) return again + 'Round ' + r.round + ' of at least ' + ROUNDS.least + ': ' + LOOK + ', render again and compare again.' + still;
  if (r.round < ROUNDS.most) return again + 'Round ' + r.round + ' (at least ' + ROUNDS.least + ', at most ' + ROUNDS.most + '): ' + LOOK + ' (' + REASONS + ').' + still + ' When every worst shot is fixed or written down so and review says deliverable, deliver this render; after a fix, render again and compare again (round ' + (r.round + 1) + ').';
  return again + 'Round ' + r.round + ', the last asked for: ' + LOOK + ' (' + REASONS + ').' + still + ' A worst shot neither fixed nor with such a reason, or anything review lists, is a failing check: stop and ask the user, showing what fails and its look pictures, and deliver only when they agree, with their words in the notes. A fix needs one more render and compare.';
};
