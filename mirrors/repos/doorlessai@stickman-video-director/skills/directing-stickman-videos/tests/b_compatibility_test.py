from pathlib import Path
import sys,subprocess,unittest
ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT/'scripts'))
class Cross(unittest.TestCase):
 def test_camera(self):
    import b6_b8_youtube_stage_engine as mod
    from PIL import Image
    cam=mod.StageCamera25D(out_w=360,out_h=640)
    with self.assertRaisesRegex(ValueError,'Portrait'):cam.project_bg_px(300,400)
    frame=cam.render_bg(Image.new("RGBA",(768,1376),"red"),.93)
    self.assertEqual(frame.size,(360,640))
    self.assertEqual(cam.project_bg_px(384,688),cam.project_bg_px(384,688,768,1376,.93))
 def test_hook(self):
    c=subprocess.run([sys.executable,'-B','-c','''import numpy,cv2,PIL,subprocess,sys
from b6_production import authored_process_scope
with authored_process_scope("production")():
 from b6_b8_youtube_stage_engine import StageCamera25D
 from PIL import Image
 im=StageCamera25D(out_w=160,out_h=90).render_bg(Image.new("RGBA",(320,180),"blue"))
 assert im.size==(160,90)
 try: subprocess.run([sys.executable,'-V'])
 except Exception as e:
    assert 'cannot launch subprocesses' in str(e),str(e)
 else:raise AssertionError('authored process started')
'''],cwd=ROOT/'scripts',capture_output=True,text=True)
    self.assertEqual(c.returncode,0,c.stderr)
 def test_proposal(self):
    from b8_workflow import shot_digest
    shot=dict(id='a',start=1,end=4,layers=[])
    key=lambda obj:shot_digest({},obj,'proposal',ROOT)
    self.assertEqual(key(shot),key(dict(shot,camera={'start':[0,0,1],'end':[0,0,1],'stop_at':3})))
    self.assertNotEqual(key(shot),key(dict(shot,camera={'end':[1,2,1.1]})))
 def test_caption_faces(self):
    from b8_captions import caption_face
    f=ROOT/'assets/fonts/Poppins-Bold.ttf'
    self.assertEqual(caption_face(f,"A window")[0],str(f))
    with self.assertRaisesRegex(ValueError,"missing glyphs"):caption_face(f,"\U0010ffff")

