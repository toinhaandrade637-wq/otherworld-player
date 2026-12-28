/* Independent near-source pier installation sketch using physical meshes.
 * Actual dock approach and moving gate not supplied. Do not enable formal. */
'use strict';
function buildSourcePier(T,{stage,carrier,source}){
 const g=new T.Group();g.name='near-source service pier candidate';stage.group.add(g);
 const steel=new T.MeshStandardMaterial({color:0x535c5d,roughness:.72,metalness:.55});
 const deck=new T.MeshStandardMaterial({color:0x7c7770,roughness:.92,metalness:.2});
 const float=new T.MeshStandardMaterial({color:0x293739,roughness:.8,metalness:.45});
 const V=(...a)=>new T.Vector3(...a),mm=(n,geo,mat,p)=>{const o=new T.Mesh(geo,mat);o.name=n;o.position.set(...p);o.castShadow=o.receiveShadow=true;g.add(o);return o;};
 const b=(n,p,d,m=steel)=>mm(n,new T.BoxGeometry(...d),m,p);
 const beam=(n,a,b0,w,d=w,m=steel)=>{let aa=V(...a),bb=V(...b0),v=bb.clone().sub(aa);const o=b(n,aa.lerp(bb,.5).toArray(),[w,v.length(),d],m);o.quaternion.setFromUnitVectors(V(0,1,0),v.normalize());return o;};
 // Actual lower pedestrian surface at y=-2.45, structure lies above it.
 const x0=-5.95,x1=-1.39,z0=7.85,z1=21.40,mid=(x0+x1)/2;
 const slab=b('walkable lower-gravity steel grating substrate',[mid,-2.36,(z0+z1)/2],[x1-x0,.18,z1-z0],deck);
 const seam=b('shore overlap tongue',[mid,-2.39,21.48],[x1-x0,.12,.22],deck);
 // Twin sealed float boxes touch surface y=0, actual columns and longitudinal
 // chords connect to slab. Inverted-side buoyancy/loads not engineering certified.
 const floats=[];
 for(const x of [-5.25,-2.09]){
  beam('pier deck longitudinal bearing',[x,-2.25,z0],[x,-2.25,z1],.20,.24);
  for(const z of [9.1,12.2,15.3,18.4]){
   const f=b('sealed pier support float',[x,-.67,z],[.88,1.38,2.72],float);floats.push(f);
   beam('float welded load column',[x,-2.27,z],[x,-1.33,z],.15,.15);
   b('float column connection plate',[x,-1.36,z],[.28,.09,.28],steel);
  }
 }
 for(const z of [8,10.8,13.6,16.4,19.2,21.3])beam('pier transverse bearing',[x0,-2.25,z],[x1,-2.25,z],.20,.20);
 // Negative x rail and fixed station side ends; opening x+ edge z9.15..10.55
 // has no gate yet. Explicit barrier both before and after, not permeable.
 const guard=(a,b0)=>{for(let h of [.55,1.05])beam('inverted pier edge guard',[a[0],-2.45-h,a[1]],[b0[0],-2.45-h,b0[1]],.043,.043);let n=Math.ceil(Math.hypot(b0[0]-a[0],b0[1]-a[1])/1.6);for(let i=0;i<=n;i++){let p=i/n,x=a[0]+(b0[0]-a[0])*p,z=a[1]+(b0[1]-a[1])*p;beam('guard upright',[x,-2.45,z],[x,-3.53,z],.05,.05);}};
 guard([x0,z0],[x0,z1]);guard([x0,z0],[x1,z0]);guard([x1,z0],[x1,9.15]);guard([x1,10.55],[x1,z1]);
 // Add **fixed** bridge opening barrier until verified actual own service bridge.
 const lock=beam('unverified service transfer physically closed',[x1,-3.45,9.15],[x1,-3.45,10.55],.06,.08);
 lock.userData.requiresVerifiedServiceBridge=true;
 // Two gantry frame columns sit within deck but outside original hand turn
 // radius. Transverse beam actually joins railway extension; farther segment
 // needs its own supported pontoon boom, never a floating rail.
 const rail=carrier.stations.get(5);if(!rail)throw Error('actual carrier rail unavailable');
 // Cross frame at z~12, entirely behind original turning/post area; flange
 // top lies at local railY+.0825. Station inverted world y=-7.5825.
 const railY=-2.45-carrier.dimensions.railY-.0825;
 const supportZ=12;
 // fixed work boom extends six metres from negative edge to actual dock
 // seam; tie into pier transverse beam below deck and a second float.
 const boom=b('maintenance rail branch load-bearing boom',[-7.30,-2.36,supportZ],[2.71,.20,1.20],steel);
 let float2=b('off-pier rail boom support float',[-8.15,-.66,supportZ],[1.25,1.36,2.75],float);floats.push(float2);
 beam('off-pier float bearing column',[-8.15,-2.26,supportZ],[-8.15,-1.34,supportZ],.19,.19);
 // Gantry at negative deck edge, not in board operating path.
 for(let z of [11.92,12.08]){
  beam('rail branch gantry mast',[-8.15,-2.45,z],[-8.15,railY-.21,z],.16,.18);
 }
 beam('shore rooted rail crosshead',[-9.12,railY-.20,supportZ],[-7.15,railY-.20,supportZ],.19,.22);
 // Rail contact at actual curve q near end where z==12. For mount at q=.90,
 // use physical arc coordinate; support drop to flange top. Source end still
 // unsupported: flag candidate as incomplete until full real obstacle sweep.
 const cp=rail.curve.getPointAt(.90),r0=rail.g.localToWorld(V(cp.x,carrier.dimensions.railY+.0825,cp.z));
 const p0=stage.group.worldToLocal(r0.clone());
 beam('actual rail flange hanging lug',[p0.x,p0.y-.20,p0.z],[p0.x,p0.y,p0.z],.08,.08);
 g.updateWorldMatrix(true,true);
 return{group:g,slab,seam,floats,boom,lock,railAnchor:p0.toArray(),installationIncomplete:true};
}
module.exports={buildSourcePier};
