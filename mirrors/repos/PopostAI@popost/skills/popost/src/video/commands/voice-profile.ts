import { holdVoice, InputsPending } from '../inputs/record';
import { printJson } from '../../core/util';
import { downloadVoiceAudio, hostedVoicePage, quoteHostedVoice, recordingNote, selectHostedVoice, speechPrice } from '../voice/hosted';
import { PREPARE_HINT, wordTimesPlan } from '../voice/word-times';
import { PriceNotAgreed } from '../wallet';
import { CREDIT_OPTIONS, walletFor } from './credits';
import { withTempDir } from '../host';
import { voiceProfile } from '../voice/profile';
import { completeVoice, registerVoice, speakProfile } from '../voice/profile';
import { CONSENT, createHostedVoice, SAMPLE } from '../voice/create';
import { PopostApiError } from '../../providers/errors';
import { command, PROJECT_OPTION, userPath, VideoCommandError, type Commands } from './shared';
import { voiceSampleCommand } from './voice-sample';
import { ClipsFirst, makeNarrator } from '../voice/narrator';
import { designPrice, designProblem, designVoice } from '../voice/design';
import { forgetNarration, narrationNote } from '../voice/narration';
import { PENDING_EXIT } from '../generate/index';

const add=command('register an uploaded voice reference shared by every spoken shot and voice-over in a project',{
 positionals:[{name:'project',help:'project directory'}],options:[
  {flag:'--speaker',required:true,metavar:'ID',help:'stable speaker id'},
  {flag:'--file',required:true,metavar:'AUDIO',help:'user-supplied voice reference'},
  {flag:'--mode',metavar:'MODE',help:'audio-first (default), or native-reference for a video model with timbre conditioning'},
  {flag:'--provider-voice',metavar:'ID',help:'optional existing cloned/preset voice id used by the configured synthesizer'},
  {flag:'--accent',metavar:'WORDS',help:'optional accent, dialect or vocal texture heard in the recording (for example "地道川渝四川话口音"); placed beside the reference audio at the start of the clip prompt for dual waveform + text locking'},
 ]},async(args,rt)=>{
 try{
  const mode=args.string('mode')??'audio-first';
  if(mode!=='audio-first'&&mode!=='native-reference')throw new Error('Choose audio-first or native-reference.');
  const project=userPath(rt,args.req('project'));const profile=await registerVoice(rt,project,args.req('speaker'),userPath(rt,args.req('file')),mode,args.string('provider-voice'),'user',undefined,undefined,args.string('accent'));
  await forgetNarration(rt,project,args.req('speaker'));printJson(rt,{ok:true,profile});
 }catch(e){throw new VideoCommandError(String(e));}
});
const speak=command('generate final dialogue or voice-over from the same registered voice; visible speaking footage must lip-sync to this exact result',{
 positionals:[{name:'project',help:'project directory'}],options:[
  {flag:'--speaker',required:true,metavar:'ID',help:'registered speaker id'},
  {flag:'--text',required:true,metavar:'TEXT',help:'final spoken words'},
  {flag:'--out',required:true,metavar:'WAV',help:'final audio output'},
  ...CREDIT_OPTIONS,
 ]},async(args,rt)=>{
 try{
 const project=userPath(rt,args.req('project'));const profile=await voiceProfile(rt,project,args.req('speaker'));
 const hosted=profile?.providerVoice?.startsWith('popost:');
 if(hosted)await holdVoice(rt,project,args.req('project'),args.flag('confirm'),{speaker:args.req('speaker'),voice:profile!.providerVoice!,lines:[args.req('text')]});
 // A popost.ai voice is priced first: without --confirm the price is printed with exit code 3 and nothing is charged.
 const wallet=hosted?await walletFor(rt,args,await speechPrice(rt,[args.req('text')],profile!.providerVoice)):undefined;
 const said=await speakProfile(rt,project,args.req('speaker'),args.req('text'),userPath(rt,args.req('out')),wallet);printJson(rt,{ok:true,audio:args.req('out'),receipt:args.req('out')+'.voice.json',...(said.words?{words:args.req('out')+'.words.json'}:{}),chargedCredits:wallet?.spent??0});}
 catch(e){if(e instanceof PriceNotAgreed||e instanceof VideoCommandError||e instanceof InputsPending)throw e;throw new VideoCommandError(String(e));}
},(args)=>args.string('project'));
const complete=command('import real speech from the host voice service and bind it to the shared speaker profile',{
 positionals:[{name:'project',help:'project directory'}],options:[
  {flag:'--speaker',required:true,metavar:'ID',help:'registered speaker id'},
  {flag:'--text',required:true,metavar:'TEXT',help:'actual final spoken words'},
  {flag:'--file',required:true,metavar:'AUDIO',help:'actual result of the selected voice service'},
  {flag:'--out',required:true,metavar:'AUDIO',help:'audio destination with the matching file extension'},
  {flag:'--tool',required:true,metavar:'NAME',help:'actual host tool provenance'},
 ]},async(args,rt)=>{
 try{await completeVoice(rt,userPath(rt,args.req('project')),args.req('speaker'),args.req('text'),userPath(rt,args.req('file')),userPath(rt,args.req('out')),args.req('tool'));printJson(rt,{ok:true,audio:args.req('out'),receipt:args.req('out')+'.voice.json'});}
 catch(e){throw new VideoCommandError(String(e));}
});
const create=command('create a personal voice on the connected popost.ai account from a recording of one person (an audio or a video file): 10 to 60 s of its sound become the sample. --consent is required: '+CONSENT+'. The new voice is listed by voice list and used like an official one',{
 options:[
  {flag:'--file',required:true,metavar:'AUDIO_OR_VIDEO',help:'the recording: an audio or a video file ffmpeg can read, one person speaking clearly'},
  {flag:'--name',required:true,help:'the name of the voice in the catalog, 1 to 100 characters'},
  {flag:'--language',choices:['zh','en'],help:'what the voice speaks: zh or en'},
  {flag:'--description',help:'a note on the voice, at most 500 characters'},
  {flag:'--start',kind:'number',metavar:'SECONDS',help:'where in the recording the sample starts (default 0); at most 60 s from there are used'},
  {flag:'--consent',kind:'flag',help:'required: '+CONSENT},
  PROJECT_OPTION,
 ]},async(args,rt)=>{
 try{
  const language=args.string('language') as 'zh'|'en'|undefined, description=args.string('description'), start=args.number('start');
  const made=await createHostedVoice(rt,{file:userPath(rt,args.req('file')),name:args.req('name'),consent:args.flag('consent'),...(language?{language}:{}),...(description!==undefined?{description}:{}),...(start!==undefined?{start}:{})});
  const id=String(made.voice.id);
  printJson(rt,{ok:true,voice:made.voice,sample:made.sample,...(made.sample.seconds<SAMPLE.goodSeconds?{shortSample:'The voice was made from '+made.sample.seconds+' s of speech. '+SAMPLE.goodSeconds+' to '+SAMPLE.bestSeconds+' s gives a closer voice: tell the user, and make it again from a longer recording if they have one.'}:{}),...(made.again?{note:'This voice was already made from the same sample and name; nothing new was created.'}:{}),next:'popost video voice use <project> --speaker <speaker> --voice '+id+' (or popost:'+id+' for plan --voice and template fill --speak)'});
 }catch(e){if(e instanceof PopostApiError)throw e;throw new VideoCommandError(e instanceof Error?e.message:String(e));}
},(args)=>args.string('project'));
const list=command('read the current published official and personal voice catalog (--scope all, mine or official); never charges',{
 options:[{flag:'--scope',help:'all, mine or official (default all)'},{flag:'--page',kind:'number',help:'page number'}],
},async(args,rt)=>{ const page=await hostedVoicePage(rt,args.string('scope')??'all',args.number('page')??1); printJson(rt,{ok:true,...page,...(page.items.some(v=>v.creditsPer1k===0)?{notes:['Voices with "creditsPer1k": 0 are free for a limited time for accounts with a current plan (others are not shown them) and are the first choice: default-male and default-female speak with the one marked "freeDefaultFor". "wordTimes": false: the words are timed by a transcriber on this machine at no charge (popost video transcriber prepare), else by popost.ai at a price the speaking command shows first. "speedControl": false: the voice has no speed setting; when the user asks for another speaking speed, recommend a paid voice (paid-male, paid-female or the id of a voice without "creditsPer1k": 0). "paidVoiceId": the paid voice of the same person, to offer with its quote when the free ones are busy. "sharedWith": a free voice made from the user\'s own recording, and the services that recording is sent to when a line is spoken; say so to the user with the voice and its price before speaking (popost video voice quote and popost video inputs show print the sentence).']}:{})}); });
const quote=command('quote speech for a selected platform voice without charging',{
 options:[{flag:'--voice',required:true,help:'platform voice id, default-male or default-female (the free voice of that default while there is one), paid-male or paid-female (the paid default, with word times and a speed setting)'},{flag:'--text',required:true,help:'final spoken words'}],
},async(args,rt)=>{const voice=await selectHostedVoice(rt,args.req('voice'));const text=args.req('text');const timing=await wordTimesPlan(rt,[text],voice.id);const wordTimes=timing.items.reduce((n,i)=>n+i.credits,0);
 printJson(rt,{ok:true,voice:voice.id,name:voice.name,credits:await quoteHostedVoice(rt,voice.id,text),...(voice.creditsPer1k===0?{free:true}:{}),...(recordingNote(voice)?{recording:recordingNote(voice)}:{}),...(voice.wordTimes===false?{wordTimes:{credits:wordTimes,by:timing.hear?(wordTimes?'popost.ai transcription (show the user this price with the voice-over; '+PREPARE_HINT+')':'a transcriber on this machine, no charge'):'nobody: '+(timing.note??'')}}:{}),...(voice.speedControl===false?{speed:'This voice has no speed setting. When the user asks for another speaking speed, recommend a paid voice: popost video voice quote --voice paid-male (or paid-female).'}:{})});});
