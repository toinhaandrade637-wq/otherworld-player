global.Option=class{};global.Path2D=class{constructor(){return noop}};
const fs=require('fs'),vm=require('vm');global.window=global;global.self=global;let no=()=>{},noop=new Proxy(no,{get:(o,k)=>k in o?o[k]:noop,apply:()=>noop});const el=()=>new Proxy({width:1120,height:640,style:{},classList:noop,children:[],clientWidth:1120,clientHeight:640,dataset:{},options:[],append(x){this.children.push(x)},appendChild(x){this.append(x);return x},getContext(){return new Proxy({measureText:()=>({width:130}),getImageData:(x,y,w,h)=>({data:new Uint8ClampedArray(w*h*4)}),createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),canvas:this},{get:(o,k)=>o[k]||noop})},value:'1',querySelector:()=>null,querySelectorAll:()=>[],textContent:''},{get:(o,k)=>k in o?o[k]:noop})
const elems={};global.document={body:el(),documentElement:el(),createElement:el,createElementNS:el,getElementById:id=>elems[id]??=el(),querySelector:()=>null,querySelectorAll:()=>[],addEventListener:no,removeEventListener:no};Object.assign(global,{Image:class{addEventListener(){}},location:{search:'?qa=1'},devicePixelRatio:1,innerWidth:1100,innerHeight:640,addEventListener:no,removeEventListener:no,matchMedia:()=>({matches:false,addEventListener:no}),requestAnimationFrame:no,ResizeObserver:class{observe(){}},cancelAnimationFrame:no})
let html=fs.readFileSync('index.html','utf8');for(let [,name] of html.matchAll(/<script src="src\/(.*?)">/g)){
name=name.split('?')[0];let code=fs.readFileSync('src/'+name,'utf8');
if(name==='main.js')code=code.replace('await presentInitialFrame();','window.Q={camKey:()=>camKey,crewWindow61,actorBlocking61,drawStage5RealPalm,stageBoard61,target,syncWorld,selectStation,game,whiteBoarding,ppl,darkboxes,shipObj,ship,castFactory,st,whiteObj,whiteBoat,setCamera,changeMode,refresh,loadStation};window.ep07.ready=true;return;')
vm.runInThisContext(code,{filename:name})
if(name==='three.min.js'){THREE.WebGLRenderer=class{constructor(){return new Proxy({domElement:el(),getPixelRatio:()=>1,getSize:()=>({x:1100,y:640}),getContext:()=>({getExtension:()=>null}),shadowMap:{},capabilities:{getMaxAnisotropy:()=>4}},{get:(o,k)=>o[k]||noop})}};THREE.PMREMGenerator=class{fromEquirectangular(){return {texture:null}}dispose(){}}}
}

setTimeout(()=>{try{
 const assert=require('node:assert/strict'),T=THREE;
 const out=[];
 for(let i=0;i<2;i++)for(let face of ['A','B']){
  Q.loadStation(i+1);const st=Q.st[i],g=st[face].group,terrain=g.getObjectByName('V2 continuous coastal bedrock');assert(terrain);
  const p=terrain.geometry.attributes.position,c=terrain.geometry.attributes.color;
  const bounds={min:Infinity,max:-Infinity},low=[],high=[],shade=[];
  for(let j=0;j<p.count;j++){let x=p.getX(j),y=p.getY(j),z=p.getZ(j);assert([x,y,z,c.getX(j),c.getY(j),c.getZ(j)].every(Number.isFinite));if(z<=75)low.push([x,y,z]);else{high.push([x,y,z]);shade.push([c.getX(j),c.getY(j),c.getZ(j)]);bounds.min=Math.min(bounds.min,y);bounds.max=Math.max(bounds.max,y);}}
  // Real geometry rays at the established central/front/rear work lanes; exact world local surface.
  g.updateWorldMatrix(true,true);const ray=new T.Raycaster(),rays=[];
  for(let z=20;z<=70;z+=2)for(let x=-40;x<=40;x+=4){let a=g.localToWorld(new T.Vector3(x,150,z)),d=new T.Vector3(0,-1,0).transformDirection(g.matrixWorld);ray.set(a,d);ray.far=200;let hit=ray.intersectObject(terrain,false)[0];rays.push(hit?g.worldToLocal(hit.point.clone()).y:null);}
  const anchors=st[face].anchors;const routes=anchors.servicePaths||[],legals=[];
  const nav=EP07IslandNav.create(T,g,{bounds:[-52,52,15,75],radius:.25,height:1.79,step:.205});
  for(let ix=0;ix<routes.length;ix++){const route=routes[ix],checks=[];for(let j=1;j<route.length;j++){const a=route[j-1],b=route[j];if(!a||!b)continue;const n=Math.max(1,Math.ceil(Math.hypot(b[0]-a[0],b[2]-a[2])/.20));for(let k=0;k<=n;k++){const t=k/n,x=a[0]+t*(b[0]-a[0]),y=a[1]+t*(b[1]-a[1]),z=a[2]+t*(b[2]-a[2]);const q=nav.legal(x,y,z,true);checks.push({ok:q.ok,code:q.code??null,p:[x,y,z],hit:q.position??null});}}
  legals.push({path:ix,checks});
  }
  const survey=anchors.v41FishingShedDrain,mat=terrain.material;let shader={uniforms:{},vertexShader:T.ShaderLib.standard.vertexShader,fragmentShader:T.ShaderLib.standard.fragmentShader};mat.onBeforeCompile(shader,null);const sh={shaderLength:shader.fragmentShader.length,includesPhoto:shader.fragmentShader.includes('v41Photo'),photoUniform:!!shader.uniforms.v41Photo};
  out.push({i:i+1,face,low,high,shade,bounds,rays,legals,survey,sh});
 }
 if(process.env.OUT)fs.writeFileSync(process.env.OUT,JSON.stringify(out));const rays=out.flatMap(q=>q.rays);console.log(JSON.stringify({faces:out.length,rays:rays.length,hits:rays.filter(x=>x!==null).length,nonHits:rays.filter(x=>x===null).length,bounds:out.map(q=>({island:q.i,face:q.face,...q.bounds}))}));process.exit(0);
 }catch(e){console.error(e);process.exit(1)}},30);
