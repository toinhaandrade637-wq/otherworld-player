/* Uses the existing public native cast through its original API; real
 * geometry/hand matrices in Node, no copied character-library contents.
 * Reproduces the stage actor loop for the director shoe pickup only.
 */
const T=require('../src/three.min.js');global.THREE=T;global.window=global;
require('../../../ep07/v38/src/characters.js');
const D=require('../src/story.js'),R=require('../src/actor-realism.js'),E=require('../src/director-evidence.js');global.EP01ActorRealism=R;global.EP01DirectorEvidence=E;
const group=new T.Group(),id='aye',cast=global.EP07Characters.create(T),a=cast.make(id,group);a.scale.setScalar(.030/cast.profile(id).height);
const V=(...p)=>new T.Vector3(...p);
function at(t){
 const q=D.sample(t),p=q.players[id],target=p.target?V(...p.target):null;let yaw=p.yaw;if(target&&!p.faceLocked){const d=target.clone().sub(V(p.p[0],p.y,p.p[1]));yaw=Math.atan2(d.x,d.z);}
 const rig=cast.native(a);rig.lean=p.kind==='reach'?.16:0;rig.rescueStrain=0;rig.footLiftR=0;rig.footLiftL=0;
 const pose0={position:V(p.p[0],p.y,p.p[1]),yaw,time:p.poseTime??q.t,kind:p.kind==='floorPress'?(target&&target.y-p.y>.012?'kneelPress':'prone'):p.kind,amount:p.kind==='floorPress'&&!(target&&target.y-p.y>.012)?.95:p.amount??1,charges:p.charges,out:p.out,force:true,hand:p.hand,handTargetWorld:target||undefined};
 const gait=R.prepare(T,D,q,id,cast,a,pose0),pose=E.prepare(T,D,q,id,cast,a,gait);cast.update(a,pose);R.finish(T,D,q,id,cast,a,pose);
 const actual=cast.handWorld(a,'L'),local=actual.clone().sub(V(p.p[0],p.y,p.p[1])).applyAxisAngle(V(0,1,0),-pose.yaw);
 return {t,target:p.target||null,actual:actual.toArray(),local:local.toArray(),err:target?target.distanceTo(actual):null,p:p.p,yaw:pose.yaw,kind:pose.kind,amount:pose.amount};
}
const rows=[];for(let i=0;i<=150;i++)rows.push(at(1764.8+i*.02));rows.push(at(1767.199),at(1767.2),at(1767.201));
const valid=rows.filter(v=>v.err!==null),worst=valid.reduce((a,b)=>a.err>b.err?a:b);
const before=rows.find(x=>x.t===1767.199),after=rows.find(x=>x.t===1767.2),boundary=new T.Vector3(...before.actual).distanceTo(new T.Vector3(...after.actual));
console.log(JSON.stringify({scope:'actual original native cast geometry/hand matrices via Node, no rendering',max:worst.err,boundary,worst,rows},null,2));
if(process.env.ASSERT_GUIDE==='1'&&(worst.err>.002||boundary>.002))process.exitCode=1;
