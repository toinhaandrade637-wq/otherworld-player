global.Option=class{};global.Path2D=class{constructor(){return noop}};
const fs=require('fs'),vm=require('vm');global.window=global;global.self=global;let no=()=>{},noop=new Proxy(no,{get:(o,k)=>k in o?o[k]:noop,apply:()=>noop});const el=()=>new Proxy({width:1120,height:640,style:{},classList:noop,children:[],clientWidth:1120,clientHeight:640,dataset:{},options:[],append(x){this.children.push(x)},appendChild(x){this.append(x);return x},getContext(){return new Proxy({measureText:()=>({width:130}),getImageData:(x,y,w,h)=>({data:new Uint8ClampedArray(w*h*4)}),createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),canvas:this},{get:(o,k)=>o[k]||noop})},value:'1',querySelector:()=>null,querySelectorAll:()=>[],textContent:''},{get:(o,k)=>k in o?o[k]:noop})
const elems={};global.document={body:el(),documentElement:el(),createElement:el,createElementNS:el,getElementById:id=>elems[id]??=el(),querySelector:()=>null,querySelectorAll:()=>[],addEventListener:no,removeEventListener:no};Object.assign(global,{Image:class{addEventListener(){}},location:{search:'?qa=1'},devicePixelRatio:1,innerWidth:1100,innerHeight:640,addEventListener:no,removeEventListener:no,matchMedia:()=>({matches:false,addEventListener:no}),requestAnimationFrame:no,ResizeObserver:class{observe(){}},cancelAnimationFrame:no})
let html=fs.readFileSync('index.html','utf8');for(let [,name] of html.matchAll(/<script src="src\/(.*?)">/g)){
name=name.split('?')[0];let code=fs.readFileSync('src/'+name,'utf8');
if(name==='main.js')code=code.replace('await presentInitialFrame();','window.Q={camKey:()=>camKey,crewWindow61,actorBlocking61,drawStage5RealPalm,stageBoard61,target,syncWorld,selectStation,game,whiteBoarding,ppl,darkboxes,shipObj,ship,castFactory,st,whiteObj,whiteBoat,setCamera,changeMode,refresh};window.ep07.ready=true;return;')
vm.runInThisContext(code,{filename:name})
if(name==='three.min.js'){THREE.WebGLRenderer=class{constructor(){return new Proxy({domElement:el(),getPixelRatio:()=>1,getSize:()=>({x:1100,y:640}),getContext:()=>({getExtension:()=>null}),shadowMap:{},capabilities:{getMaxAnisotropy:()=>4}},{get:(o,k)=>o[k]||noop})}};THREE.PMREMGenerator=class{fromEquirectangular(){return {texture:null}}dispose(){}}}
}

