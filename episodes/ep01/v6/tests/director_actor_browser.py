"""Validate director poses and prop contacts through the original EP01 portal.
No live rule events are driven or modified by this test. Geometry is measured
from the same shared native cast rendered in the actual studio.
"""
from playwright.sync_api import sync_playwright
from pathlib import Path
import base64,json,os
root=os.getenv('EP01_ROOT','http://127.0.0.1:8798')
out=Path(__file__).resolve().parents[1]/'evidence'
with sync_playwright() as p:
 args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']
 opts={'headless':True,'args':args}
 if os.getenv('CHROMIUM'):opts['executable_path']=os.getenv('CHROMIUM')
 b=p.chromium.launch(**opts);page=b.new_page(viewport={'width':1280,'height':720})
 errs=[];page.on('pageerror',lambda e:errs.append(str(e)))
 page.add_init_script('window.requestAnimationFrame=()=>0;window.cancelAnimationFrame=()=>{};')
 if os.getenv('DIRECT')=='1':
  page.goto(root+'/episodes/ep01/v6/index.html?qa=1');f=page.main_frame;f.wait_for_function('()=>window.EP01?.ready',timeout=120000,polling=100)
 else:
  page.goto(root+'/#ep01')
  page.wait_for_function("()=>[...document.querySelectorAll('iframe')].some(f=>{try{return f.contentWindow.EP01?.ready}catch{return false}})",timeout=120000,polling=100)
  f=next(fr for fr in page.frames if '/episodes/ep01/v6/index.html' in fr.url)
 data=f.evaluate('''()=>{
  const A=EP01.story,D=EP01Story,T=THREE,cast=A.view.cast;
  const assert=(x,m)=>{if(!x)throw Error(m)};
  const oldAnchors={aye:[-3.824,.321],cheng:[-3.849,.35],chen:[-3.847,.389]};
  for(let [id,p] of Object.entries(oldAnchors))assert(Math.hypot(...D.at(id,71).p.map((v,i)=>v-p[i]))<1e-8,'first-chip local feet changed '+id);
  const tow=[];for(let t of [0,.2,2,9.4,11,20,40,51.75,403,410,444,476.5,495,530,600,629.9,790,812,871,934.9,1005,1020,1099,1119.9,1631,1655,1700,1749.8]){
   A.seek(t);const q=A.sample(t),w=q.directorTow,a=q.players[w.actor];
   let h=cast.handWorld(A.actors[w.actor],'R').toArray(),error=Math.hypot(...h.map((v,i)=>v-w.gripTarget[i]));
   const anchorDistance=Math.hypot(w.shaftAnchor[0]-q.props.spool[0],w.shaftAnchor[2]-q.props.spool[1]);
   tow.push({t,actor:w.actor,target:w.gripTarget,palm:h,error,shaftAnchor:w.shaftAnchor,anchorDistance});
   assert(anchorDistance<=.02051,'tow leaves shaft '+t);
  }
  const slots=[];for(let [t,id,i] of [[480,'aye',0],[938,'cheng',1],[1755,'cheng',2]]){
   A.seek(t);let q=A.sample(t),a=q.players[id],error=A.view.auditContact(id,a.target,a.hand),real=A.view.chipGroups[i].position.toArray();
   slots.push({t,id,i,error,palmTarget:a.target,slot:D.anchors.slot[i],real,scored:q.chips[i]});
   assert(q.chips[i]&&a.target!==null&&Math.hypot(real[0]-D.anchors.slot[i][0],real[2]-D.anchors.slot[i][1])<1e-7,'wrong rendered slot '+t);
  }
  const exit=[];let gateT=null;
  for(let i=0;i<=32;i++){const t=769+i*.25;A.seek(t);const q=A.sample(t),a=q.players.aye,door=A.view.door.position.y;
   const l=cast.native(A.actors.aye).footL,r=cast.native(A.actors.aye).footR,feet=[l,r].map(o=>new T.Box3().setFromObject(o,true));
   exit.push({t,p:a.p,y:a.y,door,soleY:feet.map(x=>x.min.y),moving:a.moving});
   if(a.p[0]<EP01Layout.POD.x-.038&&t<773){assert(door>=.06499,'actor enters closed leaf');assert(Math.abs(a.p[1]-(EP01Layout.POD.z+.028))<.003,'actor not on offset exit');}
  }
  const cat=EP01.world.hooks.catRig,skin=[];cat.group.traverse(o=>{if(o.isSkinnedMesh)skin.push(o)});
  const paw=[];if(skin.length){const mesh=skin[0],wanted=new Set(mesh.skeleton.bones.map((b,i)=>/frontToeL|frontFootL/.test(b.name)?i:-1).filter(i=>i>=0)),weights=mesh.geometry.attributes.skinWeight,ix=mesh.geometry.attributes.skinIndex,I=[];
   for(let i=0;i<ix.count;i++){let ids=[ix.getX(i),ix.getY(i),ix.getZ(i),ix.getW(i)],w=[weights.getX(i),weights.getY(i),weights.getZ(i),weights.getW(i)];if(ids.reduce((sum,k,j)=>sum+(wanted.has(k)?w[j]:0),0)>.5)I.push(i)}
   for(let t of [88,118,330,395,399,403,404,405,407,480,490]){A.seek(t);mesh.updateWorldMatrix(true,false);mesh.skeleton.update();let box=new T.Box3(),v=new T.Vector3();for(let i of I){mesh.getVertexPosition(i,v);box.expandByPoint(v.applyMatrix4(mesh.matrixWorld))}
    const actors=Object.fromEntries(D.ids.map(id=>{let b=new T.Box3().setFromObject(A.actors[id],true),dist=Math.hypot(Math.max(0,b.min.x-box.max.x,box.min.x-b.max.x),Math.max(0,b.min.y-box.max.y,box.min.y-b.max.y),Math.max(0,b.min.z-box.max.z,box.min.z-b.max.z));return [id,{distance:dist,overlap:b.intersectsBox(box)}]}));
    paw.push({t,box:[box.min.toArray(),box.max.toArray()],actors});
   }
  }
  const hook=[];for(let t of [73,75,77,1497,1504,1517,1518,1525,1532,1540]){
    A.seek(t);const q=A.sample(t);for(let id of (t<100?['aye']:['aye','chen'])){const a=q.players[id];if(a.target)hook.push({t,id,kind:a.kind,error:A.view.auditContact(id,a.target,a.hand),target:a.target,faceYaw:a.yaw})}
  }
  const cup=[];for(let t of [1108,1112,1117.9]){
   A.seek(t);const q=A.sample(t),a=q.players.cheng,eye=new T.Vector3(a.p[0],a.y+EP01Layout.SCALE.eye,a.p[1]),target=new T.Vector3(...a.focus),ray=new T.Raycaster(eye,target.clone().sub(eye).normalize(),.001,Math.max(.001,eye.distanceTo(target)-.003));
   const src=A.actors.cheng,within=(o,ancestor)=>{for(let n=o;n;n=n.parent)if(n===ancestor)return true;return false},visible=o=>{for(let n=o;n;n=n.parent)if(!n.visible)return false;return true};
   const blocks=ray.intersectObject(EP01.world.root,true).filter(h=>visible(h.object)&&!within(h.object,src)&&!h.object.userData.nonSolidDecal&&(Array.isArray(h.object.material)?h.object.material:[h.object.material]).some(m=>m&&(!m.transparent||m.opacity>.45)));
   cup.push({t,skill:a.skill,charges:a.charges,eye:eye.toArray(),target:target.toArray(),distance:eye.distanceTo(target),blocked:blocks.map(h=>h.object.name||h.object.parent?.name).slice(0,4)});
   assert(a.skill==='杯影远看'&&a.charges===0&&eye.distanceTo(target)<=.5,'actual cup eye radius/charge '+t);
  }
  const taskFrames=[];for(let t of [-10,12,75,110,350,480,640,705,729,751,775,938,985,1112,1155,1335,1504,1555,1615,1755,1800]){
   const q=A.sample(t);taskFrames.push({t,scene:q.beat.id,camera:q.cameraId,actors:Object.fromEntries(Object.entries(q.players).map(([id,a])=>[id,{kind:a.kind,task:a.task,skill:a.skill,poseTime:a.poseTime,p:a.p,y:a.y,focus:a.focus}]))});
  }
  return {tow,slots,exit,paw,hook,cup,taskFrames,range:D.groupAudit,scope:'actual rendered director cast and physical props; no automatic live score changes'};
 }''')
 (out/'director-actor-proof.json').write_text(json.dumps(data,ensure_ascii=False,indent=2))
 assert all(v['error']<.002 for v in data['tow']),[v for v in data['tow'] if v['error']>=.002]
 assert all(v['error']<.002 for v in data['slots']),data['slots']
 assert all(v['error']<.002 for v in data['hook']),data['hook']
 assert not [(r['t'],i) for r in data['paw'] for i,a in r['actors'].items() if a['overlap']],data['paw']
 assert all(not v['blocked'] for v in data['cup']),data['cup']
 assert not errs,errs
 (out/'director-actor-proof.json').write_text(json.dumps(data,ensure_ascii=False,indent=2))
 if os.getenv('CAPTURE')=='1':
  for t,name,cam in [(-10,'prep','green_slots'),(10,'stop','overview'),(75,'lift','under_sofa'),(729,'press','pod'),(771.5,'exit','pod'),(938,'slot2','green_slots'),(1755,'slot3','green_slots'),(1800,'last','green_slots'),(1532,'caught','pod_hook'),(1112,'cup','cup_floor')]:
   img=f.evaluate('''([t,cam])=>{EP01.story.seek(t);EP01.setCamera(cam);return EP01.capture()}''',[t,cam])
   (out/f'director-actor-{name}.png').write_bytes(base64.b64decode(img.split(',')[1]))
 print('PASS',len(data['tow']),'tow contacts;',len(data['slots']),'slot contacts;',len(data['exit']),'offset egress samples; max tow',max(v['error'] for v in data['tow']))
 b.close()
