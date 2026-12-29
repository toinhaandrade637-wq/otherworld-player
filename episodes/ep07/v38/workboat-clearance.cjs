global.Option=class{};global.Path2D=class{constructor(){return noop}};
const fs=require('fs'),vm=require('vm');global.window=global;global.self=global;let no=()=>{},noop=new Proxy(no,{get:(o,k)=>k in o?o[k]:noop,apply:()=>noop});const el=()=>new Proxy({width:1120,height:640,style:{},classList:noop,children:[],clientWidth:1120,clientHeight:640,dataset:{},options:[],append(x){this.children.push(x)},appendChild(x){this.append(x);return x},getContext(){return new Proxy({measureText:()=>({width:130}),getImageData:(x,y,w,h)=>({data:new Uint8ClampedArray(w*h*4)}),createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),canvas:this},{get:(o,k)=>o[k]||noop})},value:'1',querySelector:()=>null,querySelectorAll:()=>[],textContent:''},{get:(o,k)=>k in o?o[k]:noop})
const elems={};global.document={body:el(),documentElement:el(),createElement:el,createElementNS:el,getElementById:id=>elems[id]??=el(),querySelector:()=>null,querySelectorAll:()=>[],addEventListener:no,removeEventListener:no};Object.assign(global,{Image:class{addEventListener(){}},location:{search:'?qa=1'},devicePixelRatio:1,innerWidth:1100,innerHeight:640,addEventListener:no,removeEventListener:no,matchMedia:()=>({matches:false,addEventListener:no}),requestAnimationFrame:no,ResizeObserver:class{observe(){}},cancelAnimationFrame:no})
let html=fs.readFileSync('index.html','utf8');for(let [,name] of html.matchAll(/<script src="src\/(.*?)">/g)){
name=name.split('?')[0];let code=fs.readFileSync('src/'+name,'utf8');
if(name==='mechanisms.js'&&code.includes("const elapsed=Number(state.elapsed??0),on=variant==='v3',visit=Number(state.visit??1),sec=a&&visit===1?elapsed-540:elapsed>=540?s4Launch.motionSeconds+3:-1;")){code=code.replace("const elapsed=Number(state.elapsed??0),on=variant==='v3',visit=Number(state.visit??1),sec=a&&visit===1?elapsed-540:elapsed>=540?s4Launch.motionSeconds+3:-1;","const elapsed=Number(state.elapsed??0),on=variant==='v3',sec=elapsed-540; // actual berth time, independent of bridge extension");console.log('TEST SCOPE: applied separately supplied s4-mechanisms-callsite.patch in memory, original file unchanged')}
if(name==='main.js')code=code.replace('await presentInitialFrame();','window.Q={camKey:()=>camKey,crewWindow61,actorBlocking61,drawStage5RealPalm,stageBoard61,target,syncWorld,selectStation,game,whiteBoarding,ppl,darkboxes,shipObj,ship,castFactory,st,whiteObj,whiteBoat,setCamera,changeMode,refresh};window.ep07.ready=true;return;')
vm.runInThisContext(code,{filename:name})
if(name==='three.min.js'){THREE.WebGLRenderer=class{constructor(){return new Proxy({domElement:el(),getPixelRatio:()=>1,getSize:()=>({x:1100,y:640}),getContext:()=>({getExtension:()=>null}),shadowMap:{},capabilities:{getMaxAnisotropy:()=>4}},{get:(o,k)=>o[k]||noop})}};THREE.PMREMGenerator=class{fromEquirectangular(){return {texture:null}}dispose(){}}}
}


