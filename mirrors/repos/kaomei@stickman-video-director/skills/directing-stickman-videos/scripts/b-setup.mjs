// Agent entry for a selected B production. No downloads on import, doctor or setup without --install.
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {environment, profile, pythonFor, venvExe} from './b-environment.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const canvas = '@napi-rs/canvas';
const drawing = [canvas, 'sharp'];
const pillow = 'Pillow>=10.1,<13';
const numpy = 'numpy>=1.26,<3';
const scipy = 'scipy>=1.11,<2';
const sound = [pillow, numpy, scipy];
const cv = 'opencv-python-headless>=4.8,<5';
const studio = 'assets/b6/studio/requirements.txt';
const pinned = file => fs.readFileSync(path.join(root,file),'utf8').split(/\r?\n/).map(s=>s.trim()).filter(s=>s && !s.startsWith('#'));

export function dependencies(style, legacy = false) {
  const id = profile(style, legacy);
  switch (id) {
    case 'b1': case 'b2': case 'b4': case 'b5': return {node:drawing};
    case 'b3': case 'b10': return {node:drawing, pip:[pillow, numpy]};
    case 'b6': return {node:[], pip:pinned(studio), studio:true};
    case 'b6-legacy': return {node:drawing, pip:[pillow, numpy, cv]};
    case 'b7': return {node:drawing, pip:[pillow]};
    case 'b8': return {node:[], pip:sound};
    case 'b11': return {node:[canvas], pip:sound};
    case 'b12': return {node:[canvas], pip:[]};
    case 'b14': return {node:[], pip:[...pinned('scripts/b14/requirements.txt'), scipy]};
    case 'b15': return {node:[], pip:[...pinned('scripts/b15/requirements.txt'), pillow, scipy]};
    case 'edge': return {node:[], pip:['edge-tts>=7.2,<8']};
  }
}

function probe(exe, args, cwd = root, timeout = 25000) {
  return spawnSync(exe, args, {cwd, encoding:'utf8', timeout, windowsHide:true,
    env:{...process.env, PYTHONDONTWRITEBYTECODE:'1'}, maxBuffer:4*1024*1024});
}
function install(exe, args, cwd, label) {
  console.error('Preparing ' + label + ' …');
  const r = probe(exe, args, cwd, 300000);
  if (r.status !== 0) {
    // Never echo registry credentials, pip config or the full environment.
    const why = r.error?.code || (/not find a version|No matching distribution/i.test(r.stderr) ? 'no compatible wheel' :
      /EACCES|Permission denied/i.test(r.stderr) ? 'permission denied' : 'check network, package index and platform support');
    throw Error(label + ' failed (' + why + '). Retry setup after resolving this. No engine fallback.');
  }
}
function directory(dir) {
  try { fs.mkdirSync(dir, {mode:0o700}); }
  catch (e) { if (e.code !== 'EEXIST' || !fs.lstatSync(dir).isDirectory()) throw e; }
}
function missingNode(packages, cwd = root) {
  return packages.filter(name => probe(process.execPath, ['-e', name === canvas ?
    "require('@napi-rs/canvas').createCanvas(2,2)" : "require('sharp')({create:{width:1,height:1,channels:3,background:'red'}})"],cwd).status !== 0);
}
export function prepareNode(base, missing) {
  // npm ci removes its target. Only ever use it in a new, private staging directory.
  const modules = path.join(base,'node_modules');
  directory(modules);
  const staging = fs.mkdtempSync(path.join(os.tmpdir(),'svd-npm-'));
  try {
    for (const file of ['package.json','package-lock.json']) {
      const data = JSON.parse(fs.readFileSync(path.join(base,file),'utf8'));
      const source = data.packages ? data.packages[''] : data;
      for (const key of Object.keys(source.dependencies)) if (!missing.includes(key)) delete source.dependencies[key];
      fs.writeFileSync(path.join(staging,file), JSON.stringify(data));
    }
    const flags = ['ci','--ignore-scripts','--include=optional','--no-audit','--no-fund','--prefer-offline','--fetch-retries=1'];
    if (process.platform === 'win32') {
      install(process.execPath,[path.join(path.dirname(process.execPath),'node_modules/npm/bin/npm-cli.js'),...flags], staging, 'npm');
    } else install('npm', flags, staging, 'npm');
    if (missingNode(missing,staging).length) throw Error('Staged native modules failed to load. Check Node version and platform.');
    const src = path.join(staging,'node_modules');
    function merge(from, to) {
      for (const name of fs.readdirSync(from)) {
        if (name.startsWith('.')) continue;
        const dest=path.join(to,name), item=path.join(from,name);
        if (name.startsWith('@')) { directory(dest); merge(item,dest); continue; }
        if (fs.lstatSync(dest,{throwIfNoEntry:false})) continue;
        fs.cpSync(item,dest,{recursive:true,force:false,errorOnExist:true});
      }
    }
    merge(src,modules);
  } finally { fs.rmSync(staging,{recursive:true,force:true}); }
}

