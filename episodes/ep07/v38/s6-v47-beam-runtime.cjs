global.Option=class{};global.Path2D=class{constructor(){return noop}};
const fs=require('fs'),vm=require('vm');global.window=global;global.self=global;let no=()=>{},noop=new Proxy(no,{get:(o,k)=>k in o?o[k]:noop,apply:()=>noop});const el=()=>new Proxy({width:1120,height:640,style:{},classList:noop,children:[],clientWidth:1120,clientHeight:640,dataset:{},options:[],append(x){this.children.push(x)},appendChild(x){this.append(x);return x},getContext(){return new Proxy({measureText:()=>({width:130}),getImageData:(x,y,w,h)=>({data:new Uint8ClampedArray(w*h*4)}),createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),canvas:this},{get:(o,k)=>o[k]||noop})},value:'1',querySelector:()=>null,querySelectorAll:()=>[],textContent:''},{get:(o,k)=>k in o?o[k]:noop})
const elems={};global.document={body:el(),documentElement:el(),createElement:el,createElementNS:el,getElementById:id=>elems[id]??=el(),querySelector:()=>null,querySelectorAll:()=>[],addEventListener:no,removeEventListener:no};Object.assign(global,{Image:class{addEventListener(){}},location:{search:'?qa=1'},devicePixelRatio:1,innerWidth:1100,innerHeight:640,addEventListener:no,removeEventListener:no,matchMedia:()=>({matches:false,addEventListener:no}),requestAnimationFrame:no,ResizeObserver:class{observe(){}},cancelAnimationFrame:no})
let html=fs.readFileSync('index.html','utf8');for(let [,name] of html.matchAll(/<script src="src\/(.*?)">/g)){
name=name.split('?')[0];let code=fs.readFileSync('src/'+name,'utf8');
if(name==='main.js')code=code.replace('await presentInitialFrame();','window.Q={camKey:()=>camKey,crewWindow61,actorBlocking61,poseS6BeamEye47,receivingStage61:()=>receivingStage61,drawStage5RealPalm,stageBoard61,receiverTongue:()=>shipReceiverTongue61,target,syncWorld,selectStation,game,whiteBoarding,ppl,darkboxes,shipObj,ship,castFactory,st,whiteObj,whiteBoat,setCamera,changeMode,refresh};window.ep07.ready=true;return;')
vm.runInThisContext(code,{filename:name})
if(name==='three.min.js'){THREE.WebGLRenderer=class{constructor(){return new Proxy({domElement:el(),getPixelRatio:()=>1,getSize:()=>({x:1100,y:640}),getContext:()=>({getExtension:()=>null}),shadowMap:{},capabilities:{getMaxAnisotropy:()=>4}},{get:(o,k)=>o[k]||noop})}};THREE.PMREMGenerator=class{fromEquirectangular(){return {texture:null}}dispose(){}}}
}






setTimeout(()=>{
 const assert=require('assert'),T=THREE,V=(...a)=>new T.Vector3(...a);Q.selectStation(6);Q.game.seek(908.7,{replay:true});Q.syncWorld(Q.game.currentState(),908.7);ep07.scene.updateMatrixWorld(true);
 const m=Q.st[5].m,bank=m.anchors.s6BeamInspection47,actor=Q.ppl.find(o=>o.name==='orig:lin'),rig=Q.castFactory.native(actor);
 const frame=new T.Group();frame.position.set(0,-2.45,0);frame.rotation.z=Math.PI;Q.ship.add(frame);frame.updateWorldMatrix(true,true);
 const nav=EP07IslandNav.create(T,frame,{extraGroups:[m.group,Q.ship,Q.receivingStage61().group],radius:.25,height:Q.castFactory.profile('lin').height,step:.085,bounds:[-2,4,6.5,11.4]});
 const failures=[],before=JSON.stringify(Q.game.currentState());let prev=null,maxJump=0,maxYaw=0,maxFoot=0;
 for(let i=0;i<=659;i++){let u=4.2+i/30,mark=Q.actorBlocking61({u,station:6,visit:1,sender:'ji',receiver:'lin',shortActive:false},5,'lin',false,Q.game.currentState(),Q.st[5]);
  let p=frame.worldToLocal(Q.ship.localToWorld(mark.foot.clone())),r=nav.legal(...p.toArray());if(!r.ok)failures.push({u,p:p.toArray(),r});else maxFoot=Math.max(maxFoot,Math.abs(r.position[1]-p.y));
  if(prev){maxJump=Math.max(maxJump,mark.foot.distanceTo(prev.foot));maxYaw=Math.max(maxYaw,Math.abs(Math.atan2(Math.sin(mark.yaw-prev.yaw),Math.cos(mark.yaw-prev.yaw))));}prev=mark;
 }
 const unchanged=before===JSON.stringify(Q.game.currentState());
 // Actual existing user route entry; seek into the actual pre-note eye stance.
 const p=ep07.track38.list().find(x=>x.shot==='beam-eye47');assert(p);assert(ep07.track38.start(p.id));if(ep07.track38.state().playing)ep07.track38.toggle();ep07.track38.seek(.3);Q.syncWorld(Q.game.currentState(),908.7);Q.poseS6BeamEye47();
 const eye=rig.head.localToWorld(V(.032,.105,.093)),rows=bank.facets.map((_,i)=>bank.trace(i,eye,ep07.scene,actor)),bad=bank.trace(0,eye.clone().add(Q.ship.localToWorld(V(.35,0,0)).sub(Q.ship.localToWorld(V(0,0,0)))),ep07.scene,actor),q={route:p.id,foot:Q.ship.worldToLocal(actor.position.clone()).toArray(),eye:Q.ship.worldToLocal(eye.clone()).toArray(),samples:660,nav:nav.stats,failures:failures.slice(0,10),failureCount:failures.length,maxJump,maxYaw,maxFoot,unchanged,rows,bad,track:ep07.track38.state(),fault:ep07.beamMotionFault47};
 if(process.env.EP07_QA_OUT){fs.mkdirSync(process.env.EP07_QA_OUT,{recursive:true});fs.writeFileSync(require('path').join(process.env.EP07_QA_OUT,'s6-beam-runtime-v47.json'),JSON.stringify(q,null,2));}console.log(JSON.stringify(q,null,2));assert(unchanged);assert.equal(failures.length,0);assert(rows.every(x=>x.clear));assert(!bad.clear);assert(!q.fault);process.exit(0);
},100);
