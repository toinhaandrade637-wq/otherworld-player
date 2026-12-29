"""Independent true production portal pointer/keyboard and R13 sweep clearance.
Do not run until root grants exclusive browser slot. No force clicks, DOM
dispatch, clickWalk API, state injection, or substituting named route for any
of the four intended canvas floor points. Camera-only setup reproduces the
historical exact inspection angle; its cloned matrix is read-only projection.
"""
import os,sys,json,math,hashlib,time
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT=os.getenv('EP01_ROOT','http://127.0.0.1:8799')
OUT=Path(os.environ['EP01_OUT']);OUT.mkdir(parents=True,exist_ok=False)
MANIFEST=Path(os.environ['EP01_R8_MANIFEST']);sha=hashlib.sha256(MANIFEST.read_bytes()).hexdigest()
assert sha==os.environ['EP01_R8_EXPECT_MANIFEST_SHA'];manifest=json.loads(MANIFEST.read_text());assert manifest['candidate'] in ('R8-final-frozen','R8-UI-candidate-only')
proof={'scope':'true production portal visible route controls, actual pointer down/up, physical canvas ray and state; four historical target clicks reproduced without forced events; independent R13 local sweep and everyday person-height browse','sourceManifestSHA256':sha,'candidate':manifest['candidate'],'status':'RUNNING','cases':[],'errors':[]}
def write():(OUT/'r8-portal-pointer-sweep-proof.json').write_text(json.dumps(proof,ensure_ascii=False,indent=2))
def dist(a,b):return math.dist(a,b)
def dim(text):
 w,h=map(int,text.split('x'));assert w>300 and h>300;return {'width':w,'height':h}
