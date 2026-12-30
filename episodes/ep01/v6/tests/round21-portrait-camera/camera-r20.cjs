const fs=require('fs'),path=require('path'),assert=require('assert/strict'),C=require('@napi-rs/canvas');
const p=path.join(process.env.FROZEN,'episodes/ep01/v6'),main=fs.readFileSync(p+'/src/main.js','utf8'),T=require(p+'/src/three.min.js');
const read=f=>fs.readFileSync(path.resolve(p,f),'utf8');global.window=global;global.THREE=T;global.Path2D=C.Path2D;global.location={search:''};global.addEventListener=()=>{};global.document={createElement:t=>{assert.equal(t,'canvas');return C.createCanvas(1,1)},addEventListener:()=>{}};
function load(f){new Function('module','exports',read(f))(undefined,undefined)}
for(const a of read('index.html').matchAll(/<script src="([^"?]+)(?:\?[^"]*)?"/g)){let f=a[1];if(/(?:three.min|main|rect-area-ltc-r159)\.js$/.test(f))continue;load(f);}
const L=EP01Layout,Space=EP01Space,Story=EP01Story;
(async()=>{
const TX={},names=eval(main.match(/const TEX_FILES = (\[[\s\S]*?\]);/)[1]),more=eval('('+main.match(/const MORE_TEX=(\{[^\n]+\});/)[1]+')');
for(const [label,key] of Object.entries({floor:'board',oak:'oak_wood_planks',linen:'rough_linen',carpet:'dirty_carpet',concrete:'brushed_concrete',hessian:'hessian_380'}))for(const [type,suffix] of Object.entries({Color:'diff',Normal:'nor_gl',Rough:'rough'}))more['v6'+label+type]='assets/pbr-v6/'+key+'_'+suffix+'.jpg';
for(const m of main.matchAll(/MORE_TEX\.([A-Za-z0-9_]+)='([^']+)'/g))more[m[1]]=m[2];
for(let n of [...names,...Object.keys(more)]){let f=more[n]||'assets/tex/'+n+'.jpg';let im=await C.loadImage(path.resolve(p,f));let tex=new T.Texture(im);tex.colorSpace=/Normal|Rough/.test(n)?T.NoColorSpace:T.SRGBColorSpace;tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.anisotropy=4;TX[n]=tex;}
const scene=new T.Scene(),camera=new T.PerspectiveCamera(60,800/450,.012,80),localSun=new T.DirectionalLight(0xfff1db,.7);scene.add(new T.HemisphereLight(0xfffbf4,0x695c50,.30),new T.DirectionalLight(0xfff5e8,1.4),localSun,new T.DirectionalLight(0xbdd0e0,.12),new T.PointLight(0xffd7a2,10),new T.PointLight(0xffcf94,3.4));const deskLight=new T.PointLight(0xffd39a,2.4);deskLight.name='EP01DeskLanternBulbLight';scene.add(deskLight);
let ratio=1;const renderer={capabilities:{getMaxAnisotropy:()=>16},shadowMap:{autoUpdate:false,needsUpdate:true},domElement:{width:800,height:450,addEventListener(){},focus(){}},setPixelRatio(v){ratio=v;this.domElement.width=Math.floor(800*v);this.domElement.height=Math.floor(450*v)},getPixelRatio(){return ratio}};
global.self=global; const {pathToFileURL}=require('url');
global.fetch=async url=>{let b=fs.readFileSync(path.join(p,'assets/models',String(url).split('/').at(-1)));return {ok:true,status:200,json:async()=>JSON.parse(b.toString()),arrayBuffer:async()=>b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength)}};
const vendor=path.join(p,'src/vendor'),transport=await import(pathToFileURL(vendor+'/cat-retarget-transport.js').href),raw=Buffer.from(await transport.loadCatRetargetTransport('assets/models/'));
const chunks=[];for(let i=12;i<raw.length;){let n=raw.readUInt32LE(i),type=raw.readUInt32LE(i+4);chunks.push({type,bytes:raw.subarray(i+8,i+8+n)});i+=8+n}
const j=JSON.parse(chunks[0].bytes.toString('utf8').trim());const catSource=JSON.parse(JSON.stringify(j));delete j.materials;delete j.textures;delete j.images;delete j.samplers;for(let m of j.meshes)for(let a of m.primitives)delete a.material;let json=Buffer.from(JSON.stringify(j));let pad=(4-json.length%4)%4;if(pad)json=Buffer.concat([json,Buffer.alloc(pad,32)]);chunks[0].bytes=json;const head=Buffer.alloc(12);head.writeUInt32LE(0x46546c67);head.writeUInt32LE(2,4);head.writeUInt32LE(12+chunks.reduce((n,c)=>n+8+c.bytes.length,0),8);const geom=Buffer.concat([head,...chunks.flatMap(c=>{let h=Buffer.alloc(8);h.writeUInt32LE(c.bytes.length);h.writeUInt32LE(c.type,4);return[h,c.bytes]})]);global.__nativeGeometry=()=>geom.buffer.slice(geom.byteOffset,geom.byteOffset+geom.byteLength);
const catfile=vendor+'/rigged-cat-short-hair-v37-paper-candidate.js',source=fs.readFileSync(catfile,'utf8').replace(/from '(\.\/[^']+)'/g,(_,x)=>"from '"+new URL(x,pathToFileURL(catfile)).href+"'").replace('await loadCatRetargetTransport(base)','globalThis.__nativeGeometry()');const cat=await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));const catLoader=await cat.loadCat(),bin=chunks.find(c=>c.type===0x004e4942).bytes,matDef=catSource.materials[catSource.meshes[0].primitives[0].material??0]||catSource.materials[0];async function catTexture(info,srgb){if(!info)return null;let tex=catSource.textures[info.index],img=catSource.images[tex.source],bv=catSource.bufferViews[img.bufferView],start=bv.byteOffset||0;let decoded=await C.loadImage(bin.subarray(start,start+bv.byteLength));let out=new T.Texture(decoded);out.flipY=false;out.colorSpace=srgb?T.SRGBColorSpace:T.NoColorSpace;out.needsUpdate=true;return out;}const cmap=await catTexture(matDef.pbrMetallicRoughness?.baseColorTexture,true),cnorm=await catTexture(matDef.normalTexture,false);if(!cmap)throw Error('actual native cat image unavailable');global.EP01RiggedCat={build(Three){const rig=catLoader.build(Three);rig.group.traverse(o=>{if(o.isSkinnedMesh){o.material.map=cmap;o.material.normalMap=cnorm;}});return rig}};
const world=buildEP01World(T,L,TX);scene.add(world.root);const hooks=world.hooks;const stageView=EP01StageView.create(T,L,Story,world,TX);stageView.thirdView?.bind?.(stageView,world);
EP01VisualGrade.apply(T,world,scene,renderer,{textures:TX,stage:stageView.stage});EP01TabbyDomestic.apply(T,world);console.error('world grade built');
EP01VisualGrade3.apply(T,world,scene,renderer,{stage:stageView.stage});hooks.deskLamp?.bindLight(deskLight);
EP01ResidentialDetailGrade.apply(T,world,scene,renderer);EP01DoorEmblemV4.apply(T,world,{clearancePulls:false});EP01DoorRecessedPull.apply(T,world);
EP01ReferenceFinish5.apply(T,world,scene,renderer);EP01ReferenceTextiles6.apply(T,world,scene,renderer,{cabinet:false});EP01Envelope7.apply(T,world,scene,renderer,{woven:false,concrete:true,floor:true});
EP01DistantCityScale.apply(T,world,scene,camera);EP01RugArtwork9.apply(T,world,scene,renderer,{source:TX.rug2});EP01SofaCloth10.apply(T,world,scene,renderer,{probe:false,stage:stageView.stage,localSun});
EP01MicroContact.create(T,scene,world,stageView,Story,L).attach();EP01MicroLook.apply(T,stageView);EP01PropConstruction.apply(T,world,stageView,Story);EP01SofaGlass.mount(T,world,stageView.foil);EP01Residence.fitOut(T,world,stageView,TX);world.root.updateMatrixWorld(true,true);
const functions=main.slice(main.indexOf('  let deskBoxes=null;'),main.indexOf('  function refreshWalk()')).replace('  const actorCamera=new window.EP01ActorCamera.ActorCamera(T,roomOccupancy.meshes,stageView.stage,hooks.cat);','').replace('()=>{dirty=true;refreshWalk()}','()=>{}');
const ctx=new Function('T','L','Space','Story','camera','renderer','world','hooks','stageView','walkView',functions+';return {walkView,roomOccupancy,entryDoorView,entrySurvey};')(T,L,Space,Story,camera,renderer,world,hooks,stageView,null);
const {walkView:w,roomOccupancy:o,entryDoorView:d}=ctx;const quality=EP01GraphicsQuality.create({renderer,viewport:()=>({width:800,height:450}),devicePixelRatio:()=>1,deterministic:true});

