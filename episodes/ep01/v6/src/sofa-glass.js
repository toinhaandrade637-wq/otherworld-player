/* First trip. Cut-glass tumbler beside the sofa. Its ground footprint
 * stays north of the axle's 42 mm-wide passage. A reachable foil tab
 * intercepts the bevel reflection and turns it down onto the cloth. */
(function(root){
'use strict';
function mount(T,world,foil){
  const V=(...p)=>new T.Vector3(...p);
  const base=root.EP01Layout.OBSTACLES.find(x=>x.id==='sofaGlass');
  const cup=new T.Group();cup.name='sofaGlass';
  cup.position.set(base.x,root.EP01Story.floorHeight([base.x,base.z]),base.z);
  world.root.add(cup);
  const glass=new T.MeshPhysicalMaterial({color:0xbbdcd9,transparent:true,
    roughness:.095,opacity:.16,envMapIntensity:1.12,depthWrite:false,side:T.DoubleSide});
  const edge=glass.clone();edge.opacity=.4;edge.roughness=.16;
  const profile=[[0,0],[.029,0],[.031,.002],[.034,.071],[.038,.078],[.038,.103],[.037,.104],
    [.0355,.103],[.0355,.080],[.031,.072],[.028,.009],[0,.009]];
  const lathe=(pts,mat,name)=>{
    const o=new T.Mesh(new T.LatheGeometry(pts.map(p=>new T.Vector2(...p)),48),mat);
    o.name=name;cup.add(o);return o;
  };
  lathe(profile,glass,'sofaGlassWall');
  for(const [h,r] of [[.003,.031],[.009,.0315],[.103,.037]]){
    const ring=new T.Mesh(new T.TorusGeometry(r,.00089,8,48),edge);
    ring.name='sofaGlassEdge';ring.rotation.x=Math.PI/2;ring.position.y=h;cup.add(ring);
  }
  const ridges=new T.InstancedMesh(new T.CylinderGeometry(.0008,.0012,.059,6),edge,24);
  const o=new T.Object3D();
  for(let j=0;j<24;j++){
    const a=j*Math.PI/12;
    o.position.set(Math.sin(a)*.033,.04,Math.cos(a)*.033);
    o.rotation.set(.045,a,0,'YXZ');o.updateMatrix();ridges.setMatrixAt(j,o.matrix);
  }
  cup.add(ridges);
  // An inset, optically flat facet sits along the bevel below the rim.
  const facet=new T.Mesh(new T.PlaneGeometry(.009,.0085),edge.clone());
  facet.name='sofaGlassFacet';facet.position.set(0,.0745,.0367);cup.add(facet);
  facet.material.opacity=.58;facet.material.roughness=.07;facet.material.metalness=.18;
  const source=V(base.x,2.62,.83),p=facet.getWorldPosition(V()),mirror=foil.getWorldPosition(V());
  const out=mirror.clone().sub(p).normalize();
  const n=out.clone().sub(p.clone().sub(source).normalize()).normalize();
  facet.quaternion.setFromUnitVectors(V(0,0,1),n);
  function incidence(clear,skip){
    const m=foil.getWorldPosition(V()),point=facet.getWorldPosition(V());
    const d=point.clone().sub(source).normalize();
    const hit=new T.Raycaster(source,d,0,3).intersectObject(facet,false)[0];
    if(!hit||!clear(source,point,skip)||!clear(point,m,skip))return null;
    const normal=hit.face.normal.clone().transformDirection(facet.matrixWorld);
    const cosine=d.reflect(normal).dot(m.clone().sub(point).normalize());
    if(cosine<.99999)return null;
    return {source:point,ceiling:source.toArray(),bevelCosine:cosine};
  }
  return {cup,facet,incidence};
}
root.EP01SofaGlass={mount};
})(globalThis);
