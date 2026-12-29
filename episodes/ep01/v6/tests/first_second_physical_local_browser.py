"""Actual independent third rehearsal; no prior chips or score bypass.
Public EP01.invoke and deterministic public observed step only. No state injection.
Example EP01_ROOT=http://127.0.0.1:8799 CHROMIUM=/path/to/chromium python tests/free_order_permutation_browser.py
"""
from pathlib import Path
from tempfile import gettempdir
from playwright.sync_api import sync_playwright
import json,os,math,base64,time
ROOT=os.environ.get('EP01_ROOT','http://127.0.0.1:8799')
OUT=Path(os.environ.get('EP01_OUT',str(Path(gettempdir()) / "ep01qa-first-second-physical")));OUT.mkdir(exist_ok=True,parents=True)
ORDER=os.environ.get('EP01_ORDER','321'); assert sorted(ORDER)==list('123')
RESCUE=os.environ.get('EP01_RESCUE','0')=='1'

history=[];samples=[];errs=[];checkpoints={}
def write():
 (OUT/'first-second-physical-local-proof.json').write_text(json.dumps({'actions':history,'contactSamples':samples,'checkpoints':checkpoints,'pageErrors':errs,'scope':'two independent actual local rehearsals, first and desk separately, no prior gifted chip or director-state injection','order':ORDER},ensure_ascii=False,indent=2))
