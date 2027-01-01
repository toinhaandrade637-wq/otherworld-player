from pathlib import Path as P
import json,threading,functools,os
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from playwright.sync_api import sync_playwright
folder=P(__file__).resolve().parent
web=folder.parents[1]
class Serve(SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
server=ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Serve,directory=str(web)))
threading.Thread(target=server.serve_forever,daemon=True).start()
host=f'http://127.0.0.1:{server.server_port}'
with sync_playwright() as pw:
 browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM'))
 for width,height in [(1440,900),(1024,768),(390,844),(360,740)]:
  t=browser.new_page(viewport={'width':width,'height':height})
  errors=[]
  t.on('pageerror',lambda m:errors.append(str(m)))
  t.goto(host+'/')
  assert t.locator('h1').first.inner_text()=='万界骰庭'
  for selector in ('#world-tabs','#quicklinks','#catalog section:first-child'):
   order=t.locator(selector+' a').evaluate_all("links=>links.map(a=>a.dataset.scene||a.getAttribute('href'))")
   assert order.index('characters/')==max(i for i,key in enumerate(order) if key.startswith('ep'))+1, order
  t.locator('a.quick[href="characters/"]').click()
  t.wait_for_function('platePhoto.dataset.tag==="p00face"')
  assert t.locator('#switchLook option:enabled').count()==3
  assert t.locator('#switchLook option:disabled').count()==6
  t.evaluate("""()=>{
   const people=document.querySelectorAll('#f-index button')
   for(let i=0;i<24;i++)people[i%8].click()
   people[5].click()
  }""")
  t.select_option('#switchLook','1')
  t.wait_for_function('platePhoto.dataset.tag==="p15face"')
  assert t.locator('#f-name').inner_text()=='纪衡' and t.locator('#switchLook option:checked').inner_text()=='巨人住宅'
  assert t.evaluate("document.body.scrollWidth<=innerWidth")
  t.reload()
  t.wait_for_function('platePhoto.dataset.tag==="p15face"')
  t.locator('#f-index button').nth(4).click()
  t.wait_for_function('platePhoto.dataset.tag==="p14face"')
  t.locator('#wordmark').click()
  t.wait_for_url('**/#overview')
  assert not errors, errors
  print(width,height,'ok')
  t.close()
 browser.close()
server.shutdown()
