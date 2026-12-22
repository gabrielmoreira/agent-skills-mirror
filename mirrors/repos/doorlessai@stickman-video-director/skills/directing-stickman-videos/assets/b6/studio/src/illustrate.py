from pathlib import Path
from math import sin,cos,pi
import random
root=Path(__file__).resolve().parents[1]/'art'
def save(n,body):
 (root/f'cast_{n}.svg').write_text('<svg xmlns="http://www.w3.org/2000/svg" width="768" height="768" viewBox="0 0 400 400" stroke="#271e29" stroke-width="8" stroke-linejoin="round" stroke-linecap="round">'+body+'</svg>',encoding='utf-8')
def path(d,f='none',w=8,stroke='#271e29'):return f'<path d="{d}" fill="{f}" stroke="{stroke}" stroke-width="{w}"/>'
def dot(x,y,r,f='#271e29',w=0,h=None):return f'<ellipse cx="{x}" cy="{y}" rx="{r}" ry="{h or r}" fill="{f}" stroke-width="{w}"/>'
ink='#271e29'
# The rim, costume, face and eyes are painted on separate cels. Scale 400 units.
def grad(id,c):
 return '<linearGradient id="'+id+'">'+''.join(f'<stop offset="{a}%" stop-color="{b}"/>' for a,b in c)+'</linearGradient>'
