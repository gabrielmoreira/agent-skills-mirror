import type { Store } from '../app';
import type { CloudStatus } from '../../../../cloud/service';
import { PaidGate, type PaidAccess, type PaidGateApi, type PaidPrompt } from '../../../../cloud/paid-gate';
import { h, icon } from '../dom';
import { copy, type CopyKey } from './copy';
import { button, note, request } from './ui';

/**
 * The paid export options of the Studio (the resolutions above 1080p), with the image editor's flow: the same state
 * machine (`cloud/paid-gate.ts`), drawn here without a framework. A paid option that is clicked
 * while it is locked is remembered and a prompt appears in place: connect the account (no account yet), or see the plans
 * (free plan). The local Studio asks its own service to open those pages in the system browser, since it may be shown in
 * an agent's side panel; the hosted Studio, where the user is signed in, links to the plans in a new tab. Once the account
 * is paid the remembered option is applied by itself, without a reload.
 */
export interface StudioPaid {
 /** Paid options are locked for now. */
 locked(): boolean;
 /** A paid option was clicked: `apply` runs now when the account is paid, otherwise once it is. */
 request(id: string, apply: () => void): boolean;
 /** Another option was chosen: nothing is remembered. */
 dismiss(): void;
 /** The prompt, to be placed right under the paid options; empty (and not shown) while there is nothing to say. */
 readonly element: HTMLElement;
 dispose(): void;
}

type Answer = Record<string, unknown>;

/** The answer of `/api/export-options`: the local service names the state; a host (popost.ai) answers `premium` only. */
const accessOf = (a: Answer, lang: string): { access: PaidAccess; local: boolean } => {
 const local = a.state === 'paid' || a.state === 'free' || a.state === 'unknown';
 const state = local ? (a.state as PaidAccess['state']) : a.premium === true ? 'paid' : a.verified === false ? 'unknown' : 'free';
 const pricingUrl = typeof a.pricingUrl === 'string' && a.pricingUrl ? a.pricingUrl : 'https://popost.ai/' + lang + '/pricing';
 return { local, access: { state, connected: local ? a.connected === true : true, pricingUrl, canOpenExternal: a.canOpenExternal === true, canConnect: a.canConnect === true } };
};

/** The mark of a paid option while it is locked. */
export const paidMark = (store: Store): HTMLElement => h('span', { class: 'export-lock', title: copy(store, 'paid'), attrs: { role: 'img', 'aria-label': copy(store, 'paid') } }, [icon('lock')]);

