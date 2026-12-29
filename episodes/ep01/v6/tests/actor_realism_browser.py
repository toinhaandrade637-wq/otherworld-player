"""Actual portal actor geometry: compare native baseline versus new presentation.
The same physical anchors/rules and original cast are used in both modes.
"""
from playwright.sync_api import sync_playwright
from pathlib import Path
import os,json,base64
url=os.getenv("EP01_ROOT","http://127.0.0.1:8798")
out=Path(__file__).resolve().parents[1]/'evidence'
with sync_playwright() as p:
 opts={'headless':True,'args':['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']}
 if os.getenv('CHROMIUM'):opts['executable_path']=os.getenv('CHROMIUM')
 b=p.chromium.launch(**opts);page=b.new_page(viewport={'width':1280,'height':720})
 errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
 page.goto(url+'/#ep01')
 page.wait_for_function("()=>[...document.querySelectorAll('iframe')].some(f=>{try{return f.contentWindow.EP01?.ready}catch{return false}})",timeout=120000)
 f=next(fr for fr in page.frames if '/episodes/ep01/v6/index.html' in fr.url)
 data=f.evaluate('''()=>{
 const A=EP01.story,D=EP01Story,R=EP01ActorRealism,T=THREE,cast=A.view.cast;
 const visible=o=>{for(let a=o;a;a=a.parent)if(!a.visible)return false;return true};
 function feet(id){let a=A.actors[id],rig=cast.native(a);return Object.fromEntries(['L','R'].map(side=>{
  let foot=rig['foot'+side],v=new T.Vector3(),low=Infinity;foot.updateWorldMatrix(true,true);
  for(let m of foot.children){if(!m.isMesh||!visible(m)||!(/ shoe$| sandal$/.test(m.name)||m.name===''))continue;let p=m.geometry.attributes.position;for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i).applyMatrix4(m.matrixWorld);low=Math.min(low,v.y);}}
  return [side,{ankle:foot.getWorldPosition(v).toArray(),sole:Number.isFinite(low)?low:null}];
 }))}
 function slip(mode){R.setEnabled(mode);let rows=[],last=null,slip=0,steps=0,peak=0;
  for(let i=0;i<53;i++){let t=20+i*.0075;A.seek(t);let a=A.sample(t).players.aye,f=feet('aye'),m=R.inspect(A.actors.aye),side=mode&&m?.stance?m.stance:(f.L.sole<=f.R.sole?'L':'R'),x=f[side],support=D.actorHeight('aye',t,[x.ankle[0],x.ankle[2]]);
   let grounded=Math.abs(x.sole-support)<.0015;
   if(last&&last.side===side&&last.grounded&&grounded){let d=Math.hypot(x.ankle[0]-last.x[0],x.ankle[2]-last.x[2]);slip+=d;peak=Math.max(peak,d);steps++;}
   rows.push({t,side,foot:x,p:a.p,grounded,support,fit:mode?m:null});last={side,x:x.ankle,grounded};
  }
  return {mode,slip,steps,peak,rows};
 }
 const baseline=slip(false),improved=slip(true);
 function bridge(mode){R.setEnabled(mode);let rows=[],max=0,prev=null;
  for(let i=0;i<=16;i++){const t=719.65+i*.025;A.seek(t);let h=cast.handWorld(A.actors.chen,'R').toArray(),q=A.sample(t),gap=prev?Math.hypot(...h.map((v,j)=>v-prev[j])):0;max=Math.max(max,gap);rows.push({t,h,gap,bridge:!!q.players.chen.bridge,holding:!!q.players.chen.target});prev=h;}
  return {mode,max,rows};
 }
 const releaseBaseline=bridge(false),releaseImproved=bridge(true);
 const staticFoot=[];for(let t of [-10,75,729,938,1315,1532,1755,1800]){A.seek(t);let q=A.sample(t);for(let id of D.ids){let m=R.inspect(A.actors[id]);if(!m?.feet)continue;for(let side of ['L','R']){let x=m.feet[side];if(!x.plant||!Number.isFinite(x.sole))continue;staticFoot.push({t,id,side,sole:x.sole,support:x.floor,error:Math.abs(x.sole-x.floor),fit:x.solve||null});}}}
 const hands=[];for(let t of [73,75,80,84,85,86,87,88,95,110,125,329,330,340,480,710,720,740,764.95,765,938,1147,1149,1300,1307,1335,1497,1504,1517,1518,1532,1540,1615,1755,1759.85,1760,1762.7,1763,1767,1767.5,1780,1784,1788,1792,1795,1800]){
  A.seek(t);let q=A.sample(t);for(let [id,p] of Object.entries(q.players))if(p.target)hands.push({t,id,kind:p.kind,error:A.view.auditContact(id,p.target,p.hand||'R')});}
 const rescue=[];for(let i=0;i<=45;i++){let t=720+i;A.seek(t);let q=A.sample(t),p=q.players.chen,m=R.inspect(A.actors.chen),rig=cast.native(A.actors.chen);rescue.push({t,error:A.view.auditContact('chen',p.target,'R'),fatigue:!!m?.pressureFatigue,chest:rig.head.parent.quaternion.toArray()});}
 const cat=EP01.world.hooks.catRig,skins=[];cat.group.traverse(o=>{if(o.isSkinnedMesh)skins.push(o)});
 const paw=[];if(skins.length){
  const m=skins[0],wanted=new Set(m.skeleton.bones.map((b,i)=>/frontToeL|frontFootL/.test(b.name)?i:-1).filter(i=>i>=0)),w=m.geometry.attributes.skinWeight,ix=m.geometry.attributes.skinIndex,I=[];
  for(let i=0;i<ix.count;i++){let a=[ix.getX(i),ix.getY(i),ix.getZ(i),ix.getW(i)],v=[w.getX(i),w.getY(i),w.getZ(i),w.getW(i)];if(a.reduce((n,k,j)=>n+(wanted.has(k)?v[j]:0),0)>.5)I.push(i)}
  for(let t of [88,118,330,395,403,404,480,1135,1140,1147,1153,1160,1181,1406,1613]){A.seek(t);m.updateWorldMatrix(true,false);m.skeleton.update();const box=new T.Box3(),v=new T.Vector3();for(let i of I){m.getVertexPosition(i,v);box.expandByPoint(v.applyMatrix4(m.matrixWorld));}
   for(let id of D.ids){const a=new T.Box3().setFromObject(A.actors[id],true),dist=Math.hypot(Math.max(0,a.min.x-box.max.x,box.min.x-a.max.x),Math.max(0,a.min.y-box.max.y,box.min.y-a.max.y),Math.max(0,a.min.z-box.max.z,box.min.z-a.max.z));paw.push({t,id,dist,overlap:a.intersectsBox(box)});}
  }
 }
 const ring=[];for(let t of [1147,1150,1153,1155,1156,1158,1160,1165]){A.seek(t);let q=A.sample(t),m=A.view.stage.getObjectByName('third_chip_linen_loop');ring.push({t,expected:q.directorRing,actual:m?.position.toArray()||null,ji:q.players.ji.p,skill:q.players.ji.skill});}
 R.setEnabled(true);
 return {scope:'same original native cast, actual rendered skeletal marks and shoe vertices; director only',baseline,improved,releaseBaseline,releaseImproved,staticFoot,hands,rescue,paw,ring};
 }''')
 data['pageErrors']=errors
 (out/'actor-realism-browser-proof.json').write_text(json.dumps(data,ensure_ascii=False,indent=2))
 print('BASELINE SLIP',data['baseline']['slip'],data['baseline']['steps'],'IMPROVED',data['improved']['slip'],data['improved']['steps'])
 print('TRANSITION MAX',data['releaseBaseline']['max'],data['releaseImproved']['max'])
 print('MAX SOLE',max(v['error'] for v in data['staticFoot']))
 print('BAD HANDS',[v for v in data['hands'] if v['error']>.002])
 print('RESCUE MAX',max(v['error'] for v in data['rescue']),'fatigue steps',sum(v['fatigue'] for v in data['rescue']))
 print('PAW OVERLAPS',[(v['t'],v['id']) for v in data['paw'] if v['overlap']])
 assert not errors,errors
 assert data['improved']['steps']>5
 assert data['improved']['slip']/data['improved']['steps']<data['baseline']['slip']/data['baseline']['steps']
 assert all(v['error']<.002 for v in data['hands']),[v for v in data['hands'] if v['error']>=.002]
 assert max(v['error'] for v in data['rescue'])<.001
 if os.getenv('CAPTURE')=='1':
  for t,name,id,new in [(20.1,'walk-native','aye',False),(20.1,'walk-grounded','aye',True),(751,'rescue','chen',True),(1315,'shoe-support','cheng',True),(1154,'ring-lift','ji',True),(1532,'hook-squat','aye',True)]:
   im=f.evaluate('''([t,id,on])=>{EP01ActorRealism.setEnabled(on);EP01.story.seek(t);let p=EP01Story.sample(t).players[id];const {camera:c,renderer:r,localSun:l}=EP01;c.position.set(p.p[0]+.105,p.y+.058,p.p[1]+.100);c.lookAt(p.p[0],p.y+.015,p.p[1]);c.fov=46;c.near=.0003;r.setPixelRatio(1);r.setSize(960,540,false);c.aspect=960/540;c.updateProjectionMatrix();l.visible=true;l.target.position.set(p.p[0],p.y+.015,p.p[1]);l.position.set(p.p[0]-.2,p.y+.4,p.p[1]+.18);return EP01.capture()}''',[t,id,new])
   (out/f'actor-realism-{name}.png').write_bytes(base64.b64decode(im.split(',')[1]))
 print('PASS actual foot motion, contact and continuous rescue')
 b.close()
