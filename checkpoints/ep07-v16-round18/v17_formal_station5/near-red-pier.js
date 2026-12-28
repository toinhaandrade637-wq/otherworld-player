'use strict';
// Asset-build candidate: SAME real sign, relocates only its source footings
// onto a new genuinely connected lower fixed outboard work pier. No duplicate.
// Independent of user scoring, no answer indicators or clock changes.
module.exports=function(T,station,{signX=-3.48,signZ=9.85}={}){
 const m=station.m,root=m.group,V=(...a)=>new T.Vector3(...a),sign=m.stationSign,original={uuid:sign.group.uuid,parent:sign.group.parent.uuid,redGrip:sign.redGrip.uuid,paintEdge:sign.paintEdge.uuid,imprint:sign.imprintPoint.uuid,from:sign.group.position.toArray()};
 sign.group.position.set(signX,-2.45,signZ);
 const g=new T.Group();g.name='five_fixed_outboard_red_work_jetty_connected_to_original_quay';root.add(g);
 const steel=new T.MeshStandardMaterial({color:0x53656a,metalness:.67,roughness:.67}),plate=new T.MeshStandardMaterial({color:0x73847c,metalness:.63,roughness:.79}),concrete=new T.MeshStandardMaterial({color:0x85847b,roughness:.95});
 const y=-2.45,x0=-5.95,x1=-1.39,z0=7.85,z1=21.4,gateZ0=9.15,gateZ1=10.55,deckObstacles=[];
 function box(p,n,size,pos,mat=steel){let q=new T.Mesh(new T.BoxGeometry(...size),mat);q.name=n;q.position.copy(V(...pos));p.add(q);return q;}
 const deck=box(g,'actual_wet_steel_workboat_jetty_floor',[x1-x0,.18,z1-z0],[(x0+x1)/2,y+.09,(z0+z1)/2],plate);
 // A load-bearing twin truss tied to the retained shore quay pier; the
 // structural members stay above the inverted walking plane.
 for(let x of [x0+.18,x1-.18]){
  box(g,'actual_longitudinal_box_girder',[.30,.54,z1-z0],[x,y+.36,(z0+z1)/2]);
  box(g,'actual_continuous_upper_truss_chord',[.22,.28,z1-z0],[x,y+1.43,(z0+z1)/2]);
  for(let z=z0+.25;z<z1-.55;z+=1.50){
   const A=V(x,y+.53,z),B=V(x,y+1.43,Math.min(z+1.5,z1)),D=B.clone().sub(A),brace=box(g,'triangulated_shore_cantilever_web',[.15,.15,D.length()],A.clone().addScaledVector(D,.5).toArray());brace.quaternion.setFromUnitVectors(V(0,0,1),D.normalize());
  }
 }
 for(let z=z0+.3;z<=z1;z+=1.5)box(g,'actual_cross_member',[x1-x0,.32,.18],[(x0+x1)/2,y+.35,z]);
 // Shore end footing is a true connecting bearing, not a floating plate.
 for(let x of [x0+.32,x1-.32]){box(g,'shore_concrete_bearing_block',[.75,.50,.95],[x,y+.45,z1-.3],concrete);box(g,'shore_anchoring_steel_plate',[.66,.10,.80],[x,y+.12,z1-.30]);}
 for(let z=z0+.17;z<z1-.02;z+=.78)box(g,'deck_antiskid_transverse_rib',[x1-x0-.27,.004,.016],[(x0+x1)/2,y-.002,z],steel);
 function rail(x,a,b){for(let h of [.50,1.04])box(g,'actual_jetty_guardrail',[.06,.065,b-a],[x,y-h,(a+b)/2]);for(let z=a;z<=b+.001;z+=Math.min(.9,b-a))box(g,'actual_jetty_guardrail_post',[.072,1.08,.072],[x,y-.54,z]);deckObstacles.push({face:'B',id:'jetty_guardrail_'+x+'_'+a,xMin:x-.04,xMax:x+.04,zMin:a,zMax:b,yMin:y-1.1,yMax:y,active:true});}
 rail(x0+.04,z0,z1);rail(x1-.04,z0,gateZ0);rail(x1-.04,gateZ1,z1);
 for(let z of [z0+.045,z1-.04]){for(let h of [.5,1.04])box(g,'jetty_end_guardrail',[x1-x0-.06,.065,.07],[(x0+x1)/2,y-h,z]);deckObstacles.push({face:'B',id:'jetty_end_'+z,xMin:x0,xMax:x1,zMin:z-.04,zMax:z+.04,yMin:y-1.1,yMax:y,active:true});}
 // Lower main bridge actual left-side movable rail gap and short hinged
 // connector. Keep all other bridge support steel, footsteps and marker.
 const p=m.lower.pieces[2],zAtOpen=20-10.833333333333334,lo=gateZ0-zAtOpen,hi=gateZ1-zAtOpen,cut=require('./cut_box');
 let cuts=[];p.updateWorldMatrix(true,true);
 for(let q of p.children.slice()){if(!q.isMesh)continue;const n=cut(T,q,p,[.86,.06,lo],[1.20,1.16,hi]);if(n)cuts.push([q.name||q.uuid,n]);}
 const hinge=new T.Group();hinge.name='lower_real_red_work_pier_fold_plate';hinge.position.set(1.0,0,(lo+hi)/2);p.add(hinge);
 const panel=box(hinge,'real_red_jetty_footplate',[.45,.055,hi-lo-.045],[.225,-.0275,0],plate);for(let z of [-(hi-lo)/2+.11,(hi-lo)/2-.11])box(hinge,'footplate_under_steel_stiffener',[.43,.13,.07],[.215,-.115,z]);
 const gate=new T.Group();gate.name='red_jetty_gap_real_side_gate';gate.position.set(1.01,.01,hi);p.add(gate);for(let h of [.5,1.04])box(gate,'gap_gate_bar',[.06,.06,hi-lo],[0,h,-(hi-lo)/2]);for(let z of [-.04,-(hi-lo)+.04])box(gate,'gap_gate_post',[.06,1.04,.06],[0,.51,z]);
 let ready=false,prev=0;
 function update(progress,occupied=false){let f=Math.max(0,Math.min(1,progress));if(f<prev&&occupied)return false;prev=f;ready=f>.999;hinge.rotation.z=(1-f)*Math.PI/2;gate.position.z=hi+(hi-lo)*f;gate.position.x=1.01-.16*f;p.updateWorldMatrix(true,true);return true;}
 function bounds(o){o.geometry.computeBoundingBox();return o.geometry.boundingBox.clone().applyMatrix4(new T.Matrix4().multiplyMatrices(root.matrixWorld.clone().invert(),o.matrixWorld));}
 function faces(){const b=bounds(deck),q=bounds(panel);return [{face:'B',id:'actual_near_red_jetty_floor',xMin:b.min.x,xMax:b.max.x,zMin:b.min.z,zMax:b.max.z,y,active:true},{face:'B',id:'actual_near_red_jetty_fold_plate',xMin:q.min.x,xMax:q.max.x,zMin:q.min.z,zMax:q.max.z,y:q.min.y,active:ready}];}
 function obstacles(){let out=deckObstacles.slice();for(let q of gate.children){let b=bounds(q);out.push({face:'B',id:'red_jetty_gap_gate_'+q.uuid,xMin:b.min.x,xMax:b.max.x,zMin:b.min.z,zMax:b.max.z,yMin:b.min.y,yMax:b.max.y,active:true});}
 let fixed=[];sign.group.traverseVisible(o=>{if(o.isMesh)fixed.push(o)});for(let q of fixed){let b=bounds(q);if(b.min.y>y-.15)continue;out.push({face:'B',id:'actual_near_red_sign_'+q.uuid,xMin:b.min.x,xMax:b.max.x,zMin:b.min.z,zMax:b.max.z,yMin:b.min.y,yMax:b.max.y,active:true});}return out;}
 update(0);root.updateMatrixWorld(true,true);
 return {g,deck,panel,gate,hinge,sign,original,cuts,ready:()=>ready,update,faces,obstacles,gateZ:[gateZ0,gateZ1]};
};
