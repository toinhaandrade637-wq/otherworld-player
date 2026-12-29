global.Option=class{};global.Path2D=class{constructor(){return noop}};
const fs=require('fs'),vm=require('vm');global.window=global;global.self=global;let no=()=>{},noop=new Proxy(no,{get:(o,k)=>k in o?o[k]:noop,apply:()=>noop});const el=()=>new Proxy({width:1120,height:640,style:{},classList:noop,children:[],clientWidth:1120,clientHeight:640,dataset:{},options:[],append(x){this.children.push(x)},appendChild(x){this.append(x);return x},getContext(){return new Proxy({measureText:()=>({width:130}),getImageData:(x,y,w,h)=>({data:new Uint8ClampedArray(w*h*4)}),createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),canvas:this},{get:(o,k)=>o[k]||noop})},value:'1',querySelector:()=>null,querySelectorAll:()=>[],textContent:''},{get:(o,k)=>k in o?o[k]:noop})
const elems={};global.document={body:el(),documentElement:el(),createElement:el,createElementNS:el,getElementById:id=>elems[id]??=el(),querySelector:()=>null,querySelectorAll:()=>[],addEventListener:no,removeEventListener:no};Object.assign(global,{Image:class{addEventListener(){}},location:{search:'?qa=1'},devicePixelRatio:1,innerWidth:1100,innerHeight:640,addEventListener:no,removeEventListener:no,matchMedia:()=>({matches:false,addEventListener:no}),requestAnimationFrame:no,ResizeObserver:class{observe(){}},cancelAnimationFrame:no})
let html=fs.readFileSync('index.html','utf8');for(let [,name] of html.matchAll(/<script src="src\/(.*?)">/g)){
name=name.split('?')[0];let code=fs.readFileSync('src/'+name,'utf8');
if(name==='main.js')code=code.replace('await presentInitialFrame();','window.Q={recipientGrips41,getReceiving:()=>receivingStage61,getShort:()=>shipReceiverTongue61,camKey:()=>camKey,crewWindow61,actorBlocking61,drawStage5RealPalm,stageBoard61,target,syncWorld,selectStation,game,whiteBoarding,ppl,darkboxes,shipObj,ship,centralTransfer,castFactory,st,whiteObj,whiteBoat,setCamera,changeMode,refresh};window.ep07.ready=true;return;')
vm.runInThisContext(code,{filename:name})
if(name==='three.min.js'){THREE.WebGLRenderer=class{constructor(){return new Proxy({domElement:el(),getPixelRatio:()=>1,getSize:()=>({x:1100,y:640}),getContext:()=>({getExtension:()=>null}),shadowMap:{},capabilities:{getMaxAnisotropy:()=>4}},{get:(o,k)=>o[k]||noop})}};THREE.PMREMGenerator=class{fromEquirectangular(){return {texture:null}}dispose(){}}}
}


setTimeout(()=>{
const assert=require('node:assert/strict'),T=THREE,V=(...a)=>new T.Vector3(...a),ship=Q.shipObj.group;
Q.selectStation(2,true);Q.game.seek(194,{replay:true});Q.syncWorld(Q.game.currentState(),0);
const room=Q.darkboxes[0],r=Q.ppl.find(x=>x.name==='orig:zhou'),button=room.parts.recordKey,cast=Q.castFactory,n=cast.native(r),rec=room.parts.recorder;
const footFrame=new T.Group();ship.add(footFrame);footFrame.updateMatrixWorld(true);
const nav=EP07IslandNav.create(T,footFrame,{extraGroups:[ship],radius:.25,height:cast.profile(r.name).height,minHeight:0,step:.085,maxSlope:38,bounds:[-4.2,-.7,4,7.3]});
const nearby=[];room.group.traverse(o=>{if(o.isMesh&&o!==button&&o.visible&&!o.material?.transparent)nearby.push(o);});
const cache=new WeakMap();
function collision(hand){
 const n=cast.native(r),h=n[hand==='L'?'handL':'handR'].parent,skin=h.children.filter(x=>x.isMesh);const limb=[];
 r.traverse(o=>{if(o.isMesh&&o.visible&&new RegExp('^'+hand+' (cuff|jacket sleeve|fore)','i').test(o.name))limb.push(o)});
 let hits=[];for(const m of [...skin,...limb]){m.updateWorldMatrix(true,false);if(!m.geometry.boundingBox)m.geometry.computeBoundingBox();let bb=m.geometry.boundingBox.clone().applyMatrix4(m.matrixWorld);
 for(const o of nearby){o.updateWorldMatrix(true,false);if(!o.geometry.boundingBox)o.geometry.computeBoundingBox();const a=o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld);if(!bb.intersectsBox(a))continue;
 let c=cache.get(o);if(!c){c=EP07KeyContactV40.create(T,o);cache.set(o,c)}let v=c.measure(m);if(Math.max(v.maxPenetration,v.reversePenetration)>.0025 && Number.isFinite(v.maxPenetration))hits.push({m:m.name,o:o.name,parent:o.parent?.name,pen:Math.max(v.maxPenetration,v.reversePenetration)});
 }}return hits;
}

const C=require('./src/recorder-press-v43.js');
function body(o,p){let l=ship.worldToLocal(p.clone()),v=nav.legal(l.x,l.y,l.z,true);return{supported:v.ok&&Math.abs(v.position[1]-l.y)<.02,collisionFree:v.ok};}
const a=C.create(T,{room,actor:r,cast,physicalBody:body});assert(a);const pos=a.stance();cast.update(r,{position:pos,yaw:a.desiredYaw(pos),layer:'upper',kind:'idle',visible:true,force:true});
assert(a.start());const counts={n:0,contact:0,held:0,collisions:0,maxPen:0,maxHand:0,maxGap:0};let errors=[];
for(let j=0;j<=90;j++){let t=j/60,v=a.sample(t);assert(v);counts.n++;counts.maxPen=Math.max(counts.maxPen,v.maxPenetration);counts.maxHand=Math.max(counts.maxHand,v.markerError);
 if(t>=.30&&t<=1.20+1e-6){counts.contact++;counts.maxGap=Math.max(counts.maxGap,v.gap);if(!v.actualContact)errors.push({t,type:'contact',v});}
 if(t>=.50&&t<=1.00){counts.held++;if(!v.actualStroke)errors.push({t,type:'stroke'});}
 const hits=collision('L');counts.collisions+=hits.length;if(hits.length&&errors.length<6)errors.push({t,hits:hits.slice(0,3)});
}
assert(!errors.length&&counts.collisions===0&&counts.held>=29,JSON.stringify({counts,errors}));a.stop();
console.log(JSON.stringify({scope:'real upper booth native press only; no simultaneous key/audio certification',counts,errors,formal:a.physicallyCertified}));process.exit(0);
},250);