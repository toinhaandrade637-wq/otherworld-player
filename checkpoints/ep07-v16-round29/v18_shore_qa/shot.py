"""Real WebGL dock and circulation shots, only run serially after other GPU task.
No claim of production acceptance; source supplied exactly, actual native buffer only.
"""
from pathlib import Path
import argparse, hashlib, json, time, threading, http.server,socketserver,base64
from playwright.sync_api import sync_playwright
from PIL import Image
here=Path(__file__).resolve().parent; project=here.parents[1]
p=argparse.ArgumentParser();p.add_argument('--source',type=Path,required=True);p.add_argument('--out',type=Path,required=True);p.add_argument('--width',type=int,default=960);p.add_argument('--height',type=int,default=600);p.add_argument('--station',type=int,choices=[1,3,4],required=True);p.add_argument('--face',choices=['upper','lower'],required=True);p.add_argument('--timeout',type=int,default=360000);a=p.parse_args();src=a.source.resolve();out=a.out.resolve();out.mkdir(parents=True,exist_ok=True);assert not any(out.iterdir())
raw=src/'EP07_镜像群岛_V15_candidate.html'; light=src/'ep07-lighting-v10.js';assert raw.is_file() and light.is_file();assert src.is_relative_to(project)
H=lambda f:hashlib.sha256(f.read_bytes()).hexdigest();report={'rawSHA':H(raw),'lightSHA':H(light),'station':a.station,'face':a.face,'shots':[],'errors':[],'httpErrors':[],'complete':False}
def flush():(out/'report.json').write_text(json.dumps(report,ensure_ascii=False,indent=2))
class Hdl(http.server.SimpleHTTPRequestHandler):
 def __init__(self,*args,**kwargs):super().__init__(*args,directory=str(project),**kwargs)
 def log_message(self,*args):pass
class S(socketserver.ThreadingTCPServer):allow_reuse_address=True;daemon_threads=True
srv=S(('127.0.0.1',0),Hdl);threading.Thread(target=srv.serve_forever,daemon=True).start();base=f'http://127.0.0.1:{srv.server_address[1]}/'+str(src.relative_to(project))+'/'
try:
 with sync_playwright() as pw:
  exe=project/'chromium_pkg/bin/chromium';b=pw.chromium.launch(executable_path=str(exe) if exe.exists() else None,headless=True,args=['--no-sandbox','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader','--disable-dev-shm-usage']);page=b.new_page(viewport={'width':a.width,'height':a.height},device_scale_factor=1);page.on('pageerror',lambda e:report['errors'].append(str(e)));page.on('console',lambda m:report['errors'].append(m.text) if m.type=='error' else None);page.on('response',lambda r:report['httpErrors'].append([r.status,r.url]) if r.status>=400 else None)
  t=time.monotonic();page.goto(base+raw.name,wait_until='domcontentloaded',timeout=a.timeout);page.wait_for_function('window.ep07?.ready&&ep07.photoReady&&ep07.photoState==="complete"',timeout=a.timeout);page.evaluate("()=>{const q=document.querySelector('#quality');q.value='high';q.dispatchEvent(new Event('change'));ep07.pauseRender=true}");page.add_script_tag(url=base+light.name);assert page.evaluate("EP07Lighting.apply(window,'day')");report['readySec']=time.monotonic()-t;flush();print('ready',report['readySec'],flush=True)
  page.evaluate('id=>Array.from(document.querySelectorAll("[data-station]")).find(e=>+e.dataset.station===id).click()',a.station);page.wait_for_function("(()=>{const s=ep07.lifecycleStats();return !s.photoDrainBusy&&!s.queuedPhoto})()",timeout=a.timeout);page.evaluate('face=>document.querySelector(`[data-mode=${face}]`).click()',a.face)
  # Fix the water's time for reproducible A/B of unchanged geometry/image. Exports
  # an actual rendered drawing buffer at current native size; no upscale or poster.
  page.evaluate("()=>{const old=ep07.water.update;ep07.water.update=function(t,...args){return old.call(this,131.25,...args)}}")
  def shot(n,cmd):
   page.evaluate(cmd);row=page.evaluate("()=>{const img=ep07.capture(false);return {img,pose:ep07.cam.position.toArray(),quat:ep07.cam.quaternion.toArray(),fov:ep07.cam.fov,native:[ep07.renderer.domElement.width,ep07.renderer.domElement.height],scene:ep07.getState().station}}")
   f=out/(n+'.png');f.write_bytes(base64.b64decode(row.pop('img').split(',')[1]));row['pixels']=list(Image.open(f).size);assert row['pixels']==row['native']==[a.width,a.height];row['file']=f.name;row['sha256']=H(f);report['shots'].append(row);flush();print('actual',n,row['pose'],flush=True)
  if a.station==1:
   shot('work',"()=>ep07.setCamera('work')")
   shot('from_ship',"()=>{ep07.setCamera('passenger');if(!ep07.setPassengerView('towardShore'))throw Error('actual gangway unavailable')}")
  elif a.station==4:
   shot('from_ship',"()=>{ep07.setCamera('passenger');if(!ep07.setPassengerView('towardShore'))throw Error('actual gangway unavailable')}")
   shot('from_shore',"()=>{if(!ep07.setPassengerView('towardShip'))throw Error('actual gangway unavailable')}")
   shot('dock_layout',"()=>ep07.setCamera('dock')")
  else:
   shot('work',"()=>ep07.setCamera('work')")
   side='B' if a.face=='lower' else 'A';sx=1 if side=='B' else -1
   shot('actual_circulation_layout',f"()=>{{const g=ep07.st[2].{side}.group;g.updateWorldMatrix(true,false);let eye=g.localToWorld(new THREE.Vector3({sx}*61,47,18)),target=g.localToWorld(new THREE.Vector3({sx}*43,0,38));ep07.cam.position.copy(eye);ep07.cam.up.copy(new THREE.Vector3(0,1,0).transformDirection(g.matrixWorld));ep07.cam.lookAt(target);ep07.cam.fov=46;ep07.cam.updateProjectionMatrix();}}")
  b.close()
 report['complete']=not report['errors'] and not report['httpErrors'];flush();assert report['complete']
finally:srv.shutdown();flush()
