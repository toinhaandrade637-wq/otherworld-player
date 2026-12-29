global.Option=class{};global.Path2D=class{constructor(){return noop}};
const fs=require('fs'),vm=require('vm');global.window=global;global.self=global;let no=()=>{},noop=new Proxy(no,{get:(o,k)=>k in o?o[k]:noop,apply:()=>noop});const el=()=>new Proxy({width:1120,height:640,style:{},classList:noop,children:[],clientWidth:1120,clientHeight:640,dataset:{},options:[],append(x){this.children.push(x)},appendChild(x){this.append(x);return x},getContext(){return new Proxy({measureText:()=>({width:130}),getImageData:(x,y,w,h)=>({data:new Uint8ClampedArray(w*h*4)}),createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),canvas:this},{get:(o,k)=>o[k]||noop})},value:'1',querySelector:()=>null,querySelectorAll:()=>[],textContent:''},{get:(o,k)=>k in o?o[k]:noop})
const elems={};global.document={body:el(),documentElement:el(),createElement:el,createElementNS:el,getElementById:id=>elems[id]??=el(),querySelector:()=>null,querySelectorAll:()=>[],addEventListener:no,removeEventListener:no};Object.assign(global,{Image:class{addEventListener(){}},location:{search:'?qa=1'},devicePixelRatio:1,innerWidth:1100,innerHeight:640,addEventListener:no,removeEventListener:no,matchMedia:()=>({matches:false,addEventListener:no}),requestAnimationFrame:no,ResizeObserver:class{observe(){}},cancelAnimationFrame:no})
let html=fs.readFileSync('index.html','utf8');for(let [,name] of html.matchAll(/<script src="src\/(.*?)">/g)){
name=name.split('?')[0];let code=fs.readFileSync('src/'+name,'utf8');
if(name==='main.js')code=code.replace('await presentInitialFrame();','window.Q={camKey:()=>camKey,crewWindow61,actorBlocking61,drawStage5RealPalm,stageBoard61,target,syncWorld,selectStation,game,whiteBoarding,ppl,darkboxes,shipObj,ship,castFactory,st,whiteObj,whiteBoat,setCamera,changeMode,refresh};window.ep07.ready=true;return;')
vm.runInThisContext(code,{filename:name})
if(name==='three.min.js'){THREE.WebGLRenderer=class{constructor(){return new Proxy({domElement:el(),getPixelRatio:()=>1,getSize:()=>({x:1100,y:640}),getContext:()=>({getExtension:()=>null}),shadowMap:{},capabilities:{getMaxAnisotropy:()=>4}},{get:(o,k)=>o[k]||noop})}};THREE.PMREMGenerator=class{fromEquirectangular(){return {texture:null}}dispose(){}}}
}
setTimeout(()=>{if(!window.Q)process.exit(1);const assert=require('node:assert/strict'),V=(...v)=>new THREE.Vector3(...v);let beats=0;
function testSpan(cur) {
 const root=cur.m.group;
 for(let face of ['upper','lower']){
  const bridge=cur.m[face],lane=cur.m.passenger[face],sign=face==='upper'?1:-1;
  const P=(m,v)=>root.worldToLocal(m.localToWorld(v));
  let start=P(lane.pieces[2],V(0,0,-lane.pitch/2)),end=P(lane.pieces[0],V(0,0,lane.pitch/2));
  assert(Math.abs(start.x-3.85)<.002&&Math.abs(start.z-6.70)<.002,'passenger ship door');
  assert(Math.abs(end.z-20.21)<.02&&Math.abs(end.x-(cur.id===4&&sign<0?7.1:3.85))<.11,'passenger bank');
  let tip=P(bridge.pieces[2],V(0,.008,-13/6));assert(Math.abs(tip.z-7)<.002,'delivery sill');
  console.log('SPAN',cur.id,face,start.x.toFixed(2),end.x.toFixed(2));
 }
}

for(let i=0;i<12;i++){for(let j=0;j<ep07.sceneCuts()[i];j++){
ep07.reviewScene(i,j);const s=Q.game.currentState();Q.syncWorld(s,performance.now()/1000);ep07.scene.updateMatrixWorld(true);
beats++;
if(Q.camKey()==='relay38'){
 const st=Q.st[s.station-1];testSpan(st);
 const panes=Q.darkboxes[0].group.children.filter(o=>o.name.startsWith('paired inspection')).map(o=>o.children[0]);assert.equal(panes.length,0,'no fake remote inspection panels');assert.equal(ep07.darkboxPhysicalStatus().certified,false,'unverified physical path must remain closed');
 for(let h of st.eyes38){
 const target=h.resolve(),cam=h.camera,d=target.clone().sub(cam.position),dist=d.length(),r=new THREE.Raycaster(cam.position,d.normalize(),.025,dist+.12),arr=[];
 ep07.scene.traverseVisible(o=>{if(o.isMesh&&o.material?.opacity>.56)arr.push(o)});
 let hit=r.intersectObjects(arr,false)[0];console.log('WINDOW',i,h.k,hit?.object.name,hit?.object.parent?.name);
 if(i===5||i===10)assert.equal(hit?.object.name==='machined coupling tongue',h.k===(i===10?1:-1));
 if(i===4&&h.k===-1){assert(hit?.object.parent?.name.includes('drainage gutter'));assert(st.m.stage3Ice.events.length===18);assert(st.m.stage3Ice.events.every(e=>e.flowEnd<12.7));}
 }
}
if(i===5&&[4,6].includes(j)){let a=Q.darkboxes[0].parts.interlock61;assert.equal(a.bolt.userData.engaged,s.elapsed===561);assert(a.lid.userData.closed);console.log('LOCK',s.elapsed,a.bolt.userData.engaged,a.lid.userData.closed)}
if(i===0&&j<2)console.log('WATER',ep07.openingWaterGateState())
if(i===6&&j===2){let t=performance.now()/1000;for(let k=0;k<222;k++)Q.drawStage5RealPalm(s,5,t+(k+1)*.101);assert(ep07.stage5RealPalmState()?.contact?.ok);console.log('CONTACT',JSON.stringify(ep07.stage5RealPalmState())?.slice(0,470))}
console.log('beat',i,j,s.elapsed,s.keysCount,s.boarded.length,ep07.cam.position.toArray().map(x=>x.toFixed(2)).join(' '),i===6&&j===2?!!ep07.stage5RealPalmState():i===6&&j===0?!!ep07.stage5MemoryState():'');
if([[3,2],[3,3],[4,0],[4,2],[5,0],[5,3],[6,4],[7,0],[7,1],[8,1],[10,4],[11,1],[11,4],[1,2],[5,3],[5,5],[9,0],[7,2]].some(([a,b])=>a===i&&b===j)){
let d=Q.target.clone().sub(ep07.cam.position),dist=d.length(),ray=new THREE.Raycaster(ep07.cam.position,d.normalize(),.05,dist+.1);let m=[];ep07.scene.traverseVisible(o=>{if(o.isMesh&&o.layers.test(ep07.cam.layers)&&o.material?.opacity>.5)m.push(o)});let hits=ray.intersectObjects(m,false);console.log('RAY',i,j,dist.toFixed(2),hits.slice(0,2).map(h=>[h.distance.toFixed(2),h.object.name,h.object.parent?.name].join('/')).join(' '));}
if(!Q.ppl.every(g=>g.matrixWorld.elements.every(Number.isFinite))||!ep07.cam.position.toArray().every(Number.isFinite))throw Error('nonfinite')
}}let min=9,where=null;let ids=['aye','zhou','cheng','ji','chen','lin'];for(let t=1750;t<=1782;t+=.05){let pts=ids.map((r,k)=>Q.stageBoard61({elapsed:t},r,k).w);for(let i=0;i<6;i++)for(let j=0;j<i;j++){let d=pts[i].distanceTo(pts[j]);if(d<min){min=d;where=[t,ids[i],ids[j]]}}}assert(min>.52);console.log('gap',min,where,'beats',beats);process.exit(0)},10)
