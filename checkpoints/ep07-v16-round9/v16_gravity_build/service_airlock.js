'use strict';
// Isolated waterline service gate, no player interaction. Geometry-only.
module.exports=function(T,s){
 const V=(...a)=>new T.Vector3(...a),G=new T.Group();G.name='candidate_ship_service_double_pressure_lock';s.group.add(G);
 const metal=new T.MeshStandardMaterial({color:0x546a70,metalness:.65,roughness:.66,side:T.DoubleSide}),seal=new T.MeshStandardMaterial({color:0x232c31,roughness:.82,metalness:.12,side:T.DoubleSide}),frame=new T.MeshStandardMaterial({color:0x72838a,metalness:.7,roughness:.54,side:T.DoubleSide});
 const hole=s.serviceHole,zDoor=5.75;
 function box(p,n,size,xyz,m=metal){let o=new T.Mesh(new T.BoxGeometry(...size),m);o.name=n;o.position.copy(V(...xyz));p.add(o);return o}
 // Watertight reveal mates measured curved shell edge with flat interior opening.
 for(let side of ['left','right','top','bottom']){let p=[],idx=[];for(let i=0;i<=48;i++){let t=i/48,x=side==='left'?hole.x0:side==='right'?hole.x1:hole.x0+(hole.x1-hole.x0)*t,y=side==='top'?hole.y1:side==='bottom'?hole.y0:hole.y0+(hole.y1-hole.y0)*t,a=s.hullSkin(x,y,1);p.push(x,y,zDoor,...a.toArray());if(i){let k=(i-1)*2;idx.push(k,k+1,k+2,k+1,k+3,k+2);}}let ge=new T.BufferGeometry();ge.setAttribute('position',new T.Float32BufferAttribute(p,3));ge.setIndex(idx);ge.computeVertexNormals();let o=new T.Mesh(ge,frame);o.name='actual_curved_hull_reveal_'+side;G.add(o);}
 function buildDoor(name,width,centerX,centerZ,yaw,low=hole.y0,high=hole.y1,count=4){
  let p=new T.Group();p.name=name;p.position.set(centerX,0,centerZ);p.rotation.y=yaw;G.add(p);
  let pieces=[],h=(high-low+.08)/count;
  for(let i=0;i<count;i++){let g=new T.Group();g.name='nested_watertight_gate_leaf_'+i;p.add(g);box(g,'sealed_steel_gate_face',[width+.04,h+.02,.045],[0,0,0],metal);for(let sg of [-1,1])box(g,'continuous_compression_gasket',[width+.06,.024,.018],[0,sg*(h+.008)/2,-.028],seal);pieces.push(g);}
  for(let sg of [-1,1])box(p,'water_gate_vertical_channel',[.05,1.20-low,.28],[sg*(width/2+.055),(1.20+low)/2,.04],frame);
  box(p,'sealed_overhead_gate_pocket',[width+.20,.65,.31],[0,.873,.10],frame);
  function set(v){v=Math.max(0,Math.min(1,v));for(let i=0;i<count;i++){let g=pieces[i],y=low+h*(i+.5),z=i*.055;g.position.set(0,y+(.86-y)*v,z);}p.updateMatrixWorld(true,true);return v;}
  set(0);return {p,pieces,set};
 }
 const outer=buildDoor('outer_hull_pressure_gate',hole.x1-hole.x0,(hole.x0+hole.x1)/2,zDoor,0);
 const inner=buildDoor('inner_longitudinal_bulkhead_pressure_gate',3.58,.40,3.50,Math.PI/2,-2.45,hole.y1,5);
 // Bulkhead aperture side strips and full perimeter do not expose people.
 // Two bays use separate chamber: rear dry store from x<=.6, outer store/loading
 // before x=.6. Human lane occupies z<=1.65; solid bulkhead at z1.69.
 for(let [x0,x1] of [[.4,6.75],[-5.15,.40]])box(G,'watertight_portside_service_bulkhead',[x1-x0,3.70,.04],[(x0+x1)/2,-.60,1.70],metal);
 box(G,'forward_end_service_bulkhead',[.05,3.7,4.05],[6.75,-.60,3.725],metal);
 // Inner separating wall at x=.60, around actual 3.58m gate gap.
 for(let [z0,z1] of [[1.70,1.71],[5.29,5.75]])box(G,'inner_pressure_partition_side',[.06,3.7,z1-z0],[.40,-.60,(z0+z1)/2],metal);
 for(let [y0,y1] of [[hole.y1,1.25]])box(G,'inner_pressure_partition_lintel',[.06,y1-y0,3.58],[.40,(y0+y1)/2,3.5],metal);
 // Visible fluid isolation control / pressure equilibration hardware, not gameplay.
 let pump=new T.Group();pump.name='service_equalization_valve_and_pipe';G.add(pump);pump.position.set(6.38,.80,5.15);box(pump,'sealed_equalization_pump',[.32,.22,.38],[0,0,0],frame);let pipe=new T.Mesh(new T.CylinderGeometry(.045,.045,.45,16),metal);pipe.position.set(0,-.2,0);pump.add(pipe);
 let state={outer:0,inner:0,wet:false};
 function command(which,value,ctx){if(!ctx?.serviceAuthority||ctx?.passengersInCell||ctx?.docked||ctx?.occupiedBridge)return false;if(value>0&&(which==='outer'?state.inner>0:state.outer>0))return false;if(which==='inner'&&value>0&&state.wet)return false;if(which==='outer'&&value>0&&!ctx.equalizedOutside)return false;const g=which==='outer'?outer:inner;state[which]=g.set(value);if(which==='outer'&&value>0)state.wet=true;return true;}
 function drained(ctx){if(!ctx?.serviceAuthority||state.outer>0||state.inner>0||!ctx.actualDrainComplete)return false;state.wet=false;return true;}
 return {group:G,outer,inner,state,command,drained};
}
