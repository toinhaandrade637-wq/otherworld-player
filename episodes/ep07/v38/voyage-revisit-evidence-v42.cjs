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

const out=[];let uuids=new Set();
for(const [a,b,label] of [[390,540,'S3 -> S4 first visit, Chen to lower'],[930,1080,'S6 -> S1 revisit, Chen to upper']]){let prior=null,planes=[];
 for(let i=0;i<=4500;i++){const t=a+i/30,q=C.sample(t);if(!q?.ok)throw Error(q.blocked);const r=q.rows.find(x=>x.id==='orig:chen'),m=q.rows.find(x=>x.id==='mirror:chen');uuids.add(r.rigUUID);
  if(!prior)out.push({label,start:t,orig:{face:r.face,local:r.local},mirror:{face:m.face,local:m.local},ship:q.mother});
  else if(r.local[1]*prior.r.local[1]<0){planes.push({at:t,from:prior.r.local,to:r.local,face:r.face,mother:q.mother,rigUUID:r.rigUUID,stage:q.stage});}
  prior={r,m};
  if(i===4500)out.push({label,end:t,orig:{face:r.face,local:r.local},mirror:{face:m.face,local:m.local},planes});
 }
}
const q=C.sample(1626),orig=q.rows.find(r=>r.id==='orig:chen'),mir=q.rows.find(r=>r.id==='mirror:chen');uuids.add(orig.rigUUID);out.push({label:'S4 revisit real upper receiving position',at:1626,orig:{face:orig.face,local:orig.local,rigUUID:orig.rigUUID},mirror:{face:mir.face,local:mir.local},station:q.station,visit:q.visit});
console.log(JSON.stringify({sameRigUUIDs:uuids.size,events:out,scoring:false,gameUnchanged:JSON.stringify(Q.game.currentState())===before}));assert(uuids.size===1&&orig.face==='upper'&&mir.face==='lower');assert(JSON.stringify(Q.game.currentState())===before);C.dispose();process.exit(0);
}catch(e){console.error(e);process.exit(1)}},25);
