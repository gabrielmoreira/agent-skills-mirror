/**
 * The paid export options of an editor, as one small state machine with no DOM, no framework and no import: the image
 * editor's export panel (`packages/canvas-editor/src/ui/PaidPrompt.tsx`, which imports this file into its bundle) and the
 * video Studio's export dialog (`video/preview/shell/studio/paid.ts`) both drive it, so a paid option behaves the same in
 * both. The service side of it is `entitlement.ts`.
 *
 * The account's access is `paid`, `free` or `unknown` (no account connected, or the plan could not be read). A click on
 * a paid option goes through `request`:
 * - paid: the option is applied at once.
 * - free: the option is remembered and a prompt leads to the pricing page. A local editor asks its own service to open
 *   the page in the system browser (the editor may be shown in an agent's side panel, where the user is not signed in);
 *   when that cannot be done the address is shown to copy. A hosted editor links to the page in a new tab.
 * - unknown: the prompt connects the account first (the device authorization of the cloud button); when the connection
 *   is approved the flow goes on by itself to "paid" or "free".
 * While an option is remembered the access is read again every few seconds and whenever the window gets the focus
 * back, so the option is applied without a reload once the user has paid.
 */

export type PaidState = 'unknown' | 'free' | 'paid';

export interface PaidAccess {
  readonly state: PaidState;
  readonly connected: boolean;
  readonly pricingUrl: string;
  /** The local service can open a page in the system browser. */
  readonly canOpenExternal: boolean;
  /** No account yet, and one can be connected from this editor. */
  readonly canConnect: boolean;
}

export interface PaidConnect {
  /** The approval page with the code filled in. */
  readonly authorizeUrl: string;
  /** The code that page shows, for the user to compare. */
  readonly userCode: string;
  /** The service opened the page in the system browser; false shows the address instead. */
  readonly opened: boolean;
}

/** What an editor gives the machine. A hosted editor has `access` only. */
export interface PaidGateApi {
  /** `fresh`: ask the platform again instead of trusting a recent answer. */
  access(fresh: boolean): Promise<PaidAccess>;
  /** Start connecting the account, or learn that it is connected already. */
  connect?(): Promise<{ readonly connected: true } | ({ readonly connected: false } & PaidConnect)>;
  /** A connection that was started (here, or by the cloud button): still waiting, or how it failed. */
  connection?(): Promise<{ readonly waiting: boolean; readonly connect?: Omit<PaidConnect, 'opened'>; readonly error?: string }>;
  /** Ask the local service to open the pricing page in the system browser. */
  openPricing?(): Promise<{ readonly opened: boolean; readonly url: string }>;
}

export type PaidPrompt<Id> =
  | { readonly kind: 'checking'; readonly id: Id }
  /** No account: `canConnect` false means it cannot be connected from here (the pricing page is still offered). */
  | { readonly kind: 'connect'; readonly id: Id; readonly canConnect: boolean; readonly busy: boolean; readonly error?: string; readonly pricingUrl: string }
  | ({ readonly kind: 'waiting'; readonly id: Id } & PaidConnect)
  /**
   * `via`: `service` asks the local service to open the page, `link` shows the address (the service cannot open a
   * browser), `tab` is a plain link in a new tab (hosted). `opened`: undefined until asked, then whether a browser opened.
   */
  | { readonly kind: 'pricing'; readonly id: Id; readonly url: string; readonly via: 'service' | 'link' | 'tab'; readonly busy: boolean; readonly opened?: boolean }
  /** Connected, but the plan could not be read. */
  | { readonly kind: 'retry'; readonly id: Id; readonly busy: boolean };

export interface PaidSnapshot<Id> {
  readonly access: PaidAccess | null;
  readonly prompt: PaidPrompt<Id> | null;
}

export interface PaidGateOptions<Id> {
  /** A remembered option was applied because the account turned out to be, or became, paid. */
  readonly onUnlock?: (id: Id) => void;
  readonly setTimer?: (run: () => void, ms: number) => unknown;
  readonly clearTimer?: (timer: unknown) => void;
  readonly now?: () => number;
}

