"""Lettering for signs and alternative alphabets. No redistributed fonts."""
import os,sys,functools,unicodedata
from pathlib import Path
from PIL import ImageFont
MAC=Path('/System/Library/Fonts')
WIN=Path(os.environ.get('WINDIR','C:/Windows'))/'Fonts'
NIX=Path('/usr/share/fonts')
WEST=('Arial Bold.ttf','Arial Narrow Bold.ttf','Arial Black.ttf','ChalkboardSE.ttc')
def cjk(text):
 return any('\u2e80'<=c<='\u9fff' or '\uac00'<=c<='\ud7af' or '\uff00'<=c<='\uffef'for c in text)
def names(asian,face):
 override=os.environ.get('NGI_FONT','')
 if override:yield Path(override)
 if asian:
  yield from (MAC/'PingFang.ttc', MAC/'STHeiti Medium.ttc', WIN/'msyhbd.ttc',WIN/'msyh.ttc',WIN/'simhei.ttf',
   NIX/'opentype/noto/NotoSansCJK-Bold.ttc',NIX/'opentype/noto/NotoSansCJK-Regular.ttc',NIX/'truetype/wqy/wqy-zenhei.ttc',NIX/'truetype/arphic/uming.ttc')
 if not asian:
  yield from (MAC/'Supplemental'/WEST[face],WIN/('ariblk.ttf' if face==2 else 'arialbd.ttf'),NIX/'truetype/dejavu/DejaVuSans-Bold.ttf',
    NIX/'truetype/liberation2/LiberationSans-Bold.ttf',NIX/'truetype/liberation/LiberationSans-Bold.ttf',NIX/'truetype/noto/NotoSans-Bold.ttf',MAC/'Helvetica.ttc')
@functools.lru_cache(16)
def find_font(asian,face=0):
 for entry in names(asian,face):
  if entry.is_file():
   try:
    f=ImageFont.truetype(str(entry),26)
    if asian and bytes(f.getmask('衣'))==bytes(f.getmask('灯')):continue
    return str(entry)
   except OSError:continue
 if asian:raise ValueError('Chinese captions require a CJK font. Set NGI_FONT to e.g. NotoSansCJK-Bold.ttc.')
 return None
@functools.lru_cache(48)
def _load(path,size):
 return ImageFont.truetype(path,size) if path else ImageFont.load_default(size=size)
def load_font(text,face,size):
 return _load(find_font(cjk(text),face),size)
