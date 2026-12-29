global.Option=class{};global.Path2D=class{constructor(){return noop}};
const fs=require('fs'),vm=require('vm');global.window=global;global.self=global;let no=()=>{},noop=new Proxy(no,{get:(o,k)=>k in o?o[k]:noop,apply:()=>noop});const el=()=>new Proxy({width:1120,height:640,style:{},classList:noop,children:[],clientWidth:1120,clientHeight:640,dataset:{},options:[],append(x){this.children.push(x)},appendChild(x){this.append(x);return x},getContext(){return new Proxy({measureText:()=>({width:130}),getImageData:(x,y,w,h)=>({data:new Uint8ClampedArray(w*h*4)}),createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),canvas:this},{get:(o,k)=>o[k]||noop})},value:'1',querySelector:()=>null,querySelectorAll:()=>[],textContent:''},{get:(o,k)=>k in o?o[k]:noop})
const elems={};global.document={body:el(),documentElement:el(),createElement:el,createElementNS:el,getElementById:id=>elems[id]??=el(),querySelector:()=>null,querySelectorAll:()=>[],addEventListener:no,removeEventListener:no};Object.assign(global,{Image:class{addEventListener(){}},location:{search:'?qa=1'},devicePixelRatio:1,innerWidth:1100,innerHeight:640,addEventListener:no,removeEventListener:no,matchMedia:()=>({matches:false,addEventListener:no}),requestAnimationFrame:no,ResizeObserver:class{observe(){}},cancelAnimationFrame:no})
let html=fs.readFileSync('index.html','utf8');for(let [,name] of html.matchAll(/<script src="src\/(.*?)">/g)){
name=name.split('?')[0];let code=fs.readFileSync('src/'+name,'utf8');
if(name==='main.js')code=code.replace('await presentInitialFrame();','window.Q={camKey:()=>camKey,crewWindow61,actorBlocking61,drawStage5RealPalm,stageBoard61,target,syncWorld,selectStation,game,whiteBoarding,ppl,darkboxes,shipObj,ship,castFactory,st,whiteObj,whiteBoat,setCamera,changeMode,refresh};window.ep07.ready=true;return;')
vm.runInThisContext(code,{filename:name})
if(name==='three.min.js'){THREE.WebGLRenderer=class{constructor(){return new Proxy({domElement:el(),getPixelRatio:()=>1,getSize:()=>({x:1100,y:640}),getContext:()=>({getExtension:()=>null}),shadowMap:{},capabilities:{getMaxAnisotropy:()=>4}},{get:(o,k)=>o[k]||noop})}};THREE.PMREMGenerator=class{fromEquirectangular(){return {texture:null}}dispose(){}}}
}





