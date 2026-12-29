global.Option=class{};global.Path2D=class{constructor(){return noop}};
const fs=require('fs'),vm=require('vm');global.window=global;global.self=global;let no=()=>{},noop=new Proxy(no,{get:(o,k)=>k in o?o[k]:noop,apply:()=>noop});const el=()=>new Proxy({width:1120,height:640,style:{},classList:noop,children:[],clientWidth:1120,clientHeight:640,dataset:{},options:[],append(x){this.children.push(x)},appendChild(x){this.append(x);return x},getContext(){return new Proxy({measureText:()=>({width:130}),getImageData:(x,y,w,h)=>({data:new Uint8ClampedArray(w*h*4)}),createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),canvas:this},{get:(o,k)=>o[k]||noop})},value:'1',querySelector:()=>null,querySelectorAll:()=>[],textContent:''},{get:(o,k)=>k in o?o[k]:noop})
const elems={};global.document={body:el(),documentElement:el(),createElement:el,createElementNS:el,getElementById:id=>elems[id]??=el(),querySelector:()=>null,querySelectorAll:()=>[],addEventListener:no,removeEventListener:no};Object.assign(global,{Image:class{addEventListener(){}},location:{search:'?qa=1'},devicePixelRatio:1,innerWidth:1100,innerHeight:640,addEventListener:no,removeEventListener:no,matchMedia:()=>({matches:false,addEventListener:no}),requestAnimationFrame:no,ResizeObserver:class{observe(){}},cancelAnimationFrame:no})
let html=fs.readFileSync('index.html','utf8');for(let [,name] of html.matchAll(/<script src="src\/(.*?)">/g)){
name=name.split('?')[0];let code=fs.readFileSync('src/'+name,'utf8');
if(name==='main.js')code=code.replace('await presentInitialFrame();','window.Q={camKey:()=>camKey,crewWindow61,actorBlocking61,drawStage5RealPalm,stageBoard61,target,syncWorld,selectStation,game,whiteBoarding,ppl,darkboxes,shipObj,ship,castFactory,st,whiteObj,whiteBoat,setCamera,changeMode,refresh};window.ep07.ready=true;return;')
vm.runInThisContext(code,{filename:name})
if(name==='three.min.js'){THREE.WebGLRenderer=class{constructor(){return new Proxy({domElement:el(),getPixelRatio:()=>1,getSize:()=>({x:1100,y:640}),getContext:()=>({getExtension:()=>null}),shadowMap:{},capabilities:{getMaxAnisotropy:()=>4}},{get:(o,k)=>o[k]||noop})}};THREE.PMREMGenerator=class{fromEquirectangular(){return {texture:null}}dispose(){}}}
}

setTimeout(()=>{const assert=require('assert'),Q=window.Q,T=THREE,V=(...a)=>new T.Vector3(...a);Q.selectStation(3);Q.game.seek(372.9,{replay:true});Q.syncWorld(Q.game.currentState(),372.9);ep07.scene.updateMatrixWorld(true);const m=Q.st[2].m,S=m.stage3Ice; let prev=null,maxCart=0,maxFrag=0,maxAngle=0,firstRelease=null,last=0,events,history=[],minWheel=1e9,maxWheel=0;
for(let j=0;j<=30*30;j++){
let t=j/30,state={station:3,variant:'v3',elapsed:360+t,dockStart:360,dockProgress:t<3.8?t/3.8:t<26?1:Math.max(0,1-(t-26)/3.25),docked:t<29.5,visit:1,evidence:1};
m.update(state,t);m.group.updateWorldMatrix(true,true);let p=S.physical,cur=S.cart.getWorldPosition(V()),frag=S.residue.map(x=>x.o.getWorldPosition(V())),angles=[...S.residue,...S.bulk].map(x=>x.o.getWorldQuaternion(new T.Quaternion()));
if(t<4)assert(Math.abs(p.cart[2]-23.1)<1e-8,'cart moved before connected');
if(prev&&t<26){maxCart=Math.max(maxCart,cur.distanceTo(prev.cur));for(let k=0;k<frag.length;k++)maxFrag=Math.max(maxFrag,frag[k].distanceTo(prev.frag[k]));for(let k=0;k<angles.length;k++)maxAngle=Math.max(maxAngle,angles[k].angleTo(prev.angles[k]));}
if(t>4&&t<13){assert(p.ready===true);let a=S.poseAt(t);for(let add of [-.30,.30]){let v=V(0,.11,add).applyQuaternion(a.q).add(V(a.x,a.y,a.z)),r=S.railAt(v.z);let d=Math.abs(Math.abs(v.y-r.y)-.11);minWheel=Math.min(minWheel,d);maxWheel=Math.max(maxWheel,d);}}
if(p.departed&&!firstRelease)firstRelease=t;if(t===12.7||Math.abs(t-12.7)<1e-7){assert.strictEqual(p.fragments,18);events=S.events;console.log("FLOW_TIMES",events.map(e=>e.flowEnd));assert(events.every(e=>e.release>=4.65&&e.impact>e.release&&e.crush>=e.impact&&e.flowStart>e.crush&&e.flowEnd<12.7))}
if(j%30===0||[113,114,115,119,120,121,139,140,141].includes(j))history.push(p);
assert(S.sameSources());prev={cur,frag,angles};
}
assert(maxCart<.04,'cart discontinuity');assert(maxAngle<.12,'fragment flipped on attachment');assert(maxFrag<.12,'fragment discontinuity beyond physical fall speed');assert(maxWheel<.02,'rail support missing');assert(firstRelease>=4.65);
console.log(JSON.stringify({pass:true,frames:901,maxCart,maxFrag,maxAngle,maxWheel,firstRelease,eventCount:events.length,lastFlow:Math.max(...events.map(e=>e.flowEnd)),history},null,2));process.exit(0)},10);