const shotLens=new Function('q',main.slice(main.indexOf('  function storyLens(q){')+'  function storyLens(q){'.length,main.indexOf('  function applyStoryCamera(q)')).trim().replace(/}\s*$/,''));
const actorCamera=new EP01ActorCamera.ActorCamera(T,o.meshes,stageView.stage,hooks.cat);
const desc=(m,g)=>{for(let a=m;a;a=a.parent)if(a===g)return true;return false},visible=m=>{for(let a=m;a;a=a.parent)if(!a.visible)return false;return true};
const opaque=m=>!m.userData?.nonSolidDecal&&(Array.isArray(m.material)?m.material:[m.material]).some(x=>x&&x.visible!==false&&(!x.transparent||x.opacity>.45)&&!(x.transmission>.3));
let catSkin;hooks.cat.traverse(x=>{if(x.isSkinnedMesh)catSkin=x});if(!catSkin)throw Error('native cat missing');
const label=m=>m.name||m.parent?.name||m.material?.name||m.geometry?.type;
const res=[];
function setCamera(q,id){const c=L.CAMERAS.find(x=>x.id===id);if(!c)throw Error(id);world.ceiling.visible=!c.hideCeiling;camera.position.set(...c.pos);let at=new T.Vector3(...c.target);camera.fov=c.fov||55;camera.near=c.near??(c.group==='贴地'?.0003:.045);if(id==='carrier_watch'&&q.directorCamera){camera.position.set(...q.directorCamera.pos);at.set(...q.directorCamera.target);camera.fov=q.directorCamera.fov;camera.near=.0003}if(id==='procession'){let t=q.t,id=t<403?'aye':t<495?'zhou':t<1005?'cheng':t<1565?'chen':'ji',yaw=t<52?-.82:t<495?-1.06:t<630?-.68:Math.PI+.38;let path=actorCamera.frame(stageView.actors[id],{...q.players[id],yaw},.164,.028);if(path){camera.position.copy(path.pos);at.copy(path.at);at.y+=.012;}}
camera.lookAt(at);camera.updateProjectionMatrix();camera.updateMatrixWorld(true);return at}
let meshes=[];
function buildMeshList(){meshes=[];scene.updateMatrixWorld(true);scene.traverse(m=>{if(!m.isMesh||!visible(m)||!m.geometry?.attributes?.position||m.userData?.nonSolidDecal)return;let b=new T.Box3().setFromObject(m,true);if(!b.isEmpty())meshes.push({m,b,opaque:opaque(m)});});}
const ray=new T.Raycaster(),P=new T.Vector3();
function probe(g,aspect=16/9){let parts=meshes.filter(x=>desc(x.m,g));if(!parts.length)return{visibleTargetMeshes:0};const points=[];for(let row of parts){const m=row.m,geo=m.geometry,v=geo.attributes.position,idx=geo.index,tri=Math.floor((idx?.count||v.count)/3),count=Math.min(tri,g===stageView.shoes.chengR.prop?24:g===stageView.key?3:g===hooks.cat?24:4);for(let k=0;k<count;k++){const i= Math.floor((k+.5)*tri/count)*3;let v0=new T.Vector3(),v1=new T.Vector3(),v2=new T.Vector3();m.getVertexPosition(idx?idx.getX(i):i,v0);m.getVertexPosition(idx?idx.getX(i+1):i+1,v1);m.getVertexPosition(idx?idx.getX(i+2):i+2,v2);points.push(v0.add(v1).add(v2).multiplyScalar(1/3).applyMatrix4(m.matrixWorld));}}
camera.aspect=aspect;camera.updateProjectionMatrix();let tally={samples:points.length,onscreen:0,nearClipped:0,clear:0,transparentForeground:0,occluders:{},transparent:{}};const eye=camera.position.clone();for(let p of points){let z=p.clone().applyMatrix4(camera.matrixWorldInverse).z,n=p.clone().project(camera);if(-z<camera.near){tally.nearClipped++;continue}if(Math.abs(n.x)>1||Math.abs(n.y)>1||n.z>1)continue;tally.onscreen++;const dir=p.clone().sub(eye),len=dir.length();ray.set(eye,dir.normalize());ray.near=camera.near/Math.max(.001,-z/len);ray.far=len+.00005;const candidates=meshes.filter(x=>!desc(x.m,g)&&ray.ray.intersectsBox(x.b)).map(x=>x.m),hits=ray.intersectObjects(candidates,false).filter(h=>h.distance<len-.00005),block=hits.find(h=>opaque(h.object));if(block){const k=label(block.object);tally.occluders[k]=(tally.occluders[k]||0)+1}else{tally.clear++;if(hits.length){tally.transparentForeground++;const k=label(hits[0].object);tally.transparent[k]=(tally.transparent[k]||0)+1}}}
return tally}
const get=n=>world.root.getObjectByName(n),v=stageView,a=v.actors;

