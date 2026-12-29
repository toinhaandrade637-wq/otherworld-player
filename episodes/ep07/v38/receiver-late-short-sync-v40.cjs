global.Option=class{};global.Path2D=class{constructor(){return noop}};
const fs=require('fs'),vm=require('vm');global.window=global;global.self=global;let no=()=>{},noop=new Proxy(no,{get:(o,k)=>k in o?o[k]:noop,apply:()=>noop});const el=()=>new Proxy({width:1120,height:640,style:{},classList:noop,children:[],clientWidth:1120,clientHeight:640,dataset:{},options:[],append(x){this.children.push(x)},appendChild(x){this.append(x);return x},getContext(){return new Proxy({measureText:()=>({width:130}),getImageData:(x,y,w,h)=>({data:new Uint8ClampedArray(w*h*4)}),createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),canvas:this},{get:(o,k)=>o[k]||noop})},value:'1',querySelector:()=>null,querySelectorAll:()=>[],textContent:''},{get:(o,k)=>k in o?o[k]:noop})
const elems={};global.document={body:el(),documentElement:el(),createElement:el,createElementNS:el,getElementById:id=>elems[id]??=el(),querySelector:()=>null,querySelectorAll:()=>[],addEventListener:no,removeEventListener:no};Object.assign(global,{Image:class{addEventListener(){}},location:{search:'?qa=1'},devicePixelRatio:1,innerWidth:1100,innerHeight:640,addEventListener:no,removeEventListener:no,matchMedia:()=>({matches:false,addEventListener:no}),requestAnimationFrame:no,ResizeObserver:class{observe(){}},cancelAnimationFrame:no})
let html=fs.readFileSync('index.html','utf8');for(let [,name] of html.matchAll(/<script src="src\/(.*?)">/g)){
name=name.split('?')[0];let code=fs.readFileSync('src/'+name,'utf8');
if(name==='main.js')code=code.replace('await presentInitialFrame();','window.Q={camKey:()=>camKey,crewWindow61,actorBlocking61,drawStage5RealPalm,stageBoard61,target,syncWorld,selectStation,game,whiteBoarding,ppl,darkboxes,shipObj,ship,recipientGrips41,castFactory,st,whiteObj,whiteBoat,setCamera,changeMode,refresh};window.ep07.ready=true;return;')
vm.runInThisContext(code,{filename:name})
if(name==='three.min.js'){THREE.WebGLRenderer=class{constructor(){return new Proxy({domElement:el(),getPixelRatio:()=>1,getSize:()=>({x:1100,y:640}),getContext:()=>({getExtension:()=>null}),shadowMap:{},capabilities:{getMaxAnisotropy:()=>4}},{get:(o,k)=>o[k]||noop})}};THREE.PMREMGenerator=class{fromEquirectangular(){return {texture:null}}dispose(){}}}
}

