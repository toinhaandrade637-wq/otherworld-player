/* V16 proposed observation permission contract. Formal is deliberately fail-closed
 * until the production physical carrier and actual native gesture are proved.
 * No caller-supplied truth route, marker identity, or answer is accepted here.
 */
(function(root,factory){const api=factory();if(typeof module!=='undefined')module.exports=api;else root.EP07S6Gate=api})(globalThis,function(){
'use strict';
const NORMAL_FOV=46, DETAIL_FOV=8;
function create({game,getScope,getController,getSlit,verifyEye,readPhysicalFact,formalEnabled=false}){
 if(!game||!getScope||!getController||!getSlit||!verifyEye||!readPhysicalFact)throw Error('real context providers required');
 // No route, key result, target position or evidence label exposed.
 let zoom='wide',last=null,source=null;
 function eligible(){
   const scope=getScope(),s=game.currentState(),ctrl=getController(),a=ctrl?.actor,slit=getSlit();
   if(s.station!==6||!s.docked||s.variant!=='text'||s.sender!=='ji'||game.senderWindowLayer('original',6,s.visit)!=='upper'||!slit||slit.getObjectByName('roll_down_curtain')?.scale.y>=.1)return null;
   const own=game.actorState('original');if(own.selectedRoute||own.lockRemaining||own.attemptUsed||own.pending||own.sealed)return null;
   // Director reenactment is not formal permission. Formal requires actual
   // user-controlled sender identity, existing key, physical reach and a
   // valid active first-person eye; no director camera/seek can meet it.
   if(scope==='formal'){
     if(!formalEnabled||!ctrl?.active||ctrl.playerSeat?.()!=='sender'||a?.id!=='orig:ji'||a.original!==true||a.keyId!=='K6'||a.layer!=='upper'||a.frame!=='ship'||!verifyEye({ctrl,slit,scope}))return null;
   }else if(scope==='director'){
     if(ctrl?.active||s.elapsed<905||s.elapsed>=908||!verifyEye({ctrl,slit,scope}))return null;
   }else return null;
   const fact=readPhysicalFact({scope,actor:a,slit,station:s.station,visit:s.visit,epoch:s.elapsed});
   // Provider must be native physical mechanism: same object identity, live RT
   // source pupil fully deployed, physically seated optical relay and actual
   // gesture. Do not infer from solved keys/route/elapsed or fabricate carrier.
   if(!fact?.carrierObject?.isObject3D||!fact?.pupil?.isObject3D||!fact?.board?.isObject3D||fact.scope!==scope||fact.visit!==s.visit||fact.deployed!==true||fact.nativeContact!==true||fact.actualCarrierContact!==true||fact.owner!==6)return null;
   if(scope==='formal'&&fact.senderRef!==a)return null;
   return {scope,visit:s.visit,source:fact.carrierObject,epoch:fact.epoch,pupil:fact.pupil};
 }
 function reset(){last=null;source=null;zoom='wide'}
 function inspect(){const c=eligible();if(!c){reset();return null;}let token=c.scope+'|'+c.visit+'|'+c.epoch;if(last!==token||source!==c.source){reset();last=token;source=c.source;}return {visible:true,scope:c.scope,visit:c.visit,pupil:c.pupil,opticalFov:zoom==='detail'?DETAIL_FOV:NORMAL_FOV};}
 function selectOpticalZoom(mode){if(!inspect()||!['wide','detail'].includes(mode))return false;zoom=mode;return true;} // fixed axis, no target metadata
 return {inspect,reset,selectOpticalZoom};
}
return {create,NORMAL_FOV,DETAIL_FOV};
});
