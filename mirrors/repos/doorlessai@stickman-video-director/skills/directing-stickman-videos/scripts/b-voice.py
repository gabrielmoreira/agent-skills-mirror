"""Create a local system voice take per line, once. No online services."""
import hashlib,json,subprocess,sys
from pathlib import Path
def record(folder):
 r=json.loads((folder/'request.json').read_text())
 voice=r.get('voice',('Daniel' if r['style'] in ('B13','B14') else 'Samantha'))
 folder.joinpath('voice').mkdir(exist_ok=True)
 for i,c in enumerate(json.loads((folder/'cues.json').read_text())):
  s=c['text'];rate=str(c.get('rate',176))
  out=folder/'voice'/('%02d-'%i+hashlib.sha256((s+voice+rate).encode()).hexdigest()[:10]+'.aiff')
  if out.exists() and out.stat().st_size>5000:continue
  if (folder/'voice'/('%02d.wav'%i)).exists():continue
  subprocess.run(['/usr/bin/say','-v',voice,'-r',rate,'-o',str(out),'--',s],check=True)
  if out.stat().st_size<=5000:raise RuntimeError('Silent take. Supply an approved voice track or enable macOS offline speech.')
 print(folder,voice,flush=True)
for p in sys.argv[1:]:record(Path(p))
