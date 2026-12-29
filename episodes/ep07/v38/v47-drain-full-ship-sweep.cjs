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
setTimeout(()=>{const assert=require('assert'),Q=window.Q,T=THREE,V=(...a)=>new T.Vector3(...a);Q.selectStation(3);Q.game.seek(372.9,{replay:true});Q.syncWorld(Q.game.currentState(),372.9);ep07.scene.updateMatrixWorld(true);
const m=Q.st[2].m,S=m.stage3Ice,tr=S.bridgeTracks[2],root=Q.ship,inv=root.matrixWorld.clone().invert(),clip=new T.Box3(V(-1.70,-5.6,6.20),V(-.55,-1.55,10.2)),obs=[];
root.traverseVisible(o=>{if(!o.isMesh||!o.geometry?.attributes?.position||o.material?.transparent||Array.isArray(o.material))return;if(!o.geometry.boundingBox)o.geometry.computeBoundingBox();if(o.geometry.boundingBox.clone().applyMatrix4(inv.clone().multiply(o.matrixWorld)).intersectsBox(clip))obs.push(o);});
const audit=EP07KeyLimbV40.create(T,{root,meshes:obs,clip,step:.07});
const apparatus=[tr.floor,...tr.walls,...tr.support,S.throat,...S.terminalBars],fixed=[],fragmentHits=[],samples=901,collisionNames=new Map(),positions=[],minClear=Infinity,allNamed=[];
function clipHit(o){if(!o.geometry.boundingBox)o.geometry.computeBoundingBox();const B=o.geometry.boundingBox.clone().applyMatrix4(inv.clone().multiply(o.matrixWorld));return B.intersectsBox(clip);}
function state(t){return{station:3,variant:'v3',elapsed:360+t,dockStart:360,dockProgress:Math.max(0,Math.min(1,t/3.8,(30-t)/3.5)),docked:t<30,visit:1,evidence:1};}
for(let i=0;i<samples;i++){let t=i/30;m.update(state(t),t);m.group.updateWorldMatrix(true,true);
 if(i<=114||i>=795||i===115){for(let o of apparatus){if(!clipHit(o))continue;const h=audit.test(o);if(h.hits.length)fixed.push({t,mesh:o.name,hits:h.hits});}}
 let events=S.events;
 for(let c of S.residue.filter(c=>c.i===2)){let p=root.worldToLocal(c.o.getWorldPosition(V())),evt=events.find(e=>e.id===c.id);if(!evt||t<evt.flowStart||!clipHit(c.o))continue;const h=audit.test(c.o);if(h.hits.length)fragmentHits.push({t,id:c.id,p:p.toArray(),hits:h.hits});}
 if([114,120,270,360,380,390,400,795,900].includes(i))positions.push({t,state:S.physical,terminal:root.worldToLocal(S.terminalAt.getWorldPosition(V())).toArray()});
}
console.log(JSON.stringify({samples,meshCount:apparatus.length,shipAudit:audit.stats(),observed:obs.map(o=>o.name||o.parent?.name),apparatusCollisions:fixed.length,fragmentCollisions:fragmentHits.length,firstApparatus:fixed.slice(0,12),firstFragment:fragmentHits.slice(0,12),positions},null,2));
process.exit(fixed.length||fragmentHits.length?1:0)},10);
