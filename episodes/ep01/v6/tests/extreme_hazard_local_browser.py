"""Actual independent third rehearsal; no prior chips or score bypass.
Public EP01.invoke and deterministic public observed step only. No state injection.
Example EP01_ROOT=http://127.0.0.1:8799 CHROMIUM=/tmp/chromium131/chromium python tests/free_order_permutation_browser.py
"""
from pathlib import Path
from playwright.sync_api import sync_playwright
import json,os,math,base64,time
ROOT=os.environ.get('EP01_ROOT','http://127.0.0.1:8799')
OUT=Path(os.environ.get('EP01_OUT','/tmp/ep01qa-extreme-hazard'));OUT.mkdir(exist_ok=True)
ORDER=os.environ.get('EP01_ORDER','321'); assert sorted(ORDER)==list('123')
RESCUE=os.environ.get('EP01_RESCUE','0')=='1'

history=[];samples=[];errs=[];checkpoints={}
def write():
 (OUT/'extreme-hazard-local-proof.json').write_text(json.dumps({'actions':history,'contactSamples':samples,'checkpoints':checkpoints,'pageErrors':errs,'scope':'independent third rescue/ownership negative rehearsal, no chips awarded or director/state injection','order':ORDER},ensure_ascii=False,indent=2))
def dist(a,b):return math.hypot(a[0]-b[0],a[1]-b[1])
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM','/tmp/chromium131/chromium'),headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
 p=b.new_page(viewport={'width':800,'height':450});p.on('pageerror',lambda e:errs.append(str(e)))
 p.add_init_script('window.requestAnimationFrame=()=>0;window.cancelAnimationFrame=()=>{};')
 p.goto(ROOT+'/#ep01',wait_until='domcontentloaded')
 p.wait_for_function("()=>[...document.querySelectorAll('iframe')].some(f=>{try{return f.contentWindow.EP01?.ready}catch{return false}})",timeout=120000,polling=100)
 f=next(fr for fr in p.frames if '/episodes/ep01/v6/index.html' in fr.url)
 f.goto(ROOT+'/episodes/ep01/v6/index.html?qa=1');f.wait_for_function('()=>window.EP01?.ready',timeout=120000,polling=100)
 meta=f.evaluate("()=>({morph:EP01.catMorph,catMaterial:EP01.catMaterial,lighting:EP01.lightingQuality?.grade,details:EP01.residentialDetails,door:EP01.entryDoor.state()})")
 assert meta['lighting']==3 and meta['details']['ok'] and meta['catMaterial']['ok'] and meta['morph'] and meta['morph']['protectedSkinUnchanged'] is True and meta['morph']['ruffSurfaceV3'] is True and meta['morph']['combinedSHA256']=='8abe117233b3d1735c62ada0a107f1f48799580b61120b4668fc712a3cac4461' and meta['door']['degrees']==0,meta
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

 try:
  assert f.evaluate("()=>EP01.invoke('ep01:live:startThird')")
  assert checkpoint('zero_start')['rule']['chips']==[False,False,False]
  action('aye','cupSight',False);action('ji','loopAbility',False);action('cheng','cupSight');action('cheng','skillStop');action('cheng','cupSight',False)
  assert state()['players']['cheng']['charges']==2
  action('ji','loopAbility');tick(.075);action('ji','skillStop');tick(1.5)
  s=checkpoint('actual_ring_abort');assert not s['third']['loop']['seated'] and not s['skill'] and s['players']['ji']['charges']==2,s['third']['loop']
  action('ji','loopAbility');tick(3);s=checkpoint('real_ring_recovered');assert s['third']['loop']['seated'] and not s['skill'] and s['players']['ji']['charges']==2
  action('cheng','loanShoe');action('cheng','loanShoe',False);move('ji','thirdShoeMeet',16);action('ji','loanPad');tick(.8);action('ji','loanPad',False)
  move('aye','thirdShoeMeet',16);action('cheng','tossShoe');action('aye','catchShoe',False);tick(.8)
  s=checkpoint('shoe_actual_landing');sh=s['third']['shoe'];assert sh.get('caught') and sh.get('footProof',{}).get('caught') or sh.get('groundProof',{}).get('grounded'),sh
  move('aye','thirdShoePick',12);action('aye','catchShoe');assert state()['third']['shoe']['holder']=='aye';action('aye','catchShoe',False);action('aye','gripAxle',False)
  # Exercise a cross-fixture free choice while carrying the real borrowed shoe.
  move('aye','desk',100);move('aye','safeToe',30);assert state()['rule']['outCount']==0
  action('aye','dangerToe');tick(1.5);s=checkpoint('hazard_real_sole');assert s['rule']['outCount']==1 and s['lastHazard']['id']=='aye' and s['lastHazard']['foot']['clearance']<0,s
  sh=s['third']['shoe'];assert not sh['holder'] and sh['detached'] and not sh['caught'],sh
  action('aye','catchShoe',False);action('aye','pressRescue',False);action('aye','exitPod',False)
  for i in range(12):
   sh=state()['third']['shoe']
   if not sh.get('flight') and not sh.get('unsettled') and not sh.get('verifyLanding'):break
   tick(.3)
  sh=checkpoint('actual_hazard_landing')['third']['shoe'];assert sh.get('groundProof',{}).get('grounded') and not sh.get('holder') and not sh.get('flight') and not sh.get('unsettled'),sh
  ground=f.evaluate("()=>{let I=EP01,sh=I.firstLive.state().third.shoe,m=I.story.view.shoes.chengR.prop,b=new THREE.Box3().setFromObject(m,true);return{bottom:b.min.y,world:sh.world,visible:m.visible,surface:I.story.view.thirdView.groundShoeContact(sh.world),legal:EP01Space.beltClearance([sh.world[0],sh.world[2]])}}")
  assert ground['visible'] and ground['surface']['grounded'] and ground['legal']>=.008,ground;checkpoints['ground_mesh_support']=ground;write();capture_near('hazard-actual-ground-shoe',sh['world'],(.03,.03,.04))
  move('chen','desk',100);move('chen','lever',25);action('chen','pressRescue');tick(2.5);assert state()['rule']['rescue']['progress']>1;action('chen','release');assert state()['rule']['rescue']['progress']==0
  action('chen','pressRescue');tick(44.6);assert state()['rule']['outCount']==1;tick(.9);s=checkpoint('actual_rescue_45');assert s['rule']['outCount']==0 and s['rule']['rescue']['completed']==1 and s['pod']['green'];assert not s['rule']['chipsIn']
  tick(2);move('chen','desk',25);action('aye','exitPod');tick(3.5);assert not state()['pod']['occupants'].get('aye')
  move('aye','thirdShoePick',35);action('aye','catchShoe');s=checkpoint('actual_hazard_pickup');assert s['third']['shoe']['holder']=='aye' and s['rule']['chips']==[False,False,False] and s['resource']['ok'];assert not errs,errs
  assert not f.evaluate("()=>EP01.invoke('ep01:chip:3')")
  print('PASS actual local skill abort/retry, hand occupancy, sole crossing, real ground shoe, 45s rescue and actual re-pick; no chips',s['rule']['elapsed'],flush=True)
 except Exception:
  try:checkpoint('failure');capture('failure-review','whole')
  except Exception:pass
  raise
 finally:
  write();b.close()
