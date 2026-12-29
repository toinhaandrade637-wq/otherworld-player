process.chdir(__dirname);
global.Option=class{};global.Path2D=class{constructor(){return noop}};
const fs=require('fs'),vm=require('vm');global.window=global;global.self=global;let no=()=>{},noop=new Proxy(no,{get:(o,k)=>k in o?o[k]:noop,apply:()=>noop});const el=()=>new Proxy({width:1120,height:640,style:{},classList:noop,children:[],clientWidth:1120,clientHeight:640,dataset:{},options:[],append(x){this.children.push(x)},appendChild(x){this.append(x);return x},getContext(){return new Proxy({measureText:()=>({width:130}),getImageData:(x,y,w,h)=>({data:new Uint8ClampedArray(w*h*4)}),createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),canvas:this},{get:(o,k)=>o[k]||noop})},value:'1',querySelector:()=>null,querySelectorAll:()=>[],textContent:''},{get:(o,k)=>k in o?o[k]:noop})
const elems={};global.document={body:el(),documentElement:el(),createElement:el,createElementNS:el,getElementById:id=>elems[id]??=el(),querySelector:()=>null,querySelectorAll:()=>[],addEventListener:no,removeEventListener:no};Object.assign(global,{Image:class{addEventListener(){}},location:{search:'?qa=1'},devicePixelRatio:1,innerWidth:1100,innerHeight:640,addEventListener:no,removeEventListener:no,matchMedia:()=>({matches:false,addEventListener:no}),requestAnimationFrame:no,ResizeObserver:class{observe(){}},cancelAnimationFrame:no})
let html=fs.readFileSync('index.html','utf8');for(let [,name] of html.matchAll(/<script src="src\/(.*?)">/g)){
name=name.split('?')[0];let code=fs.readFileSync('src/'+name,'utf8');
if(name==='main.js')code=code.replace('await presentInitialFrame();','window.Q={shipPos,crewWindow61,getShort:()=>shipReceiverTongue61,loadStation,centralTransfer,camKey:()=>camKey,crewWindow61,getShort:()=>shipReceiverTongue61,actorBlocking61,drawStage5RealPalm,stageBoard61,target,syncWorld,selectStation,game,whiteBoarding,ppl,darkboxes,shipObj,ship,castFactory,st,whiteObj,whiteBoat,setCamera,changeMode,refresh};window.ep07.ready=true;return;')
vm.runInThisContext(code,{filename:name})
if(name==='three.min.js'){THREE.WebGLRenderer=class{constructor(){return new Proxy({domElement:el(),getPixelRatio:()=>1,getSize:()=>({x:1100,y:640}),getContext:()=>({getExtension:()=>null}),shadowMap:{},capabilities:{getMaxAnisotropy:()=>4}},{get:(o,k)=>o[k]||noop})}};THREE.PMREMGenerator=class{fromEquirectangular(){return {texture:null}}dispose(){}}}
}



