"""Actual public portal session: one reset at game start, all movements and
mechanic actions via public EP01.invoke, deterministic public step only.
No direct state writes, driver injection, director scoring, or local resets.
Example EP01_ROOT=http://127.0.0.1:8799 CHROMIUM=/tmp/chromium131/chromium python tests/continuous_three_final_browser.py
"""
from pathlib import Path
from playwright.sync_api import sync_playwright
import json,os,math,base64
ROOT=os.environ.get('EP01_ROOT','http://127.0.0.1:8799')
OUT=Path(os.environ.get('EP01_OUT','/tmp/ep01qa-three-final'));OUT.mkdir(exist_ok=True)
history=[];samples=[];errs=[];checkpoints={}
def write():
 (OUT/'continuous-three-final-proof.json').write_text(json.dumps({'actions':history,'contactSamples':samples,'checkpoints':checkpoints,'pageErrors':errs,'scope':'one full-start game, all three real mechanism chains and six palms; no director or state injection'},ensure_ascii=False,indent=2))
def dist(a,b):return math.hypot(a[0]-b[0],a[1]-b[1])
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM','/tmp/chromium131/chromium'),headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
 p=b.new_page(viewport={'width':800,'height':450});p.on('pageerror',lambda e:errs.append(str(e)))
 p.add_init_script('window.requestAnimationFrame=()=>0;window.cancelAnimationFrame=()=>{};')
 p.goto(ROOT+'/#ep01',wait_until='domcontentloaded')
 p.wait_for_function("()=>[...document.querySelectorAll('iframe')].some(f=>{try{return f.contentWindow.EP01?.ready}catch{return false}})",timeout=120000,polling=100)
 f=next(fr for fr in p.frames if '/episodes/ep01/v6/index.html' in fr.url)
 f.goto(ROOT+'/episodes/ep01/v6/index.html?qa=1');f.wait_for_function('()=>window.EP01?.ready',timeout=120000,polling=100)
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
   # Preserve this actual session (no reset). A human/QA operator may
   # choose public legal navigation/interaction from the recorded obstacle.
   key='blocked_%d'%len(history);checkpoints[key]=s;write()
   relay=OUT/'recovery.json';print('PAUSED_ACTUAL_SESSION',key,'waiting for public recovery action file',str(relay),flush=True)
   deadline=time.monotonic()+180
   while time.monotonic()<deadline and not relay.exists():time.sleep(.25)
   if relay.exists():
    instructions=json.loads(relay.read_text());relay.unlink()
    if instructions.get('abort'):raise AssertionError(row)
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
    if instructions.get('retry',True):return action(id,op,True,value)
    # Optional navigation failure may be superseded by a physically
    # verified alternative. Record it explicitly; subsequent assertions
    # still must prove all actual contacts, locations and scores.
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
  raise AssertionError({'routeBlocked':id,'operation':op,'observed':r})
 def verify_slot(i):
  v=f.evaluate("(i)=>{let V=EP01.story.view,T=THREE,chip=V.chipGroups[i-1],a=EP01Story.anchors.slot[i-1];chip.updateWorldMatrix(true,true);return{world:chip.getWorldPosition(new T.Vector3()).toArray(),anchor:a,y:EP01Layout.GREEN_MAT.h+.0012}}",i)
  assert dist([v['world'][0],v['world'][2]],v['anchor'])<1e-6 and abs(v['world'][1]-v['y'])<.001,v
  history.append({'physicalSlot':i,**v});write()
 def capture(name,station):
  if os.environ.get('CAPTURE','1')!='1':return
  d=f.evaluate("(k)=>{EP01.invoke('ep01:review:'+k);return EP01.capture()}",station)
  (OUT/(name+'.png')).write_bytes(base64.b64decode(d.split(',')[1]))
 try:
  assert f.evaluate("()=>EP01.invoke('ep01:live:startFull')")
  checkpoint('full_start');action('aye','gripAxle',False);tick(11.1);action('zhou','takePhysicalKey',False);action('zhou','pressOwnPalm',False)
  action('aye','gripAxle');tick(1)
  action('aye','sofa');tick(3)
  for id in ['cheng','chen','zhou','ji','lin']:
   action(id,'sofa');tick(3)
  s=wait_idle(['aye','zhou','cheng','ji','chen','lin'],90)
  assert dist(s['spool']['p'],[-3.82,.35])<.002,s
  sofa_feet=f.evaluate("()=>Object.fromEntries(EP01Story.ids.map(id=>[id,id==='lin'?[-3.825,.438]:EP01Story.at(id,71).p]))")
  action('aye','release')
  for id in ['aye','cheng','chen','zhou','ji','lin']:
   if dist(state()['players'][id]['p'],sofa_feet[id])>.002:
    action(id,'sofa');wait_idle([id],12)
  s=state()
  for id,v in s['players'].items():assert dist(v['p'],sofa_feet[id])<.002,(id,v,sofa_feet[id])
  checkpoint('six_at_sofa')
  action('aye','lift');action('cheng','flip');tick(3)
  action('cheng','sight');action('cheng','skillStop')
  action('chen','hold');action('zhou','hold');action('ji','hold')
  action('cheng','reflector');tick(5);action('cheng','light')
  for _ in range(25):
   s=tick(3)
   if s['pawPressed']:break
  assert s['pawPressed'] and s['reflection']['cosine']>.99999,s
  checkpoint('real_paw')
  action('aye','probeIn');tick(.9);action('ji','release');tick(.15)
  s=state();assert s['spool']['paused'];before=s['spool']['p'];tick(.9);assert before==state()['spool']['p']
  action('ji','hold');action('aye','probeIn');tick(3)
  assert state()['probeIn']
  action('aye','probeBack');tick(3);assert state()['probeDone'] and state()['rule']['chipsIn']==0
  action('aye','loadIn');tick(4);assert state()['first']['state']=='onAxle' and state()['rule']['chipsIn']==0
  action('aye','loadBack');tick(3)
  action('aye','gripAxle',False)
  for id in ['chen','zhou','ji']:action(id,'release')
  action('aye','gripAxle');tick(1);action('aye','green')
  wait_idle(['aye'],90);action('aye','release');action('aye','chip');ensure_arrived('aye','chip',18);action('aye','takeChip')
  action('zhou','green');wait_idle(['zhou'],90)
  # The actual resting axle may occupy Aye's nominal gather mark. The
  # receiver approaches the real holder on a physically reachable route.
  s=state()
  if dist(s['players']['aye']['p'],s['players']['zhou']['p'])>.041:
   f.evaluate("()=>EP01.invoke('ep01:live:receiver','aye')")
   action('zhou','finalMeet');ensure_arrived('zhou','finalMeet',18)
  assert dist(state()['players']['aye']['p'],state()['players']['zhou']['p'])<=.044
  f.evaluate("()=>EP01.invoke('ep01:live:receiver','zhou')");action('aye','passChip');tick(.5)
  assert state()['first']['owner']=='zhou' and state()['rule']['chipsIn']==0
  action('zhou','slot');tick(3);action('zhou','deposit');tick(.45)
  s=checkpoint('first_actual_slot');assert s['rule']['chipsIn']==1 and s['rule']['chips'][0] and s['first']['state']=='slotted';verify_slot(1);capture('first-slot','slots')
  action('zhou','deposit',False)
  assert not f.evaluate("()=>EP01.invoke('ep01:chip:2')")
  action('aye','axle');tick(3);action('aye','gripAxle');tick(1)
  action('aye','desk')
  s=wait_idle(['aye'],190)
  assert s['spool']['holder']=='aye' and dist(s['spool']['p'],[4.08,1.58])<.09,s
  # Complete the real docking and let the carrier leave its temporary
  # docking foot before others occupy the nearby work positions.
  action('aye','release');action('aye','desk');wait_idle(['aye'],18)
  for id in ['zhou','cheng','lin','chen','ji']:
   action(id,'desk');tick(3)
  s=wait_idle(['aye','zhou','cheng','ji','chen','lin'],190)
  checkpoints['six_at_desk']=s;write()
  assert s['rule']['chipsIn']==1 and s['first']['state']=='slotted' and not s['spool']['holder']
  assert dist(s['spool']['p'],[4.08,1.58])<.09
  for id,v in s['players'].items():assert dist(v['p'],[4.08,1.58])<.10,(id,v)
  capture('desk-arrival','desk_mechanism')
  action('chen','deskFlip',False)
  action('zhou','deskTail');tick(1.5);action('zhou','deskHold')
  action('ji','deskTail');tick(6);action('ji','deskTighten')
  tick(2);action('zhou','release');before=state()['spool']['p'];tick(2);assert before==state()['spool']['p']
  action('zhou','deskHold');tick(14);assert state()['second']['stage']=='risk'; capture('second-risk','desk_mechanism')
  action('zhou','release');action('ji','release')
  action('aye','deskDrive');tick(11);action('aye','deskPush');tick(2.5);assert state()['second']['stage']=='safe'
  action('aye','safeToe');tick(2);action('aye','dangerToe');tick(1.5);assert state()['rule']['outCount']==1
  action('zhou','pressRescue',False)
  action('ji','deskDrive');tick(12);action('ji','deskUnwind');tick(1.2);action('ji','release')
  u=state()['second']['turns'];assert 0<u<2;tick(2);assert state()['second']['turns']==u
  action('ji','deskUnwind');tick(3);assert state()['second']['stage']=='marked'
  action('zhou','lever');tick(6);action('zhou','pressRescue');tick(2);action('zhou','release');assert state()['rule']['rescue']['progress']==0
  action('zhou','desk');tick(5);action('chen','lever');tick(6);action('chen','pressRescue');tick(46);assert state()['rule']['outCount']==0;tick(2)
  action('chen','desk');tick(6);action('aye','exitPod');tick(3);assert not state()['pod']['occupants'].get('aye')
  checkpoint('second_actual_rescue');capture('rescue-open','rescue')
  action('chen','deskBuckle');tick(12);action('chen','deskFlip');tick(2);assert state()['second']['stage']=='flipped'
  action('ji','deskTail');tick(12);action('ji','deskGuide');action('aye','deskDrive');tick(12);action('aye','deskHaul');tick(7)
  action('ji','release');pos=state()['second']['p'];tick(2);assert pos==state()['second']['p']
  action('ji','deskGuide');action('aye','deskHaul');tick(34);assert state()['second']['state']=='onAxle'
  assert state()['rule']['chipsIn']==1;checkpoint('second_actual_loaded');capture('second-loaded','desk_mechanism')
  action('ji','release');action('chen','desk');wait_idle(['chen'],18);action('aye','gripAxle');tick(2);action('aye','green');wait_idle(['aye'],180)
  action('aye','release');action('aye','secondChip');ensure_arrived('aye','secondChip',18);action('aye','takeSecond')
  action('aye','secondSlot');tick(4);action('aye','depositSecond');tick(.8)
  s=checkpoint('second_actual_slot');assert s['rule']['chipsIn']==2 and s['rule']['chips'][0] and s['rule']['chips'][1] and not s['rule']['chips'][2]
  assert s['first']['state']=='slotted' and s['second']['state']=='slotted' and s['mode']=='full'
  assert s['rule']['elapsed']>checkpoints['first_actual_slot']['rule']['elapsed']
  assert s['players']['cheng']['charges']==checkpoints['first_actual_slot']['players']['cheng']['charges']==2
  assert not errs,errs;verify_slot(2);capture('two-actual-slots','slots')
  print('PASS same actual game to second slot',s['rule']['elapsed'],flush=True)
  # Third trip: the prior game still has one physical axle, one cat, all
  # actors at their actual prior locations. No local-stage restart.
  Z={'aye':[.922,1.554],'zhou':[.958,1.554],'cheng':[.808,1.394],'ji':[1.435,1.603],'chen':[.922,1.626],'lin':[.958,1.626]}
  def move(id,op,limit=160):
   action(id,op);return ensure_arrived(id,op,limit)
  def group_to(op,ids,targets,limit=160):
   for id in ids:
    if dist(state()['players'][id]['p'],targets[id])<.003:continue
    action(id,op,None);tick(3)
   after=wait_idle(ids,limit)
   # Legitimate retry after static/moving teammate blockage. No position
   # writes and no empty-queue == arrival assumption.
   for j in range(2):
    missed=[id for id in ids if dist(after['players'][id]['p'],targets[id])>.003]
    if not missed:break
    for id in missed:
     action(id,op,None);after=wait_idle([id],limit)
   return state()
  move('aye','axle',8);action('aye','gripAxle');tick(1)
  action('aye','thirdZone');s=wait_idle(['aye'],180)
  assert s['spool']['holder']=='aye' and dist(s['spool']['p'],[.94,1.59])<.14,s
  action('aye','release')
  if dist(state()['players']['aye']['p'],Z['aye'])>=.008:move('aye','thirdZone',18)
  s=group_to('thirdZone',['zhou','lin','chen','ji','cheng'],Z,160)
  for id in ['zhou','lin','chen','ji','cheng']:
   if dist(state()['players'][id]['p'],Z[id])>=.008:move(id,'thirdZone',18)
  s=state()
  for id,v in s['players'].items():assert dist(v['p'],Z[id])<.008,(id,v,Z[id])
  checkpoint('third_arrival');capture('third-arrival','cup')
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
  assert s['third']['seen'] and s['players']['cheng']['charges']==2,s
  o=s['third']['optics'];assert o['cosine']>.9999 and o['directDistance']<=.5
  if s['skill']:action('cheng','skillStop')
  action('ji','loopAbility');tick(3)
  s=checkpoint('third_real_ring');assert s['third']['loop']['seated'] and not s['skill'] and s['players']['ji']['charges']==2,s
  action('cheng','loanShoe');move('ji','thirdShoeMeet',16);action('ji','loanPad');tick(.8)
  move('aye','thirdShoeMeet',16);action('cheng','tossShoe');tick(.8)
  move('aye','thirdShoePick',10);action('aye','catchShoe')
  move('aye','thirdLight',10);action('aye','shineShoe');tick(1)
  assert state()['third']['paw']<.1
  checkpoint('third_real_light');capture('third-light','cat')
  action('aye','thirdPull',False);move('chen','thirdHook',75);action('chen','testSnag',None)
  for i in range(4):
   if state()['third']['hook']['caught']:break
   move('chen','thirdHook',8);action('chen','testSnag',None)
  assert state()['third']['hook']['caught'],'actual lace never reaches keeper'
  action('chen','green',False);checkpoint('third_real_lace_caught');capture('third-caught','hook')
  move('aye','thirdHook',75);action('aye','laceUnlock',False)
  action('aye','wristPull');action('aye','freeWrist');move('aye','thirdHook',8)
  action('aye','laceUnlock');tick(1.5);assert state()['third']['hook']['released']
  checkpoint('third_real_lace_released');capture('third-released','hook')
  move('aye','thirdPullPoint',75);move('chen','thirdPullPoint',75)
  action('aye','shineShoe');tick(3);action('chen','thirdHold')
  action('aye','thirdPull');tick(.35);action('chen','release')
  pos=state()['third']['p'];tick(1);assert state()['third']['p']==pos
  action('chen','thirdHold');action('aye','thirdPull');tick(4);assert state()['third']['pulses']==1
  action('aye','thirdPull');tick(4);assert state()['third']['pulses']==2
  action('aye','thirdPull');tick(4)
  s=checkpoint('third_real_on_axle');assert s['third']['state']=='onAxle' and s['rule']['chipsIn']==2
  capture('third-loaded','cat')
  action('chen','release');move('cheng','thirdShoeMeet',20);action('aye','returnShoe');tick(.6)
  action('cheng','wearShoe');move('ji','thirdPad',20);action('ji','returnPad')
  assert not state()['third']['shoe']['detached'] and not state()['third']['shoe']['jiPad']
  move('aye','axle',8);action('aye','gripAxle');tick(2)
  move('aye','green',160);action('aye','release');move('aye','thirdChip',8);action('aye','takeThird')
  move('aye','thirdSlot',8);action('aye','depositThird');tick(.7)
  s=checkpoint('third_actual_slot')
  assert s['rule']['chips']==[True,True,True] and s['third']['state']=='slotted',s
  assert s['rule']['keyReady'] and not s['rule']['keyTakenBy'];verify_slot(3);capture('three-real-slots','slots')
  # Everyone, including the six actors at the real third trip locations,
  # walks to the green mat. No director or fixture final placement.
  GREEN=f.evaluate("()=>Object.fromEntries(EP01Story.ids.map(id=>[id,EP01Story.at(id,477).p]))")
  s=group_to('green',['zhou','lin','chen','ji','cheng'],GREEN,175)
  for id in ['zhou','lin','chen','ji','cheng']:
   assert dist(s['players'][id]['p'],GREEN[id])<.045,(id,s['players'][id])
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
   move(id,'finalPalm',12);action(id,'pressOwnPalm');tick(.5)
  s=checkpoint('six_actual_palms');assert s['rule']['phase']=='success' and all(x is not None for x in s['rule']['palms'].values()),s
  assert s['rule']['chips']==[True,True,True] and s['mode']=='full' and s['players']['cheng']['charges']==2
  success=s['rule']['elapsed'];tick(1);assert state()['rule']['elapsed']==success and success<=1800
  assert not errs,errs;capture('six-real-palms','slots')
  print('PASS actual full-start 1→2→3→key→six palms, no reset',success,flush=True)
 except Exception:
  try:checkpoint('failure');capture('failure-review','whole')
  except Exception:pass
  raise
 finally:
  write();b.close()
