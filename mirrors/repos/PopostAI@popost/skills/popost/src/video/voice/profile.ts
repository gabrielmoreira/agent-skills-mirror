import { assertSeparateAudio } from '../native-audio';
import type { Runtime } from '../../runtime';
import { sha256 } from '../../core/util';
import { withTempDir } from '../host';
import { audioSeconds } from './index';
import { runTool } from '../tool';
import { runFfmpegOk } from '../media/ffmpeg';
import { hostedSpeech, selectHostedVoice } from './hosted';
import { NOTHING, type Wallet } from '../wallet';
import { speechReplicationProblems } from '../replication/production';

/**
 * A speaker's registered voice. origin: 'user', a recording the user gave (voice add); 'designed', a voice made from a
 * description of the character before any clip (voice design: design.ts); 'native', the voice a video model gave the
 * speaker in a clip (the narrator's first clip: narrator.ts; projects made before designed voices); 'preset', a catalog
 * voice (voice use). chosenByUser: the user's
 * words that named a catalog voice. Only then does a preset also condition the speaker's AI clips; a catalog voice the
 * agent picked never does (the clips keep the model's own voice). Files written before the field have none: picked.
 */
export interface VoiceProfile { id: string; reference: string; sha256: string; mode: 'audio-first' | 'native-reference'; providerVoice?: string; origin?: 'user' | 'native' | 'preset' | 'designed'; chosenByUser?: string; designed?: DesignedVoice; accent?: string }
/** What a designed voice was made from: the description of the voice and the line its sample says (voice/design.ts). */
export interface DesignedVoice { description: string; line: string; language?: string }
/** Whether a profile may be the voice reference of AI clips: an upload, a native take, or a catalog voice the user named. */
export const conditionsClips = (p: VoiceProfile): boolean => p.origin === 'preset' ? Boolean(p.chosenByUser?.trim()) : !(!p.origin && p.providerVoice);
interface Voices { version: 1; speakers: VoiceProfile[] }
export const readVoices = async (rt: Runtime, dir: string): Promise<Voices> => {
  const path = rt.path.join(dir,'voices.json');
  if (!(await rt.fs.stat(path))) return {version:1,speakers:[]};
  const data = JSON.parse(await rt.fs.readText(path)) as Voices;
  if (data.version!==1 || !Array.isArray(data.speakers)) throw new Error('voices.json must contain version 1 and a speakers list.');
  return data;
};
export const voiceProfile = async (rt: Runtime, dir: string, id: string): Promise<VoiceProfile | undefined> => {
  const voices=await readVoices(rt,dir), profile=voices.speakers.find(v=>v.id===id);
  if (!profile && voices.speakers.length) throw new Error('No shared voice profile for speaker "'+id+'". Register it before generating dialogue.');
  if (profile) {
    const rel=rt.path.relative(rt.path.resolve(dir),rt.path.resolve(dir,profile.reference));
    if (!rel || rel.startsWith('..') || rt.path.isAbsolute(profile.reference)) throw new Error('Voice reference must be inside the project.');
    if (sha256(await rt.fs.readFile(rt.path.resolve(dir,profile.reference)))!==profile.sha256) throw new Error('The voice reference changed. Register the new voice before generating dialogue.');
  }
  return profile;
};
export const registerVoice = async (rt: Runtime, dir: string, id: string, file: string, mode: VoiceProfile['mode'], providerVoice?: string, origin: NonNullable<VoiceProfile['origin']> = 'user', chosenByUser?: string, designed?: DesignedVoice, accent?: string): Promise<VoiceProfile> => {
  if (!/^[a-zA-Z0-9_-]+$/.test(id)) throw new Error('Speaker id uses letters, numbers, _ and -.');
  if (!['audio-first','native-reference'].includes(mode)) throw new Error('Voice mode is audio-first or native-reference.');
  const duration=await audioSeconds(rt,file);
  if (!(duration>0 && duration<=300)) throw new Error('Supply a voice reference with 0 to 300 seconds of readable audio.');
  const reference='assets/voices/'+id+'.wav';
  const normalized=await withTempDir(rt,'popost-voice-reference-',async temp=>{
    const wav=rt.path.join(temp,'reference.wav');
    await runFfmpegOk(rt,['-y','-loglevel','error','-i',file,'-vn','-ac','1','-ar','48000','-c:a','pcm_s16le',wav]);
    return rt.fs.readFile(wav);
  });
  const bytes=normalized;await rt.fs.writeFile(rt.path.join(dir,reference),bytes);
  const chosen=origin==='preset'?chosenByUser?.trim():undefined;
  const accentText=accent?.trim().slice(0,200)||undefined;
  const profile:VoiceProfile={id,reference,sha256:sha256(bytes),mode,origin,...(providerVoice?{providerVoice}:{}),...(chosen?{chosenByUser:chosen}:{}),...(origin==='designed'&&designed?{designed}:{}),...(accentText?{accent:accentText}:{})};
  const voices=await readVoices(rt,dir);voices.speakers=[...voices.speakers.filter(v=>v.id!==id),profile];
  await rt.fs.writeFile(rt.path.join(dir,'voices.json'),JSON.stringify(voices,null,2));return profile;
};
/**
 * One shared cloned/preset voice for visible speakers and voice-over; never substitute an unrelated system voice.
 * Word times the synthesizer gave (hosted speech does) are kept beside out as <out>.words.json; returns that path.
 */
