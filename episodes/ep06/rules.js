import {tradeClock,soldCount,gates,way,launch,legal,dist,seat} from './route.js';
export const cast=['周之之','阿野','程希','陈默','林序','纪衡'];
export const height=[1.72,1.84,1.62,1.77,1.79,1.81];
export const tideSeconds=720; // Rehearsal setting only. V7.4.2 specifies a level, no fixed time.
export const script=[
 [0,'left','chair','把第一张椅子往里挪'],
 [0,'mid','chair','收进中间的椅子'],
 [0,'right','chair','让出过道'],
 [0,'promise','promise','与摊主按印，接下整船摆凳'],
 [1,'basket','loan','借筐，双方按印'],
 [2,'dream','ask','问婆婆想修什么梦'],
 [0,'chair','meet','站到窄船东头'],
 [5,'swap','swap','置换对岸空凳'],
 [5,'pawn','pawn','抵押自己的隔窗击掌'],
 [3,'repair','repair','翻转垫片，交摊主试秤'],
 [4,'map','maps','卖出最后一张双面渡口图'],
 [0,'bench','bench','摆好客船最后一条凳，履约取票'],
 [1,'pier','winch','摇升接货斗，取满筐'],
 [1,'basket','give','交货还筐，领委托票'],
 [2,'dream','steam','留住热汽，等婆婆夹起饭'],
 [0,'book','joint','递出两票，只签周之之'],
 [0,'wait','leave','让出票簿，退回岸边'],
 [1,'book','sign','拿回自己的票，亲笔登记'],
 [1,'ladder','leave','回水尺旁收绳'],
 [2,'book','sign','递票并亲笔登记'],
 [2,'mirror','leave','到廊前等候'],
 [3,'book','buy','十枚梦币换船票'],
 [3,'book','sign','亲笔登记'],
 [3,'return','leave','收好余纸，退到右侧'],
 [4,'book','buy','十枚梦币换船票'],
 [4,'book','sign','亲笔登记'],
 [4,'sign','leave','让出最后一行'],
 [5,'book','buy','付十枚梦币，按住最后一枚'],
 [5,'book','sign','签下第六个名字，翻簿验账'],
 [0,'greet','handshake','举手等击掌，看纪衡怎样回应'],
 [5,'see','show','展开两道折痕的押条'],
 [0,'support','support','看清背面的秤铺印记'],
 [4,'scale','watch','双手接稳秤杆和秤砣'],
 [4,'drain','drain','离秤两步，回头倒掉鞋里的水'],
 [5,'counter','take','亲手取走存根'],
 [0,'witness','witness','跟到当铺柜侧，等纪衡自己决定'],
 [5,'pawn','compare','试对两联撕口'],
 [5,'pawn','flip','翻面，合拢毛边'],
 [5,'pawn','redeem','亲口赎回，核销两联'],
 [5,'pane','board','入舱，停在玻璃内侧'],
 [0,'west','atGate','从西闸登船，等水到线'],
 [0,'pass','pass','沿舱外窄道走出窗框'],
 [5,'pane','hand','向旁挪半掌，贴上玻璃'],
 [0,'outer','touch','折回，隔窗击掌'],
 [0,'exit','end','两只小指慢慢错开']
];
export const startState=()=>({
 figures:false,action:'',actionTime:0,greeting:null,showSlip:false,sealBack:false,people:launch.map(p=>[...p]),yaw:cast.map(()=>Math.PI),stride:cast.map(()=>0),coins:cast.map(()=>0),tickets:cast.map(()=>false),charges:cast.map(()=>0),names:[],
 day:false,started:false,prep:0,elapsed:0,tide:0,gate:0,closed:false,won:false,loan:0,promise:0,
 pawn:false,redeemed:false,lost:false,chairs:0,hoist:0,swap:false,steam:false,repaired:false,maps:false,bought:false,
 watching:false,watch:0,tradeTime:0,sold:0,stub:false,flipped:false,seated:false,index:0,beat:'',hand:false,touch:false,end:false
});
export function start(s){if(s.started)return false;s.started=true;s.prep=13;return true}
export function next(s){return s.started&&!s.prep&&!s.end&&(!s.closed||s.boarded)?script[s.index]:undefined}
export function settle(s){
 if(!s.closed&&cast.every(n=>s.names.includes(n))&&s.loan!==2&&s.promise!==2)s.won=true;
 return s.won
}
const present=(s,i,p)=>dist(s.people[i],way[p])<=.001;
function open(s){return s.started&&!s.prep&&!s.closed}
export function sign(s,i,owner=i){
 if(!open(s)||i!==owner||!s.tickets[i]||!present(s,i,'book')||s.names.includes(cast[i]))return false;
 s.tickets[i]=false;s.names.push(cast[i]);settle(s);return true
}
export function buy(s,i){
 if(!open(s)||!present(s,i,'book')||s.coins[i]<10||s.tickets[i]||s.names.includes(cast[i]))return false;
 s.coins[i]-=10;s.tickets[i]=true;if(i===5)s.bought=true;return true
}
export function stamp(s,id,both){
 if(!open(s)||!['loan','promise'].includes(id)||s[id]>=2||s.won)return false;
 s[id]=both?2:1;return true
}
export function clearDebt(s,id){
 if(!open(s)||!['loan','promise'].includes(id)||s[id]!==2)return false;
 s[id]=3;settle(s);return true
}
function updateTrades(s,dt){
 s.tradeTime=tradeClock(s,dt);
 s.sold=soldCount(s);
 s.seated=s.tradeTime>=63.7&&s.tradeTime<168.34;
}
export function release(s){
 if(!s.watching)return false;
 updateTrades(s,0);
 s.watching=false;s.watch=0;s.grips=false;s.inspectTimer=false;s.watchShot=null;s.beat='离开秤位，沙漏归零';return true
}
export function close(s){
 if(s.closed||!open(s))return false;
 // The optional wait only accelerates the tide. The same two people
 // waiting in the same places also board when the water rises naturally.
 if(next(s)?.[2]==='atGate'&&s.inside&&s.redeemed&&present(s,0,'west')&&present(s,5,'pane')){
  s.boarded=true;s.index++;s.action='atGate';s.actionTime=0;
 }
 // Lock transactions immediately. A walker under a lintel finishes one
 // safety step on this same plank before any of the gates descend.
 const sidestep=[];
 for(const [actor,[x,z]] of s.people.entries()){
  if(Math.abs(z-1)>=.5||!gates.some(g=>Math.abs(g-x)<=.33))continue;
  const dest=z<=1?.49:1.51;
  sidestep.push({actor,z,dest})
 }
 if(sidestep.length){s.sidestep=sidestep;s.clearance=.38}
 s.closed=true;s.closing=false;s.tide=1;release(s);s.lost=s.pawn&&!s.redeemed;
 s.beat=s.won?(s.lost?'胜局保留，记忆永久留在集市':'闸板落下，六行蓝字都还在'):'闭市，未能在水到线前完成亲登和清账';
 return true
}
export function advance(s,dt){
 if(!s.started||!(dt>0))return;
 if(s.prep>0){
  const d=Math.min(s.prep,dt);s.prep-=d;dt-=d;
  if(s.prep>0)return;
  s.charges.fill(2);s.beat='长音起，六人零币开市'
 }
 s.actionTime+=dt;
 // Customers already at the scale finish their walk even after an
 // interruption. No new sale starts until the watch reaches its cue.
 if(s.tradeTime>0)updateTrades(s,dt);
 if(s.greeting!=null)s.greeting=Math.min(3,s.actionTime);
 if(s.closed){
  if(s.clearance>0){
   const move=Math.min(s.clearance,dt);dt-=move;s.clearance-=move;
   const fraction=1-s.clearance/.38,f=fraction*fraction*(3-2*fraction);
   for(const {actor,z,dest} of s.sidestep){
    const old=s.people[actor][1],w=z+(dest-z)*f;
    s.stride[actor]+=Math.abs(w-old);s.people[actor]=[s.people[actor][0],w]
   }
  }
  s.gate=Math.min(3,s.gate+dt*.92);return
 }
 s.elapsed=Math.min(tideSeconds,s.elapsed+dt);s.tide=s.elapsed/tideSeconds;
 if(s.loaded)s.hoist=Math.min(1,s.hoist+dt*.52);
 if(s.tide>=1){close(s);return}
 if(s.watching){
  if(!present(s,4,'scale')||!s.grips){release(s);return}
  s.watch=Math.min(180,s.watch+dt);
  updateTrades(s,0);
  // At sixty seconds the customer has yet to take the fish. The seated
  // flag follows actual contact with the seat, not the start of the turn.
  s.yaw[5]=s.tradeTime>=60&&s.tradeTime<169.88?0:Math.PI;
  if(s.watch>=180){s.seated=false;s.watching=false;s.grips=false;s.index++;s.beat='掌柜接回秤，存根留在柜沿'}
  else if(s.watch>=172)s.beat='林序　哎！还八秒。';
  else if(s.tradeTime>s.watch+.01)s.beat='沙漏重新计时。已成交 '+s.sold+' 笔，林序仍须连续看秤。';
  else if(s.watch>=169)s.beat='纪衡伸手要接，秤杆还在林序手里。';
  else if(s.watch>=126)s.beat='最后一篮鱼提走了。水还在涨，秤还不能放。';
  else if(s.watch>=119)s.beat='水爬上一级台阶，周之之的鞋始终没挪开。';
  else if(s.watch>=69)s.beat='周之之用鞋尖稳住凳子的另一头。';
  else if(s.watch>=65)s.beat='旧日历折了两折，凳脚还是响。';
  else if(s.watch>=62.5)s.beat='顾客接过鱼，纪衡这才坐下。';
  else if(s.watch>=60)s.beat='纪衡还站着。林序　四斤二两。';
  else if(s.watch>=54)s.beat='林序脚后跟把凳子一点点蹭到纪衡身后。';
  else if(s.watch<3)s.beat='掌柜松手，沙漏翻转。鱼篮的水溅到了林序鞋上。';
  else s.beat='林序双手看秤，移步或松手即归零'
 }
}
// Let the operation reach its physical endpoint before enabling another move.
// The tide advances throughout. A failed or interrupted watch has no grace period.
const duration={steam:2.15,chair:.85,winch:3.25,bench:1.15,swap:.6,repair:1.52,maps:1.13,pawn:1.16,
 joint:1.25,buy:1.18,sign:1.25,handshake:3,show:1,support:1.35,take:.65,flip:.91,drain:2.15,witness:.68,redeem:3.42,hand:.55,touch:.75};
