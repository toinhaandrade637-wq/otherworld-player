global.Option=class{};global.Path2D=class{constructor(){return noop}};
const fs=require('fs'),vm=require('vm');global.window=global;global.self=global;let no=()=>{},noop=new Proxy(no,{get:(o,k)=>k in o?o[k]:noop,apply:()=>noop});const el=()=>new Proxy({width:1120,height:640,style:{},classList:noop,children:[],clientWidth:1120,clientHeight:640,dataset:{},options:[],append(x){this.children.push(x)},appendChild(x){this.append(x);return x},getContext(){return new Proxy({measureText:()=>({width:130}),getImageData:(x,y,w,h)=>({data:new Uint8ClampedArray(w*h*4)}),createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),canvas:this},{get:(o,k)=>o[k]||noop})},value:'1',querySelector:()=>null,querySelectorAll:()=>[],textContent:''},{get:(o,k)=>k in o?o[k]:noop})
const elems={};global.document={body:el(),documentElement:el(),createElement:el,createElementNS:el,getElementById:id=>elems[id]??=el(),querySelector:()=>null,querySelectorAll:()=>[],addEventListener:no,removeEventListener:no};Object.assign(global,{Image:class{addEventListener(){}},location:{search:'?qa=1'},devicePixelRatio:1,innerWidth:1100,innerHeight:640,addEventListener:no,removeEventListener:no,matchMedia:()=>({matches:false,addEventListener:no}),requestAnimationFrame:no,ResizeObserver:class{observe(){}},cancelAnimationFrame:no})
let html=fs.readFileSync('index.html','utf8');for(let [,name] of html.matchAll(/<script src="src\/(.*?)">/g)){
name=name.split('?')[0];let code=fs.readFileSync('src/'+name,'utf8');
if(name==='main.js')code=code.replace('await presentInitialFrame();','window.Q={camKey:()=>camKey,crewWindow61,actorBlocking61,drawStage5RealPalm,stageBoard61,target,syncWorld,selectStation,game,whiteBoarding,ppl,darkboxes,shipObj,ship,castFactory,st,whiteObj,whiteBoat,setCamera,changeMode,refresh};window.ep07.ready=true;return;')
vm.runInThisContext(code,{filename:name})
if(name==='three.min.js'){THREE.WebGLRenderer=class{constructor(){return new Proxy({domElement:el(),getPixelRatio:()=>1,getSize:()=>({x:1100,y:640}),getContext:()=>({getExtension:()=>null}),shadowMap:{},capabilities:{getMaxAnisotropy:()=>4}},{get:(o,k)=>o[k]||noop})}};THREE.PMREMGenerator=class{fromEquirectangular(){return {texture:null}}dispose(){}}}
}

vm.runInThisContext(fs.readFileSync('src/key-custody-limb-v40.js','utf8'));
setTimeout(()=>{const Q=window.Q,T=THREE,V=(...a)=>new T.Vector3(...a);Q.selectStation(3);Q.game.seek(372.9,{replay:true});Q.syncWorld(Q.game.currentState(),372.9);ep07.scene.updateMatrixWorld(true);
const m=Q.st[2].m,S=m.stage3Ice,clip=new T.Box3(V(-1.59,-2.45,6.9),V(-1.04,-1.98,8.60)),inv=Q.ship.matrixWorld.clone().invert(),obs=[];
Q.ship.traverseVisible(o=>{if(!o.isMesh||!o.geometry?.attributes?.position||!o.name.match(/opaque structural plate|removable offshore service hatch plate|casing stiffener|fixed side outlet casing|source shutter|opaque throat casing/))return;if(!o.geometry.boundingBox)o.geometry.computeBoundingBox();if(o.geometry.boundingBox.clone().applyMatrix4(inv.clone().multiply(o.matrixWorld)).intersectsBox(clip))obs.push(o);});
const audit=EP07KeyLimbV40.create(T,{root:Q.ship,meshes:obs,clip,step:.05}),fixed=[];
S.bridgeTracks[2].dr.traverseVisible(o=>{if(o.isMesh&&o.name.includes('actual nested')||o.isMesh&&o.name.includes('actual 72mm')){let r=audit.test(o);if(r.hits.length)fixed.push(r);}});
let hits=[];
for(let i=0;i<=390;i++){let t=i/30,mstate={station:3,variant:'v3',elapsed:360+t,dockStart:360,dockProgress:t<3.8?t/3.8:1,docked:true,visit:1,evidence:1};m.update(mstate,t);m.group.updateWorldMatrix(true,true);
for(let c of S.residue.filter(c=>c.i===2)){let p=Q.ship.worldToLocal(c.o.getWorldPosition(V()));if(p.z<8.6&&p.z>6.9){let r=audit.test(c.o);if(r.hits.length)hits.push({t,id:c.id,p:p.toArray(),hits:r.hits});}}
}
console.log(JSON.stringify({fixed,hits,triangles:audit.stats()},null,2));process.exit(0)},10);
