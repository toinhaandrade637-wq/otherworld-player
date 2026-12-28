'use strict';
// Isolated engineering mock-up for restructuring the actual central darkbox.
// Not placed into production: existing handover hardware and bridge envelope collide.
module.exports=function(T){
 const V=(...a)=>new T.Vector3(...a),r=1.85,cy=-.6,cz=6.65,w=.80,lead=.55,h=2.15,total=2*lead+Math.PI*r,roofR=r+h;
 const G=new T.Group();G.name='central_darkbox_human_fold_cell_candidate';
 const metal=new T.MeshStandardMaterial({color:0x4c5960,metalness:.55,roughness:.75,side:T.DoubleSide});
 const seal=new T.MeshStandardMaterial({color:0x333d41,metalness:.35,roughness:.8,side:T.DoubleSide});
 function sample(lane,dist,dir=1,eyeH=1.55){
  const x=lane===0?-.45:.45,u=dir===1?dist:total-dist;
  const a=Math.max(0,Math.min(Math.PI,(u-lead)/r)),up=V(0,Math.cos(a),Math.sin(a)),forward=V(0,-Math.sin(a),Math.cos(a)).multiplyScalar(dir);
  const foot=V(x,cy+r*up.y,cz+r*up.z);
  if(u<lead)foot.z-=lead-u;else if(u>lead+Math.PI*r)foot.z-=u-lead-Math.PI*r;
  const eye=foot.clone().addScaledVector(up,eyeH),body=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(V().crossVectors(up,forward).normalize(),up,forward));
  const cam=new T.PerspectiveCamera();cam.position.copy(eye);cam.up.copy(up);cam.lookAt(eye.clone().add(forward));
  return {foot,up,forward,eye,body,cam:cam.quaternion.clone(),gravity:up.clone().multiplyScalar(-9.81),a,u};
 }
 function strip(name,lane,offsetA,offsetB,radA,radB,mat){let coords=[],idx=[];const n=240;
  for(let i=0;i<=n;i++){let d=i/n*total,q=sample(lane,d);for(let [dx,rad] of [[offsetA,radA],[offsetB,radB]])coords.push(...q.foot.clone().add(V(dx,0,0)).addScaledVector(q.up,rad-r).toArray());if(i){let k=2*(i-1);idx.push(k,k+1,k+2,k+1,k+3,k+2);}}
  let ge=new T.BufferGeometry();ge.setAttribute('position',new T.Float32BufferAttribute(coords,3));ge.setIndex(idx);ge.computeVertexNormals();let o=new T.Mesh(ge,mat);o.name=name;G.add(o);return o;
 }
 let floors=[],privacy=[],treads=[];
 for(let lane=0;lane<2;lane++){
  floors.push(strip('actual_continuous_fold_track_'+lane,lane,-w/2,w/2,r,r,metal));
  privacy.push(strip('opaque_shell_roof_'+lane,lane,-w/2,w/2,roofR,roofR,seal));
  for(let side of [-1,1])privacy.push(strip('opaque_partition_'+lane+'_'+side,lane,side*w/2,side*w/2,r,roofR,seal));
  const beam=new T.Mesh(new T.BoxGeometry(w,.045,.46),metal);beam.name='same_moving_bridge_tread_'+lane;G.add(beam);treads.push(beam);
 }
 function moveTread(lane,d,dir=1){const q=sample(lane,d,dir);let o=treads[lane];o.position.copy(q.foot).addScaledVector(q.up,.023);o.quaternion.copy(q.body);o.updateMatrixWorld(true);return q;}
 return {group:G,sample,moveTread,floors,privacy,treads,total,w,r,h,cy,cz};
}
