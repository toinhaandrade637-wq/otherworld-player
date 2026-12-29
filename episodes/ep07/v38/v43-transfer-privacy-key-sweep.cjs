global.Option=class{};global.Path2D=class{constructor(){return noop}};
const fs=require('fs'),vm=require('vm');global.window=global;global.self=global;let no=()=>{},noop=new Proxy(no,{get:(o,k)=>k in o?o[k]:noop,apply:()=>noop});const el=()=>new Proxy({width:1120,height:640,style:{},classList:noop,children:[],clientWidth:1120,clientHeight:640,dataset:{},options:[],append(x){this.children.push(x)},appendChild(x){this.append(x);return x},getContext(){return new Proxy({measureText:()=>({width:130}),getImageData:(x,y,w,h)=>({data:new Uint8ClampedArray(w*h*4)}),createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),canvas:this},{get:(o,k)=>o[k]||noop})},value:'1',querySelector:()=>null,querySelectorAll:()=>[],textContent:''},{get:(o,k)=>k in o?o[k]:noop})
const elems={};global.document={body:el(),documentElement:el(),createElement:el,createElementNS:el,getElementById:id=>elems[id]??=el(),querySelector:()=>null,querySelectorAll:()=>[],addEventListener:no,removeEventListener:no};Object.assign(global,{Image:class{addEventListener(){}},location:{search:'?qa=1'},devicePixelRatio:1,innerWidth:1100,innerHeight:640,addEventListener:no,removeEventListener:no,matchMedia:()=>({matches:false,addEventListener:no}),requestAnimationFrame:no,ResizeObserver:class{observe(){}},cancelAnimationFrame:no})
let html=fs.readFileSync('index.html','utf8');for(let [,name] of html.matchAll(/<script src="src\/(.*?)">/g)){
name=name.split('?')[0];let code=fs.readFileSync('src/'+name,'utf8');
if(name==='main.js')code=code.replace('await presentInitialFrame();','window.Q={camKey:()=>camKey,crewWindow61,actorBlocking61,drawStage5RealPalm,stageBoard61,target,syncWorld,selectStation,game,whiteBoarding,ppl,darkboxes,shipObj,ship,centralTransfer,castFactory,st,whiteObj,whiteBoat,setCamera,changeMode,refresh};window.ep07.ready=true;return;')
vm.runInThisContext(code,{filename:name})
if(name==='three.min.js'){THREE.WebGLRenderer=class{constructor(){return new Proxy({domElement:el(),getPixelRatio:()=>1,getSize:()=>({x:1100,y:640}),getContext:()=>({getExtension:()=>null}),shadowMap:{},capabilities:{getMaxAnisotropy:()=>4}},{get:(o,k)=>o[k]||noop})}};THREE.PMREMGenerator=class{fromEquirectangular(){return {texture:null}}dispose(){}}}
}




vm.runInThisContext(fs.readFileSync("src/key-custody-limb-v40.js","utf8"));
vm.runInThisContext(fs.readFileSync("src/key-custody-sweep-v40.js","utf8"));
setTimeout(()=>{
 const assert=require('node:assert/strict'),T=THREE,V=(...a)=>new T.Vector3(...a),root=Q.shipObj.group,rail=EP07V61CanonicalHost.rail;
 Q.game.seek(8,{replay:true});Q.syncWorld(Q.game.currentState(),8);root.updateMatrixWorld(true);
 let housing=[];rail.housing.traverse(o=>{if(o.isMesh)housing.push(o)});for(const s of Object.values(rail.sourceSeals))s.s.traverse(o=>{if(o.isMesh)housing.push(o)});
 const rs=[];let rayCount=0;rail.closeSources();
 const sources=[];
 for(let a of [-5.0,-.6])for(let y of [-3.9,-3.2,-2.45,-.6,1.2,2.1,2.7])for(let z of [6.55,7.35,8.0,9])sources.push(V(a,y,z));
 for(let z of [6.5,9])for(let x of [-4.2,-3.8,-2.7,-2.4,-1.36,-.9])for(let y of [-3.6,-3.27,-2.395,-.6,1.195,2.07,2.395])sources.push(V(x,y,z));
 for(let y of [-3.9,2.7])for(let x of [-4.1,-2.4,-1.04])for(let z of [6.55,7.12,8.0,8.65])sources.push(V(x,y,z));
 const markers=Object.values(rail.carriers).map(o=>o.marker),ray=new T.Raycaster();
 function targetMesh(o){let q=[];o.traverse(m=>{if(m.isMesh&&m.geometry.attributes.position)q.push(m);});return q;}
 for(let m of markers){let pts=[];for(let o of targetMesh(m)){const a=o.geometry.attributes.position;for(let i=0;i<a.count;i+=Math.ceil(a.count/20))pts.push(o.localToWorld(V().fromBufferAttribute(a,i)));}
  if(pts.length===0)pts.push(m.getWorldPosition(V()));
  for(let p of pts)for(let s of sources){const a=root.localToWorld(s.clone()),d=p.clone().sub(a),len=d.length();if(len<.01)continue;rayCount++;ray.set(a,d.normalize());ray.near=.001;ray.far=len-.001;let h=ray.intersectObjects(housing,false)[0];if(!h)rs.push({marker:m.name,source:s.toArray(),dst:root.worldToLocal(p.clone()).toArray()});}
 }
 console.log('closed physical housing ray audit',JSON.stringify({origins:sources.length,rayCount,leakCount:rs.length,examples:rs.slice(0,12)}));
 // Current actual 3D key carrier and key, all four existing routes; swept
 // conservative moving box vs the incremental service enclosure alone.
 const s=EP07V61PhysicalShuttle.create(T,{ship:Q.shipObj,transfer:Q.centralTransfer}),summary=[];
 for(const face of ['original','mirror'])for(const route of ['up','down']){
  if(!s.start({face,route,configuredRoute:route,keyId:2,now:200,director:true,staged:false}))throw Error('start failed');
  const moving=[];s.group.traverseVisible(o=>{if(o.isMesh&&o.geometry?.attributes?.position)moving.push(o);});
  const curve=Q.centralTransfer.routes[face+':'+route].curve,clip=new T.Box3().setFromPoints(curve.getPoints(70)).expandByScalar(.3),a=EP07KeyCustodySweepV40.create(T,{root,obstacles:housing,clip,step:.12}),prev=new Map(),hits=[];
  let N=Math.ceil(curve.getLength()/.018),maxStep=0,maxBound=0;
  for(let i=0;i<=N;i++){s.sample(i/N);for(let o of moving){const q=a.query(o,prev.get(o),.0005);prev.set(o,q.now);maxStep=Math.max(maxStep,q.translation);maxBound=Math.max(maxBound,q.bound);for(let h of q.hits)hits.push({u:i/N,moving:o.name,obstacle:h.mesh});}}
  summary.push({face,route,N,moving:moving.length,maxStep,maxBound,hitCount:hits.length,example:hits.slice(0,5),stats:a.stats()});s.cancel();
 }
 assert.equal(rs.length,0);console.log('actual key carrier incremental housing conservative sweep',JSON.stringify(summary));assert(summary.every(x=>!x.hitCount));s.dispose();process.exit(0);
},100)
