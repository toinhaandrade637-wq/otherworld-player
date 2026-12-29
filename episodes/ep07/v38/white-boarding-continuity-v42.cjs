global.Option=class{};global.Path2D=class{constructor(){return noop}};
const fs=require('fs'),vm=require('vm');global.window=global;global.self=global;let no=()=>{},noop=new Proxy(no,{get:(o,k)=>k in o?o[k]:noop,apply:()=>noop});const el=()=>new Proxy({width:1120,height:640,style:{},classList:noop,children:[],clientWidth:1120,clientHeight:640,dataset:{},options:[],append(x){this.children.push(x)},appendChild(x){this.append(x);return x},getContext(){return new Proxy({measureText:()=>({width:130}),getImageData:(x,y,w,h)=>({data:new Uint8ClampedArray(w*h*4)}),createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),canvas:this},{get:(o,k)=>o[k]||noop})},value:'1',querySelector:()=>null,querySelectorAll:()=>[],textContent:''},{get:(o,k)=>k in o?o[k]:noop})
const elems={};global.document={body:el(),documentElement:el(),createElement:el,createElementNS:el,getElementById:id=>elems[id]??=el(),querySelector:()=>null,querySelectorAll:()=>[],addEventListener:no,removeEventListener:no};Object.assign(global,{Image:class{addEventListener(){}},location:{search:'?qa=1'},devicePixelRatio:1,innerWidth:1100,innerHeight:640,addEventListener:no,removeEventListener:no,matchMedia:()=>({matches:false,addEventListener:no}),requestAnimationFrame:no,ResizeObserver:class{observe(){}},cancelAnimationFrame:no})
let html=fs.readFileSync('index.html','utf8');for(let [,name] of html.matchAll(/<script src="src\/(.*?)">/g)){
name=name.split('?')[0];let code=fs.readFileSync('src/'+name,'utf8');
if(name==='main.js')code=code.replace('await presentInitialFrame();','window.Q={camKey:()=>camKey,crewWindow61,actorBlocking61,drawStage5RealPalm,stageBoard61,target,syncWorld,selectStation,game,whiteBoarding,ppl,darkboxes,shipObj,ship,centralTransfer,castFactory,st,whiteObj,whiteBoat,setCamera,changeMode,refresh};window.ep07.ready=true;return;')
vm.runInThisContext(code,{filename:name})
if(name==='three.min.js'){THREE.WebGLRenderer=class{constructor(){return new Proxy({domElement:el(),getPixelRatio:()=>1,getSize:()=>({x:1100,y:640}),getContext:()=>({getExtension:()=>null}),shadowMap:{},capabilities:{getMaxAnisotropy:()=>4}},{get:(o,k)=>o[k]||noop})}};THREE.PMREMGenerator=class{fromEquirectangular(){return {texture:null}}dispose(){}}}
}


