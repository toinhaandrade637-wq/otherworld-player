global.Option=class{};global.Path2D=class{constructor(){return noop}};
const fs=require('fs'),vm=require('vm');global.window=global;global.self=global;let no=()=>{},noop=new Proxy(no,{get:(o,k)=>k in o?o[k]:noop,apply:()=>noop});const el=()=>new Proxy({width:1120,height:640,style:{},classList:noop,children:[],clientWidth:1120,clientHeight:640,dataset:{},options:[],append(x){this.children.push(x)},appendChild(x){this.append(x);return x},getContext(){return new Proxy({measureText:()=>({width:130}),getImageData:(x,y,w,h)=>({data:new Uint8ClampedArray(w*h*4)}),createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),canvas:this},{get:(o,k)=>o[k]||noop})},value:'1',querySelector:()=>null,querySelectorAll:()=>[],textContent:''},{get:(o,k)=>k in o?o[k]:noop})
const elems={};global.document={body:el(),documentElement:el(),createElement:el,createElementNS:el,getElementById:id=>elems[id]??=el(),querySelector:()=>null,querySelectorAll:()=>[],addEventListener:no,removeEventListener:no};Object.assign(global,{Image:class{addEventListener(){}},location:{search:'?qa=1'},devicePixelRatio:1,innerWidth:1100,innerHeight:640,addEventListener:no,removeEventListener:no,matchMedia:()=>({matches:false,addEventListener:no}),requestAnimationFrame:no,ResizeObserver:class{observe(){}},cancelAnimationFrame:no})
let html=fs.readFileSync('index.html','utf8');for(let [,name] of html.matchAll(/<script src="src\/(.*?)">/g)){
name=name.split('?')[0];let code=fs.readFileSync('src/'+name,'utf8');
if(name==='main.js')code=code.replace('await presentInitialFrame();','window.Q={camKey:()=>camKey,crewWindow61,actorBlocking61,drawStage5RealPalm,stageBoard61,target,syncWorld,selectStation,game,whiteBoarding,ppl,darkboxes,shipObj,ship,castFactory,st,whiteObj,whiteBoat,setCamera,changeMode,refresh};window.ep07.ready=true;return;')
vm.runInThisContext(code,{filename:name})
if(name==='three.min.js'){THREE.WebGLRenderer=class{constructor(){return new Proxy({domElement:el(),getPixelRatio:()=>1,getSize:()=>({x:1100,y:640}),getContext:()=>({getExtension:()=>null}),shadowMap:{},capabilities:{getMaxAnisotropy:()=>4}},{get:(o,k)=>o[k]||noop})}};THREE.PMREMGenerator=class{fromEquirectangular(){return {texture:null}}dispose(){}}}
}



