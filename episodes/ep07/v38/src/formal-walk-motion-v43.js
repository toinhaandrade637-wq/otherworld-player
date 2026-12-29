/* Same-frame manual native-motion witness. No director route or answer table.
 * Captures actual NavWorld accepted microsteps and final rig poses. The caller
 * supplies a native geometry certifier (not a button/answer assertion). It does
 * not certify water/bridge crossing: those have separate native mechanisms. */
(function(G){'use strict';
function create(T,{nav,rigFor,actorUUIDFor,certify}={}){
 if(!nav||typeof rigFor!=='function'||typeof actorUUIDFor!=='function'||typeof certify!=='function')return{ok:false,reason:'actual nav, rigs and native geometry certifier required'};
 const p3=p=>[p.x,p.y,p.z],dist=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i])),EPS=1e-6;
 const alias=f=>f==='ship'?'blue':f,refs=new Map();let baseline=null,active=null,previousHook=nav.beforeMoveStep;
 function identity(a){const r=rigFor(a.id);if(!r||r.name!==a.id)return null;let o=refs.get(a.id);if(!o){const actorUUID=actorUUIDFor(a);if(typeof actorUUID!=='string'||!actorUUID)return null;o={a,r,actorUUID};refs.set(a.id,o);}return o.a===a&&o.r===r&&o.actorUUID===actorUUIDFor(a)?o:null;}
 function point(a,w,frame=a.frame,face=a.layer,extra={}){
  const id=identity(a),test=id&&certify({actor:a,rig:id.r,world:w,frame,face,...extra});
  if(!id||test?.supported!==true||test?.collisionFree!==true||!test.supportUUID)return null;
  return{position:p3(w),face,frame:alias(frame),supported:true,collisionFree:true,supportUUID:test.supportUUID};
 }
 function read(){
  const rows=new Map();
  for(const [id,a] of nav.actors){const ref=identity(a),w=nav.world(a),q=point(a,w);
   if(!ref||!q||dist(q.position,p3(ref.r.getWorldPosition(new T.Vector3())))>.02)return null;
   rows.set(id,{id,actorUUID:ref.actorUUID,rigUUID:ref.r.uuid,...q});
  }
  return rows.size===12?rows:null;
 }
 function reset(frame){if(active||!Number.isInteger(frame))return false;const rows=read();if(!rows)return false;baseline={frame,rows};return true;}
 function begin(nextFrame,dt){
  if(active||!baseline||nextFrame<=baseline.frame||!Number.isFinite(dt)||dt<=0||dt>.25)return false;
  active={frame:nextFrame,dt,paths:new Map(),failure:null};return true;
 }
 // New hook is checked immediately before actual NavWorld commits a microstep.
 // Failed native support cancels that step; no callback may grant a teleport.
 nav.beforeMoveStep=e=>{
  if(previousHook?.(e)===false)return false;if(!active)return false;
  const a=e.actor,old=baseline.rows.get(a.id);
  if(!old||e.from.layer!==e.to.layer||e.from.frame!==e.to.frame){active.failure='frame_or_face_crossing_requires_native_gate_or_bridge';return false;}
  const q=point(a,e.to.world,e.to.frame,e.to.layer);if(!q)return false;
  const list=active.paths.get(a.id)||[],t=(e.step+1)/e.total*e.dt;
  if(!(t>0&&t<=active.dt+EPS)||list.length&&t<=list.at(-1).t){active.failure='one native move call per frame required';return false;}
  list.push({...q,t:Math.min(t,active.dt)});active.paths.set(a.id,list);return true;
 };
 function finish(){
  if(!active)return{ok:false,reason:'no native movement frame'};const a=active;active=null;const rows=read();if(!rows||a.failure)return{ok:false,reason:a.failure||'native final rig/foot or roster mismatch'};
  const motion={};
  for(const [id,q] of rows){const b=baseline.rows.get(id);
   if(!b||q.actorUUID!==b.actorUUID||q.rigUUID!==b.rigUUID)return{ok:false,reason:'actor/rig identity changed'};
   if(b.face!==q.face||b.frame!==q.frame)return{ok:false,reason:'frame_or_face_crossing_requires_native_gate_or_bridge'};
   if(dist(b.position,q.position)<=EPS)continue;
   const list=a.paths.get(id)||[];
   // A passenger on a moving ship can have no foot movement. Verify actual
   // unchanged local foot before accepting the hull's actual world movement.
   const foot=nav.actors.get(id)?.foot,prev=baseline.local?.get(id);
   if(!list.length&&(!prev||dist(p3(foot),prev)>EPS))return{ok:false,reason:'unobserved local movement'};
   const samples=[{...b,t:0},...list];
   if(list.length&&Math.abs(list.at(-1).t-a.dt)<=EPS){if(dist(list.at(-1).position,q.position)>.015)return{ok:false,reason:'final foot changed outside native steps'};samples[samples.length-1]={...q,t:a.dt};}
   else samples.push({...q,t:a.dt});
   for(let i=1;i<samples.length;i++){const h=samples[i].t-samples[i-1].t;if(h<=0||dist(samples[i].position,samples[i-1].position)>Math.min(.35,12*h+.002))return{ok:false,reason:'native motion jump'};}
   motion[id]={actorUUID:q.actorUUID,rigUUID:q.rigUUID,fromFrame:baseline.frame,toFrame:a.frame,physicallyCertified:true,samples};
  }
  baseline={frame:a.frame,rows,local:new Map([...nav.actors].map(([id,a])=>[id,p3(a.foot)]))};return{ok:true,frame:a.frame,actors:[...rows.values()],motion};
 }
 const init=reset;
 return {ok:true,reset(frame){if(!init(frame))return false;baseline.local=new Map([...nav.actors].map(([id,a])=>[id,p3(a.foot)]));return true;},begin,finish,dispose(){nav.beforeMoveStep=previousHook;active=null;baseline=null;}};
}
G.EP07FormalWalkMotionV43={create};if(typeof module==='object'&&module.exports)module.exports=G.EP07FormalWalkMotionV43;
})(globalThis);
