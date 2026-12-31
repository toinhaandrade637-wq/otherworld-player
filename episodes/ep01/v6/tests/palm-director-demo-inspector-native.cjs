const fs=require('fs'),path=require('path'),vm=require('vm'),crypto=require('crypto'),assert=require('assert/strict');
const base=process.env.EP01_ROOT||path.resolve(__dirname,'..'),T=require(path.join(base,'src/three.min.js'));global.window=global;global.THREE=T;global.self=global;global.location={search:process.env.EP01_QUERY||''};global.Path2D=class {constructor(d){this.d=d;}};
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
const W=buildEP01World(T,L,TX),V=EP01StageView.create(T,L,D,W,TX);V.thirdView.bind(V,W);EP01PropConstruction.apply(T,W,V,D);EP01SofaGlass.mount(T,W,V.foil);EP01Residence.fitOut(T,W,V,TX);W.root.updateMatrixWorld(true);
const visible=o=>{for(let p=o;p;p=p.parent)if(!p.visible)return false;return true};
function pose(t,id,dy){let q=D.sample(t);V.render(q);W.root.updateMatrixWorld(true);return q;}
const source=fs.readFileSync(path.join(base,'src/main.js'),'utf8'),start=source.indexOf('function actualPalmBlock'),end=source.indexOf('const chipSafetyValues=',start),controller={game:{out:Object.fromEntries(D.ids.map(x=>[x,false]))}};
const old=new Function('T','stageView','Story','live',source.slice(start,end)+';return actualPalmBlock')(T,V,D,controller);
const target=[D.palms.lin[0],L.GREEN_MAT.h+.0026,D.palms.lin[1]],sensor=new T.Box3(new T.Vector3(target[0]-.0018,target[1]-.0018,target[2]-.0018),new T.Vector3(target[0]+.0018,target[1]+.003,target[2]+.0018));
const v=new T.Vector3();
function triPoints(o){const p=o.geometry.attributes.position,ix=o.geometry.index,n=ix?ix.count:p.count,a=[];for(let j=0;j<n-2;j+=3){let row=[];for(let k=0;k<3;k++){let i=ix?ix.getX(j+k):j+k;if(o.getVertexPosition)o.getVertexPosition(i,v);else v.fromBufferAttribute(p,i);v.applyMatrix4(o.matrixWorld);row.push(v.toArray());}a.push(row);}return a;}
function yHit(t,x,z){const [a,b,c]=t,det=(b[2]-c[2])*(a[0]-c[0])+(c[0]-b[0])*(a[2]-c[2]);if(Math.abs(det)<1e-16)return null;const u=((b[2]-c[2])*(x-c[0])+(c[0]-b[0])*(z-c[2]))/det,v=((c[2]-a[2])*(x-c[0])+(a[0]-c[0])*(z-c[2]))/det,w=1-u-v;if(Math.min(u,v,w)<-1e-9)return null;return u*a[1]+v*b[1]+w*c[1];}

