/* Geometry-only utility ferry candidate. One rigid hull/rail assembly, no
 * formal game changes. Installation and water voyage collision not certified. */
'use strict';
function buildUtilityFerry(T,scene,carrier,from,options={}){
 const dock=from.stations.get(5);
 if(!dock||!carrier.body?.isObject3D)throw Error('requires actual source rail');
 dock.g.updateWorldMatrix(true,true);
 const seam=dock.g.localToWorld(dock.curve.getPointAt(1));
 const direction=dock.curve.getTangentAt(1).transformDirection(dock.g.matrixWorld);
 const up=new T.Vector3(0,1,0).transformDirection(dock.g.matrixWorld);
 const lateral=new T.Vector3().crossVectors(direction,up).normalize();
 const g=new T.Group();g.name='same carrier dedicated utility ferry candidate';scene.add(g);
 scene.updateWorldMatrix(true,false);const target=new T.Matrix4().makeBasis(direction,up,lateral);target.setPosition(seam);target.premultiply(scene.matrixWorld.clone().invert()).decompose(g.position,g.quaternion,g.scale);
 // g coordinates x+ along track, y+ relative inverted gravity.
 const steel=new T.MeshStandardMaterial({color:0x4c6065,metalness:.56,roughness:.68}),paint=new T.MeshStandardMaterial({color:0x33464b,metalness:.36,roughness:.8});
 const mesh=(n,p,d,m=steel)=>{let o=new T.Mesh(new T.BoxGeometry(...d),m);o.name=n;o.position.set(...p);g.add(o);return o;};
 const length=options.length??5.8,y=carrier.dimensions.railY;
 // Twin real pontoons, deck and steel truss reaching height of the running rail.
 // These are compact maintenance plant, not passenger game boat.
 for(let z of [-1.17,1.17]){
   mesh('utility float upper steel skin',[length*.5,-1.35,z],[length+.15,1.60,.9],paint);
   mesh('utility hull side deck chord',[length*.5,-.16,z],[length,.32,.22]);
   for(let x of [.64,length-1.20])mesh('rail gantry mast',[x,(y+.28)*.5,z],[.16,y+.28,.16]);
 }
 mesh('utility cargo work deck',[length*.5,-.11,0],[length,.22,2.7]);
 for(let x of [.64,length-1.20])mesh('rail overhead cross beam',[x,y+.22,0],[.18,.18,2.52]);
 mesh('utility rail crown longitudinal beam',[length*.5,y+.20,0],[length,.13,.15]);
 for(let [Y,h,w,name] of [[y,.11,.028,'inspection_vertical_web'],[y-.065,.043,.155,'inspection_running_flange'],[y+.065,.035,.135,'inspection_upper_flange']])mesh(name,[length*.5,Y,0],[length,h,w]);
 // Actual ray from each end's flange contact point downward along its top
 // normal. This tests the existing mesh, not an arbitrary true callback.
 const curve=new T.LineCurve3(new T.Vector3(0,0,0),new T.Vector3(length,0,0));
 const flange=g.getObjectByName('inspection_running_flange');
 function contacts(p){
   g.updateWorldMatrix(true,true);if(!(p>=0&&p<=1))return false;
   const x=Math.min(length-.002,Math.max(.002,p*length));
   const a=g.localToWorld(new T.Vector3(x,y-.065+.06,0));
   const d=new T.Vector3(0,-1,0).transformDirection(g.matrixWorld);
   const R=new T.Raycaster(a,d,0,.11);
   return R.intersectObject(flange,false).some(h=>h.distance>.01&&h.distance<.11);
 }
 if(!carrier.registerTransportRail('utility',g,curve,contacts))throw Error('actual utility rail registration failed');
 return {group:g,curve,contacts,sourceSeam:seam.toArray(),candidate:true};
}
module.exports={buildUtilityFerry};
