import json,time,sys,os,threading,functools,hashlib
from pathlib import Path as P
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from playwright.sync_api import sync_playwright
folder=P(__file__).resolve().parent
web=folder.parents[1]
out=P(sys.argv[1]);out.mkdir(parents=True,exist_ok=True)
class Serve(SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
server=ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Serve,directory=str(web)))
threading.Thread(target=server.serve_forever,daemon=True).start()
host=f'http://127.0.0.1:{server.server_port}'
info={'entry':hashlib.sha256((web/'characters/archive.html').read_bytes()).hexdigest(),'steps':[],'errors':[]}
with sync_playwright() as pw:
 br=pw.chromium.launch(executable_path=os.getenv('CHROMIUM'),args=['--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
 t=br.new_page(viewport={'width':1920,'height':1080},accept_downloads=True)
 t.set_default_timeout(100000);e=t.evaluate
 def error(x):
  info['errors'].append(str(x)[:230]);print(str(x)[:230])
 t.on('pageerror',error)
 t.on('console',lambda msg:error(msg.text) if msg.type=='error' else None)
 def shot(n):
  t.wait_for_timeout(150)
  t.screenshot(path=out/(n+'.png'));d=e('__WORLD__.diagnostics()');print(n,d['id'],d['mode'],d.get('pixels'),d.get('elapsed'));info['steps'].append([n,d])
  (out/'shots.json').write_text(json.dumps(info,ensure_ascii=False,indent=1))
 t.goto(host+'/characters/archive.html')
 t.wait_for_function('platePhoto.dataset.tag==="p00face"')
 assert not t.locator('[data-tab=voice]').is_visible()
 shot('photo')
 t.click('#sweep');shot('white')
 t.click('#sweep');shot('black')
 t.click('#sweep');shot('check')
 t.click('#sweep')
 t.locator('#f-index button').nth(6).click()
 t.wait_for_function('platePhoto.dataset.tag==="p06face"');shot('frames')
 t.locator('#f-index button').nth(0).click()
 t.click('#toRig')
 t.wait_for_function("window.syncRig&&document.querySelector('#view').dataset.frame&&!document.getElementById('folio').inert")
 shot('webgl')
 t.locator('#negative').hover();t.mouse.down();t.wait_for_selector('.align #continuity');shot('reference')
 t.mouse.up();assert not t.locator('#continuity').is_visible()
 def check(s,n):
  frame=e('__WORLD__.diagnostics().frames')
  t.locator(s).first.click()
  t.wait_for_function('(f)=>__WORLD__.diagnostics().frames>f',arg=frame)
  shot(n)
 for a in [-90,-45,45,90,0]:check('[data-yaw="'+str(a)+'"]','face'+str(a))
 check('#illum','warm');check('#illum','cool')
 check('[data-tab=body]','body')
 check('#cameras button:nth-child(2)','half')
 check('#cameras button:nth-child(5)','triptych')
 t.click('#showPhotos');t.wait_for_selector('#platePhoto');shot('resume')
 t.set_viewport_size({'width':390,'height':844});shot('mobile')
 assert not info['errors']
 br.close()
server.shutdown()
