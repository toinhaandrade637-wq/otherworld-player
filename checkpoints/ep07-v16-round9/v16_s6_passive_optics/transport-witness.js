/* Independent physical provenance observer. Does not select routes, color,
   move any object, call score, create views, or enable formal mode.
   A controller must sample on every real scene tick AND after actual carrier
   transitions. Missing samples fail closed. No formal claim about client security. */
(function(root,factory){const api=factory();if(typeof module!=='undefined')module.exports=api;else root.EP07TransportWitness=api})(globalThis,function(){'use strict';
function create({game,carrier,getScope,maxGap=2}){
 if(!game||!carrier?.body?.isObject3D||!carrier.red?.isObject3D||typeof getScope!=='function')throw Error('actual objects and shared game required');
 let dead=false,last=null,scope=null,paint=null,branch=false,seams=0,arrival=null,seen=0;const obj=carrier.body,red=carrier.red;
 function reset(){dead=true;paint=null;arrival=null;branch=false;seams=0;return false;}
 function inBody(o){while(o){if(o===obj)return true;o=o.parent}return false;}
 function sample(){if(dead)return false;let s=game.currentState(),now=s.elapsed,c=getScope(),x=carrier.inspect();
   if(!Number.isFinite(now)||!['director','formal'].includes(c)||x.entity!==obj.uuid||!inBody(red))return reset();
   if(scope!==null&&(c!==scope||now+1e-5<last||now-last>maxGap))return reset();
   if(seen>x.trace.length)return reset();
   last=now;scope=c;for(let e of x.trace.slice(seen)){if(e.entity&&e.entity!==obj.uuid)return reset();
      if(e.kind==='editorial_cut_unseen_transport_not_simulated')return reset();
      if(e.kind==='paint_contact'){if(paint||s.station!==5||!s.docked||x.owner!==5||e.distance>.008||!x.pigment||!red.visible)return reset();paint=now;}
      if(e.kind==='actual_branch_begin'){if(!paint||branch||!e.seam?.ok)return reset();branch=true;}
      if(e.kind==='actual_transport_frame_seam'){if(!branch||arrival!==null||!e.seam?.ok)return reset();seams++;}
      if(e.kind==='actual_transport_arrival_same_bucket'){if(!branch||seams<3||arrival!==null||!e.seam?.ok||x.owner!==6||!x.pigment)return reset();arrival=now;}
   }seen=x.trace.length;
   if(paint!==null&&(!x.pigment||!red.visible))return reset();return true;
 }
 function read(){if(dead||scope===null||arrival===null||paint===null)return null;let x=carrier.inspect(),s=game.currentState();if(s.elapsed-last>.15||s.elapsed+1e-5<last||getScope()!==scope||s.station!==6||!s.docked||x.owner!==6||x.progress<.999||x.entity!==obj.uuid||obj.parent!==carrier.stations.get(6)?.g||!red.visible||!x.pigment||!inBody(red))return null;
   return {body:obj,pigmentObject:red,physicalPaintAt:paint,physicalArrivalAt:arrival,station:6,visit:s.visit,scope,epoch:last};
 }
 return{sample,read,reset};
}
return{create};
});
