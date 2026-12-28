'use strict';
// Private operator/CPU seam for a formal persistent roster. This is NOT a
// player-facing answer API; role assign/target layer are private game state.
// No score/seek/reset is invoked. The geometry, actual input, state clock,
// and real-contact adapter remain authoritative.
const PAIRS=[['chen','aye'],['zhou','cheng'],['aye','zhou'],['lin','chen'],['cheng','ji'],['ji','lin']];
function identity(side,id){return(side==='original'?'orig:':'mirror:')+id;}
function reverse(layer){return layer==='upper'?'lower':'upper';}
function assignments(game,Game,station,visit){
 let s=game.currentState(),[sender,receiver]=PAIRS[station-1];
 if(!sender||!(visit>0))throw Error('invalid role assignment');
 let originalSender=game.senderWindowLayer('original',station,visit);
 let trueOutput=Game.correctAt(station,visit,s.variant)==='up'?'upper':'lower';
 return [{id:identity('original',sender),role:'sender',window:'original',layer:originalSender},
 {id:identity('mirror',sender),role:'sender',window:'mirror',layer:reverse(originalSender)},
 {id:identity('original',receiver),role:'receiver',layer:trueOutput},
 {id:identity('mirror',receiver),role:'receiver',layer:reverse(trueOutput)}];
}
function preflight(game,Game,nav,station,visit){
 let required=assignments(game,Game,station,visit),blockers=[];
 for(let r of required){let o=nav.actors.get(r.id);
  if(!o||o.exited){blockers.push({id:r.id,code:'actor_absent'});continue;}
  if(o.frame!=='ship'){blockers.push({id:r.id,code:'not_aboard',actualFrame:o.frame});continue;}
  if(o.layer!==r.layer)blockers.push({id:r.id,code:'physical_transfer_required',from:o.layer,to:r.layer,foot:{...o.foot}});
 }
 return {canStage:!blockers.length,required,blockers};
}
function foldOccupancy(game,nav,station){
 let s=game.currentState(),pair=PAIRS[station-1],relevant=new Set(pair.flatMap(id=>['orig:'+id,'mirror:'+id]));
 const blocking=[...nav.actors.values()].filter(a=>!a.exited&&(relevant.has(a.id)&&a.frame!=='ship'||a.frame.startsWith('station'+station+'FoldProposal')||a.frame==='station'+station)).map(a=>({id:a.id,frame:a.frame,layer:a.layer,foot:{...a.foot}}));
 return {clear:!blocking.length,blocking,local:s.elapsed-s.dockStart};
}
function assertCabin(actor,shipObj,tol=.055){
 const i=['aye','zhou','cheng','ji','chen','lin'].indexOf(actor.id.split(':')[1]),expectedLayer=actor.original?'upper':'lower';
 const arr=shipObj.anchors[expectedLayer==='upper'?'candidateUpper':'candidateLower'][i];
 if(!arr||actor.frame!=='ship'||actor.layer!==expectedLayer)return false;
 return Math.hypot(actor.foot.x-arr[0],actor.foot.y-arr[1],actor.foot.z-arr[2])<=tol;
}
// A transition implementation is injectable but cannot bypass physical
// validation. It accepts explicit, pre-authorised identity and local frame;
// owns actual support/sweep checks and continuous clock integration, keeps
// the same actor and native rig, and must report terminal support validity.
function transferRequest(game,Game,nav,station,visit,id,nativeRig){
 const s=game.currentState(),r=assignments(game,Game,station,visit).find(q=>q.id===id),a=nav.actors.get(id);
 if(!r||!a||a.exited||a.frame!=='ship'||a.layer===r.layer||!nativeRig)return null;
 const deadline=(visit-1)*1080+(station-1)*180;
 const next=Game.stationAt(s.dockStart+180);
 if(s.docked||s.elapsed>=deadline||next.station!==station||next.visit!==visit)return null; // only immediately upcoming dock, not arbitrary future role or late teleport
 return {station,visit,id,role:r.role,window:r.window??null,from:a.layer,to:r.layer,actor:a,rig:nativeRig,
 source:{frame:a.frame,layer:a.layer,foot:{...a.foot},yaw:a.yaw,pitch:a.pitch},
 elapsedStart:s.elapsed,deadline,scope:'formal_private_operator'};
}
module.exports={assignments,preflight,foldOccupancy,assertCabin,transferRequest};