/** Between two reads of the access while a prompt waits for the user to pay. */
export const PAID_POLL_MS = 5000;
/** Between two reads while the account connection waits for approval. */
export const PAID_CONNECT_POLL_MS = 2000;
/** After the window got the focus back (the user may have just paid): one more read this soon, then the usual pace. */
export const PAID_FOCUS_POLL_MS = 2500;
/** The reads stop this long after the user's last action on the prompt; the window's focus still triggers one. */
export const PAID_POLL_LIMIT_MS = 15 * 60_000;

const codeOf = (error: unknown): string => {
  const code = (error as { code?: unknown } | null)?.code;
  return typeof code === 'string' && code ? code : 'ERROR';
};

export class PaidGate<Id> {
  private access: PaidAccess | null = null;
  private pending: { readonly id: Id; readonly apply: () => void } | null = null;
  private connecting: PaidConnect | null = null;
  private error: string | undefined;
  private busy = false;
  private opened: boolean | undefined;
  private timer: unknown;
  private pollUntil = 0;
  private loading: Promise<void> | null = null;
  private disposed = false;
  private current: PaidSnapshot<Id> = { access: null, prompt: null };
  private readonly listeners = new Set<() => void>();
  private readonly setTimer: (run: () => void, ms: number) => unknown;
  private readonly clearTimer: (timer: unknown) => void;
  private readonly now: () => number;

  constructor(
    private readonly api: PaidGateApi,
    private readonly options: PaidGateOptions<Id> = {},
  ) {
    this.setTimer = options.setTimer ?? ((run, ms) => setTimeout(run, ms));
    this.clearTimer = options.clearTimer ?? ((timer) => clearTimeout(timer as ReturnType<typeof setTimeout>));
    this.now = options.now ?? (() => Date.now());
  }

