global.Option=class{};global.Path2D=class{constructor(){return noop}};
const fs=require('fs'),vm=require('vm');global.window=global;global.self=global;let no=()=>{},noop=new Proxy(no,{get:(o,k)=>k in o?o[k]:noop,apply:()=>noop});const el=()=>new Proxy({width:1120,height:640,style:{},classList:noop,children:[],clientWidth:1120,clientHeight:640,dataset:{},options:[],append(x){this.children.push(x)},appendChild(x){this.append(x);return x},getContext(){return new Proxy({measureText:()=>({width:130}),getImageData:(x,y,w,h)=>({data:new Uint8ClampedArray(w*h*4)}),createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),canvas:this},{get:(o,k)=>o[k]||noop})},value:'1',querySelector:()=>null,querySelectorAll:()=>[],textContent:''},{get:(o,k)=>k in o?o[k]:noop})
const elems={};global.document={body:el(),documentElement:el(),createElement:el,createElementNS:el,getElementById:id=>elems[id]??=el(),querySelector:()=>null,querySelectorAll:()=>[],addEventListener:no,removeEventListener:no};Object.assign(global,{Image:class{addEventListener(){}},location:{search:'?qa=1'},devicePixelRatio:1,innerWidth:1100,innerHeight:640,addEventListener:no,removeEventListener:no,matchMedia:()=>({matches:false,addEventListener:no}),requestAnimationFrame:no,ResizeObserver:class{observe(){}},cancelAnimationFrame:no})
let html=fs.readFileSync('index.html','utf8');for(let [,name] of html.matchAll(/<script src="src\/(.*?)">/g)){
name=name.split('?')[0];let code=fs.readFileSync('src/'+name,'utf8');
if(name==='main.js')code=code.replace('await presentInitialFrame();','window.Q={camKey:()=>camKey,crewWindow61,actorBlocking61,drawStage5RealPalm,stageBoard61,target,syncWorld,selectStation,game,whiteBoarding,ppl,darkboxes,shipObj,ship,centralTransfer,castFactory,st,whiteObj,whiteBoat,setCamera,changeMode,refresh};window.ep07.ready=true;return;')
vm.runInThisContext(code,{filename:name})
if(name==='three.min.js'){THREE.WebGLRenderer=class{constructor(){return new Proxy({domElement:el(),getPixelRatio:()=>1,getSize:()=>({x:1100,y:640}),getContext:()=>({getExtension:()=>null}),shadowMap:{},capabilities:{getMaxAnisotropy:()=>4}},{get:(o,k)=>o[k]||noop})}};THREE.PMREMGenerator=class{fromEquirectangular(){return {texture:null}}dispose(){}}}
}