// Import native extensions, not just their package metadata. Match exact pins where supplied.
const pythonCheck = String.raw`
import sys, re, importlib, importlib.metadata as meta, json
if sys.version_info < (3,9) or (sys.argv[1]=='studio' and sys.version_info[:2]!=(3,12)):
    sys.exit(2)
imports={'pillow':'PIL.ImageFont','numpy':'numpy','scipy':'scipy.signal',
         'opencv-python-headless':'cv2','skia-python':'skia','resvg-py':'resvg_py',
         'wgpu':'wgpu','edge-tts':'edge_tts'}
missing=[]
for req in sys.argv[2:]:
    name=re.split('[<=>]',req)[0].lower()
    try:
        mod=importlib.import_module(imports[name])
        if name=='pillow':
            from PIL import Image
            Image.Resampling.NEAREST
            mod.FreeTypeFont.getlength
        if name=='skia-python': mod.Surface(2,2)
        installed=mod.__version__ if name=='opencv-python-headless' else meta.version(name)
        for op, value in re.findall(r'(==|>=|<)([0-9.]+)',req):
            want=tuple(map(int,value.split('.')))
            actual=tuple(map(int,re.match(r'[0-9.]+',installed)[0].split('.')))
            if not {'==':installed==value,'>=':actual>=want,'<':actual<want}[op]:
                raise ImportError()
    except Exception:
        missing.append(req)
print(json.dumps(dict(python=sys.executable,missing=missing)))
`;
function checkPython(exe, spec) {
  const r = probe(exe,['-B','-c',pythonCheck,spec.studio?'studio':'standard',...spec.pip],root,120000);
  if (r.error?.code==='ETIMEDOUT') throw Error('Python import check timed out. Check disk speed and retry setup.');
  if (r.status === 0) {
    try { return JSON.parse(r.stdout.trim().split('\n').at(-1)); } catch { /* unusable interpreter */ }
  }
  return {missing:[spec.studio?'Python 3.12':'Python >=3.9',...spec.pip]};
}
function preparePython(style, legacy, spec, current) {
  const dir=environment(style, legacy), exe=path.join(dir,venvExe);
  fs.mkdirSync(path.dirname(dir), {recursive:true,mode:0o700});
  directory(dir);
  const lock=path.join(dir,'.installing');
  try { fs.mkdirSync(lock); }
  catch { throw Error('Check for a concurrent setup or interrupted install at '+lock); }
  try {
    const owner=path.join(dir,'.svd');
    if (!fs.existsSync(owner)) {
      if (fs.readdirSync(dir).length!==1) throw Error('Refusing to change an unrecognized environment at '+dir);
      fs.writeFileSync(owner,'1\n',{flag:'wx'});
    }
    if (!fs.existsSync(exe)) {
      const base=[current,'python3.12','python3','python'].find(p=>p && p!==exe &&
        checkPython(p, {...spec,pip:[]}).python);
      if (base) install(base,['-I','-m','venv',dir],root,'private Python environment');
      else if (probe('uv',['--version']).status===0) {
        // uv refuses an existing non-venv directory. Resolve a managed interpreter first.
        const resolved=probe('uv',['python','find','3.12','--no-python-downloads']);
        if (resolved.status!==0) install('uv',['python','install','3.12','--no-bin'],root,'managed Python 3.12');
        const py=probe('uv',['python','find','3.12','--no-python-downloads']);
        if (py.status!==0) throw Error('Unable to locate Python 3.12');
        install(py.stdout.trim(),['-I','-m','venv',dir],root,'private Python environment');
      } else throw Error('Need '+(spec.studio?'Python 3.12':'Python >=3.9')+' with venv, or uv');
    }
    if (probe(exe,['-I','-c','import sys;sys.exit(sys.prefix==sys.base_prefix)']).status!==0)
      throw Error('Expected an isolated Python environment at '+dir);
    const {missing}=checkPython(exe,spec);
    if (missing.length) {
      install(exe,['-I','-m','pip','--disable-pip-version-check','--no-input','install','--no-user',
        '--only-binary=:all:','--retries','2',...spec.pip], root, style+' wheels ('+missing.join(', ')+')');
    }
    const checked=checkPython(exe,spec);
    if (checked.missing.length) throw Error('Python recheck failed: '+checked.missing.join(', '));
    fs.writeFileSync(path.join(dir,'.ready'),'1\n');
    return checked.python;
  } finally { fs.rmdirSync(lock); }
}

