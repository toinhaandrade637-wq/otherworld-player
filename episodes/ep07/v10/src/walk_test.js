const assert=require('assert'),{NavWorld,PhysicalAdapter,vec}=require('./walk.js'),Game=require('./state.js');
let n=0;function test(name,run){run();n++;console.log('PASS',name)}
function setup(){let nav=new NavWorld(),g=new Game({auto:false,variant:'v3'});
nav.frame('ship',{x:0,y:0,z:0,yaw:0}).frame('island',{x:0,y:0,z:0,yaw:0});
for(let [layer,y] of [['upper',1.25],['lower',-2.45]]) {
nav.surface('deck-'+layer,'ship',layer,{x0:-3,x1:3,z0:-3,z1:7},{y});
nav.surface('bridge1-'+layer,'island',layer,{x0:-1,x1:1,z0:7,z1:13},{y});
nav.surface('bridge2-'+layer,'island',layer,{x0:-1,x1:1,z0:13,z1:20},{y});
nav.obstacle('wall-'+layer,'ship',layer,{x0:-1.1,x1:1.1,z0:6.95,z1:7.05,y0:y+(layer==='upper'?0:-2),y1:y+(layer==='upper'?2:0)});
}
nav.anchor('slot','ship','lower',vec(-.45,-3.29,6.84));
nav.anchor('sel','ship','lower',vec(-.46,-3.29,6.76));
nav.anchor('send','ship','lower',vec(-.45,-3.29,6.89));
nav.anchor('recv','island','lower',vec(-.45,-3.29,7.11));
nav.actor('orig:chen','ship','lower',vec(-.45,-2.45,6.6),{original:true,keyId:'K1'});
nav.actor('orig:aye','island','lower',vec(-.45,-2.45,7.4),{original:true});
const adapter=new PhysicalAdapter(nav,{game:g,getState:()=>g.currentState(),recordSample:()=>({tag:'test local event',waveform:[0,.2,.5,0]})});
const cfg={station:1,sender:'orig:chen',receiver:'orig:aye',actor:'chen',side:'original',route:'down',selector:'sel',slot:'slot',senderGrip:'send',receiverGrip:'recv',keyId:'K1',mechanicalTravel:.1,delay:1};
return {nav,g,adapter,cfg};
}
test('capsule cannot cross handoff window wall, both gravity directions',()=>{let {nav}=setup();nav.actor('test','ship','upper',vec(0,1.25,6.6));for(let i=0;i<100;i++)nav.move('test',0,1,1/60);assert(nav.world(nav.actors.get('test')).z<=6.71);for(let i=0;i<100;i++)nav.move('orig:chen',0,1,1/60);assert(nav.world(nav.actors.get('orig:chen')).z<=6.71);});
test('bridge seams continuous and no water jump',()=>{let {nav}=setup();nav.actor('test','island','upper',vec(0,1.25,8));for(let i=0;i<480;i++)nav.move('test',0,1,1/60);assert(nav.world(nav.actors.get('test')).z>19.8);assert(nav.world(nav.actors.get('test')).z<=20.00001);});
test('closed bridge cannot move onto deactivated segments',()=>{let {nav}=setup();nav.surfaces.find(s=>s.id==='bridge2-upper').enabled=false;nav.actor('test','island','upper',vec(0,1.25,12.5));for(let i=0;i<200;i++)nav.move('test',0,1,1/60);assert(nav.world(nav.actors.get('test')).z<13);});
test('walk upper/lower collision no camera identity mutation',()=>{let {nav}=setup();let a=nav.actors.get('orig:chen');assert.equal(a.layer,'lower');nav.move(a.id,-1,0,.12);assert.equal(a.foot.y,-2.45);});
test('moving rigid frames carry foot without teleport reparent',()=>{let {nav}=setup();let a=nav.actors.get('orig:chen');nav.frame('ship',{x:13,y:4,z:9,yaw:Math.PI/2});let p=nav.world(a);assert(Math.abs(p.x-19.6)<1e-6);assert(Math.abs(p.y-1.55)<1e-6);});
test('grip separation rejects remote/through-window contact',()=>{let {nav}=setup();assert(nav.inReach('orig:chen','send'));assert(nav.inReach('orig:aye','recv'));assert(!nav.inReach('orig:chen','recv'));assert(!nav.inReach('orig:aye','send'));});
test('strict actor/key/one grip reject, valid independent contact confirms',()=>{let {nav,g,adapter,cfg}=setup();assert(adapter.choose(cfg).ok);assert(!adapter.begin(cfg).ok);assert(nav.setHold(cfg.sender,'send',true));assert(!adapter.begin(cfg).ok);assert(nav.setHold(cfg.receiver,'recv',true));assert(adapter.begin(cfg).ok);let res=adapter.update(.11);assert(res.ok,JSON.stringify(res));assert.equal(res.code,'processing');g.advance(1);assert(g.currentState().solved[0]);});
test('release before capture returns without lock/score',()=>{let {nav,g,adapter,cfg}=setup();adapter.choose(cfg);nav.setHold(cfg.sender,'send',true);nav.setHold(cfg.receiver,'recv',true);assert(adapter.begin(cfg).ok);nav.setHold(cfg.receiver,'recv',false);assert.equal(adapter.update(.11).code,'returned_before_capture');assert(!g.currentState().solved[0]);assert.equal(g.currentState().lockRemaining,0);});
test('release during pending cancels and returns, no recording deletion',()=>{let {nav,g,adapter,cfg}=setup();adapter.choose(cfg);nav.setHold(cfg.sender,'send',true);nav.setHold(cfg.receiver,'recv',true);adapter.begin(cfg);assert(adapter.update(.11).ok);nav.setHold(cfg.receiver,'recv',false);let res=adapter.update(.01);assert(res.ok);g.advance(1);assert(!g.currentState().solved[0]);assert.equal(g.currentState().lockRemaining,0);});
test('wrong key rejected and remote recorder rejected',()=>{let {nav,g,adapter,cfg}=setup();adapter.choose(cfg);nav.actors.get(cfg.sender).keyId='K2';assert.equal(adapter.begin(cfg).code,'physical_key_missing');assert.equal(adapter.record({...cfg,recorder:'recv'}).code,'physical_recorder');});
test('real contact invalid after departure, no new score',()=>{let {nav,g,adapter,cfg}=setup();adapter.choose(cfg);g.advance(30);assert(!adapter.begin(cfg).ok);});
console.log(n+' walk regression checks passed.');