# Exact 800x450 historical viewport first, then same portal responsive narrow.
SWEEP_SIZES=[dim(x) for x in os.getenv('EP01_SWEEP_VIEWPORTS','800x450,640x360').split(',')]
WALK_SIZES=[dim(x) for x in os.getenv('EP01_WALK_VIEWPORTS','1280x720,800x450,390x844').split(',')]
GOALS=[[4.13,1.68],[3.80,1.68],[3.80,1.454],[3.80,1.35]]
with sync_playwright() as pw:
 opts={'headless':True,'args':['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swshader']}
 if os.getenv('CHROMIUM'):opts['executable_path']=os.environ['CHROMIUM']
 b=pw.chromium.launch(**opts);page=b.new_page(viewport=SWEEP_SIZES[0])
 page.on('pageerror',lambda e:proof['errors'].append(str(e)))
 page.on('console',lambda m:proof['errors'].append(m.text) if m.type=='error' and any(k in m.text.lower() for k in ['shader','webglprogram','gl_invalid']) else None)
 # Only the local deterministic QA iframe suppresses automatic render frames,
 # exactly as the historical failing test. The outer actual portal remains
 # ordinary; normal daily walking later reloads with its natural RAF.
 page.add_init_script("if(location.pathname.includes('/episodes/ep01/v6/index.html')&&new URLSearchParams(location.search).get('qa')==='1'){window.requestAnimationFrame=()=>0;window.cancelAnimationFrame=()=>{};}performance.setResourceTimingBufferSize(2000);")
 page.goto(ROOT+'/#ep01',wait_until='domcontentloaded')
 # The parent uses the real production iframe. For this deterministic
 # local trial only, reload that same iframe in QA mode as soon as its actual
 # URL is assigned, avoiding an unnecessary initial native WebGL load.
 frame_el=page.locator('iframe[src*="/episodes/ep01/v6/index.html"]').first
 frame_el.wait_for(state='attached',timeout=180000);h=frame_el.element_handle();f=h.content_frame()
 from urllib.parse import urljoin
 normal_frame_url=urljoin(ROOT,frame_el.get_attribute('src'))
 f.goto(ROOT+'/episodes/ep01/v6/index.html?qa=1',wait_until='domcontentloaded');f.wait_for_function('()=>window.EP01?.ready',polling=100,timeout=180000)
 q=lambda expr,arg=None:f.evaluate(expr,arg)
 state=lambda:q('()=>EP01.firstLive.state()')
 walk=lambda:q('()=>EP01.walkView.state()')
 canvas=f.locator('#view canvas')
 def route_open():
  panel=page.locator('#studio-panel')
  if not panel.is_visible():page.get_by_role('button',name='路线',exact=True).click()
  assert panel.is_visible(),'production route panel not usable'
 def close_panel():
  if page.locator('#panel-close').is_visible():page.locator('#panel-close').click()
 def route(label,close=True):
  route_open();loc=page.get_by_role('button',name=label,exact=True)
  assert loc.count()>0,('production visible button missing',label)
  e=loc.first;e.wait_for(state='visible',timeout=30000);assert e.is_enabled(),label
  # No force. Locator must receive a real user interaction.
  e.click(timeout=30000)
  if close:close_panel()
 def select_actor(id):
  route_open();e=page.get_by_role('combobox',name='当前人物',exact=True)
  e.wait_for(state='visible',timeout=30000);e.select_option(id)
  assert e.input_value()==id
  close_panel()
 def tick(sec,stop=None,actor=None):
  # Public observed step only. No CUA or controller method mutates state.
  return q("""(v)=>{const I=EP01.firstLive,rows=[];let prev=I.state(),n=Math.round(v.sec/.075),max=0,travel=0,min=Infinity;for(let i=0;i<n;i++){I.step(.075);let s=I.state(),a=v.actor,xy=a?s.players[a].p:null;if(a){let d=Math.hypot(xy[0]-prev.players[a].p[0],xy[1]-prev.players[a].p[1]);max=Math.max(max,d);travel+=d;for(let [id,p] of Object.entries(s.players)){if(id!==a&&!s.pod.occupants[id]&&!s.pod.occupants[a])min=Math.min(min,Math.hypot(p.p[0]-xy[0],p.p[1]-xy[1]));}if(i%8===0)rows.push({t:s.rule.elapsed,p:xy,moving:s.players[a].moving,queued:s.players[a].queued,route:s.players[a].routeOutcome});}prev=s;
   if(v.stop==='idle'&&a&&!s.players[a].moving&&!s.players[a].queued)break;
   if(v.stop==='blocked'&&s.second.slipBlocked)break;
   if(v.stop==='risk'&&s.second.stage==='risk')break;
  }return{state:I.state(),rows,maxStep:max,travel,minGap:min,steps:rows.length};}""",{'sec':sec,'stop':stop,'actor':actor})
 def screen_and_floor(goal):
  # Reproduce original historical audit angle. This sets camera only, not
  # any action/state/pose; projected point comes from a separate clone so
  # the live click handler must use its own fresh matrix and actual floor ray.
  return q("""(goal)=>{const I=EP01,T=THREE,c=I.camera;
    const prior=c.matrixWorld.toArray();c.position.set(goal[0],.65,goal[1]+.35);c.lookAt(goal[0],EP01Story.floorHeight(goal),goal[1]);c.fov=50;c.updateProjectionMatrix();
    const raw=c.matrixWorld.toArray(),probe=c.clone();probe.updateMatrixWorld(true);const w=new T.Vector3(goal[0],EP01Story.floorHeight(goal)+.0001,goal[1]),v=w.clone().project(probe),r=I.renderer.domElement.getBoundingClientRect();
    const x=(v.x+1)*r.width/2,y=(1-v.y)*r.height/2,ray=new T.Raycaster();ray.setFromCamera(new T.Vector2(v.x,v.y),probe);
    const objects=['floorSupport','floor12cmBoards','rug','greenMat'].map(n=>I.world.root.getObjectByName(n)).filter(Boolean),hit=ray.intersectObjects(objects,true)[0];
    const d=document.getElementById('hud'),hud=d?{display:getComputedStyle(d).display,pointer:getComputedStyle(d).pointerEvents,rect:d.getBoundingClientRect().toJSON()}:null;
    const stack=document.elementsFromPoint(r.left+x,r.top+y).map(e=>({tag:e.tagName,id:e.id,cls:typeof e.className==='string'?e.className:null,pointer:getComputedStyle(e).pointerEvents,z:getComputedStyle(e).zIndex,rect:e.getBoundingClientRect().toJSON()}));
    return {relative:[x,y],childPoint:[r.left+x,r.top+y],box:r.toJSON(),priorMatrix:prior,rawMatrix:raw,expectedMatrix:probe.matrixWorld.toArray(),nativeCameraPosition:c.position.toArray(),nativeFloor:hit?{name:hit.object.name,point:hit.point.toArray()}:null,childStack:stack,hud,worldUUID:I.world.root.uuid};}""",goal)
 def record_failure(label,row):
  proof['failure']={'label':label,'result':row};proof['status']='FAILED';write()
  try:page.screenshot(path=str(OUT/('failure-'+label+'.jpg')),type='jpeg',quality=80)
  except Exception:pass
  raise AssertionError(label)
 def click_floor(goal,case,number):
  before=state();trace0=q('()=>EP01.liveInputTrace()');e0=before['events']
  screen=screen_and_floor(goal);box=canvas.bounding_box()
  if box is None:record_failure('canvas-not-visible',screen)
  cx=box['x']+screen['relative'][0];cy=box['y']+screen['relative'][1]
  parentStack=page.evaluate("""(p)=>document.elementsFromPoint(...p).map(e=>({tag:e.tagName,id:e.id,cls:typeof e.className==='string'?e.className:null,pointer:getComputedStyle(e).pointerEvents,z:getComputedStyle(e).zIndex,rect:e.getBoundingClientRect().toJSON(),src:e.tagName==='IFRAME'?e.getAttribute('src'):null}))""",[cx,cy])
  row={'number':number,'goal':goal,'before':before['players']['lin'],'beforeClock':before['rule']['elapsed'],'screen':screen,'parentHitStack':parentStack,'absoluteClick':[cx,cy],'initialTrace':trace0,'initialEvents':e0}
  case['clicks'].append(row);write()
  if not (0<screen['relative'][0]<box['width'] and 0<screen['relative'][1]<box['height'] and screen['nativeFloor']):record_failure('invalid-physical-projection-'+str(number),row)
  # Actual mouse event at the screen point; no forced content targeting.
  page.mouse.move(cx,cy);page.mouse.down();page.mouse.up()
  page.wait_for_timeout(120)
  trace=q('()=>EP01.liveInputTrace()');after=state();row.update(actualTrace=trace,afterImmediate=after['players']['lin'],eventsAfterImmediate=after['events'],cameraAfter=q('()=>EP01.camera.matrixWorld.toArray()'));write()
  tail=trace[-2:];row['traceTail']=tail
  hitCanvas=bool(screen['childStack'] and screen['childStack'][0]['tag']=='CANVAS' and parentStack and parentStack[0]['tag']=='IFRAME')
  if not hitCanvas:record_failure('ui-occluded-real-click-'+str(number),row)
  if len(tail)!=2 or tail[0].get('type')!='pointerdown' or tail[0].get('surface')!='canvas' or tail[1].get('type')!='pointerup' or tail[0].get('pointerId')!=tail[1].get('pointerId') or tail[1].get('actor')!='lin':record_failure('actual-pointer-event-missing-'+str(number),row)
  row['actualCurrentCameraMatrixMaxError']=max(abs(a-b) for a,b in zip(row['cameraAfter'],screen['expectedMatrix']))
  if row['actualCurrentCameraMatrixMaxError']>1e-7:record_failure('camera-matrix-not-current-'+str(number),row)
  if tail[1].get('result')!='route-requested':record_failure('actual-floor-click-not-accepted-'+str(number),row)
  clickGoal=tail[1]['goal'];expected=screen['nativeFloor']['point']
  if dist(clickGoal,[expected[0],expected[2]])>.003 or dist(clickGoal,goal)>.004:record_failure('physical-ray-mismatch-'+str(number),row)
  # Look for a genuinely NEW controller walk event, never merely queued=0.
  new=[ev for ev in after['events'] if ev.get('type')=='walk' and ev.get('id')=='lin' and ev not in e0]
  if not new or after['players']['lin']['routeOutcome']['status']!='pending':record_failure('no-new-controller-walk-'+str(number),row)
  if dist(after['players']['lin']['routeOutcome']['target'],clickGoal)>.000001:record_failure('route-target-does-not-match-click-'+str(number),row)
  m=tick(25,'idle','lin');out=m['state']['players']['lin'];row.update(actualMovement=m,arrival=out);write()
  if out['routeOutcome']['status']!='arrived' or dist(out['p'],clickGoal)>.003 or dist(out['p'],goal)>.018 or not m['travel']>0 or not m['maxStep']<=.007126:record_failure('click-route-did-not-arrive-'+str(number),row)
  if out['p']==before['players']['lin']['p']:record_failure('no-actual-movement-'+str(number),row)
  print('PASS true pointer',number,'goal',clickGoal,'arrived',out['p'],'distance',m['travel'],flush=True)
  return out
 try:
  assert q('()=>!!EP01.liveInputTrace&&!!window.EP01MechanicalContact?.check')
  # Confirm live input code actually served, rather than assuming branch name.
  expected=next(x for x in manifest['sources'] if x['path'].endswith('/ep01/v6/src/main.js'))
  must=q("""async (x)=>{const r=await fetch('/'+x.path),b=await r.arrayBuffer();return{sha256:Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',b))).map(v=>v.toString(16).padStart(2,'0')).join(''),bytes:b.byteLength};}""",expected)
  assert must=={'sha256':expected['sha256'],'bytes':expected['bytes']},must
  proof['browserMainWitness']=must
  for size in SWEEP_SIZES:
   page.set_viewport_size(size);page.wait_for_timeout(150)
   case={'type':'actual-desk-sweep','viewport':size,'clicks':[]};proof['cases'].append(case);write()
   route('书桌避险仓独立试演（不赠芯）')
   s=state();assert s['mode']=='desk' and s['rule']['chips']==[False,False,False]
   select_actor('lin')
   for i in range(3):click_floor(GOALS[i],case,i+1)
   select_actor('zhou');route('走近导带');m=tick(5,'idle','zhou');assert m['state']['players']['zhou']['routeOutcome']['status']=='arrived';route('周之之：抓住书桌导带')
   select_actor('ji');route('走近导带');m=tick(15,'idle','ji');assert m['state']['players']['ji']['routeOutcome']['status']=='arrived';route('纪衡：收紧带端，观察实际斜缝滑轴')
   m=tick(14,'blocked');s=m['state'];assert s['second'].get('slipBlocked'),s
   assert any(e.get('type')=='desk-sweep-blocked' for e in s['events']),s['events']
   p0=s['spool']['p'];count=s['rule']['chips'];tick(1);s=state();assert s['spool']['p']==p0 and s['rule']['chips']==count
   case['blockedActualShaft']={'state':s,'frozenShaft':p0};write()
   select_actor('lin')
   # Exact fourth target and same inspection camera rule as historical failure.
   click_floor(GOALS[3],case,4)
   m=tick(14,'risk');s=m['state'];case['actualSweepResumed']=s;write()
   if s['second']['stage']!='risk' or s['second'].get('slipBlocked') or s['spool']['p']==p0 or s['rule']['chips']!=[False]*3:record_failure('actual-shaft-did-not-resume-after-click',case)
   assert any(e.get('type')=='desk-sweep-resume' for e in s['events']),s['events']
   case['status']='PASS';write()
   print('PASS exact four actual canvas clicks + real shaft stopped/resumed',size,flush=True)
   route('退出实体互动')
  # Natural daily mode: original portal frame URL with RAF enabled, no manual QA mode.
  f.goto(normal_frame_url,wait_until='domcontentloaded');f.wait_for_function('()=>window.EP01?.ready',polling=100,timeout=180000)
  for size in WALK_SIZES:
   page.set_viewport_size(size);page.wait_for_timeout(150)
   case={'type':'normal-portal-walking','viewport':size};proof['cases'].append(case);write()
   route('房间总览');rule0=q('()=>EP01.getState()');world=q('()=>EP01.world.root.uuid')
   route('进入房间步行（人高）')
   f.wait_for_function('()=>EP01.walkView.state().active',polling=100,timeout=30000);a=walk();assert a['height']==1.55
   canvas=f.locator('#view canvas');canvas.focus();box=canvas.bounding_box();assert box
   page.keyboard.down('KeyW');f.wait_for_function('(p)=>Math.hypot(EP01.walkView.state().p[0]-p[0],EP01.walkView.state().p[1]-p[1])>.035',arg=a['p'],polling=100,timeout=20000);page.keyboard.up('KeyW')
   f.wait_for_function('()=>!EP01.walkView.state().moving',polling=100,timeout=15000);move=walk();page.wait_for_timeout(240);assert move['p']==walk()['p'] and q('()=>EP01.walkView.canStand(EP01.walkView.state().p)')
   # Choose center of actual canvas; normal drag must be received by canvas.
   x=box['x']+box['width']*.47;y=box['y']+box['height']*.43
   parentHit=page.evaluate("(p)=>document.elementFromPoint(...p)?.tagName",[x,y])
   childHit=q("(p)=>document.elementFromPoint(...p)?.tagName",[box['width']*.47,box['height']*.43])
   page.mouse.move(x,y);page.mouse.down();page.mouse.move(x+45,y+12,steps=3);page.mouse.up()
   turn=walk();case.update(start=a,afterW=move,afterDrag=turn,parentHit=parentHit,childHit=childHit);write()
   if parentHit!='IFRAME' or childHit!='CANVAS' or abs(turn['yaw']-move['yaw'])<.10 or abs(turn['pitch']-move['pitch'])<.02:record_failure('normal-walk-drag',case)
   route('退出步行 / 返回机位');f.wait_for_function('()=>!EP01.walkView.state().active',polling=100)
   assert q('()=>EP01.getState()')==rule0 and q('()=>EP01.world.root.uuid')==world
   # Original quick footer control must be interactable at each width, not just route panel.
   quick=page.locator('#portal-walk');quick.wait_for(state='visible',timeout=30000);quick.click();f.wait_for_function('()=>EP01.walkView.state().active',polling=100)
   quick.click();f.wait_for_function('()=>!EP01.walkView.state().active',polling=100)
   case['footerToggle']=True;case['status']='PASS';write()
   print('PASS normal portal keyboard/mouse and route/footer controls',size,flush=True)
  assert not proof['errors'],proof['errors'];proof['status']='PASS';write()
 except Exception as e:
  if proof['status']=='RUNNING':proof['status']='FAILED';proof['failure']={'type':type(e).__name__,'message':str(e)};write()
  try:page.screenshot(path=str(OUT/'failure-actual-portal.jpg'),type='jpeg',quality=80)
  except Exception:pass
  raise
 finally:
  write();b.close()
