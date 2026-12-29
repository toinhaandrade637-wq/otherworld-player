from pathlib import Path
from functools import partial
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from threading import Thread
from playwright.sync_api import sync_playwright
import time,base64,os,json
root=Path(__file__).resolve().parents[1];out=Path(os.environ.get('EP07_QA_OUT','/tmp/v47-s1-real'));out.mkdir(exist_ok=True,parents=True)
class Quiet(SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
srv=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(root)));Thread(target=srv.serve_forever,daemon=True).start()
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ['CHROMIUM_BIN'],headless=True,args=['--no-sandbox','--enable-webgl','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
 try:
  page=b.new_page(viewport={'width':840,'height':540},device_scale_factor=1);errors=[];page.on('pageerror',lambda e:errors.append(str(e)));page.on('console',lambda m:errors.append(m.text[:500]) if m.type=='error' or 'GL_INVALID' in m.text else None)
  t=time.monotonic();page.goto('http://127.0.0.1:'+str(srv.server_address[1])+'/#ep07',wait_until='domcontentloaded',timeout=120000);page.wait_for_function('()=>window.OWStudio?.getState?.().ready===true',timeout=180000);page.locator('#stage-poster').wait_for(state='hidden',timeout=90000);f=page.frames[1];print('READY',time.monotonic()-t,flush=True)
  def choose(search,title):
   page.locator('[data-tool="route"]').click(timeout=90000);page.locator('#pathList input').fill(search,timeout=90000);page.locator('#pathList button').filter(has_text=title).first.click(timeout=90000)
  def cap(name):
   v=f.evaluate("()=>{const gl=ep07.renderer.getContext(),before=gl.getError(),p=ep07.capture(false);return {p,before,after:gl.getError(),tape:ep07.s1EvidenceStatus(),track:ep07.track38.state(),photo:ep07.photoState}}")
   (out/f'{name}.png').write_bytes(base64.b64decode(v.pop('p').split(',',1)[1]));print(name,json.dumps(v,ensure_ascii=False),flush=True);assert v['before']==v['after']==0
  choose('阿野','阿野 · 过桥与撤回')
  # First matching search row is the first berth, never jump to contact.
  first=f.evaluate("ep07.track38.list().find(x=>x.station===1&&x.visit===1&&x.shot==='receive').id")
  f.wait_for_function("i=>ep07.track38.state()?.id===i",arg=first,timeout=90000)
  f.wait_for_function("()=>ep07.s1EvidenceStatus()?.firstReady===true",timeout=240000)
  f.evaluate("()=>{if(ep07.track38.state()?.playing)ep07.track38.toggle()}")
  cap('first-recorded')
  page.locator('#pathEnd').click(timeout=90000)
  choose('重听第一响','重听第一响')
  f.wait_for_function("()=>ep07.track38.state()?.s1Evidence47?.firstReady===true",timeout=90000)
  cap('first-replay')
  page.locator('#pathEnd').click(timeout=90000)
  choose('一岛 · 回泊','阿野 · 过桥与撤回')
  f.wait_for_function("()=>ep07.track38.state()?.id===17",timeout=90000)
  f.wait_for_function("()=>ep07.s1EvidenceStatus()?.returnReady===true",timeout=300000)
  f.evaluate("()=>{if(ep07.track38.state()?.playing)ep07.track38.toggle()}")
  cap('return-recorded')
  print('ERRORS',errors,flush=True);assert not errors
 finally:b.close();srv.shutdown()
