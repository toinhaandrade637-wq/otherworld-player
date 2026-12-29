"""Actual public portal session: one reset at game start, all movements and
mechanic actions via public EP01.invoke, deterministic public step only.
No direct state writes, driver injection, director scoring, or local resets.
Use run_r8_actual_matrix.sh; optional CHROMIUM selects a browser binary.
"""
from pathlib import Path
from playwright.sync_api import sync_playwright
import json,os,math,base64,time,hashlib
from r8_cat_approval import verify_runtime
from r8_evidence_io import append_rows,init_journal,iter_rows,raw_sha,ResourceGuard
ROOT=os.environ.get('EP01_ROOT','http://127.0.0.1:8799')
OUT=Path(os.environ['EP01_OUT']).resolve();OUT.mkdir(parents=True,exist_ok=True)
ORDER=os.environ['EP01_ORDER']; assert sorted(ORDER)==list('123')
MANIFEST=Path(os.environ['EP01_R8_MANIFEST']);source_manifest=json.loads(MANIFEST.read_text());manifest_sha=hashlib.sha256(MANIFEST.read_bytes()).hexdigest();assert manifest_sha==os.environ['EP01_R8_EXPECT_MANIFEST_SHA']
assert source_manifest['candidate']=='R8-final-frozen' and source_manifest.get('sourceStatus')=='root-authorized final integration candidate'
STEP_JS=Path(__file__).with_name('r8_step_audit.js').read_text()
CAT_JS=Path(__file__).with_name('r8_cat_human_actual_audit.js').read_text()
catFrame=0;cat_count=0;cat_near=0;cat_min=None
PROP_STRICT=os.getenv('EP01_R8_PROP_STRICT','1')=='1'
PROP_JS=Path(__file__).with_name('r8_prop_lifecycle_audit.js').read_text() if PROP_STRICT else None
RESCUE=os.environ.get('EP01_RESCUE','0')=='1'
BLOCK_TRIAL=os.getenv('EP01_BLOCK_SCENARIO','0')=='1'
if BLOCK_TRIAL:assert ORDER=='123' and not RESCUE
OUT=OUT/ORDER;OUT.mkdir(exist_ok=False)
assert os.environ.get('EP01_RECOVERY','0')=='0', 'final R8 gate does not allow manual mechanism recovery'
FIRST_HANDOFF=os.environ.get('EP01_FIRST_HANDOFF','1' if ORDER=='123' else '0')=='1'
OBS=OUT/f'actual-order-{ORDER}-native.ndjson.gz';init_journal(OBS)
EVENTS=OUT/f'actual-order-{ORDER}-prop-events.ndjson.gz';init_journal(EVENTS)
CAT=OUT/f'actual-order-{ORDER}-cat-human.ndjson.gz';init_journal(CAT)
GUARD=ResourceGuard(OUT);GUARD.check()
previous_gait={};prop_previous={};prop_summary={'coverage':{},'maxima':{},'transitions':[],'renderLagFrames':0,'frames':0,'eventCount':0};native_summary={'gait':{},'hands':{},'issues':{},'processedFrames':0,'elapsedFrames':0};acceptance={'phase':'running','gameCompleted':False,'physicalGatePassed':False,'sourceManifestSHA256':manifest_sha,'driverSHA256':hashlib.sha256(Path(__file__).read_bytes()).hexdigest(),'stepAuditSHA256':hashlib.sha256(STEP_JS.encode()).hexdigest(),'catAuditSHA256':hashlib.sha256(CAT_JS.encode()).hexdigest(),'catApprovalSHA256':source_manifest['expectedCat']['approvalSHA256'],'catDecodedSHA256':source_manifest['expectedCat']['decodedSHA256'],'propStrict':PROP_STRICT,'propAuditSHA256':hashlib.sha256(PROP_JS.encode()).hexdigest() if PROP_JS else None,'propGatePassed':False,'independentAyeChenBlockTrial':BLOCK_TRIAL}
history=[];samples=[];errs=[];checkpoints={}
def write():
 tmp=OUT/'continuous-three-final-proof.json.pending';tmp.write_text(json.dumps({'actions':history,'contactSamples':samples,'checkpoints':checkpoints,'pageErrors':errs,'scope':'one full-start game, requested free-order permutation and six palms; no director or state injection','order':ORDER,'candidate':'R8-final-frozen','sourceManifestSHA256':manifest_sha,'acceptance':acceptance,'nativeSummary':native_summary,'propLifecycleSummary':prop_summary},ensure_ascii=False,indent=2));tmp.replace(OUT/'continuous-three-final-proof.json')
