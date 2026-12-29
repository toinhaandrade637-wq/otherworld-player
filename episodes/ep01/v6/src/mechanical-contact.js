/* Actual physical transparent panel collision for handoffs. Optical ray
 * visibility is intentionally separate: glass can be seen through, never
 * reached through. Native arm and palm triangles are in panel local space. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.EP01MechanicalContact=api;})(globalThis,function(){
'use strict';
function visible(o){for(let p=o;p;p=p.parent)if(!p.visible)return false;return true;}
function panels(stage){let out=[];const ref=stage.getObjectByName('A15.05_Refuge');if(ref)ref.traverse(o=>{if(o.isMesh&&[o.material].flat().some(m=>m?.name==='polycarbonate_sheet'))out.push(o)});stage.traverse(o=>{if(o.isMesh&&o.name==='SecondChipScreen'&&!out.includes(o))out.push(o)});return out;}
function armMeshes(rig,side){let model=rig?.footR?.parent;if(!model)return[];let out=[];for(let n of ['upper arm','forearm','hand']){let g=model.getObjectByName(n+'.'+side);g?.traverse(o=>{if(o.isMesh&&visible(o)&&o.geometry?.attributes?.position&&!out.includes(o))out.push(o)})}model.traverse(o=>{if(o.isMesh&&visible(o)&&o.geometry?.attributes?.position&&o.name.includes('/'+side+' articulated sleeve')&&!out.includes(o))out.push(o)});return out;}
function check(T,stage,cast,actor,target,side='R'){
 if(!stage||!actor||!target)return{ok:false,reason:'missing-physical-contact'};
 const rig=cast.native(actor),arm=armMeshes(rig,side),ts=new T.Triangle(),a=new T.Vector3(),m=new T.Matrix4(),inv=new T.Matrix4(),bb=new T.Box3(),targetV=new T.Vector3(...target);if(!arm.length)return{ok:false,reason:'missing-native-arm'};
 actor.updateWorldMatrix(true,true);stage.updateWorldMatrix(true,true);
 for(let panel of panels(stage)){if(!visible(panel))continue;panel.geometry.computeBoundingBox();let box=panel.geometry.boundingBox;inv.copy(panel.matrixWorld).invert();if(box.containsPoint(targetV.clone().applyMatrix4(inv)))return{ok:false,reason:'target-inside-solid-panel',panel:panel.name||panel.parent?.name};
  for(let o of arm){o.geometry.computeBoundingBox();m.multiplyMatrices(inv,o.matrixWorld);bb.copy(o.geometry.boundingBox).applyMatrix4(m);if(!bb.intersectsBox(box))continue;let p=o.geometry.attributes.position,index=o.geometry.index,count=index?index.count:p.count;for(let j=0;j+2<count;j+=3){for(let k=0;k<3;k++)ts[['a','b','c'][k]].fromBufferAttribute(p,index?index.getX(j+k):j+k).applyMatrix4(m);if(box.intersectsTriangle(ts))return{ok:false,reason:'native-arm-panel-intersection',panel:panel.name||panel.parent?.name,mesh:o.name,triangle:j/3};}}
 }return{ok:true};
}
return{check,panels,armMeshes};
});
