const assert=require('assert'),path=require('path'),root=__dirname;
global.window=global;global.THREE=require('../v15_release_snapshot/three.min.js');const T=THREE;
require('../v15_release_snapshot/characters.js');const A=EP07Characters.create(T);
require('./characters.js');const B=EP07Characters.create(T);
const group=r=>{const out={};r.traverse(o=>{if(!o.isMesh)out[o.name]=o.matrixWorld.toArray()});return out;};
const meshes=r=>{const out={};r.traverse(o=>{if(o.isMesh)out[o.name]=o});return out;};
const unchanged=['portrait','silver frames','headset','gear clip','L palm','R palm','L fingers','R fingers','L shoe','R shoe','L upper leg','L lower leg','R upper leg','R lower leg','L jacket sleeve','R jacket sleeve','L cuff','R cuff'];
const poseKinds=['idle','walk','run','push','sit','crouch','kneel','carry','hold','point','reach','listen','wave','highfive'];
let cases=0,maxMatrix=0,maxHand=0,allGeometry=0,meshDelta=0,triDelta=0,headBounds=[],rays={oldDark:0,newDark:0,oldSeat:0,newSeat:0,oldHits:0,newHits:0};
for(const id of A.ids){
 const a=A.make(id),b=B.make(id),ma=meshes(a),mb=meshes(b);
 assert.deepEqual(a.userData,b.userData);
 let at=0,bt=0;for(const m of Object.values(ma))at+=m.geometry.index.count/3;for(const m of Object.values(mb))bt+=m.geometry.index.count/3;
 meshDelta+=Object.keys(mb).length-Object.keys(ma).length;triDelta+=bt-at;
 let bound=[];
 for(const n of ['hair','long hair drape','jacket','seat']){
  const m=ma[id+'/'+n],q=mb[id+'/'+n];if(!m||!q)continue;
  m.geometry.computeBoundingBox();q.geometry.computeBoundingBox();bound.push({part:n,old:m.geometry.boundingBox.getSize(new T.Vector3()).toArray(),new:q.geometry.boundingBox.getSize(new T.Vector3()).toArray()});
 }
 headBounds.push({id,triangles:[at,bt],meshes:[Object.keys(ma).length,Object.keys(mb).length],bounds:bound});
 for(const [n,m] of Object.entries(ma)){
   if(!unchanged.includes(n.split('/').at(-1)))continue;
   const q=mb[n];assert(q,n);
   for(const k of ['position','index','color','normal','uv']){
    const x=k==='index'?m.geometry.index:m.geometry.getAttribute(k),y=k==='index'?q.geometry.index:q.geometry.getAttribute(k);
    assert.deepEqual(x.array,y.array,id+n+k);
   }allGeometry++;
 }
 for(const layer of ['upper','lower'])for(const kind of poseKinds)for(const time of [0,.31,1.27]){
  const opt={position:[1.4,layer==='upper'?3:-3,-2],yaw:.37,kind,layer,time,force:true,charges:2};
  A.update(a,opt);B.update(b,opt);a.updateMatrixWorld(true);b.updateMatrixWorld(true);
  const g=group(a),h=group(b);assert.deepEqual(Object.keys(g),Object.keys(h));
  for(const n in g)for(let i=0;i<16;i++)maxMatrix=Math.max(maxMatrix,Math.abs(g[n][i]-h[n][i]));
  for(const side of ['L','R']) maxHand=Math.max(maxHand,A.handWorld(a,side).distanceTo(B.handWorld(b,side)));
  cases++;
 }
}
assert(maxMatrix===0&&maxHand===0);
// For actual waist artifact, compare identical rear ray grids in untouched idle actor coordinates.
const aa=A.make('zhou'),bb=B.make('zhou');
function grid(c,prefix){c.updateMatrixWorld(true);const ms=Object.values(meshes(c)).filter(m=>/seat|jacket$/.test(m.name));
 for(let y=.935;y<=.9600001;y+=.0015)for(let x=-.13;x<=.1300001;x+=.0015){
  const h=new T.Raycaster(new T.Vector3(x,y,-1),new T.Vector3(0,0,1)).intersectObjects(ms)[0];if(!h)continue;
  rays[prefix+'Hits']++;if(!h.object.name.endsWith('seat'))continue;rays[prefix+'Seat']++;
  const a=h.object.geometry.getAttribute('color'),k=h.face.a;if(a.getX(k)+a.getY(k)+a.getZ(k)<.2)rays[prefix+'Dark']++;
 }}
grid(aa,'old');grid(bb,'new');assert(rays.oldDark>0&&rays.newDark===0&&rays.oldHits===rays.newHits);
const hm=meshes(bb)['zhou/hair'].material,dm=meshes(bb)['zhou/long hair drape'].material;
assert(hm===dm&&hm.userData.ep07Hair&&hm.bumpMap.image.width===128&&hm.bumpMap.repeat.x===2.4);
console.log(JSON.stringify({cases,maxMatrix,maxHand,allGeometry,meshDelta,triDelta,rays,headBounds},null,2));