def dist(a,b):return math.hypot(a[0]-b[0],a[1]-b[1])
with sync_playwright() as pw:
 opts={'headless':True,'args':['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']}
 if os.getenv('CHROMIUM'):opts['executable_path']=os.environ['CHROMIUM']
 b=pw.chromium.launch(**opts)
 p=b.new_page(viewport={'width':int(os.getenv('EP01_VIEW_WIDTH','800')),'height':int(os.getenv('EP01_VIEW_HEIGHT','450'))});p.on('pageerror',lambda e:errs.append(str(e)));p.on('console',lambda m:errs.append(m.text) if m.type=='error' and any(k in m.text.lower() for k in ('shader','webglprogram','gl_invalid')) else None)
 p.add_init_script('performance.setResourceTimingBufferSize(2000);window.requestAnimationFrame=()=>0;window.cancelAnimationFrame=()=>{};')
 p.goto(ROOT+'/#ep01',wait_until='domcontentloaded')
 p.wait_for_function("()=>[...document.querySelectorAll('iframe')].some(f=>{try{return f.contentWindow.EP01?.ready}catch{return false}})",timeout=120000,polling=100)
 f=next(fr for fr in p.frames if '/episodes/ep01/v6/index.html' in fr.url)
 # Read ordinary portal default first; final deterministic step can only add qa=1.
 assert source_manifest.get('profile')=='R14+R9+approved-domestic' and source_manifest.get('qaQuery')=='qa=1'
 META="""()=>{let g=EP01.world.hooks.catRig.group,skins=[];g.traverse(o=>{if(o.isSkinnedMesh){let visible=true;for(let p=o;p;p=p.parent)if(!p.visible)visible=false;skins.push({uuid:o.uuid,visible,vertices:o.geometry.attributes.position.count,triangles:o.geometry.index.count/3,bones:o.skeleton.bones.length,sourcePBR:[].concat(o.material).every(m=>!!m.map&&!!m.normalMap)})}});return{morph:EP01.catMorph,catMaterial:EP01.catMaterial,skins,returnFit:!!EP01.story.view.returnFit?.measure,wrapper:!!window.EP01DirectorWrapper,lighting:EP01.lightingQuality?.grade,details:EP01.residentialDetails,door:EP01.entryDoor.state(),storyCount:EP01.story.beats.length,liveMarks:!!EP01Story.liveAt,actorInspect:!!window.EP01ActorRealism?.inspect,mechanicalContact:!!window.EP01MechanicalContact?.check,resources:performance.getEntriesByType('resource').map(x=>new URL(x.name).pathname)}}"""
 def assert_final_meta(meta):
  m=meta['morph'];skins=meta['skins'];cm=meta['catMaterial'];expected=source_manifest['expectedCat']
  assert meta['lighting']==int(os.environ.get('EP01_EXPECT_GRADE','3')) and meta['liveMarks'] and meta['actorInspect'] and meta['mechanicalContact'] and meta['door']['degrees']==0 and meta['returnFit'],meta
  verify_runtime(meta,expected)
 normal_meta=f.evaluate(META);assert_final_meta(normal_meta)
 f.goto(ROOT+'/episodes/ep01/v6/index.html?'+source_manifest['qaQuery']);f.wait_for_function('()=>window.EP01?.ready',timeout=120000,polling=100)
 meta=f.evaluate(META);assert_final_meta(meta)
 # Native loader verifies decoded combined bytes. Check actual separately
 # served manifest and every packed chunk against the frozen manifest.
 cat=source_manifest['expectedCat'];cat_paths=[{'path':cat['manifest'],'sha256':cat['manifestSHA256']},*({'path':str(Path(cat['manifest']).parent/p['file']),'sha256':p['sha256']} for p in cat['parts'])]
 cat_witness=f.evaluate("""async xs=>Promise.all(xs.map(async x=>{let r=await fetch('/'+x.path);if(!r.ok)throw Error(x.path);let a=await r.arrayBuffer();return{path:x.path,sha256:[...new Uint8Array(await crypto.subtle.digest('SHA-256',a))].map(x=>x.toString(16).padStart(2,'0')).join('')}}))""",cat_paths)
 assert cat_witness==cat_paths,(cat_witness,cat_paths)
 # Browser itself verifies key served bytes; no reliance on old host source.
 expected=[x for x in source_manifest['sources'] if x.get('runtimeWitness')]
 runtime=f.evaluate("""async (paths)=>Promise.all(paths.map(async (x)=>{let u=new URL('/'+x.path,location.origin),r=await fetch(u);if(!r.ok)throw Error('actual source missing '+x.path);let b=await r.arrayBuffer(),hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',b))).map(x=>x.toString(16).padStart(2,'0')).join('');return {path:x.path,sha256:hash,bytes:b.byteLength}}))""",expected)
 assert runtime==[{k:x[k] for k in ('path','sha256','bytes')} for x in expected],runtime
 assert any(x['path'].endswith('/mechanical-contact.js') for x in runtime) and any(x['path'].endswith('/characters.js') for x in runtime)
 actual_script_paths=f.evaluate("()=>Array.from(document.scripts).filter(x=>x.src).map(x=>new URL(x.src).pathname)")
 assert any(x.endswith('/mechanical-contact.js') for x in actual_script_paths) and any(x.endswith('/characters.js') for x in actual_script_paths) and any(x.endswith('/first-live.js') for x in actual_script_paths),actual_script_paths
 history_loaded_script_paths=actual_script_paths
 history.append({'actualDefaultCatAndGrade':meta,'ordinaryPortalDefault':normal_meta,'browserCatAssetWitness':cat_witness,'browserSourceWitness':runtime,'actualLoadedScriptPaths':history_loaded_script_paths,'sourceManifestSHA256':manifest_sha});write()
 def state():return f.evaluate("()=>EP01.firstLive.state()")
 def action(id,op,expect=True,value=None):
  r=f.evaluate('''(v)=>{EP01.invoke('ep01:live:actor',v[0]);const I=EP01.firstLive,C=I.controller,V=EP01.story.view,id=v[0],op=v[1];let target=null,hand='R',diagnostic=null;
   try{if(op==='takeChip'||op==='gripAxle'||op==='deposit')target=C.targetFor(id,op);else if(op==='takeSecond'||op==='depositSecond'||op==='deskUnwind'||op==='deskFlip'||op==='deskHaul'||op==='deskPush')target=C.secondTarget(id,op);else if(['takeThird','depositThird','catchShoe','laceUnlock','wearShoe','returnPad'].includes(op)){target=C.thirdMechanism.target(id,op);if(['catchShoe','laceUnlock'].includes(op))hand='L'}}catch(_){}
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
 def merge_native(q):
  global previous_gait,prop_previous,catFrame,cat_count,cat_near,cat_min
  catFrame=q['catFrame']
  catRows=q.get('catRows',[]);cat_count+=len(catRows);cat_near+=sum(x['reason']=='near-.3s' for x in catRows);append_rows(CAT,({'sourceManifestSHA256':manifest_sha,**a} for a in catRows))
  previous_gait=q['previousGait'];native_summary['processedFrames']+=q['processed'];native_summary['elapsedFrames']+=q['elapsedFrames']
  for id,x in q['gait'].items():
   z=native_summary['gait'].setdefault(id,{})
   for k,val in x.items():
    if val is None:continue
    if k.startswith('max'):z[k]=max(z.get(k,val),val)
    elif k.startswith('min'):z[k]=min(z.get(k,val),val)
    else:z[k]=z.get(k,0)+val
  for key,x in q['hands'].items():
   z=native_summary['hands'].setdefault(key,{'id':x['id'],'action':x['action'],'count':0,'maxError':0,'first':x['first']})
   z['count']+=x['count'];z['maxError']=max(z['maxError'],x['maxError']);z['last']=x['last']
  for key,x in q['issues'].items():
   z=native_summary['issues'].setdefault(key,{'count':0,'examples':[]});z['count']+=x['count'];z['examples']=(z['examples']+x['examples'])[:30]
  if q.get('propAudit'):
   prop_previous=q['propAudit']['previous'];x=q['propAudit']['stats'];prop_summary['frames']+=x['frames'];prop_summary['renderLagFrames']+=len(x['lag'])
   for k,n in x['coverage'].items():prop_summary['coverage'][k]=prop_summary['coverage'].get(k,0)+n
   for k,n in x['maxima'].items():prop_summary['maxima'][k]=max(prop_summary['maxima'].get(k,n),n)
   prop_summary['transitions'].extend(x['transitions'])
   append_rows(EVENTS,({'sourceManifestSHA256':manifest_sha,**e} for e in x.get('events',[])))
   prop_summary['eventCount']+=len(x.get('events',[]))
  append_rows(OBS,[{'sourceManifestSHA256':manifest_sha,'start':q['s']['rule']['elapsed']-q['elapsedFrames']*.075,'end':q['s']['rule']['elapsed'],'processedFrames':q['processed'],'elapsedFrames':q['elapsedFrames'],'gait':q['gait'],'sampleRows':q['gaitRows'],'hands':q['hands'],'compression':q['compression'],'winding':q['winding'],'unwind':q['unwind'],'issues':q['issues'],'propAudit':q['propAudit']['stats'] if q.get('propAudit') else None}])
 def tick(sec,until=None):
  n=round(sec/.075);q=f.evaluate(STEP_JS,{'count':n,'until':until,'previousGait':previous_gait,'propAudit':PROP_JS,'propPrevious':prop_previous,'catAudit':CAT_JS,'catFrame':catFrame,'expectedCat':source_manifest['expectedCat']})
  s=q['s'];samples.extend(q['ss']);merge_native(q)
  history.append({'tick':sec if not until else q['processed']*.075,'requestedSeconds':sec,'observedFrames':q['processed'],'t':s['rule']['elapsed'],'players':s['players'],'phase':s['rule']['phase'],'count':s['rule']['chipsIn'],'stage':s['second']['stage'],'maxStep':q['maxStep'],'minGap':q['minGap'],'maxClockJump':q['maxClockJump'],'msg':s['message'],'spool':s['spool']['p'],'walkDistance':q['walking'],'minGreen':q['minGreen'],'shaftTravel':q['shaftTravel'],'physicalIssues':{k:x['count'] for k,x in q['issues'].items()}});write()
  print('TICK',sec,s['rule']['elapsed'],s['rule']['chipsIn'],s['second']['stage'],s['spool']['p'],s['message'],flush=True)
  assert s['rule']['phase'] in ('prep','gap','running','success'),s
  assert q['maxClockJump']<=.075001 and q['maxStep']<=.007126
  assert q['minGap'] is None or q['minGap']>=.025899
  assert not q['resourceFailures'],q['resourceFailures']
  GUARD.check()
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
 GREEN=f.evaluate("()=>Object.fromEntries(EP01Story.ids.map(id=>[id,EP01Story.liveAt(id,477).p]))")
 SOFA=f.evaluate("()=>Object.fromEntries(EP01Story.ids.map(id=>[id,id==='lin'?[-3.825,.438]:EP01Story.liveAt(id,71).p]))")
 DESK=f.evaluate("()=>Object.fromEntries(EP01Story.ids.map(id=>[id,EP01Story.liveAt(id,630).p]))")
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
  if i==2:
   for id in departure:
    if s['players'][id].get('routeOutcome',{}).get('status')!='arrived':move(id,'desk',30)
   s=state()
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
  action('cheng','sight');action('cheng','skillStop');assert state()['players']['cheng']['charges']==before_cheng-1
  action('chen','hold');action('zhou','hold');action('ji','hold')
  action('cheng','reflector');tick(5);action('cheng','light')
  for _ in range(30):
   s=tick(3,'paw-contact')
   if s.get('pawContactNow'):break
  assert s.get('pawContactNow') and not s.get('pawPressed') and 0<=s['pawPressAmount']<.99,s
  checkpoint('first_actual_contact_not_compressed');action('aye','probeIn',False)
  pressure=[s['pawPressAmount']]
  for _ in range(12):
   s=tick(.075);pressure.append(s['pawPressAmount'])
   if s['pawPressed']:break
  assert s['pawPressed'] and s['pawPressAmount']>=.99 and all(b>=a-1e-8 for a,b in zip(pressure,pressure[1:])) and s['reflection']['cosine']>.99999,(pressure,s)
  checkpoints['first_actual_compression_curve']=pressure;checkpoint('real_paw')
  action('aye','probeIn');tick(.9);action('ji','release');tick(.15)
  s=state();assert s['spool']['paused'];before=s['spool']['p'];tick(.9);assert before==state()['spool']['p']
  action('ji','hold')
  for _ in range(12):
   s=tick(.075)
   if s['pawPressed']:break
  assert s['pawPressed'],'first actual compression failed to rebuild after release'
  action('aye','probeIn');tick(3);assert state()['probeIn']
  action('aye','probeBack');tick(3);assert state()['probeDone'] and state()['rule']['chipsIn']==before_n
  action('aye','loadIn')
  for _ in range(5):
   s=tick(1,'first-winding')
   if s['first']['state']=='winding' and 0<s['first']['wind']<.7:break
  assert s['first']['state']=='winding' and 0<s['first']['wind']<.7,s['first']
  wind_before=s['first']['wind'];chip_before=f.evaluate("()=>EP01.story.view.chipGroups[0].getWorldPosition(new THREE.Vector3()).toArray()")
  action('ji','release');tick(.6);s=checkpoint('first_actual_wind_pause');chip_after=f.evaluate("()=>EP01.story.view.chipGroups[0].getWorldPosition(new THREE.Vector3()).toArray()")
  assert s['first']['state']=='winding' and s['first']['wind']==wind_before and s['first']['windPaused'] and math.dist(chip_before,chip_after)<1e-7 and s['rule']['chipsIn']==before_n
  history.append({'actualFirstWindPause':{'wireProgress':wind_before,'chipBefore':chip_before,'chipAfter':chip_after}});write();action('aye','loadBack',False)
  action('ji','hold');tick(1.6);assert state()['first']['state']=='onAxle' and state()['rule']['chipsIn']==before_n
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
  if FIRST_HANDOFF:
   move('zhou','green',100);f.evaluate("()=>EP01.invoke('ep01:live:receiver','aye')");move('zhou','finalMeet',15)
   f.evaluate("()=>EP01.invoke('ep01:live:receiver','zhou')");action('aye','passChip');tick(.45)
   assert state()['first']['owner']=='zhou' and state()['rule']['chipsIn']==before_n
   checkpoint('first_actual_two_palm_handoff');move('zhou','slot',18);action('zhou','deposit');tick(.6)
  else:move('aye','slot',18);action('aye','deposit');tick(.45)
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
  stand_action_index=len(history);move('ji','deskDrive',20);s=checkpoint('r13_desk_single_stance')
  p0=s['players']['ji']['p'][:];t0=s['second']['turns']
  # Read-only theoretical XZ envelope at actual chosen shaft pose. Exact
  # native palms still measured every observed phase below; this formula
  # never alters crank phase or moves a rig.
  center=s['spool']['p'];yaw=s['spool']['yaw'];ax=(math.sin(yaw),math.cos(yaw))
  u=.022*(1 if (p0[0]-center[0])*ax[0]+(p0[1]-center[1])*ax[1]>=0 else -1)
  envelope=[dist(p0,[center[0]+u*ax[0]+.0023*math.cos(2*math.pi*k/144)*ax[1],center[1]+u*ax[1]-.0023*math.cos(2*math.pi*k/144)*ax[0]]) for k in range(144)]
  action('ji','deskUnwind');s=tick(1.2)
  assert s['second']['drive'] and s['second']['drive']['id']=='ji' and s['second']['turns']>t0+.70 and s['second']['turns']<2,('R13 all-phase contact failed before deliberate release',s)
  assert dist(s['players']['ji']['p'],p0)<1e-9
  action('ji','release');u=state()['second']['turns'];tick(2)
  assert state()['second']['turns']==u and dist(state()['players']['ji']['p'],p0)<1e-9
  action('ji','deskUnwind');s=tick(3)
  assert s['second']['stage']=='marked' and abs(s['second']['turns']-2)<1e-9 and dist(s['players']['ji']['p'],p0)<1e-9,('R13 single stance regrasp failed',s)
  checkpoint('r13_desk_all_phase_single_stance_pass')
  stand_count=sum(x.get('op')=='deskDrive' and x.get('id')=='ji' for x in history[stand_action_index:])
  assert stand_count==1,('additional Ji deskDrive during R13 one-stance test',stand_count)
  uw=[v for line in iter_rows(OBS) for v in line['unwind']]
  active_uw=[v for v in uw if v['drive']=='ji' and v['handError'] is not None]
  assert len(active_uw)>=38 and all(dist(v['ji'],p0)<1e-9 and v['handError']<=.002+1e-8 for v in active_uw),active_uw
  phases=[v['turns'] for v in uw];assert min(phases)<=.050 and max(phases)==2 and max(b-a for a,b in zip(phases,phases[1:]))<=.048751,phases
  history.append({'r13SingleStance':{'position':p0,'deliberatePauseTurns':u,'finalTurns':s['second']['turns'],'postRegraspPosition':s['players']['ji']['p'],'extraDeskDriveCount':stand_count-1,'publicDeskDriveCount':stand_count,'observedNativeHandleSamples':len(active_uw),'observedMaxHandError':max(v['handError'] for v in active_uw),'actualStandXZEnvelope144PhaseMetres':[min(envelope),max(envelope)]}});write()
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
  s=require_state(lambda x:x['third']['seen'] and x['players']['cheng']['charges']==before_cheng-1,'actual cup optic and one charge')
  o=s['third']['optics'];assert o['cosine']>.9999 and o['directDistance']<=.5
  paw=s['third']['pawAudit'];assert paw['contact'] and paw['discGap'] is not None and abs(paw['discGap'])<=.00035 and paw['contactPatchArea']>0 and paw['penetrationArea']<=1e-12,paw
  checkpoint('third_exact_press');capture_near('third-exact-pressed-disc',paw['chipPoint'],(.037,.041,.052))
  if s['skill']:action('cheng','skillStop')
  action('ji','loopAbility');tick(3)
  s=checkpoint('third_real_ring');s=require_state(lambda x:x['third']['loop']['seated'] and not x['skill'] and x['players']['ji']['charges']==1,'actual ring seated and one charge')
  action('cheng','loanShoe');move('ji','thirdShoeMeet',16);action('ji','loanPad');tick(.8)
  pad=checkpoint('actual_open_shoe_pad_support')['third']['shoe'];assert pad['padProofCurrent'] and pad['padProof']['supported'] and pad['padProof']['proof']['patchArea']>0,pad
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
  returns=[]
  for i in range(600):
   s=tick(.075);sh=s['third']['shoe'];rr=sh.get('padReturn');p=f.evaluate("()=>EP01.story.view.returnFit.measure()")
   if p:
    returns.append(p)
    assert p['footCrossings']==0 and p['bodyCrossings']==0 and p['shoeIdentity'],p
    if 'handGap' in p:assert p['handGap']<=.002 and p['handContact'],p
   assert s['rule']['chipsIn']==before_n
   if not sh['jiPad']:break
  checkpoints['actual_return_native_frames']=returns;write()
  s=checkpoint('actual_worn_pad');assert not s['third']['shoe']['detached'] and not s['third']['shoe']['jiPad'] and s['third']['shoe']['padFitted'],s
  assert returns and returns[-1]['ownSoleGrounded'] and returns[-1]['matrixError']<=.00025,returns[-1:]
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
  GREEN=f.evaluate("()=>Object.fromEntries(EP01Story.ids.map(id=>[id,EP01Story.liveAt(id,477).p]))")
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
  def obstruction_probe():
   return f.evaluate('''()=>{let V=EP01.story.view,t=EP01Story.palms.chen,pt=[t[0],EP01Layout.GREEN_MAT.h+.0026,t[1]],foot=V.cast.native(V.actors.aye),rows=[];for(let side of ['L','R']){let native=foot['foot'+side].children.find(o=>o.isMesh&&/ shoe$| sandal$/.test(o.name));if(!native?.visible)continue;let b=new THREE.Box3().setFromObject(native,true),whole=new THREE.Box3().setFromObject(foot['foot'+side],true),hit=z=>pt[0]>=z.min.x-.0018&&pt[0]<=z.max.x+.0018&&pt[2]>=z.min.z-.0018&&pt[2]<=z.max.z+.0018&&z.min.y<=pt[1]+.003;rows.push({side,uuid:native.uuid,name:native.name,min:b.min.toArray(),max:b.max.toArray(),center:b.getCenter(new THREE.Vector3()).toArray(),shoeBlocks:hit(b),footBlocks:hit(whole)})}return{target:pt,shoes:rows,state:EP01.firstLive.state().rule,aye:EP01.firstLive.state().players.aye.p,chen:EP01.firstLive.state().players.chen.p}}''')
  def click_live_floor(id,goal):
   f.evaluate("(id)=>EP01.invoke('ep01:live:actor',id)",id)
   pt=f.evaluate('''(p)=>{let I=EP01,c=I.camera,r=I.renderer,look=new THREE.Vector3(p[0],EP01Story.floorHeight(p)+.0001,p[1]);c.position.copy(look).add(new THREE.Vector3(0,.19,.07));c.lookAt(look);c.fov=42;c.near=.0003;c.updateProjectionMatrix();c.updateMatrixWorld(true);I.capture();let q=look.project(c),box=r.domElement.getBoundingClientRect();return{x:(q.x+1)*box.width/2,y:(1-q.y)*box.height/2,w:box.width,h:box.height}}''',goal)
   assert 0<pt['x']<pt['w'] and 0<pt['y']<pt['h'],pt
   canvas=f.locator('canvas').first;canvas.click(position={'x':pt['x'],'y':pt['y']})
   info=f.evaluate("()=>EP01.liveInputTrace().at(-1)");history.append({'adversarialPublicCanvasFloorClick':{'actor':id,'goal':goal,'screen':pt,'actualTrace':info}});write()
   assert info['result']=='route-requested' and dist(info['goal'],goal)<=.001,info
   s=wait_idle([id],12)
   assert s['players'][id]['routeOutcome']['status']=='arrived' and dist(s['players'][id]['p'],goal)<=.002,s
   return s
  if BLOCK_TRIAL:
   before=obstruction_probe();target=before['target'];assert before['state']['palms']['chen'] is None
   # Move Chen away from the sensor and keep him within normal reach distance;
   # use only legal pointer floor targets. Actual route refusal is a failure
   # of this adversarial trial, not a reason to edit an actor location.
   click_live_floor('chen',[target[0]+.029,target[2]+.021])
   hit=None
   for nudge in [(0,0),(0,.003),(.003,0),(-.003,0),(0,-.003)]:
    p0=obstruction_probe();shoe=min(p0['shoes'],key=lambda a:math.dist([a['center'][0],a['center'][2]],[target[0],target[2]]))
    goal=[p0['aye'][0]+target[0]-shoe['center'][0]+nudge[0],p0['aye'][1]+target[2]-shoe['center'][2]+nudge[1]]
    click_live_floor('aye',goal);hit=obstruction_probe()
    if any(a['shoeBlocks'] and a['footBlocks'] for a in hit['shoes']):break
   assert hit and any(a['shoeBlocks'] and a['footBlocks'] for a in hit['shoes']),hit
   assert hit['state']['palms']['chen'] is None and math.dist(hit['chen'],[target[0],target[2]])<=.044,hit
   checkpoints['aye_real_shoe_blocks_chen']=hit;capture_near('aye-shoe-blocks-chen',target)
   action('chen','pressOwnPalm',False);reject=state();assert '鞋底' in reject['message'] and reject['rule']['palms']['chen'] is None,reject
   tick(.45);assert state()['rule']['palms']['chen'] is None
   checkpoint('chen_real_block_refusal')
   move('aye','finalPalm',12);clear=obstruction_probe();assert not any(a['shoeBlocks'] or a['footBlocks'] for a in clear['shoes']),clear
   checkpoints['aye_removed_actual_block']=clear;write()
   move('chen','finalPalm',12);action('chen','pressOwnPalm');tick(.5)
   assert state()['rule']['palms']['chen'] is not None
   checkpoint('chen_real_after_clear_credit');capture_near('chen-score-after-clear',target)
  for id in ['zhou','lin','cheng','ji','aye','chen']:
   if BLOCK_TRIAL and id=='chen':continue
   move(id,'finalPalm',12);action(id,'pressOwnPalm')
   if id=='chen':
    palm=f.evaluate("()=>{let p=EP01Story.palms.chen;return[p[0],EP01Layout.GREEN_MAT.h+.0026,p[1]]}");capture_near('actual-last-palm-contact',palm,(.038,.036,.045))
   tick(.5)
  s=checkpoint('six_actual_palms');assert s['rule']['phase']=='success' and all(x is not None for x in s['rule']['palms'].values()),s
  assert s['rule']['chips']==[True,True,True] and s['mode']=='full' and s['players']['cheng']['charges']==0
  success=s['rule']['elapsed'];tick(1);assert state()['rule']['elapsed']==success and success<=1800
  assert not errs,errs;capture('six-real-palms','slots')
  acceptance['gameCompleted']=True;acceptance['elapsedSeconds']=success
  acceptance['nativeObservationSHA256']=raw_sha(OBS)
  acceptance['nativeObservationGzipBytes']=OBS.stat().st_size
  acceptance['catHumanSampleCount']=cat_count;acceptance['catHumanNearSamples']=cat_near;acceptance['catHumanObservationSHA256']=raw_sha(CAT)
  acceptance['catHumanScope']='sampled actual skinned intersections all triangles, sampled human vertex containment; near .3s / general 7.5s + actual state transitions, not continuous guarantee'
  acceptance['propSupportEventSHA256']=raw_sha(EVENTS)
  acceptance['propSupportEventCount']=prop_summary['eventCount']
  acceptance['phase']='completed'
  required=['r13_desk_all_phase_single_stance_pass','first_actual_contact_not_compressed','first_actual_wind_pause','third_actual_shoe_landing','actual_open_shoe_pad_support','actual_worn_pad','third_exact_press','third_exact_half','third_exact_clear','six_actual_palms','actual_key_inserted']
  missing=[k for k in required if k not in checkpoints]
  if FIRST_HANDOFF and 'first_actual_two_palm_handoff' not in checkpoints:missing.append('first_actual_two_palm_handoff')
  missing_gait=[id for id in IDS if native_summary['gait'].get(id,{}).get('moving',0)<=0 or native_summary['gait'][id].get('phaseSamples',0)<=0 or native_summary['gait'][id].get('stanceSwitches',0)<=0]
  mandatory_hands=['deskUnwind','deskFlip','deskHaul','thirdPull','laceUnlock','takePhysicalKey','handoffPhysicalKey','insertPhysicalKey','pressOwnPalm']
  covered={z['action'] for z in native_summary['hands'].values() if z['count']>0};missing_hands=[x for x in mandatory_hands if x not in covered]
  acceptance['missingPhysicalCheckpoints']=missing;acceptance['missingActorGaitCoverage']=missing_gait;acceptance['missingHands']=missing_hands
  acceptance['footCatchPhysical']=bool(checkpoints['third_actual_shoe_landing']['third']['shoe'].get('caught'))
  # Every required visible prop state/mesh check must have actual evidence.
  required_prop=[]
  for k in (1,2,3):
   id='chip'+str(k)
   required_prop += [id+':state:'+v for v in ('hidden','onAxle','held','slotted')]
   required_prop += [id+':physicalOwnerPalm',id+':actualCarrierFit',id+':actualShaftEnvelopeClearance',id+':physicalSlot']
  required_prop += ['chip1:state:winding','chip2:state:hauling','chip3:state:hauling','first:initialOpaqueBarrier','second:initialActualScreen','third:initialNativePawDiscContact','cup:actualStaticMesh','cup:actualRayHit','shaft:actualPose','shaft:finiteNativeEnvelope','belt:actualCenterline','belt:realTowEndpoints','desk:actualAttachedHardware','ring:actualPosition','ring:seated','lace:actualCaughtVisible','lace:actualReleased','shoe:chengR:identityExclusive','shoe:jiL:identityExclusive','shoe:chengR:physicalHand:cheng','shoe:chengR:physicalHand:aye','shoe:jiL:physicalDetachedPosition','shoe:footCaught','shoe:actualLightSpot','key:actualRevealPosition','key:actualOwnerPalm','key:actualHandoff','key:actualLockSeat','terminal:allSixVisiblePalms']
  if FIRST_HANDOFF:required_prop.append('chip1:actualHandoff')
  if PROP_STRICT:
   required_prop += ['trace:'+id+':'+state for id,state in [('shoe:chengR','own-foot'),('shoe:chengR','foot-back'),('shoe:chengR','hand'),('shoe:jiL','own-foot'),('shoe:jiL','foot-pad'),('shoe:chenL','worn'),('lace:chenL','caught'),('lace:chenL','released'),('shoe:ayeL','worn'),('shoe:ayeR','worn'),('key','hidden'),('key','revealed'),('key','held'),('key','inserted')]]
   required_prop += ['trace:palm:'+id+':scored' for id in IDS]
   # Obstruction is a separate adversarial/director episode; ordinary safe-order
   # completion does not prove that state was reached or that attempted score refused.
   acceptance['ayeChenBlockObserved']=any(prop_summary['coverage'].get('trace:shoe:aye'+side+':blocking-chen-sensor') for side in ('L','R'))
   acceptance['ayeChenBlockScenarioCertified']=bool(BLOCK_TRIAL and all(x in checkpoints for x in ('aye_real_shoe_blocks_chen','chen_real_block_refusal','aye_removed_actual_block','chen_real_after_clear_credit')))
   acceptance['ayeChenBlockScope']='separate selected adversarial run' if BLOCK_TRIAL else 'requires separate actual legal obstruction+attempt+refusal+clearance; safe-order trace is observation only'
   if BLOCK_TRIAL and not acceptance['ayeChenBlockScenarioCertified']:required_prop.append('independent-block-scenario-not-certified')
  acceptance['missingPropLifecycleCoverage']=[x for x in required_prop if not prop_summary['coverage'].get(x)]
  acceptance['propIssueCounts']={k:v['count'] for k,v in native_summary['issues'].items() if k.startswith('prop:')}
  acceptance['propGatePassed']=bool(PROP_STRICT and not acceptance['missingPropLifecycleCoverage'] and not acceptance['propIssueCounts'])
  acceptance['nativeGatePassed']=cat_count>0 and cat_near>0 and not (missing or missing_gait or missing_hands or any(not k.startswith('prop:') for k in native_summary['issues']) or not acceptance['footCatchPhysical'])
  acceptance['physicalGatePassed']=acceptance['nativeGatePassed'] and (acceptance['propGatePassed'] if PROP_STRICT else True)
  write()
  print('R8 actual game completed',ORDER,success,'native gate',acceptance['physicalGatePassed'],'issues',{k:v['count'] for k,v in native_summary['issues'].items()},flush=True)
  assert acceptance['physicalGatePassed'], acceptance
 except Exception:
  try:checkpoint('failure');capture('failure-review','whole')
  except Exception:pass
  raise
 finally:
  write();b.close()
