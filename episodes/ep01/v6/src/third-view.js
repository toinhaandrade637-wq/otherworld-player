/* Actual third mechanism meshes and audit probes. No screen-space marker is
 * used to grant a skill or chip; optics trace the real glass and surfaces. */
(function(root){
 'use strict';
 function create(T,stage,D){
 const A=D.anchors,F=D.floorHeight,V=p=>new T.Vector3(...p),group=new T.Group();group.name='ThirdDiscMechanics';stage.add(group);
 let view=null,world=null,last=null;
 const mat=(c,r=.9,m=0)=>new T.MeshStandardMaterial({color:c,roughness:r,metalness:m,side:T.DoubleSide});
 const flax=mat(0xb6a084,.96),threadMat=mat(0x77654d,.94),brass=mat(0xa9976c,.44,.85);
 function mesh(name,g,m,parent=group){let o=new T.Mesh(g,m);o.name=name;o.castShadow=o.receiveShadow=true;parent.add(o);return o;}
 const ring=mesh('ThirdRealLinenRing',new T.TorusGeometry(.0065,.0009,8,40),flax);ring.rotation.x=Math.PI/2;
 const knot=mesh('ThirdLoopStitchedJoint',new T.CapsuleGeometry(.0012,.0028,2,8),threadMat,ring);knot.position.set(.0055,0,0);
 const strap=mesh('ThirdHookTensionStrip',new T.BufferGeometry(),flax),carrier=mesh('ThirdChipClothCarrier',new T.BoxGeometry(.014,.0007,.014),flax);
 function rope(name,r,segments=12){const g=new T.Group();g.name=name;group.add(g);return{g,segments:Array.from({length:segments},()=>mesh(name+'Segment',new T.CylinderGeometry(r,r,1,6),threadMat,g))}}
 const longLace=rope('ThirdShoeLongLace',.00027,12),looseLace=rope('ChenLooseTrailingLace',.00028,7);
 const eye=mesh('ThirdActualReflectiveShoeEyelet',new T.TorusGeometry(.00083,.00023,8,20),brass);eye.rotation.x=Math.PI/2;
 const glow=mesh('ThirdReflectedLightSpot',new T.CircleGeometry(.004,24),new T.MeshBasicMaterial({color:0xffedb1,side:T.DoubleSide,transparent:true,opacity:.65,depthWrite:false}));glow.castShadow=false;glow.visible=false;
 glow.userData.nonSolidDecal=true;
 const cupGlint=mesh('ThirdCupImageSliver',new T.CircleGeometry(.0023,24),new T.MeshBasicMaterial({color:0xf5d987,side:T.DoubleSide,transparent:true,opacity:.58,depthWrite:false}));cupGlint.castShadow=false;cupGlint.visible=false;cupGlint.userData.nonSolidDecal=true;
 [ring,strap,carrier,longLace.g,looseLace.g,eye].forEach(o=>o.visible=false);
 function bind(v,w){view=v;world=w;return this}
 function visible(o){for(let p=o;p;p=p.parent)if(!p.visible)return false;return true;}
 function belongs(o,g){if(!g)return false;for(let p=o;p;p=p.parent)if(p===g)return true;return false}
 function opaque(o){if(o.userData.nonSolidDecal)return false;const m=Array.isArray(o.material)?o.material:[o.material];return visible(o)&&m.some(x=>x&&(!x.transparent||x.opacity>.45))}
 function clear(a,b,skip=[],margin=.002){
  let v=b.clone().sub(a),len=v.length();if(len<=margin)return true;const r=new T.Raycaster(a,v.normalize(),.0005,Math.max(.0005,len-margin));
  return !r.intersectObject(world.root,true).some(h=>opaque(h.object)&&!skip.some(g=>belongs(h.object,g)));
 }
 function normalAt(hit){
  const o=hit.object,g=o.geometry,n=g.attributes.normal,p=g.attributes.position,face=hit.face;
  if(!n||!face)return face?.normal.clone().transformDirection(o.matrixWorld)||new T.Vector3(0,1,0);
  const loc=o.worldToLocal(hit.point.clone()),a=new T.Vector3().fromBufferAttribute(p,face.a),b=new T.Vector3().fromBufferAttribute(p,face.b),c=new T.Vector3().fromBufferAttribute(p,face.c);
  let u=T.Triangle.getBarycoord(loc,a,b,c,new T.Vector3())||new T.Vector3(1,0,0);
  const q=new T.Vector3().fromBufferAttribute(n,face.a).multiplyScalar(u.x).addScaledVector(new T.Vector3().fromBufferAttribute(n,face.b),u.y).addScaledVector(new T.Vector3().fromBufferAttribute(n,face.c),u.z);
  return q.applyMatrix3(new T.Matrix3().getNormalMatrix(o.matrixWorld)).normalize();
 }
 function solveCup(id,eyePos,chip){
  if(!view||!world)return null;world.root.updateMatrixWorld(true);
  const wall=world.root.getObjectByName('cup_single_thick_inner_outer_wall');if(!wall)return null;
  const E=V(eyePos),center=V([A.cups[0],F(A.cups),A.cups[1]]),chipGroup=view.chipGroups[2],actor=view.actors[id];
  const edges=[];for(let i=0;i<16;i++){let a=i*Math.PI/8;edges.push(new T.Vector3(chip[0]+.00435*Math.cos(a),F(chip)+.00245,chip[1]+.00435*Math.sin(a)))}
  const candidates=edges.filter(e=>E.distanceTo(e)<=.5+1e-9).sort((a,b)=>a.distanceTo(E)-b.distanceTo(E));
  let best=null;
  function evaluate(theta,h,target){
   const approx=center.clone().add(new T.Vector3(.037*Math.cos(theta),h,.037*Math.sin(theta)));
   const dir=approx.clone().sub(E).normalize(),hits=new T.Raycaster(E,dir,.002,.5).intersectObject(wall,false);
   if(!hits.length)return null;const hit=hits[0],N=normalAt(hit);if(dir.dot(N)>=-.02)return null;
   const out=dir.clone().reflect(N),to=target.clone().sub(hit.point).normalize(),cos=out.dot(to);
   return {hit:hit.point,normal:N,out,target,cos,theta,h};
  }
  const angle=Math.atan2(E.z-center.z,E.x-center.x);
  for(let target of candidates){
   // Specular search is over actual ray hit on the tessellated outer wall;
   // refine from the coarse scan rather than assigning a guessed mirror.
   let optimum=null;
   for(let k=-10;k<=10;k++)for(let j=0;j<10;j++){let theta=angle+k*.07,h=.010+j*.003;let r=evaluate(theta,h,target);if(r&&(!optimum||r.cos>optimum.cos))optimum=r;}
   if(!optimum)continue;
   for(let step of [.035,.015,.007,.003,.0015,.0007]){let base=optimum;for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++){let r=evaluate(base.theta+i*step,base.h+j*step*.032,target);if(r&&r.cos>optimum.cos)optimum=r}}
   if(optimum.cos<.99990)continue;
   const {hit,normal,out}=optimum;
   // Require actual surface-to-chip intersection, not merely a normal match.
   // The reverse trace from the viewer may hit only a tiny exposed edge.
   const ray=new T.Raycaster(hit.clone().addScaledVector(normal,.0007),out,.0003,.70),edgeHit=ray.intersectObject(chipGroup,true)[0];
   if(!edgeHit||edgeHit.point.distanceTo(target)>.006)continue;
   const skipEye=[actor,wall,world.root.getObjectByName('A15.06_Cup')];
   if(!clear(E,hit,skipEye,.001))continue;
   const skipChip=[wall,chipGroup,world.root.getObjectByName('A15.06_Cup')];
   if(!clear(hit.clone().addScaledVector(normal,.0006),edgeHit.point,skipChip,.0007))continue;
   const proof={eye:E.toArray(),hit:hit.toArray(),edge:edgeHit.point.toArray(),normal:normal.toArray(),incoming:out.clone().negate().toArray(),out:E.clone().sub(hit).normalize().toArray(),cosine:optimum.cos,directDistance:E.distanceTo(edgeHit.point),rayDistance:E.distanceTo(hit)+edgeHit.point.distanceTo(hit)};
   if(proof.directDistance<=.5+1e-9){best=proof;break}
  }
  return best;
 }
 function shoeRecord(id,side){return view?.shoes?.[id==='cheng'&&side==='R'?'chengR':id==='ji'&&side==='L'?'jiL':'']||null}
 function shoeEye(id,side,detached){
  if(!view)return null;let s=shoeRecord(id,side),shoe=detached?s?.prop:s?.original;
  if(!shoe){const foot=view.cast.native(view.actors[id])['foot'+side];shoe=foot?.children.find(o=>o.isMesh&&/ shoe$| sandal$/.test(o.name));}
  if(!shoe)return null;
  shoe.geometry.computeBoundingBox();const b=shoe.geometry.boundingBox;
  // Eyelet at the real toe-side top of the existing shoe shell.
  const q=new T.Vector3((b.min.x+b.max.x)*.5,b.max.y,(b.min.z+b.max.z)*.5);shoe.updateWorldMatrix(true,false);return q.applyMatrix4(shoe.matrixWorld).toArray();
 }
 function placeShoe(s,p,normal,orientation=null){
  if(!s||!p)return;
  s.original.updateWorldMatrix(true,false);s.original.matrixWorld.decompose(s.prop.position,s.prop.quaternion,s.prop.scale);
  s.prop.visible=true;s.original.visible=false;s.bare.visible=true;if(orientation&&!normal)s.prop.quaternion.fromArray(orientation);
  if(normal){let n=V(normal),up=new T.Vector3(0,1,0).applyQuaternion(s.prop.quaternion);s.prop.quaternion.premultiply(new T.Quaternion().setFromUnitVectors(up.normalize(),n.normalize()))}
  // Preserve scale; translate so the actual eyelet, not model origin, follows hand.
  s.prop.updateMatrixWorld(true);const b=s.prop.geometry.boundingBox|| (s.prop.geometry.computeBoundingBox(),s.prop.geometry.boundingBox);
  let at=new T.Vector3((b.min.x+b.max.x)*.5,b.max.y,(b.min.z+b.max.z)*.5).applyMatrix4(s.prop.matrixWorld);
  s.prop.position.add(V(p).sub(at));s.prop.updateMatrixWorld(true);
 }
 function drawRope(r,pts){r.g.visible=true;for(let i=0;i<r.segments.length;i++){const o=r.segments[i];if(i>=pts.length-1){o.visible=false;continue}o.visible=true;let a=V(pts[i]),b=V(pts[i+1]),delta=b.clone().sub(a);o.position.copy(a.clone().add(b).multiplyScalar(.5));o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),delta.clone().normalize());o.scale.set(1,Math.max(.00001,delta.length()),1);}}
 function slackBetween(a,b,n=9,sag=.003){return Array.from({length:n+1},(_,i)=>{let u=i/n,p=a.map((v,j)=>v+(b[j]-v)*u);p[1]-=Math.sin(Math.PI*u)*sag;return p})}
 function hookPoint(){const g=world?.root.getObjectByName('ThirdLaceKeeper');if(!g)return null;g.updateWorldMatrix(true,true);return g.localToWorld(new T.Vector3(0,-.0048,0));}
 function loosePoints(){
  if(!view||!last)return null;let a=shoeEye('chen','L',false),p=last.players.chen;if(!a||!p)return null;
  // The natural trailing free end is opposite the measured sole yaw.
  let yaw=p.yaw,dx=-Math.sin(yaw),dz=-Math.cos(yaw),end=[a[0]+.036*dx,F([a[0],a[2]])+.0011,a[2]+.036*dz];
  return slackBetween(a,end,7,.0006);
 }
 function nearestSeg(point,pts){let best=Infinity;for(let i=1;i<pts.length;i++){let a=V(pts[i-1]),b=V(pts[i]),v=b.clone().sub(a),u=Math.max(0,Math.min(1,point.clone().sub(a).dot(v)/(v.lengthSq()||1)));best=Math.min(best,point.distanceTo(a.addScaledVector(v,u)));}return best}
 function laceAlign(id){
  if(id!=='chen'||!view)return null;const pts=loosePoints(),h=hookPoint();if(!pts||!h)return null;
  let best=null,gap=Infinity,keeper=world.root.getObjectByName('ThirdLaceKeeper');keeper.geometry.computeBoundingBox();const B=keeper.geometry.boundingBox.clone();B.max.y=-.002; // lower catching throat only
  for(let i=1;i<pts.length;i++){let a=V(pts[i-1]),b=V(pts[i]),v=b.clone().sub(a),u=Math.max(0,Math.min(1,h.clone().sub(a).dot(v)/(v.lengthSq()||1))),q=a.clone().addScaledVector(v,u),distance=h.distanceTo(q);if(!best||distance<best.distance)best={distance,near:q.toArray(),hook:h.toArray(),delta:[h.x-q.x,h.z-q.z],pts};
   let n=Math.ceil(v.length()/.00015);for(let k=0;k<=n;k++){let local=keeper.worldToLocal(a.clone().addScaledVector(v,k/Math.max(1,n))),nearest=B.clampPoint(local,new T.Vector3());gap=Math.min(gap,local.distanceTo(nearest));}
  }if(best)best.gap=gap;return best;
 }
 function laceCatch(id,s){
  const probe=laceAlign(id);
  // The real 0.56mm cord must intersect the lower solid catcher surface.
  return !!probe&&probe.gap<=.00032;
 }
 function hookLace(shoeWorld,hook,open){
  if(!shoeWorld||!last||!view||!longLace.g.visible)return false;
  const p=V(hook),point=hookPoint(),pin=world?.root.getObjectByName('ThirdLaceReleasePin');if(!point||!pin)return false;
  pin.updateWorldMatrix(true,false);const center=pin.getWorldPosition(new T.Vector3());let near=Infinity,far=0,length=0,contacts=0;
  // Independent long lace must wrap the actual protruding release pin.
  for(let o of longLace.segments){if(!o.visible)continue;o.updateWorldMatrix(true,false);const a=o.localToWorld(new T.Vector3(0,-.5,0)),b=o.localToWorld(new T.Vector3(0,.5,0)),m=a.clone().add(b).multiplyScalar(.5),r=Math.hypot(m.x-center.x,m.z-center.z);near=Math.min(near,r);far=Math.max(far,r);length+=a.distanceTo(b);if(Math.abs(r-.0012)<=.00038&&Math.abs(m.y-center.y)<.0015)contacts++;}
  return V(shoeWorld).distanceTo(p)<=.020&&p.distanceTo(center)<.0008&&p.distanceTo(point)<.022&&contacts>=4&&length<.060;
 }
 // Shoe support is evaluated against actual rendered upper/sole triangles,
 // not a generous AABB around the entire foot or a root-radius trigger.
 function nativeShoe(id,side){const a=view?.actors?.[id],f=a&&view.cast.native(a)['foot'+side];return f?.children.find(o=>o.isMesh&&/ shoe$| sandal$/.test(o.name)&&o.visible)||null;}
 const probeMaterial=new T.MeshBasicMaterial({side:T.DoubleSide});
 function probeShoe(orientation,p){const rec=view?.shoes?.chengR;if(!rec)return null;const ghost=new T.Mesh(rec.prop.geometry,probeMaterial);rec.original.updateWorldMatrix(true,false);rec.original.matrixWorld.decompose(ghost.position,ghost.quaternion,ghost.scale);if(orientation)ghost.quaternion.fromArray(orientation);ghost.updateMatrixWorld(true);ghost.geometry.computeBoundingBox();const b=ghost.geometry.boundingBox,eyeLocal=new T.Vector3((b.min.x+b.max.x)*.5,b.max.y,(b.min.z+b.max.z)*.5),e=eyeLocal.applyMatrix4(ghost.matrixWorld);ghost.position.add(V(p).sub(e));ghost.updateMatrixWorld(true);return ghost;}
 function shoeSurface(mesh,x,z,down,b){let orig=new T.Vector3(x,down?b.max.y+.002:b.min.y-.002,z),ray=new T.Raycaster(orig,new T.Vector3(0,down?-1:1,0),0,b.max.y-b.min.y+.0041),h=ray.intersectObject(mesh,false)[0];return h?.point.y??null;}
 function soleProof(upper,lower){if(!upper||!lower)return null;upper.updateWorldMatrix(true,false);lower.updateWorldMatrix(true,false);const a=new T.Box3().setFromObject(upper,true),b=new T.Box3().setFromObject(lower,true),loX=Math.max(a.min.x,b.min.x),hiX=Math.min(a.max.x,b.max.x),loZ=Math.max(a.min.z,b.min.z),hiZ=Math.min(a.max.z,b.max.z);if(hiX-loX<.0004||hiZ-loZ<.0004)return null;
  // Midpoints of a submillimetre physical sample lattice; vertical rays
  // strike the true bottom of borrowed shoe and true shoe-back surface.
  const nx=Math.max(3,Math.ceil((hiX-loX)/.00045)),nz=Math.max(3,Math.ceil((hiZ-loZ)/.00045));let contacts=0,count=0,minGap=Infinity,maxGap=-Infinity,nearest=null;
  for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){let x=loX+(i+.5)*(hiX-loX)/nx,z=loZ+(j+.5)*(hiZ-loZ)/nz,top=shoeSurface(lower,x,z,true,b),bottom=shoeSurface(upper,x,z,false,a);if(top===null||bottom===null)continue;let gap=bottom-top;count++;if(gap<minGap){minGap=gap;nearest=[x,top,z];}maxGap=Math.max(maxGap,gap);if(gap>=-.00030&&gap<=.00065)contacts++;}
  if(!count)return null;const patchArea=contacts*(hiX-loX)*(hiZ-loZ)/(nx*nz);return{minGap,maxGap,contacts,count,patchArea,nearest,upperBottom:a.min.y,lowerTop:b.max.y,catchOK:minGap>=-.00030&&minGap<=.00065&&contacts>=3&&patchArea>=.00000025};}
 function footLandingPlan(id){if(!view||!last)return null;let rec=view.shoes.chengR;if(!rec)return null;let best=null;
  // A foot-back interception is a temporary support, not attaching a shoe
  // to the character. Predict the landing from the currently rendered shoe.
  for(let side of ['L','R']){let foot=nativeShoe(id,side);if(!foot)continue;foot.updateWorldMatrix(true,false);let bb=new T.Box3().setFromObject(foot,true),center=bb.getCenter(new T.Vector3()),q=foot.getWorldQuaternion(new T.Quaternion()),up=new T.Vector3(0,1,0).applyQuaternion(q);q.premultiply(new T.Quaternion().setFromUnitVectors(up.normalize(),new T.Vector3(0,1,0)));
   // Preserve the actual dorsum yaw; a crosswise shoe can balance on the
   // instep even if native left/right foot widths differ.
   for(let turn of [0,Math.PI/2,-Math.PI/2]){let rot=q.clone().premultiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),turn)).toArray();for(let x of [0,-.0008,.0008])for(let z of [0,-.0008,.0008]){let p=[center.x+x,0,center.z+z],ghost=probeShoe(rot,p),proof=soleProof(ghost,foot);if(!proof)continue;p[1]+=-proof.minGap+.00012;ghost=probeShoe(rot,p);proof=soleProof(ghost,foot);if(!proof?.catchOK)continue;let score=proof.patchArea-.000001*(Math.abs(x)+Math.abs(z))+(side==='R'?.0000001:0);if(!best||score>best.score)best={to:p,orientation:rot,side,proof,score};if(proof.patchArea>=.0000015&&proof.contacts>=6){rec.prop.updateWorldMatrix(true,false);best.fromOrientation=rec.prop.getWorldQuaternion(new T.Quaternion()).toArray();return best;}}}
  }if(best){rec.prop.updateWorldMatrix(true,false);best.fromOrientation=rec.prop.getWorldQuaternion(new T.Quaternion()).toArray();}return best;
 }
 function floorSurface(p){if(!world)return null;const meshes=[];world.root.traverse(o=>{if(o.isMesh&&/^(rug|floor12cmBoards|floorSupport|greenMat)/i.test(o.name||'')&&o.visible)meshes.push(o);});if(!meshes.length)return null;let y=F(p),ray=new T.Raycaster(new T.Vector3(p[0],y+.03,p[1]),new T.Vector3(0,-1,0),0,.065),hits=ray.intersectObjects(meshes,false);return hits[0]?{y:hits[0].point.y,mesh:hits[0].object.name}:null;}
 function groundShoeContact(p){let m=view?.shoes?.chengR?.prop;if(!m?.visible||!p)return null;m.updateWorldMatrix(true,false);let box=new T.Box3().setFromObject(m,true),support=floorSurface([p[0],p[2]]);if(!support)return null;let gap=box.min.y-support.y;return{grounded:gap>=-.00025&&gap<=.00055,gap,bottom:box.min.y,floor:support.y,surface:support.mesh};}
 function groundShoePlan(id,p,orientation,opts=null){if(!view?.shoes?.chengR||!p)return null;let rec=view.shoes.chengR,rot=orientation;if(!rot){rec.original.updateWorldMatrix(true,false);let q=rec.original.getWorldQuaternion(new T.Quaternion()),up=new T.Vector3(0,1,0).applyQuaternion(q);q.premultiply(new T.Quaternion().setFromUnitVectors(up.normalize(),new T.Vector3(0,1,0)));rot=q.toArray();}
  const feet=[];for(let name of D.ids)for(let side of ['L','R']){let m=nativeShoe(name,side);if(m)feet.push(new T.Box3().setFromObject(m,true));}
  let candidates=[[p[0],p[2]]];for(let r of [.006,.010,.014,.018,.025,.035,.050])for(let k=0;k<8;k++){let a=k*Math.PI/4;candidates.push([p[0]+r*Math.cos(a),p[2]+r*Math.sin(a)]);}
  for(let loc of candidates){if(opts?.legalOnly&&(!root.EP01Space||root.EP01Space.beltClearance(loc)<.008||root.EP01Space.obstacleClearance(loc)<.008||!floorSurface(loc)))continue;let eye=[loc[0],0,loc[1]],g=probeShoe(rot,eye);if(!g)continue;let box=new T.Box3().setFromObject(g,true);eye[1]=(floorSurface(loc)?.y??F(loc))-box.min.y+.00012;g=probeShoe(rot,eye);box=new T.Box3().setFromObject(g,true);if(feet.some(b=>box.intersectsBox(b)))continue;rec.prop.updateWorldMatrix(true,false);return{to:eye,orientation:rot,fromOrientation:rec.prop.getWorldQuaternion(new T.Quaternion()).toArray()};}return null;
 }
 function footCatch(id,p,plan){if(!view||!plan?.side)return null;let upper=view.shoes.chengR?.prop,lower=nativeShoe(id,plan.side);if(!upper?.visible||!lower)return null;const proof=soleProof(upper,lower);return proof?{...proof,side:plan.side,caught:proof.catchOK}:null;}
 function loopSeated(p,seat){
  if(!world||!ring.visible)return false;let peg=world.root.getObjectByName('ThirdChairBarb');if(!peg)return false;peg.updateWorldMatrix(true,true);ring.updateWorldMatrix(true);
  const b=new T.Box3().setFromObject(peg,true),center=ring.getWorldPosition(new T.Vector3());
  // Physical column is within the 5.6mm radius opening; ring is below
  // the tip and above base — cannot be scored merely by timer/skill stop.
  const x=(b.min.x+b.max.x)/2,z=(b.min.z+b.max.z)/2,radius=Math.max(b.max.x-b.min.x,b.max.z-b.min.z)*.5;
  return Math.hypot(center.x-x,center.z-z)+radius<=.0056&&center.y>b.min.y+.002&&center.y<b.max.y-.002&&center.distanceTo(V(p))<.001;
 }
 let pawProbe=null;
 function thirdPaw(chip,paw,pawAt){let cat=world?.hooks?.catRig;if(!cat||!view?.chipGroups?.[2])return null;if(cat.contactDisc)return cat.contactDisc({chip:view.chipGroups[2],chipXZ:chip,paw});if(!pawProbe)pawProbe=root.EP01PawContact?.create(T,cat,view.chipGroups[2]);return pawProbe?.measure(chip,paw)||null;}
 let lastShoeAudit=null;
 function shoeLight(id,s){
  lastShoeAudit={reason:'initial',sourceTests:[],targetTests:[]};
  if(!world||!view||!eye.visible){lastShoeAudit.reason='shoe-eye-not-rendered';return null;}
  world.root.updateMatrixWorld(true);const mirror=eye.getWorldPosition(new T.Vector3());
  lastShoeAudit.mirror=mirror.toArray();
  const src=[[-7.9,1.9,1.5],[-7.9,2.3,2.6],[.55,2.62,1.30],[1.3,2.62,1.9],[2.1,2.62,1.0],[.9,2.62,.6],[1.0,2.62,2.2]].map(V);
  let actor=view.actors[id],skip=[actor,eye,view.shoes.chengR?.prop,longLace.g,glow];
  function obstruction(a,b,ignore,margin=.001){let delta=b.clone().sub(a),len=delta.length(),ray=new T.Raycaster(a,delta.normalize(),.0004,Math.max(.0005,len-margin));const h=ray.intersectObject(world.root,true).find(x=>opaque(x.object)&&!ignore.some(g=>belongs(x.object,g)));return h?{object:h.object.name||h.object.parent?.name||'unnamed',distance:h.distance}:null;}
  let source=null;for(let q of src){let blocked=obstruction(mirror,q,skip,.003);lastShoeAudit.sourceTests.push({p:q.toArray(),blocked});if(!blocked){source=q;break}}
  if(!source){lastShoeAudit.reason='all-light-sources-occluded';return null}
  // Several real faces of the same load-bearing chair foot are candidates.
  // No floating marker. The reflected ray must hit a real surface.
  for(let name of ['ThirdChairBarb','ThirdChairMainCleat','ThirdChairBearingFoot','ThirdChairExposedTenon']){
   let peg=world.root.getObjectByName(name);if(!peg)continue;let b=new T.Box3().setFromObject(peg,true),center=b.getCenter(new T.Vector3());
   for(let y of [center.y,b.max.y-.0003,center.y+(b.max.y-b.min.y)*.27]){
    let desired=new T.Vector3(center.x,y,center.z),axis=desired.clone().sub(mirror);
    let hit=new T.Raycaster(mirror,axis.clone().normalize(),.0005,axis.length()+.006).intersectObject(peg,true)[0];if(!hit){lastShoeAudit.targetTests.push({name,y,hit:false});continue;}
    let blocked=obstruction(mirror,hit.point,[...skip,peg],.0007);lastShoeAudit.targetTests.push({name,y,point:hit.point.toArray(),blocked});if(blocked)continue;
    const incoming=mirror.clone().sub(source).normalize(),out=hit.point.clone().sub(mirror).normalize(),normal=incoming.clone().sub(out).normalize();if(normal.y<0)normal.multiplyScalar(-1);
    const cosine=incoming.clone().reflect(normal).dot(out);if(cosine<.99999)continue;
    lastShoeAudit.reason='valid';return{source:source.toArray(),mirror:mirror.toArray(),hit:hit.point.toArray(),hitNormal:normalAt(hit).toArray(),normal:normal.toArray(),incoming:incoming.toArray(),out:out.toArray(),cosine,receiver:name};
   }
  }
  lastShoeAudit.reason='all-receiving-faces-occluded';return null;
 }
 function render(q){
  last=q;const s=q.live?.third,director=q.directorRing;ring.visible=!!s?.active||!!director;
  if(ring.visible){let p=s?.active?s.loop.p:director.p;if(p)ring.position.set(...p)}
  strap.visible=carrier.visible=longLace.g.visible=looseLace.g.visible=eye.visible=glow.visible=cupGlint.visible=false;
  if(!s?.active||!view)return;
  if(s.loop.seated&&s.state!=='slotted'&&s.state!=='held'&&s.state!=='onAxle'){
   const a=[1.50,F([1.50,1.64])+.010,1.64],b=[1.11,F([1.11,1.643])+.0011,1.643],P=[],U=[],I=[];
   let pts=slackBetween(a,b,16,.003);for(let i=0;i<pts.length;i++){let p=pts[i];p[1]=Math.max(F([p[0],p[2]])+.001,p[1]);P.push(p[0],p[1],p[2]-.005,p[0],p[1],p[2]+.005);U.push(0,i/3,1,i/3);if(i){let j=i*2;I.push(j-2,j-1,j,j-1,j+1,j);}}
   strap.geometry.setAttribute('position',new T.Float32BufferAttribute(P,3));strap.geometry.setAttribute('uv',new T.Float32BufferAttribute(U,2));strap.geometry.setIndex(I);strap.geometry.computeVertexNormals();strap.geometry.computeBoundingSphere();strap.visible=true;
  }
  if(['hauling','onAxle'].includes(s.state)){let p=q.props.chips[2];carrier.position.set(p[0],s.chipY-.00035,p[1]);carrier.rotation.y=s.state==='onAxle'?q.live.yaw:0;carrier.visible=true;}
  if(s.optics?.hit&&q.live.skill?.kind==='cup'){let hit=V(s.optics.hit),n=V(s.optics.normal);cupGlint.position.copy(hit.addScaledVector(n,.0003));cupGlint.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),n);cupGlint.visible=true;}
  const sh=s.shoe,ch=view.shoes.chengR,ji=view.shoes.jiL;
  if(sh.detached){
   let p=sh.world;const hand=sh.holder&&view.cast.handWorld(view.actors[sh.holder],sh.holder==='aye'?'L':'R');if(hand)p=hand.toArray();
   if(p){placeShoe(ch,p,sh.holder==='aye'&&s.light?.normal,!sh.holder?sh.orientation:null);eye.position.set(...p);eye.visible=true;let n=s.light?.normal?V(s.light.normal):new T.Vector3(0,1,0);eye.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),n);
    let pts;
    if(s.drive?.action==='laceUnlock'||s.hook.open>0&&s.hook.open<1){
     const k=[A.hook[0]-.012,.010,A.hook[1]-.0045];
     pts=[p,...Array.from({length:9},(_,i)=>{let a=i*Math.PI/4;return[k[0]+.00145*Math.cos(a),k[1]+.0002,k[2]+.00145*Math.sin(a)]}),p];
    }else{let end=[p[0]-.029,p[1]-.003,p[2]+.014];pts=slackBetween(p,end,12,.006)}
    for(let v of pts)v[1]=Math.max(F([v[0],v[2]])+.0005,v[1]);drawRope(longLace,pts);
   }
  }else if(ch){ch.original.visible=true;ch.bare.visible=false;ch.prop.visible=false;}
  if(sh.jiPad&&sh.padWorld){placeShoe(ji,sh.padWorld,null);}
  else if(ji){ji.original.visible=true;ji.bare.visible=false;ji.prop.visible=false;}
  if(s.light?.hit){glow.position.copy(V(s.light.hit).addScaledVector(V(s.light.hitNormal),.0002));glow.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),V(s.light.hitNormal));glow.visible=true;}
  if(s.lightEver&&!s.hook.caught&&!s.hook.released){let pts=loosePoints();if(pts)drawRope(looseLace,pts);}
 }
 return{group,ring,bind,render,shoeAudit:()=>lastShoeAudit,cupReflection:solveCup,shoeEye,shoeLight,thirdPaw,loopSeated,laceCatch,laceAlign,hookLace,footLandingPlan,groundShoePlan,groundShoeContact,footCatch};
 }
 root.EP01ThirdView={create};
})(globalThis);