setTimeout(()=>{
const assert=require('node:assert/strict'),T=THREE,nav=window.ep07.walk.nav,wb=Q.whiteBoarding,g=Q.game,ship=Q.shipObj.group,V=(...a)=>new T.Vector3(...a);
g.seek(1684,{replay:true});let state=g.currentState();assert.equal(state.solved.every(Boolean),true,'six keys only test fixture, not formal play');
Q.syncWorld(state,0);wb.tick(1684,{solved:true,sourceSelected:true});assert(wb.connected);
const gate=Q.shipObj.anchors.returnGate,vec=(x,y,z)=>({x,y,z});
nav.actors.clear();
const id='orig:lin';
const spawn=nav.actor(id,'ship','upper',vec(gate[0],gate[1],gate[2]+.45),{original:true,height:1.75});
const valid=wb.validateActor(spawn);assert(valid.ok,JSON.stringify(valid));assert.equal(wb.boardingWitness(spawn),null);
let frames=0,errors=[];for(;frames<160&&spawn.frame!=='white';frames++){let dir=V(0,0,-1).transformDirection(ship.matrixWorld);const move=wb.move(id,dir.x,dir.z,.05);if(!move.ok){errors.push(move);break;}}
const proof=wb.boardingWitness(spawn);console.log('physical route',JSON.stringify({frames,errors,proof:proof&&{distance:proof.distance,samples:proof.samples,from:proof.from,via:proof.via,to:proof.to,points:proof.actualPath.length,bridgeSamples:proof.actualSamples.filter(q=>q.supportKind==='boarding_bridge'&&q.supported).length,supportKinds:[...new Set(proof.actualSamples.map(q=>q.supportKind))],crossBlue:proof.crossBlue,crossWhite:proof.crossWhite},frame:spawn.frame,boarded:g.currentState().boardedCount}));
assert.equal(errors.length,0);assert(proof&&proof.samples>=30&&proof.distance>=1.9&&proof.actualSamples.filter(q=>q.supportKind==='boarding_bridge'&&q.supported).length>=60&&proof.actualSamples.every(q=>q.supported));assert.equal(spawn.frame,'white');
for(let i=0;i<20;i++){let d=V(0,0,-1).transformDirection(ship.matrixWorld);let r=wb.move(id,d.x,d.z,.05);assert(r.ok,JSON.stringify(r));}
assert(wb.boardingWitness(spawn),'same actor remains on actual deck');
// A fabricated ship-side spawn on the last 20cm of the actual gangway must not score.
const spoof='orig:aye',a=nav.actor(spoof,'gangway','upper',vec(gate[0],gate[1],wb.inspect().dockZ+Q.whiteObj.anchors.gangwayBase[2]-.19+.12),{original:true,height:1.70});
let result;for(let i=0;i<8;i++){let dir=V(0,0,-1).transformDirection(ship.matrixWorld);result=wb.move(spoof,dir.x,dir.z,.05);if(!result.ok)break;}
console.log('shortcut',JSON.stringify(result));assert(!result.ok&&result.reason==='blue_to_white_continuous_path_unproven');assert(!wb.boardingWitness(a));
nav.actors.delete(spoof);
// Unsuccessful group at cutoff: stow in place, no lateral displacement until board and rail are stowed. Actual scoring stays closed.
let poses=[];for(let t of [1800,1800.5,1801,1802,1803,1803.9,1804,1805,1816]){let d=wb.tick(1800,{solved:true,sourceSelected:true,visualElapsed:t});poses.push({t,x:d.x,deploy:d.deploy,rail:d.railProgress,door:d.doorsOpen,depart:d.departure});assert(!d.connected);if(t<=1804)assert(Math.abs(d.x)<1e-10);else assert(d.deploy===0&&d.railProgress===0&&d.doorsOpen===0);}
console.log('safe departure',JSON.stringify(poses));assert(poses.at(-1).x>27.9);

// Canonical timed director fixture is distinct from the actual route test.
g.seek(1782,{replay:true});assert(g.currentState().complete);
for(let v of [1795,1796,1797,1798,1799,1800,1801,1812]){const d=wb.tick(1782,{solved:true,sourceSelected:true,visualElapsed:v});if(v<=1800)assert(Math.abs(d.x)<1e-10);else assert(d.deploy===0&&d.railProgress===0&&d.doorsOpen===0&&d.x>0);}
// Occupied bridge must stay fixed and unfolded beyond cutoff, with no score.
g.seek(1684,{replay:true});wb.tick(1684,{solved:true,sourceSelected:true});
const occupied=nav.actor('orig:aye','gangway','upper',vec(gate[0],gate[1],gate[2]-1.0),{original:true,height:1.70});
let blocked=wb.tick(1800,{solved:true,sourceSelected:true,visualElapsed:1805});assert(blocked.blocked&&blocked.x===0&&blocked.deploy===1&&!blocked.connected);
nav.actors.delete(occupied.id);let released=wb.tick(1800,{solved:true,sourceSelected:true,visualElapsed:1806});assert(released.x===0&&released.deploy===1);
let later=wb.tick(1800,{solved:true,sourceSelected:true,visualElapsed:1810});assert(later.x===0&&later.deploy===0);
console.log('canonical 29:42→30:00 and occupied bridge negative test passed');process.exit(0);
},500);
