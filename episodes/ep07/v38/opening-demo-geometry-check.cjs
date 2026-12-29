global.Option=class{};global.Path2D=class{constructor(){return noop}};
const fs=require('fs'),vm=require('vm');global.window=global;global.self=global;let no=()=>{},noop=new Proxy(no,{get:(o,k)=>k in o?o[k]:noop,apply:()=>noop});const el=()=>new Proxy({width:1120,height:640,style:{},classList:noop,children:[],clientWidth:1120,clientHeight:640,dataset:{},options:[],append(x){this.children.push(x)},appendChild(x){this.append(x);return x},getContext(){return new Proxy({measureText:()=>({width:130}),getImageData:(x,y,w,h)=>({data:new Uint8ClampedArray(w*h*4)}),createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),canvas:this},{get:(o,k)=>o[k]||noop})},value:'1',querySelector:()=>null,querySelectorAll:()=>[],textContent:''},{get:(o,k)=>k in o?o[k]:noop})
const elems={};global.document={body:el(),documentElement:el(),createElement:el,createElementNS:el,getElementById:id=>elems[id]??=el(),querySelector:()=>null,querySelectorAll:()=>[],addEventListener:no,removeEventListener:no};Object.assign(global,{Image:class{addEventListener(){}},location:{search:'?qa=1'},devicePixelRatio:1,innerWidth:1100,innerHeight:640,addEventListener:no,removeEventListener:no,matchMedia:()=>({matches:false,addEventListener:no}),requestAnimationFrame:no,ResizeObserver:class{observe(){}},cancelAnimationFrame:no})
let html=fs.readFileSync('index.html','utf8');for(let [,name] of html.matchAll(/<script src="src\/(.*?)">/g)){
name=name.split('?')[0];let code=fs.readFileSync('src/'+name,'utf8');
if(name==='main.js')code=code.replace('await presentInitialFrame();','window.Q={camKey:()=>camKey,crewWindow61,actorBlocking61,drawStage5RealPalm,stageBoard61,target,syncWorld,selectStation,game,whiteBoarding,ppl,darkboxes,shipObj,ship,castFactory,st,whiteObj,whiteBoat,setCamera,changeMode,refresh};window.ep07.ready=true;return;')
vm.runInThisContext(code,{filename:name})
if(name==='three.min.js'){THREE.WebGLRenderer=class{constructor(){return new Proxy({domElement:el(),getPixelRatio:()=>1,getSize:()=>({x:1100,y:640}),getContext:()=>({getExtension:()=>null}),shadowMap:{},capabilities:{getMaxAnisotropy:()=>4}},{get:(o,k)=>o[k]||noop})}};THREE.PMREMGenerator=class{fromEquirectangular(){return {texture:null}}dispose(){}}}
}

setTimeout(()=>{const T=THREE,assert=require('node:assert/strict'),I=EP07IslandNav,S=Q.ship;Q.st[0].m.passenger.update({authorized:false,docked:true,dockProgress:0});Q.crewWindow61({elapsed:-7,variant:'v3',solved:[]},true);Q.shipObj.animation.setPassengerGate(true);for(const d of Q.darkboxes)d.parts.cell.setCellEntry(1);S.updateWorldMatrix(true,true);
let result=[],fail=[];
for(const f of ['A','B']){const sign=f==='A'?1:-1,id=f==='A'?'mirror:':'orig:';let frame=new T.Group();frame.scale.y=sign;S.add(frame);frame.updateWorldMatrix(true,true);
for(const [role,type]of[['chen','sender'],['aye','receiver']]){let row=EP07ActorRouteData[type+'-'+f+'-'+EP07Game.PLAYERS.findIndex(p=>p.id===role)],nav=I.create(T,frame,{extraGroups:[S],radius:.25,height:Q.castFactory.profile(id+role).height,minHeight:0,step:.085,maxSlope:38,bounds:[-13,5,-1,9]});
 let n=0,err=0,issues=[];for(const p of row){let q=nav.legal(p[0],p[1]*sign,p[2]);n++;if(!q.ok)issues.push({p,q});else err=Math.max(err,Math.abs(sign*q.position[1]-p[1]));}
 result.push({id:id+role,type,n,err,triangles:nav.stats.triangles,issues:issues.slice(0,3)});fail.push(...issues);
}
S.remove(frame);
}
for(const d of Q.darkboxes)d.parts.cell.setCellEntry(0);S.updateWorldMatrix(true,true);
// Both senders are physically inside their own darkbox when actual lightlock
// leaves close. Test the endpoint capsules with both doors physically closed.
for(const f of ['A','B']){const sign=f==='A'?1:-1,role='chen',id=(f==='A'?'mirror:':'orig:')+role,p=EP07ActorRouteData['sender-'+f+'-'+EP07Game.PLAYERS.findIndex(p=>p.id===role)].at(-1),frame=new T.Group();frame.scale.y=sign;S.add(frame);frame.updateWorldMatrix(true,true);
let nav=I.create(T,frame,{extraGroups:[S],radius:.25,height:Q.castFactory.profile(id).height,minHeight:0,step:.085,maxSlope:38,bounds:[-4.1,-1.0,3.0,6.5]});const q=nav.legal(p[0],p[1]*sign,p[2]);result.push({id,closedCell:true,at:p,result:q});if(!q.ok)fail.push(q);S.remove(frame);}
console.log(JSON.stringify({result,failures:fail.length}));assert(fail.length===0);process.exit(0)},500);
