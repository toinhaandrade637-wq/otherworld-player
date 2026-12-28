'use strict';
// A dedicated working-jetty return gangway, not another key interface.
// Original hull rail is actually cut only across the gate. Kept rail segments
// retain geometry and collision. Occupied plate forbids stow.
module.exports=function(T,{shipObj,station,pier}){
 const ship=shipObj.group,root=station.m.group,V=(...a)=>new T.Vector3(...a),cut=require('./cut_box'),steel=new T.MeshStandardMaterial({color:0x576b70,metalness:.67,roughness:.72}),deckM=new T.MeshStandardMaterial({color:0x83918a,metalness:.48,roughness:.78});
 const cx=-5.03,w=1.20,x0=cx-w/2,x1=cx+w/2,y=-2.45,z0=6.95,z1=7.96,cuts=[];
 ship.updateWorldMatrix(true,true);const outer=ship.getObjectByName('lower.outer_rail');if(!outer)throw Error('actual lower outer rail absent');
 for(let o of outer.children.slice()){if(!o.isMesh)continue;let n=cut(T,o,ship,[x0-.03,-3.62,6.10],[x1+.03,-2.43,6.80]);if(n)cuts.push({role:'real_ship_outer_rail',uuid:o.uuid,n});}
 // Existing original-pier end guard actually cut in the same gate width.
 root.updateWorldMatrix(true,true);for(let o of pier.g.children.slice()){if(!o.isMesh||!o.name.includes('jetty_end_guardrail'))continue;let n=cut(T,o,root,[x0-.03,-3.62,7.75],[x1+.03,-2.43,8.05]);if(n)cuts.push({role:'real_jetty_end_guard',uuid:o.uuid,n});}
 if(!cuts.some(r=>r.role==='real_ship_outer_rail')||!cuts.some(r=>r.role==='real_jetty_end_guard'))throw Error('actual rail gap not created');
 // Actual flush seat pockets; no two solid overlapping floor meshes at
 // either end. Small seam tolerance 20mm and bearing underneath.
 let lowerDeck=ship.getObjectByName('deck.lower.walk');if(!lowerDeck)throw Error('source lower deck absent');let dc=cut(T,lowerDeck,ship,[x0-.018,-2.46,6.20],[x1+.018,-2.27,6.48]);if(dc)cuts.push({role:'real_ship_end_seat_pocket',uuid:lowerDeck.uuid,n:dc});
 let pc=cut(T,pier.deck,root,[x0-.018,-2.46,7.83],[x1+.018,-2.26,z1+.018]);if(pc)cuts.push({role:'real_pier_end_seat_pocket',uuid:pier.deck.uuid,n:pc});
 function box(g,name,sz,pos,mat=steel){let q=new T.Mesh(new T.BoxGeometry(...sz),mat);q.name=name;q.position.copy(V(...pos));g.add(q);return q;}
 const g=new T.Group();g.name='lower_true_service_pier_gangway_actual_hull_side';g.position.set(cx,y,z0);ship.add(g);
 const fixed=new T.Group();fixed.name="actual_fixed_cantilever_service_landing";ship.add(fixed);fixed.position.set(cx,y,6.20);box(fixed,"fixed_load_deck",[w,.12,z0-6.20],[0,.06,(z0-6.20)/2],deckM);for(let sx of [-1,1]){box(fixed,"fixed_guardrail",[.065,.065,z0-6.20],[sx*.575,-1.05,(z0-6.20)/2]);for(let z of [.05,.45])box(fixed,"fixed_guard_post",[.065,1.08,.065],[sx*.575,-.54,z]);box(fixed,"fixed_load_bearing",[.11,.24,z0-6.20],[sx*.45,.18,(z0-6.20)/2]);}const plateRoot=new T.Group();plateRoot.name='actual_service_gangway_hinge';g.add(plateRoot);
 const plate=box(plateRoot,'actual_service_gangway_load_deck',[w,.12,z1-z0],[0,.06,(z1-z0)/2],deckM);box(plateRoot,'actual_flexible_seam_cover',[w,.004,.06],[0,-.002,z1-z0+.026],steel);
 const rails=[];for(let sx of [-1,1]){box(plateRoot,'load_box_girder',[.095,.22,z1-z0],[sx*.47,.17,(z1-z0)/2]);let r=new T.Group();r.name='folded_actual_gangway_handrail_'+sx;r.position.set(sx*.575,0,0);plateRoot.add(r);for(let h of [.53,1.05])box(r,'gangway_integral_guard',[.055,.055,z1-z0-.09],[0,-h,(z1-z0)/2]);for(let z of [.09,(z1-z0)/2,z1-z0-.10])box(r,'gangway_guard_post',[.065,1.08,.065],[0,-.54,z]);rails.push({r,sx});}
 for(let z=.14;z<z1-z0;z+=.18)box(plateRoot,'real_antiskid_rib',[w-.12,.003,.016],[0,-.001,z],steel);
 box(g,'actual_hull_bracket',[w+.15,.25,.24],[0,.24,0]);for(let sx of [-1,1]){let a=box(g,'actual_longitudinal_hinge_pin',[.11,.11,.32],[sx*.57,.02,.02]);a.rotation.y=Math.PI/2;}
 const landing=new T.Group();landing.name='real_jetty_service_gangway_landing_support';root.add(landing);landing.position.set(cx,y,7.91);box(landing,'landing_steel_bearing',[w+.14,.16,.25],[0,.20,0]);for(let sx of [-1,1])box(landing,'bearing_bracket',[.16,.34,.31],[sx*.49,.25,0]);
 function gate(parent,name){let g=new T.Group();g.name=name;parent.add(g);for(let h of [.5,1.04])box(g,'actual_safety_gate_beam',[w,.065,.055],[w/2,-h,0]);for(let u of [.02,w-.02])box(g,'gate_post',[.065,1.03,.065],[u,-.51,0]);return g;}
 const boatGate=gate(g,'service_gangway_hull_gate'),pierGate=gate(landing,'service_gangway_jetty_gate');
 boatGate.position.set(-w/2,0,.035);pierGate.position.set(-w/2,0,0);
 let ready=false,p=0;
 function update(q,occupied=false){q=Math.max(0,Math.min(1,q));if(q<p&&occupied)return false;p=q;ready=p>.999;let plateOpen=Math.min(1,p/.70),railOpen=Math.max(0,Math.min(1,(p-.70)/.30));plateRoot.rotation.x=(1-plateOpen)*Math.PI/2;for(let {r,sx} of rails){r.rotation.z=-sx*(1-railOpen)*Math.PI/2;r.position.y=(1-railOpen)*(sx>0?.065:.005);}boatGate.rotation.y=-railOpen*Math.PI/2;pierGate.rotation.y=railOpen*Math.PI/2;ship.updateWorldMatrix(true,true);root.updateWorldMatrix(true,true);return true;}
 const oldShip=shipObj.getWalkSurfaces.bind(shipObj),oldObs=shipObj.getWalkObstacles.bind(shipObj),oldPierObs=pier.obstacles.bind(pier),oldPierFaces=pier.faces.bind(pier);
 const cutObs=(d,c,gate)=>{if(d.face!=='B'||!(d.xMax>x0&&d.xMin<x1)||!c(d))return[d];let out=[];if(d.xMin<x0)out.push({...d,id:d.id+'_service_retained_left',xMax:x0});if(d.xMax>x1)out.push({...d,id:d.id+'_service_retained_right',xMin:x1});return out;};
 // Gate collision is real physical state; only explicit rail opening.
 function cutSurface(d,lo,hi){if(d.face!=='B'||d.xMax<=x0-.018||d.xMin>=x1+.018||d.zMax<=lo||d.zMin>=hi)return[d];let xA=Math.max(d.xMin,x0-.018),xB=Math.min(d.xMax,x1+.018),zA=Math.max(d.zMin,lo),zB=Math.min(d.zMax,hi),out=[];for(let [xMin,xMax,zMin,zMax,n] of [[d.xMin,xA,d.zMin,d.zMax,'L'],[xB,d.xMax,d.zMin,d.zMax,'R'],[xA,xB,d.zMin,zA,'A'],[xA,xB,zB,d.zMax,'B']])if(xMax>xMin+.0001&&zMax>zMin+.0001)out.push({...d,id:d.id+'_seat_'+n,xMin,xMax,zMin,zMax});return out;}
 pier.faces=()=>oldPierFaces().flatMap(d=>String(d.id).includes('near_red_jetty_floor')?cutSurface(d,7.83,z1+.018):[d]);
 shipObj.getWalkSurfaces=()=>[...oldShip().flatMap(d=>cutSurface(d,6.20,6.48)),{face:"B",id:"actual_fixed_service_landing",xMin:x0,xMax:x1,zMin:6.20,zMax:z0,y,active:true},{face:'B',id:'actual_lower_service_gangway',xMin:x0,xMax:x1,zMin:z0,zMax:z1+.056,y,active:ready}];
 shipObj.getWalkObstacles=()=>[...oldObs().flatMap(d=>cutObs(d,d=>String(d.id).includes('lower.outer_rail')&&d.zMin<6.65&&d.zMax>6.05)),{face:'B',id:'closed_real_service_ship_gate',xMin:x0,xMax:x1,zMin:z0+.005,zMax:z0+.08,yMin:y-1.10,yMax:y,active:!ready}];
 pier.obstacles=()=>[...oldPierObs().flatMap(d=>cutObs(d,d=>String(d.id).startsWith('jetty_end_')&&d.zMin<8.0&&d.zMax>7.7)),{face:'B',id:'closed_real_service_pier_gate',xMin:x0,xMax:x1,zMin:7.83,zMax:7.97,yMin:y-1.10,yMax:y,active:!ready}];
 update(0);return {g,landing,fixed,plate,cuts,update,ready:()=>ready,bounds:{x0,x1,z0,z1,y},statement:'actual independent source rail cut, physical plate and real receiving bearing; load and dynamic full collision still candidate'};
};
