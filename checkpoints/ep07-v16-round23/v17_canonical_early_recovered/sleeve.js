'use strict';
// Fold-out, same darkbox opaque L-shaped service sleeve for first-return
// special only; shroud geometry must be verified, not permanent hull width.
module.exports=function(T,root){
 let G=new T.Group();G.name='same_central_darkbox_fold_out_inspection_sleeve';root.add(G);
 const mat=new T.MeshStandardMaterial({color:0x38484d,metalness:.6,roughness:.72,side:T.DoubleSide}),frame=new T.MeshStandardMaterial({color:0x6b7e84,metalness:.68,roughness:.6,side:T.DoubleSide});
 function box(name,x0,x1,y0,y1,z0,z1,m=mat){let o=new T.Mesh(new T.BoxGeometry(x1-x0,y1-y0,z1-z0),m);o.name=name;o.position.set((x0+x1)/2,(y0+y1)/2,(z0+z1)/2);G.add(o);return o}
 const P={x0:-4.18,x1:-1.18,y0:-1.60,y1:2.48,z0:7.05,z1:8.84};
 // Main viewing/turning shaft. Inboard fascia contains only actual narrow
 // observation opening from the existing window, closed before motion.
 const wx0=-3.55,wx1=-2.40,wy0=1.68,wy1=2.45;
 box('shaft_inboard_lower',P.x0,P.x1,P.y0,wy0,P.z0,P.z0+.045);
 box('shaft_inboard_left',P.x0,wx0,wy0,wy1,P.z0,P.z0+.045);
 box('shaft_inboard_right',wx1,P.x1,wy0,wy1,P.z0,P.z0+.045);
 box('shaft_inboard_top',P.x0,P.x1,wy1,P.y1,P.z0,P.z0+.045);
 box('shaft_outboard_wall',P.x0,P.x1,P.y0,P.y1,P.z1-.045,P.z1);
 box('shaft_left_wall',P.x0,P.x0+.045,P.y0,P.y1,P.z0,P.z1);
 box('shaft_top_cap',P.x0,P.x1,P.y1-.045,P.y1,P.z0,P.z1);
 box('shaft_floor',P.x0,P.x1,P.y0,P.y0+.045,P.z0,P.z1);
 // Right side wall leaves a real contiguous rectangular outlet to horizontal service sleeve.
 box('shaft_right_upper',P.x1-.045,P.x1,.40,P.y1,P.z0,P.z1);
 box('shaft_right_lower_inboard',P.x1-.045,P.x1,P.y0,.40,P.z0,7.47);
 // Mid-waterline passage; below upper walk deck, above lower face actors.
 box('cross_front_left',P.x1,-.91,-1.57,.40,7.47,7.515);box('cross_front_top',-.91,.96,-1.02,.40,7.47,7.515);
 box('cross_sleeve_back',P.x1,.96,-1.57,.40,8.795,8.84);
 box('cross_roof_left',P.x1,-.90,.355,.40,7.47,8.84);
 box('cross_roof_right',.90,.96,.355,.40,7.47,8.84);
 box('cross_roof_inboard',-.90,.90,.355,.40,7.47,7.55);
 box('cross_roof_outboard',-.90,.90,.355,.40,8.75,8.84);
 let upperLeaves=[];for(let sg of [-1,1]){let g=new T.Group();g.name='actual_upper_exit_hatch_hinge_'+sg;g.position.set(sg*.88,.378,8.15);G.add(g);let b=new T.Mesh(new T.BoxGeometry(.878,.015,1.19),frame);b.name='actual_upper_exit_opaque_leaf_'+sg;b.position.x=-sg*.44;g.add(b);let shaft=new T.Mesh(new T.CylinderGeometry(.010,.010,1.176,12),frame);shaft.name='actual_upper_hatch_pivot_shaft_'+sg;shaft.rotation.x=Math.PI/2;g.add(shaft);upperLeaves.push({g,sg});}
 for(let s of [-1,1]){let xa=s<0?-.96:.915,xb=s<0?-.915:.96;box('upper_exit_opaque_side_'+s,xa,xb,.40,.90,7.47,8.84);}
 box('upper_exit_outboard_wall',-.96,.96,.40,.90,8.795,8.84);
 box('upper_exit_inboard_wall',-.96,.96,.40,.68,7.47,7.515);
 for(let z of [7.60,8.69])box('B_pocket_fixed_longitudinal_track',-4.145,-4.130,-1.51,.28,z-.033,z+.033,frame);
 for(let z of [7.66,8.64])box('B_vertical_storage_bearing_cradle',-3.90,-3.78,-1.475,-1.41999995,z-.055,z+.055,frame);
 function upperExit(q){q=Math.max(0,Math.min(1,q));for(let e of upperLeaves)e.g.rotation.z=e.sg*Math.PI/2*q;G.updateWorldMatrix(true,true);return q;}upperExit(0);
 box('cross_sleeve_floor_left',P.x1,-.92,-1.57,-1.525,7.47,8.84);
 box('cross_sleeve_outer_side',.915,.96,-1.57,.40,7.47,8.84);
 // Lower exit shaft open toward actual lock on lower walkway; stops before
 // player-required foot/hand space and never passes through the key duct.
 for(let side of [-1,1]){
  let xa=side<0?-.96:.915,xb=side<0?-.915:.96;
  if(side<0){box('lower_exit_side_upper_left_front',xa,xb,-2.10,-1.02,6.64,7.62);box('lower_exit_side_upper_left_cross_relief',xa,xb,-2.10,-1.17,7.62,8.64);box('lower_exit_side_upper_left_back',xa,xb,-2.10,-1.02,8.64,8.84);}else box('lower_exit_side_upper',xa,xb,-2.10,-1.02,6.64,8.84);
  box('lower_exit_side_inboard',xa,xb,-2.27,-2.10,6.85,7.45);
  box('lower_exit_side_outboard',xa,xb,-2.27,-2.10,8.10,8.84);
  let xo=side<0?-1.28:1.235,xx=side<0?-1.235:1.28;
  box('real_bearing_clearance_doghouse',xo,xx,-2.27,-2.10,6.64,8.10);
  // Return panels close the doghouse around retained real support brackets.
  for(let zz of [6.64,8.055])box('doghouse_side_return',Math.min(xa,xo),Math.max(xb,xx),-2.15,-2.10,zz,zz+.045);
 }
 box('lower_exit_front',-.96,.96,-2.27,-1.02,6.64,6.685);
 box('lower_exit_back',-.96,.96,-2.27,-1.02,8.795,8.84);
 // Actual opaque telescoping shutter. Closed during translation, only initial
 // upper view aperture open. Slides upwards into the physical upper frame.
 let shutter=[],n=8,lh=(wy1-wy0)/n;for(let i=0;i<n;i++)shutter.push(box('actual_darkbox_inspection_shutter_leaf',wx0,wx1,wy0+i*lh,wy0+(i+1)*lh,P.z0+.045,P.z0+.075,frame));
 box('physical_upper_shutter_roll_housing',wx0,wx1,wy1,wy1+.19,P.z0+.02,P.z0+.24,frame);
 function setView(v){v=Math.max(0,Math.min(1,v));for(let i=0;i<n;i++){let q=shutter[i],u=wy0+lh*(i+.5)+(wy1-wy0)*v;if(u<=wy1){q.position.y=u;q.position.z=P.z0+.06;q.rotation.x=0;}else{let d=u-wy1,r=.09+.006*Math.floor(d/(2*Math.PI*.09)),theta=d/.09;q.position.y=wy1+r*Math.sin(theta);q.position.z=P.z0+.15-r*Math.cos(theta);q.rotation.x=theta;}}G.updateWorldMatrix(true,true);}
 let door=shutter[0];
 // Structural closure visible, but full retract/stow actuators remain a candidate.
 setView(0);return {group:G,door,setView,upperExit,upperLeaves};
};
