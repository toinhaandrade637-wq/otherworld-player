"""Export an evaluated EP06 still to Blender. Run with Python and Playwright Chromium.
Supply a temporary output directory using argv[1]. No external asset downloads.
"""
import base64,os,threading,functools,sys,json
from pathlib import Path
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[3]
target=Path(sys.argv[1]).resolve()
target.mkdir(parents=True,exist_ok=True)
class Static(SimpleHTTPRequestHandler):
 def log_message(self,*args): pass
server=ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Static,directory=str(root)))
threading.Thread(target=server.serve_forever,daemon=True).start()
def emit(name,data):
 if Path(name).name!=name or not (name.endswith('.bin') or name.endswith('.png')): raise ValueError(name)
 with (target/name).open('ab' if name.endswith('.bin') else 'wb') as stream:
  stream.write(base64.b64decode(data))
(target/'mesh.bin').write_bytes(b'')
with sync_playwright() as app:
 browser=app.chromium.launch(executable_path=os.getenv('CHROMIUM') or None,args=['--disable-webgl','--disable-dev-shm-usage'])
 pg=browser.new_page()
 pg.expose_function('writePart',emit)
 pg.route('**/main.js*',lambda r:r.fulfill(content_type='text/javascript',body=''))
 pg.goto('http://127.0.0.1:%s/episodes/ep06/'%server.server_port,wait_until='load')
 data=pg.evaluate(r"""async ()=>{
 const T=await import('three'),root=new T.Group(), k=(await import('./kit.js')).kit(root)
 const {shots,focus}=await import('./shots.js')
 const s=(await import('./rules.js')).startState()
 s.hidePeople=true
 const sync=[]
 for(const name of ['market','props','fleet','company'])sync.push((await import('./'+name+'.js'))[name](k))
 k.batch();sync.forEach(f=>f(s,.32));root.updateMatrixWorld(true)
 const meshes=[],materials={},geos={},maps=new Map(),parts=[],mat4=new T.Matrix4(),inst=new T.Matrix4(),tint=new T.Color()
 let offset=0
 function array(a){
  if(!a)return null
  const v=new Uint8Array(a.buffer,a.byteOffset,a.byteLength)
  parts.push(v);let tag=[offset,a.length];offset+=v.byteLength;return tag
 }
 function texture(t){
  if(!t?.image)return null
  maps.set(t.id,t)
  return {file:t.id+'.png',flip:t.flipY,repeat:t.repeat.toArray()}
 }
 root.traverseVisible(o=>{
  if(!o.isMesh)return
  const m=o.material,g=o.geometry,a=g.attributes
  if(!m.visible||m.isShaderMaterial||m.transparent&&m.map===k.halo)return
  if(!materials[m.id])materials[m.id]={rgb:m.color?.toArray()||[1,1,1],quay:!!m.userData.quay,rough:m.roughness??.58,metal:m.metalness||0,em:m.emissive?.clone().multiplyScalar(m.emissiveIntensity).toArray(),base:texture(m.map),bump:texture(m.bumpMap),basic:!!m.isMeshBasicMaterial,vc:m.vertexColors,opacity:m.opacity,cut:m.alphaTest,side:m.side}
  if(!geos[g.id])geos[g.id]={p:array(a.position.array),uv:array(a.uv?.array),c:array(a.color?.array),idx:array(g.index?new Uint32Array(g.index.array):null)}
  for(let j=0;j<(o.isInstancedMesh?o.count:1);j++){
   mat4.copy(o.matrixWorld)
   tint.set(0xffffff)
   if(o.isInstancedMesh){o.getMatrixAt(j,inst);mat4.multiply(inst);if(o.instanceColor)o.getColorAt(j,tint)}
   meshes.push([m.id,g.id,mat4.toArray(),tint.toArray()])
  }
 })
 for(const [id,t] of maps){
  const im=t.image
  let canvas=im
  if(im.data){
   canvas=document.createElement('canvas');canvas.width=im.width;canvas.height=im.height
   canvas.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(im.data),im.width,im.height),0,0)
  }
  await writePart(id+'.png',canvas.toDataURL('image/png').split(',')[1])
 }
 const bytes=new Uint8Array(await new Blob(parts).arrayBuffer())
 for(let p=0;p<offset;p+=524288){
  let s=''
  for(let j=p;j<Math.min(p+524288,offset);j+=32768)s+=String.fromCharCode(...bytes.subarray(j,j+32768))
  await writePart('mesh.bin',btoa(s))
 }
 return {shots,focus,geos,meshes,materials,lights:k.lamps,offset}
}""")
 assert (target/'mesh.bin').stat().st_size==data['offset']
 (target/'set.json').write_text(json.dumps(data,ensure_ascii=False))
 print('EP06',len(data['meshes']),'parts',len(data['materials']),'materials',len(data['lights']),'light points',data['offset'],'bytes')
 browser.close()
server.shutdown()
