const assert=require('node:assert/strict'),T=require('./three.min.js');global.window=global;global.THREE=T;require('./ship.js');const W=require('./walk.js');const s=buildShip({THREE:T}),ship=s.group;ship.updateMatrixWorld(true);const nav=new W.NavWorld();W.bindGeometry(nav,{id:'ship',object:ship,provider:s});let n=0;
function go(a,x,z){for(let i=0;i<1600;i++){let p=nav.world(a),dx=x-p.x,dz=z-p.z,L=Math.hypot(dx,dz);if(L<.025)return true;nav.move(a.id,dx/L,dz/L,1/60);}throw Error('actual room function route blocked '+a.id+' '+JSON.stringify(a.foot)+' to '+x+','+z);}
for(let [lay,face,base,sgn] of [['upper','A',1.25,1],['lower','B',-2.45,-1]])for(let i=0;i<6;i++){
 let p=s.anchors[lay==='upper'?'candidateUpper':'candidateLower'][i],room=ship.getObjectByName(lay+'_candidate_'+(i+1)),x=[-10.75,-8.10,-5.45][i%3],side=i<3?-1:1,O=2.25;
 let route=s.anchors[lay==='upper'?'candidatePathUpper':'candidatePathLower'][i];let a=nav.actor(lay+i,'ship',lay,W.vec(...route[3]));for(let t of [route[2],route[1],route[0]])go(a,t[0],t[2]);
 go(a,x+.55,O+side*2.10);let desk=[x+.14,base+sgn*.89,O+side*2.22];nav.anchor('desk'+n,'ship',lay,W.vec(...desk),{radius:.78});assert(nav.inReach(a.id,'desk'+n),'desk hand reach '+a.id);
 go(a,x+.50,O+side*1.21);go(a,x-.47,O+side*1.21);let grip=room.getObjectByName('candidate.storage.grip').getWorldPosition(new T.Vector3());nav.anchor('storage'+n,'ship',lay,W.vec(...grip.toArray()),{radius:.78});assert(nav.inReach(a.id,'storage'+n),'real storage grip reach '+a.id);
 go(a,x+.50,O+side*1.21);go(a,x+.80,O+side*2.14);let phone=[x+1.10,base+sgn*1.30,O+side*2.14];nav.anchor('phone'+n,'ship',lay,W.vec(...phone),{radius:.60});assert(nav.inReach(a.id,'phone'+n),'phone reach '+a.id);go(a,x+.50,O+side*1.21);for(let t of route.slice(1,4))go(a,t[0],t[2]);console.log('PASS actual doorway→desk/storage/phone→corridor',lay,i+1);n++;
}
assert.equal(n,12);
