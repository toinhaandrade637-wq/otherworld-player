global.Option=class{};global.Path2D=class{constructor(){return noop}};
const fs=require('fs'),vm=require('vm');global.window=global;global.self=global;let no=()=>{},noop=new Proxy(no,{get:(o,k)=>k in o?o[k]:noop,apply:()=>noop});const el=()=>new Proxy({width:1120,height:640,style:{},classList:noop,children:[],clientWidth:1120,clientHeight:640,dataset:{},options:[],append(x){this.children.push(x)},appendChild(x){this.append(x);return x},getContext(){return new Proxy({measureText:()=>({width:130}),getImageData:(x,y,w,h)=>({data:new Uint8ClampedArray(w*h*4)}),createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),canvas:this},{get:(o,k)=>o[k]||noop})},value:'1',querySelector:()=>null,querySelectorAll:()=>[],textContent:''},{get:(o,k)=>k in o?o[k]:noop})
const elems={};global.document={body:el(),documentElement:el(),createElement:el,createElementNS:el,getElementById:id=>elems[id]??=el(),querySelector:()=>null,querySelectorAll:()=>[],addEventListener:no,removeEventListener:no};Object.assign(global,{Image:class{addEventListener(){}},location:{search:'?qa=1'},devicePixelRatio:1,innerWidth:1100,innerHeight:640,addEventListener:no,removeEventListener:no,matchMedia:()=>({matches:false,addEventListener:no}),requestAnimationFrame:no,ResizeObserver:class{observe(){}},cancelAnimationFrame:no})
let html=fs.readFileSync('index.html','utf8');for(let [,name] of html.matchAll(/<script src="src\/(.*?)">/g)){
name=name.split('?')[0];let code=fs.readFileSync('src/'+name,'utf8');
if(name==='main.js')code=code.replace('await presentInitialFrame();','window.Q={camKey:()=>camKey,crewWindow61,actorBlocking61,drawStage5RealPalm,stageBoard61,target,syncWorld,selectStation,game,whiteBoarding,ppl,darkboxes,shipObj,ship,castFactory,st,whiteObj,whiteBoat,setCamera,changeMode,refresh};window.ep07.ready=true;return;')
vm.runInThisContext(code,{filename:name})
if(name==='three.min.js'){THREE.WebGLRenderer=class{constructor(){return new Proxy({domElement:el(),getPixelRatio:()=>1,getSize:()=>({x:1100,y:640}),getContext:()=>({getExtension:()=>null}),shadowMap:{},capabilities:{getMaxAnisotropy:()=>4}},{get:(o,k)=>o[k]||noop})}};THREE.PMREMGenerator=class{fromEquirectangular(){return {texture:null}}dispose(){}}}
}

setTimeout(async()=>{
const T=THREE,V=(...v)=>new T.Vector3(...v),report=[];
for(let id of [3,4,5,6]){
 Q.selectStation(id,true);Q.game.seek((id-1)*180+12,{replay:true});Q.syncWorld(Q.game.currentState(),performance.now()/1000);let st=Q.st[id-1];
 for(let face of ['A','B']){
  let g=st[face].group,a=g.userData.anchors,route=a.walkWorkRoutes.find(q=>id===3?q.name==='fishing-home-1':id===4?q.name==='factory-control':id===5?q.name==='stone-home-1':q.name==='cargo-receipt-staff'),p=route.points.at(-1);
  const run=async(freeView,foot)=>{
   let eye=g.localToWorld(V(foot[0],foot[1]+1.66,foot[2])),target=g.localToWorld(V(p[0],p[1],p[2]));
   let ok=await ep07.islandWalk.enterAtCamera({kind:'island',station:id,face,cameraKey:'work',eye:eye.toArray(),target:target.toArray(),freeView});
   let state=ep07.islandWalk.getState(),z=state.position,err=z?Math.hypot(z[0]-p[0],z[1]-p[1],z[2]-p[2]):999;
   let out={id,face,freeView,requested:foot,ok,active:state.active,scoring:state.scoring,position:z,err,code:state.blocked};ep07.islandWalk.exit();return out;
  };
  const a1=await run(false,p),a2=await run(true,p),badRoof=await run(true,[p[0],p[1]+4,p[2]]);
  report.push(a1,a2,badRoof);console.log('ENTRY',JSON.stringify([a1,a2,badRoof]));
 }
}
const fails=report.filter(r=>!r.ok||!r.active||r.scoring||r.err>2.0);console.log('TOTAL',JSON.stringify({entries:report.length,failures:fails}));process.exit(fails.length?1:0)
},10)