def dist(a,b):return math.hypot(a[0]-b[0],a[1]-b[1])
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM') or None,headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
 p=b.new_page(viewport={'width':800,'height':450});p.on('pageerror',lambda e:errs.append(str(e)))
 p.add_init_script('window.requestAnimationFrame=()=>0;window.cancelAnimationFrame=()=>{};')
 if os.environ.get('DIRECT')=='1':
  p.goto(ROOT+'/episodes/ep01/v6/index.html?qa=1',wait_until='domcontentloaded');f=p.main_frame;f.wait_for_function('()=>window.EP01?.ready',timeout=120000,polling=100)
  history.append({'entry':'actual direct stage public interactive entry; not portal reload'})
 else:
  p.goto(ROOT+'/#ep01',wait_until='domcontentloaded')
  p.wait_for_function("()=>[...document.querySelectorAll('iframe')].some(f=>{try{return f.contentWindow.EP01?.ready}catch{return false}})",timeout=120000,polling=100)
  f=next(fr for fr in p.frames if '/episodes/ep01/v6/index.html' in fr.url)
  f.goto(ROOT+'/episodes/ep01/v6/index.html?qa=1');f.wait_for_function('()=>window.EP01?.ready',timeout=120000,polling=100)
  history.append({'entry':'actual original portal then deterministic stage QA query'})
 meta=f.evaluate("()=>({morph:EP01.catMorph,catMaterial:EP01.catMaterial,lighting:EP01.lightingQuality?.grade,details:EP01.residentialDetails,door:EP01.entryDoor.state()})")
 assert meta['lighting']==3 and meta['details']['ok'] and meta['catMaterial']['ok'] and meta['door']['degrees']==0,meta
 expected_morph=os.environ.get('EXPECTED_MORPH_SHA','8abe117233b3d1735c62ada0a107f1f48799580b61120b4668fc712a3cac4461')
 if expected_morph!='preview':assert meta['morph'] and meta['morph']['protectedSkinUnchanged'] and meta['morph']['combinedSHA256']==expected_morph,meta
 history.append({'actualDefaultCatAndGrade':meta});write()
 def state():return f.evaluate("()=>EP01.firstLive.state()")
 def action(id,op,expect=True,value=None):
  r=f.evaluate('''(v)=>{EP01.invoke('ep01:live:actor',v[0]);const I=EP01.firstLive,C=I.controller,V=EP01.story.view,id=v[0],op=v[1];let target=null,hand='R',diagnostic=null;
   try{if(op==='takeChip'||op==='gripAxle'||op==='deposit')target=C.targetFor(id,op);else if(op==='takeSecond'||op==='depositSecond')target=C.secondTarget(id,op);else if(['takeThird','depositThird','catchShoe','laceUnlock','wearShoe','returnPad'].includes(op)){target=C.thirdMechanism.target(id,op);if(['catchShoe','laceUnlock'].includes(op))hand='L'}}catch(_){}
   let a=EP01.invoke('ep01:live:'+op,v[2]??undefined),s=I.state();
   if(!a&&target){try{let rig=V.cast.native(V.actors[id]),feet={};for(let side of ['L','R']){let foot=rig['foot'+side];if(foot){foot.updateWorldMatrix(true,true);let b=new THREE.Box3().setFromObject(foot,true);feet[side]={min:b.min.toArray(),max:b.max.toArray()}}}diagnostic={target,hand,handWorld:V.cast.handWorld(V.actors[id],hand)?.toArray(),contactError:V.auditContact(id,target,hand),feet,axis:s.spool.p,axisYaw:s.spool.yaw,route:s.players[id].routeOutcome};}catch(e){diagnostic={target,error:String(e)}}}
   return{a,s,blocked:C.lastBlock,diagnostic}}''',[id,op,value]);s=r['s']
  row={'t':s['rule']['elapsed'],'id':id,'op':op,'success':r['a'],'expected':expect,'msg':s['message'],'stage':s['second']['stage'],'thirdStage':s.get('third',{}).get('stage'),'spool':s['spool']['p'],'p':s['players'][id]['p'],'count':s['rule']['chipsIn'],'blocked':r['blocked'],'diagnostic':r.get('diagnostic')};history.append(row);print(row,flush=True);write()
  if 'resource' in s:assert s['resource']['ok'],s['resource']
  if expect is True and not r['a'] and os.environ.get('EP01_RECOVERY')=='1':
   instructions=pause_recovery(s,row)
   if instructions.get('retry',True):return action(id,op,True,value)
   history.append({'supersededPublicNavigation':row,'commands':instructions.get('commands',[])});write();return state()
  if expect is not None:assert r['a']==expect,row
  return s
 def tick(sec):
  q=f.evaluate("""(n)=>{let I=EP01.firstLive,V=EP01.story.view,ss=[],maxStep=0,minGap=Infinity,maxClockJump=0,resourceFailures=[],prev=I.state();for(let i=0;i<n;i++){I.step(.075);let s=I.state(),ids=Object.keys(s.players);if(s.resource&&!s.resource.ok&&resourceFailures.length<5)resourceFailures.push({t:s.rule.elapsed,...s.resource});maxClockJump=Math.max(maxClockJump,s.rule.elapsed-prev.rule.elapsed);for(let id of ids){let a=s.players[id].p,b=prev.players[id].p;if(!s.pod.occupants[id]&&!prev.pod.occupants[id])maxStep=Math.max(maxStep,Math.hypot(a[0]-b[0],a[1]-b[1]));for(let k of ids){if(k===id||s.pod.occupants[id]||s.pod.occupants[k])continue;let j=s.players[k].p;minGap=Math.min(minGap,Math.hypot(a[0]-j[0],a[1]-j[1]))}}if(i%12===0){let c=I.controller,hs=Object.entries(c.hands).filter(([id,h])=>h.action.startsWith('desk')||h.action.startsWith('third')||['pressRescue','wristPull','laceUnlock','returnShoe','depositThird','takePhysicalKey','handoffPhysicalKey','insertPhysicalKey','pressOwnPalm'].includes(h.action)).map(([id,h])=>({id,action:h.action,error:V.auditContact(id,h.target,h.hand||'R')}));if(hs.length)ss.push({t:s.rule.elapsed,stage:s.second.stage,spool:s.spool.p,chip:s.second.p,turns:s.second.turns,flip:s.second.flip,third:s.third?.stage,pulses:s.third?.pulses,paw:s.third?.pawAudit,hands:hs});}prev=s;}return{s:I.state(),ss,maxStep,minGap,maxClockJump,resourceFailures}}""",round(sec/.075))
  s=q['s'];samples.extend(q['ss']);history.append({'tick':sec,'t':s['rule']['elapsed'],'players':s['players'],'phase':s['rule']['phase'],'count':s['rule']['chipsIn'],'stage':s['second']['stage'],'maxStep':q['maxStep'],'minGap':q['minGap'],'maxClockJump':q['maxClockJump'],'msg':s['message'],'spool':s['spool']['p']});write()
  print('TICK',sec,s['rule']['elapsed'],s['rule']['chipsIn'],s['second']['stage'],s['spool']['p'],s['message'],flush=True)
  assert s['rule']['phase'] in ('prep','gap','running','success'),s
  assert q['maxClockJump']<=.075001
  assert not q['resourceFailures'],q['resourceFailures']
  return s
 def checkpoint(name):
  s=state();checkpoints[name]=s;write();return s
 def wait_idle(ids,limit=180):
  start=state()
  for _ in range(math.ceil(limit/3)):
   s=tick(3)
   if all(not s['players'][id]['queued'] and not s['players'][id]['moving'] for id in ids):
    # A docking rotation is a real action after translation has stopped.
    if s['spool'].get('holder') not in ids or s['spool'].get('dockYaw') is None:return s
  raise AssertionError({'message':'route did not finish','players':{id:s['players'][id] for id in ids},'initial':start['players'],'elapsed':s['rule']['elapsed']})
 def ensure_arrived(id,op,limit=30,retries=2):
  for i in range(retries+1):
   s=wait_idle([id],limit);r=s['players'][id].get('routeOutcome')
   if not r or r['status']=='arrived':return s
   history.append({'routeRetry':id,'op':op,'result':r});write()
   if i<retries:action(id,op,None)
  detail={'routeBlocked':id,'operation':op,'observed':r}
  if os.environ.get('EP01_RECOVERY')=='1':
   instructions=pause_recovery(state(),detail)
   if instructions.get('retry',True):action(id,op,True)
   return ensure_arrived(id,op,limit,retries)
  raise AssertionError(detail)
 def pause_recovery(s,detail):
  if os.environ.get('EP01_RECOVERY')!='1':raise AssertionError(detail)
  key='blocked_%d'%len(history);checkpoints[key]=s;history.append({'blockedDetail':detail,'checkpoint':key});write()
  relay=OUT/'recovery.json';print('PAUSED_ACTUAL_SESSION',key,detail,'waiting for public recovery action file',str(relay),flush=True)
  deadline=time.monotonic()+240
  while time.monotonic()<deadline and not relay.exists():time.sleep(.25)
  if not relay.exists():raise AssertionError(detail)
  instructions=json.loads(relay.read_text());relay.unlink()
  if instructions.get('abort'):raise AssertionError(detail)
  for x in instructions.get('commands',[]):
   if 'tick' in x:tick(float(x['tick']))
   elif 'click' in x:
    f.evaluate("(id)=>EP01.invoke('ep01:live:actor',id)",x['id'])
    if x.get('station'):f.evaluate("(s)=>EP01.invoke('ep01:review:'+s)",x['station'])
    pt=f.evaluate("(p)=>{let v=new THREE.Vector3(p[0],EP01Story.floorHeight(p)+.0001,p[1]).project(EP01.camera),b=EP01.renderer.domElement.getBoundingClientRect();return{x:(v.x+1)*b.width/2,y:(1-v.y)*b.height/2,w:b.width,h:b.height}}",x['click'])
    assert 0<pt['x']<pt['w'] and 0<pt['y']<pt['h'],pt
    f.locator('canvas').first.click(position={'x':pt['x'],'y':pt['y']})
    history.append({'publicCanvasFloorClick':x,'screen':pt});write()
   else:action(x['id'],x['op'],None,x.get('value'))
  return instructions
 def require_state(predicate,description,retries=2):
  for j in range(retries+1):
   q=state()
   if predicate(q):return q
   if j==retries:raise AssertionError({'unresolvedState':description,'snapshot':q})
   pause_recovery(q,{'physicalConditionPending':description})
 def verify_slot(i):
  v=f.evaluate("(i)=>{let V=EP01.story.view,T=THREE,chip=V.chipGroups[i-1],a=EP01Story.anchors.slot[i-1];chip.updateWorldMatrix(true,true);return{world:chip.getWorldPosition(new T.Vector3()).toArray(),anchor:a,y:EP01Layout.GREEN_MAT.h+.0012}}",i)
  assert dist([v['world'][0],v['world'][2]],v['anchor'])<1e-6 and abs(v['world'][1]-v['y'])<.001,v
  history.append({'physicalSlot':i,**v});write()
 def capture(name,station):
  if os.environ.get('CAPTURE','1')!='1':return
  d=f.evaluate("(k)=>{if(k==='pod_hook')EP01.setCamera(k);else EP01.invoke('ep01:review:'+k);return EP01.capture()}",station)
  (OUT/(name+'.png')).write_bytes(base64.b64decode(d.split(',')[1]))
 def capture_near(name,target,offset=(.034,.035,.050)):
  if os.environ.get('CAPTURE','1')!='1':return
  d=f.evaluate("(v)=>{const I=EP01,c=I.camera,r=I.renderer,p=v[0],d=v[1];c.position.set(p[0]+d[0],p[1]+d[1],p[2]+d[2]);c.lookAt(...p);c.fov=45;c.near=.0003;c.updateProjectionMatrix();return I.capture()}",[target,list(offset)])
  (OUT/(name+'.png')).write_bytes(base64.b64decode(d.split(',')[1]))
 def move(id,op,limit=160):
  action(id,op);return ensure_arrived(id,op,limit)
 def group_to(op,ids,targets,limit=160):
  for id in ids:
   if dist(state()['players'][id]['p'],targets[id])<.003:continue
   action(id,op,None);tick(3)
  after=wait_idle(ids,limit)
  for j in range(3):
   missed=[id for id in ids if dist(after['players'][id]['p'],targets[id])>(.09 if op=='desk' else .003) and not(op=='green' and after['players'][id].get('routeOutcome',{}).get('alternate') and after['players'][id]['routeOutcome']['status']=='arrived' and dist(after['players'][id]['p'],targets[id])<.060)]
   if not missed:break
   for id in missed:
    action(id,op,None);after=wait_idle([id],limit)
  return state()
 IDS=['aye','zhou','cheng','ji','chen','lin']
 GREEN=f.evaluate("()=>Object.fromEntries(EP01Story.ids.map(id=>[id,EP01Story.at(id,477).p]))")
 SOFA=f.evaluate("()=>Object.fromEntries(EP01Story.ids.map(id=>[id,id==='lin'?[-3.825,.438]:EP01Story.at(id,71).p]))")
 DESK=f.evaluate("()=>Object.fromEntries(EP01Story.ids.map(id=>[id,EP01Story.at(id,630).p]))")
 THIRD={'aye':[.922,1.554],'zhou':[.958,1.554],'cheng':[.808,1.394],'ji':[1.435,1.603],'chen':[.922,1.626],'lin':[.958,1.626]}


 def click_walk(id,goal):
  # Inspection camera only, actual selected-character canvas input.
  f.evaluate("(id)=>EP01.invoke('ep01:live:actor',id)",id)
  v=f.evaluate("(p)=>{let I=EP01,c=I.camera;c.position.set(p[0],.65,p[1]+.35);c.lookAt(p[0],EP01Story.floorHeight(p),p[1]);c.fov=50;c.updateProjectionMatrix();c.updateMatrixWorld(true);let q=new THREE.Vector3(p[0],EP01Story.floorHeight(p)+.0001,p[1]).project(c),b=I.renderer.domElement.getBoundingClientRect();return{x:(q.x+1)*b.width/2,y:(1-q.y)*b.height/2,w:b.width,h:b.height}}",goal)
  assert 0<v['x']<v['w'] and 0<v['y']<v['h'],v;f.locator('canvas').first.click(position={'x':v['x'],'y':v['y']},force=True);history.append({'actualCanvasFloorClick':id,'goal':goal,'screen':v});write();s=wait_idle([id],20);assert dist(s['players'][id]['p'],goal)<.018,(id,s['players'][id]);return s
 def first_local():
  assert f.evaluate("()=>EP01.invoke('ep01:live:startLocal')");assert checkpoint('first_local_start')['rule']['chips']==[False,False,False]
  action('aye','lift');action('cheng','flip');tick(3);action('cheng','sight');action('cheng','skillStop')
  for id in ['chen','zhou','ji']:action(id,'hold')
  move('cheng','reflector',10);action('cheng','light');seen=False;comp=[]
  for _ in range(300):
   s=f.evaluate("()=>EP01.firstLive.step("+(".015" if seen else ".075")+")")
   if s.get('pawContactNow') and not s['pawPressed'] and not seen:seen=True;checkpoint('real_contact_not_yet_compressed');action('aye','probeIn',False)
   if s.get('pawContactNow'):
    proof=f.evaluate("()=>({native:EP01.world.hooks.catRig.firstPressProof(),audit:EP01.firstLive.controller.pawAudit})")
    assert proof['native']['contact'] and proof['native']['penetrationArea']<=1e-12 and proof['native']['rootShift']<1e-9 and proof['audit']['obstruction'] is None and abs(proof['native']['actualGap'])<=.00035,proof
    comp.append(s['pawPressAmount']);checkpoints.setdefault('real_compression_contact_proofs',[]).append(proof)
   if s['pawPressed']:break
  assert len(set(comp))>=21,comp;assert seen and s['pawPressed'] and s['pawPressAmount']>=.99 and all(comp[i]>=comp[i-1]-1e-7 for i in range(1,len(comp))),comp;checkpoints['actual_compression_samples']=comp;write()
  action('aye','probeIn');tick(3);action('aye','probeBack');tick(3);assert state()['probeDone'];action('aye','loadIn')
  for _ in range(70):
   s=f.evaluate("()=>EP01.firstLive.step(.075)")
   if s['first']['state']=='winding' and 0<s['first']['wind']<.7:break
  assert s['first']['state']=='winding' and 0<s['first']['wind']<1,s['first'];before=s['first']['wind'];p0=f.evaluate("()=>EP01.story.view.chipGroups[0].getWorldPosition(new THREE.Vector3()).toArray()")
  action('ji','release');decomp=[]
  for _ in range(8):
   s=f.evaluate("()=>EP01.firstLive.step(.075)");proof=f.evaluate("()=>EP01.world.hooks.catRig.firstPressProof()");assert proof and proof['contact'] and proof['rootShift']<1e-9 and proof['penetrationArea']<=1e-12;decomp.append({'amount':s['pawPressAmount'],'proof':proof});assert not s['pawPressed']
  checkpoints['real_release_contact_proofs']=decomp;s=checkpoint('actual_wind_paused');p1=f.evaluate("()=>EP01.story.view.chipGroups[0].getWorldPosition(new THREE.Vector3()).toArray()")
  assert s['first']['state']=='winding' and s['first']['wind']==before and s['first']['windPaused'] and math.dist(p0,p1)<1e-7 and not s['rule']['chipsIn'],(p0,p1,s['first']);capture_near('first-wind-paused',p1,(.04,.04,.055));action('aye','loadBack',False)
  action('ji','hold');tick(1.6);assert state()['first']['state']=='onAxle';action('aye','loadBack');tick(3)
  for id in ['chen','zhou','ji']:action(id,'release')
  move('cheng','green',100);action('aye','gripAxle');tick(1);move('aye','green',100);action('aye','release');move('aye','chip',18);action('aye','takeChip');assert not state()['rule']['chipsIn']
  move('zhou','green',100);f.evaluate("()=>EP01.invoke('ep01:live:receiver','aye')");move('zhou','finalMeet',15);f.evaluate("()=>EP01.invoke('ep01:live:receiver','zhou')");action('aye','passChip');tick(.45);assert state()['first']['owner']=='zhou' and not state()['rule']['chipsIn'];move('zhou','slot',18);action('zhou','deposit');tick(.6);s=checkpoint('first_local_slot');assert s['rule']['chips']==[True,False,False];verify_slot(1)
 def second_local():
  assert f.evaluate("()=>EP01.invoke('ep01:live:startDesk')");assert checkpoint('desk_local_start')['rule']['chips']==[False,False,False]
  # Lin actually walks into the path from a clear side using canvas input.
  click_walk('lin',[4.13,1.68]);click_walk('lin',[3.80,1.68]);click_walk('lin',[3.80,1.454]);
  action('zhou','deskTail');tick(3);action('zhou','deskHold');move('ji','deskTail',15);action('ji','deskTighten');
  for _ in range(24):
   s=tick(.5)
   if s['second'].get('slipBlocked'):break
  assert s['second'].get('slipBlocked'),s;before=s['spool']['p'];tick(1);assert state()['spool']['p']==before;checkpoint('desk_actual_blocked');capture('desk-actual-blocked','desk_mechanism');move('lin','desk',30);tick(12);assert state()['second']['stage']=='risk'
  for id in ['zhou','ji']:action(id,'release')
  move('aye','deskDrive',20);action('aye','deskPush');tick(2.5);assert state()['second']['stage']=='safe';move('aye','desk',20);move('ji','deskDrive',20);action('ji','deskUnwind');tick(.45);s=checkpoint('desk_actual_partial_turn');assert 0<s['second']['turns']<2;s0=s['second']['turns'];stand=s['players']['ji']['p'];action('ji','release');tick(.6);assert state()['second']['turns']==s0;s=checkpoint('desk_actual_full_envelope_station');assert s['players']['ji']['p']==stand;env=f.evaluate("()=>EP01.firstLive.controller.crankReachEnvelope(EP01.firstLive.controller.actors.ji.p)");assert env<=.017,env;checkpoints['desk_actual_full_envelope_m']=env;assert s['second']['turns']==s0;action('ji','deskUnwind');q=f.evaluate('''()=>{let I=EP01.firstLive,V=EP01.story.view,rows=[];for(let i=0;i<60 && I.state().second.turns<2;i++){let s=I.step(.075),h=I.controller.hands.ji;if(h)rows.push({turn:s.second.turns,error:V.auditContact('ji',h.target,h.hand||'R')});}return {s:I.state(),rows}}''');checkpoints['desk_actual_full_turn_contacts']=q['rows'];write();assert q['s']['second']['stage']=='marked' and q['rows'] and max(r['error'] for r in q['rows'])<=.002,q;move('ji','deskTail',20);
  move('chen','deskBuckle',20);action('chen','deskFlip');tick(2);s=state();
  if s['second']['stage']!='flipped':
   assert 0<s['second']['flip']<1;s0=s['second']['flip'];tick(1);assert state()['second']['flip']==s0;checkpoint('desk_actual_flip_pause');move('ji','deskTail',20);action('chen','deskFlip');tick(2)
  assert state()['second']['stage']=='flipped';move('chen','desk',20);move('ji','deskTail',20);action('ji','deskGuide');move('aye','deskDrive',20);action('aye','deskHaul');tick(7);action('ji','release');before=state()['second']['p'];tick(1);assert state()['second']['p']==before;action('ji','deskGuide');action('aye','deskHaul');tick(38);s=checkpoint('desk_actual_loaded');assert s['second']['state']=='onAxle' and not s['rule']['chipsIn'];action('ji','release');action('aye','gripAxle');tick(2);move('aye','green',160);action('aye','release');move('aye','secondChip',18);action('aye','takeSecond');move('aye','secondSlot',18);action('aye','depositSecond');tick(.8);s=checkpoint('desk_local_slot');assert s['rule']['chips']==[False,True,False];verify_slot(2)
 try:
  mode=os.environ.get('EP01_LOCAL','both');
  if mode in ('both','first'):first_local()
  if mode in ('both','desk'):second_local()
  assert not errs,errs;print('PASS actual local paired mechanisms with public interruptions and physical slots',mode,flush=True)
 except Exception:
  try:checkpoint('failure');capture('failure-review','whole')
  except Exception:pass
  raise
 finally:
  write();b.close()
