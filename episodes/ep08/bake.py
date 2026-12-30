"""Rebuild static light fields from the Three.js stage meshes. Run from any directory.
Needs Playwright, Chromium, ImageMagick and the compiled Embree 4 baker (see README).
"""
import argparse
import base64
import functools
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import subprocess
import tempfile
import threading

from playwright.sync_api import sync_playwright

HERE = Path(__file__).resolve().parent
SCENES = {'station': 0, 'class': 8}

class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass

def capture(pw, port, tmp, args):
    b = pw.chromium.launch(executable_path=args.chromium,
                           args=['--disable-dev-shm-usage', '--disable-webgl'])
    p = b.new_page(viewport={'width': 400, 'height': 238})
    p.add_init_script("""const raf = requestAnimationFrame.bind(window);
        window.requestAnimationFrame = f => f.name === 'tick' ? 0 : raf(f)""")
    p.goto(f'http://127.0.0.1:{port}/episodes/ep08/')
    p.wait_for_function('window.EP08?.ready', timeout=120000)
    def write(chunk):
        output.write(base64.b64decode(chunk))
    p.expose_function('writeTriangles', write)
    for name in args.scenes:
        with (tmp / (name+'.bin')).open('wb') as output:
            count = p.evaluate("""async n=>{
              disposed=true;blocking=false;classCast=false;
              // Inspect before batching. Exclude all actors, animated leaves and props,
              // glazed parts, labels and background scenery outside this volume.
              batch=()=>{layout.castRevision=0;layout.castLayer=[]};
              previewScene(n);world.updateMatrixWorld(true);
              const v=v3(),pending=new Float32Array(49152),xyz=new Float32Array(9);
              let used=0,skip=0,seen=0;
              const exclude=new Set([layout.keyRing,layout.keyShadow,layout.bus,layout.screenGroup,
               ...layout.doorPivots||[],...(layout.train?.doors||[]).map(d=>d.part),
               ...(layout.train?.armrests||[]).map(a=>a.pivot)]);
              async function flush(){
               if(!used)return;
               let s='';
               const bytes=new Uint8Array(pending.buffer,0,used*4);
               for(let j=0;j<bytes.length;j+=8192)
                s+=String.fromCharCode(...bytes.subarray(j,j+8192));
               await writeTriangles(btoa(s));used=0
              }
              let total=0;
              async function visit(o){
               if(!o.visible||o.userData.performer||o.userData.live||exclude.has(o)){skip++;return}
               if(o.isMesh&&o.castShadow&&!o.material.transparent&&!o.isInstancedMesh){
                const {index,attributes:{position:p}}=o.geometry;
                const c=o.material.color.clone().multiplyScalar(1-(o.material.metalness||0));
                seen++;
                for(let j=0;j<(index?.count||p.count);j+=3){
                 let inside=false;
                 for(let i=0;i<3;i++){
                  v.fromBufferAttribute(p,index?index.getX(j+i):j+i).applyMatrix4(o.matrixWorld);
                  v.toArray(xyz,i*3);
                  if(v.x>-14&&v.x<(n===0?26:10)&&v.z<12&&v.z>-10&&v.y>-.5&&v.y<6)inside=true;
                 }
                 if(inside){
                  pending.set(xyz,used);used+=9;
                  pending[used++]=c.r;pending[used++]=c.g;pending[used++]=c.b;
                  if(used===pending.length)await flush();
                  total++
                 }
                }
               }
               for(const child of o.children)await visit(child)
              }
              await visit(world);await flush();
              return {triangles:total,staticMeshes:seen,excludedRoots:skip}
            }""", SCENES[name])
        if (tmp / (name+'.bin')).stat().st_size != count['triangles']*48:
            raise RuntimeError('Triangle stream length mismatch')
        print(name, count, flush=True)
    b.close()

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--chromium')
    parser.add_argument('--baker', type=Path, required=True)
    parser.add_argument('--output', type=Path, default=HERE / 'lighting')
    parser.add_argument('--scenes', choices=SCENES, nargs='+', default=list(SCENES))
    args = parser.parse_args()
    args.output.mkdir(parents=True, exist_ok=True)
    factory = functools.partial(QuietHandler, directory=str(HERE.parent.parent))
    with tempfile.TemporaryDirectory() as dirname:
        tmp = Path(dirname)
        with ThreadingHTTPServer(('127.0.0.1', 0), factory) as server:
            threading.Thread(target=server.serve_forever, daemon=True).start()
            with sync_playwright() as pw:
                capture(pw, server.server_port, tmp, args)
            server.shutdown()
        for name in args.scenes:
            subprocess.run([args.baker.resolve(), name], cwd=tmp, check=True)
            for layer in ('bounce','secondary','floor'):
                suffix, kind = ('.pgm', '0') if layer == 'floor' else ('.pam', '6')
                subprocess.run(['convert', str(tmp/(layer+suffix)), '-strip',
                    '-define', 'png:color-type='+kind,str(args.output/f'{name}-{layer}.png')], check=True)
if __name__ == '__main__':
    main()
