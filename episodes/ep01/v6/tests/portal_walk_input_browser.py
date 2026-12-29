"""Actual visible original production portal buttons + keyboard and mouse.
No direct walk API invocation. Capture user-facing UI and raw WebGL.
"""
from playwright.sync_api import sync_playwright
from pathlib import Path
from PIL import Image
from io import BytesIO
import os, json, base64, time
ROOT=os.environ.get('EP01_ROOT','http://127.0.0.1:8799')
OUT=Path(os.getenv('EP01_WALK_UI_OUT','/tmp/ep01qa-walk-ui'));OUT.mkdir(parents=True,exist_ok=True)
with sync_playwright() as p:
  opts={'headless':True,'args':['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swshader']}
  if os.getenv('CHROMIUM'):opts['executable_path']=os.environ['CHROMIUM']
  b=p.chromium.launch(**opts);page=b.new_page(viewport={'width':1024,'height':576});errs=[];page.on('pageerror',lambda e:errs.append(str(e)))
  page.goto(ROOT+'/#ep01');page.wait_for_function("()=>[...document.querySelectorAll('iframe')].some(f=>{try{return f.contentWindow.EP01?.ready}catch{return false}})",timeout=180000)
  f=next(x for x in page.frames if '/episodes/ep01/v6/index.html' in x.url)
  cat=f.evaluate("()=>{const r=EP01.world.hooks.catRig,g=r.group;g.updateWorldMatrix(true,true);const b=new THREE.Box3().setFromObject(g,true),nodes=[];g.traverse(o=>{if(o.isMesh)nodes.push({name:o.name,mat:(Array.isArray(o.material)?o.material:[o.material]).map(m=>({name:m.name,map:!!m.map,normalMap:!!m.normalMap,roughness:m.roughness,color:m.color?.getHexString()}))})});return{scale:r.scale,box:{min:b.min.toArray(),max:b.max.toArray()},size:b.getSize(new THREE.Vector3()).toArray(),meshes:nodes}}")
  (OUT/'cat-white-mesh.json').write_text(json.dumps(cat,ensure_ascii=False,indent=2))
  print('cat bbox',json.dumps(cat,ensure_ascii=False),flush=True)
  # Same-scene real camera framing proposals, no authored state/model change.
  for name,pos,target,fov in [('A',[-.8,1.42,3.30],[0,.95,-1.5],80),('B',[-1.3,1.42,3.75],[0,.85,-1.5],78),('C',[-.3,1.58,3.15],[0,.9,-1.6],80)]:
    snap=f.evaluate("([pos,target,fov])=>{const A=EP01,c=A.camera;c.position.set(...pos);c.lookAt(...target);c.fov=fov;c.updateProjectionMatrix();return A.capture()}",[pos,target,fov])
    Image.open(BytesIO(base64.b64decode(snap.split(',',1)[1]))).convert('RGB').save(OUT/('candidate_'+name+'.webp'),quality=92)
    print('candidate',name,flush=True)
  walk=page.locator('#portal-walk');walk.wait_for(state='visible',timeout=30000)
  # Choose room entrance by the actual route panel's real user button.
  page.get_by_role('button',name='路线',exact=True).click()
  room=page.get_by_role('button',name='房间总览',exact=True);room.wait_for(state='visible');room.click()
  f.wait_for_function("()=>EP01.getStudioState().activeCamera==='hero'")
  page.locator('#panel-close').click()
  before=f.evaluate('()=>({camera:EP01.camera.position.toArray(),clock:EP01.getState().clock})')
  page.screenshot(path=str(OUT/'01_footer_walk_visible.jpg'),type='jpeg',quality=88)
  walk.click();f.wait_for_function('()=>EP01.walkView.state().active===true')
  walk.wait_for(state='visible');assert '退出' in walk.inner_text(),walk.inner_text()
  entered=f.evaluate('()=>EP01.walkView.state()')
  page.screenshot(path=str(OUT/'02_walk_entered.jpg'),type='jpeg',quality=88)
  canvas=f.locator('#view canvas');canvas.focus()
  def move(key):
    initial=f.evaluate('()=>EP01.walkView.state()');page.keyboard.down(key)
    try:
      f.wait_for_function("(p)=>{const q=EP01.walkView.state().p;return Math.hypot(q[0]-p[0],q[1]-p[1])>.04}",arg=initial['p'],timeout=20000)
    finally:page.keyboard.up(key)
    final=f.evaluate('()=>EP01.walkView.state()')
    time.sleep(.25)
    after=f.evaluate('()=>EP01.walkView.state()')
    assert final['p']==after['p'],('keyup did not stop',key,final,after)
    return {'key':key,'start':initial,'end':final}
  motion=[move('w'),move('a')]
  box=canvas.bounding_box();x=box['x']+box['width']*.49;y=box['y']+box['height']*.40
  rotation0=f.evaluate('()=>EP01.walkView.state()')
  page.mouse.move(x,y);page.mouse.down();page.mouse.move(x+83,y+27,steps=3);page.mouse.up()
  rotation1=f.evaluate('()=>EP01.walkView.state()')
  assert abs(rotation1['yaw']-rotation0['yaw'])>.20 and abs(rotation1['pitch']-rotation0['pitch'])>.06,(rotation0,rotation1)
  motion.extend([move('d'),move('s')])
  page.screenshot(path=str(OUT/'03_walk_after_drag_WASD.jpg'),type='jpeg',quality=88)
  data=f.evaluate('()=>EP01.capture()');Image.open(BytesIO(base64.b64decode(data.split(',',1)[1]))).convert('RGB').save(OUT/'04_walk_view.webp',quality=92)
  # Exit via same visible footer toggle.
  walk.click();f.wait_for_function('()=>!EP01.walkView.state().active');assert '退出' not in walk.inner_text()
  after=f.evaluate('()=>({camera:EP01.camera.position.toArray(),clock:EP01.getState().clock,active:EP01.getStudioState().activeCamera})')
  assert after['clock']==before['clock'] and after['active']=='hero',(before,after)
  page.screenshot(path=str(OUT/'05_footer_walk_stopped.jpg'),type='jpeg',quality=88)
  # Independent visible route panel start and stop controls.
  page.get_by_role('button',name='路线',exact=True).click()
  starter=page.get_by_role('button',name='进入房间步行（人高）',exact=True);starter.wait_for(state='visible')
  page.screenshot(path=str(OUT/'06_route_walk_button.jpg'),type='jpeg',quality=88)
  starter.click();f.wait_for_function('()=>EP01.walkView.state().active')
  stopper=page.get_by_role('button',name='退出步行 / 返回机位',exact=True)
  if not stopper.is_visible():page.get_by_role('button',name='路线',exact=True).click()
  stopper.click();f.wait_for_function('()=>!EP01.walkView.state().active')
  assert not errs,errs
  result={'scope':'actual portal visible footer toggle and route panel; real user keyboard and mouse input','before':before,'entered':entered,'motions':motion,'drag':{'before':rotation0,'after':rotation1},'exit':after,'routeButtonEntryExit':True,'errors':errs}
  (OUT/'walk-ui-proof.json').write_text(json.dumps(result,ensure_ascii=False,indent=2))
  print(json.dumps(result,ensure_ascii=False,indent=2),flush=True)
  b.close()
