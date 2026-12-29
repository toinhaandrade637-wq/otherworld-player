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
  cups:[.70,1.32],catHook:[1.50,1.64],catPaw:[1.216,1.690],safeToe:[3.50,1.295],dangerToe:[3.50,1.279]
 };
 const order=['zhou','lin','cheng','ji','aye','chen'];
 const palms=Object.fromEntries(order.map((id,i)=>[id,[-3.72+(i-2.5)*.031,2.942]]));
 const palmFeet=Object.fromEntries(order.map(id=>[id,[palms[id][0],2.950]]));
 const routeToSofa=[S.P.w_green,S.P.w_palm,S.P.w_sofa,A.sofa];
 const routeToDesk=[S.P.w_green,S.P.w_palm,S.P.w_sofa,[-1.30,-.23],[-1.20,.04],S.P.w_table,[-.88,.93],S.P.w_south,S.P.deskNorth,S.P.deskTurn,S.P.w_pod,A.desk];
 const routeToCat=[S.P.w_green,S.P.w_palm,S.P.w_sofa,[-1.30,-.23],[-1.20,.04],S.P.w_table,[-.88,.93],S.P.w_south,A.cat];
 const cupWait=[.62,1.40];
 const catDesk=[A.cat,[1.10,.99],S.P.deskNorth,S.P.deskTurn,S.P.w_pod,A.desk];
 const tracks=Object.fromEntries(ids.map(id=>[id,[]]));
 const distances=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]),add=(a,b)=>[a[0]+b[0],a[1]+b[1]],lerp=(a,b,u)=>a.map((v,i)=>v+(b[i]-v)*u);
 // Arc length is accumulated per actor, not inferred from the global clock.
 // The shared original rig receives metre-distance driven gait phase later.
 function at(id,t){const ar=tracks[id];if(t<=ar[0].t)return {p:ar[0].p.slice(),moving:false,yaw:ar[0].yaw||0,travel:ar[0].travel||0,speed:0};let lo=0,hi=ar.length-1;if(t>=ar[hi].t)return {p:ar[hi].p.slice(),moving:false,yaw:ar[hi].yaw||0,travel:ar[hi].travel||0,speed:0};while(hi-lo>1){let j=(lo+hi)>>1;if(ar[j].t<=t)lo=j;else hi=j;}let a=ar[lo],b=ar[hi];if(b.cut)return {p:a.p.slice(),moving:false,yaw:a.yaw||0,travel:a.travel||0,speed:0};let d=distances(a.p,b.p),u=(t-a.t)/(b.t-a.t),first=lo,last=hi;
  if(d>.0003)while(first>0&&!ar[first].cut&&distances(ar[first].p,ar[first-1].p)>.0003)first--;
  if(d>.0003)while(last+1<ar.length&&!ar[last+1].cut&&distances(ar[last+1].p,ar[last].p)>.0003)last++;
  return {p:lerp(a.p,b.p,u),moving:d>.0003,yaw:d>.0003?Math.atan2(b.p[0]-a.p[0],b.p[1]-a.p[1]):a.yaw||0,speed:d/(b.t-a.t),travel:(a.travel||0)+d*u,motionOrigin:ar[first].travel||0,motionLimit:ar[last].travel||0,motionStart:ar[first].t,segmentStart:a.t,segmentEnd:b.t};}
 // Deterministic metrical lookup for a planted foot. Equal travel knots
 // represent waiting or the rules' only transfer; never interpolate a cut.
 function atTravel(id,d){
  const ar=tracks[id];d=Math.max(0,Math.min(ar.at(-1).travel||0,d));
  let lo=0,hi=ar.length-1;
  while(lo+1<hi){let k=(lo+hi)>>1;if((ar[k].travel||0)<=d+1e-10)lo=k;else hi=k;}
  while(hi<ar.length-1&&((ar[hi].travel||0)-(ar[lo].travel||0)<1e-8||ar[hi].cut)){lo=hi;hi++;}
  const a=ar[lo],b=ar[hi],len=(b.travel||0)-(a.travel||0),u=len>1e-8&&!b.cut?Math.max(0,Math.min(1,(d-(a.travel||0))/len)):0;
  let p=lerp(a.p,b.p,u),t=a.t+(b.t-a.t)*u,dir=distances(a.p,b.p)>.0003?Math.atan2(b.p[0]-a.p[0],b.p[1]-a.p[1]):a.yaw||0;
  return {p,t,y:actorHeight(id,t,p),yaw:dir};
 }
 function put(id,t,p,cut=false,yaw=0){let ar=tracks[id],last=ar.at(-1);if(last&&t<last.t-1e-8)throw Error(id+' time decreases '+t+' < '+last.t);if(last&&Math.abs(t-last.t)<1e-8){if(distances(last.p,p)<1e-8)return;throw Error('two moves at same time '+id+' '+t);}let gap=last&&!cut?distances(last.p,p):0;ar.push({t,p:p.slice(),cut,yaw:gap>.000001?Math.atan2(p[0]-last.p[0],p[1]-last.p[1]):last?.yaw??yaw,travel:(last?.travel||0)+gap});}
 function go(id,t0,t1,path){let last=tracks[id].at(-1);if(last.t<t0)put(id,t0,last.p);let pts=[last.p,...path];let ds=pts.slice(1).map((b,i)=>distances(pts[i],b)),len=ds.reduce((a,b)=>a+b,0);if(!len){put(id,t1,last.p);return;}
 let d=0;for(let i=1;i<pts.length;i++){d+=ds[i-1];if(ds[i-1]>.000001)put(id,t0+(t1-t0)*d/len,pts[i]);}
 }
 // Multi-person blocking: preserve the surveyed path and exact end marks,
 // but independently time each actor. Check the entire continuous relative
 // segment (not just frames) before accepting a lead, lag or brief stop.
 function samplePlan(knots,t){let a=knots[0];for(let b of knots.slice(1)){if(t<=b.t)return lerp(a.p,b.p,(t-a.t)/(b.t-a.t));a=b;}return a.p;}
 function pairGap(a,b){const times=[...new Set([...a,...b].map(v=>v.t))].sort((x,y)=>x-y);let min=Infinity;for(let k=1;k<times.length;k++){const o=samplePlan(a,times[k-1]),p=samplePlan(a,times[k]),q=samplePlan(b,times[k-1]),r=samplePlan(b,times[k]),x=o[0]-q[0],z=o[1]-q[1],vx=p[0]-r[0]-x,vz=p[1]-r[1]-z,ss=vx*vx+vz*vz,u=ss?Math.max(0,Math.min(1,-(x*vx+z*vz)/ss)):0;min=Math.min(min,Math.hypot(x+vx*u,z+vz*u));}return min;}
 const groupAudit=[];
 function group(t0,t1,path,chosen=ids){
  let plans={},base={},rank={aye:0,zhou:1,cheng:3,ji:2,chen:5,lin:4},len=t1-t0;
  const make=(id,lead,lag,wave,stop=0)=>{let pts=[tracks[id].at(-1).p,...path.map(p=>add(p,offsets[id]))].filter((p,i,a)=>!i||distances(p,a[i-1])>.000001),ds=pts.slice(1).map((b,i)=>distances(pts[i],b)),total=ds.reduce((a,b)=>a+b,0),r=[{t:t0,p:pts[0]}],from=t0+lag,to=t1-lead;let travelled=0;
   if(lag>1e-7)r.push({t:from,p:pts[0]});for(let i=1;i<pts.length;i++){travelled+=ds[i-1];const u=travelled/total;let at=from+(to-from-stop)*u+wave*Math.sin(u*Math.PI*2);if(stop&&i>1)at+=stop; if(at<=r.at(-1).t)throw Error('group time '+id);r.push({t:at,p:pts[i]});if(stop&&i===1)r.push({t:at+stop,p:pts[i]});}
   if(r.at(-1).t<t1-1e-8)r.push({t:t1,p:pts.at(-1)});return r;};
  // A real pause after the first walkway bend, no displacement during it.
  const stop=t0===0?1.2:0;
  for(let id of chosen)base[id]=plans[id]=make(id,0,0,0,stop);
  for(let id of chosen){const k=rank[id],sign=k%2?1:-1;let pick=null;
    for(let scale of [1,.7,.45,.25,.12,0]){try{let trial=make(id,scale*(5-k)*.16,scale*k*.22,sign*scale*(.35+.09*k),stop);if(chosen.every(other=>other===id||pairGap(trial,plans[other])>=.026)&&trial.slice(1).every((b,i)=>distances(b.p,trial[i].p)/(b.t-trial[i].t)<=.18)){pick=trial;break;}}catch(_){}}
    if(pick)plans[id]=pick;
  }
  let min=Infinity;for(let i=0;i<chosen.length;i++)for(let j=0;j<i;j++)min=Math.min(min,pairGap(plans[chosen[i]],plans[chosen[j]]));
  for(let id of chosen)for(let v of plans[id])put(id,v.t,v.p);
  groupAudit.push({start:t0,end:t1,minClearance:min,timing:chosen.map(id=>({id,firstMotion:plans[id].find((k,i)=>i&&distances(k.p,plans[id][0].p)>.000001)?.t,lastArrival:plans[id].find(k=>distances(k.p,plans[id].at(-1).p)<1e-8)?.t}))});
 }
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
 goLocal('cheng',60,63,sofaFeet.cheng);goLocal('chen',64,67,sofaFeet.chen);goLocal('aye',68,70.6,sofaFeet.aye);
 // Lin clears the physical front paw footprint before it presses the ramp.
 // Keep the pre-existing live entry marks at t=71 untouched.
 goLocal('lin',73,76,[-3.825,.438]);
 goLocal('aye',395,397,[-3.86,.28]);/* Chen stays outside the paw until the cat withdraws. */goLocal('cheng',399,401,dest('cheng','sofa'));
 // The board/roll is worked at the same end of the sofa; roles are stationary
 // on assigned marks, then approach hand anchors with the native cast solver.
 // Leave the actual paw footprint empty through withdrawal. Re-form only
 // after its toe marker has moved back, then tow the chip to the mat.
 goLocal('aye',406.1,407,dest('aye','sofa'));
 goLocal('chen',407.1,408,dest('chen','sofa'));
 goLocal('lin',408.1,409.1,dest('lin','sofa'));
 group(409.2,477,routeToSofa.slice().reverse());
 // Carrier reaches the actual recess, pauses through the cat reaction,
 // then restores the route formation before the next trip.
 const slotFeet=[[-3.772,2.810],[-3.72,2.810],[-3.668,2.810]];
 goLocal('aye',477.15,479.0,slotFeet[0]);
 goLocal('aye',492,494.2,dest('aye','green'));
 group(495,630,routeToDesk);
 // Aye's heel incident is the only scripted dangerous path. He first moves
 // the spool onto legal floor, then the system moves him into the refuge.
 go('aye',652,684,[A.safeToe]);go('aye',688,689.999,[A.dangerToe]);put('aye',690,[pod.x-.027,pod.z],true);
 // Rescue: support poses, same person for forty-five seconds, no interrupted switch.
 goLocal('zhou',704,709.6,A.leverFoot);goLocal('zhou',712,714,dest('zhou','desk'));
 goLocal('chen',716,719.6,A.leverFoot);
 // Zhou approaches on the outer side and restrains her urge to help; only Chen touches.
 goLocal('zhou',744,749,[4.239,1.580]);goLocal('zhou',753,758,dest('zhou','desk'));
 // Chen taps the wooden base twice after release, then clears Aye's exit.
 goLocal('chen',767.7,772,dest('chen','desk'));
 // The door opens visibly before Aye walks out, following two taps.
 go('aye',770,773,[[pod.x-.027,pod.z+.028],[pod.x-.09,pod.z+.028],[pod.x-.115,pod.z+.028]]);goLocal('aye',773,778,dest('aye','desk'));
 group(790,935,routeToDesk.slice().reverse());
 goLocal('aye',935,935.7,[-3.770,2.824]);
 goLocal('zhou',935.75,936.35,[-3.669,2.824]);
 goLocal('cheng',936.4,937.4,slotFeet[1]);
 goLocal('cheng',939,941.1,dest('cheng','green'));
 goLocal('zhou',941.3,942.1,dest('zhou','green'));
 goLocal('aye',942.2,943,dest('aye','green'));
 // The second ability is a 0.50m maximum line-of-sight action.
 // The cup is metres from the mat in the reference-size room. Stop
 // physically at its wall before the third-chip work rather than
 // burning her charge while she is still on the green plate.
 group(1005,1105,[...routeToCat.slice(0,-1),cupWait]);
 // Cheng has her own clear observation lane; others wait without blocking
 // the real eye ray to the cup wall.
 goLocal('cheng',1105,1108,[.60,1.31]);
 goLocal('cheng',1118,1120,add(cupWait,offsets.cheng));
 group(1120,1128,[cupWait,A.cat]);
 // The ring actually hangs on the left underside support of the pink
 // chair, not in space half a metre from it. Ji arcs in front of the
 // cat's two front paws and returns via the same checked outside lane.
 const ringFoot=[1.482,1.64],ringApproach=[[1.10,1.82],[1.37,1.86],[1.465,1.78],ringFoot];
 goLocal('ji',1128.2,1133,[1.02,1.73]);go('ji',1133,1145.6,ringApproach);
 go('ji',1167,1181,ringApproach.slice(0,-1).reverse().concat([[1.02,1.73]]));goLocal('ji',1181.1,1186,dest('ji','cat'));
 // Travel from cat station back toward refuge along the safe outer lane.
 group(1410,1488,catDesk);
 goLocal('chen',1490,1496,[pod.x-.098,1.650]);
 goLocal('aye',1497,1503,[pod.x-.098,1.622]);
 goLocal('aye',1545,1550,dest('aye','desk'));goLocal('chen',1550,1556,dest('chen','desk'));
 group(1565,1608,catDesk.slice().reverse());
 group(1631,1750,routeToCat.slice().reverse());
 // One short route from formation to distinct palm marks, separated in X.
 // Sequence is staggered to avoid crossing; all five positions remain distinct.
 const waitingChen=[palms.chen[0],2.990],keyFoot=[-3.72,2.852],handoffLin=[-3.694,2.852],lockFoot=[-3.72,2.892],blockFoot=[palms.chen[0]-.0026,palms.chen[1]];
 // Cheng must first reach slot three; only afterwards can her own hand
 // leave the recess and proceed to the palm row. The other actors vacate it.
 goLocal('cheng',1750,1751.9,slotFeet[2]);
 goLocal('ji',1752,1753.4,palmFeet.ji);
 goLocal('aye',1753.5,1754.9,palmFeet.aye);
 goLocal('chen',1755,1756.2,waitingChen);
 goLocal('cheng',1756.3,1757.8,palmFeet.cheng);
 goLocal('zhou',1758,1759.5,keyFoot);
 goLocal('lin',1760.6,1762.3,handoffLin);
 goLocal('zhou',1763.2,1766,palmFeet.zhou);
 goLocal('lin',1766,1766.8,lockFoot);
 goLocal('lin',1768,1772,palmFeet.lin);
 // After Cheng has returned the third chip, she changes back into her own
 // shoe. Aye collects Ji's loan from the mat without walking through Ji;
 // his final pressure-foot anchors remain the same.
 go('aye',1762.2,1764.8,[[-3.674,2.918],[-3.7355,2.918],[-3.7355,2.923]]);
 go('aye',1767.2,1769.3,[[-3.7355,2.918],[-3.674,2.918],palmFeet.aye]);
 // Aye's own shoe, not either borrowed shoe, occludes Chen's circle.
 goLocal('aye',1795.4,1796.9,blockFoot);
 goLocal('aye',1798,1798.55,palmFeet.aye);
 goLocal('chen',1798.6,1799.6,palmFeet.chen);
 // First five marks complete, then Aye clears Chen's sensor at 29:58; the
 // sixth mark is a hand contact, never inferred from standing on the pad.
 const BEATS=[
  ['04','绿垫与退路',-11,-10,'green_slots'],['05','十秒准备',-10,0,'green_slots'],
  ['06','起步与扫地机',0,52,'overview'],['07','沙发底 · 空轴试缝、翻板、首芯',52,403,'under_sofa'],
  ['08','第一枚回垫 / 冷开同一事件',403,495,'green_slots'],['09','书桌斜缝 · 木轴偏移',495,690,'desk_under'],
  ['10','轴先合法，后跟越线',690,710,'pod'],['11','周之之试压 · 松手归零',710,720,'pod'],
  ['12','陈默连续四十五秒',720,765,'pod'],['13','二芯回垫、杯影',765,1118,'desk_under'],
  ['14','布环与椅脚木刺',1118,1280,'cat_hook'],['15','程希右鞋、纪衡左鞋',1280,1410,'cat'],
  ['16','仅松半指，陈默鞋带被钩',1410,1505,'pod'],['17','先松手 · 解扣 · 第三芯上轴',1505,1631,'cat'],
  ['18','回收、取钥、交钥、插钥、５掌',1631,1798,'green_slots'],['19','陈默本人末掌 30:00',1798,1800,'green_slots']
 ].map(([id,label,start,end,camera])=>({id,label,start,end,camera}));
 function floorHeight(p){let [x,z]=p;if(Math.abs(x-gm.x)<=.18&&Math.abs(z-gm.z)<=.12)return gm.h+.0024;if(Math.abs(x-gm.x)<=gm.w/2&&Math.abs(z-gm.z)<=gm.d/2)return gm.h;if(Math.abs(x+.6)<=8.45/2&&Math.abs(z-.4)<=4.95/2)return .006;return 0;}
 const clamp=v=>Math.max(0,Math.min(1,v));
 // Director uses the same board and separated egress slope as the real
 // interaction mode. Shared furniture floorHeight remains unchanged.
 function actorHeight(id,t,p){
  const [x,z]=p,h=floorHeight(p);
  // Director's actual woven ramp support, matching the same physical
  // surface profile as stage-view.updateCloth. Foot-level queries and
  // body roots both use it; actors no longer stand through the linen.
  if(t>=88&&t<403&&x>=-3.865&&x<=-3.785){
   const u=(x+3.865)/.080,w=.050+.025*u*u,v=Math.abs((z-.35)*2/w);
   if(v<=1){const edge=v**3,pressed=t>=110&&t<380,tension=t>=95&&t<380;
    return h+.0013+.0044*u+(pressed?.0002:.005)*Math.sin(u*Math.PI/2)*edge+(tension?0:.0025)*Math.sin(Math.PI*u)*(1-edge);}
  }
  if(id==='aye'&&t>=690&&t<=773)return Math.max(h,.005*clamp((x-(pod.x-.09))/.030));
  if(Math.abs(z-A.lever[1])<=.012&&x>=A.lever[0]-.028&&x<=A.lever[0]+.0255)return Math.max(h,.005*clamp((x-(A.lever[0]-.028))/.0125));
  return h;
 }
 function ringAt(t){
  const s=u=>{u=clamp(u);return u*u*(3-2*u)},lift=s((t-1150)/3),slide=s((t-1153)/3),lower=s((t-1156)/2),h=.006+.015*lift-.011*lower;
  // Horizontal ring: lift clear above the vertical barb tip, centre it,
  // then settle down around the post; never tunnel the side through wood.
  return {p:[A.catHook[0]-.010*(1-slide),floorHeight(A.catHook)+h,A.catHook[1]],engaged:t>=1158,holder:t>=1146&&t<1150?'ji':null,skillBy:t>=1150&&t<1160?'ji':null,phase:t<1146?'waiting':t<1150?'grip':t<1153?'lifting':t<1156?'sliding':t<1158?'settling':t<1160?'engagedHold':'anchored'};
 }
 function role(id,t,p){
  let kind='idle',hand=null,target=null;
  // Actions are short beats, not a single static pose for an entire scene.
  // Actual prop contacts below retain the same physical anchors.
  if(t<0)kind=id==='zhou'?'signal':id==='lin'||id==='cheng'?'crouch':id==='chen'?'listen':id==='ji'?'reach':'point';
  if(t>=0&&t<52){kind=id==='zhou'?'signal':id==='lin'?'point':id==='cheng'?'crouch':'listen';}
  if(t>=52&&t<403){
   kind={aye:'kneel',zhou:'hold',cheng:'kneel',ji:'crouch',chen:'kneel',lin:'crouch'}[id];
   if(id==='aye'&&t>=71&&t<78){kind='kneelPress';hand='R';target=[-3.824,.024,.329];}
   if(id==='lin'&&t>=103&&t<110)kind='point';
   if(id==='lin'&&t>=110&&t<144)kind='crouch';
   if(id==='lin'&&t>=144&&t<149)kind='point';
   if(id==='aye'&&t>=144&&t<280)kind='crouch';
   if(id==='cheng'&&t>=88.3&&t<110)kind='point';
   if(id==='cheng'&&t>=110&&t<120)kind='crouch';
   if(id==='cheng'&&t>=120&&t<330)kind='listen';
   if(id==='aye'&&t>=380&&t<395)kind='kneel';
   if(id==='lin'&&t>=329&&t<385)kind='listen';
   if(t>=80&&t<88.3&&id==='cheng'){let u=t<84?0:Math.min(1,(t-84)/4),angle=u*.95;kind=u<.4?'floorPress':'reach';hand='R';target=[-3.87+.022*Math.cos(angle),floorHeight(p)+.009+.022*Math.sin(angle),.35];}
   if(t>=95&&t<330&&id==='chen'){kind='floorPress';hand='R';target=[-3.855,Math.max(floorHeight(p)+.004,actorHeight(id,t,[-3.855,.389])+.0005),.389];}
   if(t>=100&&t<330&&id==='zhou'){kind='floorPress';hand='R';target=[-3.791,Math.max(floorHeight(p)+.0054,...[.315,.316,.318].map(z=>actorHeight(id,t,[-3.791,z])+.0014)),.314];}
   if(t>=100&&t<330&&id==='ji'){kind='floorPress';hand='R';target=[-3.791,Math.max(floorHeight(p)+.004,actorHeight(id,t,[-3.791,.35])+.0005),.35];}
   if(t>=330&&t<380&&id==='aye'){kind='floorPress';hand='R';target=[-3.82,floorHeight(p)+.005,.329];}
  }
  if(t>=477&&t<480&&id!=='aye')kind='crouch';
  if(t>=480&&t<495)kind='prone';
  if(id==='aye'&&t>=479.25&&t<=480.28){kind='floorPress';hand='R';target=[A.slot[0][0],gm.h+.003,A.slot[0][1]];}
  if(t>=630&&t<652)kind={aye:'crouch',zhou:'point',cheng:'listen',ji:'kneel',chen:'listen',lin:'crouch'}[id];
  if(t>=652&&t<690)kind={aye:'push',zhou:'hold',cheng:'kneel',ji:'hold',chen:'point',lin:'crouch'}[id];
  if(t>=690&&t<710)kind={aye:'listen',zhou:'hold',cheng:'crouch',ji:t<702?'hold':'kneel',chen:'listen',lin:t<700?'crouch':'point'}[id];
  if(t>=710&&t<720)kind=id==='chen'?'kneel':id==='zhou'?'reach':id==='aye'?'listen':'crouch';
  if(t>=720&&t<765)kind=id==='zhou'?(t<744?'listen':'reach'):id==='chen'?'kneelPress':id==='aye'?'reach':id==='ji'?'crouch':'listen';
  if(t>=765&&t<790)kind=id==='chen'?'kneel':id==='zhou'?'point':id==='aye'?'listen':id==='ji'?'hold':'crouch';
  if(t>=935&&t<1005)kind=id==='cheng'?(t<938?'kneel':'point'):id==='chen'?'kneel':id==='aye'?'highfive':id==='lin'?'point':id==='zhou'?'listen':'crouch';
  if(t>=690&&t<766.75&&id==='aye'){kind='reach';hand='R';target=[pod.x-.041,.021+(t>=759?.001*Math.sin((t-759)*2):0),pod.z];}
  if(t>=710&&t<712&&id==='zhou'||t>=720&&t<=765.12&&id==='chen'){kind='kneelPress';hand='R';const a=Math.asin(.0016/.017);target=[A.lever[0]+.017-.017*Math.cos(a)-.00365*Math.sin(a),.0141-.017*Math.sin(a)+.00365*Math.cos(a),A.lever[1]];}
  if(id==='zhou'&&t>=749&&t<753){const u=Math.sin(Math.PI*Math.max(0,Math.min(1,(t-749)/4)));kind='kneel';hand='R';target=[4.247+.008*u,.017,1.576-.008*u];}
  if(id==='chen'&&t>765.12&&t<767.7){const a=t-765.12,contact=Math.max(0,1-Math.abs(a-.65)/.18,1-Math.abs(a-1.63)/.18);kind='kneelPress';hand='R';target=[4.274,.012-.006*contact,1.556];}
  if(id==='cheng'&&t>=937.7&&t<=938.27){kind='floorPress';hand='R';target=[A.slot[1][0],gm.h+.003,A.slot[1][1]];}
  if(t>=1108&&t<1118)kind=id==='cheng'?'crouch':id==='lin'?'point':'listen';
  if(t>=1128&&t<1280){kind=id==='ji'?(t>=1146&&t<1150?'floorPress':t>=1150&&t<1160?'point':t>=1160&&t<1167?'crouch':'idle'):id==='lin'?'point':id==='cheng'?'crouch':id==='chen'?'kneel':'listen';if(id==='ji'&&t>=1146&&t<1150){hand='R';target=ringAt(t).p;}}
  if(t>=1280&&t<1410){
    kind=id==='cheng'?'crouch':id==='ji'?(t<1305?'crouch':t<1311?'kneel':'idle'):id==='aye'?'crouch':id==='lin'?'point':id==='chen'?'crouch':'listen';
    if(id==='cheng'&&t<1369.88){hand='R';kind='crouch';const extending=ease((t-1367.5)/2.38);target=[p[0]+.006-.00465*extending,floorHeight(p)+.014+.0043*extending,p[1]-.004-.0042*extending];}
    if(id==='ji'&&t>=1305&&t<1311){hand='R';target=[p[0]-.008,floorHeight(p)+.012,p[1]];}if(id==='aye'&&t>=1370&&t<1372){hand='L';target=[p[0]+.003,floorHeight(p)+.012,p[1]+.008];}
    if(t>=1403&&id!=='aye'&&id!=='cheng')kind=id==='zhou'?'signal':id==='ji'?'idle':'crouch';
  }
  if(t>=1488&&t<1545&&id!=='aye'&&id!=='chen')kind=id==='lin'?'point':id==='zhou'?'signal':'listen';
  if(t>=1496&&t<1545&&id==='chen'){
   // Sit back, feet toward the caught eyelet. A prone pose facing the
   // release previously sent the lace through his own torso from behind.
   kind='sit';hand='L';target=[p[0]+.005,.009,p[1]-.004];if(t>=1503&&t<1518){const pull=ease((t-1503)/2.0)*ease((1518-t)/.9);target=[pod.x-.098-.0002-.0017*pull,.0196-.0005*pull,1.6384-.00035*pull];}
  }
  if(t>=1503&&t<1545&&id==='aye'){
   // Go down into a squat beside the keeper instead of diving head-first
   // under the wooden block. The shoe/long lace follows his actual palm.
   const released=clamp((t-1538)/1.8);kind='crouch';hand='R';target=[A.hook[0]-.012-.005*released,.010+.004*released,A.hook[1]];
   if(t<1518){kind='reach';const pull=ease((t-1503)/2.0)*ease((1518-t)/.9);target=[pod.x-.098-.0002-.0017*pull,.0196-.0005*pull,1.63715-.00035*pull];}
  }
  if(t>=1608&&t<1631&&id==='lin')kind='signal';
  if(t>=1608&&t<1631&&['aye','chen'].includes(id)){kind='floorPress';hand='R';target=[p[0]+.009,floorHeight(p)+.004,p[1]];}
  if(id==='cheng'&&t>=1758&&t<1761){kind='crouch';hand='R';target=[p[0]+.004,floorHeight(p)+.006,p[1]-.009];}
  if(id==='aye'&&t>=1764.8&&t<1767.2){
   const lift=ease((t-1765.25)/.60),turn=Math.PI*ease((t-1765.8)/1.4),// The ground grip is exact, and the rise turns the elbow into
   // its actually reachable measured carrying position beside the hip
   // rather than demanding an impossible 8mm forward extension.
   cx=.000209+.003941*lift,cz=.010506-.008956*lift;
   kind='floorPress';hand='L';target=[p[0]+cx*Math.cos(turn)+cz*Math.sin(turn),floorHeight(p)+.001618+.012282*lift,p[1]-cx*Math.sin(turn)+cz*Math.cos(turn)];
  }
  if(t>=1750&&t<1800&&kind==='idle')kind=id==='zhou'?'kneel':id==='aye'?'listen':id==='chen'?'crouch':id==='lin'?'point':'listen';
  if(id==='cheng'&&t>=1754.7&&t<=1755.25){kind='floorPress';hand='R';target=[A.slot[2][0],gm.h+.003,A.slot[2][1]];}
  if(t>=1759.8&&t<1760.35&&id==='zhou'){kind='floorPress';hand='R';target=[A.key[0],gm.h+.004,A.key[1]];}
  if(t>=1762.6&&t<1763.2&&['zhou','lin'].includes(id)){kind='reach';hand='R';target=[-3.707,gm.h+.017,2.852];}
  if(t>=1767&&t<1768&&id==='lin'){kind='floorPress';hand='R';target=[A.lock[0],gm.h+.0035,A.lock[1]];}
  if(t>=1796.9&&t<=1798&&id==='aye')kind='idle';
  const palmTime={zhou:1780,lin:1784,cheng:1788,ji:1792,aye:1795,chen:1800}[id];
  if(t>=palmTime-.35&&t<=palmTime+.32){kind='floorPress';hand='R';target=[palms[id][0],gm.h+.003,palms[id][1]];}
  return{kind,hand,target};
 }
 // A distinct staging intention/focus for each person, at every part of the
 // room. These are director labels and gaze targets, never scored interactions.
 const taskRoles=[
  [-11,0,{aye:'等周之之的出发手势',zhou:'确认退路、发号预备',cheng:'观察地板缝和尺度',ji:'确认脚下绿边',chen:'观察棕线与避险点',lin:'比对地缝与腕环'}],
  [0,52,{aye:'沿队伍外侧布带牵轴，停步听口令',zhou:'领队信号、控制间距',cheng:'沿安全侧观察光影',ji:'确认轴端和布带余量',chen:'读扫地机路线和节拍',lin:'确认安全外路'}],
  [52,403,{aye:'试抬、卷轴、收第一芯',zhou:'送布并稳短端',cheng:'翻底板、测齿缝、看反光',ji:'压住短端',chen:'椅脚支点与布桥',lin:'比缝宽，组织空轴往返'}],
  [403,495,{aye:'运第一芯回垫',zhou:'引导返程、听猫',cheng:'观察猫眼和反光',ji:'稳定运输轴',chen:'轴侧支援，确认芯片',lin:'检查接收状态'}],
  [495,690,{aye:'跟轴赴桌、返身救轴',zhou:'持布指路、发回撤信号',cheng:'观察书桌斜缝',ji:'调运输带张力',chen:'观察扫地机转向',lin:'查绕带方法'}],
  [690,710,{aye:'隔板内只能看、说、比手势',zhou:'尝试布带并停止',cheng:'观察活扣',ji:'倒转轴松扣',chen:'评估压杆',lin:'发现反绕顺序'}],
  [710,720,{aye:'隔板内指尖触面',zhou:'试压，松手归零',cheng:'守住通路',ji:'稳住布端',chen:'接近压杆，准备独立连续压',lin:'观察归零'}],
  [720,765,{aye:'隔板里数秒，不能操作',zhou:'观察接触、伸又收',cheng:'看猫影和光',ji:'稳住布端',chen:'本人连续压住45秒',lin:'核秒，保持安全侧'}],
  [765,1118,{aye:'待开门，扶轴后运回',zhou:'指方向',cheng:'二芯后看杯壁倒影',ji:'拉平布带',chen:'敲木提示、换带扣方向',lin:'确认归槽'}],
  [1118,1280,{aye:'按桌脚路线领进',zhou:'看安全通路',cheng:'关注猫爪下的芯片',ji:'送布环，木刺挂稳后收手',chen:'确认木刺支点',lin:'排序桌脚、反光、布带'}],
  [1280,1410,{aye:'接鞋失误，用脚背截住',zhou:'观察鞋带交接',cheng:'取下右鞋、留长带',ji:'借出左鞋支撑',chen:'守住安全边',lin:'观察第三芯牵引顺序'}],
  [1410,1505,{aye:'翻鞋后撤，发现陈默停住',zhou:'沿棕线外撤',cheng:'根据桌脚影子控制反光',ji:'保留木刺布环',chen:'浅钩缠鞋带，腕环仍绿',lin:'提示撤退顺序'}],
  [1505,1631,{aye:'先松腕，长带勾释放扣，合拉',zhou:'守路，准备撤回',cheng:'调鞋眼亮点、收回右鞋',ji:'收回垫脚鞋',chen:'指释放扣、合拉第三芯',lin:'数三声同步拉布'}],
  [1631,1755,{aye:'携轴送第三芯回垫',zhou:'引导回收',cheng:'将第三芯推入正确槽',ji:'稳定回程布带',chen:'确认所有人回安全线',lin:'等待钥匙'}],
  [1755,1800.1,{aye:'取纪衡左鞋，按本人掌再挪脚拨还',zhou:'取安全钥匙当面递交',cheng:'更回本人右鞋，再按本人掌印',ji:'按本人掌印，等左鞋被拨回',chen:'本人补末掌',lin:'接钥匙、插入和按本人掌'}]
 ];
 function focusAt(id,t,p){
  if(id==='cheng'&&t>=110&&t<120)return[-3.861,.015,.35];
  if(id==='cheng'&&t>=1108&&t<1118)return[.671,.043,1.343];
  if(id==='ji'&&t>=1146&&t<1167)return ringAt(t).p;
  let xz;
  if(t<0)xz=id==='aye'||id==='ji'?at('zhou',t).p:id==='chen'?A.pod:id==='lin'||id==='cheng'?[p[0]+.009,p[1]+.010]:A.sofa;
  else if(t<52)xz=id==='chen'?S.robotPosition(t):id==='zhou'?at('aye',t).p:id==='aye'?at('zhou',t).p:id==='cheng'?A.cups:A.sofa;
  else if(t<403)xz=id==='cheng'?[-3.87,.35]:id==='lin'?[-3.862,.35]:id==='zhou'||id==='ji'||id==='chen'?[-3.819,.35]:propSpool(t);
  else if(t<495)xz=t>=480?catAt(t).p:A.slot[0];
  else if(t<690)xz=id==='chen'?S.robotPosition(t):id==='lin'?A.desk:propSpool(t);
  else if(t<765)xz=id==='aye'||id==='zhou'?at('chen',t).p:id==='chen'?A.lever:id==='cheng'?A.pod:propSpool(t);
  else if(t<790)xz=id==='aye'?propSpool(t):id==='chen'?at('aye',t).p:id==='zhou'?A.green:propSpool(t);
  else if(t<938)xz=propSpool(t);
  else if(t<1005)xz=id==='cheng'?A.cups:id==='aye'?at('chen',t).p:id==='chen'?at('aye',t).p:A.slot[1];
  else if(t<1118)xz=id==='cheng'?A.cups:A.cat;
  else if(t<1280)xz=id==='ji'||id==='lin'?A.catHook:id==='cheng'?A.chip3:id==='aye'?at('ji',t).p:A.cat;
  else if(t<1410)xz=id==='cheng'?at('ji',t).p:id==='ji'?at('cheng',t).p:id==='aye'?at('cheng',t).p:A.chip3;
  else if(t<1505)xz=id==='aye'?at('chen',t).p:id==='chen'?A.hook:A.cat;
  else if(t<1565)xz=id==='aye'?A.hook:id==='chen'?at('aye',t).p:id==='lin'?at('chen',t).p:A.cat;
  else if(t<1631)xz=propSpool(t);
  else if(t<1755)xz=propSpool(t);
  else if(t<1768)xz=id==='zhou'?A.key:id==='lin'?A.lock:at('lin',t).p;
  else xz=id==='aye'&&t>=1796.9?[p[0],p[1]+1]:palms[id];
  const h=(xz===A.pod||t>=690&&t<765&&id==='aye')?.021:floorHeight(xz)+.006;
  return[xz[0],h,xz[1]];
 }
 // A stable pose bridge and gaze envelope derived from the timeline, not
 // frame-to-frame memory: reverse scrub or a direct seek yields the same pose.
 function rawKind(id,t){const q=at(id,t),r=role(id,t,q.p),kind=q.moving?(t>=0&&t<52&&id==='aye'&&q.speed>.065?'run':'walk'):r.kind;return{q,r,kind};}
 function rawIntent(id,t){
  const v=rawKind(id,t),{q,r}=v,focus=r.target||focusAt(id,t,q.p);
  let x=focus[0]-q.p[0],z=focus[2]-q.p[1],yaw=q.moving?q.yaw:Math.hypot(x,z)>.001?Math.atan2(x,z):q.yaw;
  return{...v,focus,yaw};
 }
 const ease=u=>{u=clamp(u);return u*u*(3-2*u)};
 function actingSample(id,t,q){
  let v=rawIntent(id,t),r=v.r,focus=v.focus,yaw=v.yaw,kind=v.kind,amount=1,poseTime=t,bridge=null;
  const fixed=id==='aye'&&(t>=688&&t<690||t>=1796.9&&t<=1798),faceLocked=id==='chen'&&t>=1496&&t<1545||id==='aye'&&t>=1764.8&&t<1767.2;
  // Turn the feet/body over the surrounding 360 ms of intended yaw, no
  // instant 90-degree rotation at the exact waypoint. Contacts and the
  // two calibrated boundary-foot moments are not redefined here.
  if(!fixed&&!faceLocked&&!r.target){
    let sx=0,sz=0;for(const [dt,w] of [[-.18,1],[-.09,2],[0,3],[.09,2],[.18,1]]){const a=rawIntent(id,t+dt).yaw;sx+=Math.sin(a)*w;sz+=Math.cos(a)*w;}
    if(Math.hypot(sx,sz)>.001)yaw=Math.atan2(sx,sz);
  }
  if(id==='aye'&&t>=1796.9&&t<=1798)yaw=0;
  if(q.moving&&!fixed){
    const stride=kind==='run'?.024:.0162,hz=kind==='run'?10.9:7.1;
    poseTime=q.travel/stride*2*Math.PI/hz;amount=Math.min(1,.73+q.speed/.18);
    const ramp=ease((t-(q.motionStart??t))/.20);
    amount*=.08+.92*ramp;
  }else if(!q.moving&&!r.target&&!fixed){
    // Fade around the actual gesture boundary rather than snapping from
    // the previous 60%-bent pose to a different 60%-bent pose.
    let nearest=.42;
    for(let d=.04;d<=.44;d+=.04){const prev=rawKind(id,t-d),next=rawKind(id,t+d);if(prev.kind!==kind||next.kind!==kind){nearest=Math.min(nearest,d);break;}}
    amount=kind==='idle'?1:ease((nearest-.04)/.38);
    // Anticipate/release real hand targets visually. The game-rule action
    // is still absent until its authored contact time; this metadata never
    // becomes a scored p.target or a live command.
    for(let d=.04;d<=.40;d+=.04){const a=rawKind(id,t-d),b=rawKind(id,t+d),near=a.r.target?a:b.r.target?b:null;
      if(near&&near.r.target&&!near.q.moving){const w=ease(1-d/.40);bridge={kind:near.r.kind,hand:near.r.hand,target:near.r.target.slice(),weight:w};break;}}
  }
  const skill=id==='cheng'&&t>=110&&t<120?'齿口远看':id==='cheng'&&t>=1108&&t<1118?'杯影远看':id==='ji'&&t>=1150&&t<1160?'布环牵引':null;
  if(faceLocked)yaw=id==='chen'?Math.atan2(A.hook[0]-q.p[0],A.hook[1]-q.p[1]):Math.PI*ease((t-1765.8)/1.4);
  return{...r,focus,yaw,walkYaw:q.yaw,faceLocked,kind,amount,poseTime,bridge,task:(taskRoles.find(a=>t>=a[0]&&t<a[1])||taskRoles.at(-1))[2][id],skill};
 }

 function interval(a,b,t,t0,t1){return lerp(a,b,Math.max(0,Math.min(1,(t-t0)/(t1-t0))));}
 function convoy(t){let p=at('zhou',t).p;return [p[0]-offsets.zhou[0],p[1]-offsets.zhou[1]];}
 // Preparation is physically outside the two central actor feet. Aye
 // takes the cloth puller's role; the shaft leaves the mat only after
 // leg clearance, follows the outer lane, and settles at the original
 // first-puzzle mouth before the calibrated 71s hand marks.
 const initialSpool=[-3.754,2.810],approachSpool=[[52,[-3.86,.28]],[55,[-3.90,.29]],[59,[-3.90,.43]],[63,[-3.82,.43]],[67.1,[-3.82,.43]],[70.1,[-3.82,.35]]];
 function propSpool(t){
  const g=A.green,so=A.sofa,desk=A.desk,cat=A.cat,safe=[3.50,1.335],slot=[-3.94,.35],mouth=[-3.82,.35];
  if(t<.32)return initialSpool.slice();
  if(t<1.6){
   const u=(t-.32)/1.28,h0=2*u*u*u-3*u*u+1,h1=-2*u*u*u+3*u*u,hv=u*u*u-u*u;
   const end=add(convoy(1.6),[-.06,-.07]),m=convoy(1.59),n=convoy(1.61);
   return initialSpool.map((p,i)=>h0*p+h1*end[i]+hv*1.28*(n[i]-m[i])/.02);
  }
  if(t<52)return add(convoy(t),[-.06,-.07]);
  if(t<70.1){for(let i=1;i<approachSpool.length;i++){const [a,p]=approachSpool[i-1],[b,q]=approachSpool[i];if(t<=b)return interval(p,q,t,a,b);}}
  if(t<110)return mouth;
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
  if(t<1128)return convoy(t);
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
 // Director transport is a visible cloth loop attached to an actual
 // actor grip and projected shaft end, not a floating object following a camera.
 function directorTowAt(t,players){
  const intervals=[[.32,70.1,'aye'],[403,409.2,'ji'],[409.2,477,'aye'],[495,630,'aye'],[790,935,'aye'],[1005,1128,'ji'],[1631,1750,'aye']];
  const run=intervals.find(v=>t>=v[0]&&t<v[1]);if(!run)return null;
  const id=run[2],a=players[id],p=propSpool(t),dx=p[0]-a.p[0],dz=p[1]-a.p[1],l=Math.hypot(dx,dz)||1;
  const grip=[a.p[0]+dx/l*.009,a.y+.021,a.p[1]+dz/l*.009];
  const m=propSpool(Math.max(0,t-.025)),n=propSpool(Math.min(1800,t+.025)),vx=n[0]-m[0],vz=n[1]-m[1],yaw=t>=52&&t<70.1?0:Math.hypot(vx,vz)>1e-7?Math.atan2(-vz,vx):0,ax=Math.sin(yaw),az=Math.cos(yaw);
  const u=Math.max(-.0205,Math.min(.0205,(a.p[0]-p[0])*ax+(a.p[1]-p[1])*az));
  const shaft=[p[0]+ax*u,floorHeight(p)+.0052,p[1]+az*u];
  a.hand='R';a.target=grip;a.amount=1;a.transport=true;
  // Hold stationary grip through the group pause and when leaving the endpoint.
  if(!a.moving)a.kind='hold';
  return{actor:id,shaftAnchor:shaft,gripTarget:grip};
 }
 const catRoute=[[1.20,1.68],[.92,2.72],[-.30,3.12],[-1.5,3.46],[-2.85,3.46],[-3.70,2.83]];
 // Director only: the cat observes the green mat from the outside, not
 // with the front paw directly over the resting group. Keep exported
 // catRoute unchanged for the measured free-interaction solution.
 const directorCatRoute=[...catRoute.slice(0,-1),[-3.56,2.57]];
 const sofaPaw=[-3.790,.386],sofaCatPath=[...directorCatRoute,[-3.56,2.15],[-3.55,1.10],[-3.59,.63],sofaPaw],sofaGreen=sofaCatPath.slice(catRoute.length-1).reverse();
 function catTransit(t,t0,t1,path){
   let u=Math.max(0,Math.min(1,(t-t0)/(t1-t0))),ds=path.slice(1).map((b,i)=>distances(path[i],b)),total=ds.reduce((a,b)=>a+b,0),d=u*total;
   for(let i=0;i<ds.length;i++){if(d<=ds[i]||i===ds.length-1){let a=path[i],b=path[i+1];return {p:lerp(a,b,d/ds[i]),yaw:Math.atan2(b[1]-a[1],a[0]-b[0]),moving:true};}d-=ds[i];}
 }
 function catAt(t){
   if(t<35)return {p:catRoute[0],yaw:0,moving:false};
   if(t>=536)return {p:A.catPaw.slice(),yaw:0,moving:false,thirdPressY:.0173,attention:t>=1390&&t<1410||t>=1608&&t<1615,thirdReaction:t>=1390&&t<1410?.25:t>=1608&&t<1615?.85:0};
   if(t>=535)return {p:interval(catRoute[0],A.catPaw,t,535,536),yaw:0,moving:true,thirdPressY:.0173};
   if(t<88)return catTransit(t,35,88,sofaCatPath);
   if(t<403)return {p:sofaPaw,yaw:-Math.PI/2,moving:false,pressRise:.0042};
   // Back clear of the sofa before turning; no body sweep through upholstery.
   if(t<407)return {p:interval(sofaPaw,[-3.52,.66],t,403,407),yaw:-Math.PI/2,moving:true,reverse:true};
   if(t<409)return {p:[-3.52,.66],yaw:-Math.PI/2+Math.PI*(t-407)/2,moving:true};
   if(t<480)return catTransit(t,409,480,[[-3.52,.66],...sofaGreen.slice(2)]);
   if(t<495)return {p:directorCatRoute.at(-1),yaw:0,moving:false};
   return catTransit(t,495,535,directorCatRoute.slice().reverse());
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
  const players=Object.fromEntries(ids.map(id=>{const q=at(id,t);const roleState=actingSample(id,t,q);return[id,{...q,...roleState,y:actorHeight(id,t,q.p),out:!!rule.out[id],charges:id==='cheng'?(t>=1108?0:t>=110?1:2):id==='ji'?(t>=1150?1:2):2}];}));
  const directorTow=directorTowAt(t,players);
  const bits=rule.chips,key=!rule.keyReady?'hidden':rule.keyInserted?'inserted':rule.keyTakenBy||'ready';
  const rescue=rule.rescue.active?45-rule.rescue.progress:t>=765&&t<790?0:45;
  const beat=BEATS.find(b=>t>=b.start&&t<b.end)||BEATS.at(-1);
  const cameraId=t>=403&&t<409.2?'under_sofa':t>=409.2&&t<477?'overview':t>=477&&t<495?'green_slots':t>=495&&t<630?'overview':
  t>=765&&t<790?'pod':t>=790&&t<935?'overview':t>=935&&t<1005?'green_slots':t>=1005&&t<1105?'overview':t>=1105&&t<1120?'cup_floor':
  t>=1410&&t<1488?'overview':t>=1496&&t<1545?'pod_hook':t>=1488&&t<1565?'pod':t>=1565&&t<1608?'overview':t>=1608&&t<1631?'cat_hook':t>=1631&&t<1750?'overview':t>=1750?'green_slots':beat.camera;
  return {t,beat,cameraId,directorTow,directorRing:ringAt(t),players,rule,cat:catAt(t),props:propsAt(t),chips:bits,key,rescue,rescueActive:rule.rescue.active,podState:rule.outCount?'closed':t>=765&&t<766?'green-open':'open',palms:order.map(id=>rule.palms[id]!==null),phase:rule.phase,
    flip:t<84?0:t<88?(t-84)/4:t<398?1:0,
    paw:t>=476&&t<495?.75+.2*Math.sin((t-476)*.7):t<1405?0:t<1530?.12:t<1611?.12:t<1613?.12+.88*(t-1611)/2:t<1625?1:t<1630?1-ease((t-1625)/5):0,
    shoe:{chengR:t>=1288&&t<1761?'loan':'owner',jiL:t>=1305&&t<1799.5?'loan':'owner',chenL:t>=1496&&t<1539.8?'caught':'owner'},
    spool:t<50?'green':t<403?'sofa':t<477?'return1':t<630?'deskTransit':t<684?'desk':t<765?'safe':t<935?'return2':t<1128?'catTransit':t<1630?'cat':'return3'
  };
 }
 return{ids,names,offsets,groupAudit,actorHeight,anchors:A,palms,palmFeet,order,tracks,beats:BEATS,sample,at,atTravel,ringAt,floorHeight,routeToSofa,routeToDesk,routeToCat,catDesk,propSpool,propsAt,catAt,catRoute,ruleEvents,ruleAt};
});
