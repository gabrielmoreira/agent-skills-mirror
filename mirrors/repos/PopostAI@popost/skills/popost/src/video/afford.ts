/**
 * What an account can pay. A step popost.ai would do for credits (hearing a reference, listening to its sound,
 * measuring the speech of clips) must not stop the work that costs nothing: when the balance is known and below the
 * price, the step is left out and reported with the ways to add it, and everything local goes on. An account that can
 * pay is never treated this way: it sees the price first and pays with --confirm --max-credits N, as before. A balance
 * that cannot be read counts as one that can pay, so nothing changes when popost.ai does not answer.
 */
import type { Runtime } from '../runtime';
import { accountBalance, pricingPage } from './hosted-api';
import { PREPARE } from './speech/local';

/** A price the balance does not cover. */
export interface Short {
  readonly credits: number;
  readonly balance: number;
}

export const shortFor = (credits: number, balance: number | undefined): Short | undefined =>
  credits > 0 && balance !== undefined && balance < credits ? { credits, balance } : undefined;

/** The balance, read only when there is something to pay. */
export const balanceFor = async (rt: Runtime, credits: number): Promise<number | undefined> => (credits > 0 ? accountBalance(rt) : undefined);

export const shortText = (s: Short): string => 'it needs ' + s.credits + ' credit' + (s.credits === 1 ? '' : 's') + ' and the balance is ' + s.balance;

/** How to get speech heard without the credits for it, in the order to offer them: credits first. */
export const hearingWays = (rt: Runtime, o: { script?: string } = {}): string =>
  'Plans and credits: ' + pricingPage(rt) + ' . Give the user this address; buying is their choice (recommended: popost.ai then hears it, with nothing to install). Or run ' + PREPARE +
  ' once: the local transcriber hears on this machine with no account and no charge (a download of about 1 GB; --light about 170 MB, weaker on English words). ' +
  (o.script ?? 'Or go on without: take the lines from the captions or from the user.');
