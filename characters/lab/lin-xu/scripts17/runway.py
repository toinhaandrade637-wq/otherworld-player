import sys,os,functools,hashlib,json,threading,time
from pathlib import Path
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from playwright.sync_api import sync_playwright
class Handler(SimpleHTTPRequestHandler):
 def log_message(self,*a): pass
server=ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Handler,directory='native17'))
threading.Thread(target=server.serve_forever,daemon=True).start()
r=sys.argv[1];dest=Path('/tmp/lin19-'+r);dest.mkdir(exist_ok=True)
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
 views=[('front',0,-.122,.204),('shirt',-.29,-.142,.379),('profile',-1.53,-.16,.204)]
 if r=='2': views=[('front',0,-.122,.204),('shirt',-.29,-.142,.379),('rear',3.03,-.09,.204)]
 if r=='3': views=[('front',0,-.122,.199),('profile',-1.53,-.16,1.05),('threequarter',.66,-.185,2.12)]
 if r.startswith('eye'):
  views=[('threequarter',.66,-.185,2.32),('profile',-1.53,-.16,1.13),('front',0,-.11,1.17)]
  page.evaluate('window.lin.play(true)')
 if r=='eye2':views=[('threequarter',.69,-.16,2.15),('profile',-1.53,-.16,1.05),('front',0,-.11,1.04)]
 for label,yaw,pitch,crop in views:
  if len(sys.argv)>2 and label not in sys.argv[2:]:continue
  if label=='threequarter' and r=='3':page.evaluate('window.lin.play(true)')
  if label=="profile" and r.startswith("eye"):page.evaluate("window.lin.play(false)")
  meta=page.evaluate('([y,p,z])=>window.lin.shot(y,p,z)',[yaw,pitch,crop])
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
