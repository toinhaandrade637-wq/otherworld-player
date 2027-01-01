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
 t.goto(host+'/characters/archive.html?mode=3d')
 t.wait_for_function("window.syncRig&&document.querySelector('#view').dataset.frame&&!document.getElementById('folio').inert")
 shot('studio')
 def overlay():
  t.click('#outlineCheck')
  t.wait_for_selector('#outlinePanel[open]')
  t.wait_for_timeout(280)
  assert e('''()=>[...document.querySelectorAll('#outlinePanel aside, #outlinePanel')].every(n=>n.scrollWidth<=n.clientWidth+1)''')
  assert e('''()=>document.querySelector('#fitTrace').getTotalLength()>1300&&document.querySelector('#fitReference').getAttribute('href').startsWith('data:image/webp;base64,')''')
 overlay();shot('fitted')
 for i in [1,2,3]:
  t.click('#fitStage button:nth-child('+str(i)+')');shot('pass'+str(i))
 t.click('#fitDirection button:nth-child(2)');shot('profile')
 t.keyboard.press('Escape')
 assert not t.is_visible('#outlinePanel')
 for k in ['clay','wire','real']:
  frame=e('__WORLD__.diagnostics().frames')
  t.click('#inspection button[value="'+k+'"]')
  t.wait_for_function('([n,k])=>{const d=__WORLD__.diagnostics();return d.surface===k&&d.frames>n}',arg=[frame,k])
  shot(k)
  assert e("document.querySelector('#view').getContext('webgl2').getError()") == 0
 t.locator('#f-index button').nth(5).click()
 t.select_option('#switchLook','1')
 t.wait_for_function("()=>__WORLD__.diagnostics().ep===1")
 t.set_viewport_size({'width':390,'height':844})
 overlay();assert t.inner_text('#fitTitle')=='纪衡'
 shot('mobile')
 t.click('#fitDirection button:first-child');shot('mobileFront')
 t.click('#closeTrace')
 t.click('#showPhotos')
 assert t.locator('#platePhoto').is_visible() and not t.is_visible('#inspection')
 assert not info['errors']
 br.close()
server.shutdown()