family=['bruno','fay','kit','pip','edd','ivy']
for who in family:
  s='<defs><radialGradient id="skin" cx=".43" cy=".39" r=".6"><stop offset="0" stop-color="white"/><stop offset=".73" stop-color="#fffdfb"/><stop offset=".96" stop-color="#e8e2ef"/><stop offset="1" stop-color="#d8cfde"/></radialGradient></defs>'
  s+=path('M63 218C61 145 122 85 198 85C284 83 337 142 337 218C338 303 281 356 201 356C123 357 62 289 63 218Z',ink,0)
  s+=path('M68 216C68 142 127 88 198 89C264 88 319 144 318 215C319 287 262 337 191 338C124 338 68 282 68 216Z','url(#skin)',0)
  s+=path('M83 214Q87 157 135 129Q93 164 83 214Z','#fae4a4',0)
  s+=path('M90 163Q207 134 314 175L294 143L97 133Z','#ede4e6',0)
  if who=='pip':
   s+=path('M70 225Q95 293 154 257Q194 235 237 260Q308 288 331 197Q354 310 311 349L292 335L282 361L260 349Q212 389 135 365L127 344L103 352Q56 314 70 225Z','#f3efdf')
   s+=path('M85 279Q103 326 155 337M287 321L302 303',w=6,stroke='#bbadad')
  if who=='bruno':
   s+=path('M76 216Q26 99 136 76Q222 35 292 75L269 84Q341 90 322 171Q269 171 222 119Q154 168 94 153Z','#65382b',10)+path('M90 122Q124 82 228 84M245 101Q264 132 293 138',w=9,stroke='#ad6134')
   moustache=path('M203 264C153 234 151 287 109 262C117 302 166 295 203 264C236 297 283 299 294 256C260 282 247 230 203 264Z','#663829',5)
   s+=path('M65 143Q204 104 327 144L326 167Q224 137 67 168Z','#e44430',6)
  if who=='fay':
   s+=path('M74 201Q41 185 79 116Q169 48 290 111Q352 144 320 204Q306 167 234 145Q188 183 145 154Q101 208 96 166L90 198Z','#a44c25')
   s+=path('M89 140Q93 30 157 34L241 38Q306 40 315 137Z','#ffcc53',9)+path('M105 81Q164 104 300 85L313 125L94 120Z','#ca412c')
   s+=path('M19 138Q51 102 209 111Q387 106 388 139Q378 166 318 152Q244 131 121 153Q24 164 19 138Z','#ffda66',9)+path('M55 137Q165 115 345 132',w=6,stroke='#d39437')
   s+=path('M114 61Q143 44 194 45M86 126L91 134M121 120L124 130M246 118L251 127M336 129L340 138',w=3,stroke='#fff0ad')
   flower=''
   for i in range(5):flower+=dot(289+24*cos(i*1.257),94+24*sin(i*1.257),16,'white',4)
   save('flower',flower+dot(289,94,15,'#ed8234',4))
  if who in ['kit','pip']:
   hat='#e6403a' if who=='kit' else '#255083'
   s+=path('M65 148Q52 70 173 54Q293 31 332 143Z',hat,10)+dot(187,48,21,'#ffeac2',7)
   for x in range(110,290,33):s+=path(f'M{x} 135q-5 -40 {int((190-x)/2)} -60',w=5,stroke='#912e36' if who=='kit' else '#152e53')
   s+=path('M55 135Q216 97 340 132L343 166Q210 135 61 172Z',hat,9)
   save('brooch',dot(210,135,26,'#ffdb77',6)+path('M210 119V151M197 138Q209 157 224 138M203 126H218',w=5))
  if who=='edd':
   s+=path('M46 141C28 9 295 47 313 88L340 144L273 130L316 165Q227 132 87 171Z','#6c443a',7)
   s+=path('M86 137Q203 105 322 132M144 70Q178 80 189 116M254 72L265 108',w=4,stroke='#c9864f')
  if who=='ivy':
   s+=dot(104,77,51,'#52322d',6)+path('M64 197C33 47 341 -5 334 214Q306 185 239 122Q195 178 64 197Z','#664436',6)+path('M67 138Q172 45 278 78',w=12,stroke='#dec62e')
  save(who+'head',s)
  if who=='fay':
   save('lock',path('M185 126Q156 167 168 202L172 193L176 206Q208 197 213 122Z','#a44c25',6)+path('M174 169L184 148',w=3,stroke='#e39752'))
  col=['#c62a43','#52bc60','#ffb327','#235990','#825098','#e78838'][family.index(who)]
  shape='M152 21Q202 2 249 27C287 51 305 180 305 286Q306 368 211 370C129 375 93 344 93 284Q98 57 152 21Z'
  b='<defs>'+grad('fabric',[(0,'#fff3bb'),(8,col),(65,col),(100,ink)])+f'<clipPath id="coat"><path d="{shape}"/></clipPath></defs>'
  b+=path('M92 286C95 91 118 11 188 10C266 3 308 50 313 280C317 369 269 383 204 381C120 381 90 348 92 286Z',ink,7)+path(shape,'url(#fabric)',4)+'<g clip-path="url(#coat)">'
  if who in ('bruno','edd'):
   b+='<g opacity=".36">'
   for i in range(-200,650,21):
    b+=path(f'M{i} 10l247 360M{i} 10l-247 360',w=1.5,stroke='#420d23')
    b+=path(f'M{i+3} 10l247 360',w=1,stroke='#ffd5b2')
   b+='</g>'
   b+=path('M87 234Q214 255 315 224V261Q212 289 87 267Z','#6d3825',5)+path('M101 241Q212 259 297 236M102 260Q212 277 298 256',w=2,stroke='#eb9c61')
   b+=path('M156 246L207 243V277H155Z','#ffca4d',4)+path('M167 254H198V268H167Z','#744132',1)
   b+=path('M92 64L174 108L293 61L301 38L95 36Z','#fff5d6',4)
  elif who=='fay':
   b+=path('M120 34L147 28L160 144L251 143L251 32L274 49L279 202L306 265L315 381H89L83 251L112 197Z','#2e70b5',6)
   b+=path('M204 96L165 27L217 35ZM204 96L246 31L217 34Z','#ffd44f',5)
   b+='<g stroke-dasharray="5 6">'+path('M148 182H241V247L194 258L148 247ZM95 327Q187 348 297 323M117 167H272',w=2.7,stroke='#dceaf7')+'</g>'
   for x in [134,261]:b+=dot(x,149,12,'#ffd04d',4)+dot(x-2,145,3,'white')
   b+=path('M266 167L301 273V349Q280 370 242 363Q265 324 266 167Z','#1e4475',0)
  else:
   b+=path('M137 45L201 143L271 56M198 147V337',w=4)
   for x in [161,232]:
    for y in [173,220,269,317]:b+=dot(x,y,9,'#ffc733',3)+dot(x-2,y-3,3,'white')
   b+=path('M91 109L120 34H277L311 109L251 86L200 159L143 89Z','#fff8e5',6)
   b+=path('M165 96L211 175L238 100L207 106Z','#ce2530',5)
  b+=path('M108 233Q110 119 131 95Q119 136 117 233Z','#ffe8ab',0)+'</g>'
  save(who+'body',b)