function cameraClearance(){const eye=camera.position,inside=[],near={};let shortest=Infinity;let axes=[[1,.12,.31],[-1,-.12,-.31],[.23,1,.16],[-.23,-1,-.16],[.34,.14,1],[-.34,-.14,-1]];for(let row of meshes.filter(x=>x.opaque&&x.b.containsPoint(eye))){const m=row.m,mats=Array.isArray(m.material)?m.material:[m.material],side=mats.map(x=>x.side);mats.forEach(x=>x.side=T.DoubleSide);let odds=[],counts=[];for(let axis of axes){ray.set(eye,new T.Vector3(...axis).normalize());ray.near=.000001;ray.far=2;let hits=ray.intersectObject(m,false),distinct=[];for(let h of hits)if(!distinct.length||Math.abs(h.distance-distinct.at(-1))>.000001)distinct.push(h.distance);counts.push(distinct.length);odds.push(distinct.length%2);if(distinct.length)shortest=Math.min(shortest,distinct[0]);}mats.forEach((x,i)=>x.side=side[i]);if(odds.every(x=>x===1))inside.push({mesh:label(m),counts});else if(odds.some(x=>x===1))near[label(m)]=counts;}
return {insideClosedParityCandidates:inside,ambiguousOpenSurfaceParity:near,minRayExitOfContainingBounds:Number.isFinite(shortest)?shortest:null,near:camera.near}}



