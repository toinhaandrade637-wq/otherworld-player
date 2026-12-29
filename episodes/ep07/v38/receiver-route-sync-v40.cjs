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
 const T=THREE,V=(...v)=>new T.Vector3(...v),ship=Q.ship,R=EP07ReceiverRouteV40,G=EP07Game,report={frames:0,receiverFrames:0,actualTongueFrames:0,actualGripFrames:0,maxRootError:0,maxHandError:0,maxStep:0,maxTongueAngle:0,contactDuringMotion:0,errors:[]};
 for(let [id,visit] of [[2,1],[3,1],[4,1],[4,2]]){
  const offset=(id-1)*180+(visit===2?1080:0),role=G.PAIRS[id-1][1],times=[];
  // Expected phase seam occupation and rule-event hold; use actual Q.syncWorld each sample.
  for(let [a,b] of [[4.25,id===2?7.1:6.45],[id===4&&visit===2?24.05:id===4?23.30:22.8,26.14]])for(let u=a;u<=b;u+=1/30)times.push(u);
  times.push(...(id===2||id===3?[13.4,14.1,15.2,19.9]:visit===2?[18.1,22,23.9,24.01]:[20.8,21.1,21.5,22]));
  if(id===2)times.push(7.1,8,10.5,12.5);
  times.sort((a,b)=>a-b);Q.selectStation(id,true);let last=new Map();
  for(let u of times){
   Q.game.seek(offset+u,{replay:true});let s=Q.game.currentState();
   Q.syncWorld(s,performance.now()/1000);ship.updateWorldMatrix(true,true);report.frames++;
   let st=Q.st[id-1],down=id===4&&visit===2?false:G.RULES.initialRoutes[id-1]==='down';
   for(let mirror of [false,true]){
    let lo=mirror!==down,face=lo?'B':'A',layer=lo?'lower':'upper',sg=lo?-1:1,h=lo?-2.45:1.25,
     a=Q.ppl.find(o=>o.name===(mirror?'mirror:':'orig:')+role),foot=ship.worldToLocal(a.getWorldPosition(V())),
     logical=id===4&&visit===1?(lo?'mirror':'original'):(mirror?'mirror':'original'),circuit=Q.game.physicalWindowCircuit(logical,id,visit)==='mirror'?'Mirror':'Original',anchor=st.m.anchors[layer+circuit+'Grip'],
     gp=ship.worldToLocal(anchor.getWorldPosition(V())),stage=[1.96,h+sg*.008,8.05],grip=[gp.x,h+sg*.008,gp.z+.44],
     w=id===2&&!lo&&visit===1?ship.worldToLocal((st.m.anchors.wetRailFar||st.m.anchors.wetRail).getWorldPosition(V())):null,wet=w?[w.x+.42,h+sg*.008,w.z+.16]:null;
    if(u>4.25&&u<26.14){
     const expected=R.sample({station:id,face,visit,u,stage,grip,wet,circuit,sidestep:id===4&&(visit===1?!lo:lo)});
     if(!expected?.ok){report.errors.push({id,visit,u,face,code:expected?.code});continue;}
     report.receiverFrames++;let err=foot.distanceTo(V(...expected.position));report.maxRootError=Math.max(report.maxRootError,err);
     if(err>.035)report.errors.push({id,visit,u,face,code:'actual_root_off_route',foot:foot.toArray(),expected:expected.position,err});
     if(foot.x>.90&&foot.x<1.37&&foot.z>7.24&&foot.z<8.35){
      let decks=ship.getObjectByName('V61 paired receiving balconies')?.children,deck=decks?.[lo?1:0],hinge=deck?.getObjectByName('receiver actual seam tongue hinge'),tread=hinge?.getObjectByName('receiver hinged seam tread');
      if(!hinge||!tread)report.errors.push({id,visit,u,face,code:'missing_actual_tongue'});else{
       report.actualTongueFrames++;report.maxTongueAngle=Math.max(report.maxTongueAngle,Math.abs(hinge.rotation.z));
       if(Math.abs(hinge.rotation.z)>.001)report.errors.push({id,visit,u,face,code:'tongue_not_horizontal'});
      }
     }
     const ev=s.events?.find(e=>e.type==='submit'&&e.station===id&&e.route===(lo?'down':'up')&&(e.side||'original')===logical&&s.elapsed>=e.time&&s.elapsed<=Math.max(e.time+1.1,e.confirmAt||e.time));
     if(ev){
      report.actualGripFrames++;const physicalGrip=Q.recipientGrips41.get(layer,circuit.toLowerCase()),surface=EP07KeyContactV40.create(T,physicalGrip.knob).hand(Q.castFactory.native(a),'L');if(!surface.ok)report.errors.push({id,visit,u,face,code:'native_grip_surface_not_contact',surface});const hErr=Q.castFactory.contactError(a,Q.recipientGrips41.get(layer,circuit.toLowerCase()).anchor.getWorldPosition(V()),'L');report.maxHandError=Math.max(report.maxHandError,hErr);
      if(expected.walking){report.contactDuringMotion++;report.errors.push({id,visit,u,face,code:'retreated_before_confirmed'});}
      if(hErr>.035)report.errors.push({id,visit,u,face,code:'grip_marker_not_contact',hErr});
     }
    }
    let prior=last.get(face);if(prior&&u-prior.u<.04)report.maxStep=Math.max(report.maxStep,foot.distanceTo(prior.p));last.set(face,{u,p:foot});
   }
  }
 }
 console.log(JSON.stringify({...report,errors:report.errors.slice(0,12),errorCount:report.errors.length}));process.exit(report.errors.length?1:0);
},10)
