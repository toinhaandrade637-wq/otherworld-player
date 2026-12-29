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
 const fs=require('fs'),crypto=require('crypto'),rows=[];
 for(let face of ['A','B']){
 Q.loadStation(1);const G=Q.st[0][face].group,anchors=Q.st[0][face].anchors;G.updateWorldMatrix(true,true);
 const low=[],other=[],p=G.getObjectByName('V2 continuous coastal bedrock').geometry.attributes.position;
 G.traverse(o=>{if(!o.isMesh||o.name==='V2 continuous coastal bedrock')return;const geo=o.geometry;if(!geo?.attributes.position)return;
 const P=geo.attributes.position,box=geo.boundingBox||(()=>{geo.computeBoundingBox();return geo.boundingBox;})();
 const local=new THREE.Matrix4().copy(G.matrixWorld).invert().multiply(o.matrixWorld),h=crypto.createHash('sha256');
 // Hash every complete actual mesh entirely below z=81m. Instanced objects
 // hash each physical placement separately; animated/static world transform
 // must match the same V45 state at initial load.
 const bytes=a=>Buffer.from(a.buffer,a.byteOffset,a.byteLength);
 h.update(bytes(P.array));if(geo.index)h.update(bytes(geo.index.array));
 if(o.isInstancedMesh){const m=new THREE.Matrix4();for(let i=0;i<o.count;i++){o.getMatrixAt(i,m);const m2=m.clone().premultiply(local);const b=box.clone().applyMatrix4(m2);if(b.max.z<=81)low.push(crypto.createHash('sha256').update(h.copy().digest()).update(bytes(new Float64Array(m2.elements))).digest('hex'));}}
 else{const b=box.clone().applyMatrix4(local);if(b.max.z<=81)low.push(h.update(bytes(new Float64Array(local.elements))).digest('hex'));}
 });
 const v=anchors.v42Cliff;
 if(v.drapeMissing!==0||v.drapeOffsetError>1e-5)throw Error('Scan reproject failed '+JSON.stringify({face,v}));
 rows.push({face,terrainVertices:p.count,lowMeshes:low.length,lowHash:crypto.createHash('sha256').update(low.sort().join('')).digest('hex'),cliff:v});
 }
 console.log(JSON.stringify(rows));if(process.env.OUT)fs.writeFileSync(process.env.OUT,JSON.stringify(rows));process.exit(0)
}catch(e){console.error(e);process.exit(1)}},30);