  snapshot = (): PaidSnapshot<Id> => this.current;

  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => void this.listeners.delete(listener);
  };

  /** Whether paid options are locked for now (also while the access is not known yet). */
  locked = (): boolean => this.access?.state !== 'paid';

  private promptOf(): PaidPrompt<Id> | null {
    const { pending, access } = this;
    if (!pending || access?.state === 'paid') return null;
    const id = pending.id;
    if (!access) return { kind: 'checking', id };
    if (access.state === 'free') {
      const via = !this.api.openPricing ? 'tab' : access.canOpenExternal ? 'service' : 'link';
      return { kind: 'pricing', id, url: access.pricingUrl, via, busy: this.busy, ...(this.opened === undefined ? {} : { opened: this.opened }) };
    }
    if (access.connected) return { kind: 'retry', id, busy: this.busy };
    if (this.connecting) return { kind: 'waiting', id, ...this.connecting };
    return { kind: 'connect', id, canConnect: access.canConnect && Boolean(this.api.connect), busy: this.busy, pricingUrl: access.pricingUrl, ...(this.error ? { error: this.error } : {}) };
  }

  private emit(): void {
    if (this.disposed) return;
    const next = { access: this.access, prompt: this.promptOf() };
    // A read that changed nothing (most reads of the poll) is not news to the listeners.
    if (JSON.stringify(next) === JSON.stringify(this.current)) return;
    this.current = next;
    this.listeners.forEach((listener) => listener());
  }

  private schedule(ms?: number): void {
    this.clearTimer(this.timer);
    this.timer = undefined;
    if (this.disposed || !this.pending || this.now() >= this.pollUntil) return;
    this.timer = this.setTimer(() => void this.tick(), ms ?? (this.connecting ? PAID_CONNECT_POLL_MS : PAID_POLL_MS));
  }

  /** The user acted on the prompt: the reads go on for another while. */
  private touch(ms?: number): void {
    this.pollUntil = this.now() + PAID_POLL_LIMIT_MS;
    this.schedule(ms);
  }

  private async tick(): Promise<void> {
    await this.checkConnection();
    await this.load(true);
    this.schedule();
  }

  /** A connection being approved: learn that it was declined or expired, or (started elsewhere) show its code. */
  private async checkConnection(): Promise<void> {
    if (!this.api.connection || this.access?.connected !== false) return;
    try {
      const connection = await this.api.connection();
      if (connection.error && this.connecting) {
        this.connecting = null;
        this.error = connection.error;
      } else if (connection.waiting && connection.connect && !this.connecting) {
        // Started by the cloud button or another window: this prompt did not open a browser, so it shows the address.
        this.connecting = { ...connection.connect, opened: false };
      } else if (!connection.waiting && !connection.error) this.connecting = null;
    } catch {
      /* the next read reports it */
    }
  }

  /** Read the access. A failure keeps the last answer. Applies the remembered option when the account is paid. */
  load(fresh = false): Promise<void> {
    if (this.loading) return this.loading;
    const loading = (async () => {
      try {
        this.access = await this.api.access(fresh);
      } catch {
        /* the last answer stands; a prompt that is still checking goes on checking until the next read */
      }
      if (this.access?.connected) {
        this.connecting = null;
        this.error = undefined;
      }
      this.unlock();
    })().finally(() => {
      this.loading = null;
      this.emit();
    });
    this.loading = loading;
    return loading;
  }

  private unlock(): void {
    const pending = this.pending;
    if (!pending || this.access?.state !== 'paid') return;
    this.pending = null;
    this.clearTimer(this.timer);
    this.timer = undefined;
    pending.apply();
    this.options.onUnlock?.(pending.id);
  }

  /**
   * A paid option was clicked. Paid: `apply` runs now and the answer is true. Otherwise the option is remembered, the
   * prompt for it appears, and `apply` runs once the account is paid.
   */
  request(id: Id, apply: () => void): boolean {
    if (this.access?.state === 'paid') {
      this.pending = null;
      apply();
      this.emit();
      return true;
    }
    this.pending = { id, apply };
    this.busy = false;
    this.opened = undefined;
    this.error = undefined;
    this.emit();
    this.touch();
    // What is shown may be minutes old (the user may have paid meanwhile): read again, and pick up a waiting connection.
    void this.checkConnection().then(() => this.load(true));
    return false;
  }

  /** The user chose something else: nothing is remembered. */
  dismiss(): void {
    if (!this.pending) return;
    this.pending = null;
    this.clearTimer(this.timer);
    this.timer = undefined;
    this.emit();
  }

  /** Connect the account (the prompt's button while no account is connected). */
  async connect(): Promise<void> {
    if (this.busy || !this.api.connect) return;
    this.busy = true;
    this.error = undefined;
    this.emit();
    try {
      const started = await this.api.connect();
      this.connecting = started.connected ? null : { authorizeUrl: started.authorizeUrl, userCode: started.userCode, opened: started.opened };
    } catch (error) {
      this.error = codeOf(error);
    }
    this.busy = false;
    this.emit();
    this.touch();
    await this.load(true);
  }

  /** Open the pricing page through the local service (the prompt's button while the account is free). */
  async openPricing(): Promise<void> {
    if (this.busy || !this.api.openPricing) return;
    this.busy = true;
    this.emit();
    try {
      this.opened = (await this.api.openPricing()).opened;
    } catch {
      this.opened = false;
    }
    this.busy = false;
    this.emit();
    this.touch();
  }

  /** The window got the focus back, or the user asked to try again: read the access now. */
  async recheck(): Promise<void> {
    if (this.disposed || (!this.pending && this.access?.state === 'paid')) return;
    const retry = this.current.prompt?.kind === 'retry';
    if (retry) {
      this.busy = true;
      this.emit();
    }
    if (this.pending) await this.checkConnection();
    await this.load(true);
    if (retry) {
      this.busy = false;
      this.emit();
    }
    // The service may have answered from a read of a moment ago: look once more soon, before the usual pace.
    if (this.pending) this.touch(this.connecting ? undefined : PAID_FOCUS_POLL_MS);
  }

  dispose(): void {
    this.disposed = true;
    this.clearTimer(this.timer);
    this.listeners.clear();
  }
}
