"""Compact UTF-8 shot lists. Input is data only; no expressions or file includes."""
import re,shlex
def fields(row,number):
 out={}
 for word in shlex.split(row,comments=False,posix=True):
  key,eq,value=word.partition('=')
  if not eq or not re.fullmatch('[a-z_]+',key):raise ValueError('Expected key=value: '+word)
  if key in out:raise ValueError('Repeated '+key)
  if key in number:
   if not re.fullmatch(r'[+-]?(?:\d{1,7}(?:\.\d{0,7})?|\.\d{1,7})',value):raise ValueError('Bad number for '+key)
   value=float(value)if '.' in value else int(value)
  elif key=='keys':
   value=[[float(n) for n in knot.split(',')]for knot in value.split(';')]
  out[key]=value
 return out
def board(raw):
 from story42 import NUM,FIELDS
 info={};shots=[];scene={}
 for lineno,row in enumerate(raw.splitlines(),1):
  s=row.strip()
  if not s or s.startswith('#'):continue
  try:
   tag,_,rest=s.partition(' ');rest=rest.strip()
   if tag in ('@title','@language'):
    if tag[1:]in info:raise ValueError('Duplicate '+tag)
    info[tag[1:]]=rest
   elif tag in ('@set','@scene'):
    values=fields(rest,NUM)
    if set(values)-set(FIELDS)or set(values)&{'view','text','layers'}:raise ValueError('Invalid scene properties.')
    if tag=='@scene':scene.clear()
    scene.update(values)
   elif tag=='@unset':
    for key in rest.split():
     if key not in scene:raise ValueError('No active setting for '+key)
     del scene[key]
   elif tag=='+':
    if not shots:raise ValueError('Place a + layer below its shot.')
    shots[-1].setdefault('layers',[]).append(fields(rest,{'x','y','z','angle','direction','from','to','state','delay'}))
   else:
    head,sep,text=s.partition('::')
    if not sep:raise ValueError('Expected view [options] :: spoken line')
    chunks=head.split(None,1)
    if not chunks:raise ValueError('Missing view')
    options=fields(chunks[1],NUM)if len(chunks)>1 else {}
    if set(options)&{'view','text','layers'}:raise ValueError('Put the view first, speech after :: and layers on separate lines.')
    shots.append({**scene,**options,'view':chunks[0],'text':text.strip()})
  except (ValueError,IndexError)as e:raise ValueError(f'Line {lineno}: {e}')from e
 return dict(info,shots=shots)


def as_board(spec):
 """Export sparse editable shots. Refuse ambiguous metadata rather than losing it."""
 def number(n):
  if isinstance(n,int):return str(n)
  return format(n,'.7f').rstrip('0').rstrip('.') or '0'
 def field(k,v):
  if k=='keys':value=';'.join(','.join(number(n)for n in key)for key in v)
  elif isinstance(v,(int,float)):value=number(v)
  else:
   if '::' in v:raise ValueError('Use JSON to preserve a literal :: in an option.')
   value=shlex.quote(v)
  return k+'='+value
 def join(obj,exclude=()):
  return ' '.join(field(k,v)for k,v in obj.items()if k not in exclude)
 out=['@title '+spec['title'],'@language '+spec['language']]
 defaults=spec.get('defaults',{})
 if defaults:out.append('@scene '+join(defaults))
 for shot in spec['shots']:
  out.append((shot['view']+' '+join(shot,('view','text','layers'))).rstrip()+' ::'+(' '+shot['text'] if shot.get('text') else ''))
  for layer in shot.get('layers',[]):out.append('+ '+join(layer))
 text='\n'.join(out)+'\n'
 from story42 import compile_script
 if compile_script(board(text))!=compile_script(spec):raise ValueError('Use --format json to preserve this shot list losslessly.')
 return text
