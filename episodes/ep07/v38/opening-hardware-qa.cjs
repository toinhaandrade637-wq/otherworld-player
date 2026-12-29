global.Option=class{};global.Path2D=class{constructor(){return noop}};
const fs=require('fs'),vm=require('vm');global.window=global;global.self=global;let no=()=>{},noop=new Proxy(no,{get:(o,k)=>k in o?o[k]:noop,apply:()=>noop});const el=()=>new Proxy({width:1120,height:640,style:{},classList:noop,children:[],clientWidth:1120,clientHeight:640,dataset:{},options:[],append(x){this.children.push(x)},appendChild(x){this.append(x);return x},getContext(){return new Proxy({measureText:()=>({width:130}),getImageData:(x,y,w,h)=>({data:new Uint8ClampedArray(w*h*4)}),createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),canvas:this},{get:(o,k)=>o[k]||noop})},value:'1',querySelector:()=>null,querySelectorAll:()=>[],textContent:''},{get:(o,k)=>k in o?o[k]:noop})
const elems={};global.document={body:el(),documentElement:el(),createElement:el,createElementNS:el,getElementById:id=>elems[id]??=el(),querySelector:()=>null,querySelectorAll:()=>[],addEventListener:no,removeEventListener:no};Object.assign(global,{Image:class{addEventListener(){}},location:{search:'?qa=1'},devicePixelRatio:1,innerWidth:1100,innerHeight:640,addEventListener:no,removeEventListener:no,matchMedia:()=>({matches:false,addEventListener:no}),requestAnimationFrame:no,ResizeObserver:class{observe(){}},cancelAnimationFrame:no})
let html=fs.readFileSync('index.html','utf8');for(let [,name] of html.matchAll(/<script src="src\/(.*?)">/g)){
name=name.split('?')[0];let code=fs.readFileSync('src/'+name,'utf8');
if(name==='main.js')code=code.replace('await presentInitialFrame();','window.Q={camKey:()=>camKey,crewWindow61,actorBlocking61,drawStage5RealPalm,stageBoard61,target,syncWorld,selectStation,game,whiteBoarding,ppl,darkboxes,shipObj,ship,centralTransfer,castFactory,st,whiteObj,whiteBoat,setCamera,changeMode,refresh};window.ep07.ready=true;return;')
vm.runInThisContext(code,{filename:name})
if(name==='three.min.js'){THREE.WebGLRenderer=class{constructor(){return new Proxy({domElement:el(),getPixelRatio:()=>1,getSize:()=>({x:1100,y:640}),getContext:()=>({getExtension:()=>null}),shadowMap:{},capabilities:{getMaxAnisotropy:()=>4}},{get:(o,k)=>o[k]||noop})}};THREE.PMREMGenerator=class{fromEquirectangular(){return {texture:null}}dispose(){}}}
}

setTimeout(()=>{const T=THREE,assert=require('node:assert/strict'),pass=Q.st[0].m.passenger;
let cells=Q.darkboxes.map(d=>d.parts.cell),open=[],closed=[];for(let d of cells){d.setCellEntry(1);open.push(d.entryLeaf.position.x);d.setCellEntry(0);closed.push(d.entryLeaf.position.x);d.setCellEntry(1);}
const c=EP07OpeningSequence.create(T,{station:Q.st[0],shipObj:Q.shipObj,actors:Q.ppl,castFactory:Q.castFactory,centralTransfer:Q.centralTransfer,setSampleHardware(on,u=-7,cell=1){Q.crewWindow61({elapsed:u,variant:'v3',solved:[]},on);for(const d of cells)d.setCellEntry(on?cell:1)}});c.start();
let boardSupport=0,wingSupport=0,cellPass=0,sampleSeal=0,bad=[],overlap=0,prior=0,movingHardwareActors=0;
for(let t=c.cuts.shoreEnd;t<c.duration+.001;t+=.0666){let q=c.sample(t);c.syncHardware(q);
 const wing=Q.ship.getObjectByName('V61 paired receiving balconies'),leaves=wing?.getObjectsByProperty('name','folding threshold')||[];
 const wingFull=wing?.visible&&leaves.length===2&&leaves.every(m=>Math.abs(m.parent.rotation.z)<1e-4);
 if(wing?.visible&&leaves.some(m=>Math.abs(m.parent.rotation.z-Math.PI/2)>.001)&&pass.progress>.001)overlap++;
 for(const r of q.rows){
  if(r.frame==='passenger-bridge'&&q.preflightStage==='board-blue'){boardSupport++;if(!pass.active()||!Q.shipObj.anchors.passengerGateOpen)bad.push({t,id:r.id,code:'boarding_without_actual_bridge'});}
  if(['walk-to-sample','return-to-candidate','walk-to-ready'].includes(q.preflightStage)&&r.id.endsWith(':aye')&&r.local[2]>6.75&&r.local[0]>2.86&&r.local[0]<4.7){wingSupport++;if(!wingFull||!Q.shipObj.anchors.passengerGateOpen)bad.push({t,id:r.id,code:'receiver_wing_missing'});}
  if(['walk-to-sample','return-to-candidate','walk-to-ready'].includes(q.preflightStage)&&r.id.endsWith(':chen')&&r.local[2]>3.69&&r.local[2]<4.26){cellPass++;let i=r.face==='upper'?0:1;if(Math.abs(cells[i].entryLeaf.position.x-open[i])>.002)bad.push({t,id:r.id,code:'cell_closed_on_sender'});}
 }
 if(['three-second-instruction','prepare-ten-seconds','long-cue'].includes(q.preflightStage)){sampleSeal++;if(cells.some((d,i)=>Math.abs(d.entryLeaf.position.x-closed[i])>.002))bad.push({t,code:'instruction_cell_open'});}
}
console.log(JSON.stringify({boardSupport,wingSupport,cellPass,sampleSeal,overlap,bad:bad.slice(0,8),failureCount:bad.length}));assert(!overlap&&!bad.length);c.dispose();process.exit(0)},500);