vm.runInThisContext(fs.readFileSync('src/inspection-watergate-v47.js','utf8'));
setTimeout(()=>{try{
 const A=require('node:assert/strict'),T=THREE,V=(...x)=>new T.Vector3(...x),R=[],ship=Q.ship;
 Q.game.seek(70,{replay:true});Q.syncWorld(Q.game.currentState(),70);A(!Q.game.currentState().docked);
 let initial=JSON.stringify(Q.game.currentState());const ray=new T.Raycaster();
 for(const face of ['A','B'])for(const [x,z] of [[3.85,6.1],[3.68,5.95],[4.02,6.25]]){
 const n=EP07FreeShipNav.create(T,Q.shipObj,face,{darkboxes:Q.darkboxes}),f=face==='A'?1.25:-2.45,source=n.spawn(x,z,f,'ship');if(!source.ok){R.push({face,x,z,spawn:false,pass:false,reason:source.code});continue;}
 const start=n.worldPose().position,camera=new T.Quaternion().setFromEuler(new T.Euler(.1,.44,face==='B'?Math.PI:0,'YXZ')).premultiply(ship.getWorldQuaternion(new T.Quaternion()));
 const plan=EP07InspectionWatergateV47.create(T,{shipObj:Q.shipObj,actors:Q.ppl,sourceFace:face,sourceFoot:start,sourceCamera:camera});
 if(!plan.ok){R.push({face,x,z,plan:false,reason:plan.reason});continue;}
 const all=[],window=new T.Box3(V(2.5,-5.5,5.7),V(5.2,4.8,11.8));ship.updateWorldMatrix(true,true);
 ship.traverseVisible(o=>{if(!o.isMesh||!o.geometry?.attributes?.position||o.material?.transparent||o.material?.depthWrite===false||o.userData?.visualOnly||o.userData?.navExclude)return;
  if(!o.geometry.boundingBox)o.geometry.computeBoundingBox();const b=o.geometry.boundingBox.clone().applyMatrix4(ship.matrixWorld.clone().invert().multiply(o.matrixWorld));if(window.intersectsBox(b))all.push({o,b,world:new T.Box3()});});
 let prior=null,maxStep=0,maxAngle=0,unsupported=[],hit=[],frames=0,minY=Infinity,maxY=-Infinity,plane=[];
 function cast(a,d,max,near=.003){ray.set(a,d.normalize());ray.near=near;ray.far=max;return ray.intersectObjects(all.filter(v=>v.o.visible&&ray.ray.intersectsBox(v.world)).map(v=>v.o),false)[0];}
 let hz=x===3.85?30:10;for(let i=0,N=Math.ceil(plan.total*hz);i<=N;i++){
  const u=plan.total*i/N,p=plan.sample(u);A(p);ship.updateWorldMatrix(true,true);for(const z of all)z.world.copy(z.o.geometry.boundingBox).applyMatrix4(z.o.matrixWorld);if(i===0)A(p.eye.distanceTo(n.worldPose().eye)<.0001,'first-person eye discontinuity');frames++;minY=Math.min(minY,p.eye.y);maxY=Math.max(maxY,p.eye.y);
  if(prior){maxStep=Math.max(maxStep,p.eye.distanceTo(prior.eye));maxAngle=Math.max(maxAngle,p.quaternion.angleTo(prior.quaternion));if(p.eye.y*prior.eye.y<0)plane.push(u);}prior=p;
  // Check the physical first-person capsule 8 radial directions across 4 heights.
  for(const h of [.28,.65,1.1,1.55])for(let k=0;k<8;k++){const a=p.foot.clone().addScaledVector(p.up,h),v=V(Math.cos(k*Math.PI/4),0,Math.sin(k*Math.PI/4)).applyQuaternion(p.quaternion),r=cast(a,v,.245);if(r&&hit.length<18)hit.push({t:u,phase:p.phase,h,name:r.object.name,d:r.distance});}
  if(p.phase!=='crossing'){
   let supports=0; for(const [dx,dz] of [[0,0],[.10,0],[-.10,0],[0,.12],[0,-.12]]){const a=p.foot.clone().addScaledVector(p.up,.15).add(V(dx,0,dz).applyQuaternion(p.quaternion)),r=cast(a,p.up.clone().negate(),.20);if(r&&Math.abs(r.distance-.15)<.055)supports++;}
   if(supports<3&&unsupported.length<12)unsupported.push({t:u,phase:p.phase,supports,local:p.local.toArray()});
  }
 }
 const finish=plan.sample(plan.total);plan.dispose();let dst=EP07FreeShipNav.create(T,Q.shipObj,face==='A'?'B':'A',{darkboxes:Q.darkboxes}),r=dst.spawnAtWorld(finish.foot),error=r.ok?dst.worldPose().position.distanceTo(finish.foot):Infinity;
 const row={face,x,z,frames,meshes:all.length,hit,unsupported,maxStep,maxAngle,plane,error,pass:hit.length===0&&unsupported.length===0&&error<.025&&maxStep*hz<6.2&&maxAngle*hz<3.5&&plane.length===1};R.push(row);console.log(JSON.stringify(row));
 }
 console.log('UNCHANGED',initial===JSON.stringify(Q.game.currentState()),'RESULT',R.length,R.filter(r=>r.pass).length);process.exit(R.every(x=>x.pass)?0:1)
}catch(e){console.error(e);process.exit(1)}},200)
