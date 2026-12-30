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



const cup=root.getObjectByName('orangeTableDrinkGlass'),coaster=root.getObjectByName('orangeTablePaperCoaster'),table=root.getObjectByName('orangeTablePaintedSolidTop');assert(cup&&coaster&&table);
const c=cup.getWorldPosition(new T.Vector3()),ray=(x,z,up=false)=>new T.Raycaster(new T.Vector3(c.x+x,up?.45:.65,c.z+z),new T.Vector3(0,up?1:-1,0),0,.5).intersectObject(cup,false).map(h=>h.point.y);
const samples=[];for(const r of [0,.0005,.0015,.008,.016,.024,.026])for(let i=0;i<8;i++){const a=i*Math.PI/4,x=r*Math.cos(a),z=r*Math.sin(a);samples.push({r,x,z,down:ray(x,z),up:ray(x,z,true)});}
const g=cup.geometry,b=new T.Box3().setFromObject(cup),hash=a=>crypto.createHash('sha256').update(a).digest('hex'),others=[];root.traverse(o=>{if(o.isMesh&&o!==cup)others.push([o.name,o.matrixWorld.elements,hash(Buffer.from(o.geometry.attributes.position.array.buffer))]);});
require(path.join(ep,'src/physical-space.js'));const occ=new EP01PhysicalSpace.SceneOccupancy(T,{root}),bits=[];for(const mode of ['human','micro']){const r=mode==='human'?.20:.014,rows=[];for(let x=-7.6;x<7.61;x+=.19)for(let z=-4.1;z<4.11;z+=.19)rows.push(occ.test([x,z],r,mode)?1:0);for(let x=-1.1;x<.2;x+=.025)for(let z=-.4;z<1;z+=.025)rows.push(occ.test([x,z],r,mode)?1:0);bits.push({mode,n:rows.length,sha:hash(Buffer.from(rows))});}
const p=g.attributes.position,ix=g.index,ids=[],seen=new Map(),edges=new Map();for(let i=0;i<p.count;i++){const z=[p.getX(i),p.getY(i),p.getZ(i)].map(v=>Math.round(v*1e8)).join(',');if(!seen.has(z))seen.set(z,seen.size);ids.push(seen.get(z));}for(let i=0;i<ix.count;i+=3){let a=ids[ix.getX(i)],b=ids[ix.getX(i+1)],c=ids[ix.getX(i+2)];if(a===b||b===c||a===c)continue;for(const [j,k] of [[a,b],[b,c],[c,a]]){let t=Math.min(j,k)+','+Math.max(j,k);edges.set(t,(edges.get(t)||0)+1);}}
const topology={boundaryEdges:[...edges.values()].filter(v=>v===1).length,nonmanifold:[...edges.values()].filter(v=>v>2).length};
console.log(JSON.stringify({sourceSHA:hash(fs.readFileSync(candidate)),box:[b.min.toArray(),b.max.toArray()],material:[cup.material.type,cup.material.roughness,cup.material.opacity,cup.material.side],matrix:cup.matrixWorld.elements,samples,topology,otherGeometrySHA:hash(JSON.stringify(others)),occupancy:bits},null,2));