setTimeout(()=>{try{
for(const f of ['voyage-interval-v42','voyage-white-route-data-v42','voyage-white-v42','voyage-dock-route-data-v42','voyage-series-v42'])vm.runInThisContext(fs.readFileSync('src/'+f+'.js','utf8'),{filename:f});
const T=THREE,V=(...p)=>new T.Vector3(...p),assert=require('node:assert/strict'),ship=Q.shipObj.group;
Q.selectStation(1,true);Q.game.seek(0,{replay:true});Q.syncWorld(Q.game.currentState(),0);
const opening=EP07OpeningSequence.create(T,{station:Q.st[0],shipObj:Q.shipObj,actors:Q.ppl,castFactory:Q.castFactory,centralTransfer:Q.centralTransfer,setSampleHardware(on,u=-7,cell=1){Q.crewWindow61({elapsed:u,variant:'v3',solved:[]},on);for(const d of Q.darkboxes)d.parts.cell.setCellEntry(on?cell:1);}});
assert(opening.ok,opening.reason);opening.start();const ready=opening.sample(opening.duration);opening.applyActors(ready,true);const actual=opening.state().t0Roster;assert(actual?.length===12);opening.dispose();
const before=JSON.stringify(Q.game.currentState());let dockWas=-1,hardwareErrors=[],renderFrames=0;
const hw=(h,q)=>{
 const st=Q.st[h.station-1];if(h.dock){if(!st.loaded)Q.loadStation(h.station);const u=h.local,dp=Math.max(0,Math.min(1,u/3.8,(30-u)/3.5));st.m.passenger.setAuthorized(false);st.m.update({variant:'v3',station:h.station,activeStation:h.station,docked:true,dockProgress:dp,visit:h.visit,elapsed:h.elapsed,route:'lower',active:true},h.elapsed);Q.crewWindow61({elapsed:h.elapsed,variant:'v3',solved:[]},true);Q.getShort()?.update('v3',h.station,u);dockWas=h.station;}
 else{if(dockWas>0){const S=Q.st[dockWas-1];S.m.update({variant:'v3',station:dockWas,activeStation:dockWas,docked:false,dockProgress:0,visit:1,elapsed:h.elapsed,route:'lower',active:false},h.elapsed);dockWas=-1;}
  Q.crewWindow61({elapsed:-15+2*h.wing,variant:'v3',solved:[]},true);Q.getShort()?.update('v3',0,30);if(!h.watergateOwnsDoor)Q.shipObj.animation.setPassengerGateProgress(h.door);}
 for(const d of Q.darkboxes)d.parts.cell.setCellEntry(h.cell);renderFrames++;
};
const opts={shipObj:Q.shipObj,whiteObj:Q.whiteObj,actors:Q.ppl,castFactory:Q.castFactory,poseAt:t=>Q.shipPos({elapsed:t,variant:'v3'}),hardware:hw,whiteTick:t=>Q.whiteBoarding.tick(t,{solved:true,sourceSelected:true}),whiteConnected:()=>Q.whiteBoarding.connected,whiteGrips:()=>Q.whiteBoarding.grips,startRows:actual};
assert(!EP07VoyageSeriesV42.create(T,{...opts,startRows:actual.map((r,i)=>i?r:{...r,local:[0,1,0]})}).ok);
const C=EP07VoyageSeriesV42.create(T,opts);assert(C.ok,C.reason);C.start();


// Actual camera state produced by real interval sample. No root camera mock.
// Test full S2->S3 including the cut-in/cut-out, and every intervening frame.
const output={frames:0,waterFrames:0,cuts:[],maxLocalEyeStep:0,maxLocalQuatStep:0,maxWorldEyeStep:0,minDistanceToAim:Infinity,maxLocalEyeError:0,maxLocalAimError:0,maxLookError:0,selected:[]};let old=null;
const eyeExpected=V(4.9,.38,15.2),aimExpected=V(4.65,-.60,8.1);
for(let i=6300;i<=10800;i++){
 const t=i/30,q=C.sample(t);assert(q?.ok,q?.blocked);const eye=ship.worldToLocal(q.eye.clone()),aim=ship.worldToLocal(q.aim.clone()),rot=ship.getWorldQuaternion(new T.Quaternion()).invert().multiply(q.quaternion);
 const viewDir=V(0,0,-1).applyQuaternion(q.quaternion),aimDir=q.aim.clone().sub(q.eye).normalize(),err=viewDir.angleTo(aimDir),isWater=q.stage==='voyage-watergate';output.maxLookError=Math.max(output.maxLookError,err);output.frames++;
 if(isWater){output.waterFrames++;output.maxLocalEyeError=Math.max(output.maxLocalEyeError,eye.distanceTo(eyeExpected));output.maxLocalAimError=Math.max(output.maxLocalAimError,aim.distanceTo(aimExpected));output.minDistanceToAim=Math.min(output.minDistanceToAim,eye.distanceTo(aim));
  if(old?.water){output.maxLocalEyeStep=Math.max(output.maxLocalEyeStep,eye.distanceTo(old.eye));output.maxLocalQuatStep=Math.max(output.maxLocalQuatStep,rot.angleTo(old.rot));output.maxWorldEyeStep=Math.max(output.maxWorldEyeStep,q.eye.distanceTo(old.world));}
 }
 if(old&&old.water!==isWater){output.cuts.push({time:t,from:old.stage,to:q.stage,localEyeStep:eye.distanceTo(old.eye),rotDegrees:T.MathUtils.radToDeg(rot.angleTo(old.rot))});}
 if([251,255,260].includes(t))output.selected.push({time:t,stage:q.stage,eye:eye.toArray(),aim:aim.toArray(),worldEye:q.eye.toArray(),fov:q.fov,positions:q.rows.filter(r=>r.id.endsWith(':aye')).map(r=>({id:r.id,face:r.face,phase:r.phase,local:r.local,airborne:r.airborne}))});
 if(i%30===0||q.stage!==old?.stage)C.apply(q);
 old={stage:q.stage,water:isWater,eye,rot,world:q.eye.clone()};
}
console.log('REFRAME',JSON.stringify(output));assert(output.cuts.length===2&&output.waterFrames>2000);assert(output.maxLocalEyeError<1e-6&&output.maxLocalAimError<1e-6&&output.maxLocalEyeStep<1e-6&&output.maxLocalQuatStep<1e-5&&output.maxLookError<1e-6);C.dispose();process.exit(0);
}catch(e){console.error(e);process.exit(1)}},25);
