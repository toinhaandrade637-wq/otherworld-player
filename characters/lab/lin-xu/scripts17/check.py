import sys,os,functools,hashlib,json,threading,time
from pathlib import Path
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from playwright.sync_api import sync_playwright
class Handler(SimpleHTTPRequestHandler):
 def log_message(self,*a): pass
server=ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Handler,directory='native17'))
threading.Thread(target=server.serve_forever,daemon=True).start()
r=sys.argv[1];dest=Path('/tmp/lin18-'+r);dest.mkdir(exist_ok=True)
pre=r.startswith('p')
with sync_playwright() as pw:
 br=pw.chromium.launch(executable_path=os.getenv('CHROMIUM'),args=['--disable-gpu-watchdog','--enable-unsafe-webgpu','--enable-unsafe-swiftshader','--use-angle=swiftshader','--enable-features=Vulkan','--disable-vulkan-surface'])
 w,h=(270,360) if pre else (600,800)
 page=br.new_page(viewport=dict(width=w,height=h),device_scale_factor=1)
 page.set_default_timeout(180000)
 errors=[]
 def log(m):
  if m.type=='error':errors.append(m.text[:1600])
  print(m.type,m.text[:1600],flush=True)
 page.on('console',log)
 page.on('pageerror',lambda e:(errors.append(str(e)),print(str(e),flush=True)))
 page.add_init_script('window.manualReview=true;')
 page.add_init_script("window.checking=true")
 page.goto(f'http://127.0.0.1:{server.server_port}/')
 page.add_style_tag(content="#stage,canvas{width:100vw!important;height:100vh!important;max-height:none!important;top:0!important;transform:none!important}body>:not(#stage){visibility:hidden!important}")
 page.wait_for_function("window.lin||document.querySelector('[role=alert]').textContent")
 if not page.evaluate('!!window.lin'):raise RuntimeError(page.locator('[role=alert]').inner_text())
 print('ready',time.time(),flush=True)
 page.add_style_tag(content='body>:not(#stage):not(canvas){visibility:hidden!important}')
 shots=[]
 for label,yaw,pitch in [('front',0,-.110),('profile',-1.53,-.16),('rear',3.03,-.09)]:
  if len(sys.argv)>2 and label not in sys.argv[2:]:continue
  meta=page.evaluate('([y,p,z])=>window.lin.shot(y,p,z)',[yaw,pitch,.194 if r=='2' else 1.04])
  if not pre:
   data=page.locator('canvas').screenshot(path=dest/(label+'.png'),timeout=120000)
   assert len(data)>20000
   meta['sha256']=hashlib.sha256(data).hexdigest()
  shots.append(dict(label=label,**meta)); print(meta,flush=True)
 if not pre: assert len({m['sha256'] for m in shots})==len(shots)
 assert not errors,errors
 (dest/'shots.json').write_text(json.dumps(shots,indent=2))
 br.close()
server.shutdown()
