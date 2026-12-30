from pathlib import Path as P
import os,json,threading,functools
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from playwright.sync_api import sync_playwright
home=P(__file__).resolve().parent
class Serve(SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
server=ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Serve,directory=str(home.parents[1])))
threading.Thread(target=server.serve_forever,daemon=True).start()
with sync_playwright() as api:
 b=api.chromium.launch(executable_path=os.getenv('CHROMIUM'),args=['--no-sandbox','--disable-dev-shm-usage'])
 p=b.new_page();errors=[]
 p.on('console',lambda m:errors.append(m.text[:150]) if m.type=='error' else None)
 p.on('console',lambda m:print(m.text,flush=True) if m.type=='log' else None)
 p.on('pageerror',lambda m:errors.append(str(m)[:180]))
 p.goto(f'http://127.0.0.1:{server.server_port}/characters/r8/LICENSE.txt')
 print(p.evaluate("""async()=>{const mod=await import('./checkSkin.js');return [mod.checkSkin(),mod.checkSkin(4,1,'walk',true)]}"""),flush=True)
 report=p.evaluate("""async()=>{const mod=await import('../tests/mechanics.mjs');return mod.verify()}""")
 assert len(report)==20
 print('errors' ,errors)
 assert not errors
 b.close()
server.shutdown()
