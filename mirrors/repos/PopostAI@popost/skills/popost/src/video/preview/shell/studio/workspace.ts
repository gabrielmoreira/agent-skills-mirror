import type { Store, Actions } from '../app';
import type { EditActions } from '../edit/controller';
import { h, icon, type IconName } from '../dom';
import { copy, type CopyKey } from './copy';
import { button, iconButton, title, notify } from './ui';
import { checksPanel, elementsPanel, loadMetadata, mediaPanel, scriptPanel, shotPanel, versionsPanel, type Panel, type Sidebar } from './sidebar';
import { createCodeEditor } from './code';
import { rememberCompare } from './compare';
import { mountCloud } from './cloud';
import { targetOf } from '../edit/source';
import { sceneSlotFrames } from './scene-selection';
import { mountStudioTimeline } from './timeline';
import { openExport } from './export';

/** Below this width the side panel is a drawer over the stage (the same number as the style's narrow layout). */
export const NARROW = '(max-width:820px)';
const TIGHT = '(max-width:640px)';
const NAV: readonly [Panel, CopyKey, IconName][] = [['media','media','media'],['elements','elements','layers'],['script','subtitles','text'],['code','code','code']];
export const mountWorkspace = (root: HTMLElement, store: Store, actions: Actions, edit: EditActions) => {
 let active: Panel = 'media';
 // A narrow window (an agent's side panel) has no column for the panel: a rail button opens it as a drawer over the stage.
 const narrow = matchMedia(NARROW);
 let open = false;
 // Below 640 px there is no column for the properties either: a button over the stage opens them as a drawer.
 const tight = matchMedia(TIGHT);
 let inspector = false;
 const rail = h('nav', { class: 'studio-rail', attrs: { 'aria-label': 'Studio' } });
 const content = h('aside', { id: 'studio-content', class: 'studio-content' });
 const closeDrawer = (): void => { if (!open) return; open = false; draw(); rail.querySelector<HTMLButtonElement>('button[data-panel="' + active + '"]')?.focus(); };
 const closeButton = iconButton(copy(store, 'closePanel'), 'close', closeDrawer); closeButton.classList.add('studio-drawer-close'); closeButton.id = 'studio-drawer-close';
 const overlays = (): void => {
  if (!store.get().pinned) inspector = false;
  document.body.classList.toggle('drawer-open', open && narrow.matches);
  document.body.classList.toggle('inspector-open', inspector && tight.matches);
 };
 const closeInspector = (): void => { if (!inspector) return; inspector = false; overlays(); inspectorToggle.focus(); };
 const inspectorToggle = button(copy(store, 'properties'), () => { inspector = !inspector; if (inspector && open) { open = false; draw(); } overlays(); if (inspector) inspectorClose.focus({ preventScroll: true }); }, 'studio-inspector-toggle'); inspectorToggle.id = 'studio-inspector-toggle';
 const inspectorClose = iconButton(copy(store, 'closePanel'), 'close', closeInspector); inspectorClose.classList.add('studio-inspector-close'); inspectorClose.id = 'studio-inspector-close';
 const scrim = h('div', { class: 'studio-drawer-scrim', on: { click: () => { closeDrawer(); closeInspector(); } } });
 const codeEditor = createCodeEditor(store, edit); const code = codeEditor.root;
 const ctx: Sidebar = { store, actions, edit, meta: { hash: '', slots: [], versions: [], comments: [] }, refresh: () => undefined };
 const draw = (): void => {
  const frame=document.querySelector<HTMLIFrameElement>('#page');
  const valid=new Map([...new Set(ctx.meta.slots.map(s=>s.segment))].map(id=>[id,sceneSlotFrames(frame,store,id)]));
  const slots=ctx.meta.slots.filter(s=>valid.get(s.segment)?.has(s.name));
  if(JSON.stringify(slots)!==JSON.stringify(store.get().slots))store.set({slots});
  // In a narrow window a button is lit only while its panel is on screen: a lit button over a hidden panel reads as broken.
  const shown = !narrow.matches || open;
  rail.querySelectorAll<HTMLButtonElement>('button').forEach(b => { const on = shown && b.dataset.panel === active; b.classList.toggle('active', on); b.setAttribute('aria-pressed', String(on)); });
  overlays();
  document.body.classList.toggle('panel-code', active === 'code');
  if (active === 'code') { if (!content.contains(code)) content.replaceChildren(code, closeButton); return; }
  const panels = { shots: shotPanel, media: mediaPanel, script: scriptPanel, elements: elementsPanel, checks: checksPanel, versions: versionsPanel };
  content.replaceChildren(panels[active](ctx), closeButton);
 };
 /** A button of the rail or the top bar: shows the panel; in a narrow window the same button again closes its drawer. */
 const choose = (panel: Panel): void => {
  if (narrow.matches && open && active === panel) return closeDrawer();
  active = panel; open = narrow.matches; if (open) inspector = false; draw();
  if (open) closeButton.focus({ preventScroll: true });
 };
 narrow.addEventListener('change', () => { open = false; draw(); });
 tight.addEventListener('change', () => { inspector = false; overlays(); });
 // Before the edit keys (capture): Escape closes the drawer first, and only then clears a selection.
 document.addEventListener('keydown', e => {
  const drawer = open && narrow.matches, sheet = inspector && tight.matches;
  if (e.key !== 'Escape' || !(drawer || sheet) || document.querySelector('[role="dialog"]')) return;
  e.preventDefault(); e.stopImmediatePropagation();
  if (drawer) closeDrawer(); else closeInspector();
 }, true);
 for (const [panel, key, image] of NAV) {
  const b = h('button', { data: { panel }, attrs: { type: 'button', title: copy(store, key) }, on: { click: () => choose(panel) } }, [icon(image), h('span', { text: copy(store, key) })]); rail.append(b);
 }
 const refresh = async (): Promise<void> => {
  const generation = store.get().state?.generation;
  try { const meta = await loadMetadata(); if (generation !== store.get().state?.generation) return; ctx.meta = meta;

    if (meta.lastExport && store.get().edit.render?.state !== 'running' && (!store.get().edit.render || store.get().edit.render?.state === 'idle')) edit.setRender(meta.lastExport);
    draw();
  } catch { /* Read-only previews have no editing metadata. */ }
 };
 ctx.refresh = () => { void refresh(); };
 root.prepend(rail, content, scrim);
 const top = document.querySelector<HTMLElement>('.studio-topbar')!;
 const brand = h('strong', { class: 'studio-brand', text: 'popost' });
 const project = h('span', { class: 'studio-project' }); const saved = h('span', { class: 'studio-save' });
 const toolbar = h('span', { class: 'studio-global-actions' });
 const compare = iconButton(copy(store, 'compare'), 'compare', () => {
  if (!store.get().state?.reference) { notify(store, copy(store, 'noReference')); return; }
  if (store.get().edit.playRender) edit.togglePlayRender();
  const on = !store.get().compare; store.set({ compare: on });
  const state = store.get().state; if (state) rememberCompare(state, on);
 });
 compare.id='studio-compare';
 const layout = iconButton(copy(store, 'layout'), 'layout', () => { const focused = document.body.classList.toggle('focus-preview'); layout.setAttribute('aria-pressed', String(focused)); }); layout.setAttribute('aria-pressed', 'false'); layout.id = 'studio-layout';
 const theme = iconButton(copy(store, 'theme'), 'theme', () => { const dark = document.documentElement.classList.toggle('dark'); theme.setAttribute('aria-pressed', String(dark)); localStorage.setItem('popost-studio-theme', dark ? 'dark' : 'light'); }); theme.setAttribute('aria-pressed', String(localStorage.getItem('popost-studio-theme') === 'dark'));
 const lang = iconButton(store.get().lang === 'zh' ? 'English' : '中文', 'language', () => { const next = store.get().lang === 'zh' ? 'en' : 'zh'; localStorage.setItem('popost-studio-language', next); actions.setLang(next); location.reload(); }); lang.id = 'lang-toggle';
 const version = iconButton(copy(store, 'versions'), 'history', () => choose('versions'));
 const exportButton = iconButton(copy(store, 'export'), 'download', () => openExport(store, edit)); exportButton.id = 'studio-export-open';
 toolbar.append(compare, layout, version, theme, lang); mountCloud(toolbar,store, async () => { if (!await edit.flush()) return false; return await codeEditor.flush() && await edit.flush(); }); toolbar.append(exportButton); top.append(brand, project, saved, toolbar);
 document.documentElement.classList.toggle('dark', localStorage.getItem('popost-studio-theme') === 'dark');
 document.addEventListener('studio:export', () => openExport(store, edit));
 const stageBar = document.getElementById('studio-stage-heading')!;
 const playAudio = h('input', { attrs: { type: 'checkbox', 'aria-label': copy(store, 'audio') } }); playAudio.checked = true;
 playAudio.addEventListener('change', () => store.set({ muted: !playAudio.checked }));
 stageBar.append(h('span', { text: copy(store, 'preview') }), h('label', { class: 'studio-check', title: copy(store, 'onlyPreview') }, [playAudio, copy(store, 'audio')]));
 const props = document.querySelector<HTMLElement>('.panel')!;
 props.prepend(title(copy(store, 'properties')), inspectorClose);
 stageBar.append(inspectorToggle);
 const update = (): void => {
  const v = store.get(); document.body.setAttribute('aria-busy',String(Boolean(v.edit.saving))); project.textContent = v.state?.project.name ?? 'Popost Video Studio';
  saved.textContent = v.connected ? v.state?.edit ? copy(store, 'saved') : copy(store, 'readOnly') : copy(store, 'offline');
  if (v.edit.saving) saved.textContent=copy(store,'saving');
  if (v.edit.status?.kind === 'refused') saved.textContent = copy(store, 'error');
  compare.classList.toggle('selected', Boolean(v.compare)); compare.setAttribute('aria-pressed', String(Boolean(v.compare))); exportButton.disabled = !v.state?.edit || !v.state.resolved;
  props.hidden = !v.pinned;
  document.body.classList.toggle('inspecting', Boolean(v.pinned));
  overlays();
 };
 store.subscribe((v, prev) => {
  if (v.state !== prev.state || v.pinned !== prev.pinned || v.compare !== prev.compare || v.connected !== prev.connected || v.edit.status !== prev.edit.status || v.edit.saving !== prev.edit.saving) update();
  if (v.state !== prev.state) { draw(); void refresh(); }
  else if (v.frame !== prev.frame && active === 'elements' && v.state?.resolved?.segments.find(s => v.frame >= s.start && v.frame < s.end)?.id !== prev.state?.resolved?.segments.find(s => prev.frame >= s.start && prev.frame < s.end)?.id) draw();
  if (v.pinned !== prev.pinned && v.pinned) {
    const target = v.state ? targetOf(v.state,v.pinned) : undefined;
    const next: Panel = v.pinned.kind === 'segment' ? 'media' : target?.kind === 'cue' ? 'script' : 'elements';
    if (next === 'media') ctx.mediaView = 'shots';
    const focused = content.contains(document.activeElement);
    if (active !== next || !focused) { active = next; draw(); }
  }
  if (v.pinned !== prev.pinned) content.querySelectorAll<HTMLElement>('[data-selection]').forEach(el => { const selected = el.dataset.selection === JSON.stringify(v.pinned); el.classList.toggle('selected', selected); if (el.tagName === 'BUTTON') el.setAttribute('aria-pressed', String(selected)); if (selected) el.scrollIntoView({block:'nearest'}); });
 });
 document.addEventListener('studio:page-ready',draw);
 document.addEventListener('studio:scene-ready',()=>{if(active==='elements')draw();});
 update(); draw();
 return { refresh, choose, content, panel: () => active };
};
export const mountTimelineTools = mountStudioTimeline;
export const resizeHandle = (target: HTMLElement, axis: 'left' | 'right' | 'timeline'): HTMLElement => {
 const horizontal = axis === 'timeline'; const el = h('div', { class: 'studio-handle ' + (horizontal ? 'horizontal' : 'vertical') + (axis === 'right' ? ' inspector-resize' : ''), attrs: { role: 'separator', tabindex: '0', 'aria-orientation': horizontal ? 'horizontal' : 'vertical' } });
 if (!horizontal) el.style.left = axis === 'left' ? 'calc(64px + var(--left-width) - 2px)' : 'calc(100% - var(--right-width) - 2px)';
 el.addEventListener('pointerdown', e => {
  el.setPointerCapture(e.pointerId); const start = horizontal ? e.clientY : e.clientX;
  const variable = horizontal ? '--timeline-height' : axis === 'left' ? '--left-width' : '--right-width';
  const size = parseFloat(getComputedStyle(document.documentElement).getPropertyValue(variable));
  const move = (m: PointerEvent): void => { const delta = (horizontal ? m.clientY : m.clientX) - start; const next = Math.min(horizontal ? innerHeight * .65 : innerWidth * .4, Math.max(horizontal ? 150 : 210, size + (axis === 'left' ? delta : -delta))); document.documentElement.style.setProperty(variable, next + 'px'); };
  const done = (): void => { el.removeEventListener('pointermove', move); el.removeEventListener('pointerup', done); localStorage.setItem('popost-studio-layout', document.documentElement.style.cssText); };
  el.addEventListener('pointermove', move); el.addEventListener('pointerup', done);
 }); target.append(el); return el;
};