function tr(o,p){const T=triPoints(o),out=[];for(const a of T){let v=a.map(([x,y,z])=>[(x-p[0])*1000,y*1000,(z-p[1])*1000]),[u,w,k]=v,det=(w[0]-u[0])*(k[2]-u[2])-(w[2]-u[2])*(k[0]-u[0]);if(Math.abs(det)<1e-10)continue;if(det<0){v=[u,k,w];det=-det;}const [a0,b0,c0]=v,dx=((b0[1]-a0[1])*(c0[2]-a0[2])-(c0[1]-a0[1])*(b0[2]-a0[2]))/det,dz=((b0[0]-a0[0])*(c0[1]-a0[1])-(c0[0]-a0[0])*(b0[1]-a0[1]))/det;out.push({p:v.map(q=>[q[0],q[2]]),dx,dz,y:a0[1]-dx*a0[0]-dz*a0[2],bb:[Math.min(...v.map(q=>q[0])),Math.min(...v.map(q=>q[2])),Math.max(...v.map(q=>q[0])),Math.max(...v.map(q=>q[2]))],name:o.name||o.geometry.type});}return out;}
function clip(poly,a,b){let out=[],cross=p=>(b[0]-a[0])*(p[1]-a[1])-(b[1]-a[1])*(p[0]-a[0]);for(let i=0;i<poly.length;i++){const p=poly[i],q=poly[(i+1)%poly.length],u=cross(p),v=cross(q);if(u>=-1e-9)out.push(p);if((u>1e-9&&v< -1e-9)||(u< -1e-9&&v>1e-9)){const t=u/(u-v);out.push([p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t]);}}return out;}
function minGap(hand,support){let min=Infinity,pair=null,overlap=0;for(const h of hand)for(const s of support){if(h.bb[2]<s.bb[0]||h.bb[0]>s.bb[2]||h.bb[3]<s.bb[1]||h.bb[1]>s.bb[3])continue;let p=h.p;for(let j=0;j<3&&p.length;j++)p=clip(p,s.p[j],s.p[(j+1)%3]);if(p.length<3)continue;overlap++;for(let [x,z] of p){let gap=(h.y-s.y)+(h.dx-s.dx)*x+(h.dz-s.dz)*z;if(gap<min){min=gap;pair={hand:h.name,support:s.name,x,z,handY:h.y+h.dx*x+h.dz*z,supportY:s.y+s.dx*x+s.dz*z};}}}return {min:Number.isFinite(min)?min:null,pair,overlap};}
function freeze(o,omit){const H=crypto.createHash('sha256');o.traverse(m=>{if(omit.has(m)||!m.isMesh||!visible(m))return;H.update(m.name);H.update(JSON.stringify(m.matrixWorld.elements));const a=m.geometry?.attributes?.position;if(a)H.update(Buffer.from(a.array.buffer,a.array.byteOffset,a.array.byteLength));});return H.digest('hex');}
function record(id,t,dy){const q=pose(t,id,dy),i=D.order.indexOf(id),p=D.palms[id],target=[p[0],L.GREEN_MAT.h+.0026,p[1]],rig=V.cast.native(V.actors[id]),arm=EP01MechanicalContact.armMeshes(rig,'R'),palm=arm.filter(x=>/\/R palm$/.test(x.name)),fingers=arm.filter(x=>/\/R fingers$/.test(x.name)),ring=V.palmRings[i],ringB=new T.Box3().setFromObject(ring,true),handB=new T.Box3();for(let o of arm)handB.union(new T.Box3().setFromObject(o,true));
 const support=[],padSurfaces=[],named=[];
 V.keyPad.traverse(o=>{if(!o.isMesh||!visible(o)||!o.geometry?.attributes?.position)return;const b=new T.Box3().setFromObject(o,true);if(b.max.x>=handB.min.x-.001&&b.min.x<=handB.max.x+.001&&b.max.z>=handB.min.z-.001&&b.min.z<=handB.max.z+.001&&b.max.y>=.010&&b.min.y<=handB.max.y+.002){padSurfaces.push(o);if(/palm|collar|guide|shield/.test(o.name))named.push({name:o.name,x:b.getCenter(new T.Vector3()).x,y:b.max.y,z:b.getCenter(new T.Vector3()).z});}if(o===ring||o.name==='inlaid_palm'&&Math.abs(b.getCenter(new T.Vector3()).x-p[0])<.001&&Math.abs(b.getCenter(new T.Vector3()).z-p[1])<.001||(!o.name&&o.geometry.type==='CylinderGeometry'&&Math.abs(b.getCenter(new T.Vector3()).x-p[0])<.0001&&Math.abs(b.getCenter(new T.Vector3()).z-p[1])<.0001&&b.max.x-b.min.x<.004))support.push(o);});
 const aT=arm.flatMap(o=>tr(o,p)),pT=palm.flatMap(o=>tr(o,p)),fT=fingers.flatMap(o=>tr(o,p)),sT=support.flatMap(o=>tr(o,p)),allT=padSurfaces.flatMap(o=>tr(o,p));
 const noArm=new Set(arm),model=rig.footR.parent,armJ=['upper arm.R','forearm.R','hand.R'].map(n=>model.getObjectByName(n).getWorldPosition(new T.Vector3()));
 const palmHit=minGap(pT,sT),palmLocal=palmHit.pair?palm[0].worldToLocal(new T.Vector3(p[0]+palmHit.pair.x/1000,palmHit.pair.handY/1000,p[1]+palmHit.pair.z/1000)).toArray():null;return{id,t,dy,palm:palmHit,palmLocal,fingers:minGap(fT,sT),allArm:minGap(aT,allT),named,support:support.map(o=>o.name||o.geometry.type),sceneWithoutRightArm:freeze(W.root,noArm),bodyHash:freeze(V.actors[id],noArm),otherHash:D.ids.filter(k=>k!==id).map(k=>freeze(V.actors[k],new Set())),limbs:[armJ[0].distanceTo(armJ[1]),armJ[1].distanceTo(armJ[2])],marker:V.auditContact(id,target,'R'),oldBlock:old(id,target),palmState:q.palms[i],qHash:crypto.createHash('sha256').update(JSON.stringify(q)).digest('hex'),armHash:freeze(V.actors[id],new Set()),armJ:armJ.map(v=>v.toArray()),activeFit:rig.ep01PalmSurfaceOverride===true,capTravel:V.keyPad.getObjectByName('keySlidingHatch').position.x};
}


