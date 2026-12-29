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
const T=THREE,V=(...v)=>new T.Vector3(...v),I=EP07IslandNav,N=require('./src/island-route-network-v41.js'),report=[];
const targets=(process.argv.find(x=>x.startsWith('--stations='))?.slice(11)||'3,4,5,6').split(',').map(Number),faces=(process.argv.find(x=>x.startsWith('--faces='))?.slice(8)||'A,B').split(',');
for(let id of targets){
 Q.selectStation(id,true);Q.game.seek((id-1)*180+12,{replay:true});Q.syncWorld(Q.game.currentState(),performance.now()/1000);let st=Q.st[id-1];
 for(let face of faces){
  let g=st[face].group,a=g.userData.anchors,layer=face==='B'?'lower':'upper',lane=st.m.passenger[layer];
  const p=g.worldToLocal(lane.group.localToWorld(V(0,0,20.65+lane.extra))).toArray(),sea=g.worldToLocal(V(0,0,0)).y;
  const nav=I.create(T,g,{minHeight:sea+.035,radius:.25,height:1.79,step:.205,maxSlope:38,cellSize:1.5,bounds:[-70,70,8,80],extraGroups:[st.m.group]});
  const paths=[{name:'quay-to-main',points:[p,[p[0],0,23.8],[p[0],0,24.3],[0,0,24.3],[0,.10,34],[0,.10,35]]},
    ...a.servicePaths.map((points,i)=>({name:'service-'+i,points})),...a.walkWorkRoutes];
  if(a.netFishingWorkflow?.paths)for(let [name,points] of Object.entries(a.netFishingWorkflow.paths))paths.push({name,points});
  const seen=new Set(),unique=paths.filter(q=>{const k=JSON.stringify(q.points);if(seen.has(k))return false;seen.add(k);return true;});
  const graph=N.build(nav,unique,{sample:.65,join:.80});
  const root=graph.outcomes[0].points[0],comp=graph.component(root),errors=graph.outcomes.filter(q=>q.blocked||!comp.visited.has(q.end)).map(q=>({name:q.name,blocked:q.blocked,connected:comp.visited.has(q.end)}));
  const destinations=graph.outcomes.filter(q=>!q.blocked&&comp.visited.has(q.end)),goals=new Set(destinations.map(q=>q.end)),needed=new Set([root]),children=new Map();
  for(let id of goals){for(let u=id;u!==root;u=comp.parent.get(u)){if(needed.has(u))break;needed.add(u);let par=comp.parent.get(u);if(par===undefined)break;let list=children.get(par)||[];list.push(u);children.set(par,list);}}
  const sp=nav.spawn(graph.nodes[root][0],graph.nodes[root][2],graph.nodes[root][1]);if(!sp.ok)errors.push({code:'cannot_spawn_at_ship_to_quay',sp});
  let steps=0,distance=0,err=0,visited=new Set([root]),stopped=false;
  function move(i){let q=N.walk(nav,[graph.nodes[i]]);steps+=q.count||0;distance+=q.distance||0;err=Math.max(err,q.maxError||0);if(!q.ok){errors.push({code:'actual_movement_blocked',node:i,point:graph.nodes[i],detail:q});stopped=true;return false;}visited.add(i);return true;}
  function tour(i){for(let j of children.get(i)||[]){if(stopped||!move(j))return;tour(j);if(stopped||!move(i))return;}}
  if(sp.ok)tour(root);
  const reached=destinations.filter(q=>visited.has(q.end)).map(q=>q.name);const R={id,face,triangles:nav.stats.triangles,nodes:graph.nodes.length,connected:comp.visited.size,joins:graph.joins,destinations:unique.length,reached:reached.length,steps,distance,maxError:err,returned:nav.position?.every((x,k)=>Math.abs(x-graph.nodes[root][k])<.04),errors,reachedNames:reached};
  report.push(R);console.log('FACE',JSON.stringify(R));
 }
}
console.log('TOTAL',JSON.stringify(report.map(x=>({id:x.id,face:x.face,destinations:x.destinations,reached:x.reached,steps:x.steps,distance:x.distance,errors:x.errors.length,returned:x.returned}))));process.exit(report.some(x=>x.errors.length||!x.returned)?1:0)
},10)
