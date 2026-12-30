"""Actual independent third rehearsal; no prior chips or score bypass.
Public EP01.invoke and deterministic public observed step only. No state injection.
Example EP01_ROOT=http://127.0.0.1:8799 CHROMIUM=/tmp/chromium131/chromium python tests/free_order_permutation_browser.py
"""
from pathlib import Path
from playwright.sync_api import sync_playwright
import json,os,math,base64,time
ROOT=os.environ.get('EP01_ROOT','http://127.0.0.1:8799')
OUT=Path(os.environ.get('EP01_OUT','/tmp/ep01qa-third-round10'));OUT.mkdir(exist_ok=True)
ORDER=os.environ.get('EP01_ORDER','321'); assert sorted(ORDER)==list('123')
RESCUE=os.environ.get('EP01_RESCUE','0')=='1'

history=[];samples=[];errs=[];checkpoints={}
def write():
 (OUT/'third-local-proof.json').write_text(json.dumps({'actions':history,'contactSamples':samples,'checkpoints':checkpoints,'pageErrors':errs,'scope':'independent third rehearsal, only third chip credit possible; no director or state injection','order':ORDER},ensure_ascii=False,indent=2))
def dist(a,b):return math.hypot(a[0]-b[0],a[1]-b[1])
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM','/tmp/chromium131/chromium'),headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
 p=b.new_page(viewport={'width':800,'height':450});p.on('pageerror',lambda e:errs.append(str(e)))
 p.add_init_script('window.requestAnimationFrame=()=>0;window.cancelAnimationFrame=()=>{};')
 if os.environ.get('DIRECT','1')=='1':
  p.goto(ROOT+'/episodes/ep01/v6/index.html?qa=1&shoeFit=1',wait_until='domcontentloaded');f=p.main_frame
 else:
  p.goto(ROOT+'/#ep01',wait_until='domcontentloaded')
  p.wait_for_function("()=>[...document.querySelectorAll('iframe')].some(f=>{try{return f.contentWindow.EP01?.ready}catch{return false}})",timeout=120000,polling=100)
  f=next(fr for fr in p.frames if '/episodes/ep01/v6/index.html' in fr.url)
  f.goto(ROOT+'/episodes/ep01/v6/index.html?qa=1&shoeFit=1')
 f.wait_for_function('()=>window.EP01?.ready',timeout=120000,polling=100)
 assert f.evaluate("()=>EP01.story.view.returnFit?.enabled()")
 meta=f.evaluate("()=>({morph:EP01.catMorph,catMaterial:EP01.catMaterial,lighting:EP01.lightingQuality?.grade,details:EP01.residentialDetails,door:EP01.entryDoor.state()})")
 assert meta['lighting']==3 and meta['details']['ok'] and meta['catMaterial']['ok'] and meta['morph'] and meta['morph']['protectedSkinUnchanged'] is True and meta['morph']['combinedSHA256']==os.environ.get('EXPECTED_MORPH_SHA','8abe117233b3d1735c62ada0a107f1f48799580b61120b4668fc712a3cac4461') and meta['door']['degrees']==0,meta
 history.append({'actualDefaultCatAndGrade':meta});write()
 def state():return f.evaluate("()=>EP01.firstLive.state()")
 def action(id,op,expect=True,value=None):
  r=f.evaluate('''(v)=>{EP01.invoke('ep01:live:actor',v[0]);const I=EP01.firstLive,C=I.controller,V=EP01.story.view,id=v[0],op=v[1];let target=null,hand='R',diagnostic=null;
   try{if(op==='takeChip'||op==='gripAxle'||op==='deposit')target=C.targetFor(id,op);else if(op==='takeSecond'||op==='depositSecond')target=C.secondTarget(id,op);else if(['takeThird','depositThird','catchShoe','laceUnlock','wearShoe','returnPad'].includes(op)){target=C.thirdMechanism.target(id,op);if(['catchShoe','laceUnlock','returnPad'].includes(op))hand='L'}}catch(_){}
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
  exact_repeat('initial_press',True);checkpoint('third_exact_press');capture_near('third-exact-pressed-disc',paw['chipPoint'],(.037,.041,.052))
  if s['skill']:action('cheng','skillStop')
  action('ji','loopAbility');tick(3)
  s=checkpoint('third_real_ring');s=require_state(lambda x:x['third']['loop']['seated'] and not x['skill'] and x['players']['ji']['charges']==2,'actual physical ring seated without ability use')
  action('cheng','loanShoe');move('ji','thirdShoeMeet',16);action('ji','loanPad');tick(.8);pad=checkpoint('actual_open_shoe_pad_support')['third']['shoe'];assert pad['padProofCurrent'] and pad['padProof']['supported'] and pad['padProof']['proof']['patchArea']>0,pad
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
   shoe=checkpoint('third_shoe_ground_fallback')['third']['shoe']
   assert not shoe.get('flight') and not shoe.get('unsettled') and shoe.get('groundProof',{}).get('grounded'),shoe
   ground=f.evaluate("()=>{let s=EP01.firstLive.state().third.shoe,m=EP01.story.view.shoes.chengR.prop,b=new THREE.Box3().setFromObject(m,true);return{bottom:b.min.y,floor:EP01Story.floorHeight([s.world[0],s.world[2]]),world:s.world,visible:m.visible}}")
   assert ground['visible'] and -.0001<=ground['bottom']-ground['floor']<=.0004,ground
   checkpoints['actual_ground_sole']=ground;write()
   move('aye','thirdShoePick',10);action('aye','catchShoe')
  move('aye','thirdLight',10);action('aye','shineShoe');tick(1)
  q=state()['third'];paw=q['pawAudit'];assert q['paw']<.1 and not paw['clear'] and paw['clearance']<=.006,paw
  exact_repeat('partial_lift',True);checkpoint('third_exact_half');capture_near('third-exact-half-paw',paw.get('chipPoint') or [1.2,.009,1.68],(.040,.042,.055))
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
  exact_repeat('full_clear',True);checkpoint('third_exact_clear');capture_near('third-exact-clear-paw',[q['third']['p'][0],.009,q['third']['p'][1]],(.05,.065,.07));action('chen','thirdHold')
  action('aye','thirdPull');tick(.35);action('chen','release')
  pos=state()['third']['p'];tick(1);assert state()['third']['p']==pos
  action('chen','thirdHold');action('aye','thirdPull');tick(4);require_state(lambda x:x['third']['pulses']==1,'actual third pulse 1')
  action('aye','thirdPull');tick(4);require_state(lambda x:x['third']['pulses']==2,'actual third pulse 2')
  action('aye','thirdPull');tick(4)
  s=require_state(lambda x:x['third']['state']=='onAxle' and x['rule']['chipsIn']==before_n,'actual third loaded, no slot score');checkpoint('third_real_on_axle')
  capture('third-loaded','cat')
  action('chen','release');move('cheng','thirdShoeMeet',20);action('aye','returnShoe');tick(.6)
  action('cheng','wearShoe');move('ji','thirdPad',20);action('ji','returnPad')
  returns=[];interruptions=list(filter(None,os.environ.get('INTERRUPT_PHASES','').split(',')));done=[]
  for i in range(600):
   s=f.evaluate("()=>EP01.firstLive.step(.075)");sh=s['third']['shoe'];rr=sh.get('padReturn');p=f.evaluate("()=>EP01.story.view.returnFit.measure()")
   if p:
    returns.append(p)
    assert p['footCrossings']==0 and p['bodyCrossings']==0,p
    if 'handGap' in p:assert p['handGap']<=.002 and p['handContact'],p
   if not sh['jiPad']:break
   assert s['rule']['chipsIn']==before_n
   if rr and rr['phase'] in interruptions and rr['phase'] not in done and rr['u']>=.4:
    done.append(rr['phase']);checkpoint('return_before_release_'+rr['phase']);action('ji','release');assert state()['third']['shoe']['jiPad'];history.append({'return_actual_interrupt':done[-1]});write()
   elif rr and rr['phase'] in ('bodyRest','bodySlide') and not s['players']['ji']['moving'] and not s['players']['ji']['queued']:
    checkpoint('return_actual_body_contact');action('ji','thirdPad',None)
   elif not rr and sh['jiPad']:
    checkpoint('return_actual_landed_restart');move('ji','thirdPad',20);action('ji','returnPad')
  checkpoints['actual_return_native_frames']=returns;write()
  s=checkpoint('actual_worn_pad');assert not s['third']['shoe']['detached'] and not s['third']['shoe']['jiPad'] and s['third']['shoe']['padFitted'],s['third']['shoe'];assert returns and returns[-1]['ownSoleGrounded'] and returns[-1]['matrixError']<=.00025;assert set(done)==set(interruptions);capture_near('ji-returned-left-shoe',returns[-1]['eye'],(.022,.025,.034))
  move('aye','axle',8);action('aye','gripAxle');tick(2)
  move('aye','green',160);s=state();assert s['third']['pawAuditCurrent'] is False and 'not a current contact claim' in s['third']['pawAuditScope'],s['third'];exact_repeat('detached_far',False);action('aye','release');move('aye','thirdChip',8);action('aye','takeThird')
  move('aye','thirdSlot',8);action('aye','depositThird');tick(.7)
  s=checkpoint('third_actual_slot')
  assert s['rule']['chipsIn']==before_n+1 and s['rule']['chips'][2] and s['third']['state']=='slotted',s
  assert s['rule']['keyReady']==(before_n==2) and not s['rule']['keyTakenBy'];verify_slot(3);capture('third-real-slot','slots')

 def exact_repeat(label,linked):
  q=f.evaluate("""()=>{const I=EP01.firstLive,V=EP01.story.view,s=I.state().third,probe=()=>V.thirdView.thirdPaw(s.p,s.paw),a=probe(),b=probe();if(!a||!b)throw Error('public exact probe absent');let equal=JSON.stringify(a)===JSON.stringify(b),saved=JSON.stringify(b);if(a.point)a.point[0]+=200;if(a.chipPoint)a.chipPoint[0]+=200;return{equal,uncontaminated:JSON.stringify(probe())===saved,actual:b,current:s.pawAuditCurrent,scope:s.pawAuditScope,controller:s.pawAudit}}""")
  assert q['equal'] and q['uncontaminated'],q
  if linked:assert q['current'] is True and q['actual']['covered']==q['controller']['covered'],q
  else:assert q['current'] is False and not q['actual']['contact'],q
  checkpoints['exact_repeat_'+label]=q;write()
 try:
  assert f.evaluate("()=>EP01.invoke('ep01:live:startThird')")
  s=checkpoint('independent_start');assert s['mode']=='third' and s['rule']['chips']==[False,False,False] and s['rule']['chipsIn']==0
  assert not f.evaluate("()=>EP01.invoke('ep01:chip:2')")
  do_third(0,s['players']['cheng']['charges'])
  s=checkpoint('independent_end');assert s['mode']=='third' and s['rule']['chips']==[False,False,True] and not s['rule']['keyReady'] and s['resource']['ok'] and not s['resource']['cargo'] and not s['resource']['binding']
  action('aye','depositThird',False);assert not errs,errs
  print('PASS local actual third, grade3/details1, cache public exact repeat; only third chip',s['rule']['elapsed'],flush=True)
 except Exception:
  try:checkpoint('failure');capture('failure-review','whole')
  except Exception:pass
  raise
 finally:
  write();b.close()
