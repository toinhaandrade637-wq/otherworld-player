#!/usr/bin/env python3
from pathlib import Path
from functools import partial
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from threading import Thread
from playwright.sync_api import sync_playwright
import os,time,json
root=Path(__file__).resolve().parents[1]
srv=ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=str(root)))
Thread(target=srv.serve_forever,daemon=True).start()
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.getenv('CHROMIUM_BIN','/tmp/chromium'),headless=True,args=['--no-sandbox','--enable-webgl','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
 try:
  page=b.new_page(viewport={'width':1280,'height':800});errors=[];page.on('pageerror',lambda e:errors.append(str(e)));start=time.monotonic()
  page.goto('http://127.0.0.1:'+str(srv.server_address[1])+'/#ep07',wait_until='domcontentloaded',timeout=120000)
  page.wait_for_function('()=>window.OWStudio?.getState?.().ready===true',timeout=180000);frame=page.frames[1]
  print('READY',time.monotonic()-start,flush=True)
  paths=frame.evaluate('ep07.track38.list()');page.locator('[data-tool="route"]').click(timeout=90000)
  page.locator("#pathList input").wait_for(state="visible",timeout=90000)
  items=page.locator('#pathList [data-path-id]');ids=items.evaluate_all('xs=>xs.map(x=>Number(x.dataset.pathId))');assert sorted(ids)==sorted(x['id'] for x in paths) and len(ids)==len(set(ids)),(len(paths),len(ids))
  first=items.evaluate_all('xs=>xs.slice(0,4).map(x=>({id:Number(x.dataset.pathId),label:x.firstChild.nodeValue}))');order=[next(x for x in paths if x['id']==a['id']) for a in first];assert order[0]['shot']=='opening' and order[1]['shot']=='keycustody' and order[2]['voyageKind']=='complete' and order[3]['voyageKind']=='white',order
  assert page.locator('#pathList details[open]').count()==0
  out=Path(os.environ.get('EP07_QA_OUT','/tmp/v45-route-qa'));out.mkdir(exist_ok=True,parents=True);page.screenshot(path=str(out/'route-overview.png'),timeout=90000)
  page.locator('#pathList input').fill('周之之的原钥',timeout=90000);button=page.locator('#pathList button').filter(has_text='周之之的原钥交给程希').first;assert button.is_visible();button.click(timeout=90000)
  frame.wait_for_function('id=>ep07.track38.state()?.id===id',arg=order[1]['id'],timeout=90000);assert frame.evaluate('ep07.track38.state().id')==order[1]['id'];assert len(page.frames)==2
  print('PASS unique complete routes',len(ids),first,'same iframe',len(page.frames),'errors',errors,flush=True);assert not errors
 finally:b.close();srv.shutdown()