setTimeout(()=>{try{
 ep07.reviewScene(5,0);const station=Q.st[3],mo=station.mooring,boat=station.m.group.getObjectByName('S4 low work launch'),T=THREE;
 const V=(...a)=>new T.Vector3(...a),up=V(0,1,0);
 const launch=station.m.group.getObjectByName('S4 actual harbor launch and wake');
 const bound=new T.Box3().setFromObject(boat); boat.updateWorldMatrix(true,true);
 const invBoat=boat.matrixWorld.clone().invert();
 // Get exact conservative hull envelope from all actual model triangle vertices
 const env=new T.Box3();boat.traverse(o=>{if(o.isMesh){const m=invBoat.clone().multiply(o.matrixWorld),p=o.geometry.attributes.position;for(let i=0;i<p.count;i++)env.expandByPoint(V().fromBufferAttribute(p,i).applyMatrix4(m))}});
 env.expandByScalar(.08);console.log('boat envelope',env.min.toArray(),env.max.toArray());
 const region=new T.Box3(V(-23,-.5,6.0),V(-1,1.25,21.4)),tris=[],tri=new T.Triangle(),bb=new T.Box3(),tmp=V(),mat=new T.Matrix4(),inst=new T.Matrix4();
 let inverse=station.mg.matrixWorld.clone().invert();
 function gather(root, skip, label){
  root.updateWorldMatrix(true,true);
  root.traverse(o=>{
   if(!o.isMesh||!o.geometry?.attributes.position||skip(o))return;
   let p=o.geometry.attributes.position,idx=o.geometry.index;
   const B=o.geometry.boundingBox|| (o.geometry.computeBoundingBox(),o.geometry.boundingBox);
   const m0=inverse.clone().multiply(o.matrixWorld);
   const N=o.isInstancedMesh?o.count:1;
   for(let i=0;i<N;i++){
    mat.copy(m0);if(o.isInstancedMesh){o.getMatrixAt(i,inst);mat.multiply(inst)}
    if(!bb.copy(B).applyMatrix4(mat).intersectsBox(region))continue;
    const n=idx?idx.count:p.count;
    for(let j=0;j<n;j+=3){
     for(let k=0;k<3;k++){const out=k===0?tri.a:k===1?tri.b:tri.c;out.fromBufferAttribute(p,idx?idx.getX(j+k):j+k).applyMatrix4(mat);}
     if(region.intersectsTriangle(tri))tris.push({a:tri.a.clone(),b:tri.b.clone(),c:tri.c.clone(),name:o.name||label,label});
    }
   }
  });
 }
 const isDesc=(o,a)=>{for(let x=o;x;x=x.parent)if(x===a)return true;return false};
 const alwaysSkip=o=>isDesc(o,launch)||o.visible===false||o.material?.visible===false;
 Q.game.seek(544,{replay:true});Q.syncWorld(Q.game.currentState(),544);station.mg.updateWorldMatrix(true,true);
 const ship=Q.ship;
 gather(station.A.group,alwaysSkip,'A shore');gather(station.B.group,alwaysSkip,'B shore');
 console.log('islands tris',tris.length);
 gather(mo.group,alwaysSkip,'mooring');
 gather(ship,alwaysSkip,'ship');
 // Full extension and motion poses. Include all existing structure, exclude only invisible old variants and boat itself.
 for(let t of [540,540.25,540.5,540.75,541,541.25,541.5,541.75,542,542.25,542.5,542.75,543,543.25,543.5,543.75,544,545,546,547,547.8]){Q.game.seek(t,{replay:true});Q.syncWorld(Q.game.currentState(),t);station.mg.updateWorldMatrix(true,true);gather(station.m.group,alwaysSkip,'mechanism '+t);}
 console.log('triangles in region',tris.length);
 const by=Object.create(null);for(let q of tris)by[q.label]=(by[q.label]||0)+1; console.log(by);

 const count={steps:313,hard:0,clear25:0,clear50:0,by:{},samples:[]},p=V(),d=V(),tm=new T.Matrix4(),env25=env.clone().expandByScalar(.17),env50=env.clone().expandByScalar(.42),obb=new T.Box3();
 let prev=null,prevT=null,dmax=0,dsum=0,minX=1e9,maxX=-1e9,minZ=1e9,maxZ=-1e9,previousHeading=null,yawStepMax=0,totalYaw=0;const qrot=new T.Quaternion();
 for(let i=0;i<=312;i++){
  const t=540+i*.025;
  Q.game.seek(t,{replay:true});Q.syncWorld(Q.game.currentState(),t);station.mg.updateWorldMatrix(true,true);
  // The live boat transform is the one the viewer gets, not a duplicate test curve.
  mat.multiplyMatrices(inverse,boat.matrixWorld);p.setFromMatrixPosition(mat);qrot.setFromRotationMatrix(mat);
  if(prev){const dx=p.distanceTo(prev);dmax=Math.max(dmax,dx);dsum+=dx;const angle=previousHeading.angleTo(qrot);yawStepMax=Math.max(angle,yawStepMax);totalYaw+=angle;}
  prev=p.clone();previousHeading=qrot.clone();
  minX=Math.min(minX,p.x);maxX=Math.max(maxX,p.x);minZ=Math.min(minZ,p.z);maxZ=Math.max(maxZ,p.z);
  tm.copy(mat).invert();obb.copy(env50).applyMatrix4(mat);
  for(const r of tris){tri.set(r.a,r.b,r.c);if(!obb.intersectsTriangle(tri))continue;
   tri.a.applyMatrix4(tm);tri.b.applyMatrix4(tm);tri.c.applyMatrix4(tm);
   const hard=env.intersectsTriangle(tri),near25=env25.intersectsTriangle(tri),near50=env50.intersectsTriangle(tri);
   if(hard){count.hard++;const key=r.label+' '+r.name;count.by[key]=(count.by[key]||0)+1;if(count.samples.length<8)count.samples.push({t,key})}
   if(near25)count.clear25++;if(near50)count.clear50++;
  }
 }
 console.log(JSON.stringify({...count,triangleCount:tris.length,actualTravelM:dsum,maxStepM:dmax,maxYawStepDeg:yawStepMax*180/Math.PI,totalYawDeg:totalYaw*180/Math.PI,envelopeByPosition:{minX,maxX,minZ,maxZ},scope:'actual model envelope + 8/25/50cm against real station triangle union at listed dynamic poses; not sight/foam occlusion'}));
 if(count.hard||count.clear25||count.clear50||dmax>.06||yawStepMax>.02||Math.abs(dsum-(5.6+Math.PI*3.1))>.03||Math.abs(minZ-9.8)>1e-5||Math.abs(maxZ-16)>1e-5)throw Error('workboat clearance/continuous path failed');
 process.exit(0);
 }catch(e){console.error(e);process.exit(1)}},30);
