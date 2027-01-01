"""Two reproducible, single-scene, live WebGL cast checks. Requires Playwright."""
import base64
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import os
from pathlib import Path
from threading import Thread
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]
OUTPUT = Path(os.getenv('OUTPUT', '/tmp/cast19-profiles'))
# Positions in metres and yaw in degrees, from camera left to camera right.
SHOTS = [
    ('profiles-a', [[4,-.68,-80], [3,-.22,76], [2,.26,-82], [1,.72,74]], 1.301, 1.348),
    ('profiles-b', [[5,-.48,81], [6,0,-81], [7,.48,77]], .989, 1.47),
]

class LocalFiles(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(ROOT), **kwargs)

    def log_request(self, code, size='-'):
        if code >= 400:
            print('HTTP', code, self.path)

    def do_GET(self):
        if self.path != '/group19':
            return super().do_GET()
        self.send_response(200)
        self.send_header('Content-Type', 'text/html')
        self.end_headers()
        self.wfile.write(b'<!doctype html><meta charset=utf-8><link rel=icon href="data:,">')


INIT = """
async () => {
  const T=await import('/characters/r8/three.js')
  const {createCharacter}=await import('/characters/actors.js')
  const {stage}=await import('/characters/r11/studio.js')
  const {createDiffusion}=await import('/characters/r11/diffusion.js')
  const renderer=new T.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true})
  renderer.setSize(1440,900)
  const scene=new T.Scene(),studio=stage(scene,renderer)
  scene.background=new T.Color(0xe9e8e6)
  const key=scene.children.find(o=>o.castShadow&&o.isDirectionalLight)
  const floor=scene.children.find(o=>o.material?.isShadowMaterial)
  const contact=scene.children.filter(o=>o.material?.isMeshBasicMaterial)
  // Extend the single-actor shadow catcher along the whole lineup.
  const compile=floor.material.onBeforeCompile
  floor.material.onBeforeCompile=function(shader,context){
    compile.call(this,shader,context)
    shader.fragmentShader=shader.fragmentShader.replace('length(setSpace.xz)','abs(setSpace.z)')
  }
  key.shadow.mapSize.set(1536,1536)
  const camera=new T.PerspectiveCamera(14,1.6,.05,30)
  const gl=renderer.getContext()
  window.frame=async ([name,layout,h,y])=>{
    const close=name.startsWith('profiles')
    globalThis.gc?.()
    const actors=[]
    for(const [id] of layout){
      const a=createCharacter({id,detail:close&&[2,3,5,6].includes(id)?'full':'preview'})
      await a.ready
      actors.push(a)
      globalThis.gc?.()
    }
    const extras=[]
    actors.forEach((actor,i)=>{
      const [id,x,yaw]=layout[i]
      scene.add(actor.root)
      actor.root.position.x=x
      actor.root.rotation.y=T.MathUtils.degToRad(yaw)
      actor.pose(.47+id*.093,'idle')
      studio.target(actor)
      for(const base of contact){
        const foot=base.clone()
        foot.material=base.material.clone()
        foot.rotation.z=actor.root.rotation.y
        extras.push(foot)
        scene.add(foot)
        base.visible=false
      }
    })
    const span=close?1.44:2.04
    Object.assign(key.shadow.camera,{left:-span,right:span,top:span,bottom:-span})
    key.shadow.camera.updateProjectionMatrix()
    const d=h*.5/Math.tan(T.MathUtils.degToRad(camera.fov*.5))
    camera.position.set(0,y+(close?.12:.39),d)
    camera.lookAt(0,y,0)
    console.log(name,'geometry ready',actors.map(a=>a.root.name).join(' '))
    const diffusion=close?createDiffusion(renderer):null
    if(diffusion)diffusion.render(scene,camera)
    else renderer.render(scene,camera)
    gl.finish()
    if(gl.isContextLost()||gl.getError()!==gl.NO_ERROR)throw Error('WebGL failed '+name)
    const png=renderer.domElement.toDataURL('image/png').split(',')[1]
    diffusion?.dispose()
    for(const o of extras){o.removeFromParent();o.material.dispose()}
    actors.forEach(a=>a.dispose())
    renderer.renderLists.dispose()
    return png
  }
}
"""

def main():
    OUTPUT.mkdir(exist_ok=True)
    with ThreadingHTTPServer(('127.0.0.1', 0), LocalFiles) as server, sync_playwright() as pw:
        Thread(target=server.serve_forever, daemon=True).start()
        browser = pw.chromium.launch(headless=True, executable_path=os.getenv('CHROMIUM'),
            args=['--js-flags=--expose-gc','--use-angle=swiftshader', '--enable-unsafe-swiftshader',
                  '--disable-gpu-watchdog'])
        try:
            page = browser.new_page(viewport={'width':1440, 'height':900})
            page.on('console', lambda m: print(m.type, m.text[:1200]))
            page.on('pageerror', lambda e: print('page error', e))
            page.goto(f'http://127.0.0.1:{server.server_port}/group19')
            page.evaluate(INIT)
            for shot in SHOTS:
                path = OUTPUT / (shot[0] + '.png')
                if path.exists():
                    print('Keeping existing', path)
                    continue
                raw = base64.b64decode(page.evaluate('s=>window.frame(s)', shot))
                with path.open('xb') as out:
                    out.write(raw)
                print('Saved',path,len(raw))
        finally:
            browser.close()
            server.shutdown()

if __name__ == '__main__':
    main()
