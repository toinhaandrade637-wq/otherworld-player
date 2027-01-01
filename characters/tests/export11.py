"""R11 binary replay check. Headless CPU evaluation only, no reference renders."""
from pathlib import Path
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from playwright.sync_api import sync_playwright
import argparse, functools, hashlib, json, os, threading

root = Path(__file__).resolve().parents[2]
parser = argparse.ArgumentParser()
parser.add_argument('--all', action='store_true', help='all actors and all actions')
parser.add_argument('--id', type=int, choices=range(8))
parser.add_argument('--full', action='store_true', help='full rather than preview mesh')
parser.add_argument('--bundle', action='store_true', help='five animations in a single GLB per actor')
parser.add_argument('--output', type=Path, help='new output directory or directory with no conflicting files')
args = parser.parse_args()
if args.bundle and args.all:
    parser.error('select --bundle or --all')
if args.output and not args.bundle:
    parser.error('--output requires --bundle')
if args.output:
    args.output.mkdir(exist_ok=True, parents=True)
names = ['LinXu','ZhouZhizhi','ChengXi','ChenMo','AYe','JiHeng','DirectorXu','LinXuBrother']

class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass

server = ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=str(root)))
threading.Thread(target=server.serve_forever, daemon=True).start()
url = f'http://127.0.0.1:{server.server_port}/'

script = r"""async ([id, selection, detail, save]) => {
 const T=await import('three')
 const {GLTFLoader}=await import('/assets/props/vendor/three-r170/loaders/GLTFLoader.js')
 const {build,actions}=await import('/characters/r11/cast.js')
 const {exportActor}=await import('/characters/r11/export.js')
 const multi=selection==='all'
 const original=build({id,detail,episode:0,height:!multi&&id===0?1.34:undefined})
 await original.ready
 original.pose(.75,'watch')
 const prior=original.arms[0].hand.matrixWorld.clone()
 const start=multi?0:.375, bytes=await exportActor(original,selection,start)
 if(!prior.equals(original.arms[0].hand.matrixWorld)) throw Error('export moved live rig')
 const pack=await new GLTFLoader().parseAsync(bytes,'')
 const {scene,animations}=pack
 const doc=pack.parser.json
 const labels=animations.map(clip=>clip.name)
 if(labels.join('/')!==(multi?actions:[selection]).join('/')||animations.some(c=>Math.abs(c.duration-4)>.001))
  throw Error('missing animation')
 const signature=c=>c.tracks.map(t=>t.name).sort().join('/')
 if(multi&&animations.some(c=>signature(c)!==signature(animations[0])))throw Error('inconsistent joint tracks')
 if(!doc.images.length||doc.images.some(x=>x.uri||x.bufferView===undefined))throw Error('unpacked texture')
 const live=[],saved=[]
 original.root.traverseVisible(o=>{if(o.isMesh)live.push(o)})
 scene.traverse(o=>{if(o.isMesh)saved[pack.parser.associations.get(o).meshes]=o})
 if(saved.length!==live.length||saved.length!==doc.meshes.length)throw Error('dropped geometry')
 let surfaces=0,skins=0
 for(const [index,obj] of live.entries()){
  const n=saved[index]
  const {attributes:attrs,index:triangles}=n.geometry
  if(obj.geometry.attributes.position.count!==attrs.position.count)throw Error('vertex count')
  if((triangles||attrs.position).count%3||triangles?.array.some(k=>k>=attrs.position.count))throw Error('invalid triangle')
  for(const attr of Object.values(attrs))if(attr.array.some(k=>!Number.isFinite(k)))throw Error('non-finite attribute')
  if(obj.isSkinnedMesh){
   skins++
   if(!n.skeleton||obj.skeleton.bones.length!==n.skeleton.bones.length)throw Error('lost joints')
   const w=attrs.skinWeight
   if(w.array.some(v=>v<0||v>1)||attrs.skinIndex.array.some(k=>k>=n.skeleton.bones.length))throw Error('invalid binding')
   for(let j=0;j<w.count;j++)
    if(Math.abs(1-w.getX(j)-w.getY(j)-w.getZ(j)-w.getW(j))>1e-6)throw Error('weight sum')
  }
  if(obj.material.map||obj.material.normalMap||obj.material.roughnessMap)surfaces++
  for(const key of ['map','roughnessMap','normalMap']){
   const tex=obj.material[key],dest=n.material[key]
   if(!tex)continue
   if(!attrs.uv||!dest||dest.image.width!==tex.image.width||dest.image.height!==tex.image.height||
      !tex.repeat.equals(dest.repeat))throw Error('map mismatch '+key+' '+obj.name)
  }
  if(obj.material.bumpMap&&!n.material.normalMap)throw Error('missing bump conversion')
 }
 const head=saved.find(n=>n.morphTargetDictionary?.blink!==undefined)
 if(!head||head.morphTargetDictionary.smile===undefined)throw Error('missing morphs')
 const mixer=new T.AnimationMixer(scene)
 let samples=0,error=0,blink=0
 // Run out of order to catch held fingers and residual transforms.
 for(const clip of [...animations].reverse()){
 const action=clip.name
 const playing=mixer.clipAction(clip)
 playing.setLoop(T.LoopOnce,1);playing.clampWhenFinished=true;playing.play()
 const src=new T.Vector3(),dst=new T.Vector3()
 for(let frame=0;frame<=96;frame++){
  const t=frame/24
  mixer.setTime(t)
  original.pose(start+t,action)
  original.root.updateMatrixWorld(true)
  scene.updateMatrixWorld(true)
  blink=Math.max(blink,head.morphTargetInfluences[0])
  for(let k=0;k<live.length;k++){
   const a=live[k],b=saved[k],count=a.geometry.attributes.position.count
   const step=(frame===0||frame===49||frame===96)?1:Math.max(1,Math.ceil(count/16))
   for(let j=0;j<count;j+=step){
    a.getVertexPosition(j,src).applyMatrix4(a.matrixWorld)
    b.getVertexPosition(j,dst).applyMatrix4(b.matrixWorld)
    const distance=src.distanceTo(dst)
    if(!(distance<.00001))throw Error('deformation mismatch '+a.name+' @ '+frame+' #'+j+': '+distance+' '+src.toArray()+' '+dst.toArray())
    error=Math.max(error,distance)
    samples++
   }
  }
 }
 playing.stop()
 }
 if(!surfaces||!skins||!Number.isFinite(blink))throw Error('missing channels')
 original.dispose()
 let digest
 if(save){
  digest=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('')
  const link=document.createElement('a')
  link.href=URL.createObjectURL(new Blob([bytes],{type:'model/gltf-binary'}))
  link.download='actor.glb';link.click()
 }
 return {id,detail,actions:labels,digest,size:bytes.byteLength,meshes:saved.length,skins,images:doc.images.length,blink,samples,error}
}"""

