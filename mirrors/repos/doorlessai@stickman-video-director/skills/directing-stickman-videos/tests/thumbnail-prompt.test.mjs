import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { tmpdir } from 'node:os'
import { prepare } from '../scripts/thumbnail-prompt.mjs'

const root=new URL('../',import.meta.url)
const read=rel=>readFileSync(new URL(rel, root),'utf8')
const cards=JSON.parse(read('references/thumbnail-templates.json'))
const library=read('references/thumbnail-prompts.md')
const picker=read('assets/thumbnail-templates/index.html')
const styles=Array.from('AB',s=>Array.from({length:10},(_,i)=>s+(i+1))).flat()
const args={first:'蓝色背包',second:'断掉的扣子',headline:'谁打开过？'}

test('20 unique templates, previews, source examples and local picker data agree',()=>{
  assert.deepEqual(cards.map(c=>c.example_style),styles)
  assert.equal(new Set(cards.map(c=>c.prompt)).size,20)
  const gallery=JSON.parse(picker.split('id="catalog">')[1].split('</script>')[0])
  const details=JSON.parse(picker.split('const details=')[1].split('\nconst catalog=')[0])
  for(const [i,card] of cards.entries()){
    assert.equal(card.id,'T'+String(i+1).padStart(2,'0'))
    assert.ok(card.prompt.includes(card.layout))
    const combined={...gallery[i],...details[i]}
    for(const [key,value] of Object.entries(card)) {
      if(!['example_headline','headline_zh','prompt','fit'].includes(key)) assert.deepEqual(combined[key],value)
    }
    const section=library.split('## '+card.id+' · ')[1].split('\n## ')[0]
    for(const part of [card.example_headline,card.layout,card.copy,card.art,card.lettering]) assert.ok(section.includes(part))
    const image=readFileSync(new URL('assets/thumbnail-templates/'+card.id+'.jpg',root))
    assert.ok(image.readUInt16BE(0)===0xffd8&&image.length<2000000)
  }
})
test('video × layout × cover remain independent across 8,000 choices',()=>{
  for(const video of styles) for(const card of cards){
    const template=card.id
    assert.equal(prepare({video,template}).cover_style,video)
    assert.equal(prepare({video,template,cover:'example'}).cover_style,card.example_style)
    for(const art of cards){
      const cover=art.example_style
      const result=prepare({video,template,cover,...args})
      assert.equal(result.video_style,video)
      assert.equal(result.template,template)
      assert.equal(result.cover_style,cover)
      assert.deepEqual(result.pending,[])
      assert.ok(result.layout_preview.endsWith('/'+template+'.jpg'))
      assert.ok(result.style_preview.endsWith('/'+art.id+'.jpg'))
      for(const part of [card.layout,art.art,art.lettering,...Object.values(args)])assert.ok(result.prompt.includes(part))
      assert.equal(result.prompt.split(args.headline).length,2)
      assert.ok(!result.prompt.includes(card.example_headline))
      if(card!==art)assert.ok(!result.prompt.includes(card.lettering))
    }
  }
})
test('local revisions, missing facts, wordless covers, wrong ids and conflicting instructions',()=>{
  const get=template=>prepare({video:'B8',template,cover:'example'})
  assert.match(get('t8').prompt,/ocean teal/)
  assert.match(get('T13').prompt,/blind spot/)
  assert.match(get('T13').prompt,/slanted arcade/)
  assert.match(get('T15').prompt,/mistake on the left and the corrected result on the right/)
  assert.doesNotMatch(get('T15').prompt,/comic panel/)
  assert.match(get('T19').prompt,/elapsed time/)
  assert.match(get('T20').prompt,/bright daylight on the left and dark night on the right/)
  assert.match(get('T16').prompt,/magnifying glass/)
  assert.equal(get('T12').pending.length,3)
  assert.ok(!get('T12').prompt.includes('7 DAYS'))
  for(const c of cards){
    const result=prepare({template:c.id,cover:'example','no-text':true,first:'x',second:'y'})
    assert.equal(result.headline,null)
    assert.deepEqual(result.pending,[])
    assert.ok(!result.prompt.includes(c.lettering))
    assert.ok(result.prompt.includes('Wordless'))
  }
  for(const opts of [{template:'T21'},{video:'A0'},{cover:'B11'},{'no-text':true,headline:'hook'}])
    assert.throws(()=>prepare({template:'T03',...opts}))
})
test('CLI can be run from a new project without an install dependency',()=>{
  const path=fileURLToPath(new URL('scripts/thumbnail-prompt.mjs',root))
  const invoke=(...args)=>spawnSync(process.execPath,[path,...args],{cwd:tmpdir(),encoding:'utf8'})
  assert.equal(JSON.parse(invoke('--list').stdout).length,20)
  const result=invoke('--video','B8','--template','T01','--cover','A8','--headline','纸船去哪了？')
  assert.equal(result.status,0)
  assert.equal(JSON.parse(result.stdout).headline,'纸船去哪了？')
  assert.notEqual(invoke('--template','T00').status,0)
})

test('direct links and gallery tiles share the same layout-only default and independent cover options',()=>{
  assert.ok(picker.includes("tile.onclick=()=>show(c)"))
  assert.ok(picker.includes("const next=layouts.get(id)"))
  assert.ok(picker.includes("if(next&&(!$('detail').open||current!==next))show(next)"))
  assert.ok(picker.split('function show(c){')[1].split('update()')[0].includes("$('cover').value=''"))
  for (const id of ['useLayout','useSample'])assert.ok(picker.includes('id="'+id+'"'))
  const cli=read('scripts/thumbnail-prompt.mjs').split('function find(')[1].split('const help =')[0]
  assert.equal(picker.split('function find(')[1].split('const styles=')[0].trim(),
    cli.replace('export function','function').replaceAll('find(styles,','find(artCards,').trim())
  const demo=prepare({video:'B8',template:'T05',cover:'B7'})
  assert.equal(demo.cover_style,'B7')
  assert.ok(demo.prompt.includes(cards[4].layout)&&demo.prompt.includes(cards[16].lettering))
})

test('Arabic offline labels cover every layout and preserve the prompt placeholders',()=>{
  const translations=JSON.parse(picker.split('id="translations">')[1].split('</script>')[0])
  const ar=translations['ar-EG']
  assert.deepEqual(Object.keys(ar.styles),styles)
  assert.deepEqual(Object.keys(ar.cards),cards.map(c=>c.id))
  const variables=s=>(s.match(/\{\w+\}/g)||[]).sort()
  for(const [key,value] of Object.entries(translations.en)){
    if(Array.isArray(value)) assert.equal(ar[key].length,value.length)
    else assert.deepEqual(variables(ar[key]),variables(value),key)
  }
  for(const {id,example_style} of cards){
    const {name,slots,hint,lettering}=ar.cards[id]
    assert.ok(ar.styles[example_style])
    assert.equal(slots.length,2)
    for(const text of [name,...slots,hint,lettering])assert.match(text,/\p{Script=Arabic}/u)
  }
})