setTimeout(()=>{const T=THREE,V=(...a)=>new T.Vector3(...a),ship=Q.shipObj.group,white=Q.whiteObj.group,gang=Q.whiteObj.gangway,wb=Q.whiteBoarding,game=Q.game;game.seek(1684,{replay:true});Q.syncWorld(game.currentState(),0);window.ep07.walk.nav.actors.clear();
const partOf=(o,g)=>{for(let p=o;p;p=p.parent)if(p===g)return true;return false;};
const meshes=(roots)=>{const a=[];for(const root of roots)root.traverseVisible(o=>{if(o.isMesh&&o.geometry?.attributes?.position&&!o.material?.transparent&&o.material?.depthWrite!==false)a.push(o);});return a;};
const all={frames:0,pairChecks:0,triangles:0,boxCandidates:0},found=new Map(),examples=[],tr=new T.Triangle(),mat=new T.Matrix4(),worldBox=(o)=>{if(!o.geometry.boundingBox)o.geometry.computeBoundingBox();return o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld);};
const tri2=new T.Triangle(),ray=new T.Ray(),hitP=new T.Vector3(),delta=new T.Vector3(),Abox=new T.Box3(),Bbox=new T.Box3(),zero=new T.Vector3();
const triangle=(o,j,matrix,out)=>{const idx=o.geometry.index?.array,p=o.geometry.attributes.position;out.a.fromBufferAttribute(p,idx?idx[j]:j);out.b.fromBufferAttribute(p,idx?idx[j+1]:j+1);out.c.fromBufferAttribute(p,idx?idx[j+2]:j+2);if(matrix){out.a.applyMatrix4(matrix);out.b.applyMatrix4(matrix);out.c.applyMatrix4(matrix);}return out;};
const count=o=>o.geometry.index?.count??o.geometry.attributes.position.count;
function intoBox(moving,box){const inv=box.matrixWorld.clone().invert(),m=inv.multiply(moving.matrixWorld),pb=box.geometry.boundingBox.clone().expandByScalar(-.0015);
for(let j=0;j<count(moving);j+=3){triangle(moving,j,m,tr);all.triangles++;if(pb.intersectsTriangle(tr))return true;}return false;}
function segHit(a,b,t){delta.subVectors(b,a);const len=delta.length();if(len<.002)return false;ray.set(a,delta.multiplyScalar(1/len));const h=ray.intersectTriangle(t.a,t.b,t.c,false,hitP);if(!h)return false;const d=a.distanceTo(h);return d>.0015&&d<len-.0015;}
function pointInsideCylinder(p,g){const y=g.parameters.height/2;if(Math.abs(p.y)>=y-.0015)return false;const f=(p.y+y)/(2*y),r=g.parameters.radiusBottom+(g.parameters.radiusTop-g.parameters.radiusBottom)*f-.0015;return Math.hypot(p.x,p.z)<r;}
function exactMesh(a,b){const m=b.matrixWorld.clone().invert().multiply(a.matrixWorld),pb=b.geometry.boundingBox.clone().expandByScalar(-.0005),cyl=b.geometry.type==='CylinderGeometry';let cache=null;
for(let j=0;j<count(a);j+=3){triangle(a,j,m,tr);all.triangles++;if(!pb.intersectsTriangle(tr))continue;
if(cyl&&[tr.a,tr.b,tr.c].some(p=>pointInsideCylinder(p,b.geometry)))return true;
Abox.setFromPoints([tr.a,tr.b,tr.c]).expandByScalar(.001);
if(!cache){cache=[];for(let k=0;k<count(b);k+=3){const t=triangle(b,k,null,new T.Triangle());cache.push({t,bb:new T.Box3().setFromPoints([t.a,t.b,t.c])});}}
for(const {t,bb} of cache){if(!Abox.intersectsBox(bb))continue;all.triangles++;if(segHit(tr.a,tr.b,t)||segHit(tr.b,tr.c,t)||segHit(tr.c,tr.a,t)||segHit(t.a,t.b,tr)||segHit(t.b,t.c,tr)||segHit(t.c,t.a,tr))return true;}
}return false;}

function sweep(t,visual){
 const r=wb.tick(t,{solved:true,sourceSelected:true,visualElapsed:visual});ship.updateWorldMatrix(true,true);white.updateWorldMatrix(true,true);
 const tread=white.getObjectByName('gangway_sliding_tread_cover'),moving=[...meshes([gang]),tread],bounds=new T.Box3().setFromObject(gang).union(new T.Box3().setFromObject(tread)).expandByScalar(.06),against=meshes([ship,white]).filter(o=>worldBox(o).intersectsBox(bounds));let target=against.map(o=>({o,bb:worldBox(o)}));
 for(let a of moving){const ab=worldBox(a);for(const {o:b,bb} of target){if(a===b||partOf(a,gang)&&partOf(b,gang)||!ab.intersectsBox(bb))continue;all.pairChecks++;const yes=a.geometry.type==='BoxGeometry'?intoBox(b,a):b.geometry.type==='BoxGeometry'?intoBox(a,b):exactMesh(a,b);if(yes){const k=a.name+'|'+b.name+'@'+b.parent?.name;const old=found.get(k)||{a:a.name,b:b.name,parent:b.parent?.name,first:visual,last:visual,count:0};old.last=visual;old.count++;found.set(k,old);}}}all.frames++;
}
for(let j=0;j<=60;j++)sweep(1680+j/15,1680+j/15);
for(let j=0;j<=80;j++)sweep(1800,1800+j/20);
const pairs=[...found.values()],unexpected=pairs.filter(x=>!(x.a==='gangway_rigid_steel_non_skid_floor'&&x.b==='gangway_fixed_physical_hinge_barrel'));console.log(JSON.stringify({...all,pairs,unexpected}));require('node:assert/strict').equal(unexpected.length,0);process.exit(0);},500);