# Expressions with deliberately off-centre ink.
for face in ['sly','smile','flat','gasp','proud','sleep','blink','strain','laugh','wink','doubt']:
  s=''
  for i,x in enumerate([162,230]):
   if face in ('proud','laugh') or (face=='wink' and i):
    s+=path(f'M{x-22} 222q22 -26 44 0',w=7)
   elif face in ('blink','sleep'):s+=path(f'M{x-20} 218q21 20 41 -1',w=6)
   elif face in ('smile','gasp','doubt'):
    s+=dot(x,218,29,'white',6,30)
   elif face=='strain':s+=path('M141 202L180 220L142 235M255 200L215 220L253 234',w=8) if i==0 else ''
   else:s+=dot(x,222,12,ink,0,14)+path(f'M{x-22} 210q17 -3 44 0',w=7)
   if face not in ('sleep','blink'):
    a=(1-2*i)*dict(sly=19,flat=5,strain=23,doubt=-12).get(face,0)
    y=163 if face in ('smile','gasp','doubt') else 181
    if face=='doubt' and i:y+=16
    s+=f'<g transform="rotate({a} {x} {y})">'+path(f'M{x-21} {y}q17 -17 40 -2q5 7 -4 6l-36 1Z',ink,2)+'</g>'
  s+=dict(smile=path('M175 266Q194 280 220 263Q203 293 175 266Z',ink,3),gasp=dot(197,275,10,ink,0,12),strain=path('M146 272Q194 246 240 272L236 282Q192 271 151 284Z','white',6)+path('M177 263V276M210 263V275',w=3),sly=path('M177 264Q202 275 223 248Q210 277 177 261Z',ink,3),flat=dot(196,262,10,ink,0,5),sleep=dot(202,288,16,'#783848',5,13),proud=path('M153 249Q196 265 239 249Q202 306 153 249Z','white',6),blink=path('M182 261L210 262',w=5),wink=path('M169 254Q191 277 224 251Q208 289 169 254Z',ink,2),laugh=path('M149 248L247 249Q209 337 149 248Z',ink,4)+path('M177 280Q200 261 225 279Q207 297 177 280Z','#db5b63',1),doubt=path('M174 275Q190 263 216 269',w=6))[face]
  save('face'+face,s)
save('mustache',moustache)
save('pupils',dot(162,218,8)+dot(230,218,8))
for face in ['look','yikes','home']:
 s=path('M28 297Q36 286 75 293Q275 294 266 232Q245 181 282 149Q319 134 328 190Q318 294 361 302Q199 347 35 319Z','#94ca61',10)
 s+=path('M277 180L256 106M308 184L335 103',w=10)
 for x in [253,338]:
  s+=dot(x,97,33,'white',8,39)
  s+=dot(x+(12 if face=='look' else -5),100 if face=='look' else 85,11 if face=='look' else 7,ink,0,14)
 s+=path('M269 214Q291 234 310 200' if face=='look' else 'M279 214Q300 188 310 214',w=8)
 s+=dot(154,202,109,'#bc4f25',11,103)+dot(147,190,98,'#ffac3e',0,91)
 s+=path('M75 256C2 122 208 40 241 176C271 293 109 314 104 213C102 128 208 142 192 198Q184 226 151 211',w=14,stroke='#903c2d')+path('M92 150Q112 123 138 123',w=10,stroke='#ffe8a8')
 save('snail'+face,s)

