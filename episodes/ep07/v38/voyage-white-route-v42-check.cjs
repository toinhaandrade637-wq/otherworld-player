global.Option=class{};global.Path2D=class{constructor(){return noop}};
const fs=require('fs'),vm=require('vm');global.window=global;global.self=global;let no=()=>{},noop=new Proxy(no,{get:(o,k)=>k in o?o[k]:noop,apply:()=>noop});const el=()=>new Proxy({width:1120,height:640,style:{},classList:noop,children:[],clientWidth:1120,clientHeight:640,dataset:{},options:[],append(x){this.children.push(x)},appendChild(x){this.append(x);return x},getContext(){return new Proxy({measureText:()=>({width:130}),getImageData:(x,y,w,h)=>({data:new Uint8ClampedArray(w*h*4)}),createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),canvas:this},{get:(o,k)=>o[k]||noop})},value:'1',querySelector:()=>null,querySelectorAll:()=>[],textContent:''},{get:(o,k)=>k in o?o[k]:noop})
const elems={};global.document={body:el(),documentElement:el(),createElement:el,createElementNS:el,getElementById:id=>elems[id]??=el(),querySelector:()=>null,querySelectorAll:()=>[],addEventListener:no,removeEventListener:no};Object.assign(global,{Image:class{addEventListener(){}},location:{search:'?qa=1'},devicePixelRatio:1,innerWidth:1100,innerHeight:640,addEventListener:no,removeEventListener:no,matchMedia:()=>({matches:false,addEventListener:no}),requestAnimationFrame:no,ResizeObserver:class{observe(){}},cancelAnimationFrame:no})
let html=fs.readFileSync('index.html','utf8');for(let [,name] of html.matchAll(/<script src="src\/(.*?)">/g)){
name=name.split('?')[0];let code=fs.readFileSync('src/'+name,'utf8');
if(name==='main.js')code=code.replace('await presentInitialFrame();','window.Q={shipPos,crewWindow61,camKey:()=>camKey,crewWindow61,actorBlocking61,drawStage5RealPalm,stageBoard61,target,syncWorld,selectStation,game,whiteBoarding,ppl,darkboxes,shipObj,ship,castFactory,st,whiteObj,whiteBoat,setCamera,changeMode,refresh};window.ep07.ready=true;return;')
vm.runInThisContext(code,{filename:name})
if(name==='three.min.js'){THREE.WebGLRenderer=class{constructor(){return new Proxy({domElement:el(),getPixelRatio:()=>1,getSize:()=>({x:1100,y:640}),getContext:()=>({getExtension:()=>null}),shadowMap:{},capabilities:{getMaxAnisotropy:()=>4}},{get:(o,k)=>o[k]||noop})}};THREE.PMREMGenerator=class{fromEquirectangular(){return {texture:null}}dispose(){}}}
}


setTimeout(()=>{try{
 const T=THREE,V=(...p)=>new T.Vector3(...p),ship=Q.shipObj.group,w=Q.whiteObj.group,RM=EP07ActorRouteMotion;
 Q.selectStation(4,true);Q.game.seek(1684,{replay:true});Q.syncWorld(Q.game.currentState(),1684);Q.whiteBoarding.tick(1684,{solved:true,sourceSelected:true});ship.updateWorldMatrix(true,true);w.updateWorldMatrix(true,true);
 const d=Q.whiteBoarding.inspect(),a=Q.shipObj.anchors,base=Q.whiteObj.anchors.gangwayBase;
 const nav=EP07IslandNav.create(T,ship,{extraGroups:[w],bounds:[-15,8,d.dockZ-3,a.returnGate[2]+12],radius:.25,height:1.83,step:.085,maxSlope:38});
 const end={lin:[-1.35,0],cheng:[-2.70,0],ji:[-3.85,-.80],zhou:[-6.35,0],aye:[-4,1],chen:[-5.35,2.82]},roles=EP07Game.PLAYERS.map(x=>x.id);
 const localWhite=(x,z)=>ship.worldToLocal(w.localToWorld(V(x,1.25,z))).toArray();
 let report={dock:d,base,nav:nav.stats,rows:{},errors:[]};
 for(const [k,id] of roles.entries()){
 const lane=a.candidatePathUpper[k].map(p=>p.slice()),z=d.dockZ+base[2]-.19;
 const raw=id==='chen'?[[.60,1.25,-1.75],[0,1.25,-1.86],[0,1.25,-2.10],[0,1.28,-2.33],[0,1.28,-4.30],[0,1.25,z],localWhite(end[id][0],end[id][1])]:id==='aye'?[...lane,[0,1.25,-2.10],[0,1.28,-2.33],[0,1.28,-4.30],[0,1.25,z],[.60,1.25,-4.76]]:[...lane,[0,1.25,-2.10],[0,1.28,-2.33],[0,1.28,-4.30],[0,1.25,z],localWhite(base[0],0),localWhite(end[id][0],end[id][1])];
 let fail=[];const route=RM.build(raw,{sampleStep:.024,corner:.085,project(p){const q=nav.legal(p[0],p[1],p[2]);if(!q.ok){fail.push({p,q});return p;}return q.position;}});
 report.rows[id]={length:route.length,failCount:fail.length,first:fail.slice(0,5),start:route.points[0],end:route.points.at(-1),endWhite:w.worldToLocal(ship.localToWorld(V(...route.points.at(-1)))).toArray(),points:route.points};
 report.errors.push(...fail.map(x=>({id,...x})));
 }
 const chenLane=a.candidatePathUpper[roles.indexOf('chen')].map(p=>p.slice()),prep=RM.build([...chenLane,[0,1.25,-1.86],[.60,1.25,-1.75]],{sampleStep:.024,corner:.06,project(p){const q=nav.legal(p[0],p[1],p[2]);if(!q.ok){report.errors.push({id:'chenPrep',p,q});return p;}return q.position;}});
 report.rows.chenPrep={length:prep.length,points:prep.points,start:prep.points[0],end:prep.points.at(-1)};
 console.log(JSON.stringify({...report,rows:Object.fromEntries(Object.entries(report.rows).map(([k,v])=>[k,{...v,points:undefined}])),errors:report.errors.slice(0,10),errorCount:report.errors.length}));
 if(process.argv.includes('--emit')&&!report.errors.length)fs.writeFileSync('src/voyage-white-route-data-v42.js','/* Actual blue+white triangle path samples, no scoring. */\n(function(G){G.EP07VoyageWhiteRouteData='+JSON.stringify(Object.fromEntries(Object.entries(report.rows).map(([k,v])=>[k,v.points])))+';})(globalThis);\n');
 process.exit(report.errors.length?1:0)
}catch(e){console.error(e);process.exit(1)}},25);
