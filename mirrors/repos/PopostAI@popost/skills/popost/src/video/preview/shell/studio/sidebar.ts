import type { Store, Actions } from '../app';
import type { EditActions } from '../edit/controller';
import { h } from '../dom';
import type { SceneSlot, StudioVersion, StudioComment } from '../../studio-data';
import type { RenderInfo } from '../../protocol';
import { sceneSlotFrames, slotFrame } from './scene-selection';
import { sameSelection, segmentAt } from '../model';
import { copy } from './copy';
import { button, fileUrl, input, mutate, note, notify, object, request, rows, thumbnail, timecode, title } from './ui';

export interface StudioMeta { hash: string; slots: SceneSlot[]; versions: StudioVersion[]; comments: StudioComment[]; lastExport?: RenderInfo }
export type Panel = 'shots' | 'media' | 'script' | 'elements' | 'code' | 'checks' | 'versions';
export interface Sidebar { store: Store; actions: Actions; edit: EditActions; meta: StudioMeta; mediaView?: 'shots' | 'files'; refresh(): void }
const current = (ctx: Sidebar) => {
 const v = ctx.store.get(); const r = v.state?.resolved;
 const picked = v.pinned;
 const item = picked?.kind === 'item' ? r?.items.find(it => it.id === picked.id) : undefined;
 return r ? r.segments.find(s => (picked?.kind === 'segment' || picked?.kind === 'slot') && s.id === picked.id) ?? (item ? segmentAt(r,item.start) : undefined) ?? segmentAt(r,v.frame) : undefined;
};
const selectShot = (ctx: Sidebar, id: string): void => {
 const s = ctx.store.get().state?.resolved?.segments.find(x => x.id === id);
 if (s) { ctx.actions.pause(); ctx.actions.seek(Math.min(s.end - 1, s.start + Math.floor((s.end - s.start) * 0.3))); ctx.edit.select({ kind: 'segment', id }); }
};
export const shotPanel = (ctx: Sidebar): HTMLElement => {
 const { store, edit } = ctx; const state = store.get().state; const r = state?.resolved;
 const list = h('div', { class: 'studio-shot-list' });
 if (r) for (const s of r.segments) {
  const b = s.base; const label = b.kind === 'scene' ? copy(store, 'scene') : b.kind === 'video' ? copy(store, 'video') : b.kind === 'image' ? copy(store, 'image') : copy(store, 'color');
  const card = button('', () => selectShot(ctx, s.id), 'studio-shot ' + (sameSelection(store.get().pinned,{kind:'segment',id:s.id}) ? 'selected' : ''));
  card.append(thumbnail(s.start + Math.floor((s.end - s.start) / 2), state?.generation ?? 0), h('span', { class: 'studio-shot-copy' }, [h('strong', { text: String(s.index + 1).padStart(2, '0') + '  ' + s.id }), h('small', { text: label + ' · ' + ((s.end - s.start) / r.canvas.fps).toFixed(2) + 's' })]));
  card.dataset.selection = JSON.stringify({kind:'segment',id:s.id});
  card.draggable = Boolean(state?.edit);
  card.addEventListener('dragstart', e => e.dataTransfer?.setData('application/x-popost-segment', String(s.index)));
  card.addEventListener('dragover', e => e.preventDefault());
  card.addEventListener('drop', e => { e.preventDefault(); const i = Number(e.dataTransfer?.getData('application/x-popost-segment')); if (Number.isInteger(i) && i !== s.index) void edit.send({ op: 'move', path: ['segments', i], to: s.index }); });
  list.append(card);
 }
 const search = input('', copy(store, 'search')); search.placeholder = copy(store, 'search');
 search.addEventListener('input', () => list.querySelectorAll<HTMLButtonElement>('.studio-shot').forEach(x => { x.hidden = !x.textContent?.toLowerCase().includes(search.value.toLowerCase()); }));
 return h('div', { class: 'studio-side-body' }, [title(copy(store, 'shots'), String(r?.segments.length ?? 0)), search, list, note(copy(store, 'keepRhythm'))]);
};
const useMaterial = async (ctx: Sidebar, material: Record<string, unknown>, overlay: boolean): Promise<void> => {
 const { store, edit } = ctx; const state = store.get().state; const seg = current(ctx); if (!state || !seg) return;
 const kind = material.kind; const id = String(material.id);
 if (!overlay && ['image', 'video'].includes(String(kind))) { await edit.send({ op: 'set', path: ['segments', seg.index, 'base'], value: { material: id, fit: 'cover' } }); return; }
 const tracks = rows(object(state.source).tracks);
 const type = ['audio', 'voice', 'speech'].includes(String(kind)) ? 'audio' : kind;
 if (!['image', 'video', 'audio'].includes(String(type))) return;
 const track = { id: 'overlay-' + Date.now(), type, material: id, ...(type === 'audio' ? { gain: 0 } : { box: [0.1, 0.1, 0.8, 0.6], fit: 'contain' }), during: { segment: seg.id, from: 0, to: seg.end - seg.start } };
 await edit.send({ op: 'insert', path: ['tracks', tracks.length], value: track },{kind:type==='audio'?'audio':'item',id:track.id});
};
export const mediaPanel = (ctx: Sidebar): HTMLElement => {
 const { store } = ctx;
 const tabs = h('div', { class: 'studio-resource-tabs' });
 const wrapper = h('div');
 const draw = (): void => {
  tabs.replaceChildren(...(['shots', 'files'] as const).map(v => button(copy(store, v === 'shots' ? 'shots' : 'sourceFile'), () => { ctx.mediaView = v; draw(); }, (ctx.mediaView ?? 'shots') === v ? 'selected' : '')));
  wrapper.replaceChildren(tabs, (ctx.mediaView ?? 'shots') === 'shots' ? shotPanel(ctx) : materialPanel(ctx));
 }; draw(); return wrapper;
};
const materialPanel = (ctx: Sidebar): HTMLElement => {
 const { store } = ctx; const state = store.get().state;
 const file = h('input', { attrs: { type: 'file', accept: 'image/png,image/jpeg,image/webp,video/mp4,video/webm,video/quicktime,audio/*', hidden: '' } });
 file.addEventListener('change', () => {
  const chosen = file.files?.[0]; if (!chosen) return;
  if (chosen.size > 12 * 1024 * 1024) { notify(store, copy(store, 'importHint')); return; }
  const reader = new FileReader(); reader.onload = () => void mutate(store, '/api/studio/import', { name: chosen.name, data: String(reader.result).split(',')[1] }); reader.readAsDataURL(chosen);
 });
 const list = h('div', { class: 'studio-media-list' });
 for (const m of rows(object(state?.source).materials)) {
  const name = String(m.note ?? m.file ?? m.id); const src = fileUrl(String(m.file ?? ''));
  const visual = m.kind === 'image' ? h('img', { attrs: { src, alt: name, loading: 'lazy' } }) : m.kind === 'video' ? h('video', { attrs: { src, controls: '', preload: 'metadata' } }) : h('audio', { attrs: { src, controls: '', preload: 'none' } });
  const buttons = h('div', { class: 'studio-actions' }, [button(copy(store, 'addOverlay'), () => void useMaterial(ctx, m, true))]);
  if (['image', 'video'].includes(String(m.kind))) buttons.prepend(button(copy(store, 'applyShot'), () => void useMaterial(ctx, m, false)));
  list.append(h('article', { class: 'studio-media-card' }, [visual, h('strong', { text: name, title: name }), note(String(m.kind)), buttons]));
 }
 if (!list.children.length) list.append(note(copy(store, 'noMedia')));
 return h('div', { class: 'studio-side-body' }, [title(copy(store, 'media')), button(copy(store, 'upload'), () => file.click(), 'primary'), file, note(copy(store, 'importHint')), note(copy(store, 'chooseMaterial')), list]);
};
export const scriptPanel = (ctx: Sidebar): HTMLElement => {
 const { store, edit } = ctx; const state = store.get().state;
 const list = h('div', { class: 'studio-script-list' }); const lines: string[] = [];
 rows(object(state?.source).tracks).forEach((track, index) => {
  if (track.type !== 'caption') return;
  rows(track.cues).forEach((cue, i) => {
   lines.push(String(cue.text)); const item = state?.resolved?.items.find(x => x.cue?.track === track.id && x.cue?.index === i);
   const area = h('textarea', { class: 'studio-input', attrs: { 'aria-label': copy(store, 'subtitles') + ' ' + (i + 1), rows: '2' } }); area.value = String(cue.text);
   area.addEventListener('change', () => { void edit.send({ op: 'set', path: ['tracks', index, 'cues', i, 'text'], value: area.value }); notify(store, copy(store, 'pendingVoice')); });
   const selection = item ? {kind:'item' as const,id:item.id} : undefined;
   const reveal = ():void => { if(selection)edit.reveal(selection); };
   area.addEventListener('focus',reveal);
   const jump = button(timecode(item?.start ?? 0, state?.resolved?.canvas.fps ?? 30), reveal);
   const card = h('article', { class: 'studio-sentence' + (selection && sameSelection(selection,store.get().pinned)?' selected':''), data: selection ? {selection:JSON.stringify(selection)} : {} }, [jump, area]);
   card.addEventListener('click',reveal);list.append(card);
  });
 });
 return h('div', { class: 'studio-side-body' }, [title(copy(store, 'script')), note(copy(store, 'scriptHint'), 'notice'), list, note(copy(store, 'narrationUnavailable')), button(copy(store, 'copyScript'), () => { void navigator.clipboard.writeText(lines.join('\n')).then(() => notify(store, copy(store, 'sourceChanged'))); })]);
};
export const elementsPanel = (ctx: Sidebar): HTMLElement => {
 const { store, edit } = ctx; const state = store.get().state; const seg = current(ctx);
 const root = h('div', { class: 'studio-side-body' }, [title(copy(store, 'elements'), seg?.id)]);
 if (!state || !seg) return root;
 root.append(button(copy(store, 'addText'), () => void edit.addText()));
 for (const item of state.resolved?.items.filter(x => x.end > seg.start && x.start < seg.end) ?? []) {
  const selection={kind:'item' as const,id:item.id};const card=button(item.text ?? copy(store, item.type === 'video' ? 'video' : item.type === 'image' ? 'image' : item.type === 'shape' ? 'color' : 'text'), () => edit.reveal(selection), 'studio-item'+(sameSelection(selection,store.get().pinned)?' selected':''));
  card.dataset.selection=JSON.stringify(selection);root.append(card);
 }
 for(const audio of state.resolved?.audio ?? []) {
  const selection={kind:'audio' as const,id:audio.id};
  const card=button(copy(store,'audioTrack')+' · '+audio.id,()=>edit.reveal(selection),'studio-item'+(sameSelection(selection,store.get().pinned)?' selected':''));
  card.dataset.selection=JSON.stringify(selection);root.append(card);
 }
 const available=sceneSlotFrames(document.querySelector<HTMLIFrameElement>('#page'),store,seg.id);
 const slots = ctx.meta.slots.filter(x => x.segment === seg.id && available?.has(x.name));
 root.append(title(copy(store, 'sceneFields')));
 for (const slot of slots) {
  const selected=store.get().pinned; const selection={kind:'slot' as const,id:seg.id,name:slot.name};const b=button('',()=>edit.reveal(selection,slotFrame(document.querySelector<HTMLIFrameElement>('#page'),store,selection)),'studio-item '+(selected?.kind==='slot'&&selected.name===slot.name?'selected':''));
  b.dataset.selection=JSON.stringify(selection);b.append(h('span',{class:'studio-element-label',text:slot.kind==='image'?copy(store,'image'):slot.value||slot.name,title:slot.value}));root.append(b);
 }

 if (!slots.length && seg.base.kind === 'scene') root.append(note(copy(store, 'noSlots')));
 return root;
};
export const checksPanel = (ctx: Sidebar): HTMLElement => {
 const { store, actions } = ctx; const v = store.get(); const root = h('div', { class: 'studio-side-body' }, [title(copy(store, 'checks'))]);
 for (const p of v.state?.problems ?? []) {
  const card = h('article', { class: 'studio-review-card' }, [h('strong', { text: p.at }), note(p.message), note(p.fix ?? '')]);
  const match = /^segments\[(\d+)\]/.exec(p.at); const seg = match ? v.state?.resolved?.segments[Number(match[1])] : undefined;
  if (seg) card.append(button(copy(store, 'goShot'), () => selectShot(ctx, seg.id))); root.append(card);
 }
 if (!v.state?.problems.length) root.append(note(copy(store, 'noProblems')));
 root.append(note(v.state?.score ? JSON.stringify(Object.fromEntries(Object.entries(v.state.score.dimensions).map(([k, d]) => [k, d.score.toFixed(2)]))) : copy(store, 'unmeasured')));
 root.append(title(copy(store, 'notes')));
 for (const c of ctx.meta.comments) root.append(h('article', { class: 'studio-review-card' }, [button(timecode(c.frame, v.state?.resolved?.canvas.fps ?? 30), () => { actions.pause(); actions.seek(c.frame); }), note(c.text), button(copy(store, c.resolved ? 'reopen' : 'resolve'), () => { void mutate(store, '/api/studio/comment', { id: c.id, resolved: !c.resolved }).then(ctx.refresh); })]));
 const text = h('textarea', { class: 'studio-input', attrs: { rows: '3', placeholder: copy(store, 'noteHint') } });
 root.append(text, button(copy(store, 'comment'), () => { if (text.value.trim()) void mutate(store, '/api/studio/comment', { text: text.value, frame: store.get().frame }).then(ctx.refresh); }), button(copy(store, 'copyNote'), () => { void navigator.clipboard.writeText(timecode(store.get().frame, v.state?.resolved?.canvas.fps ?? 30) + ' · ' + (current(ctx)?.id ?? '') + '\n' + text.value); }), note(copy(store, 'reviewOnly')));
 return root;
};
/** Deletes a saved version on a second click within a few seconds: the first only asks, in place (no dialog, which an embedding page may block). */
const deleteButton = (ctx: Sidebar, id: string): HTMLButtonElement => {
 const { store } = ctx; let armed: ReturnType<typeof setTimeout> | undefined;
 const el = button(copy(store, 'deleteVersion'), () => {
  if (!armed) { el.textContent = copy(store, 'deleteVersionConfirm'); el.classList.add('danger'); armed = setTimeout(() => { armed = undefined; el.textContent = copy(store, 'deleteVersion'); el.classList.remove('danger'); }, 4000); return; }
  clearTimeout(armed); armed = undefined; el.disabled = true;
  void mutate(store, '/api/studio/version-delete', { id }).then(ctx.refresh);
 });
 return el;
};
export const versionsPanel = (ctx: Sidebar): HTMLElement => {
 const { store } = ctx; const root = h('div', { class: 'studio-side-body' }, [title(copy(store, 'versions'))]);
 const name = input('', copy(store, 'versionName')); name.placeholder = copy(store, 'versionName');
 root.append(name, button(copy(store, 'saveVersion'), () => { void mutate(store, '/api/studio/version', { name: name.value || copy(store, 'newVersion') }).then(ctx.refresh); }, 'primary'), note(copy(store, 'versionSnapshot')));
 for (const ver of ctx.meta.versions) root.append(h('article', { class: 'studio-review-card' }, [h('strong', { text: ver.name }), note(new Date(ver.created).toLocaleString()), ...(ver.hash === ctx.meta.hash ? [note(copy(store, 'current'))] : [button(copy(store, 'restore'), () => { void mutate(store, '/api/studio/restore', { id: ver.id, base: store.get().state?.source }).then(ctx.refresh); })]), deleteButton(ctx, ver.id)]));
 if (!ctx.meta.versions.length) root.append(note(copy(store, 'noVersions')));
 return root;
};
export const loadMetadata = (): Promise<StudioMeta> => request<StudioMeta>('/api/studio');
