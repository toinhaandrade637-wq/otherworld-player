global.Option=class{};global.Path2D=class{constructor(){return noop}};
const fs=require('fs'),vm=require('vm');global.window=global;global.self=global;let no=()=>{},noop=new Proxy(no,{get:(o,k)=>k in o?o[k]:noop,apply:()=>noop});const el=()=>new Proxy({width:1120,height:640,style:{},classList:noop,children:[],clientWidth:1120,clientHeight:640,dataset:{},options:[],append(x){this.children.push(x)},appendChild(x){this.append(x);return x},getContext(){return new Proxy({measureText:()=>({width:130}),getImageData:(x,y,w,h)=>({data:new Uint8ClampedArray(w*h*4)}),createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),canvas:this},{get:(o,k)=>o[k]||noop})},value:'1',querySelector:()=>null,querySelectorAll:()=>[],textContent:''},{get:(o,k)=>k in o?o[k]:noop})
const elems={};global.document={body:el(),documentElement:el(),createElement:el,createElementNS:el,getElementById:id=>elems[id]??=el(),querySelector:()=>null,querySelectorAll:()=>[],addEventListener:no,removeEventListener:no};Object.assign(global,{Image:class{addEventListener(){}},location:{search:'?qa=1'},devicePixelRatio:1,innerWidth:1100,innerHeight:640,addEventListener:no,removeEventListener:no,matchMedia:()=>({matches:false,addEventListener:no}),requestAnimationFrame:no,ResizeObserver:class{observe(){}},cancelAnimationFrame:no})
let html=fs.readFileSync('index.html','utf8');for(let [,name] of html.matchAll(/<script src="src\/(.*?)">/g)){
name=name.split('?')[0];let code=fs.readFileSync('src/'+name,'utf8');
if(name==='main.js')code=code.replace('await presentInitialFrame();','window.Q={camKey:()=>camKey,crewWindow61,actorBlocking61,drawStage5RealPalm,stageBoard61,receiverTongue:()=>shipReceiverTongue61,target,syncWorld,selectStation,game,whiteBoarding,ppl,darkboxes,shipObj,ship,castFactory,st,whiteObj,whiteBoat,setCamera,changeMode,refresh};window.ep07.ready=true;return;')
vm.runInThisContext(code,{filename:name})
if(name==='three.min.js'){THREE.WebGLRenderer=class{constructor(){return new Proxy({domElement:el(),getPixelRatio:()=>1,getSize:()=>({x:1100,y:640}),getContext:()=>({getExtension:()=>null}),shadowMap:{},capabilities:{getMaxAnisotropy:()=>4}},{get:(o,k)=>o[k]||noop})}};THREE.PMREMGenerator=class{fromEquirectangular(){return {texture:null}}dispose(){}}}
}


setTimeout(()=>{
 const T=THREE,V=(...a)=>new T.Vector3(...a);Q.selectStation(6);Q.game.seek(911,{replay:true});Q.syncWorld(Q.game.currentState(),911);
 const st=Q.st[5],m=st.m,A=m.anchors,F=A.v61FlagEvidence,cloth=F.cloth,beam=m.group.getObjectByName('v61_last_load_bearing_crossbeam');
 const data=F.dimensions,P=cloth.geometry.attributes.position;
 let previous=null,maxStep=0,maxError=0,maxPin=0,finite=true;
 const frameRows=[],origin=F.railPieces[2].localToWorld(V(1.5,-.32,beam.position.z+3.2));
 function rays(){
   const points=[];
   for(let i=0;i<=12;i++){const x=-.335+.67*i/12,point=beam.localToWorld(V(x,-.043,0));points.push(point);}
   const meshes=[];for(let g of [m.group,Q.ship])g.traverseVisible(o=>{if(o.isMesh&&o.geometry&&!o.material.transparent){if(!o.geometry.boundingBox)o.geometry.computeBoundingBox();meshes.push(o);}});
   return points.map(p=>{const d=p.clone().sub(origin),r=new T.Raycaster(origin,d.normalize(),.001,origin.distanceTo(p)+.03);
    const box=new T.Box3().setFromPoints([origin,p]);const maybe=meshes.filter(o=>{let b=o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld);return box.intersectsBox(b)&&r.ray.intersectsBox(b);});
    const first=r.intersectObjects(maybe,false)[0];return first?.object===cloth?'wet-flag':first?.object===beam?'beam':first?first.object.name||first.object.parent?.name||'opaque':null;
   });
 }
 for(let i=0;i<=132;i++){
  const t=904.6+i/30;m.update({variant:'v3',station:6,docked:true,dockProgress:1,elapsed:t},t);
  const cur=[];for(let j=0;j<=data.K;j++)for(let k=0;k<=data.N;k++){
    const idx=j*(data.N+1)+k,v=V().fromBufferAttribute(P,idx);cur.push(v);
    if(!Number.isFinite(v.x+v.y+v.z))finite=false;
    if(j)maxError=Math.max(maxError,Math.abs(v.distanceTo(cur[idx-data.N-1])-data.L/data.K));
    else maxPin=Math.max(maxPin,v.distanceTo(V(data.flX,data.flY,data.flZ+data.W*k/data.N)));
    if(previous)maxStep=Math.max(maxStep,v.distanceTo(previous[idx]));
  }
  previous=cur;
  if(i%15===0||i===132)frameRows.push({t,lift:F.lift,rays:rays()});
 }
 const q={beforeDeadlineAll:frameRows.at(-1).rays.filter(x=>x==='beam').length,gain:frameRows[0].rays.filter((x,i)=>x==='wet-flag'&&frameRows.at(-1).rays[i]==='beam').length,frames:133,finite,maxStep,maxError,maxPin,frameRows,formalCertified:false,definition:'physical external director camera; not private sender eye'};
 if(process.env.EP07_QA_OUT){fs.mkdirSync(process.env.EP07_QA_OUT,{recursive:true});fs.writeFileSync(require('path').join(process.env.EP07_QA_OUT,'flag-check-roller.json'),JSON.stringify(q,null,2));}console.log(JSON.stringify(q,null,2));const assert=require('assert');assert(q.finite);assert(q.maxPin<1e-5&&q.maxError<1e-5);assert(q.maxStep<.08);assert(q.gain>=8&&q.beforeDeadlineAll>=11);process.exit(0);
},100);
