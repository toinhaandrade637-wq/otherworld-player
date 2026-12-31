const fs=require('fs'),path=require('path'),vm=require('vm'),crypto=require('crypto'),assert=require('assert/strict');
const base=process.env.EP01_ROOT||path.resolve(__dirname,'..'),T=require(path.join(base,'src/three.min.js'));global.window=global;global.THREE=T;global.self=global;global.location={search:''};global.Path2D=class {constructor(d){this.d=d;}};
function image(w,h){return {data:new Uint8ClampedArray(w*h*4).fill(127)}}
global.document={addEventListener(){},createElement:()=>{const c={width:1,height:1};c.getContext=()=>new Proxy({canvas:c,createImageData:image,getImageData:(_x,_y,w,h)=>image(w,h),measureText:()=>({width:10}),createLinearGradient:()=>({addColorStop(){}}),createRadialGradient:()=>({addColorStop(){}})},{get:(o,k)=>o[k]||(()=>{})});return c;}};
const C={group:new T.Group(),update:()=>{}}; /* Cat is outside this test scope; no collision or rendering claim. */global.EP01RiggedCat={build:()=>C};
const html=fs.readFileSync(path.join(base,'index.html'),'utf8');
for(const [,file] of html.matchAll(/<script src="([^"?]+)(?:\?[^"]*)?"/g)){
 if(file==='src/main.js'||file==='src/three.min.js')continue;
 const use=path.resolve(base,file);
 vm.runInThisContext(fs.readFileSync(use,'utf8'),{filename:file});
}
const L=EP01Layout,D=EP01Story,R=EP01ActorRealism,TX=new Proxy({}, {get:(o,k)=>o[k]||(o[k]=new T.Texture({width:512,height:320}))});
const W=buildEP01World(T,L,TX),V=EP01StageView.create(T,L,D,W,TX);V.thirdView.bind(V,W);EP01SofaGlass.mount(T,W,V.foil);EP01Residence.fitOut(T,W,V,TX);W.root.updateMatrixWorld(true);
const visible=o=>{for(let p=o;p;p=p.parent)if(!p.visible)return false;return true};
function actualFeet(id,t){let actor=V.actors[id],rig=V.cast.native(actor),result={};for(let side of ['L','R']){let f=rig['foot'+side],sole=Infinity,analytic=Infinity,count=0,names=[],v=new T.Vector3();f.updateWorldMatrix(true,true);for(const m of f.children){if(!m.isMesh||!visible(m))continue;const p=m.geometry?.attributes?.position;if(!p)continue;names.push(m.name);for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i).applyMatrix4(m.matrixWorld);sole=Math.min(sole,v.y);analytic=Math.min(analytic,v.y-D.actorHeight(id,t,[v.x,v.z]));count++;}}result[side]={sole,analytic,count,names,ankle:f.getWorldPosition(v).toArray()}}return result;}
function pose(t){let q=D.sample(t);V.render(q);W.root.updateMatrixWorld(true);return q;}
function feetSnapshot(t){let q=pose(t),out=[];for(let id of D.ids){let f=actualFeet(id,t),p=q.players[id],r=R.inspect(V.actors[id]);for(let side of ['L','R'])out.push({t,id,side,kind:p.kind,moving:p.moving,plant:r?.feet?.[side]?.plant??false,marked:r?.feet?.[side]?.sole??null,contact:r?.feet?.[side]?.floor??null,fit:r?.feet?.[side]?.solve??null,...f[side]});}return out;}
// Scrubbing from the same deterministic owner/loan states must give the
// current director's same native ankles and actual visible sole vertices.
// Rule state and external cat/lighting/GPU are not being tested here.
const samples=[];
for(const t of [1288,1289,1290,1305,1310,1311,1315,1368,1370,1372,1409,1410,1532,1630,1755]){
 pose(-10);const a=feetSnapshot(t);pose(1335);const b=feetSnapshot(t);
 for(let i=0;i<a.length;i++){assert(a[i].count&&b[i].count,'actual visible foot vertices required');assert.deepEqual(a[i].names,b[i].names,'same visible foot meshes');}
 const maxSoleGap=Math.max(...a.map((r,i)=>Math.abs(r.sole-b[i].sole))),maxAnkleGap=Math.max(...a.map((r,i)=>Math.hypot(...r.ankle.map((x,j)=>x-b[i].ankle[j]))));
 samples.push({t,maxSoleGap,maxAnkleGap});
}
console.log(JSON.stringify({scope:'native actual cast and actual stage, canvas pixels and cat host stub; same-time director shoe visibility/ankle and visible sole determinism; no GPU or complete story acceptance',sourceHashes:Object.fromEntries(['src/stage-view.js','src/actor-realism.js','src/story.js','../../ep07/v38/src/characters.js'].map(x=>[x,crypto.createHash('sha256').update(fs.readFileSync(path.resolve(base,x))).digest('hex')])),samples},null,2));
assert(samples.every(({maxSoleGap,maxAnkleGap})=>maxSoleGap<=1e-6&&maxAnkleGap<=1e-6),'director shoe contact depends on previous scrub time');
