'use strict';
// True triangle subtraction in local datum, original mesh UUID retained.
module.exports=function(T,mesh,datum,lo,hi){
 mesh.updateWorldMatrix(true,false);datum.updateWorldMatrix(true,false);let g=mesh.geometry,at=g.attributes,ix=g.index,mat=new T.Matrix4().multiplyMatrices(datum.matrixWorld.clone().invert(),mesh.matrixWorld),V=(...a)=>new T.Vector3(...a);
 if(!g.boundingBox)g.computeBoundingBox();let bb=g.boundingBox.clone().applyMatrix4(mat);if(!bb.intersectsBox(new T.Box3(V(...lo),V(...hi))))return 0;
 const read=i=>({p:V().fromBufferAttribute(at.position,i),n:V().fromBufferAttribute(at.normal,i),uv:at.uv?new T.Vector2().fromBufferAttribute(at.uv,i):new T.Vector2()});
 const mix=(a,b,t)=>({p:a.p.clone().lerp(b.p,t),n:a.n.clone().lerp(b.n,t).normalize(),uv:a.uv.clone().lerp(b.uv,t)});
 function split(P,axis,lim,sg){let inside=[],outside=[];for(let i=0;i<P.length;i++){let a=P[i],b=P[(i+1)%P.length],av=(a.p.clone().applyMatrix4(mat).getComponent(axis)-lim)*sg,bv=(b.p.clone().applyMatrix4(mat).getComponent(axis)-lim)*sg,aa=av>=-1e-7,bb=bv>=-1e-7;(aa?inside:outside).push(a);if(aa!==bb){let t=mix(a,b,av/(av-bv));inside.push(t);outside.push(t);}}return [inside,outside];}
 let p=[],n=[],uv=[],removed=0;const emit=P=>{for(let i=1;i<P.length-1;i++)for(let a of [P[0],P[i],P[i+1]]){p.push(...a.p.toArray());n.push(...a.n.toArray());uv.push(...a.uv.toArray());}};
 for(let j=0;j<(ix?ix.count:at.position.count);j+=3){let P=[read(ix?ix.getX(j):j),read(ix?ix.getX(j+1):j+1),read(ix?ix.getX(j+2):j+2)];for(let a=0;a<3&&P.length>=3;a++)for(let k=0;k<2&&P.length>=3;k++){let [inside,outside]=split(P,a,k?hi[a]:lo[a],k?-1:1);if(outside.length>=3)emit(outside);P=inside;}if(P.length>=3)removed++;}
 if(removed){let geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(p,3));geo.setAttribute('normal',new T.Float32BufferAttribute(n,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.computeBoundingBox();geo.computeBoundingSphere();mesh.geometry=geo;}
 return removed;
};
