global.Option=class{};global.Path2D=class{constructor(){return noop}};
const fs=require('fs'),vm=require('vm');global.window=global;global.self=global;let no=()=>{},noop=new Proxy(no,{get:(o,k)=>k in o?o[k]:noop,apply:()=>noop});function addEvt(typ,fn){(this.events??={})[typ]??=[];this.events[typ].push(fn)}; const el=()=>new Proxy({events:{},addEventListener:addEvt,removeEventListener:no,width:1120,height:640,style:{},classList:noop,children:[],clientWidth:1120,clientHeight:640,dataset:{},options:[],append(x){this.children.push(x)},appendChild(x){this.append(x);return x},getContext(){return new Proxy({measureText:()=>({width:130}),getImageData:(x,y,w,h)=>({data:new Uint8ClampedArray(w*h*4)}),createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),canvas:this},{get:(o,k)=>o[k]||noop})},value:'1',querySelector:()=>null,querySelectorAll:()=>[],textContent:''},{get:(o,k)=>k in o?o[k]:noop})
const elems={};global.document={body:el(),documentElement:el(),createElement:el,createElementNS:el,getElementById:id=>elems[id]??=el(),querySelector:()=>null,querySelectorAll:()=>[],events:{},addEventListener:addEvt,removeEventListener:no};Object.assign(global,{Image:class{addEventListener(){}},location:{search:'?qa=1'},devicePixelRatio:1,innerWidth:1100,innerHeight:640,addEventListener:no,removeEventListener:no,matchMedia:()=>({matches:false,addEventListener:no}),requestAnimationFrame:no,ResizeObserver:class{observe(){}},cancelAnimationFrame:no})
let html=fs.readFileSync('index.html','utf8');for(let [,name] of html.matchAll(/<script src="src\/(.*?)">/g)){
name=name.split('?')[0];let code=fs.readFileSync('src/'+name,'utf8');
if(name==='main.js')code=code.replace('await presentInitialFrame();','window.Q={cam,renderer,getWalkSpec,walkSpawnIsland,enterScope,camKey:()=>camKey,crewWindow61,actorBlocking61,getReceiving:()=>receivingStage61,getShort:()=>shipReceiverTongue61,walker,drawStage5RealPalm,stageBoard61,target,syncWorld,selectStation,game,whiteBoarding,ppl,darkboxes,shipObj,ship,castFactory,st,whiteObj,whiteBoat,setCamera,changeMode,refresh};window.ep07.ready=true;return;')
if(name==='main.js')code=code.replace('window.ep07.islandWalk=EP07IslandWalkUI.mount({','window.ep07.islandWalk=QA_mount({');if(name==='main.js')global.QA_mount=api=>{global.QA_walkAPI=api;global.QA_navMap=new WeakMap();const create=api.Nav.create;api.Nav.create=(T,g,o)=>{const n=create(T,g,o);QA_navMap.set(g,n);return n;};return EP07IslandWalkUI.mount(api)};
vm.runInThisContext(code,{filename:name})
if(name==='three.min.js'){THREE.WebGLRenderer=class{constructor(){return new Proxy({domElement:el(),getPixelRatio:()=>1,getSize:()=>({x:1100,y:640}),getContext:()=>({getExtension:()=>null}),shadowMap:{},capabilities:{getMaxAnisotropy:()=>4}},{get:(o,k)=>o[k]||noop})}};THREE.PMREMGenerator=class{fromEquirectangular(){return {texture:null}}dispose(){}}}
}





