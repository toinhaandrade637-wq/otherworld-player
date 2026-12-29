global.Option=class{};global.Path2D=class{constructor(){return noop}};
const fs=require('fs'),vm=require('vm');global.window=global;global.self=global;let no=()=>{},noop=new Proxy(no,{get:(o,k)=>k in o?o[k]:noop,apply:()=>noop});const el=()=>new Proxy({width:1120,height:640,style:{},classList:noop,children:[],clientWidth:1120,clientHeight:640,dataset:{},options:[],append(x){this.children.push(x)},appendChild(x){this.append(x);return x},getContext(){return new Proxy({measureText:()=>({width:130}),getImageData:(x,y,w,h)=>({data:new Uint8ClampedArray(w*h*4)}),createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),canvas:this},{get:(o,k)=>o[k]||noop})},value:'1',querySelector:()=>null,querySelectorAll:()=>[],textContent:''},{get:(o,k)=>k in o?o[k]:noop})
const elems={};global.document={body:el(),documentElement:el(),createElement:el,createElementNS:el,getElementById:id=>elems[id]??=el(),querySelector:()=>null,querySelectorAll:()=>[],addEventListener:no,removeEventListener:no};Object.assign(global,{Image:class{addEventListener(){}},location:{search:'?qa=1'},devicePixelRatio:1,innerWidth:1100,innerHeight:640,addEventListener:no,removeEventListener:no,matchMedia:()=>({matches:false,addEventListener:no}),requestAnimationFrame:no,ResizeObserver:class{observe(){}},cancelAnimationFrame:no})
let html=fs.readFileSync('index.html','utf8');for(let [,name] of html.matchAll(/<script src="src\/(.*?)">/g)){
name=name.split('?')[0];let code=fs.readFileSync('src/'+name,'utf8');
if(name==='main.js')code=code.replace('await presentInitialFrame();','window.Q={camKey:()=>camKey,crewWindow61,actorBlocking61,drawStage5RealPalm,stageBoard61,target,syncWorld,selectStation,game,whiteBoarding,ppl,darkboxes,shipObj,ship,castFactory,st,whiteObj,whiteBoat,setCamera,changeMode,refresh};window.ep07.ready=true;return;')
vm.runInThisContext(code,{filename:name})
if(name==='three.min.js'){THREE.WebGLRenderer=class{constructor(){return new Proxy({domElement:el(),getPixelRatio:()=>1,getSize:()=>({x:1100,y:640}),getContext:()=>({getExtension:()=>null}),shadowMap:{},capabilities:{getMaxAnisotropy:()=>4}},{get:(o,k)=>o[k]||noop})}};THREE.PMREMGenerator=class{fromEquirectangular(){return {texture:null}}dispose(){}}}
}

setTimeout(()=>{
const assert=require('node:assert/strict'),I=require('./src/island_nav.js'),R=EP07ActorRouteMotion,dat=EP07ActorRouteData;
const T=THREE;ep07.reviewScene(3,1);Q.crewWindow61({elapsed:175,variant:'v3',solved:[false,false,false,false,false,false]},true);
for(const box of Q.darkboxes)box.parts.cell.setCellEntry(1);
const ship=Q.ship,report={routes:0,samples:0,failures:[],maxSupportError:0,triangleCount:0};
for(let f of ['A','B']){
 let sign=f==='B'?-1:1,frame=new T.Group();frame.scale.y=sign;ship.add(frame);frame.updateWorldMatrix(true,true);
 const nav=I.create(T,frame,{extraGroups:[ship],radius:.25,height:1.79,minHeight:0,step:.085,maxSlope:38,cellSize:.9,bounds:[-13,5,-1,9]});report.triangleCount+=nav.stats.triangles;
 for(const [key,pts] of Object.entries(dat)){if(key.split('-')[1]!==f)continue;report.routes++;
 for(let p of pts){let q=nav.legal(p[0],p[1]*sign,p[2]);report.samples++;if(!q.ok){report.failures.push({key,p,q})}else report.maxSupportError=Math.max(report.maxSupportError,Math.abs(q.position[1]*sign-p[1]));}
 }
 ship.remove(frame);
}
console.log(JSON.stringify({...report,failures:report.failures.slice(0,12),failureCount:report.failures.length}));process.exit(report.failures.length?1:0)
},10)
