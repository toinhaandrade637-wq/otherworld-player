"""Actual public portal session: one reset at game start, all movements and
mechanic actions via public EP01.invoke, deterministic public step only.
No direct state writes, driver injection, director scoring, or local resets.
Example EP01_ROOT=http://127.0.0.1:8799 CHROMIUM=/path/to/chromium python tests/free_order_permutation_browser.py
"""
from pathlib import Path
from tempfile import gettempdir
from playwright.sync_api import sync_playwright
import json,os,math,base64,time
ROOT=os.environ.get('EP01_ROOT','http://127.0.0.1:8799')
OUT=Path(os.environ.get('EP01_OUT',str(Path(gettempdir()) / "ep01qa-free-order")));OUT.mkdir(exist_ok=True,parents=True)
ORDER=os.environ.get('EP01_ORDER','213'); assert ORDER in ('213','231')
RESCUE=os.environ.get('EP01_RESCUE','0')=='1'
OUT=OUT/ORDER;OUT.mkdir(exist_ok=True,parents=True)
history=[];samples=[];errs=[];checkpoints={}
def write():
 (OUT/'continuous-three-final-proof.json').write_text(json.dumps({'actions':history,'contactSamples':samples,'checkpoints':checkpoints,'pageErrors':errs,'scope':'one full-start game, requested free-order permutation and six palms; no director or state injection','order':ORDER},ensure_ascii=False,indent=2))
