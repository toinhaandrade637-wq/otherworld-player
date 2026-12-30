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

const sofa=root.getObjectByName('referencePart_sofa'),seats=sofa.children.filter(x=>x.name==='sofaUpholsterySeat'),seams=sofa.children.filter(x=>x.name==='sofaSeatStitchedPerimeter');assert.equal(seats.length,seams.length);
const T0=new T.Vector3(),T1=new T.Vector3(),T2=new T.Vector3(),closest=new T.Vector3(),normal=new T.Vector3(),tri=new T.Triangle(T0,T1,T2);
function nearest(g,p){const v=g.attributes.position,ix=g.index;let min=Infinity,sg=null,q=new T.Vector3(),n=new T.Vector3();for(let i=0;i<ix.count;i+=3){T0.fromBufferAttribute(v,ix.getX(i));T1.fromBufferAttribute(v,ix.getX(i+1));T2.fromBufferAttribute(v,ix.getX(i+2));tri.closestPointToPoint(p,closest);const d=p.distanceToSquared(closest);if(d<min){min=d;q.copy(closest);tri.getNormal(normal);n.copy(normal);sg=p.clone().sub(q).dot(n);}}return{distance:Math.sqrt(min),signed:sg,closest:q.toArray(),normal:n.toArray()};}
const rows=[];
for(let j=0;j<seats.length;j++){const seat=seats[j],seam=seams[j],g=seam.geometry,pg=g.parameters.path,r=g.parameters.radius,seg=g.parameters.tubularSegments,center=[],surface=[];
 assert(seat.position.equals(seam.position)&&seat.quaternion.equals(seam.quaternion));
 for(let i=0;i<seg;i++){const p=pg.getPointAt(i/seg),n=nearest(seat.geometry,p);center.push({i,p:p.toArray(),d:n.distance,signed:n.signed,centerSphereGap:n.distance-r});}
 const a=g.attributes.position,nrad=g.parameters.radialSegments;
 for(let i=0;i<seg;i++){let min=Infinity,max=-Infinity;for(let k=0;k<nrad;k++){let n=nearest(seat.geometry,new T.Vector3().fromBufferAttribute(a,i*(nrad+1)+k));min=Math.min(min,n.signed);max=Math.max(max,n.signed);}surface.push({i,min,max});}
 const summary={j,seatPos:seat.position.toArray(),samples:seg,cordRadiusMm:r*1000,minCenterDistanceMm:1000*Math.min(...center.map(x=>x.d)),maxCenterDistanceMm:1000*Math.max(...center.map(x=>x.d)),maxSphereGapMm:1000*Math.max(...center.map(x=>x.centerSphereGap)),centerInside:center.filter(x=>x.signed<0).length,centerOutsideSphere:center.filter(x=>x.centerSphereGap>0).length,entireTubeSectionOutside:surface.filter(x=>x.min>0).length,entireTubeSectionInside:surface.filter(x=>x.max<0).length,maxOutsideSectionGapMm:1000*Math.max(...surface.map(x=>x.min)),maxBuriedDepthMm:1000*-Math.min(...surface.map(x=>x.min))};
 rows.push({summary,center,surface});console.error(JSON.stringify(summary));
}
console.log(JSON.stringify({sourceSHA256:crypto.createHash('sha256').update(fs.readFileSync(candidate)).digest('hex'),scope:'actual seat and stitched cord native triangles; closest point on actual cushion surface at TubeGeometry centerline and radial vertex samples; mock texture/actor hosts; raster not measured',rows},null,2));