const r20=[
[1287.999,null,{chip:v.chipGroups[2],cat:hooks.cat}],
[1288.001,null,{shoe:v.shoes.chengR.prop,cheng:a.cheng,aye:a.aye}],
[1289.999,null,{shoe:v.shoes.chengR.prop,cheng:a.cheng,aye:a.aye}],
[1290.001,null,{chip:v.chipGroups[2],cat:hooks.cat}],
[1367.999,null,{chip:v.chipGroups[2],cat:hooks.cat}],
[1368.001,null,{shoe:v.shoes.chengR.prop,cheng:a.cheng,aye:a.aye}],
[1369.94,null,{shoe:v.shoes.chengR.prop,cheng:a.cheng,aye:a.aye}],
[1371.999,null,{shoe:v.shoes.chengR.prop,cheng:a.cheng,aye:a.aye}],
[1372.001,null,{chip:v.chipGroups[2],cat:hooks.cat}],
[1766.9,'green_key',{key:v.key,lock:get('actual-keyed-lock-bore'),lin:a.lin}],
[1766.9,'lock_focus',{key:v.key,lock:get('actual-keyed-lock-bore'),lin:a.lin}],
[1767.3,'green_key',{key:v.key,lock:get('actual-keyed-lock-bore'),lin:a.lin}],
[1767.3,'lock_focus',{key:v.key,lock:get('actual-keyed-lock-bore'),lin:a.lin}],
[1796.9,'seal',{palm:get('palm_chen'),aye:a.aye}],
[1796.9,'seal_group',{palm:get('palm_chen'),aye:a.aye}],
[1799.6,'seal_group',{palm:get('palm_chen'),chen:a.chen}],
[1800,'seal',{...Object.fromEntries(Story.order.map(id=>[id,get('palm_'+id)])),chen:a.chen}],
[1800,'seal_group',{...Object.fromEntries(Story.order.map(id=>[id,get('palm_'+id)])),chen:a.chen}]
];
for(let [t,preset,things] of r20){let q=Story.sample(t);v.render(q);scene.updateMatrixWorld(true);catSkin.skeleton.update();const id=preset||shotLens(q),at=setCamera(q,id);buildMeshList();let rows={};for(let [key,g] of Object.entries(things))rows[key]={wide:probe(g),portrait:probe(g,390/844)};let room=cameraClearance();res.push({t,id,sourceShot:shotLens(q),camera:camera.position.toArray(),target:at.toArray(),near:camera.near,room,rows});console.error(JSON.stringify({t,id,room,rows}));fs.writeFileSync(process.env.OUT,JSON.stringify({scope:'frozen exact current R20 working source plus isolated director cut and optional lock/seal named camera presets; actual native full world, source images, dark default structural cat, 14mm pile; finite actual external rays not browser/WebGL',res},null,2));}
})();