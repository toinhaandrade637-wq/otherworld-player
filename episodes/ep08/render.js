'use strict';
let THREE,canvas,renderer,scene,camera,world,layout,sun,elapsed=0,dirty=true;
let obstacles=[],moves=[],focusPoint=null,geoCache=new Map(),materials=new Map(),textures={},backgrounds={},shadows=true,mono=false;
const clamp=(x,l,h)=>Math.max(l,Math.min(h,x)), PI=Math.PI, v3=(...v)=>new THREE.Vector3(...v);
function group(x=0,y=0,z=0,parent=world){let o=new THREE.Group();o.position.set(x,y,z);parent.add(o);return o}
function cached(cache,k,create){if(!cache.has(k)) cache.set(k,create());return cache.get(k)}
function paint(c,r=.58,m=0){return cached(materials,[c,r,m].join('|'),()=>new THREE.MeshStandardMaterial({color:c,roughness:r,metalness:m}))}
const finishes={
 steel:['#bdbdbb',.337,.88], chrome:['#ecebe6',.152,.974], brass:['#c99b5e',.32,.74], ivory:['#f4f0e9',.425,.042],orange:['#d35a23',.45,.03],
 oak:['#ffd29b',.82,0,'wood'],walnut:['#976041',.74,0,'wood'], linen:['#fff2da',.95,0,'cloth'],paper:['#fff7e7',.84],
 black:['#242930',.42,.15],porcelain:['#fffdf2',.15,0],concrete:['#e8e6df',.63,0,'stone'],rubber:['#29272b',.89], water:['#67a4ad',.18,.26]
};
function matOf(k){
 if(k?.isMaterial)return k;
 if(!finishes[k]&&!['glow','glass'].includes(k))return paint(k);
 return cached(materials,k,()=>{
  if(k==='glow')return new THREE.MeshBasicMaterial({color:0xfff7df,toneMapped:false});
  if(k==='glass')return lowIron08();
  const [color,roughness,metalness=0,f]=finishes[k];
  const m=new THREE.MeshStandardMaterial({color,roughness,metalness,...(textures[f]||{})});
  m.userData.finish=f==='cloth'?'textile':f==='wood'?'wood':f==='stone'?'limestone':k==='paper'?'paper':undefined;
  if(f)m.normalScale.setScalar(f==='cloth'?.36:f==='wood'?.46:.28);
  return m;
 });
}
function mesh(g,m,x,y,z,p=world){
 const o=new THREE.Mesh(g,matOf(m));o.position.set(x,y,z);o.castShadow=o.receiveShadow=!o.material.transparent&&!o.material.isMeshBasicMaterial;p.add(o);return o;
}
function roundGeom(w,h,d,r){
 const half=v3(w/2-r,h/2-r,d/2-r),g=new THREE.BoxGeometry(w,h,d,3,3,3);
 const p=g.attributes.position,n=g.attributes.normal,uv=g.attributes.uv;
 for(let i=0;i<p.count;i++){
  let a=v3().fromBufferAttribute(p,i),dir=v3().fromBufferAttribute(n,i),f=a.clone();
  for(const key of ['x','y','z'])a[key]=Math.sign(a[key])*(Math.abs(a[key])>half[key]+r*.6?half[key]+r:half[key]);
  let core=a.clone().clamp(half.clone().negate(),half),normal=a.clone().sub(core).normalize();
  a.copy(core).addScaledVector(normal,r);p.setXYZ(i,a.x,a.y,a.z);n.setXYZ(i,normal.x,normal.y,normal.z);
  uv.setXY(i,.5+(dir.x?-dir.x*a.z/d:(dir.z||1)*a.x/w),.5+(dir.y?-dir.y*a.z/d:a.y/h));
 }
 return g;
}
function box(x,y,z,w,h,d,m,b=0,p=world){
 const r=Math.min(b,w*.49,h*.49,d*.49),g=r>0?cached(geoCache,[w,h,d,r].join(','),()=>roundGeom(w,h,d,r)):cached(geoCache,'b',()=>new THREE.BoxGeometry());
 const o=mesh(g,m,x,y,z,p);if(!(r>0))o.scale.set(w,h,d);return o;
}
function cyl(x,y,z,r,h,m,t=r,p=world){
 let n=r<.06?12:r<.25?20:48;return mesh(cached(geoCache,'c'+[r,h,t],()=>new THREE.CylinderGeometry(t,r,h,n)),m,x,y,z,p)
}
function oval(x,y,z,a,b,c,m,p=world){
 let n=Math.max(a,b,c)<.075?10:Math.max(a,b,c)<.4?16:32;
 const o=mesh(cached(geoCache,'s'+n,()=>new THREE.SphereGeometry(1,n,n/2)),m,x,y,z,p);
 o.scale.set(a,b,c);return o
}
function rod(a,b,r,m,p=world){
 const mid=v3(...a).lerp(v3(...b),.5),dir=v3(...b).sub(v3(...a));
 const o=cyl(mid.x,mid.y,mid.z,r,dir.length(),m,r,p);o.quaternion.setFromUnitVectors(v3(0,1,0),dir.normalize());return o;
}
function paintCanvas(w,h,draw){
 const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return t;
}
function panel(x,y,z,w,h,text,fg='#ffffff',bg='#203040',p=world){
 let key=JSON.stringify([text,fg,bg,w/h]);
 const m=cached(materials,key,()=>{let W=768,H=clamp(Math.round(W*h/w),64,1024),map=paintCanvas(W,H,(c,W,H)=>{
  if(bg&&bg!=='transparent'){c.fillStyle=bg;c.fillRect(0,0,W,H)}
  let lines=String(text).split('\n'),font=' "Noto Sans CJK SC","Microsoft YaHei",sans-serif';c.font='500 100px'+font;
  c.font='500 '+Math.min(H*.74/lines.length,90*W/Math.max(...lines.map(t=>c.measureText(t).width),1))+'px'+font;
  c.textAlign='center';c.textBaseline='middle';c.fillStyle=fg;
  lines.forEach((t,i)=>c.fillText(t,W/2,H*(.48+(i-(lines.length-1)/2)*.87/lines.length)));
 });return new THREE.MeshBasicMaterial({map,transparent:!bg||bg==='transparent',side:THREE.DoubleSide,toneMapped:false})});
 return mesh(cached(geoCache,'p'+[w,h],()=>new THREE.PlaneGeometry(w,h)),m,x,y,z,p)
}
function shade(x,z,w,d,y=.006,p=world){
 let m=cached(materials,'shadow',()=>new THREE.MeshBasicMaterial({map:paintCanvas(128,128,c=>{
 let g=c.createRadialGradient(64,64,1,64,64,64);g.addColorStop(0,'#120d08a0');g.addColorStop(.48,'#24160f50');g.addColorStop(1,'#27180000');c.fillStyle=g;c.fillRect(0,0,128,128);
 }),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1}));
 const o=mesh(cached(geoCache,'sh',()=>new THREE.PlaneGeometry()),m,x,y,z,p);o.rotation.x=-PI/2;o.scale.set(w,d,1);return o
}
function light(x,y,z,c,i,d){let o=new THREE.PointLight(c,i,d);o.position.set(x,y,z);world.add(o);return o}
function motion(fn,o){if(o)o.userData.live=true;moves.push(fn)}
// Y bands are measured above the finished floor. Defaults are solid walls.
function block(x,z,w,d,bottom=0,top=3){
 const obstacle={x,z,w,d,bottom,top};obstacles.push(obstacle);return obstacle
}
function target(x,y,z,a,b){focusPoint={x,y,z,a,b}}
function skyTexture(mode){
 if(backgrounds[mode])return backgrounds[mode];
 let pic=textures.sky.image;
 // Keep a smaller backing store on the software path. Draw sky details
 // in source pixels so the horizon, sun disc and stars keep their scale.
 // The cloud dome samples the full panorama directly. Only use a
 // reduced sky source for legacy cube backgrounds in other venues.
 const W=renderer.cpu?2048:Math.min(pic.width,mode==='day'?4096:3072,renderer.capabilities.maxTextureSize);
 if(mode==='day'&&!renderer.cpu&&W===pic.width){textures.sky.mapping=THREE.EquirectangularReflectionMapping;return backgrounds[mode]=textures.sky}
 const t=paintCanvas(W,W/2,(c,w,h)=>{
  c.scale(W/3328,W/3328);w=3328;h=1664;
  c.drawImage(pic,0,0,w,h);
  if(mode==='night'){
   c.fillStyle='#142a56';c.globalCompositeOperation='multiply';c.fillRect(0,0,w,h);c.globalCompositeOperation='source-over';
   for(let i=1;i<1050;i++){c.fillStyle='rgba(249,250,255,'+(.4+.3*Math.cos(i))+')';c.fillRect((i*1.61803%1)*w,(i*753.54123%1)*h*.49,1,1)}
  }
  if(mode==='dusk'){
   const g=c.createLinearGradient(0,0,0,580);['#11254e','#395382','#917597','#e49d76','#ffc18a','#f7cba6'].forEach((x,i)=>g.addColorStop([0,.51,.72,.81,.875,1][i],x));c.fillStyle=g;c.fillRect(0,0,w,h);
   let x=(.5+Math.atan2(-1,-.19)/(2*PI))*w,y=.469*h;
   let s=c.createRadialGradient(x,y,2,x,y,225);
   ['#fffceb','#fffad5','#ffe286c0','#ffbd6395','#ff963f00'].forEach((x,i)=>s.addColorStop([0,.036,.04,.2,1][i],x));c.fillStyle=s;c.fillRect(0,0,w,h)
  }
 });t.mapping=THREE.EquirectangularReflectionMapping;return backgrounds[mode]=t
}
function room(opts){
 layout=opts;const {sky='day',sun:dir=[-12,8,6],ambient=1.3,intensity=2.4,span=15}=opts;
 scene.background=skyTexture(sky);scene.environment=radiance08(sky);
 scene.environmentIntensity=sky==='night'?.4:.49;
 scene.backgroundIntensity=sky==='day'?1.13:1.0;
 world.add(new THREE.HemisphereLight(sky==='night'?0xb4cefe:0xfffaff,sky==='night'?0xcb9e89:0xe2c09c,ambient));
 sun=new THREE.DirectionalLight(sky==='night'?0xb6d3ff:sky==='dusk'?0xffbc83:0xffe4c2,intensity);
 sun.position.set(...dir).normalize().multiplyScalar(span*2.4);sun.castShadow=shadows;
 Object.assign(sun.shadow.camera,{left:-span/2,right:span/2,top:span/2,bottom:-span/2,near:.1,far:span*5});sun.shadow.camera.updateProjectionMatrix();
 sun.shadow.mapSize.setScalar(shadows?(typeof fast!=='undefined'&&fast?768:innerWidth>900?2048:1024):512);sun.shadow.bias=-.00017;sun.shadow.normalBias=Math.min(.013,span*.00028);sun.shadow.radius=2.25;
 world.add(sun,sun.target);updateShadow08();
 if(sky==='day'&&(roomID==='station'||roomID==='class')&&!renderer.cpu){
  // Avoid a second 4k to cube conversion behind the depth-filling sky.
  scene.background=null;skyWindow08()
 }
}
function batch(){
 // Bake static opaque meshes into one indexed draw per material. Never bake moving roots or glass.
 const sets=new Map(),drop=new Set();world.updateMatrixWorld(true);
 // Keep the actor layer separate even when it shares cloth, glass or metal with the set.
 function visit(o,person=false){
  person=person||!!o.userData.performer;
  if(o.userData.live||!o.visible)return;
  if(o.isMesh&&o.material.userData?.lowIron&&!renderer.cpu)glaze08(o.material);
  if(o.isMesh&&!o.material.transparent&&!o.material.isShaderMaterial&&!o.isInstancedMesh&&!Array.isArray(o.material)&&o.geometry.attributes.normal&&!o.geometry.attributes.color&&(!o.material.map?.isCanvasTexture||o.material.userData.batch||o.material.map.userData.persistent)){
   const zone=layout.terminal?(o.matrixWorld.elements[14]>8.6?'street':o.matrixWorld.elements[14]<-2.99?'vehicle':'platform'):'';
   const k=o.material.uuid+'-'+o.castShadow+'-'+o.receiveShadow+zone+(person?'-cast':'');cached(sets,k,()=>[]).push(o)
  }
  o.children.forEach(c=>visit(c,person))
 }
 visit(world);
 for(const [key,items] of sets){
  if(items.length<2)continue;
  let n=0,l=0;for(const o of items){let g=o.geometry;n+=g.attributes.position.count;l+=g.index?.count??g.attributes.position.count}
  const pos=new Float32Array(n*3),norm=new Float32Array(n*3),uv=new Float32Array(n*2),idx=n>65535?new Uint32Array(l):new Uint16Array(l);
  // One per-piece tint survives batching without cloning a shader per tile.
  const vary=!renderer.cpu&&!key.endsWith('-cast')&&items[0].material.isMeshStandardMaterial;
  const color=vary?new Uint8Array(n*3):null;
  const tmp=v3(),nm=new THREE.Matrix3();let at=0,j=0;
  for(const o of items){
   let g=o.geometry,attrs=g.attributes,ct=attrs.position.count;nm.getNormalMatrix(o.matrixWorld);
   if(vary){
    const a=o.matrixWorld.elements;
    const seed=Math.round((a[12]*74541+a[13]*189333+a[14]*52221+ct)*71);
    const prng=rng08(seed),t=234+prng()*20;
    const r=Math.min(255,t+prng()*3),b=t-prng()*3;
    for(let k=at*3;k<(at+ct)*3;k+=3){color[k]=r;color[k+1]=t;color[k+2]=b}
   }
   for(let i=0;i<ct;i++){
    tmp.fromBufferAttribute(attrs.position,i).applyMatrix4(o.matrixWorld).toArray(pos,(at+i)*3);
    tmp.fromBufferAttribute(attrs.normal,i).applyNormalMatrix(nm).toArray(norm,(at+i)*3);
    if(attrs.uv){uv[(at+i)*2]=attrs.uv.getX(i);uv[(at+i)*2+1]=attrs.uv.getY(i)}
   }
   const flip=o.matrixWorld.determinant()<0;
   for(let k=0;k<(g.index?.count??ct);k++){
    let a=flip?Math.floor(k/3)*3+2-k%3:k;idx[j++]=at+(g.index?g.index.getX(a):a)
   }
   at+=ct;drop.add(o)
  }
  const g=new THREE.BufferGeometry();
  for(const [k,a,s] of [['position',pos,3],['normal',norm,3],['uv',uv,2]])g.setAttribute(k,new THREE.BufferAttribute(a,s));
  g.setIndex(new THREE.BufferAttribute(idx,1));
  let finish=items[0].material;
  if(vary){
   g.setAttribute('color',new THREE.BufferAttribute(color,3,true));
   const m=finish.clone();m.onBeforeCompile=finish.onBeforeCompile;m.vertexColors=true;
   m.color.multiplyScalar(255/244);finish=m
  }
  let o=mesh(g,finish,0,0,0);o.castShadow=items[0].castShadow;o.receiveShadow=items[0].receiveShadow;
  if(key.endsWith('-cast'))o.userData.performer=true;
 }
 for(const o of drop)o.visible=false;
 installFinishes08();
 lightStage08();
 layout.castLayer=[];layout.heads=[];
 world.traverse(o=>{
  if(o.userData.performer)layout.castLayer.push(o);
  if(o.userData.eyes)layout.heads.push(o)
 });
 // Scene visibility is a mask over the director's latest choice. Animating,
 // posing or switching shots while hidden updates the underlying choice.
 function gate(object,held){
  if(!object||object.userData.castGate)return;
  let staged=object.visible;
  object.userData.castGate=true;
  Object.defineProperty(object,'visible',{configurable:true,enumerable:true,
   get(){return staged&&(!empty08||held&&!held.lifted)===true},set(value){staged=!!value}})
 }
 layout.castLayer.forEach(o=>gate(o,null));
 for(const {entry,item,glow,base} of layout.carried||[])for(const o of [item,glow,base])gate(o,entry);
 layout.castRevision=0;
 renderer.shadowMap.needsUpdate=true;
}
function clearWorld(){
 if(world){
  const gm=new Set(),mm=new Set(materials.values()),maps=new Set();
  world.traverse(o=>{if(o.isInstancedMesh)o.dispose();if(o.geometry)gm.add(o.geometry);if(o.material)[].concat(o.material).forEach(m=>mm.add(m));if(o.shadow)o.shadow.dispose()});
  gm.forEach(g=>g.dispose());mm.forEach(m=>{if(m.map?.isCanvasTexture&&!m.map.userData.persistent)maps.add(m.map);if(m.isCanvasTexture)maps.add(m);m.dispose()});// Free the backing store of scene-local label and facade canvases now.
  // Do not release shared scans, the sky, or the stone finish across cuts.
  maps.forEach(t=>{
   t.dispose();
   if(!t.userData.persistent&&t.isCanvasTexture&&t.image){t.image.width=0;t.image.height=0}
  });
 }
 // Drop closures and references to the old cast before generating a new set.
 layout=null;sun=null;geoCache.clear();materials.clear();moves=[];obstacles=[];focusPoint=null;elapsed=0;
 scene=new THREE.Scene();world=new THREE.Group();scene.add(world);dirty=true
}
async function bootGraphics(){
 THREE=await import('../../assets/props/vendor/three-r170/three.module.min.js');
 canvas=document.getElementById('view');
 const gl=canvas.getContext('webgl2',{antialias:true,preserveDrawingBuffer:true,alpha:false,powerPreference:'high-performance'});
 if(!gl){
  renderer=(await import('./software.mjs?v=6')).software08(THREE,canvas);
  fast=true;shadows=false
 }else{
  renderer=new THREE.WebGLRenderer({canvas,context:gl,antialias:true,preserveDrawingBuffer:true,powerPreference:'high-performance'});
  const info=gl.getExtension('WEBGL_debug_renderer_info');
  if(info&&/swiftshader|llvmpipe/i.test(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)))fast=true;
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.shadowMap.autoUpdate=false;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.13;
 }
 camera=new THREE.PerspectiveCamera(57,1,.035,520);camera.rotation.order='YXZ';
 const load=async(url,srgb=true)=>{let t=await new THREE.TextureLoader().loadAsync(url);if(srgb)t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=4;return t};
 const fields=loadFields08();
 textures.sky=await load(renderer.cpu?'clouds-compact.webp?v=7':'clouds.webp?v=71');
 textures.lives=await Promise.all(Array.from({length:6},(_,k)=>load('stills/life'+k+'.webp?v=6')));
 await Promise.all([['stone','brushed_concrete'],['cloth','rough_linen'],['wood','oak_wood_planks']].map(async ([id,k])=>{
  const prefix='../ep01/v6/assets/pbr-v6/'+k+'_';
  try{const [normalMap,roughnessMap]=await Promise.all(['nor_gl','rough'].map(name=>load(prefix+name+'.jpg',false)));textures[id]={normalMap,roughnessMap}}
  catch(e){console.warn('材质降级',id,e)}
 }));
 await fields;
}
