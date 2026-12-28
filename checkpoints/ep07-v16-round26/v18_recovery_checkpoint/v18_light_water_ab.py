"""Independent light OR reflection actual split-view A/B. Never run concurrently.
Prepared only; execute from scratch root with --kind day or --kind water."""
from pathlib import Path
import argparse,base64,hashlib,http.server,json,socketserver,threading
from playwright.sync_api import sync_playwright
from PIL import Image
P=argparse.ArgumentParser();P.add_argument('--kind',required=True,choices=['day','water']);arg=P.parse_args();kind=arg.kind
root=Path('otherworld_project').resolve();ep=root/'ep07_next';frozen=ep/'v17_final_art_candidate';wrapper=ep/'v17_root_qaprojection_native/overlay/episodes/ep07/v17/index.html'
H=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
assert H(frozen/'EP07_镜像群岛_V15_candidate.html')=='55972cf128e5c9beb459afb3359a53ffd28e31517a9d2fe9f4e3ab9e6a8b9a74'
assert H(wrapper)=='c00637410ac21251f2921f099a24f0c8d7e4ca46fa3955ef5bf8dfa363c92a5f'
oldlight=frozen/'ep07-lighting-v10.js';newlight=ep/'v18_day_fill/ep07-lighting-v10.js';newwater=ep/'v18_static_reflect640/water.js'
assert H(oldlight)=='89e2ff82d468d93cfb5302d80281bfa98c89090eca4d8c6853f0bd140bb0d20a'
assert H(newlight)=='66a811c9cab2707d54c8262ef3b2d46816008ce38562566f176804b358cf7944'
assert H(wrapper.parent/'src/water.js')=='7adfda9aa3fbfbfb5979ac3bc41deeaa864805a8419bc2e53d9ffc7af58d4b8c'
assert H(newwater)=='87856a538a88ec724d2cbcad1256ffd841ac1ed578c030342c5ffe0891e8edfc'
out=ep/('qa-v18-'+kind+'-AB-recovered');out.mkdir(exist_ok=True);assert not any(out.iterdir());res={};err=[];http=[]
class S(http.server.SimpleHTTPRequestHandler):
 def __init__(self,*a,**kw):super().__init__(*a,directory=str(root),**kw)
 def log_message(self,*a):pass
server=socketserver.TCPServer(('127.0.0.1',0),S);threading.Thread(target=server.serve_forever,daemon=True).start()
url=lambda path:f'http://127.0.0.1:{server.server_address[1]}/'+path.relative_to(root).as_posix()
viewsday=[(1,'upper','work1_upper','work'),(1,'lower','work1_lower','work'),(1,'upper','vessel','angle'),(1,'upper','cabin','cabin'),(2,'upper','whitehouse','work'),(2,'lower','mirrorA','mirror'),(4,'lower','tank','tank'),(5,'lower','red_sign','detail'),(6,'upper','work6_upper','work'),(6,'lower','work6_lower','work')]
viewswater=[(1,'upper','vessel','angle'),(1,'upper','vessel_side','side'),(1,'upper','waterline1A','waterline'),(1,'lower','waterline1B','waterline'),(2,'upper','hero2A','hero'),(6,'lower','dock6B','dock')]
def persist(done=False):
 (out/('summary.json' if done else 'partial-summary.json')).write_text(json.dumps(dict(kind=kind,raw=H(frozen/'EP07_镜像群岛_V15_candidate.html'),wrapper=H(wrapper),baseLight=H(oldlight),candidateLight=H(newlight) if kind=='day' else None,baseWater=H(wrapper.parent/'src/water.js'),candidateWater=H(newwater) if kind=='water' else None,shots=res,errors=err,httpErrors=http),indent=2))
