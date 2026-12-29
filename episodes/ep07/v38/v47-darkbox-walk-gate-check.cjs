process.chdir(__dirname);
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
 const T=THREE,V=(...v)=>new T.Vector3(...v),report=[];
 const fire=(ob,type,args)=>{for(const f of ob.events?.[type]||[])f({type,preventDefault:no,stopImmediatePropagation:no,...args});};
 const w=ep07.islandWalk,canvas=Q.renderer.domElement;
 function orient(yaw){let state=w.getState(),frame=Q.shipObj[state.face==='B'?'lower':'upper'].layer,sign=frame.matrixWorld.determinant()<0?-1:1,d=Math.atan2(Math.sin(yaw-state.heading),Math.cos(yaw-state.heading));
  fire(canvas,'pointerdown',{pointerId:1,clientX:0,clientY:0});fire(canvas,'pointermove',{pointerId:1,clientX:-d/.0043/sign,clientY:0});fire(canvas,'pointerup',{pointerId:1,clientX:-d/.0043/sign,clientY:0});
 }
 function key(v){fire(document,v?'keydown':'keyup',{code:'KeyW',target:canvas});}
 for(const face of ['A','B']){
  const id=1;Q.selectStation(id,true);Q.game.seek(8,{replay:true});Q.syncWorld(Q.game.currentState(),0);Q.changeMode(face==='B'?'lower':'upper');Q.setCamera('corridor',true);Q.syncWorld(Q.game.currentState(),0);
  const ship=Q.ship,room=Q.darkboxes[face==='A'?0:1],g=room.group,sg=Q.shipObj[face==='A'?'upper':'lower'].layer,part=room.parts.cell;
  const start=g.localToWorld(V(.40,0,2.50)),eye=g.localToWorld(V(.40,1.66,2.50)),look=g.localToWorld(V(.40,1.66,.85));
  part.setCellEntry(1);
  const ok=await w.enterAtCamera({kind:'ship',station:1,face,cameraKey:'corridor',freeView:true,eye:eye.toArray(),target:look.toArray()});
  if(!ok){report.push({face,ok:false,code:'entry'});continue;}
  function foot(){return ship.localToWorld(V(...w.getState().position));}
  function local(){return g.worldToLocal(foot()).toArray();}
  const initial=local(),r={face,ok,initial,initialError:V(...initial).distanceTo(V(.40,0,2.50)),closed:[],open:[],side:[]};
  function toward(p,limit,ledger){const dest=g.localToWorld(V(...p));for(let i=0;i<limit;i++){const from=sg.worldToLocal(foot()),goal=sg.worldToLocal(dest.clone()),d=Math.hypot(goal.x-from.x,goal.z-from.z);if(d<.015)break;orient(Math.atan2(goal.x-from.x,goal.z-from.z));const before=foot();key(true);w.update(Math.min(.025,d/2.15));key(false);const after=foot();ledger.push({local:local(),step:before.distanceTo(after)});}}
  // Same operator, real closed opaque leaf. No score from this fixture.
  part.setCellEntry(0);toward([.40,0,1.28],70,r.closed);r.closedLast=local();
  part.setCellEntry(1);toward([.40,0,1.28],70,r.open);r.openLast=local();
  // Physical side wall, not the table. With open door still, attempt to walk
  // straight out through the opaque shoulder partition.
  toward([1.65,0,1.28],70,r.side);r.sideLast=local();
  r.game=Q.game.currentState().elapsed;r.pass=r.initialError<.08&&r.closedLast[2]>2.10&&Math.abs(r.openLast[2]-1.28)<.07&&r.sideLast[0]<1.04&&r.game===8;
  const summary={...r,closedCount:r.closed.length,openCount:r.open.length,sideCount:r.side.length};delete summary.closed;delete summary.open;delete summary.side;report.push(summary);console.log(JSON.stringify(summary));w.exit();
 }
 console.log('TOTAL',JSON.stringify(report));process.exit(report.every(r=>r.pass)?0:1);
}catch(e){console.error(e);process.exit(1)}},10);
