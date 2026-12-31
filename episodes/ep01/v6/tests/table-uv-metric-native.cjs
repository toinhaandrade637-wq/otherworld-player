/* Actual production turned table geometry, original generated Canvas maps,
 * and metric UV Jacobian A/B. No WebGL/frame-time or image acceptance. */
'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const ep=path.resolve(process.env.EP01_NATIVE_ROOT||path.join(__dirname,'..')),source=process.env.EP01_WORLD_JS||path.join(ep,'src/world.js'),src=fs.readFileSync(source,'utf8');
const T=require(path.join(ep,'src/three.min.js')),L=require(path.join(ep,'src/layout.js')),C=require('@napi-rs/canvas');
global.window=global;global.document={createElement:()=>C.createCanvas(1,1)};
const hash=x=>crypto.createHash('sha256').update(x).digest('hex'),cut=(a,b)=>{const i=src.indexOf(a),j=src.indexOf(b,i);assert(i>=0&&j>i,a);return src.slice(i,j);};
const helpers=cut('    function tclone(','    /* ---------- AI 三维模型')+cut('    function roundSlab(','    /* ================= 程序化贴图');
const section=cut("      const ot = ob('orange_table');","      // Pair of curved lounge chairs:");
const names=['orangeTablePaintedSolidTop','orangeTablePaintedPedestal','blackSideTableFormedDrum','fruitTrayFormedBasin','fruitTrayPedestal'];
const texDigest=t=>{if(!t)return null;const im=t.image,c=C.createCanvas(im.width,im.height),g=c.getContext('2d');g.drawImage(im,0,0);return{sha:hash(g.getImageData(0,0,c.width,c.height).data),size:[c.width,c.height],repeat:t.repeat.toArray(),colorSpace:t.colorSpace};};
function run(query){
 global.location={search:query};
 const root=new T.Group(),TX=new Proxy({}, {get:(o,k)=>o[k]||(o[k]=new T.DataTexture(new Uint8Array([127,127,127,255]),1,1))});
 new Function('T','L','root','TX',`const PI=Math.PI,ob=id=>L.OBSTACLES.find(o=>o.id===id);\n${helpers}\n${section}`)(T,L,root,TX);
 root.updateMatrixWorld(true);
 const rows=[];
 for(const name of names){
  const o=root.getObjectByName(name),g=o.geometry,a=g.attributes.position,U=g.attributes.uv,N=g.attributes.normal,ix=g.index;
  const ids=ix?Array.from(ix.array):Array.from({length:a.count},(_,i)=>i),h=crypto.createHash('sha256'),metric=[],vertical=[];
  for(const j of ids)h.update(Buffer.from(new Float32Array([a.getX(j),a.getY(j),a.getZ(j),N.getX(j),N.getY(j),N.getZ(j)]).buffer));
  for(let i=0;i<ids.length;i+=3){
   const v=[0,1,2].map(j=>new T.Vector3().fromBufferAttribute(a,ids[i+j])),uv=[0,1,2].map(j=>new T.Vector2().fromBufferAttribute(U,ids[i+j]));
   const e=v[1].clone().sub(v[0]),f=v[2].clone().sub(v[0]),n=e.clone().cross(f),pa=n.length()/2;if(pa<1e-12)continue;
   const ua=Math.abs(uv[1].clone().sub(uv[0]).cross(uv[2].clone().sub(uv[0])))/2,x=ua*.24*.24/pa;
   metric.push(x);if(Math.abs(n.y)/n.length()<.35)vertical.push(x);
  }
  const stat=a=>a.length?{n:a.length,min:Math.min(...a),max:Math.max(...a),low:a.filter(v=>v<.4).length,over:a.filter(v=>v>2).length}:{n:0};
  const m=o.material;
  rows.push({name,positionNormalHash:h.digest('hex'),triangles:ids.length/3,vertices:g.attributes.position.count,all:stat(metric),vertical:stat(vertical),matrix:o.matrixWorld.elements,material:{name:m.name,color:m.color.toArray(),roughness:m.roughness,metalness:m.metalness,normalScale:m.normalScale?.toArray(),map:texDigest(m.map),normal:texDigest(m.normalMap),rough:texDigest(m.roughnessMap)}});
 }
 return rows;
}
const old=run('?tableUV=legacy'),candidate=run(''),explicit=run('?tableUV=metric');
assert.deepEqual(candidate,explicit,'default is exactly the verified metric geometry, texture and UV chart');
for(let i=0;i<old.length;i++){
 const x=old[i],y=candidate[i];
 assert.equal(x.positionNormalHash,y.positionNormalHash);assert.equal(x.triangles,y.triangles);assert.deepEqual(x.matrix,y.matrix);assert.deepEqual(x.material,y.material);
 assert(y.all.min>.75&&y.all.max<1.20,`metric distortion: ${y.name}`);
 assert.equal(y.all.low,0);assert.equal(y.all.over,0);
}
assert(old[0].vertical.min<.2&&old[1].all.max>50&&old[2].all.max>600,'baseline distorted charts must remain the baseline');
console.log(JSON.stringify({scope:'exact current production table section and source helpers; original generated Canvas texture bytes, actual triangles/normal float arrays and native UV-area Jacobian; no GPU image/perf claim',sourceSHA:hash(src),baseline:old,candidate},null,2));
