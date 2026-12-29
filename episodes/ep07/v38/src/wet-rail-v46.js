/* EP07 V46, director-space only. A real wet rail can transfer water to the
 * original sleeve shell. No game decision/identity mutation or remote view. */
(function(g){
 const C=7.1,A=8.65,R=10.03,E=10.50,steelRadius=.039,filmRadius=.0402,sourceRadius=.0075,dropRadius=.0045;
 const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),smooth=x=>{x=clamp(x);return x*x*(3-2*x)};
 function handOffset(T,u){
  const marks=[[C,.18,.27,.12],[7.48,.12,.40,.04],[7.92,-.22,.28,.435],[8.58,-.22,.125,.435],[9.61,-.22,.125,.435],[10.00,-.24,.36,.42],[10.08,-.24,.36,.42],[E,.17,.27,.435]];
  let a=marks[0],b=a;
  for(let i=1;i<marks.length;i++){b=marks[i];if(u<=b[0])break;a=b;}
  const k=smooth((u-a[0])/Math.max(.001,b[0]-a[0]));
  return new T.Vector3(a[1]+(b[1]-a[1])*k,a[2]+(b[2]-a[2])*k,a[3]+(b[3]-a[3])*k);
 }
 function handTarget(T,ship,anchor,u){return ship.localToWorld(ship.worldToLocal(anchor.getWorldPosition(new T.Vector3())).add(handOffset(T,u)));}
 function projectedRadius(a,b,c){
  function edge(a,b){const dx=b.x-a.x,dy=b.y-a.y,s=clamp(-(a.x*dx+a.y*dy)/(Math.max(1e-18,dx*dx+dy*dy)));return Math.hypot(a.x+s*dx,a.y+s*dy);}
  const cross=(a,b)=>a.x*b.y-a.y*b.x;
  let q=[cross(a,b),cross(b,c),cross(c,a)];if(Math.abs((b.x-a.x)*(c.y-a.y)-(c.x-a.x)*(b.y-a.y))>1e-12&&(q.every(x=>x>=0)||q.every(x=>x<=0)))return 0;
  return Math.min(edge(a,b),edge(b,c),edge(c,a));
 }
 function inspect(T,rig,ship,rail){
  const source=rail.localToWorld(new T.Vector3(-1.085,.972,0)),axis=ship.worldToLocal(source.clone());
  const elbow=rig.getObjectByName('forearm.R')?.getWorldPosition(new T.Vector3());
  if(!elbow)return {ok:false,reason:'missing_actual_elbow'};
  let part,minRadius=Infinity,best=null,triangles=0;
  rig.traverse(m=>{if(!m.isMesh||!m.visible||!m.name.match(/\/R (cuff|palm|fingers|articulated sleeve)/))return;
   const p=m.geometry.attributes.position,ix=m.geometry.index,n=ix?.count||p.count;
   if(m.name.endsWith('/R articulated sleeve'))part=m;
   const local=[],world=[];for(let i=0;i<p.count;i++){let w=m.localToWorld(new T.Vector3().fromBufferAttribute(p,i));world.push(w);local.push(ship.worldToLocal(w.clone()).sub(axis));}
   for(let i=0;i<n;i+=3){let ids=[0,1,2].map(j=>ix?ix.getX(i+j):i+j),vs=ids.map(id=>local[id]);
    if(vs.every(v=>v.z<-2.1)||vs.every(v=>v.z>2.1))continue;
    minRadius=Math.min(minRadius,projectedRadius(...vs));triangles++;
    if(m!==part)continue;
    const tr=new T.Triangle(...ids.map(id=>world[id]));
    // A bead touches the real 1.2-mm film on its top/side and is no
    // larger than a 7.5-mm radius; only actual sleeve triangles may wet.
    for(const id of ids){const v=local[id],theta=Math.atan2(v.x,v.y);if(theta<-.36||theta>1.06||Math.abs(v.z)>2.05||world[id].distanceTo(elbow)>.08)continue;
     const center=ship.localToWorld(axis.clone().add(new T.Vector3((steelRadius+sourceRadius)*Math.sin(theta),(steelRadius+sourceRadius)*Math.cos(theta),v.z)));
     const touch=tr.closestPointToPoint(center,new T.Vector3()),dist=center.distanceTo(touch);
     if(dist<=sourceRadius&&(!best||dist<best.dist)){best={dist,theta,center:ship.worldToLocal(center.clone()),point:ship.worldToLocal(touch.clone()),triangle:ids.slice(),weights:tr.getBarycoord(touch,new T.Vector3()).toArray(),elbowDist:touch.distanceTo(elbow),mesh:m};}
    }
   }
  });
  if(!best)return{ok:false,reason:'no_real_sleeve_water_contact',minRadius,triangles};
  if(minRadius<steelRadius-.0001)return{ok:false,reason:'sleeve_or_hand_penetrates_rail',minRadius,triangles};
  const pos=rail.geometry.attributes.position,ix=rail.geometry.index,c=ship.localToWorld(best.center.clone());let waterGap=Infinity;
  for(let i=0;i<(ix?.count||pos.count);i+=3){const tri=new T.Triangle(...[0,1,2].map(j=>rail.localToWorld(new T.Vector3().fromBufferAttribute(pos,ix?ix.getX(i+j):i+j))));waterGap=Math.min(waterGap,tri.closestPointToPoint(c,new T.Vector3()).distanceTo(c));}
  if(waterGap>sourceRadius+.0001||!rail.visible)return{ok:false,reason:'no_real_wet_film_source',waterGap,minRadius,triangles};
  return {ok:true,minRadius,triangles,...best,waterGap,railAxis:axis};
 }
 function attachedPoint(T,c){const p=c.mesh.geometry.attributes.position, v=new T.Vector3();c.triangle.forEach((id,i)=>v.addScaledVector(new T.Vector3().fromBufferAttribute(p,id),c.weights[i]));return c.mesh.localToWorld(v);}
 function create(T,scene,ship,factory){
  const root=new T.Group();root.name='S2 actual sleeve wet contact and released water';ship.add(root);
  const mat=new T.MeshPhysicalMaterial({color:0xbfdce3,roughness:.12,transparent:true,opacity:.82,depthWrite:false,ior:1.333,clearcoat:.3});
  const bead=new T.Mesh(new T.SphereGeometry(sourceRadius,12,8),mat),drop=new T.Mesh(new T.SphereGeometry(dropRadius,12,8),mat);bead.name='S2 rail water bead';drop.name='S2 released sleeve water';root.add(bead,drop);bead.visible=drop.visible=false;
  let plan=null,status={ok:false,reason:'not_sampled'};
  function clear(){root.visible=false;bead.visible=drop.visible=false;plan=null;status={ok:false,reason:'inactive'};}
  function acquire(rig,anchor,rail,foot,yaw){
   const pos=ship.localToWorld(foot.clone()),pose=(u)=>factory.update(rig,{position:pos,yaw,layer:'upper',motionPosition:foot,motionFrame:'ship',kind:'hold',hand:'R',handTargetWorld:handTarget(T,ship,anchor,u),faceTarget:true,time:180+u,force:true,visible:true});
   pose(A);let c=inspect(T,rig,ship,rail);
   if(!c.ok)return c;
   pose(R-1/60);rig.updateWorldMatrix(true,true);const prev=ship.worldToLocal(attachedPoint(T,c));
   pose(R);rig.updateWorldMatrix(true,true);const release=ship.worldToLocal(attachedPoint(T,c)),velocity=release.clone().sub(prev).multiplyScalar(60);
   let sideDistance=Infinity;for(let t=0;t<=.65;t+=1/120){const y=release.y+velocity.y*t-4.905*t*t;if(Math.abs(y-c.railAxis.y)<steelRadius+dropRadius+.002)sideDistance=Math.min(sideDistance,Math.abs(release.x+velocity.x*t-c.railAxis.x));}
   if(!Number.isFinite(sideDistance))sideDistance=Math.abs(release.x-c.railAxis.x);
   // No gravity fall through the steel. The wetted elbow leaves the
   // supporting rail before the finite small retained water bead falls.
   if(sideDistance<steelRadius+dropRadius+.002)return{ok:false,reason:'release_path_crosses_steel',sideDistance,minRadius:c.minRadius};
   // Calculate first solid surface under the released liquid along its
   // actual ballistically inherited velocity. The sea itself is at y=0;
   // this is not a floating drop that vanishes at an invented deck height.
   let fallEnd=.9,landing='sea surface',last=release.clone();
   const objects=[];scene.traverseVisible(o=>{if(!o.isMesh||!o.geometry||o.material?.transparent||o.material?.opacity<.55)return;
    for(let p=o;p;p=p.parent)if(p===rig||p===root)return;
    if(!o.geometry.boundingBox)o.geometry.computeBoundingBox();const B=o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld);objects.push({o,B});});
   for(let t=1/120;t<=.9;t+=1/120){let p=release.clone().addScaledVector(velocity,t);p.y-=4.905*t*t;
    const a=ship.localToWorld(last.clone()),b=ship.localToWorld(p.clone()),v=b.clone().sub(a),d=v.length();if(b.y<=0){fallEnd=t;break;}
    if(d>.00001){const ray=new T.Raycaster(a,v.normalize(),.00001,d),bb=new T.Box3().setFromPoints([a,b]),h=ray.intersectObjects(objects.filter(x=>x.B.intersectsBox(bb)&&ray.ray.intersectsBox(x.B)).map(x=>x.o),false)[0];
     if(h){fallEnd=t-1/120+h.distance/d/120;landing=h.object.name||h.object.parent?.name||'actual solid surface';break;}}
    last=p;
   }
   return {ok:true,...c,release,velocity,sideDistance,fallEnd,landing};
  }
  function prepare({rig,anchor,rail,foot,yaw,u}){
   if(u<A-.16){plan=null;return;}if(plan)return;
   plan=acquire(rig,anchor,rail,foot,yaw);
  }
  function render({rig,anchor,rail,u}){
   root.visible=true;bead.visible=drop.visible=false;bead.scale.setScalar(1);
   if(!plan?.ok){status=plan?{...plan}:{ok:false,reason:'awaiting_actual_contact'};return;}
   const p=plan;
   status={ok:true,contactAt:A,releaseAt:R,contactDepth:sourceRadius-p.dist,contactElbowDistance:p.elbowDist,minSteelRadius:p.minRadius,triangleCount:p.triangles,waterToFilmDistance:p.waterGap,contactPoint:p.point.toArray(),releasePoint:p.release.toArray(),releaseVelocity:p.velocity.toArray(),releaseClearance:p.sideDistance-steelRadius-dropRadius,sourceRadius,dropRadius,fallEnd:p.fallEnd,landing:p.landing,phase:u<A?'rail_bead':u<R?'retained_on_sleeve':'released',formal:false};
   if(u<A){bead.visible=rail.visible;bead.position.copy(p.center);return;}
   if(u<R){bead.visible=rail.visible;bead.scale.setScalar(dropRadius/sourceRadius);bead.position.copy(ship.worldToLocal(attachedPoint(T,p)));return;}
   const dt=u-R,py=p.release.y+p.velocity.y*dt-4.905*dt*dt;if(dt>=0&&dt<p.fallEnd){drop.position.copy(p.release).addScaledVector(p.velocity,dt);drop.position.y=py;drop.visible=true;drop.scale.set(1,Math.min(1.5,1+dt*.55),1);}else status.phase='drop_ended';
   bead.scale.setScalar(1);
  }
  return {prepare,render,clear,get status(){return status;}};
 }
 g.EP07WetRailV46={create,handTarget,inspect,constants:{A,R,E,steelRadius,sourceRadius,dropRadius}};
})(globalThis);
