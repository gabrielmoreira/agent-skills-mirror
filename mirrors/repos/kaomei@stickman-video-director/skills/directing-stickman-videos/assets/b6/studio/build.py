import os,platform,sys,shutil,subprocess as sp
from pathlib import Path
ROOT=Path(__file__).resolve().parent
os.chdir(ROOT)
def target():
 sysname={'Darwin':'macos','Windows':'windows','Linux':'linux'}[platform.system()]
 cpu={'arm64':'arm64','aarch64':'arm64','amd64':'x64','x86_64':'x64'}[platform.machine().lower()]
 return ROOT/'bin'/(sysname+'-'+cpu+{'macos':'.dylib','windows':'.dll','linux':'.so'}[sysname])
def build():
 name=target()
 name.parent.mkdir(exist_ok=True)
 compiler=shutil.which('clang++') or shutil.which('g++')
 args=[compiler] if compiler else [sys.executable,'-m','ziglang','c++']
 if sys.platform=='darwin':args.append('-Wl,-install_name,@rpath/'+name.name)
 sp.check_call(args+['-std=c++17','-O3','-shared','-fPIC','-Wno-narrowing','-fvisibility=hidden','src/stage.cpp','-o',str(name.relative_to(ROOT))])
 return name
if __name__=='__main__':print(build())
