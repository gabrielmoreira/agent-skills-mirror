"""One strict authoring format. The director and the CLI take the same path to the projector."""
import json,re,math,hashlib
from pathlib import Path
from movie42 import DIRECT
from motion42 import MOTIONS,landing_times
from outside42 import SITES,ANIMALS,SMALL
from type42 import cjk
from titles42 import check_glyphs,standard
ROLES='h j old red green rose driver plum'.split()
FX='bell chime thud click metal step splash cat radio hiss paper crowd alarm drop hum'.split()
ZONES='hall tank tunnel outside deck platform belt gate pump control stock kitchen room counter'.split()
LIGHT='day sunset night blackout red'.split()
WEATHER='clear rain storm snow wind'.split()
STATES='normal open closed crack shark dry empty calm arrive flash turn a b stamp plain floor on off put call'.split()
RULES=dict(view=list(DIRECT),place=list(SITES),animal=['']+ANIMALS,zone=ZONES,reverse=['']+ZONES,sky=['','day','sunset','night'],light=LIGHT,weather=WEATHER,prop=['']+SMALL,pet_prop=['']+SMALL,other=['']+SMALL,state=STATES,
 role=ROLES,friend=['']+ROLES,people=['public','undead','mixed'],act='idle point reach wave wave2 shh eat cover shrug sleep press thumb throw'.split(),
 mood='line oh wide tense squint sad smile soft'.split(),camera='auto hold push pull left right follow'.split(),fx=['auto','none']+FX)
NUM=dict(countdown=(0,108000),friend_size=(.55,1.15),interval=(7,44),level=(0,100),target=(0,100),day=(0,999),count=(0,18),beat=(0,1),delay=(0,300),tail=(0,300),hold=(12,1200),shake=(0,2.5),zoom=(1,1.4),baseline=(192,240),focus=(48,432),x=(53,427),
 direction=(-1,1),minute=(0,1439),advance=(-1440,1440),seed=(0,999999),sync=(1,8))
FIELDS=['text','label','sign','layers']+list(NUM)+list(RULES)
DEFAULT=dict(friend_size=1,reverse='',interval=11,level=79,target=14,sky='',place='custom',zone='hall',light='day',weather='clear',direction=1,role='h',friend='',pet_prop='',other='',day=0,people='public',state='normal',act='idle',camera='auto',
 sign='',label='',delay=0,tail=4,zoom=1.,focus=240,minute=715,advance=5,fx='auto')
AUTO_PROP={'hatch':'oxygen','unlock':'key','recover':'key','current':'boat','duplex':'radio','knock':'hammer','pour':'jar','supply':'can','relay':'fuse','throw':'ball','toss':'apple','choice':'key','phone':'phone','radio':'radio','clock':'clock','map':'map','note':'paper','pull':'wheel','switch':'button','insert':'key','hand':'key','floor':'coin','drop':'coin','light':'torch','feed':'fish','fetch':'key','eat':'bun','carry':'bag','show':'key'}
DUR=dict(photo=54,hatch=50,unlock=48,recover=51,tide=64,current=68,duplex=56,monitor=47,below=54,window=47,bridge=64,skiff=62,pool=49,pour=63,knock=64,leak=53,timer=40,dial=48,supply=53,locker=54,relay=57,stairs=81,down=81,throw=57,toss=58,push=68,tow=67,walk=64,carry=54,sneak=61,outside=63,run=60,brake=38,dash=41,away=70,toward=43,kneel=41,lunge=48,
         fetch=55,hand=44,switch=38,pull=48,door=51,reveal=51,drop=43,choice=52,map=45,turn=39,pet=36,peek=39,feed=46,crowd=49,queue=48,rescue=51)
