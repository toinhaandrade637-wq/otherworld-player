from pathlib import Path
from functools import partial
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from threading import Thread
from playwright.sync_api import sync_playwright
import time,base64,os,json
root=Path(__file__).resolve().parents[1];out=Path(os.environ.get('EP07_QA_OUT','/tmp/v47-final-real'));out.mkdir(exist_ok=True,parents=True)
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
srv=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(root)));Thread(target=srv.serve_forever,daemon=True).start()
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ['CHROMIUM_BIN'],headless=True,args=['--no-sandbox','--enable-webgl','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
 try:
  page=b.new_page(viewport={'width':840,'height':540},device_scale_factor=1);errors=[];page.on('pageerror',lambda e:errors.append(str(e)));page.on('console',lambda m:errors.append(m.text[:500]) if m.type=='error' or 'GL_INVALID' in m.text else None)
  t=time.monotonic();page.goto('http://127.0.0.1:'+str(srv.server_address[1])+'/#ep07',wait_until='domcontentloaded',timeout=120000);page.wait_for_function('()=>window.OWStudio?.getState?.().ready===true',timeout=180000);page.locator('#stage-poster').wait_for(state='hidden',timeout=90000);f=page.frames[1];print('READY',time.monotonic()-t,flush=True)
  def cap(name):
   v=f.evaluate("()=>{const gl=ep07.renderer.getContext(),before=gl.getError(),p=ep07.capture(false);return {p,before,after:gl.getError(),track:ep07.track38.state(),beam:ep07.beamObservation47??null,photo:ep07.photoState}}")
   (out/f'{name}.png').write_bytes(base64.b64decode(v.pop('p').split(',',1)[1]));print(name,json.dumps(v,ensure_ascii=False),flush=True);assert v['before']==v['after']==0
  for shot,relative,name in [('ice',0,'s3-drain'),('beam-eye47',.4,'s6-beam-eye')]:
   sel=f.evaluate("(s)=>ep07.track38.list().find(x=>x.shot===s)?.id",shot);assert sel is not None
   r=f.evaluate("(x)=>{const a=ep07.track38;if(!a.start(x[0]))return false;if(a.state()?.playing)a.toggle();a.seek(x[1]);return ep07.syncDirectorPreview()}",[sel,relative]);assert r
   f.wait_for_function("i=>ep07.track38.state()?.id===i",arg=sel);cap(name)
   f.evaluate("()=>ep07.track38.stop()")
  print('ERRORS',errors,flush=True);assert not errors
 finally:b.close();srv.shutdown()
