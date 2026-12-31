"""Actor, prop and creature tracks in the same world transform as the principal action."""
from creatures42 import SMALL,ANIMALS,play_pet,in_mouth,item,held,shark,bird,sin,cos,e
from film42 import glide
import motion42 as mot
def validate_layers(shot,roles,rules):
 from titles42 import check_glyphs
 layers=shot['layers']
 if not isinstance(layers,list)or len(layers)>16:raise ValueError('Provide at most 16 extra layers.')
 for index,a in enumerate(layers):
  def need(ok,message):
   if not ok:raise ValueError(f'Layer {index+1}: {message}')
  def bounded(value,low,high,label):
   need(type(value)in (int,float) and low<=value<=high,f'{label} must be {low}..{high}')
  need(isinstance(a,dict),'expected an object')
  mode=[k for k in ('prop','animal','role')if k in a]
  need(len(mode)==1,'choose prop, animal or role')
  mode=mode[0]
  allowed=dict(prop=SMALL,animal=ANIMALS+['shark','bird'],role=roles)[mode]
  need(a[mode] in allowed,'unknown '+mode)
  fields={'plane','direction','x','y','z','from','to',mode}
  if mode=='role':
   fields.update(['act','mood','delay','carry','motion'])
   for field in ('act','mood'):
    if field in a:need(a[field] in rules[field],'unknown '+field)
   bounded(a.get('delay',0),-120,120,'delay')
   if 'motion'in a:
    need(a['role'] in ('h','j') and a['motion'] in mot.MOTIONS and a['motion']!='away','use a lead role and forward/lateral motion')
    need('act' not in a,'select motion or act')
  else:
   fields.add('keys')
   if mode=='prop':
    fields.update(['state','angle','label'])
    bounded(a.get('angle',0),-20,20,'angle')
    bounded(a.get('state',0),0,1,'state')
    if 'label'in a:
     tag=a['label'];need(isinstance(tag,str) and tag.isprintable() and len(tag)<=18,'bad label');check_glyphs(tag)
   elif a[mode] not in ('shark','bird'):fields.add('carry')
  if 'carry'in a:need(a['carry']in SMALL,'unknown carry')
  need(not set(a)-fields,'invalid properties '+','.join(sorted(set(a)-fields)))
  need(a.get('plane','front') in ('back','front'),'plane is front or back')
  if a.get('plane')=='back':
   need(shot['view'] not in 'knock leak relay supply dial timer locker away toward hand switch pull drop floor insert choice note map sign phone radio clock screen'.split(),'use front on an insert or isolated close up')
  need(a.get('direction',1) in (-1,1),'direction must be -1 or 1')
  start=a.get('from',0);stop=a.get('to',1)
  bounded(start,0,1,'from');bounded(stop,0,1,'to');need(start<stop,'empty layer')
  bounded(a.get('z',1),.17,6,'z')
  if 'keys' not in a:
   bounded(a.get('x'),-900,1380,'x');bounded(a.get('y'),-650,920,'y')
  else:
   need('x' not in a and 'y'not in a,'choose keys or x,y')
   keys=a['keys'];need(isinstance(keys,list)and 1<=len(keys)<=40,'provide 1..40 keyframes')
   previous=-1
   for key in keys:
    need(isinstance(key,list)and 3<=len(key)<=(5 if mode=='prop' else 4),'expected [time,x,y,z?,angle?]')
    for val,bounds in zip(key,[(0,1,'time'),(-900,1380,'x'),(-650,920,'y'),(.17,6,'z'),(-20,20,'angle')]):bounded(val,*bounds)
    need(key[0]>previous,'times must increase');previous=key[0]

def tracks(q,t,plane):
 from people42 import pose
 import actor42
 for i,a in enumerate(getattr(q,'layers',())):
  if a.get('plane','front')!=plane or not a.get('from',0)<=q.u<=a.get('to',1):continue
  f=t-q.start;d=a.get('direction',q.d);z=a.get('z',1);ang=a.get('angle',0)
  clock=t+11*i;move=0
  if 'keys'in a:
   keys=a['keys']
   def at(j,default=0,u=q.u):
    return glide(u,*[(k[0],k[j]if len(k)>j else default)for k in keys])
   x,y,z,ang=at(1),at(2),max(.17,min(6,at(3,z))),at(4,ang)
   move=min(1,abs(at(1,u=q.u+1/q.n)-x)/z)
  else:x=a['x'];y=a['y']
  if 'prop'in a:item(a['prop'],x,y,z,clock,ang,a.get('state',0),a.get('label',''),d)
  elif 'animal'in a:
   kind=a['animal']
   if kind=='shark':shark(x,y,z,clock,d)
   elif kind=='bird':bird(x,y,z,clock,d)
   else:
    jaw=play_pet(kind,x,y,z,clock,d,move,.9*e(f,q.cue,q.cue+8),f)
    if 'carry'in a:in_mouth(jaw,a['carry'],clock,z,d)
  else:
   role=a['role'];lag=a.get('delay',0);m=a.get('mood','line')
   if 'motion'in a:
    b=mot.sample(a['motion'],role,f,q.n,d,x,y,z,lag)
    _,w,_=actor42.actor(b.k,clock,role,m,pose=b,carry='carry'in a)
    if 'carry'in a:held(a['carry'],w,b.z*.91,clock,.043*b.trail-.01*b.recoil,0,'',d)
   else:pose(q,f,clock,x,y,z,d,role,a.get('act','idle'),lag,m=m,prop=a.get('carry',''))