DUR['pass']=49
HITS={'photo':'paper','unlock':'click','recover':'splash','tide':'splash','duplex':'radio','current':'splash','monitor':'hum','window':'hum','skiff':'splash','pool':'splash','pour':'splash','leak':'hiss','dial':'click','timer':'alarm','supply':'paper','locker':'thud','relay':'click','throw':'thud','toss':'splash','push':'step','tow':'step','switch':'click','pull':'thud','door':'thud','hand':'click','phone':'chime','radio':'radio','note':'paper','map':'paper','feed':'drop','pass':'click','drop':'thud','floor':'step','shadow':'hum','flood':'splash','reveal':'hiss','rescue':'crowd','queue':'crowd','crowd':'crowd','light':'click','shock':'drop'}
DEFAULT_MOOD={'sneak':'tense','shock':'wide','reaction':'oh','idea':'smile','wave':'smile','turn':'oh','glass':'oh','peek':'squint','sleep':'soft','eat':'smile','run':'tense','brake':'oh','dash':'tense','flood':'wide','hide':'squint','light':'tense','kneel':'soft','listen':'oh'}
def clean(v,name,maxn=180):
 if not isinstance(v,str)or len(v)>maxn or re.search(r'[\x00-\x1f\x7f]',v):raise ValueError(f'{name} needs a plain string of up to {maxn} characters')
 return v.strip()
def validate(row,index,lang,defaults):
 if not isinstance(row,dict):raise ValueError('Expected one shot object')
 unknown=set(row)-set(FIELDS)
 if unknown:raise ValueError('Unknown fields '+', '.join(sorted(unknown)))
 data=dict(DEFAULT,**defaults);data.update(row)
 if 'view' not in data:raise ValueError('A camera view is required')
 v=data['view']
 if not isinstance(v,str) or v not in DIRECT:raise ValueError('Invalid view '+str(v))
 data.setdefault('text','')
 data.setdefault('seed',index)
 data.setdefault('hold',DUR.get(v,32))
 data.setdefault('mood',DEFAULT_MOOD.get(v,'line'))
 data.setdefault('prop',AUTO_PROP.get(v,''))
 data.setdefault('animal',('penguin' if data['place']=='aquarium'else 'dog') if v in ('feed','fetch','pet')else '')
 data.setdefault('count',4 if v=='supply' else 8 if v in ('crowd','rescue','queue')else 0)
 data.setdefault('baseline',237 if v in MOTIONS or v in ('bridge','skiff','stairs','down','push','tow','throw','toss','pair','wide','stand','pass','mid','show','rescue','queue','feed','crowd','wave','hide','pet','fetch','flood')else 223)
 if v=='choice' and not data['other']:data['other']='battery' if data['prop']!='battery' else 'key'
 if v=='outside'and 'zone'not in row:data['zone']='outside'
 if v=='away' and data['role']!='h':raise ValueError('Back view away is designed for role h')
 if v in (*MOTIONS,'bridge','stairs','down','push','tow') and data['role']not in ('h','j'):raise ValueError('Contact charts support h and j as lead. Other actors can use full acting, duo and crowd views.')
 if data['friend'] and data['friend']==data['role']:raise ValueError('Use two different actors in a two-shot')
 if v in ('feed','fetch','pet')and not data['animal']:raise ValueError('Select an animal for '+v)
 if data['pet_prop']:
  if not data['animal']:raise ValueError('pet_prop needs an animal')
  if v in ('fetch','choice','clock','note','map','sign','screen','phone','switch','pull','drop','floor','hand'):raise ValueError('Use pet_prop with an onscreen animal. fetch already uses prop.')
  if data['prop']==data['pet_prop']:raise ValueError('pet_prop is already carried. Do not duplicate it in prop.')
 if v in AUTO_PROP and not data['prop']:raise ValueError('Select a prop for '+v)
 if data['friend_size']!=1 and v not in ('pair','pass','rescue'):raise ValueError('Use friend_size in pair, pass or rescue')
 if v=='unlock'and data['prop']!='key':raise ValueError('Unlock accepts a key')
 if v=='pour'and data['prop'] not in ('bucket','jar','cup','bottle'):raise ValueError('Pour from a jar, bucket, bottle or cup.')
 if v=='choice'and data['prop']==data['other']:raise ValueError('Give the viewer two distinct objects')
 if v=='switch' and data['prop']not in ('button','wheel'):raise ValueError('Use button or wheel in switch')
 if v=='pull' and data['prop']not in ('button','wheel'):raise ValueError('Use wheel or button for the lever')
 if v=='pass' and data['prop'] in ('umbrella','table','chair'):raise ValueError('Choose a hand-sized object to pass')
 if v=='away' and data['prop']:raise ValueError('Use carry or toward to show the prop on the move')
 if v=='monitor' and data['state']=='arrive' and data['role']not in ('h','j'):raise ValueError('Use h or j for the walk into view')
 if v in ('pair','pass','duplex') and not data['friend']:data['friend']='j'if data['role']!='j'else 'h'
 for name,allowed in RULES.items():
  if data[name] not in allowed:raise ValueError(f'{name}={data[name]!r}. Expected '+', '.join(allowed))
 for key,(a,b) in NUM.items():
  if key not in data:continue
  x=data[key]
  if type(x) not in (float,int) or not a<=x<=b or (key not in ('beat','shake','zoom','x','focus','friend_size')and type(x)!=int):raise ValueError(f'{key} outside {a}–{b} or wrong numeric type')
 if data['direction'] not in (-1,1):raise ValueError('direction must be 1 or -1')
 if 'beat' in data and 'sync' in data:raise ValueError('Choose sync or beat')
 if v=='knock':
  length=((data['count'] or 3)-1)*data['interval']+7
  if length>1193:raise ValueError('Too many taps in one shot')
  data['hold']=max(data['hold'],length+7)
 text=clean(data['text'],'text',416)
 phrases=[s.strip()for s in text.split('|')]if text else []
 if len(phrases)>8 or any(not s for s in phrases):raise ValueError('Use up to 8 non-empty spoken phrases per shot')
 if 'sync'in data and data['sync']>len(phrases):raise ValueError('sync exceeds the number of spoken phrases')
 for phrase in phrases:
  if not any(c.isalnum()for c in phrase):raise ValueError('No spoken words in '+phrase)
  if sum(1.87 if ord(c)>255 else 1 for c in phrase)>48:raise ValueError('Too wide for a single caption. Add | at a natural thought boundary in '+phrase)
  check_glyphs(phrase if lang=='zh' else standard(phrase))
 for k in ('label','sign'):
  data[k]=clean(data[k],k,32)
  if data[k]:check_glyphs(data[k])
 if 'layers'in data:
  from layers42 import validate_layers
  validate_layers(data,ROLES,RULES)
 data.update(text='|'.join(phrases),lang=lang,d=data.pop('direction'))
 data.setdefault('x',None)
 return data