with sync_playwright() as p:
 groups=[viewsday[:6],viewsday[6:]] if kind=='day' else [viewswater]
 for views in groups:
  exe=root/'chromium_pkg/bin/chromium';b=p.chromium.launch(executable_path=str(exe) if exe.exists() else None,headless=True,args=['--no-sandbox','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader','--disable-dev-shm-usage'])
  page=b.new_page(viewport={'width':1280,'height':800})
  if kind=='water':page.route('**/src/water.js',lambda r:r.fulfill(status=200,content_type='application/javascript',body=newwater.read_bytes()))
  page.on('pageerror',lambda e:err.append(str(e)));page.on('console',lambda e:err.append(e.text) if e.type=='error' else None);page.on('response',lambda r:http.append([r.status,r.url]) if r.status>=400 else None)
  page.goto(url(wrapper),wait_until='domcontentloaded',timeout=240000);page.wait_for_function("window.ep07?.ready&&ep07.photoReady&&ep07.photoState==='complete'",timeout=240000)
  page.evaluate("()=>{ep07.pauseRender=true;const q=document.querySelector('#quality');q.value='auto';q.dispatchEvent(new Event('change'));const w=ep07.water,old=w.update.bind(w);w.update=(t,...a)=>old(131.25,...a)}")
  page.add_script_tag(url=url(oldlight));assert page.evaluate("EP07Lighting.apply(window,'day')")
  def setview(v):
   st,mode,name,cam=v;page.evaluate("id=>Array.from(document.querySelectorAll('[data-station]')).find(e=>Number(e.dataset.station)===id).click()",st);page.wait_for_function("(()=>{const x=ep07.lifecycleStats?.();return !x||(!x.photoDrainBusy&&x.queuedPhoto===0)})()",timeout=240000);page.evaluate(f"document.querySelector('[data-mode={mode}]').click()")
   if cam in ['angle','side']:page.evaluate(f"ep07.setShipExteriorView('{cam}')")
   elif cam=='mirror':page.evaluate("ep07.previewStage2('A')")
   elif cam=='tank':page.evaluate("()=>{const g=ep07.st[3].B.group;g.updateWorldMatrix(true,false);const eye=g.localToWorld(new THREE.Vector3(59.01040764008565,3.8,74.01040764008566)),t=g.localToWorld(new THREE.Vector3(53,2.65,68));ep07.cam.position.copy(eye);ep07.cam.up.set(0,-1,0);ep07.cam.lookAt(t);ep07.cam.fov=54;ep07.cam.updateProjectionMatrix()}")
   else:page.evaluate(f"ep07.setCamera('{cam}')")
  def shot(name,hi=False):
   q=page.evaluate("hi=>{ep07.water.setReflection(true);const img=ep07.capture(hi),c=ep07.cam;return {img,pose:c.position.toArray(),quat:c.quaternion.toArray(),up:c.up.toArray(),fov:c.fov,proj:c.projectionMatrix.toArray(),waterTime:ep07.water.sea.material.uniforms.uTime.value,exposure:ep07.renderer.toneMappingExposure,stats:ep07.lifecycleStats(),light:EP07Lighting.inspect(),hemi:ep07.scene.children.filter(o=>o.isHemisphereLight).map(o=>({i:o.intensity,g:o.groundColor.getHex()}))}}",hi)
   file=out/(name+'.png');file.write_bytes(base64.b64decode(q.pop('img').split(',')[1]));q['pixels']=list(Image.open(file).size);assert q['pixels']==[1280,800] and q['waterTime']==131.25
   if kind=='water':assert q['stats']['reflection']['softGL'] and q['stats']['reflection']['target']==([640,400] if hi else [384,240])
   res[name]=q;persist();print(name,q['stats']['reflection']['target'],flush=True)
  def compare(name):
   a,z=res[name+'_A'],res[name+'_B'];assert all(a[k]==z[k] for k in ('pose','quat','up','fov','proj','waterTime','pixels','exposure')),name
   if kind=='day':assert a['stats']['reflection']['target']==z['stats']['reflection']['target']
  if kind=='day':
   for v in views:setview(v);shot(v[2]+'_A')
   assert page.evaluate("EP07Lighting.restore(window)");page.add_script_tag(url=url(newlight));assert page.evaluate("EP07Lighting.apply(window,'day')")
   for v in views:
    setview(v);page.evaluate("a=>{const c=ep07.cam;c.position.fromArray(a.pose);c.quaternion.fromArray(a.quat);c.up.fromArray(a.up);c.fov=a.fov;c.updateProjectionMatrix();c.updateMatrixWorld(true)}",res[v[2]+'_A']);shot(v[2]+'_B');compare(v[2])
  else:
   for v in views:setview(v);shot(v[2]+'_A',False);shot(v[2]+'_B',True);compare(v[2])
   shot('restore384',False)
  b.close()
persist(True);assert not err and not http
