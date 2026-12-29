global.Option=class{};global.Path2D=class{constructor(){return noop}};
const fs=require('fs'),vm=require('vm');global.window=global;global.self=global;let no=()=>{},noop=new Proxy(no,{get:(o,k)=>k in o?o[k]:noop,apply:()=>noop});function addEvt(typ,fn){(this.events??={})[typ]??=[];this.events[typ].push(fn)}; const el=()=>new Proxy({events:{},addEventListener:addEvt,removeEventListener:no,width:1120,height:640,style:{},classList:noop,children:[],clientWidth:1120,clientHeight:640,dataset:{},options:[],append(x){this.children.push(x)},appendChild(x){this.append(x);return x},getContext(){return new Proxy({measureText:()=>({width:130}),getImageData:(x,y,w,h)=>({data:new Uint8ClampedArray(w*h*4)}),createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),canvas:this},{get:(o,k)=>o[k]||noop})},value:'1',querySelector:()=>null,querySelectorAll:()=>[],textContent:''},{get:(o,k)=>k in o?o[k]:noop})
const elems={};global.document={body:el(),documentElement:el(),createElement:el,createElementNS:el,getElementById:id=>elems[id]??=el(),querySelector:()=>null,querySelectorAll:()=>[],events:{},addEventListener:addEvt,removeEventListener:no};Object.assign(global,{Image:class{addEventListener(){}},location:{search:'?qa=1'},devicePixelRatio:1,innerWidth:1100,innerHeight:640,addEventListener:no,removeEventListener:no,matchMedia:()=>({matches:false,addEventListener:no}),requestAnimationFrame:no,ResizeObserver:class{observe(){}},cancelAnimationFrame:no})
let html=fs.readFileSync('index.html','utf8');for(let [,name] of html.matchAll(/<script src="src\/(.*?)">/g)){
name=name.split('?')[0];let code=fs.readFileSync('src/'+name,'utf8');
if(name==='main.js')code=code.replace('await presentInitialFrame();','window.Q={cam,renderer,getWalkSpec,walkSpawnIsland,enterScope,camKey:()=>camKey,crewWindow61,actorBlocking61,getReceiving:()=>receivingStage61,getShort:()=>shipReceiverTongue61,walker,drawStage5RealPalm,stageBoard61,target,syncWorld,selectStation,game,whiteBoarding,ppl,darkboxes,shipObj,ship,castFactory,st,whiteObj,whiteBoat,setCamera,changeMode,refresh};window.ep07.ready=true;return;')
if(name==='main.js')code=code.replace('window.ep07.islandWalk=EP07IslandWalkUI.mount({','window.ep07.islandWalk=QA_mount({');if(name==='main.js')global.QA_mount=api=>{global.QA_walkAPI=api;return EP07IslandWalkUI.mount(api)};
vm.runInThisContext(code,{filename:name})
if(name==='three.min.js'){THREE.WebGLRenderer=class{constructor(){return new Proxy({domElement:el(),getPixelRatio:()=>1,getSize:()=>({x:1100,y:640}),getContext:()=>({getExtension:()=>null}),shadowMap:{},capabilities:{getMaxAnisotropy:()=>4}},{get:(o,k)=>o[k]||noop})}};THREE.PMREMGenerator=class{fromEquirectangular(){return {texture:null}}dispose(){}}}
}



