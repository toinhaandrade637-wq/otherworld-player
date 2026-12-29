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
 const crypto=require('crypto'),hash=()=>crypto.createHash('sha256'),bytes=a=>Buffer.from(a.buffer,a.byteOffset,a.byteLength);
 const rows=[];
 for(let id of [1,2,3]){
   Q.selectStation(id,true);Q.game.seek((id-1)*180+8,{replay:true});Q.syncWorld(Q.game.currentState(),0);
   for(let face of ['A','B']){
     const G=Q.st[id-1][face].group;G.updateWorldMatrix(true,true);
     const hs=[],triangles=[];let n=0,instances=0;
     G.traverse(o=>{if(!o.isMesh)return;
       n++;const h=hash(),geo=o.geometry;
       h.update(bytes(geo.attributes.position.array));if(geo.index)h.update(bytes(geo.index.array));h.update(bytes(new Float64Array(o.matrixWorld.elements)));
       if(o.isInstancedMesh){h.update(bytes(o.instanceMatrix.array));instances+=o.count}
       hs.push(h.digest('hex'));triangles.push((geo.index?.count||geo.attributes.position.count)/3*(o.isInstancedMesh?o.count:1));
     });
     const row={id,face,meshes:n,instances,triangles:triangles.reduce((a,b)=>a+b,0),sha:hash().update(hs.sort().join('')).digest('hex')};
     console.log('GEOMETRY',JSON.stringify(row));rows.push(row);
   }
 }
 console.log('TOTAL',JSON.stringify(rows));
 process.exit(0)
}catch(e){console.error(e);process.exit(1)}},10);
