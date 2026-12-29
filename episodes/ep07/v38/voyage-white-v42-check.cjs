global.Option=class{};global.Path2D=class{constructor(){return noop}};
const fs=require('fs'),vm=require('vm');global.window=global;global.self=global;let no=()=>{},noop=new Proxy(no,{get:(o,k)=>k in o?o[k]:noop,apply:()=>noop});const el=()=>new Proxy({width:1120,height:640,style:{},classList:noop,children:[],clientWidth:1120,clientHeight:640,dataset:{},options:[],append(x){this.children.push(x)},appendChild(x){this.append(x);return x},getContext(){return new Proxy({measureText:()=>({width:130}),getImageData:(x,y,w,h)=>({data:new Uint8ClampedArray(w*h*4)}),createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),canvas:this},{get:(o,k)=>o[k]||noop})},value:'1',querySelector:()=>null,querySelectorAll:()=>[],textContent:''},{get:(o,k)=>k in o?o[k]:noop})
const elems={};global.document={body:el(),documentElement:el(),createElement:el,createElementNS:el,getElementById:id=>elems[id]??=el(),querySelector:()=>null,querySelectorAll:()=>[],addEventListener:no,removeEventListener:no};Object.assign(global,{Image:class{addEventListener(){}},location:{search:'?qa=1'},devicePixelRatio:1,innerWidth:1100,innerHeight:640,addEventListener:no,removeEventListener:no,matchMedia:()=>({matches:false,addEventListener:no}),requestAnimationFrame:no,ResizeObserver:class{observe(){}},cancelAnimationFrame:no})
let html=fs.readFileSync('index.html','utf8');for(let [,name] of html.matchAll(/<script src="src\/(.*?)">/g)){
name=name.split('?')[0];let code=fs.readFileSync('src/'+name,'utf8');
if(name==='main.js')code=code.replace('await presentInitialFrame();','window.Q={shipPos,crewWindow61,camKey:()=>camKey,crewWindow61,actorBlocking61,drawStage5RealPalm,stageBoard61,target,syncWorld,selectStation,game,whiteBoarding,ppl,darkboxes,shipObj,ship,castFactory,st,whiteObj,whiteBoat,setCamera,changeMode,refresh};window.ep07.ready=true;return;')
vm.runInThisContext(code,{filename:name})
if(name==='three.min.js'){THREE.WebGLRenderer=class{constructor(){return new Proxy({domElement:el(),getPixelRatio:()=>1,getSize:()=>({x:1100,y:640}),getContext:()=>({getExtension:()=>null}),shadowMap:{},capabilities:{getMaxAnisotropy:()=>4}},{get:(o,k)=>o[k]||noop})}};THREE.PMREMGenerator=class{fromEquirectangular(){return {texture:null}}dispose(){}}}
}



