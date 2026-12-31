/* Optional final own-palm verifier: actual visible mesh triangles in metres,
 * projected into millimetre XZ for robust local clipping. No rule mutation. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.EP01PalmSurfaceContact=api;})(globalThis,function(){
'use strict';
function visible(o){for(let p=o;p;p=p.parent)if(!p.visible)return false;return true;}
function triangles(T,o,p){
 const pos=o.geometry.attributes.position,ix=o.geometry.index,n=ix?ix.count:pos.count,out=[],v=new T.Vector3(),points=new Array(pos.count);o.updateWorldMatrix(true,false);
 // A mesh is in one fixed rendered pose for this query. Transform each
 // indexed vertex once, preserving all exact triangle coordinates.
 function point(j){if(points[j])return points[j];if(o.getVertexPosition)o.getVertexPosition(j,v);else v.fromBufferAttribute(pos,j);v.applyMatrix4(o.matrixWorld);return points[j]=[(v.x-p[0])*1000,v.y*1000,(v.z-p[1])*1000];}
 for(let i=0;i+2<n;i+=3){
  const tri=[point(ix?ix.getX(i):i),point(ix?ix.getX(i+1):i+1),point(ix?ix.getX(i+2):i+2)];
  let [a,b,c]=tri,det=(b[0]-a[0])*(c[2]-a[2])-(b[2]-a[2])*(c[0]-a[0]);if(Math.abs(det)<1e-10)continue;
  if(det<0){[b,c]=[c,b];det=-det;}
  const dx=((b[1]-a[1])*(c[2]-a[2])-(c[1]-a[1])*(b[2]-a[2]))/det,dz=((b[0]-a[0])*(c[1]-a[1])-(c[0]-a[0])*(b[1]-a[1]))/det;
  out.push({p:[[a[0],a[2]],[b[0],b[2]],[c[0],c[2]]],dx,dz,y:a[1]-dx*a[0]-dz*a[2],minY:Math.min(a[1],b[1],c[1]),maxY:Math.max(a[1],b[1],c[1]),bb:[Math.min(a[0],b[0],c[0]),Math.min(a[2],b[2],c[2]),Math.max(a[0],b[0],c[0]),Math.max(a[2],b[2],c[2])],name:o.name||o.geometry.type});
 }
 return out;
}
function clip(poly,a,b){const out=[],cross=p=>(b[0]-a[0])*(p[1]-a[1])-(b[1]-a[1])*(p[0]-a[0]);for(let i=0;i<poly.length;i++){const p=poly[i],q=poly[(i+1)%poly.length],u=cross(p),v=cross(q);if(u>=-1e-9)out.push(p);if((u>1e-9&&v< -1e-9)||(u< -1e-9&&v>1e-9)){const t=u/(u-v);out.push([p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t]);}}return out;}
function minGap(hand,support,cutoff=Infinity){
 let min=Infinity,pair=null,overlap=0;const bins=new Map(),large=[],cell=.5;
 const range=b=>[Math.floor(b[0]/cell),Math.floor(b[1]/cell),Math.floor(b[2]/cell),Math.floor(b[3]/cell)];
 for(const s of support){const [x,z,X,Z]=range(s.bb);if((X-x+1)*(Z-z+1)>256){large.push(s);continue;}for(let i=x;i<=X;i++)for(let j=z;j<=Z;j++){const k=i+','+j;if(!bins.has(k))bins.set(k,[]);bins.get(k).push(s);}}
 for(const h of hand){const [x,z,X,Z]=range(h.bb),choices=new Set(large);for(let i=x;i<=X;i++)for(let j=z;j<=Z;j++)for(const s of bins.get(i+','+j)||[])choices.add(s);
  for(const s of choices){if(h.bb[2]<s.bb[0]||h.bb[0]>s.bb[2]||h.bb[3]<s.bb[1]||h.bb[1]>s.bb[3]||h.minY-s.maxY>Math.min(cutoff,min))continue;
   let p=h.p;for(let j=0;j<3&&p.length;j++)p=clip(p,s.p[j],s.p[(j+1)%3]);if(p.length<3)continue;
   // Positive area only: a non-overlapping edge/pixel is not a palm.
   let area=0;for(let j=0;j<p.length;j++){const a=p[j],b=p[(j+1)%p.length];area+=a[0]*b[1]-a[1]*b[0];}if(Math.abs(area)<1e-12)continue;overlap++;
   for(const [x,z] of p){const hy=h.y+h.dx*x+h.dz*z,sy=s.y+s.dx*x+s.dz*z,g=hy-sy;if(g<min){min=g;pair={hand:h.name,support:s.name,x,z,hy,sy};}}
  }
 }
 return {min:Number.isFinite(min)?min/1000:null,pair,overlap};
}
function create(T,world,view,D){
 let cached=null;
 function check(id,target){const q=view.last(),p=D.palms[id],ring=view.palmRings[D.order.indexOf(id)],a=view.actors[id],active=q?.live?.final?.active;
  if(active?.action!=='pressOwnPalm'||active.id!==id||!p||!target||!active.target||active.target.some((v,i)=>Math.abs(v-target[i])>1e-9)||Math.abs(target[0]-p[0])>1e-9||Math.abs(target[2]-p[1])>1e-9||Math.abs(target[1]-(view.keyPad.position.y+.0026))>1e-9||!ring||!a||!visible(a))return {ok:false,reason:'not-current-own-palm'};
  if(!q.live.final.inserted)return {ok:false,reason:'sensor-shield-not-open'};
  return measure(q,id,p,ring,a,'live');
 }
 // Separate read-only director/demonstration inspection. It never reads
 // a green cue as evidence and cannot write rule/score/playback state.
 function inspectDirector(id){
  const q=view.last(),p=D.palms[id],ring=view.palmRings[D.order.indexOf(id)],a=view.actors[id],actor=q?.players?.[id];
  if(!q||q.live||!Number.isFinite(q.t)||q.t<1779.65||q.t>1800||!p||!ring||!a||!visible(a)||actor?.kind!=='floorPress'||actor.hand!=='R'||!actor.target||q.key!=='inserted')return {ok:false,reason:'not-current-director-own-palm'};
  const official=D.sample(q.t).players[id],same=(a,b)=>a?.length===b?.length&&a.every((v,i)=>Math.abs(v-b[i])<1e-9);
  if(official.kind!=='floorPress'||official.hand!=='R'||!same(actor.target,official.target)||!same(actor.p,official.p)||Math.abs(actor.y-official.y)>1e-9||Math.abs(actor.target[0]-p[0])>1e-9||Math.abs(actor.target[2]-p[1])>1e-9||Math.abs(actor.target[1]-(view.keyPad.position.y+.003))>1e-9||view.cast.native(a)?.ep01PalmSurfaceOverride!==true)return {ok:false,reason:'director-source-or-fit-mismatch'};
  const key=view.key;if(!key||!visible(key))return {ok:false,reason:'director-key-not-seated'};
  key.updateWorldMatrix(true,false);const tip=key.localToWorld(new T.Vector3(.0095,.001,0)),seat=new T.Vector3(D.anchors.lock[0],view.keyPad.position.y+.003,D.anchors.lock[1]),error=tip.distanceTo(seat);
  if(error>=.0008||Math.abs(key.rotation.z+Math.PI/2)>=.01)return {ok:false,reason:'director-key-not-seated',keySeatError:error};
  const marker=view.auditContact(id,actor.target,'R');if(!Number.isFinite(marker)||marker>.002)return {ok:false,reason:'director-native-marker-mismatch',marker,keySeatError:error};
  return {...measure(q,id,p,ring,a,'director'),keySeatError:error,marker};
 }
 function measure(q,id,p,ring,a,mode){
  const fail=(reason,details={})=>({ok:false,reason,...details});
  const hatch=view.keyPad.getObjectByName('keySlidingHatch');
  if(!hatch||hatch.position.x<.02999)return fail('sensor-shield-not-open');
  if(mode==='live'&&cached?.q===q&&cached.id===id&&cached.mode===mode)return cached.proof;
  const arm=globalThis.EP01MechanicalContact?.armMeshes(view.cast.native(a),'R')||[],palms=arm.filter(o=>o.name===id+'/R palm');
  if(palms.length!==1)return fail('missing-actual-palm-skin');
  a.updateWorldMatrix(true,true);view.keyPad.updateWorldMatrix(true,true);
  const armBox=new T.Box3();for(const o of arm)armBox.union(new T.Box3().setFromObject(o,true));
  const surfaces=[],sensors=[];
  const add=o=>{if(!o.isMesh||!visible(o)||!o.geometry?.attributes?.position)return;const b=new T.Box3().setFromObject(o,true);
    if(o.name==='inlaid_palm'&&Math.abs(b.getCenter(new T.Vector3()).x-p[0])<.0001&&Math.abs(b.getCenter(new T.Vector3()).z-p[1])<.0001)sensors.push(o);
    if(b.max.x>=armBox.min.x-.0001&&b.min.x<=armBox.max.x+.0001&&b.max.z>=armBox.min.z-.0001&&b.min.z<=armBox.max.z+.0001&&b.max.y>=armBox.min.y-.00003&&b.min.y<=armBox.max.y+.00003)surfaces.push(o);
  };
  view.keyPad.traverse(add);if(world.hooks.greenMat)add(world.hooks.greenMat);
  if(sensors.length!==1)return fail('missing-own-inlaid-sensor');
  const skin=triangles(T,palms[0],p),inlaid=triangles(T,sensors[0],p),skinHit=minGap(skin,inlaid);
  const h=skinHit.pair,local=h?palms[0].worldToLocal(new T.Vector3(p[0]+h.x/1000,h.hy/1000,p[1]+h.z/1000)):null;
  // Palm loft is the broad skin, not the integrated thumb/index or finger set.
  const central=!!local&&Math.abs(local.x)<.041&&local.y>=-.098&&local.y<=.015&&local.z<0;
  const details={skinGap:skinHit.min,skinLocal:local?.toArray()||null,skinPair:h,central,skinOverlap:skinHit.overlap};
  let proof;if(!central||skinHit.min===null||skinHit.min< -1e-8||skinHit.min>.00002)proof=fail('no-actual-palm-skin-contact',details);
  else{
   const allArm=arm.flatMap(o=>triangles(T,o,p)),pad=surfaces.flatMap(o=>triangles(T,o,p)),clearance=minGap(allArm,pad,.03);
   proof={ok:clearance.min!==null&&clearance.min>=-1e-8,reason:clearance.min!==null&&clearance.min>=-1e-8?'actual-palm-surface':'native-arm-pad-crossing',...details,clearance:clearance.min,clearancePair:clearance.pair};
  }
  cached={q,id,mode,proof};return proof;
 }
 return {check,inspectDirector};
}
return {create};
});
