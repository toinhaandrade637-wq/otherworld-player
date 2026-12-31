// Adapter regression with real rule resolution and a deterministic shuttle
// fixture. This test is independent of mesh and finger-contact certification.
'use strict';
const assert=require('node:assert/strict'),Game=require('../state.js'),adapter=require('../formal-custody-v742.js');
function trial(wrong,release=true){
 const game=new Game({variant:'v3',auto:false}),id='K4',sender='orig:lin',receiver=wrong?'mirror:chen':'orig:chen';
 game.advance(540);game.record({tag:'keep'});game.advance(2);game.record({tag:'tail'});game.advance(19);
 const zero={x:0,y:0,z:0},anchor={pos:zero,frame:'ship'};
 const nav={
  actors:new Map([[sender,{id:sender,frame:'ship',layer:'upper'}],[receiver,{id:receiver,frame:'station4'}]]),
  anchors:new Map([['a',anchor],['b',anchor]]),frames:new Map([['ship',{}]]),
  world:()=>zero,inReach:()=>true,hasHold:()=>true
 };
 const cfg={station:4,sender,receiver,side:'original',senderGrip:'a',receiverGrip:'b',slot:'slot',actor:'lin',keyId:id,route:wrong?'up':'down'};
 const log=[],keyObjects=Game.PAIRS.map((_,i)=>({uuid:'test'+i})),rows=Game.PAIRS.map(([a],i)=>({id:'K'+(i+1),ok:true,phase:'held',attached:true,actualHandContact:true,holderId:'orig:'+a}));
 const nativeLedger={rows:()=>rows,receive:(k,a,h)=>{log.push(['receive',k,a,h]);return true},returned:(k,a,h)=>{log.push(['returned',k,a,h]);return true}};
 let t=0,departed=false,active=false,back=null;
 const shuttle={active:{released:false},finishNative:({holder})=>{log.push(['finish',holder]);return true}};
 const physicalCustody={stages:{held:.43},shuttle,beginNative(){return active=true},status:()=>({active}),
  sample(n){
   if(n-t>.025001||(!departed&&n>.43))throw Error('skipped slot');t=n;
   if(n<=.43)return {phase:n===.43?'push-held':'align'};
   if(n<.8)return {phase:'on-carrier'};
   if(wrong)return {phase:'wrong-recipient-return-required'};
   shuttle.active.released=true;return {phase:n<.91?'pull-out':'received'};
  },
  releaseNative(){log.push(['release',t]);return departed=release},
  returnNative(n){back??=n;return {phase:n-back<.82?'returning':'returned-native'}},
  closeNative(){active=false;return true}
 };
 const A=adapter.create({game,canonical:Game.CANONICAL,walker:{nav,physical:{setSide(){}}},nativeLedger,physicalCustody,keyObjects,getState:()=>game.currentState()});
 assert.ok(A.installOpening({physicallyCertified:true,prepared:true,token:'test-fixture'}));assert.ok(A.choose(cfg).ok);
 const begin=A.begin(cfg);assert.ok(begin.ok,JSON.stringify(begin.code));
 let verdict,count=0;
 const real=game.confirmObservedSubmit.bind(game);
 game.confirmObservedSubmit=o=>{count++;return real(o)};
 for(let i=0;i<75&&!verdict;i++)verdict=A.update([.016,.135,.037,.054][i%4]);
 assert.equal(count,release?1:0);assert.deepEqual(log[0],['release',.43]);
 if(release){
  assert.equal(verdict.code,wrong?'wrong':'accepted');
  assert.deepEqual(log[1],wrong?['returned',id,sender,'R']:['receive',id,receiver,'R']);
  assert.deepEqual(log[2],['finish',wrong?sender:receiver]);
  assert.equal(log.length,3);assert.equal(A.inspect().transfer,null);
  assert.equal(game.currentState().keysCount,wrong?0:1);
  if(wrong){assert.equal(game.windowLockRemaining(),90);assert.equal(game.currentState().recordings[3].original.tag,'keep');}
 }else{assert.equal(game.currentState().keysCount,0);assert.equal(game.windowAttemptUsed(),false);}
}
trial(false);trial(true);trial(false,false);console.log('PASS exact detent, received, wrong return and interrupted grip');
