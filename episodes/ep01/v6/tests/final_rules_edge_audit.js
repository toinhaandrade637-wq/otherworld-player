/* Pure timing/permission audit for EP01 FinalStage. Geometry injected true on
 * purpose isolates state semantics; these tests are not rendered contact evidence.
 * Usage: node final_rules_edge_audit.js /path/to/episodes/ep01/v6/src
 */
const path=require('path');const src=path.resolve(process.argv[2]||path.join(__dirname,'../src'));
const G=require(path.join(src,'state.js')),L=require(path.join(src,'layout.js')),D=require(path.join(src,'story.js'));
global.window={EP01Story:D,EP01Layout:L};require(path.join(src,'final-live.js'));
const {FinalStage}=window.EP01FinalLive;
function setup(){
 let game=new G();game.startPrep();game.tick(10);
 for(let i=1;i<=3;i++)game.deliverChip(i,'zhou');game.takeKey('zhou');
 const c={game,actors:Object.fromEntries(D.ids.map((id,i)=>[id,{p:[-.01+(i%2)*.033,0],path:[],moving:false,lastSafe:[0,0]}])),
  pending:null,transfer:null,depositing:null,rescueContact:null,spool:{holder:null},hands:{},probes:{hand:()=>[0,0,0]},
  can:id=>game.phase==='running'&&!game.out[id]&&D.ids.includes(id),near:()=>true,probe:()=>true,los:()=>true,log(){},ok(message){this.message=message;return{ok:true}},reject(reason){return{ok:false,reason}},release(id){delete this.hands[id];if(this.spool.holder===id)this.spool.holder=null;if(this.rescueContact?.id===id)this.rescueContact=null}}
 return {game,c,f:new FinalStage(c,{palmBlocked:()=>false,keySeated:()=>true})}
}
function deadline(dt){
 const {game,c,f}=setup();game.insertKey('zhou');for(const id of D.ids.filter(x=>x!=='chen'))game.pressPalm(id);game.tick(1799.95);
 const r=f.request('chen','pressOwnPalm');if(!r.ok)throw Error(JSON.stringify(r));f.afterRender();f.op.elapsed=.25;
 // Evaluate current source's actual frame ordering, not a parallel simulation.
 const main=require('fs').readFileSync(path.join(src,'main.js'),'utf8');
 const a=main.indexOf('function liveStep(dt,observed=true)'),b=main.indexOf('function followLiveActor(q)',a);
 if(a<0||b<0)throw Error('liveStep boundaries not found');
 const frame=new Function('window','finalLive','live','liveRender','liveFocus','followLiveActor','liveSample','refreshLive','liveState','dt',main.slice(a,b)+'\nreturn liveStep(dt);');
 frame({EP01ObservedStep:require(path.join(src,'observed-step.js'))},f,{game,tick:n=>game.tick(n)},()=>f.afterRender(),false,()=>{throw Error('unexpected focus')},()=>{},()=>{},()=>game.getState(),dt);
 return{dt:dt,contactCompleteAt:1800,result:game.getState().phase,successAt:game.getState().successAt,elapsed:game.getState().elapsed}
}
function receiverBusy(){
 const {game,c,f}=setup();c.actors.zhou.p=[0,0];c.actors.lin.p=[.033,0];c.spool.holder='lin';c.hands.lin={action:'gripAxle'};
 let r=f.request('zhou','handoffPhysicalKey','lin');
 return{request:r,receiverFormerlyHeldAxle:true,spoolHolderAfterRequest:c.spool.holder,receiverHand:c.hands.lin}
}
let a=deadline(.05),b=deadline(.075),c=receiverBusy();
console.log(JSON.stringify({scope:'state-only edge audit; actual rendered geometry intentionally bypassed',exactDeadline:a,frameOvershoot:b,receiverBusy:c,bugs:{frameOvershoot:b.result!=='success',receiverAutoRelease:c.request.ok&&c.spoolHolderAfterRequest===null}},null,2))
