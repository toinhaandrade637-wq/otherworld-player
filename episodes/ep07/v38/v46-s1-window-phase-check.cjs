global.Option=class{};global.Path2D=class{constructor(){return noop}};
const fs=require('fs'),vm=require('vm');global.window=global;global.self=global;let no=()=>{},noop=new Proxy(no,{get:(o,k)=>k in o?o[k]:noop,apply:()=>noop});const el=()=>new Proxy({width:1120,height:640,style:{},classList:noop,children:[],clientWidth:1120,clientHeight:640,dataset:{},options:[],append(x){this.children.push(x)},appendChild(x){this.append(x);return x},getContext(){return new Proxy({measureText:()=>({width:130}),getImageData:(x,y,w,h)=>({data:new Uint8ClampedArray(w*h*4)}),createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),canvas:this},{get:(o,k)=>o[k]||noop})},value:'1',querySelector:()=>null,querySelectorAll:()=>[],textContent:''},{get:(o,k)=>k in o?o[k]:noop})
const elems={};global.document={body:el(),documentElement:el(),createElement:el,createElementNS:el,getElementById:id=>elems[id]??=el(),querySelector:()=>null,querySelectorAll:()=>[],addEventListener:no,removeEventListener:no};Object.assign(global,{Image:class{addEventListener(){}},location:{search:'?qa=1'},devicePixelRatio:1,innerWidth:1100,innerHeight:640,addEventListener:no,removeEventListener:no,matchMedia:()=>({matches:false,addEventListener:no}),requestAnimationFrame:no,ResizeObserver:class{observe(){}},cancelAnimationFrame:no})
let html=fs.readFileSync('index.html','utf8');for(let [,name] of html.matchAll(/<script src="src\/(.*?)">/g)){
name=name.split('?')[0];let code=fs.readFileSync('src/'+name,'utf8');
if(name==='main.js')code=code.replace('await presentInitialFrame();','window.Q={tick38,paint(){applyMirrorFrame(performance.now());syncWorld(state,state.elapsed);applyOpeningGateActors();pose38();cam.updateMatrixWorld(true)},rows:()=>openingGatePose?.rows.length,camKey:()=>camKey,crewWindow61,actorBlocking61,shipReceiverTongue:()=>shipReceiverTongue61,drawStage5RealPalm,stageBoard61,target,syncWorld,selectStation,game,whiteBoarding,ppl,darkboxes,shipObj,ship,castFactory,st,whiteObj,whiteBoat,setCamera,changeMode,refresh};window.ep07.ready=true;return;')
vm.runInThisContext(code,{filename:name})
if(name==='three.min.js'){THREE.WebGLRenderer=class{constructor(){return new Proxy({domElement:el(),getPixelRatio:()=>1,getSize:()=>({x:1100,y:640}),getContext:()=>({getExtension:()=>null}),shadowMap:{},capabilities:{getMaxAnisotropy:()=>4}},{get:(o,k)=>o[k]||noop})}};THREE.PMREMGenerator=class{fromEquirectangular(){return {texture:null}}dispose(){}}}
}

setTimeout(()=>{try {
const T=THREE,P=ep07.track38;
let tests=[];
for(const v of [1,2]){
  const p=P.list().find(x=>x.station===1&&x.visit===v&&x.shot==='receive');
  if(!P.start(p.id))throw Error('failed start '+v);
  const c=EP07S1SoundContactV46.create(T,{toe:Q.shipReceiverTongue(),station:Q.st[0].m,ship:Q.ship,cast:Q.castFactory,actors:Q.ppl});
  const t0=v===1?0:1080;
  for(const start of [4.1,10.3]){
   const dt=.05;
   for(const phase of [0,.25,.5,.75]){
    c.reset();let hits=[],actual=0; const count=Math.ceil((start===4.1?2.55:1.2)/dt);
    for(let k=0;k<=count;k++){
     const u=start+(k+phase)*dt;
     P.seek(Math.max(0,t0+u-p.at));Q.paint();
     const s=c.sample(u);actual+=s.actual.length;hits.push(...s.hits);
    }
    tests.push({visit:v,start,dt,phase,actual,hits:hits.map(a=>[a.t,a.who,a.face,a.side,a.joined])});
   }
  }
}
console.log(JSON.stringify(tests));process.exit(0);
}catch(e){console.error(e);process.exit(1)}},250)
