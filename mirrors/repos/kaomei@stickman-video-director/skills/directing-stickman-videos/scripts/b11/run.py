"""Render a trusted B11 story. The project module runs local code."""
import argparse,subprocess
from pathlib import Path
a=argparse.ArgumentParser()
a.add_argument('--project',type=Path,required=True)
a.add_argument('--output',type=Path)
a.add_argument('--proof',action='store_true')
a.add_argument('--check',action='store_true')
o=a.parse_args()
subprocess.run(['node',str(Path(__file__).with_suffix('.cjs')),str(o.project.resolve()),str(o.output or o.project/'picture.mp4'),'--check' if o.check else '--proof' if o.proof else ''],check=True)
