/* Read-only R8 actual prop lifecycle checks. Used only inside the observed-step
 * browser after I.step; no scene/controller writes. A visible-frame q may
 * precede an afterRender logical commit by one frame, never indefinitely. */
({I,V,T,problem,previous})=>{
 const A=EP01Story.anchors,L=EP01Layout,D=EP01Story,root=EP01.world.root,old=previous||{},stats={frames:0,coverage:{},maxima:{},transitions:[],events:[],lag:[],samples:[],missing:[]},seen=old.seen||{},identity=old.identities||{};let lastState=old.state||null;
 const dist=(a,b)=>a&&b?Math.hypot(...a.map((x,i)=>x-b[i])):Infinity;
 const xz=p=>[p[0],p[2]],vec=p=>new T.Vector3(...p);
 const local=(o,p)=>o.localToWorld(vec(p)).toArray();
 const pos=o=>o?.getWorldPosition(new T.Vector3()).toArray()||null;
 const visible=o=>{if(!o)return false;for(let p=o;p;p=p.parent)if(!p.visible)return false;return true;};
 const meshVisible=o=>{if(!o||!visible(o))return false;let n=0;o.traverse(x=>{if(x.isMesh&&visible(x)&&x.geometry?.attributes?.position)n++});return n>0;};
 const cover=k=>{stats.coverage[k]=(stats.coverage[k]||0)+1;seen[k]=true};
 const maximum=(k,v)=>{if(Number.isFinite(v))stats.maxima[k]=Math.max(stats.maxima[k]??v,v)};
 const fail=(k,r)=>problem('prop:'+k,r);
 const required=(o,k,t)=>{if(!o){fail('missingActualMesh',{t,name:k});stats.missing.push(k);return false}return true};
 const by=name=>root.getObjectByName(name)||V.stage.getObjectByName(name);
 const named=['chip_1','chip_2','chip_3','A15_transportAxis42mm','A16_SafetyKey','A15.06_Cup','firstChipFlatClothPocket','SecondFlatCarrier','ThirdChipClothCarrier','ThirdRealLinenRing','A15_wovenTransportBelt','firstAxleFoldedTowLoop','ThirdShoeLongLace','ChenLace','ThirdActualReflectiveShoeEyelet','SecondBeltHingedBuckle','DeskReverseCrankPeg','SecondTwoBeltWraps','SecondRescueMark','ThirdReflectedLightSpot','ThirdHookTensionStrip','ChenLooseTrailingLace'];
 const objs=Object.fromEntries(named.map(k=>[k,by(k)]));
 // Count authored visible instances and fingerprints in real stage. The cube
 // cap cannot count as a chip; exactly one physical named body per chip.
 let registry={};function refreshRegistry(){registry={};root.traverse(o=>{if(named.includes(o.name)||o.name==='milled_chip_bevels'||o.name==='detached_chengR'||o.name==='detached_jiL'){(registry[o.name]??=[]).push(o)}})}refreshRegistry();
 const clip=(poly,z,upper)=>{const out=[];for(let i=0;i<poly.length;i++){let a=poly[i],b=poly[(i+1)%poly.length],ok=upper?a[2]<=z:a[2]>=z,okB=upper?b[2]<=z:b[2]>=z;if(ok)out.push(a);if(ok!==okB){let u=(z-a[2])/(b[2]-a[2]);out.push(a.map((x,k)=>x+(b[k]-x)*u))}}return out;};
 const minRad=poly=>{if(!poly.length)return Infinity;let min=Infinity,signs=[];for(let i=0;i<poly.length;i++){let a=poly[i],b=poly[(i+1)%poly.length],dx=b[0]-a[0],dy=b[1]-a[1],den=dx*dx+dy*dy,u=den?Math.max(0,Math.min(1,-(a[0]*dx+a[1]*dy)/den)):0;min=Math.min(min,Math.hypot(a[0]+u*dx,a[1]+u*dy));signs.push(dx*(-a[1])-dy*(-a[0]));}
    let area=0;for(let i=0;i<poly.length;i++){let a=poly[i],b=poly[(i+1)%poly.length];area+=a[0]*b[1]-a[1]*b[0];}
    return Math.abs(area)>1e-15&&(signs.every(x=>x>=-1e-13)||signs.every(x=>x<=1e-13))?0:min;};
 // Real shaft mesh-derived finite cylindrical outer envelopes. Actual
 // chip triangles are transformed into live roll frame and clipped at each
 // real cylinder's axial ends, then tested against its circular radius.
 // Open ferrule bores conservatively count their outer envelope.
 function shaftVolumes(){
   if(!V.roll)return [];V.roll.updateWorldMatrix(true,true);const inv=new T.Matrix4().copy(V.roll.matrixWorld).invert(),out=[];
   V.roll.traverse(o=>{if(!o.isMesh||!['turned_wooden_shaft_real_end_grain','machined_brass_ferrule_open_bore'].includes(o.name)||!o.geometry?.attributes?.position)return;
    const m=new T.Matrix4().multiplyMatrices(inv,o.matrixWorld),p=o.geometry.attributes.position,v=new T.Vector3();let min=Infinity,max=-Infinity,r=0;
    for(let j=0;j<p.count;j++){v.fromBufferAttribute(p,j).applyMatrix4(m);min=Math.min(min,v.z);max=Math.max(max,v.z);r=Math.max(r,Math.hypot(v.x,v.y));}
    out.push({name:o.name,min,max,r});});
   return out;
 }
 function carriedGap(chip,volumes){
   V.roll.updateWorldMatrix(true,true);chip.updateWorldMatrix(true,true);const inv=new T.Matrix4().copy(V.roll.matrixWorld).invert();let min=Infinity,triangleCount=0,overlapTriangles=0,worst=null;
   chip.traverse(o=>{if(!o.isMesh||!visible(o)||!o.geometry?.attributes?.position)return;let m=new T.Matrix4().multiplyMatrices(inv,o.matrixWorld),p=o.geometry.attributes.position,index=o.geometry.index,count=index?index.count:p.count,pts=[],v=new T.Vector3();
    for(let i=0;i<p.count;i++)pts.push(v.fromBufferAttribute(p,i).applyMatrix4(m).toArray());
    for(let i=0;i+2<count;i+=3){let tri=[pts[index?index.getX(i):i],pts[index?index.getX(i+1):i+1],pts[index?index.getX(i+2):i+2]];triangleCount++;
     for(const vol of volumes){let poly=clip(clip(tri,vol.min,false),vol.max,true);if(!poly.length)continue;overlapTriangles++;let gap=minRad(poly)-vol.r;if(gap<min){min=gap;worst={mesh:o.name,triangle:i/3,shaft:vol.name,volume:vol,gap};}}
    }
   });
   return{gap:Number.isFinite(min)?min:null,triangleCount,overlapTriangles,worst};
 }
 function carrierFit(chip,carrier){
   carrier.updateWorldMatrix(true,true);chip.updateWorldMatrix(true,true);let inv=new T.Matrix4().copy(carrier.matrixWorld).invert(),bounds=new T.Box3(),v=new T.Vector3();let n=0;
   chip.traverse(o=>{if(!o.isMesh||!visible(o)||!o.geometry?.attributes?.position)return;let m=new T.Matrix4().multiplyMatrices(inv,o.matrixWorld),p=o.geometry.attributes.position;for(let j=0;j<p.count;j++){v.fromBufferAttribute(p,j).applyMatrix4(m);bounds.expandByPoint(v);n++;}});
   if(!n||!carrier.geometry?.attributes?.position)return null;
   // Derive the physical cloth box dimensions from its actual vertices.
   const p=carrier.geometry.attributes.position,box=new T.Box3();for(let i=0;i<p.count;i++)box.expandByPoint(v.fromBufferAttribute(p,i));
   return{verticalGap:bounds.min.y-box.max.y,footprintMargin:Math.min(bounds.min.x-box.min.x,box.max.x-bounds.max.x,bounds.min.z-box.min.z,box.max.z-bounds.max.z),chipLocalBounds:{min:bounds.min.toArray(),max:bounds.max.toArray()},clothLocalBounds:{min:box.min.toArray(),max:box.max.toArray()},vertices:n};
 }
 const allowed={hidden:['hidden','winding','hauling'],winding:['winding','onAxle'],hauling:['hauling','onAxle'],onAxle:['onAxle','held'],held:['held','dropped','slotted'],dropped:['dropped','held'],slotted:['slotted']};
 const stateFor=(q,i)=>i===0?{state:q.live.chipState,owner:q.live.chipOwner,world:q.live.chipWorld}:i===1?q.live.second:q.live.third;
 const meshPoint=(o,i)=>{const p=o?.geometry?.attributes?.position;if(!p||p.count<=i)return null;return o.localToWorld(new T.Vector3().fromBufferAttribute(p,i)).toArray()};
 function visibility(name,wanted,t){let o=objs[name];if(!required(o,name,t))return false;const got=visible(o);cover('visibility:'+name);if(got!==!!wanted)fail('wrongVisibility',{name,t,wanted,got});return got;}
 function sameIdentity(name,o,t){if(!required(o,name,t))return;if(identity[name]&&identity[name]!==o.uuid)fail('identityChanged',{name,t,previous:identity[name],current:o.uuid});identity[name]=o.uuid;cover('identity:'+name);}
 function occurrence(name,t,wanted){const list=(registry[name]||[]).filter(x=>meshVisible(x));cover('occurrence:'+name);if(list.length!==wanted)fail('duplicateOrMissingAuthoredMesh',{t,name,expected:wanted,actual:list.map(x=>x.uuid)});}
 function event(s,type,filter){return (s.events||[]).some(e=>e.type===type&&Math.abs(e.t-s.rule.elapsed)<.21&&filter(e))}
  // Compact event-only support witness. Global frame ordinal survives batches
 // and remains distinct even when the terminal clock has stopped.
 function nativeShoe(id,side){const foot=V.cast?.native?.(V.actors[id])?.['foot'+side];return foot?.children.find(m=>m.isMesh&&/ shoe$| sandal$/.test(m.name));}
 function pose(o){if(!o)return null;o.updateWorldMatrix(true,false);return{at:pos(o),rotation:o.getWorldQuaternion(new T.Quaternion()).toArray(),mesh:o.uuid,name:o.name,shown:meshVisible(o)}}
 function support(kind,descriptor={},mesh=null,contact=null){return{kind,...descriptor,fixture:mesh?pose(mesh):null,contact}}
 function nativeHand(id,side,anchor){const a=V.actors[id],h=a?V.cast.handWorld?.(a,side)?.toArray():null;return{actor:id,side,hand:h,anchor,gap:dist(h,anchor),limit:.002,passed:!!h&&!!anchor&&dist(h,anchor)<=.002}}
 function supportID(x){return x?JSON.stringify([x.kind,x.actor??null,x.side??null,x.fixture?.mesh??null,x.slot??null,x.binding??null]):null}
 function trace(id,object,sp,state,t,prior,current,extra={}){
   if(!object){fail('missingTraceNativeObject',{t,id,state});return}
   const objectPose=pose(object),before=prior?.supportEvents?.[id]||null,row={state,support:sp,worldPose:objectPose,frame:frameIndex,clock:t,...extra};current.supportEvents[id]=row;
   if(!before||before.state!==state||supportID(before.support)!==supportID(sp)||before.worldPose.shown!==objectPose.shown){
     const eventType=!before?'initial':state==='slotted'||state==='scored'?'score':before.support?.kind==='hand'&&sp.kind==='hand'?'handoff':before.support?.kind==='hand'&&sp.kind!=='hand'?'release':'support';
     stats.events.push({id,kind:eventType,frameRef:{logicalJournal:'native-observation',encoding:'gzip-members',observedFrame:frameIndex,clock:t},previous:before,new:row});
     cover('trace:'+id+':'+state);
     if(sp.contact?.passed===false)fail('traceContactRejected',{id,t,state,support:sp});
   }
 }
 function nativeShoeB(id,side){const m=nativeShoe(id,side);return m?new T.Box3().setFromObject(m,true):null;}
 function bottomGap(upper,lower){
   if(!upper||!lower||!upper.geometry?.attributes?.position)return null;
   upper.updateWorldMatrix(true,false);lower.updateWorldMatrix(true,true);const a=new T.Box3().setFromObject(upper,true),p=upper.geometry.attributes.position,ray=new T.Raycaster(),v=new T.Vector3(),hits=[],n=p.count;
   for(let i=0;i<n;i++){v.fromBufferAttribute(p,i).applyMatrix4(upper.matrixWorld);if(v.y>a.min.y+.0007)continue;ray.set(v.clone().add(new T.Vector3(0,.003,0)),new T.Vector3(0,-1,0));ray.near=0;ray.far=.008;let h=ray.intersectObject(lower,true).find(h=>visible(h.object));if(h)hits.push({vertex:i,at:v.toArray(),triangle:h.faceIndex,mesh:h.object.uuid,point:h.point.toArray(),gap:v.y-h.point.y});}
   const contacts=hits.filter(h=>h.gap>=-.00035&&h.gap<=.0007),min=hits.length?Math.min(...hits.map(h=>h.gap)):null;return{samples:hits.length,supported:contacts.length,minGap:min,example:contacts[0]||hits[0]||null,passed:contacts.length>=3&&min>=-.00035,scope:'native barefoot sole vertices / actual shoe triangle downward rays, not AABB contact'};
 }

 let frameIndex=old.frameIndex||0;
 function frame(s,prev){
   const q=V.last();if(!q?.live||s.rule.phase!=='running'&&s.rule.phase!=='success')return;
   const t=s.rule.elapsed,dt=Math.max(0,t-prev.rule.elapsed),current={t,props:{},logic:{},visual:{},shoes:{},mismatch:[],key:null,supportEvents:{}};stats.frames++;frameIndex++;
   if(q.props?.chips?.length!==3||!q.rule){fail('missingActualFramePropSchema',{t});return}
   for(let i=0;i<3;i++)sameIdentity('chip_'+(i+1),V.chipGroups[i],t);
   for(let name of ['A15_transportAxis42mm','A16_SafetyKey','A15.06_Cup','firstChipFlatClothPocket','SecondFlatCarrier','ThirdChipClothCarrier','ThirdRealLinenRing','A15_wovenTransportBelt','firstAxleFoldedTowLoop'])sameIdentity(name,objs[name],t);
   if(frameIndex===1||frameIndex%12===0){refreshRegistry();for(let i=1;i<=3;i++)occurrence('chip_'+i,t,1);occurrence('milled_chip_bevels',t,3);occurrence('A15_transportAxis42mm',t,1);occurrence('A15.06_Cup',t,1);occurrence('A16_SafetyKey',t,visible(V.key)?1:0);}
   const cup=objs['A15.06_Cup'],cupPos=pos(cup);if(cupPos){cover('cup:actualStaticMesh');if(old.cupPosition&&dist(cupPos,old.cupPosition)>.000001)fail('cupTeleported',{t,before:old.cupPosition,after:cupPos});old.cupPosition=cupPos;if(dist(xz(cupPos),A.cups)>.0002)fail('cupAnchorMismatch',{t,position:cupPos,anchor:A.cups});}
   const atWork=(goal,lim)=>dist(s.players.aye.p,goal)<lim&&!s.players.aye.moving;
   const inGroup=(o,g)=>{for(let p=o;p;p=p.parent)if(p===g)return true;return false;};
   function directBarrier(i,tag,screenOnly){
     const actor=V.actors.aye,m=V.chipGroups[i],p=pos(m),a=actor.getWorldPosition(new T.Vector3()).add(new T.Vector3(0,.027,0)),b=vec(p).add(new T.Vector3(0,.0013,0)),d=b.clone().sub(a);
     let ray=new T.Raycaster(a,d.clone().normalize(),.0003,Math.max(.0003,d.length()-.002));
     let hits=ray.intersectObject(root,true).filter(h=>visible(h.object)&&!inGroup(h.object,actor)&&!inGroup(h.object,m)&&!h.object.userData.nonSolidDecal);
     const found=screenOnly?hits.find(h=>h.object.name==='SecondChipScreen'||inGroup(h.object,by('SecondChipScreen'))):hits.find(h=>[].concat(h.object.material||[]).some(m=>!m.transparent||m.opacity>.45));
     if(found){cover(tag);stats.samples.push({t,initialBarrier:tag,mesh:found.object.name,point:found.point.toArray(),distance:found.distance,origin:a.toArray(),target:b.toArray()})}
   }
   if(!seen['first:initialOpaqueBarrier']&&q.live.chipState==='hidden'&&q.flip<.01&&atWork([-3.824,.321],.018))directBarrier(0,'first:initialOpaqueBarrier',false);
   if(!seen['second:initialActualScreen']&&q.live.second.state==='hidden'&&!q.live.second.active&&atWork([4.062,1.544],.025))directBarrier(1,'second:initialActualScreen',true);
   if(thirdIsCovered(q))cover('third:initialNativePawDiscContact');
   function thirdIsCovered(q){const p=q.live.third?.pawAudit;return q.live.third?.state==='hidden'&&p?.contact&&p?.covered&&p?.contactPatchArea>0&&p?.penetrationArea<=1e-12;}
   const shaft=pos(V.spool);if(shaft){let e=dist(shaft,[q.props.spool[0],D.floorHeight(q.props.spool)+q.live.support,q.props.spool[1]]);maximum('shaft-render-position-error',e);if(e>.0002)fail('shaftRenderVsController',{t,e,shaft,controller:q.props.spool});cover('shaft:actualPose');if(lastState?.shaft&&dt>0){let m=dist(xz(shaft),xz(lastState.shaft));maximum('shaft-step',m);if(m>.0075)fail('shaftTeleported',{t,m,from:lastState.shaft,to:shaft});}current.shaft=shaft;const holder=q.live.spoolHolder;trace("axle",V.spool,support(holder?"hand-binding":"floor",{actor:holder||null,binding:s.resource?.binding??null},V.roll,{controllerPosition:q.props.spool,actualPosition:shaft,gap:e,limit:.0002,passed:e<=.0002}),holder?"held":"resting",t,lastState,current);}
   const volume=shaftVolumes();if(volume.length!==3)fail('missingActualShaftBarrelFerrules',{t,count:volume.length});else cover('shaft:finiteNativeEnvelope');
   for(let i=0;i<3;i++){
    let currentFit=null,currentShaftGap=null;const c=stateFor(q,i),logic=[s.first,s.second,s.third][i],mesh=V.chipGroups[i],id='chip'+(i+1),p=pos(mesh),oldProp=lastState?.props?.[id];
    if(!c?.state||!logic?.state||!p){fail('missingChipLifecycleState',{t,id});continue}
    current.logic[id]={state:logic.state,owner:logic.owner||null,slot:!!s.rule.chips[i]};current.visual[id]={state:c.state,owner:c.owner||null,slot:!!q.chips[i]};
    const vis=current.visual[id],lg=current.logic[id],equal=JSON.stringify(vis)===JSON.stringify(lg);
    if(!equal){current.mismatch.push(id);stats.lag.push({t,id,rendered:vis,logic:lg});if(lastState?.mismatch?.includes(id)||s.rule.phase==='success'&&prev.rule.phase==='success')fail('persistentRenderedStateLag',{t,id,rendered:vis,logic:lg});}
    cover(id+':state:'+c.state);
    if(!meshVisible(mesh))fail('chipMeshMissingOrHiddenNotOccluded',{t,id,state:c.state});
    let pExpected=q.props.chips[i],e=dist(xz(p),pExpected);if(c.state!=='held'&&e>.0002)fail('chipRenderVsController',{t,id,state:c.state,error:e,p,expected:pExpected});maximum(id+':renderXZError',c.state==='held'?0:e);
    if(c.owner&&c.state!=='held')fail('visibleOwnerNotHeld',{t,id,c});
    if(c.state==='held'){
     if(!c.owner||!V.actors[c.owner])fail('missingPhysicalOwner',{t,id,c});else {let hand=V.cast.handWorld(V.actors[c.owner],'R')?.toArray(),anchor=local(mesh,[0,.0013,0]),gap=dist(anchor,hand);maximum(id+':ownerPalmGap',gap);if(gap>.002)fail('heldChipNotInActualPalm',{t,id,owner:c.owner,gap,hand,anchor});cover(id+':physicalOwnerPalm');}
    }
    if(c.state==='slotted'){let target=[A.slot[i][0],L.GREEN_MAT.h+.0012,A.slot[i][1]],g=dist(p,target);maximum(id+':slotGap',g);if(g>.00015||!q.chips[i]||c.owner)fail('physicalSlotNotSeated',{t,id,g,p,target,owner:c.owner});cover(id+':physicalSlot');}
    if(c.state==='onAxle'){
     if(q.live.spoolHolder===undefined||s.spool.cargo!==i+1&&equal)fail('loadedAxleOwnershipMismatch',{t,id,cargo:s.spool.cargo});
     let name=['firstChipFlatClothPocket','SecondFlatCarrier','ThirdChipClothCarrier'][i],car=objs[name];
     if(visibility(name,true,t)&&car){let fit=currentFit=carrierFit(mesh,car);if(!fit)fail('missingActualCarrierGeometry',{t,id,name});else{cover(id+':actualCarrierFit');maximum(id+':carrierVerticalGap',fit.verticalGap);if(fit.verticalGap<-.00015||fit.verticalGap>.001||fit.footprintMargin<-.00015)fail('carrierFitOrPenetration',{t,id,...fit});}}
     if(volume.length===3){let g=currentShaftGap=carriedGap(mesh,volume);if(!g.triangleCount||!g.overlapTriangles||g.gap===null)fail('missingActualChipShaftClearance',{t,id,...g});else {cover(id+':actualShaftEnvelopeClearance');maximum(id+':shaftEnvelopePenetration',Math.max(0,-g.gap));if(g.gap<-.00015)fail('cargoPenetratesActualShaftEnvelope',{t,id,...g});}}
    }
    if(oldProp&&oldProp.state!==c.state){const m=dist(oldProp.p,p);stats.transitions.push({t,id,from:oldProp.state,to:c.state,oldOwner:oldProp.owner,newOwner:c.owner||null,before:oldProp.p,after:p,distance:m});if(!(allowed[oldProp.state]||[]).includes(c.state))fail('illegalRenderedChipTransition',{t,id,from:oldProp.state,to:c.state});if(m>.012)fail('chipTransitionTeleport',{t,id,from:oldProp.state,to:c.state,m});if(c.state==='held'&&!event(s,'chip-pick',e=>e.id===c.owner))fail('ownerTransitionWithoutActualPickupEvent',{t,id,owner:c.owner});if(c.state==='slotted'&&!event(s,'socket-entry',e=>e.chip===i+1))fail('slotTransitionWithoutActualEntryEvent',{t,id});}
    if(oldProp&&oldProp.state===c.state&&dt>0){let m=dist(oldProp.p,p);maximum(id+':maxSameStateStep',m);if((c.state==='hidden'||c.state==='slotted'||c.state==='dropped')&&m>.00002)fail('stationaryChipDrift',{t,id,state:c.state,m});if(m>.014)fail('chipSameStateTeleport',{t,id,state:c.state,m});if(oldProp.owner!== (c.owner||null)&&c.state==='held'){if(!event(s,'chip-handoff',e=>e.to===c.owner&&e.from===oldProp.owner))fail('ownerChangeWithoutActualHandoffEvent',{t,id,from:oldProp.owner,to:c.owner});else cover(id+':actualHandoff');}}
    current.props[id]={state:c.state,owner:c.owner||null,p,uuid:mesh.uuid};
    const carrier=objs[['firstChipFlatClothPocket','SecondFlatCarrier','ThirdChipClothCarrier'][i]];
    const supportPoint=c.state==='held'?support('hand',{actor:c.owner,side:'R'},null,nativeHand(c.owner,'R',local(mesh,[0,.0013,0]))):c.state==='slotted'?support('slot',{slot:i+1},V.slots?.[i],{gap:dist(p,[A.slot[i][0],L.GREEN_MAT.h+.0012,A.slot[i][1]]),limit:.00015,passed:dist(p,[A.slot[i][0],L.GREEN_MAT.h+.0012,A.slot[i][1]])<=.00015&&!!q.chips[i]}):c.state==='onAxle'?support('cloth-on-axle',{binding:'axle'},carrier,{fit:currentFit,shaft:currentShaftGap,passed:!!currentFit&&currentFit.verticalGap>=-.00015&&currentFit.verticalGap<=.001&&currentFit.footprintMargin>=-.00015&&!!currentShaftGap&&currentShaftGap.gap!==null&&currentShaftGap.gap>=-.00015}):['winding','hauling'].includes(c.state)?support('cloth',{},carrier):support(c.state==='hidden'?'concealed':'floor',{});
    trace(id,mesh,supportPoint,c.state,t,lastState,current);
   }
   // Carrier visibility during release/winding must track the rendered state.
   const c1=q.live.chipState,c2=q.live.second.state,c3=q.live.third.state;
   visibility('firstChipFlatClothPocket',['winding','onAxle'].includes(c1),t);
   visibility('SecondFlatCarrier',q.live.second.active&&['hauling','onAxle'].includes(c2),t);
   visibility('ThirdChipClothCarrier',q.live.third.active&&['hauling','onAxle'].includes(c3),t);
   const belt=objs.A15_wovenTransportBelt,path=q.live.beltPath;
   if(visibility('A15_wovenTransportBelt',!!path,t)&&path){const mesh=belt.children.find(o=>o.isMesh&&o.geometry?.attributes?.position);if(!mesh||mesh.geometry.attributes.position.count!==path.length*18)fail('beltPhysicalTopologyMissing',{t,rows:path.length,vertices:mesh?.geometry?.attributes?.position?.count});else{for(let i=0;i<path.length;i++){let a=meshPoint(mesh,i*9+4),b=path[i],e=dist(xz(a),b.slice(0,2));maximum('beltCenterlineGap',e);if(e>.0002)fail('beltActualCenterlineDrift',{t,i,e,a,b});}cover('belt:actualCenterline');}}
   if(visibility('firstAxleFoldedTowLoop',!!q.live.gripTarget,t)&&q.live.gripTarget){const o=objs.firstAxleFoldedTowLoop,a=meshPoint(o,2),b=meshPoint(o,52);if(!a||!b)fail('foldedTowGeometryMissing',{t});else{let d0=dist(a,q.live.shaftAnchor),d1=dist(b,q.live.gripTarget);maximum('towShaftEndpointGap',d0);maximum('towHandEndpointGap',d1);if(d0>.0006||d1>.0006)fail('towAnchorGhostOrDetach',{t,d0,d1});cover('belt:realTowEndpoints');}}
   const second=q.live.second,attached=second.active&&second.stage!=='slotted'&&second.attached;
   for(let name of ['SecondBeltHingedBuckle','DeskReverseCrankPeg','SecondTwoBeltWraps'])visibility(name,attached,t);
   visibility('SecondRescueMark',attached&&second.turns>=2,t);
   if(attached&&objs.SecondBeltHingedBuckle&&second.buckle){let e=dist(pos(objs.SecondBeltHingedBuckle),second.buckle);maximum('deskActualBuckleGap',e);if(e>.0002)fail('deskLatchNotOnPhysicalAxis',{t,e});cover('desk:actualAttachedHardware');}
   const third=q.live.third,sh=third.shoe;
   if(!sh){fail('missingShoeFlowState',{t});}else{
    for(const [tag,owner,side,detached,world,holder] of [['chengR','cheng','R',sh.detached,sh.world,sh.holder],['jiL','ji','L',sh.jiPad,sh.padWorld,null]]){
     const ss=V.shoes?.[tag];if(!ss?.original||!ss?.prop||!ss?.bare){fail('missingNativeShoeIdentity',{t,tag});continue}
     sameIdentity('shoe:'+tag+':native',ss.original,t);sameIdentity('shoe:'+tag+':detached',ss.prop,t);
     const expected=!!detached,orig=visible(ss.original),prop=visible(ss.prop),bare=visible(ss.bare),returning=tag==='jiL'&&sh.padReturn?V.returnFit?.measure?.():null;
     if(orig===prop||prop!==expected||bare!==expected)fail('shoeDuplicatedOrGhost',{t,tag,expected,orig,prop,bare});cover('shoe:'+tag+':identityExclusive');
     const eye=returning?.eye||V.thirdView?.shoeEye(owner,side,expected);if(!eye){fail('shoeActualEyeletNotMeasured',{t,tag});continue}current.shoes[tag]={detached:expected,holder:holder||null,eye,flight:tag==='chengR'?!!sh.flight:!!sh.padFlight};
     if(expected){let target=returning?.eye|| (holder?V.cast.handWorld(V.actors[holder],holder==='aye'?'L':'R')?.toArray():world);if(!target){fail('detachedShoeNoWorldOrOwner',{t,tag,sh});continue}let gap=dist(eye,target);maximum('shoe:'+tag+':eyeletGap',gap);if(gap>.002)fail('shoeGhostFromHandOrWorld',{t,tag,holder,eye,target,gap});cover('shoe:'+tag+':physicalDetachedPosition');if(holder)cover('shoe:'+tag+':physicalHand:'+holder);if(tag==='chengR'&&sh.caught)cover('shoe:footCaught');}
     const before=lastState?.shoes?.[tag];if(before&&dt>0&&before.detached===expected&&expected&&!returning){let step=dist(before.eye,eye);maximum('shoe:'+tag+':maxObservedDetachedStep',step);if(step>.025)fail('detachedShoeTeleport',{t,tag,step,before,after:current.shoes[tag]});}
     const activeMesh=expected?ss.prop:ss.original;
     let supportPoint;
     if(!expected) supportPoint=support('own-foot',{actor:owner,side},ss.foot,{eye,withinNativeFoot:activeMesh.parent===ss.foot,passed:activeMesh.parent===ss.foot});
     else if(holder) supportPoint=support('hand',{actor:holder,side:holder==='aye'?'L':'R'},null,nativeHand(holder,holder==='aye'?'L':'R',eye));
     else if(tag==='chengR'&&sh.caught){const sideCatch=sh.footPlan?.side||sh.footProof?.side;const fp=sideCatch?V.thirdView?.footCatch?.('aye',sh.world,sh.footPlan):null;supportPoint=support('foot-back',{actor:'aye',side:sideCatch||null},sideCatch?nativeShoe('aye',sideCatch):null,{actualTriangleProof:fp||null,passed:!!fp?.caught});}
     else if(tag==='jiL'&&sh.padReturn){
      if(!returning)fail('returnFitActualNativeMeasureMissing',{t,phase:sh.padReturn.phase});
      const phase=sh.padReturn.phase,held=!!sh.padReturn.owner,fit=returning||null;
      const accepted=!!fit&&fit.shoeIdentity===true&&fit.footCrossings===0&&fit.bodyCrossings===0&&(!held||fit.handGap<=.002&&fit.handContact===true);
      if(!accepted)fail('returnFitActualNativeContact',{t,phase,fit});
      supportPoint=support(held?'hand-fit':phase==='bodyRest'||phase==='bodySlide'?'body-support':phase==='ground'||phase==='landing'?'ground':'return-flight',{actor:'ji',side:'L',binding:phase},ss.foot,{actualReturnFit:fit,passed:accepted});
      cover('returnFit:phase:'+phase);
     }else if(tag==='jiL'&&!sh.padFlight){
      const cf=V.cast?.native?.(V.actors.cheng)?.footR,actual=V.thirdView?.padCurrent?.();
      if(actual?.supported){const proof=actual.proof,ground=actual.ground;supportPoint=support('foot-pad',{actor:'cheng',side:'R'},cf,{nativePadProof:actual,passed:!!proof&&proof.patchArea>0});}
      else {supportPoint=support('ground',{},null,{nativePadCurrent:actual||null,scope:'no current barefoot load; do not promote historical pad support'});}
     }
     else if((tag==='chengR'&&sh.flight)||(tag==='jiL'&&sh.padFlight))supportPoint=support('flight',{});
     else {const proof=tag==='chengR'&&!sh.verifyLanding&&!sh.unsettled?V.thirdView?.groundShoeContact?.(sh.world):null;supportPoint=support(sh.verifyLanding||sh.unsettled?'landing-unverified':'ground',{},null,{actualGround:proof,passed:proof?!!proof.grounded:undefined});}
     if(['foot-back','foot-pad'].includes(supportPoint.kind)&&supportPoint.contact?.passed!==true)fail('shoePhysicalSupportLost',{t,tag,support:supportPoint});
     if(tag==='jiL'&&!expected&&lastState?.shoes?.jiL?.detached){
      let p=V.returnFit?.measure?.();
      if(!sh.padFitted||!p?.ownSoleGrounded||p.matrixError>.00025||!p.shoeIdentity)fail('returnedLeftShoeNoNativeSeat',{t,p,fitted:sh.padFitted});
      else cover('returnFit:actualOwnSoleGrounded');
     }
     trace('shoe:'+tag,activeMesh,supportPoint,supportPoint.kind,t,lastState,current,{nativeUUID:ss.original.uuid,detachedUUID:ss.prop.uuid});
     if(before&&before.detached!==expected)stats.transitions.push({t,id:'shoe:'+tag,from:before.detached?'detached':'native',to:expected?'detached':'native',before:before.eye,after:eye,distance:dist(before.eye,eye)});
    }
   }
   visibility('ThirdRealLinenRing',third.active,t);if(third.active&&objs.ThirdRealLinenRing){let e=dist(pos(objs.ThirdRealLinenRing),third.loop.p);maximum('ringMeshPositionError',e);if(e>.0002)fail('ringGhostFromRealLoop',{t,e});cover('ring:actualPosition');if(third.loop.seated)cover('ring:seated');}
   visibility('ChenLace',!!third.hook.caught,t);
   // Chen owns his worn left shoe. Only its lace is snagged, never loaned.
   const chenShoe=nativeShoe('chen','L'),chenFoot=V.cast?.native?.(V.actors.chen)?.footL,keeper=by('ThirdLaceKeeper'),chenEye=V.thirdView?.shoeEye?.('chen','L',false);
   if(!chenShoe||!chenFoot||!meshVisible(chenShoe))fail('chenWornShoeMissing',{t});else{
     sameIdentity('shoe:chenL:native',chenShoe,t);trace('shoe:chenL',chenShoe,support('own-foot',{actor:'chen',side:'L'},chenFoot,{eye:chenEye,passed:chenShoe.parent===chenFoot}),'worn',t,lastState,current);
     const lace=objs.ChenLace;
     if(lace){let endpoint=null,hookPoint=null,gap=null;if(third.hook.caught&&keeper&&lace.children.length){const seg=lace.children[0];endpoint=local(seg,[0,-.5,0]);hookPoint=local(keeper,[0,-.0048,0]);gap=dist(endpoint,chenEye);}
       trace('lace:chenL',lace,support(third.hook.caught?'hook':'own-shoe',{actor:'chen',side:'L'},third.hook.caught?keeper:chenShoe,{shoeEye:chenEye,actualEndpoint:endpoint,hookPoint,gap,scope:'visible lace endpoint diagnostic'}),third.hook.caught?'caught':third.hook.released?'released':'free',t,lastState,current);}
   }
   // Aye shoes remain native, including actual obstruction of Chen sensor.
   const sensor=EP01Story.palms?.chen,ringChen=V.palmRings?.[EP01Story.order?.indexOf('chen')];
   for(const side of ['L','R']){const m=nativeShoe('aye',side),foot=V.cast?.native?.(V.actors.aye)?.['foot'+side];if(!m||!meshVisible(m)){fail('ayeWornShoeMissing',{t,side});continue}
     sameIdentity('shoe:aye'+side+':native',m,t);
     const b=nativeShoeB('aye',side),point=sensor?[sensor[0],L.GREEN_MAT.h+.0026,sensor[1]]:null,blocked=!!(b&&point&&point[0]>=b.min.x-.0018&&point[0]<=b.max.x+.0018&&point[2]>=b.min.z-.0018&&point[2]<=b.max.z+.0018&&b.min.y<=point[1]+.003);
     trace('shoe:aye'+side,m,support('own-foot',{actor:'aye',side},foot,{passed:m.parent===foot}),blocked?'blocking-chen-sensor':'worn',t,lastState,current,{sensor:point,sensorMesh:ringChen?.uuid||null,shoeBounds:b?{min:b.min.toArray(),max:b.max.toArray()}:null,scope:'rendered native shoe bounds, same margins as live obstruction',chenScore:s.rule.palms?.chen??null});
     if(blocked&&s.rule.palms?.chen!=null&&prev.rule.palms?.chen==null)fail('blockedChenPalmScored',{t,side,point});
   }
   if(third.hook.released&&visible(objs.ChenLace))fail('releasedLaceStillCaught',{t});
   if(third.hook.caught){cover('lace:actualCaughtVisible');if(visible(objs.ChenLooseTrailingLace))fail('duplicateCaughtLaceVisible',{t});}
   if(third.hook.released)cover('lace:actualReleased');
   if(third.active&&sh?.detached){visibility('ThirdActualReflectiveShoeEyelet',!!sh.world||!!sh.holder,t);visibility('ThirdShoeLongLace',!!sh.world||!!sh.holder,t);}else{visibility('ThirdActualReflectiveShoeEyelet',false,t);visibility('ThirdShoeLongLace',false,t);}
   visibility('ThirdHookTensionStrip',third.active&&third.loop.seated&&!['slotted','held','onAxle'].includes(third.state),t);
   visibility('ChenLooseTrailingLace',third.active&&third.lightEver&&!third.hook.caught&&!third.hook.released,t);
   if(third.optics&&!seen['cup:actualRayHit']){
    const o=third.optics;if(o.eye&&o.hit&&cup){const a=vec(o.eye),b=vec(o.hit),d=b.clone().sub(a),ray=new T.Raycaster(a,d.clone().normalize(),.0001,d.length()+.001),h=ray.intersectObject(cup,true),distance=Math.min(...h.map(x=>x.point.distanceTo(b)));maximum('actualCupRayHitError',distance);if(!Number.isFinite(distance)||distance>.001)fail('cupOpticsNoActualSurfaceHit',{t,expected:o.hit,distance,hits:h.length});else cover('cup:actualRayHit');}
   }
   if(third.light?.hit){let glow=objs.ThirdReflectedLightSpot,expected=vec(third.light.hit).addScaledVector(vec(third.light.hitNormal),.0002).toArray();if(visibility('ThirdReflectedLightSpot',true,t)){let g=dist(pos(glow),expected);maximum('shoeLightSpotPositionGap',g);if(g>.0002)fail('shoeLightNotOnActualReceiver',{t,g});cover('shoe:actualLightSpot');}}
   else visibility('ThirdReflectedLightSpot',false,t);
   const final=q.live.final,k=V.key,keyExpected=q.key!=='hidden'&&final?.reveal>0;
   if(!final||!k)fail('missingFinalKeyVisualState',{t});
   else{
    visibility('A16_SafetyKey',keyExpected,t);current.key={visible:!!keyExpected,holder:final.holder||null,inserted:!!final.inserted,p:pos(k)};
    const keySupport=final.inserted?support('lock',{},by('actual-keyed-lock-bore'),{tip:local(k,[.0095,.001,0]),gap:dist(local(k,[.0095,.001,0]),[A.lock[0],L.GREEN_MAT.h+.003,A.lock[1]]),limit:.0008,passed:dist(local(k,[.0095,.001,0]),[A.lock[0],L.GREEN_MAT.h+.003,A.lock[1]])<=.0008}):final.holder?support('hand',{actor:final.holder,side:'R'},null,nativeHand(final.holder,'R',local(k,[-.004,.001,0]))):support('hatch',{},by('keySlidingHatch'),{revealed:!!keyExpected,hatch:final.hatch});
    trace('key',k,keySupport,final.inserted?'inserted':final.holder?'held':keyExpected?'revealed':'hidden',t,lastState,current);
    for(const [i,id] of (EP01Story.order||[]).entries()){const ring=V.palmRings?.[i];if(!ring)continue;const scored=!!q.palms[i],col=ring.material?.color?.getHex(),target=pos(ring),pre=lastState?.supportEvents?.['palm:'+id],active=final.active;let contact=active?.id===id&&active.action==='pressOwnPalm'?nativeHand(id,'R',active.target):pre?.support?.contact||null;
      trace('palm:'+id,ring,support('sensor',{actor:id},ring,contact),scored?'scored':'pending',t,lastState,current,{color:col,logicalScore:s.rule.palms?.[id]??null});
      if(scored&&pre?.state!=='scored'){if(col!==0x45c680)fail('scoredPalmNotRendered',{t,id,col});if(!contact?.passed)fail('scoredPalmMissingPriorNativeContact',{t,id,contact});}
    }
    if(keyExpected&&final.inserted){let tip=local(k,[.0095,.001,0]),target=[A.lock[0],L.GREEN_MAT.h+.003,A.lock[1]],g=dist(tip,target);maximum('actualKeyTipGap',g);if(g>.0008)fail('keyNotPhysicallySeated',{t,tip,target,g});cover('key:actualLockSeat');}
    else if(keyExpected&&final.holder){let hand=V.cast.handWorld(V.actors[final.holder],'R')?.toArray(),ring=local(k,[-.004,.001,0]),g=dist(ring,hand);maximum('keyActualPalmGap',g);if(g>.002)fail('heldKeyNotInNativePalm',{t,holder:final.holder,ring,hand,g});cover('key:actualOwnerPalm');}
    else if(keyExpected&&final.world){let g=dist(pos(k),final.world);maximum('keyActualWorldGap',g);if(g>.0002)fail('unheldKeyWorldGhost',{t,g});cover('key:actualRevealPosition');}
    if(lastState?.key&&lastState.key.visible&&keyExpected&&dt>0){let d=dist(lastState.key.p,current.key.p);maximum('actualKeyStep',d);if(d>.016)fail('keyTeleport',{t,d,before:lastState.key,after:current.key});if(lastState.key.holder&&final.holder&&lastState.key.holder!==final.holder){if(!event(s,'final-key-handoff',e=>e.to===final.holder)&&!event(s,'final-handoff',e=>e.to===final.holder))fail('keyOwnerChangeWithoutActualHandoff',{t,from:lastState.key.holder,to:final.holder});else cover('key:actualHandoff');}}
   }
   if(s.rule.phase==='success'&&prev.rule.phase==='success'){let rings=V.palmRings||[],colored=rings.filter(o=>o.material?.color?.getHex()===0x45c680).length;if(rings.length!==6||colored!==6||q.palms.filter(Boolean).length!==6)fail('successVisualPalmsNotAllSix',{t,actualColored:colored,meshCount:rings.length,rendered:q.palms});else cover('terminal:allSixVisiblePalms');}
   if(frameIndex===1||current.mismatch.length||stats.transitions.at(-1)?.t===t||frameIndex%12===0)stats.samples.push(current);
   lastState=current;
 }
 return{frame,finish:()=>({stats,previous:{seen,identities:identity,state:lastState,cupPosition:old.cupPosition,frameIndex}})};
}
