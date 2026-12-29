/* EP01 grade3, optional physically motivated visual test.
   This is an additive LOOK-DEV module for the existing grade2 world.
   No gameplay contacts, actors, prop state, collider, world position or
   optical-test source is changed. No new occluding geometry is introduced.
   It uses actual diffuse finite emitting areas + static geometric visibility
   estimates; it is not a full bounced-path tracer. */
(function(root){
 'use strict';
 const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
 const mix=(a,b,t)=>a+(b-a)*t;
 const hash=(i,j)=>{let h=Math.imul(i|0,0x45d9f3b)^Math.imul(j|0,0x27d4eb2d);h=Math.imul(h^(h>>>15),0x21f0aaad);h=Math.imul(h^(h>>>15),0x735a2d97);return((h^(h>>>15))>>>0)/4294967295;};
 const noise=(x,y)=>{let i=Math.floor(x),j=Math.floor(y),a=x-i,b=y-j;a=a*a*(3-2*a);b=b*b*(3-2*b);return mix(mix(hash(i,j),hash(i+1,j),a),mix(hash(i,j+1),hash(i+1,j+1),a),b);};
 const list=m=>Array.isArray(m)?m:[m];
 const named=(o,re)=>{for(let a=o;a;a=a.parent)if(re.test(a.name||''))return true;return false;};
 const tex=(T,c,color)=>{let t=new T.CanvasTexture(c);t.colorSpace=color?T.SRGBColorSpace:T.NoColorSpace;t.wrapS=t.wrapT=T.ClampToEdgeWrapping;t.anisotropy=8;return t;};
 const canvas=(w,h)=>{let c=document.createElement('canvas');c.width=w;c.height=h;return c;};
 function worldBox(T,o){if(!o.geometry?.attributes?.position)return null;o.geometry.computeBoundingBox();return o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld);}
 function unionNamed(T,world,re){
  const b=new T.Box3();let count=0;
  world.root.traverse(o=>{if(o.isMesh&&re.test(o.name||'')){let q=worldBox(T,o);if(q){b.union(q);count++;}}});
  return count?{box:b,count}:null;
 }
 function protectedMesh(o,world,stage){for(let a=o;a;a=a.parent)if(a===stage||a===world.hooks?.cat||a===world.hooks?.people||/EP01NativeCast|robotVacuum|courtyardRebuilt|brownSweptBand|EP01.*Stage/.test(a.name||''))return true;return false;}
 function solidMaterial(o,hit){
  const arr=list(o.material),m=arr[hit?.face?.materialIndex||0]||arr[0];return !!m&&(!m.transparent||m.opacity>.72);
 }
 // BVH over the exact mesh world bounding boxes. A leaf is only a broad-
 // phase test; every positive hit below is from Three's actual triangle
 // raycaster on the scene mesh, not a hand-painted shadow shape.
 function sceneBVH(T,world,stage,report){
  const items=[];let movingDoorExcluded=0;
  const doorLeaves=new Set(world.hooks?.entryDoor?.leaves||[]);
  world.root.traverse(o=>{
   if(!o.isMesh||o.isInstancedMesh||o.isSkinnedMesh||!o.castShadow||!o.visible||!o.geometry?.attributes?.position||o.userData.nonSolidDecal||protectedMesh(o,world,stage)||!solidMaterial(o))return;
   if(named(o,/floor12cmBoards|floorSupport|rugBoundWovenEdge|rug$|contactShadowDecal|wallShadowDecal/))return;
   // Movable door descendants cannot be frozen in a static diffuse bake.
   // The jamb, lintel, walls and actual opening remain in the triangle BVH;
   // the real directional and hall fixture shadow updates handle leaves.
   for(let a=o;a;a=a.parent)if(doorLeaves.has(a)||/^eastDoorPivot/.test(a.name||'')){movingDoorExcluded++;return;}
   for(let p=o.parent;p;p=p.parent)if(!p.visible)return;
   const b=worldBox(T,o);if(!b)return;const d=b.getSize(new T.Vector3());
   if(d.length()<.022||b.max.y<-.02||b.min.y>3.01||b.max.x< -8.45||b.min.x>9.82||b.max.z< -4.9||b.min.z>4.9)return;
   const c=b.getCenter(new T.Vector3());items.push({o,b,c});
  });
  function node(a){
   const b=new T.Box3();for(const i of a)b.union(i.b);
   if(a.length<=7)return{b,a};
   const d=b.getSize(new T.Vector3()),axis=d.x>=d.y&&d.x>=d.z?'x':d.y>=d.z?'y':'z';
   a.sort((x,y)=>x.c[axis]-y.c[axis]);let h=a.length>>1;return{b,left:node(a.slice(0,h)),right:node(a.slice(h))};
  }
  const tree=items.length?node(items.slice()):null,ray=new T.Raycaster(),tmp=new T.Vector3();
  // Two-level exact-triangle hierarchy. Large upholstered mesh surfaces are
  // the expensive cases with repeated light rays. Cache local-space triangle
  // bounds and transform rays into local coordinates; triangle indices,
  // material sidedness and nearest hit remain exactly those of Three meshes.
  const denseCache=new WeakMap(), inverse=new WeakMap(),localRay=new T.Ray(),localPos=new T.Vector3(),localDir=new T.Vector3(),localHit=new T.Vector3(),pa=new T.Vector3(),pb=new T.Vector3(),pc=new T.Vector3(),boxHit=new T.Vector3();
  function denseFor(g){
   if(denseCache.has(g))return denseCache.get(g);
   const a=g.attributes.position,idx=g.index,nt=Math.floor((idx?idx.count:a.count)/3);
   if(nt<1000){denseCache.set(g,null);return null;}
   const tris=[];
   const at=(i)=>idx?idx.getX(i):i;
   for(let i=0;i<nt;i++){const j=i*3;pa.fromBufferAttribute(a,at(j));pb.fromBufferAttribute(a,at(j+1));pc.fromBufferAttribute(a,at(j+2));const b=new T.Box3().setFromPoints([pa,pb,pc]);tris.push({j,b,c:b.getCenter(new T.Vector3())});}
   function branch(list){
    const b=new T.Box3();for(const t of list)b.union(t.b);if(list.length<=10)return{b,list:list.map(t=>t.j)};
    const d=b.getSize(new T.Vector3()),axis=d.x>=d.y&&d.x>=d.z?'x':d.y>=d.z?'y':'z';list.sort((u,v)=>u.c[axis]-v.c[axis]);const h=list.length>>1;
    return{b,left:branch(list.slice(0,h)),right:branch(list.slice(h))};
   }
   const accel={root:branch(tris),a,at};denseCache.set(g,accel);report.denseGeometryCount=(report.denseGeometryCount||0)+1;return accel;
  }
  function denseHit(o,origin,dir,near,far){
   if(Array.isArray(o.material))return null;const accel=denseFor(o.geometry);if(!accel)return null;
   let inv=inverse.get(o);if(!inv){inv=o.matrixWorld.clone().invert();inverse.set(o,inv);}
   localPos.copy(origin).applyMatrix4(inv);localDir.copy(origin).add(dir).applyMatrix4(inv).sub(localPos);const scale=localDir.length();if(!scale)return Infinity;localDir.multiplyScalar(1/scale);localRay.set(localPos,localDir);let best=far*scale,found=false;
   const side=o.material.side;
   function distance(b){if(b.containsPoint(localPos))return 0;const p=localRay.intersectBox(b,boxHit);return p?localPos.distanceTo(p):Infinity;}
   function walk(n,d){if(d>best)return;
    if(n.list){for(const j of n.list){pa.fromBufferAttribute(accel.a,accel.at(j));pb.fromBufferAttribute(accel.a,accel.at(j+1));pc.fromBufferAttribute(accel.a,accel.at(j+2));report.testedDenseTriangles=(report.testedDenseTriangles||0)+1;
      const h=side===T.BackSide?localRay.intersectTriangle(pc,pb,pa,true,localHit):localRay.intersectTriangle(pa,pb,pc,side!==T.DoubleSide,localHit);
      if(h){const t=localPos.distanceTo(h);if(t>=near*scale&&t<best){best=t;found=true;}}
    }} else {const a=distance(n.left.b),b=distance(n.right.b);if(a<=b){walk(n.left,a);walk(n.right,b);}else{walk(n.right,b);walk(n.left,a);}}
   }
   walk(accel.root,distance(accel.root.b));return found?best/scale:Infinity;
  }
  report.occluders=items.length;report.dynamicDoorExcluded=movingDoorExcluded;report.triangleRays=0;report.rays=0;
  function hit(origin,dir,far,ignore){
   if(!tree||far<=.002)return Infinity;report.rays++;
   ray.set(origin,dir);ray.near=.0018;ray.far=far;
   let best=far,found=false;
   const dist=b=>{if(b.containsPoint(origin))return 0;const p=ray.ray.intersectBox(b,tmp);return p?origin.distanceTo(p):Infinity;};
   function visit(n,d){
    if(!n||d>best)return;
    if(n.a){
     const c=[];for(const it of n.a){if(it.o===ignore)continue;let k=dist(it.b);if(k<best)c.push([it,k]);}
     c.sort((a,b)=>a[1]-b[1]);
     for(const [it,k] of c){if(k>best)break;
      // The normal-offset starting point may overlap an adjacent upholstered
      // seam; do not turn a shared contact into a zero-distance blocker.
      ray.far=best;report.triangleRays++;
      const accelerated=denseHit(it.o,origin,dir,.0018,best);
      if(accelerated!==null){if(accelerated<best){best=accelerated;found=true;}continue;}
      const hits=ray.intersectObject(it.o,false);
      for(const h of hits){if(h.distance>=.0018&&h.distance<best&&solidMaterial(it.o,h)){best=h.distance;found=true;break;}}
     }
    }else{
     let a=dist(n.left.b),b=dist(n.right.b);
     if(a<=b){visit(n.left,a);visit(n.right,b);}else{visit(n.right,b);visit(n.left,a);}
    }
   }
   visit(tree,dist(tree.b));return found?best:Infinity;
  }
  return{hit,items};
 }
 // Geometric light sample integration at finite source points. The weights
 // are proportional to projected solid angle; visibility is the actual mesh
 // occlusion fraction of each emitting rectangle. It is camera-independent.
 function buildProbe(T,bvh,windowBox,ceilBox,report,opt){
  const WC=windowBox.getCenter(new T.Vector3()),WS=windowBox.getSize(new T.Vector3()),CC=ceilBox.getCenter(new T.Vector3()),CS=ceilBox.getSize(new T.Vector3());
  const wx=windowBox.max.x+.027,cy=ceilBox.min.y-.041,wn=new T.Vector3(1,0,0),cn=new T.Vector3(0,-1,0);
  // Stratified low sample count deliberately bounded for low-power GPU entry.
  const windowSamples=[[-.34,-.28],[.31,-.22],[-.18,.30],[.33,.27]].map(([a,b])=>new T.Vector3(wx,WC.y+b*WS.y,WC.z+a*WS.z));
  const ceilingSamples=[[-.32,-.31],[.30,-.29],[-.29,.32],[.32,.30]].map(([a,b])=>new T.Vector3(CC.x+a*CS.x,cy,CC.z+b*CS.z));
  const dir=new T.Vector3(),origin=new T.Vector3(),tangent=new T.Vector3(),bitangent=new T.Vector3(),aoDir=new T.Vector3();
  report.probes=0;report.probeBudget=opt.probeBudget;report.budgetExceeded=0;report.visibilityRanges={window:[1,0],ceiling:[1,0],ambient:[1,0]};
  const sample=(pos,normal,src,emitterN,ignore)=>{
   let visible=0,total=0;
   for(const p of src){dir.copy(p).sub(pos);const r=dir.length();if(r<.04)continue;dir.multiplyScalar(1/r);
    const cos=Math.max(0,normal.dot(dir)),emit=Math.max(0,-emitterN.dot(dir)),weight=cos*emit/Math.max(.12,r*r);
    if(weight<=1e-6)continue;
    total+=weight;const d=bvh.hit(pos,dir,r-.015,ignore);if(!Number.isFinite(d))visible+=weight;
   }
   return total>1e-5?clamp(visible/total,.035,1):1;
  };
  function probe(p,n,ignore,localAO){
   if(report.probes>=opt.probeBudget){report.budgetExceeded++;return [1,1,1];}
   report.probes++;origin.copy(p).addScaledVector(n,.006);
   const w=sample(origin,n,windowSamples,wn,ignore),c=sample(origin,n,ceilingSamples,cn,ignore);
   let ao=1;
   if(localAO){
    tangent.set(Math.abs(n.y)>.86?1:0,Math.abs(n.y)>.86?0:1,0).cross(n).normalize();bitangent.copy(n).cross(tangent).normalize();
    const radius=localAO==='wall'?.24:.16;let ext=0,weights=0;
    for(const [x,z] of [[0,0],[.66,.20],[-.45,.58],[-.33,-.63],[.41,-.56]]){
     aoDir.copy(n).multiplyScalar((x!==0||z!==0)?.70:1).addScaledVector(tangent,x).addScaledVector(bitangent,z).normalize();
     const k=Math.max(.2,aoDir.dot(n)),h=bvh.hit(origin,aoDir,radius,ignore);
     if(Number.isFinite(h))ext+=k*clamp(1-h/radius);weights+=k;
    }
    ao=clamp(1-.63*ext/Math.max(.01,weights),.36,1);
   }
   for(const [key,v] of [['window',w],['ceiling',c],['ambient',ao]]){const r=report.visibilityRanges[key];r[0]=Math.min(r[0],v);r[1]=Math.max(r[1],v);}
   return [w,c,ao];
  }
  return{probe,windowSamples,ceilingSamples};
 }
 function attachMask(T,mat){
  if(mat.userData.ep01Grade3Mask)return;
  const old=typeof mat.onBeforeCompile==='function'?mat.onBeforeCompile.bind(mat):null,oldKey=typeof mat.customProgramCacheKey==='function'?mat.customProgramCacheKey.bind(mat):null;
  mat.onBeforeCompile=(shader,renderer)=>{
   if(old)old(shader,renderer);
   shader.vertexShader='attribute vec3 ep01LightVis;\nvarying vec3 vEp01LightVis;\n'+shader.vertexShader;
   shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvEp01LightVis = ep01LightVis;');
   shader.fragmentShader='varying vec3 vEp01LightVis;\n'+shader.fragmentShader;
   // Existing renderer has no other RectAreaLights. The window is inserted
   // first, ceiling second; Three's stable light order remains this order.
   // Preserve real directional/point shadows and specular terms unchanged.
   const lights=T.ShaderChunk.lights_fragment_begin;
   if(lights&&lights.includes('rectAreaLight = rectAreaLights[ i ];')){
    shader.fragmentShader=shader.fragmentShader.replace('#include <lights_fragment_begin>',lights.replace('rectAreaLight = rectAreaLights[ i ];',
      'rectAreaLight = rectAreaLights[ i ];\n#if UNROLLED_LOOP_INDEX == 0\nrectAreaLight.color *= clamp(vEp01LightVis.x,0.0,1.0);\n#else\nrectAreaLight.color *= clamp(vEp01LightVis.y,0.0,1.0);\n#endif'));
   }
   // Local ambient visibility is calculated from actual neighbouring meshes.
   // It does not darken sun-lit diffuse direct light, nor modify gameplay.
   shader.fragmentShader=shader.fragmentShader.replace('#include <aomap_fragment>','#include <aomap_fragment>\nreflectedLight.indirectDiffuse *= clamp(vEp01LightVis.z,0.0,1.0);\nreflectedLight.indirectSpecular *= mix(0.60,1.0,clamp(vEp01LightVis.z,0.0,1.0));');
  };
  const key0=oldKey?oldKey():'';
  mat.customProgramCacheKey=()=>key0+'|ep01-area-mesh-vis-v3';
  mat.userData.ep01Grade3Mask=true;mat.needsUpdate=true;
 }
 function setAttribute(T,mesh,values){
  if(mesh.geometry.userData.ep01Grade3Owner&&mesh.geometry.userData.ep01Grade3Owner!==mesh.uuid)mesh.geometry=mesh.geometry.clone();
  mesh.geometry.userData.ep01Grade3Owner=mesh.uuid;mesh.geometry.setAttribute('ep01LightVis',new T.BufferAttribute(values,3));
 }
 function majorSurface(o){return /floor12cmBoards|rug$|greenMat$|rearConcretePanel|entryPlasterWall|deskConcreteBacking|eastWovenInset|sofaUpholstery|loungeShellRound2|pleatedRoundLoungePillow|corduroy|deskStone|orangeTablePainted|sideTableStructure|glassTableBrushed|fruitTrayPedestal|pictureFrame|console|linenCurtainVolume|eggChairOuterShell|leatherChairSeat|leatherChairBack|entryWoodSlat|eastPanelStile|roofSolidBack/.test(o.name||'')||named(o,/referencePart_sofa|referencePart_pink|referencePart_black|writingDeskStructure|orangeTableStructure|sideTableStructure|realCane_/);}
 function architecturalSurface(o){return /^(floor12cmBoards|rug|greenMat|rearConcretePanel|entryPlasterWall|deskConcreteBacking|eastWovenInset|entryWoodSlat|eastPanelStile|roofSolidBack|eastEntryHall(?:Floor|SouthWall|NorthReturn|EndWall|TurnFloor|TurnWall|FarWall|Roof|TurnRoof|Skirting))/.test(o.name||'');}
 function bakeSurfaceVisibility(T,world,stage,probe,report,opt){
  const all=[],use=new Map(),major=[];
  world.root.traverse(o=>{if(o.isMesh&&o.geometry?.attributes?.position){
   all.push(o);for(const m of list(o.material))if(m){if(!use.has(m))use.set(m,[]);use.get(m).push(o);}
   if(!o.isInstancedMesh&&!o.isSkinnedMesh&&!o.userData.nonSolidDecal&&!protectedMesh(o,world,stage)&&(opt.maskMode==='architectural'?architecturalSurface(o):majorSurface(o))&&list(o.material).some(m=>m?.isMeshStandardMaterial&&!m.transparent))major.push(o);
  }});
  // Ground first, then main organic furniture, then walls/wood. All masks
  // use continuous geometry interpolation. Never silently use fake occlusion
  // when the explicit sample budget is exhausted.
  const rank=o=>/floor12cmBoards|rug$|greenMat$/.test(o.name)?0:/sofa|lounge|corduroy|deskStone|orangeTable|glassTable/i.test(o.name)?1:2;
  major.sort((a,b)=>rank(a)-rank(b));
  const touched=new Set(),groundCache=new Map(),normalMatrix=new T.Matrix3(),p=new T.Vector3(),n=new T.Vector3();
  const grid=opt.groundStep;
  function groundAt(ix,iz){
   const k=ix+','+iz;if(groundCache.has(k))return groundCache.get(k);
   let x=clamp(-8+ix*grid,-7.99,7.99),z=clamp(-4.5+iz*grid,-4.49,4.49),y=(x>=-4.825&&x<=3.625&&z>=-2.075&&z<=2.875)?.014:.008;
   const d=probe(new T.Vector3(x,y,z),new T.Vector3(0,1,0),null,false);groundCache.set(k,d);return d;
  }
  function groundInterpolate(x,z){
   const gx=(x+8)/grid,gz=(z+4.5)/grid,ix=Math.floor(gx),iz=Math.floor(gz),u=gx-ix,v=gz-iz;
   const a=groundAt(ix,iz),b=groundAt(ix+1,iz),c=groundAt(ix,iz+1),d=groundAt(ix+1,iz+1);
   return [mix(mix(a[0],b[0],u),mix(c[0],d[0],u),v),mix(mix(a[1],b[1],u),mix(c[1],d[1],u),v),1];
  }
  for(const o of major){
   const pos=o.geometry.attributes.position,norm=o.geometry.attributes.normal;if(!norm)continue;
   const ground=/floor12cmBoards|rug$/.test(o.name),cache=new Map(),data=new Float32Array(pos.count*3);
   normalMatrix.getNormalMatrix(o.matrixWorld);
   const box=worldBox(T,o),dim=box.getSize(new T.Vector3()),step=Math.max(.075,Math.min(.22,Math.max(dim.x,dim.y,dim.z)*.16)),wall=/ConcretePanel|PlasterWall|eastWoven/i.test(o.name);
   for(let i=0;i<pos.count;i++){
    p.fromBufferAttribute(pos,i).applyMatrix4(o.matrixWorld);
    n.fromBufferAttribute(norm,i).applyMatrix3(normalMatrix).normalize();
    let v;
    if(ground&&n.y>.75)v=groundInterpolate(p.x,p.z);
    else{
     const k=[Math.round(p.x/step),Math.round(p.y/step),Math.round(p.z/step),Math.round(n.x*2),Math.round(n.y*2),Math.round(n.z*2)].join(',');
     v=cache.get(k);if(!v){v=probe(p,n,o,wall?'wall':true);cache.set(k,v);}
    }
    data.set(v,i*3);
   }
   setAttribute(T,o,data);
   let arr=list(o.material).map(m=>{
    if(!m?.isMeshStandardMaterial||m.transparent)return m;
    // If this material happens to be shared with protected cast/props,
    // isolate it rather than attach shader/geometry data to those objects.
    if((use.get(m)||[]).some(a=>protectedMesh(a,world,stage))){
     let q=m.clone();q.onBeforeCompile=m.onBeforeCompile;q.customProgramCacheKey=m.customProgramCacheKey;return q;
    }
    return m;
   });
   o.material=Array.isArray(o.material)?arr:arr[0];
   for(const m of arr)if(m?.isMeshStandardMaterial&&!m.transparent){attachMask(T,m);touched.add(m);}
  }
  // Shared static materials on other unnamed parts keep neutral visibility.
  for(const o of all){
   if(protectedMesh(o,world,stage)||o.geometry.attributes.ep01LightVis||!list(o.material).some(m=>touched.has(m)))continue;
   const data=new Float32Array(o.geometry.attributes.position.count*3);data.fill(1);setAttribute(T,o,data);
  }
  report.maskMode=opt.maskMode;report.maskedMeshes=major.length;report.maskedMaterials=touched.size;report.groundProbeCells=groundCache.size;
 }
 // Real mounted artwork and cabinetry create a spatial near-wall ambient
 // footprint. This affects only the AO channel (not direct illumination) of
 // the visible rear concrete panels and uses actual world mesh positions.
 function rearWallAO(T,world,stage,report){
  const W=1024,H=176,wallZ=-4.493,c=canvas(W,H),ctx=c.getContext('2d'),shape=canvas(W,H),sg=shape.getContext('2d');let count=0;
  const px=x=>(x+8)/16*W,py=y=>(2.75-y)/2.75*H;
  world.root.traverse(o=>{
   if(!o.isMesh||o.userData.nonSolidDecal||protectedMesh(o,world,stage)||!o.geometry?.attributes?.position||o.isInstancedMesh)return;
   if(!/pictureFrame|pictureBacking|mountedArtwork|consoleTop|consoleBacking|consoleLowerPanel|consoleDivider|consoleInsetPlinth/.test(o.name||''))return;
   const b=worldBox(T,o);if(!b)return;const gap=Math.max(0,b.min.z-wallZ);if(gap>.16||b.max.z<wallZ-.02)return;
   const alpha=clamp(.65-gap*2.2,.18,.65);
   sg.fillStyle='rgba(0,0,0,'+alpha.toFixed(3)+')';sg.fillRect(px(b.min.x),py(b.max.y),px(b.max.x)-px(b.min.x),py(b.min.y)-py(b.max.y));count++;
  });
  ctx.fillStyle='#fff';ctx.fillRect(0,0,W,H);ctx.filter='blur(2.3px)';ctx.drawImage(shape,0,0);ctx.filter='blur(5px)';ctx.globalAlpha=.25;ctx.drawImage(shape,0,0);ctx.filter='none';ctx.globalAlpha=1;
  const map=tex(T,c,false);map.channel=1;map.needsUpdate=true;
  let applied=0;
  world.root.traverse(o=>{if(o.isMesh&&o.name==='rearConcretePanel'){
   const a=o.geometry.attributes.position,p=new T.Vector3(),uv=new Float32Array(a.count*2);
   for(let i=0;i<a.count;i++){p.fromBufferAttribute(a,i).applyMatrix4(o.matrixWorld);uv[i*2]=clamp((p.x+8)/16);uv[i*2+1]=clamp(p.y/2.75);}
   o.geometry.setAttribute('uv1',new T.BufferAttribute(uv,2));
   for(const m of list(o.material)){if(m?.isMeshStandardMaterial){m.aoMap=map;m.aoMapIntensity=.78;m.needsUpdate=true;applied++;}}
  }});
  report.wallAO={geometryFootprints:count,panels:applied,texture:[W,H]};
 }
 function copyTx(T,t,image,color){const q=tex(T,image,color);q.wrapS=t.wrapS;q.wrapT=t.wrapT;q.repeat.copy(t.repeat);q.offset.copy(t.offset);q.center.copy(t.center);q.rotation=t.rotation;q.flipY=t.flipY;q.anisotropy=t.anisotropy;q.needsUpdate=true;return q;}
 // Retain the existing original rug artwork/actual micro-normal from grade2.
 // Add correlated mid-scale pile-lay variation to albedo and roughness. This
 // is a physical textile signal, not a screen-space colour filter.
 function rugNap(T,world,report){
  const o=world.root.getObjectByName('rug'),m=o?.material;if(!m?.map?.image||Array.isArray(m))return;
  const t=m.map,W=t.image.width,H=t.image.height,c=canvas(W,H),g=c.getContext('2d',{willReadFrequently:true});g.drawImage(t.image,0,0,W,H);
  const im=g.getImageData(0,0,W,H),a=im.data,rc=canvas(384,224),rg=rc.getContext('2d'),ri=rg.createImageData(rc.width,rc.height);
  const nap=(u,v)=>{const coarse=noise(u*7.3+9,v*5.1+24),direction=noise(u*12.8+14,v*7.5+82);return clamp(.58*coarse+.28*noise(u*24+direction*1.3,v*8+14)+.14*noise(u*47+direction*7,v*23+12));};
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){
   const u=x/W,v=y/H,q=(y*W+x)*4,f=nap(u,v),patch=(f-.50)*.15,grain=(noise(u*170,v*95)-.5)*.035;
   // Muted patchwork still readable in sun/shade, albedo has coherent pile
   // lay at 8cm–0.6m scale. Existing motif colour is deliberately preserved.
   a[q]*=1+patch+grain;a[q+1]*=1+patch*.98+grain;a[q+2]*=1+patch*.92+grain;
  }
  g.putImageData(im,0,0);
  for(let y=0;y<rc.height;y++)for(let x=0;x<rc.width;x++){let q=(y*rc.width+x)*4,v=220+30*nap(x/rc.width,y/rc.height);ri.data[q]=ri.data[q+1]=ri.data[q+2]=v;ri.data[q+3]=255;}
  rg.putImageData(ri,0,0);const rough=tex(T,rc,false);
  m.map=copyTx(T,t,c,true);m.normalScale.set(.88,.88);
  const old=typeof m.onBeforeCompile==='function'?m.onBeforeCompile.bind(m):null,oldKey=m.customProgramCacheKey?.()||'';
  m.onBeforeCompile=(shader,renderer)=>{
   if(old)old(shader,renderer);shader.uniforms.ep01NapRough={value:rough};
   shader.fragmentShader='uniform sampler2D ep01NapRough;\n'+shader.fragmentShader;
   shader.fragmentShader=shader.fragmentShader.replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\n#ifdef USE_MAP\nroughnessFactor *= texture2D(ep01NapRough,vMapUv).r;\n#endif');
  };
  m.customProgramCacheKey=()=>oldKey+'|ep01-pile-nap-v3';m.needsUpdate=true;
  report.rugNap={colourMap:[W,H],roughnessField:[384,224],scaleMetres:'0.08–0.60',preservedGrade2Fiber:true};
 }
 // Physically paired concrete details: correlated fine pores in albedo,
 // tangent normal and roughness, over the actual licensed base texture.
 // The same per-panel grade2 offset/metric UV is retained.
 function concreteMicro(T,world,report){
  const cache=new WeakMap();let applied=0;
  world.root.traverse(o=>{
   if(!o.isMesh||!/^rearConcretePanel$|^windowPillar|^deskConcreteBacking/.test(o.name||''))return;
   for(const m of list(o.material)){
    if(!m?.map?.image||!m.normalMap?.image)continue;const source=m.map.image;
    let out=cache.get(source);
    if(!out){
     const W=768,H=768,create=(t)=>{let c=canvas(W,H),g=c.getContext('2d',{willReadFrequently:true});g.drawImage(t.image,0,0,W,H);return{c,g,im:g.getImageData(0,0,W,H)};};
     const C=create(m.map),N=create(m.normalMap),R=m.roughnessMap?.image?create(m.roughnessMap):null;
     const hf=new Float32Array(W*H),pore=new Float32Array(W*H);
     for(let y=0;y<H;y++)for(let x=0;x<W;x++){
      // 1–3mm aggregate pores on a ~1m cast-panel texture, sparse mineral
      // voids. Not repeated black fake bolt holes or large wallpaper stains.
      const i=y*W+x,p=clamp((noise(x*.64,y*.65)-.79)*4)*(.42+.58*noise(x*.08,y*.071));
      pore[i]=p;hf[i]=(noise(x*.12,y*.13)-.5)*.10+(noise(x*.36,y*.32)-.5)*.045-.27*p;
     }
     for(let y=0;y<H;y++)for(let x=0;x<W;x++){
      const i=y*W+x,q=i*4,po=pore[i],aggregate=(noise(x*.047+8,y*.055)-.5)*8+(noise(x*.22,y*.25)-.5)*4-18*po;
      const rr=C.im.data[q],gg=C.im.data[q+1],bb=C.im.data[q+2],l=.2126*rr+.7152*gg+.0722*bb;
      C.im.data[q]=mix(rr,l,.16)+aggregate;C.im.data[q+1]=mix(gg,l,.16)+aggregate;C.im.data[q+2]=mix(bb,l,.16)+aggregate;
      let nx=N.im.data[q]/127.5-1,ny=N.im.data[q+1]/127.5-1,nz=N.im.data[q+2]/127.5-1;
      nx-=(hf[y*W+(x+1)%W]-hf[y*W+(x+W-1)%W])*.42;ny+=(hf[((y+1)%H)*W+x]-hf[((y+H-1)%H)*W+x])*.42;
      const len=Math.hypot(nx,ny,nz)||1;N.im.data[q]=128+127*nx/len;N.im.data[q+1]=128+127*ny/len;N.im.data[q+2]=128+127*nz/len;
      if(R){let r=clamp(R.im.data[q]*.94+9+po*27,160,253);R.im.data[q]=R.im.data[q+1]=R.im.data[q+2]=r;}
     }
     C.g.putImageData(C.im,0,0);N.g.putImageData(N.im,0,0);if(R)R.g.putImageData(R.im,0,0);
     out={C:C.c,N:N.c,R:R?.c};cache.set(source,out);
    }
    m.map=copyTx(T,m.map,out.C,true);m.normalMap=copyTx(T,m.normalMap,out.N,false);
    if(m.roughnessMap&&out.R)m.roughnessMap=copyTx(T,m.roughnessMap,out.R,false);
    m.normalScale.set(.48,.48);m.needsUpdate=true;applied++;
   }
  });
  report.concreteMicro={materials:applied,scale:'1–3mm aggregate and original larger panel pattern'};
 }
 // Optional real static-room reflection capture. Keep disabled in the
 // software-browser/default experiment: six actual render passes add cost.
 // On capable hardware this replaces the old generic painted rectangle
 // environment with a filtered HDR cubemap of the *actual* room.
 function captureRoomEnvironment(T,world,scene,renderer,opt={}){
  if(!T.WebGLCubeRenderTarget||!T.CubeCamera||!T.PMREMGenerator)return{ok:false,reason:'renderer lacks cube environment support'};
  const res=Math.max(64,Math.min(256,opt.resolution||128)),point=opt.position||[.35,1.24,.18],oldEnv=scene.environment;
  const rt=new T.WebGLCubeRenderTarget(res,{type:T.HalfFloatType,colorSpace:T.LinearSRGBColorSpace,generateMipmaps:false});
  const camera=new T.CubeCamera(.045,48,rt);camera.position.set(...point);scene.add(camera);
  const hide=[world.hooks?.cat,world.hooks?.people,opt.stage].filter(Boolean).map(o=>[o,o.visible]);
  const oldShadow=renderer.shadowMap.autoUpdate;let pmrem=null,output=null;
  try{
   // Actors/mechanisms are dynamic and must never be baked into static
   // residential reflection. Ordinary furniture and physical lamps remain.
   for(const [o] of hide)o.visible=false;
   renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=true;
   camera.update(renderer,scene);pmrem=new T.PMREMGenerator(renderer);output=pmrem.fromCubemap(rt.texture);
   scene.environment=output.texture;
   // Keep old environment available for rollback; no destructive disposal.
   world.root.userData.ep01Grade3Reflection={oldEnv,renderTarget:output};
   return{ok:true,resolution:res,position:point,source:'actual static six-face scene capture',hdr:true};
  }catch(e){scene.environment=oldEnv;output?.dispose();return{ok:false,reason:String(e?.message||e)};}
  finally{for(const [o,visible] of hide)o.visible=visible;renderer.shadowMap.autoUpdate=oldShadow;renderer.shadowMap.needsUpdate=true;scene.remove(camera);rt.dispose();pmrem?.dispose();}
 }
 function apply(T,world,scene,renderer,opt={}){
  if(world.root.userData.ep01Grade3)return world.root.userData.ep01Grade3;
  const cfg={windowRadiance:2.9,ceilingRadiance:.43,sunStrength:3.05,hemiStrength:.28,exposure:1.00,groundStep:.48,probeBudget:22000,maskMode:'architectural',hallFixtureIntensity:11.5, ...opt};
  const report={version:'grade3-architectural-mask-candidate',tested:false,approximation:'finite rectangle LTC with static sparse real-triangle visible fraction; not full radiosity or path tracing',disabled:false};
  if(!T.RectAreaLight||!root.EP01RectAreaLTC?.init(T)){report.disabled=true;report.reason='Three r159 LTC table not loaded';return report;}
  if(scene.children.some(o=>o.isRectAreaLight)){report.disabled=true;report.reason='Area lights already exist; refusing ambiguous area-index masks';return report;}
  world.root.updateMatrixWorld(true);
  const W=unionNamed(T,world,/^residentialWindowGlass$/),C=unionNamed(T,world,/^glazedCeilingPanel$/);
  if(!W||!C){report.disabled=true;report.reason='Named actual opening and luminous panels are required';return report;}
  const wc=W.box.getCenter(new T.Vector3()),ws=W.box.getSize(new T.Vector3()),cc=C.box.getCenter(new T.Vector3()),cs=C.box.getSize(new T.Vector3());
  // Area lights are physically located inside the measured pane/panel, not
  // attached to camera or invented directional fill. Existing hard solar
  // shadow remains physically cast by the roof/walls/furniture.
  const west=new T.RectAreaLight(0xe4edf4,cfg.windowRadiance,ws.z,ws.y);
  west.name='EP01Grade3_westSkyAperture';west.position.set(W.box.max.x+.027,wc.y,wc.z);west.lookAt(0,wc.y,wc.z);
  const ceiling=new T.RectAreaLight(0xf7f1e6,cfg.ceilingRadiance,cs.x,cs.z);
  ceiling.name='EP01Grade3_ceilingArea';ceiling.position.set(cc.x,C.box.min.y-.041,cc.z);ceiling.lookAt(cc.x,.1,cc.z);
  scene.add(west,ceiling);
  let oldLights=scene.children.filter(o=>o.isLight&&o!==west&&o!==ceiling);
  const sun=oldLights.find(o=>o.isDirectionalLight&&o.castShadow&&o.shadow.mapSize.width>=1024);
  for(const l of oldLights){
   if(l===sun){l.intensity=cfg.sunStrength;l.color.setHex(0xffedd8);}
   else if(l.isHemisphereLight){l.intensity=cfg.hemiStrength;l.color.setHex(0xe8edf1);l.groundColor.setHex(0x938575);}
   else if(l.isDirectionalLight&&!l.castShadow)l.intensity=0;
   else if(l.isDirectionalLight&&l.castShadow&&l!==sun){/* Existing micro inspection light is preserved exactly. */}
   else if(l.isPointLight&&!l.name.includes('courtyard'))l.color.setHex(0xffd9b2);
  }
  renderer.toneMappingExposure=cfg.exposure;
  // The new physical entry hall has an actual ceiling fixture. Illuminate
  // it from the measured underside, not with an unshadowed camera fill.
  // The low-output broad fixture uses a real small shadow map so opaque
  // returns, doorway and roof stop light rather than lighting through walls.
  const hallMesh=world.root.getObjectByName('eastEntryHallCeilingFixture');
  if(hallMesh?.isMesh&&cfg.hallFixtureIntensity>0){
   const b=worldBox(T,hallMesh),p=b?.getCenter(new T.Vector3());
   if(p){
    const hall=new T.SpotLight(0xffe7c7,cfg.hallFixtureIntensity,4.0,1.02,.84,2);
    hall.name='EP01Grade3_hallCeilingFixture';hall.position.set(p.x,b.min.y-.018,p.z);hall.target.position.set(p.x,.015,p.z);
    hall.castShadow=true;hall.shadow.mapSize.set(512,512);hall.shadow.camera.near=.03;hall.shadow.camera.far=4;hall.shadow.bias=-.00015;hall.shadow.normalBias=.0016;
    scene.add(hall,hall.target);hall.target.updateMatrixWorld();hall.updateMatrixWorld();
    if(hallMesh.material?.isMeshStandardMaterial){const m=hallMesh.material.clone();m.emissive.setHex(0xffe9cf);m.emissiveIntensity=1.1;m.needsUpdate=true;hallMesh.material=m;}
    report.hallLight={fixture:hallMesh.name,fixtureBox:[b.min.toArray(),b.max.toArray()],position:hall.position.toArray(),target:hall.target.position.toArray(),intensity:cfg.hallFixtureIntensity,shadowed:true,distance:4};
   }
  }
  // Actual translucent panels are no longer exposure-independent solid
  // cream rectangles; their diffuser luminance responds to tone-mapping and
  // has small individual lamp/diffuser transmission differences.
  let panelCount=0,diffuserMap=null;
  function physicalDiffuser(width,height){
   const W=2048,H=384,c=canvas(W,H),g=c.getContext('2d'),im=g.createImageData(W,H);
   // Ribbed translucent diffuser, 4.6mm measured procedural pitch. The
   // fine groove signal is separate from millimetre-to-edge transmission.
   // Mipmapping suppresses moire at room scale rather than baking noise
   // or a screen-space overlay into the ceiling.
   const pitch=.0046,cycles=width/pitch;
   for(let y=0;y<H;y++)for(let x=0;x<W;x++){
    let u=(x+.5)/W,v=(y+.5)/H,edge=Math.min(u*width,(1-u)*width,v*height,(1-v)*height);
    const transmission=.966-.09*Math.exp(-edge/.062)+.021*Math.sin(Math.PI*2*u*cycles)+.005*(noise(u*91,v*41)-.5);
    const r=clamp(transmission,0,1),q=(y*W+x)*4;
    im.data[q]=Math.round(255*Math.pow(r,1/2.2));im.data[q+1]=Math.round(255*Math.pow(r*.995,1/2.2));im.data[q+2]=Math.round(255*Math.pow(r*.985,1/2.2));im.data[q+3]=255;
   }
   g.putImageData(im,0,0);const t=tex(T,c,true);t.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());return t;
  }
  world.ceiling?.traverse(o=>{if(o.isMesh&&o.name==='glazedCeilingPanel'&&o.material?.isMeshBasicMaterial){
   const m=o.material.clone(),p=o.getWorldPosition(new T.Vector3());
   diffuserMap=diffuserMap||physicalDiffuser(o.geometry.parameters?.width||1.63,o.geometry.parameters?.height||2.10);m.map=diffuserMap;
   const drift=(hash(Math.round(p.x*16),Math.round(p.z*16))-.5)*.12;
   m.color.setHex(0xfff1dc).multiplyScalar(.99+drift);m.toneMapped=true;m.needsUpdate=true;o.material=m;panelCount++;
  }});
  // Real roughness-map texture perturbations retained at all camera distances.
  rugNap(T,world,report);concreteMicro(T,world,report);rearWallAO(T,world,cfg.stage,report);
  const bvh=sceneBVH(T,world,cfg.stage,report),probe=buildProbe(T,bvh,W.box,C.box,report,cfg);
  bakeSurfaceVisibility(T,world,cfg.stage,probe.probe,report,cfg);
  report.emitters={west:{width:ws.z,height:ws.y,rectPosition:west.position.toArray(),radiance:cfg.windowRadiance,samples:probe.windowSamples.map(v=>v.toArray())},ceiling:{width:cs.x,height:cs.z,rectPosition:ceiling.position.toArray(),radiance:cfg.ceilingRadiance,samples:probe.ceilingSamples.map(v=>v.toArray())},sun:{shadowed:!!sun?.castShadow,strength:cfg.sunStrength},visiblePanelMaterials:panelCount,physicalDiffuser:{pitchMm:4.6,texture:[2048,384],mipmapped:true}};
  report.exposure=cfg.exposure;report.enabled=true;report.gameGeometryChanged=false;
  if(cfg.reflectionProbe===true)report.reflection=captureRoomEnvironment(T,world,scene,renderer,{stage:cfg.stage,resolution:cfg.reflectionResolution||128});
  world.root.userData.ep01Grade3=report;
  renderer.shadowMap.needsUpdate=true;
  return report;
 }
 root.EP01VisualGrade3={apply,captureRoomEnvironment};
})(window);
