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
  b=p.chromium.launch(**opts);page=b.new_page(viewport={'width':900,'height':506});errs=[];page.on('pageerror',lambda e:errs.append(str(e)));page.on('console',lambda m:errs.append(m.text) if m.type=='error' and ('shader' in m.text.lower() or 'webglprogram' in m.text.lower()) else None)
  page.goto(ROOT+'/#ep01');page.wait_for_function("()=>[...document.querySelectorAll('iframe')].some(f=>{try{return f.contentWindow.EP01?.ready}catch{return false}})",timeout=180000)
  f=next(x for x in page.frames if '/episodes/ep01/v6/index.html' in x.url)
  cat=f.evaluate("()=>{const r=EP01.world.hooks.catRig,g=r.group;g.updateWorldMatrix(true,true);const b=new THREE.Box3().setFromObject(g,true),nodes=[];g.traverse(o=>{if(o.isMesh)nodes.push({name:o.name,mat:(Array.isArray(o.material)?o.material:[o.material]).map(m=>({name:m.name,map:!!m.map,normalMap:!!m.normalMap,roughness:m.roughness,color:m.color?.getHexString()}))})});return{scale:r.scale,box:{min:b.min.toArray(),max:b.max.toArray()},size:b.getSize(new THREE.Vector3()).toArray(),meshes:nodes}}")
  (OUT/'cat-white-mesh.json').write_text(json.dumps(cat,ensure_ascii=False,indent=2))
  print('cat bbox',json.dumps(cat,ensure_ascii=False),flush=True)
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
    initial=f.evaluate('()=>EP01.walkView.state()');page.keyboard.press(key)
    f.wait_for_function("(p)=>{const q=EP01.walkView.state().p;return Math.hypot(q[0]-p[0],q[1]-p[1])>.035}",arg=initial['p'],polling=100,timeout=20000)
    final=f.evaluate('()=>EP01.walkView.state()')
    time.sleep(.25)
    after=f.evaluate('()=>EP01.walkView.state()')
    assert final['p']==after['p'],('keyup did not stop',key,final,after)
    return {'key':key,'start':initial,'end':final}
  motion=[move('w'),move('s'),move('a'),move('d')];print('actual key taps',[(m['key'],m['end']['p']) for m in motion],flush=True)
  box=canvas.bounding_box();x=box['x']+box['width']*.49;y=box['y']+box['height']*.40
  rotation0=f.evaluate('()=>EP01.walkView.state()')
  page.mouse.move(x,y);page.mouse.down();page.mouse.move(x+83,y+27,steps=3);page.mouse.up()
  rotation1=f.evaluate('()=>EP01.walkView.state()')
  assert abs(rotation1['yaw']-rotation0['yaw'])>.20 and abs(rotation1['pitch']-rotation0['pitch'])>.06,(rotation0,rotation1)
  motion.extend([move('d'),move('a')])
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
  # Select the new door review via the real portal route panel, then
  # exercise the same public swept walk across the true aperture/foyer.
  if not page.get_by_role('button',name='东南门 · 实体尺寸／通行净空',exact=True).is_visible():
    page.get_by_role('button',name='路线',exact=True).click()
  page.get_by_role('button',name='东南门 · 实体尺寸／通行净空',exact=True).click()
  f.wait_for_function("()=>EP01.getStudioState().activeCamera==='door_clearance'",polling=100)
  if page.locator('#panel-close').is_visible():page.locator('#panel-close').click()
  data=f.evaluate('()=>EP01.capture()');Image.open(BytesIO(base64.b64decode(data.split(',',1)[1]))).convert('RGB').save(OUT/'entry-door-closed.webp',quality=92)
  closed=f.evaluate("""()=>{const I=EP01,T=THREE,E=EP01Layout.ENTRY,g=I.world.root.getObjectByName('eastDoubleLeafDoor');const ray=new T.Raycaster(new T.Vector3(7.1,1.05,E.centerZ+.20),new T.Vector3(1,0,0),.001,1.3),hits=ray.intersectObject(g,true),motifs=[];
    g.traverse(o=>{if(o.name==='eastDoorSplitMotif')motifs.push(o)});
    const boxes=motifs.map(o=>{const b=new T.Box3().setFromObject(o,true);return {min:b.min.toArray(),max:b.max.toArray()}});
    const sight=[-.218,-.16,-.08,-.022,.022,.08,.16,.218].map(dz=>{const r=new T.Raycaster(new T.Vector3(7.45,1.05,E.centerZ+dz),new T.Vector3(1,0,0),0,.65);return r.intersectObject(g,true)[0]?.object?.name||null});
    return {state:I.entryDoor.state(),hit:hits[0]?.object?.name||null,boxes,sight};}""")
  assert closed['state']['degrees']==0 and closed['hit'],closed
  assert len(closed['boxes'])==2 and all(x=='eastDoorSplitMotif' for x in closed['sight']),closed
  assert max(abs(x['min'][1]-.79) for x in closed['boxes'])<.001 and max(abs(x['max'][1]-1.31) for x in closed['boxes'])<.001,closed
  page.get_by_role('button',name='路线',exact=True).click()
  page.get_by_role('button',name='实际开门核对',exact=True).click()
  f.wait_for_function('()=>EP01.entryDoor.state().degrees===92',polling=100)
  if page.locator('#panel-close').is_visible():page.locator('#panel-close').click()
  data=f.evaluate('()=>EP01.capture()');Image.open(BytesIO(base64.b64decode(data.split(',',1)[1]))).convert('RGB').save(OUT/'entry-door.webp',quality=92)
  walk.click();f.wait_for_function('()=>EP01.walkView.state().active',polling=100)
  door=f.evaluate("""()=>{const I=EP01,W=I.walkView,E=EP01Layout.ENTRY,T=THREE,root=I.world.root;
    const g=root.getObjectByName('eastDoubleLeafDoor'),chair=root.getObjectByName('eggChairStructure'),assert=(v,m)=>{if(!v)throw Error(m)},d=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
    let start=W.state(),rule=I.getState(),points=[start.p],len=0;
    assert(Math.abs(g.position.x-7.932)<1e-9&&Math.abs(g.position.z-3.60)<1e-9,'door moved');
    const bounds=new T.Box3().setFromObject(chair,true);assert(bounds.max.x<5.1,'orange chair still in door sweep');
    const r=new T.Raycaster(new T.Vector3(7.1,1.05,E.centerZ),new T.Vector3(1,0,0),.001,1.3);assert(!r.intersectObject(g,true).length,'open doorway blocks actual sightline');
    for(let dest of [[5.3,3.0],[6.4,3.6],[7.74,3.6],[8.85,3.6],[9.12,3.3],[9.12,2.0]]){
     let q=W.state(),a=q.p,yaw=Math.atan2(dest[0]-a[0],-(dest[1]-a[1])),distance=d(a,dest);
     W.look(yaw-q.yaw,0);W.step(1,0,distance);let end=W.state().p;
     assert(d(end,dest)<.003,'actual entry path blocked '+JSON.stringify({end,dest,stop:W.state().lastStop}));
     points.push(end);len+=d(a,end);
    }
    assert(I.getState().clock===rule.clock,'foyer observer changes game');
    assert(W.canStand([9.12,2.0])&&!W.canStand([9.8,2.0]),'bounded physical foyer failed');
    const q=W.state();W.look(Math.PI/2-q.yaw,0);W.step(1,0,1);assert(W.state().lastStop,'foyer actual end wall not blocking');
    return{center:g.position.toArray(),metrics:g.userData.entryMetrics,orangeBounds:{min:bounds.min.toArray(),max:bounds.max.toArray()},points,length:len,stop:W.state(),surveyOnly:true,clockUnchanged:true};
  }""")
  data=f.evaluate('()=>EP01.capture()');Image.open(BytesIO(base64.b64decode(data.split(',',1)[1]))).convert('RGB').save(OUT/'entry-foyer.webp',quality=92)
  walk.click();f.wait_for_function('()=>!EP01.walkView.state().active',polling=100)
  page.get_by_role('button',name='路线',exact=True).click()
  page.get_by_role('button',name='关闭实体门',exact=True).click()
  f.wait_for_function('()=>EP01.entryDoor.state().degrees===0',polling=100)
  door['defaultClosed']=True;door['closedRay']=closed;door['restoredClosed']=True
  if not page.get_by_role('button',name='橙色休闲椅 · 实际可坐构造',exact=True).is_visible():page.get_by_role('button',name='路线',exact=True).click()
  page.get_by_role('button',name='橙色休闲椅 · 实际可坐构造',exact=True).click()
  f.wait_for_function("()=>EP01.getStudioState().activeCamera==='egg_seat'",polling=100)
  if page.locator('#panel-close').is_visible():page.locator('#panel-close').click()
  data=f.evaluate('()=>EP01.capture()');Image.open(BytesIO(base64.b64decode(data.split(',',1)[1]))).convert('RGB').save(OUT/'orange-seat.webp',quality=92)
  seat=f.evaluate("""()=>{const I=EP01,T=THREE,root=I.world.root,egg=root.getObjectByName('eggChairStructure'),g=n=>egg.getObjectByName(n),seat=g('eggChairSeatCushion'),deck=g('eggChairLoadBearingSeatPan'),shellOut=g('eggChairOuterShell'),shellInner=g('eggChairInnerShell'),rim=g('eggCutEdgeRim'),back=g('eggChairBackCushion');egg.updateMatrixWorld(true);
   const hit=(p,d,objects,far=3)=>{const a=egg.localToWorld(new T.Vector3(...p)),v=new T.Vector3(...d).transformDirection(egg.matrixWorld),r=new T.Raycaster(a,v,0,far),q=r.intersectObjects(objects,false)[0];return q?{name:q.object.name,local:egg.worldToLocal(q.point.clone()).toArray()}:null};
   const center=hit([0,.85,.04],[0,-1,0],[seat],.75),hip=[],feet=[];
   for(const x of [-.225,-.15,0,.15,.225])for(const y of [.48,.54,.61,.68,.75]){const q=hit([x,y,.78],[0,0,-1],[shellOut,shellInner,rim,back,seat],1.4);hip.push({x,y,clear:!q||q.local[2]<.12})}
   for(const x of [-.14,.14])for(const z of [.44,.50,.57,.65,.74])for(const y of [.06,.15,.25,.35]){const q=hit([x,y,.83],[0,0,-1],[shellOut,shellInner,rim,deck,seat],.83-z);feet.push({x,y,z,clear:!q})}
   let supports=0;egg.traverse(o=>{if(o.name==='eggChairSeatLoadBrace')supports++});
   return {ergonomics:egg.userData.ergonomics,seatHeight:center?.local?.[1],hipPaths:hip.length,hipBlocked:hip.filter(x=>!x.clear),footPaths:feet.length,footBlocked:feet.filter(x=>!x.clear),loadBraces:supports};}""")
  assert .42<seat['seatHeight']<.49 and seat['loadBraces']==4 and not seat['hipBlocked'] and not seat['footBlocked'],seat
  if not page.get_by_role('button',name='狸花猫 · 实体外观与毛纹',exact=True).is_visible():page.get_by_role('button',name='路线',exact=True).click()
  page.get_by_role('button',name='狸花猫 · 实体外观与毛纹',exact=True).click()
  f.wait_for_function("()=>EP01.getStudioState().activeCamera==='cat_body'",polling=100)
  if page.locator('#panel-close').is_visible():page.locator('#panel-close').click()
  data=f.evaluate('()=>EP01.capture()');Image.open(BytesIO(base64.b64decode(data.split(',',1)[1]))).convert('RGB').save(OUT/'cat-tabby.webp',quality=92)
  catProof=f.evaluate('()=>EP01.catMaterial')
  assert catProof['ok'] and not catProof['geometryPositionsChanged'] and not catProof['boneStateChanged'],catProof
  assert not errs,errs
  result={'scope':'actual portal visible footer toggle and route panel; real user keyboard and mouse input','before':before,'entered':entered,'motions':motion,'drag':{'before':rotation0,'after':rotation1},'exit':after,'routeButtonEntryExit':True,'entryDoorWalk':door,'orangeChairSeat':seat,'catMaterial':catProof,'errors':errs}
  (OUT/'walk-ui-proof.json').write_text(json.dumps(result,ensure_ascii=False,indent=2))
  print(json.dumps(result,ensure_ascii=False,indent=2),flush=True)
  b.close()
