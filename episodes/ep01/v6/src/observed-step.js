/* Keep live wall time and physical movement synchronized on slow renderers
 * without pretending an unobserved frame is uninterrupted contact. */
(function(root){
 'use strict';
 function advance(dt,observed,tick,remaining,isRunning){
  if(!Number.isFinite(dt)||dt<=0)return 0;
  if(!observed||dt>.75){tick(dt);return 1;}
  let rest=dt,count=0;
  while(rest>1e-9){
   let h=Math.min(.075,rest),due=remaining();
   // The last actual palm contact may complete exactly at the deadline.
   if(Number.isFinite(due)&&due>1e-9&&due<h-1e-9)h=due;
   tick(h);count++;rest-=h;
   // Once a game ends no subsequent movement/score should run. Preparation
   // and gap remain eligible to advance before the actual running phase.
   if(!isRunning())break;
  }
  return count;
 }
 const api={advance};
 if(typeof module==='object'&&module.exports)module.exports=api;else root.EP01ObservedStep=api;
})(typeof globalThis!=='undefined'?globalThis:this);
