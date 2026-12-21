// Copy every video packet. Keep frame count and pad/trim only the soundtrack.
import fs from 'node:fs';
import {execFileSync as run} from 'node:child_process';
const [video,audio,out]=process.argv.slice(2);
if(!video||!audio||!out||fs.existsSync(out))throw Error('node scripts/b-mux.mjs VIDEO APPROVED_MIX NEW.mp4');
const inspect=file=>JSON.parse(run(process.env.FFPROBE||'ffprobe',['-v','error','-count_frames','-show_streams','-of','json',file])).streams;
const source=inspect(video).find(x=>x.codec_type==='video');
if(!source||!(+source.duration>0)||!(+source.nb_read_frames>0))throw Error('Expected a decodable video with stream duration');
run(process.env.FFMPEG||'ffmpeg',['-v','error','-n','-i',video,'-i',audio,'-map','0:v:0','-map','1:a:0','-c:v','copy','-c:a','aac','-af','apad,atrim=duration='+source.duration,'-movflags','+faststart',out]);
const streams=inspect(out);
const v=streams.find(x=>x.codec_type==='video'),a=streams.find(x=>x.codec_type==='audio');
if(v?.nb_read_frames!==source.nb_read_frames||!(Math.abs(+v.duration-source.duration)<.0011)||!(Math.abs(+a?.duration-source.duration)<.04))throw Error('Check frame count and sound tail before review');
console.log(JSON.stringify({frames:+v.nb_read_frames,video_seconds:+v.duration,audio_seconds:+a.duration,playback_review:'pending'}));

