"""One actual WebGL context: integrated room, 17 review images, triangle-based
walking and material inspection. Separate portal-input test verifies UI events.
No image manipulation beyond image format/thumb conversion.
"""
import os,json,base64,io
from pathlib import Path
from playwright.sync_api import sync_playwright
from PIL import Image
ROOT=os.environ.get('EP01_ROOT','http://127.0.0.1:8788')
OUT=Path(os.environ.get('CAPTURE_DIR','/tmp/ep01-round2-integrated'))
OUT.mkdir(parents=True,exist_ok=True)
with sync_playwright() as p:
 opts={'headless':True,'args':['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']}
 if os.environ.get('CHROMIUM'):opts['executable_path']=os.environ['CHROMIUM']
 b=p.chromium.launch(**opts);page=b.new_page(viewport={'width':800,'height':450});errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
 page.add_init_script("window.requestAnimationFrame=()=>0;window.cancelAnimationFrame=()=>{};")
 page.goto(ROOT+'/episodes/ep01/v6/index.html?qa=1')
 page.wait_for_function("()=>window.EP01?.ready",polling=100,timeout=180000)
 stations=page.evaluate("()=>EP01.reviewStations")
 assert len(stations)==17
 rows=[]
 for s in stations:
  v=page.evaluate("""(r)=>{const app=EP01,root=app.world.root,scene=app.scene,rule=app.getState();
          if(!app.invoke('ep01:review:'+r.id))throw Error('invalid review '+r.id);
          let actual=app.getStudioState(),cur=app.story.view.last(),camera=app.camera;
          if(app.world.root!==root||app.scene!==scene||actual.activeCamera!==r.camera||Math.abs(cur.t-r.time)>.001)throw Error('review not same world '+r.id);
          return {id:r.id,camera:r.camera,time:cur.t,phase:app.getState().phase,chips:cur.rule.chipsIn,position:camera.position.toArray(),fov:camera.fov,near:camera.near};}""",s)
  w,h=(1280,720) if s['id']=='whole' else (800,450)
  img=page.evaluate("""([w,h])=>{const a=EP01,r=a.renderer,c=a.camera;r.setPixelRatio(1);r.setSize(w,h,false);c.aspect=w/h;c.updateProjectionMatrix();return a.capture()}""",[w,h])
  im=Image.open(io.BytesIO(base64.b64decode(img.split(',')[1]))).convert('RGB')
  im.save(OUT/(s['id']+'.webp'),quality=91,method=4)
  im.resize((320,180),Image.Resampling.LANCZOS).save(OUT/(s['id']+'-thumb.webp'),quality=88)
  v['imageSize']=list(im.size);rows.append(v)
  (OUT/'station-proof.json').write_text(json.dumps(rows,ensure_ascii=False,indent=2))
  print('station',s['id'],flush=True)
 data=page.evaluate("""()=>{const I=EP01,W=I.walkView,S=EP01Space,L=EP01Layout,assert=(x,m)=>{if(!x)throw Error(m)},d=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]),legal=p=>S.obstacleClearance(p)>=.211&&W.canStand(p);
 I.invoke('ep01:review:whole');const before=I.getState(),root=I.world.root;
 assert(I.invoke('ep01:walk:start'),'cannot enter observer walking');let path=[W.state().p],length=0;
 function goto(goal){
  const start=W.state().p; const ox=-7.7,oz=-4.2,step=.20,width=78,height=43,to=k=>[ox+k%width*step,oz+Math.floor(k/width)*step],queue=[],from=new Map();
  const clear=(a,b)=>{let n=Math.max(1,Math.ceil(d(a,b)/.025));for(let j=1;j<=n;j++){let t=j/n;if(!legal([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]))return false;}return true};
  for(let k=0;k<width*height;k++)if(d(start,to(k))<.30&&clear(start,to(k))){queue.push(k);from.set(k,-1)}
  let end=-1;for(let h=0;h<queue.length;h++){let k=queue[h],p=to(k);if(d(p,goal)<.35&&clear(p,goal)){end=k;break}let x=k%width,z=Math.floor(k/width);for(let dx of [-1,0,1])for(let dz of [-1,0,1]){if(!dx&&!dz||x+dx<0||x+dx>=width||z+dz<0||z+dz>=height)continue;let j=k+dx+dz*width;if(!from.has(j)&&clear(p,to(j))){queue.push(j);from.set(j,k)}}}
  assert(end>=0,'human path missing to '+goal);let arr=[goal];while(end>=0){arr.push(to(end));end=from.get(end)}arr.push(start);arr.reverse();
  let i=0;while(i<arr.length-1){let j=arr.length-1;while(j>i+1&&!clear(arr[i],arr[j]))j--;let now=W.state().p,dst=arr[j],yaw=Math.atan2(dst[0]-now[0],-(dst[1]-now[1]));W.look(yaw-W.state().yaw,0);const len=d(now,dst);W.step(1,0,len);let reached=W.state().p;assert(d(reached,dst)<.003,'observer blocked on safe path '+JSON.stringify({reached,dst}));length+=d(now,reached);path.push(reached);i=j;}
 }
 for(const dst of [[-6.3,3.9],[-6.5,-2.9],[0,-2.95],[6.8,-2.9],[4.2,3.0],[-.45,4.2]])goto(dst);
 assert(Math.min(...path.map(p=>p[0]))<-6&&Math.max(...path.map(p=>p[0]))>6,'did not traverse both sides');
 assert(Math.max(...path.map(p=>p[1]))-Math.min(...path.map(p=>p[1]))>7,'insufficient actual depth travel');
 assert(I.world.root===root&&I.getState().clock===before.clock,'observer walk altered game/director clock');
 goto([0,-2.95]);let w=W.state();W.look(0-w.yaw,0);W.step(1,0,3);let wallStop=W.state();assert(wallStop.clearance>=.19&&wallStop.lastStop,'walk went through real room edge/console proxy');
 I.invoke('ep01:walk:stop');assert(!W.state().active,'cannot exit walk mode');I.setCamera('desk');
 assert(I.invoke('ep01:walk:micro'),'cannot enter micro walk');let m=W.state(),yaw=Math.PI/2;W.look(yaw-m.yaw,0);W.step(1,0,2.95);let under=W.state();assert(under.p[0]>4.7&&under.p[0]<6.2,'flat desk rectangle still blocks real vertical clearance '+JSON.stringify(under));
 let n=under;W.look(Math.PI-n.yaw,0);W.step(1,0,1);let pedestal=W.state();assert(pedestal.lastStop&&pedestal.p[1]<1.29,'micro walker went through desk support '+JSON.stringify(pedestal));
 I.invoke('ep01:walk:stop');return{room:[L.ROOM.x1-L.ROOM.x0,L.ROOM.z1-L.ROOM.z0],humanPath:path,walkLength:length,wallStop,microUnder:under,microPedestalStop:pedestal,clockUnchanged:true,actualOccupancy:W.actualOccupancy()};}""")
 (OUT/'actual-triangle-walk-proof.json').write_text(json.dumps(data,ensure_ascii=False,indent=2))
 print('actual walked',data['walkLength'],flush=True)
 report=page.evaluate("""()=>{const I=EP01,V=I.story.view,T=THREE,W=I.world.root,report={room:{},mechanisms:{},surfaces:[],potentialMapIssues:[]},seen=new Set();
  W.updateWorldMatrix(true,true);
  const get=(name)=>W.getObjectByName(name),box=o=>new T.Box3().setFromObject(o,true),num=x=>+x.toFixed(6),info=o=>{let b=box(o);return {min:b.min.toArray().map(num),max:b.max.toArray().map(num),size:b.getSize(new T.Vector3()).toArray().map(num)}};
  const map=t=>t?{uuid:t.uuid,source:t.image?.currentSrc?.split('/').pop()||t.image?.src?.split('/').pop()?.split('?')[0]||'procedural',width:t.image?.width,height:t.image?.height,repeat:t.repeat?.toArray(),colorSpace:t.colorSpace}:null;
  const getMat=(m)=>({name:m.name||'unnamed',type:m.type,color:m.color?.getHexString(),roughness:m.roughness,metalness:m.metalness,transparent:m.transparent,opacity:m.opacity,ior:m.ior,transmission:m.transmission,normalScale:m.normalScale?.toArray(),bumpScale:m.bumpScale,env:m.envMapIntensity,map:map(m.map),normal:map(m.normalMap),rough:map(m.roughnessMap),bump:map(m.bumpMap)});
  const names=['floor12cmBoards','rug','rearConcretePanel','eastWovenInset','referencePart_sofa','sofaUpholsteryBase','sofaUpholsteryBack','writingDeskStructure','deskStoneSlab','deskStonePedestal','glassTableRoundGlass','glassTableBrushedPedestal','orangeTableStructure','sideTableStructure','openRedTinWall','pinkChairSupport','ThirdChairBarb'];
  for(let name of names){let o=get(name);if(!o)continue;const row={name,mesh:info(o),materials:[]};o.traverse(p=>{if(!p.isMesh)return;for(let m of Array.isArray(p.material)?p.material:[p.material]){if(row.materials.some(x=>x.uuid===m.uuid))continue;row.materials.push({uuid:m.uuid,...getMat(m)});}});report.room[name]=row}
  // actual common surface/target materials, not hand-assigned per-shot color
  for(const [name,o] of Object.entries({shaft:V.spool,slotPlate:V.stage,flap:V.flap,cloth:V.liveRamp,door:V.door,lever:V.lever,chip1:V.chipGroups[0],chip2:V.chipGroups[1],key:V.key})){
   let mats=[];o?.traverse(p=>{if(!p.isMesh)return;for(let m of Array.isArray(p.material)?p.material:[p.material]){if(mats.some(x=>x.uuid===m.uuid))continue;mats.push({uuid:m.uuid,...getMat(m)});}});report.mechanisms[name]={mesh:o?info(o):null,materials:mats};}
  W.traverse(o=>{if(!o.isMesh)return;for(let m of Array.isArray(o.material)?o.material:[o.material]){if(!m||seen.has(m.uuid))continue;seen.add(m.uuid);
   if(!m.isMeshStandardMaterial&&!m.isMeshPhysicalMaterial)continue;
   const r=getMat(m);report.surfaces.push({object:o.name,...r});
   if(m.map&&(m.map===m.normalMap||m.map===m.roughnessMap))report.potentialMapIssues.push({object:o.name,reason:'same texture object used as color and data'});
   else if(r.map&&r.bump&&r.map.source!=='procedural'&&r.map.source===r.bump.source)report.potentialMapIssues.push({object:o.name,reason:'color crop also used as height proxy; visual review needed'});
   if(m.normalMap&&m.normalMap.colorSpace===T.SRGBColorSpace)report.potentialMapIssues.push({object:o.name,reason:'normal map treated as sRGB'});
  }});
  let slab=get('deskStoneSlab'),legs=[];W.traverse(o=>{if(o.name==='deskStonePedestal')legs.push(o)});
  let glass=get('glassTableRoundGlass'),glassBase=get('glassTableBrushedPedestal');
  report.contact={
    deskFootToTop:slab?legs.map(o=>num(box(slab).min.y-box(o).max.y)):[],
    glassBaseToTop:glass&&glassBase?num(box(glass).min.y-box(glassBase).max.y):null,
    actualRoomMeters:[EP01Layout.ROOM.x1-EP01Layout.ROOM.x0,EP01Layout.ROOM.z1-EP01Layout.ROOM.z0]};
  return report;}""")
 mat_summary={'materials':len(report['surfaces']),'contact':report['contact'],'potentialMapIssues':report['potentialMapIssues'],'room':report['room'],'mechanisms':report['mechanisms']}
 (OUT/'physical-material-proof.json').write_text(json.dumps(mat_summary,ensure_ascii=False,indent=2))
 print('materials',len(report['surfaces']),'map issues',len(report['potentialMapIssues']),flush=True)
 live=page.evaluate("""()=>{const a=EP01;a.invoke('ep01:live:startLocal');let before=a.firstLive.state(),r=a.world.root; a.invoke('ep01:review:whole');a.invoke('ep01:review:rescue');a.invoke('ep01:review:cat');let after=a.firstLive.state();if(JSON.stringify(before)!==JSON.stringify(after)||r!==a.world.root)throw Error('review changed live game');if(a.invoke('ep01:story:whole'))throw Error('director replaced live');a.invoke('ep01:live:exit');return{preservesLive:true,blocksDirectorDuringLive:true}}""")
 assert not errors,errors
 (OUT/'integrated-proof.json').write_text(json.dumps({'stations':rows,'walk':data,'live':live,'materialCount':len(report['surfaces']),'errors':errors},ensure_ascii=False,indent=2))
 b.close()
