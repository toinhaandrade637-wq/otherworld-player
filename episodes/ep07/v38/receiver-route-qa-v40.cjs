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
 const T=THREE,I=require('./src/island_nav.js'),R=EP07ActorRouteMotion,V=(...v)=>new T.Vector3(...v),ship=Q.ship;
 const stationIds=window.EP07ShipReceiverShortTongue?[1,2,3,4,5]:[2,3,4];
 const report={routes:0,routeSamples:0,backSamples:0,renderSamples:0,passengerCrossings:0,passengerSamples:0,blockedClosed:0,triangleCount:0,maxSupportErr:0,errors:[],maxSpeed:0,deadline:[]},data={};
 for(let id of stationIds){
  Q.selectStation(id,true);Q.game.seek((id-1)*180+10,{replay:true});Q.syncWorld(Q.game.currentState(),performance.now()/1000);const st=Q.st[id-1];
  ship.updateWorldMatrix(true,true);st.mg.updateWorldMatrix(true,true);
  for(let face of ['A','B']){
   const lo=face==='B',sign=lo?-1:1,h=lo?-2.45:1.25,layer=lo?'lower':'upper',frame=new T.Group();frame.scale.y=sign;ship.add(frame);frame.updateWorldMatrix(true,true);
   const nav=I.create(T,frame,{extraGroups:[ship,st.mg],radius:.25,height:1.79,minHeight:0,step:.085,maxSlope:37,cellSize:1.0,bounds:[-5,9,5,25]});report.triangleCount+=nav.stats.triangles;
   const stage=[1.96,h+sign*.008,8.05],wet=id===2&&!lo?ship.worldToLocal((st.m.anchors.wetRailFar||st.m.anchors.wetRail).getWorldPosition(V())):null,wetFoot=wet?[wet.x+.42,h+sign*.008,wet.z+.16]:null;
   function query(p,y=p[1]){return nav.legal(p[0],y*sign,p[2]);}
   function make(key,pts){
    let route=R.build(pts,{corner:.08,sampleStep:.04,project(p){let r=query(p);if(!r.ok){report.errors.push({key,p,r});return p;}return [r.position[0],r.position[1]*sign,r.position[2]];}});
    for(let path of [route.points,route.points.slice().reverse()])for(let i=1;i<path.length;i++){
      let q=query(path[i],path[i-1][1]);if(!q.ok)report.errors.push({key,p:path[i],q});
      if(path===route.points)report.routeSamples++;else report.backSamples++;
      const m=path[i].map((v,j)=>(v+path[i-1][j])/2),r=query(m);if(!r.ok)report.errors.push({key,mid:m,r});else report.maxSupportErr=Math.max(report.maxSupportErr,Math.abs(r.position[1]*sign-m[1]));
      report.renderSamples++;
    }
    data[key]=route.points.map(p=>p.map(x=>Math.round(x*10000)/10000));report.routes++;
   }
   for(let circuit of ['Original','Mirror']){
    const g=ship.worldToLocal(st.m.anchors[layer+circuit+'Grip'].getWorldPosition(V())),grip=[g.x,h+sign*.008,g.z+.44],key=id+'-'+face+'-'+circuit;
    make(key+':grip',[stage,grip]);
    if(wetFoot){make(key+':wet',[stage,[.65,stage[1],7.90],wetFoot]);make(key+':wet-grip',[wetFoot,grip]);}
    if(id===1){let p=[grip[0],grip[1],grip[2]+.47];make(key+':dry-step',[stage,p]);make(key+':dry-grip',[p,grip]);}
    if(id===4){let neutral=[.04,grip[1],grip[2]],side=[.60,grip[1],grip[2]];make(key+':neutral',[stage,neutral]);make(key+':step',[neutral,side]);make(key+':step-grip',[side,grip]);}
   }
   // Full passenger bridge straight centreline; four-island lower is genuinely
   // skewed in its own rigid local frame. Not a gameplay objective.
   const lane=st.m.passenger[layer],a=ship.worldToLocal(lane.group.localToWorld(V(0,0,6.7))),b=ship.worldToLocal(lane.group.localToWorld(V(0,0,20.65+lane.extra)));
   const N=Math.ceil(a.distanceTo(b)/.025);let prior=h;
   for(let j of [1,-1])for(let i=0;i<=N;i++){
    const p=a.clone().lerp(b,j===1?i/N:1-i/N).toArray(),q=query(p,prior);
    if(!q.ok)report.errors.push({id,face,code:'actual_passenger_support',p,q});else prior=q.position[1]*sign;
    report.passengerSamples++;
   }
   report.passengerCrossings+=2;const d=a.distanceTo(b),duration=2*d/1.65;
   report.deadline.push({id,face,distance:d,walkingOnly:duration,available:26.14-4.25,within:duration<26.14-4.25});
   // Actual closed bridge before arrival must block traverse, not invisible support.
   st.m.passenger.setAuthorized(false);st.m.passenger.update({docked:true,dockProgress:0});
   const nav2=I.create(T,frame,{extraGroups:[ship,st.mg],radius:.25,height:1.79,minHeight:0,step:.085,maxSlope:37,cellSize:1,bounds:[-5,9,5,25]});
   let midpoint=a.clone().lerp(b,.55).toArray(),q=nav2.legal(midpoint[0],midpoint[1]*sign,midpoint[2]);
   if(q.ok)report.errors.push({id,face,code:'closed_bridge_still_walkable',midpoint,q});else report.blockedClosed++;
   // Restore actual open geometry for next face. No game scoring.
   st.m.passenger.setAuthorized(true);st.m.passenger.update({docked:true,dockProgress:1});ship.remove(frame);
  }
 }
 // Clock and dose: seek through all affected scripted contact beats at 60fps.
 // Scripted transfer still non-scoring; path cannot retreat before prescribed confirmation.
 g=globalThis;g.EP07ReceiverRouteData=data;EP07ReceiverRouteV40.clearCache();
 for(let id of stationIds)for(let face of ['A','B'])for(let circuit of ['Original','Mirror'])for(let visit of [1,4].includes(id)?[1,2]:[1]){
  const key=id+'-'+face+'-'+circuit,stage=data[key+':grip'][0],grip=data[key+':grip'].at(-1),wet=data[key+':wet']?.at(-1),sidestep=id===4&&(visit===1?face==='A':face==='B');
  const short=[1,5].includes(id);for(let u=4.25;u<=(short?28.85:26.14);u+=1/60){
   let p=EP07ReceiverRouteV40.sample({station:id,face,visit,u,stage,grip,wet,circuit,sidestep,short});
   if(!p?.ok)report.errors.push({id,face,circuit,visit,u,p});else report.maxSpeed=Math.max(report.maxSpeed,p.speed);
  }
 }
 console.log(JSON.stringify({...report,errors:report.errors.slice(0,12),errorCount:report.errors.length}));if(report.errors.length)process.exit(1);
 if(process.argv.includes('--emit'))require('fs').writeFileSync('src/receiver-route-data-v40.js','/* V40 generated from actual scene geometry; rerun QA after geometry change. */\n(function(g){g.EP07ReceiverRouteData='+JSON.stringify(data)+';if(typeof module==="object"&&module.exports)module.exports=g.EP07ReceiverRouteData;})(globalThis);\n');
 process.exit(0)
},10)