export const speakProfile = async (rt: Runtime, dir: string, id: string, text: string, out: string, wallet: Wallet = NOTHING()): Promise<{ words?: string }> => {
  await assertSeparateAudio(rt, dir);
  const replication = await speechReplicationProblems(rt, dir);
  if (replication.some(p => p.level === 'error')) throw new Error(replication.map(p => p.message).join(' '));
  const profile=await voiceProfile(rt,dir,id);
  if (!profile || !text.trim()) throw new Error('Register the speaker and supply the final spoken text.');
  return withTempDir(rt,'popost-shared-voice-',async temp=>{
    const request=rt.path.join(temp,'request.json'), audio=rt.path.join(temp,'voice.wav');
    await rt.fs.writeFile(request,JSON.stringify({text,speaker:id,referenceAudio:rt.path.resolve(dir,profile.reference),voice:profile.providerVoice}));
    const hosted = profile.providerVoice?.startsWith('popost:');
    if (hosted) await hostedSpeech(rt, await selectHostedVoice(rt, profile.providerVoice!), text, audio, wallet, 1, out);
    else await runTool(rt,'POPOST_VOICE_CMD','The shared-voice synthesizer',[request,audio]);
    const seconds=await audioSeconds(rt,audio);
    const bytes=await rt.fs.readFile(audio);await rt.fs.writeFile(out,bytes);
    const provenance = hosted ? JSON.parse(await rt.fs.readText(audio+'.voice.json')) as Record<string,unknown> : {};
    await rt.fs.writeFile(out+'.voice.json',JSON.stringify({...provenance,version:1,speaker:id,text,seconds,voiceReferenceHash:profile.sha256,audioSha256:sha256(bytes),tool: hosted ? 'popost-hosted-voice' : 'POPOST_VOICE_CMD'},null,2));
    const words=await rt.fs.readFile(audio+'.words.json').catch(()=>undefined);
    if (!words) { await rt.fs.rm(out+'.words.json'); return {}; }
    await rt.fs.writeFile(out+'.words.json',words);
    return { words: out+'.words.json' };
  });
};

/** Import speech actually produced by the host's selected voice service, preserving its real provenance. */
export const completeVoice = async (rt: Runtime, dir: string, id: string, text: string, file: string, out: string, tool: string): Promise<void> => {
  await assertSeparateAudio(rt, dir);
  const replication = await speechReplicationProblems(rt, dir);
  if (replication.some(p => p.level === 'error')) throw new Error(replication.map(p => p.message).join(' '));
  const profile=await voiceProfile(rt,dir,id);
  if(!profile || !text.trim() || !tool.trim())throw new Error('Register the speaker and supply the exact spoken text and actual tool provenance.');
  const seconds=await audioSeconds(rt,file);
  const bytes=await rt.fs.readFile(file);await rt.fs.writeFile(out,bytes);
  await rt.fs.writeFile(out+'.voice.json',JSON.stringify({version:1,speaker:id,text,seconds,voiceReferenceHash:profile.sha256,audioSha256:sha256(bytes),tool},null,2));
};
