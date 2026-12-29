global.Option=class{};global.Path2D=class{constructor(){return noop}};
const fs=require('fs'),vm=require('vm');global.window=global;global.self=global;let no=()=>{},noop=new Proxy(no,{get:(o,k)=>k in o?o[k]:noop,apply:()=>noop});const el=()=>new Proxy({width:1120,height:640,style:{},classList:noop,children:[],clientWidth:1120,clientHeight:640,dataset:{},options:[],append(x){this.children.push(x)},appendChild(x){this.append(x);return x},getContext(){return new Proxy({measureText:()=>({width:130}),getImageData:(x,y,w,h)=>({data:new Uint8ClampedArray(w*h*4)}),createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),canvas:this},{get:(o,k)=>o[k]||noop})},value:'1',querySelector:()=>null,querySelectorAll:()=>[],textContent:''},{get:(o,k)=>k in o?o[k]:noop})
const elems={};global.document={body:el(),documentElement:el(),createElement:el,createElementNS:el,getElementById:id=>elems[id]??=el(),querySelector:()=>null,querySelectorAll:()=>[],addEventListener:no,removeEventListener:no};Object.assign(global,{Image:class{addEventListener(){}},location:{search:'?qa=1'},devicePixelRatio:1,innerWidth:1100,innerHeight:640,addEventListener:no,removeEventListener:no,matchMedia:()=>({matches:false,addEventListener:no}),requestAnimationFrame:no,ResizeObserver:class{observe(){}},cancelAnimationFrame:no})
let html=fs.readFileSync('index.html','utf8');for(let [,name] of html.matchAll(/<script src="src\/(.*?)">/g)){
name=name.split('?')[0];let code=fs.readFileSync('src/'+name,'utf8');
if(name==='main.js')code=code.replace('await presentInitialFrame();','window.Q={camKey:()=>camKey,crewWindow61,actorBlocking61,getReceiving:()=>receivingStage61,getShort:()=>shipReceiverTongue61,walker,drawStage5RealPalm,stageBoard61,target,syncWorld,selectStation,game,whiteBoarding,ppl,darkboxes,shipObj,ship,castFactory,st,whiteObj,whiteBoat,setCamera,changeMode,refresh};window.ep07.ready=true;return;')
vm.runInThisContext(code,{filename:name})
if(name==='three.min.js'){THREE.WebGLRenderer=class{constructor(){return new Proxy({domElement:el(),getPixelRatio:()=>1,getSize:()=>({x:1100,y:640}),getContext:()=>({getExtension:()=>null}),shadowMap:{},capabilities:{getMaxAnisotropy:()=>4}},{get:(o,k)=>o[k]||noop})}};THREE.PMREMGenerator=class{fromEquirectangular(){return {texture:null}}dispose(){}}}
}


