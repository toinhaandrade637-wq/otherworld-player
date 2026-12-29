"""Real portal controls + static actual canStand connectivity + public swept walk
movement along sampled paths. A disconnected raster is not proof of physical
unreachability; locally refine and actually attempt bounded route when possible.
"""
import os,json,hashlib,math,base64
from pathlib import Path
from playwright.sync_api import sync_playwright
from r8_evidence_io import ResourceGuard,init_journal,append_rows,gzip_witness
P=Path(__file__).parent;ROOT=os.getenv('EP01_ROOT','http://127.0.0.1:8799');OUT=Path(os.environ['EP01_OUT']);OUT.mkdir(parents=True,exist_ok=False)
mp=Path(os.environ['EP01_R8_MANIFEST']);sha=hashlib.sha256(mp.read_bytes()).hexdigest();m=json.loads(mp.read_text());assert sha==os.environ['EP01_R8_EXPECT_MANIFEST_SHA'] and m['candidate']=='R8-final-frozen' and m['profile']=='R14+R9+approved-domestic'
graph=(P/'room_connected_walk_probe.js').read_text();dense=(P/'room_connected_walk_dense.js').read_text();rows=OUT/'actual-walk-routes.ndjson.gz';init_journal(rows);guard=ResourceGuard(OUT);guard.check()
proof={'sourceManifestSHA256':sha,'status':'NOT_CERTIFIED','scope':'actual static current-world canStand raster + edge subdivisions; actual public swept observer movement, not guaranteed continuous or dynamic actors; human nearest viewpoint not claim standing inside furniture; disconnected raster is unresolved until local refinement/actual input','graphSHA256':hashlib.sha256(graph.encode()).hexdigest(),'denseSHA256':hashlib.sha256(dense.encode()).hexdigest(),'cases':[],'errors':[],'unresolved':[]}
def write():proof['journal']=gzip_witness(rows);(OUT/'summary.json').write_text(json.dumps(proof,ensure_ascii=False,indent=2))
def dist(a,b):return math.dist(a,b)
with sync_playwright() as pw:
 opts={'headless':True,'args':['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']}
 if os.getenv('CHROMIUM'):opts['executable_path']=os.environ['CHROMIUM']
 b=pw.chromium.launch(**opts);p=b.new_page(viewport={'width':800,'height':450});p.on('pageerror',lambda e:proof['errors'].append(str(e)))
 p.on('console',lambda x:proof['errors'].append(x.text) if x.type=='error' and any(k in x.text.lower() for k in ('shader','webglprogram','gl_invalid')) else None)
 try:
  p.goto(ROOT+'/#ep01',wait_until='domcontentloaded');p.wait_for_function("()=>[...document.querySelectorAll('iframe')].some(f=>{try{return f.contentWindow.EP01?.ready}catch{return false}})",timeout=180000,polling=100)
  f=next(fr for fr in p.frames if '/episodes/ep01/v6/index.html' in fr.url)
  def route(label):
   panel=p.locator('#studio-panel')
   if not panel.is_visible():p.get_by_role('button',name='路线',exact=True).click()
   e=p.get_by_role('button',name=label,exact=True).first;e.wait_for(state='visible',timeout=30000);assert e.is_enabled(),label;e.click(timeout=30000)
   if p.locator('#panel-close').is_visible():p.locator('#panel-close').click()
  def walk():return f.evaluate('()=>EP01.walkView.state()')
  def doors():return f.evaluate('()=>EP01.entryDoor.state()')
  def move_path(path,tag):
   # The production observer's actual translate method performs physical swept
   # substeps; direction is transformed relative to current yaw, no state edit.
   res=f.evaluate('''({path,tag})=>{let w=EP01.walkView,rows=[],start=w.state(),travel=0,maxErr=0;for(let [j,goal] of path.entries()){let old=w.state(),dx=goal[0]-old.p[0],dz=goal[1]-old.p[1],length=Math.hypot(dx,dz),n=Math.max(1,Math.ceil(length/(old.mode==='human'?.26:.08)));for(let k=1;k<=n;k++){let s=w.state(),p=[old.p[0]+dx*k/n,old.p[1]+dz*k/n],a=p[0]-s.p[0],b=p[1]-s.p[1],d=Math.hypot(a,b);if(d<1e-9)continue;let fw=Math.sin(s.yaw)*a-Math.cos(s.yaw)*b,side=Math.cos(s.yaw)*a+Math.sin(s.yaw)*b,ok=w.step(fw,side,d),after=w.state(),err=Math.hypot(after.p[0]-p[0],after.p[1]-p[1]);travel+=Math.hypot(after.p[0]-s.p[0],after.p[1]-s.p[1]);maxErr=Math.max(maxErr,err);rows.push({segment:j,step:k,from:s.p,target:p,actual:after.p,legal:w.canStand(after.p),error:err,scope:after.clearanceScope,stop:after.lastStop});if(err>1e-5||!w.canStand(after.p))return{tag,ok:false,start,end:after,travel,maxErr,rows}}}return{tag,ok:true,start,end:w.state(),travel,maxErr,rows}}''',{'path':path,'tag':tag})
   append_rows(rows,[{'sourceManifestSHA256':sha,**res}]);return res
  route('房间总览')
  clock0=f.evaluate('()=>EP01.getState()');world=f.evaluate('()=>EP01.world.root.uuid')
  for mode,op in [('human','closed'),('human','open'),('micro','closed')]:
   if walk()['active']:route('退出步行 / 返回机位')
   if op=='open' and not doors()['open']:route('实际开门核对')
   if op=='closed' and doors()['open']:route('关闭实体门')
   assert bool(doors()['open'])==(op=='open'),doors()
   route('进入房间步行（人高）' if mode=='human' else '3cm 视高步行浏览');assert walk()['mode']==mode
   label=mode+'-'+op;case={'mode':mode,'door':op,'start':walk(),'routes':[]};proof['cases'].append(case);write()
   g=f.evaluate(graph,mode);assert g['origin'][0]<8 and g['legalSamples']>0,g;case['graphFile']=label+'-graph.json';(OUT/case['graphFile']).write_text(json.dumps(g,ensure_ascii=False,indent=2));case['graphSHA256']=hashlib.sha256((OUT/case['graphFile']).read_bytes()).hexdigest();case['components']=g['components'];case['coverageCounts']={k:len(g[k]) for k in ('zones','locations','hall')};case['seed']=g['seed']
   origin=g['origin'];seed=g['seed'];r=move_path([seed],label+':seed');assert r['ok'],r
   for item in g['zones']+g['locations']+g['hall']:
    rid=item['id'];near=item['nearestLegal'];reachable=item['nearestReachable'];static_path=item['routeFromSeed'];is_hall=rid in ('entry-throat','foyer-end')
    summary={'id':rid,'requested':item['requested'],'nearestLegal':near,'nearestReachable':reachable,'requestedLegal':f.evaluate('(p)=>EP01.walkView.canStand(p)',item['requested']),'staticComponent':item['nearestLegalComponent'],'nearestLegalDistance':item['nearestLegalDistance'],'nearestReachableDistance':item['reachableDistance']};case['routes'].append(summary)
    # Closed doorway is intended separated. Do not classify the foyer as a
    # general bug merely because connectivity differs; verify actual physical stop.
    if mode=='human' and op=='closed' and is_hall:
     summary['status']='expected-closed-door-boundary';
     if rid=='foyer-end' and item['nearestLegalComponent']==1:proof['unresolved'].append({'case':label,'id':rid,'why':'closed door graph unexpectedly connected to foyer'});summary['status']='unexpected-connected-closed-door'
     if rid=='entry-throat' and static_path:
      a=move_path(static_path,label+':closed-throat-approach');summary['actualApproach']=a['ok'];assert a['ok']
      goal=[8.25,item['requested'][1]];stop=move_path([goal],label+':closed-door-attempt');summary['closedAttempt']={'arrived':stop['ok'],'end':stop['end']['p'],'stop':stop['end']['lastStop']};assert not stop['ok'] and stop['end']['p'][0]<8.25,stop
      back=move_path([a['end']['p']]+list(reversed(static_path[:-1])),label+':closed-throat-return');assert back['ok'],back
     continue
    if not static_path or not near or not reachable:summary['status']='unresolved-static-sampling';proof['unresolved'].append({'case':label,'id':rid,'why':'no static reachable sample'});continue
    path=list(static_path)
    if item['nearestLegalComponent']!=1:
     refine=f.evaluate(dense,{'from':reachable,'goal':near,'mode':mode});summary['refinement']=refine
     if refine['status']=='refined-route-to-nearest-legal':path+=refine['path']
     else:
      summary['status']='unresolved-local-sampling-not-physical-inaccessibility';proof['unresolved'].append({'case':label,'id':rid,'why':refine['status']})
    a=move_path(path,label+':'+rid);summary.update(actualArrival=a['end']['p'],actualMetres=a['travel'],actualMaxError=a['maxErr'],actualRouteArrived=a['ok'])
    expected=path[-1]
    if not a['ok'] or dist(a['end']['p'],expected)>1e-5:summary['status']='actual-route-failed';proof['unresolved'].append({'case':label,'id':rid,'why':'real movement did not arrive'});write();raise AssertionError(summary)
    if 'status' not in summary:summary['status']='actual-nearest-legal-viewpoint-arrived'
    if summary['requestedLegal'] and mode=='micro' and dist(a['end']['p'],item['requested'])>.08:summary['status']='micro-legal-goal-not-reached-locally';proof['unresolved'].append({'case':label,'id':rid,'why':summary['status']})
    # Reverse only actual legal translated waypoints, not reset or teleport.
    back=move_path(list(reversed(path[:-1])),label+':'+rid+':return');assert back['ok'] and dist(back['end']['p'],seed)<=1e-5,back
    guard.check();write()
   if mode=='human' and op=='open':assert any(z['id']=='foyer-end' and z.get('actualRouteArrived') and z.get('actualArrival',[0])[0]>8 for z in case['routes']),'no actual foyer ingress to room-linked viewpoint'
   back=move_path([origin],label+':origin');assert back['ok']
   route('退出步行 / 返回机位');assert not walk()['active'];case['stop']=walk();write()
  if doors()['open']:route('关闭实体门')
  assert not doors()['open'] and f.evaluate('()=>EP01.world.root.uuid')==world and f.evaluate('()=>EP01.getState()')==clock0
  proof['status']='PASS_ACTUAL_SAMPLED_ROUTES' if not proof['unresolved'] and not proof['errors'] else 'NOT_CERTIFIED';write();assert proof['status']=='PASS_ACTUAL_SAMPLED_ROUTES',proof['unresolved']
 except Exception as e:
  proof['status']='NOT_CERTIFIED';proof['terminalError']=str(e)
  try:p.screenshot(path=str(OUT/'actual-failure-room-route.jpg'),type='jpeg',quality=80)
  except Exception:pass
  write();raise
 finally:write();b.close()
