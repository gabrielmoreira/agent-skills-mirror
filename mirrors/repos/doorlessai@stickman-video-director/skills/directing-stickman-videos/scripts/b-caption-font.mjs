import {requireB4Glyphs} from './b4-font-coverage.mjs';
import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {pathToFileURL} from 'node:url';
const cache=new Map(), hashes=new Map();
export function fontId(file) {
  const s=fs.statSync(file), id=[file,s.ino,s.size,s.mtimeMs,s.ctimeMs].join('|');
  if(!hashes.has(id))hashes.set(id,createHash('sha256').update(fs.readFileSync(file)).digest('hex'));
  return hashes.get(id);
}
export function resolveCaptionFont(primary,text,style) {
  const extra=process.env.B_CAPTION_FONT;
  const options=extra?[path.resolve(extra)]:['/System/Library/Fonts/STHeiti Medium.ttc','C:/Windows/Fonts/msyh.ttc','/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc','/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc','/usr/share/fonts/truetype/wqy/wqy-zenhei.ttc'];
  for(const file of [primary,...options]) {
    if(file!==primary&&!fs.existsSync(file)) continue;
    const id=fontId(file)+'|'+[...new Set(text)].sort().join('');
    if(!cache.has(id)){
      try{requireB4Glyphs(file,text,'captions',style);cache.set(id,true)}
      catch(e){if(!e.message.includes('lacks glyphs'))throw e;cache.set(id,false)}
    }
    if(cache.get(id))return file;
  }
  throw Error(style+' caption font missing glyphs. Set B_CAPTION_FONT to a readable TTF/OTF or first face of a TTC covering the script, then check again.');
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  const [font,script]=process.argv.slice(2);
  if(!font||!script)throw Error('Usage: node scripts/b-caption-font.mjs ORIGINAL_FONT SCRIPT.txt');
  const file=resolveCaptionFont(font,fs.readFileSync(script,'utf8'),'B');
  console.log(JSON.stringify({file,sha256:fontId(file),language_fallback:file!==font}));
}
