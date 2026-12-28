'use strict';
module.exports=function(T,{port,stationRoot,ship,sign},source){
 const V=(...v)=>new T.Vector3(...v),src=source.getWorldPosition(V()),targets=[[0,.22],[-.15,.055],[.15,.055],[-.15,.385],[.087,.385]];
 const meshes=[];for(let root of [ship,stationRoot])root.traverseVisible(o=>{if(!o.isMesh||o===port.window)return;for(let a=o;a;a=a.parent)if(a===sign.panel)return;let m=o.material;if(m?.transparent&&m.opacity<.7)return;meshes.push(o);});
 const bounds=port.clear,within=p=>{let v=stationRoot.worldToLocal(p.clone());return v.x>=bounds.x0&&v.x<=bounds.x1&&v.z>=bounds.z0&&v.z<=bounds.z1;};
 const rows=targets.map(([x,y])=>{let dst=sign.panel.localToWorld(V(x,y,.052)),h=Math.hypot(dst.x-src.x,dst.z-src.z),heights=[src.y,0,-2.27,-2.45,dst.y],indices=[1,1.333,1.52,1.333],d=heights.slice(0,-1).map((v,i)=>Math.abs(v-heights[i+1])),fn=k=>indices.reduce((n,a,i)=>n+d[i]*k/Math.sqrt(a*a-k*k),0);
  let l=0,r=.999999;for(let i=0;i<80;i++){let m=(l+r)/2;if(fn(m)<h)l=m;else r=m;}let k=(l+r)/2,q=[src.clone()],t=0;for(let i=0;i<indices.length;i++){t+=d[i]*k/Math.sqrt(indices[i]**2-k*k);q.push(V(src.x+(dst.x-src.x)*t/h,heights[i+1],src.z+(dst.z-src.z)*t/h));}
  const blocks=[];for(let i=1;i<q.length;i++){let a=q[i-1],b=q[i],v=b.clone().sub(a),len=v.length();let hits=new T.Raycaster(a,v.normalize(),.004,Math.max(.004,len-.004)).intersectObjects(meshes,false);if(hits.length)blocks.push({seg:i,name:hits[0].object.name,uuid:hits[0].object.uuid,point:hits[0].point.toArray()});}
  const normal=V(0,0,1).transformDirection(sign.panel.matrixWorld),cos=q.at(-2).clone().sub(q.at(-1)).normalize().dot(normal);
  return {points:q.map(v=>v.toArray()),within:within(q[2])&&within(q[3]),blocks,cos,ok:within(q[2])&&within(q[3])&&!blocks.length&&cos>.025};});
 return {ok:rows.every(r=>r.ok),source:src.toArray(),uuid:source.uuid,rows};
};
