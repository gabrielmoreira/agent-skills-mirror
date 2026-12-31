from pathlib import Path
import argparse,subprocess
a=argparse.ArgumentParser()
a.add_argument('--project',required=True)
a.add_argument('--output',required=True)
a.add_argument('--proof',action='store_true')
x=a.parse_args()
subprocess.run(['node',str(Path(__file__).with_suffix('.cjs')),x.project,x.output,'proof' if x.proof else 'render'],check=True)
