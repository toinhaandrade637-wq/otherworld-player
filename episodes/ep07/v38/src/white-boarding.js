/* V6.1 physical white-ship side transfer candidate. No private screenplay
 * text, no answer or score injection. Mount only after explicit V6.1 source
 * selection. Reuses existing visible blue + white vessels and native actors.
 */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.EP07WhiteBoarding=api;})(globalThis,function(){'use strict';
 const clamp=x=>Math.min(1,Math.max(0,x)),smooth=x=>{x=clamp(x);return x*x*(3-2*x);};
 function create(T,{blue,white,nav,IslandNav,game,rigFor=null,onBoard=()=>{}}){
  if(!blue?.group||!white?.group||!white.gangway||!nav?.actors||!IslandNav?.create||!game)throw Error('white boarding requires existing real vessels/navigation');
  const b=blue.group,w=white.group,anchors=blue.anchors,base=white.anchors.gangwayBase,gang=white.gangway;
  const gap=2.10,length=2.25,dockZ=anchors.returnGate[2]-base[2]-gap,dockX=anchors.returnGate[0]-base[0];
  const V=(...x)=>new T.Vector3(...x),steel=white.bridgeFinish?.steel||new T.MeshStandardMaterial({color:0x68716e,metalness:.7,roughness:.62});
  const gateRoot=new T.Group();gateRoot.name='white_outboard_transit_safety_gate';gateRoot.position.set(base[0],1.25,3.00);w.add(gateRoot);
  const doors=[];
  for(let s of [-1,1]){
   const g=new T.Group();gateRoot.add(g);g.name='sliding_rail_half_'+s;
   for(let y of [.48,.94]){let o=new T.Mesh(new T.BoxGeometry(1.13,.065,.065),steel);o.position.set(0,y,0);g.add(o);}
   for(let x of [-.52,.52]){let o=new T.Mesh(new T.BoxGeometry(.055,.96,.055),steel);o.position.set(x,.50,0);g.add(o);}
   doors.push({g,s});
  }
  // Replace only the old one-piece stretched plank assembly: it intersects
  // cabin walls when simply rotated. Keep the actual hinge group and ship.
  // Full-scale rigid deck and telescopic side rails, no scaling the floor.
  gang.clear();gang.scale.set(1,1,1);gang.position.set(base[0],base[1],3.30);
  function part(parent,name,p,size,mat=steel){
   let o=new T.Mesh(new T.BoxGeometry(...size),mat);o.name=name;o.position.set(...p);o.castShadow=o.receiveShadow=true;parent.add(o);white.bridgeFinish?.finishPart(o,name);return o;
  }
  let gripGroups=[],railTops=[],rails=[];
  // Main board approaches blue outer deck. The short toe is 24mm plate
  // with its underside on the actual existing blue deck rather than burying
  // a 110mm gang floor in that deck.
  part(gang,'gangway_rigid_steel_non_skid_floor',[0,-.029,.945],[1.62,.118,1.85]);
  part(w,'gangway_fixed_hinge_threshold',[base[0],1.265,3.219],[1.62,.03,.096]);
  // Independent rigid sliding tread bridges the real 53mm hinge gap.
  // It retracts towards the white deck before the main board folds, so
  // the cover does not sweep through the hull or stationary threshold.
  const transferTread=part(w,'gangway_sliding_tread_cover',[base[0],1.309,3.11],[1.60,.018,.160]);
  for(let side of [-1,1]){
    part(w,'sliding_tread_guide_rail',[base[0]+side*.86,1.275,3.206],[.045,.05,.41]);
    part(w,'sliding_tread_guide_lip',[base[0]+side*.845,1.298,3.206],[.055,.018,.41]);
  }
  const hinge=new T.Mesh(new T.CylinderGeometry(.04,.04,1.62,24),steel);hinge.name='gangway_fixed_physical_hinge_barrel';hinge.position.set(base[0],1.25,3.30);hinge.rotation.z=Math.PI/2;hinge.castShadow=hinge.receiveShadow=true;w.add(hinge);
  part(gang,'gangway_real_seat_toe',[0,.015,2.04],[1.52,.030,.35]);
  for(let s of [-1,1]){
   part(gang,'gangway_underdeck_stiffener',[s*.63,-.111,.94],[.12,.07,1.81]);
   // Five actual overlapping hollow tubes per post. Smaller nested square
   // profiles with open ends, never stretching a solid cylinder like rubber.
   for(let z of [.21,.93,1.75]){
    for(let j=0;j<=5;j++){
     let d=.082-j*.0105,wall=.0036,h=.19;
     let col=new T.Group();col.name='rail_nested_hollow_sleeve_'+j;col.position.set(s*.77,.095,z);gang.add(col);
     for(let k of [-1,1]){
      part(col,'nested_tube_wall',[k*(d-wall)/2,0,0],[wall,h,d]);
      part(col,'nested_tube_wall',[0,0,k*(d-wall)/2],[d-2*wall,h,wall]);
     }
     rails.push({col,j});
    }
   }
   let top=part(gang,'rail_real_sliding_top',[s*.77,.145,.97],[.058,.058,1.56]);railTops.push(top);
   let mid=part(gang,'rail_real_sliding_mid',[s*.77,.085,.97],[.041,.041,1.56]);railTops.push(mid);
  }
  // Actual handles on both ends attached to the real board, accessible in
  // deployed pose for original director hand placement, not new game rules.
  const grips=[];
  for(let [name,z] of [['white_end',.14],['blue_end',2.05]]){
   const o=new T.Group();o.name='gangway_actual_'+name+'_handle';gang.add(o);o.position.set(.72,.14,z);
   part(o,'real_grasp_steel_bar',[0,0,0],[.055,.055,name==='white_end'?.12:.18]);
   const extension=name==='blue_end'?-.15:.035;
   part(o,'grip_actual_continuous_support_extension',[.025,0,extension],[.055,.055,name==='blue_end'?.30:.07]);
   grips.push(o);
  }
  let connected=false,mesh=null,meshVersion=0,lastVersion=-1,lastState={},departure=0,gateSig='',blockedAtCutoff=false,stowRelease=null;
  const traversals=new WeakMap();let journeySeq=0;
  function whitePose(x,z){
   b.updateWorldMatrix(true,false);const target=new T.Matrix4().makeTranslation(x+dockX,0,z).premultiply(b.matrixWorld);
   w.parent?.updateWorldMatrix(true,false);if(w.parent)target.premultiply(w.parent.matrixWorld.clone().invert());let p=V(),q=new T.Quaternion(),scale=V();target.decompose(p,q,scale);
   if(w.position.distanceToSquared(p)>1e-16||1-Math.abs(w.quaternion.dot(q))>1e-12||w.scale.distanceToSquared(scale)>1e-16){w.position.copy(p);w.quaternion.copy(q);w.scale.copy(scale);w.updateWorldMatrix(true,true);}
  }
  function poseOf(obj){obj.updateWorldMatrix(true,false);let p=obj.getWorldPosition(V()),q=obj.getWorldQuaternion(new T.Quaternion()),f=V(0,0,1).applyQuaternion(q);return {x:p.x,y:p.y,z:p.z,yaw:Math.atan2(f.x,f.z)};}
  if(!nav.frames.has('white'))nav.frame('white',()=>poseOf(w));
  function setOpen(open,deploy=1,doorProgress=open?1:0,railProgress=deploy){
   const sig=[open,deploy,doorProgress,railProgress].join('|');if(sig===gateSig)return;gateSig=sig;
   blue.animation.setReturnGate(open);white.animation.setBoardingDoor(open);
   for(let sign of [-1,1]){
    let c=b.getObjectByName('return.cabin_gate.leaf_'+sign),r=b.getObjectByName('return.rail_gate.leaf_'+sign);
    if(c)c.position.x=sign*(.66+1.44*doorProgress);if(r)r.position.x=sign*(.70+1.45*doorProgress);
    let q=w.getObjectByName('returnShip.boarding_door_'+sign)?.getObjectByName('boarding_leaf');if(q)q.rotation.y=-sign*Math.PI/2*doorProgress;
   }
   white.animation.setGangwayLength(1);white.animation.setGangwayVisible(true);gang.scale.set(1,1,1);white.anchors.gangwayTip=[base[0],1.25,3.25+length];
   gang.rotation.x=-(1-clamp(deploy))*Math.PI/2;
   const p=clamp(railProgress);transferTread.position.z=3.11+.20*p;
   for(let {col,j} of rails)col.position.y=.095+p*.16*j;
   railTops.forEach((o,i)=>o.position.y=i%2?.145+p*.335:.145+p*.785);
   for(let g of grips)g.position.y=.145+p*.785;
   for(let {g,s} of doors)g.position.x=s*(.57+1.18*doorProgress);
   b.updateWorldMatrix(true,true);w.updateWorldMatrix(true,true);
  }
  function onBridge(actor){
   if(!actor||actor.frame==='white')return false;
   let q=nav.world(actor),p=b.worldToLocal(V(q.x,q.y,q.z));
   return actor.layer==='upper'&&Math.abs(p.x)<1.05&&p.z<anchors.returnGate[2]+.22&&p.z>dockZ+base[2]-.22;
  }
  function tick(elapsed,{solved=false,sourceSelected=false,visualElapsed=elapsed}={}){
   if(!sourceSelected){connected=false;w.visible=false;setOpen(false,0);mesh=null;blockedAtCutoff=false;stowRelease=null;return {connected:false};}
   // White idle offshore during late key resolution. 27:30 onward independent
   // relative approach; align longitudinally before closing lateral gap.
   const t=Number(elapsed),v=Number(visualElapsed);departure=0;
   w.visible=t>=1620||v>=1620;
   let x=-30*(1-smooth((t-1650)/18)),z=dockZ-10*(1-smooth((t-1668)/12));
   let doorsOpen=smooth((t-1680)/1),deploy=smooth((t-1681)/2),railProgress=smooth((t-1683)/1),canConnect=solved&&t>=1684&&t<1800;
   // Rule cutoff is exactly 30:00. Never physically pull a deployed bridge
   // sideways out of the other hull or fold it underneath an occupant.
   // Script's 29:42 success leaves room for 29:56–30:00 stow. A late
   // sandbox success/failed run may require additional *visual* seconds;
   // this never extends the game deadline or permits another receipt.
   const won=game.currentState?.().complete===true;
   if(v<1796){blockedAtCutoff=false;stowRelease=null;}
   if(solved&&(won||v>=1800)){
    let begin=won?Math.max(1796,Math.min(1800,t)):1800;
    if(v>=begin){
     canConnect=false;
     if([...nav.actors.values()].some(onBridge)){
      blockedAtCutoff=true;stowRelease=null;
      x=0;z=dockZ;deploy=railProgress=doorsOpen=1;
      whitePose(x,z);setOpen(false,deploy,doorsOpen,railProgress);
      if(connected){connected=false;meshVersion++;mesh=null;}
      lastState={elapsed:t,visualElapsed:v,connected:false,blocked:true,interlock:'actor_on_bridge_at_departure',x,z,deploy,railProgress,doorsOpen,departure:0};
      return {...lastState};
     }
     if(blockedAtCutoff){stowRelease=v;blockedAtCutoff=false;}
     if(stowRelease!==null)begin=Math.max(begin,stowRelease);
     railProgress=1-smooth((v-begin)/1);
     deploy=1-smooth((v-begin-1)/2);
     doorsOpen=1-smooth((v-begin-3)/1);
     if(v>=Math.max(1800,begin+4)){
      departure=smooth((v-Math.max(1800,begin+4))/12);
      x=28*departure;z=dockZ-10*departure;
     }else{x=0;z=dockZ;departure=0;}
    }
   }else if(v>=1800){
    canConnect=false;departure=smooth((v-1800)/12);x=28*departure;z=dockZ-10*departure;
   }
   if(!solved){deploy=0;railProgress=0;doorsOpen=0;}
   whitePose(x,z);setOpen(canConnect,deploy,doorsOpen,railProgress);
   // The native rig stays on its own actual rigid deck while the white ship
   // exits. Do not leave last-foot world positions hanging over the blue hull.
   if(rigFor)for(const a of nav.actors.values())if(a.frame==='white'){
    let r=rigFor(a);if(!r?.isObject3D)throw Error('same existing native rig missing');let q=nav.world(a),p=V(q.x,q.y,q.z);r.position.copy(r.parent?r.parent.worldToLocal(p):p);r.updateWorldMatrix(true,true);
   }
   if(connected!==canConnect){connected=canConnect;meshVersion++;mesh=null;}
   lastState={elapsed:t,visualElapsed:v,connected,x,z,deploy,railProgress,doorsOpen,departure};
   return {...lastState};
  }
  function actualMesh(actor){
   if(!connected)return null;
   // Actual blue + white triangles, not a hand-authored rectangle walk mesh.
   // Both boats are rigidly side-locked; snapshot remains valid until dock changes.
   // All six native actors range 1.62–1.83m. Use one conservative tallest-body collision mesh, avoiding six expensive duplicate triangle grids.
   const h=Math.max(1.83,actor.height??1.75);let profile=String(actor.radius??.25)+'|'+String(h);
   if(!mesh||lastVersion!==meshVersion||mesh.profile!==profile){
    mesh={profile,solver:IslandNav.create(T,b,{extraGroups:[w],bounds:[-15,8,dockZ-2.5,anchors.returnGate[2]+9],radius:actor.radius??.25,height:h,step:nav.stepHeight??.085})};lastVersion=meshVersion;
   }return mesh.solver;
  }
  const hits=[];const whiteDeck=w.getObjectByName('returnShip.deck.walk');if(whiteDeck)hits.push(whiteDeck);
  w.traverse(o=>{if(o.isMesh&&['actual aft stair tread','real aft swim platform'].includes(o.name))hits.push(o);});
  function actualWhiteSupport(actualWorld){
   const a=actualWorld.clone().add(V(0,.16,0)),ray=new T.Raycaster(a,V(0,-1,0),0,.31);
   return ray.intersectObjects(hits,false).some(h=>Math.abs(h.point.y-actualWorld.y)<.085);
  }
  const loadBearingParts=['gangway_rigid_steel_non_skid_floor','gangway_real_seat_toe','gangway_sliding_tread_cover','gangway_fixed_hinge_threshold'];
  const bridgeDecks=loadBearingParts.map(name=>w.getObjectByName(name)).filter(Boolean);
  function supportWitness(actualWorld,frame){
   if(frame==='white')return actualWhiteSupport(actualWorld)?{supportKind:'white_deck',supportUUID:whiteDeck.uuid}:null;
   if(frame!=='gangway')return{supportKind:'blue_deck'};
   const ray=new T.Raycaster(actualWorld.clone().add(V(0,.16,0)),V(0,-1,0),0,.31);
   const h=ray.intersectObjects(bridgeDecks,false).find(h=>Math.abs(h.point.y-actualWorld.y)<.085);
   return h?{supportKind:'boarding_bridge',supportUUID:gang.uuid,actualSurfaceUUID:h.object.uuid}:actualWhiteSupport(actualWorld)?{supportKind:'white_deck',supportUUID:whiteDeck.uuid}:null;
  }
  function legalWhite(actualWorld,actor){
   const p=w.worldToLocal(actualWorld.clone());if(p.z>base[2]-.19||p.z<-.95||Math.abs(p.x-base[0])>.56)return false;
   return actualWhiteSupport(actualWorld);
  }
  function poseActor(actor,point,frame,oldFrame){
   // Preserve same native actor object; no replacement/spawn. Transform true
   // foot into the actual rigid new frame. Parent rig motion is caller-owned.
   const to=frame==='white'?w:b,p=to.worldToLocal(point.clone());
   actor.frame=frame;actor.foot={x:p.x,y:p.y,z:p.z};
   if(oldFrame!==frame){actor.yaw+=(poseOf(oldFrame==='white'?w:b).yaw-poseOf(to).yaw);}
   if(rigFor){const r=rigFor(actor);if(!r?.isObject3D)throw Error('existing native rig required');const parent=r.parent;r.position.copy(parent?parent.worldToLocal(point.clone()):point);r.updateWorldMatrix(true,true);}
  }
  function move(id,dx,dz,dt){
   let a=nav.actors.get(id);if(!a||!a.original||!id.startsWith('orig:')||a.layer!=='upper'||!['ship','blue','gangway','white'].includes(a.frame)||!connected||game.currentState?.().complete||game.currentState?.().failed||(game.currentState?.().elapsed??lastState.elapsed)>=1800)return {ok:false,reason:'not_connected_or_original'};
   let s=actualMesh(a);if(!s)return {ok:false,reason:'mesh_unavailable'};
   let amount=Math.hypot(dx,dz),speed=nav.speed??1.65;if(!(dt>0&&dt<=.25&&amount>0))return {ok:false,reason:'bad_input'};
   let delta=Math.min(1,1/amount)*speed*dt,stepCount=Math.ceil(amount*delta/.028),total=0,boarded=false;
   for(let i=0;i<stepCount;i++){
     let boardAnswer=null,oldFrame=a.frame,wp=nav.world(a),old=V(wp.x,wp.y,wp.z),target=old.clone().add(V(dx*delta/stepCount,0,dz*delta/stepCount)),p=b.worldToLocal(target.clone()),r=s.legal(p.x,p.y,p.z);
     if(!r.ok)return{ok:false,reason:r.code,moved:total,blocked:r};
     let q=b.localToWorld(V(...r.position));
     for(const o of nav.actors.values()){if(o===a||o.layer!==a.layer)continue;let ov=nav.world(o);if(Math.hypot(ov.x-q.x,ov.z-q.z)<(a.radius??.25)+(o.radius??.25)-.005&&Math.abs(ov.y-q.y)<.20)return{ok:false,reason:'actor_capsule',moved:total};}
     const aboard=legalWhite(q,a),local=w.worldToLocal(q.clone()),prev=w.worldToLocal(old.clone()),crossing=base[2]-.19;
     const beforeLocal=b.worldToLocal(old.clone()),afterLocal=b.worldToLocal(q.clone()),gateZ=anchors.returnGate[2],gateX=anchors.returnGate[0];
     let path=traversals.get(a);
     // Untouched external/spawned or replaced actors cannot start a boarding
     // ledger from the bridge. It begins only on the real blue deck, from
     // the same actor object with a verified starting foot/capsule.
     if(oldFrame==='ship'||oldFrame==='blue'){
      if(beforeLocal.z>=gateZ+EPS&&s.legal(beforeLocal.x,beforeLocal.y,beforeLocal.z,true).ok){
       path={id:a.id,actor:a,rigUUID:rigFor?.(a)?.uuid||null,stage:'blue',journeySerial:'white-physical-'+(++journeySeq),distance:0,samples:0,points:[],actualSamples:[],last:old.toArray(),started:true};
       traversals.set(a,path);
      }
     }
     if(path&&path.stage!=='white'&&Math.hypot(...path.last.map((x,n)=>x-old.toArray()[n]))>.002){traversals.delete(a);path=null;}
     if(path&&path.stage==='blue'&&afterLocal.z<gateZ-EPS&&beforeLocal.z>=gateZ-EPS&&Math.abs(afterLocal.x-gateX)<.56){path.stage='gangway';path.crossBlue=old.toArray();}

     // A previously counted player may physically step back. Keep
     // their true frame, and never award a second receipt for returning.
     // Before the sixth receipt, all five prior receipts must ALSO correspond
     // to current original bodies supported on the actual white vessel.
     const reverse=oldFrame==='white'&&prev.z<=crossing+EPS&&local.z>crossing+EPS&&local.z>prev.z&&Math.abs(local.x-base[0])<.56;
     let next=oldFrame==='white'&&!reverse?'white':aboard?'white':(b.worldToLocal(q.clone()).z<anchors.returnGate[2]?'gangway':'ship');
     // Counting plane lies 19cm inside actual white rail opening. It must
     // follow real old/new foot vectors, actual deck support and dock state.
     if(oldFrame!=='white'&&next==='white'){
       if(!(prev.z>crossing-EPS&&local.z<=crossing+EPS&&local.z<prev.z&&Math.abs(local.x-base[0])<.56))return{ok:false,reason:'white_deck_boundary_not_crossed',moved:total};
       if(!path||path.stage!=='gangway'||path.samples<30||path.distance<gap-.20||!path.crossBlue||path.actualSamples.some(x=>!x.supported)||path.actualSamples.filter(x=>x.supportKind==='boarding_bridge').length<30)return{ok:false,reason:'blue_to_white_continuous_path_unproven',moved:total};
       const anchor=w.localToWorld(V(base[0],1.25,crossing)),normal=V(0,0,-1).transformDirection(w.matrixWorld);
       const receipts=game.currentState?.().boarded??[],key=a.id.slice(5),returning=receipts.includes(key);
       if(!returning){
        if(receipts.length===5){
         const missing=receipts.filter(k=>{const old=nav.actors.get('orig:'+k);if(!old?.original||old.frame!=='white')return true;let p=nav.world(old);return !actualWhiteSupport(V(p.x,p.y,p.z));});
         if(missing.length)return {ok:false,reason:'prior_boarder_not_currently_white',missing,moved:total};
        }
        let answer=game.board({id:a.id,previousPosition:old.toArray(),position:q.toArray(),boardingAnchor:anchor.toArray(),crossingNormal:normal.toArray(),whiteConnected:connected,boardingSupported:aboard,destinationFrame:'white',side:'original',present:true});
        if(!answer?.ok)return{ok:false,reason:answer?.code??'rule_rejected',moved:total};
        boarded=true;boardAnswer=answer;
       }
     }
     // Gangway is rigidly locked to blue while connected, give independent
     // frame identifier while preserving the exact same transform.
     if(next==='gangway'&&!nav.frames.has('gangway'))nav.frame('gangway',()=>poseOf(b));
     poseActor(a,q,next,oldFrame);total+=old.distanceTo(q);
     if(path&&path.stage!=='white'){path.samples++;path.distance+=old.distanceTo(q);path.last=q.toArray();path.points.push(path.last);
       const support=supportWitness(q,next);path.actualSamples.push({position:q.toArray(),frame:next==='ship'?'blue':next,face:'upper',collisionFree:true,supported:!!support,...(support||{})});
       if(next==='white'&&oldFrame!=='white'){path.stage='white';path.crossWhite={previousPosition:old.toArray(),position:q.toArray(),boardingAnchor:w.localToWorld(V(base[0],1.25,crossing)).toArray(),crossingNormal:V(0,0,-1).transformDirection(w.matrixWorld).toArray()};}
       }if(reverse){traversals.delete(a);path=null;}
     if(boardAnswer)onBoard(a,boardAnswer,boardingWitness(a));
     if(game.currentState?.().complete)break;
   }
   return{ok:true,moved:total,boarded,frame:a.frame};
  }
  function validateActor(actor){
   if(!connected||!actor||!actor.original||!actor.id.startsWith('orig:')||actor.layer!=='upper'||!['ship','blue','gangway','white'].includes(actor.frame))return{ok:false,reason:'missing_physical_upper_body'};
   const q=nav.world(actor),actual=V(q.x,q.y,q.z),p=b.worldToLocal(actual.clone()),solver=actualMesh(actor);if(!solver)return{ok:false,reason:'no_actual_mesh'};
   const r=solver.legal(p.x,p.y,p.z,true);if(!r.ok||Math.abs(r.position[1]-p.y)>.085)return{ok:false,reason:r.code||'foot_height_mismatch'};
   if(actor.frame==='white'&&!actualWhiteSupport(actual))return{ok:false,reason:'no_actual_white_deck'};
   return{ok:true,frame:actor.frame};
  }
  const EPS=1e-6;
  function boardingWitness(actor){
   const p=traversals.get(actor),v=validateActor(actor);if(!p||p.actor!==actor||p.id!==actor.id||p.stage!=='white'||!p.crossWhite||!v.ok||actor.frame!=='white')return null;
   if(p.rigUUID&&rigFor?.(actor)?.uuid!==p.rigUUID)return null;
   return {id:actor.id,rigUUID:p.rigUUID,journeySerial:p.journeySerial,bridgeUUID:gang.uuid,actualSamples:p.actualSamples.map(x=>({...x,position:x.position.slice()})),actualPath:[...p.points].map(x=>x.slice()),distance:p.distance,samples:p.samples,from:'blue',via:'gangway',to:'white',crossBlue:p.crossBlue.slice(),crossWhite:{...p.crossWhite},position:(()=>{const w=nav.world(actor);return[w.x,w.y,w.z]})(),whiteConnected:connected,boardingSupported:true};
  }
  return{tick,move,validateActor,boardingWitness,grips,deck:()=>w.getObjectByName('returnShip.deck.walk'),get connected(){return connected;},inspect(){return{...lastState,meshVersion,gate:anchors.returnGate.slice(),dockX,dockZ,gap,length,scoreOwnedByGame:true}}};
 }
 return{create};
});
