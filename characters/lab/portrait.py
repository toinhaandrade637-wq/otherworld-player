"""Capture our live actor from two fixed optical poses. No photo stage."""
from argparse import ArgumentParser
import base64,hashlib,json,os
from pathlib import Path
from functools import partial
from http.server import ThreadingHTTPServer
from threading import Thread
from playwright.sync_api import sync_playwright
from reference import Handler

MEASURE="""async ({width,height,preflight,id})=>{
 const T=await import('/characters/r8/three.js')
 const {build}=await import('/characters/r11/cast.js')
 const {stage}=await import('/characters/r11/studio.js')
 const {createDiffusion}=await import('/characters/r11/diffusion.js')
 const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true})
 const scene=new T.Scene(),studio=stage(scene,renderer),diff=createDiffusion(renderer),gl=renderer.getContext()
 const actor=build({id,detail:preflight?'preview':'full'})
 scene.add(actor.root)
 await actor.ready
 actor.pose(0,'idle',{blink:0})
 scene.updateMatrixWorld(true)
 const V=T.Vector3,eye=new V()
 for(const side of ['Eye.L','Eye.R']){
   eye.add(actor.root.getObjectByName(side).getWorldPosition(new V()).multiplyScalar(.5))
 }
 renderer.setSize(width,height)
 renderer.setClearColor(0xaeb9bc)
 const lens=new T.PerspectiveCamera(2*Math.atan(600/5996)*180/Math.PI,width/height,.30,3)
 const pitch=.16842426616
 const rest=new T.Matrix4().makeRotationX(pitch)
 const pivot=new V(0,-.03,-.05)
 const base=pivot.clone().applyMatrix4(rest).add(new V(.00117,.0365206037,-1.99529652))
 window.readView=yaw=>{
   const matrix=rest.clone().multiply(new T.Matrix4().makeRotationY(yaw)).invert()
   lens.quaternion.setFromRotationMatrix(matrix)
   lens.position.copy(eye).add(pivot).sub(base.clone().applyMatrix4(matrix))
   lens.updateMatrixWorld(true)
   studio.target(actor,true,0)
   renderer.info.autoReset=false
   renderer.info.reset()
   ;(preflight?renderer:diff).render(scene,lens)
   gl.finish()
   if(gl.getError()||gl.isContextLost())throw Error('WebGL context')
   return {orbit:yaw,width,height,eye:eye.toArray(),camera:lens.position.toArray(),
     triangles:renderer.info.render.triangles,
     png:preflight?null:renderer.domElement.toDataURL('image/png').split(',')[1]}
 }
 window.disposeReview=()=>{actor.dispose();diff.dispose();renderer.dispose()}
}"""

def run():
    cli=ArgumentParser(description=__doc__)
    cli.add_argument('output',type=Path)
    cli.add_argument('--software',action='store_true')
    cli.add_argument('--preflight',action='store_true')
    cli.add_argument('--actor',type=int,choices=range(8),default=0)
    a=cli.parse_args()
    dest=a.output.resolve()
    repo=Path(__file__).resolve().parents[2]
    if dest.is_relative_to(repo):
        cli.error('Choose an output outside the repository')
    server=ThreadingHTTPServer(('127.0.0.1',0),partial(Handler,directory=str(repo)))
    Thread(target=server.serve_forever,daemon=True).start()
    try:
        with sync_playwright() as pw:
            flags=['--enable-unsafe-swiftshader','--use-angle=swiftshader'] if a.software else []
            width,height=(270,360) if a.preflight else (810,1080)
            br=pw.chromium.launch(executable_path=os.getenv('CHROMIUM'),args=flags)
            p=br.new_page(viewport=dict(width=width,height=height))
            errors=[]
            p.on('console',lambda m:errors.append(m.text[:900]) if m.type=='error' else None)
            p.on('pageerror',lambda e:errors.append(str(e)))
            p.goto(f'http://127.0.0.1:{server.server_port}/characters/r8/LICENSE.txt')
            p.evaluate(MEASURE,dict(width=width,height=height,id=a.actor,preflight=a.preflight))
            captures=[]
            dest.mkdir(parents=True,exist_ok=True)
            for name,angle in zip(['front','three-quarter','profile'],[0,-.62,1.57] if a.preflight else [0,-.62]):
                meta=p.evaluate('yaw=>readView(yaw)',angle)
                png=meta.pop('png')
                assert meta['triangles']>10000
                if not a.preflight:
                    data=base64.b64decode(png)
                    assert len(data)>40000
                    (dest/(name+'.png')).write_bytes(data)
                    meta['sha256']=hashlib.sha256(data).hexdigest()
                print(meta,flush=True)
                captures.append(meta)
            p.evaluate('disposeReview()')
            assert not errors,errors
            if not a.preflight:assert len(set(r['sha256'] for r in captures))==2
            (dest/('preflight.json' if a.preflight else 'portrait.json')).write_text(json.dumps(dict(actor=a.actor,views=captures),indent=2)+'\n')
            br.close()
    finally:
        server.shutdown()
        server.server_close()
if __name__=='__main__':
    run()
