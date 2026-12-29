global.Option=class{};global.Path2D=class{constructor(){return noop}};
const fs=require('fs'),vm=require('vm');global.window=global;global.self=global;let no=()=>{},noop=new Proxy(no,{get:(o,k)=>k in o?o[k]:noop,apply:()=>noop});const el=()=>new Proxy({width:1120,height:640,style:{},classList:noop,children:[],clientWidth:1120,clientHeight:640,dataset:{},options:[],append(x){this.children.push(x)},appendChild(x){this.append(x);return x},getContext(){return new Proxy({measureText:()=>({width:130}),getImageData:(x,y,w,h)=>({data:new Uint8ClampedArray(w*h*4)}),createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),canvas:this},{get:(o,k)=>o[k]||noop})},value:'1',querySelector:()=>null,querySelectorAll:()=>[],textContent:''},{get:(o,k)=>k in o?o[k]:noop})
const elems={};global.document={body:el(),documentElement:el(),createElement:el,createElementNS:el,getElementById:id=>elems[id]??=el(),querySelector:()=>null,querySelectorAll:()=>[],addEventListener:no,removeEventListener:no};Object.assign(global,{Image:class{addEventListener(){}},location:{search:'?qa=1'},devicePixelRatio:1,innerWidth:1100,innerHeight:640,addEventListener:no,removeEventListener:no,matchMedia:()=>({matches:false,addEventListener:no}),requestAnimationFrame:no,ResizeObserver:class{observe(){}},cancelAnimationFrame:no})
let html=fs.readFileSync('index.html','utf8');for(let [,name] of html.matchAll(/<script src="src\/(.*?)">/g)){
name=name.split('?')[0];let code=fs.readFileSync('src/'+name,'utf8');
if(name==='main.js')code=code.replace('await presentInitialFrame();','window.Q={camKey:()=>camKey,crewWindow61,actorBlocking61,applyChartPress46,receivingStage61:()=>receivingStage61,drawStage5RealPalm,stageBoard61,receiverTongue:()=>shipReceiverTongue61,target,syncWorld,selectStation,game,whiteBoarding,ppl,darkboxes,shipObj,ship,castFactory,st,whiteObj,whiteBoat,setCamera,changeMode,refresh};window.ep07.ready=true;return;')
vm.runInThisContext(code,{filename:name})
if(name==='three.min.js'){THREE.WebGLRenderer=class{constructor(){return new Proxy({domElement:el(),getPixelRatio:()=>1,getSize:()=>({x:1100,y:640}),getContext:()=>({getExtension:()=>null}),shadowMap:{},capabilities:{getMaxAnisotropy:()=>4}},{get:(o,k)=>o[k]||noop})}};THREE.PMREMGenerator=class{fromEquirectangular(){return {texture:null}}dispose(){}}}
}

setTimeout(()=>{try{
const T=THREE,V=(...x)=>new T.Vector3(...x),A=require('node:assert/strict'),P=ep07.track38,p=P.list().find(q=>q.station===6&&q.visit===1&&q.shot==='receive');
A(P.start(p.id));let data=[];let hit=new Set();
for(const u of [4.1,5,7.3,7.65,8,8.45,8.8,9.1,12,18.8,24.9]){
 P.seek(Math.max(0,900+u-p.at));Q.syncWorld(Q.game.currentState(),900+u);
 const actor=Q.ppl.find(a=>a.name==='mirror:lin'),o=Q.ppl.find(a=>a.name==='orig:lin'),proof=ep07.chartContactV46;
 if(proof)for(const h of proof)if(h.reach>.99&&!h.transition&&h.error<.008)hit.add(h.index);
 const x={u,state:Q.game.currentState().elapsed,original:Q.ship.worldToLocal(o.getWorldPosition(V())).toArray(),mirror:Q.ship.worldToLocal(actor.getWorldPosition(V())).toArray(),visible:actor.visible,chartFault:ep07.chartMotionFault??null,proof:proof?.map(h=>({index:h.index,reach:h.reach,transition:h.transition,error:h.error}))??null};
 data.push(x);console.log(JSON.stringify(x));
}
console.log('CONTACTS',Array.from(hit));A.equal(hit.size,4);process.exit(0);
}catch(e){console.error(e);process.exit(1)}},200)
