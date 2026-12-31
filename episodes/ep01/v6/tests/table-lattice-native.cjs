/* Actual table source, real Canvas maps, current residential Grade2
 * material pass, and exact 384x384 periodic spectral analysis. */
'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const ep=path.resolve(process.env.EP01_NATIVE_ROOT||path.join(__dirname,'..')),file=process.env.EP01_WORLD_JS||path.join(ep,'src/world.js'),src=fs.readFileSync(file,'utf8');
const T=require(path.join(ep,'src/three.min.js')),L=require(path.join(ep,'src/layout.js')),C=require('@napi-rs/canvas');
global.window=global;global.document={createElement:()=>C.createCanvas(1,1)};
const hash=x=>crypto.createHash('sha256').update(x).digest('hex'),cut=(a,b)=>{const i=src.indexOf(a),j=src.indexOf(b,i);assert(i>=0&&j>i,a);return src.slice(i,j);};
const helpers=cut('    function tclone(','    /* ---------- AI 三维模型')+cut('    function roundSlab(','    /* ================= 程序化贴图'),section=cut("      const ot = ob('orange_table');","      // Pair of curved lounge chairs:");
const names=['orangeTablePaintedSolidTop','orangeTablePaintedPedestal','blackSideTableFormedDrum','blackSideTableRolledRim','fruitTrayPedestal','fruitTrayFormedBasin','fruitTrayPedestalLowerFlange'];
const tableStart=section.indexOf('function tableFinishMaps('),hashStart=section.indexOf('const hash=(x,y,s)=>',tableStart),hashEnd=section.indexOf('const noise=',hashStart);
assert(hashStart>=0&&hashEnd>hashStart);
const latticeHash=option=>new Function('decorrelated',section.slice(hashStart,hashEnd)+'return hash;')(option);
function corr(a,b){const ma=a.reduce((s,x)=>s+x,0)/a.length,mb=b.reduce((s,x)=>s+x,0)/b.length;let x=0,y=0,c=0;for(let i=0;i<a.length;i++){const u=a[i]-ma,v=b[i]-mb;x+=u*u;y+=v*v;c+=u*v;}return c/Math.sqrt(x*y);}
const lattice=option=>[[7,9,9],[104,96,19],[161,142,31],[28,12,37],[11,58,61],[154,5,89]].map(([nx,ny,seed])=>{
 const fn=latticeHash(option),a=[],b=[],c=[],d=[];for(let y=0;y<ny;y++)for(let x=0;x<nx;x++){a.push(fn(x,y,seed));b.push(fn((x+1)%nx,y,seed));c.push(fn(x,(y+1)%ny,seed));d.push(fn((x+1)%nx,(y+1)%ny,seed));}
 return{nx,ny,seed,nearestX:corr(a,b),nearestY:corr(a,c),diagonal:corr(a,d)};
});
const N=384,P=128,cos=Float64Array.from({length:N},(_,i)=>Math.cos(2*Math.PI*i/N)),sin=Float64Array.from({length:N},(_,i)=>-Math.sin(2*Math.PI*i/N));
function fft128(re,im){for(let i=1,j=0;i<P;i++){let bit=P>>1;for(;j&bit;bit>>=1)j^=bit;j^=bit;if(i<j){[re[i],re[j]]=[re[j],re[i]];[im[i],im[j]]=[im[j],im[i]];}}
 for(let len=2;len<=P;len*=2){const stride=N/len;for(let i=0;i<P;i+=len)for(let k=0;k<len/2;k++){const u=i+k,v=u+len/2,c=cos[k*stride],s=sin[k*stride],x=re[v]*c-im[v]*s,y=re[v]*s+im[v]*c;re[v]=re[u]-x;im[v]=im[u]-y;re[u]+=x;im[u]+=y;}}}
function fft384(re,im){const r=[new Float64Array(P),new Float64Array(P),new Float64Array(P)],q=[new Float64Array(P),new Float64Array(P),new Float64Array(P)];
 for(let k=0;k<3;k++){for(let j=0;j<P;j++){r[k][j]=re[j*3+k];q[k][j]=im[j*3+k];}fft128(r[k],q[k]);}
 for(let j=0;j<N;j++){let x=0,y=0;for(let k=0;k<3;k++){const a=r[k][j%P],b=q[k][j%P],i=(j*k)%N;x+=a*cos[i]-b*sin[i];y+=a*sin[i]+b*cos[i];}re[j]=x;im[j]=y;}}
