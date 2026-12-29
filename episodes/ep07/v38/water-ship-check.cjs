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
if(!window.Q)process.exit(1);
const T=THREE, V=(...a)=>new T.Vector3(...a), assert=require('node:assert/strict');
const c=EP07ShipWaterSwap.create(T,Q.shipObj,Q.ppl,{height:id=>Q.castFactory.profile(id).height});
const S=Q.ship, sign=f=>f==='lower'?-1:1;
S.updateWorldMatrix(true,true);assert(c.ok);c.start();let q=c.sample(2.20);
console.log('duration',c.duration,'reported',EP07ShipWaterSwap.duration(T,Q.shipObj),'pairs',q.pairs);
// All actual candidate routes to the existing passenger gate; sample actual legal deck support / obstacles.
let legal=0,bad=[];
for(let face of ['A','B']){
 let nav=EP07FreeShipNav.create(T,Q.shipObj,face,{darkboxes:Q.darkboxes});
 for(let p of c.phases){let route=[p.fromA,p.toA,p.fromB,p.toB].filter(r=>r.face===(face==='A'?'upper':'lower'));
  for(let r of route)for(let j=1;j<r.base.length;j++){let a=r.base[j-1],b=r.base[j],l=a.distanceTo(b),n=Math.ceil(l/.12);
   for(let i=0;i<=n;i++){let q=a.clone().lerp(b,i/n);if(q.z>6.63)continue;
    const v=nav.legalLocal(q.x,q.z);legal++;if(!v.ok)bad.push({f:face,role:p.role,lane:r.lane,q:q.toArray(),code:v.code});
   }
  }
 }
}
console.log('actual legal samples',legal,'bad',bad.length,bad.slice(0,8));
const players=Q.ppl, ray=new T.Raycaster(), localBox=(o)=>{if(!o.geometry.boundingBox)o.geometry.computeBoundingBox();return o.geometry.boundingBox.clone().applyMatrix4(new T.Matrix4().multiplyMatrices(S.matrixWorld.clone().invert(),o.matrixWorld))};
c.sample(3);S.updateWorldMatrix(true,true);
let collision=[];const nearby=[];const crossingWin=new T.Box3(V(2.65,-5.1,6.5),V(5.06,4.2,11.1));
S.traverseVisible(o=>{if(!o.isMesh||o.material?.transparent||o.material?.depthWrite===false)return;const b=localBox(o);if(b.intersectsBox(crossingWin))nearby.push({o,b})});
console.log('nearby real hull/landing meshes',nearby.length);
function checkRay(a,dir,far,t,id,tag){const d=dir.clone().normalize();ray.set(S.localToWorld(a.clone()),S.getWorldQuaternion(new T.Quaternion())?d.applyQuaternion(S.getWorldQuaternion(new T.Quaternion())):d);ray.near=.004;ray.far=far;
 const e=a.clone().addScaledVector(dir.clone().normalize(),far),bb=new T.Box3().setFromPoints([a,e]);const found=ray.intersectObjects(nearby.filter(z=>z.b.intersectsBox(bb)).map(z=>z.o),false)[0];if(found){collision.push({t,id,tag,object:found.object.name,parent:found.object.parent.name,dist:found.distance});}
}
let rowCount=0,maxRootStep=0,maxQuat=0,prior=new Map(),pairHeadMin=Infinity,pairBodyMin=Infinity,cameraHits=0,footCrossings=new Map();
for(let p of c.phases){for(let i=0;i<=Math.ceil((p.exit-p.entry+0.22)/.0333);i++){const t=p.entry-.11+i*.0333;if(t>p.exit+.11)break;
 let r=c.sample(t),pair=r.rows.filter(a=>a.id.endsWith(':'+p.role));
 for(let x of pair){const rig=c.actor(x.id);c.applyActor(Q.castFactory,rig,x,t,true);const body=rig.getObjectByName('chest'),native=Q.castFactory.native(rig);
 // Sample body/head centre actual transforms; radial capsule checks against true meshes, no floor contacts.
 const pts=[body.getWorldPosition(V()),native.head.getWorldPosition(V()),native.handL.getWorldPosition(V()),native.handR.getWorldPosition(V())].map(v=>S.worldToLocal(v));
 const radius=[.20,.115,.045,.045];
 for(let j=0;j<pts.length;j++)for(let a=0;a<8;a++){let k=a*Math.PI/4;checkRay(pts[j],V(Math.cos(k),0,Math.sin(k)),radius[j],t,x.id,'part'+j);}
 let old=prior.get(x.id),v=V(...x.local);if(old){maxRootStep=Math.max(maxRootStep,v.distanceTo(old.v));maxQuat=Math.max(maxQuat,x.quaternion.angleTo(old.q));if(v.y*old.v.y<0)footCrossings.set(x.id,(footCrossings.get(x.id)||0)+1);}prior.set(x.id,{v,q:x.quaternion});
 rowCount++;
 }
 const [L,R]=pair.map(a=>Q.castFactory.native(c.actor(a.id)));pairHeadMin=Math.min(pairHeadMin,L.head.getWorldPosition(V()).distanceTo(R.head.getWorldPosition(V())));
 pairBodyMin=Math.min(pairBodyMin,c.actor(pair[0].id).getObjectByName('chest').getWorldPosition(V()).distanceTo(c.actor(pair[1].id).getObjectByName('chest').getWorldPosition(V())));
 const ce=S.worldToLocal(r.eye.clone()),ca=S.worldToLocal(r.aim.clone()),d=ca.clone().sub(ce).normalize();ray.set(r.eye,d.applyQuaternion(S.getWorldQuaternion(new T.Quaternion())));ray.near=.08;ray.far=ce.distanceTo(ca)-.22;
 if(ray.intersectObjects(nearby.map(z=>z.o),false)[0])cameraHits++;
 }}
const start=c.sample(0),end=c.sample(c.duration);assert(start.rows.every(r=>r.face===((r.id.startsWith('orig')!==(r.id.endsWith(':aye')||r.id.endsWith(':ji')))?'lower':'upper')));assert(end.rows.every(r=>r.face===((r.id.startsWith('orig')!==(r.id.endsWith(':aye')||r.id.endsWith(':ji')))?'upper':'lower')));assert(start.rows.length===12&&end.rows.length===12);assert(c.finish());
console.log('CROSS',JSON.stringify({rowCount,maxRootStep,maxQuat,pairHeadMin,pairBodyMin,footCrossings:[...footCrossings],cameraHits,collision:collision.length,first:collision.slice(0,10)}));
if(bad.length||collision.length||cameraHits||maxRootStep>.25||maxQuat>.4||pairHeadMin<.45)process.exit(1);
process.exit(0)
},500);
