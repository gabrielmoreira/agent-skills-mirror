const fs=require('node:fs'),path=require('node:path'), {execFileSync}=require('node:child_process');
const {storyText,dragPath}=require('./b-acting.cjs'),{ink,anchors}=require('./b-staging.cjs');
function preflight({text,tutorial=false,samples,copy=false,strokes,edits,attachment,track,source},base=process.cwd()){
  storyText(text,{tutorial});
  const movement=dragPath(samples,{copy}),schedule=ink({strokes,edits}),contact=anchors(attachment);
  let music={status:'pending',next:'Check the Tiptoes cache, permitted source and credits. Do not claim a track that is missing.'};
  if(track){
    const file=path.resolve(base,track);
    if(!fs.statSync(file).isFile()||typeof source!=='string'||!source.trim())throw Error('Supply the actual local music track and source');
    const stream=JSON.parse(execFileSync(process.env.FFPROBE||'ffprobe',['-v','error','-select_streams','a:0','-show_streams','-of','json',file])).streams[0];
    if(!stream)throw Error('No audio stream in local music');
    music={status:'check_track_identity_rights_and_credit',source,file,sha256:require('node:crypto').createHash('sha256').update(fs.readFileSync(file)).digest('hex')};
  }
  return {movement,schedule,contact,music};
}
module.exports={preflight};
if(require.main===module){
 const file=process.argv[2];
 if(!file)throw Error('node scripts/b9-preflight.cjs STORY_AND_DRAG.json');
 console.log(JSON.stringify(preflight(JSON.parse(fs.readFileSync(file)),path.dirname(path.resolve(file)))));
}