function spectrum(data,mean){const re=Float64Array.from(data,v=>v-mean),im=new Float64Array(N*N),r=new Float64Array(N),q=new Float64Array(N);
 for(let y=0;y<N;y++){for(let x=0;x<N;x++){r[x]=re[y*N+x];q[x]=0;}fft384(r,q);for(let x=0;x<N;x++){re[y*N+x]=r[x];im[y*N+x]=q[x];}}
 for(let x=0;x<N;x++){for(let y=0;y<N;y++){r[y]=re[y*N+x];q[y]=im[y*N+x];}fft384(r,q);for(let y=0;y<N;y++){re[y*N+x]=r[y];im[y*N+x]=q[y];}}
 let power=0,band=0,peak=0,mode=null,sector=Array(8).fill(0);
 for(let y=0;y<N;y++)for(let x=0;x<N;x++){const k=y*N+x,u=x>=N/2?x-N:x,v=y>=N/2?y-N:y,z=re[k]**2+im[k]**2;if(k){power+=z;if(z>peak){peak=z;mode=[u,v]}}const radius=Math.hypot(u,v);
  if(radius>=2&&radius<=120){let a=Math.atan2(v,u);a=(a+Math.PI)%Math.PI;const index=Math.min(7,Math.floor(a*8/Math.PI));sector[index]+=z;band+=z;}}
 return{sectorFraction:sector.map(v=>v/band),largestSector:Math.max(...sector)/band,peakMode:mode,peakModeShare:peak/power,parsevalVariance:power/(N*N)**2};
}
const pixel=t=>{const im=t.image,c=C.createCanvas(im.width,im.height),g=c.getContext('2d');g.drawImage(im,0,0);assert.equal(c.width,N);assert.equal(c.height,N);return g.getImageData(0,0,N,N).data;};
const q=(a,fr)=>[...a].sort((a,b)=>a-b)[Math.floor(fr*(a.length-1))];
const linear=v=>{let x=v/255;return x<=.04045?x/12.92:((x+.055)/1.055)**2.4;};
const mom=a=>{let mean=a.reduce((a,b)=>a+b,0)/a.length,variance=a.reduce((s,x)=>s+(x-mean)**2,0)/a.length;return{mean,rms:Math.sqrt(variance)};};
function textureReport(t,kind){const a=pixel(t),channels=[0,1,2].map(k=>Float64Array.from({length:N*N},(_,i)=>a[i*4+k])),stats=channels.map(mom);
 const row={sha:hash(a),size:[N,N],repeat:t.repeat.toArray(),colorSpace:t.colorSpace,channels:stats,quantiles:channels.map(c=>[.05,.5,.95].map(f=>q(c,f)))};
 if(kind==='normal'){const x=[],y=[];for(let i=0;i<channels[0].length;i++){const z=2*channels[2][i]/255-1;x.push((2*channels[0][i]/255-1)/z);y.push((2*channels[1][i]/255-1)/z);}row.slopeRMS={x:Math.sqrt(x.reduce((s,v)=>s+v*v,0)/x.length),y:Math.sqrt(y.reduce((s,v)=>s+v*v,0)/y.length),combined:Math.sqrt(x.reduce((s,v,i)=>s+v*v+y[i]*y[i],0)/x.length)};}
 else{if(kind==='color')row.linearMeans=channels.map(c=>c.reduce((s,v)=>s+linear(v),0)/c.length);row.spectrum=spectrum(channels[1],stats[1].mean);assert(Math.abs(row.spectrum.parsevalVariance-stats[1].rms**2)<1e-7);}
 return row;
}
function run(query){
 global.location={search:query};
 const root=new T.Group(),TX=new Proxy({}, {get:(o,k)=>o[k]||(o[k]=new T.DataTexture(new Uint8Array([127,127,127,255]),1,1))});
 new Function('T','L','root','TX',`const PI=Math.PI,ob=id=>L.OBSTACLES.find(o=>o.id===id);\n${helpers}\n${section}`)(T,L,root,TX);root.updateMatrixWorld(true);
 const scene=new T.Scene();scene.add(root);require(path.join(ep,'src/visual-grade.js'));EP01VisualGrade.apply(T,{root,hooks:{}},scene,{capabilities:{getMaxAnisotropy:()=>16}},{textures:TX});
 const rows=[],cache=new Map(),sourceMaps=new Set(),all=crypto.createHash('sha256');let meshes=0;
 root.traverse(o=>{if(!o.isMesh)return;meshes++;const g=o.geometry;all.update(JSON.stringify([o.name,o.matrixWorld.elements,o.material.name,o.material.color?.toArray(),o.material.roughness,o.material.metalness]));for(const k of Object.keys(g.attributes).sort()){const a=g.attributes[k];all.update(k);all.update(Buffer.from(a.array.buffer,a.array.byteOffset,a.array.byteLength));}if(g.index)all.update(Buffer.from(g.index.array.buffer));});
 for(const name of names){const o=root.getObjectByName(name),m=o.material,geom=crypto.createHash('sha256'),g=o.geometry;for(const k of Object.keys(g.attributes).sort()){const a=g.attributes[k];geom.update(k);geom.update(Buffer.from(a.array.buffer,a.array.byteOffset,a.array.byteLength));}if(g.index)geom.update(Buffer.from(g.index.array.buffer));
  const reports={};for(const [kind,t] of [['color',m.map],['normal',m.normalMap],['rough',m.roughnessMap]]){sourceMaps.add(t);if(!cache.has(t))cache.set(t,textureReport(t,kind));reports[kind]=cache.get(t);}
  rows.push({name,geomSHA:geom.digest('hex'),matrix:o.matrixWorld.elements,scalars:{name:m.name,color:m.color.toArray(),ior:m.ior,roughness:m.roughness,metalness:m.metalness,specularIntensity:m.specularIntensity,clearcoat:m.clearcoat,clearcoatRoughness:m.clearcoatRoughness,envMapIntensity:m.envMapIntensity,normalScale:m.normalScale.toArray(),anisotropy:m.anisotropy,anisotropyRotation:m.anisotropyRotation},effectiveRoughnessMean:m.roughness*reports.rough.channels[1].mean/255,effectiveRoughnessRMS:m.roughness*reports.rough.channels[1].rms/255,reports});
 }
 const other=crypto.createHash('sha256'),seenOther=new Set();
 root.traverse(o=>{if(!o.isMesh||names.includes(o.name))return;const m=o.material;for(const k of ['map','normalMap','roughnessMap','bumpMap','aoMap','emissiveMap']){const t=m[k];if(!t||sourceMaps.has(t)||seenOther.has(t))continue;seenOther.add(t);const im=t.image;let bytes;if(ArrayBuffer.isView(im.data))bytes=im.data;else{const c=C.createCanvas(im.width,im.height),g=c.getContext('2d');g.drawImage(im,0,0);bytes=g.getImageData(0,0,c.width,c.height).data;}other.update(k);other.update(bytes);}});
 return {meshes,geometryAndMaterialValueSHA:all.digest('hex'),uniqueTargetTextures:sourceMaps.size,unaffectedTextureCount:seenOther.size,unaffectedTextureSHA:other.digest('hex'),lattice:lattice(new URLSearchParams(query).get('tableNoise')!=='legacy'),rows};
}
const baseline=run('?tableNoise=legacy');if(process.env.BASELINE_ONLY==='1'){console.log(JSON.stringify({baseline}));process.exit(0);}const candidate=run(''),explicit=run('?tableNoise=decorrelated');
assert.deepEqual(candidate,explicit,'default is the exact verified decorrelated texture candidate');
assert.equal(baseline.meshes,candidate.meshes);assert.equal(baseline.uniqueTargetTextures,candidate.uniqueTargetTextures);assert.equal(baseline.geometryAndMaterialValueSHA,candidate.geometryAndMaterialValueSHA);assert.equal(baseline.unaffectedTextureCount,candidate.unaffectedTextureCount);assert.equal(baseline.unaffectedTextureSHA,candidate.unaffectedTextureSHA);assert(baseline.lattice.every(r=>r.nearestX>.88));assert(candidate.lattice.every(r=>Math.abs(r.nearestX)<.20&&Math.abs(r.nearestY)<.30));
for(let i=0;i<baseline.rows.length;i++){
 const a=baseline.rows[i],b=candidate.rows[i];assert.equal(a.geomSHA,b.geomSHA);assert.deepEqual(a.matrix,b.matrix);assert.deepEqual(a.scalars,b.scalars);
 for(const key of ['color','rough','normal']){
  const x=a.reports[key],y=b.reports[key];assert.notEqual(x.sha,y.sha);assert.deepEqual(x.size,y.size);assert.deepEqual(x.repeat,y.repeat);assert.equal(x.colorSpace,y.colorSpace);
  if(key==='normal'){assert(Math.abs(x.slopeRMS.combined/y.slopeRMS.combined-1)<.015);}
  else{
   for(let k=0;k<3;k++){assert(Math.abs(x.channels[k].mean-y.channels[k].mean)<.02);assert(Math.abs(x.channels[k].rms-y.channels[k].rms)<.02);}
   assert(x.spectrum.largestSector>.6);assert(y.spectrum.largestSector<.30);assert(y.spectrum.peakModeShare<x.spectrum.peakModeShare*.4);
  }
 }
}
console.log(JSON.stringify({scope:'exact production table section/helpers and actual Grade2 material pass, true Canvas texture pixel histograms, exact mixed-radix periodic FFT with Parseval check; no rendered WebGL/performance claim',sourceSHA:hash(src),gradeSHA:hash(fs.readFileSync(path.join(ep,'src/visual-grade.js'))),baseline,candidate},null,2));
