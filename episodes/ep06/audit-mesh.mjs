import {registerHooks} from 'node:module'
import assert from 'node:assert/strict'
// Node 22.15+. Only procedural drawing calls are stubbed, as this test needs
// the actual transformed positions, indices and draw visibility, not pixels.
const root=new URL('.',import.meta.url);
const url=path=>new URL(path,root).href;
registerHooks({resolve(spec,ctx,next){
 if(spec==='three')return {url:url('../../assets/props/vendor/three-r170/three.module.min.js'),shortCircuit:true}
 return next(spec,ctx)
}})
const noop=()=>{},get=(ctx,id)=>id==='getImageData'?((x,y,w,h)=>({data:new Uint8ClampedArray(4*w*h)})):
  id==='createRadialGradient'||id==='createLinearGradient'?()=>({addColorStop:noop}):noop;
globalThis.Path2D=class{};
globalThis.document={createElement:()=>({getContext:()=>new Proxy({},{get})})};
const [T, {kit},{market},{fleet},{props},{route,way,tours,dist,legal},{act,next,startState,advance,start}]=await Promise.all(
 ['three',url('kit.js'),url('market.js'),url('fleet.js'),url('props.js'),url('route.js'),url('rules.js')].map(p=>import(p)))
let world=new T.Group(),k=kit(world),builders=[market(k),fleet(k),props(k)]
let s=startState();start(s);advance(s,13);
let index=new Map(),nTris=0
const bins=(x,z)=>Math.floor(x*2)+Math.floor(z*2)*128;
// Independently project visible triangles from the street, fixtures and
// vessels into 50 cm bins. We keep their actual x/z silhouettes, including
// thin vertical obstacles. Height filtering is conservative at sloped faces.
// Seated people, the carried basket and mobile stools use test.mjs separately.
function inspect(s){
 for(const sync of builders)sync(s,1);
 world.updateMatrixWorld(true);index.clear();
 const M=new T.Matrix4(),P=new T.Vector3(),Q=new T.Vector3(),R=new T.Vector3()
 world.traverseVisible(o=>{
  const g=o.geometry,p=g?.attributes?.position;
  if(!o.isMesh||!p||!o.material.visible)return;
  const n=o.isInstancedMesh?o.count:1,ix=g.index?.array,limit=ix?ix.length:p.count
  for(let h=0;h<n;h++){
   if(o.isInstancedMesh){o.getMatrixAt(h,M);M.premultiply(o.matrixWorld)}else M.copy(o.matrixWorld);
   for(let j=0;j<limit;j+=3){
    P.fromBufferAttribute(p,ix?ix[j]:j).applyMatrix4(M);
    Q.fromBufferAttribute(p,ix?ix[j+1]:j+1).applyMatrix4(M);
    R.fromBufferAttribute(p,ix?ix[j+2]:j+2).applyMatrix4(M);
    let ymin=Math.min(P.y,Q.y,R.y),ymax=Math.max(P.y,Q.y,R.y)
    if(ymax<-.075||ymin>1.89)continue;
    let x0=Math.min(P.x,Q.x,R.x),x1=Math.max(P.x,Q.x,R.x),z0=Math.min(P.z,Q.z,R.z),z1=Math.max(P.z,Q.z,R.z)
    if(x1< -6||x0>34||z1< -4.4||z0>5.67)continue;
    // 4.5 cm of step tolerance includes the nail heads and metal joins.
    const base=ymax<.045
    if(base&&ymin<-.075)continue
    const r=base?.02:.301,tri=[P.x,P.z,Q.x,Q.z,R.x,R.z,x0-r,z0-r,x1+r,z1+r,base,o.name||o.parent?.name||o.id,ymin,ymax]
    for(let u=Math.floor((x0-r)*2);u<=Math.floor((x1+r)*2);u++)
      for(let v=Math.floor((z0-r)*2);v<=Math.floor((z1+r)*2);v++){
       let key=u+128*v;if(!index.has(key))index.set(key,[]);index.get(key).push(tri)
      }
    nTris++
   }
  }
 })
}
function near(x,z,a,b,c,d){
 const dx=c-a,dz=d-b,w=dx*dx+dz*dz;
 const f=w?Math.max(0,Math.min(1,((x-a)*dx+(z-b)*dz)/w)):0
 return (x-a-f*dx)**2+(z-b-f*dz)**2
}
function dist2(t,x,z){
 if(x<t[6]||x>t[8]||z<t[7]||z>t[9])return Infinity
 let [a,b,c,d,e,f]=t;
 const ab=(c-a)*(z-b)-(d-b)*(x-a),bc=(e-c)*(z-d)-(f-d)*(x-c),ca=(a-e)*(z-f)-(b-f)*(x-e)
 if(ab*bc>=0&&bc*ca>=0&&ab*ca>=0&&Math.abs(ab+bc+ca)>1e-9)return 0;
 return Math.min(near(x,z,a,b,c,d),near(x,z,c,d,e,f),near(x,z,e,f,a,b));
}
let total=0,offs=0,hits=0;
let risks=new Map(),last;
// Across a board seam, a support face must be within 16 mm of sole centre.
// At 1.89 m headroom we allow 5 cm over the tallest current stand-in.
function sample(x,z,tag){
 let foot=false,r=.30**2,error=null;
 total++
 for(const tri of index.get(bins(x,z))||[]){
  if(tri[10]&&foot)continue;
  const d=dist2(tri,x,z);
  if(tri[10]){if(d<.016**2)foot=true}
  else if(d<r){r=d;error=tri}
 }
 if(!foot){offs++;if(!risks.has(tag+'gap'))risks.set(tag+'gap',{x,z})}
 if(error){hits++;const m=risks.get(tag+error[11]);if(!m||m.r>r)risks.set(tag+error[11],{x,z,r,tri:error})}
}
function checkPath(path,tag,carry=false){
 if(!path)throw Error(tag+' no route')
 for(let j=1;j<path.length;j++){
  const a=path[j-1],b=path[j],n=Math.max(1,Math.ceil(dist(a,b)/.025))
  const span=dist(a,b)
  for(let i=0;i<=n;i++){
   const x=a[0]+(b[0]-a[0])*i/n,z=a[1]+(b[1]-a[1])*i/n
   sample(x,z,tag)
   if(carry&&span>0)sample(x+.43*(b[0]-a[0])/span,z+.43*(b[1]-a[1])/span,'basket')
  }
 }
}
inspect(s);
for(let [name,stops] of tours)for(let a of [stops,stops.slice().reverse()])for(let i=1;i<a.length;i++)checkPath(route(way[a[i-1]],way[a[i]]),name);
for(let x=-5.62;x<=33.6;x+=.05)for(let z=-4.09;z<=5.36;z+=.05)if(legal(x,z))sample(x,z,'manual')
while(next(s)){
 let [i,key,id]=next(s);
 let now=[s.chairs,s.promise===3,s.hoist===1,s.closed].join(':');
 if(last!==now){inspect(s);last=now}
 const path=route(s.people[i],way[key],s,i);
 checkPath(path,id,i===1&&s.loan===2)
 s.people[i]=[...way[key]];
 s.yaw[i]=['map','repair','pier','outer','pass','exit','bench','basket'].includes(key)?0:key==='swap'?2.52:Math.PI;
 if(!act(s,i,id))throw Error('failed '+id);
 advance(s,4);if(s.closing){advance(s,720);advance(s,4)}if(s.watching)advance(s,177);
}
for(let [k,v] of risks)console.log(k,JSON.stringify(v,(k,v)=>typeof v==='number'?+v.toFixed(3):v))
console.log({samples:total,obstructed:hits,unsupported:offs,triangleVisits:nTris})
assert(s.end&&s.redeemed&&s.won)
assert.equal(hits,0,'visible obstacle in 60 cm wide corridor')
assert.equal(offs,0,'no supporting surface')
