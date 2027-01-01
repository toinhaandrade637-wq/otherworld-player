from pathlib import Path as P
import os,sys,threading,json,time,functools,hashlib
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from playwright.sync_api import sync_playwright
home=P(__file__).resolve().parent
root=home.parents[1];dest=P(sys.argv[1]);dest.mkdir(exist_ok=True)
class Serve(SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
server=ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Serve,directory=str(root)))
threading.Thread(target=server.serve_forever,daemon=True).start()
ids='01234567';angles=['90','-90','0']
errors=[]
with sync_playwright() as pt:
 browser=pt.chromium.launch(executable_path=os.getenv('CHROMIUM'),args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
 page=browser.new_page(viewport={'width':1920,'height':1080})
 page.set_default_timeout(85000);e=page.evaluate
 def error(v):errors.append(str(v)[:300]);print('error',errors[-1])
 page.on('console',lambda m:error(m.text) if m.type=='error' else None)
 page.on('pageerror',error)
 page.goto(f'http://127.0.0.1:{server.server_port}/characters/archive.html?mode=3d&ep=0&cast={ids[0]}&yaw=90')
 page.wait_for_function("window.syncRig&&document.querySelector('#view').dataset.frame&&!document.getElementById('folio').inert")
 info=dict(shots=[],errors=errors,files={q.name:hashlib.sha256(q.read_bytes()).hexdigest() for q in (root/'characters/r8').glob('*.js')})
 # Deep link and live outfit changes should keep the same pose and camera.
 for k in [0,1,2,0]:
  e("i=>{let b=document.getElementById('switchLook');b.value=String(i);if(__WORLD__.diagnostics().ep!==i)b.dispatchEvent(new Event('change'))}",k)
  d=e('__WORLD__.diagnostics()')
  assert d['ep']==k and d['id']==0 and d['yawDeg']==90 and d['screen']==2, d
  page.screenshot(path=dest/f'change{k}.png',clip={'x':497,'y':65,'width':736,'height':801})
  info.setdefault('sameCamera',[]).append(d)
 for ix,s in enumerate(ids):
  i=int(s)
  if ix:
   e("i=>document.querySelectorAll('#f-index button')[i].click()",i)
   page.wait_for_function('i=>__WORLD__.diagnostics().id===i',arg=i)
  for v in angles:
   angle=float(v)
   f=e('''a=>{let n=__WORLD__.diagnostics().frames;window.aimRig(a);return n}''',angle)
   page.wait_for_function('([i,n])=>{const d=__WORLD__.diagnostics();return d.id===i&&d.frames>n&&d.screen===2}',arg=[i,f])
   page.screenshot(path=dest/f'{i}_{v}.png',clip={'x':497,'y':65,'width':736,'height':801})
   d=e('''()=>({...__WORLD__.diagnostics(),gl:document.getElementById('view').getContext('webgl2').getError()})''')
   print(s,v,d['id'],d['draws'],d['gl'],d['pixels'],flush=True)
   info['shots'].append([s,v,d]);(dest/'shots.json').write_text(json.dumps(info,ensure_ascii=False))
   assert d['id']==i and d['pixels']==[1920,1080] and abs(d['yawDeg']-angle)<.5 and d['gl']==0 and not errors
 browser.close()
server.shutdown()
