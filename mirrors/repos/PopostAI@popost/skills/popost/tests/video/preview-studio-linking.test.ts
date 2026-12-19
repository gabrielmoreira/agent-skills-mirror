import { writeFile } from 'node:fs/promises';
import path from 'node:path';
import { chromium, type Browser, type Page } from 'playwright-core';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { findChromium } from '../../src/render/browser';
import { createDiskRuntime } from '../../src/testing/disk';
import { startPreview, type PreviewServer } from '../../src/video/preview/index';
import { serverProcesses } from './make-fixtures';
import type { CloudStatus } from '../../src/cloud/service';

const rt=await createDiskRuntime({processes:serverProcesses});
const chrome=findChromium(process.env)??undefined;
afterAll(()=>rt.cleanup());

describe.skipIf(!chrome)('Studio linked selection and cloud controls (Chrome)',()=>{
 let browser:Browser,preview:PreviewServer,page:Page;
 const errors:string[]=[];
 const jump=async(frame:number):Promise<void>=>{await page.locator('#jump').fill(String(frame));await page.locator('#jump').press('Enter');await page.waitForSelector('body[data-applied="'+frame+'"]');};
 const pinned=async():Promise<unknown>=>JSON.parse(await page.locator('#lanes .blk.selected').first().getAttribute('data-sel')??'null');
 beforeAll(async()=>{
  await writeFile(path.join(rt.dir,'scene.html'),'<!doctype html><html><head><style>html,body{margin:0;width:320px;height:200px}h1{position:absolute;top:40px}</style></head><body><h1 data-slot="title">Late title</h1><p data-slot="dormant" style="display:none">Dormant phase</p><script>window.__popostScene={render:function(s){document.querySelector("h1").style.opacity=s<2?"0":"1";}};</script></body></html>');
  await writeFile(path.join(rt.dir,'video.json'),JSON.stringify({version:1,canvas:{width:320,height:200,fps:30},materials:[],segments:[{id:'scene',frames:120,base:{scene:'scene.html'}}],tracks:[{id:'late',type:'text',text:'Late overlay',box:[.1,.7,.8,.15],during:{segment:'scene',from:75,to:110}},{id:'captions',type:'caption',box:[.1,.85,.8,.1],cues:[{text:'First caption',during:{segment:'scene',from:5,to:30}},{text:'Later caption',during:{segment:'scene',from:90,to:120}}]}]}));
  preview=await startPreview(rt,{projectDir:rt.dir,edit:true});expect((await (await fetch(preview.url+'api/state')).json() as {problems:unknown[]}).problems).toEqual([]);browser=await chromium.launch({executablePath:chrome,headless:true});page=await browser.newPage({viewport:{width:1280,height:720},locale:'en-US'});page.on('pageerror',e=>errors.push(e.message));await page.goto(preview.url);await page.waitForSelector('body[data-ready="1"]');
 });
 afterAll(async()=>{await browser?.close();await preview?.close();});
 it('collapses an empty inspector and reveals late elements across preview, timeline and properties',async()=>{
  expect(await page.locator('#panel').isVisible()).toBe(false);
  await page.locator('[data-panel="elements"]').click();await page.locator('#studio-content').getByRole('button',{name:'Late overlay',exact:true}).click();
  await expect.poll(()=>page.locator('#frame-no').textContent()).not.toBe('0');
  await page.locator('#sel-box:visible').waitFor();expect(await pinned()).toEqual({kind:'item',id:'late'});expect(await page.locator('#edit-form textarea').first().inputValue()).toBe('Late overlay');
  await page.keyboard.press('Escape');expect(await page.locator('#panel').isVisible()).toBe(false);
  await jump(0);expect(await page.getByRole('button',{name:'Dormant phase',exact:true}).count()).toBe(0);await page.getByRole('button',{name:'Late title',exact:true}).click();
  await page.locator('.studio-slot-outline:visible').waitFor();expect(await pinned()).toEqual({kind:'slot',id:'scene',name:'title'});expect(await page.locator('#slot-inspector textarea').inputValue()).toBe('Late title');
  expect(Number(await page.locator('#frame-no').textContent())).toBeGreaterThanOrEqual(60);
  await page.reload();await page.locator('.studio-slot-outline:visible').waitFor();
 });
 it('edits an exposed HTML title on the canvas, saves its slot and undoes the content',async()=>{
  const box=await page.locator('.studio-slot-outline').boundingBox();expect(box).not.toBeNull();
  await page.mouse.dblclick(box!.x+box!.width/2,box!.y+box!.height/2);
  const inline=page.locator('#stage-text-editor');await inline.waitFor();await inline.fill('Edited scene title');await inline.press('Tab');
  const source=async()=> (await (await page.request.get(preview.url+'api/state')).json()).source;
  await expect.poll(async()=> (await source()).segments[0].base.slots.title,{timeout:10000}).toBe('Edited scene title');
  await expect.poll(()=>page.locator('#slot-inspector textarea').inputValue(),{timeout:10000}).toBe('Edited scene title');
  await expect.poll(()=>page.locator('#timeline-selection').textContent(),{timeout:10000}).toBe('Edited scene title');
  expect(await pinned()).toEqual({kind:'slot',id:'scene',name:'title'});
  await page.locator('#edit-undo').click();
  await expect.poll(()=>page.locator('#slot-inspector textarea').inputValue(),{timeout:10000}).toBe('Late title');
 });
 it('refreshes available fields when a scene source reloads',async()=>{
  await page.locator('[data-panel="elements"]').click();
  await writeFile(path.join(rt.dir,'replacement.html'),'<!doctype html><html><head></head><body><h1 data-slot="replacement">Replacement slot</h1></body></html>');
  const response=await page.request.post(preview.url+'api/edit',{data:{op:'set',path:['segments',0,'base','scene'],value:'replacement.html'}});expect(response.ok()).toBe(true);
  await page.locator('#studio-content').getByRole('button',{name:'Replacement slot',exact:true}).waitFor();
  await page.locator('#studio-content').getByRole('button',{name:'Replacement slot',exact:true}).click();await page.locator('.studio-slot-outline:visible').waitFor();
  expect(await page.locator('#slot-inspector textarea').inputValue()).toBe('Replacement slot');
 });
 it('selects a subtitle from its text field, keeps focus and links back from the timeline',async()=>{
  await page.locator('[data-panel="script"]').click();const later=page.getByRole('textbox',{name:'Subtitles 2',exact:true});await later.click();
  expect(await later.evaluate(el=>document.activeElement===el)).toBe(true);expect(await pinned()).toEqual({kind:'item',id:'captions#1'});await page.locator('#sel-box:visible').waitFor();
  expect(await page.locator('#edit-form textarea').first().inputValue()).toBe('Later caption');expect(await page.locator('.studio-sentence.selected textarea').inputValue()).toBe('Later caption');
  await page.locator('.caption-lane .blk').first().click();expect(await page.locator('.studio-sentence.selected textarea').inputValue()).toBe('First caption');expect(await page.locator('#edit-form textarea').first().inputValue()).toBe('First caption');expect(errors).toEqual([]);
 });
 it('connects the account from Save to Cloud: device code, blocked-popup copying, then Cloud sync is on, and off when the switch is',async()=>{
  const connect={authorizeUrl:'https://popost.ai/workspace/device?code=BBBB-2222',userCode:'BBBB-2222',expiresAt:'2026-12-02T12:10:00Z'};
  let status:CloudStatus={ok:true,mode:'anonymous',state:'idle',dirty:true};let starts=0,pushes=0;
  await page.route('**/api/cloud/status',route=>route.fulfill({json:status}));
  await page.route('**/api/studio/cloud/start',route=>{starts++;status={...status,state:'waiting',connect};return route.fulfill({json:{ok:true,result:{connected:false,...connect}}});});
  await page.route('**/api/studio/cloud/push',route=>{pushes++;return route.fulfill({json:{ok:true,result:status}});});
  await page.reload();await page.waitForSelector('body[data-ready="1"]');
  await page.evaluate(()=>{window.open=()=>null;Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async()=>{throw Error('Clipboard blocked');}}});});
  expect(await page.locator('#studio-cloud-save').getAttribute('title')).toBe('Manage all your assets on the Popost website');
  await page.locator('#studio-cloud-save').click();await page.getByRole('button',{name:'Copy link',exact:true}).waitFor();
  expect(await page.locator('#studio-cloud').textContent()).toContain('Waiting for approval…');expect(await page.locator('#studio-cloud code').textContent()).toBe('BBBB-2222');
  await page.getByRole('button',{name:'Copy link',exact:true}).click();
  const login=page.getByRole('textbox',{name:'Approval link'});expect(await login.inputValue()).toBe(connect.authorizeUrl);await login.focus();await page.waitForTimeout(2200);expect(await login.evaluate(el=>document.activeElement===el)).toBe(true);
  // approved on popost.ai: the service is keyed, uploads, and the control says so without a click
  const manageUrl='https://popost.ai/account/api-keys';
  status={ok:true,mode:'keyed',state:'saved',dirty:false,webUrl:'https://popost.ai/en/workspace/projects/video',manageUrl};
  await page.locator('#studio-cloud a').waitFor();expect(starts).toBe(1);expect(pushes).toBe(0);
  const on=page.locator('#studio-cloud .studio-cloud-state');expect(await on.textContent()).toBe('Cloud sync is on');expect(await on.getAttribute('title')).toBe('To turn it off, go to Connections & API Key on the platform');
  expect(await page.locator('#studio-cloud code').count()).toBe(0);expect(await page.locator('#studio-cloud a').getAttribute('href')).toBe('https://popost.ai/en/workspace/projects/video');
  // the account's switch goes off: a link to the page with the switch, nothing to sync or retry
  status={ok:true,mode:'paused',state:'idle',dirty:true,manageUrl,webUrl:'https://popost.ai/en/workspace/projects/video'};
  const off=page.locator('#studio-cloud a.studio-cloud-off');await off.waitFor({timeout:8000});
  expect(await off.textContent()).toBe('Cloud sync is off');expect(await off.getAttribute('href')).toBe(manageUrl);expect(await off.getAttribute('target')).toBe('_blank');
  expect(await off.getAttribute('title')).toBe('To turn it on, go to Connections & API Key on the platform');expect(await page.locator('#studio-cloud button').count()).toBe(0);expect(pushes).toBe(0);
 });
 it('shows the cloud control in Chinese with the owner\'s words',async()=>{
  let status:CloudStatus={ok:true,mode:'keyed',state:'saved',dirty:false,webUrl:'https://popost.ai/zh/workspace/projects/video',manageUrl:'https://popost.ai/account/api-keys'};
  await page.route('**/api/cloud/status',route=>route.fulfill({json:status}));
  await page.evaluate(()=>localStorage.setItem('popost-studio-language','zh'));await page.reload();await page.waitForSelector('body[data-ready="1"]');
  const on=page.locator('#studio-cloud .studio-cloud-state');await on.waitFor();
  expect(await on.textContent()).toBe('已打开云端同步');expect(await on.getAttribute('title')).toBe('如需取消请到平台「连接与 API Key」处设置关闭');
  status={...status,mode:'paused',state:'idle'};const off=page.locator('#studio-cloud a.studio-cloud-off');await off.waitFor({timeout:8000});
  expect(await off.textContent()).toBe('云端同步已关闭');expect(await off.getAttribute('title')).toBe('如需开启请到平台「连接与 API Key」处设置打开');
  status={ok:true,mode:'anonymous',state:'idle',dirty:true};await page.locator('#studio-cloud-save').waitFor({timeout:8000});
  expect(await page.locator('#studio-cloud-save').getAttribute('aria-label')).toBe('保存到云端');
  await page.evaluate(()=>localStorage.setItem('popost-studio-language','en'));await page.reload();await page.waitForSelector('body[data-ready="1"]');
 });
 it('offers keyed conflict overwrite and blocks an upload with invalid local JSON',async()=>{
  let status:CloudStatus={ok:true,mode:'keyed',state:'conflict',dirty:true,webUrl:'https://popost.ai/en/workspace/projects/video'};const forces:boolean[]=[];
  await page.route('**/api/cloud/status',route=>route.fulfill({json:status}));
  await page.route('**/api/studio/cloud/push',async route=>{forces.push((route.request().postDataJSON() as {force:boolean}).force);status={...status,state:'saved',dirty:false};await route.fulfill({json:{ok:true,result:status}});});
  await page.reload();await page.getByRole('button',{name:'Overwrite',exact:true}).click();await page.locator('#studio-cloud a').waitFor();expect(forces).toEqual([true]);
  status={ok:true,mode:'anonymous',state:'idle',dirty:true};await page.reload();await page.locator('[data-panel="code"]').click();await page.locator('#studio-json').fill('{ invalid');await page.locator('#studio-cloud-save').click();
  await expect.poll(()=>page.locator('#studio-cloud').textContent()).toContain('Could not save local edits');expect(forces).toEqual([true]);
  await page.locator('#studio-json').fill('{}');await page.getByRole('button',{name:'Reload JSON',exact:true}).click();expect(errors).toEqual([]);
 });
 it('starts a new connection after an expired one, flushes the focused caption, and honors cloud off',async()=>{
  let status:CloudStatus={ok:true,mode:'anonymous',state:'failed',dirty:true,error:{code:'CONNECT_EXPIRED',message:'expired'}};let startedSource='';
  await page.route('**/api/cloud/status',route=>route.fulfill({json:status}));
  await page.route('**/api/studio/cloud/start',async route=>{startedSource=JSON.stringify(await (await page.request.get(preview.url+'api/state')).json());status={ok:true,mode:'anonymous',state:'waiting',dirty:true};await route.fulfill({json:{ok:true,result:{connected:false,authorizeUrl:'https://popost.ai/workspace/device?code=BBBB-2222',userCode:'BBBB-2222',expiresAt:''}}});});
  await page.reload();await page.locator('[data-panel="script"]').click();await page.evaluate(()=>{window.open=()=>null;});
  const caption=page.getByRole('textbox',{name:'Subtitles 2',exact:true});await caption.fill('Latest focused caption');await page.getByRole('button',{name:'Retry',exact:true}).click();
  await page.getByRole('button',{name:'Copy link',exact:true}).waitFor();expect(startedSource).toContain('Latest focused caption');
  status={ok:true,mode:'off',state:'idle',dirty:true};await expect.poll(()=>page.locator('#studio-cloud').isVisible(),{timeout:5000}).toBe(false);
 });

});