# Nested hand-drawn clusters. Each tree has its own crown, tilt and light direction.
for j in range(4):
 r=random.Random(400+j)
 s=path('M164 400Q185 347 178 263L104 169L183 233L197 91L213 246L307 163L218 271Q208 352 233 400Z','#6a3d30',4)
 s+=path('M176 397L191 307L196 267L196 311L186 392Z','#c68137',0)
 groups=[('#194c48','#347455','#6c9e34','#a5c63f','#e7d662'),('#144d49','#318552','#579939','#86c341','#d6da5c'),('#2c5845','#5a893d','#9bb037','#c8ce39','#f2c944'),('#1c4f45','#297255','#509550','#77b844','#dad859')][j]
 # Forked branches and dark notches on exposed bark
 for m in range(15):
  y=273+7.4*m
  xx=187+(m*17)%22
  s+=path(f'M{xx} {y:.1f}l{(m%5)-2} {-7-(m%4)*3}',w=1+(m%3),stroke=['#442f30','#a56738','#7c4a34'][m%3])
 for k in range(14):
  x=r.randint(77,321) if j!=1 else r.randint(126,266)
  y=r.randint(99,231)+.004*(x-200)**2
  if k==7:x=206;y=81
  if k==10:y=149;x=190
  b=r.randint(47,76)
  def cloud(cx,cy,w,h,col):
   pts=[]
   for v in range(23):
    angle=v*6.283/23
    rad=r.uniform(.84,1.10)
    pts.append((cx+w*rad*cos(angle),cy+h*rad*sin(angle)))
   def point(a):return '%.1f %.1f'%a
   return path('M'+point(pts[0])+''.join(' L'+point(p) for p in pts[1:])+'Z',col,0)
  s+=cloud(x,y+7,b,b*.86,groups[0])
  s+=cloud(x-4,y-6,b*.96,b*.74,groups[1])
  s+=cloud(x-6,y-16,b*.89,b*.61,groups[2])
  for q in range(6):
   a=q*1.04;cx=x+cos(a)*.55*b;cy=y-11+sin(a)*.49*b
   s+=cloud(cx,cy,b*.42,b*.34,groups[1+(q%2) if q<3 else 3])
  # Connected light and shade masses, then tapered flecks on the sunlit rim.
  for q in range(23):
   a=r.uniform(-3.25,2.82);d=r.uniform(.47,1.08)*b
   xx=x+cos(a)*d;yy=y-10+sin(a)*d*.83
   c=0 if yy>y+18 else 1 if yy>y-6 else r.choice([2,2,3])
   m=r.uniform(6.5,16.5)
   s+=path(f'M{xx:.2f} {yy:.2f}q{-m:.1f} {-m*.83:.1f} {m*.28:.1f} {-m:.1f}l{m*.31:.1f} {m*.27:.1f}l{m*.73:.1f} {-m*.19:.1f}l{-m*.08:.1f} {m*.68:.1f}l{-m*.79:.1f} {m*.4:.1f}Z',groups[c],0)
   if yy<y-16:
    s+=path(f'M{xx:.2f} {yy-8:.2f}l6 -7l-1 6l10 -3l-7 7Z',groups[4],0)
  for q in range(98):
   a=r.uniform(0,6.283);d=b*(r.random()**.6)
   xx=x+d*cos(a);yy=y-7+d*.84*sin(a)
   c=r.choice([1,2,3,3,4]) if yy<y-15 else r.choice([0,1,1,2,3])
   m=r.uniform(4.6,12.9)
   s+=path(f'M{xx:.1f} {yy:.1f}l{m:.1f} {-m*.72:.1f}l{-m*.2:.1f} {m*.77:.1f}Z',groups[c],0)
 save('elm'+str(j),s)

