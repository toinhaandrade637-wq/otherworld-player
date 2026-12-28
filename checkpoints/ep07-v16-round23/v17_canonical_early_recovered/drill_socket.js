'use strict';
// Subtract true 16-sided cylindrical blind hole from actual deck & mounting plate.
module.exports=function(T,upper,targets,x,z,top,depth=.067,r=.033){
 const V=(...a)=>new T.Vector3(...a),planes=[];
 for(let i=0;i<16;i++){let a=(i+.5)*Math.PI*2/16,n=V(Math.cos(a),0,Math.sin(a));planes.push({n,c:n.x*x+n.z*z+r*Math.cos(Math.PI/16),sign:-1});}
 planes.push({n:V(0,1,0),c:top-depth,sign:1},{n:V(0,1,0),c:top+.03,sign:-1});
 upper.updateWorldMatrix(true,true);let inv=upper.matrixWorld.clone().invert(),out=[];
 for(let o of targets){if(!o.isMesh)continue;let g=o.geometry,at=g.attributes,idx=g.index;o.updateWorldMatrix(true,false);let m=new T.Matrix4().multiplyMatrices(inv,o.matrixWorld);
  if(!g.boundingBox)g.computeBoundingBox();let bb=g.boundingBox.clone().applyMatrix4(m);if(!bb.intersectsBox(new T.Box3(V(x-r,top-depth,z-r),V(x+r,top+.03,z+r))))continue;
  const read=i=>({p:V().fromBufferAttribute(at.position,i),n:V().fromBufferAttribute(at.normal,i),uv:at.uv?new T.Vector2().fromBufferAttribute(at.uv,i):new T.Vector2()});
  const mix=(a,b,t)=>({p:a.p.clone().lerp(b.p,t),n:a.n.clone().lerp(b.n,t).normalize(),uv:a.uv.clone().lerp(b.uv,t)});
  function split(P,q){let inside=[],outside=[];for(let i=0;i<P.length;i++){let a=P[i],b=P[(i+1)%P.length],av=(q.n.dot(a.p.clone().applyMatrix4(m))-q.c)*q.sign,bv=(q.n.dot(b.p.clone().applyMatrix4(m))-q.c)*q.sign,aa=av>=-1e-7,bb=bv>=-1e-7;(aa?inside:outside).push(a);if(aa!==bb){let t=mix(a,b,av/(av-bv));inside.push(t);outside.push(t);}}return [inside,outside];}
  let p=[],n=[],uv=[],removed=0;const emit=P=>{for(let i=1;i<P.length-1;i++)for(let a of [P[0],P[i],P[i+1]]){p.push(...a.p.toArray());n.push(...a.n.toArray());uv.push(...a.uv.toArray());}};
  for(let j=0;j<(idx?idx.count:at.position.count);j+=3){let P=[read(idx?idx.getX(j):j),read(idx?idx.getX(j+1):j+1),read(idx?idx.getX(j+2):j+2)];for(let q of planes){if(P.length<3)break;let [keep,cut]=split(P,q);if(cut.length>=3)emit(cut);P=keep;}if(P.length>=3)removed++;}
  if(removed){let geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(p,3));geo.setAttribute('normal',new T.Float32BufferAttribute(n,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.computeBoundingBox();geo.computeBoundingSphere();o.geometry=geo;out.push({uuid:o.uuid,removed});}
 }
 let sleeve=new T.Mesh(new T.CylinderGeometry(r,r,depth,16,1,true),new T.MeshStandardMaterial({color:0x636969,metalness:.7,roughness:.65,side:T.DoubleSide}));sleeve.name='real_drilled_socket_inner_wall';sleeve.position.set(x,top-depth/2,z);upper.add(sleeve);upper.updateWorldMatrix(true,true);return {out,sleeve};
};
