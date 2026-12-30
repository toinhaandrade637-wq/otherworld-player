/* V5 deterministic residential blocking. The V7.4.2 script fixes 12:00-12:45 and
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
 const deskRisk=[3.47,1.307],deskSafe=[3.50,1.335],deskPushCycles=[[674,675.1],[675.55,676.65],[677.1,678.2],[678.65,679.75]];
 const deskPushPoint=u=>[deskRisk[0]+(deskSafe[0]-deskRisk[0])*u,deskRisk[1]+(deskSafe[1]-deskRisk[1])*u],deskPushFeet=i=>{const p=deskPushPoint((i+.5)/4);return[p[0]-.0125,p[1]+.023];};
 const deskPushing=t=>deskPushCycles.some(w=>t>=w[0]&&t<w[1]);
 function deskPushedAt(t){for(let i=0;i<deskPushCycles.length;i++){const [a,b]=deskPushCycles[i];if(t<a)return deskPushPoint(i/4);if(t<=b)return deskPushPoint((i+(t-a)/(b-a))/4);}return deskSafe.slice();}
 // Park the 42 mm shaft with both wheels supported by the inner plate.
 // The carrier's 9 mm side pocket and the matching kneeling stance move
 // together. No wheel crosses the row of previously delivered reliefs.
 const deliveryStages=A.slot.map(([x])=>[x-.010,2.764]);
 const deliveryFeet=deliveryStages.map(([x,z])=>[x-.0196,z+.0099]);
 const cargoPlan=[
 {chip:1,pick:300,take:330,reach:476.60,grab:476.95,carry:477.4,arrive:479.1,done:480,owner:'aye'},
 {chip:2,pick:782,take:790,reach:935.30,grab:935.65,carry:936.0,arrive:937.4,done:938,owner:'cheng'},
 {chip:3,pick:1613.6,take:1618,reach:1751.10,grab:1751.45,carry:1751.8,arrive:1754.4,done:1755,owner:'cheng'}];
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
  const stop=0;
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
 // EP01-06. Feet and the outside carrier remain clear of the swept
 // brown border. Stop together, see the 12 s pivot and wait for the
 // full 15 s before moving along the uninterrupted outer route.
 group(0,10,[[-4.51,2.48]]);
 group(15,52,[[-3.18,2.30],S.P.w_sofa,A.sofa]);
 const sofaFeet={cheng:[-3.849,.35],chen:[-3.847,.389],aye:[-3.824,.321]};
 goLocal('cheng',60,63,sofaFeet.cheng);goLocal('chen',64,67,sofaFeet.chen);goLocal('aye',68,70.6,sofaFeet.aye);
 // Lin clears the physical front paw footprint before it presses the ramp.
 // Keep the pre-existing live entry marks at t=71 untouched.
 goLocal('lin',73,76,[-3.825,.438]);
 // With the incoming giant paw, both nearby actors clear its true swept
 // skin while neither is yet gripping the tension cloth; return only
 // after the stationary paw has settled.
 // Step onto the folded edge only after Cheng has set the two grooves.
 // Aye has three seconds of assisted travel, then three seconds on his knees.
 go('aye',78.3,79,[[-3.841,.323]]);
 // Push off the groove, grip the rising lip and sink back onto the
 // formed edge. The three-second recovery ends before clearing the paw.
 go('aye',79,79.24,[[-3.836,.325],[-3.831,.326]]);
 go('aye',81.80,82,[[-3.8385,.327]]);
 go('aye',85,86.3,[[-3.844,.302],[-3.824,.285]]);
 goLocal('zhou',83.5,85,[-3.782,.277]);
 goLocal('ji',85.1,86.4,[-3.780,.305]);
 goLocal('aye',88.3,89.8,sofaFeet.aye);goLocal('ji',88.4,89.6,dest('ji','sofa'));goLocal('zhou',90,91.4,dest('zhou','sofa'));
 // A giant paw withdraws before people re-form. Keep the hair/body and
 // sleeves outside the actual moving skin, not merely outside its marker.
 goLocal('zhou',386,388,[-3.782,.277]);goLocal('ji',388.1,389.5,[-3.780,.305]);goLocal('aye',395,397,[-3.86,.28]);
 // The board/roll is worked at the same end of the sofa; roles are stationary
 // on assigned marks, then approach hand anchors with the native cast solver.
 // Leave the actual paw footprint empty through withdrawal. Re-form only
 // after its toe marker has moved back, then tow the chip to the mat.
 goLocal('aye',406.1,407,dest('aye','sofa'));goLocal('ji',407.05,408,dest('ji','sofa'));
 goLocal('chen',407.1,408,dest('chen','sofa'));
 go('lin',408.1,409.1,[[-3.765,.445],[-3.765,.386],dest('lin','sofa')]);
 goLocal('cheng',408.2,410.3,dest('cheng','sofa'));goLocal('zhou',410.35,411.5,dest('zhou','sofa'));
 group(412.2,474,routeToSofa.slice().reverse());
 // Carrier reaches the actual recess, pauses through the cat reaction,
 // then restores the route formation before the next trip.
 const slotFeet=[[-3.772,2.804],[-3.72,2.804],[-3.668,2.804]];
 go('aye',474.1,476.6,[[deliveryFeet[0][0],2.824],deliveryFeet[0]]);
 go('aye',477.4,479.1,[[deliveryFeet[0][0],2.820],[slotFeet[0][0],2.820],slotFeet[0]]);
 goLocal('aye',492,494.2,dest('aye','green'));
 group(498,627,routeToDesk);
 // Ji steps to the outer, real return-loop grip; his shoes stay
 // clear of the newly wound drum while his hand tightens the cloth.
 goLocal('ji',638,641,[4.108,1.58]);goLocal('ji',652.2,654,dest('ji','desk'));
 // Aye's heel incident is the only scripted dangerous path. He first moves
 // the spool onto legal floor, then the system moves him into the refuge.
 go('aye',652,674,[deskPushFeet(0)]);
 for(let i=0;i<3;i++){const a=deskPushFeet(i),b=deskPushFeet(i+1);go('aye',deskPushCycles[i][1],deskPushCycles[i+1][0],i===2?[[a[0]-.003,a[1]+.004],[b[0]-.003,b[1]+.004],b]:[b]);}
 go('aye',680.1,684,[[3.48,1.39],[3.535,1.39],[3.535,1.295],A.safeToe]);go('aye',688,689.999,[A.dangerToe]);put('aye',690,[pod.x-.027,pod.z],true);
 // Rescue: support poses, same person for forty-five seconds, no interrupted switch.
 // Ji physically reaches the safe shaft ferrule, unwinds it twice,
 // then returns to the rescue-side formation while the others wait.
 goLocal('ji',690.5,698.8,[3.505,1.3675]);goLocal('ji',702.2,710.5,dest('ji','desk'));
 goLocal('zhou',704,709.6,A.leverFoot);goLocal('zhou',712,714,dest('zhou','desk'));
 goLocal('chen',716,719.6,A.leverFoot);
 // Zhou approaches on the outer side and restrains her urge to help; only Chen touches.
 goLocal('zhou',744,749,[4.239,1.580]);goLocal('zhou',753,758,dest('zhou','desk'));
 // Chen taps the wooden base twice after release, then clears Aye's exit.
 goLocal('chen',767.7,772,dest('chen','desk'));
 // The door opens visibly before Aye walks out, following two taps.
 // Chen follows the other safe side to the actual buckle after the
 // two taps, turns its hinge, and returns without passing Aye's tow lane.
 go('chen',772.2,778.7,[[3.5112583302491975,1.3415]]);
 go('chen',779.5,780.7,[[3.535,1.342],[3.535,1.295],[3.4887416697508025,1.295],[3.4887416697508025,1.3285]]);
 go('chen',781.4,789.6,[[3.475,1.38],[3.506,1.45],[4.0,1.65],dest('chen','desk')]);
 go('aye',770,773,[[pod.x-.027,pod.z+.028],[pod.x-.09,pod.z+.028],[pod.x-.115,pod.z+.028]]);goLocal('aye',773,780.7,[3.53,1.36]);
 go('aye',781.5,786.5,[[4.11,1.495]]);
 go('aye',786.6,787.45,[[4.11,1.514],[4.062,1.514],dest('aye','desk')]);
 group(793,932,routeToDesk.slice().reverse());
 goLocal('aye',932.05,933.0,[-3.800,2.840]);
 goLocal('zhou',933.05,933.7,[-3.669,2.824]);
 goLocal('cheng',933.8,935.3,deliveryFeet[1]);
 go('cheng',936,937.4,[[deliveryFeet[1][0],2.820],[slotFeet[1][0],2.820],slotFeet[1]]);
 goLocal('cheng',939,941.1,dest('cheng','green'));
 goLocal('zhou',941.3,942.1,dest('zhou','green'));
 goLocal('aye',942.2,943,dest('aye','green'));
 // Brief relationship beat after the real second chip is slotted.
 // Both leave the crowded green marks before the intentional shoulder
 // contact; feet stay planted, native torso leans carry the touch.
 const shoulderA=[-3.790,2.875],shoulderC=[-3.790,2.902],shoulderTouch=[-3.790,2.8864];
 goLocal('aye',943.2,946.2,shoulderA);
 goLocal('chen',946.3,948.3,shoulderC);
 go('aye',949,949.6,[shoulderTouch]);go('aye',950.2,950.8,[shoulderA]);
 goLocal('aye',951,954,dest('aye','green'));goLocal('chen',954.1,957.1,dest('chen','green'));
 // The reflected image is viewed with the naked eye, not an ability.
 // The cup is metres from the mat in the reference-size room. Stop
 // physically at its wall before the third-chip work rather than
 // simulating visibility while she is still on the green plate.
 group(1008,1105,[...routeToCat.slice(0,-1),cupWait]);
 // Cheng has her own clear observation lane; others wait without blocking
 // the real eye ray to the cup wall.
 goLocal('cheng',1105,1108,[.808,1.394]);
 goLocal('cheng',1118,1120,add(cupWait,offsets.cheng));
 group(1120,1125,[cupWait,A.cat]);
 // Aye comes around the outside of the back row to receive Lin's
 // small pencil, then returns along the same clear aisle. He never threads
 // through Chen/Lin's feet while they hold the sketch on the floor.
 goLocal('lin',1128,1129.4,[.955,1.631]);goLocal('lin',1136.3,1137.4,dest('lin','cat'));
 go('aye',1128.1,1138.1,[[.88,1.554],[.88,1.67],[.940,1.646]]);
 go('aye',1144.2,1154,[[.88,1.67],[.88,1.554],dest('aye','cat')]);
 // The ring actually hangs on the left underside support of the pink
 // chair, not in space half a metre from it. Ji arcs in front of the
 // cat's two front paws and returns via the same checked outside lane.
 const ringFoot=[1.484,1.635],ringApproach=[[1.10,1.82],[1.37,1.86],[1.465,1.78],ringFoot];
 goLocal('ji',1128.2,1133,[1.02,1.73]);go('ji',1133,1145.6,ringApproach);
 go('ji',1167,1181,ringApproach.slice(0,-1).reverse().concat([[1.02,1.73]]));goLocal('ji',1181.1,1186,dest('ji','cat'));
 // Travel from cat station back toward refuge along the safe outer lane.
 group(1410,1488,catDesk);
 goLocal('chen',1490,1496,[pod.x-.098,1.650]);
 goLocal('aye',1497,1503,[pod.x-.098,1.622]);
 goLocal('aye',1545,1550,dest('aye','desk'));goLocal('chen',1550,1556,dest('chen','desk'));
 group(1565,1608,catDesk.slice().reverse());
 // Zhou clears the actual small shoe-eye ray on the outer side, returns
 // only after the cat has fully released the third chip.
 goLocal('zhou',1608.05,1609.4,[.958,1.51]);goLocal('zhou',1621,1622.35,dest('zhou','cat'));
 // Cheng receives from Aye's natural left side, after the shoe-eye
 // optical task ends. The western approach clears the stationary row
 // by the same 26mm swept centre envelope and returns to formation
 // before the existing group departure. Aye keeps his pressure mark.
 const shoeReturnArc=[[.892,1.576],[.892,1.554],[.899,1.529],[.925,1.5275]];
 go('cheng',1620.35,1627.7,shoeReturnArc);
 go('cheng',1630.1,1633.5,shoeReturnArc.slice(0,-1).reverse().concat([dest('cheng','cat')]));
 // Leave room for both ferrules as the 42 mm axle rolls diagonally.
 // Lin steps back in to count before the far end is drawn. Ji stays
 // outside the near fold until Chen steers the return alone.
 goLocal('lin',1608,1608.87,[.958,1.648]);
 goLocal('lin',1610.65,1611.20,dest('lin','cat'));
 goLocal('ji',1608,1608.76,[.985,1.576]);
 goLocal('ji',1626.78,1628,dest('ji','cat'));
 group(1634,1747,routeToCat.slice().reverse());
 // One short route from formation to distinct palm marks, separated in X.
 // Sequence is staggered to avoid crossing; all five positions remain distinct.
 const waitingChen=[palms.chen[0],2.990],keyFoot=[-3.72,2.852],handoffLin=[-3.694,2.852],lockFoot=[-3.72,2.892],blockFoot=[palms.chen[0]-.0016,palms.chen[1]-.001];
 // Cheng must first reach slot three; only afterwards can her own hand
 // leave the recess and proceed to the palm row. The other actors vacate it.
 goLocal('zhou',1747.1,1748.0,[-3.640,2.840]);
 goLocal('cheng',1748.2,1751.1,deliveryFeet[2]);
 go('cheng',1751.8,1754.4,[[deliveryFeet[2][0],2.820],[slotFeet[2][0],2.820],slotFeet[2]]);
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
  ['08','第一枚回垫 · 金属声引猫回望',403,495,'green_slots'],['09','书桌斜缝 · 木轴偏移',495,690,'desk_under'],
  ['10','轴先合法，后跟越线',690,710,'pod'],['11','周之之试压 · 松手归零',710,720,'pod'],
  ['12','陈默连续四十五秒',720,765,'pod'],['13','二芯回垫、杯影',765,1118,'desk_under'],
  ['14','布环与椅脚木刺',1118,1280,'cat_hook'],['15','程希右鞋、纪衡左鞋',1280,1410,'cat'],
  ['16','仅松半指，陈默鞋带被钩',1410,1505,'pod'],['17','先松手 · 解扣 · 第三芯上轴',1505,1631,'cat'],
  ['18','回收、取钥、交钥、插钥、５掌',1631,1798,'green_slots'],['19','陈默本人末掌 30:00',1798,1800,'green_slots']
 ].map(([id,label,start,end,camera])=>({id,label,start,end,camera}));
 function floorHeight(p){let [x,z]=p;if(Math.abs(x-gm.x)<=.18&&Math.abs(z-gm.z)<=.12)return gm.h+.0024;if(Math.abs(x-gm.x)<=gm.w/2&&Math.abs(z-gm.z)<=gm.d/2)return gm.h;if(Math.abs(x+.6)<=8.45/2&&Math.abs(z-.4)<=4.95/2)return .006;return 0;}
 const clamp=v=>Math.max(0,Math.min(1,v));
 const smooth=v=>{v=clamp(v);return v*v*(3-2*v);};
 const wrapperAnchor=[-3.516,.012,2.780],paperCatPosition=[-3.500,2.790];
 function directorWrapperAt(t){const pawPress=smooth((t-478.5)/.15)*(1-smooth((t-480.2)/1.2));
   return {p:wrapperAnchor.slice(),yaw:0,foldback:[.002,.005,.0035,.009],crease:smooth((t-478.5)/.45),press:pawPress,visible:true};
 }

 // Director uses the same board and separated egress slope as the real
 // interaction mode. Shared furniture floorHeight remains unchanged.
 function actorHeight(id,t,p){
  const [x,z]=p,base=floorHeight(p),sheet=Math.abs(x-wrapperAnchor[0])<.023&&Math.abs(z-wrapperAnchor[2])<.020?globalThis.EP01Wrapper?.supportY?.(directorWrapperAt(t),x,z):null,h=Number.isFinite(sheet)?Math.max(base,sheet):base;
  // Director's actual woven ramp support, matching the same physical
  // surface profile as stage-view.updateCloth. Foot-level queries and
  // body roots both use it; actors no longer stand through the linen.
  if(t>=74&&t<88&&x>=-3.848&&x<=-3.838&&z>=.321&&z<=.3465)return Math.max(h,.00886);
  if(id==='aye'&&t>=78.3&&t<88&&x>=-3.865&&x<=-3.785&&z>=.325&&z<=.375)return h+.003+.0005/Math.cos(.055)+(x+3.825)*Math.tan(.055);
  if(t>=88&&t<403&&x>=-3.865&&x<=-3.785){
   const u=(x+3.865)/.080,w=.050+.025*u*u,v=Math.abs((z-.35)*2/w);
   if(v<=1){const edge=v**3,pressed=t>=110&&t<380,tension=t>=95&&t<380;
    return h+.0013+.0044*u+(pressed?.0002:.005)*Math.sin(u*Math.PI/2)*edge+(tension?0:.0025)*Math.sin(Math.PI*u)*(1-edge);}
  }
  if(id==='aye'&&t>=690&&t<=773)return Math.max(h,.005*clamp((x-(pod.x-.09))/.030));
  if(Math.abs(z-A.lever[1])<=.012&&x>=A.lever[0]-.028&&x<=A.lever[0]+.0255)return Math.max(h,.005*clamp((x-(A.lever[0]-.028))/.0125));
  return h;
 }
 // A hand holds the actual 6.5 mm woven circumference, leaving the hollow
 // centre free for the chair barb. Keep the approach on the near edge.
 function ringGrip(p){
  const angle=Math.PI/3*clamp((A.catHook[0]-p[0])/.0115);
  return [p[0]-.0065*Math.cos(angle),p[1],p[2]+.0065*Math.sin(angle)];
 }
 function ringAt(t){
  const s=u=>{u=clamp(u);return u*u*(3-2*u)},lift=s((t-1150)/3),slide=s((t-1153)/3),lower=s((t-1156)/2),h=.0009+.0201*lift-.011*lower;
  // Horizontal ring: lift clear above the vertical barb tip, centre it,
  // then settle down around the post; never tunnel the side through wood.
  return {p:[A.catHook[0]-.0115*(1-slide),floorHeight(A.catHook)+h,A.catHook[1]],engaged:t>=1158,holder:t>=1146&&t<1158?'ji':null,skillBy:null,phase:t<1146?'waiting':t<1150?'grip':t<1153?'lifting':t<1156?'sliding':t<1158?'settling':t<1160?'engagedHold':'anchored'};
 }
 function role(id,t,p){
  let kind='idle',hand=null,target=null;
  // Actions are short beats, not a single static pose for an entire scene.
  // Actual prop contacts below retain the same physical anchors.
  if(t<0)kind=id==='zhou'?'signal':id==='lin'||id==='cheng'?'crouch':id==='chen'?'listen':id==='ji'?'reach':'point';
  if(t>=0&&t<52){kind=id==='zhou'?'signal':id==='lin'?'point':id==='cheng'?'crouch':'listen';}
  if(t>=10&&t<15){kind=id==='zhou'?'signal':id==='chen'?'listen':'crouch';}
  if(t>=52&&t<403){
   kind={aye:'kneel',zhou:'hold',cheng:'kneel',ji:'crouch',chen:'kneel',lin:'crouch'}[id];
   if(id==='aye'&&t>=79.24&&t<81.8){kind='floorPress';hand='R';target=[-3.830,actorHeight(id,t,[-3.830,.336]),.336];}
   if(id==='aye'&&t>=82&&t<85)kind='kneel';
   if(id==='aye'&&t>=71&&t<78){kind='kneelPress';hand='R';target=[-3.824,.024,.329];}
   if(id==='cheng'&&t>=74&&t<78){kind='floorPress';hand='R';target=[-3.843,.00886,.34];}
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
  if(t>=480&&t<495)kind='crouch';
  if(id==='aye'&&t>=479.25&&t<=480.28){kind='clutch';hand='R';target=[A.slot[0][0],gm.h+.003,A.slot[0][1]];}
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
  if(id==='cheng'&&t>=937.7&&t<=938.27){kind='clutch';hand='R';target=[A.slot[1][0],gm.h+.003,A.slot[1][1]];}
  if(t>=1108&&t<1118)kind=id==='cheng'?'crouch':id==='lin'?(t>=1112&&t<1113?'crouch':'point'):'listen';
  if(t>=1128&&t<1280){kind=id==='ji'?(t>=1146&&t<1150?'floorPress':t>=1150&&t<1160?'point':t>=1160&&t<1167?'crouch':'idle'):id==='lin'?'point':id==='cheng'?'crouch':id==='chen'?'kneel':'listen';if(id==='ji'&&t>=1146&&t<1158){hand='R';kind='floorPress';target=ringGrip(ringAt(t).p);}}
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
  if(id==='cheng'&&t>=1754.7&&t<=1755.25){kind='clutch';hand='R';target=[A.slot[2][0],gm.h+.003,A.slot[2][1]];}
  // Real key ring/lock anchors shared with live geometry. The same hand
  // owns the ring from pickup through transport until the overlap handoff.
  let keyGrip=false;
  const ring=[A.key[0]-.004,gm.h+.005,A.key[1]],shared=[-3.707,gm.h+.017,2.852];
  if(id==='zhou'&&t>=1759.8&&t<1763.2||id==='lin'&&t>=1762.6&&t<1768){
   keyGrip=true;kind='reach';hand='R';
   const f=id==='zhou'?shared:A.lock,dx=f[0]-p[0],dz=f[id==='zhou'?2:1]-p[1],d=Math.hypot(dx,dz)||1;
   const reach=id==='lin'?.0048:.0065,carry=[p[0]+dx/d*reach,gm.h+(id==='lin'?.0166:.015),p[1]+dz/d*reach];
   if(id==='zhou'){
    if(t<1760.85){const k=ease((t-1760.05)/.8);kind=t<1760.52?'floorPress':'kneelPress';target=lerp(ring,carry,k);}
    else target=t<1763.2?lerp(carry,shared,ease((t-1762.05)/.55)):lerp(shared,carry,ease((t-1763.2)/.35));
   }else if(t<1763.2)target=shared;
   else if(t<1763.8)target=lerp(shared,carry,ease((t-1763.2)/.6));
   else if(t<1766.42)target=carry;
   else {const upper=[A.lock[0],gm.h+.0205,A.lock[1]],seat=[A.lock[0],gm.h+.0165,A.lock[1]];kind='kneelPress';target=t<1766.68?lerp(carry,upper,ease((t-1766.42)/.26)):lerp(upper,seat,ease((t-1766.68)/.32));}
  }
  if(t>=1796.9&&t<=1798&&id==='aye')kind='idle';
  const palmTime={zhou:1780,lin:1784,cheng:1788,ji:1792,aye:1795,chen:1800}[id];
  if(t>=palmTime-.35&&t<=palmTime+.32){kind='floorPress';hand='R';target=[palms[id][0],gm.h+.003,palms[id][1]];}
  const buckleFlip=id==='chen'&&(t>=778.8&&t<779.5||t>=780.7&&t<781.4),tighten=id==='ji'&&t>=644&&t<=652,deskHold=id==='zhou'&&t>=644&&t<=652,unwind=id==='ji'&&t>=699&&t<=702,approachUnwind=id==='ji'&&t>=698.8&&t<699,pushBack=id==='aye'&&deskPushing(t);
  if(tighten||deskHold){kind=tighten?'crouch':'floorPress';hand='R';target=tighten?[4.115,floorHeight([4.115,1.58])+.004,1.58]:[4.08,floorHeight([4.08,1.535])+.004,1.535];}
  if(unwind||approachUnwind){const k=spoolKinematicsAt(t),sp=propSpool(t),ax=Math.sin(k.yaw),az=Math.cos(k.yaw),u=.022,r=.0023,approach=approachUnwind?1-ease((t-698.8)/.2):0;kind='floorPress';hand='R';target=[sp[0]+u*ax+r*Math.cos(k.spin)*az+.0015*approach,directorDeskAt(t).base+.003+r*Math.sin(k.spin)+.003*approach,sp[1]+u*az-r*Math.cos(k.spin)*ax+.003*approach];}
  if(pushBack){const d=directorDeskAt(t),sp=propSpool(t),ax=Math.sin(d.yaw),az=Math.cos(d.yaw),u=.01975;kind='kneelPress';hand='R';target=[sp[0]+u*ax,d.base+.006,sp[1]+u*az];}
  if(buckleFlip){const d=directorDeskAt(t),sp=propSpool(t),angle=Math.PI*d.flip,u=.0065*Math.cos(angle)-.00045*Math.sin(angle),v=.0065*Math.sin(angle)+.00045*Math.cos(angle);kind='crouch';hand='R';target=[sp[0]+u*Math.cos(d.yaw),d.base+.005+v,sp[1]-u*Math.sin(d.yaw)];}
  const deskBrace=!!(buckleFlip||tighten||deskHold||unwind||approachUnwind||pushBack);
  return{kind,hand,target,keyGrip,buckleFlip,tighten,deskHold,unwind,approachUnwind,pushBack,deskBrace,transport:buckleFlip||tighten||deskHold||pushBack||unwind||approachUnwind||keyGrip&&id==='lin'&&t>=1766&&t<1766.8};
 }
 // A distinct staging intention/focus for each person, at every part of the
 // room. These are director labels and gaze targets, never scored interactions.
 const taskRoles=[
  [-11,0,{aye:'等周之之的出发手势',zhou:'确认退路、发号预备',cheng:'观察地板缝和尺度',ji:'确认脚下绿边',chen:'观察棕线与避险点',lin:'比对地缝与腕环'}],
  [0,52,{aye:'沿队伍外侧布带牵轴，停步听口令',zhou:'领队信号、控制间距',cheng:'沿安全侧观察光影',ji:'确认轴端和布带余量',chen:'读扫地机路线和节拍',lin:'确认安全外路'}],
  [52,403,{aye:'试抬、蹬槽上坡、卷轴、收第一芯',zhou:'送布并稳短端',cheng:'翻底板、重塑铝片、借杯影测齿缝',ji:'压住短端',chen:'椅脚支点与布桥',lin:'比缝宽，组织空轴往返'}],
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
  else if(t>=10&&t<15)xz=id==='aye'?at('zhou',t).p:S.robotPosition(t);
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
 function rawKind(id,t){const q=at(id,t),r=role(id,t,q.p),kind=q.moving?(id==='aye'&&(t>=0&&t<52&&q.speed>.065||t>=79&&t<82)?'run':'walk'):r.kind;return{q,r,kind};}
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
    amount=r.keyGrip?1:amount*(.08+.92*ramp);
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
  const skill=id==='cheng'&&t>=74&&t<78?'重塑 · 铝片起跑槽':id==='aye'&&t>=79&&t<82?'爆发 · 三秒蹬槽':id==='lin'&&t>=1112&&t<1113?'预见 · 五秒内的猫爪落点':null;
  if(faceLocked)yaw=id==='chen'?Math.atan2(A.hook[0]-q.p[0],A.hook[1]-q.p[1]):Math.PI*ease((t-1765.8)/1.4);
  return{...r,focus,yaw,walkYaw:q.yaw,faceLocked,kind,amount,poseTime,bridge,task:(taskRoles.find(a=>t>=a[0]&&t<a[1])||taskRoles.at(-1))[2][id],skill};
 }

 function interval(a,b,t,t0,t1){return lerp(a,b,Math.max(0,Math.min(1,(t-t0)/(t1-t0))));}
 function convoy(t){if(t>=380&&t<412.2)return A.sofa.slice(); // Zhou clears the moving cat; Ji/Aye retain actual shaft at the proved mouth until group re-forms.
  let p=at('zhou',t).p;return [p[0]-offsets.zhou[0],p[1]-offsets.zhou[1]];}
 // Preparation is physically outside the two central actor feet. Aye
 // takes the cloth puller's role; the shaft leaves the mat only after
 // leg clearance, follows the outer lane, and settles at the original
 // first-puzzle mouth before the calibrated 71s hand marks.
 const initialSpool=[-3.796,2.764],approachSpool=[[52,[-3.86,.28]],[55,[-3.90,.29]],[59,[-3.90,.43]],[63,[-3.82,.43]],[67.1,[-3.82,.43]],[70.1,[-3.82,.35]]];
 // Group carrier leaves the six-person centre aisle while they wait,
 // pulls the exact shaft outside their formation, then returns through the
 // same axial corridor after all six stop. No centreline threading while
 // independent people cross the shaft's 42mm swept capsule.
 const haulWindows=[[409.2,477,-.06,-.07],[495,630,-.06,-.07],[790,935,-.06,-.07],[1005,1128,.06,.07],[1631,1750,-.06,-.07]];
 function haulAt(t){return haulWindows.find(w=>t>=w[0]&&t<=w[1]);}
 function haulSpool(t){const w=haulAt(t);if(!w)return convoy(t);const [a,b,x,z]=w,axial=[0,Math.sign(z)*.100],off=[x,z],p=convoy(t),outside=add(p,off);
   const delivery=a===409.2?0:a===790?1:a===1631?2:-1,departure=a===495?0:a===1005?1:-1;
   // Round the slot row to the north on the way in and out. Ease into
   // the outer walking lane without a sideways step through a loaded slot.
   if(delivery>=0||departure===0){
    const u=Math.abs(outside[0]-A.green[0]);
    outside[1]=Math.min(outside[1],2.760+.030*ease((u-.086)/.052));
   }
   if(departure===0&&t<a+3)return lerp(deliveryStages[0],outside,ease((t-a)/3));
   if(departure===1&&t<a+3){const u=(t-a)/3,outer=[outside[0]+.020,deliveryStages[1][1]],turn=[outer[0],2.830];
    if(u<.4)return lerp(deliveryStages[1],outer,ease(u/.4));
    return u<.7?lerp(outer,turn,ease((u-.4)/.3)):lerp(turn,outside,ease((u-.7)/.3));}
   if(t<a+1.5)return add(p,lerp([0,0],axial,ease((t-a)/1.5)));
   if(t<a+3)return add(p,lerp(axial,off,ease((t-a-1.5)/1.5)));
   if(delivery>=0&&t>=b-3){const u=clamp((t-b+3)/(delivery===0?1.5:3)),goal=deliveryStages[delivery],front=[outside[0],goal[1]];return u<.35?lerp(outside,front,ease(u/.35)):lerp(front,goal,ease((u-.35)/.65));}
   if(t>b-1.5)return add(p,lerp(axial,[0,0],ease((t-b+1.5)/1.5)));
   if(t>b-3)return add(p,lerp(off,axial,ease((t-b+3)/1.5)));
   return outside;
 }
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
  if(t<477)return haulSpool(t);
  if(t<495)return deliveryStages[0].slice();
  if(t<630)return haulSpool(t);
  if(t<652)return desk;
  if(t<670)return interval(desk,[3.47,1.307],t,652,670);
  if(t<674)return [3.47,1.307];
  if(t<680)return deskPushedAt(t);
  if(t<781.5)return safe;
  if(t<786.5)return interval(safe,[desk[0],1.46],t,781.5,786.5);
  if(t<787.5)return [desk[0],1.46];
  if(t<790)return interval([desk[0],1.46],desk,t,787.5,790);
  if(t<935)return haulSpool(t);
  if(t<1005)return deliveryStages[1].slice();
  if(t<1128)return haulSpool(t);
  if(t<1608)return cat;
  if(t<1626)return interval(cat,[1.10,1.68],t,1608,1618);
  if(t<1628.5)return interval([1.10,1.68],[cat[0],1.70],t,1626,1628.5);
  if(t<1629.3)return [cat[0],1.70];
  if(t<1631)return interval([cat[0],1.70],cat,t,1629.3,1631);
  if(t<1750)return haulSpool(t);
  return deliveryStages[2].slice();
 }
 // Exact director wrap/peg support, same physical radii and sampled
 // angular extents as FirstLive.deskWrapClearance. The browser uses the
 // shared controller helper when present; model-only tests use this
 // equivalent pure geometry computation (not a scoring gate).
 const deskTurns=t=>t<699?2-2*ease((t-644)/8):2*ease((t-699)/3),deskAttached=t=>t>=630&&t<790;
 const dsSlope=.251/.562,dsLen=Math.hypot(1,dsSlope),dsStation=x=>(x-3.47)*dsLen;
 function directorRamp(p){const [x,z]=p,u=((x-3.47)+dsSlope*(z-1.307))/dsLen,v=((z-1.307)-dsSlope*(x-3.47))/dsLen;if(Math.abs(v)>.027||u<dsStation(3.599)||u>dsStation(3.668))return 0;if(u>=dsStation(3.639))return .0062*(dsStation(3.668)-u)/(dsStation(3.668)-dsStation(3.639));if(u>=dsStation(3.611))return .0062;return .006+.0002*(u-dsStation(3.599))/(dsStation(3.611)-dsStation(3.599));}
 function directorWrap(turns,spin){let r=.003;for(let [R,n] of [[.0038,Math.ceil(clamp(2-turns)*36)],[.00435,Math.ceil(clamp(1-turns)*36)]])if(n>0)for(let k=0;k<=n;k++)r=Math.max(r,R*Math.cos(Math.PI/12+k*Math.PI*1.92/36+spin));r=Math.max(r,.0014-.0023*Math.sin(spin));return r-.003+.00035;}
 function directorDeskAt(t){if(t<630||t>=790)return null;const p=propSpool(t),k=spoolKinematicsAt(t),turns=deskTurns(t),attached=deskAttached(t),api=globalThis.EP01FirstLive,surface=api?.deskSurface?api.deskSurface(p):Math.max(floorHeight(p),directorRamp(p)),clearance=attached?(api?.deskWrapClearance?api.deskWrapClearance(turns,k.spin):directorWrap(turns,k.spin)):.0007;
   return{active:true,attached,turns,markVisible:t>=702,flip:t<779.5?.5*ease((t-778.8)/.7):t<780.7?.5:.5+.5*ease((t-780.7)/.7),yaw:k.yaw,spin:k.spin,support:surface-floorHeight(p)+clearance,base:surface+clearance,buckle:[p[0],surface+clearance+.005,p[1]]};}
 // Deterministic director shaft articulation; a pause retains the last
 // measured axis angle and turn witness. Integrate signed transverse travel
 // using the actual 3mm rolling collar radius, not unsigned path length.
 const shaftStep=.025,shaftFrames=[];let shaftYaw=0,shaftSpin=0,lastShaft=propSpool(0);
 const angleDelta=(a,b)=>Math.atan2(Math.sin(a-b),Math.cos(a-b));
 for(let i=0;i<=Math.round(1800/shaftStep);i++){
  const t=i*shaftStep,p=propSpool(t),dx=p[0]-lastShaft[0],dz=p[1]-lastShaft[1],next=propSpool(Math.min(1800,t+shaftStep)),vx=next[0]-p[0],vz=next[1]-p[1];
  let target=shaftYaw;
  const nearHaul=haulWindows.find(w=>t>=w[0]-1.5&&t<=w[0]+1.5||t>=w[1]-3&&t<=w[1]);
  // A 180-degree reversal would swap the loaded pocket to the opposite
  // side of the axle at pickup. Align from the last straight section,
  // before passing the reliefs, and retain the same side at rest.
  if(t>=471&&t<=499||t>=929&&t<=1008||t>=1744)target=0;
  else if(nearHaul||t>=786.5&&t<790||t>=1628.5&&t<1631||t>=475.5&&t<495||t>=935&&t<1005||t>=1750){target=Math.abs(angleDelta(0,shaftYaw))<Math.abs(angleDelta(Math.PI,shaftYaw))?0:Math.PI;}
  else if(t>=670&&t<781)target=-.3996780691888753;
  else if(t>=50&&t<403)target=Math.abs(angleDelta(0,shaftYaw))<Math.abs(angleDelta(Math.PI,shaftYaw))?0:Math.PI; // measured first cavity requires transverse axle
  else if(Math.hypot(vx,vz)>1e-8){const a=Math.atan2(-vz,vx),b=a+Math.PI;target=Math.abs(angleDelta(a,shaftYaw))<=Math.abs(angleDelta(b,shaftYaw))?a:b;}
  const turn=Math.max(-1.6*shaftStep,Math.min(1.6*shaftStep,angleDelta(target,shaftYaw)));
  const mid=shaftYaw+turn*.5;const radius=deskAttached(t)?Math.max(.003,.003+directorWrap(deskTurns(t),shaftSpin)-.00035):.003;
  shaftSpin-=(dx*Math.cos(mid)-dz*Math.sin(mid))/radius;
  shaftSpin-=4*Math.PI*(ease((t-644)/8)-ease((t-shaftStep-644)/8));
  shaftSpin+=4*Math.PI*(ease((t-699)/3)-ease((t-shaftStep-699)/3));
  shaftYaw+=turn;shaftFrames.push({yaw:shaftYaw,spin:shaftSpin});lastShaft=p;
 }
 function spoolKinematicsAt(t){const f=clamp(t/1800)*(shaftFrames.length-1),i=Math.min(shaftFrames.length-2,Math.floor(f)),u=f-i,a=shaftFrames[i],b=shaftFrames[i+1];return{yaw:a.yaw+(b.yaw-a.yaw)*u,spin:a.spin+(b.spin-a.spin)*u};}
 // The same flat 14mm carrier remains physically tethered to the shaft.
 // Through a narrow actor aisle it hangs off the axial tip; in open space
 // it swings continuously to the familiar 9mm side pocket, never crossing
 // the 42mm x 6mm shaft capsule.
 function cargoAxisWeight(t){const spans=[[324,327,410.7,412.2],[786.5,787.5,791.5,793],[1615,1618,1632.5,1634]];for(const [a,b,c,d] of spans)if(t>=a&&t<=d)return t<b?ease((t-a)/(b-a)):t<c?1:1-ease((t-c)/(d-c));return 0;}
 function directorCargoPosition(t){
  const p=propSpool(t),y=spoolKinematicsAt(t).yaw,ax=Math.sin(y),az=Math.cos(y),bx=-az,bz=ax,w=cargoAxisWeight(t),theta=(1-w)*Math.PI/2,cs=Math.cos(theta),sn=Math.sin(theta),R0=sn>1e-8&&.009/sn*cs<=.021?.009/sn:.021*cs+Math.sqrt(Math.max(0,.009**2-(.021*sn)**2)),R=R0+.020*w*w,sign=(az>=0?1:-1)*(t>=786&&t<=793?-1:1);
  return[p[0]+R*(sign*cs*ax+sn*bx),p[1]+R*(sign*cs*az+sn*bz)];
 }
 function cargoSurface(t,p,yaw){let h=floorHeight(p),ax=Math.sin(yaw),az=Math.cos(yaw),bx=Math.cos(yaw),bz=-Math.sin(yaw);for(let u of [-.007,0,.007])for(let v of [-.007,0,.007]){const q=[p[0]+u*ax+v*bx,p[1]+u*az+v*bz];h=Math.max(h,actorHeight('aye',t,q),t>=630&&t<790?Math.max(floorHeight(q),directorRamp(q)):0);}return h;}
 function oldShaftBase(t,p){const x=p[0],r=t>=88&&t<403?(x>=-3.865?.0013+Math.min(.08,x+3.865)*.055:x>=-3.870?.00065+.00065*(x+3.870)/.005:.00065):.0007;return floorHeight(p)+r;}
 // Height is the least continuous upper envelope of the real complete
 // shaft/pocket footprint across 6mm rug and green-pad steps. A visible
 // two-ended cloth sling supports the barrel while above either surface.
 const shaftHeights=[],liftSamples=[],liftRate=.030;
 for(let i=0;i<shaftFrames.length;i++){
  const t=i*shaftStep,p=propSpool(t),yaw=shaftFrames[i].yaw,ax=Math.sin(yaw),az=Math.cos(yaw),bx=Math.cos(yaw),bz=-Math.sin(yaw);let hi=floorHeight(p),lo=hi;
  for(const u of [-.021,-.0105,0,.0105,.021])for(const v of [-.003,0,.003]){const q=[p[0]+u*ax+v*bx,p[1]+u*az+v*bz],h=actorHeight('aye',t,q);hi=Math.max(hi,h);lo=Math.min(lo,h);}
  if(t>=327&&!(t>=652&&t<787))hi=Math.max(hi,cargoSurface(t,directorCargoPosition(t),yaw));
  // The textile pocket is supported separately once the last chip
  // is lifted. Lower the idle roller onto the 14.3 mm green plate.
  const settle=.00080*Math.max(1-smooth(t/.32),smooth((t-477.4)/.6)*(1-smooth((t-494.4)/.6)),
    smooth((t-936)/.6)*(1-smooth((t-1004.4)/.6)),smooth((t-1751.8)/.60));
  const base=Math.max(oldShaftBase(t,p),hi+.0007)-settle;shaftHeights.push(base);liftSamples.push({lo,hi,old:oldShaftBase(t,p)});
 }
 for(let i=1;i<shaftHeights.length;i++)shaftHeights[i]=Math.max(shaftHeights[i],shaftHeights[i-1]-liftRate*shaftStep);
 for(let i=shaftHeights.length-2;i>=0;i--)shaftHeights[i]=Math.max(shaftHeights[i],shaftHeights[i+1]-liftRate*shaftStep);
 // While the visible two-ended sling carries the shaft over a raised
 // edge, it translates without a floor-rolling angular increment.
 let carriedSpin=shaftFrames[0].spin,lastCarryP=propSpool(0);
 for(let i=1;i<shaftFrames.length;i++){const t=i*shaftStep,info=liftSamples[i],lift=shaftHeights[i]-info.lo>.002||shaftHeights[i]-info.old>.0005,free=lift&&!(t>=52&&t<403)&&!(t>=630&&t<790),p=propSpool(t),mid=(shaftFrames[i-1].yaw+shaftFrames[i].yaw)*.5,radius=deskAttached(t)?Math.max(.003,.003+directorWrap(deskTurns(t),carriedSpin)-.00035):.003;
   if(!free)carriedSpin-=((p[0]-lastCarryP[0])*Math.cos(mid)-(p[1]-lastCarryP[1])*Math.sin(mid))/radius;
   carriedSpin-=4*Math.PI*(ease((t-644)/8)-ease((t-shaftStep-644)/8));
   carriedSpin+=4*Math.PI*(ease((t-699)/3)-ease((t-shaftStep-699)/3));shaftFrames[i].spin=carriedSpin;lastCarryP=p;}
 function directorShaftAt(t){const p=propSpool(t),desk=directorDeskAt(t);if(desk)return{base:desk.base,lift:false};if(t>=52&&t<320)return{base:oldShaftBase(t,p),lift:false};
  const f=clamp(t/1800)*(shaftHeights.length-1),i=Math.min(shaftHeights.length-2,Math.floor(f)),u=f-i,base=shaftHeights[i]+(shaftHeights[i+1]-shaftHeights[i])*u,info=liftSamples[i];return{base,lift:base-info.lo>.002||base-info.old>.0005};
 }
 function cargoGripAt(plan,t){
  const p=at(plan.owner,t).p,y=actorHeight(plan.owner,t,p),slot=A.slot[plan.chip-1],stage=deliveryStages[plan.chip-1],pickup=[stage[0]-.009,stage[1]],pickupBase=floorHeight(pickup)+.0008,pickGrip=[pickup[0],pickupBase+.0013,pickup[1]],dx=slot[0]-p[0],dz=slot[1]-p[1],d=Math.hypot(dx,dz)||1,
   carry=[p[0]+dx/d*.0048,y+.0166,p[1]+dz/d*.0048],finish=[slot[0],gm.h+.0025,slot[1]];
  if(t<plan.grab)return pickGrip;
  if(t<plan.carry)return lerp(pickGrip,carry,ease((t-plan.grab)/(plan.carry-plan.grab)));
  if(t<plan.arrive)return carry;
  return lerp(carry,finish,ease((t-plan.arrive)/(plan.done-plan.arrive)));
 }
 function directorCargoAt(t){
  if(t<327||t>=652&&t<787)return null;const scale=t>=644&&t<652?1-ease((t-644)/8):t>=787&&t<790?ease((t-787)/3):1,plan=cargoPlan.find(a=>t>=a.take-3&&t<a.done),shaft=propSpool(t),k=spoolKinematicsAt(t),p=directorCargoPosition(t),base=directorShaftAt(t).base,surface=cargoSurface(t,p,k.yaw),pocketY=Math.max(surface+.0004,base-.0003),chipY=pocketY+.0004,
   dx=p[0]-shaft[0],dz=p[1]-shaft[1],d=Math.hypot(dx,dz)||1,ax=Math.sin(k.yaw),az=Math.cos(k.yaw),bx=Math.cos(k.yaw),bz=-Math.sin(k.yaw),u=Math.max(-.021,Math.min(.021,dx*ax+dz*az)),v=Math.max(-.0025,Math.min(.0025,dx*bx+dz*bz)),edge=.007/Math.max(Math.abs((dx*ax+dz*az)/d),Math.abs((dx*bx+dz*bz)/d),1e-8);
  const tether=[[shaft[0]+u*ax+v*bx,base+.0012,shaft[1]+u*az+v*bz],[p[0]-dx/d*edge,pocketY+.0004,p[1]-dz/d*edge]];
  const owner=plan&&t>=plan.grab?plan.owner:null,grip=plan&&t>=plan.reach?cargoGripAt(plan,t):null;
  return{chip:plan?.chip??null,p,yaw:k.yaw,pocketY,chipY,tether,scale,loaded:!!plan&&t>=plan.take&&t<plan.grab,owner,grip,pickupBlend:owner?ease((t-plan.grab)/.15):0,seatBlend:owner?ease((t-plan.done+.15)/.15):0,phase:owner?'held':plan&&t>=plan.take?'carried':plan?'loading':'empty'};
 }
 function directorChipWorld(c,hand){
  const rest=[c.p[0],c.chipY,c.p[1]],held=[hand[0],hand[1]-.0013,hand[2]],slot=A.slot[c.chip-1],seat=[slot[0],gm.h+.0012,slot[1]];
  return lerp(lerp(rest,held,c.pickupBlend),seat,c.seatBlend);
 }
 function propsAt(t){
  const spool=propSpool(t),cargo=directorCargoPosition(t);
  const chip=(plan,source)=>{
    if(t>=plan.done)return A.slot[plan.chip-1];if(t>=plan.grab){const p=cargoGripAt(plan,t);return[p[0],p[2]];}if(t>=plan.take)return cargo;if(t<plan.pick)return source;
    return interval(source,cargo,t,plan.pick,plan.take);
  };
  return{spool,chips:[chip(cargoPlan[0],A.chip1),chip(cargoPlan[1],A.chip2),chip(cargoPlan[2],A.chip3)]};
 }
 // Actual director loading envelope: the disc remains on the visible
 // cloth as it travels from its original recess into the same carrier.
 function directorLoadingAt(t,props,cargo){const plan=cargoPlan.find(a=>t>=a.pick-.5&&t<a.take);if(!plan)return null;
   const p=props.chips[plan.chip-1],yaw=spoolKinematicsAt(t).yaw,ground=floorHeight(p),surface=cargoSurface(t,p,yaw),
    initial=ease((t-plan.pick+.5)/.5),finish=ease((t-plan.take+1)/1),base=ground+(Math.max(ground,surface)+.0008-ground)*initial,
    y=cargo&&Number.isFinite(cargo.chipY)?base+(cargo.chipY-base)*finish:base;
   return{chip:plan.chip,p:p.slice(),y,initial,finish};
 }
 // Director transport is a visible cloth loop attached to an actual
 // actor grip and projected shaft end, not a floating object following a camera.
 function directorTowAt(t,players){
  const intervals=[[.32,70.1,'aye'],[403,409.2,'ji'],[409.2,476.55,'aye'],[495,630,'aye'],[780.7,790,'aye'],[790,935,'aye'],[1005,1128,'ji'],[1626,1631,'chen'],[1631,1750,'aye']];
  const run=intervals.find(v=>t>=v[0]&&t<v[1]);if(!run)return null;
  const id=run[2],a=players[id],p=propSpool(t),dx=p[0]-a.p[0],dz=p[1]-a.p[1],l=Math.hypot(dx,dz)||1;
  const grip=[a.p[0]+dx/l*.009,a.y+.021,a.p[1]+dz/l*.009];
  const yaw=spoolKinematicsAt(t).yaw,ax=Math.sin(yaw),az=Math.cos(yaw);
  const u=Math.max(-.0205,Math.min(.0205,(a.p[0]-p[0])*ax+(a.p[1]-p[1])*az));
  const shaft=[p[0]+ax*u,directorShaftAt(t).base+.0045,p[1]+az*u];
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
 // Keep the surveyed XZ centreline and arrival marks. Yaw is a continuous
 // shortest-arc turn around bends and at the entry/exit of each native walk.
 function catTransit(t,t0,t1,path,startYaw,endYaw,finalReverse=false){
   const u=clamp((t-t0)/(t1-t0)),ds=path.slice(1).map((b,i)=>distances(path[i],b)),total=ds.reduce((a,b)=>a+b,0),d=u*total;
   const yaw=path.slice(1).map((b,i)=>Math.atan2(b[1]-path[i][1],path[i][0]-b[0]));
   if(finalReverse)yaw[yaw.length-1]+=Math.PI;
   const mix=(a,b,k)=>a+Math.atan2(Math.sin(b-a),Math.cos(b-a))*ease(k);
   const secs=ds.map(v=>v/total*(t1-t0)),times=[t0];for(const n of secs)times.push(times.at(-1)+n);
   let i=0,prior=0;while(i<ds.length-1&&d>prior+ds[i])prior+=ds[i++];
   let y=yaw[i];
   const ws=Math.min(1.25,secs[0]*.45),we=Math.min(1.25,secs.at(-1)*.45);
   if(i===0&&t<t0+ws)y=mix(startYaw,yaw[0],(t-t0)/ws);
   if(i===ds.length-1&&t>t1-we)y=mix(yaw.at(-1),endYaw,(t-(t1-we))/we);
   for(let j=1;j<times.length-1;j++){const w=Math.min(.90,secs[j-1]*.4,secs[j]*.4);if(Math.abs(t-times[j])<=w)y=mix(yaw[j-1],yaw[j],(t-times[j]+w)/(2*w));}
   return {p:lerp(path[i],path[i+1],(d-prior)/ds[i]),yaw:y,moving:true,reverse:finalReverse&&i===ds.length-1};
 }
 function catAt(t){
   if(t<35)return {p:catRoute[0],yaw:0,moving:false};
   if(t>=536)return {p:A.catPaw.slice(),yaw:0,moving:false,thirdPressY:.0173,attention:t>=1390&&t<1410||t>=1608&&t<1615,thirdReaction:t>=1390&&t<1410?.25:t>=1608&&t<1615?.85:0};
   if(t>=535)return {p:interval(catRoute[0],A.catPaw,t,535,536),yaw:0,moving:true,thirdPressY:.0173};
   if(t<88)return catTransit(t,35,88,sofaCatPath,0,-Math.PI/2);
   if(t<403)return {p:sofaPaw,yaw:-Math.PI/2,moving:false,pressRise:.0042};
   // Back clear of the sofa before turning; no body sweep through upholstery.
   if(t<407)return {p:interval(sofaPaw,[-3.52,.66],t,403,407),yaw:-Math.PI/2,moving:true,reverse:true};
   if(t<409)return {p:[-3.52,.66],yaw:-Math.PI/2+Math.PI*(t-407)/2,moving:true};
   if(t<478.5)return catTransit(t,409,478.5,[[-3.52,.66],...sofaGreen.slice(2),paperCatPosition],Math.PI/2,0);
   if(t<495)return {p:paperCatPosition.slice(),yaw:0,moving:false,paperPress:{anchor:[wrapperAnchor[0],wrapperAnchor[2]],amount:smooth((t-480.2)/1.2)}};
   return catTransit(t,495,535,[paperCatPosition,...directorCatRoute.slice().reverse().slice(0,-1),[.82,1.72],catRoute[0]],0,0,true);
 }
  const ruleEvents=[
  [480,'deliverChip',1,'aye'],[690,'crossLine','aye'],[710,'pressRescue','zhou'],[712,'releaseRescue'],[720,'pressRescue','chen'],
  [938,'deliverChip',2,'cheng'],[1755,'deliverChip',3,'cheng'],[1760,'takeKey','zhou'],[1763,'transferKey','zhou','lin'],[1767,'insertKey','lin'],
  [1780,'pressPalm','zhou'],[1784,'pressPalm','lin'],[1788,'pressPalm','cheng'],[1792,'pressPalm','ji'],[1795,'pressPalm','aye'],[1800,'pressPalm','chen']
 ];
 function ruleAt(t){let g=new Game();if(t< -10)return g.getState();g.startPrep();if(t<0){g.tick(t+10);return g.getState()}g.tick(10);let last=0;
  for(let [when,op,...params] of ruleEvents){if(when>t)break;g.tick(when-last);last=when;let result=g[op](...params);if(!result.ok)throw Error('replay rule rejected '+when+' '+op+' '+result.reason);}
  if(t>last)g.tick(t-last);return g.getState()
 }
 // One director-only physical key transform, also used by the native
 // key audit. Ring local centre (-4,+1,0) mm, exact live lock seat.
 function directorKeyPose(t,owner,zhouHand,linHand){
  const hatch=ease((t-1755)/.4),reveal=ease((t-1755.4)/.25),seat=[A.lock[0]-.001,gm.h+.0125,A.lock[1]];
  let p=[A.key[0],gm.h+.004-.00394*(1-reveal),A.key[1]],rotation=0;
  if(owner==='zhou'||owner==='lin'){
   let hand=owner==='zhou'?zhouHand:linHand;
   if(t>=1762.92&&t<=1763.08&&zhouHand&&linHand)hand=lerp(zhouHand,linHand,ease((t-1762.92)/.16));
   rotation=owner==='lin'?-Math.PI/2*ease((t-1766.42)/.26):0;
   if(hand)p=[hand[0]+.004*Math.cos(rotation)+.001*Math.sin(rotation),hand[1]+.004*Math.sin(rotation)-.001*Math.cos(rotation),hand[2]];
  }else if(owner==='inserted'){rotation=-Math.PI/2;p=seat;}
  return{visible:owner!=='hidden'&&reveal>0,hatch,reveal,p,rotation};
 }
 // Scripted visual-only route sketch, with one continuous physical pencil
 // grip and precise tip trace. No rule or score is created by this prop.
 const pencilPaper=[.952,floorHeight([.952,1.637]),1.637],pencilMarks=[[-.004,-.0025],[-.001,.0025],[.0015,-.001],[.004,.0025]],pencilLen=.00525;
 const pencilNorm=v=>{const d=Math.hypot(...v)||1;return v.map(x=>x/d)};
 const pencilDrawDir=pencilNorm([-.35,-.8,.49]),pencilFlat=[-1,0,0],pencilRest=[.948,pencilPaper[1]+.00062,1.643],pencilFinal=[.931,pencilPaper[1]+.00062,1.633],
   giveA=[.949,pencilPaper[1]+.0165,1.636],giveC=[.931,pencilPaper[1]+.0165,1.636];
 function pencilDraw(u){const k=clamp(u)*3,i=Math.min(2,Math.floor(k)),point=lerp(pencilMarks[i],pencilMarks[i+1],k-i),tip=[pencilPaper[0]+point[0],pencilPaper[1]+.00018,pencilPaper[2]+point[1]];
   return {tip,p:tip.map((v,i)=>v-pencilLen*pencilDrawDir[i]),dir:pencilDrawDir};}
 function directorPencilAt(t,players){
  const draw0=pencilDraw(0),draw1=pencilDraw(1),progress=clamp((t-1130.3)/6);
  let p=pencilRest,dir=pencilFlat,holder='floor',phase='waiting';
  if(t>=1129.8&&t<1130.3){const u=ease((t-1129.8)/.5);p=lerp(pencilRest,draw0.p,u);dir=pencilNorm(lerp(pencilFlat,pencilDrawDir,u));holder='lin';phase='pickup';}
  else if(t>=1130.3&&t<1136.3){const d=pencilDraw(progress);p=d.p;dir=d.dir;holder='lin';phase='draw';}
  else if(t>=1136.3&&t<1138.4){const u=ease((t-1136.3)/2.1);p=lerp(draw1.p,giveA,u);dir=pencilNorm(lerp(pencilDrawDir,pencilFlat,u));holder='lin';phase='raise';}
  else if(t>=1138.4&&t<1139.0){p=giveA;holder=t<1138.7?'lin':'aye';phase='handoffA';}
  else if(t>=1139&&t<1141.2){p=lerp(giveA,giveC,ease((t-1139)/2.2));holder='aye';phase='carry';}
  else if(t>=1141.2&&t<1142.0){p=giveC;holder=t<1141.6?'aye':'chen';phase='handoffC';}
  else if(t>=1142&&t<1144){p=lerp(giveC,pencilFinal,ease((t-1142)/2));holder='chen';phase='lower';}
  else if(t>=1144){p=pencilFinal;phase='rest';}
  const hands=phase==='handoffA'?['lin','aye']:phase==='handoffC'?['aye','chen']:holder==='floor'?[]:[holder];
  if(t>=1129.4&&t<1129.8)hands.push('lin');
  for(const id of hands){const a=players[id];a.hand='R';a.target=p.slice();const h=p[1]-a.y;a.kind=h<.014?'clutch':'reach';a.amount=1;a.transport=true;a.pencilGrip=true;}
  return{p:p.slice(),dir:dir.slice(),holder,phase,paper:pencilPaper.slice(),marks:pencilMarks.map(v=>v.slice()),progress,visible:true,hands};
 }
 // Ji holds the second belt end while walking backwards, routed round the
 // outside of the moving formation, not through any teammate's feet.
 function directorAssistAt(t,players,tow){
  if(t<790.9||t>934.2||!tow||tow.actor!=='aye')return null;
  const a=players.ji,p=propSpool(t),kin=spoolKinematicsAt(t),ax=Math.sin(kin.yaw),az=Math.cos(kin.yaw),primary=(tow.shaftAnchor[0]-p[0])*ax+(tow.shaftAnchor[2]-p[1])*az,sign=primary>=0?-1:1;
  // Initial/final rotation happens while the actors are standing. The
  // reverse-facing walking pose is then driven by real route distance.
  const weight=ease((t-790.9)/2.1)*(1-ease((t-932)/2.2)),travelYaw=a.yaw;
  a.yaw=travelYaw+Math.PI*weight;a.faceLocked=true;a.hand='R';a.target=[a.p[0]+.008,a.y+.020,a.p[1]];a.transport=true;a.amount=1;
  if(!a.moving)a.kind='hold';
  const grip=a.target.slice(),front=Math.min(...ids.map(i=>players[i].p[1]))-.037,right=Math.max(...ids.map(i=>players[i].p[0]))+.037,
   ground=(x,z)=>[x,floorHeight([x,z])+.0008,z],shaft=[p[0]+sign*.0205*ax,directorShaftAt(t).base+.0045,p[1]+sign*.0205*az];
  return{actor:'ji',shaftAnchor:shaft,gripTarget:grip,path:[shaft,ground(p[0],front),ground(right,front),ground(right,grip[2]),[right,grip[1],grip[2]],[grip[0]+.0025,grip[1],grip[2]]],reverseWeight:weight};
 }
 // Close director lens for real lifting/rolling transitions only. The
 // surveyed side remains constant throughout each shot (no camera flips).
 const carrierShots=[[1.8,3.5,1],[18.3,19,-1],[403.1,409,1],[452.2,453.2,1],[469.3,471.9,1],[499.4,501.1,1],[511.9,512.6,-1],[622.2,622.9,1],[797.15,798.2,1],[916.1,917,1],[928.4,930.5,1],[1009.1,1010,-1],[1025.1,1026,-1],[1728.7,1730,1],[1742.7,1745.2,1]];
 function carrierCameraAt(t,players,tow,shaft){const shot=carrierShots.find(([a,b])=>t>=a&&t<=b);if(!shot||!tow)return null;
   const p=propSpool(t),a=players[tow.actor],l=Math.hypot(a.p[0]-p[0],a.p[1]-p[1])||1,dx=(a.p[0]-p[0])/l,dz=(a.p[1]-p[1])/l,x=(p[0]+a.p[0])/2,z=(p[1]+a.p[1])/2,side=shot[2],cx=x-dz*.095*side-dx*.045,cz=z+dx*.095*side-dz*.045;
   return{pos:[cx,Math.max(a.y,shaft.base,floorHeight([cx,cz]))+.072,cz],target:[x,Math.max(shaft.base,a.y)+.012,z],fov:50};
 }
 function sample(t){
  t=Math.max(-11,Math.min(1800,t));
  const rule=ruleAt(t);
  const players=Object.fromEntries(ids.map(id=>{const q=at(id,t);const roleState=actingSample(id,t,q);return[id,{...q,...roleState,y:actorHeight(id,t,q.p),out:!!rule.out[id],charges:2-Number(id==='cheng'&&t>=74||id==='aye'&&t>=79||id==='lin'&&t>=1112)}];}));
  if(t>=79.24&&t<81.8)players.aye.transport=true;
  if(t>=1146&&t<1158)players.ji.transport=true;
  if(players.aye.pushBack){players.aye.yaw=3.4033920413889387;players.aye.faceLocked=true;players.aye.amount=1;}
  if(players.chen.buckleFlip){players.chen.yaw=t<779.5?-2.0943951023931953:1.8325957145940428;players.chen.faceLocked=true;players.chen.amount=1;players.chen.y+=.0008;}
  const directorTow=directorTowAt(t,players),directorPencil=directorPencilAt(t,players),directorAssist=directorAssistAt(t,players,directorTow),directorCargo=directorCargoAt(t),shaftBase=directorShaftAt(t),kin=spoolKinematicsAt(t),shaftP=propSpool(t);
  if(directorCargo?.grip){const plan=cargoPlan[directorCargo.chip-1],a=players[plan.owner];a.hand='R';a.target=directorCargo.grip.slice();a.cargoGrip=true;a.transport=true;a.amount=1;if(!a.moving)a.kind=a.target[1]-a.y<.014?'clutch':'reach';}
  const props=propsAt(t),directorLoading=directorLoadingAt(t,props,directorCargo);
  const directorLift=directorTow&&shaftBase.lift?{gripTarget:directorTow.gripTarget,ends:[-.0195,.0195].map(u=>[shaftP[0]+u*Math.sin(kin.yaw),shaftBase.base+.003,shaftP[1]+u*Math.cos(kin.yaw)])}:null;
  if(t>=948.4&&t<=950.8){for(const id of ['aye','chen']){const p=players[id];p.yaw=Math.PI/2;p.faceLocked=true;p.kind=p.moving?'walk':'idle';p.amount=1;p.shoulderLean=(id==='aye'?-1:1)*.55*ease((t-949.4)/.2)*(1-ease((t-950.0)/.2));}}

  const bits=rule.chips,key=!rule.keyReady?'hidden':rule.keyInserted?'inserted':rule.keyTakenBy||'ready';
  const rescue=rule.rescue.active?45-rule.rescue.progress:t>=765&&t<790?0:45;
  const beat=BEATS.find(b=>t>=b.start&&t<b.end)||BEATS.at(-1);
  const directorCamera=carrierCameraAt(t,players,directorTow,shaftBase);
  const cameraId=t>=478.50&&t<=482.15?'wrapper_reveal':directorCamera?'carrier_watch':t>=476.55&&t<=480.3||t>=935.25&&t<=938.3||t>=1751&&t<=1755.3?'green_cargo':t>=1758.8&&t<=1767.4?'green_key':t>=674&&t<680?'desk_push':t>=698.8&&t<702.2||t>=778.6&&t<781.5?'desk_unwind':t>=948.4&&t<=950.8?'green_relationship':t>=1129.4&&t<1144.3?'route_sketch':t>=403&&t<409.2?'under_sofa':t>=409.2&&t<477?'overview':t>=477&&t<495?'green_slots':t>=495&&t<630?'overview':
  t>=765&&t<790?'pod':t>=790&&t<935?'overview':t>=935&&t<1005?'green_slots':t>=1005&&t<1105?'overview':t>=1105&&t<1120?'cup_floor':
  t>=1410&&t<1488?'overview':t>=1496&&t<1545?'pod_hook':t>=1488&&t<1565?'pod':t>=1565&&t<1608?'overview':t>=1608&&t<1631?'cat_hook':t>=1631&&t<1750?'overview':t>=1750?'green_slots':beat.camera;
  return {t,beat,cameraId,directorCamera,directorWrapper:directorWrapperAt(t),directorTow,directorPencil,directorAssist,directorCargo,directorLoading,directorLift,directorDesk:directorDeskAt(t),directorRing:ringAt(t),players,rule,cat:catAt(t),props,chips:bits,key,rescue,rescueActive:rule.rescue.active,podState:rule.outCount?'closed':t>=765&&t<766?'green-open':'open',palms:order.map(id=>rule.palms[id]!==null),phase:rule.phase,
    flip:t<84?0:t<88?(t-84)/4:t<398?1:0,
    paw:t>=478.5&&t<495?smooth((t-480.2)/1.2):t<1405?0:t<1530?.12:t<1611?.12:t<1613?.12+.88*(t-1611)/2:t<1625?1:t<1630?1-ease((t-1625)/5):0,
    shoe:{chengR:t>=1288&&t<1761?'loan':'owner',jiL:t>=1305&&t<1799.5?'loan':'owner',chenL:t>=1496&&t<1539.8?'caught':'owner'},
    spool:t<50?'green':t<403?'sofa':t<477?'return1':t<630?'deskTransit':t<684?'desk':t<765?'safe':t<935?'return2':t<1128?'catTransit':t<1630?'cat':'return3'
  };
 }
 // The proved R13 interactive route uses four fixed marks. Director
 // choreography may move a performer through those times; it must never
 // silently move the actual game anchors. These exact values are frozen
 // from the validated prior source, not recomputed from the new timeline.
 const liveMarks={"71":{"aye":[-3.824,0.321],"zhou":[-3.782,0.314],"cheng":[-3.849,0.35],"ji":[-3.782,0.35],"chen":[-3.847,0.389],"lin":[-3.782,0.38599999999999995]},"477":{"aye":[-3.738,2.824],"zhou":[-3.7020000000000004,2.824],"cheng":[-3.738,2.86],"ji":[-3.7020000000000004,2.86],"chen":[-3.738,2.896],"lin":[-3.7020000000000004,2.896]},"630":{"aye":[4.062,1.544],"zhou":[4.098,1.544],"cheng":[4.062,1.58],"ji":[4.098,1.58],"chen":[4.062,1.616],"lin":[4.098,1.616]},"-11":{"aye":[-3.738,2.824],"zhou":[-3.7020000000000004,2.824],"cheng":[-3.738,2.86],"ji":[-3.7020000000000004,2.86],"chen":[-3.738,2.896],"lin":[-3.7020000000000004,2.896]}};
 function liveAt(id,t){const p=liveMarks[t]?.[id];if(!p)throw new RangeError('Unknown proved live anchor '+id+' '+t);return{p:p.slice(),anchor:true};}
 return{ids,names,offsets,groupAudit,actorHeight,anchors:A,directorWrapperAt,palms,palmFeet,order,tracks,beats:BEATS,sample,at,liveAt,atTravel,ringAt,ringGrip,floorHeight,routeToSofa,routeToDesk,routeToCat,catDesk,propSpool,spoolKinematicsAt,directorDeskAt,directorShaftAt,directorCargoAt,directorChipWorld,propsAt,catAt,catRoute,directorKeyPose,ruleEvents,ruleAt};
});