setTimeout(async()=>{try{
 const T=THREE,V=(...v)=>new T.Vector3(...v),report=[];
 const stationList=(process.argv.find(x=>x.startsWith('--stations='))?.slice(11)||'1,2,3,4,5,6').split(',').map(Number),faces=(process.argv.find(x=>x.startsWith('--faces='))?.slice(8)||'A,B').split(',');
 const event=(type,args)=>({type,preventDefault:no,stopImmediatePropagation:no,...args});
 const fire=(ob,type,args)=>{for(const f of ob.events?.[type]||[])f(event(type,args));};
 // Production UI keyboard/drag handlers, not access to the controller's private nav.
 const w=ep07.islandWalk,canvas=Q.renderer.domElement;
 function orient(yaw){let state=w.getState(),frame=state.kind==='ship'?Q.shipObj[state.face==='B'?'lower':'upper'].layer:Q.st[state.station-1][state.face].group,sign=frame.matrixWorld.determinant()<0?-1:1,d=Math.atan2(Math.sin(yaw-state.heading),Math.cos(yaw-state.heading));if(Math.abs(d)<.000001)return;
    fire(canvas,'pointerdown',{pointerId:1,clientX:0,clientY:0});fire(canvas,'pointermove',{pointerId:1,clientX:-d/.0043/sign,clientY:0});fire(canvas,'pointerup',{pointerId:1,clientX:-d/.0043/sign,clientY:0});
 }
 function key(active){fire(document,active?'keydown':'keyup',{code:'KeyW',target:canvas});}
 for(const id of stationList)for(const face of faces){
   Q.selectStation(id,true);Q.game.seek((id-1)*180+8,{replay:true});Q.syncWorld(Q.game.currentState(),0);Q.changeMode(face==='B'?'lower':'upper');Q.setCamera('passenger',true); Q.syncWorld(Q.game.currentState(),0);
   const S=Q.st[id-1],ship=Q.ship,layer=face==='B'?'lower':'upper',g=S[face].group,lane=S.m.passenger[layer],deck=face==='B'?-2.45:1.25,sg=Q.shipObj[layer].layer;
   const R={id,face,entry:null,steps:0,maxUpdateMs:0,crossings:[],errors:[],maxWorldStep:0,maxHorizontalStep:0,maxVerticalStep:0,returned:false,gameBefore:Q.game.currentState().elapsed};
   if(process.argv.includes('--matrix')){
    // Same real frozen island object; compare recursive old root update
    // against frame-only update. This is CPU matrix cost, not WebGL FPS.
    g.updateMatrixWorld(true);const children=[];g.traverse(o=>{if(o.isMesh)children.push({o,base:o.matrixWorld.elements.slice()});});
    const old=[],now=[];for(let j=0;j<60;j++){
      let t=performance.now();g.updateMatrixWorld(true);old.push(performance.now()-t);
      t=performance.now();g.updateWorldMatrix(true,false);now.push(performance.now()-t);
    }
    let matrixError=0;for(const q of children)for(let i=0;i<16;i++)matrixError=Math.max(matrixError,Math.abs(q.o.matrixWorld.elements[i]-q.base[i]));
    const median=a=>a.slice().sort((a,b)=>a-b)[Math.floor(a.length/2)],p95=a=>a.slice().sort((a,b)=>a-b)[Math.floor(a.length*.95)];
    R.matrix={meshCount:children.length,samples:60,recursiveMedianMs:median(old),recursiveP95Ms:p95(old),rootOnlyMedianMs:median(now),rootOnlyP95Ms:p95(now),matrixError};
    if(matrixError>.00000001)R.errors.push({code:'frozen_child_matrix_changed',matrix:R.matrix});
   }
   let began=performance.now(),ok=await ep07.openWalkAtCamera();R.entryMs=performance.now()-began;R.entry=w.getState();if(!ok||R.entry.kind!=='ship'){R.errors.push({code:'entry',state:R.entry});report.push(R);console.log('FACE',JSON.stringify(R));w.exit();continue;}
   const treadSamples=[],surfaces=lane.localWalkSurfaces().filter(s=>s.id.includes('real_seated_hinge'));
   for(let i=0;i<surfaces.length;i++){
    const surface=surfaces[i],tread=lane.seamTongues[i].getObjectByName('actual_passenger_seam_lap_tread');
    lane.group.updateWorldMatrix(true,true);
    for(let x of [surface.xMin+.05,0,surface.xMax-.05])for(let z of [surface.zMin+.015,(surface.zMin+surface.zMax)*.5,surface.zMax-.015]){
     const a=lane.group.localToWorld(V(x,face==='A'?surface.y+.09:-surface.y+.09,z)),b=lane.group.localToWorld(V(x,face==='A'?surface.y-.09:-surface.y-.09,z)),ray=new T.Raycaster(a,b.clone().sub(a).normalize(),.001,.18);
     const hit=ray.intersectObject(tread,false)[0],actual=hit?lane.group.worldToLocal(hit.point.clone()):null,error=actual?Math.abs(actual.y*(face==='A'?1:-1)-surface.y):999;
     treadSamples.push({i,x,z,error,active:surface.active});
    }
   }
   R.treadSamples=treadSamples.length;R.maxTreadSupportError=Math.max(...treadSamples.map(s=>s.error));if(treadSamples.length!==27||treadSamples.some(s=>!s.active||s.error>.001))R.errors.push({code:'real_mesh_tread_support',treadSamples});
   function actualFoot(){const q=w.getState(),actual=q.kind==='ship'?ship:g;return actual.localToWorld(V(...q.position));}
   function screenInput(label){
    const state=w.getState(),heading=state.heading,before=actualFoot(),cameraRight=V(1,0,0).applyQuaternion(Q.cam.quaternion),lookBefore=Q.cam.getWorldDirection(V());
    const drag=(delta)=>{fire(canvas,'pointerdown',{pointerId:11,clientX:0,clientY:0});fire(canvas,'pointermove',{pointerId:11,clientX:delta,clientY:0});fire(canvas,'pointerup',{pointerId:11,clientX:delta,clientY:0});};
    drag(12);const mouseDot=Q.cam.getWorldDirection(V()).sub(lookBefore).dot(cameraRight);orient(heading);
    fire(document,'keydown',{code:'KeyD',target:canvas});w.update(.025);fire(document,'keyup',{code:'KeyD',target:canvas});
    let after=actualFoot(),dDot=after.clone().sub(before).dot(cameraRight);
    fire(document,'keydown',{code:'KeyA',target:canvas});w.update(.025);fire(document,'keyup',{code:'KeyA',target:canvas});
    const returned=actualFoot().distanceTo(before);let v={label,kind:state.kind,mouseDot,dDot,returned};
    (R.screenControls??=[]).push(v);if(mouseDot<.02||dDot<.02||returned>.018){R.errors.push({code:'screen_direction_control',v});return false;}return true;
   }
   function lowFrameInput(label){
    const before=actualFoot(),speed=2.15;
    key(true);w.update(.20);key(false);const end=actualFoot(),slow=before.distanceTo(end);
    fire(document,'keydown',{code:'KeyS',target:canvas});for(let i=0;i<8;i++)w.update(.025);fire(document,'keyup',{code:'KeyS',target:canvas});const back=actualFoot().distanceTo(before);
    (R.lowFrame??=[]).push({label,slow,expected:speed*.20,back});
    if(Math.abs(slow-speed*.20)>.015||back>.018){R.errors.push({code:'low_frame_speed_or_reverse',label,slow,back});return false;}return true;
   }
   function move(dest,label,max=4000){let prev=null,stagnant=0;for(let j=0;j<max;j++){
      const state=w.getState(),actual=state.kind==='ship'?sg:g,point=actual.worldToLocal(actualFoot()),target=actual.worldToLocal(dest.clone()),dx=target.x-point.x,dz=target.z-point.z,d=Math.hypot(dx,dz);
      if(d<.027)return true;orient(Math.atan2(dx,dz));const before=actualFoot(),beforeKind=state.kind;key(true);const tick=performance.now();w.update(Math.min(.03,d/2.15));const ms=performance.now()-tick;R.maxUpdateMs=Math.max(R.maxUpdateMs,ms);key(false);const after=actualFoot(),afterKind=w.getState().kind;
      let step=before.distanceTo(after);R.maxWorldStep=Math.max(R.maxWorldStep,step);R.maxHorizontalStep=Math.max(R.maxHorizontalStep,Math.hypot(after.x-before.x,after.z-before.z));R.maxVerticalStep=Math.max(R.maxVerticalStep,Math.abs(after.y-before.y));R.steps++;
      if(beforeKind!==afterKind){R.crossings.push({from:beforeKind,to:afterKind,worldDelta:step,updateMs:ms,label,before:before.toArray(),after:after.toArray()});}
      if(step<.001)stagnant++;else stagnant=0;
      if(stagnant>12){R.errors.push({label,code:'blocked',state:w.getState(),dest:dest.toArray(),foot:after.toArray()});return false;}
    }R.errors.push({label,code:'loop_limit',state:w.getState(),dest:dest.toArray()});return false;}
    // All targets are the actual lane and deck waypoints. Camera never relocates during route.
   const pShip=(p)=>ship.localToWorld(V(...p)),pLane=(z)=>lane.group.localToWorld(V(0,0,z)),shore=pLane(23.0+lane.extra);
   if(!screenInput('ship-before-cross')||!lowFrameInput('ship-before-cross'))ok=false;
   const way=[pShip([3.85,deck,6.53]),pLane(6.70),pLane(20.65+lane.extra),shore];
   for(const p of way)if(ok)ok=move(p,'ship-to-island');
   if(ok&&w.getState().kind!=='island'){ok=false;R.errors.push({code:'not_island',state:w.getState()});}
   if(ok&&!screenInput('island-after-cross'))ok=false;
   if(ok&&process.argv.includes('--work')){
    const N=EP07IslandRouteNetwork,seaY=g.worldToLocal(V(0,0,0)).y,nav=EP07IslandNav.create(T,g,{minHeight:seaY+.035,radius:.25,height:1.79,step:.205,maxSlope:38,extraGroups:QA_walkAPI.getExtraGroups(id,face)});
    if(id===1){
      // Real 3.42mm deep short-member end easing at the formerly reproducible
      // S1B stopped edge. Check the actual triangle normals plus complete
      // full-radius legal support at every 1mm and both rotation faces.
      let minNormal=1,minY=Infinity,maxY=-Infinity,rayErrors=0,legalErrors=0,n=0;
      for(let sign of [-1,1])for(let j=-25;j<=25;j++)for(let z of [24.85,25,25.15]){
       let x=sign*(21.665555555555553+j*.001),q=nav.trace([x,.20,z],[0,-1,0],.45),r=nav.legal(x+.1775,0,z);n++;
       if(!q||q.normalY<Math.cos(38*Math.PI/180)-.0001)rayErrors++;else minNormal=Math.min(minNormal,q.normalY);
       if(q){minY=Math.min(minY,q.y);maxY=Math.max(maxY,q.y);}if(!r.ok)legalErrors++;
      }
      R.realShortBoard={samples:n,minNormal,minY,maxY,rayErrors,legalErrors};if(rayErrors||legalErrors)R.errors.push({code:'actual_short_board_gap',result:R.realShortBoard});
    }
    const a=g.userData.anchors,foot=g.worldToLocal(pLane(20.65+lane.extra)).toArray();
    const paths=[{name:'quay-to-main',points:[foot,[foot[0],0,23.8],[foot[0],0,24.3],[0,0,24.3],[0,.10,34],[0,.10,35]]},...a.servicePaths.map((points,i)=>({name:'service-'+i,points})),...a.walkWorkRoutes];
    if(a.netFishingWorkflow?.paths)for(const [name,points] of Object.entries(a.netFishingWorkflow.paths))paths.push({name,points});
    const graph=N.build(nav,paths,{sample:.65,join:.80}),root=graph.outcomes[0].points[0],comp=graph.component(root);
    const names={1:/fish.*work|fish.*home|work/i,2:/work|home/i,3:/fishing-home-1/,4:/factory-control/,5:/stone-home-1/,6:/cargo-receipt-staff/};
    const out=graph.outcomes.find(q=>names[id].test(q.name)&&!q.blocked&&comp.visited.has(q.end))||graph.outcomes.find(q=>q.name!=='quay-to-main'&&!q.name.startsWith('service')&&!q.blocked&&comp.visited.has(q.end));
    if(!out){ok=false;R.errors.push({code:'no_connected_work_destination',names:graph.outcomes.map(q=>q.name)});}
    else{
      const path=[out.end];for(let k=out.end;k!==root;){k=comp.parent.get(k);if(k===undefined)break;path.push(k);}
      // Follow the graph using keyboard UI steps, not a second navigation
      // controller as the actor. The graph just provides photographed goals.
      const world=p=>g.localToWorld(V(...p));
      if(ok)ok=move(world(graph.nodes[root]),'return-to-true-route-root');
      for(const k of path.slice().reverse())if(ok)ok=move(world(graph.nodes[k]),'shore-to-work:'+out.name);
      R.work={name:out.name,arrived:ok,world:actualFoot().toArray(),actualTarget:world(graph.nodes[out.end]).toArray()};
      for(const k of path)if(ok)ok=move(world(graph.nodes[k]),'work-to-shore:'+out.name);
      if(ok)ok=move(shore,'work-to-same-bank');
    }
   }
   // User can return from the SAME bank, along the same actual gangway.
   // Crossing debounce is physical time only; advance a bounded real delay.
   if(ok)await new Promise(r=>setTimeout(r,400));
   if(ok)for(const p of way.slice(0,-1).reverse())if(ok)ok=move(p,'island-to-ship');
   if(ok&&process.argv.includes('--repeat')){
    if(ok)await new Promise(r=>setTimeout(r,400));
    for(const p of way)if(ok)ok=move(p,'same-person-second-boarding');
    if(ok&&w.getState().kind!=='island'){ok=false;R.errors.push({code:'cached_island_second_cross_failed'});}
    if(ok)await new Promise(r=>setTimeout(r,400));
    for(const p of way.slice(0,-1).reverse())if(ok)ok=move(p,'same-person-second-return');
   }
   R.finish=w.getState();R.returned=ok&&R.finish.kind==='ship';R.gameAfter=Q.game.currentState().elapsed;
   R.scoreUnchanged=R.gameBefore===R.gameAfter;R.pass=R.returned&&R.crossings.length===(process.argv.includes('--repeat')?4:2)&&R.scoreUnchanged&&R.maxHorizontalStep<=.0651&&R.maxVerticalStep<=.2051&&R.crossings.every(c=>c.worldDelta<=.11)&&!R.errors.length;
   w.exit();
   if(process.argv.includes('--closed')){
    Q.game.seek((id-1)*180+30,{replay:true});Q.syncWorld(Q.game.currentState(),0);
    Q.setCamera('passenger',true);Q.syncWorld(Q.game.currentState(),0);
    const denied=!(S.m.passenger.active()||Q.shipObj.anchors.passengerGateOpen);
    const supports=lane.localWalkSurfaces().filter(q=>q.id.includes('real_seated_hinge')&&q.active).length;
    const entered=await ep07.openWalkAtCamera(),initial=w.getState();let tried=0,advanced=0,last=null;
    if(entered&&initial.kind==='ship'){
      // Drive straight toward the real closed passenger gate for two seconds.
      const h=actualFoot(),v=sg.worldToLocal(pShip([3.85,deck,8.5])),q=sg.worldToLocal(h.clone());
      orient(Math.atan2(v.x-q.x,v.z-q.z));for(let i=0;i<80;i++){key(true);w.update(.03);key(false);tried++;}
      last=w.getState();advanced=actualFoot().distanceTo(h);
    }
    R.closed={denied,supports,entered,initial,last,tried,advanced,gameAfter:Q.game.currentState().elapsed};
    const closedPass=denied&&supports===0&&entered&&tried===80&&last?.kind==='ship'&&last?.position?.[2]<6.71;
    R.pass=R.pass&&closedPass;
    if(!closedPass)R.errors.push({code:'closed_gate',result:R.closed});
    w.exit();
   }
   report.push(R);console.log('FACE',JSON.stringify(R));
 }
 Q.enterScope('formal',{fresh:true,at:0,replay:false});const before=Q.game.currentState().elapsed,portalFormal=await ep07.openWalkAtCamera(),embeddedFormal=await w.enterAtCamera();const formal={portalFormal,embeddedFormal,active:w.active,scoring:w.getState().scoring,before,after:Q.game.currentState().elapsed,pass:portalFormal===false&&embeddedFormal===false&&!w.active};
 console.log('FORMAL_NEGATIVE',JSON.stringify(formal));
 console.log('TOTAL',JSON.stringify(report.map(r=>({id:r.id,face:r.face,pass:r.pass,crossings:r.crossings.length,steps:r.steps,maxWorldStep:r.maxWorldStep,errors:r.errors}))));process.exit(report.every(r=>r.pass)&&formal.pass?0:1);
}catch(e){console.error(e);process.exit(1)}},10);
