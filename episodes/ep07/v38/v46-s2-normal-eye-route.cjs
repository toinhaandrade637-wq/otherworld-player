global.Option=class{};global.Path2D=class{constructor(){return noop}};
const fs=require('fs'),vm=require('vm');global.window=global;global.self=global;let no=()=>{},noop=new Proxy(no,{get:(o,k)=>k in o?o[k]:noop,apply:()=>noop});const el=()=>new Proxy({width:1120,height:640,style:{},classList:noop,children:[],clientWidth:1120,clientHeight:640,dataset:{},options:[],append(x){this.children.push(x)},appendChild(x){this.append(x);return x},getContext(){return new Proxy({measureText:()=>({width:130}),getImageData:(x,y,w,h)=>({data:new Uint8ClampedArray(w*h*4)}),createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),canvas:this},{get:(o,k)=>o[k]||noop})},value:'1',querySelector:()=>null,querySelectorAll:()=>[],textContent:''},{get:(o,k)=>k in o?o[k]:noop})
const elems={};global.document={body:el(),documentElement:el(),createElement:el,createElementNS:el,getElementById:id=>elems[id]??=el(),querySelector:()=>null,querySelectorAll:()=>[],addEventListener:no,removeEventListener:no};Object.assign(global,{Image:class{addEventListener(){}},location:{search:'?qa=1'},devicePixelRatio:1,innerWidth:1100,innerHeight:640,addEventListener:no,removeEventListener:no,matchMedia:()=>({matches:false,addEventListener:no}),requestAnimationFrame:no,ResizeObserver:class{observe(){}},cancelAnimationFrame:no})
let html=fs.readFileSync('index.html','utf8');for(let [,name] of html.matchAll(/<script src="src\/(.*?)">/g)){
name=name.split('?')[0];let code=fs.readFileSync('src/'+name,'utf8');
if(name==='main.js')code=code.replace('await presentInitialFrame();','window.Q={camKey:()=>camKey,crewWindow61,actorBlocking61,drawStage5RealPalm,stageBoard61,target,syncWorld,selectStation,game,whiteBoarding,ppl,darkboxes,shipObj,ship,castFactory,st,whiteObj,whiteBoat,setCamera,changeMode,refresh};window.ep07.ready=true;return;')
vm.runInThisContext(code,{filename:name})
if(name==='three.min.js'){THREE.WebGLRenderer=class{constructor(){return new Proxy({domElement:el(),getPixelRatio:()=>1,getSize:()=>({x:1100,y:640}),getContext:()=>({getExtension:()=>null}),shadowMap:{},capabilities:{getMaxAnisotropy:()=>4}},{get:(o,k)=>o[k]||noop})}};THREE.PMREMGenerator=class{fromEquirectangular(){return {texture:null}}dispose(){}}}
}

vm.runInThisContext(fs.readFileSync("src/key-custody-limb-v40.js","utf8"));
setTimeout(()=>{const assert=require('assert'),T=THREE,Q=window.Q,V=(...a)=>new T.Vector3(...a),I=require('./src/island_nav.js');Q.selectStation(2);Q.game.seek(187.6,{replay:true});Q.syncWorld(Q.game.currentState(),187.6);ep07.scene.updateMatrixWorld(true);
const actor=Q.ppl.find(o=>o.name==='orig:zhou'),room=Q.darkboxes[0],native=Q.castFactory.native(actor),clip=new T.Box3(V(-3.20,1.265,5.05),V(-1.70,3.08,6.65)),inv=Q.ship.matrixWorld.clone().invert();
const obs=[];Q.ship.traverseVisible(o=>{if(!o.isMesh||!o.geometry?.attributes?.position||Array.isArray(o.material))return;for(let n=o;n;n=n.parent)if(n===actor||/contact|shadow|director_only_independent_slides/.test(n.name))return;if(!o.geometry.boundingBox)o.geometry.computeBoundingBox();if(o.geometry.boundingBox.clone().applyMatrix4(inv.clone().multiply(o.matrixWorld)).intersectsBox(clip))obs.push(o);});
const audit=EP07KeyLimbV40.create(T,{root:Q.ship,meshes:obs,clip,step:.10}),frame=new T.Group();Q.ship.add(frame);frame.updateWorldMatrix(true,true);const nav=I.create(T,frame,{extraGroups:[Q.ship],radius:.23,height:1.72,minHeight:0,step:.085,maxSlope:38,cellSize:.5,bounds:[-3.8,-1.2,4.5,7.0]});
let fails=[],maxStep=0,maxTurn=0,minFloor=1e9,maxPlanted=0,first=null,prev=null,history=[],minActor=1e9,maxSupport=0;
for(let j=0;j<=145;j++){let u=5.85+j/30;Q.game.seek(180+u,{replay:true});Q.syncWorld(Q.game.currentState(),180+u);ep07.scene.updateMatrixWorld(true);
 const root=Q.ship.worldToLocal(actor.position.clone()),yaw=actor.rotation.y,q=nav.legal(root.x,root.y,root.z),feet=[];
 if(!q.ok)fails.push({u,nav:q.code||q.reason||q});else maxSupport=Math.max(maxSupport,Math.abs(root.y-q.position[1]));
 let hits=[];actor.traverseVisible(o=>{if(!o.isMesh||!o.geometry?.attributes?.position)return;
  if(o.name.endsWith(' shoe')){const at=o.geometry.attributes.position;let low=Infinity;for(let i=0;i<at.count;i++)low=Math.min(low,Q.ship.worldToLocal(o.localToWorld(V().fromBufferAttribute(at,i))).y);feet.push(low);}
  if(o.material?.transparent)return;let h=audit.test(o);if(h.hits.length)hits.push({name:o.name,obstacles:h.hits.map(z=>[z.name,z.parent,z.n,z.point])});
 });
 const rawMin=Math.min(...feet),plantedError=Math.abs(rawMin-1.25);minFloor=Math.min(minFloor,rawMin);maxPlanted=Math.max(maxPlanted,plantedError);
 if(hits.length)fails.push({u,hits});
 for(let other of Q.ppl){if(other===actor||!other.visible)continue;let p=Q.ship.worldToLocal(other.position.clone());if(Math.abs(p.y-root.y)<.4)minActor=Math.min(minActor,Math.hypot(p.x-root.x,p.z-root.z));}
 if(prev){maxStep=Math.max(maxStep,root.distanceTo(prev.root));maxTurn=Math.max(maxTurn,Math.abs(Math.atan2(Math.sin(yaw-prev.yaw),Math.cos(yaw-prev.yaw))));}
 prev={root,yaw};if(j%10===0)history.push({u,root:root.toArray(),yaw,feet,observer:Q.castFactory.native(actor).head.getWorldPosition(V()).toArray()});
}
console.log(JSON.stringify({samples:146,maxStep,maxTurn,minFloor,maxPlanted,minActor,maxSupport,staticTriangles:audit.stats(),navTriangles:nav.stats.triangles,failCount:fails.length,fails:fails.slice(0,10),history},null,2));process.exit(0)},10);
