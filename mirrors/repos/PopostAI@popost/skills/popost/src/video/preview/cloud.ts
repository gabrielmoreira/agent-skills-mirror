import { commandSyncs, deliverToCloud, type CloudDelivery } from '../../cloud/deliver';
import { CloudError } from '../../cloud/errors';
import { staleFileIndexes } from '../../cloud/push';
import { CloudService, type CloudProjectAdapter, type CloudStatus } from '../../cloud/service';
import type { CloudRecord } from '../../cloud/state';
import { sha256 } from '../../core/util';
import { PopostClient, isTimeout } from '../../providers/api';
import { inProject } from '../../providers/task';
import { timeoutSignal } from '../../providers/time';
import type { Runtime } from '../../runtime';
import { resolveInside } from './files';
import { fromReference } from '../sfx/extract';
import { createLoader } from './project';
import type { PreviewState } from './protocol';
import { REFERENCE_INFO, savedReference } from './reference';
import { projectStills } from './stills';

interface Saved { scope?: string; projectId: string; record?: CloudRecord; uploads?: Record<string,string> }
interface File { path: string; hash: string; bytes: number; absolute: string }
const object=(value:unknown):Record<string,unknown>=>value!==null&&typeof value==='object'&&!Array.isArray(value)?value as Record<string,unknown>:{};
const rows=(v:unknown):Record<string,unknown>[]=>Array.isArray(v)?v.map(object):[];
const hashes=new Map<string,{signature:string;hash:string}>();
/**
 * The finished film of a project: the MP4 the last `popost video render` wrote. The render notes where it is
 * (.studio/film.json), and a save carries it with the project under FILM_PATH, so the project in the account shows
 * what was delivered and not only the pieces. A film that is gone, or larger than a file may be, is left out.
 */
export const FILM_NOTE='.studio/film.json';
export const FILM_PATH='.studio/film/final.mp4';
export const noteFilm=async(rt:Runtime,dir:string,out:string):Promise<void>=>{
 const note=rt.path.join(dir,FILM_NOTE);await rt.fs.mkdir(rt.path.dirname(note));
 await rt.fs.writeFile(note,JSON.stringify({file:rt.path.resolve(rt.cwd,out),at:rt.now().toISOString()},null,2));
};
const filmFile=async(rt:Runtime,dir:string):Promise<File|undefined>=>{
 let absolute:unknown;try{absolute=object(JSON.parse(await rt.fs.readText(rt.path.join(dir,FILM_NOTE)))).file;}catch{return undefined;}
 if(typeof absolute!=='string'||!/\.mp4$/i.test(absolute))return undefined;
 const stat=await rt.fs.stat(absolute);if(!stat?.isFile||stat.size<=0||stat.size>MAX_FILE)return undefined;
 const signature=stat.size+':'+stat.mtimeMs;let hash=hashes.get(absolute)?.signature===signature?hashes.get(absolute)!.hash:undefined;
 if(!hash){hash=sha256(await rt.fs.readFile(absolute));hashes.set(absolute,{signature,hash});}
 return {path:FILM_PATH,hash,bytes:stat.size,absolute};
};
const MAX_FILE=250*1024*1024;
/** The platform takes this many files in one project; stills are left out before a project is refused for them. */
const MAX_FILES=500;
/**
 * How long one request of a sync may take before it is given up: a minute, plus a second for every MB it carries (the
 * upload of a file) or refers to (the sync of the project, which the platform checks file by file), fifteen minutes at
 * most. Without it a stalled connection would keep `popost video render` from ever returning.
 */
