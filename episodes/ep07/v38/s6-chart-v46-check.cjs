global.Option=class{};global.Path2D=class{constructor(){return noop}};
const fs=require('fs'),vm=require('vm');global.window=global;global.self=global;let no=()=>{},noop=new Proxy(no,{get:(o,k)=>k in o?o[k]:noop,apply:()=>noop});const el=()=>new Proxy({width:1120,height:640,style:{},classList:noop,children:[],clientWidth:1120,clientHeight:640,dataset:{},options:[],append(x){this.children.push(x)},appendChild(x){this.append(x);return x},getContext(){return new Proxy({measureText:()=>({width:130}),getImageData:(x,y,w,h)=>({data:new Uint8ClampedArray(w*h*4)}),createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),canvas:this},{get:(o,k)=>o[k]||noop})},value:'1',querySelector:()=>null,querySelectorAll:()=>[],textContent:''},{get:(o,k)=>k in o?o[k]:noop})
const elems={};global.document={body:el(),documentElement:el(),createElement:el,createElementNS:el,getElementById:id=>elems[id]??=el(),querySelector:()=>null,querySelectorAll:()=>[],addEventListener:no,removeEventListener:no};Object.assign(global,{Image:class{addEventListener(){}},location:{search:'?qa=1'},devicePixelRatio:1,innerWidth:1100,innerHeight:640,addEventListener:no,removeEventListener:no,matchMedia:()=>({matches:false,addEventListener:no}),requestAnimationFrame:no,ResizeObserver:class{observe(){}},cancelAnimationFrame:no})
let html=fs.readFileSync('index.html','utf8');for(let [,name] of html.matchAll(/<script src="src\/(.*?)">/g)){
name=name.split('?')[0];let code=fs.readFileSync('src/'+name,'utf8');
if(name==='main.js')code=code.replace('await presentInitialFrame();','window.Q={camKey:()=>camKey,crewWindow61,actorBlocking61,applyChartPress46,receivingStage61:()=>receivingStage61,drawStage5RealPalm,stageBoard61,receiverTongue:()=>shipReceiverTongue61,target,syncWorld,selectStation,game,whiteBoarding,ppl,darkboxes,shipObj,ship,castFactory,st,whiteObj,whiteBoat,setCamera,changeMode,refresh};window.ep07.ready=true;return;')
vm.runInThisContext(code,{filename:name})
if(name==='three.min.js'){THREE.WebGLRenderer=class{constructor(){return new Proxy({domElement:el(),getPixelRatio:()=>1,getSize:()=>({x:1100,y:640}),getContext:()=>({getExtension:()=>null}),shadowMap:{},capabilities:{getMaxAnisotropy:()=>4}},{get:(o,k)=>o[k]||noop})}};THREE.PMREMGenerator=class{fromEquirectangular(){return {texture:null}}dispose(){}}}
}


