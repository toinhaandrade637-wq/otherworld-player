// Exact native pose/physical envelope regression for surface-only changes.
const fs=require('fs'),path=require('path'),vm=require('vm'),crypto=require('crypto'),assert=require('assert');
const [before,after,three]=process.argv.slice(2);
const T=require(three),hash=(h,a)=>h.update(Buffer.from(a.buffer,a.byteOffset,a.byteLength));
function load(source){const c={THREE:T,globalThis:null,window:null,console};c.window=c.globalThis=c;vm.createContext(c);vm.runInContext(fs.readFileSync(source,'utf8'),c);return c.EP07Characters.create(T)}
const A=load(before),B=load(after);
function dig(root){
 const h=crypto.createHash('sha256');root.updateMatrixWorld(true);
 root.traverse(o=>{h.update(o.name);h.update(JSON.stringify(o.matrixWorld.elements));if(o.isMesh){const p=o.geometry.attributes.position,n=o.geometry.attributes.normal;hash(h,p.array);if(n)hash(h,n.array);if(o.geometry.index)hash(h,o.geometry.index.array);}});
 return h.digest('hex');
}
const poses=['idle','walk','run','waterBrace','swim','sit','reach','listen','hold','crouch','press','carry'];
let frames=0,vertices=0,skin=0,skinMixed=0,draws=0,duplicates=0;
for(const id of A.ids) {
 let base=A.make('original:'+id),candidate=B.make('original:'+id),mirror=B.make('mirror:'+id);
 // Geometry is shared only within original/mirror same cast, pose geometry
 // remains independent; static position buffers equal even with new skin tags.
 candidate.traverse(o=>{if(o.isMesh){draws++;const m=o.geometry.attributes.epSkin;assert(m&&m.count===o.geometry.attributes.position.count,o.name);vertices+=m.count;let k=0;for(const t of m.array){assert(t===0||t===1);k+=t};skin+=k;if(k>0&&k<m.count&&o.material.bumpMap)skinMixed+=k;}});
 for(const layer of ['upper','lower'])for(const kind of poses){
   for(const t of [0,1/30,2/30,3/30,.25,.5,1.2]) {
    let q={position:[.4,t*.06,2.5],yaw:.23,layer,kind,time:t,force:true,charges:0};
    A.update(base,q);B.update(candidate,q);B.update(mirror,q);
    // names differ by design; normalize only root name for digest
    mirror.name=candidate.name;
    assert.equal(dig(base),dig(candidate),id+' '+kind+' '+t+' '+layer);
    assert.equal(dig(candidate),dig(mirror),id+' mirror '+kind+' '+t+' '+layer);
    frames++;duplicates++;
   }
 }
}
assert(skinMixed>0&&skin>0);
console.log(JSON.stringify({frames,identicalMirrorFrames:duplicates,unchangedMeshCount:draws,unchangedVertices:vertices,skinMarkedVertices:skin,mixedSkinTextileVertices:skinMixed,geometryPoseAndNormals:'exact SHA-256 equality',note:'No changes in pose matrices, positions, triangle topology, normals, original/mirror identity geometry. Does not certify formal route.'},null,2));
