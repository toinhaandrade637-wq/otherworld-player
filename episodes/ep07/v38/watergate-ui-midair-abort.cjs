global.Option=class{};global.Path2D=class{constructor(){return noop}};
const fs=require('fs'),vm=require('vm');global.window=global;global.self=global;let no=()=>{},noop=new Proxy(no,{get:(o,k)=>k in o?o[k]:noop,apply:()=>noop});function addEvt(typ,fn){(this.events??={})[typ]??=[];this.events[typ].push(fn)}; const el=()=>new Proxy({events:{},addEventListener:addEvt,removeEventListener:no,width:1120,height:640,style:{},classList:noop,children:[],clientWidth:1120,clientHeight:640,dataset:{},options:[],append(x){this.children.push(x)},appendChild(x){this.append(x);return x},getContext(){return new Proxy({measureText:()=>({width:130}),getImageData:(x,y,w,h)=>({data:new Uint8ClampedArray(w*h*4)}),createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),canvas:this},{get:(o,k)=>o[k]||noop})},value:'1',querySelector:()=>null,querySelectorAll:()=>[],textContent:''},{get:(o,k)=>k in o?o[k]:noop})
const elems={};global.document={body:el(),documentElement:el(),createElement:el,createElementNS:el,getElementById:id=>elems[id]??=el(),querySelector:()=>null,querySelectorAll:()=>[],events:{},addEventListener:addEvt,removeEventListener:no};Object.assign(global,{Image:class{addEventListener(){}},location:{search:'?qa=1'},devicePixelRatio:1,innerWidth:1100,innerHeight:640,addEventListener:no,removeEventListener:no,matchMedia:()=>({matches:false,addEventListener:no}),requestAnimationFrame:no,ResizeObserver:class{observe(){}},cancelAnimationFrame:no})
let html=fs.readFileSync('index.html','utf8');for(let [,name] of html.matchAll(/<script src="src\/(.*?)">/g)){
name=name.split('?')[0];let code=fs.readFileSync('src/'+name,'utf8');
if(name==='main.js')code=code.replace('await presentInitialFrame();','window.Q={cam,renderer,getWalkSpec,walkSpawnIsland,enterScope,camKey:()=>camKey,crewWindow61,actorBlocking61,getReceiving:()=>receivingStage61,getShort:()=>shipReceiverTongue61,walker,drawStage5RealPalm,stageBoard61,target,syncWorld,selectStation,game,whiteBoarding,ppl,darkboxes,shipObj,ship,castFactory,st,whiteObj,whiteBoat,setCamera,changeMode,refresh};window.ep07.ready=true;return;')
if(name==='main.js')code=code.replace('window.ep07.islandWalk=EP07IslandWalkUI.mount({','window.ep07.islandWalk=QA_mount({');if(name==='main.js')global.QA_mount=api=>{global.QA_walkAPI=api;return EP07IslandWalkUI.mount(api)};
vm.runInThisContext(code,{filename:name})
if(name==='three.min.js'){THREE.WebGLRenderer=class{constructor(){return new Proxy({domElement:el(),getPixelRatio:()=>1,getSize:()=>({x:1100,y:640}),getContext:()=>({getExtension:()=>null}),shadowMap:{},capabilities:{getMaxAnisotropy:()=>4}},{get:(o,k)=>o[k]||noop})}};THREE.PMREMGenerator=class{fromEquirectangular(){return {texture:null}}dispose(){}}}
}


