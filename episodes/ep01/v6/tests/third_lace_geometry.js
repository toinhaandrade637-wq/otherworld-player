/* Native cast/real cord geometry, local fixture. No browser/whole-room claim. */
const T=require('../src/three.min.js'),D=require('../src/story.js');global.window=global;global.THREE=T;require('../../../ep07/v38/src/characters.js');require('../src/third-view.js');
const A=D.anchors,root=new T.Group(),stage=new T.Group();root.add(stage);const cast=EP07Characters.create(T),chen=cast.make('chen',root);chen.scale.setScalar(.030/cast.profile('chen').height);const peg=new T.Group();peg.name='laceReleaseHook';peg.position.set(A.hook[0],.006,A.hook[1]);root.add(peg);const finger=new T.Mesh(new T.BoxGeometry(.004,.0114,.003),new T.MeshStandardMaterial());finger.name='ThirdLaceKeeper';finger.position.set(.004,0,0);finger.rotation.z=-.35;peg.add(finger);
const aye=cast.make('aye',root);aye.scale.setScalar(.030/cast.profile('aye').height);
const view=EP01ThirdView.create(T,stage,D);view.bind({cast,actors:{chen},shoes:{}},{root});
function probe(x,z,yaw){const p=[x,z];cast.update(chen,{position:new T.Vector3(x,D.floorHeight(p),z),yaw,time:60,kind:'idle',amount:1,charges:2,out:false,force:true});root.updateMatrixWorld(true);view.render({players:{chen:{p,yaw}},live:null});return view.laceAlign('chen');}
const assert=require('node:assert/strict');
const correct=probe(A.hook[0]-.032,A.hook[1]-.0018,-Math.PI/2),miss=probe(A.hook[0]-.032,A.hook[1]+.009,-Math.PI/2);
assert(correct.gap<=.00032);assert(miss.gap>.00032);
function solve(actor,base,target,hand,kind,amount){
 let yaw=Math.atan2(target.x-base[0],target.z-base[2]),cmd=target.clone(),pose={position:new T.Vector3(...base),yaw,time:80,kind,amount,charges:2,out:false,force:true,hand};
 cast.native(actor).lean=kind==='reach'?.16:0;
 cast.update(actor,{...pose,handTargetWorld:cmd});
 for(let i=0;i<2;i++){
  let err=target.clone().sub(cast.handWorld(actor,hand));if(err.length()<=.0012||err.length()>.006)break;
  cmd.add(err);let delta=cmd.clone().sub(target);if(delta.length()>.004)cmd.copy(target).add(delta.setLength(.004));
  cast.update(actor,{...pose,handTargetWorld:cmd});
 }
 return cast.contactError(actor,target,hand);
}
const c0=[A.hook[0]-.032,0,A.hook[1]-.0018],a0=[A.hook[0]-.032,0,A.hook[1]-.030],mid=new T.Vector3((c0[0]+a0[0])/2,.017,(c0[2]+a0[2])/2);
const rightAye=solve(aye,a0,mid,'R','reach',1),rightChen=solve(chen,c0,mid,'R','reach',1);
const leftRelease=solve(aye,[A.hook[0]+.001,0,A.hook[1]-.0161],new T.Vector3(A.hook[0]-.012,.010,A.hook[1]-.0045),'L','prone',.95);
assert(rightAye<=.002&&rightChen<=.002&&leftRelease<=.002);
console.log(JSON.stringify({correctGap:correct.gap,missGap:miss.gap,rightAye,rightChen,leftRelease},null,2));
console.log('PASS native shoe and actual fixture geometry, two right hand wrist contacts and separate left release contact; isolated test.');

const cheng=cast.make('cheng',root);cheng.scale.setScalar(.030/cast.profile('cheng').height);let ca=[1.005-.028/Math.sqrt(2),.006,1.59-.028/Math.sqrt(2)],aa=[1.005,.006,1.59],handoff=new T.Vector3((ca[0]+aa[0])/2,.023,(ca[2]+aa[2])/2),shoeAye=solve(aye,aa,handoff,'L','reach',1),shoeCheng=solve(cheng,ca,handoff,'R','reach',1);assert(shoeAye<=.002&&shoeCheng<=.002);console.log('PASS native return shoe bilateral handoff at 28mm',shoeAye,shoeCheng);