setTimeout(()=>{try{
 require('./src/voyage-white-route-data-v42.js');require('./src/voyage-white-v42.js');const T=THREE,V=(...p)=>new T.Vector3(...p),assert=require('node:assert/strict'),ship=Q.shipObj.group,w=Q.whiteObj.group;
 Q.selectStation(4,true);Q.game.seek(1684,{replay:true});Q.syncWorld(Q.game.currentState(),1684);Q.whiteBoarding.tick(1684,{solved:true,sourceSelected:true});ship.updateWorldMatrix(true,true);w.updateWorldMatrix(true,true);
 const initial=Q.ppl.map(r=>{const face=r.name.startsWith('orig:')?'upper':'lower',k=EP07Game.PLAYERS.findIndex(p=>p.id===r.name.split(':')[1]);return{id:r.name,face,local:Q.shipObj.anchors[face==='upper'?'candidateUpper':'candidateLower'][k].slice(),rigUUID:r.uuid};});
 const before=JSON.stringify(Q.game.currentState());let connected=true,opts={shipObj:Q.shipObj,whiteObj:Q.whiteObj,actors:Q.ppl,castFactory:Q.castFactory,connected:()=>connected&&Q.whiteBoarding.connected,startRows:initial,grips:()=>Q.whiteBoarding.grips};
 assert(!EP07VoyageWhiteV42.create(T,{...opts,startRows:initial.map((r,i)=>i?r:{...r,face:'lower'})}).ok);
 const c=EP07VoyageWhiteV42.create(T,opts);assert(c.ok,c.reason);c.start();
 const d=Q.whiteBoarding.inspect(),nav=EP07IslandNav.create(T,ship,{extraGroups:[w],bounds:[-15,8,d.dockZ-3,Q.shipObj.anchors.returnGate[2]+12],radius:.25,height:1.83,step:.085,maxSlope:38});
 let min=Infinity,maxStep=0,maxHorizontal=0,n=0,legal=0,bad=[],old=null,passes=[],frameChanges={},braceFrames=0,braceChecks=[];
 for(let t=0;t<=c.duration+.02;t+=1/60){const q=c.sample(t);if(!q.ok)throw Error(q.blocked);
  for(let i=0;i<q.rows.length;i++){const a=q.rows[i],p=ship.worldToLocal(a.foot.clone());if(a.kind==='walk'){const r=nav.legal(p.x,p.y,p.z);legal++;if(!r.ok)bad.push({type:'foot',t,id:a.id,reason:r.code,p:p.toArray()});}
   if(old){const b=old.rows.find(r=>r.id===a.id),step=a.foot.distanceTo(b.foot);maxStep=Math.max(step,maxStep);maxHorizontal=Math.max(maxHorizontal,Math.hypot(a.foot.x-b.foot.x,a.foot.z-b.foot.z));if(a.frame!==b.frame){frameChanges[a.id]=(frameChanges[a.id]||0)+1;const u=w.worldToLocal(b.foot.clone()),v=w.worldToLocal(a.foot.clone());passes.push({id:a.id,t,from:b.frame,to:a.frame,prev:u.toArray(),next:v.toArray()});}}
   for(let j=i+1;j<q.rows.length;j++){const b=q.rows[j];if(a.face!==b.face||Math.abs(a.foot.y-b.foot.y)>.35)continue;const ds=Math.hypot(a.foot.x-b.foot.x,a.foot.z-b.foot.z);min=Math.min(min,ds);if(ds<.50)bad.push({type:'crowd',t,a:a.id,b:b.id,ds});}
  }
 const held=q.rows.filter(r=>r.brace&&r.braceProgress>=.999);if(held.length===2){braceFrames++;if(n%12===0){c.apply(q);for(const r of held){const blue=r.brace==='blue',bar=Q.whiteBoarding.grips[blue?1:0].getObjectByName('real_grasp_steel_bar'),rig=Q.ppl.find(o=>o.name===r.id),m=EP07KeyContactV40.create(T,bar).hand(Q.castFactory.native(rig),blue?'L':'R');braceChecks.push({t,id:r.id,ok:m.ok,metrics:m});if(!m.ok)bad.push({type:'brace_real_skin',t,id:r.id,m});}}}n++;old=q;
 }
 connected=false;assert.equal(c.sample(1).ok,false,'disconnect must stop');connected=true;const end=c.sample(c.deadline);
 console.log(JSON.stringify({duration:c.duration,finishBy:1684+c.duration,frames:n,legal,maxStep,maxHorizontal,braceFrames,braceChecks,minSameFace:min,passes,aboard:end.aboard,bad:bad.slice(0,15),errorCount:bad.length,formalMutation:JSON.stringify(Q.game.currentState())!==before,frameChanges,sameRigs:c.state().sameRigs}));
 assert(!bad.length);assert(maxStep<.065&&maxHorizontal<.028&&braceFrames>=60&&braceChecks.length>0);assert(end.aboard.length===6&&end.aboard.every(id=>id.startsWith('orig:')));assert(Object.keys(frameChanges).length===6&&Object.values(frameChanges).every(v=>v===1));assert(JSON.stringify(Q.game.currentState())===before);c.dispose();process.exit(0);
}catch(e){console.error(e);process.exit(1)}},25);
