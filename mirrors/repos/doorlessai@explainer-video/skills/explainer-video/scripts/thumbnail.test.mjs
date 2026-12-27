import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,existsSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {resolve} from 'node:path'
import {execFileSync} from 'node:child_process'
import {mkdtempSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {runInNewContext} from 'node:vm'
const root=fileURLToPath(new URL('../../../',import.meta.url))
const dir=resolve(root,'docs/thumbnails')
globalThis.window=globalThis
globalThis.ThumbFrames={}
await import('../../../docs/styles-data.js')
await import('../../../docs/thumbnails/cases.js')
await import('../../../docs/thumbnails/recipes.js')
await import('../../../docs/thumbnails/engine.js')
const E=ThumbEngine
test('Old case links resolve to the gallery without restoring a studio or loading demo frames',()=>{
 const html=readFileSync(resolve(dir,'index.html'),'utf8')
 const script=html.match(/<script>([\s\S]*?)<\/script>/)[1]
 assert(!/app\.js|localStorage|frames\//.test(html))
 for(const item of ThumbCases){
  for(const target of ['?case='+item.slug+'&view=edit','?case='+item.no+'#studio']){
   const location=new URL(target,'file:///docs/thumbnails/index.html')
   let dest
   location.replace=url=>{dest=new URL(url)}
   runInNewContext(script,{location,window:{ThumbCases},URL,URLSearchParams})
   assert.equal(dest.pathname,'/docs/index.html')
   assert.equal(dest.hash,'#thumbnails')
   assert.equal(dest.searchParams.get('cover'),item.no)
   assert.equal(dest.searchParams.has('edit'),!!item.art)
  }
 }
})
test('All 133 examples brief a new subject, independent of demo footage, claims and hooks',async()=>{
 await import('../../../docs/thumbnails/art/046.js')
 const asset=ThumbFrames['046-art'][0]
 const topic='Recovering deleted files',evidence='Illustrative restoration from backup'
 for(const zh of [true,false]){
  assert.equal(new Set(ThumbCases.map(t=>ThumbRecipes.recipe(t,zh).name)).size,22)
  for(const t of ThumbCases){
   for(const vertical of [true,false]){
    const text=ThumbRecipes.brief(t,zh,topic,evidence,vertical)
    for(const key of [topic,evidence,'#'+t.no,t.file,vertical?'9:16 · 1080×1920':'16:9 · 1280×720'])assert(text.includes(key),t.no)
    assert(!text.includes(t.hooks[0]),t.no)
   }
   const b=E.plan({reference:t.no,topic,evidence},[],asset)
   assert.equal(b.no,'');assert.equal(b.reference,t.no)
   assert.equal(b.topic,topic);assert.equal(b.title,topic);assert.equal(b.evidence,evidence)
   assert.equal(b.frames.length,0);assert(!b.bases)
   assert(!b.hooks.some(h=>t.hooks.includes(h)),t.no)
   assert(E.svg(b).includes(asset))
  }
 }
 assert.throws(()=>E.plan({reference:'014',case:'014',topic}))
 assert.throws(()=>E.plan({reference:'014'}))
 assert.equal(E.suggest('Recovering a deleted file').hooks[0],'RECOVERING A DELETED FILE?')
 assert.equal(E.suggest('为什么文件删除后还能从备份中恢复').hooks[0],'文件删除后还能从备份中恢复？')
})
test('014 uses three matching shots and independent editable headlines',async()=>{
 await import('../../../docs/thumbnails/art/014.js')
 await import('../../../docs/thumbnails/frames/014.js')
 const photos=ThumbFrames['014-art']
 assert.equal(new Set(photos).size,3)
 const p=E.plan({case:'014'},ThumbFrames['014'],photos[0])
 assert.deepEqual(p.candidates.map(c=>c.plate),[0,1,2])
 for(const [i,name] of ['014','014-fan','014-touch'].entries()){
  assert(Buffer.from(photos[i].split(',')[1],'base64').equals(readFileSync(resolve(dir,'art/'+name+'.jpg'))))
  const d=E.arranged(p,{...p.candidates[0],hook:'GONE FOR GOOD?',followHook:false},E.options(p)[i])
  assert.equal(d.plate,i);assert.equal(d.hook,'GONE FOR GOOD?')
  for(const vertical of [true,false]){
   const result=E.svg({...p,vertical,candidates:[d]})
   assert(result.includes(photos[i])&&result.includes('id="type"'))
   assert(!p.frames.some(frame=>result.includes(frame)))
  }
 }
})
test('One finished image, five hooks, three frames and three layouts for every video',async()=>{
 assert.equal(ThumbCases.length,133)
 assert.equal(new Set(ThumbCases.map(x=>x.no)).size,133)
 assert.deepEqual(ThumbCases.map(x=>x.slug).sort(),EXPLAINER_GALLERY_DATA.styles.map(x=>x.id).sort())
 const chosen=new Set()
 for(const t of ThumbCases){
  assert(existsSync(resolve(dir,t.file))&&existsSync(resolve(dir,t.proof)))
  await import('../../../docs/thumbnails/frames/'+t.no+'.js')
  const f=ThumbFrames[t.no];assert.equal(f.length,3);assert(f.every(E.validImage))
  const b=E.plan({case:t.slug},f)
  assert.equal(b.no,t.no);assert.equal(new Set(b.hooks).size,5)
  assert.equal(new Set(b.candidates.map(c=>c.layout)).size,3)
  chosen.add(t.layout)
  for(const vertical of [false,true]){
   b.vertical=vertical
   for(let i=0;i<3;i++){
    const svg=E.svg(b,i)
    assert(svg.includes(vertical?'width="1080" height="1920"':'width="1280" height="720"'))
    assert(svg.includes('id="scene"')&&svg.includes('id="type"')&&svg.includes('data:image/jpeg'))
    assert(!/NaN|undefined|Infinity/.test(svg.replace(/base64,[A-Za-z0-9+/=]+/g,'')))
   }
  }
 }
 assert.equal(chosen.size,12)
})
test('Changing a hook preserves the illustration and escapes supplied text',async()=>{
 await import('../../../docs/thumbnails/art/046.js')
 const b=E.plan({case:'046'},[],ThumbFrames['046-art'][0])
 const before=E.svg(b)
 b.candidates[0].hook='<script> & 芯片'
 const after=E.svg(b)
 assert.equal(before.split('<g id="type"')[0],after.split('<g id="type"')[0])
 assert(!after.includes('<script>'));assert(after.includes('&lt;'))
 b.candidates[0].hook=''
 assert(!E.svg(b).includes('<text'))
})
test('Fresh topic, number range, three independent editable variants and round trip',()=>{
 for(const topic of ['续航从6小时到18小时','How battery life went from 6 to 18 hours','Signal routing','光的折射']){
  const b=E.plan({topic})
  assert.equal(new Set(b.hooks).size,5)
  if(topic.includes('18'))assert(b.hooks[0].includes('6')&&b.hooks[0].includes('18'))
  assert.equal(E.svg(b),E.svg(JSON.parse(JSON.stringify(b))))
  assert.equal(new Set(b.candidates.map((_,i)=>E.svg(b,i))).size,3)
 }
})
test('Reject ambiguous cases and bad briefs',()=>{
 assert.throws(()=>E.plan({case:999}))
 assert.throws(()=>E.plan({topic:'X',layouts:[1,1,7]}))
 assert.throws(()=>E.plan({topic:'X',hooks:['Hi']}))
 assert(!E.validImage('file:///etc/passwd'))
})
test('CLI writes a portable project, protects existing outputs and reopens',()=>{
 const folder=mkdtempSync(resolve(tmpdir(),'ev-thumb-'))
 const cli=(...args)=>execFileSync(process.execPath,[resolve(root,'skills/explainer-video/scripts/thumbnail.mjs'),...args],{cwd:folder,stdio:'pipe'})
 cli('--case','085','--out','first')
 const existing=readFileSync(resolve(folder,'first/A.svg'),'utf8')
 const project=JSON.parse(readFileSync(resolve(folder,'first/project.json'),'utf8'))
 assert.equal(project.frames.length,0)
 assert(project.art&&project.candidates.every(c=>c.art&&c.layout===project.candidates[0].layout))
 assert(readFileSync(resolve(folder,'first/open.html'),'utf8').includes('project.html'))
 assert.throws(()=>cli('--case','046','--out','first'))
 cli('--project','first/project.json','--out','second')
 assert.equal(readFileSync(resolve(folder,'second/A.svg'),'utf8'),existing)
})
test('CLI keeps captioned frames opt-in when a case has no clean illustration',()=>{
 const folder=mkdtempSync(resolve(tmpdir(),'ev-thumb-'))
 const cli=(...args)=>execFileSync(process.execPath,[resolve(root,'skills/explainer-video/scripts/thumbnail.mjs'),'--case','002',...args],{cwd:folder,stdio:'pipe'})
 cli('--vertical','--out','brief')
 assert(readFileSync(resolve(folder,'brief/art-prompt.txt'),'utf8').includes('portrait 9:16'))
 for(const h of E.find('002').hooks)assert(readFileSync(resolve(folder,'brief/choices.txt'),'utf8').includes(h))
 for(const name of ['A.svg','B.svg','C.svg','project.json','open.html'])assert(!existsSync(resolve(folder,'brief',name)))
 cli('--mode','code','--out','explicit')
 assert.equal(JSON.parse(readFileSync(resolve(folder,'explicit/project.json'),'utf8')).frames.length,3)
})
test('Bundled illustrations match their JPGs and keep their subjects while changing copy',async()=>{
 const artCases=ThumbCases.filter(t=>t.art)
 assert.equal(artCases.length,10)
 for(const item of artCases){
  const no=item.no
  await import('../../../docs/thumbnails/art/'+no+'.js')
  const picture=ThumbFrames[no+'-art'][0]
  assert(E.validImage(picture))
  assert(Buffer.from(picture.split(',')[1],'base64').equals(readFileSync(resolve(dir,'art/'+no+'.jpg'))))
  const project=E.plan({case:no},ThumbFrames[no]||[],picture)
  assert(project.candidates[0].art)
  assert(project.candidates.every(c=>c.color===E.accent(project,c.layout)))
  const scene=c=>c.art?(project.bases?.[c.plate]||project.art):project.frames[c.frame]
  assert.equal(new Set(project.candidates.map(scene)).size,item.plates?3:1,item.no)
  assert(project.candidates.every(c=>c.art))
  if(!item.plates){
   assert.deepEqual(E.options(project),[item.layout])
   assert.equal(new Set(project.candidates.map(c=>c.hook)).size,3)
   for(const c of project.candidates){
    assert(c.layout===item.layout && scene(c)===picture)
    for(const {id} of E.layouts)assert(scene(E.arranged(project,c,id))===picture)
   }
  }
  const uploaded=E.plan({case:no},project.frames,project.frames[0])
  assert(uploaded.candidates.every(c=>c.art&&c.plate===undefined))
  for(const vertical of [false,true]){
   project.vertical=vertical
   for(const [i,c] of project.candidates.entries()){
    const prev=c.hook
    const original=E.svg(project,i).split('<g id="type"')[0]
    c.hook='DIFFERENT COPY'
    assert(original===E.svg(project,i).split('<g id="type"')[0])
    c.hook=prev
   }
  }
 }
})
test('Six distinct illustrated directions for 004, with independent copy and material locks',async()=>{
 await import('../../../docs/thumbnails/art/004.js')
 await import('../../../docs/thumbnails/frames/004.js')
 const photos=ThumbFrames['004-art']
 const p=E.plan({case:'004'},ThumbFrames['004'],photos[0])
 assert.equal(new Set(p.bases).size,6)
 assert.deepEqual(p.candidates.map(c=>c.plate),[0,1,2])
 const names=['004','004-signal','004-switch','004-comic','004-city','004-portal']
 for(const [i,s] of photos.entries()){
  assert(E.validImage(s))
  assert(Buffer.from(s.split(',')[1],'base64').equals(readFileSync(resolve(dir,'art/'+names[i]+'.jpg'))))
 }
 const c=p.candidates[0],options=E.options(p)
 const samples=options.map(id=>E.arranged(p,c,id))
 assert.deepEqual(samples.map(d=>d.plate),[0,1,2,3,4,5])
 assert.equal(new Set(samples.map(d=>d.hook)).size,5)
 for(const v of samples){
  assert.equal(E.arranged(p,{...c,fixed:true},v.layout).plate,0)
  const edit=E.arranged(p,{...c,followHook:false,hook:'CUSTOM'},v.layout)
  assert.equal(edit.hook,'CUSTOM')
  for(const vertical of [false,true]){
   const svg=E.svg({...p,candidates:[v],vertical})
   assert(svg.includes(photos[v.plate]))
   assert(svg.includes('id="type"'))
  }
 }
})
test('Filtered frame choices are complete and never repeat within recommendations',async()=>{
 for(const item of ThumbCases.filter(t=>t.shots&&!t.art)){
  const frames=ThumbFrames[item.no]
  const p=E.plan({case:item.no},frames)
  const picks=E.options(p).map(id=>E.arranged(p,p.candidates[0],id).frame)
  assert.deepEqual(picks,item.shots,item.no)
  assert.equal(new Set(picks).size,picks.length)
  assert(picks.every(i=>!!frames[i]))
 }
})
