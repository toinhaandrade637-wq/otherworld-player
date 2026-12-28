const path=require('path'),base=path.resolve(__dirname+'/../v16_station_candidate'),T=require(base+'/three.min.js');global.window=global;global.THREE=T;require(base+'/characters.js');const C=EP07Characters.create(T),m=require('./central_candidate')(T);let report=[];
for(let [lane,id] of [[0,'orig:zhou'],[1,'mirror:zhou']]){
 const actor=C.make(id),uuid=actor.uuid,p=C.profile(id),rig=C.native(actor);m.group.add(actor);C.update(actor,{position:new T.Vector3(),kind:'idle',time:0,force:true});let soleMin=Infinity,soleMaxX=0,soleMaxZ=0;actor.updateMatrixWorld(true);actor.traverse(o=>{if(!o.isMesh)return;let a=o.geometry.attributes.position;for(let i=0;i<a.count;i++){let v=actor.worldToLocal(o.localToWorld(new T.Vector3().fromBufferAttribute(a,i)));soleMin=Math.min(soleMin,v.y);if(v.y<.055){soleMaxX=Math.max(soleMaxX,Math.abs(v.x));soleMaxZ=Math.max(soleMaxZ,Math.abs(v.z));}}});let native=rig.head.getWorldPosition(new T.Vector3()),nativeFoot=[rig.footL,rig.footR].map(x=>x.getWorldPosition(new T.Vector3()).toArray());
 for(let dir of [1,-1]){let clearance=Infinity,maxEye=0,inTread=true,minFoot=Infinity,maxFoot=-Infinity,maxSide=0,notSame=0;
 for(let j=0;j<=60;j++){
  let q=m.moveTread(lane,m.total*j/60,dir),foot=q.foot.clone().addScaledVector(q.up,.046);actor.position.copy(foot);actor.quaternion.copy(q.body);actor.updateWorldMatrix(true,true);
  let head=rig.head.getWorldPosition(new T.Vector3()),eye=foot.clone().addScaledVector(q.up,p.eye);maxEye=Math.max(maxEye,head.distanceTo(eye));clearance=Math.min(clearance,m.h-head.clone().sub(q.foot).dot(q.up));
  for(const o of [rig.footL,rig.footR]){let a=o.getWorldPosition(new T.Vector3()),local=m.treads[lane].worldToLocal(a);minFoot=Math.min(minFoot,local.y);maxFoot=Math.max(maxFoot,local.y);maxSide=Math.max(maxSide,Math.abs(local.x));if(Math.abs(local.x)>.40||Math.abs(local.z)>.23)inTread=false;}
  if(actor.uuid!==uuid)notSame++;
 }
 report.push({id,dir,profile:p,headVsEyeOffset:maxEye,headRoofMargin:clearance,actualFootMarksInsideTread:inTread,footMarkRangeY:[minFoot,maxFoot],maxSide,notSame,soleMin,soleMaxX,soleMaxZ,nativeHead:native.toArray(),nativeFoot});
 }
}
console.log(JSON.stringify(report,null,2));
