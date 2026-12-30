/* Non-scoring, single-person ship inspection. Uses the exact ship metre-space
 * walk provider (including V8 transfer penetrations and actual dynamic doors).
 * Separate actors/nav, never reads or mutates game state or scoring roles. */
(function(G){'use strict';function create(T,shipObj,face,extras={}){const W=G.EP07Walk,ship=shipObj.group;if(!W||!T||!ship)throw Error('缺少真实船体动线');const layer=face==='B'?'lower':'upper',sign=face==='B'?-1:1,base=shipObj.anchors[layer+'Deck'][1];
 const nav=new W.NavWorld();nav.supportMargin=.25;nav.speed=2.15;W.bindGeometry(nav,{id:'ship',object:ship,provider:shipObj});if(G.EP07ReceiverLiveNavV41)G.EP07ReceiverLiveNavV41.bind(T,nav,ship,extras.receiverStage,extras.receiverShort);const passenger=extras.passenger,passengerFrame=extras.passengerFrame;let passengerLocalY=base;if(passenger&&passengerFrame&&passenger.active?.()){
 const lane=passenger[face==='B'?'lower':'upper'];if(lane?.worldFrame&&lane.localWalkSurfaces&&lane.localWalkObstacles){const q=lane.worldFrame(),f={position:new T.Vector3(q.x,q.y,q.z),rotation:{y:q.yaw}};passengerLocalY=0;W.bindGeometry(nav,{id:'passenger',object:f,provider:{getWalkSurfaces:()=>lane.localWalkSurfaces(),getWalkObstacles:()=>lane.localWalkObstacles()}});}
 else W.bindGeometry(nav,{id:'passenger',object:passengerFrame,provider:passenger});
 }ship.updateMatrixWorld(true);const inv=ship.matrixWorld.clone().invert();let n=0;
 function bindMesh(o,prefix){if(!o?.isMesh||!o.geometry?.attributes?.position||o.material?.transparent||o.userData?.visualOnly||o.userData?.navExclude)return;let b=o.geometry.boundingBox;if(!b){o.geometry.computeBoundingBox();b=o.geometry.boundingBox;}b=b.clone().applyMatrix4(new T.Matrix4().multiplyMatrices(inv,o.matrixWorld));let lo=sign*(b.min.y-base),hi=sign*(b.max.y-base);if(Math.max(lo,hi)<.025||Math.min(lo,hi)>1.79||b.max.x-b.min.x<.016||b.max.z-b.min.z<.016)return;nav.obstacle(prefix+':'+n++,'ship',layer,{x0:b.min.x,x1:b.max.x,z0:b.min.z,z1:b.max.z,y0:b.min.y,y1:b.max.y});}
 // Real darkbox counter and structural panels, not a blanket AABB over the room.
 const box=extras.darkboxes?.[face==='B'?1:0];if(box){W.bindDarkboxCell?.(T,nav,ship,box,layer);box.group.updateMatrixWorld(true);const desk=box.group.getObjectByName('continuous_steel_counter');desk?.traverse(o=>bindMesh(o,'darkbox-counter'));
 // Other darkbox fittings live within the real receiving table / back-wall area;
 // their precise mesh intersections remain in visual-only transfer inspection.
 }
 if(face!=='B')for(let name of ['hero.key_table','hero.storage_cabinet','hero.stool']){let g=ship.getObjectByName(name);g?.updateWorldMatrix(true,true);g?.traverse(o=>bindMesh(o,name));}
 if(face!=='B'){const rod=ship.getObjectByName('A22.08 independent window paper return rod');if(rod?.visible){rod.updateWorldMatrix(true,true);rod.traverseVisible(o=>bindMesh(o,'window-paper-return-rod'));}}
 // White terminal passage only if the independently modeled return ship is actually present.
 // The validated bridge and cabin boarding axis are real supports from the V6 terminal fixture.
 const white=face!=='B'?extras.whiteObj?.group:null,whiteObj=extras.whiteObj;let whiteEnabled=!!(white?.visible&&whiteObj?.anchors&&whiteObj.gangway?.visible&&shipObj.anchors.returnGateOpen);
 if(whiteEnabled){
  white.updateMatrixWorld(true);nav.frame('white',()=>({x:white.position.x,y:white.position.y,z:white.position.z,yaw:white.rotation.y}));
  const end=whiteObj.anchors.gangwayTip[2],deckY=whiteObj.anchors.deck?.[1]??1.25;
  const doorX=whiteObj.anchors.board?.[0]??-5.35;
  nav.surface('white.actual_boarding_gangway','white','upper',{x0:-.80,x1:.80,z0:3.25,z1:end,y:deckY});
  nav.surface('white.actual_boarding_vestibule','white','upper',{x0:-.82,x1:.82,z0:1.68,z1:3.25,y:deckY});
  nav.surface('white.actual_enclosed_cabin_floor','white','upper',{x0:-5.72,x1:-1.72,z0:-1.53,z1:1.53,y:deckY});
  // A load-bearing threshold overlaps both the cabin sole and vestibule deck.
  // The overlap is sized for the 0.25m actor radius, so entry does not require
  // a teleport or a one-frame unsupported gap at the side door.
  nav.surface('white.actual_boarding_threshold','white','upper',{x0:doorX-.48,x1:doorX+.48,z0:1.00,z1:2.20,y:deckY});
  // The cabin ends before the forward helm. This short deck passage is the
  // real circulation spine between the enclosed passenger space and cockpit.
  const helm=white.getObjectByName('yacht.short_black_driver_cockpit'),helmX=helm?.position.x??-1.40;
  nav.surface('white.actual_aft_helm_passage','white','upper',{x0:-2.25,x1:helmX+1.35,z0:-1.48,z1:1.48,y:deckY});
  // The previous white-ship adapter supplied floors only. That let a walk
  // actor pass through the cabin shell and helm console because the visual
  // meshes are intentionally excluded from the blue-ship nav provider. Keep
  // the exact visual cabin as the source of dimensions, then register the
  // load-bearing walls and operator hardware as explicit metre obstacles.
  const wallY={y0:deckY,y1:deckY+2.52};
  const whiteObstacle=(id,rect,opts={})=>nav.obstacle(id,'white','upper',{...wallY,...rect},opts);
  whiteObstacle('white.cabin.port_wall',{x0:-5.85,x1:-1.62,z0:-1.76,z1:-1.64});
  // The starboard side has the actual boarding door cut out around gateX.
  whiteObstacle('white.cabin.starboard_wall.bow',{x0:-5.85,x1:doorX-.52,z0:1.64,z1:1.76});
  whiteObstacle('white.cabin.starboard_wall.aft',{x0:doorX+.52,x1:-1.62,z0:1.64,z1:1.76});
  whiteObstacle('white.cabin.bow_bulkhead',{x0:-5.91,x1:-5.79,z0:-1.76,z1:1.76});
  // The aft partition has a central helm passage. Keep the two side cheeks
  // solid and add only the upper head beam above the 1.36m door opening.
  whiteObstacle('white.cabin.aft_bulkhead.port',{x0:-1.68,x1:-1.56,z0:-1.76,z1:-.68});
  whiteObstacle('white.cabin.aft_bulkhead.starboard',{x0:-1.68,x1:-1.56,z0:.68,z1:1.76});
  whiteObstacle('white.cabin.aft_bulkhead.header',{x0:-1.68,x1:-1.56,z0:-.68,z1:.68,y0:deckY+1.92,y1:deckY+2.52});
  const doorOpen=()=>whiteObj.anchors.boardingDoorOpen===true;
  whiteObstacle('white.cabin.boarding_door_leaf',{x0:doorX-.08,x1:doorX+.08,z0:1.64,z1:1.86},{enabled:()=>!doorOpen()});
  // NavWorld caches its spatial grid. Invalidate it when the animated leaf
  // changes state, otherwise an opened door would remain blocked until a
  // later unrelated geometry refresh.
  let previousDoorOpen=doorOpen();
  nav.providerRefresh.push({id:'white-boarding-door-nav',refresh(){const next=doorOpen();if(next===previousDoorOpen)return false;previousDoorOpen=next;return true;}});
  whiteObstacle('white.vestibule.rail.port',{x0:-.51,x1:-.41,z0:1.76,z1:3.15});
  whiteObstacle('white.vestibule.rail.starboard',{x0:.41,x1:.51,z0:1.76,z1:3.15});
  // Helm children are authored under a -1.40m cockpit group offset. Keep the
  // nav rectangles in the same white-frame coordinates as the real meshes.
  nav.surface('white.actual_helm_cockpit_floor','white','upper',{x0:helmX+.55,x1:helmX+5.58,z0:-1.48,z1:1.48,y:deckY});
  whiteObstacle('white.helm.console',{x0:helmX+4.10,x1:helmX+4.55,z0:-1.14,z1:1.14,y0:deckY,y1:deckY+1.65});
  for(const [z,id] of [[-.66,'port'],[.66,'starboard']])whiteObstacle('white.helm.driver_seat.'+id,{x0:helmX+2.42,x1:helmX+3.18,z0:z-.38,z1:z+.38,y0:deckY,y1:deckY+1.35});
 }
 const local=shipObj.anchors[layer+'Corridor'];if(!local)throw Error('缺少真实船内起点');let a=nav.actor('inspection-only','ship',layer,W.vec(...local),{height:1.79,eye:1.66});let last=null;
 function legalLocal(x,z,frame='ship'){
 const y=frame==='white'?1.25:frame==='passenger'?passengerLocalY:shipObj.deckHeightAt?.(x,face)??base;if(!nav.frames.has(frame))return{ok:false,code:'unsupported_footprint'};
 const w=W.localToWorld(nav.frames.get(frame),W.vec(x,y,z));nav.refreshGeometry();const h=nav.support(w,layer,frame,.25),blocked=nav.obstructed(w,layer,a.radius,a.height,null,frame==='white'?'white':null);if(!h||blocked)return{ok:false,code:blocked?'mesh_capsule_collision':'unsupported_footprint'};
 return{ok:true,foot:h.p,frame:h.s.frame,point:w};}
 function spawn(x=local[0],z=local[2],unused=0,frame='ship'){let r=legalLocal(x,z,frame);if(!r.ok)return r;a.frame=r.frame;a.foot=r.foot;return{ok:true,position:position(),frame:a.frame};}
 function position(){const q=nav.world(a),p=ship.worldToLocal(new T.Vector3(q.x,q.y,q.z));return p.toArray();}
 function spawnAtWorld(point){let world=Array.isArray(point)?new T.Vector3(...point):point?.clone();if(!world)return{ok:false,code:'unsupported_footprint'};let p=ship.worldToLocal(world.clone()),r=legalLocal(p.x,p.z,'ship');if(!r.ok&&nav.frames.has('passenger')){let f=nav.frames.get('passenger'),q=W.worldToLocal(f,W.vec(world.x,world.y,world.z));r=legalLocal(q.x,q.z,'passenger');}if(!r.ok)return r;let w=W.localToWorld(nav.frames.get(r.frame),r.foot);if(Math.hypot(w.x-world.x,w.z-world.z)>.003||Math.abs(w.y-world.y)>.035)return{ok:false,code:'unsupported_footprint'};a.frame=r.frame;a.foot=r.foot;return{ok:true,position:position(),frame:a.frame};}
 function findSpawn(spec={}){let e=Array.isArray(spec.eye)?ship.worldToLocal(new T.Vector3(...spec.eye)):null,t=Array.isArray(spec.target)?ship.worldToLocal(new T.Vector3(...spec.target)):null,k=spec.cameraKey||'',candidates=[];
 const rooms=shipObj.anchors[layer==='upper'?'candidateUpper':'candidateLower'],offset=shipObj.anchors.physicalCenterLocal[2];let cabinRoom=null;if(k==='cabin'&&e){cabinRoom=rooms.slice().sort((a,b)=>(Math.hypot(a[0]-.5-e.x,a[2]-e.z)-Math.hypot(b[0]-.5-e.x,b[2]-e.z)))[0];}const keyAnchor={corridor:local,cabin:cabinRoom||rooms[3],keys:[-17.0,base,2.25],darkbox:[-2.4,base,5.22],handoff:[1.35,base,3.5],terminal:[0,base,shipObj.anchors.physicalCenterLocal[2]]};
 function add(x,z,frame='ship',priority=0){if(cabinRoom&&frame==='ship'){const cx=cabinRoom[0]-.50,side=Math.sign(cabinRoom[2]-offset),zz=side*(z-offset);if(x<cx-1.19||x>cx+1.19||zz<.91||zz>2.74)return;}let r=legalLocal(x,z,frame);if(!r.ok)return;let q=r.point,eye=spec.eye?new T.Vector3(...spec.eye):new T.Vector3(q.x,q.y,q.z),goal=spec.target?new T.Vector3(...spec.target):eye;let d=Math.hypot(q.x-eye.x,q.z-eye.z),dt=Math.hypot(q.x-goal.x,q.z-goal.z);candidates.push({...r,score:priority+d*.90+dt*.10});}
 function rings(p,frame='ship',max=2.0,priority=0){if(!p)return;add(p.x,p.z,frame,priority);for(let r of [.16,.32,.52,.78,1.08,1.44,1.90])if(r<=max)for(let i=0;i<12;i++){let a=i*Math.PI/6;add(p.x+r*Math.cos(a),p.z+r*Math.sin(a),frame,priority);}}
 // Current on-foot-height positions preferred over arbitrary scenery look targets.
 if(e&&e.x>-21&&e.x<21&&e.z>-4&&e.z<8&&Math.abs(e.y-base)<4)rings(e,'ship',1.90,0);
 if(t)rings(t,'ship',1.44,1.3);
 const a0=keyAnchor[k]||local;rings(new T.Vector3(...a0),'ship',1.44,2.4);for(let p of shipObj.anchors[layer==='upper'?'candidateUpper':'candidateLower'])add(p[0],p[2],'ship',6);add(local[0],local[2],'ship',7);
 if(whiteEnabled&&(spec.preferWhite||k==='terminal')){let w0=spec.eye?white.worldToLocal(new T.Vector3(...spec.eye)):null,w1=spec.target?white.worldToLocal(new T.Vector3(...spec.target)):null;const bias=spec.preferWhite?-100:0;rings(w0,'white',1.44,bias);rings(w1,'white',1.44,bias+1);for(let z of [.3,1.5,2.8,3.8,4.8])add(0,z,'white',bias+2);}
 candidates.sort((a,b)=>a.score-b.score);let best=candidates[0];if(!best)return{ok:false,code:'no_climbable_support'};a.frame=best.frame;a.foot=best.foot;return{ok:true,position:position(),frame:a.frame,relocated:true};}

 function move(dx,dz){if(!Number.isFinite(dx)||!Number.isFinite(dz))return{ok:false};nav.refreshGeometry();let yaw=ship.rotation.y,c=Math.cos(yaw),s=Math.sin(yaw),before={...a.foot},previousFrame=a.frame,len=Math.hypot(dx,dz),ok=false;if(len>1e-7){ok=nav.move(a.id,(c*dx+s*dz)/len,(-s*dx+c*dz)/len,Math.min(.12,len/nav.speed),a.frame==='white'?'white':null);}if(ok&&a.frame==='white'){
 // Real swept white boat geometry; no inferred body corridor through a closed leaf.
 let w=nav.world(a),ray=new T.Raycaster(),bad=false;for(let y of [.18,.50,.90,1.25,1.65])for(let k=0;k<8;k++){let ang=k*Math.PI/4+yaw;ray.set(new T.Vector3(w.x,w.y+y,w.z),new T.Vector3(Math.cos(ang),0,Math.sin(ang)));ray.near=.006;ray.far=.245;let hit=ray.intersectObject(white,true).find(h=>{for(let p=h.object;p;p=p.parent)if(!p.visible)return false;return true;});if(hit){bad=true;break;}}if(bad){a.frame=previousFrame;a.foot=before;ok=false;}}
 if(ok){last={ok:true};return last;}let q=W.localToWorld(nav.frames.get(previousFrame),W.vec(before.x+dx,before.y,before.z+dz));last={ok:false,blocked:{code:nav.obstructed(q,layer,a.radius,a.height,null,previousFrame==='white'?'white':null)?'mesh_capsule_collision':'unsupported_footprint'}};return last;}
 function worldPose(){const p=nav.world(a),up=new T.Vector3(0,sign,0),pos=new T.Vector3(p.x,p.y,p.z);return{position:pos,eye:pos.clone().addScaledVector(up,a.eye),up};}
 return{spawn,spawnAtWorld,findSpawn,legalLocal,move,worldPose,nav,actor:a,get position(){return position()},get last(){return last},stats:{triangles:0,obstacles:nav.obstacles.length,surfaces:nav.surfaces.length},profile:{radius:.25,height:1.79,step:.085}};}
G.EP07FreeShipNav={create};if(typeof module==='object'&&module.exports)module.exports=G.EP07FreeShipNav;})(typeof window!=='undefined'?window:globalThis);