setTimeout(()=>{
 const T=THREE,I=require('./src/island_nav.js'),R=EP07ReceiverRouteV40,V=(...v)=>new T.Vector3(...v),ship=Q.ship,G=EP07Game;
 const report={frames:0,receivers:0,shipOnlyTriangles:0,shipOnlySupport:0,actualGateFullyRaisedFrames:0,lateGripFrames:0,maxRootError:0,maxHandError:0,maxFootSupportError:0,maxFrameStep:0,errors:[]};
 for(let [id,visit] of [[1,2],[5,1]]){
  let offset=(id-1)*180+(visit===2?1080:0),role=G.PAIRS[id-1][1],down=G.RULES.initialRoutes[id-1]==='down';
  Q.selectStation(id,true);Q.game.seek(offset+27.5,{replay:true});Q.syncWorld(Q.game.currentState(),performance.now()/1000);
  const short=ship.getObjectByName('V40 ship-owned receiver short toe platform');if(!short?.visible){report.errors.push({id,code:'actual_ship_toe_not_visible'});continue;}
  // Include only the ship-owned triangles. Long island bridge is deliberately
  // excluded; the receiver must now be safe on the departing ship itself.
  const navs={};for(let face of ['A','B']){let sg=face==='A'?1:-1,f=new T.Group();f.scale.y=sg;ship.add(f);f.updateWorldMatrix(true,true);
    navs[face]=I.create(T,f,{extraGroups:[ship],radius:.25,height:1.79,minHeight:0,step:.085,maxSlope:37,cellSize:.9,bounds:[-2,4,6.5,9]});report.shipOnlyTriangles+=navs[face].stats.triangles;ship.remove(f);}
  let st=Q.st[id-1],prior={};
  for(let i=0;i<=100;i++){
   // Cover late confirmation, 3.5s physical folded-bridge interval and
   // actual 28.85 return park, at native 30fps logical stepping.
   let u=25.90+i/30;Q.game.seek(offset+u,{replay:true});let s=Q.game.currentState();Q.syncWorld(s,performance.now()/1000);ship.updateWorldMatrix(true,true);report.frames++;
   for(let mirror of [false,true]){
    let lo=mirror!==down,face=lo?'B':'A',layer=lo?'lower':'upper',sg=lo?-1:1,h=lo?-2.45:1.25,a=Q.ppl.find(o=>o.name===(mirror?'mirror:':'orig:')+role),foot=ship.worldToLocal(a.getWorldPosition(V())),
     logical=mirror?'mirror':'original',circuit=Q.game.physicalWindowCircuit(logical,id,visit)==='mirror'?'Mirror':'Original',anchor=st.m.anchors[layer+circuit+'Grip'],
     gp=ship.worldToLocal(anchor.getWorldPosition(V())),stage=[1.96,h+sg*.008,8.05],grip=[gp.x,h+sg*.008,gp.z+.44],p=R.sample({station:id,face,visit,u,stage,grip,circuit,short:true});
    report.receivers++;let er=foot.distanceTo(V(...p.position));report.maxRootError=Math.max(report.maxRootError,er);if(er>.035)report.errors.push({id,u,face,code:'actual_root_mismatch',er,foot:foot.toArray(),expected:p.position});
    let q=navs[face].legal(foot.x,foot.y*sg,foot.z);if(!q.ok)report.errors.push({id,u,face,code:'ship_only_support_failed',foot:foot.toArray(),q});else{report.shipOnlySupport++;report.maxFootSupportError=Math.max(report.maxFootSupportError,Math.abs(q.position[1]*sg-foot.y));}
    if(prior[face])report.maxFrameStep=Math.max(report.maxFrameStep,foot.distanceTo(prior[face]));prior[face]=foot;
    const gate=short.getObjectByName('V40 ship receiver '+face).getObjectByName('V40 ship-owned outward toe safety gate');if(u>=29.10&&Math.abs(gate.position.y)<.001)report.actualGateFullyRaisedFrames++;
    if(u>29.10&&gate.position.y<-.001)report.errors.push({id,u,face,code:'gate_not_closed'});
    const ev=s.events?.find(e=>e.type==='submit'&&e.station===id&&e.route===(lo?'down':'up')&&(e.side||'original')===logical&&s.elapsed>=e.time&&s.elapsed<=Math.max(e.time+1.1,e.confirmAt||e.time));
    if(ev){report.lateGripFrames++;const physicalGrip=Q.recipientGrips41.get(layer,circuit.toLowerCase()),surface=EP07KeyContactV40.create(T,physicalGrip.knob).hand(Q.castFactory.native(a),'L');if(!surface.ok)report.errors.push({id,u,face,code:'native_grip_surface_not_contact',surface});let hErr=Q.castFactory.contactError(a,Q.recipientGrips41.get(layer,circuit.toLowerCase()).anchor.getWorldPosition(V()),'L');report.maxHandError=Math.max(report.maxHandError,hErr);if(p.walking||hErr>.035)report.errors.push({id,u,face,code:'premature_release',walking:p.walking,hErr});}
   }
  }
 }
 console.log(JSON.stringify({...report,errors:report.errors.slice(0,12),errorCount:report.errors.length}));process.exit(report.errors.length?1:0);
},10)
