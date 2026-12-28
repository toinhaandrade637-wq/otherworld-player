/* Exact far-view material-preserving static merge. Source meshes/anchors/collision
 * remain authoritative. No other gravity-face culling, texture simplification or
 * geometry decimation. Only known nonmoving room parts, no telephone duplication. */
(function(G){'use strict';G.installEP07FarStatic=function(T,shipObj){
 const root=shipObj.group,records=[],srcNodes=new Set(),tmp=new T.Vector3(),mat=new T.Matrix4(),nmat=new T.Matrix3();
 function buildScope(scope,meshes){
  if(!scope)return;scope.updateWorldMatrix(true,true);const inv=scope.matrixWorld.clone().invert(),by=new Map();
  for(const o of meshes){
   const g=o.geometry,m=o.material;if(!o.isMesh||o.isInstancedMesh||!o.visible||Array.isArray(m)||m?.transparent||m?.isShaderMaterial||!g?.attributes?.position||!g.attributes.normal||g.morphAttributes.position?.length||g.drawRange.start!==0||g.drawRange.count<(g.index?.count||g.attributes.position.count) )continue;
   const attr=Object.keys(g.attributes).sort().join('|');if(!['normal|position|uv','color|normal|position|uv'].includes(attr))continue;
   if(o.customDepthMaterial||o.customDistanceMaterial||o.onBeforeRender!==T.Object3D.prototype.onBeforeRender)continue;
   const world=mat.multiplyMatrices(inv,o.matrixWorld).clone();if(world.determinant()<=0)continue;
   let scalar=Array.from(Object.values(g.attributes),a=>[a.itemSize,a.normalized,a.array.constructor.name].join(':')).sort().join('|');
   const k=[m.uuid,o.castShadow,o.receiveShadow,o.renderOrder,o.layers.mask,attr,scalar].join('|');let r=by.get(k);if(!r){r=[];by.set(k,r)}r.push({o,world,g});
  }
  for(const items of by.values()){
   if(items.length<3)continue;
   let p=[],n=[],uv=[],c=[],idx=[],offset=0,withColor=!!items[0].g.attributes.color;
   for(const {o,world,g} of items){nmat.getNormalMatrix(world);
    const a=g.attributes;
    for(let i=0;i<a.position.count;i++){
     tmp.fromBufferAttribute(a.position,i).applyMatrix4(world);p.push(tmp.x,tmp.y,tmp.z);
     tmp.fromBufferAttribute(a.normal,i).applyMatrix3(nmat).normalize();n.push(tmp.x,tmp.y,tmp.z);
     uv.push(a.uv.getX(i),a.uv.getY(i));if(withColor)c.push(a.color.getX(i),a.color.getY(i),a.color.getZ(i));
    }
    for(let i=0;i<(g.index?.count||a.position.count);i++)idx.push(offset+(g.index?g.index.getX(i):i));offset+=a.position.count;
   }
   let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('normal',new T.Float32BufferAttribute(n,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));if(withColor)g.setAttribute('color',new T.Float32BufferAttribute(c,3));g.setIndex(idx);g.computeBoundingBox();g.computeBoundingSphere();
   const first=items[0].o,b=new T.Mesh(g,first.material);b.name='EP07 exact far static batch';b.castShadow=first.castShadow;b.receiveShadow=first.receiveShadow;b.renderOrder=first.renderOrder;b.layers.mask=first.layers.mask;b.visible=false;b.userData.navExclude=true;scope.add(b);
   records.push({scope,items,b});for(const q of items)srcNodes.add(q.o);
  }
 }
 const direct=g=>g?.children.filter(o=>o.isMesh)||[];
 for(const f of [shipObj.upper,shipObj.lower]){
  const rooms=[];
  for(const rg of f.rooms.children){if(!/candidate_\d+$/.test(rg.name))continue;rooms.push(...direct(rg));for(const g of rg.children)if(g.name==='candidate.storage.real')g.traverse(o=>{if(o.isMesh)rooms.push(o)});}
  // Batches live under matching physical parents, preserving lower mirror parity.
  buildScope(f.rooms,rooms);
  buildScope(f.walls,direct(f.walls));
  buildScope(f.roof,direct(f.roof));
  // No fixture/interaction hierarchy traversed beyond known static wheelhouse panes.
  const pilot=f.layer.children.find(o=>o.name.endsWith('.wheelhouse'));
  if(pilot){const ms=direct(pilot);for(const g of pilot.children)if(g.name==='pilot.curved.front_pane')ms.push(...direct(g));buildScope(pilot,ms);}
 }
 let enabled=false;
 function canBatch(){for(const r of records)for(const q of r.items)if(q.o.material!==r.b.material||q.o.geometry!==q.g)return false;return true;}
 function setFar(far){far=!!far&&canBatch();if(far&&!enabled&&records.some(r=>r.items.some(q=>!q.o.visible)))far=false;if(far===enabled)return false;enabled=far;for(const r of records){r.b.visible=far;if(far){r.prior=r.items.map(q=>q.o.visible);for(const q of r.items)q.o.visible=false;}else for(let i=0;i<r.items.length;i++)r.items[i].o.visible=r.prior?.[i]??true;}return true;}
 const eye=new T.Vector3(),centre=new T.Vector3(...(shipObj.anchors.physicalCenterLocal||[0,0,0]));
 function update(camera,walk=false){root.updateWorldMatrix(true,false);root.worldToLocal(camera.getWorldPosition(eye));const d=eye.distanceTo(centre);return setFar(!walk&&(enabled?d>32:d>38));}
 return {update,setFar,records,srcNodes,stats(){return {enabled,sourceMeshes:srcNodes.size,batches:records.length,savedCalls:srcNodes.size-records.length}}};
};})(typeof window!=='undefined'?window:globalThis);
