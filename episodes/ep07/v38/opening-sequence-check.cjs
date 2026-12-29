global.Option=class{};global.Path2D=class{constructor(){return noop}};
const fs=require('fs'),vm=require('vm');global.window=global;global.self=global;let no=()=>{},noop=new Proxy(no,{get:(o,k)=>k in o?o[k]:noop,apply:()=>noop});const el=()=>new Proxy({width:1120,height:640,style:{},classList:noop,children:[],clientWidth:1120,clientHeight:640,dataset:{},options:[],append(x){this.children.push(x)},appendChild(x){this.append(x);return x},getContext(){return new Proxy({measureText:()=>({width:130}),getImageData:(x,y,w,h)=>({data:new Uint8ClampedArray(w*h*4)}),createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),canvas:this},{get:(o,k)=>o[k]||noop})},value:'1',querySelector:()=>null,querySelectorAll:()=>[],textContent:''},{get:(o,k)=>k in o?o[k]:noop})
const elems={};global.document={body:el(),documentElement:el(),createElement:el,createElementNS:el,getElementById:id=>elems[id]??=el(),querySelector:()=>null,querySelectorAll:()=>[],addEventListener:no,removeEventListener:no};Object.assign(global,{Image:class{addEventListener(){}},location:{search:'?qa=1'},devicePixelRatio:1,innerWidth:1100,innerHeight:640,addEventListener:no,removeEventListener:no,matchMedia:()=>({matches:false,addEventListener:no}),requestAnimationFrame:no,ResizeObserver:class{observe(){}},cancelAnimationFrame:no})
let html=fs.readFileSync('index.html','utf8');for(let [,name] of html.matchAll(/<script src="src\/(.*?)">/g)){
name=name.split('?')[0];let code=fs.readFileSync('src/'+name,'utf8');
if(name==='main.js')code=code.replace('await presentInitialFrame();','window.Q={camKey:()=>camKey,crewWindow61,actorBlocking61,drawStage5RealPalm,stageBoard61,target,syncWorld,selectStation,game,whiteBoarding,ppl,darkboxes,shipObj,ship,centralTransfer,castFactory,st,whiteObj,whiteBoat,setCamera,changeMode,refresh};window.ep07.ready=true;return;')
vm.runInThisContext(code,{filename:name})
if(name==='three.min.js'){THREE.WebGLRenderer=class{constructor(){return new Proxy({domElement:el(),getPixelRatio:()=>1,getSize:()=>({x:1100,y:640}),getContext:()=>({getExtension:()=>null}),shadowMap:{},capabilities:{getMaxAnisotropy:()=>4}},{get:(o,k)=>o[k]||noop})}};THREE.PMREMGenerator=class{fromEquirectangular(){return {texture:null}}dispose(){}}}
}

setTimeout(()=>{const assert=require('node:assert/strict'),T=THREE,c=EP07OpeningSequence.create(T,{station:Q.st[0],shipObj:Q.shipObj,actors:Q.ppl,castFactory:Q.castFactory,centralTransfer:Q.centralTransfer,setSampleHardware(on,u=-7,cell=1){Q.crewWindow61({elapsed:u,variant:'v3',solved:[]},on);for(const d of Q.darkboxes)d.parts.cell.setCellEntry(on?cell:1)}});
assert(c.ok,c.reason);c.start();console.log('cuts',c.cuts,'swapD',EP07ShipWaterSwap.duration(T,Q.shipObj));
const rows=c.rowIDs,dt=1/30;let old=null,boardMin=Infinity,swapMin=Infinity,demoMin=Infinity,readyMin=Infinity,maxContinuity=0,seam=[],stageChanged=[],prepStart=null,prepMax=0,boardCount=0,swapCount=0,prepCount=0,near=[],lastStage='',formalNever=true;
const gameBefore=JSON.stringify(Q.game.currentState());
for(let t=0;t<=c.duration+.04;t+=dt){
 const q=c.sample(Math.min(c.duration,t));if(!q)throw Error('sample absent');const stage=q.preflightStage;
 if(stage!==lastStage){stageChanged.push([+t.toFixed(3),stage]);lastStage=stage;seam.push({stage,at:t,count:q.count});}
 const map=new Map(q.rows.map(r=>[r.id,r]));
 if(q.count===12){
  let min=Infinity,pair=[];
  for(let i=0;i<q.rows.length;i++)for(let j=i+1;j<q.rows.length;j++){const a=q.rows[i],b=q.rows[j];if(a.face!==b.face||Math.abs(a.foot.y-b.foot.y)>.35)continue;
   const d=Math.hypot(a.foot.x-b.foot.x,a.foot.z-b.foot.z);if(d<min){min=d;pair=[a.id,b.id]}}
  if(stage==='board-blue'||stage==='deploy-boardwalk'){if(min<boardMin){boardMin=min;near.push({stage,t,min,pair})}boardCount++}
  if(stage==='walk-to-sample'||stage==='return-to-candidate'){if(min<demoMin){demoMin=min;near.push({stage,t,min,pair})}}
  if(stage==='walk-to-ready'){readyMin=Math.min(readyMin,min);}
  if(stage==='blue-watergate'){if(min<swapMin){swapMin=min;near.push({stage,t,min,pair})}swapCount++}
  if(stage.startsWith('prepare')||stage==='long-cue'){if(!prepStart)prepStart=Object.fromEntries(q.rows.map(a=>[a.id,a.foot.clone()]));for(const a of q.rows)prepMax=Math.max(prepMax,a.foot.distanceTo(prepStart[a.id]));prepCount++}
 }
 if(old){for(const a of q.rows){const b=old.get(a.id);if(b){let d=a.foot.distanceTo(b.foot);maxContinuity=Math.max(maxContinuity,d);if(d>.30)seam.push({stage,t,id:a.id,jump:d})}}}
 old=map;formalNever&&=q.physicalCertified===false&&q.clock===0;
 // Only actual cast transforms on a sparse subset; full temporal root/path checks
 // are independent. Sample controller is a unique real entity, never formal key.
 if(Math.round(t*30)%15===0)c.applyActors(q,true);
}
const st=c.state();console.log(JSON.stringify({boardMin,swapMin,demoMin,readyMin,maxContinuity,prepMax,boardCount,swapCount,prepCount,stageChanged,near:near.slice(-8),seam:seam.filter(a=>a.jump).slice(0,10),state:st,gameUnchanged:JSON.stringify(Q.game.currentState())===gameBefore,formalNever}));
assert(boardMin>.55,'boarding actor collision');assert(swapMin>.55,'swap actor collision');assert(demoMin>.55,'sample actor collision');assert(readyMin>.55,'final first-station placement collision');assert(maxContinuity<.15,'discontinuous actor root');assert(prepMax<1e-8,'prep movement');assert(st.sameRigs&&st.count===12&&formalNever,'identity/clock');assert(JSON.stringify(Q.game.currentState())===gameBefore,'game changed');c.finish();c.dispose();process.exit(0)},500);
