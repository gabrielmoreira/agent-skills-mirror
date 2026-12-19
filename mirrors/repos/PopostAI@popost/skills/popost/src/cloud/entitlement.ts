/**
 * What the connected account may export, for the paid options of the local editors (the image editor's resolutions and
 * formats, the Studio's resolutions above 1080p). One instance per running editor service.
 *
 * - `unknown`: no account is connected, or its plan could not be read yet. The editor offers to connect the account (the
 *   device authorization of the cloud button, `CloudService.start`).
 * - `free`: connected, on the free plan. The editor leads to the pricing page.
 * - `paid`: connected, on a plan that includes the paid export options.
 *
 * The plan is read from `GET /me` and kept for a few minutes per credential; a request marked fresh (the editor asks so
 * while a prompt is open and when its window gets the focus back) reads it again, a few seconds apart at most. The rule
 * is the platform's: `plan.premiumExport` when the answer has it, otherwise any tier other than `free`.
 *
 * The pricing page is opened by this process in the system browser (`rt.openExternal`), because the editor may be shown
 * inside an agent's side panel where the user is not signed in. Its address is built here from the configured site and
 * one of the two languages: no part of it ever comes from a request.
 */
import { PopostClient, DEFAULT_BASE_URL } from '../providers/api';
import { isRecord } from '../providers/base';
import type { Runtime } from '../runtime';
import type { CloudLang, CloudMode } from './service';

export type EntitlementState = 'unknown' | 'free' | 'paid';

export interface Entitlement {
  readonly ok: true;
  readonly state: EntitlementState;
  /** An account is connected (an API key or a device connection), whatever its plan. */
  readonly connected: boolean;
  /** `state === 'paid'`; the field older editors read. */
  readonly premium: boolean;
  /** The plan was read from the platform (false while unknown); the field older Studio shells read. */
  readonly verified: boolean;
  readonly tier?: string;
  /** The pricing page of the configured site, in the editor's language. */
  readonly pricingUrl: string;
  /** This process can open a page in the system browser (`POST /api/open-pricing`, `start` with `open`). */
  readonly canOpenExternal: boolean;
  /** Not connected: the account can be connected from the editor (cloud save is not off). */
  readonly canConnect: boolean;
}

export interface Opened {
  /** The system browser was launched; false leaves the editor to show the address. */
  readonly opened: boolean;
  readonly url: string;
}

/** How long a plan read from the platform is trusted without being asked for. */
export const ENTITLEMENT_TTL_MS = 180_000;
/** A fresh read is not repeated sooner than this (several windows and a poll may ask at once). */
export const ENTITLEMENT_FRESH_MS = 2_000;
/** After a failed read the platform is not asked again sooner than this, unless the request is fresh. */
const RETRY_MS = 10_000;

export const entitlementLang = (value: unknown): CloudLang => (value === 'zh' ? 'zh' : 'en');

/** The plan of a `GET /me` answer: its tier, and whether it includes the paid export options. */
export const planOf = (me: unknown): { tier?: string; premium: boolean } | null => {
  if (!isRecord(me)) return null;
  const plan = isRecord(me.plan) ? me.plan : null;
  const user = isRecord(me.user) ? me.user : null;
  const tier = [plan?.tier, me.tier, user?.tier].find((value): value is string => typeof value === 'string' && value !== '');
  if (typeof plan?.premiumExport === 'boolean') return { ...(tier ? { tier } : {}), premium: plan.premiumExport };
  return tier ? { tier, premium: tier !== 'free' } : null;
};

interface Known {
  readonly scope: string;
  readonly at: number;
  readonly plan: { tier?: string; premium: boolean } | null;
}

export class ExportEntitlement {
  private known: Known | undefined;
  private reading: { scope: string; done: Promise<void> } | undefined;

  constructor(
    private readonly rt: Runtime,
    /** The cloud mode of the service: connecting from the editor needs cloud save to be on. */
    private readonly cloudMode: () => CloudMode = () => 'anonymous',
  ) {}

  private get runtime(): Runtime {
    return this.rt.refreshAccount ? { ...this.rt, ...this.rt.refreshAccount() } : this.rt;
  }

  private client(): PopostClient | null {
    try {
      return new PopostClient(this.runtime);
    } catch {
      return null; // an unusable POPOST_BASE_URL: nothing can be asked
    }
  }

  pricingUrl(lang: CloudLang): string {
    const base = this.client()?.baseUrl ?? DEFAULT_BASE_URL;
    return `${new URL(base).origin}/${entitlementLang(lang)}/pricing`;
  }

  private async read(client: PopostClient, scope: string): Promise<void> {
    let plan: Known['plan'] = null;
    let failed = false;
    try {
      plan = planOf(await client.request('GET', '/me', { timeoutSec: 10 }));
    } catch {
      failed = true;
    }
    const now = this.rt.now().getTime();
    // A failed read keeps what was known of the same account and is retried soon.
    if (failed && this.known?.scope === scope && this.known.plan) this.known = { ...this.known, at: now - ENTITLEMENT_TTL_MS + RETRY_MS };
    else this.known = { scope, plan, at: failed || !plan ? now - ENTITLEMENT_TTL_MS + RETRY_MS : now };
  }

  /** The current entitlement; `fresh` asks the platform again instead of trusting an answer of the last minutes. */
  async status(lang: CloudLang, fresh = false): Promise<Entitlement> {
    const runtime = this.runtime;
    const client = this.client();
    const connected = Boolean(client?.hasKey());
    const base = {
      ok: true as const,
      pricingUrl: this.pricingUrl(lang),
      canOpenExternal: Boolean(this.rt.openExternal),
      canConnect: !connected && this.cloudMode() === 'anonymous',
    };
    if (!client || !connected) {
      this.known = undefined;
      return { ...base, state: 'unknown', connected: false, premium: false, verified: false };
    }
    const scope = `${client.baseUrl}|${runtime.credentialScope ?? runtime.env.POPOST_API_KEY ?? ''}`;
    const age = this.known?.scope === scope ? this.rt.now().getTime() - this.known.at : Infinity;
    if (age >= (fresh ? ENTITLEMENT_FRESH_MS : ENTITLEMENT_TTL_MS)) {
      if (this.reading?.scope !== scope) {
        const reading = { scope, done: this.read(client, scope).finally(() => void (this.reading === reading && (this.reading = undefined))) };
        this.reading = reading;
      }
      await this.reading.done;
    }
    const plan = this.known?.scope === scope ? this.known.plan : null;
    if (!plan) return { ...base, state: 'unknown', connected: true, premium: false, verified: false };
    return { ...base, state: plan.premium ? 'paid' : 'free', connected: true, premium: plan.premium, verified: true, ...(plan.tier ? { tier: plan.tier } : {}) };
  }

  /** Open the pricing page in the system browser. The address is this service's own; the caller chooses the language only. */
  async openPricing(lang: CloudLang): Promise<Opened> {
    const url = this.pricingUrl(lang);
    return { url, opened: await openInSystemBrowser(this.rt, url) };
  }
}

/** Launch the system browser when the runtime can; never throws. */
export const openInSystemBrowser = async (rt: Runtime, url: string): Promise<boolean> => {
  if (!rt.openExternal) return false;
  try {
    return (await rt.openExternal(url)) === true;
  } catch {
    return false;
  }
};
