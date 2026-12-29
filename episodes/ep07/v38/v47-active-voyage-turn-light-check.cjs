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

const output={maxYaw:0,maxPoseAngle:0,jumps:[],rows:0,stageCounts:{},maxLocalStep:0};
let old=new Map(),lastStage=null;
for(let i=0;i<=1782*30;i++){
  const t=i/30,q=C.sample(t);if(!q?.ok)throw Error('invalid voyage '+t+' '+q?.blocked);output.stageCounts[q.stage]=(output.stageCounts[q.stage]||0)+1;
  const shipQ=ship.getWorldQuaternion(new T.Quaternion()),shipInv=shipQ.clone().invert();
  for(const r of q.rows){
    let Q0=r.quaternion?shipInv.clone().multiply(r.quaternion):new T.Quaternion().setFromEuler(new T.Euler(0,r.yaw+(r.frame==='white'?Q.whiteObj.group.rotation.y-ship.rotation.y:0),r.face==='lower'?Math.PI:0,'YXZ'));
    let p=ship.worldToLocal(r.foot.clone()),prev=old.get(r.id);
    if(prev){let deg=T.MathUtils.radToDeg(Q0.angleTo(prev.Q));output.maxPoseAngle=Math.max(output.maxPoseAngle,deg);if(deg>7.5)output.jumps.push({t,id:r.id,stage:q.stage,from:prev.stage,deg,yaw:r.yaw,prevYaw:prev.yaw,kind:r.kind,prevKind:prev.kind,foot:p.toArray()});output.maxLocalStep=Math.max(output.maxLocalStep,p.distanceTo(prev.p));}
    old.set(r.id,{Q:Q0,p,stage:q.stage,yaw:r.yaw,kind:r.kind});output.rows++;
  }
  if(q.stage!==lastStage||i===1782*30){C.apply(q);lastStage=q.stage;}
}
console.log('TURN_AUDIT',JSON.stringify({...output,jumpCount:output.jumps.length,jumps:output.jumps.slice().sort((a,b)=>b.deg-a.deg).slice(0,45)}));assert.equal(output.rows,641532);assert.equal(output.jumps.length,0,'adjacent pose exceeds 7.5 degrees at 30Hz');assert(output.maxLocalStep<.19);C.dispose();process.exit(0);
}catch(e){console.error(e);process.exit(1)}},25);
