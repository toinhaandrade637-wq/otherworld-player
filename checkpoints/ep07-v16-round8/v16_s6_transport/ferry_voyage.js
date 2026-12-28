/* Independent concept: real same-bucket service craft sea leg, no formal rule
 * or shore turnout claims. A fixed rail cradle on a powered twin hull physically
 * accompanies the suspended bucket; no ocean track or hidden reparenting.
 */
(function(root,factory){const api=factory();if(typeof module!=='undefined')module.exports=api;else root.EP07S6ServiceVoyage=api})(globalThis,function(){'use strict';
const R=410,DEP=758,ARR=878,START={x:-8.279221719279518,z:13.75},END={x:-9,z:14.5},LENGTH=10.5,BEAM=4.5;
const wrap=x=>Math.atan2(Math.sin(x),Math.cos(x));function stationPose(id){let a=Math.PI/2-(id-1)*Math.PI/3;return {a,x:R*Math.cos(a),z:R*Math.sin(a),yaw:Math.atan2(Math.cos(a),Math.sin(a))}}
function worldAt(id,p){let q=stationPose(id),c=Math.cos(q.yaw),s=Math.sin(q.yaw);return {x:q.x+c*p.x+s*p.z,z:q.z-s*p.x+c*p.z}}
function trajectory(t){
 const PRE=867,TURN=874,preBerth={x:END.x,z:12.8};let a=worldAt(5,START),b=worldAt(6,preBerth),a0=Math.atan2(a.z,a.x),a1=a0+wrap(Math.atan2(b.z,b.x)-a0),yaw0=stationPose(5).yaw,yaw1=stationPose(6).yaw+Math.PI,ease=p=>p*p*(3-2*p),travelYaw=a=>Math.atan2(Math.sin(a),-Math.cos(a));
 if(t>=PRE){let p;if(t<=TURN){let u=ease(Math.max(0,Math.min(1,(t-PRE)/(TURN-PRE))));return{x:b.x,z:b.z,yaw:travelYaw(a1)+wrap(yaw1-travelYaw(a1))*u,u:1};}
 p=worldAt(6,{x:END.x,z:12.8+(END.z-12.8)*ease(Math.max(0,Math.min(1,(t-TURN)/(ARR-TURN))))});return{x:p.x,z:p.z,yaw:yaw1,u:1};}
 let q=Math.max(0,Math.min(PRE-DEP,t-DEP)),duration=PRE-DEP,ramp=9,distance=q<ramp?q*q/(2*ramp):q>duration-ramp?duration-ramp-(duration-q)*(duration-q)/(2*ramp):q-ramp/2,u=distance/(duration-ramp),theta=a0+(a1-a0)*u,rr=Math.hypot(a.x,a.z)*(1-u)+Math.hypot(b.x,b.z)*u,head=travelYaw(theta),yaw=q<12?yaw0+wrap(head-yaw0)*ease(q/12):head;return{x:rr*Math.cos(theta),z:rr*Math.sin(theta),yaw,u};
}
function create(T){const V=(...p)=>new T.Vector3(...p),g=new T.Group();g.name='candidate dual-face inspection maintenance ferry';const hull=new T.MeshStandardMaterial({color:0x47595b,metalness:.55,roughness:.7}),steel=new T.MeshStandardMaterial({color:0x657476,metalness:.6,roughness:.68});function box(parent,p,size,mat=hull){let o=new T.Mesh(new T.BoxGeometry(...size),mat);o.position.set(...p);parent.add(o);return o}
 function beam(parent,a,b,w){let A=V(...a),B=V(...b),d=B.clone().sub(A),o=box(parent,A.clone().lerp(B,.5).toArray(),[w,d.length(),w],steel);o.quaternion.setFromUnitVectors(V(0,1,0),d.normalize());return o}
 // Twin shaped pontoons spanning the actual opaque waterline Y=0. No
 // artificial buoyancy claim; design envelope for collision/route proof.
 for(let x of [-1.45,1.45]){const shape=new T.Shape();shape.moveTo(-.8,-4.7);shape.lineTo(-.8,4.7);shape.quadraticCurveTo(-.45,5.25,0,5.25);shape.quadraticCurveTo(.45,5.25,.8,4.7);shape.lineTo(.8,-4.7);shape.quadraticCurveTo(.45,-5.25,0,-5.25);shape.quadraticCurveTo(-.45,-5.25,-.8,-4.7);let o=new T.Mesh(new T.ExtrudeGeometry(shape,{depth:1.5,bevelEnabled:false,curveSegments:8}),hull);o.rotation.x=Math.PI/2;o.position.set(x,.75,0);g.add(o);o.name='shaped buoyancy pontoon';}
 box(g,[0,.65,0],[4.5,.18,9.4],steel);box(g,[0,-.65,0],[4.5,.18,9.4],steel);
 const lower=new T.Group();lower.position.y=-2.45;lower.rotation.z=Math.PI;g.add(lower);lower.name='inverted real service crane frame';
 // Lower deck and rigid twin braced portal connected to hull.
 for(let x of [-1.65,1.65])for(let z of [-3.5,3.5]){beam(g,[x,-.68,z],[x,-2.45,z],.20);beam(lower,[x,0,z],[x,5.28,z],.22);beam(lower,[x,1.0,z],[x*.55,4.65,z],.12);}
 box(lower,[0,-.10,0],[4.3,.20,9.2],steel);
 for(let z of [-3.5,3.5]){beam(lower,[-1.65,5.28,z],[1.65,5.28,z],.25);beam(lower,[-1.65,4.2,z],[0,5.25,z],.12);beam(lower,[1.65,4.2,z],[0,5.25,z],.12);}
 beam(lower,[0,5.28,-4.8],[0,5.28,4.8],.22);
 const flange=box(lower,[0,5.05-.065,0],[.155,.043,9.6],steel);flange.name='actual ferry inspection running flange';
 box(lower,[0,5.05,0],[.028,.11,9.6],steel).name='actual ferry rail web';box(lower,[0,5.05+.065,0],[.135,.035,9.6],steel).name='actual ferry upper flange';
 for(let z of [-.34,.34])box(lower,[0,5.05+.12,z],[.32,.14,.09],steel).name='service trolley locking seat (candidate)';
 const brows=[];for(let side of [-1,1]){const pivot=new T.Group();pivot.position.set(0,5.05,side*4.8);lower.add(pivot);pivot.name='hinged 1.10m inspection transfer rail';const rail=box(pivot,[0,-.065,side*.5575],[.155,.043,1.085],steel);rail.name='actual bascule running flange';box(pivot,[0,0,side*.5575],[.028,.11,1.085],steel);box(pivot,[0,.065,side*.5575],[.135,.035,1.085],steel);for(let x of [-.25,.25]){beam(lower,[x,4.92,side*4.73],[x,5.38,side*4.73],.07).name='bascule guided vertical lift';box(pivot,[x,0,0],[.11,.08,.12],steel).name='bascule actual sliding shoe';}brows.push({side,pivot,rail});}
 function setBrow(side,p){for(let q of brows){let u=q.side===side?Math.max(0,Math.min(1,p)):0,turn=Math.min(1,u/.7),seat=Math.max(0,(u-.7)/.3);q.pivot.rotation.x=-q.side*(1-turn)*Math.PI/2;q.pivot.position.y=5.05+.23*(1-seat);}g.updateWorldMatrix(true,true);}
 setBrow(0,0);
 const railDatum=new T.Object3D();lower.add(railDatum);railDatum.name='same carrier stow datum';
 function update(t){let p=trajectory(t);g.position.set(p.x,0,p.z);g.rotation.y=p.yaw;g.updateWorldMatrix(true,true);return p}
 return{group:g,lower,railDatum,flange,brows,setBrow,update,envelope:{length:LENGTH,beam:BEAM,y0:-7.78,y1:.75},dimensions:{railY:5.05,stowZ:0},dispose(){g.removeFromParent();g.traverse(o=>o.geometry?.dispose());hull.dispose();steel.dispose();}};
}
return{create,trajectory,stationPose,DEP,ARR,START,END,LENGTH,BEAM};
});