try:
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=os.getenv('CHROMIUM'))
        ids = [args.id] if args.id is not None else range(8)
        actions = ['idle', 'walk', 'point', 'watch', 'grip']
        for i in ids:
            for action in (['all'] if args.bundle else actions if args.all else [actions[i%len(actions)]]):
                page = browser.new_page()
                errors = []
                page.on('pageerror', lambda e: errors.append(str(e)))
                page.on('console', lambda e: errors.append(e.text) if e.type=='error' else None)
                page.route(url+'replay', lambda route: route.fulfill(content_type='text/html', body="""
                    <!doctype html><link rel="icon" href="data:,">
                    <script type="importmap">{"imports":{"three":"/assets/props/vendor/three-r170/three.module.min.js"}}</script>"""))
                page.goto(url+'replay')
                settings = [i,action,'full' if args.full else 'preview',bool(args.output)]
                if args.output:
                    dest = args.output / f'{i+1:02d}_{names[i]}.glb'
                    if dest.exists():
                        raise FileExistsError(dest)
                    with page.expect_download(timeout=90000) as received:
                        result = page.evaluate(script, settings)
                    received.value.save_as(dest)
                    assert hashlib.sha256(dest.read_bytes()).hexdigest() == result['digest']
                else:
                    result = page.evaluate(script, settings)
                print(json.dumps(result),flush=True)
                assert not errors, errors
                page.close()
        browser.close()
finally:
    server.shutdown()
    server.server_close()