setTimeout(()=>{
 const assert=require('assert'),T=THREE,V=(...a)=>new T.Vector3(...a);
 Q.selectStation(6);Q.game.seek(911,{replay:true});let s=Q.game.currentState();Q.syncWorld(s,911);
 const st=Q.st[5],A=st.m.anchors,chart=A.v61Chart,actor=Q.ppl.find(v=>v.name==='mirror:lin'),k=5,role='lin';
 function xyz(o){return Q.ship.worldToLocal(o.getWorldPosition(V())).toArray()}
 console.log('actual chart',xyz(chart.table),'weights',chart.weights.map(w=>xyz(w.rock)));
 const nav=EP07IslandNav.create(T,Q.ship,{extraGroups:[st.m.group,Q.receivingStage61().group],radius:.25,height:Q.castFactory.profile('lin').height,step:.085,bounds:[-2,4,6.5,11.4]});
 console.log('nav',nav.stats);
 const errors=[],contacts=[],paths=[],feet=[],eyeSight=[],before=JSON.stringify(Q.game.currentState());
 const negative=[nav.legal(-1.4,1.258,9.19),nav.legal(-1.05,1.258,9.19)];
 const RM=EP07ActorRouteMotion,q=Q.ship.worldToLocal(chart.table.getWorldPosition(V())),P=(x,z)=>[x,1.258,z],route=RM.build([P(1.96,8.05),P(1.04,8.18),P(.45,8.53),P(-.12,8.94),P(q.x+.455,q.z)],{corner:.27,project:p=>{const x=nav.legal(...p);if(!x.ok)throw Error('unsupported route '+JSON.stringify(x));return x.position;}});if(process.env.EP07_QA_OUT){fs.mkdirSync(process.env.EP07_QA_OUT,{recursive:true});fs.writeFileSync(require('path').join(process.env.EP07_QA_OUT,'s6-chart-route-data.json'),JSON.stringify(route.points));}
 let prev=null,maxJump=0,maxYaw=0,maxFoot=0,maxYawAt=null;
 function surface(point,geo,o){const pos=geo.attributes.position,idx=geo.index,n=idx?.count??pos.count;let min=Infinity,dist=-Infinity;for(let i=0;i<n;i+=3){const a=V().fromBufferAttribute(pos,idx?idx.getX(i):i).applyMatrix4(o.matrixWorld),b=V().fromBufferAttribute(pos,idx?idx.getX(i+1):i+1).applyMatrix4(o.matrixWorld),c=V().fromBufferAttribute(pos,idx?idx.getX(i+2):i+2).applyMatrix4(o.matrixWorld),tri=new T.Triangle(a,b,c),q=tri.closestPointToPoint(point,V()),normal=tri.getNormal(V());min=Math.min(min,q.distanceTo(point));dist=Math.max(dist,normal.dot(point.clone().sub(a)));}return {distance:min,inside:dist<0,penetration:dist<0?min:0};}
 function actualContact(rock,hand){let min=Infinity,maxPen=0,minBoard=Infinity,vs=0;const geo=rock.geometry;hand.traverse(o=>{if(!o.isMesh)return;const p=o.geometry.attributes.position;for(let i=0;i<p.count;i++){let w=V().fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld);if(w.distanceTo(rock.getWorldPosition(V()))<.085){let q=surface(w,geo,rock);min=Math.min(min,q.distance);maxPen=Math.max(maxPen,q.penetration);vs++;}const l=chart.table.worldToLocal(w.clone());if(Math.abs(l.x)<.20&&Math.abs(l.z)<.41)minBoard=Math.min(minBoard,l.y-.030);}});return {min,maxPen,minBoard,vs};}
 for(let i=0;i<=660;i++){
  const u=4.2+i/30,c={u,station:6,visit:1,sender:'ji',receiver:'lin',shortActive:false};
  const mark=Q.actorBlocking61(c,k,role,true,s,st);
  let f=mark.foot.toArray(),legal=nav.legal(...f);
  if(!legal.ok)errors.push({u,f,legal});
  else maxFoot=Math.max(maxFoot,Math.abs(legal.position[1]-f[1]));
  if(prev){maxJump=Math.max(maxJump,mark.foot.distanceTo(prev.foot));let dy=Math.abs(Math.atan2(Math.sin(mark.yaw-prev.yaw),Math.cos(mark.yaw-prev.yaw)));if(dy>maxYaw){maxYaw=dy;maxYawAt={u,from:prev.yaw,to:mark.yaw}};}
  prev=mark;
  const w=Q.ship.localToWorld(mark.foot.clone());
  Q.castFactory.update(actor,{position:w,yaw:mark.yaw,layer:'upper',kind:mark.walking?'walk':'idle',time:mark.gaitTime??u,amount:mark.gaitAmount??1,force:true,visible:true});
  if(mark.chartPress){
   const rows=Q.applyChartPress46(actor,mark.chartPress,w,mark.yaw,900+u,true);
   for(const q of rows)if(q.reach>.999&&!q.transition){
    const p=chart.weights[q.index].touch.getWorldPosition(V()).add(V(0,.001,0)),rig=Q.castFactory.native(actor),handMark=q.side==='R'?rig.handR:rig.handL,surf=actualContact(chart.weights[q.index].rock,handMark.parent);
    contacts.push({u,i:q.index,error:q.error,surf,hand:Q.ship.worldToLocal(Q.castFactory.handWorld(actor,q.side)).toArray(),point:Q.ship.worldToLocal(p).toArray()});
   }
  }
  if(mark.chartLook){const rig=Q.castFactory.native(actor);rig.head.rotation.x+=.74*mark.chartLook;actor.updateWorldMatrix(true,true);
    if(i%3===0&&u<9){const eye=rig.head.localToWorld(V(.032,.105,.093)),dir=V(0,0,1).transformDirection(rig.head.matrixWorld),aim=chart.page.getWorldPosition(V()).sub(eye).normalize();eyeSight.push({u,angle:Math.acos(Math.min(1,Math.max(-1,dir.dot(aim))))*180/Math.PI});}}

  if(i%30===0)paths.push({u,f,yaw:mark.yaw,walk:mark.walking,contact:mark.chartPress?.mix??null});
 }
 const stats={unchanged:before===JSON.stringify(Q.game.currentState()),negative,samples:661,errors:errors.length,firstErrors:errors.slice(0,12),maxJump,maxYaw,maxYawAt,maxFoot,eyeSight,lastContact:Math.max(...contacts.map(q=>q.u)),contacts:contacts.length,perStone:chart.weights.map((w,i)=>{let a=contacts.filter(q=>q.i===i);return {i,n:a.length,max:Math.max(...a.map(q=>q.error)),minSurface:Math.max(...a.map(q=>q.surf.min)),maxPenetration:Math.max(...a.map(q=>q.surf.maxPen)),minBoard:Math.min(...a.map(q=>q.surf.minBoard)),first:a[0]}}),paths};
 if(process.env.EP07_QA_OUT)fs.writeFileSync(require('path').join(process.env.EP07_QA_OUT,'s6-chart-check.json'),JSON.stringify(stats,null,2));console.log(JSON.stringify(stats,null,2));assert(stats.unchanged);assert(stats.negative.every(q=>!q.ok));assert.equal(stats.errors,0);assert(stats.lastContact<9);assert(stats.perStone.every(q=>q.n>=5&&q.minSurface<=.003&&q.maxPenetration<=.002));assert(stats.maxFoot<.03);assert(stats.maxJump<.065);assert(stats.maxYaw<.12);process.exit(0);
},100);
