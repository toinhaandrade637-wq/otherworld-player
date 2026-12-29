/* HISTORICAL ONLY: first V44 P0 anti-blank-wall fix while the default
 * dock overview selected the old attic route point. The final V44 correctly
 * starts dock walking on the real shoreline landmark instead.
 * Use ordinary-dock-landmark-v44-check.cjs for production regression.
 * Only run --historical-snapshot on the archived intermediate source.
 */
if(!process.argv.includes('--historical-snapshot')){console.log('HISTORICAL_SKIP: old attic-default P0 snapshot; run node ordinary-dock-landmark-v44-check.cjs for final production.');process.exit(0);}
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
 const T=THREE,V=(...v)=>new T.Vector3(...v),g=Q.st[1].A?.group;
 Q.selectStation(2,true);Q.game.seek(192,{replay:true});Q.syncWorld(Q.game.currentState(),0);Q.changeMode('upper');Q.setCamera('dock',true);Q.syncWorld(Q.game.currentState(),0);
 const G=Q.st[1].A.group,cam=Q.cam,scene=ep07.scene;
 const reports=[];const report=(label)=>{
  cam.updateMatrixWorld(true);G.updateMatrixWorld(true);const eye=G.worldToLocal(cam.position.clone()),dir=cam.getWorldDirection(V()),localDir=dir.clone().transformDirection(G.matrixWorld.clone().invert()),rays=[];
  const ctr=new T.Vector2();
  for(const x of [-.85,0,.85])for(const y of [-.80,0,.80]){
    const r=new T.Raycaster();r.setFromCamera(ctr.set(x,y),cam);r.near=.005;r.far=150;
    const hits=r.intersectObject(G,true).filter(h=>{let p=h.object;while(p){if(!p.visible)return false;p=p.parent;}return h.object.material?.visible!==false&&!h.object.userData?.navExclude;});
    rays.push({x,y,hit:hits.slice(0,3).map(h=>({d:h.distance,p:G.worldToLocal(h.point.clone()).toArray(),o:h.object.name,material:Array.isArray(h.object.material)?h.object.material.map(m=>m.name):h.object.material?.name,inst:h.instanceId,normal:h.face?.normal?.toArray()}))});
  }
  const R={label,walk:ep07.islandWalkState(),fov:cam.fov,near:cam.near,far:cam.far,layers:cam.layers.mask,sceneBackground:scene.background?.isColor?scene.background.getHexString():scene.background?.type,eye:eye.toArray(),dir:localDir.toArray(),spec:Q.getWalkSpec(),rays};
  // Camera/group matrices are not JSON safe in the full spec.
  delete R.spec.ordinaryView;
  reports.push(R);console.log('POSE',JSON.stringify(R));return R;
 };
 report('dock-before');
 const ok=await ep07.openWalkAtCamera();console.log('entered',ok);const initial=report('walk-start');
 const fire=(ob,type,args)=>{for(const f of ob.events?.[type]||[])f({type,preventDefault:no,stopImmediatePropagation:no,...args});};
 fire(document,'keydown',{code:'KeyW',target:Q.renderer.domElement});for(let k=0;k<30;k++)ep07.islandWalk.update(.027);fire(document,'keyup',{code:'KeyW',target:Q.renderer.domElement});
 const after=report('walk-after-W'),e=initial.walk.entrySight,foot=initial.walk.position,w=after.walk.position;
 const center=after.rays.find(q=>q.x===0&&q.y===0)?.hit[0]?.d??150;
 const nearest=Math.min(...after.rays.map(q=>q.hit[0]?.d??150)),moved=Math.hypot(...w.map((v,i)=>v-foot[i]));
 const R={ok,footUnchanged:Math.hypot(foot[0]-2.25,foot[1]-1.92,foot[2]-46.30625)<.015,entryOpen:e?.chosen?.open===true,entryChanged:e?.changed===true,entrySight:e,centerAfter:center,nearestAfter:nearest,moved,headingUnchanged:initial.walk.heading===after.walk.heading,layer:after.layers,fov:after.fov,gameTime:Q.game.currentState().elapsed};
 R.pass=R.ok&&R.footUnchanged&&R.entryOpen&&R.entryChanged&&R.centerAfter>=2.0&&R.nearestAfter>=1.65&&R.moved>1.0&&R.headingUnchanged&&R.layer===1&&R.fov===65&&R.gameTime===192;
 console.log('P0_RESULT',JSON.stringify(R));process.exit(R.pass?0:1)
}catch(e){console.error(e);process.exit(1)}},10);
