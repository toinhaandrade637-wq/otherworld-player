global.Option=class{};global.Path2D=class{constructor(){return noop}};
const fs=require('fs'),vm=require('vm');global.window=global;global.self=global;let no=()=>{},noop=new Proxy(no,{get:(o,k)=>k in o?o[k]:noop,apply:()=>noop});const el=()=>new Proxy({width:1120,height:640,style:{},classList:noop,children:[],clientWidth:1120,clientHeight:640,dataset:{},options:[],append(x){this.children.push(x)},appendChild(x){this.append(x);return x},getContext(){return new Proxy({measureText:()=>({width:130}),getImageData:(x,y,w,h)=>({data:new Uint8ClampedArray(w*h*4)}),createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),canvas:this},{get:(o,k)=>o[k]||noop})},value:'1',querySelector:()=>null,querySelectorAll:()=>[],textContent:''},{get:(o,k)=>k in o?o[k]:noop})
const elems={};global.document={body:el(),documentElement:el(),createElement:el,createElementNS:el,getElementById:id=>elems[id]??=el(),querySelector:()=>null,querySelectorAll:()=>[],addEventListener:no,removeEventListener:no};Object.assign(global,{Image:class{addEventListener(){}},location:{search:'?qa=1'},devicePixelRatio:1,innerWidth:1100,innerHeight:640,addEventListener:no,removeEventListener:no,matchMedia:()=>({matches:false,addEventListener:no}),requestAnimationFrame:no,ResizeObserver:class{observe(){}},cancelAnimationFrame:no})
let html=fs.readFileSync('index.html','utf8');for(let [,name] of html.matchAll(/<script src="src\/(.*?)">/g)){
name=name.split('?')[0];let code=fs.readFileSync('src/'+name,'utf8');
if(name==='main.js')code=code.replace('await presentInitialFrame();','window.Q={camKey:()=>camKey,crewWindow61,actorBlocking61,getReceiving:()=>receivingStage61,getShort:()=>shipReceiverTongue61,walker,drawStage5RealPalm,stageBoard61,target,syncWorld,selectStation,game,whiteBoarding,ppl,darkboxes,shipObj,ship,castFactory,st,whiteObj,whiteBoat,setCamera,changeMode,refresh};window.ep07.ready=true;return;')
vm.runInThisContext(code,{filename:name})
if(name==='three.min.js'){THREE.WebGLRenderer=class{constructor(){return new Proxy({domElement:el(),getPixelRatio:()=>1,getSize:()=>({x:1100,y:640}),getContext:()=>({getExtension:()=>null}),shadowMap:{},capabilities:{getMaxAnisotropy:()=>4}},{get:(o,k)=>o[k]||noop})}};THREE.PMREMGenerator=class{fromEquirectangular(){return {texture:null}}dispose(){}}}
}

setTimeout(()=>{
const W=EP07Walk,T=THREE,V=(...v)=>new T.Vector3(...v),report={routes:0,steps:0,failures:[],closedRefused:0,openSupport:0,bridgeSteps:0};
Q.selectStation(1,true);Q.game.seek(8,{replay:true});Q.syncWorld(Q.game.currentState(),0);
const stage=Q.getReceiving(),short=Q.getShort(),ship=Q.ship;
const nav=new W.NavWorld();nav.supportMargin=.25;W.bindGeometry(nav,{id:'ship',object:ship,provider:Q.shipObj});
const adapter=EP07ReceiverLiveNavV41.bind(T,nav,ship,stage,short);
function stepPath(a,pts,key){for(const dest of pts){let loops=0;while(loops++<1500){const world=ship.localToWorld(V(...dest)),p=nav.world(a),dx=world.x-p.x,dz=world.z-p.z,dist=Math.hypot(dx,dz);if(dist<.009)break;
if(!nav.move(a.id,dx/dist,dz/dist,Math.min(.025,dist/nav.speed))){report.failures.push({key,dest,p:ship.worldToLocal(V(p.x,p.y,p.z)).toArray(),hit:nav.obstructed(W.vec(p.x+dx/dist*.025,p.y,p.z+dz/dist*.025),a.layer)});return false;}report.steps++;
}if(loops>=1500){report.failures.push({key,dest,code:'stuck'});return false;}}
return true;}
for(let face of ['A','B']){const lower=face==='B',layer=lower?'lower':'upper',h=lower?-2.45:1.25,paths=Q.shipObj.anchors[lower?'candidatePathLower':'candidatePathUpper'];
Q.crewWindow61({elapsed:-7,variant:'v3',solved:[]},true);nav.refreshGeometry();
const point=ship.localToWorld(V(3.85,h,7.73));if(nav.support(W.vec(...point.toArray()),layer,'ship',.25))report.openSupport++;
for(let i=0;i<6;i++){
const pts=paths[i].slice(0,4).map(x=>x.slice()),a=nav.actor(face+i,'ship',layer,W.vec(...pts[0]));
const full=[...pts.slice(1),[3.77,h,2.25],[3.77,h,5.48],[3.85,h,6.53],[3.85,h,8.05],[1.96,h,8.05]];
if(stepPath(a,full,face+i)&&stepPath(a,full.slice(0,-1).reverse().concat([pts[0]]),face+i+'-back'))report.routes++;
nav.actors.delete(a.id);
}
Q.crewWindow61({elapsed:8,variant:'v3',solved:[]},true);nav.refreshGeometry();
if(!nav.support(W.vec(...point.toArray()),layer,'ship',.25))report.closedRefused++;
const a=nav.actor('bridge'+face,'ship',layer,W.vec(1.96,h,8.05));
if(stepPath(a,[[.45,h,8.05],[.45,h,7.94]],'bridge'+face))report.bridgeSteps++;
nav.actors.delete(a.id);
}
console.log(JSON.stringify({...report,failures:report.failures.slice(0,20),errorCount:report.failures.length}));process.exit(report.failures.length?1:0);
},10)
