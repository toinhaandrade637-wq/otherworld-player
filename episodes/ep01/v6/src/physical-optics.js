/* Optional EP01 optical presentation only. The actual collision/skill mesh,
 * raycast, source selection, controller/scoring and physical state stay
 * untouched. No invented light objects, decals, cube captures or glowing
 * circles. A stable proof drives local BRDF approximations on real surfaces.
 * Native screen-space transmission is not full multi-medium ray tracing.
 */
(function(root){'use strict';
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const finite3=p=>Array.isArray(p)&&p.length===3&&p.every(Number.isFinite);
function cupProof(T,p){
 if(!p||![p.eye,p.hit,p.edge,p.normal,p.incoming,p.out].every(finite3)||!(p.cosine>=.9999&&p.directDistance<=.5+1e-9))return null;
 const V=a=>new T.Vector3(...a),H=V(p.hit),N=V(p.normal).normalize(),I=H.clone().sub(V(p.edge)).normalize(),O=V(p.eye).sub(H).normalize();
 const score=I.clone().reflect(N).dot(O);if(score<.9999||I.dot(V(p.incoming).normalize())<.99999||O.dot(V(p.out).normalize())<.99999)return null;
 return{hit:H,N,source:V(p.edge),out:O,incoming:I,verifiedCosine:score,distance:H.distanceTo(V(p.edge))};
}
function shoeProof(T,p){
 if(!p||![p.source,p.mirror,p.hit,p.hitNormal,p.normal,p.incoming,p.out].every(finite3)||p.cosine<.998||typeof p.receiver!=='string')return null;
 const V=a=>new T.Vector3(...a),H=V(p.hit),M=V(p.mirror),N=V(p.normal).normalize(),R=V(p.hitNormal).normalize(),I=M.clone().sub(V(p.source)).normalize(),O=H.clone().sub(M).normalize();
 const score=I.clone().reflect(N).dot(O);if(score<.998||I.dot(V(p.incoming).normalize())<.99999||O.dot(V(p.out).normalize())<.99999||R.dot(O)>=-.005)return null;
 return{hit:H,mirror:M,N,receiverNormal:R,source:V(p.source),out:O,incoming:I,verifiedCosine:score,receiver:p.receiver,projectedCosine:Math.abs(I.dot(N))};
}
// Actual LatheGeometry uses profileCount vertices/radial row. Keep the
// physical reference mesh (positions, normals, index) exactly untouched.
function stripGeometry(T,g,profileCount,radial,segments){
 const P=[],N=[],U=[],I=[],remap=new Map(),srcP=g.attributes.position,srcN=g.attributes.normal,srcU=g.attributes.uv,ix=g.index;
 function get(id){if(remap.has(id))return remap.get(id);const j=P.length/3,p=[srcP.getX(id),srcP.getY(id),srcP.getZ(id)],n=[srcN.getX(id),srcN.getY(id),srcN.getZ(id)];P.push(...p);N.push(...n);
 // No polar centre in side strips. V physical height, U circumferential.
 U.push(srcU.getX(id),p[1]/.110);remap.set(id,j);return j;}
 for(const j of segments)for(let r=0;r<radial;r++){let k=(r*(profileCount-1)+j)*6;for(let a=0;a<6;a++)I.push(get(ix.getX(k+a)));}
 const out=new T.BufferGeometry();out.setAttribute('position',new T.Float32BufferAttribute(P,3));out.setAttribute('normal',new T.Float32BufferAttribute(N,3));out.setAttribute('uv',new T.Float32BufferAttribute(U,2));out.setIndex(I);out.computeBoundingBox();out.computeBoundingSphere();return out;
}
function flatDisc(T,g,profileCount,radial,ringIndex,up){
 const p=g.attributes.position,r=Math.hypot(p.getX(ringIndex),p.getZ(ringIndex)),y=p.getY(ringIndex),P=[0,y,0],N=[0,up,0],U=[.5,.5],I=[];
 // One exact centre vertex, one unique ordered ring and Cartesian UV.
 // The old per-sector coincident polar vertices are not duplicated. Every
 // fragment of this physically planar face has the SAME analytical normal.
 for(let j=0;j<radial;j++){const k=j*profileCount+ringIndex,x=p.getX(k),z=p.getZ(k);P.push(x,y,z);N.push(0,up,0);U.push(.5+x/(2*r),.5+z/(2*r));}
 for(let j=0;j<radial;j++){const a=1+j,b=1+(j+1)%radial;if(up>0)I.push(0,a,b);else I.push(0,b,a);}
 const out=new T.BufferGeometry();out.setAttribute('position',new T.Float32BufferAttribute(P,3));out.setAttribute('normal',new T.Float32BufferAttribute(N,3));out.setAttribute('uv',new T.Float32BufferAttribute(U,2));out.setIndex(I);out.computeBoundingBox();out.computeBoundingSphere();return out;
}
function glassParts(T,g){
 const profileCount=g.parameters?.points?.length||15,radial=g.parameters?.segments||72;
 if(profileCount!==15||g.attributes.position.count!==(radial+1)*profileCount||g.index.count!==radial*(profileCount-1)*6)return null;
 return [
 {name:'CupVisualCurvedWall',geometry:stripGeometry(T,g,profileCount,radial,[9,10,3,4,5,6,7,8]),thickness:.00220,kind:'wall'},
 {name:'CupVisualHeelFillet',geometry:stripGeometry(T,g,profileCount,radial,[11,12,1,2]),thickness:.00400,kind:'heel'},
 {name:'CupVisualFlatOuterBase',geometry:flatDisc(T,g,profileCount,radial,1,-1),thickness:.00760,kind:'base'},
 {name:'CupVisualFlatInnerBase',geometry:flatDisc(T,g,profileCount,radial,13,1),thickness:.00760,kind:'base'}
 ];
}
function uniformSet(T){return{
 optEnabled:{value:0},optHit:{value:new T.Vector3()},optSource:{value:new T.Vector3()},optOut:{value:new T.Vector3()},optNormal:{value:new T.Vector3()},optColor:{value:new T.Color(0)},optRadius:{value:.001},optCone:{value:.001},optEnergy:{value:0}};}
function patchSurfaceShader(material,U,mode,far=false,previous=null,previousKey=''){
 const marker='#include <opaque_fragment>';
 material.onBeforeCompile=function(shader,renderer){
  previous?.call(this,shader,renderer);Object.assign(shader.uniforms,U);
  // World position uses the existing physical vertex, independent of UV
  // and unrelated to terrain, collision or actor rigs.
  shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 ep01OptWorld;').replace('#include <worldpos_vertex>','#include <worldpos_vertex>\nep01OptWorld=(modelMatrix*vec4(transformed,1.0)).xyz;');
  shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 ep01OptWorld;\nuniform float optEnabled,optRadius,optCone,optEnergy; uniform vec3 optHit,optSource,optOut,optNormal,optColor;');
  const optical=mode==='cup' ? `
  if(optEnabled>0.5){
    vec3 Nw=inverseTransformDirection(normal,viewMatrix);
    vec3 fromChip=normalize(ep01OptWorld-optSource);
    vec3 toViewer=normalize(cameraPosition-ep01OptWorld);
    vec3 reflectionDir=reflect(fromChip,Nw);
    // The actual source edge and curved reflecting triangle determine
    // the apparent image angle. No viewer-independent painted dot.
    float localMatch=max(0.,dot(reflectionDir,toViewer));
    float verifiedBranch=smoothstep(cos(optCone*2.),cos(optCone*.65),dot(toViewer,optOut));
    float directional=exp(-(1.-localMatch)/max(.0000001,optCone*optCone*.5));
    float footprint=1.-smoothstep(optRadius*.45,optRadius,length(ep01OptWorld-optHit));
    float F0=pow((1.51-1.)/(1.51+1.),2.);
    float F=F0+(1.-F0)*pow(1.-clamp(abs(dot(Nw,toViewer)),0.,1.),5.);
    // Local reflected *chip colour*, not an emissive yellow light.
    outgoingLight=mix(outgoingLight,optColor,clamp(F*directional*footprint*verifiedBranch*optEnergy,0.,.42));
  }
  ` : `
  if(optEnabled>0.5){
    vec3 Nw=inverseTransformDirection(normal,viewMatrix);
    vec3 delta=ep01OptWorld-optHit;
    float axial=dot(delta,optOut);
    // Project the native mirror aperture along the measured outgoing
    // ray. Oblique target naturally yields an ellipse; no separate disk.
    float radial=length(delta-optOut*axial);
    float footprint=1.-smoothstep(optRadius*.68,optRadius,radial);
    float nearActualFace=1.-smoothstep(optRadius*1.5,optRadius*3.,abs(axial));
    float incident=max(0.,dot(Nw,-optOut));
    float verifiedFace=smoothstep(.02,.35,dot(Nw,optNormal));
    // Bounded Lambertian reflected irradiance on actual diffuse wood.
    // Source tint/strength and projected mirror aperture come from
    // existing scene lights and native eyelet; no new emissive source.
    outgoingLight+=diffuseColor.rgb*optColor*(optEnergy*incident*footprint*nearActualFace*verifiedFace/3.14159265);
  }
  `;
  const alpha=far?'\nfloat ep01FarF=pow(1.-abs(dot(normalize(normal),normalize(vViewPosition))),5.);diffuseColor.a=clamp(.045+.35*ep01FarF,0.,.42);\n':'';
  shader.fragmentShader=shader.fragmentShader.replace(marker,optical+alpha+'\n'+marker);
 };
 material.customProgramCacheKey=()=>previousKey+'|ep01_real_optics_'+mode+'_'+(far?'far':'near')+'_v6';
 material.needsUpdate=true;
}
function findRealSource(T,scene,world,p){
 let best=null,d=Infinity;const b=new T.Box3();
 world.root.updateMatrixWorld(true);world.root.traverse(o=>{if(!o.isMesh||!/^(residentialWindowGlass|glazedCeilingPanel)$/.test(o.name||''))return;b.setFromObject(o,true);const q=b.distanceToPoint(p);if(q<d){d=q;best=o;}});
 if(!best||d>.24)return null;
 let lights=[];scene.traverse(o=>{if(!o.isLight||!o.visible||!Number.isFinite(o.intensity)||o.intensity<=0)return;
  if(best.name==='residentialWindowGlass'&&o.isDirectionalLight&&o.castShadow&&o.shadow?.mapSize?.width>=1024)lights.push(o);
  if(best.name==='glazedCeilingPanel'&&(/ceiling(Diffuse|RearBounce|Area)/i.test(o.name||'')))lights.push(o);
 });
 if(!lights.length)return null;
 const color=new T.Color(0,0,0);let power=0;for(const l of lights){const x=l.intensity;power+=x;color.add(l.color.clone().multiplyScalar(x));}if(!power)return null;color.multiplyScalar(1/power);
 const m=Array.isArray(best.material)?best.material[0]:best.material;if(m?.color)color.multiply(m.color);
 return{object:best.name,distance:d,power,color,lights:lights.map(l=>l.name||l.type)};
}
function apply(T,scene,world,view,D){
 const stage=view.stage,wall=stage.getObjectByName('cup_single_thick_inner_outer_wall');
 if(stage.userData.ep01PhysicalOptics)return stage.userData.ep01PhysicalOptics;
 if(!wall||!wall.geometry||!wall.material||Array.isArray(wall.material))return{enabled:false,reason:'actual physical cup missing'};
 const parts=glassParts(T,wall.geometry);if(!parts)return{enabled:false,reason:'unrecognized physical cup profile'};
 const mat=wall.material,backup={visible:mat.visible,transmission:mat.transmission,flag:mat.userData.ep01PhysicalOptics};
 // Three.js Mesh.raycast ignores material.visible; keep actual object,
 // geometry, normals, side, opacity and transparent classification intact.
 // The native solver will still hit ONLY this exact mesh.
 mat.userData.ep01PhysicalOptics=true;mat.visible=false;mat.transmission=0;mat.needsUpdate=true;
 const cupU=uniformSet(T),meshes=[],nearMats=[],farMats=[];
 for(const part of parts){
  const near=new T.MeshPhysicalMaterial({name:part.name+'_dielectric',color:0xffffff,metalness:0,roughness:part.kind==='base'?.092:part.kind==='heel'?.062:.047,ior:1.51,transmission:.97,thickness:part.thickness,attenuationColor:0xeaf4ef,attenuationDistance:.80,clearcoat:0,opacity:1,transparent:false,depthWrite:part.kind==='base',side:T.FrontSide,envMapIntensity:1.12});
  const far=new T.MeshPhysicalMaterial({name:part.name+'_far',color:0xeaf4ef,metalness:0,roughness:.075,ior:1.51,transmission:0,opacity:.095,transparent:true,depthWrite:false,side:T.FrontSide,envMapIntensity:1.10});
  patchSurfaceShader(near,cupU,'cup');patchSurfaceShader(far,cupU,'cup',true);
  const m=new T.Mesh(part.geometry,far);m.name=part.name;m.position.copy(wall.position);m.quaternion.copy(wall.quaternion);m.scale.copy(wall.scale);m.castShadow=false;m.receiveShadow=true;
  // Actual planar heel before curved inside then outside wall; avoid a
  // radial draw-order fan. Only the planar base writes depth near camera,
  // so the separate water surface can still remain visible through the wall.
  m.renderOrder=part.kind==='base'?-6:part.kind==='heel'?-5:-4;m.userData.nonSolidDecal=true;m.raycast=()=>{};wall.parent.add(m);meshes.push(m);nearMats.push(near);farMats.push(far);
 }
 // Retain all actual receiving meshes/geometry/opaque classification;
 // update their PBR radiance on the real surface, not a free-space marker.
 const receivers=new Map(),receiverNames=['ThirdChairBarb','ThirdChairMainCleat','ThirdChairBearingFoot','ThirdChairExposedTenon'];
 for(const name of receiverNames){const o=world.root.getObjectByName(name);if(!o||!o.isMesh)continue;const before=o.material,arr=Array.isArray(before)?before:[before],uu=uniformSet(T);
  const changed=arr.map(old=>{const m=old.clone(),key=old.customProgramCacheKey?.()||'',fn=old.onBeforeCompile;patchSurfaceShader(m,uu,'shoe',false,fn,key);return m});
  o.material=Array.isArray(before)?changed:changed[0];receivers.set(name,{o,before,changed,U:uu});
 }
 let lastCup=null,lastShoe=null,near=false,sourceInfo=null;
 const cupLegacy=stage.getObjectByName('ThirdCupImageSliver'),shoeLegacy=stage.getObjectByName('ThirdReflectedLightSpot'),directorCup=stage.getObjectByName('CupReflection'),directorShoe=stage.getObjectByName('ShoeReflection');
 const chip=view.chipGroups?.[2],body=chip?.getObjectByName('milled_chip_bevels'),eye=stage.getObjectByName('ThirdActualReflectiveShoeEyelet');
 function pulseCup(p){
  cupU.optEnabled.value=0;if(!p)return;const q=cupProof(T,p);if(!q||!body)return;
  // Exact existing source geometry bounds, not a painted size or arbitrary
  // camera target. Local chip reflectance uses the actual brass material.
  body.geometry.computeBoundingSphere();let r=(body.geometry.boundingSphere?.radius||0)*body.getWorldScale(new T.Vector3()).length()/Math.sqrt(3);if(r<=0)return;
  const m=Array.isArray(body.material)?body.material[0]:body.material;if(!m?.color)return;
  cupU.optHit.value.copy(q.hit);cupU.optSource.value.copy(q.source);cupU.optOut.value.copy(q.out);cupU.optNormal.value.copy(q.N);cupU.optColor.value.copy(m.color);
  cupU.optRadius.value=clamp(r,.001,.0060);cupU.optCone.value=clamp(Math.atan2(r,q.distance)+.012,.004,.05);cupU.optEnergy.value=1;cupU.optEnabled.value=1;
 }
 function pulseShoe(p){
  for(const r of receivers.values())r.U.optEnabled.value=0;sourceInfo=null;if(!p||!eye)return;const q=shoeProof(T,p),receiver=q&&receivers.get(q.receiver);if(!q||!receiver)return;
  const actualSource=findRealSource(T,scene,world,q.source);if(!actualSource)return;
  // Re-query only the existing actual receiving mesh for proof sanity;
  // does not score, cast no new game rays and cannot toggle a skill.
  receiver.o.updateWorldMatrix(true,true);const len=q.mirror.distanceTo(q.hit),h=new T.Raycaster(q.mirror,q.out,.0005,len+.0008).intersectObject(receiver.o,true)[0];
  if(!h||h.point.distanceTo(q.hit)>.0008)return;
  const g=eye.geometry.parameters||{},r=(g.radius||0)+(g.tube||0);if(!(r>0))return;
  const scale=eye.getWorldScale(new T.Vector3()),radius=r*Math.max(scale.x,scale.y,scale.z),em=Array.isArray(eye.material)?eye.material[0]:eye.material;if(!em?.color)return;
  const U=receiver.U;U.optHit.value.copy(q.hit);U.optOut.value.copy(q.out);U.optNormal.value.copy(q.receiverNormal);U.optSource.value.copy(q.source);
  U.optColor.value.copy(actualSource.color).multiply(em.color);U.optRadius.value=radius;
  U.optEnergy.value=clamp(actualSource.power,0,4)*clamp(em.metalness||0)*q.projectedCosine;U.optEnabled.value=1;
  sourceInfo={source:actualSource.object,sourceBoundsDistance:actualSource.distance,lights:actualSource.lights,receiver:q.receiver,apertureRadius:radius,projectedCosine:q.projectedCosine,verifiedCosine:q.verifiedCosine};
 }
 const thirdOriginal=view.thirdView?.render;
 function update(q){
  const s=q?.live?.third,pc=s?.optics&&q.live.skill?.kind==='cup'?s.optics:null,ps=s?.light||null;
  if(pc!==lastCup){lastCup=pc;pulseCup(pc)}if(ps!==lastShoe){lastShoe=ps;pulseShoe(ps)}
  // Suppress legacy static yellow circles, retaining the ACTUAL first-chip
  // optical helper (which is a separate proof and unchanged in this task).
  if(cupLegacy)cupLegacy.visible=false;if(shoeLegacy)shoeLegacy.visible=false;
  if(!q?.live&&q?.t>=1108&&q?.t<1118&&directorCup)directorCup.visible=false;
  if(directorShoe)directorShoe.visible=false;
 }
 if(thirdOriginal)view.thirdView.render=function(q){thirdOriginal.call(this,q);update(q)};
 const previous=scene.onBeforeRender;
 function beforeRender(renderer,s,camera,target){previous?.call(this,renderer,s,camera,target);if(!camera||root.EP01?.camera&&camera!==root.EP01.camera)return;
  const dist=camera.getWorldPosition(new T.Vector3()).distanceTo(wall.getWorldPosition(new T.Vector3())),want=near?dist<.68:dist<.54;
  if(want!==near){near=want;for(let i=0;i<meshes.length;i++)meshes[i].material=near?nearMats[i]:farMats[i];}
  // A standalone application is safe even without the one-line stage guard.
  if(mat.transmission!==0){mat.transmission=0;mat.needsUpdate=true;}
 }
 scene.onBeforeRender=beforeRender;
 const report={enabled:true,physicalMeshUnchanged:true,renderParts:meshes.map((m,i)=>({name:m.name,kind:parts[i].kind,thicknessM:parts[i].thickness,vertices:m.geometry.attributes.position.count})),reflectionCue:'actual proof-driven BRDF on same optical surface; no fixed glowing markers',current:()=>({near,cup:cupU.optEnabled.value>0,shoe:sourceInfo}),detach(){
  if(scene.onBeforeRender===beforeRender)scene.onBeforeRender=previous;
  if(thirdOriginal)view.thirdView.render=thirdOriginal;
  for(const m of meshes){m.removeFromParent();m.geometry.dispose();}for(const m of [...nearMats,...farMats])m.dispose();
  for(const r of receivers.values()){r.o.material=r.before;for(const m of r.changed)m.dispose();}
  mat.visible=backup.visible;mat.transmission=backup.transmission;mat.userData.ep01PhysicalOptics=backup.flag;mat.needsUpdate=true;delete stage.userData.ep01PhysicalOptics;
 }};
 stage.userData.ep01PhysicalOptics=report;return report;
}
const api={apply,glassParts,cupProof,shoeProof,findRealSource,patchSurfaceShader};if(typeof module==='object'&&module.exports)module.exports=api;else root.EP01PhysicalOptics=api;
})(globalThis);
