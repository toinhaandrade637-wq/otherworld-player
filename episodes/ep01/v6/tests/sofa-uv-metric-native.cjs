/* Actual authored sofa, real final Grade6/Cloth10 maps, native UV Jacobian.
 * No WebGL or visual/performance acceptance. */
'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const ep=path.resolve(process.env.EP01_NATIVE_ROOT||path.join(__dirname,'..')),source=process.env.EP01_WORLD_JS||path.join(ep,'src/world.js'),src=fs.readFileSync(source,'utf8');
const T=require(path.join(ep,'src/three.min.js')),L=require(path.join(ep,'src/layout.js')),C=require('@napi-rs/canvas');
global.window=global;global.document={createElement:()=>C.createCanvas(1,1)};
const cut=(a,b)=>{const i=src.indexOf(a),j=src.indexOf(b,i);assert(i>=0&&j>i,a);return src.slice(i,j);};
const helpers=cut('    function tclone(','    /* ---------- AI 三维模型')+cut('    function roundSlab(','    /* ================= 程序化贴图');
const hash=x=>crypto.createHash('sha256').update(x).digest('hex'),texDigest=t=>{if(!t)return null;const im=t.image;let a;if(ArrayBuffer.isView(im.data))a=im.data;else{const c=C.createCanvas(im.width,im.height),g=c.getContext('2d');g.drawImage(im,0,0);a=g.getImageData(0,0,c.width,c.height).data;}let bins=new Uint32Array(256);for(let i=1;i<a.length;i+=4)bins[a[i]]++;const q=v=>{let n=0;for(let i=0;i<256;i++){n+=bins[i];if(n>=v*a.length/4)return i/255;}return 1;};return{sha:hash(a),size:[im.width,im.height],repeat:t.repeat.toArray(),colorSpace:t.colorSpace,greenQuantiles:[.05,.5,.95].map(q)};};
function measure(o,tile){
 const g=o.geometry,a=g.attributes.position,N=g.attributes.normal,U=g.attributes.uv,ix=g.index,ids=ix?Array.from(ix.array):Array.from({length:a.count},(_,i)=>i),h=crypto.createHash('sha256'),m=o.material,rows=[];
 for(const j of ids)h.update(Buffer.from(new Float32Array([a.getX(j),a.getY(j),a.getZ(j),N.getX(j),N.getY(j),N.getZ(j),g.attributes.color?.getX(j)||0,g.attributes.color?.getY(j)||0,g.attributes.color?.getZ(j)||0]).buffer));
 for(let i=0;i<ids.length;i+=3){
  const ps=[0,1,2].map(j=>new T.Vector3().fromBufferAttribute(a,ids[i+j])),uv=[0,1,2].map(j=>{let p=new T.Vector2().fromBufferAttribute(U,ids[i+j]);return p.multiply(new T.Vector2(...tile));});
  const e=ps[1].clone().sub(ps[0]),f=ps[2].clone().sub(ps[0]),n=e.clone().cross(f),pa=n.length()/2;if(pa<1e-12)continue;
  const du=uv[1].clone().sub(uv[0]),dv=uv[2].clone().sub(uv[0]),x=e.length(),fx=e.dot(f)/x,fy=n.length()/x,jx=du.clone().divideScalar(x),jy=dv.addScaledVector(jx,-fx).divideScalar(fy),det=jx.cross(jy),trace=jx.lengthSq()+jy.lengthSq(),largest=Math.sqrt(Math.max(0,(trace+Math.sqrt(Math.max(0,trace*trace-4*det*det)))/2)),small=largest?Math.abs(det)/largest:0;
  rows.push({i:i/3,localY:(ps[0].y+ps[1].y+ps[2].y)/3,area:pa,ratio:Math.abs(det),anisotropy:small?largest/small:Infinity,small,large:largest,normalY:Math.abs(n.y)/n.length()});
 }
 function stats(a){if(!a.length)return{n:0};const w=a.reduce((n,x)=>n+x.area,0),q=(key,r)=>{let s=0;for(const row of a.slice().sort((a,b)=>a[key]-b[key])){s+=row.area;if(s>=w*r)return row[key];}return a.at(-1)[key];};return{n:a.length,area:w,min:Math.min(...a.map(x=>x.ratio)),max:Math.max(...a.map(x=>x.ratio)),low:a.filter(x=>x.ratio<.4).length,high:a.filter(x=>x.ratio>2).length,collapsed:a.filter(x=>x.ratio<1e-6).length,areaRatioAw:[.05,.5,.95].map(r=>q('ratio',r)),principalSmallAw:[.05,.5,.95].map(r=>q('small',r)),principalLargeAw:[.05,.5,.95].map(r=>q('large',r)),anisotropyAw:[.05,.5,.95].map(r=>q('anisotropy',r))};}
 return{name:o.name,positionNormalColorSHA:h.digest('hex'),matrix:o.matrixWorld.elements,vertices:a.count,triangles:ids.length/3,all:stats(rows),vertical:stats(rows.filter(x=>x.normalY<.35)),horizontal:stats(rows.filter(x=>x.normalY>.9)),cap:/sofaUpholsteryBase|sofaTailoredBackPanel/.test(o.name)?stats(rows.filter(x=>x.i>=ids.length/3-96)):null,body:/sofaUpholsteryBase|sofaTailoredBackPanel/.test(o.name)?stats(rows.filter(x=>x.i<ids.length/3-96)):null,upper:o.name==='sofaUpholsterySeat'?stats(rows.filter(x=>x.localY>0)):null,lower:o.name==='sofaUpholsterySeat'?stats(rows.filter(x=>x.localY<=0)):null,material:{name:m.name,color:m.color.toArray(),roughness:m.roughness,metalness:m.metalness,normalScale:m.normalScale?.toArray(),map:texDigest(m.map),normal:texDigest(m.normalMap),rough:texDigest(m.roughnessMap),sheenColor:texDigest(m.sheenColorMap),sheenRough:texDigest(m.sheenRoughnessMap),sheen:m.sheen,specularIntensity:m.specularIntensity}};
}
const floorSection=cut('    const floor=plane(16,9','    // 装饰柜墙（-Z，混凝土）');
const rugSection=cut('    /* ================= 地毯 ================= */','    /* ================= Upholstered furniture');
const sofaSection=cut('    /* ================= Upholstered furniture','    /* ================= 茶几区');
async function textures(){
 const TX={};for(const [prefix,name] of Object.entries({floor:'board',carpet:'dirty_carpet',hessian:'hessian_380',linen:'rough_linen'}))for(const [k,suffix] of Object.entries({Color:'diff',Normal:'nor_gl',Rough:'rough'})){
  const im=await C.loadImage(path.join(ep,'assets/pbr-v6/'+name+'_'+suffix+'.jpg')),t=new T.Texture(im);t.colorSpace=k==='Color'?T.SRGBColorSpace:T.NoColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;TX['v6'+prefix+k]=t;
 }
 TX.rug2=new T.Texture(await C.loadImage(path.join(ep,'assets/tex/rug2.jpg')));return TX;
}
async function run(query){
 global.location={search:query};
 const root=new T.Group(),TX=await textures(),L=require(path.join(ep,'src/layout.js'));
 new Function('T','L','root','TX',`const PI=Math.PI,ob=id=>L.OBSTACLES.find(o=>o.id===id);\n${helpers}\n${floorSection}\n${rugSection}\n${sofaSection}`)(T,L,root,TX);
 root.updateMatrixWorld(true);
 require(path.join(ep,'src/visual-grade6-textiles.js'));const renderer={capabilities:{getMaxAnisotropy:()=>16}},scene=new T.Scene(),world={root},report=EP01ReferenceTextiles6.apply(T,world,scene,renderer,{cabinet:false});assert(report.ok);
 require(path.join(ep,'src/sofa-cloth10.js'));const cloth=EP01SofaCloth10.apply(T,world,scene,renderer,{probe:false});assert(cloth.ok);
 const rows=[],unchanged=crypto.createHash('sha256');let unchangedCount=0;
 root.traverse(o=>{
  if(!o.isMesh)return;
  if(/^(sofaUpholstery(?:Seat|Base)|sofaTailoredBackPanel|sofaSeatLoadEndBridge|sofaBlueGrayDrapedWovenThrow)/.test(o.name))rows.push(measure(o,[.18,.18]));
  if(!/^(sofaUpholstery(?:Seat|Base)|sofaTailoredBackPanel)/.test(o.name)){
   unchangedCount++;unchanged.update(JSON.stringify([o.name,o.matrixWorld.elements,o.material.name,o.material.color?.toArray(),o.material.roughness,o.material.metalness]));
   for(const [k,a] of Object.entries(o.geometry.attributes)){unchanged.update(k);unchanged.update(Buffer.from(a.array.buffer,a.array.byteOffset,a.array.byteLength));}if(o.geometry.index)unchanged.update(Buffer.from(o.geometry.index.array.buffer));
  }
 });
 require(path.join(ep,'src/physical-space.js'));const occ=new EP01PhysicalSpace.SceneOccupancy(T,world),occupancy=[];
 for(const mode of ['human','micro']){
  const step=mode==='human'?.08:.04,r=mode==='human'?.19:.012,bits=[];
  for(let x=-5.3;x<=-1.1;x+=step)for(let z=-2.3;z<=2.3;z+=step)bits.push(occ.test([x,z],r,mode)?1:0);
  occupancy.push({mode,samples:bits.length,clear:bits.reduce((a,b)=>a+b,0),sha:hash(Buffer.from(bits))});
 }
 return {rows,unchangedHash:unchanged.digest('hex'),unchangedCount,occupancy,physicalDrape:root.getObjectByName('sofaBlueGrayDrapedWovenThrow').userData.physicalDrape};
}
(async()=>{const baseline=await run('?sofaUV=legacy');if(process.env.BASELINE_ONLY==='1'){console.log(JSON.stringify({baseline}));return;}const candidate=await run(''),explicit=await run('?sofaUV=metric');assert.deepEqual(candidate,explicit,'default exactly equals verified metric chart');
 assert.equal(baseline.unchangedHash,candidate.unchangedHash);assert.equal(baseline.unchangedCount,candidate.unchangedCount);assert.deepEqual(baseline.occupancy,candidate.occupancy);assert.deepEqual(baseline.physicalDrape,candidate.physicalDrape);
 assert.equal(baseline.rows.length,candidate.rows.length);
 for(let i=0;i<baseline.rows.length;i++){
  const a=baseline.rows[i],b=candidate.rows[i];assert.equal(a.name,b.name);assert.equal(a.positionNormalColorSHA,b.positionNormalColorSHA);assert.equal(a.triangles,b.triangles);assert.deepEqual(a.material,b.material);assert.deepEqual(a.matrix,b.matrix);
  if(a.cap){assert.equal(b.cap.collapsed,0);assert(b.cap.min>.9999&&b.cap.max<1.0001);assert(b.body.areaRatioAw[1]>.98&&b.body.areaRatioAw[1]<1.02);assert(b.all.anisotropyAw[2]<1.75);}
  if(a.upper){assert(a.upper.anisotropyAw[2]>13);assert(b.upper.anisotropyAw[2]<1.7);assert(b.all.min>.8&&b.all.max<1.4);}
 }
 assert.equal(baseline.rows.reduce((s,r)=>s+(r.cap?.collapsed||0),0),144);
 console.log(JSON.stringify({scope:'exact authored sofa/floor/rug and actual Grade6/Cloth10 generated material maps, UV metric native area/principal stretch; no GPU',sourceSHA:hash(src),baseline,candidate},null,2));})().catch(e=>{console.error(e);process.exitCode=1;});