setTimeout(()=>{try{
const T=THREE,V=(...a)=>new T.Vector3(...a),assert=require('node:assert/strict');
Q.selectStation(4,true);Q.game.seek(3*180+12,{replay:true});Q.syncWorld(Q.game.currentState(),performance.now()/1000);
for(const face of process.argv.includes('--A')?['A']:['A','B']){
 const side=Q.st[3][face],g=side.group,d=side.factoryFlow,W=d.inspectionQA,load=d.load;
 d.seek(0);g.updateWorldMatrix(true,true);
 const nav=EP07IslandNav.create(T,g,{bounds:[47,68,66.5,71.5],radius:.25,height:1.70,step:.205,maxSlope:38,minHeight:.05});
 const start=nav.spawn(W.start[0],W.start[2],W.start[1]);console.log(face,'NAV START',start);
 const route=[];for(let x=W.start[0];x>W.foot[0];x-=.05){let p=nav.position?.slice();if(!p)break;let r=nav.move(Math.max(x-.05,W.foot[0])-p[0],0);if(!r.ok){route.push(r);break;}}
 {const p=nav.position;let r=nav.move(0,W.foot[2]-p[2]);if(!r.ok)route.push(r);}console.log(face,'WALK',route,nav.position);
 const b=new T.Box3(),inv=g.matrixWorld.clone().invert(),geoBox=new T.Box3(),tmp=new T.Matrix4(),mat=new T.Matrix4();let tri=[],BB=new T.Box3(),A=V(),B=V(),C=V();
 const room=new T.Box3(V(46.24,.10,63.9),V(63.05,14.37,66.14)),edges=[];
 function belongs(o,r){for(let p=o;p;p=p.parent)if(p===r)return true;return false;}
 g.traverseVisible(o=>{if(!o.isMesh||o.material?.transparent||[load,W.stop.gate,d.platform,W.root].some(x=>belongs(o,x))||(belongs(o,W.pusher)&&o.name!=='side pusher protected electrical conduit'))return;const geo=o.geometry,p=geo.attributes.position,idx=geo.index;if(!p)return;if(!geo.boundingBox)geo.computeBoundingBox();tmp.multiplyMatrices(inv,o.matrixWorld);
 const collect=mx=>{BB.copy(geo.boundingBox).applyMatrix4(mx);if(!BB.intersectsBox(room))return;
 for(let i=0;i<(idx?.count??p.count);i+=3){A.fromBufferAttribute(p,idx?idx.getX(i):i).applyMatrix4(mx);B.fromBufferAttribute(p,idx?idx.getX(i+1):i+1).applyMatrix4(mx);C.fromBufferAttribute(p,idx?idx.getX(i+2):i+2).applyMatrix4(mx);const bb=new T.Box3().setFromPoints([A,B,C]);if(bb.intersectsBox(room))tri.push({tr:new T.Triangle(A.clone(),B.clone(),C.clone()),bb,name:o.name,mat:o.material?.name});}};
 if(o.isInstancedMesh){for(let i=0;i<o.count;i++){o.getMatrixAt(i,mat);collect(new T.Matrix4().multiplyMatrices(tmp,mat));}}else collect(tmp);
 });
 function originBounds(o){const r=new T.Box3(),oi=o.matrixWorld.clone().invert();o.traverse(m=>{if(m.isMesh){if(!m.geometry.boundingBox)m.geometry.computeBoundingBox();r.union(m.geometry.boundingBox.clone().applyMatrix4(new T.Matrix4().multiplyMatrices(oi,m.matrixWorld)));}});return r;}
 const lb=originBounds(load);console.log(face,'CRATE BOUNDS',lb.min.toArray(),lb.max.toArray(),'static triangles',tri.length);
 const fixtureRoom=new T.Box3(V(W.foot[0]-.6,14.05,W.foot[2]-.70),V(W.foot[0]+.6,14.80,W.foot[2]+.20)).applyMatrix4(g.matrixWorld);
 const nearby=[];g.traverseVisible(o=>{if(!o.isMesh||o.material?.transparent||belongs(o,W.button)||belongs(o,load))return;const geo=o.geometry;if(!geo.boundingBox)geo.computeBoundingBox();
 function add(mx){let bb=geo.boundingBox.clone().applyMatrix4(mx);if(!bb.intersectsBox(fixtureRoom))return;const proxy=new T.Mesh(geo.clone().applyMatrix4(mx),o.material);proxy.updateMatrixWorld(true);nearby.push({name:o.name,bb,tool:EP07KeyContactV40.create(T,proxy)});}
 if(o.isInstancedMesh){for(let i=0;i<o.count;i++){o.getMatrixAt(i,mat);add(new T.Matrix4().multiplyMatrices(o.matrixWorld,mat));}}else add(o.matrixWorld);
 });
 let handFixturePen=0,fixtureHits=[],fixtureSamples=0,actorWalkErrors=[],actorWalkSamples=0,maxFootError=0,supportSamples=0,eyes=[],cameraShots=[];{let p=nav.position;const r=nav.move(0,W.start[2]-p[2]);if(!r.ok)route.push(r);for(let x=p[0]+.05;x<W.start[0]+.05;x+=.05){const q=nav.position;const m=nav.move(Math.min(x,W.start[0])-q[0],0);if(!m.ok){route.push(m);break;}}}
 const skinTool=EP07KeyContactV40.create(T,W.cap),stemTool=EP07KeyContactV40.create(T,W.stem);let last=null,counts={},grips=[],hits=[],gateHits=[],pushHits=[],pushContact=0,maxPushGap=0,maxStep=0,contactN=0,maxGap=0,maxPen=0,maxStemPen=0,supportFailures=[],supportGap=0;
 for(let k=0;k<=d.duration*30;k++){
  const t=k/30,s=d.setProgress(t/d.duration);g.updateWorldMatrix(true,true);
  if(k===1236||k===1254){
  const actor=W.getRig(),head=Q.castFactory.native(actor).head;
  const meshes=[];g.traverseVisible(o=>{if(o.isMesh&&!belongs(o,actor)&&!o.material?.transparent)meshes.push(o);});
  for(let eye of [-.032,.032])for(let X of [-.21,.0,.21]){const a=head.localToWorld(V(eye,.105,.090)),b=load.localToWorld(V(X,.39,.39)),ray=new T.Raycaster(a,b.clone().sub(a).normalize(),.012,a.distanceTo(b)+.03),h=ray.intersectObjects(meshes,false)[0];eyes.push({t,eye,X,visible:!!h&&belongs(h.object,load),name:h?.object.name||null,distance:h?.distance});}
 }
  if([1305,1369,1479,1644,1710,1836].includes(k)){
   const pose=d.cameraAt(),gaze=g.localToWorld(V(...pose.target)),eye=g.localToWorld(V(...pose.eye)),mesh=[];g.traverseVisible(o=>{if(o.isMesh&&!o.material?.transparent)mesh.push(o);});
   const targetObj=t<44.65?W.cap:load,origin=targetObj===load?targetObj.localToWorld(V(0,.285,0)):W.cap.getWorldPosition(V()),camTest=new T.PerspectiveCamera(pose.fov,1.56,.02,100);camTest.position.copy(eye);camTest.up.set(0,face==='B'?-1:1,0);camTest.lookAt(gaze);camTest.updateMatrixWorld(true);
   const targets=t<44.65?[origin.clone()]:[-.19,0,.19].flatMap(X=>[.14,.42].map(Y=>load.localToWorld(V(X,Y,0))));
   const visible=targets.map(z=>{const p=z.clone().project(camTest),ray=new T.Raycaster(eye,z.clone().sub(eye).normalize(),.02,eye.distanceTo(z)+.01),h=ray.intersectObjects(mesh,false)[0];return{inside:Math.abs(p.x)<.95&&Math.abs(p.y)<.95,first:h?.object.name,good:t<44.65?(h?.object===W.cap||/hand|palm|finger/i.test(h?.object.name||'')):!!h&&belongs(h.object,load)};});
   cameraShots.push({t,pose,visible});
  }
  if(s.actor?.foot){const P=s.actor.foot,L=nav.position,dx=P[0]-L[0],dz=P[2]-L[2];if(Math.hypot(dx,dz)>1e-7){const r=nav.move(dx,dz);actorWalkSamples++;if(!r.ok)actorWalkErrors.push({t,r});}maxFootError=Math.max(maxFootError,Math.hypot(...P.map((v,i)=>v-nav.position[i])));}
  counts[s.phase]=(counts[s.phase]||0)+1;
  const cb=lb.clone().translate(load.position.clone());cb.min.addScalar(.001);cb.max.addScalar(-.001);
  if(true){for(const q of tri){if(q.bb.intersectsBox(cb)&&cb.intersectsTriangle(q.tr)){if(hits.length<10)hits.push({t,name:q.name,mat:q.mat,x:load.position.x});break;}}}
  W.stop.gate.traverse(o=>{if(!o.isMesh)return;if(!o.geometry.boundingBox)o.geometry.computeBoundingBox();let q=o.geometry.boundingBox.clone().applyMatrix4(new T.Matrix4().multiplyMatrices(inv,o.matrixWorld));if(q.intersectsBox(cb)&&gateHits.length<10)gateHits.push({t,x:load.position.x,name:o.name,gate:s.gate,q:[q.min.toArray(),q.max.toArray()],cb:[cb.min.toArray(),cb.max.toArray()]});});
  W.pusher.traverse(o=>{if(!o.isMesh||o.name==='side pusher protected electrical conduit')return;if(!o.geometry.boundingBox)o.geometry.computeBoundingBox();let q=o.geometry.boundingBox.clone().applyMatrix4(new T.Matrix4().multiplyMatrices(inv,o.matrixWorld));if(q.intersectsBox(cb)&&pushHits.length<12)pushHits.push({t,x:load.position.x,z:load.position.z,name:o.name,stroke:s.push,q:[q.min.toArray(),q.max.toArray()]});});
 if(t>=54.45&&t<=58.2){W.pad.geometry.computeBoundingBox();const M=W.pad.geometry.boundingBox.clone().applyMatrix4(new T.Matrix4().multiplyMatrices(inv,W.pad.matrixWorld)),gap=load.position.z+lb.min.z-M.max.z;pushContact++;maxPushGap=Math.max(maxPushGap,Math.abs(gap));}
  if(k%12===0){const rays=[];for(const ox of [-.15,0,.15])for(const oz of [-.29,0,.29]){const p=V(load.position.x+ox,load.position.y+.002,load.position.z+oz),w=g.localToWorld(p.clone()),r=new T.Raycaster(w,V(0,-1,0).transformDirection(g.matrixWorld),.0001,.05);const h=r.intersectObject(g,true).find(z=>!belongs(z.object,load));if(h){const y=g.worldToLocal(h.point.clone()).y,delta=load.position.y-y;rays.push(delta);}}
   supportSamples+=rays.length;if(rays.length<3||rays.some(y=>y<-.001||y>.012))supportFailures.push({t,x:load.position.x,rays});else supportGap=Math.max(supportGap,...rays);
  }
  if(last)maxStep=Math.max(maxStep,last.distanceTo(load.position));last=load.position.clone();
  if(s.actor?.gap!=null&&k%3===0){const native=Q.castFactory.native(W.getRig()),meshes=native.handR.parent.children.filter(o=>o.isMesh),measures=meshes.map(o=>skinTool.measure(o)),S=meshes.map(o=>stemTool.measure(o)),gap=Math.min(...measures.map(q=>q.gap)),pen=Math.max(...measures.flatMap(q=>[q.maxPenetration,q.reversePenetration]));maxGap=Math.max(maxGap,gap);maxPen=Math.max(maxPen,pen);maxStemPen=Math.max(maxStemPen,...S.flatMap(q=>[q.maxPenetration,q.reversePenetration]));contactN++;
 const limbs=meshes.slice();W.getRig().traverse(o=>{if(o.isMesh&&/^R (cuff|jacket sleeve)/.test(o.name))limbs.push(o);});for(const o of limbs){if(!o.geometry.boundingBox)o.geometry.computeBoundingBox();const bb=o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld);for(const q of nearby){if(!bb.intersectsBox(q.bb))continue;fixtureSamples++;const m=q.tool.measure(o),p=Math.max(m.maxPenetration,m.reversePenetration);handFixturePen=Math.max(p,handFixturePen);if(p>.0025&&fixtureHits.length<10)fixtureHits.push({t,part:o.name,name:q.name,penetration:p});}}
 if(gap>.003||pen>.0025)grips.push({t,marker:s.actor.gap,gap,pen});}
 }
 const contiguous=d.inspect(),beltClear=load.position.z+lb.min.z-(64.5+1.39*.5);assert(beltClear>.020,'returned main belt still blocked');const identity=load.uuid;assert(contiguous.crateUUID===identity);d.seek(42);assert(!W.stop.setReceiveOpen(true),'loaded stop must reject movement');d.seek(45.0);assert(W.stop.setReceiveOpen(true),'unloaded stop should allow opening');d.seek(64);
 // Native out-of-reach actual knob fault: displace only that visible cap,
 // no synthetic contact flag, then run chronological frames. The same crate
 // must stay on its inspection stop and the same gate remain shut.
 d.seek(42);const oldCap=W.cap.position.clone();W.cap.position.z+=1.8;let blocked=null;for(let t=42.0333333333;t<=43.5;t+=1/30){const r=d.setProgress(t/d.duration);if(r.blocked){blocked=r;break;}}
 assert(blocked);const stalledAt=d.inspect().t,stalledCrate=d.load.position.clone(),stalledGate=W.stop.gate.position.y;let resumeFails=0;
 // Tamper test: emulate repeatedly clicking resume while the caller incorrectly
 // keeps accumulating elapsed time. The public playback API must reject *every*
 // attempt instead of flipping into editor-cut mode after > .25 seconds.
 for(let i=1;i<=24;i++){const q=d.setProgress((stalledAt+i*.10)/d.duration);if(q.blocked)resumeFails++;assert.equal(q.t,stalledAt);assert(d.load.position.distanceTo(stalledCrate)<1e-9&&Math.abs(W.stop.gate.position.y-stalledGate)<1e-9);}
 assert.equal(resumeFails,24);
 W.cap.position.copy(oldCap);assert(blocked&&Math.abs(d.load.position.x-50)<1e-8&&Math.abs(W.stop.gate.position.y-W.stop.closedY)<1e-8,'physical missing-knob press must not authorize freight movement');
 // After restoring the actual cap and resuming from the *committed* clock,
 // physical contact may legitimately authorize. Editor cuts remain distinct.
 let restored=null;for(let i=1;i<=10;i++){restored=d.setProgress((stalledAt+i/30)/d.duration);assert(!restored.blocked);}
 assert(restored.authorized&&restored.x>50,'correct physical resume at stopped time must work');
 const cut1=d.seek(54.8,{directorCut:true}),cut2=d.seek(54.8+1/30,{directorCut:true});
 assert(cut1.manualCut&&cut2.manualCut&&!cut1.authorized&&!cut2.authorized&&!cut1.blocked&&!cut2.blocked&&cut2.z>cut1.z);
 const deniedAfterCut=d.setProgress((cut2.t+1/30)/d.duration);assert(deniedAfterCut.blocked&&!deniedAfterCut.authorized,'director cut cannot mint playback authorization');
 d.seek(0);
 console.log('RESULT',JSON.stringify({face,routeErrors:route,beltClear,eyes,cameraShots,actorWalkErrors:actorWalkErrors.slice(0,10),actorWalkSamples,maxFootError,supportSamples,missingPressFault:blocked.blocked,repeatedResumeDenied:resumeFails,restoredPhysicalResume:restored.authorized,manualAdjacentMoved:cut2.z-cut1.z,foot:nav.position,start,counts,maxStep,staticHits:hits,gateHits,pushHits,pushContact,maxPushGap,supportFailures:supportFailures.slice(0,8),supportGap,grips:grips.slice(0,12),maxGap,maxPen,contactN,maxStemPen,handFixturePen,fixtureSamples,fixtureHits,final:contiguous}));if(route.length||actorWalkErrors.length||cameraShots.some(s=>!s.visible.some(v=>v.inside&&v.good))||eyes.filter(x=>x.visible).length<8||maxFootError>.025||!start.ok||hits.length||gateHits.length||supportFailures.length||grips.length||maxGap>.003||maxPen>.0025||maxStemPen>.0025||handFixturePen>.0025||!contiguous.authorized||contiguous.phase!=='side berth seated / main belt clear'||pushHits.length||maxPushGap>.002)process.exitCode=1;
}
process.exit(process.exitCode||0);
}catch(e){console.error(e.stack);process.exit(1)}},10);
