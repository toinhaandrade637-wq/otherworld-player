from pathlib import Path
from functools import partial
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from threading import Thread
from playwright.sync_api import sync_playwright
from PIL import Image
import time,base64,json,sys,os,traceback
import argparse
parser=argparse.ArgumentParser(description='Same-camera genuine unified studio captures; compare V44 and V45 separately')
parser.add_argument('--root',type=Path,required=True);parser.add_argument('--tag',choices=['before','after'],default='after');parser.add_argument('--out',type=Path,required=True);parser.add_argument('--browser',required=True)
a=parser.parse_args();ROOTS=[(a.tag,a.root)];out=a.out;out.mkdir(parents=True,exist_ok=True)
def snapshot(frame,tag):
 r=frame.evaluate("""()=>{const start=performance.now(),png=ep07.capture(false); const c=ep07.cam;
 return {png,ms:performance.now()-start,cam:c.position.toArray(),rot:c.quaternion.toArray(),up:c.up.toArray(),fov:c.fov,aspect:c.aspect,state:ep07.getState(),triangles:ep07.renderer.info.render.triangles,draws:ep07.renderer.info.render.calls,gl:ep07.renderer.getContext().getError(),photos:window.EP07V45CoastPhotos?Object.fromEntries(Object.entries(window.EP07V45CoastPhotos).map(([k,t])=>[k,{loaded:t.loaded,errors:t.errors}])):null};}""")
 f=out/(tag+'.png');f.write_bytes(base64.b64decode(r.pop('png').split(',',1)[1]));Image.open(f).save(f.with_suffix('.webp'),quality=90);f.unlink()
 r['state']={k:r['state'].get(k) for k in ['station','elapsed','docked']}
 print('CAP',tag, json.dumps(r,ensure_ascii=False),flush=True)
 return r
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=a.browser,headless=True,args=['--no-sandbox','--enable-webgl','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
 for name,root in ROOTS:
  server=ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=str(root)));Thread(target=server.serve_forever,daemon=True).start()
  url='http://127.0.0.1:'+str(server.server_address[1])+'/#ep07'
  page=b.new_page(viewport={'width':1120,'height':720},device_scale_factor=1)
  errors=[];page.on('pageerror',lambda e:(errors.append(str(e)),print('PAGE_ERROR',e,flush=True)));page.on('console',lambda m:(errors.append(m.text[:1600]),print('CONSOLE_ERROR',m.text[:1600],flush=True)) if m.type=='error' else None)
  try:
   t=time.monotonic();page.goto(url,wait_until='domcontentloaded',timeout=120000);page.wait_for_function('()=>window.OWStudio?.getState?.().ready===true',timeout=180000);frame=page.frames[1];print('READY',name,time.monotonic()-t,frame.evaluate('ep07.getBootStatus()'),flush=True)
   # Existing genuine child controls; no private implementation of the scene or substitute canvas.
   frame.evaluate("""()=>{ep07.pauseRender=true;document.querySelector('[data-station="2"]').click();}""")
   if name=='after': frame.wait_for_function("()=>Object.values(window.EP07V45CoastPhotos||{}).length===2 && Object.values(window.EP07V45CoastPhotos).every(q=>q.ready.value===1&&q.reliefReady.value===1)",timeout=90000)
   # existing dock camera, same date/time and the actual normal walk entry
   frame.evaluate("ep07.setCamera('dock',true)")
   print('WALK_RESULT',frame.evaluate('ep07.openWalkAtCamera()'),flush=True)
   print('WALK_STATE',frame.evaluate('ep07.islandWalkState()'),flush=True)
   snapshot(frame,name+'-S2-walk')
   # Real free walk camera from same footpoint. More detailed shot on standing center path:
   frame.evaluate("""()=>{ep07.closeWalk();const g=ep07.st[1].A.group,v=(x,y,z)=>g.localToWorld(new THREE.Vector3(x,y,z));
   const c=ep07.cam;c.position.copy(v(-2.1,1.83,38.1));c.lookAt(v(1,2.25,42));c.up.set(0,1,0);c.updateProjectionMatrix();c.updateMatrixWorld(true);}""")
   snapshot(frame,name+'-S2-close')
   # Actual mirrored gravity face likewise.
   frame.evaluate("""()=>{const btn=document.querySelector('[data-mode="lower"]');if(btn)btn.click();}""")
   # Force per actual lower group coordinates only for same-size diagnostic shot,
   # not a path proof: camera uses physical whole inverted scene.
   frame.evaluate("""()=>{const g=ep07.st[1].B.group,v=(x,y,z)=>g.localToWorld(new THREE.Vector3(x,y,z));const c=ep07.cam;c.position.copy(v(0,1.66,26));c.up.set(0,-1,0);c.lookAt(v(0,1.66,42));c.updateProjectionMatrix();c.updateMatrixWorld(true);}""")
   snapshot(frame,name+'-S2-lower')
   frame.evaluate("ep07.setCamera('dock',true)");snapshot(frame,name+'-S2-dock')
   print('ERRORS',name,errors,flush=True)
   (out/(name+'-errors.txt')).write_text('\n'.join(errors))
  except Exception as e: print('FAIL',name,str(e),errors,flush=True);traceback.print_exc();raise
  finally:page.close();server.shutdown()
 b.close()
