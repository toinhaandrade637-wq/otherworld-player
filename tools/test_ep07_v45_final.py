from pathlib import Path
from functools import partial
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from threading import Thread
from playwright.sync_api import sync_playwright
import os,time,base64,json
root=Path(__file__).resolve().parents[1];out=Path(os.environ.get('EP07_QA_OUT','/tmp/v45-final-qa'));out.mkdir(exist_ok=True,parents=True)
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
srv=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(root)));Thread(target=srv.serve_forever,daemon=True).start()
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ['CHROMIUM_BIN'],headless=True,args=['--no-sandbox','--enable-webgl','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
 try:
  page=b.new_page(viewport={'width':1280,'height':800},device_scale_factor=1);errors=[];page.on('pageerror',lambda e:errors.append(str(e)));page.on('console',lambda m:(print('CONSOLE',m.type,m.text[:700],flush=True),errors.append(m.text[:400]) if m.type=='error' else None) if m.type in ('warning','error') else None)
  delayed=[]
  if os.environ.get('EP07_DELAY_PHOTOS'):
   def photo_delay(route):
    delayed.append(route.request.url.rsplit('/',1)[-1]);time.sleep(1.5);route.continue_()
   page.route('**/textures/v45/*.webp',photo_delay)
  start=time.monotonic();page.goto('http://127.0.0.1:'+str(srv.server_address[1])+'/#ep07',wait_until='domcontentloaded',timeout=120000);page.wait_for_function('()=>window.OWStudio?.getState?.().ready===true',timeout=180000);child=time.monotonic()-start
  page.locator('#stage-poster').wait_for(state='hidden',timeout=90000);print('REAL_ROOT_READY',child,time.monotonic()-start,flush=True);frame=page.frames[1];print('BOOT',frame.evaluate('ep07.getBootStatus()'),flush=True)
  def capture(name):
   r=frame.evaluate("()=>{const start=performance.now();const gl=ep07.renderer.getContext();const before=gl.getError();const img=ep07.capture(false);return {img,ms:performance.now()-start,preCaptureGL:before,gl:gl.getError(),route:ep07.track38.state(),physical:ep07.keyCustodyStatus()?.phase,photo:ep07.photoState}}")
   (out/(name+'.png')).write_bytes(base64.b64decode(r.pop('img').split(',',1)[1]));print('ACTUAL_CAPTURE',name,json.dumps(r,ensure_ascii=False),flush=True);assert r['gl']==0 and r['preCaptureGL']==0
  capture('initial-real-canvas')
  page.locator('[data-tool="route"]').click(timeout=90000);page.locator('#pathList input').wait_for(state='visible',timeout=90000)
  ids=page.locator('#pathList [data-path-id]').evaluate_all('xs=>xs.map(x=>Number(x.dataset.pathId))');assert len(ids)==len(set(ids))==len(frame.evaluate('ep07.track38.list()'))
  page.screenshot(path=str(out/'route-real-panel.png'),timeout=90000)
  page.locator('#pathList button').filter(has_text='02 · 暗箱如何交钥').first.click(timeout=90000);frame.wait_for_function("()=>ep07.track38.state()?.custodyPhase==='align'||ep07.track38.state()?.id===81",timeout=90000)
  frame.evaluate("()=>{let a=ep07.track38;if(a.state().playing)a.toggle();}");frame.wait_for_function("()=>!ep07.track38.state()?.guideHold||ep07.track38.state()?.guideHold.phase==='shown'",timeout=90000)
  # Explicit lookup of one terminal frame; not claim continuous playback.
  assert frame.evaluate("()=>{const a=ep07.track38;a.seek(5.975);a.toggle();return a.state().guideManual===true;}")
  frame.wait_for_function("()=>ep07.track38.state()?.guideHold?.phase==='shown'&&ep07.keyCustodyStatus()?.phase==='received'",timeout=120000)
  frame.wait_for_function("()=>{const q=window.EP07V45CoastPhotos;return q?.lime?.loaded?.length===2&&q?.setts?.loaded?.length===2}",timeout=90000)
  print('TEXTURES',frame.evaluate("()=>Object.fromEntries(Object.entries(window.EP07V45CoastPhotos).map(([k,v])=>[k,{loaded:v.loaded,errors:v.errors,dimensions:[v.color.image.width,v.color.image.height]}]))"),'delayed',delayed,flush=True)
  capture('receiver-terminal-real-canvas');print('FINAL',frame.evaluate("()=>({state:ep07.track38.state(),key:ep07.keyCustodyStatus()?.keyUUID,phase:ep07.keyCustodyStatus()?.phase,owner:ep07.keyCustodyStatus()?.nativeOwner})"),flush=True);assert len(page.frames)==2
  print('ERRORS',errors,flush=True);assert not errors
 finally:b.close();srv.shutdown()
