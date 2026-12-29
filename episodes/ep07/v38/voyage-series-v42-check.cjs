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
for(const f of ['voyage-interval-v42','voyage-white-route-data-v42','voyage-white-v42','voyage-dock-route-data-v42','voyage-series-v42'])require('./src/'+f+'.js');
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
let old=null,stageCounts={},changes={},maxLocalStep=0,maxWorldStep=0,min=Infinity,steps=0,errors=[],doorFrames=0,stationMarks=[],uuids=Object.fromEntries(Q.ppl.map(a=>[a.name,a.uuid]));
const stopAt=process.argv.includes('--short')?180:1782;
for(let i=0;i<=Math.round(stopAt*30);i++){const t=i/30,q=C.sample(t);if(!q?.ok){errors.push({t,blocked:q?.blocked});break;}stageCounts[q.stage]=(stageCounts[q.stage]||0)+1;
 for(let j=0;j<q.rows.length;j++){const a=q.rows[j],p=ship.worldToLocal(a.foot.clone());if(a.rigUUID!==uuids[a.id])errors.push({t,id:a.id,code:'rig_mismatch'});
  if(old){const b=old.rows.find(r=>r.id===a.id),step=p.distanceTo(V(...b.blueLocal));maxLocalStep=Math.max(maxLocalStep,step);maxWorldStep=Math.max(maxWorldStep,a.foot.distanceTo(b.foot));if(step>.19)errors.push({t,id:a.id,code:'position_jump',step,from:b.blueLocal,to:p.toArray(),stage:q.stage});if(a.face!==b.face){changes[a.id]=(changes[a.id]||0)+1;if(q.stage!=='voyage-watergate')errors.push({t,id:a.id,code:'face_changed_outside_actual_gate'});}}
  a.blueLocal=p.toArray();for(let k=j+1;k<q.rows.length;k++){const b=q.rows[k];if(a.face===b.face&&Math.abs(a.foot.y-b.foot.y)<.35){const ds=Math.hypot(a.foot.x-b.foot.x,a.foot.z-b.foot.z);min=Math.min(min,ds);if(ds<.50)errors.push({t,a:a.id,b:b.id,code:'crowd',ds});}}
  if(q.hardware&&!q.hardware.dock&&['leave-station','approach-next-window'].includes(q.stage)&&a.kind==='walk'&&a.local[2]>6.58&&a.local[0]>2.88){doorFrames++;if(q.hardware.wing<.999||q.hardware.door<.999)errors.push({t,id:a.id,stage:q.stage,code:'walk_while_wing_or_door_unavailable',hw:q.hardware});}
 }
 if(t%180===0){const s=C.stops[Math.floor(t/180)],m=Q.game.privateAssignment(s.station,s.visit);if(s.roles.length){for(const [idx,name]of s.roles.entries())for(const side of ['orig','mirror']){const r=q.rows.find(x=>x.id===side+':'+name),assignment=m[side==='orig'?'original':'mirror'];if(r.face!==(idx===0?assignment.senderLayer:assignment.recipientLayer))errors.push({t,code:'station_assignment',id:r.id,face:r.face});}stationMarks.push({t,station:s.station,visit:s.visit,faces:s.faces});}}
 // Measured full temporal frame stream; apply real structure/rig on sparse
 // 5Hz frames to avoid creating duplicate scene graphs or overwhelming CPU.
 if(i%6===0||i===Math.round(stopAt*30))C.apply(q);old=q;steps++;
 if(errors.length>30)break;
}
const status=C.state();console.log(JSON.stringify({steps,renderFrames,doorFrames,stageCounts,maxLocalStep,maxWorldStep,minSameFace:min,changes,stationMarks,status,errors:errors.slice(0,15),errorCount:errors.length,gameUnchanged:JSON.stringify(Q.game.currentState())===before}));
assert(!errors.length);assert(JSON.stringify(Q.game.currentState())===before);if(stopAt===1782)assert(status.aboard.length===6&&status.aboard.every(id=>id.startsWith('orig:')));C.dispose();process.exit(0);
}catch(e){console.error(e);process.exit(1)}},25);
