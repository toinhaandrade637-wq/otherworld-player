/* Explicit liveLoss=hold candidate. Permanent session interruption.
 * Retain the frozen native controller/scene as diagnostic evidence, never call
 * physical cancel/release/step/render. Clock-only copy of the latest accepted
 * renderer-returned visible source-state rule ledger. No display-pixel or
 * actual browser context-loss claim; caller must enforce every action gate. */
(function(root){'use strict';
const copy=x=>structuredClone(x);
const validWall=t=>Number.isFinite(t)&&t>=0;
const gameCopy=game=>copy(Object.fromEntries(Object.entries(game)));
function create(Game,controller,final,ids){
 let phase='idle',checkpoint=null,ledger=null,interruptedSeed=null,incident=null,at=null;
 const blocked=()=>phase==='lost-held'||phase==='restored-held';
 const operation=()=>{
  const c=controller,f=final;
  return {final:f.op?{action:f.op.action,id:f.op.id,to:f.op.to??null,elapsed:f.op.elapsed??null,approach:f.op.approach?{elapsed:f.op.approach.elapsed,duration:f.op.approach.duration}:null}:null,
   rescue:c.rescueContact?{id:c.rescueContact.id,down:c.rescueContact.down}:null,pending:c.pending?{action:c.pending.action,id:c.pending.id,to:c.pending.to??null}:null,
   transfer:c.transfer?{from:c.transfer.from,to:c.transfer.to,chip:c.transfer.chip??1,remaining:c.transfer.remaining}:null,deposit:c.depositing?{id:c.depositing.id,chip:c.depositing.chip??1,remaining:c.depositing.remaining}:null,
   heldHands:ids.filter(id=>!!c.hands[id]),heldCloth:Object.keys(c.cloth||{}),spoolMotion:!!c.spool.motion,spoolHolder:c.spool.holder??null,keyHolder:f.holder??null,keyDrop:!!f.drop,reshape:!!c.reshape,skill:!!c.skill,secondDrive:!!c.second?.drive,thirdDrive:!!c.third?.drive,thirdSnag:!!c.third?.physicalSnagDiagnostic,
   catRoute:c.catRoute?.length??0,walks:ids.filter(id=>c.actors[id]?.path?.length||c.actors[id]?.moving),podExit:Object.keys(c.pod.exitPaths||{})};
 };
 function store(wall,kind,serial){
  checkpoint={wall,kind,serial,raw:gameCopy(controller.game)};
 }
 function start(wall){
  if(phase!=='idle'||!validWall(wall))return false;
  const s=controller.game.getState();
  // Only a newly reset, explicit no-awards session may seed the ledger before
  // the first renderer-returned frame. Never bless an arbitrary score state.
  if(!['prep','running'].includes(s.phase)||s.phase==='prep'&&s.prepLeft!==controller.game.options.prepSeconds||s.elapsed!==0||s.chipsIn||s.keyReady||s.keyTakenBy||s.keyInserted||s.palmCount||s.outCount||s.rescue.active||s.rescue.completed)return false;
  phase='armed';store(wall,'initial-empty-session',0);return true;
 }
 function noteDraw(accountedWall,observation){
  if(phase!=='armed'||!validWall(accountedWall)||accountedWall<checkpoint.wall||
    !observation||observation.visible!==true||observation.contextOK!==true||observation.rendererReturned!==true||
    !Number.isSafeInteger(observation.serial)||observation.serial<=checkpoint.serial||
    JSON.stringify(observation.sourceRule)!==JSON.stringify(controller.game.getState()))return false;
  store(accountedWall,'renderer-returned-visible-source',observation.serial);return true;
 }
 function advance(now){
  if(!blocked()||!validWall(now)||now<at)return false;
  at=now;
  // The only permitted post-loss rule mutation is original clock evolution
  // after discontinuous rescue has been canceled in this separate ledger.
  if(ledger.rescue.active||ledger.rescue.holder!==null||ledger.rescue.progress!==0)throw Error('held clock has active rescue');
  if(!['success','failed'].includes(ledger.phase)){
   // Recompute from the fixed accepted source wall stamp, never sum RAF
   // deltas (long 30-minute sessions otherwise accumulate rounding drift).
   const next=new Game(interruptedSeed.options);Object.assign(next,copy(interruptedSeed));
   next.tick((now-checkpoint.wall)/1000);ledger=next;
  }
  return true;
 }
 function lose(now,reason='context-lost'){
  if(blocked())return advance(now);
  if(phase!=='armed'||!checkpoint||!validWall(now)||now<checkpoint.wall)return false;
  const rawAtLoss=controller.game.getState(),canceled=operation(),saved=copy(checkpoint);
  ledger=new Game(saved.raw.options);Object.assign(ledger,copy(saved.raw));
  if(ledger.rescue.active)ledger.releaseRescue();
  else if(ledger.rescue.holder!==null||ledger.rescue.progress!==0)ledger._resetRescue('graphics-contact-interrupted');
  interruptedSeed=gameCopy(ledger);phase='lost-held';at=saved.wall;
  incident={reason,detectedAt:now,checkpoint:{wall:saved.wall,kind:saved.kind,serial:saved.serial,ruleBeforeInterruption:new GameState(saved.raw).state},
   rawAtLoss:copy(rawAtLoss),canceled,contactStatus:'all in-flight physical operations invalidated; native source frozen, no resume',unverifiedRawOutcome:'not accepted unless present in last renderer-returned checkpoint'};
  return advance(now);
 }
 // Construct an independent actual Game only to read the last accepted rule
 // ledger; never write the original controller or original game object.
 function GameState(raw){const g=new Game(raw.options);Object.assign(g,copy(raw));this.state=g.getState();}
 function restored(now){if(!blocked()||!advance(now))return false;if(phase==='lost-held')phase='restored-held';return true;}
 function state(){return {phase,blocked:blocked(),canResume:false,wall:at,checkpoint:checkpoint?{wall:checkpoint.wall,kind:checkpoint.kind,serial:checkpoint.serial}:null,incident:incident?copy(incident):null,acceptedRule:ledger?copy(ledger.getState()):null,acceptedEvents:ledger?copy(ledger.events):null};}
 return Object.freeze({start,noteDraw,lose,advance,restored,blocked,state});
}
function selected(search,topLevel){const q=new URLSearchParams(search),v=q.getAll('liveLoss');return topLevel===true&&v.length===1&&v[0]==='hold'&&!['qa','contextRestore','contextRestoreTest','stills','ruleDemoDraw','keyTerminalDraw','snagDiagnosticDraw','ordinaryLosQA','renderProbe','renderWatch'].some(k=>q.has(k));}
function forceSelected(search,topLevel){const q=new URLSearchParams(search),v=q.getAll('liveLossTest');return selected(search,topLevel)&&v.length===1&&v[0]==='1';}
const api={create,selected,forceSelected};if(typeof module==='object')module.exports=api;else root.EP01LiveLossHold=api;
})(globalThis);