export function playingBeat(s){return !s.end&&(s.boarded&&s.closed&&s.gate<3||(!s.closed||s.boarded)&&s.actionTime<(duration[s.action]||0))}
export function act(s,i,id){
 const a=next(s);if(!a||playingBeat(s)||s.watching||s.closing||i!==a[0]||id!==a[2]||!present(s,i,a[1]))return false;
 let msg=a[3];
 switch(id){
  case 'chair': s.chairs++;break;
  case 'promise':case 'loan':if(!stamp(s,id,true))return false;break;
  case 'ask':msg='婆婆　别让饭凉得那么快。';break;
  case 'swap':{
   if(s.won||s.charges[i]<1||s.swap)return false;
   const target=seat(s);
   if(dist(target,s.people[i])>10||!legal(...target,{...s,hideSeat:true},i)
      ||!legal(...s.people[i],{...s,hideSeat:true},i))return false;
   s.charges[i]--;s.people[i]=[...target];s.swap=true;msg='空凳留在周之之身边，纪衡抵达当铺一岸';break
  }
  case 'pawn':s.pawn=true;s.coins[i]+=10;msg='纪衡忘了隔窗击掌，周之之仍然记得。';break;
  case 'repair':s.repaired=true;s.coins[i]+=10;break;
  case 'maps':s.maps=true;s.coins[i]+=10;break;
  case 'bench':if(!clearDebt(s,'promise'))return false;s.tickets[i]=true;break;
  case 'winch':s.loaded=true;break;
  case 'give':if(!s.loaded||s.hoist!==1||!clearDebt(s,'loan'))return false;s.tickets[i]=true;break;
  case 'steam':s.steam=true;s.tickets[i]=true;break;
  case 'buy':if(!buy(s,i))return false;break;
  case 'joint':if(!s.tickets[1]||!sign(s,i))return false;msg='船工　他手呢？第二行仍空着。';break;
  case 'sign':if(!sign(s,i))return false;if(s.won)msg='六行蓝字，借诺两清。挑战成功。纪衡的押条仍在口袋里。';break;
  case 'handshake':
   if(!s.won||!present(s,5,'book'))return false;
   s.greeting=0;s.yaw[5]=0;s.yaw[0]=Math.PI;msg='周之之举手等击掌，纪衡却握了两下。';break;
  case 'show':s.showSlip=true;msg='纪衡　刚才你一伸手，我就觉得我得干点儿什么。';break;
  case 'support':if(!s.showSlip||!present(s,5,'see'))return false;s.sealBack=true;msg='周之之把押条翻过来，背后印着秤铺的记号。';break;
  case 'watch':if(!s.won||!s.pawn)return false;s.showSlip=false;s.sealBack=false;s.action='watch';s.actionTime=0;s.grips=true;s.watching=true;s.beat='掌柜松手，沙漏从零起算';return true;
  case 'drain':if(s.watch!==180)return false;
   s.yaw[4]=2.12;msg='林序倒了倒鞋里的水。下回……挑个不卖鱼的。';break;
  case 'take':if(s.watch!==180||!s.pawn)return false;s.stub=true;break;
  case 'witness':if(!s.stub)return false;
   s.yaw[0]=-2.22;msg='周之之把柜前的位置让给纪衡。';break;
  case 'compare':if(!s.stub)return false;s.mismatch=true;msg='第一次没对上。翻过来，再看撕口。';break;
  case 'flip':if(!s.mismatch)return false;s.flipped=true;break;
  case 'redeem':if(!s.stub||!s.flipped||i!==5||!s.pawn||s.closed)return false;s.redeemed=true;msg='纪衡　师傅。赎。';break;
  case 'board':s.inside=true;break;
  case 'atGate':
   if(!s.inside||!s.redeemed||!present(s,5,'pane'))return false;
   s.boarded=true;s.closing=true;msg='两人已经上船，等水到线。';break;
  case 'pass':
   if(!s.boarded||!s.closed||s.gate<3||!present(s,5,'pane'))return false;
   msg='她举起手，没有拍，走出了窗框。';break;
  case 'hand':s.hand=true;break;
  case 'touch':if(!s.hand||!present(s,5,'pane'))return false;s.touch=true;msg='啪。周之之　算。';break;
  case 'end':s.end=true;s.touch=false;s.hand=false;msg='小指错开，隔窗击掌的记忆留了下来。';break;
 }
 s.action=id;s.actionTime=0;
 if(id!=='handshake')s.greeting=null;
 s.beat=msg;s.index++;return true
}
