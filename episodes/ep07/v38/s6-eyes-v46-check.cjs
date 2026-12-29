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
 const T=THREE,V=(...a)=>new T.Vector3(...a),results=[];Q.selectStation(6);
 function ray(a,b,roots){const d=b.clone().sub(a),r=new T.Raycaster(a,d.normalize(),.002,a.distanceTo(b)-.003),box=new T.Box3().setFromPoints([a,b]),list=[];
  for(let g of roots)g.traverseVisible(o=>{if(o.isMesh&&o.geometry&&!o.material?.transparent){if(!o.geometry.boundingBox)o.geometry.computeBoundingBox();let b=o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld);if(box.intersectsBox(b)&&r.ray.intersectsBox(b))list.push(o);}});
  const h=r.intersectObjects(list,false)[0];return h?{name:h.object.name,parent:h.object.parent?.name,distance:h.distance}:null;
 }
 for(let at of [907.60,908.50,908.90,909,912]){
  Q.game.seek(at,{replay:true});let s=Q.game.currentState();Q.syncWorld(s,at);
  const st=Q.st[5],A=st.m.anchors,chart=A.v61Chart,beam=st.m.group.getObjectByName('v61_last_load_bearing_crossbeam'),roots=[st.m.group,Q.ship];
  const upper=Q.ppl.find(o=>o.name==='mirror:lin'),native=Q.castFactory.native(upper),eye=native.head.localToWorld(V(.032,.105,.093)),p=chart.page.getWorldPosition(V()).add(V(0,.002,0)),dir=V(0,0,1).transformDirection(native.head.matrixWorld);
  const ji=Q.ppl.find(o=>o.name==='orig:ji'),jeye=Q.castFactory.native(ji).head.localToWorld(V(.032,.105,.093)),lower=Q.ppl.find(o=>o.name==='orig:lin'),leye=Q.castFactory.native(lower).head.localToWorld(V(.032,.105,.093));
  results.push({at,chartEye:Q.ship.worldToLocal(eye.clone()).toArray(),gazeAngle:Math.acos(T.MathUtils.clamp(dir.dot(p.clone().sub(eye).normalize()),-1,1))*180/Math.PI,chartRayBlock:ray(eye,p,roots),chartContact:ep07.chartContactV46,
    flagLift:A.v61FlagEvidence.lift,privateJiRayBlock:ray(jeye,beam.getWorldPosition(V()),roots),lowerLinRayBlock:ray(leye,beam.getWorldPosition(V()),roots),events:s.events?.filter(e=>e.station===6&&e.time<=at&&e.time>=906).map(e=>({type:e.type,time:e.time,side:e.side||'original'}))});
 }
 if(process.env.EP07_QA_OUT){fs.mkdirSync(process.env.EP07_QA_OUT,{recursive:true});fs.writeFileSync(require('path').join(process.env.EP07_QA_OUT,'s6-eyes.json'),JSON.stringify(results,null,2));}console.log(JSON.stringify(results,null,2));const assert=require('assert');assert(results.every(q=>q.chartRayBlock===null));assert(results.slice(0,2).every(q=>q.chartContact?.length===2&&q.chartContact.every(c=>c.error<=.003)));assert(results[2].flagLift===1);assert(results[3].events.some(e=>e.type==='script_note'&&e.time===909));assert(results[4].events.some(e=>e.type==='select'&&e.time===912));process.exit(0);
},100);
