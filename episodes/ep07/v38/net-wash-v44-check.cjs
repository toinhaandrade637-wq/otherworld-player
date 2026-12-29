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
 const T=THREE,V=(...a)=>new T.Vector3(...a),assert=require('node:assert/strict'),results=[];
 Q.selectStation(3,true);Q.game.seek(2*180+12,{replay:true});Q.syncWorld(Q.game.currentState(),performance.now()/1000);
 for(const face of ['A','B']){
  const side=Q.st[2][face],g=side.group,d=side.netWashDemo,W=d.washQA;assert(d&&W);const identity=W.net.uuid;
  d.seek(0);g.updateWorldMatrix(true,true);
  const nav=EP07IslandNav.create(T,g,{bounds:[W.foot[0]-5,W.foot[0]+5,33,40],radius:.25,height:1.70,step:.205,maxSlope:38,minHeight:.05});
  const start=nav.spawn(...[W.foot[0],W.foot[2],W.foot[1]]);console.log('STAND',face,start,W.foot);
  let handMax=0,samples=0,flow=0,identityFrames=0,largestGap=0,smallestDist=Infinity,penetration=0,examples=[],lastVol=0,lastCatch=0,netSupport=0;
  const ray=new T.Raycaster(),tri=new T.Triangle(),closest=V();
  function handSkinDistance(actor,center){
   const native=Q.castFactory.native(actor);let min=Infinity;
   native.handR.parent.traverse(o=>{if(!o.isMesh||!o.geometry?.attributes?.position)return;const p=o.geometry.attributes.position,I=o.geometry.index;const a=V(),b=V(),c=V();for(let j=0;j<(I?.count||p.count);j+=3){a.fromBufferAttribute(p,I?I.getX(j):j).applyMatrix4(o.matrixWorld);b.fromBufferAttribute(p,I?I.getX(j+1):j+1).applyMatrix4(o.matrixWorld);c.fromBufferAttribute(p,I?I.getX(j+2):j+2).applyMatrix4(o.matrixWorld);tri.set(a,b,c).closestPointToPoint(center,closest);min=Math.min(min,closest.distanceTo(center));}});
   return min;
  }
  // Nearby actual static fixtures, including individual real instances.
  // Bake their unchanged world triangles into test-only meter-rigid proxies.
  const nearby=[],room=new T.Box3(V(W.foot[0]-.7,.88,W.foot[2]-.38),V(W.foot[0]+.7,1.80,W.foot[2]+1.03)).applyMatrix4(g.matrixWorld),mi=new T.Matrix4(),mx=new T.Matrix4(),bb=new T.Box3();
  function belongs(o,r){for(let x=o;x;x=x.parent)if(x===r)return true;return false;}
  g.traverse(o=>{if(!o.isMesh||belongs(o,W.root)||o.material?.transparent||!o.visible)return;const G=o.geometry;if(!G.boundingBox)G.computeBoundingBox();
   function add(mat,index){bb.copy(G.boundingBox).applyMatrix4(mat);if(!bb.intersectsBox(room))return;const clone=G.clone().applyMatrix4(mat),proxy=new T.Mesh(clone,o.material);proxy.updateMatrixWorld(true);nearby.push({name:o.name,material:o.material?.name,index,b:bb.clone(),tool:EP07KeyContactV40.create(T,proxy)});}
   if(o.isInstancedMesh){for(let i=0;i<o.count;i++){o.getMatrixAt(i,mi);mx.multiplyMatrices(o.matrixWorld,mi);add(mx,i);}}else add(o.matrixWorld,-1);
  });
  let surroundingPen=0,surroundingSamples=0,surroundingHits=[];
  let errors=[],exactGap=0,exactPen=0,exactContact=0,exactTool=EP07KeyContactV40.create(T,W.knob),barTool=EP07KeyContactV40.create(T,W.lever.children[0]),stemTool=EP07KeyContactV40.create(T,W.knobStem),barPen=0,stemPen=0;
  for(let k=0;k<=d.duration*30;k++){let t=k/30,s=d.seek(t);g.updateWorldMatrix(true,true);
   const ids=[];g.traverse(o=>{if(o.userData?.netIdentity)ids.push(o.uuid)});if(ids.length===1&&ids[0]===identity)identityFrames++;else errors.push({t,code:'net instance changed',ids});
   if(s.flow>1e-4){flow++;if(!W.jet.visible)errors.push({t,code:'valve open but no jet'});}
   if(s.catchLitres>s.sourceLitres+1e-8||s.sourceLitres<lastVol-1e-8||s.catchLitres<lastCatch-1e-8)errors.push({t,code:'mass balance'});
   lastVol=s.sourceLitres;lastCatch=s.catchLitres;
   if(s.gripError!==null){samples++;handMax=Math.max(handMax,s.gripError);
    const actor=W.getRig(),p=W.knob.getWorldPosition(V()),sd=handSkinDistance(actor,p);smallestDist=Math.min(smallestDist,sd);largestGap=Math.max(largestGap,Math.max(0,sd-.029));penetration=Math.max(penetration,Math.max(0,.029-sd));if(examples.length<6&&s.gripError>.03)examples.push({t,gripError:s.gripError,sd});
    // Every third native frame checks actual knob/hand triangle surfaces
    // bidirectionally rather than marker or sphere-envelope contact.
    if(k%3===0){const n=Q.castFactory.native(actor),meshes=n.handR.parent.children.filter(o=>o.isMesh),v=meshes.map(o=>exactTool.measure(o)),q=meshes.map(o=>barTool.measure(o)),r=meshes.map(o=>stemTool.measure(o));
     const g0=Math.min(...v.map(q=>q.gap)),pen=Math.max(...v.flatMap(q=>[q.maxPenetration,q.reversePenetration]));exactGap=Math.max(exactGap,g0);exactPen=Math.max(exactPen,pen);barPen=Math.max(barPen,...q.flatMap(v=>[v.maxPenetration,v.reversePenetration]));stemPen=Math.max(stemPen,...r.flatMap(v=>[v.maxPenetration,v.reversePenetration]));
     if(g0<=.003&&pen<=.0025)exactContact++;else if(errors.length<8)errors.push({t,code:'actual hand/knob contact',gap:g0,pen});
     if(k%6===0){
      const limbs=meshes.slice();actor.traverse(o=>{if(o.isMesh&&/^R (cuff|jacket sleeve)/.test(o.name))limbs.push(o);});
      for(const m of limbs){if(!m.geometry.boundingBox)m.geometry.computeBoundingBox();const q=m.geometry.boundingBox.clone().applyMatrix4(m.matrixWorld);for(const obj of nearby){if(!q.intersectsBox(obj.b))continue;surroundingSamples++;const v=obj.tool.measure(m),p=Math.max(v.maxPenetration,v.reversePenetration);surroundingPen=Math.max(surroundingPen,p);if(p>.0025&&surroundingHits.length<10)surroundingHits.push({t,part:m.name,name:obj.name,material:obj.material,index:obj.index,pen:p});}}
     }

    }

   }
  }
  const final=d.inspect(),endY=W.catchSurface.position.y,expectedY=.10+.24+final.catchLitres*.001/(.495*.415);
  assert(Math.abs(endY-expectedY)<1e-8);assert(final.flow===0&&final.sourceLitres>0&&Math.abs(final.sourceLitres-final.catchLitres)<1e-6);
  // Actual source contact: ray from real outlet to unique net mesh triangle.
  const origin=g.localToWorld(V(...W.nozzle)),dir=V(0,-1,0).transformDirection(g.matrixWorld);ray.set(origin,dir);ray.far=1;
  const h=ray.intersectObject(W.body,false)[0],local=h?g.worldToLocal(h.point.clone()):null;assert(local&&Math.abs(local.y-W.impact[1])<1e-5,'actual stream does not hit unique mesh');
  // Test true physical slat gaps along all selected drainage x.
  const gapHits=[];
  for(const X of W.gapXs){let z=side.anchors.netFishingWorkflow.receiver.position[2]+.06,origin=g.localToWorld(V(X,.92-.002,z));ray.set(origin,dir);ray.far=.4;let hits=ray.intersectObject(g,true).filter(h=>h.object!==W.drop&&h.object!==W.outJet&&h.object!==W.jet&&h.object!==W.catchSurface&&h.object.material?.name!=='S3 actual shallow neutral washwater in tray');let a=hits[0]?g.worldToLocal(hits[0].point.clone()).y:null;gapHits.push({X,y:a});}
  // Independent actual net lower vertices against actual slat triangles;
  // no simulated support plane and no floor geometry override.
  const support=[],N=W.body.geometry.attributes.position,tmp=new T.Matrix4(),block=new T.Matrix4();
  const x0=side.anchors.netFishingWorkflow.receiver.position[0],Y=side.anchors.netFishingWorkflow.receiver.top;
  function ownNet(o){for(let q=o;q;q=q.parent)if(q===W.net||q===W.root)return true;return false;}
  for(let i=0;i<W.body.count&&support.length<80;i+=2){W.body.getMatrixAt(i,tmp);block.multiplyMatrices(W.body.matrixWorld,tmp);
   for(let j=0;j<N.count&&support.length<80;j+=2){const p=V().fromBufferAttribute(N,j).applyMatrix4(block),q=g.worldToLocal(p.clone());if(q.y<Y-.004||q.y>Y+.008)continue;
    const center=x0-1.25+.083+Math.round((q.x-x0+1.25-.083)/(2.5/15))*(2.5/15);if(Math.abs(q.x-center)>.055)continue;
    ray.set(g.localToWorld(V(q.x,q.y+.005,q.z)),dir);ray.far=.025;
    const h=ray.intersectObject(g,true).find(v=>!ownNet(v.object));if(!h)continue;const b=g.worldToLocal(h.point.clone()),gap=q.y-b.y;
    if(Math.abs(b.y-Y)<.005)support.push(gap);
   }
  }
  assert(support.length>=20,'not enough native slat support samples');const supportMin=Math.min(...support),supportMax=Math.max(...support);
  const O=g.localToWorld(V(W.outlet[0],W.outlet[1]-.004,W.outlet[2]));ray.set(O,dir);ray.far=.25;const screenHits=ray.intersectObject(g,true).filter(h=>h.object!==W.drop&&h.object!==W.outJet&&h.object!==W.jet);const firstScreen=screenHits[0]?g.worldToLocal(screenHits[0].point.clone()).y:null;
  const R={face,start,actualFoot:W.foot,frames:d.duration*30+1,identityFrames,flowFrames:flow,handSamples:samples,handMax,skinDistanceMin:smallestDist,maxSkinGap:largestGap,maxSkinPen:penetration,handExamples:examples,sourceLitres:final.sourceLitres,catchLitres:final.catchLitres,actualNetHit:local.toArray(),gapXs:W.gapXs,gapHits,exactGap,exactPen,exactContact,barPen,stemPen,firstScreen,supportSamples:support.length,supportMin,supportMax,surroundingSamples,surroundingPen,surroundingHits,nearStatic:nearby.length,errors};results.push(R);console.log('RESULT',JSON.stringify(R));
 }
 process.exit(results.some(r=>!r.start.ok||r.errors.length||r.handMax>.035||r.exactGap>.003||r.exactPen>.0025||r.barPen>.0025||r.stemPen>.0025||r.maxSkinGap>.003||r.firstScreen>.39||r.supportMin<-.003||r.supportMax>.012||r.surroundingPen>.0025)?1:0);
}catch(e){console.error(e);process.exit(1)}},10);
