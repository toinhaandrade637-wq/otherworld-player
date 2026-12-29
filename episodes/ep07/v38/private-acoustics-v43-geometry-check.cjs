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
const assert=require('node:assert/strict'),T=THREE,V=(...x)=>new T.Vector3(...x),A=require('./src/private-acoustics-v43.js');
const game=Q.game;Q.selectStation(2,true);game.seek(193.95,{replay:true});Q.syncWorld(game.currentState(),0);Q.crewWindow61(game.currentState(),true);
const rows={};let clock={station:2,visit:1,docked:true,elapsed:194,dockEnd:210,sources:{upper:'orig:zhou',lower:'mirror:zhou'},receivers:{upper:'orig:cheng',lower:'mirror:cheng'},closed:{},locked:{}};
function rig(id){return Q.ppl.find(p=>p.name===id)}
// Same native scene geometry, no official player scoring. Build a physical
// position fixture from actual usable source/receipt points and actual rigs.
function settle(id,face,point,yaw=0){let r=rig(id);assert(r,id);Q.castFactory.update(r,{position:point,layer:face,yaw,kind:'idle',amount:0,visible:true,force:true});Q.ship.updateWorldMatrix(true,true);let p=r.getWorldPosition(V());rows[id]={id,actorUUID:'fixture:'+r.uuid,rigUUID:r.uuid,face,frame:id.endsWith(':cheng')?'station2':'blue',rig:r,position:p.toArray()};}
for(const f of ['upper','lower']){let d=Q.darkboxes[f==='upper'?0:1];d.parts.cell.setObservationSeal({communicationOpen:true});settle(clock.sources[f],f,d.anchors.cellOperator.getWorldPosition(V()));}
for(const f of ['upper','lower']){let o=Q.recipientGrips41.get(f,'original'),p=Q.ship.worldToLocal(o.flange.getWorldPosition(V()));p.x=f==='upper'?-.45:.45;p.y=f==='upper'?1.258:-2.458;p.z=7.55;settle(clock.receivers[f],f,Q.ship.localToWorld(p));}
const solvers={};for(const face of ['upper','lower']){const sign=face==='upper'?1:-1,frame=new T.Group();frame.scale.y=sign;Q.ship.add(frame);frame.updateWorldMatrix(true,true);solvers[face]={sign,nav:EP07IslandNav.create(T,frame,{extraGroups:[Q.ship],radius:.25,height:1.83,minHeight:0,step:.085,maxSlope:38,bounds:[-7,5,0,10]})};}
const checks=[],out={};
function body(q){let m=solvers[q.face],l=Q.ship.worldToLocal(V(...q.position));let h,expected;
 if(q.id.endsWith(':cheng')){const face=q.face==='upper'?'A':'B',station=Q.st[1],group=station[face].group,bank=station.m[q.face],w=group.worldToLocal(V(...q.position));expected=w.y;
  const bounds=[w.x-3,w.x+3,w.z-3,w.z+3],extras=[bank.bank,...bank.pieces,station.m.shipHardware,Q.getReceiving().group,Q.getShort()?.group].filter(Boolean);
  const n=out[face]??=EP07IslandNav.create(T,group,{minHeight:group.worldToLocal(V(0,0,0)).y+.035,radius:.25,height:Q.castFactory.profile(q.id).height,step:.205,maxSlope:38,extraGroups:extras,bounds});h=n.legal(w.x,w.y,w.z,true);
 }else{expected=l.y*m.sign;h=m.nav.legal(l.x,expected,l.z,true);}
 checks.push({id:q.id,face:q.face,legal:h.ok,code:h.code||null,position:h.position||h.at,expected});
 return{supported:h.ok&&Math.abs(h.position[1]-expected)<.04,collisionFree:h.ok};}
const a=A.bindGeometry(T,{ship:Q.shipObj,rooms:Q.darkboxes,transfer:Q.centralTransfer,recipientGrips:Q.recipientGrips41,cast:Q.castFactory,readClock:()=>clock,readActor:id=>rows[id],actorProof:body});assert(a);
let tests=[];const yes=a.measure('upper','upper');tests.push(yes);
assert(yes.ok,JSON.stringify({yes,checks}));const lower=a.measure('lower','lower');assert(lower.ok,JSON.stringify({lower,checks}));assert.equal(a.measure('upper','lower').reason,'not_at_real_port');assert.equal(a.measure('lower','upper').reason,'not_at_real_port');assert.equal(yes.sourceUUID,Q.darkboxes[0].parts.recorder.uuid);
Q.darkboxes[0].parts.cell.setObservationSeal({communicationOpen:false});assert.equal(a.measure('upper','upper').reason,'communication_shutter_closed');
Q.darkboxes[0].parts.cell.setObservationSeal({communicationOpen:true});clock.elapsed=210;assert.equal(a.measure('upper','upper').reason,'not_current_dock');
clock.elapsed=194;clock.locked.original=true;assert.equal(a.measure('upper','upper').reason,'window_locked_or_closed');clock.locked.original=false;
rows['orig:cheng'].position[0]+=20;assert.equal(a.measure('upper','upper').reason,'unsupported_or_replaced_actor');rows['orig:cheng'].position[0]-=20;
const old=rows['orig:cheng'].face;rows['orig:cheng'].face='lower';assert.equal(a.measure('upper','upper').reason,'unsupported_or_replaced_actor');rows['orig:cheng'].face=old;
console.log(JSON.stringify({scope:'actual meshes, ray support and body clearance at fixture positions; no formal certification',checks,sourcePorts:Object.values(a.senderPorts).map(x=>x.id),receiverPorts:Object.values(a.receiverPorts).map(x=>x.id),positive:[yes,lower],negative:7,formal:a.physicallyCertified}));process.exit(0);
},250);