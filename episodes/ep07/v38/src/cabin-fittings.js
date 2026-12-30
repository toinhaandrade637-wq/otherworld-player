/* Shared marine cabin fittings for EP07 vessels.
 * Geometry is deliberately small and mounted to real parent surfaces.  The
 * helper has no route or score state and is safe to omit in headless builds.
 */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.EP07CabinFittings=api;})(globalThis,function(){'use strict';
 function create(T,materials){
  const M=materials||{};
  const mat=(name,fallback)=>M[name]||fallback;
  const V=(...p)=>new T.Vector3(...p);
  const fallback={steel:new T.MeshStandardMaterial({color:0x879393,metalness:.68,roughness:.4}),dark:new T.MeshStandardMaterial({color:0x20282a,roughness:.7}),red:new T.MeshStandardMaterial({color:0x8d332b,roughness:.6}),yellow:new T.MeshStandardMaterial({color:0xd19e3c,roughness:.62}),label:new T.MeshStandardMaterial({color:0xb8b8a6,roughness:.78}),glass:new T.MeshPhysicalMaterial({color:0x263d45,roughness:.12,transparent:true,opacity:.72}),inner:new T.MeshStandardMaterial({color:0x6b7775,roughness:.72}),wood:new T.MeshStandardMaterial({color:0x6d5741,roughness:.76}),rubber:new T.MeshStandardMaterial({color:0x202426,roughness:.9}),black:new T.MeshStandardMaterial({color:0x101719,roughness:.48}),instrument:new T.MeshStandardMaterial({color:0x1a2425,roughness:.48,metalness:.2}),warm:new T.MeshStandardMaterial({color:0xf4c488,emissive:0xd88342,emissiveIntensity:.6,roughness:.3})};
  const steel=mat('steel',fallback.steel),dark=mat('dark',fallback.dark),red=mat('safetyRed',mat('red',fallback.red)),yellow=mat('safetyYellow',fallback.yellow),label=mat('label',fallback.label),glass=mat('glass',fallback.glass),inner=mat('inner',fallback.inner),wood=mat('wood',fallback.wood),rubber=mat('rubber',fallback.rubber),black=mat('black',fallback.black),instrument=mat('instrument',fallback.instrument),warm=mat('warm',fallback.warm);
  function mesh(parent,geo,material,p,name){const o=new T.Mesh(geo,material);o.position.set(...p);o.name=name;parent.add(o);o.castShadow=o.receiveShadow=true;return o;}
  function box(parent,name,p,d,material){return mesh(parent,new T.BoxGeometry(...d),material,p,name);}
  function rod(parent,name,a,b,r,material=steel){const va=V(...a),vb=V(...b),d=vb.clone().sub(va),o=mesh(parent,new T.CylinderGeometry(r,r,d.length(),10),material,va.clone().add(vb).multiplyScalar(.5).toArray(),name);o.quaternion.setFromUnitVectors(V(0,1,0),d.normalize());return o;}
  function cyl(parent,name,p,r,h,material=steel,r2=r){return mesh(parent,new T.CylinderGeometry(r2,r,h,12),material,p,name);}
  function ring(parent,name,p,major,tube,material=dark,axis='z'){const o=mesh(parent,new T.TorusGeometry(major,tube,8,24),material,p,name);if(axis==='x')o.rotation.y=Math.PI/2;else if(axis==='y')o.rotation.x=Math.PI/2;return o;}
  function screw(parent,name,p,axis='x'){const o=cyl(parent,name,p,.010,.010,steel);if(axis==='x')o.rotation.z=Math.PI/2;else if(axis==='z')o.rotation.x=Math.PI/2;return o;}
  function safetyStation(parent,x,y,z,name='cabin.safety_station'){
   const g=new T.Group();g.name=name;g.position.set(x,y,z);parent.add(g);
   box(g,'safety.red_marine_locker',[0,.40,0],[.60,.78,.15],red);
   box(g,'safety.service_label',[0,.40,-.080],[.42,.54,.012],label);
   box(g,'safety.warning_band',[0,.68,-.091],[.34,.035,.018],yellow);
   for(const xx of [-.24,.24])for(const yy of [.14,.67])screw(g,'safety.plate_fastener',[xx,yy,-.099],'z');
   box(g,'safety.hinge',[-.28,.40,-.102],[.07,.55,.025],steel);
   cyl(g,'safety.extinguisher_body',[.34,.33,-.112],.066,.46,red);
   box(g,'safety.extinguisher_pin',[.34,.70,-.145],[.11,.035,.035],steel);
   rod(g,'safety.extinguisher_handle',[.34,.70,-.15],[.34,.91,-.15],.011,yellow);
   ring(g,'safety.coiled_hose_outer',[-.17,.18,-.108],.096,.012,dark);
   ring(g,'safety.coiled_hose_inner',[-.17,.18,-.115],.074,.010,dark);
   return g;
  }
  function servicePanel(parent,x,y,z,name='cabin.ceiling_service_panel'){
   const g=new T.Group();g.name=name;g.position.set(x,y,z);parent.add(g);
   box(g,'service.removable_ceiling_plate',[0,0,0],[.68,.026,.40],steel);
   for(const xx of [-.25,.25])for(const zz of [-.13,.13])screw(g,'service.panel_fastener',[xx,-.022,zz],'y');
   box(g,'service.hand_slot',[0,-.026,0],[.35,.018,.08],dark);
   for(const zz of [-.18,.18])rod(g,'service.cable_run',[-.28,-.038,zz],[.28,-.038,zz],.010,dark);
   return g;
  }
  function corridorHandrail(parent,x0,x1,y,z,name='cabin.continuous_corridor_handrail'){
   const g=new T.Group();g.name=name;parent.add(g);
   rod(g,'corridor.handrail',[x0,y,z],[x1,y,z],.026,steel);
   for(let x=x0+.28;x<x1-.12;x+=1.08){rod(g,'corridor.handrail_bracket',[x,y,z],[x,y-.24,z],.018,steel);box(g,'corridor.bracket_foot',[x,y-.26,z],[.09,.025,.08],dark);}
   return g;
  }
  function instrumentCluster(parent,x,y,z,name='wheelhouse.actual_instrument_cluster'){
   const g=new T.Group();g.name=name;g.position.set(x,y,z);parent.add(g);
   box(g,'helm.instrument_backplate',[0,0,0],[.070,.68,1.66],instrument);
   box(g,'helm.instrument_glass',[-.040,0,0],[.015,.48,1.46],black);
   for(let i=0;i<4;i++){
    const zz=-.54+i*.36;
    ring(g,'helm.analogue_gauge_bezel',[-.054,.10,zz],.095,.012,steel,'x');
    const face=mesh(g,new T.CircleGeometry(.078,20),label,[-.064,.10,zz],'helm.analogue_gauge_face');face.rotation.y=Math.PI/2;
    rod(g,'helm.gauge_needle',[-.073,.10,zz],[-.086,.10,zz+.045*(i%2?1:-1)],.008,red);
   }
   for(const yy of [-.22,.29]){box(g,'helm.breaker_bus',[-.065,yy,0],[.022,.025,.84],yellow);for(const zz of [-.30,-.10,.10,.30]){const sw=box(g,'helm.breaker_switch',[-.080,yy,zz],[.026,.075,.025],steel);sw.rotation.z=.18;}}
   for(const zz of [-.72,.72])rod(g,'helm.instrument_guard',[.01,-.27,zz],[.01,.31,zz],.018,steel);
   // The main console, wheel, seats and throttle pedestals are authored by
   // the vessel builder. Keep this reusable fitting limited to the fluid
   // compass and gauges so a white return vessel does not receive a second
   // overlapping driver station.
   const compass=new T.Group();compass.name='helm.fluid_compass';compass.position.set(-.20,.48,-.02);g.add(compass);
   cyl(compass,'compass.base',[0,0,0],.13,.035,steel);
   cyl(compass,'compass.dome',[0,.038,0],.105,.055,glass,.105);
   ring(compass,'compass.bezel',[0,.068,0],.103,.010,black,'y');
   rod(compass,'compass.course_mark',[0,.075,-.07],[0,.075,.07],.008,red);
   g.traverse(o=>{if(o.isMesh)o.userData.navExclude=true;});
   return g;
  }
  function createWhiteCabin(root,opts={}){
   const deckY=opts.deckY??1.25,gateX=opts.gateX??-5.35,gateZ=opts.gateZ??3.25;
   const cabin=opts.parent||root;
   const g=new T.Group();g.name='returnShip.enclosed_passenger_cabin';cabin.add(g);
   const x0=-5.85,x1=-1.62,halfZ=1.70,doorX=gateX;
   box(g,'cabin.floor',[(x0+x1)/2,deckY+.055,0],[x1-x0,.11,3.30],wood);
   box(g,'cabin.ceiling',[(x0+x1)/2,deckY+2.52,0],[x1-x0+.10,.12,3.40],inner);
   const segments=[[x0,doorX-.52],[doorX+.52,x1]];
   for(const [a,b] of segments){if(b<=a)continue;const cx=(a+b)/2,len=b-a;
    box(g,'cabin.starboard.lower_panel',[cx,deckY+.46,halfZ],[len,.78,.10],inner);
    box(g,'cabin.starboard.window',[cx,deckY+1.54,halfZ],[len,1.16,.035],glass);
    box(g,'cabin.starboard.window_sill',[cx,deckY+.98,halfZ+.035],[len,.055,.06],steel);
    box(g,'cabin.port.lower_panel',[cx,deckY+.46,-halfZ],[len,.78,.10],inner);
    box(g,'cabin.port.window',[cx,deckY+1.54,-halfZ],[len,1.16,.035],glass);
    box(g,'cabin.port.window_sill',[cx,deckY+.98,-halfZ-.035],[len,.055,.06],steel);
   }
   box(g,'cabin.bow_bulkhead',[x0,deckY+1.23,0],[.12,2.34,3.40],inner);
   // The aft bulkhead has a real central passage into the forward helm deck.
   // Side cheeks and a head beam retain the load-bearing partition while the
   // 1.36m clear opening keeps the cabin-to-helm route usable at human scale.
   const aftBulkhead=new T.Group();aftBulkhead.name='cabin.aft_bulkhead';g.add(aftBulkhead);
   const aftDoorHalf=.68,aftSideDepth=halfZ-aftDoorHalf,aftSideCenter=(halfZ+aftDoorHalf)/2;
   box(aftBulkhead,'cabin.aft_bulkhead.port',[x1,deckY+1.23,-aftSideCenter],[.12,2.34,aftSideDepth]);
   box(aftBulkhead,'cabin.aft_bulkhead.starboard',[x1,deckY+1.23,aftSideCenter],[.12,2.34,aftSideDepth]);
   box(aftBulkhead,'cabin.aft_bulkhead.header',[x1,deckY+2.16,0],[.12,.48,aftDoorHalf*2]);
   for(const z of [-halfZ-.04,halfZ+.04]){rod(g,'cabin.window_upper_frame',[x0+.08,deckY+2.11,z],[x1-.08,deckY+2.11,z],.018,steel);rod(g,'cabin.window_lower_frame',[x0+.08,deckY+.98,z],[x1-.08,deckY+.98,z],.018,steel);}
   const vestibule=new T.Group();vestibule.name='returnShip.boarding_vestibule';root.add(vestibule);
   const vestibuleMid=(halfZ+gateZ)/2,vestibuleLen=gateZ-halfZ;
   box(vestibule,'boarding.vestibule_floor',[gateX,deckY+.06,vestibuleMid],[.94,.12,vestibuleLen],wood);
   for(const sx of [-.46,.46]){rod(vestibule,'boarding.vestibule_handrail',[gateX+sx,deckY+.18,halfZ+.10],[gateX+sx,deckY+1.20,gateZ-.12],.026,steel);rod(vestibule,'boarding.vestibule_post',[gateX+sx,deckY+.12,halfZ+.08],[gateX+sx,deckY+1.20,halfZ+.08],.022,steel);}
   box(vestibule,'boarding.vestibule_threshold',[gateX,deckY+.14,halfZ+.02],[1.00,.16,.12],steel);
   box(vestibule,'boarding.vestibule_portal_header',[gateX,deckY+2.16,gateZ-.10],[1.02,.10,.12],inner);
   safetyStation(g,x1-.30,deckY,-1.35,'returnShip.cabin.safety_locker');
   const doorGroup=new T.Group();doorGroup.name='returnShip.boarding_door_1';doorGroup.position.set(doorX,deckY,halfZ+.05);g.add(doorGroup);
   box(doorGroup,'boarding_leaf',[0,1.20,0],[.08,2.28,.12],inner);
   box(doorGroup,'boarding_door_window',[.045,1.62,0],[.018,.82,.125],glass);
   rod(doorGroup,'boarding_door_handle',[.10,1.18,-.12],[.10,1.55,-.12],.018,steel);
   box(doorGroup,'boarding_door_threshold',[0,.06,0],[.84,.08,.20],steel);
   servicePanel(vestibule,gateX,deckY+2.22,gateZ-.10,'returnShip.boarding_service_panel');
   const doorFrame=new T.Group();doorFrame.name='returnShip.boarding_door_frame';g.add(doorFrame);
   for(const yy of [.05,2.30])box(doorFrame,'boarding.door.frame',[0,yy,halfZ+.05],[.10,.06,.18],steel);
   // The cabin is a visual shell. Boarding collision remains owned by the
   // existing gangway and gate contract, so this pass cannot trap an actor.
   for(const body of [g,vestibule])body.traverse(o=>{if(o.isMesh)o.userData.navExclude=true;});
   return {group:g,vestibule,door:doorGroup,doorFrame};
  }
  return {safetyStation,servicePanel,corridorHandrail,instrumentCluster,createWhiteCabin};
 }
 return {create};
});
