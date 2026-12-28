'use strict';
const assert=require('node:assert/strict'),path=require('path');
const base=path.resolve(__dirname,process.argv[2]||'.');
const G=require(base+'/state.js'),T=require(base+'/three.min.js');global.window=global;global.THREE=T;
require(base+'/mechanisms.js');require(base+'/darkbox.js');require(base+'/ship.js');
const rows=[],PIDS=G.PLAYERS.map(p=>p.id);
const ship=buildShip({THREE:T}),dark=[];for(let i=0;i<2;i++){const d=buildDarkBox({THREE:T,darkboxBackWall:true});d.group.position.set(-2.4,i?-2.45:1.25,5.9);d.group.rotation.y=Math.PI;if(i)d.group.scale.y=-1;ship.group.add(d.group);dark.push(d);}
const M=Array.from({length:6},(_,i)=>buildMechanisms({THREE:T},i+1));let geometryPayloads=0;
function live(g,t){if(t<g.currentState().elapsed)throw Error('replay would hide actual rule state');g.advance(t-g.currentState().elapsed);return g.currentState()}
function payload(g,r,side='original',over={}){
 const s=g.currentState(),m=M[s.station-1],route=r==='up'?'upper':'lower',y=route==='upper'?1.25:-2.45,sy=g.senderWindowLayer(side)==='lower'?-2.45:1.25,physical=g.physicalWindowCircuit(side)==='mirror'?'Mirror':'Original';
 m.update({...s,active:s.docked,dockProgress:s.docked?1:0,route:s.correctRoute==='up'?'upper':'lower'},s.elapsed);m.group.updateMatrixWorld(true);ship.group.updateMatrixWorld(true);
 const d=dark[sy===-2.45?1:0],h=d.parts.handles[1].getObjectByName('grip_1'),q=m.anchors[route+physical+'Grip'];
 const a=h.getWorldPosition(new T.Vector3()),b=q.getWorldPosition(new T.Vector3()),sp=[a.x,sy,a.z-.27],rp=[b.x,y,b.z+.37];
 geometryPayloads++;
 // These are actual anchor coordinates and geometric contact points; continuous
 // route/capsule/hold movement is checked separately by existing walk_all_stations.
 return {route:r,side,senderId:(side==='mirror'?'mirror:':'orig:')+s.sender,receiverId:(r===s.correctRoute?'orig:':'mirror:')+s.recipient,keyId:(side==='mirror'?'MK':'K')+s.station,station:s.station,visit:s.visit,senderPosition:sp,receiverPosition:rp,senderGrip:a.toArray(),receiverGrip:b.toArray(),senderAnchor:a.toArray(),receiverAnchor:b.toArray(),senderHeld:true,receiverHeld:true,keyHeld:true,pushedFully:true,delay:0,...over};
}
function cross(a){const lane=PIDS.indexOf(a);assert(lane>=0);const anchor=new T.Vector3(...ship.anchors.terminalLaneAnchors[lane]),normal=new T.Vector3(1,0,0);return {id:'orig:'+a,lane,boardingAnchor:anchor.toArray(),position:anchor.clone().addScaledVector(normal,.1).toArray(),previousPosition:anchor.clone().addScaledVector(normal,-.1).toArray(),crossingNormal:normal.toArray()};}
const make=()=>new G({variant:'text',auto:false});
function pass(id,label,fn){const meta=fn()||{};rows.push({id:'R07-'+String(id).padStart(2,'0'),label,ok:true,...meta});console.log('PASS',rows.at(-1).id,label,JSON.stringify(meta));}
function sign(g,t,r,delay=0,side='original',over={}){live(g,t);const res=g.submit(payload(g,r,side,{delay,...over}));if(delay&&res.code==='processing')live(g,t+delay);return res;}
function successPrefix({skip5=false,skip1=false,wrongFinal=false,final=true}={}){
 const g=make();live(g,29);assert(g.record({tag:'first local sample',waveform:[0,.1]}).ok);assert.equal(sign(g,194,'down',6).code,'processing');assert.equal(sign(g,374,'up',6).code,'processing');live(g,548);assert(g.record({tag:'four local sample',waveform:[0,1,0,1]}).ok);assert.equal(sign(g,561,'up').code,'wrong');
 if(!skip5)assert.equal(sign(g,734,g.currentState().station===5?g.currentState().correctRoute:'down',6).code,'processing');
 assert.equal(sign(g,914,'down',6).code,'processing');if(!skip1)assert.equal(sign(g,1100,'down',6).code,'processing');
 live(g,1620);if(final){let r=sign(g,1636,wrongFinal?'down':'up',6);assert.equal(r.code,'processing');live(g,1648);assert.equal(g.cancelPending().code,'no_pending');live(g,1650);}return g;
}
pass(1,'成功路线开发排点27:48',()=>{let g=successPrefix();assert.equal(g.currentState().keysCount,6);assert(g.currentState().gateOpen);live(g,1668);for(const a of PIDS)assert(g.cross(cross(a)).ok);assert.equal(g.currentState().successAt,1668);return{keys:6,remaining:g.currentState().remaining}});
pass(2,'最后一人30:01才越界失败',()=>{let g=successPrefix();live(g,1799);for(const a of PIDS.slice(0,5))assert(g.cross(cross(a)).ok);live(g,1801);assert(g.currentState().failed);assert(!g.cross(cross(PIDS[5])).ok);return{crossed:5,failed:true}});
pass(3,'四岛第二班仍选下口镜陈',()=>{let g=successPrefix({wrongFinal:true});assert.equal(g.currentState().keysCount,5);assert(!g.currentState().gateOpen);live(g,1801);assert(g.currentState().failed);return{keys:5,gate:false}});
pass(4,'五岛首班空过',()=>{let g=successPrefix({skip5:true});assert.equal(g.currentState().keysCount,5);assert(!g.currentState().gateOpen);live(g,1801);assert(g.currentState().failed);return{keys:5,gate:false}});
pass(5,'一岛第二班仍空过',()=>{let g=successPrefix({skip1:true});assert.equal(g.currentState().keysCount,5);assert(!g.currentState().gateOpen);live(g,1801);assert(g.currentState().failed);return{keys:5,gate:false}});
pass(6,'原陈默未越界其余五人已过',()=>{let g=successPrefix();live(g,1668);for(const a of PIDS.filter(x=>x!=='chen'))assert(g.cross(cross(a)).ok);live(g,1801);assert(g.currentState().failed);return{keys:6,crossed:5}});
pass(7,'六人30:00同时间戳越界',()=>{let g=successPrefix();live(g,1800);assert(!g.currentState().failed);for(const a of PIDS)assert(g.cross(cross(a)).ok);assert.equal(g.currentState().successAt,1800);return{keys:6,remaining:0,crossed:6}});
pass(8,'08:59未到港',()=>{let g=make();live(g,539);assert.equal(g.submit(payload(g,'up','original',{station:4})).code,'not_docked')});
pass(9,'09:10借三岛钥',()=>{let g=make();live(g,550);assert.equal(g.submit(payload(g,'down','original',{keyId:'K3'})).code,'wrong_key');assert(!g.windowAttemptUsed('original',4,1))});
pass(10,'09:11阿野代送',()=>{let g=make();live(g,551);assert.equal(g.submit(payload(g,'down','original',{senderId:'orig:aye'})).code,'wrong_sender');assert(!g.windowAttemptUsed('original',4,1))});
pass(11,'09:14未同握离手',()=>{let g=make();live(g,554);assert.equal(g.submit(payload(g,'down','original',{receiverHeld:false})).code,'not_held');assert.equal(g.submit(payload(g,'down','original',{pushedFully:false})).code,'not_pushed_to_bottom');assert(!g.windowAttemptUsed('original',4,1))});
pass(12,'09:16镜窗自己交对不计分',()=>{let g=make();live(g,556);let p=payload(g,'up','mirror');assert.equal(g.submit(p).code,'mirror_closed');assert.equal(g.currentState().keysCount,0);assert(!g.windowAttemptUsed('original',4,1));assert.equal(g.currentState().events.at(-1).publicResult,'none');assert.equal(g.submit(p).code,'attempt_used');return{keys:0,mirrorUsed:true}});
pass(13,'09:21林序误交镜陈锁至10:51',()=>{let g=make();live(g,29);g.record({tag:'keep1'});live(g,548);g.record({tag:'delete4'});assert.equal(sign(g,561,'up').code,'wrong');let s=g.currentState();assert.equal(s.locks[3],651);assert.equal(s.keys[3].holder,'lin');assert.equal(s.recordings[3].original,null);assert(s.recordings[0].original);return{lock:651}});
pass(14,'09:25再试仍锁定',()=>{let g=make();sign(g,561,'up');live(g,565);assert.equal(g.submit(payload(g,'down')).code,'locked')});
pass(15,'10:51解锁但不靠泊',()=>{let g=make();sign(g,561,'up');live(g,651);assert.equal(g.windowLockRemaining('original',4),0);assert.equal(g.submit(payload(g,'down')).code,'not_docked')});
pass(16,'27:22真陈同握签收，镜像不握也可验',()=>{let g=successPrefix({final:false});live(g,1636);let p=payload(g,'up','original',{delay:6,mirrorHeld:false});assert.equal(g.submit(p).code,'processing');live(g,1642);assert.equal(g.currentState().keys[3].confirmedAt,1642);assert.equal(g.currentState().keysCount,6);return{confirmed:1642}});
pass(17,'27:26已签后重复同窗拒绝',()=>{let g=successPrefix({final:false});sign(g,1636,'up',6);live(g,1646);assert.equal(g.submit(payload(g,'up')).code,'sealed');assert.equal(g.currentState().keysCount,6)});
pass(18,'27:30离港同刻才交拒绝',()=>{let g=successPrefix({final:false});live(g,1650);assert.equal(g.submit(payload(g,'up')).code,'not_docked');assert.equal(g.currentState().keysCount,5)});
pass(19,'错交→离港→解锁→再次靠泊仍需16:09',()=>{let g=make();sign(g,561,'up');live(g,1620);let e=g.currentState().events,un=e.find(q=>q.type==='unlock'&&q.station===4),dock=e.find(q=>q.type==='dock'&&q.station===4&&q.visit===2);assert.equal(un.time,651);assert.equal(un.reachable,false);assert.equal(dock.time,1620);assert.equal(dock.time-un.time,969);return{wait:969}});
for(let i=1;i<=4;i++){pass(19+i,'第'+i+'岛第二轮完整30秒',()=>{const start=1080+180*(i-1),g=make();live(g,start);assert.equal(g.currentState().station,i);assert.equal(g.currentState().visit,2);assert(g.currentState().docked);live(g,start+29.999);assert(g.currentState().docked);live(g,start+30);assert(!g.currentState().docked);return{start,window:30}});}
pass(24,'五岛30:00无第二完整靠泊窗',()=>{let g=make();live(g,1800);assert(g.currentState().failed);assert(!g.currentState().docked);assert.notEqual(g.currentState().station,5);});
pass(25,'六岛33:00无第二完整靠泊窗',()=>{let g=make();live(g,1980);assert(g.currentState().failed);assert(!g.currentState().docked);assert.notEqual(g.currentState().station,6);});
for(const [id,durations,expected] of [[26,[4,4,8,6,6],22],[27,[4,4,9,6,6],23],[28,[4,6,8,6,6],24],[29,[4,4,11,6,6],25]])pass(id,'展桥/辨齿/送柄/吞钥/撤手预算',()=>{let g=successPrefix({final:false});let pre=durations.slice(0,3).reduce((a,b)=>a+b,0),confirm=1620+expected;assert.equal(pre+durations[3],expected);assert.equal(sign(g,1620+pre,'up',durations[3]).code,'processing');assert.equal(g.currentState().keys[3].confirmedAt,confirm);live(g,confirm+durations[4]);assert.equal(g.cancelPending().code,'no_pending');assert.equal(g.currentState().keysCount,6);assert.equal(g.currentState().keys[3].confirmedAt,confirm);return{signed:confirm,withdraw:confirm+durations[4],budget:1650-confirm-durations[4],scoreRetained:true}});
assert.equal(rows.length,29);console.log(JSON.stringify({passed:rows.length,geometryPayloads,rows}));
