from pathlib import Path
from functools import partial
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from threading import Thread
from playwright.sync_api import sync_playwright
import time,base64,json,os
import argparse,shutil,tempfile
parser=argparse.ArgumentParser(description='Actual unified EP07 S4 equipment review, explicit director cuts')
parser.add_argument('--root',type=Path,default=next((p for p in Path(__file__).resolve().parents if (p/'episodes/ep07/v38/index.html').exists()),Path.cwd()))
parser.add_argument('--out',type=Path,default=Path(tempfile.gettempdir())/'ep07-v45-s4-adjacent')
parser.add_argument('--browser',default=os.environ.get('CHROMIUM_BIN') or shutil.which('chromium') or shutil.which('google-chrome'))
args=parser.parse_args()
root=args.root.resolve();out=args.out.resolve();out.mkdir(parents=True,exist_ok=True)
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
server=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(root)));Thread(target=server.serve_forever,daemon=True).start()
url='http://127.0.0.1:'+str(server.server_address[1])+'/#ep07'
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=args.browser,headless=True,args=['--no-sandbox','--enable-webgl','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
 try:
  page=b.new_page(viewport={'width':1160,'height':740},device_scale_factor=1);errors=[];page.on('pageerror',lambda e:errors.append(str(e)));page.on('console',lambda m:errors.append(m.text[:600]) if m.type=='error' else None)
  start=time.monotonic();page.goto(url,wait_until='domcontentloaded',timeout=120000);page.wait_for_function('()=>window.OWStudio?.getState?.().ready===true',timeout=220000);frame=next(f for f in page.frames if '/episodes/ep07/' in f.url);print('READY',time.monotonic()-start,frame.evaluate('ep07.getBootStatus()'),flush=True)
  assert page.evaluate("OWStudio.invoke('station:4')") is not False
  frame.wait_for_function('()=>ep07.st[3].loaded&&ep07.st[3].A.factoryFlow?.inspectionQA',timeout=180000)
  for face in ['B']:
   if face=='B':assert page.evaluate("OWStudio.invoke('mode:lower')") is not False
   assert page.evaluate("OWStudio.invoke('space:equipment')") is not False
   page.wait_for_timeout(500)
   # Actual native equipment command entered and paused before independent
   # director cut. We do not claim uninterrupted playback.
   assert page.evaluate("OWStudio.invoke('space:equipment')") is not False
   try: frame.wait_for_function("()=>['complete','fallback'].includes(ep07.photoState)",timeout=30000)
   except Exception: pass
   print('ACTUAL PORTAL',face,frame.evaluate("document.getElementById('equipmentDemo').textContent"),flush=True)
   witness=frame.evaluate("""()=>{const f=ep07.st[3].B.factoryFlow;let v=f.setProgress(0),id=v.crateUUID;for(let k=1;k<=1644;k++){v=f.setProgress(k/30/f.duration);if(v.blocked||v.crateUUID!==id)throw Error('physical playback failed '+k+' '+JSON.stringify(v));}if(!v.authorized||v.manualCut||Math.abs(v.t-54.8)>1e-8)throw Error(JSON.stringify(v));return {t:v.t,id,authorized:v.authorized,steps:1644};}""")
   print('CONTIGUOUS_ACTUAL_PHYSICAL',witness,flush=True)
   shots=[(54.8,'side-push'),(54.8+1/30,'side-push-adjacent')]
   for sec,tag in shots:
    start=time.monotonic()
    r=frame.evaluate("""([face,t])=>{const Q=ep07.st[3][face],F=Q.factoryFlow;const v=Math.abs(F.inspect().t-t)<1e-8?F.inspect():F.setProgress(t/F.duration),p=F.cameraAt(),g=Q.group,cam=ep07.cam;g.updateWorldMatrix(true,true);cam.position.copy(g.localToWorld(new THREE.Vector3(...p.eye)));cam.up.set(0,face==='B'?-1:1,0);cam.fov=p.fov;cam.updateProjectionMatrix();cam.lookAt(g.localToWorld(new THREE.Vector3(...p.target)));if(v.blocked||Math.abs(v.t-t)>1e-8||v.manualCut||!v.authorized)throw Error(JSON.stringify(v));const png=ep07.capture(false);return {png,state:v,buffer:ep07.lastCaptureBuffer,material:ep07.photoState,draw:ep07.renderer.info.render}}""",[face,sec])
    (out/(face+'-'+tag+'.png')).write_bytes(base64.b64decode(r.pop('png').split(',',1)[1]));print('CAP',face,tag,time.monotonic()-start,json.dumps(r,ensure_ascii=False),flush=True)
   page.screenshot(path=str(out/(face+'-portal.png')),timeout=60000)
   # reset the prior equipment while leaving same real scene portal.
   if face=='A':page.evaluate("OWStudio.invoke('station:4')")
  print('ERRORS',errors,flush=True);assert not errors
 finally:b.close();server.shutdown()
