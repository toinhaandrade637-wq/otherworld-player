"""python characters/tests/handview.py /tmp/handA [back palm grip point zhou cheng bag case]
Results are written under the test directory (or supply an absolute directory).
"""
from pathlib import Path
import os,argparse,threading,functools,json,time,hashlib
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from playwright.sync_api import sync_playwright
home=Path(__file__).resolve().parent
ap=argparse.ArgumentParser(description=__doc__)
ap.add_argument('dir',type=Path)
ap.add_argument('shots',nargs='*',help='back palm grip point zhou cheng bag case')
ap.add_argument('--root',type=Path,default=home.parents[1])
ap.add_argument('--browser',default=os.getenv('CHROMIUM'))
args=ap.parse_args()
dest=home/args.dir;dest.mkdir(parents=True,exist_ok=True)
root=args.root.resolve()
lib=root/'characters/r8'
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
manifest={'files':{p.name:sha(p) for p in lib.glob('*.js')},'shots':{},'errors':[]}
pagehtml=b'<!doctype html><meta charset=utf-8><link rel=icon href="data:,"><style>body{margin:0;background:#34353a}canvas{display:block}</style>'
class Handler(SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
 def do_GET(self):
  if self.path=='/handview':
   self.send_response(200);self.send_header("Content-type","text/html");self.end_headers();self.wfile.write(pagehtml);return
  super().do_GET()
server=ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Handler,directory=str(root)))
threading.Thread(target=server.serve_forever,daemon=True).start()
script="""async () => {
 const T=await import('/characters/r8/three.js')
 const {performer,lights}=await import('/characters/r8/ensemble.js')
 const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true,powerPreference:'high-performance'})
 renderer.setSize(1920,1080)
 renderer.outputColorSpace=T.SRGBColorSpace
 renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.13
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap
 const gl=renderer.getContext()
 const device=gl.getExtension('WEBGL_debug_renderer_info')
 const rendererName=device?gl.getParameter(device.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER)
 document.body.append(renderer.domElement)
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(29,1920/1080,.008,7)
 scene.background=new T.Color(0x36383c)
 const key=lights(scene)
 const V=(...v)=>new T.Vector3(...v)
 const world=n=>n.getWorldPosition(V())
 const mid=(a,b,u=.5)=>a.clone().lerp(b,u)
 let cast
 const poses={
  back:[0,'idle',.33,.255],
  palm:[0,'walk',.564,.253],
  grip:[0,'grip',.42,.235],
  point:[0,'point',.3,.229],
  zhou:[1,'idle',.19,.348],
  cheng:[2,'idle',.52,.348],
  bag:[6,'idle',.38,.256],
  case:[6,'idle',.38,.564]
 }
 window.shot=name=>{
  const [id,action,time,span]=poses[name]
  if(cast?.c.id!==id){cast?.dispose();cast=performer(id,0);scene.add(cast.root)}
  cast.pose(time,action)
  const {hand,lower,upper}=cast.arms.find(a=>a.side===-1)
  const wrist=world(hand)
  const joint=(k,j)=>world(hand.getObjectByName('finger '+k+' / '+j))
  const knuckle=joint(1,0),pip=joint(1,1),tip=joint(0,2)
  const down=knuckle.clone().sub(wrist).normalize()
  const across=joint(0,0).sub(joint(3,0)).normalize()
  const inside=across.clone().cross(down).normalize()
  const elbow=world(lower),shoulder=world(upper)
  const axis=(a,b,c)=>inside.clone().multiplyScalar(a).addScaledVector(down,b).addScaledVector(across,c).normalize()
  let centre=mid(wrist,pip,.68),toward=axis(-1,.04,.12),up=down.clone().negate()
  if(name==='palm')toward=axis(1,.28,.29)
  if(name==='grip'){
   centre=mid(knuckle,world(hand.getObjectByName('thumb distal')),.59)
   toward=axis(1,.97,.54)
   up=across
  }
  if(name==='point'){
   centre=mid(wrist,tip,.56)
   toward=axis(-1,.15,.35)
   up=V(0,1,0)
  }
  if(name==='zhou'||name==='cheng'){
   centre=mid(elbow,mid(shoulder,wrist),.24)
   toward=name==='zhou'?V(-1,.02,.55):V(-1,.04,-.36)
   up=V(0,1,0)
  }
  if(name==='bag'||name==='case'){
   if(!cast.bag?.visible)throw Error('Missing handbag')
   centre=world(cast.bag)
   if(name==='case')centre.y-=.144
   toward=V(-1,.071,name==='bag'?.56:.39)
   up=V(0,1,0)
  }
  cam.up.copy(up).normalize()
  cam.position.copy(centre).addScaledVector(toward.normalize(),span/(2*Math.tan(.5*cam.fov*Math.PI/180)))
  cam.lookAt(centre)
  cam.updateMatrixWorld()
  renderer.render(scene,cam)
  const pixels=[gl.drawingBufferWidth,gl.drawingBufferHeight]
  return {name,id,action,time,pixels,rendererName,draws:renderer.info.render.calls,triangles:renderer.info.render.triangles,
   gl:gl.getError(),camera:cam.position.toArray(),centre:centre.toArray(),wrist:wrist.toArray(),knuckle:knuckle.toArray(),elbow:elbow.toArray()}
 }
 window.closeQA=()=>{cast?.dispose();key.shadow.dispose();renderer.dispose()}
 return Object.keys(poses)
}"""
try:
 with sync_playwright() as pw:
  b=pw.chromium.launch(executable_path=args.browser,args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
  p=b.new_page(viewport={'width':1920,'height':1080},device_scale_factor=1)
  def on_error(e):
   print('Error',str(e)[:400],flush=True)
   manifest['errors'].append(str(e))
  p.on('pageerror',on_error)
  p.on('console',lambda x:on_error(x.text) if x.type=='error' else None)
  p.goto(f'http://127.0.0.1:{server.server_port}/handview')
  available=p.evaluate(script)
  names=args.shots or available
  for name in names:
   if name not in available:ap.error('invalid shot '+name+'; choose from '+', '.join(available))
   start=time.perf_counter()
   row=p.evaluate('name=>window.shot(name)',name)
   p.screenshot(path=dest/(name+'.png'),timeout=120000)
   row['capture_s']=round(time.perf_counter()-start,2)
   manifest['shots'][name]=row
   (dest/'shots.json').write_text(json.dumps(manifest,ensure_ascii=False,indent=2))
   print(name,row['rendererName'],row['pixels'],row['draws'],row['gl'],flush=True)
   assert row['pixels']==[1920,1080] and row['gl']==0 and not manifest['errors']
  p.evaluate('window.closeQA()')
  b.close()
finally:
 server.shutdown();server.server_close()