setTimeout(async()=>{try{
const T=THREE,A=require('node:assert/strict'),V=(...v)=>new T.Vector3(...v),w=ep07.islandWalk,canvas=Q.renderer.domElement;
const fire=(ob,type,args)=>{for(const f of ob.events?.[type]||[])f({type,preventDefault:no,stopImmediatePropagation:no,...args})};
function key(code,down=true){fire(document,down?'keydown':'keyup',{code,target:canvas});}
function sync(t){Q.syncWorld(Q.game.currentState(),t);}
Q.selectStation(1,true);Q.game.seek(8,{replay:true});sync(8);Q.changeMode('upper');Q.setCamera('passenger',true);sync(8);A(await ep07.openWalkAtCamera());key('KeyE');A(!w.watergateActive,'docked transition allowed');w.exit();
Q.game.seek(70,{replay:true});sync(70);Q.changeMode('upper');Q.setCamera('passenger',true);sync(70);A(await ep07.openWalkAtCamera());
const initial=JSON.stringify(Q.game.currentState());let a=w.getState();console.log('ENTRY',JSON.stringify(a));
key('KeyE');A(!w.watergateActive,'far away transition allowed');let d=Math.atan2(Math.sin(-a.heading),Math.cos(-a.heading));fire(canvas,'pointerdown',{pointerId:1,clientX:0,clientY:0});fire(canvas,'pointermove',{pointerId:1,clientX:-d/.0043,clientY:0});fire(canvas,'pointerup',{pointerId:1,clientX:-d/.0043,clientY:0});
key('KeyW');let steps=0;for(;steps<24&&w.getState().position[2]<6.08;steps++){w.update(.03);sync(70);}key('KeyW',false);
const start=w.getState(),worldStart=Q.cam.position.clone(),qStart=Q.cam.quaternion.clone();console.log('THRESHOLD',JSON.stringify(start));key('KeyE');A(w.watergateActive,'threshold E did not begin');
let maxStep=0,maxAngle=0,prev=worldStart,prevQ=qStart,frame=0,phases=[],badGate=[],cross=0,modeChanged=false,lastPhase=null;
while(w.watergateActive&&frame<310){w.update(.05);sync(70);const p=w.getState().watergate,now=Q.cam.position.clone(),q=Q.cam.quaternion.clone();maxStep=Math.max(maxStep,now.distanceTo(prev));maxAngle=Math.max(maxAngle,q.angleTo(prevQ));if(now.y*prev.y<0)cross++;prev=now;prevQ=q;
 if(p&&p.phase!==lastPhase){phases.push({phase:p.phase,t:p.t,gate:Q.shipObj.anchors.passengerGateOpen,eye:now.toArray()});lastPhase=p.phase;}
 if(p&&['approach','crossing','return'].includes(p.phase)&&!Q.shipObj.anchors.passengerGateOpen)badGate.push({p:p.phase,t:p.t});frame++;}
A(!w.watergateActive,'normal transition did not finish');const end=w.getState();console.log('END',JSON.stringify({end,frame,maxStep,maxAngle,cross,phases,badGate,t:Q.game.currentState().elapsed,unchanged:JSON.stringify(Q.game.currentState())===initial}));
A.equal(end.face,'B');A.equal(end.kind,'ship');A.equal(cross,1);A.equal(badGate.length,0);A(Math.hypot(end.position[0]-start.position[0],end.position[2]-start.position[2])<.026);A.equal(Q.shipObj.anchors.passengerGateOpen,false);A.equal(JSON.stringify(Q.game.currentState()),initial);
key('KeyE');A(w.watergateActive,'B->A did not begin');for(let i=0;i<130;i++){w.update(.05);sync(70);}const mid=w.getState().watergate;A(mid&&mid.phase==="crossing"&&mid.t>6);key('Escape');let f=0;while(w.watergateActive&&f<200){w.update(.05);sync(70);f++;}console.log('ABORT',JSON.stringify({mid,f,active:w.active,gate:Q.shipObj.anchors.passengerGateOpen,unchanged:JSON.stringify(Q.game.currentState())===initial}));A(!w.watergateActive&&!w.active);A.equal(Q.shipObj.anchors.passengerGateOpen,false);A.equal(JSON.stringify(Q.game.currentState()),initial);process.exit(0);
}catch(e){console.error(e);process.exit(1)}},150)
