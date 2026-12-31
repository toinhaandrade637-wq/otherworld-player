/* Actual desk source, final Grade5 stone maps, native UV Jacobian.
 * No WebGL or visual/performance acceptance. */
'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const ep=path.resolve(process.env.EP01_NATIVE_ROOT||path.join(__dirname,'..')),source=process.env.EP01_WORLD_JS||path.join(ep,'src/world.js'),src=fs.readFileSync(source,'utf8');
const T=require(path.join(ep,'src/three.min.js')),L=require(path.join(ep,'src/layout.js')),C=require('@napi-rs/canvas');
global.window=global;global.document={createElement:()=>C.createCanvas(1,1)};
const cut=(a,b)=>{const i=src.indexOf(a),j=src.indexOf(b,i);assert(i>=0&&j>i,a);return src.slice(i,j);};
const helpers=cut('    function tclone(','    /* ---------- AI 三维模型')+cut('    function roundSlab(','    /* ================= 程序化贴图');
const section=cut("      const d = ob('desk');","      // Retire the damaged monolithic AI reconstruction");
const hash=x=>crypto.createHash('sha256').update(x).digest('hex'),texDigest=t=>{if(!t)return null;const im=t.image;let a;if(im.data)a=im.data;else{const c=C.createCanvas(im.width,im.height),g=c.getContext('2d');g.drawImage(im,0,0);a=g.getImageData(0,0,c.width,c.height).data;}let bins=new Uint32Array(256);for(let i=1;i<a.length;i+=4)bins[a[i]]++;const q=v=>{let n=0;for(let i=0;i<256;i++){n+=bins[i];if(n>=v*a.length/4)return i/255;}return 1;};return{sha:hash(a),size:[im.width,im.height],repeat:t.repeat.toArray(),colorSpace:t.colorSpace,greenQuantiles:[.05,.5,.95].map(q)};};
function measure(o,tile){
 const g=o.geometry,a=g.attributes.position,N=g.attributes.normal,U=g.attributes.uv,ix=g.index,ids=ix?Array.from(ix.array):Array.from({length:a.count},(_,i)=>i),h=crypto.createHash('sha256'),m=o.material,rows=[];
 for(const j of ids)h.update(Buffer.from(new Float32Array([a.getX(j),a.getY(j),a.getZ(j),N.getX(j),N.getY(j),N.getZ(j),g.attributes.color?.getX(j)||0,g.attributes.color?.getY(j)||0,g.attributes.color?.getZ(j)||0]).buffer));
 for(let i=0;i<ids.length;i+=3){
  const ps=[0,1,2].map(j=>new T.Vector3().fromBufferAttribute(a,ids[i+j])),uv=[0,1,2].map(j=>{let p=new T.Vector2().fromBufferAttribute(U,ids[i+j]);return p.multiply(new T.Vector2(...tile));});
  const e=ps[1].clone().sub(ps[0]),f=ps[2].clone().sub(ps[0]),n=e.clone().cross(f),pa=n.length()/2;if(pa<1e-12)continue;
  const du=uv[1].clone().sub(uv[0]),dv=uv[2].clone().sub(uv[0]),x=e.length(),fx=e.dot(f)/x,fy=n.length()/x,jx=du.clone().divideScalar(x),jy=dv.addScaledVector(jx,-fx).divideScalar(fy),det=jx.cross(jy),trace=jx.lengthSq()+jy.lengthSq(),largest=Math.sqrt(Math.max(0,(trace+Math.sqrt(Math.max(0,trace*trace-4*det*det)))/2)),small=largest?Math.abs(det)/largest:0;
  rows.push({area:pa,ratio:Math.abs(det),anisotropy:small?largest/small:Infinity,small,large:largest,normalY:Math.abs(n.y)/n.length()});
 }
 function stats(a){if(!a.length)return{n:0};const w=a.reduce((n,x)=>n+x.area,0),q=(key,r)=>{let s=0;for(const row of a.slice().sort((a,b)=>a[key]-b[key])){s+=row.area;if(s>=w*r)return row[key];}return a.at(-1)[key];};return{n:a.length,area:w,min:Math.min(...a.map(x=>x.ratio)),max:Math.max(...a.map(x=>x.ratio)),low:a.filter(x=>x.ratio<.4).length,high:a.filter(x=>x.ratio>2).length,collapsed:a.filter(x=>x.ratio<1e-6).length,areaRatioAw:[.05,.5,.95].map(r=>q('ratio',r)),principalSmallAw:[.05,.5,.95].map(r=>q('small',r)),principalLargeAw:[.05,.5,.95].map(r=>q('large',r)),anisotropyAw:[.05,.5,.95].map(r=>q('anisotropy',r))};}
 return{name:o.name,positionNormalColorSHA:h.digest('hex'),matrix:o.matrixWorld.elements,vertices:a.count,triangles:ids.length/3,all:stats(rows),vertical:stats(rows.filter(x=>x.normalY<.35)),horizontal:stats(rows.filter(x=>x.normalY>.9)),material:{name:m.name,color:m.color.toArray(),roughness:m.roughness,metalness:m.metalness,normalScale:m.normalScale?.toArray(),map:texDigest(m.map),normal:texDigest(m.normalMap),rough:texDigest(m.roughnessMap)}};
}
async function run(query){
 global.location={search:query};
 const root=new T.Group(),TX={};
 for(const [k,suffix] of Object.entries({Color:'diff',Normal:'nor_gl',Rough:'rough'})){const im=await C.loadImage(path.join(ep,'assets/pbr-v6/oak_wood_planks_'+suffix+'.jpg')),t=new T.Texture(im);t.colorSpace=k==='Color'?T.SRGBColorSpace:T.NoColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;TX['v6oak'+k]=t;}
 new Function('T','L','root','TX',`const PI=Math.PI,ob=id=>L.OBSTACLES.find(o=>o.id===id);\n${helpers}\n${section}`)(T,L,root,TX);
 root.updateMatrixWorld(true);
 require(path.join(ep,'src/visual-grade5-reference.js'));const report=EP01ReferenceFinish5.apply(T,{root},new T.Scene(),{capabilities:{getMaxAnisotropy:()=>16}});assert.equal(report.stonePedestals,2);
 const rows=[];root.traverse(o=>{if(o.name==='deskStonePedestal')rows.push(measure(o,[.42,.31]));if(o.name==='deskStoneSlab')rows.push(measure(o,[1.575,1.62]));});return rows;
}
(async()=>{const baseline=await run('?deskStoneUV=legacy');if(process.env.BASELINE_ONLY==='1'){console.log(JSON.stringify({baseline}));return;}const candidate=await run(''),explicit=await run('?deskStoneUV=metric');assert.deepEqual(candidate,explicit,'default exactly equals verified metric chart');{for(let i=0;i<baseline.length;i++){let a=baseline[i],b=candidate[i];assert.equal(a.positionNormalColorSHA,b.positionNormalColorSHA);assert.equal(a.triangles,b.triangles);assert.deepEqual(a.material,b.material);assert.deepEqual(a.matrix,b.matrix);if(a.name==='deskStonePedestal'){assert(a.all.max>60&&a.all.high===325);assert(b.all.min>.75&&b.all.max<1.20);assert.equal(b.all.high,0);assert.equal(b.all.low,0);}}}console.log(JSON.stringify({scope:'current exact desk block and native Grade5 generated stone maps; actual original oak images decoded; UV metric area/principal stretch, no GPU image/perf',sourceSHA:hash(src),baseline,candidate},null,2));})().catch(e=>{console.error(e);process.exitCode=1;});
