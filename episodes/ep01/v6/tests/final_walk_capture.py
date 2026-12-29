"""Actual root portal current hero and primary walk button visual evidence."""
from pathlib import Path
from playwright.sync_api import sync_playwright
from PIL import Image
from io import BytesIO
import os,base64,json,time
ROOT=os.environ.get('EP01_ROOT','http://127.0.0.1:8788')
OUT=Path(os.environ.get('CAPTURE_DIR','/tmp/ep01-final-hero'));OUT.mkdir(exist_ok=True,parents=True)
with sync_playwright() as p:
 opts={'headless':True,'args':['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']}
 if os.environ.get('CHROMIUM'):opts['executable_path']=os.environ['CHROMIUM']
 b=p.chromium.launch(**opts);page=b.new_page(viewport={'width':1280,'height':720});errs=[];page.on('pageerror',lambda e:errs.append(str(e)))
 page.goto(ROOT+'/#ep01');page.wait_for_function("()=>[...document.querySelectorAll('iframe')].some(f=>{try{return f.contentWindow.EP01?.ready}catch{return false}})",timeout=180000)
 f=next(fr for fr in page.frames if '/episodes/ep01/v6/index.html' in fr.url)
 page.get_by_role('button',name='路线',exact=True).click()
 page.get_by_role('button',name='房间总览',exact=True).click()
 f.wait_for_function("()=>EP01.getStudioState().activeCamera==='hero'")
 page.locator('#panel-close').click()
 img=f.evaluate("""()=>{const a=EP01,r=a.renderer,c=a.camera;r.setPixelRatio(1);r.setSize(1280,720,false);c.aspect=1280/720;c.updateProjectionMatrix();return a.capture()}""")
 im=Image.open(BytesIO(base64.b64decode(img.split(',',1)[1]))).convert('RGB');im.save(OUT/'whole.webp',quality=94,method=5);im.resize((320,180),Image.Resampling.LANCZOS).save(OUT/'whole-thumb.webp',quality=90)
 hero=f.evaluate("()=>({pos:EP01.camera.position.toArray(),near:EP01.camera.near,fov:EP01.camera.fov})")
 page.locator('#portal-walk').wait_for(state='visible');page.screenshot(path=str(OUT/'walk-visible.jpg'),quality=92)
 page.locator('#portal-walk').click();f.wait_for_function("()=>EP01.walkView.state().active");
 before=f.evaluate("()=>EP01.walkView.state()")
 page.keyboard.down('w');page.wait_for_timeout(1300);page.keyboard.up('w')
 after=f.evaluate("()=>EP01.walkView.state()");box=f.locator('canvas').bounding_box();x=box['x']+box['width']*.6;y=box['y']+box['height']*.48
 page.mouse.move(x,y);page.mouse.down();page.mouse.move(x+70,y+10,steps=8);page.mouse.up()
 looked=f.evaluate("()=>EP01.walkView.state()")
 page.wait_for_timeout(400);page.screenshot(path=str(OUT/'walk-active.jpg'),quality=92)
 page.locator('#portal-walk').click();f.wait_for_function("()=>!EP01.walkView.state().active")
 assert ((before['p'][0]-after['p'][0])**2+(before['p'][1]-after['p'][1])**2)**.5>.015,'actual keyboard did not move'
 assert abs(looked['yaw']-after['yaw'])>.05,'actual mouse did not turn'
 assert not errs,errs
 print(json.dumps({'hero':hero,'before':before,'afterW':after,'looked':looked,'buttonVerified':True,'pageErrors':errs},ensure_ascii=False,indent=2));b.close()
