// Build real world geometry (not a hand-written replica); canvas/actor
// visual hosts only mocked. Actual browser appearance is a separate gate.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const ep=path.resolve(process.env.EP01_NATIVE_ROOT||path.resolve(__dirname,'../..'));
const candidate=path.resolve(process.env.EP01_WORLD_JS||path.resolve(ep,'src/world.js'));
const T=require(path.join(ep,'src/three.min.js'));
global.window=global;global.THREE=T;global.location={search:process.env.EP01_NATIVE_QUERY||''};
function image(w,h){return {data:new Uint8ClampedArray(w*h*4).fill(127)};}
global.document={createElement:()=>{const c={width:1,height:1};c.getContext=()=>new Proxy({canvas:c,createImageData:image,getImageData:(_x,_y,w,h)=>image(w,h),measureText:()=>({width:10}),createLinearGradient:()=>({addColorStop(){}}),createRadialGradient:()=>({addColorStop(){}})},{get:(o,k)=>o[k]||(()=>{})});return c;}};
global.EP01Layout=require(path.join(ep,'src/layout.js'));global.EP01Space=require(path.join(ep,'src/space.js'));global.EP01Story=require(path.join(ep,'src/story.js'));
require(path.join(ep,'assets/models/desk-details.js'));
global.EP01Cat={build:()=>({group:new T.Group()})};
global.EP07Characters={create:()=>({make:(_id,parent)=>{const m=new T.Group();parent.add(m);return m;},profile:()=>({height:1.7})})};
let tex=Object.create(null);const TX=new Proxy(tex,{get:(o,k)=>o[k]||(o[k]=new T.DataTexture(new Uint8Array([127,127,127,255]),1,1))});
require(candidate);
const actualWorld=global.buildEP01World(T,EP01Layout,TX),root=actualWorld.root;root.updateMatrixWorld(true);
// R15's actual new separately mounted optics and residential joinery.
// Stage-only cavity/foil host groups use the original real positions; their
// render artwork is mocked, but new furniture prop geometry is actual.
require(path.join(ep,'src/sofa-glass.js'));require(process.env.EP01_RESIDENCE_JS||path.join(ep,'src/residence.js'));
const cavity=new T.Group();cavity.position.set(-3.93,EP01Story.floorHeight(EP01Story.anchors.sofa),.35);root.add(cavity);
const foil=new T.Group();foil.position.set(-3.56,.019,.35);root.add(foil);root.updateMatrixWorld(true);
const glassMont=EP01SofaGlass.mount(T,actualWorld,foil);const residential=EP01Residence.fitOut(T,actualWorld,{cavity},TX);root.updateMatrixWorld(true);
assert(glassMont.cup&&residential.shell&&root.getObjectByName('clothTiger')&&root.getObjectByName('deskArchitecturalTimberModel'));





const V=(...a)=>new T.Vector3(...a),blanket=root.getObjectByName('sofaBlueGrayDrapedWovenThrow'),a=blanket.geometry.attributes.position;const sofa=blanket.parent,parts=sofa.children.filter(o=>/^sofa(Upholstery(?:Seat|Base)|TailoredBackPanel|SeatLoadEndBridge)/.test(o.name));const floorNames=['floorSupport','floor12cmBoards','rug','greenMat'],floors=floorNames.map(n=>root.getObjectByName(n)).filter(Boolean);const row=[];for(let i=0;i<=32;i++){const pts=[];for(let j=0;j<=80;j++)pts.push(blanket.localToWorld(V().fromBufferAttribute(a,i*81+j)));const end=pts.at(-1),floor=new T.Raycaster(V(end.x,2,end.z),V(0,-1,0)).intersectObjects(floors,false)[0],length=pts.slice(1).reduce((s,p,j)=>s+p.distanceTo(pts[j]),0),tail=pts.slice(53).reduce((s,p,j)=>s+p.distanceTo(pts[j+52]),0),lower=pts[52];row.push({i,first:pts[0].toArray(),end:end.toArray(),floor:floor?.point.y??null,lower:lower.toArray(),tailM:tail,totalM:length,verticalM:lower.y-(floor?.point.y??0),gapMm:(end.y-(floor?.point.y??0))*1000,distToChip:Math.hypot(end.x-EP01Layout.CHIPS[0].x,end.z-EP01Layout.CHIPS[0].z)});}
const H=()=>crypto.createHash('sha256'),hash=x=>H().update(x).digest('hex'),other=[];root.traverse(o=>{if(o.isMesh&&o!==blanket&&o.name!=='sofaWovenThrowBoundHem')other.push([o.name,o.matrixWorld.elements,hash(Buffer.from(o.geometry.attributes.position.array.buffer))]);});
require(path.join(ep,'src/physical-space.js'));const occ=new EP01PhysicalSpace.SceneOccupancy(T,{root});const occupancy=[];for(const mode of ['human','micro']){let r=mode==='human'?.20:.014,rows=[];for(let x=-7.6;x<=7.61;x+=.19)for(let z=-4.1;z<=4.11;z+=.19)rows.push(occ.test([x,z],r,mode)?1:0);for(let x=-6.4;x<=-3.4;x+=.025)for(let z=-2.3;z<=2.4;z+=.025)rows.push(occ.test([x,z],r,mode)?1:0);occupancy.push({mode,n:rows.length,hash:hash(Buffer.from(rows)),blocked:rows.filter(v=>!v).length,bits:Buffer.from(rows).toString('base64')});}
const routeRows=[],affected=[];for(let t=0;t<=1800;t+=.025)for(const id of EP01Story.ids){const p=EP01Story.at(id,t).p;if(p[0]<-5.3||p[0]>-3.3||p[1]<.4||p[1]>1.8)continue;routeRows.push(occ.test(p,.014,'micro')?1:0);affected.push({t,id,p});}
const firstRoute=[];for(let j=0;j<=10000;j++){const p=EP01Space.routePosition('first',j/10000);firstRoute.push(occ.test(p,.014,'micro')?1:0);}
const sofaOnlyRoot=new T.Group(),sofaOnly=new T.Group();sofaOnly.name='referencePart_sofa';sofaOnlyRoot.add(sofaOnly);for(const m of sofa.children.filter(o=>o===blanket||o.name==='sofaWovenThrowBoundHem')){const cl=m.clone();cl.matrix.copy(m.matrixWorld);cl.matrixAutoUpdate=false;sofaOnly.add(cl);}const clothOcc=new EP01PhysicalSpace.SceneOccupancy(T,{root:sofaOnlyRoot});const direct=affected.map(r=>clothOcc.test(r.p,.014,'micro')?1:0);const route={n:routeRows.length,hash:hash(Buffer.from(routeRows)),blocked:routeRows.filter(v=>!v).length,firstN:firstRoute.length,firstHash:hash(Buffer.from(firstRoute)),firstBlocked:firstRoute.filter(v=>!v).length,clothDirectBlocked:direct.filter(v=>!v).length,clothFirstBlocked:Array.from({length:10001},(_,i)=>clothOcc.test(EP01Space.routePosition('first',i/10000),.014,'micro')).filter(v=>!v).length};
console.log(JSON.stringify({sourceSHA:hash(fs.readFileSync(candidate)),row,route,otherHash:hash(JSON.stringify(other)),occupancy,physicalDrape:blanket.userData.physicalDrape},null,2));
