"""Render from pure frame indices. No previous-frame or previous-project dependency."""
from bisect import bisect_right
from types import SimpleNamespace
from film42 import st,basecam,setup
from signals42 import *
from titles42 import hud
from layers42 import tracks
DIRECT={}
for group0,views in (
 (hatch,('hatch',)),
 (photo,('photo',)),
 (recover,('recover',)),
 (unlock,('unlock',)),
 (tide,('tide',)),
 (duplex,('duplex',)),
 (current,('current',)),
 (surveillance,('monitor',)),
 (priority,mot.MOTIONS),
 (pitch,('throw','toss')),
 (deep,('below','window')),
 (surface,('bridge','skiff','pool')),
 (burst,('knock','leak')),
 (pour,('pour',)),
 (dial,('dial','timer')),
 (cabinet,('locker',)),
 (supplies,('supply',)),
 (relay,('relay',)),
 (staircase,('stairs','down')),
 (hauler,('push','tow')),
 (tableau,'wide empty mid show hide eat point wave stand light'.split()),
 (portrait,'face look listen turn reaction shock idea peek sleep rest glass'.split()),
 (group,'crowd queue rescue'.split()),
 (exchange,('pass','pair')),
 (insert,'insert choice note map screen sign phone radio clock'.split()),
 (close_action,'hand pull switch floor drop'.split()),
 (animal_shot,('pet','feed','fetch')),
 (obstacle,'door reveal flood shadow'.split())):
 for v in views:DIRECT[v]=group0
def moodlight(q,t):
 if q.zone in ('outside','deck'):front_weather(q,t)
 if q.light=='red':
  p.glow(372,19,132,'ef6242',.19+.22*(.5+.5*sin(t*.25)))
  p.glow(38,63,145,'d45742',.12+.23*(.5+.5*sin(t*.25+.3)))
 elif q.light=='blackout':
  # Keep ink, faces and the HUD readable even on an unlit set.
  cv.multiply(p.A,(.91,.88,.78,1),dst=p.A)
  if q.view in ('light','insert','phone','switch'):
   p.glow(255,128,106,'ffcc73',.19)
 elif q.light=='sunset' and q.zone not in ('outside','deck'):
  p.glow(60,13,217,'ffc07c',.27)
 if q.state=='flash' and 0<=t-q.start-q.cue<3:
  cv.add(p.A,(37,43,53,0),dst=p.A)
class Movie:
 def __init__(self,rows):
  self.timeline=[r['start'] for r in rows]
  self.shots=[SimpleNamespace(**r)for r in rows]
  self.end=self.shots[-1].start+self.shots[-1].n
 def frame(self,i):
  if not 0<=i<self.end:raise ValueError('Frame outside timeline')
  q=self.shots[bisect_right(self.timeline,i)-1]
  f=i-q.start;q.u=f/max(1,q.n-1)
  st.set('round' if q.view=='away' else 'live',f,q.n)
  p.start(i/30)
  x,y,z=mot.camera(q,f)
  if p.tall:
   from portrait import reframe
   x,y,z=reframe(q,f,x,y,z)
  basecam(x,y,z)
  DIRECT[q.view](q,i)
  if getattr(q,'layers',None):tracks(q,i,'front')
  moodlight(q,i)
  hud(q,i)
  return p.A
