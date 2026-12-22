from build import ROOT,build,target,os,sp,Path
import numpy as np
import wgpu as w, resvg_py, ctypes as ct, time, sys, io, argparse,json, math
from PIL import Image,ImageFont,ImageDraw
from functools import lru_cache
stories=['zip','rock','beam']
def library():
 lib=ct.CDLL(str(target() if target().is_file() else build()))
 lib.texture_id.argtypes=(ct.c_char_p,ct.c_int);lib.texture_id.restype=None
 lib.prepare.argtypes=(ct.c_int,ct.c_float)
 lib.camera.restype=lib.geometry.restype=ct.c_void_p
 return lib
def shader(dev):
 return dev.create_shader_module(code='\n'.join(Path('src/'+n+'.wgsl').read_text(encoding='utf-8') for n in ['brush','air']))
class Screen:
 def __init__(self,story,width,aa,plan=None):
  self.plan=plan
  self.story=stories.index(story)
  self.W=W=width;self.H=H=plan.height if plan else W*16//9
  lib=self.lib=library()
  adapter=w.gpu.request_adapter_sync(power_preference='high-performance')
  print(adapter.info,flush=True)
  info=adapter.info
  print('DEVICE '+json.dumps({k:str(info[k]) for k in ['device','adapter_type','backend_type']}),flush=True)
  d=self.d=adapter.request_device_sync()
  mod=shader(d)
  files=sorted(Path('art').glob(('*.svg' if not self.story else 'cast_*.svg')))
  if not self.story:
   # Historical character plates remain available for comparison, but the
   # mesh tailor and pony no longer need them resident in the texture atlas.
   files=[f for f in files if f.stem in ('bill','carrot','drop') or f.stem.startswith(('set_','cast_edd','cast_ivy','cast_face','cast_pupils'))]
  assert 0<len(files)<100
  D=1024 if W>=900 else 512
  mips=int(math.log2(D))-3
  U=w.TextureUsage; B=w.BufferUsage
  atl=d.create_texture(size=(D,D,len(files)),format='rgba8unorm',mip_level_count=mips,usage=U.TEXTURE_BINDING|U.COPY_DST)
  for i,f in enumerate(files):
   lib.texture_id(f.stem.encode(),i)
   data=resvg_py.svg_to_bytes(svg_string=f.read_text(encoding='utf-8'),width=D,height=D)
   p=Image.open(io.BytesIO(data)).convert('RGBA').resize((D,D),Image.Resampling.LANCZOS)
   for j in range(mips):
    k=D>>j
    if j:p=p.resize((k,k),Image.Resampling.BOX)
    d.queue.write_texture({'texture':atl,'origin':(0,0,i),'mip_level':j},p.tobytes(),{'bytes_per_row':k*4},(k,k,1))
  self.cap=1024;self.buf=d.create_buffer(size=self.cap,usage=B.VERTEX|B.COPY_DST)
  self.cam=d.create_buffer(size=144,usage=B.UNIFORM|B.COPY_DST)
  views={}
  def rt(fmt,sw=W*aa,sh=H*aa):
   return d.create_texture(size=(sw,sh,1),format=fmt,usage=U.TEXTURE_BINDING|U.RENDER_ATTACHMENT).create_view()
  self.dest=d.create_texture(size=(W,H,1),format='rgba8unorm',usage=U.STORAGE_BINDING|U.COPY_SRC)
  S=3072 if W>=900 else 1536
  self.Z=[rt('depth32float',S,S),rt('depth32float')]
  self.paint=[rt('rgba16float'),rt('rgba8unorm')]
  views=[{'buffer':self.cam},atl.create_view(dimension='2d-array'),d.create_sampler(mag_filter='linear',min_filter='linear',mipmap_filter='linear'),self.Z[0],d.create_sampler(mag_filter='linear',min_filter='linear',compare='less-equal'),*self.paint,d.create_sampler(),self.dest.create_view()]
  def bind(pipe,ids):return d.create_bind_group(layout=pipe.get_bind_group_layout(0),entries=[dict(binding=i,resource=views[i]) for i in ids])
  self.passes=[]
  for i in (0,1):
   fields=['float32x3','float32x3','uint32','sint32','float32x2']
   vb=dict(array_stride=40,attributes=[dict(format=fields[j],shader_location=j,offset=q) for j,q in enumerate([0,12,24,28,32])])
   pl=d.create_render_pipeline(layout='auto',vertex=dict(module=mod,entry_point=['sun','camera'][i],buffers=[vb]),depth_stencil=dict(format='depth32float',depth_write_enabled=True,depth_compare='less'),fragment=dict(module=mod,entry_point=['shadow','paint'][i],targets=[{'format':'rgba16float'},{'format':'rgba8unorm'}] if i else []))
   self.passes.append((pl,bind(pl,range(5 if i else 3))))
  self.post=d.create_compute_pipeline(layout='auto',compute=dict(module=mod,entry_point='finish'))
  self.group=bind(self.post,[0,2,5,6,7,8])
 def render(self,t):
  d=self.d;lib=self.lib
  n=self.plan.frame(lib,t) if self.plan else lib.prepare(self.story,t)
  self.count=n
  if not n:raise ValueError('empty geometry')
  if n*40>self.cap:
   self.cap=int(1.16*n)*40;self.buf=d.create_buffer(size=self.cap,usage=w.BufferUsage.VERTEX|w.BufferUsage.COPY_DST)
  d.queue.write_buffer(self.buf,0,(ct.c_ubyte*(n*40)).from_address(lib.geometry()))
  d.queue.write_buffer(self.cam,0,ct.string_at(lib.camera(),144))
  enc=d.create_command_encoder()
  for i,(pipe,g) in enumerate(self.passes):
   colors=[dict(view=v,load_op='clear',clear_value=bg,store_op='store') for v,bg in zip(self.paint,[(.39,.71,.97,70.),(0,0,0,0)])] if i else []
   rp=enc.begin_render_pass(color_attachments=colors,depth_stencil_attachment=dict(view=self.Z[i],depth_clear_value=1.,depth_load_op='clear',depth_store_op='store'))
   rp.set_pipeline(pipe);rp.set_bind_group(0,g);rp.set_vertex_buffer(0,self.buf);rp.draw(n);rp.end()
  post=enc.begin_compute_pass();post.set_pipeline(self.post);post.set_bind_group(0,self.group)
  post.dispatch_workgroups((self.W+7)//8,(self.H+7)//8);post.end()
  d.queue.submit([enc.finish()])
  return d.queue.read_texture({'texture':self.dest},{'bytes_per_row':self.W*4},(self.W,self.H,1))
def caption(w):
 @lru_cache(128)
 def label(text,pop):
  if "\n" in text:
   tiles=[label(row,pop) for row in text.splitlines()]
   gap=round(.022*w)
   comp=Image.new('RGBA',(max(t.width for t in tiles),sum(t.height for t in tiles)-gap*(len(tiles)-1)))
   y=0
   for row in tiles:
    comp.alpha_composite(row,((comp.width-row.width)//2,y));y+=row.height-gap
   return comp
  font=ImageFont.truetype('src/ArchivoBlack.ttf',256)
  sz=int(3*w*min(.0685,.766*256/font.getlength(text))*pop)
  f=ImageFont.truetype('src/ArchivoBlack.ttf',sz)
  off=round(.065*sz); sw=round(.097*sz)
  l,t,r,b=f.getbbox(text); pad=round(.24*sz)
  tile=Image.new('RGBA',(r-l+pad*2,b-t+pad*2+off))
  draw=ImageDraw.Draw(tile)
  for dh,color in [(off,'black'),(0,'white')]:
   draw.text((pad-l,pad-t+dh),text,font=f,fill=color,stroke_width=sw,stroke_fill='black')
  return tile.resize(tuple(round(x/3) for x in tile.size),Image.Resampling.LANCZOS)
 return label
def run():
 p=argparse.ArgumentParser(description='Ink & motion | portable short films')
 p.add_argument('story',choices=stories)
 p.add_argument('--width',type=int,default=1080,choices=[270,360,540,720,1080])
 p.add_argument('--aa',type=int,default=2,choices=[1,2])
 p.add_argument('--stills',nargs='+',type=float)
 p.add_argument('--out',type=Path)
 p.add_argument('--clean',action='store_true')
 p.add_argument('--batch',type=int,default=4)
 p.add_argument('--check',action='store_true')
 opt=p.parse_args()
 story=opt.story; W=opt.width; H=W*16//9
 audio=Path('sound')/story
 import wave,hashlib
 frames=0
 if not opt.stills:
  with wave.open(str(audio/'mix.wav')) as snd:frames=round(snd.getnframes()/snd.getframerate()*30)
 caps={} if opt.clean else {i:c for c in json.loads((audio/'cues.json').read_text(encoding='utf-8')) for i in range(c[0],c[1])}
 lab=caption(W)
 s=Screen(story,W,opt.aa)
 dest=opt.out or (Path('inspect') if opt.stills else Path('out')/(story+'.mp4'))
 times=opt.stills or [i/30 for i in range(frames)]
 if opt.stills:
  dest.mkdir(parents=True,exist_ok=True);sheet=Image.new('RGB',(opt.batch*W,H*math.ceil(len(times)/opt.batch)))
 else:
  dest.parent.mkdir(parents=True,exist_ok=True)
  enc=sp.Popen(['ffmpeg','-hide_banner','-v','error','-nostdin','-y','-f','rawvideo','-pix_fmt','rgba','-s',f'{W}x{H}','-r','30','-i','pipe:0','-i',str(audio/'mix.wav'),'-vf','scale=out_color_matrix=bt709,format=yuv420p','-color_primaries','bt709','-color_trc','bt709','-colorspace','bt709','-c:v','libx264','-preset','fast','-crf','15','-threads','6','-c:a','aac','-b:a','224k','-movflags','+faststart',str(dest)],stdin=sp.PIPE)
 start=time.time()
 for j,t in enumerate(times):
  i=round(t*30)
  raw=s.render(t)
  if opt.check:
   sig=hashlib.sha256(raw).hexdigest()
   if hashlib.sha256(s.render(t)).hexdigest()!=sig:raise RuntimeError(f'Non-repeatable frame at {t:.3f}')
   if np.frombuffer(raw,dtype=np.uint8).reshape((-1,4))[:,:3].mean(axis=1).std()<5:raise RuntimeError(f'Flat frame at {t:.3f}')
   print('repeat',t,sig,flush=True)
  if i in caps or opt.stills:
   im=Image.frombuffer('RGBA',(W,H),raw,'raw','RGBA',0,1)
   if i in caps:
    f,end,line,y=caps[i];tile=lab(line,[.978,1.011,1.005,1.][min(3,i-f)])
    l=(W-tile.width)//2;top=int(H*y)-tile.height//2
    assert l>=W*.022 and top+tile.height<H*.91,(line,l,top)
    im.paste(tile,(l,top),tile)
   if opt.stills:sheet.paste(im,((j%opt.batch)*W,(j//opt.batch)*H))
   else:raw=im.tobytes()
  if not opt.stills:enc.stdin.write(raw)
  if j%60==0:print('%d / %d   %.1fs    %d vertices'%(j,len(times),time.time()-start,s.count),flush=True)
 if opt.stills:sheet.save(dest/(story+'.jpg'),quality=95)
 else:
  enc.stdin.close()
  if enc.wait():raise RuntimeError('Encoding failed')
 print('OK',dest,'%.1fs'%(time.time()-start))
if __name__=='__main__':run()
