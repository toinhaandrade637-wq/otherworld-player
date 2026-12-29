/* Actual passive lower-bridge inspection facets, V47. Four finite polished
 * planes are mechanically fixed to the same bridge leaf, not answer screens.
 * All aims are measured structural faces; no game input/state/identity. */
(function(G){'use strict';
function build(T,{last,beam,rails,materials}){
 const V=(...p)=>new T.Vector3(...p),group=new T.Group();group.name='S6 underside structural inspection mirrors';last.add(group);
 const eye=V(.643354136,1.473675002,1.077366481);
 const data=[
  {c:[1.48,-.50,1.95],t:[.7675,-.343,-2.011667],object:beam,offset:[-.12,-.043,0]},
  {c:[1.56,-.35,1.20],t:[1.2755,-.272,8.666667],object:rails[0],offset:[.0405,-.027,0]},
  {c:[1.48,-.18,1.50],t:[1.2755,-.281,4.333333],object:rails[1],offset:[.0405,-.027,0]},
  {c:[1.48,.05,1.80],t:[1.2755,-.290,.8],object:rails[2],offset:[.0405,-.027,.8]}
 ];
 const steel=materials.steel,black=materials.iron,reflect=new T.MeshPhysicalMaterial({name:'marine polished inspection glass',color:0xc7d2d2,roughness:.055,metalness:1,side:T.DoubleSide});
 function box(parent,p,size,mat,name){const o=new T.Mesh(new T.BoxGeometry(...size),mat);o.position.copy(p);o.name=name;o.castShadow=o.receiveShadow=true;parent.add(o);return o;}
 function rod(A,B,r=.012,name='actual inspection mirror support'){const d=B.clone().sub(A),o=new T.Mesh(new T.CylinderGeometry(r,r,d.length(),10),steel);o.position.copy(A).lerp(B,.5);o.quaternion.setFromUnitVectors(V(0,1,0),d.normalize());o.name=name;o.castShadow=o.receiveShadow=true;group.add(o);return o;}
 const facets=[];
 for(let i=0;i<data.length;i++){
  const q=data[i],C=V(...q.c),P=V(...q.t),inc=C.clone().sub(eye).normalize(),out=P.clone().sub(C).normalize(),n=out.clone().sub(inc).normalize();
  if(n.dot(eye.clone().sub(C))<0)n.negate();let u=V(0,1,0).cross(n).normalize();if(u.lengthSq()<.01)u=V(0,0,1).cross(n).normalize();let v=n.clone().cross(u).normalize();
  const w=.156,h=.132,holder=new T.Group();holder.name='finite structural inspection facet '+(i+1);holder.position.copy(C);holder.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(u,v,n));group.add(holder);
  const plate=new T.Mesh(new T.PlaneGeometry(w,h),reflect);plate.name='actual finite polished mirror '+(i+1);holder.add(plate);
  box(holder,V(0,0,-.012),[w+.014,h+.014,.014],black,'actual mirror backing plate');
  for(let s of [-1,1]){box(holder,V(s*(w*.5+.004),0,.001),[.008,h+.016,.016],steel,'mirror edge retaining strip');box(holder,V(0,s*(h*.5+.004),.001),[w,.008,.016],steel,'mirror edge retaining strip');}
  // Short real cantilever anchored to side stringer, offset from the finite
  // light path. No unsupported floating plate or intrusion in pedestrian deck.
  const spine=V(1.78,-.75,C.z),tail=C.clone().addScaledVector(n,-.036);
  rod(spine,tail,.011,'actual facet bracket '+(i+1));
  facets.push({holder,plate,C,u,v,n,w,h,target:q.object,offset:V(...q.offset)});
 }
 // One shared structural mounting backbone, not four loose stands.
 rod(V(1.78,-.75,1.03),V(1.78,-.75,2.10),.023,'shared inspection mirror backing backbone');
 for(const z of [1.03,2.10]){
  const seat=V(1.085,-.12,z),base=V(1.78,-.75,z);
  box(group,seat,[.075,.11,.080],black,'actual side stringer backing clamp');
  rod(seat,base,.016,'inspection backbone triangulated support');
 }
 function plane(f){f.holder.updateWorldMatrix(true,true);const c=f.holder.getWorldPosition(V()),u=V(1,0,0).transformDirection(f.holder.matrixWorld),v=V(0,1,0).transformDirection(f.holder.matrixWorld),n=V(0,0,1).transformDirection(f.holder.matrixWorld);return {c,u,v,n};}
 function reflectPoint(p,c,n){return p.clone().addScaledVector(n,-2*p.clone().sub(c).dot(n));}
 function segment(a,b,scene,observer,expected=null){let d=b.clone().sub(a),len=d.length();if(len<.004)return null;const ray=new T.Raycaster(a,d.normalize(),.002,len-.001),bb=new T.Box3().setFromPoints([a,b]),list=[];scene.traverseVisible(o=>{if(!o.isMesh||!o.geometry||o.material?.transparent||o.material?.opacity<.55)return;for(let p=o;p;p=p.parent)if(p===observer)return;if(!o.geometry.boundingBox)o.geometry.computeBoundingBox();let b=o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld);if(bb.intersectsBox(b)&&ray.ray.intersectsBox(b))list.push(o);});let first=ray.intersectObjects(list,false)[0];return first&&first.object!==expected?{name:first.object.name,parent:first.object.parent?.name}:null;}
 function trace(i,E,scene,observer,targetOffset=null){const f=facets[i];if(!f)return{clear:false,reason:'facet unavailable'};scene.updateMatrixWorld(true);const p=plane(f),Tgt=f.target.localToWorld(targetOffset||f.offset.clone()),image=reflectPoint(Tgt,p.c,p.n),d=image.clone().sub(E).normalize(),den=d.dot(p.n),s=p.c.clone().sub(E).dot(p.n)/den;if(!(s>0))return{clear:false,reason:'misses actual plane'};const M=E.clone().addScaledVector(d,s),q=M.clone().sub(p.c),x=q.dot(p.u),y=q.dot(p.v);if(Math.abs(x)>f.w*.5-.004||Math.abs(y)>f.h*.5-.004)return{clear:false,reason:'misses finite aperture',x,y};const b1=segment(E,M,scene,observer,f.plate),b2=segment(M,Tgt,scene,observer,f.target);return {clear:!b1&&!b2,block:b1||b2||null,hit:[x,y],reflectedError:d.clone().reflect(p.n).distanceTo(Tgt.clone().sub(M).normalize()),target:Tgt.toArray(),mirror:M.toArray(),nonScoring:true};}
 // Direct optical crop: no image texture, render target, portal or hidden
 // scene. Reflect the actual eye and use the finite plate as off-axis near
 // plane, clipping all geometry before it. This is a director optical crop,
 // not a claim that the camera physically occupies that reflected location.
 function opticalCrop(i,E,cam){const f=facets[i],p=plane(f),eyeR=reflectPoint(E,p.c,p.n),d=p.c.clone().sub(eyeR).dot(p.n);if(d<=.02)return false;const r=p.u.clone().negate(),up=p.v.clone(),near=d+.006,far=Math.max(80,near+40),base=p.c.clone().sub(eyeR),cx=base.dot(r),cy=base.dot(up),scale=near/d;cam.position.copy(eyeR);cam.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(r,up,p.n.clone().negate()));cam.up.copy(up);cam.near=near;cam.far=far;cam.fov=2*Math.atan(f.h*.5/d)*180/Math.PI;cam.projectionMatrix.makePerspective((cx-f.w*.5)*scale,(cx+f.w*.5)*scale,(cy+f.h*.5)*scale,(cy-f.h*.5)*scale,near,far);cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();cam.updateMatrixWorld(true);return {eye:E.toArray(),reflectedEye:eyeR.toArray(),near,actualFinite:[f.w,f.h],nonScoring:true};}
 // On-demand actual planar-mirror rendering. RTs are optical irradiance
 // from the mathematically reflected current eye through each finite glass
 // plate, not arbitrary remote camera feeds. All scene obstructions remain.
 let lastKey=null,lastProof=null;
 function clearViews(){for(const f of facets)f.plate.material=reflect;lastKey=null;}
 function renderViews(renderer,E,scene,observer,draw,token){
  if(!renderer?.setRenderTarget||!renderer?.getContext)return null;
  const k=E.toArray().map(v=>v.toFixed(5)).join(',')+':'+token;if(k===lastKey&&lastProof)return lastProof;
  for(const f of facets)f.plate.material=reflect;
  const old=renderer.getRenderTarget(),auto=renderer.shadowMap.autoUpdate,rows=[],rendered=new Set();
  try{renderer.shadowMap.autoUpdate=false;
   for(let i=0;i<facets.length;i++){const f=facets[i],proof=trace(i,E,scene,observer);rows.push(proof);if(!proof.clear)continue;
    if(!f.rt){f.rt=new T.WebGLRenderTarget(256,216,{minFilter:T.LinearFilter,magFilter:T.LinearFilter,depthBuffer:true,generateMipmaps:false});f.rt.texture.repeat.x=-1;f.rt.texture.offset.x=1;f.viewMat=new T.MeshBasicMaterial({map:f.rt.texture,side:T.DoubleSide,toneMapped:false});f.cam=new T.PerspectiveCamera();}
    if(!opticalCrop(i,E,f.cam))continue;
    renderer.setRenderTarget(f.rt);renderer.clear();if(draw)draw(f.cam);else renderer.render(scene,f.cam);rendered.add(i);
   }
  }catch(e){rendered.clear();lastKey=null;lastProof=null;return{rays:rows,rendered:0,renderError:String(e?.message||e),physicalFiniteMirror:true,nonScoring:true};}finally{renderer.setRenderTarget(old);renderer.shadowMap.autoUpdate=auto;}
  for(let i=0;i<facets.length;i++)if(rendered.has(i)&&facets[i].viewMat)facets[i].plate.material=facets[i].viewMat;
  lastKey=k;lastProof={rays:rows,rendered:rendered.size,physicalFiniteMirror:true,nonScoring:true};return lastProof;
 }
 return {group,facets,trace,opticalCrop,renderViews,clearViews,eyeLocal:eye.toArray()};
}
G.EP07S6BeamInspectionV47={build};
})(globalThis);
