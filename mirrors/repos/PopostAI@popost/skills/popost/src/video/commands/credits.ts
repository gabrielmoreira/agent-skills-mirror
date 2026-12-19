/**
 * --confirm --max-credits N of the `popost video` commands that may pay popost.ai (transcript, describe, readback,
 * retarget --speak, template fill --speak, plan --voice, voice speak, music make, upscale make; materials and generate for clips and pictures),
 * as images are paid: the price first (free quotes), then the user's agreement, then the work within N. N is what is
 * left of the one budget the user agreed to for the whole video; every paid command prints chargedCredits.
 */
import type { OptionSpec, ParsedArgs } from '../../args';
import type { Runtime } from '../../runtime';
import { creditsHelpEn } from '../../providers/api-errors';
import { accountBalance, pricingPage } from '../hosted-api';
import { PriceNotAgreed, Wallet, type PriceItem } from '../wallet';
import { VideoCommandError } from './shared';

export const CREDIT_OPTIONS: readonly OptionSpec[] = [
  { flag: '--confirm', kind: 'flag', help: 'the user agreed to the price this command printed without it (exit code 3), or it fits what is left of the budget they agreed to for this video: popost.ai may charge, within --max-credits' },
  { flag: '--max-credits', kind: 'int', metavar: 'N', help: 'with --confirm: the most this whole command may spend, in credits (what is left of the budget of the video)' },
];

const NEXT =
  'Nothing was charged. When these credits fit what is left of the budget the user agreed to for this video, run the same command again with --confirm --max-credits <what is left>; otherwise show the user the credits (and the balance) and run it so once they agree.';

export const OVER =
  'This costs more than --max-credits, what is left of the agreed budget; nothing was charged. Show the user the credits (and the balance), and run the same command again with --confirm --max-credits N (N at least the credits) only once they agree to more.';

/**
 * Generated music and the separation of a clip's music: used only when the user asked for them, and paid only after the
 * user has seen this very price and said yes. A budget agreed for the video never covers them.
 */
export const AGREED_OPTION: OptionSpec = { flag: '--agreed', metavar: 'WORDS', help: 'with --confirm: the user\'s own words that said yes to the price this command printed without it. Their request is not that answer, and the budget agreed for the video does not cover this' };

const NEXT_AGREED =
  'Nothing was charged. Show the user exactly these credits (and the balance) and wait for their answer: the budget agreed for this video does not cover it. Only once they say yes, run the same command again with --confirm --max-credits N (N at least the credits) --agreed "<their words>". Without a yes, go on without it.';

const same = (a: string, b: string): boolean => a.trim().toLowerCase() === b.trim().toLowerCase();

/** The wallet of a command the user has to agree to by itself (AGREED_OPTION); request: their words that asked for it. */
export const agreedWallet = async (rt: Runtime, args: ParsedArgs, items: readonly PriceItem[], request?: string): Promise<{ wallet: Wallet; agreed?: string }> => {
  const agreed = args.string('agreed')?.trim();
  const answered = Boolean(agreed) && !(request !== undefined && same(agreed as string, request));
  const credits = items.reduce((n, i) => n + i.credits, 0);
  if (credits > 0 && args.flag('confirm') && !answered) {
    ceilingOf(args);
    const balance = await accountBalance(rt);
    throw new PriceNotAgreed({ credits, ...(balance !== undefined ? { balance } : {}), items: [...items] }, NEXT_AGREED);
  }
  const wallet = await walletFor(rt, args, items).catch((e: unknown) => {
    throw e instanceof PriceNotAgreed ? new PriceNotAgreed(e.confirm, e.confirm.maxCredits === undefined ? NEXT_AGREED : OVER_AGREED) : e;
  });
  return { wallet, ...(answered ? { agreed: agreed as string } : {}) };
};

export const OVER_AGREED =
  'This costs more than --max-credits; nothing was charged. Show the user these credits (and the balance), and run the same command again with --confirm --max-credits N (N at least the credits) --agreed "<their words>" only once they say yes to them.';

/** The ceiling of a command: --max-credits after --confirm; undefined without --confirm. Checks the two go together. */
export const ceilingOf = (args: ParsedArgs): number | undefined => {
  const confirmed = args.flag('confirm');
  const max = args.number('max-credits');
  if (max !== undefined && max < 0) throw new VideoCommandError('--max-credits is a number of credits, 0 or more.');
  if (confirmed && max === undefined) throw new VideoCommandError('--confirm needs --max-credits N: the most this command may spend, in credits.');
  return confirmed ? max : undefined;
};

/**
 * The wallet of a command that will ask for `items`. Nothing to pay: a wallet of --max-credits (0 without --confirm).
 * Else, in this order: a balance known to be short is INSUFFICIENT_CREDITS; without --confirm, or above --max-credits,
 * PriceNotAgreed (exit code 3, nothing charged). Nothing has been made then.
 */
export const walletFor = async (rt: Runtime, args: ParsedArgs, items: readonly PriceItem[]): Promise<Wallet> => {
  const max = ceilingOf(args);
  const credits = items.reduce((n, i) => n + i.credits, 0);
  if (credits === 0) return new Wallet(max ?? 0);
  const balance = await accountBalance(rt);
  if (balance !== undefined && balance < credits)
    throw new VideoCommandError('Not enough credits: this needs ' + credits + ' credits and the balance is ' + balance + '. Nothing was charged; popost account shows the balance. ' + creditsHelpEn(pricingPage(rt)) + '. [INSUFFICIENT_CREDITS]');
  const price = { credits, ...(balance !== undefined ? { balance } : {}), items: [...items] };
  if (max === undefined) throw new PriceNotAgreed(price, NEXT);
  if (credits > max) throw new PriceNotAgreed({ ...price, maxCredits: max }, OVER);
  return new Wallet(max);
};