const verifier=EP01PalmSurfaceContact.create(T,W,V,D);
const make=(t=1780)=>{const q=D.sample(t);return {...q,ruleDemo:true,palms:D.order.map(()=>false),rule:{...q.rule,keyInserted:false,palms:Object.fromEntries(D.order.map(id=>[id,null]))}};};
function draw(q){V.render(q);W.root.updateMatrixWorld(true);}
const q=make(),before=JSON.stringify(q);draw(q);const proof=verifier.inspectDirector('zhou');assert.equal(JSON.stringify(q),before);const ring=V.palmRings[0];assert.equal(ring.material.color.getHexString(),'e9e5d8');
if(!location.search.includes('directorPalmSurfaceFit=1')){assert(!proof.ok);console.log(JSON.stringify({scope:'Unfitted source demo pose rejected; pale actual ring and no mutation',proof},null,2));process.exit();}
assert(proof.ok,JSON.stringify(proof));assert(proof.central&&proof.skinGap>=0&&proof.skinGap<.000002&&proof.clearance>=0&&proof.marker<=.002&&proof.keySeatError<.0008);
const negatives=[];function deny(name,r){assert(!r.ok,JSON.stringify(r));negatives.push({name,...r});}
deny('other-person',verifier.inspectDirector('lin'));
const hatch=V.keyPad.getObjectByName('keySlidingHatch'),oldHatch=hatch.position.x;hatch.position.x=0;V.keyPad.updateMatrixWorld(true);deny('actual-hatch-closed',verifier.inspectDirector('zhou'));hatch.position.x=oldHatch;
const oldKey=V.key.position.clone();V.key.position.y+=.003;V.key.updateMatrixWorld(true);deny('actual-key-unseated',verifier.inspectDirector('zhou'));V.key.position.copy(oldKey);
const rig=V.cast.native(V.actors.zhou),hand=rig.footR.parent.getObjectByName('hand.R'),originalHand=hand.position.clone();hand.position.copy(hand.parent.worldToLocal(hand.getWorldPosition(new T.Vector3()).add(new T.Vector3(0,.0005,0))));W.root.updateMatrixWorld(true);deny('actual-hand-raised',verifier.inspectDirector('zhou'));hand.position.copy(originalHand);
const altered=make();altered.players.zhou.target=altered.players.zhou.target.slice();altered.players.zhou.target[1]+=.0003;draw(altered);deny('non-source-target',verifier.inspectDirector('zhou'));
draw(make(1779.649));deny('outside-authored-press',verifier.inspectDirector('zhou'));
draw(q);assert(verifier.inspectDirector('zhou').ok);assert.equal(JSON.stringify(q),before);assert.equal(V.palmRings[0].material.color.getHexString(),'e9e5d8');
console.log(JSON.stringify({scope:'Exact genuine director pose with synthetic demo rule state reset false, read-only actual native own central palm geometry and true key/hatch, no cue/score mutation',proof,negatives,white:true,originalQUnchanged:true},null,2));