setTimeout(()=>{
 const T=THREE,V=(...a)=>new T.Vector3(...a),report=[],Hz=15;
 Q.selectStation(6,true);Q.game.seek(5*180+12,{replay:true});Q.syncWorld(Q.game.currentState(),performance.now()/1000);
 for(const face of ['A','B']){
  const side=Q.st[5][face],g=side.group,d=side.cargoDemo,qa=d.warehouseQA,crate=qa.crate;
  const identity=crate.uuid,baseChecks={frames:0,oneActual:0,parent:0,maxAttachmentError:0,cartWheelChange:0,rollerChange:0},wheel=d.groups.cart.children.find(o=>o.name==='receiving caster swivel')?.children.find(o=>o.name==='receiving cart solid rubber tire'),roller=d.groups.source.children.find(o=>o.name==='table driven roller');let prevWheel=null,prevRoller=null;
  for(let t=0;t<d.baseDuration;t+=.08){const m=d.seek(t);let actual=[];g.traverse(o=>{if(o.userData?.cargoIdentity==='S6-neutral-single-hand-crate')actual.push(o);});baseChecks.frames++;if(actual.length===1&&actual[0].uuid===identity)baseChecks.oneActual++;if(crate.parent===d.groups.payload)baseChecks.parent++;
   const expect=d.groups.payload.localToWorld(V(...d.mechanical.crateHome)),actualPos=crate.getWorldPosition(V());baseChecks.maxAttachmentError=Math.max(baseChecks.maxAttachmentError,expect.distanceTo(actualPos));
   if(wheel){if(prevWheel)baseChecks.cartWheelChange+=prevWheel.angleTo(wheel.quaternion);prevWheel=wheel.quaternion.clone();}if(roller){if(prevRoller)baseChecks.rollerChange+=prevRoller.angleTo(roller.quaternion);prevRoller=roller.quaternion.clone();}
  }
  d.seek(d.baseDuration);const rig=qa.getRig(),native=Q.castFactory.native(rig),sx=face==='A'?1:-1,inv=g.matrixWorld.clone().invert();
  rig.visible=false;crate.visible=false;
  const nav=EP07IslandNav.create(T,g,{bounds:[sx>0?3:-22,sx>0?22:-3,58.5,71.5],radius:.25,height:1.7,minHeight:.05});
  const tri=[],matrix=new T.Matrix4(),m0=new T.Matrix4(),mi=new T.Matrix4(),A=V(),B=V(),C=V(),box=new T.Box3(),room=new T.Box3(V(sx>0?4:-22,.25,58.5),V(sx>0?22:-4,2.0,71.5));
  g.traverseVisible(o=>{if(!o.isMesh||o.material?.visible===false)return;const geo=o.geometry,p=geo.attributes.position,idx=geo.index;if(!p)return;if(!geo.boundingBox)geo.computeBoundingBox();m0.multiplyMatrices(inv,o.matrixWorld);
   const collect=mat=>{box.copy(geo.boundingBox).applyMatrix4(mat);if(!box.intersectsBox(room))return;
    for(let i=0;i<(idx?.count??p.count);i+=3){A.fromBufferAttribute(p,idx?idx.getX(i):i).applyMatrix4(mat);B.fromBufferAttribute(p,idx?idx.getX(i+1):i+1).applyMatrix4(mat);C.fromBufferAttribute(p,idx?idx.getX(i+2):i+2).applyMatrix4(mat);
     const bb=new T.Box3().setFromPoints([A,B,C]);if(!bb.intersectsBox(room))continue;tri.push({a:A.clone(),b:B.clone(),c:C.clone(),bb,name:o.name,mat:o.material?.name});
    }
   };if(o.isInstancedMesh){for(let i=0;i<o.count;i++){o.getMatrixAt(i,mi);matrix.multiplyMatrices(m0,mi);collect(matrix);}}else collect(m0);
  });
  rig.visible=true;crate.visible=true;crate.updateWorldMatrix(true,true);let ci=crate.matrixWorld.clone().invert(),cb=new T.Box3();
  crate.traverse(o=>{if(!o.isMesh)return;const geo=o.geometry;if(!geo.boundingBox)geo.computeBoundingBox();m0.multiplyMatrices(ci,o.matrixWorld);
   if(o.isInstancedMesh){for(let i=0;i<o.count;i++){o.getMatrixAt(i,mi);matrix.multiplyMatrices(m0,mi);cb.union(geo.boundingBox.clone().applyMatrix4(matrix));}}else cb.union(geo.boundingBox.clone().applyMatrix4(m0));
  });
  // Ignore exact supported contact plane and microscopic edge touching;
  // preserve full lateral physical body/grips and highest open latch.
  cb.min.addScalar(.003);cb.max.addScalar(-.003);
  let first=d.seek(d.baseDuration),spawn=nav.spawn(first.foot[0],first.foot[2],first.foot[1]),errors=[],counts={},maxGrip=0,maxRootStep=0,maxCrateStep=0,lastFoot=first.foot,lastCrate=first.crateLocal,collisionExamples={},minSole=Infinity,planted=0,contact=0,frames=0,supportFrames=0,supportMaxError=0,actualIdentities=0;
  if(!spawn.ok)errors.push({code:'spawn',spawn});
  const sampleSole=foot=>{let min=Infinity;foot.updateWorldMatrix(true,true);foot.traverseVisible(o=>{if(!o.isMesh||!o.name.includes('shoe'))return;const at=o.geometry.attributes.position;for(let k=0;k<at.count;k++)min=Math.min(min,V().fromBufferAttribute(at,k).applyMatrix4(o.matrixWorld).applyMatrix4(inv).y);});return min-.24;};
  // Include every phase boundary + regular temporal samples. Preserve actual
  // previous foot and crate positions; never respawn between stages.
  const times=new Set([d.baseDuration,d.duration]);for(let t=d.baseDuration;t<d.duration;t+=1/Hz)times.add(t);for(let p of d.timeline.filter(q=>q.t0>=d.baseDuration))times.add(p.t0);
  for(const t of [...times].sort((a,b)=>a-b)){
    const s=d.seek(t);frames++;counts[s.phase]=(counts[s.phase]||0)+1;
    let actual=[];g.traverse(o=>{if(o.userData?.cargoIdentity==='S6-neutral-single-hand-crate')actual.push(o);});if(actual.length===1&&actual[0].uuid===identity)actualIdentities++;else errors.push({code:'identity',t});
    if(s.gripError){const m=Math.max(s.gripError.L,s.gripError.R);maxGrip=Math.max(maxGrip,m);if(m>.035&&!collisionExamples[s.phase+':grip'])collisionExamples[s.phase+':grip']={t,m,foot:s.foot,box:s.crateLocal};contact++;}
    const p=s.foot,last=nav.position;if(last){const r=nav.move(p[0]-last[0],p[2]-last[2]);if(!r.ok&&!collisionExamples[s.phase+':foot'])collisionExamples[s.phase+':foot']={t,r,foot:p};}
    maxRootStep=Math.max(maxRootStep,Math.hypot(...p.map((v,i)=>v-lastFoot[i])));lastFoot=p;
    if(s.support&&s.support!=='both hands'){const p0=s.crateLocal,h=nav.trace([p0[0],p0[1]+.012,p0[2]],[0,-1,0],.040);supportFrames++;if(!h||Math.abs(h.y-p0[1])>.008){if(!collisionExamples[s.support+':support'])collisionExamples[s.support+':support']={t,p:p0,h};}else supportMaxError=Math.max(supportMaxError,Math.abs(h.y-p0[1]));}
    maxCrateStep=Math.max(maxCrateStep,Math.hypot(...s.crateLocal.map((v,i)=>v-lastCrate[i])));lastCrate=s.crateLocal;
    let ll=sampleSole(native.footL),rr=sampleSole(native.footR);minSole=Math.min(minSole,ll,rr);if(Math.min(Math.abs(ll),Math.abs(rr))<.018)planted++;
    if((ll<-.022||rr<-.022)&&!collisionExamples[s.phase+':sole'])collisionExamples[s.phase+':sole']={t,ll,rr};
    crate.updateWorldMatrix(true,true);const local=new T.Matrix4().multiplyMatrices(inv,crate.matrixWorld),worldBox=cb.clone().applyMatrix4(local),reversed=local.clone().invert();
    // Test true static triangles against oriented rigid hand crate box.
    for(const q of tri){if(!q.bb.intersectsBox(worldBox))continue;const tr=new T.Triangle(q.a.clone().applyMatrix4(reversed),q.b.clone().applyMatrix4(reversed),q.c.clone().applyMatrix4(reversed));if(cb.intersectsTriangle(tr)){
      if(!collisionExamples[s.phase+':box'])collisionExamples[s.phase+':box']={t,name:q.name,material:q.mat,p:s.crateLocal,foot:s.foot,phase:s.phase};break;
    }}
  }
  const r={face,frames,contact,maxGrip,actualIdentities,baseChecks,supportFrames,supportMaxError,planted,minSole,maxRootStep,maxCrateStep,triangleCount:tri.length,crateBounds:[cb.min.toArray(),cb.max.toArray()],counts,errors,collisionExamples,finish:d.inspect().phase,position:d.inspect().crateLocal};report.push(r);console.log('REPORT',JSON.stringify(r));
 }
 console.log('TOTAL',JSON.stringify(report));process.exit(report.some(r=>r.errors.length||Object.keys(r.collisionExamples).length||r.actualIdentities!==r.frames||r.baseChecks.oneActual!==r.baseChecks.frames||r.baseChecks.parent!==r.baseChecks.frames||r.baseChecks.maxAttachmentError>1e-6||r.baseChecks.cartWheelChange<1||r.baseChecks.rollerChange<1)?1:0);
},10)