const use=command('select a platform voice for a project speaker and download its real preview; never clones it again. With --asked (the user named this voice) its preview is also the reference sound of the speaker\'s AI clips; in a mixed video with AI clips, run voice narrator after making the clips so the narration matches their rendered voice',{
 positionals:[{name:'project',help:'project directory'}],options:[{flag:'--speaker',required:true,help:'stable project speaker id'},{flag:'--voice',required:true,help:'platform voice id, default-male or default-female'},
  {flag:'--asked',metavar:'WORDS',help:'the user\'s own words that named this voice; without them a catalog voice never speaks in AI clips (they keep the model\'s own voice)'}],
},async(args,rt)=>{const voice=await selectHostedVoice(rt,args.req('voice'));const asked=args.string('asked')?.trim();await withTempDir(rt,'popost-selected-voice-',async dir=>{const sample=rt.path.join(dir,'sample.wav');await downloadVoiceAudio(rt,voice.sampleUrl,sample);const profile=await registerVoice(rt,userPath(rt,args.req('project')),args.req('speaker'),sample,'audio-first','popost:'+voice.id,'preset',asked);await forgetNarration(rt,userPath(rt,args.req('project')),args.req('speaker'));printJson(rt,{ok:true,voice:voice.id,name:voice.name,profile,...(asked?{note:'The user named this voice: every speaking AI clip of '+args.req('speaker')+' gets its preview as the reference sound. If this video also has non-AI narration by '+args.req('speaker')+', run popost video voice narrator <project> --speaker '+args.req('speaker')+' after the AI clips are made so the narration matches their rendered voice ("voice": "speaker:'+args.req('speaker')+'").'}:{})});});},(args)=>args.string('project'));
const design=command('design the one voice of a speaker of AI clips from a description, when the user gave no recording of it: popost.ai makes a short sample (one person, nothing else) that says --line in the described voice, registers it as the speaker\'s voice, and every clip in which they speak takes it as its reference sound, the first included. Run it for each speaker who speaks in more than one clip, before any clip is made. A described voice, never a copy of a person: describe the character, do not name a real person. Paid like speech: the price first',{
 positionals:[{name:'project',help:'project directory'}],options:[
  {flag:'--speaker',required:true,metavar:'ID',help:'the speaker id the lines of the clips use'},
  {flag:'--describe',required:true,metavar:'WORDS',help:'the voice in words: gender, age, pitch, timbre, pace, manner, accent (what is heard in the reference when a video is re-made), at most 1000 characters'},
  {flag:'--line',required:true,metavar:'TEXT',help:'the line the sample says: about 8 s of speech in the language the speaker speaks (30 Chinese characters or more, or 20 English words), one or two full sentences of theirs, at most 150 characters'},
  {flag:'--language',metavar:'TAG',help:'the language of the line, such as zh or en (default: the service tells by the line)'},
  {flag:'--take',kind:'int',metavar:'N',help:'another voice from the same words: 2, 3, … (default 1); each take is a new design and is charged'},
  ...CREDIT_OPTIONS,
 ]},async(args,rt)=>{
 const project=userPath(rt,args.req('project')),language=args.string('language')?.trim(),take=args.number('take');
 const o={speaker:args.req('speaker'),description:args.req('describe'),line:args.req('line'),...(language?{language}:{}),...(take!==undefined?{take}:{})};
 try{
  const problem=designProblem(o);
  if(problem)throw new VideoCommandError(problem);
  const items=await designPrice(rt,o);
  const wallet=await walletFor(rt,args,items);
  const made=await designVoice(rt,project,o,wallet,items[0]?.credits??0);
  printJson(rt,{ok:true,speaker:o.speaker,profile:made.profile,sample:made.sample,seconds:made.seconds,chargedCredits:made.chargedCredits,
   next:'Listen to '+made.sample+': it is the voice '+o.speaker+' speaks with in every clip. When it does not fit the character, run this again with other words in --describe (or --take 2); the new voice replaces this one. Then make the clips: popost video materials takes the sample by itself.'});
 }catch(e){if(e instanceof PriceNotAgreed||e instanceof VideoCommandError||e instanceof PopostApiError)throw e;throw new VideoCommandError(e instanceof Error?e.message:String(e));}
},(args)=>args.string('project'));
const narrator=command('the narration voice of a speaker whose AI clips speak, for the spans of the video that are not AI clips: the same voice. Whether the AI clips keep the model\'s own voice or use a catalog voice the user named as reference, the narration voice is cloned from the speaker\'s actual speech in their generated clips (make those clips first) so it matches their rendered timbre and acoustics; an upload is cloned (--consent); a catalog voice for a speaker in no AI clip is used as it is. Recorded in production/narration-voice.json; the fill then says "voice": "speaker:<id>". Making a voice charges nothing',{
 positionals:[{name:'project',help:'project directory'}],options:[
  {flag:'--speaker',required:true,metavar:'ID',help:'the speaker of the AI clips whose voice the narration takes'},
  {flag:'--fallback',metavar:'VOICE',help:'the one catalog voice (default-male, default-female or an id) the narration speaks with when the voice cannot be cloned; the reason is recorded and the fill repeats it for the delivery notes'},
  {flag:'--consent',kind:'flag',help:'for a voice the user uploaded only (never for the model\'s own voice): '+CONSENT},
  {flag:'--name',help:'the name of the new personal voice, 1 to 100 characters (default: the speaker and the project)'},
  {flag:'--language',choices:['zh','en'],help:'what the voice speaks (default: the language of the clips)'},
  {flag:'--ignore-missing',kind:'flag',help:'decide with the clips that are made: the planned clips not made yet will not be made'},
 ]},async(args,rt)=>{
 const project=userPath(rt,args.req('project')),speaker=args.req('speaker'),language=args.string('language') as 'zh'|'en'|undefined;
 try{
  const r=await makeNarrator(rt,project,{speaker,consent:args.flag('consent'),ignoreMissing:args.flag('ignore-missing'),...(args.string('fallback')?{fallback:args.req('fallback')}:{}),...(args.string('name')?{name:args.req('name')}:{}),...(language?{language}:{})});
  printJson(rt,{ok:true,speaker,voice:r.narration.voice,from:r.narration.from,...(r.narration.name?{name:r.narration.name}:{}),...(r.narration.sources?{sources:r.narration.sources}:{}),...(r.narration.seconds!==undefined?{seconds:r.narration.seconds}:{}),...(r.narration.reason?{reason:r.narration.reason}:{}),made:r.made,
   notes:[...r.notes,narrationNote(r.narration),...(r.made&&r.narration.from==='clone'?['A personal voice named "'+(r.narration.name??'')+'" is now on the account (popost video voice list --scope mine).']:[])],
   next:'Write "voice": "speaker:'+speaker+'" in the fill (and in the voice plan: popost video inputs voice '+args.req('project')+' --speaker '+speaker+' --voice speaker:'+speaker+' --fill fill.json), then template fill --speak: the narration speaks only the lines of the spans that are not AI clips.'});
 }catch(e){
  if(e instanceof ClipsFirst){printJson(rt,{ok:false,pending:true,error:e.message});return PENDING_EXIT;}
  if(e instanceof PopostApiError)throw e;
  throw new VideoCommandError(e instanceof Error?e.message:String(e));
 }
},(args)=>args.string('project'));
export const voiceProfileCommands:Commands={list,create,use,quote,add,design,speak,complete,narrator,sample:voiceSampleCommand};