setTimeout(async()=>{try{
 const T=THREE,V=(...v)=>new T.Vector3(...v),report=[];
 const fire=(ob,type,args)=>{for(const f of ob.events?.[type]||[])f({type,preventDefault:no,stopImmediatePropagation:no,...args});};
 const stationIds=(process.argv.find(z=>z.startsWith('--stations='))?.slice(11)||'2,1,3,4,5,6').split(',').map(Number);
 for(let id of stationIds)for(const face of ['A','B']){
  Q.selectStation(id,true);Q.game.seek((id-1)*180+8,{replay:true});Q.syncWorld(Q.game.currentState(),0);Q.changeMode(face==='B'?'lower':'upper');Q.setCamera('dock',true);Q.syncWorld(Q.game.currentState(),0);
  const g=Q.st[id-1][face].group,cam=Q.cam,entryMs=performance.now(),ok=await ep07.openWalkAtCamera(),first=ep07.islandWalkState(),t=performance.now()-entryMs;
  function visual(){const n=QA_navMap.get(g),eye=g.worldToLocal(cam.position.clone()),hits=[];for(const x of [-.85,-.4,0,.4,.85])for(const y of [-.65,0,.65]){const ray=new T.Raycaster();ray.setFromCamera(new T.Vector2(x,y),cam);let d=ray.ray.direction.clone().transformDirection(g.matrixWorld.clone().invert()),h=n?.trace(eye.toArray(),d.toArray(),30);hits.push(h?.t??30);}return{center:hits[7],near:hits.filter(x=>x<1.65).length,min:Math.min(...hits),rays:hits};}
  cam.updateMatrixWorld(true);let startVisual=ok?visual():null;
  if(ok){fire(document,'keydown',{code:'KeyW',target:Q.renderer.domElement});for(let i=0;i<30;i++)ep07.islandWalk.update(.027);fire(document,'keyup',{code:'KeyW',target:Q.renderer.domElement});}
  cam.updateMatrixWorld(true);const final=ep07.islandWalkState(),after=ok?visual():null,travel=ok?Math.hypot(...final.position.map((v,i)=>v-first.position[i])):0,R={id,face,ok,t,first:first.position,final:final.position,travel,startVisual,after,entry:first.entrySight,changedHeadingAfterInput:ok&&Math.abs(first.heading-final.heading)>.0001,blocked:final.blocked};
  const expected=EP07WalkSpawnMap[id][face].dock.position;R.expected=expected;R.dockErr=Math.hypot(...R.first.map((v,i)=>v-expected[i]));R.pass=R.ok&&R.dockErr<.20&&R.entry?.chosen?.open===true&&R.travel>.7&&R.after?.center>=1.65&&R.after?.near<=9&&R.blocked==null&&!R.changedHeadingAfterInput;report.push(R);console.log('FACE',JSON.stringify(R));ep07.closeWalk();
 }
 Q.selectStation(2,true);Q.game.seek(192,{replay:true});Q.syncWorld(Q.game.currentState(),0);Q.changeMode('upper');Q.setCamera('dock',true);Q.syncWorld(Q.game.currentState(),0);
 const g=Q.st[1].A.group,foot=[2.25,1.9199999570846558,46.30624999999999],eye=g.localToWorld(V(foot[0],foot[1]+1.66,foot[2])),target=g.localToWorld(V(foot[0],foot[1]+1.66,foot[2]-2));
 const customOK=await ep07.islandWalk.enterAtCamera({kind:'island',station:2,face:'A',cameraKey:'dock',freeView:true,eye:eye.toArray(),target:target.toArray()});
 const custom=ep07.islandWalkState(),err=customOK?Math.hypot(...custom.position.map((v,i)=>v-foot[i])):999;console.log('CUSTOM',JSON.stringify({customOK,foot,actual:custom.position,err,pass:err<.015}));ep07.closeWalk();
 console.log('TOTAL',JSON.stringify(report.map(r=>({id:r.id,face:r.face,ok:r.ok,travel:r.travel,open:r.entry?.chosen?.open,center:r.after?.center,near:r.after?.near,blocked:r.blocked,pass:r.pass,dockErr:r.dockErr}))));process.exit(report.length===stationIds.length*2&&report.every(r=>r.pass)&&err<.015?0:1);
}catch(e){console.error(e);process.exit(1)}},10);
