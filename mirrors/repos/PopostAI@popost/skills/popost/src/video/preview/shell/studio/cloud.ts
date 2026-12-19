import type { Store } from '../app';
import type { CloudStatus } from '../../../../cloud/service';
import { h, icon } from '../dom';
import { iconButton, request } from './ui';

/**
 * The Studio's cloud control, with the image editor's CloudButton lifecycle: "Save to Cloud" connects the user's popost.ai
 * account (the device code and a copyable link while it waits), "Cloud sync is on" once it is connected and synced, and
 * "Cloud sync is off", a link to the page with the switch, when the account has it off. The mode shown is the service's
 * current one: it changes while the page is open.
 */
export const mountCloud = (root: HTMLElement, store: Store, saveLocal: () => Promise<boolean>): void => {
 const zh=store.get().lang==='zh';const text=(cn:string,en:string):string=>zh?cn:en;
 const area=h('div',{class:'studio-cloud',id:'studio-cloud',attrs:{'aria-live':'polite'}});root.append(area);
 let current:CloudStatus|undefined,failure:CloudStatus['error'],busy:'start'|'push'|undefined;
 let lastView='';
 let link='',showLink=false,copied=false,alive=true,timer:ReturnType<typeof setTimeout>|undefined;
 const errorText=(code?:string):string=>({
  UNAUTHORIZED:text('账号连接已失效，请运行 popost auth login 重新连接。','The account connection is no longer valid. Run popost auth login to connect again.'),
  LOGIN_REQUIRED:text('请先连接账号，再保存到云端。','Connect your account to save to cloud.'),
  CONNECT_DENIED:text('连接已被拒绝。','The connection was declined.'),
  CONNECT_EXPIRED:text('验证码在批准前已过期，请重试。','The code expired before it was approved. Try again.'),
  REFUSED:failure?.message||text('上传失败，请重试。','Upload failed. Try again.'),
  STORAGE_FULL:text('云端存储空间已满。','Your cloud storage is full.'),
  STORAGE_QUOTA_EXCEEDED:text('云端存储空间已满。','Your cloud storage is full.'),
  RATE_LIMITED:text('上传过于频繁，请稍后再试。','Too many uploads. Try again in a moment.'),
  DECK_INVALID:text('云端无法接收这个作品。','The cloud could not accept this project.'),
  NETWORK:text('无法连接 popost.ai。','Could not reach popost.ai.'),
  LOCAL_SAVE_FAILED:text('本地改动保存失败。请先保存作品，再上传到云端。','Could not save local edits. Save the project before uploading.'),
 }[code??'']??text('上传失败，请重试。','Upload failed. Try again.'));
 const status=(label:string,error=false,hover?:string):HTMLElement=>h('span',{class:'studio-cloud-state'+(error?' bad':''),text:label,attrs:{role:'status'},title:hover??failure?.message??current?.error?.message??label});
 const open=():HTMLElement[]=>current?.webUrl?[h('a',{class:'studio-btn studio-icon-btn',attrs:{href:current.webUrl,target:'_blank',rel:'noopener noreferrer',title:text('在 popost 打开','Open in popost'),'aria-label':text('在 popost 打开','Open in popost')}},[icon('external')])]:[];
 // A TypeError is fetch's own failure (the local service is gone); anything else is what the service answered, in words.
 const fail=(error:unknown):void=>{failure={code:error instanceof TypeError?'NETWORK':'REFUSED',message:error instanceof Error?error.message:String(error)};};
 const refresh=async():Promise<void>=>{
  try{current=await request<CloudStatus>('/api/cloud/status');}catch{/* Actions report failures; status polling can recover. */}
  if(!alive)return;draw();clearTimeout(timer);
  timer=setTimeout(()=>void refresh(),busy||current?.state==='waiting'||current?.state==='uploading'?2000:5000);
 };
 const start=async():Promise<void>=>{
  if(busy)return;
  // The local service opens the approval page in the system browser when it can: the Studio may be shown in an agent's side
  // panel, where a new window would open inside the panel. Otherwise a window is opened inside the click (a popup blocker
  // allows that) and pointed at the page once its address is known.
  const viaService=current?.canOpenExternal===true;const win=viaService?null:window.open('about:blank','_blank');failure=undefined;copied=false;busy='start';draw();
  try{
   if(!await saveLocal()){win?.close();failure={code:'LOCAL_SAVE_FAILED',message:''};return;}
   const answer=await request<{result:{connected?:boolean;authorizeUrl?:string;opened?:boolean}}>('/api/studio/cloud/start',{lang:store.get().lang,...(viaService?{open:true}:{})});
   // An approval given earlier was found: the account is connected and there is nothing to open.
   if(answer.result.connected||!answer.result.authorizeUrl){win?.close();return;}
   link=answer.result.authorizeUrl;showLink=viaService?answer.result.opened!==true:!win;
   if(win){win.opener=null;win.location.href=link;}
   await refresh();
  }catch(error){win?.close();fail(error);}finally{busy=undefined;await refresh();}
 };
 const push=async(force=false):Promise<void>=>{
  if(busy)return;failure=undefined;busy='push';draw();
  try{
   if(!await saveLocal()){failure={code:'LOCAL_SAVE_FAILED',message:''};return;}
   const answer=await request<{result:CloudStatus}>('/api/studio/cloud/push',{lang:store.get().lang,force});
   current=answer.result;
   if(!current.ok&&current.error?.code==='LOGIN_REQUIRED'){busy=undefined;await start();}
  }catch(error){fail(error);}finally{busy=undefined;await refresh();}
 };
 // A page loaded while a connection waits (a reload, the image editor beside it) learns the address from the status.
 const address=():string=>current?.connect?.authorizeUrl??link;
 const copy=async():Promise<void>=>{try{await navigator.clipboard.writeText(address());copied=true;}catch{showLink=true;}draw();};
 // Without an account nothing can be pushed: every retry is a new connection.
 const retry=():void=>{if(current?.mode==='anonymous')void start();else void push();};
 const draw=():void=>{
  const view=JSON.stringify([current,failure,busy,link,showLink,copied]);if(view===lastView)return;lastView=view;
  area.hidden=current?.mode==='off';area.replaceChildren();if(area.hidden)return;
  const state=busy==='push'?'uploading':busy==='start'?'starting':failure?'failed':current?.state??'idle';
  if(state==='uploading'||state==='starting')area.append(status(state==='starting'?text('等待授权…','Waiting for approval…'):current?.mode==='keyed'?text('同步中…','Syncing…'):text('上传中…','Uploading…')));
  else if(current?.mode==='paused'){
   // Connected, but the account's switch is off: nothing is sent, and the control leads to the switch.
   const label=text('云端同步已关闭','Cloud sync is off'),hover=text('如需开启请到平台「连接与 API Key」处设置打开','To turn it on, go to Connections & API Key on the platform');
   area.append(current.manageUrl?h('a',{class:'studio-cloud-state studio-cloud-off',text:label,title:hover,attrs:{href:current.manageUrl,target:'_blank',rel:'noopener noreferrer'}}):status(label,false,hover));
  }else if(state==='waiting'){
   area.append(status(text('等待授权…','Waiting for approval…')));
   if(current?.connect?.userCode)area.append(h('code',{class:'studio-cloud-code',text:current.connect.userCode,title:text('确认 popost.ai 页面显示的是这个验证码，再点允许','Check that popost.ai shows this code, then allow the connection')}));
   area.append(iconButton(copied?text('链接已复制','Link copied'):text('复制链接','Copy link'),'duplicate',()=>void copy()));
   if(showLink&&address()){const input=h('input',{class:'studio-cloud-link',attrs:{readonly:'','aria-label':text('授权链接','Approval link')}});input.value=address();input.addEventListener('focus',()=>input.select());area.append(input);}
  }else if(state==='saved')area.append(current?.mode==='keyed'?status(text('已打开云端同步','Cloud sync is on'),false,text('如需取消请到平台「连接与 API Key」处设置关闭','To turn it off, go to Connections & API Key on the platform')):status(text('已保存到云端','Saved to cloud')),...open());
  else if(state==='failed')area.append(status(errorText(failure?.code??current?.error?.code),true),iconButton(text('重试','Retry'),'refresh',retry));
  else if(state==='conflict'){
   area.append(status(text('网页端已有修改','Edited on the web'),true),...open());
   if(current?.mode==='keyed'){const overwrite=iconButton(text('覆盖','Overwrite'),'cloud',()=>void push(true));overwrite.title=text('用本地版本替换网页端的版本','Replace the web copy with this local version');area.append(overwrite);}
  }else if(!current)area.append(status(text('正在检查账号…','Checking account…')));
  else{
   const b=iconButton(current?.mode==='keyed'?text('立即同步','Sync now'):current?.webUrl&&current.dirty?text('本地改动未上传','Local changes not uploaded'):text('保存到云端','Save to Cloud'),'cloud',()=>{if(current?.mode==='keyed')void push();else void start();});
   b.id='studio-cloud-save';b.disabled=!current;b.title=text('在 popost 网页端管理你的所有资产','Manage all your assets on the Popost website');area.append(b);
  }
 };
 store.subscribe((v,previous)=>{if(v.state?.source!==previous.state?.source)void refresh();});
 // Back from popost.ai (the approval page, or the switch): what the user did there shows without waiting for a poll.
 window.addEventListener('focus',()=>void refresh());
 window.addEventListener('pagehide',()=>{alive=false;clearTimeout(timer);});draw();void refresh();
};