def compile_script(script,lang=None,export=False):
 if not isinstance(script,dict)or set(script)-{'title','language','defaults','shots'}:raise ValueError('A story has title, language, optional defaults, and shots')
 title=clean(script.get('title','My story'),'title')
 lang=lang or script.get('language') or ('zh' if cjk(title) else 'en')
 if lang not in ('zh','en'):raise ValueError('language must be zh or en')
 defaults=script.get('defaults',{})
 if not isinstance(defaults,dict) or set(defaults)-set(FIELDS):raise ValueError('Unknown or invalid defaults')
 shots=script.get('shots')
 if not isinstance(shots,list) or not 1<=len(shots)<=1000:raise ValueError('Provide 1–1000 shots')
 rows=[]
 for i,s in enumerate(shots):
  try:q=validate(s,i,lang,defaults)
  except ValueError as err:raise ValueError(f'Shot {i+1}: {err}')from err
  rows.append(s if export else q)
 obj=dict(title=title,language=lang,shots=rows)
 if export and defaults:obj.update(defaults=defaults)
 return obj
def direct(rows):
 deadline=prev=None
 for r in rows:
  countdown=r.get('countdown')
  if countdown:
   if prev!=countdown:deadline=r['start']+countdown
   r['remaining']=max(0,deadline-r['start'])
  prev=countdown
  v=r['view'];n=r['n'];r['impacts']=[];r['events']=[]
  if 'sync' in r:cue=r['caps'][r['sync']-1][0]-r['start']
  else:cue=round((n-1)*r.get('beat',.45 if v in ('fetch','drop','pass','hand')else .36))
  if v=='knock':cue=max(6,min(n-((r['count'] or 3)-1)*r['interval']-7,cue))
  cue=max(1,min(n-2,cue));r['cue']=cue
  shock={'brake':.34,'door':.43,'shock':.69,'drop':.89,'switch':.25,'pull':.33,'flood':.62,'shadow':.24}.get(v,0)
  if v=='hatch' and r['state']=='crack':shock=.93
  if r['state']=='stamp':shock=.57
  if r['state']=='flash':shock=.81
  amp=r.get('shake',shock)
  contact=cue
  if v=='brake':contact=min(n-3,round((17 if r['role']=='j' else 22)/__import__('motion42').clock(v,r['role'],n)[0]))
  elif v in ('door','reveal')and r['state']=='closed':contact=min(n-3,cue+17)
  elif v in ('pull','switch'):contact=min(n-3,cue+(16 if r['prop']=='wheel' else 7 if v=='pull' else 3))
  elif v=='unlock':contact=min(n-2,cue+8)
  elif v=='relay':contact=min(n-2,cue+3)
  elif v in ('throw','toss'):contact=min(n-2,cue+(16 if v=='throw'else 21))
  if v in ('stairs','down'):
   from action42 import step_age
   for j in range(7):
    r['events'].append([round(step_age(n)*(j+1))+1,'step',.72+.1*(j%2)])
  if v in ('push','tow','bridge'):
   for frame in landing_times('walk',r['role'],n):r['events'].append([frame,'step',.76])
  if amp:r['impacts'].append([contact,amp])
  if v in MOTIONS:
   for frame in landing_times(v,r['role'],n):
    r['events'].append([frame,'step',.47 if v=='sneak' else 1.05 if v in ('run','toward','dash')else .84])
   if r['friend']in ('h','j')and v in ('brake','run','sneak','carry','walk'):
    for frame in landing_times(v,r['friend'],n,6):r['events'].append([frame,'step',.52])
  kind=r['fx']
  if v=='knock' and kind!='none':
   for j in range(r['count'] or 3):
    onset=cue+j*r['interval']
    if onset<n:
     r['events'].append([onset,'metal' if kind=='auto' else kind,.86 if r['state']!='call'else .52])
     if not amp:r['impacts'].append([onset,.17])
   kind='none'
  if kind=='auto':
   kind=HITS.get(v)
   if v in ('insert','pet','feed','fetch'):
    if r['prop'] in ('bell','radio','alarm'):kind=r['prop']
    elif r['prop']=='phone':kind='chime'
    elif r['animal']=='cat':kind='cat'
   if r['state']=='stamp':kind='thud'
  if v=='feed' and r['pet_prop'] and r['fx']!='none':
   r['events'].append([max(1,cue-3),'paper' if r['pet_prop'] in ('card','map','ticket','paper') else 'click',.57])
  if kind and kind!='none':r['events'].append([contact,kind,.89])
  if v=='drop' and r['state']=='arrive' and r['fx']=='auto':
   r['events']=[[min(n-1,4),'click',.51]]
   r['impacts']=[[min(n-1,4),.18]]
  elif v=='drop'and cue+10<n and r['fx']!='none':r['events'].append([cue+10,'step',.46])
  if r['zone']in ('pump','control'):r['events'].append([0,'hum',.35])
  if r['light']=='red'and r['fx']=='auto'and v=='screen':r['events'].append([max(1,cue-6),'alarm',.64])
  r['events'].sort()