export interface CloudLimits { baseMs: number; perMbMs: number; capMs: number }
export const CLOUD_LIMITS: CloudLimits = { baseMs: 60_000, perMbMs: 1000, capMs: 15 * 60_000 };
export const cloudTimeoutMs = (bytes: number, limits: CloudLimits = CLOUD_LIMITS): number => Math.min(limits.capMs, limits.baseMs + Math.ceil(Math.max(0, bytes) / 1048576) * limits.perMbMs);
const named=(v:unknown):v is string=>typeof v==='string'&&v!=='';
/** What video.json names itself, read leniently: every material's file and words, every segment's scene and overlay (project/check.ts, namedFiles). */
const namedBySource=(source:unknown):string[]=>[
 ...rows(object(source).materials).flatMap(m=>[m.file,m.words].filter(named)),
 ...rows(object(source).segments).flatMap(s=>{const base=object(s.base);return [base.scene,object(base.overlay).scene].filter(named);}),
];
/**
 * The speech receipt beside a clip (`<clip>.speech.json`): what was measured of the speech in it. The check and the page
 * time a clip's beats by it (compile/words.ts), so a project whose segments or captions follow speech needs it wherever
 * it is opened. A clip without one is sent without one.
 */
const speechReceipts=async(rt:Runtime,dir:string,source:unknown):Promise<string[]>=>{
 const clips=rows(object(source).materials).filter(m=>m.kind==='video'&&named(m.file)).map(m=>String(m.file)+'.speech.json');
 const found=await Promise.all(clips.map(async file=>{const absolute=await resolveInside(rt,dir,file);return absolute&&(await rt.fs.stat(absolute))?.isFile?[file]:[];}));
 return found.flat();
};
/** Only dependencies named by video.json and its scene documents are uploaded. Cache, logs and credentials stay local. */
export const projectFiles = async (rt: Runtime, dir: string, source: unknown): Promise<File[]> => {
 const pending=[...namedBySource(source),...await speechReceipts(rt,dir,source)];
 const reference=await savedReference(rt,dir);
 if(reference)pending.push(REFERENCE_INFO,rt.path.relative(dir,reference));
 const seen=new Set<string>(), files:File[]=[];
 while(pending.length){
  const path=pending.shift()!;const absolute=await resolveInside(rt,dir,path);
  if(!absolute)throw new Error('Cloud save: project dependency is outside the project: '+path);
  const relative=rt.path.relative(dir,absolute).replace(/\\/g,'/');if(seen.has(relative))continue;seen.add(relative);
  const stat=await rt.fs.stat(absolute);if(!stat?.isFile)throw new Error('Missing cloud dependency: '+relative);
  // A sound cut from a reference is for the user's own re-make on this machine and is never uploaded (sfx/extract.ts).
  if(await fromReference(rt,absolute))throw new Error('Cloud save: '+relative+' is a sound taken from the reference for your own re-make; it never leaves this machine. Replace it with a sound of the catalogue (popost video sfx place without --prefer reference) or remove it, then save again.');if(stat.size>MAX_FILE)throw new Error('Cloud save accepts files up to 250 MB: '+relative);
  const signature=stat.size+':'+stat.mtimeMs;let hash=hashes.get(absolute)?.signature===signature?hashes.get(absolute)!.hash:undefined;
  if(!hash){hash=sha256(await rt.fs.readFile(absolute));hashes.set(absolute,{signature,hash});}
  files.push({path:relative,hash,bytes:stat.size,absolute});
  if(/\.(html?|css|js)$/i.test(path)){
   const text=await rt.fs.readText(absolute);
   const refs=[...text.matchAll(/(?:src|href)\s*=\s*["']([^"']+)["']|url\(\s*["']?([^"')]+)|(?:import\s*.*?from\s*|import\s*|import\()?["'](\.[^"']+\.(?:js|css))["']/g)].map(m=>m[1]??m[2]??m[3]??'');
   for(const ref of refs){if(/^(?:[a-z][a-z0-9+.-]*:|#|\/\/)/i.test(ref))continue;const clean=decodeURIComponent(ref.split(/[?#]/)[0]!);if(clean)pending.push(rt.path.relative(dir,rt.path.resolve(rt.path.dirname(absolute),clean)));}
  }
 }
 return files.sort((a,b)=>a.path<b.path?-1:a.path>b.path?1:0);
};
export const createVideoCloud = (base: Runtime, dir: string, state: ()=>Promise<PreviewState>, enabled=true, limits: CloudLimits = CLOUD_LIMITS): CloudService => {
 // The save is a request of this project: it carries the project's task, as the paid calls that made its clips do, so
 // the platform can tell which task a saved project belongs to. `render` and `preview` run outside a project context.
 const rt=base.project?base:inProject(base,dir,'video');
 const path=rt.path.join(dir,'.studio','cloud.json');let queue=Promise.resolve();
 const scope=():string=>{const current=rt.refreshAccount?{...rt,...rt.refreshAccount()}:rt;return sha256(new PopostClient(current).baseUrl+'|'+(current.credentialScope??current.env.POPOST_API_KEY??'browser-or-device'));};
 const read=async():Promise<Saved>=>{try{return JSON.parse(await rt.fs.readText(path)) as Saved;}catch{return {projectId:rt.randomUUID()};}};
 const write=async(value:Saved):Promise<void>=>{const temp=path+'.tmp';await rt.fs.writeFile(temp,JSON.stringify(value,null,2));await rt.fs.rename(temp,path);};
 const saved=async():Promise<Saved>=>{let value:Saved|undefined;queue=queue.then(async()=>{value=await read();if(!await rt.fs.stat(path))await write(value);});await queue;return value!;};
 const snapshot=async()=>{const s=await state();if(!s.source||!s.resolved)throw new Error('Fix the project before saving it to the cloud.');const own=await projectFiles(rt,dir,s.source),film=await filmFile(rt,dir).catch(()=>undefined);const files=film&&!own.some(f=>f.path===FILM_PATH)?[...own,film]:own;return {state:s,files,fingerprint:sha256(JSON.stringify([s.source,files.map(f=>[f.path,f.hash])]))};};
 const push=async(client:PopostClient,force:boolean,lang:'zh'|'en'):Promise<void>=>{
  const local=await saved(),snap=await snapshot();const uploads=local.scope===scope()?{...local.uploads}:{};
  // The cover and one still a shot (stills.ts), drawn here because nothing draws the project where it is shown. They are
  // no part of the fingerprint: they follow from the project, and a machine that cannot draw them still saves it.
  const stills=(await projectStills(rt,dir,snap.state.resolved!,snap.fingerprint)).files;
  const sent=[...snap.files,...stills.slice(0,Math.max(0,MAX_FILES-snap.files.length))];
  const r=snap.state.resolved!;
  // One pass: every file not yet uploaded goes up, then the project is synced with the upload ids.
  const send=async():Promise<Record<string,unknown>>=>{
  const files=[];
  for(const file of sent){
   let uploadId=uploads[file.hash];
   if(!uploadId){
    const ticket=object(await client.request('POST','/uploads',{body:{purpose:'video-project',projectId:local.projectId,fileName:rt.path.basename(file.path),mimeType:'application/octet-stream',bytes:file.bytes,sha256:file.hash},timeoutSec:limits.baseMs/1000}));
    const url=new URL(String(ticket.uploadUrl));if(url.protocol!=='https:')throw new Error('Cloud upload requires HTTPS.');
    const wait=cloudTimeoutMs(file.bytes,limits);
    const response=await rt.fetch(url.href,{method:'PUT',headers:object(ticket.headers) as Record<string,string>,body:Uint8Array.from(await rt.fs.readFile(file.absolute)).buffer,signal:timeoutSignal(rt,wait)}).catch((error:unknown)=>{
     // A stalled upload ends here, as a failure of the sync that names the file; the output of the command stands.
     if(isTimeout(error)&&!rt.signal?.aborted)throw new CloudError('UPLOAD_TIMEOUT','Cloud upload timed out after '+Math.round(wait/1000)+' s: '+file.path);
     throw error;
    });
    if(!response.ok)throw new Error('Cloud upload failed: '+response.status);
    uploadId=String(ticket.uploadId);uploads[file.hash]=uploadId;await write({...local,scope:scope(),uploads});
   }
   files.push({path:file.path,sha256:file.hash,bytes:file.bytes,uploadId});
  }
  return object(await client.request('POST','/projects/sync',{body:{projectId:local.projectId,title:object(snap.state.source).title??snap.state.project.name,width:r.canvas.width,height:r.canvas.height,assets:[],force,locale:lang,video:{source:snap.state.source,files,duration:r.frames/r.canvas.fps,fps:r.canvas.fps}},timeoutSec:cloudTimeoutMs(sent.reduce((sum,file)=>sum+file.bytes,0),limits)/1000}));
  };
  // An upload id is remembered for good, but the platform may no longer hold its bytes (a project deleted there, a
  // file since replaced): it names those files, and they are forgotten here, sent again and the project synced once more.
  const reply=await send().catch(async(error:unknown)=>{
   const stale=staleFileIndexes(error).flatMap(i=>sent[i]?[sent[i]!.hash]:[]);if(!stale.length)throw error;
   for(const hash of stale)delete uploads[hash];
   await write({...local,scope:scope(),uploads});
   return send();
  });
  if(typeof reply.deckId!=='string'||!reply.deckId||!Number.isSafeInteger(reply.version)||Number(reply.version)<0||typeof reply.webUrl!=='string')throw new Error('Cloud save returned an invalid project revision.');
  const webUrl=String(reply.webUrl);if(new URL(webUrl).origin!==new URL(client.baseUrl).origin)throw new Error('Cloud save returned an invalid project URL.');
  await write({scope:scope(),projectId:local.projectId,uploads,record:{assets:uploads,projectId:local.projectId,deckId:String(reply.deckId),webUrl,assetsUrl:String(reply.assetsUrl),version:Number(reply.version),fingerprint:snap.fingerprint,syncedAt:rt.now().toISOString()}});
 };
 const adapter:CloudProjectAdapter={info:async()=>{const local=await saved();const s=await state();return {projectId:local.projectId,title:String(object(s.source).title??s.project.name),pages:0};},record:async()=>{const local=await saved();return local.scope===scope()?local.record??null:null;},revision:async()=>(await snapshot()).fingerprint,push};
 return new CloudService(rt,()=>dir,{project:adapter,enabled});
};
/**
 * Sync a video project once from a command, with no Studio open (`popost video render`): the Studio's own adapter, so the
 * same files, the same uploads by content hash and the same `.studio/cloud.json`. `undefined` when no account is connected
 * or the host shows projects in its own editor; never throws.
 */
export const syncVideoProject = async (rt: Runtime, projectDir: string, lang: 'zh' | 'en', limits: CloudLimits = CLOUD_LIMITS): Promise<CloudDelivery | undefined> => {
 if(!commandSyncs(rt))return undefined;
 const dir=rt.path.resolve(rt.cwd,projectDir);const loader=createLoader(rt,{projectDir:dir,edit:true});
 return deliverToCloud(createVideoCloud(rt,dir,async()=>(await loader.load()).state,true,limits),lang,dir);
};
/**
 * `popost cloud push --dir <video project>`: sync it once now, the way `render` does, and with `force` over a web copy
 * edited since the last sync (DECK_CONFLICT otherwise). The caller prints the status; never opens anything.
 */
export const pushVideoProject = async (rt: Runtime, projectDir: string, options: { force: boolean; lang?: 'zh' | 'en' }): Promise<CloudStatus> => {
 const dir=rt.path.resolve(rt.cwd,projectDir);const loader=createLoader(rt,{projectDir:dir,edit:true});
 const service=createVideoCloud(rt,dir,async()=>(await loader.load()).state);
 try{return await service.push({force:options.force,...(options.lang?{lang:options.lang}:{})});}finally{service.dispose();}
};