export function setup(args, option) {
  const style=option('--style'), legacy=option('--engine')==='legacy' || args.includes('--example');
  if (!/^B(?:[1-9]|1[0-5])$/.test(style) || (legacy && style!=='B6') ||
      (args.includes('--engine') && !(style==='B6' && ['studio','legacy'].includes(option('--engine')))))
    throw Error('Use setup --style B1..B15 [--install] [--engine legacy for B6]');
  const spec=dependencies(style,legacy), apply=args.includes('--install');
  const plus=Number(style.slice(1))>=11;
  const ffmpeg=(!plus && process.env.FFMPEG)||'ffmpeg', ffprobe=(!plus && process.env.FFPROBE)||'ffprobe';
  const enc=probe(ffmpeg,['-hide_banner','-encoders']);
  const host=[];
  if (Number(process.versions.node.split('.')[0])<20) host.push('Node >=20');
  if (enc.status!==0 || !/\blibx264\b/.test(enc.stdout) || !/\baac\b/.test(enc.stdout)) host.push('FFmpeg with libx264 + AAC');
  if (probe(ffprobe,['-version']).status!==0) host.push('ffprobe');
  const missing=missingNode(spec.node);
  const result={style,host,missingNode:missing,installed:[]};
  if (apply && host.length) throw Error('Prepare host prerequisites first: '+host.join(', ')+'. See references/b-setup.md');
  if (apply && missing.length) {
    prepareNode(root,missing);
    const failed=missingNode(spec.node);
    if (failed.length) throw Error('Existing node_modules conflict or unsupported platform: '+failed.join(', ')+'. Original packages preserved.');
    result.installed.push(...missing);
    result.missingNode=[];
  }
  const jobs=spec.pip?[style]:[];
  if (args.includes('--edge-tts')) jobs.push('edge');
  for (const job of jobs) {
    const edge=job==='edge', deps=edge?dependencies(job):spec;
    const explicit=!edge && (option('--python') || (['B6','B8'].includes(style) && process.env[style+'_PYTHON']));
    const python=explicit || pythonFor(job,legacy);
    const checked=checkPython(python,deps);
    const key=edge?'edgePython':'python';
    result[key]=checked.python;
    result[key+'Missing']=checked.missing;
    if (apply && checked.missing.length) {
      if (explicit) throw Error('Selected interpreter lacks '+checked.missing.join(', ')+'. Preserve it. Run setup without the override for a private environment.');
      result[key]=preparePython(job,legacy,deps,python);
      result.installed.push(job+' private environment');
      result[key+'Missing']=[];
    }
  }
  if (!apply && (host.length || missing.length || jobs.some(j=>result[(j==='edge'?'edgePython':'python')+'Missing'].length))) {
    process.exitCode=1;
    return {...result,ok:false};
  }
  const doctor=['scripts/autopilot.mjs','doctor','--style',style];
  if (legacy) doctor.push('--engine','legacy');
  if (result.python) doctor.push('--python',result.python);
  const verified=probe(process.execPath,doctor,root,90000);
  if (verified.status!==0) throw Error('Original '+style+' doctor failed. '+(verified.stderr || verified.stdout || verified.error?.code || '').slice(-1600));
  return {...result,ok:true,doctor:'passed'};
}