export const mountPaid = (store: Store, changed: (unlocked?: string) => void): StudioPaid => {
 const lang = store.get().lang === 'zh' ? 'zh' : 'en';
 const t = (key: CopyKey): string => copy(store, key);
 const element = h('div', { class: 'studio-paid-info', attrs: { role: 'status' } });
 // What only the local service can do is added once its first answer shows that this Studio is a local one.
 const local: Required<Pick<PaidGateApi, 'connect' | 'connection' | 'openPricing'>> = {
  connect: async () => {
   const { result } = await request<{ result: { connected?: boolean; authorizeUrl?: string; userCode?: string; opened?: boolean } }>('/api/studio/cloud/start', { lang, open: true });
   if (result.connected || !result.authorizeUrl) return { connected: true };
   return { connected: false, authorizeUrl: result.authorizeUrl, userCode: result.userCode ?? '', opened: result.opened === true };
  },
  connection: async () => {
   const status = await request<CloudStatus>('/api/cloud/status');
   return { waiting: status.state === 'waiting', ...(status.connect ? { connect: status.connect } : {}), ...(status.state === 'failed' ? { error: status.error?.code ?? 'ERROR' } : {}) };
  },
  openPricing: async () => {
   const answer = await request<{ opened?: boolean; url?: string }>('/api/open-pricing', { lang });
   return { opened: answer.opened === true, url: answer.url ?? '' };
  },
 };
 const api: PaidGateApi = {
  access: async (fresh) => {
   const answer = accessOf(await request<Answer>('/api/export-options?lang=' + lang + (fresh ? '&fresh=1' : '')), lang);
   if (answer.local) Object.assign(api, local);
   return answer.access;
  },
 };
 const gate = new PaidGate<string>(api, { onUnlock: (id) => changed(id) });
 let copied = false, shown = '';
 // copyOnly: the page was opened already, so one button to copy its address is enough.
 const linkField = (url: string, label: string, copyOnly = false): HTMLElement => {
  const input = h('input', { class: 'studio-input', attrs: { readonly: '', 'aria-label': label } }); input.value = url; input.addEventListener('focus', () => input.select());
  const copyLink = button(copied ? t('linkCopied') : t('copyLink'), () => { void navigator.clipboard.writeText(url).then(() => { copied = true; draw(true); }).catch(() => input.select()); });
  // The last resort: a new tab of whatever shows this Studio.
  if (copyOnly) return h('div', { class: 'studio-paid-link' }, [copyLink]);
  return h('div', { class: 'studio-paid-link' }, [input, copyLink, h('a', { class: 'studio-btn', text: t('openLink'), attrs: { href: url, target: '_blank', rel: 'noopener noreferrer' } })]);
 };
 const actions = (...children: HTMLElement[]): HTMLElement => h('div', { class: 'studio-paid-actions' }, children);
 const act = (label: string, run: () => void, busy: boolean, cls = 'primary'): HTMLButtonElement => { const b = button(label, run, cls); b.disabled = busy; return b; };
 const view = (p: PaidPrompt<string>): HTMLElement[] => {
  if (p.kind === 'checking') return [note(t('paidChecking'))];
  if (p.kind === 'retry') return [note(t('paidUnknown')), actions(act(t('paidRetry'), () => void gate.recheck(), p.busy, ''))];
  if (p.kind === 'connect') return [
   note(p.canConnect ? t('paidConnect') : t('paidNoConnect')),
   ...(p.error ? [note(t(p.error === 'CONNECT_DENIED' ? 'paidDenied' : p.error === 'CONNECT_EXPIRED' ? 'paidExpired' : 'paidConnectFailed'), 'bad')] : []),
   p.canConnect ? actions(act(t('paidConnectAction'), () => void gate.connect(), p.busy)) : linkField(p.pricingUrl, t('paidPricingLink')),
  ];
  if (p.kind === 'waiting') return [
   note(t(p.opened ? 'paidApprove' : 'paidApproveLink')),
   h('p', { class: 'studio-note' }, [t('paidCode') + ' ', h('code', { class: 'studio-cloud-code', text: p.userCode })]),
   linkField(p.authorizeUrl, t('paidApprovalLink'), p.opened),
  ];
  if (p.via === 'tab') return [note(t('paidUpgrade')), actions(h('a', { class: 'studio-btn primary', text: t('paidPlans'), attrs: { href: p.url, target: '_blank', rel: 'noopener noreferrer' } }))];
  const link = p.via === 'link' || p.opened === false;
  return [note(t(p.opened ? 'paidOpened' : link ? 'paidOpenLink' : 'paidUpgrade')), link ? linkField(p.url, t('paidPricingLink')) : actions(act(t(p.opened ? 'paidPlansAgain' : 'paidPlans'), () => void gate.openPricing(), p.busy, p.opened ? '' : 'primary'))];
 };
 let wasLocked = true;
 const draw = (force = false): void => {
  const { prompt } = gate.snapshot();
  const key = JSON.stringify(prompt);
  if (force || key !== shown) { if (key !== shown) copied = false; shown = key; element.replaceChildren(...(prompt ? view(prompt) : [])); }
  // The marks on the options change only when the lock does: the dialog's fields are not rebuilt while the user uses them.
  if (gate.locked() !== wasLocked) { wasLocked = gate.locked(); changed(); }
 };
 const unsubscribe = gate.subscribe(() => draw());
 const focus = (): void => void gate.recheck();
 window.addEventListener('focus', focus);
 void gate.load();
 return {
  locked: gate.locked,
  request: (id, apply) => gate.request(id, apply),
  dismiss: () => gate.dismiss(),
  element,
  dispose: () => { unsubscribe(); window.removeEventListener('focus', focus); gate.dispose(); },
 };
};