# Unwrapped 360-degree clothes. The back seam stays behind the shoulder.
for who in ('kit','fay','bruno'):
 jacket={'kit':'#ffb834','fay':'#56ba5a','bruno':'#b02741'}[who]
 s=path('M0 0H400V400H0Z',jacket,0)
 if who=='fay':
  s+=path('M0 217L94 212Q151 214 153 92L150 0H165L171 136H229L237 0H250L249 113Q256 214 309 212H400V400H0Z','#316bb5',4)
  s+=path('M160 0L202 97L240 0M196 0L182 91L163 31M204 0L222 91L240 34','#5dd56a',3)
  s+=path('M92 212L65 0H48L78 204L37 363L56 367L86 241L144 366L151 362Z','#295187',3)
  s+='<g stroke-dasharray="3.1 5">'+path('M170 175L229 175V267L201 277L170 269ZM159 150H241M0 345Q230 365 400 345M122 209V338M283 206V337',w=2.4,stroke='#d2ecff')+'</g>'
  for x in (161,239):s+=dot(x,141,6,'#ffc739',3,12)+dot(x-1,138,1.8,'white',0,3)
  s+=path('M240 288L254 302M219 333L239 329M123 294Q129 305 148 314M259 297L253 311',w=3,stroke='#204c8e')
  for i in range(10,400,4):
   s+=path('M%d 360l39 -76'%i,w=.63,stroke='#80ade5')
 elif who=='kit':
  s+=path('M200 151V395M136 23L154 81L179 115L201 161L229 102L252 78L271 34L251 0H151Z','#fff8e2',3)
  s+=path('M173 65L206 151L226 60L207 85Z','#d83234',3)
  for x in (0,400):
   s+=path(f'M{x-68} 40v75q68 27 136 0V40Z','#244878',3)
   s+=path(f'M{x-61} 45v63q61 24 122 0V45',w=3,stroke='#fff4c2')
   s+=path(f'M{x-54} 45v56q54 21 108 0V45',w=2,stroke='#fff4c2')
   s+=path(f'M{x-64} 269q64 15 128 0v20q-64 15 -128 0Z','#f39926',2)
   for d in (-55,55):s+=dot(x+d,280,4,'#ffe288',2,6)
  for x in (181,219):
   for y in (166,214,267,315):
    s+=dot(x,y,5,'#ffdb81',2,9)+dot(x-1,y-3,1.6,'white',0,3.2)
  for x in (127,247):
   s+=path(f'M{x} 253q10 8 26 2l-1 13l-24 2Z','#f4922d',2)
  s+=path('M90 355H310M290 46V309M128 55V310',w=2,stroke='#b55b20')
 else:
  s+='<g opacity=".41">'
  for i in range(-210,590,16):
   s+=path(f'M{i} 0l192 400M{i} 0l-195 400',w=1.8,stroke='#55203a')
   s+=path(f'M{i+4} 0l192 400',w=.8,stroke='#ffd5b2')
  s+='</g>'+path('M0 245Q200 266 400 245V288Q196 310 0 288Z','#784126',3)
  s+=path('M180 255H214V302H180Z','#ffcf5a',3)+path('M187 265H207V289H187Z','#7a3828',2)
  s+=path('M99 0L122 50L196 95L276 38L293 0Z','#fff5d6',4)
 save(who+'wrap',s)
# A low bun, a gold clasp, and a little curling strand behind the cheek.
save('bun',path('M138 136C91 71 48 194 74 219C61 236 111 297 141 261Q163 297 191 255Q228 233 202 182Q190 132 138 136Z','#9e4527',9)+path('M122 156Q84 180 97 228M101 240L116 251M142 160Q122 176 127 192',w=7,stroke='#df8447')+path('M164 142Q211 181 205 241L223 223L206 137Z','#da4c34',5))
save('blush',dot(127,248,17,'#ffbaa8',0,8)+dot(263,248,18,'#ffbaa8',0,8)+path('M181 246Q195 234 211 246L207 250L194 252L179 248Z','#ef9983',0))
