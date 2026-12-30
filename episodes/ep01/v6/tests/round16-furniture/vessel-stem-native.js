// Build real world geometry (not a hand-written replica); canvas/actor
// visual hosts only mocked. Actual browser appearance is a separate gate.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const ep=path.resolve(process.env.EP01_NATIVE_ROOT||path.resolve(__dirname,'../..'));
const candidate=path.resolve(process.env.EP01_WORLD_JS||path.resolve(ep,'src/world.js'));
const T=require(path.join(ep,'src/three.min.js'));
global.window=global;global.THREE=T;global.location={search:process.env.EP01_NATIVE_QUERY||''};
function image(w,h){return {data:new Uint8ClampedArray(w*h*4).fill(127)};}
global.document={createElement:()=>({width:1,height:1,getContext:()=>new Proxy({createImageData:image,getImageData:(_x,_y,w,h)=>image(w,h),measureText:()=>({width:10}),createLinearGradient:()=>({addColorStop(){}}),createRadialGradient:()=>({addColorStop(){}})},{get:(o,k)=>o[k]||(()=>{})})})};
global.EP01Layout=require(path.join(ep,'src/layout.js'));global.EP01Space=require(path.join(ep,'src/space.js'));global.EP01Story=require(path.join(ep,'src/story.js'));
require(path.join(ep,'assets/models/desk-details.js'));
global.EP01Cat={build:()=>({group:new T.Group()})};
global.EP07Characters={create:()=>({make:(_id,parent)=>{const m=new T.Group();parent.add(m);return m;},profile:()=>({height:1.7})})};
let tex=Object.create(null);const TX=new Proxy(tex,{get:(o,k)=>o[k]||(o[k]=new T.DataTexture(new Uint8Array([127,127,127,255]),1,1))});
require(candidate);
const {root}=global.buildEP01World(T,EP01Layout,TX);root.updateMatrixWorld(true);



const all=[];root.traverse(o=>{if(o.isMesh)all.push(o)});
const get=n=>root.getObjectByName(n),vase=get('tabletopDryFlowerHollowVase'),lower=all.filter(o=>o.name==='tabletopDryFlowerStemLower'),upper=all.filter(o=>o.name==='tabletopDryFlowerStemUpper');assert(vase&&lower.length===23&&upper.length===23);
const vc=vase.getWorldPosition(new T.Vector3()),P=new T.Vector3(),Q=new T.Vector3();
function axis(o){let h=o.geometry.parameters.height/2;return [o.localToWorld(new T.Vector3(0,-h,0)),o.localToWorld(new T.Vector3(0,h,0))];}
function pointSegment(p,a,b){const v=b.clone().sub(a),t=Math.max(0,Math.min(1,p.clone().sub(a).dot(v)/v.lengthSq()));return p.distanceTo(a.clone().addScaledVector(v,t));}
function distanceSegment(a,b,c,d){const u=b.clone().sub(a),v=d.clone().sub(c),w=a.clone().sub(c),A=u.dot(u),B=u.dot(v),C=v.dot(v),D=u.dot(w),E=v.dot(w),den=A*C-B*B;let t=(B*E-C*D)/den,s=(A*E-B*D)/den,min=Math.min(pointSegment(a,c,d),pointSegment(b,c,d),pointSegment(c,a,b),pointSegment(d,a,b));if(den>1e-14&&t>=0&&t<=1&&s>=0&&s<=1)min=Math.min(min,a.clone().addScaledVector(u,t).distanceTo(c.clone().addScaledVector(v,s)));return min;}
const rows=[],axes=[];
for(let i=0;i<lower.length;i++){const o=lower[i],a=o.geometry.attributes.position,n=o.geometry.parameters.radialSegments,bot=axis(o),top=axis(upper[i]);axes.push({i,lower:bot,upper:top});let clear=[],miss=0;
 for(let j=0;j<n;j++){const a0=o.localToWorld(P.fromBufferAttribute(a,j).clone()),a1=o.localToWorld(Q.fromBufferAttribute(a,n+1+j).clone());
  for(let k=1;k<=19;k++){const p=a0.clone().lerp(a1,k/20);if(p.y<.47015||p.y>=.616)continue;const d=p.clone().sub(vc);d.y=0;const r=d.length();d.normalize();const h=new T.Raycaster(vc.clone().setY(p.y),d,0,.2).intersectObject(vase,false)[0];if(!h)miss++;else clear.push((h.distance-r)*1000);}
 }
 rows.push({i,samples:clear.length,miss,minClearanceMm:Math.min(...clear),lowerUpperJointMm:bot[1].distanceTo(top[0])*1000});}
let pairMin={gapMm:Infinity,pair:null};for(let i=0;i<axes.length;i++)for(let j=i+1;j<axes.length;j++)for(const a of ['lower','upper'])for(const b of ['lower','upper']){let n=distanceSegment(...axes[i][a],...axes[j][b])*1000-3.6;if(n<pairMin.gapMm)pairMin={gapMm:n,pair:[i,a,j,b]};}
assert(rows.every(r=>r.samples>0&&!r.miss&&r.minClearanceMm>0&&r.lowerUpperJointMm<.0001));assert(pairMin.gapMm>=-.0001,'stem cylinder conservative overlap');
console.log(JSON.stringify({query:location.search,sourceSHA256:crypto.createHash('sha256').update(fs.readFileSync(candidate)).digest('hex'),samples:rows.reduce((n,r)=>n+r.samples,0),minBoreClearanceMm:Math.min(...rows.map(r=>r.minClearanceMm)),minStemPairClearanceMm:pairMin.gapMm,nearestPair:pairMin.pair,maxJointMm:Math.max(...rows.map(r=>r.lowerUpperJointMm)),rows,scope:'actual native lower stem side edge samples 19 per radial edge over 23 stems and actual vase inner triangle rays; conservative capsule axis separation for stem cylinders; no raster'},null,2));