def dist(a,b):return math.hypot(a[0]-b[0],a[1]-b[1])
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM') or None,headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
 p=b.new_page(viewport={'width':int(os.getenv('EP01_VIEW_WIDTH','800')),'height':int(os.getenv('EP01_VIEW_HEIGHT','450'))});p.on('pageerror',lambda e:errs.append(str(e)))
 p.add_init_script('window.requestAnimationFrame=()=>0;window.cancelAnimationFrame=()=>{};')
 p.goto(ROOT+'/#ep01',wait_until='domcontentloaded')
 p.wait_for_function("()=>[...document.querySelectorAll('iframe')].some(f=>{try{return f.contentWindow.EP01?.ready}catch{return false}})",timeout=120000,polling=100)
 f=next(fr for fr in p.frames if '/episodes/ep01/v6/index.html' in fr.url)
 f.goto(ROOT+'/episodes/ep01/v6/index.html?qa=1');f.wait_for_function('()=>window.EP01?.ready',timeout=120000,polling=100)
 meta=f.evaluate("()=>({morph:EP01.catMorph,catMaterial:EP01.catMaterial,lighting:EP01.lightingQuality?.grade})")
 assert meta['lighting']==int(os.getenv('EP01_EXPECT_GRADE','3')) and meta['morph'] and meta['morph']['protectedSkinUnchanged'] is True,meta
 assert meta['morph'].get('ruffSurfaceV3') and meta['morph'].get('protectedV2bPositionsNormalsExact') and meta['morph'].get('legCoreV1PositionsExact'),meta
 if os.environ.get('EP01_EXPECT_CAT_SHA'):assert meta['morph'].get('deltaSHA256')==os.environ['EP01_EXPECT_CAT_SHA'],meta
 history.append({'actualDefaultCatAndGrade':meta});write()
 def state():return f.evaluate("()=>EP01.firstLive.state()")
 def action(id,op,expect=True,value=None):
  r=f.evaluate('''(v)=>{EP01.invoke('ep01:live:actor',v[0]);const I=EP01.firstLive,C=I.controller,V=EP01.story.view,id=v[0],op=v[1];let target=null,hand='R',diagnostic=null;
   try{if(op==='takeChip'||op==='gripAxle'||op==='deposit')target=C.targetFor(id,op);else if(op==='takeSecond'||op==='depositSecond')target=C.secondTarget(id,op);else if(['takeThird','depositThird','catchShoe','laceUnlock','wearShoe','returnPad'].includes(op)){target=C.thirdMechanism.target(id,op);if(['catchShoe','laceUnlock'].includes(op))hand='L'}}catch(_){}
   let a=EP01.invoke('ep01:live:'+op,v[2]??undefined),s=I.state();
   if(!a&&target){try{let rig=V.cast.native(V.actors[id]),feet={};for(let side of ['L','R']){let foot=rig['foot'+side];if(foot){foot.updateWorldMatrix(true,true);let b=new THREE.Box3().setFromObject(foot,true);feet[side]={min:b.min.toArray(),max:b.max.toArray()}}}diagnostic={target,hand,handWorld:V.cast.handWorld(V.actors[id],hand)?.toArray(),contactError:V.auditContact(id,target,hand),feet,axis:s.spool.p,axisYaw:s.spool.yaw,route:s.players[id].routeOutcome};}catch(e){diagnostic={target,error:String(e)}}}
   return{a,s,blocked:C.lastBlock,diagnostic,path:C.actors[id]?.path?.map(p=>p.slice())||[]}}''',[id,op,value]);s=r['s']
  row={'t':s['rule']['elapsed'],'id':id,'op':op,'success':r['a'],'expected':expect,'msg':s['message'],'stage':s['second']['stage'],'thirdStage':s.get('third',{}).get('stage'),'spool':s['spool']['p'],'p':s['players'][id]['p'],'count':s['rule']['chipsIn'],'blocked':r['blocked'],'diagnostic':r.get('diagnostic'),'plannedRoute':r.get('path',[])};history.append(row);print(row,flush=True);write()
  if 'resource' in s:assert s['resource']['ok'],s['resource']
  if expect is True and not r['a'] and os.environ.get('EP01_RECOVERY')=='1':
   instructions=pause_recovery(s,row)
   if instructions.get('retry',True):return action(id,op,True,value)
   history.append({'supersededPublicNavigation':row,'commands':instructions.get('commands',[])});write();return state()
  if expect is not None:assert r['a']==expect,row
  return s
 def tick(sec):
  q=f.evaluate("""(n)=>{let I=EP01.firstLive,V=EP01.story.view,ss=[],maxStep=0,minGap=Infinity,maxClockJump=0,resourceFailures=[],prev=I.state(),walking=Object.fromEntries(EP01Story.ids.map(id=>[id,0])),minGreen=Object.fromEntries(EP01Story.ids.map(id=>[id,Infinity])),shaftTravel=0;for(let i=0;i<n;i++){I.step(.075);let s=I.state(),ids=Object.keys(s.players);if(s.resource&&!s.resource.ok&&resourceFailures.length<5)resourceFailures.push({t:s.rule.elapsed,...s.resource});maxClockJump=Math.max(maxClockJump,s.rule.elapsed-prev.rule.elapsed);shaftTravel+=Math.hypot(s.spool.p[0]-prev.spool.p[0],s.spool.p[1]-prev.spool.p[1]);for(let id of ids){let a=s.players[id].p,b=prev.players[id].p;if(!s.pod.occupants[id]&&!prev.pod.occupants[id]){let delta=Math.hypot(a[0]-b[0],a[1]-b[1]);maxStep=Math.max(maxStep,delta);walking[id]+=delta;}minGreen[id]=Math.min(minGreen[id],Math.hypot(a[0]-EP01Story.anchors.green[0],a[1]-EP01Story.anchors.green[1]));for(let k of ids){if(k===id||s.pod.occupants[id]||s.pod.occupants[k])continue;let j=s.players[k].p;minGap=Math.min(minGap,Math.hypot(a[0]-j[0],a[1]-j[1]))}}if(i%12===0){let c=I.controller,hs=Object.entries(c.hands).filter(([id,h])=>h.action.startsWith('desk')||h.action.startsWith('third')||['pressRescue','wristPull','laceUnlock','returnShoe','depositThird','takePhysicalKey','handoffPhysicalKey','insertPhysicalKey','pressOwnPalm'].includes(h.action)).map(([id,h])=>({id,action:h.action,error:V.auditContact(id,h.target,h.hand||'R')}));if(hs.length)ss.push({t:s.rule.elapsed,stage:s.second.stage,spool:s.spool.p,chip:s.second.p,turns:s.second.turns,flip:s.second.flip,third:s.third?.stage,pulses:s.third?.pulses,paw:s.third?.pawAudit,hands:hs});}prev=s;}return{s:I.state(),ss,maxStep,minGap,maxClockJump,resourceFailures,walking,minGreen,shaftTravel}}""",round(sec/.075))
  s=q['s'];samples.extend(q['ss']);history.append({'tick':sec,'t':s['rule']['elapsed'],'players':s['players'],'phase':s['rule']['phase'],'count':s['rule']['chipsIn'],'stage':s['second']['stage'],'maxStep':q['maxStep'],'minGap':q['minGap'],'maxClockJump':q['maxClockJump'],'msg':s['message'],'spool':s['spool']['p'],'walkDistance':q['walking'],'minGreen':q['minGreen'],'shaftTravel':q['shaftTravel']});write()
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
  if os.environ.get('CAPTURE','1')!='1' or os.environ.get('CAPTURE_NAMES') and name not in os.environ['CAPTURE_NAMES'].split(','):return
  d=f.evaluate("(k)=>{if(k==='pod_hook')EP01.setCamera(k);else EP01.invoke('ep01:review:'+k);return EP01.capture()}",station)
  (OUT/(name+'.png')).write_bytes(base64.b64decode(d.split(',')[1]))
 def capture_near(name,target,offset=(.034,.035,.050)):
  if os.environ.get('CAPTURE','1')!='1' or os.environ.get('CAPTURE_NAMES') and name not in os.environ['CAPTURE_NAMES'].split(','):return
  d=f.evaluate("(v)=>{const I=EP01,c=I.camera,r=I.renderer,p=v[0],d=v[1];c.position.set(p[0]+d[0],p[1]+d[1],p[2]+d[2]);c.lookAt(...p);c.fov=45;c.near=.0003;c.updateProjectionMatrix();return I.capture()}",[target,list(offset)])
  (OUT/(name+'.png')).write_bytes(base64.b64decode(d.split(',')[1]))
 def move(id,op,limit=160):
  action(id,op);return ensure_arrived(id,op,limit)
 def group_to(op,ids,targets,limit=160,stagger=3,desk_initial=False):
  for id in ids:
   if dist(state()['players'][id]['p'],targets[id])<.003:continue
   action(id,op,None);tick(stagger)
  after=wait_idle(ids,limit)
  for j in range(3):
   missed=[id for id in ids if (desk_initial and after['players'][id].get('routeOutcome',{}).get('status')!='arrived') or (dist(after['players'][id]['p'],targets[id])>(.09 if op=='desk' else .003) and not(op=='green' and after['players'][id].get('routeOutcome',{}).get('alternate') and after['players'][id]['routeOutcome']['status']=='arrived' and dist(after['players'][id]['p'],targets[id])<.060))]
   if not missed:break
   for id in missed:
    action(id,op,None);after=wait_idle([id],limit)
  if desk_initial:
   for id in ids:
    if after['players'][id].get('routeOutcome',{}).get('status')!='arrived':
     require_state(lambda x:x['players'][id].get('routeOutcome',{}).get('status')=='arrived','initial desk true arrival '+id)
  return state()
 IDS=['aye','zhou','cheng','ji','chen','lin']
 GREEN=f.evaluate("()=>Object.fromEntries(EP01Story.ids.map(id=>[id,EP01Story.at(id,477).p]))")
 SOFA=f.evaluate("()=>Object.fromEntries(EP01Story.ids.map(id=>[id,id==='lin'?[-3.825,.438]:EP01Story.at(id,71).p]))")
 DESK=f.evaluate("()=>Object.fromEntries(EP01Story.ids.map(id=>[id,EP01Story.at(id,630).p]))")
 THIRD={'aye':[.922,1.554],'zhou':[.958,1.554],'cheng':[.808,1.394],'ji':[1.435,1.603],'chen':[.922,1.626],'lin':[.958,1.626]}
 def regroup():
  s=group_to('green',['zhou','lin','chen','ji','cheng','aye'],GREEN,185)
  assert all(dist(s['players'][id]['p'],GREEN[id])<.060 and s['players'][id].get('routeOutcome',{}).get('status')=='arrived' for id in IDS),s['players']
  return s
 def to_fixture(i):
  names={1:('dockSofa','sofa',SOFA,[-3.82,.35],.002),2:('dockDesk','desk',DESK,[4.032,1.558],.002),3:('dockThird','thirdZone',THIRD,[.944,1.583],.002)}
  dock,op,marks,inlet,tol=names[i]
  # The shared axle is at the actual green parking point after a prior slot.
  # Helpers start from their real previous fixture and may take a direct
  # surveyed route to the next; no forced regroup or reset between trips.
  s=state();assert s.get('resource',{}).get('ok') and s['resource']['cargo'] is None and s['resource']['binding'] is None
  transition_start=s;transition_index=len(history)
  if s['rule']['chipsIn'] or dist(s['players']['aye']['p'],s['spool']['p'])>.04:move('aye','axle',15)
  action('aye','gripAxle');tick(1.2)
  action('aye',dock);s=ensure_arrived('aye',dock,190)
  assert s['spool']['holder']=='aye' and dist(s['spool']['p'],inlet)<=tol,s
  action('aye','release')
  if dist(state()['players']['aye']['p'],marks['aye'])>.003:move('aye',op,15)
  departure={1:['cheng','chen','zhou','ji','lin'],2:['zhou','cheng','lin','chen','ji'],3:['zhou','lin','chen','ji','cheng']}[i]
  initial_desk=i==2 and transition_start['rule']['chipsIn']==0
  if initial_desk:departure=['ji','zhou','lin','cheng','chen']
  s=group_to(op,departure,marks,190,stagger=4.5 if initial_desk else 3,desk_initial=initial_desk)
  if initial_desk:
   assert all(s['players'][id]['routeOutcome']['status']=='arrived' for id in departure),s['players']
  for id in ['cheng','chen','zhou','ji','lin']:
   if dist(state()['players'][id]['p'],marks[id])>(.09 if i==2 else .003):move(id,op,18)
  s=state();assert all(dist(s['players'][id]['p'],marks[id])<(.012 if i!=2 else .10) for id in IDS),s['players']
  checkpoint('fixture_%d_arrival'%i)
  chunks=[x for x in history[transition_index:] if 'tick' in x]
  transition={'targetFixture':i,'fromClock':transition_start['rule']['elapsed'],'toClock':s['rule']['elapsed'],'players':{id:{'start':transition_start['players'][id]['p'],'end':s['players'][id]['p'],'travel':sum(x['walkDistance'][id] for x in chunks),'minDistanceToGreen':min(x['minGreen'][id] for x in chunks)} for id in IDS},'shaftTravel':sum(x['shaftTravel'] for x in chunks),'shaftStart':transition_start['spool']['p'],'shaftEnd':s['spool']['p']}
  history.append({'actualFixtureTransition':transition});write()
 def do_first(before_n,before_cheng):
  action('aye','lift');action('cheng','flip');tick(3)
  action('cheng','sight');action('cheng','skillStop');assert state()['players']['cheng']['charges']==before_cheng
  action('chen','hold');action('zhou','hold');action('ji','hold')
  action('cheng','reflector');tick(5);action('cheng','light')
  for _ in range(25):
   s=tick(3)
   if s['pawPressed']:break
  require_state(lambda x:x['pawPressed'] and x['reflection']['cosine']>.99999,'actual sofa paw and optical support')
  checkpoint('real_paw')
  action('aye','probeIn');tick(.9);action('ji','release');tick(.15)
  s=state();assert s['spool']['paused'];before=s['spool']['p'];tick(.9);assert before==state()['spool']['p']
  action('ji','hold');action('aye','probeIn');tick(3)
  assert state()['probeIn']
  action('aye','probeBack');tick(3);assert state()['probeDone'] and state()['rule']['chipsIn']==before_n
  action('aye','loadIn');tick(4);assert state()['first']['state']=='onAxle' and state()['rule']['chipsIn']==before_n
  action('aye','loadBack');tick(3)
  action('aye','gripAxle',False)
  for id in ['chen','zhou','ji']:action(id,'release')
  # Let the reflector worker clear the shared physical path.
  action('cheng','green',None);wait_idle(['cheng'],90)
  action('aye','gripAxle');tick(1);move('aye','green',100)
  action('aye','release');move('aye','chip',18);action('aye','takeChip')
  assert state()['first']['owner']=='aye' and state()['rule']['chipsIn']==before_n
  # Free order: the actual holder may deposit directly; canonical
  # two-person handoff has its separate real full-session proof.
  move('aye','slot',18);action('aye','deposit');tick(.45)
  s=checkpoint('first_actual_slot');assert s['rule']['chipsIn']==before_n+1 and s['rule']['chips'][0] and s['first']['state']=='slotted';verify_slot(1);capture('first-slot','slots')
  action('aye','deposit',False)
  assert not f.evaluate("()=>EP01.invoke('ep01:chip:2')")
 def do_second(before_n,before_cheng):
  action('chen','deskFlip',False)
  action('zhou','deskTail');tick(1.5);action('zhou','deskHold')
  action('ji','deskTail');tick(6);action('ji','deskTighten')
  tick(2);action('zhou','release');before=state()['spool']['p'];tick(2);assert before==state()['spool']['p']
  action('zhou','deskHold');tick(14);require_state(lambda x:x['second']['stage']=='risk','desk actual slip to risk'); capture('second-risk','desk_mechanism')
  action('zhou','release');action('ji','release')
  action('aye','deskDrive');tick(11);action('aye','deskPush');tick(2.5);require_state(lambda x:x['second']['stage']=='safe','desk actual safe push')
  if RESCUE:
   action('aye','safeToe');tick(2);action('aye','dangerToe');tick(1.5);assert state()['rule']['outCount']==1
   action('zhou','pressRescue',False)
  else:
   # Safe free-order solution: no player is forced to cross brown line.
   # Aye physically leaves the axle work space while Ji reverses the wrap.
   move('aye','desk',18);assert state()['rule']['outCount']==0
   action('zhou','pressRescue',False)
  action('ji','deskDrive');tick(12);action('ji','deskUnwind');tick(1.2);action('ji','release')
  u=state()['second']['turns'];assert 0<u<2;tick(2);assert state()['second']['turns']==u
  action('ji','deskUnwind');tick(3);require_state(lambda x:x['second']['stage']=='marked','actual two-turn desk mark')
  if RESCUE:
   action('zhou','lever');tick(6);action('zhou','pressRescue');tick(2);action('zhou','release');assert state()['rule']['rescue']['progress']==0
   action('zhou','desk');tick(5);action('chen','lever');tick(6);action('chen','pressRescue');tick(46);assert state()['rule']['outCount']==0;tick(2)
   action('chen','desk');tick(6);action('aye','exitPod');tick(3);assert not state()['pod']['occupants'].get('aye')
   checkpoint('second_actual_rescue');capture('rescue-open','rescue')
  else:
   assert state()['rule']['outCount']==0 and not state()['pod']['occupants'];checkpoint('second_safe_without_out')
   move('ji','deskTail',18)
  action('chen','deskBuckle');tick(12);action('chen','deskFlip');tick(2);require_state(lambda x:x['second']['stage']=='flipped','actual desk buckle flip')
  if RESCUE:move('ji','deskTail',18)
  action('ji','deskGuide');action('aye','deskDrive');tick(12);action('aye','deskHaul');tick(7)
  action('ji','release');pos=state()['second']['p'];tick(2);assert pos==state()['second']['p']
  action('ji','deskGuide');action('aye','deskHaul');tick(34);require_state(lambda x:x['second']['state']=='onAxle','actual second loaded')
  assert state()['rule']['chipsIn']==before_n;checkpoint('second_actual_loaded');capture('second-loaded','desk_mechanism')
  action('ji','release');action('chen','desk');wait_idle(['chen'],18);action('aye','gripAxle');tick(2);action('aye','green');wait_idle(['aye'],180)
  action('aye','release');action('aye','secondChip');ensure_arrived('aye','secondChip',18);action('aye','takeSecond')
  action('aye','secondSlot');tick(4);action('aye','depositSecond');tick(.8)
  s=checkpoint('second_actual_slot');assert s['rule']['chipsIn']==before_n+1 and s['rule']['chips'][1]
  assert s['second']['state']=='slotted' and s['mode']=='full'
  assert not errs,errs;verify_slot(2);capture('two-actual-slots','slots')
 def do_third(before_n,before_cheng):
  action('aye','cupSight',False);action('ji','loopAbility',False)
  action('cheng','cupSight',None)
  # The single actual cat may not have settled at the third paw until this
  # first attempt activates the third physical fixture. Wait for observed
  # readiness; only retry if the first request did not spend a charge.
  for _ in range(12):
   s=state()
   if s['third']['seen']:break
   tick(2);action('cheng','cupSight',None)
  s=checkpoint('third_real_cup')
  s=require_state(lambda x:x['third']['seen'] and x['players']['cheng']['charges']==before_cheng,'actual cup reflection without ability use')
  o=s['third']['optics'];assert o['cosine']>.9999 and o['directDistance']<=.5
  paw=s['third']['pawAudit'];assert paw['contact'] and paw['discGap'] is not None and abs(paw['discGap'])<=.00035 and paw['contactPatchArea']>0 and paw['penetrationArea']<=1e-12,paw
  checkpoint('third_exact_press');capture_near('third-exact-pressed-disc',paw['chipPoint'],(.037,.041,.052))
  if s['skill']:action('cheng','skillStop')
  action('ji','loopAbility');tick(3)
  s=checkpoint('third_real_ring');s=require_state(lambda x:x['third']['loop']['seated'] and not x['skill'] and x['players']['ji']['charges']==2,'actual physical ring seated without ability use')
  action('cheng','loanShoe');move('ji','thirdShoeMeet',16);action('ji','loanPad');tick(.8)
  move('aye','thirdShoeMeet',16);action('cheng','tossShoe');tick(.8)
  landing=checkpoint('third_actual_shoe_landing')['third']['shoe']
  if landing.get('caught'):
   assert landing.get('footProof') and landing['footProof'].get('caught') is True,landing
   # Round7: actual triangle contact holds on the foot, no move before
   # left-palm pickup. Explicitly capture actual support and no score.
   capture_near('actual-foot-supported-shoe',landing['world'],(.020,.017,.028))
   action('aye','thirdShoePick');action('aye','catchShoe')
  else:
   # A legitimate missed throw is a physical alternative: wait until
   # the shoe has settled on the floor, then walk to the real object.
   # This branch is clearly recorded and is NOT a foot-catch pass.
   for j in range(12):
    if not state()['third']['shoe'].get('flight') and not state()['third']['shoe'].get('unsettled'):break
    tick(.25)
   checkpoint('third_shoe_ground_fallback')
   assert not state()['third']['shoe'].get('flight') and not state()['third']['shoe'].get('unsettled'),state()['third']['shoe']
   move('aye','thirdShoePick',10);action('aye','catchShoe')
  move('aye','thirdLight',10);action('aye','shineShoe');tick(1)
  q=state()['third'];paw=q['pawAudit'];assert q['paw']<.1 and not paw['clear'] and paw['clearance']<=.006,paw
  checkpoint('third_exact_half');capture_near('third-exact-half-paw',paw.get('chipPoint') or [1.2,.009,1.68],(.040,.042,.055))
  checkpoint('third_real_light');capture('third-light','cat')
  action('aye','thirdPull',False);move('chen','thirdHook',75);action('chen','testSnag',None)
  for i in range(4):
   if state()['third']['hook']['caught']:break
   move('chen','thirdHook',8);action('chen','testSnag',None)
  require_state(lambda x:x['third']['hook']['caught'],'actual lace reaches keeper')
  action('chen','green',False);checkpoint('third_real_lace_caught');capture('third-caught','pod_hook')
  move('aye','thirdHook',75);action('aye','laceUnlock',False)
  action('aye','wristPull');action('aye','freeWrist');move('aye','thirdHook',8)
  action('aye','laceUnlock');tick(1.5);require_state(lambda x:x['third']['hook']['released'],'actual shoe lace unlock')
  checkpoint('third_real_lace_released');capture('third-released','pod_hook')
  move('aye','thirdPullPoint',75);move('chen','thirdPullPoint',75)
  action('aye','shineShoe');tick(3)
  q=require_state(lambda x:x['third']['pawAudit']['clear'] and x['third']['pawAudit']['clearance']>.006,'actual full-paw disc clearance')
  checkpoint('third_exact_clear');capture_near('third-exact-clear-paw',[q['third']['p'][0],.009,q['third']['p'][1]],(.05,.065,.07));action('chen','thirdHold')
  action('aye','thirdPull');tick(.35);action('chen','release')
  pos=state()['third']['p'];tick(1);assert state()['third']['p']==pos
  action('chen','thirdHold');action('aye','thirdPull');tick(4);require_state(lambda x:x['third']['pulses']==1,'actual third pulse 1')
  action('aye','thirdPull');tick(4);require_state(lambda x:x['third']['pulses']==2,'actual third pulse 2')
  action('aye','thirdPull');tick(4)
  s=require_state(lambda x:x['third']['state']=='onAxle' and x['rule']['chipsIn']==before_n,'actual third loaded, no slot score');checkpoint('third_real_on_axle')
  capture('third-loaded','cat')
  action('chen','release');move('cheng','thirdShoeMeet',20);action('aye','returnShoe');tick(.6)
  action('cheng','wearShoe');move('ji','thirdPad',20);action('ji','returnPad')
  assert not state()['third']['shoe']['detached'] and not state()['third']['shoe']['jiPad']
  move('aye','axle',8);action('aye','gripAxle');tick(2)
  move('aye','green',160);action('aye','release');move('aye','thirdChip',8);action('aye','takeThird')
  move('aye','thirdSlot',8);action('aye','depositThird');tick(.7)
  s=checkpoint('third_actual_slot')
  assert s['rule']['chipsIn']==before_n+1 and s['rule']['chips'][2] and s['third']['state']=='slotted',s
  assert s['rule']['keyReady']==(before_n==2) and not s['rule']['keyTakenBy'];verify_slot(3);capture('third-real-slot','slots')
 try:
  assert f.evaluate("()=>EP01.invoke('ep01:live:startFull')")
  checkpoint('full_start');action('aye','gripAxle',False);tick(11.1)
  action('zhou','takePhysicalKey',False);action('zhou','pressOwnPalm',False)
  ids_done=[]
  for number in map(int,ORDER):
   prior=state();n=prior['rule']['chipsIn'];before_cheng=prior['players']['cheng']['charges']
   assert n==len(ids_done)
   to_fixture(number)
   {1:do_first,2:do_second,3:do_third}[number](n,before_cheng)
   ids_done.append(number);s=checkpoint('permutation_step_'+str(len(ids_done)))
   expected=[i in ids_done for i in [1,2,3]]
   assert s['rule']['chips']==expected and s['rule']['keyReady']==all(expected),s
   for j,done in enumerate(expected,1):
    if done:verify_slot(j)
   assert s['resource']['ok'] and s['resource']['cargo'] is None and s['resource']['binding'] is None
   assert s['rule']['elapsed']>prior['rule']['elapsed']
   # Wrong/duplicate same-chip credit and director score not allowed.
   action('aye',{1:'deposit',2:'depositSecond',3:'depositThird'}[number],False)
   assert not f.evaluate("()=>EP01.invoke('ep01:chip:1')")
  GREEN=f.evaluate("()=>Object.fromEntries(EP01Story.ids.map(id=>[id,EP01Story.at(id,477).p]))")
  # Final eastern-desk departures lead from the open western side, with
  # 4.5s staggering to prevent queued group collisions on the long route.
  terminal_order=['chen','cheng','zhou','ji','lin'] if ORDER[-1]=='2' else ['zhou','lin','chen','ji','cheng']
  s=group_to('green',terminal_order,GREEN,190,stagger=4.5 if ORDER[-1]=='2' else 3)
  for id in ['zhou','lin','chen','ji','cheng']:
   assert dist(s['players'][id]['p'],GREEN[id])<.060 and s['players'][id].get('routeOutcome',{}).get('status')=='arrived',(id,s['players'][id])
  checkpoint('six_real_green')
  action('zhou','pressOwnPalm',False)
  for id in ['chen','aye','ji','cheng']:move(id,'finalPalm',12)
  move('zhou','finalKey',12);action('zhou','takePhysicalKey')
  assert not state()['rule']['keyTakenBy'];tick(.5);assert state()['rule']['keyTakenBy']=='zhou'
  f.evaluate("()=>EP01.invoke('ep01:live:receiver','zhou')");move('lin','finalMeet',10)
  f.evaluate("()=>EP01.invoke('ep01:live:receiver','lin')");action('zhou','handoffPhysicalKey');tick(.5)
  assert state()['rule']['keyTakenBy']=='lin';action('zhou','insertPhysicalKey',False)
  move('lin','finalLock',12);action('lin','insertPhysicalKey');assert not state()['rule']['keyInserted']
  tick(.6);assert state()['rule']['keyInserted']
  key=f.evaluate("()=>{const V=EP01.story.view,k=V.key,T=THREE;k.updateWorldMatrix(true,true);let tip=k.localToWorld(new T.Vector3(.0095,.001,0)).toArray(),a=EP01Story.anchors.lock;return{tip,target:[a[0],EP01Layout.GREEN_MAT.h+.003,a[1]],yaw:k.rotation.z}}")
  assert math.dist(key['tip'],key['target'])<.0008 and abs(key['yaw']+math.pi/2)<.01,key
  history.append({'actualKeyTip':key});write();checkpoint('actual_key_inserted');capture('actual-key','slots')
  for id in ['zhou','lin','cheng','ji','aye','chen']:
   move(id,'finalPalm',12);action(id,'pressOwnPalm')
   if id=='chen':
    palm=f.evaluate("()=>{let p=EP01Story.palms.chen;return[p[0],EP01Layout.GREEN_MAT.h+.0026,p[1]]}");capture_near('actual-last-palm-contact',palm,(.038,.036,.045))
   tick(.5)
  s=checkpoint('six_actual_palms');assert s['rule']['phase']=='success' and all(x is not None for x in s['rule']['palms'].values()),s
  assert s['rule']['chips']==[True,True,True] and s['mode']=='full' and s['players']['cheng']['charges']==2
  success=s['rule']['elapsed'];tick(1);assert state()['rule']['elapsed']==success and success<=1800
  assert not errs,errs;capture('six-real-palms','slots')
  print('PASS actual free order',ORDER,'→ key → six palms, no reset',success,flush=True)
 except Exception:
  try:checkpoint('failure');capture('failure-review','whole')
  except Exception:pass
  raise
 finally:
  write();b.close()
