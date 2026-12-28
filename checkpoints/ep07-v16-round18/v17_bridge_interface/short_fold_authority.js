// Candidate safety gate: actual geometric sampling is NOT hydraulic or load proof.
// This module is not a production game adapter; deny by default. No scorer.
'use strict';
module.exports=function(plan){let active=false,t0=null,denials=[];
 function begin(facts,elapsed){let missing=['scheduledReturn','emptyHead','physicalDriveInstalled','loadQualified','pressureEqualized','waterExcluded','privacyQualified','continuousClearanceQualified'].filter(k=>facts?.[k]!==true);
  if(!Number.isFinite(elapsed)||Math.abs(elapsed-1080)>1e-6)missing.push('exact_first_return_clock');
  if(missing.length){denials.push({elapsed,missing});return{ok:false,missing};}active=true;t0=elapsed;return{ok:true};}
 function sample(elapsed){if(!active)return{ok:false,reason:'service_not_authorized'};let time=elapsed-t0;if(time<0||time>plan.total)return{ok:false,reason:'outside_service_phase'};return{ok:true,pose:plan.sample(time)};}
 return{begin,sample,inspect:()=>({active,denials})};
};