setTimeout(()=>{try{
const assert=require('node:assert/strict'),T=THREE,W=EP07Walk,V=(...a)=>new T.Vector3(...a),ship=Q.ship,ids=['aye','zhou','cheng','ji','chen','lin'],faces={aye:'lower',zhou:'upper',cheng:'upper',ji:'lower',chen:'upper',lin:'upper'};
Q.selectStation(1,true);Q.game.seek(8,{replay:true});Q.syncWorld(Q.game.currentState(),0);
let state={station:1,visit:1,docked:false,elapsed:0,variant:'v3'},opening=null,move=true,forbidden=0;
const rigs=new Map(Q.ppl.map(r=>[r.name,r])),sceneBefore=JSON.stringify(Q.game.currentState()),report={actors:0,moved:0,blocked:0,roleChecks:0,forbiddenAnswerReads:0,steps:0};
let c=W.mountProject({T,shipObj:Q.shipObj,ship,st:Q.st,darkboxes:Q.darkboxes,game:{privateAssignment(){forbidden++;throw Error('answer leak');},senderWindowLayer(){forbidden++;throw Error('answer leak');}},actorProfile:id=>Q.castFactory.profile(id),getState:()=>state,isFormal:()=>true,getEpoch:()=>1,
formalRigFor:id=>rigs.get(id),consumeFormalOpening:()=>opening,formalBodyCertificate:(a,r)=>({collisionFree:!c.nav.obstructed(c.nav.world(a),a.layer,a.radius,a.height)}),
allowFormalMovement:()=>move,allowFormalActorControl:()=>true,allowMirrorSeat:()=>false,allowAction:()=>false,camera:new T.PerspectiveCamera(),renderer:{domElement:el()},toast:no,
onActorPose(a,p){Q.castFactory.update(rigs.get(a.id),{position:V(p.x,p.y,p.z),layer:a.layer,yaw:ship.rotation.y+a.yaw,kind:'idle',time:0,visible:true});}});
assert.equal(c.startFormalRoster(),false);report.blocked++;
const actors=new Map();for(const [i,id] of ids.entries())for(const side of ['orig','mirror']){let face=side==='orig'?faces[id]:faces[id]==='upper'?'lower':'upper',pos=Q.shipObj.anchors[face==='upper'?'candidateUpper':'candidateLower'][i],a={id:side+':'+id,frame:'ship',layer:face,foot:W.vec(...pos),yaw:0,pitch:0,radius:.25,height:Q.castFactory.profile(side+':'+id).height,eye:1.59,hold:null,original:side==='orig'};
actors.set(a.id,a);let p=ship.localToWorld(V(...pos));Q.castFactory.update(rigs.get(a.id),{position:p,layer:face,yaw:ship.rotation.y,kind:'idle',time:0,visible:true});}
opening={physicallyCertified:true,prepared:true,actors,rigs};assert.equal(c.startFormalRoster(),true);report.actors=c.nav.actors.size;assert.equal(c.nav.actors,actors);assert(c.formalRosterSnapshot().allSame);
assert(c.enter('sender'));assert.equal(c.actor.id,'orig:chen');assert(c.switchRole('lower'));assert.equal(c.actor.id,'orig:aye');assert(c.switchRole('upper'));assert.equal(c.actor.id,'mirror:aye');report.roleChecks+=3;
assert(c.switchRole('orig:cheng'));const a=c.actor,prev={...a.foot},path=Q.shipObj.anchors.candidatePathUpper[2];a.yaw=Math.atan2(path[1][0]-path[0][0],path[1][2]-path[0][2]);c.nav.beforeMoveStep=({actor,to})=>{report.steps++;assert.equal(actor,a);assert(c.nav.support(to.world,to.layer,to.frame));assert(!c.nav.obstructed(to.world,to.layer,a.radius,a.height));return true;};
c.setInput('KeyW',true);for(let i=0;i<8;i++)c.update(.025);c.setInput('KeyW',false);assert(Math.hypot(a.foot.x-prev.x,a.foot.z-prev.z)>.15);report.moved++;

// Witness unit in the true native ship. Real floor ray, independently reject
// obstruction from the ship's registered live collision provider.
vm.runInThisContext(fs.readFileSync('src/formal-walk-motion-v43.js','utf8'));
c.nav.beforeMoveStep=null;
const realMeshes=[];ship.traverseVisible(o=>{if(o.isMesh&&o.geometry&&!/shadow|guide|decal|marker/i.test(o.name)&&!o.material?.transparent&&!Array.isArray(o.material))realMeshes.push(o)});
const ray=new T.Raycaster(),certify=({actor,world,frame,face})=>{let sign=face==='upper'?1:-1,p=V(world.x,world.y+sign*.06,world.z);ray.set(p,V(0,-sign,0));ray.near=.001;ray.far=.13;const h=ray.intersectObjects(realMeshes,false)[0];return {supported:!!h,collisionFree:!c.nav.obstructed(world,face,actor.radius,actor.height),supportUUID:h?.object.uuid};};
const m=EP07FormalWalkMotionV43.create(T,{nav:c.nav,rigFor:id=>rigs.get(id),actorUUIDFor:a=>'fixture:'+a.id,certify});assert(m.ok);assert(m.reset(100));assert(m.begin(101,.025));c.setInput('KeyW',true);c.update(.025);c.setInput('KeyW',false);
const witness=m.finish();assert(witness.ok,witness.reason);assert(witness.motion[a.id]);assert(witness.motion[a.id].samples.length>=2);report.nativeWitnessSamples=witness.motion[a.id].samples.length;
assert(m.begin(102,.025));const old={...a.foot};a.foot.x+=.4;let q=c.nav.world(a);Q.castFactory.update(rigs.get(a.id),{position:V(q.x,q.y,q.z),layer:a.layer,yaw:ship.rotation.y+a.yaw,kind:'idle',time:0,visible:true});assert(!m.finish().ok);a.foot=old;q=c.nav.world(a);Q.castFactory.update(rigs.get(a.id),{position:V(q.x,q.y,q.z),layer:a.layer,yaw:ship.rotation.y+a.yaw,kind:'idle',time:0,visible:true});m.dispose();report.blocked++;
const p={...a.foot};move=false;c.setInput('KeyW',true);c.update(.1);c.setInput('KeyW',false);assert.deepEqual(a.foot,p);report.blocked++;
assert.equal(c.submit(),false);assert.equal(c.record(),false);assert.equal(c.select('down'),false);report.blocked+=3;
state={...state,station:2,elapsed:180};move=true;c.update(0);assert.equal(c.actor,a);assert.equal(c.nav.actors,actors);assert.equal(c.nav.actors.get(a.id),a);assert.equal(c.formalRosterSnapshot().allSame,true);report.roleChecks++;
assert.equal(JSON.stringify(Q.game.currentState()),sceneBefore);assert.equal(forbidden,0);report.forbiddenAnswerReads=forbidden;console.log('PASS engineering fixture (not actual formal opening): '+JSON.stringify(report));process.exit(0);
}catch(e){console.error(e);process.exit(1)}},500);
