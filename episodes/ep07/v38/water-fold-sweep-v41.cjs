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
const T=THREE,V=(...a)=>new T.Vector3(...a),ship=Q.shipObj.group;
const stationId=+(process.argv.find(x=>x.startsWith('--station='))?.split('=')[1]||1);Q.selectStation(stationId,true);Q.game.seek((stationId-1)*180+8,{replay:true});Q.syncWorld(Q.game.currentState(),0);
const station=Q.st[stationId-1],pass=station.m.passenger;
pass.update({authorized:false,docked:true,dockProgress:0});
Q.crewWindow61({elapsed:-.5,variant:'v3',solved:[]},true);
const stage=ship.getObjectByName('V61 paired receiving balconies'),short=ship.getObjectByName('V40 ship-owned receiver short toe platform');
const c=EP07ShipWaterSwap.create(T,Q.shipObj,Q.ppl,{height:id=>Q.castFactory.profile(id).height});c.start();
const wleaf=c.group.getObjectsByProperty('name','swing-down non-slip landing deck');
const sleaf=stage.getObjectsByProperty('name','folding threshold').map(o=>o.parent);
const partOf=(o,g)=>{for(let p=o;p;p=p.parent)if(p===g)return true;return false;};
const meshes=(roots)=>{const a=[];for(const root of roots)root.traverseVisible(o=>{if(o.isMesh&&o.geometry?.attributes?.position&&!o.material?.transparent&&o.material?.depthWrite!==false)a.push(o);});return a;};
const all={frames:0,pairChecks:0,triangles:0,boxCandidates:0},found=new Map(),examples=[],tr=new T.Triangle(),mat=new T.Matrix4(),worldBox=(o)=>{if(!o.geometry.boundingBox)o.geometry.computeBoundingBox();return o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld);};
const region=new T.Box3(V(2.2,-4.5,6.18),V(5.1,3.0,8.45)),near=()=>{
 ship.updateWorldMatrix(true,true);const inv=ship.matrixWorld.clone().invert();
 return meshes([ship,pass.group]).filter(o=>worldBox(o).applyMatrix4(inv).intersectsBox(region));
};
function record(phase,t,a,b,axis){
 // Explicitly expected: one connected receiver leaf rotates in its own three fixed bearing shoes.
 if(a.name==='folding threshold'&&b.name==='hinge'&&a.parent.parent===b.parent){all.bearingContacts=(all.bearingContacts||0)+1;return;}
const k=phase+' | '+a.name+'|'+b.name+'@'+b.parent?.name+'|'+axis;
let n=found.get(k);if(!n)found.set(k,n={phase,part:a.name,other:b.name,parent:b.parent?.name,axis,min:t,max:t,count:0});n.min=Math.min(n.min,t);n.max=Math.max(n.max,t);n.count++;
if(examples.length<50)examples.push({phase,t,a:a.name,b:b.name,parent:b.parent?.name,axis});
}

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
function sweep(phase,t,roots,onlyShip=false){ship.updateWorldMatrix(true,true);pass.group.updateWorldMatrix(true,true);const moving=meshes(roots),mm=new Set(moving),against=near().filter(o=>!mm.has(o)&&(!onlyShip||partOf(o,ship))),aBox=against.map(o=>({o,b:worldBox(o)}));
 for(const a of moving){const ab=worldBox(a);for(const {o:b,b:bb} of aBox){if(!ab.intersectsBox(bb))continue;all.pairChecks++;if(roots.some(r=>partOf(b,r)))continue;
 const exact=a.geometry.type==='BoxGeometry'?intoBox(b,a):b.geometry.type==='BoxGeometry'?intoBox(a,b):exactMesh(a,b);
 if(exact)record(phase,t,a,b,'native-triangles');
 }}all.frames++;}
const N=process.argv.includes('--fast')?100:200;const smooth=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x);};
if(!process.argv.includes('--passenger-only')){for(let k=0;k<=N;k++){let x=k/N;c.sample(2.2*x);for(const r of wleaf)sweep('water deploy',x,[r]);}
for(let k=0;k<=N;k++){let x=k/N;c.sample(c.duration-2.3+2.3*x);for(const r of wleaf)sweep('water retract',x,[r]);}
for(let k=0;k<=N;k++){let x=k/N;Q.crewWindow61({elapsed:-15+2*Math.min(1,x*2/1.55),variant:'v3',solved:[]},true);Q.shipObj.animation.setPassengerGateProgress(smooth((2*x-1.55)/.45));for(const r of sleaf)sweep('receiving deploy after water downfold',x,[r]);}
for(let k=0;k<=N;k++){let x=k/N;Q.crewWindow61({elapsed:-2.5+2*Math.min(1,Math.max(0,(2*x-.45)/1.55)),variant:'v3',solved:[]},true);Q.shipObj.animation.setPassengerGateProgress(1-smooth(2*x/.45));for(const r of sleaf)sweep('receiving retract after positioning',x,[r]);}
}
// Same parked water/receiver assembly remains present throughout real
// human gangway articulation. Test the two moving gangway leaves separately.
Q.crewWindow61({elapsed:-.5,variant:'v3',solved:[]},true);c.sample(c.duration);
for(const direction of [1,-1])for(let k=0;k<=N;k++){const x=direction===1?k/N:1-k/N;pass.update({authorized:true,docked:true,dockProgress:x});Q.shipObj.animation.setPassengerGateProgress(x>=.999?1:0);for(const l of [pass.upper,pass.lower])sweep('passenger '+(direction===1?'deploy':'retract'),x,l.pieces.slice(1),true);}
console.log(JSON.stringify({all,hitGroups:[...found.values()].sort((a,b)=>b.count-a.count),examples:examples.slice(0,20)}));c.dispose();process.exit(found.size?1:0)
}catch(e){console.error(e);process.exit(1)}},30);
