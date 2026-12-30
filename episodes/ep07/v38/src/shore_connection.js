/* EP07 physical shore connection contract.
 *
 * This module records the measured berth entities and validates the actual
 * passenger bridge against the generated island landing. It does not create a
 * floor or bypass mesh collision. The dark fender row is semantic source data
 * for the rubber contact piece emitted with each mooring bollard.
 */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;if(root)root.EP07ShoreConnection=api;})(typeof globalThis!=='undefined'?globalThis:this,function(){'use strict';
 // Dimensions are the authored rubber pad in dockFenderAssembly. Keeping this
 // value here avoids the old semantic-only 18cm placeholder drifting from the
 // rendered 30cm pad and makes collision QA inspect one physical contract.
 const VERSION='ep07-shore-connection-v1',LANE={centerX:3.85,clearWidth:1.60,humanWidth:.50,shipZ:6.70,shoreZ:20.65},FENDER={dimensions:Object.freeze([.30,.72,.18]),radius:.15,role:'black-contact-bumper'};
 const finite=n=>Number.isFinite(Number(n));
 function attachIsland(group,station,face,anchors={}){
  const s=Number(station),f=face==='B'?'B':'A',rows=Array.isArray(anchors.shoreEntities)?anchors.shoreEntities.map(x=>({...x,fender:x.fender?{...x.fender,dimensions:[...x.fender.dimensions],center:[...x.fender.center],collision:x.fender.collision&&typeof x.fender.collision==='object'?{...x.fender.collision,dimensions:[...(x.fender.collision.dimensions||[])],center:[...(x.fender.collision.center||[])]}:x.fender.collision}:null})):[];
  const fenders=rows.filter(x=>x.fender?.role===FENDER.role);
  const contract={schema:VERSION,station:s,face:f,bridge:{centerX:LANE.centerX,clearWidth:LANE.clearWidth,humanWidth:LANE.humanWidth,shipZ:LANE.shipZ,shoreZ:LANE.shoreZ,source:'mechanisms.passenger.localWalkSurfaces'},landing:{point:[LANE.centerX,0,LANE.shoreZ],interface:'island.walkProvider'},fender:{...FENDER,dimensions:[...FENDER.dimensions],count:fenders.length,entities:fenders}};
  anchors.shoreConnection=contract;if(group){group.userData=group.userData||{};group.userData.ep07ShoreConnection=contract;}return contract;
 }
 function validate(contract,lane,landing){
  const errors=[],b=contract?.bridge||{};
  if(b.clearWidth<Math.max(b.humanWidth||0,.5))errors.push('bridge_clear_width');
  const rows=lane?.localWalkSurfaces?.()||[],active=rows.filter(x=>x.active!==false&&((x.id||'').includes('_bridge')||(x.id||'').includes('shoreLanding')));
  if(active.length<4)errors.push('bridge_surface_roster');
  const start=lane?.start,end=lane?.end;if(!Array.isArray(start)||!Array.isArray(end)||Math.hypot(end[0]-start[0],end[2]-start[2])<12.0)errors.push('bridge_span');
  const widths=active.map(x=>Number(x.xMax)-Number(x.xMin)).filter(finite);if(widths.some(x=>x<Math.max(.5,b.humanWidth||.5)))errors.push('bridge_surface_width');
  const fenders=contract?.fender?.entities||[];for(const q of fenders){const x=Number(q.fender?.center?.[0]);if(!finite(x)||Math.abs(x-b.centerX)<b.clearWidth*.5+FENDER.radius+.02)errors.push('fender_in_bridge_envelope');if(JSON.stringify(q.fender?.dimensions)!==JSON.stringify(FENDER.dimensions))errors.push('fender_dimensions');const collision=q.fender?.collision;if((collision!=='mesh'&&collision?.type!=='mesh-box')||q.fender?.collisionShape!=='box'||q.fender?.structuralRole!=='quay-contact')errors.push('fender_collision_contract');if(!q.fender?.assemblyId||!q.fender?.meshName||collision?.type!=='mesh-box')errors.push('fender_mesh_binding');}
  if(landing?.ok!==true)errors.push('island_landing_collision');
  return {ok:errors.length===0,errors,activeSurfaces:active.length,bridgeWidth:Math.min(...(widths.length?widths:[0])),fenderCount:fenders.length};
 }
 return {VERSION,LANE,FENDER,attachIsland,validate};
});
