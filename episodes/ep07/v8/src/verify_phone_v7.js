const T=require('./three.min.js'),assert=require('assert');global.window=global;global.THREE=T;require('./ship.js');const W=require('./walk.js');
let s=buildShip({THREE:T}),root=s.group;root.updateMatrixWorld(true);let nav=new W.NavWorld();W.bindGeometry(nav,{id:'ship',object:root,provider:s});
function go(a,x,z){for(let i=0;i<1800;i++){let p=nav.world(a),dx=x-p.x,dz=z-p.z,d=Math.hypot(dx,dz);if(d<.025)return true;nav.move(a.id,dx/d,dz/d,1/60);}throw Error('route blocked '+a.id+' '+JSON.stringify(a.foot)+' goal '+x+','+z);}
let n=0,assets=[];for(let [lay,base,sgn] of [['upper',1.25,1],['lower',-2.45,-1]])for(let i=0;i<6;i++){
 let r=root.getObjectByName(lay+'_candidate_'+(i+1)),p=r.getObjectByName('candidate.public_voice_terminal'),x=[-10.75,-8.10,-5.45][i%3],side=i<3?-1:1,O=2.25;assert(p);
 const route=s.anchors[lay==='upper'?'candidatePathUpper':'candidatePathLower'][i],a=nav.actor(lay+i,'ship',lay,W.vec(...route[3]));for(let t of [route[2],route[1],route[0]])go(a,t[0],t[2]);
 // Check table and cabinet paths first on the unchanged actual V6 room arrangement.
 go(a,x+.55,O+side*2.10);nav.anchor('desk'+n,'ship',lay,W.vec(x+.14,base+sgn*.89,O+side*2.22),{radius:.78});assert(nav.inReach(a.id,'desk'+n),'desk hand reach '+a.id);
 go(a,x+.50,O+side*1.21);go(a,x-.47,O+side*1.21);let cab=r.getObjectByName('candidate.storage.grip').getWorldPosition(new T.Vector3());nav.anchor('cabinet'+n,'ship',lay,W.vec(...cab.toArray()),{radius:.78});assert(nav.inReach(a.id,'cabinet'+n),'cabinet grip reach '+a.id);
 go(a,x+.50,O+side*1.21);let stand=p.getObjectByName('phone.operator_stand').getWorldPosition(new T.Vector3());go(a,stand.x,stand.z);
 for(let nm of ['phone.handset_grip','phone.dial_touch']){let q=p.getObjectByName(nm).getWorldPosition(new T.Vector3());nav.anchor(nm+n,'ship',lay,W.vec(...q.toArray()),{radius:.72});assert(nav.inReach(a.id,nm+n),nm+' reach '+a.id+' actor '+JSON.stringify(a.foot)+' anchor '+q.toArray());}
 const box=new T.Box3().setFromObject(p.getObjectByName('phone.cast_housing'));const handset=new T.Box3().setFromObject(p.getObjectByName('phone.handset'));assert(Math.abs(handset.max.y-handset.min.y-.255)<.025,'actual handset height');
 // Rear contact is a real solid wall: cast from outside back face toward transverse wall.
 let rear=p.getObjectByName('phone.wall_back').getWorldPosition(new T.Vector3()),normal=new T.Vector3(0,0,-1).transformDirection(p.matrixWorld),ray=new T.Raycaster(rear.clone().addScaledVector(normal,-.025),normal,.001,.14);let hits=ray.intersectObject(root,true).filter(h=>!h.object.name.startsWith('phone.'));
 let wall=hits.find(h=>h.object.parent===r||h.object.parent?.name===r.name);assert(wall&&wall.distance<.065,'phone not against actual wall '+a.id);
 go(a,x+.50,O+side*1.21);for(let t of route.slice(1,4))go(a,t[0],t[2]);
 assets.push({lay,i,stand:stand.toArray(),grip:p.getObjectByName('phone.handset_grip').getWorldPosition(new T.Vector3()).toArray(),housing:box.getSize(new T.Vector3()).toArray(),handset:handset.getSize(new T.Vector3()).toArray(),wallContact:wall.distance});n++;console.log('PASS doorway→desk→cabinet→actual handset/dial→corridor',lay,i+1);
}
assert.equal(n,12);console.log(JSON.stringify({n,assets},null,2));
