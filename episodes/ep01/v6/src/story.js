/* V5 deterministic residential blocking. The V6.1 script fixes 12:00-12:45 and
 * 30:00. All other wall-clock allocations are rehearsal estimates, not canon.
 * X/Z floor in metres, Y up, no independent per-camera state. */
(function(root,factory){
 const api=factory(typeof module==='object'&&module.exports?require('./layout.js'):root.EP01Layout,typeof module==='object'&&module.exports?require('./space.js'):root.EP01Space,typeof module==='object'&&module.exports?require('./state.js'):root.EP01Game);
 if(typeof module==='object'&&module.exports)module.exports=api;else root.EP01Story=api;
})(globalThis,function(L,S,Game){
 const ids=['aye','zhou','cheng','ji','chen','lin'];
 const names={aye:'阿野',zhou:'周之之',cheng:'程希',ji:'纪衡',chen:'陈默',lin:'林序'};
 const offsets={aye:[-.018,-.036],zhou:[.018,-.036],cheng:[-.018,0],ji:[.018,0],chen:[-.018,.036],lin:[.018,.036]};
 const gm=L.GREEN_MAT,pod=L.POD;
 const A={
  green:[gm.x,gm.z],sofa:[-3.80,.35],desk:[4.08,1.58],cat:[.94,1.59],pod:[pod.x,pod.z],
  lever:[pod.x-.075,1.55],leverFoot:[pod.x-.084,1.55],hook:[pod.x-.075,1.62],
  chip1:[-3.94,.35],chip2:[4.52,1.30],chip3:[1.20,1.68],
  slot:[[-3.772,2.792],[-3.72,2.792],[-3.668,2.792]],key:[-3.72,2.86],lock:[-3.72,2.885],
  cups:[.70,1.32],safeToe:[3.50,1.295],dangerToe:[3.50,1.279]
 };
 const order=['zhou','lin','cheng','ji','aye','chen'];
 const palms=Object.fromEntries(order.map((id,i)=>[id,[-3.72+(i-2.5)*.031,2.942]]));
 const palmFeet=Object.fromEntries(order.map(id=>[id,[palms[id][0],2.950]]));
 const routeToSofa=[S.P.w_green,S.P.w_palm,S.P.w_sofa,A.sofa];
 const routeToDesk=[S.P.w_green,S.P.w_palm,S.P.w_sofa,[-1.30,-.23],[-1.20,.04],S.P.w_table,[-.88,.93],S.P.w_south,S.P.deskNorth,S.P.deskTurn,S.P.w_pod,A.desk];
 const routeToCat=[S.P.w_green,S.P.w_palm,S.P.w_sofa,[-1.30,-.23],[-1.20,.04],S.P.w_table,[-.88,.93],S.P.w_south,A.cat];
 const catDesk=[A.cat,[1.10,.99],S.P.deskNorth,S.P.deskTurn,S.P.w_pod,A.desk];
 const tracks=Object.fromEntries(ids.map(id=>[id,[]]));
 const distances=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]),add=(a,b)=>[a[0]+b[0],a[1]+b[1]],lerp=(a,b,u)=>a.map((v,i)=>v+(b[i]-v)*u);
 function at(id,t){const ar=tracks[id];if(t<=ar[0].t)return {p:ar[0].p.slice(),moving:false,yaw:0};let lo=0,hi=ar.length-1;if(t>=ar[hi].t)return {p:ar[hi].p.slice(),moving:false,yaw:ar[hi].yaw||0};while(hi-lo>1){let j=(lo+hi)>>1;if(ar[j].t<=t)lo=j;else hi=j;}let a=ar[lo],b=ar[hi];if(b.cut)return {p:a.p.slice(),moving:false,yaw:a.yaw||0};let d=distances(a.p,b.p),u=(t-a.t)/(b.t-a.t);return {p:lerp(a.p,b.p,u),moving:d>.0003,yaw:d>.0003?Math.atan2(b.p[0]-a.p[0],b.p[1]-a.p[1]):a.yaw||b.yaw||0,speed:d/(b.t-a.t)};}
 function put(id,t,p,cut=false,yaw=0){let ar=tracks[id],last=ar.at(-1);if(last&&t<last.t-1e-8)throw Error(id+' time decreases '+t+' < '+last.t);if(last&&Math.abs(t-last.t)<1e-8){if(distances(last.p,p)<1e-8)return;throw Error('two moves at same time '+id+' '+t);}ar.push({t,p:p.slice(),cut,yaw});}
 function go(id,t0,t1,path){let last=tracks[id].at(-1);if(last.t<t0)put(id,t0,last.p);let pts=[last.p,...path];let ds=pts.slice(1).map((b,i)=>distances(pts[i],b)),len=ds.reduce((a,b)=>a+b,0);if(!len){put(id,t1,last.p);return;}
 let d=0;for(let i=1;i<pts.length;i++){d+=ds[i-1];if(ds[i-1]>.000001)put(id,t0+(t1-t0)*d/len,pts[i]);}
 }
 function group(t0,t1,path,chosen=ids){for(let id of chosen)go(id,t0,t1,path.map(p=>add(p,offsets[id])));}
 // Local motion: a 5 mm grid and the real static/actor envelopes. Other
 // actors are stationary during each local manoeuvre. Smooth only segments
 // which pass the same 3 mm swept check.
 function goLocal(id,t0,t1,goal){
  const start=at(id,t0).p,others=ids.filter(k=>k!==id).map(k=>at(k,t0).p);
  const legal=p=>S.legal(p)&&others.every(q=>distances(p,q)>=.026);
  const clear=(a,b)=>{let n=Math.max(1,Math.ceil(distances(a,b)/.003));for(let i=0;i<=n;i++)if(!legal(lerp(a,b,i/n)))return false;return true};
  if(clear(start,goal)){go(id,t0,t1,[goal]);return}
  const d=.005,ox=Math.min(start[0],goal[0])-.14,oz=Math.min(start[1],goal[1])-.14,W=Math.ceil((Math.abs(start[0]-goal[0])+.28)/d)+1,H=Math.ceil((Math.abs(start[1]-goal[1])+.28)/d)+1;
  const coord=k=>[ox+(k%W)*d,oz+Math.floor(k/W)*d],key=(x,z)=>z*W+x;
  let seeds=[];for(let j=0;j<W*H;j++){let p=coord(j);if(distances(p,start)<.017&&clear(start,p))seeds.push(j)}
  const q=seeds.slice(),prev=new Map(seeds.map(k=>[k,-1]));let end=-1;
  for(let head=0;head<q.length;head++){
   const k=q[head],p=coord(k),x=k%W,z=Math.floor(k/W);
   if(distances(p,goal)<.018&&clear(p,goal)){end=k;break}
   for(let dz=-1;dz<=1;dz++)for(let dx=-1;dx<=1;dx++){if(!dx&&!dz||x+dx<0||x+dx>=W||z+dz<0||z+dz>=H)continue;const n=key(x+dx,z+dz);if(!prev.has(n)&&clear(p,coord(n))){prev.set(n,k);q.push(n)}}
  }
  if(end<0)throw Error('no legal local path '+id+' '+t0+' '+goal);
  const path=[goal];while(end>=0){path.push(coord(end));end=prev.get(end)}path.push(start);path.reverse();
  let compact=[],i=0;while(i<path.length-1){let j=path.length-1;while(j>i+1&&!clear(path[i],path[j]))j--;compact.push(path[j]);i=j}go(id,t0,t1,compact);
 }
 const dest=(id,key)=>add(A[key],offsets[id]);
 for(let id of ids)put(id,-11,dest(id,'green'));
 // residential beats only. EP01-01 is a cold-open view of the same event as 08.
 group(0,52,routeToSofa);
 const sofaFeet={cheng:[-3.849,.35],chen:[-3.847,.389],aye:[-3.824,.321]};
 goLocal('cheng',60,63,sofaFeet.cheng);goLocal('chen',64,67,sofaFeet.chen);goLocal('aye',68,71,sofaFeet.aye);
 goLocal('aye',395,397,dest('aye','sofa'));goLocal('chen',397,399,dest('chen','sofa'));goLocal('cheng',399,401,dest('cheng','sofa'));
 // The board/roll is worked at the same end of the sofa; roles are stationary
 // on assigned marks, then approach hand anchors with the native cast solver.
 group(403,477,routeToSofa.slice().reverse());
 group(495,630,routeToDesk);
 // Aye's heel incident is the only scripted dangerous path. He first moves
 // the spool onto legal floor, then the system moves him into the refuge.
 go('aye',652,684,[A.safeToe]);go('aye',688,689.999,[A.dangerToe]);put('aye',690,[pod.x-.027,pod.z],true);
 // Rescue: support poses, same person for forty-five seconds, no interrupted switch.
 goLocal('zhou',704,710,A.leverFoot);goLocal('zhou',712,714,dest('zhou','desk'));
 goLocal('chen',716,720,A.leverFoot);
 // Zhou approaches on the outer side and restrains her urge to help; only Chen touches.
 goLocal('zhou',744,749,[4.239,1.580]);goLocal('zhou',753,758,dest('zhou','desk'));
 // Chen taps the wooden base twice after release, then clears Aye's exit.
 goLocal('chen',767.7,772,dest('chen','desk'));
 // The door opens visibly before Aye walks out, following two taps.
 go('aye',770,773,[[pod.x-.083,1.55],[4.21,1.49]]);goLocal('aye',773,778,dest('aye','desk'));
 group(790,935,routeToDesk.slice().reverse());
 group(1005,1120,routeToCat);
 // Travel from cat station back toward refuge along the safe outer lane.
 group(1410,1488,catDesk);
 goLocal('chen',1490,1496,[pod.x-.098,1.650]);
 goLocal('aye',1497,1503,[pod.x-.098,1.620]);
 goLocal('aye',1545,1550,dest('aye','desk'));goLocal('chen',1550,1556,dest('chen','desk'));
 group(1565,1608,catDesk.slice().reverse());
 group(1631,1750,routeToCat.slice().reverse());
 // One short route from formation to distinct palm marks, separated in X.
 // Sequence is staggered to avoid crossing; all five positions remain distinct.
 const waitingChen=[palms.chen[0],2.990],keyFoot=[-3.72,2.852],handoffLin=[-3.694,2.852],lockFoot=[-3.72,2.892],blockFoot=[palms.chen[0]-.0026,palms.chen[1]];
 const staging=['cheng','ji','aye','chen'];
 for(let i=0;i<staging.length;i++){const id=staging[i],p=id==='chen'?waitingChen:palmFeet[id];goLocal(id,1751+i*1.7,1752.6+i*1.7,p)}
 goLocal('zhou',1758,1759.8,keyFoot);
 goLocal('lin',1760.6,1762.6,handoffLin);
 goLocal('zhou',1763.2,1766,palmFeet.zhou);
 goLocal('lin',1766,1767,lockFoot);
 goLocal('lin',1768,1772,palmFeet.lin);
 // Aye's own shoe, not either borrowed shoe, occludes Chen's circle.
 goLocal('aye',1795.4,1796.9,blockFoot);
 goLocal('aye',1798,1798.55,palmFeet.aye);
 goLocal('chen',1798.6,1799.6,palmFeet.chen);
 // First five marks complete, then Aye clears Chen's sensor at 29:58; the
 // sixth mark is a hand contact, never inferred from standing on the pad.
 const BEATS=[
  ['04','绿垫与退路',-11,-10,'green'],['05','十秒准备',-10,0,'green'],
  ['06','起步与扫地机',0,52,'overview'],['07','沙发底 · 空轴试缝、翻板、首芯',52,403,'under_sofa'],
  ['08','第一枚回垫 / 冷开同一事件',403,495,'green'],['09','书桌斜缝 · 木轴偏移',495,690,'pod'],
  ['10','轴先合法，后跟越线',690,710,'pod'],['11','周之之试压 · 松手归零',710,720,'pod'],
  ['12','陈默连续四十五秒',720,765,'pod'],['13','二芯回垫、杯影',765,1005,'table'],
  ['14','布环与椅脚木刺',1005,1280,'cat'],['15','程希右鞋、纪衡左鞋',1280,1410,'cat'],
  ['16','仅松半指，陈默鞋带被钩',1410,1505,'pod'],['17','先松手 · 解扣 · 第三芯上轴',1505,1631,'cat'],
  ['18','回收、取钥、交钥、插钥、５掌',1631,1798,'green'],['19','陈默本人末掌 30:00',1798,1800,'green']
 ].map(([id,label,start,end,camera])=>({id,label,start,end,camera}));
 function floorHeight(p){let [x,z]=p;if(Math.abs(x-gm.x)<=.18&&Math.abs(z-gm.z)<=.12)return gm.h+.0024;if(Math.abs(x-gm.x)<=gm.w/2&&Math.abs(z-gm.z)<=gm.d/2)return gm.h;if(Math.abs(x+.6)<=8.45/2&&Math.abs(z-.4)<=4.95/2)return .006;return 0;}
 function role(id,t,p){
  let kind='idle',hand=null,target=null;
  if(t<0)kind=id==='zhou'?'signal':'listen';
  if(t>=52&&t<403){
   kind={aye:'kneel',zhou:'hold',cheng:'kneel',ji:'crouch',chen:'kneel',lin:'crouch'}[id];
   if(t>=80&&t<88.3&&id==='cheng'){let u=t<84?0:Math.min(1,(t-84)/4),angle=u*.95;kind=u<.4?'floorPress':'reach';hand='R';target=[-3.87+.022*Math.cos(angle),floorHeight(p)+.009+.022*Math.sin(angle),.35];}
   if(t>=95&&t<330&&id==='chen'){kind='floorPress';hand='R';target=[-3.855,floorHeight(p)+.004,.389];}
   if(t>=100&&t<330&&id==='zhou'){kind='floorPress';hand='R';target=[-3.791,floorHeight(p)+.004,.314];}
   if(t>=100&&t<330&&id==='ji'){kind='floorPress';hand='R';target=[-3.791,floorHeight(p)+.004,.35];}
   if(t>=330&&t<380&&id==='aye'){kind='floorPress';hand='R';target=[-3.82,floorHeight(p)+.005,.329];}
  }
  if(t>=480&&t<495)kind='prone';
  if(t>=652&&t<690)kind=id==='aye'?'push':'hold';
  if(t>=690&&t<766.75&&id==='aye'){kind='reach';hand='R';target=[pod.x-.041,.021+(t>=759?.001*Math.sin((t-759)*2):0),pod.z];}
  if(t>=710&&t<712&&id==='zhou'||t>=720&&t<=765.12&&id==='chen'){kind='kneelPress';hand='R';target=[A.lever[0],.016,A.lever[1]];}
  if(id==='zhou'&&t>=749&&t<753){const u=Math.sin(Math.PI*Math.max(0,Math.min(1,(t-749)/4)));kind='kneel';hand='R';target=[4.247+.008*u,.017,1.576-.008*u];}
  if(id==='chen'&&t>765.12&&t<767.7){const a=t-765.12,contact=Math.max(0,1-Math.abs(a-.65)/.18,1-Math.abs(a-1.63)/.18);kind='kneelPress';hand='R';target=[4.274,.012-.006*contact,1.556];}
  if(t>=1120&&t<1280){kind=id==='ji'?'floorPress':id==='lin'?'point':'listen';if(id==='ji'){hand='R';target=[.967,floorHeight(p)+.004,1.59];}}
  if(t>=1280&&t<1410){
    kind=['cheng','ji','aye'].includes(id)?'floorPress':'idle';
    if(id==='cheng'&&t<1370||id==='ji'&&t>=1305&&t<1311||id==='aye'&&t>=1370){hand='R';target=[p[0]+.006,floorHeight(p)+.004,p[1]-.004];}
  }
  if(t>=1496&&t<1545&&id==='chen'){kind='floorPress';hand='L';target=[p[0]+.005,.009,p[1]-.004];if(t>=1503&&t<1518){kind='reach';target=[pod.x-.098,.020,1.637];}}
  if(t>=1503&&t<1545&&id==='aye'){kind='floorPress';hand='R';target=[A.hook[0]-.012,.010,A.hook[1]];if(t<1518){kind='reach';target=[pod.x-.098,.020,1.637];}}
  if(t>=1608&&t<1631&&['aye','chen'].includes(id)){kind='floorPress';hand='R';target=[p[0]+.009,floorHeight(p)+.004,p[1]];}
  if(t>=1759.8&&t<1760.35&&id==='zhou'){kind='floorPress';hand='R';target=[A.key[0],gm.h+.004,A.key[1]];}
  if(t>=1762.6&&t<1763.2&&['zhou','lin'].includes(id)){kind='reach';hand='R';target=[-3.707,gm.h+.017,2.852];}
  if(t>=1767&&t<1768&&id==='lin'){kind='floorPress';hand='R';target=[A.lock[0],gm.h+.0035,A.lock[1]];}
  if(t>=1796.9&&t<=1798&&id==='aye')kind='idle';
  const palmTime={zhou:1780,lin:1784,cheng:1788,ji:1792,aye:1795,chen:1800}[id];
  if(t>=palmTime-.35&&t<=palmTime+.32){kind='floorPress';hand='R';target=[palms[id][0],gm.h+.003,palms[id][1]];}
  return{kind,hand,target};
 }
 function interval(a,b,t,t0,t1){return lerp(a,b,Math.max(0,Math.min(1,(t-t0)/(t1-t0))));}
 function convoy(t){let p=at('zhou',t).p;return [p[0]-offsets.zhou[0],p[1]-offsets.zhou[1]];}
 function propSpool(t){
  const g=A.green,so=A.sofa,desk=A.desk,cat=A.cat,safe=[3.50,1.335],slot=[-3.94,.35],mouth=[-3.82,.35];
  if(t<52)return convoy(t);
  if(t<58)return interval(so,mouth,t,52,58);if(t<110)return mouth;
  if(t<126)return interval(mouth,slot,t,110,126);
  if(t<144)return interval(slot,mouth,t,126,144);
  if(t<280)return mouth;
  if(t<300)return interval(mouth,slot,t,280,300);
  if(t<330)return interval(slot,mouth,t,300,330);
  if(t<380)return mouth;if(t<403)return interval(mouth,so,t,380,403);
  if(t<477)return convoy(t);
  if(t<495)return g;
  if(t<630)return convoy(t);
  if(t<652)return desk;
  if(t<678)return interval(desk,safe,t,652,678);
  if(t<775)return safe;
  if(t<790)return interval(safe,desk,t,775,790);
  if(t<935)return convoy(t);
  if(t<1005)return g;
  if(t<1120)return convoy(t);
  if(t<1608)return cat;
  if(t<1630)return interval(cat,[1.10,1.68],t,1608,1618);
  if(t<1631)return interval([1.10,1.68],cat,t,1630,1631);
  if(t<1750)return convoy(t);
  return g;
 }
 function propsAt(t){
  const spool=propSpool(t);
  const chip=(i,source,pick,take,done)=>{
    if(t>=done)return A.slot[i-1];if(t>=done-3)return interval(spool,A.slot[i-1],t,done-3,done);if(t<pick)return source;
    if(t<take)return interval(source,spool,t,pick,take);return spool;
  };
  return{spool,chips:[chip(1,A.chip1,300,330,480),chip(2,A.chip2,777,790,938),chip(3,A.chip3,1613,1618,1755)]};
 }
 const catRoute=[[1.20,1.68],[.92,2.72],[-.30,3.12],[-1.5,3.46],[-2.85,3.46],[-3.70,2.83]];
 const sofaPaw=[-3.790,.386],sofaCatPath=[...catRoute,[-3.56,2.15],[-3.55,1.10],[-3.59,.63],sofaPaw],sofaGreen=sofaCatPath.slice(catRoute.length-1).reverse();
 function catTransit(t,t0,t1,path){
   let u=Math.max(0,Math.min(1,(t-t0)/(t1-t0))),ds=path.slice(1).map((b,i)=>distances(path[i],b)),total=ds.reduce((a,b)=>a+b,0),d=u*total;
   for(let i=0;i<ds.length;i++){if(d<=ds[i]||i===ds.length-1){let a=path[i],b=path[i+1];return {p:lerp(a,b,d/ds[i]),yaw:Math.atan2(b[1]-a[1],a[0]-b[0]),moving:true};}d-=ds[i];}
 }
 function catAt(t){
   if(t<35||t>=535)return {p:catRoute[0],yaw:0,moving:false};
   if(t<88)return catTransit(t,35,88,sofaCatPath);
   if(t<403)return {p:sofaPaw,yaw:-Math.PI/2,moving:false,pressRise:.0042};
   // Back clear of the sofa before turning; no body sweep through upholstery.
   if(t<407)return {p:interval(sofaPaw,[-3.52,.66],t,403,407),yaw:-Math.PI/2,moving:true,reverse:true};
   if(t<409)return {p:[-3.52,.66],yaw:-Math.PI/2+Math.PI*(t-407)/2,moving:true};
   if(t<480)return catTransit(t,409,480,[[-3.52,.66],...sofaGreen.slice(2)]);
   if(t<495)return {p:catRoute.at(-1),yaw:0,moving:false};
   return catTransit(t,495,535,catRoute.slice().reverse());
 }
  const ruleEvents=[
  [480,'deliverChip',1,'aye'],[690,'crossLine','aye'],[710,'pressRescue','zhou'],[712,'releaseRescue'],[720,'pressRescue','chen'],
  [938,'deliverChip',2,'cheng'],[1755,'deliverChip',3,'cheng'],[1760,'takeKey','zhou'],[1763,'transferKey','zhou','lin'],[1767,'insertKey','lin'],
  [1780,'pressPalm','zhou'],[1784,'pressPalm','lin'],[1788,'pressPalm','cheng'],[1792,'pressPalm','ji'],[1795,'pressPalm','aye'],[1800,'pressPalm','chen']
 ];
 function ruleAt(t){let g=new Game();g.startPrep();if(t<0){g.tick(t+11);return g.getState()}g.tick(11);let last=0;
  for(let [when,op,...params] of ruleEvents){if(when>t)break;g.tick(when-last);last=when;let result=g[op](...params);if(!result.ok)throw Error('replay rule rejected '+when+' '+op+' '+result.reason);}
  if(t>last)g.tick(t-last);return g.getState()
 }
 function sample(t){
  t=Math.max(-11,Math.min(1800,t));
  const rule=ruleAt(t);
  const players=Object.fromEntries(ids.map(id=>{const q=at(id,t);const roleState=role(id,t,q.p);return[id,{...q,...roleState,kind:q.moving?'walk':roleState.kind,y:floorHeight(q.p),out:!!rule.out[id],charges:id==='cheng'?(t>=980?0:t>=110?1:2):id==='ji'?(t>=1150?1:2):2}];}));
  const bits=rule.chips,key=!rule.keyReady?'hidden':rule.keyInserted?'inserted':rule.keyTakenBy||'ready';
  const rescue=rule.rescue.active?45-rule.rescue.progress:t>=765&&t<790?0:45;
  const beat=BEATS.find(b=>t>=b.start&&t<b.end)||BEATS.at(-1);
  return {t,beat,players,rule,cat:catAt(t),props:propsAt(t),chips:bits,key,rescue,rescueActive:rule.rescue.active,podState:rule.outCount?'closed':t>=765&&t<766?'green-open':'open',palms:order.map(id=>rule.palms[id]!==null),phase:rule.phase,
    flip:t<84?0:t<88?(t-84)/4:t<398?1:0,
    paw:t>=476&&t<495?.75+.2*Math.sin((t-476)*.7):t<1405?0:t<1530?.12:t<1611?.12:t<1613?.12+.88*(t-1611)/2:1,
    shoe:{chengR:t>=1288&&t<1630?'loan':'owner',jiL:t>=1305&&t<1632?'loan':'owner',chenL:t>=1496&&t<1545?'caught':'owner'},
    spool:t<50?'green':t<403?'sofa':t<477?'return1':t<630?'deskTransit':t<684?'desk':t<765?'safe':t<935?'return2':t<1120?'catTransit':t<1630?'cat':'return3'
  };
 }
 return{ids,names,offsets,anchors:A,palms,palmFeet,order,tracks,beats:BEATS,sample,at,floorHeight,routeToSofa,routeToDesk,routeToCat,catDesk,propSpool,propsAt,catAt,catRoute,ruleEvents,ruleAt};
});
