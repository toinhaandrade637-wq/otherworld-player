/* Isolated pre-clock cinematic rule illustration. Does NOT create a Game,
 * read/write the interactive controller, grant scores or advance its clock.
 * The short montage uses real-duration excerpts for release and insertion;
 * omitted travel is an edit, not a gameplay shortcut. */
(function(root){
'use strict';
const clamp=x=>Math.max(0,Math.min(1,x));
const DURATION=3,PREP_SECONDS=10,DROP_HEIGHT=.014,GRAVITY=9.81,DROP_TIME=Math.sqrt(2*DROP_HEIGHT/GRAVITY);
const RELEASES=[0,.22,.44],HATCH_START=.70,HATCH_END=1.35,INSERT_END=1.67,SHOE_END=2.28;
// Procedural non-musical cues only; no music or external recording.
// First two short cues introduce the isolated demonstration. The long
// cue starts exactly after the full 3-second montage and 10-second prep.
const CUES=Object.freeze([{at:0,duration:.08},{at:.16,duration:.08},{at:DURATION+PREP_SECONDS,duration:.65}].map(Object.freeze));
function scheduleCues(context,epoch,cues=CUES){
 if(!context||!Number.isFinite(epoch))throw Error('audio context / start required');
 const nodes=[];
 for(const cue of cues){const osc=context.createOscillator(),gain=context.createGain(),start=epoch+cue.at,end=start+cue.duration;osc.type='sine';osc.frequency.setValueAtTime(880,start);gain.gain.setValueAtTime(0,start);gain.gain.linearRampToValueAtTime(.065,start+.005);gain.gain.setValueAtTime(.065,end-.008);gain.gain.linearRampToValueAtTime(0,end);osc.connect(gain);gain.connect(context.destination);osc.start(start);osc.stop(end);nodes.push(osc);}
 return {cancel:()=>{for(const osc of nodes)try{osc.stop();}catch(_){}}};
}
function create(T,D,L,view,host=root){
 const A=D.anchors,base=D.sample(-10),baseRule=D.ruleAt(-10),GM=L.GREEN_MAT;
 const worldRoot=view.stage.parent,people=view.actors.zhou.parent;
 const world={root:worldRoot,hooks:{greenMat:worldRoot.getObjectByName('greenMat'),people}};
 const inspector=host.EP01PalmSurfaceContact?.create(T,world,view,D)||null;
 let priorVerified=null,heldSeconds=0,pending=null,fixedKey=null,stageSample=null;
 const copy=x=>JSON.parse(JSON.stringify(x));
 function sample(seconds){
  if(!Number.isFinite(seconds))throw Error('invalid demo time');
  const t=Math.max(0,Math.min(DURATION,seconds));
  let q,phase,shot,air=[null,null,null];
  if(t<HATCH_START){
    q=D.sample(-10);phase='chipDrop';
    const shotIndex=t<RELEASES[1]?0:t<RELEASES[2]?1:2;shot={kind:'slot',index:shotIndex};
    q.chips=[false,false,false];
    for(let i=0;i<3;i++){
      const age=t-RELEASES[i];
      // Not-yet-released chips stay at their original prep locations and
      // are outside the close-up, rather than hovering above the slots.
      if(age<0)continue;
      q.props.chips[i]=A.slot[i].slice();
      if(age>=DROP_TIME)q.chips[i]=true;
      else air[i]=[A.slot[i][0],GM.h+.0012+DROP_HEIGHT-.5*GRAVITY*age*age,A.slot[i][1]];
    }
    q.key='hidden';
  }else if(t<HATCH_END){
    q=D.sample(1755+t-HATCH_START);phase='keyRelease';shot={kind:'keyHatch'};q.chips=[true,true,true];q.props.chips=A.slot.map(p=>p.slice());q.key='ready';
  }else if(t<INSERT_END){
    // Cut to the genuine final approach/insertion excerpt, at its original
    // source-time rate. Earlier carrying and orientation are deliberately
    // outside this visual rule illustration, not granted or accelerated.
    q=D.sample(1766.68+t-HATCH_END);phase='keySeat';shot={kind:'lock'};q.chips=[true,true,true];q.props.chips=A.slot.map(p=>p.slice());
  }else if(t<SHOE_END){
    q=D.sample(1797.2);phase='invalidShoe';shot={kind:'palm',id:'chen'};q.chips=[true,true,true];q.props.chips=A.slot.map(p=>p.slice());q.key='inserted';
  }else{
    // Exact native director palm pose for subsequent surface-fit proof.
    // Fail closed: no green until a separately approved, measured visible
    // own-palm proof is integrated into this isolated visual illustration.
    q=D.sample(1780);phase='ownPalm';shot={kind:'palm',id:'zhou'};q.chips=[true,true,true];q.props.chips=A.slot.map(p=>p.slice());q.key='inserted';
  }
  // Only stage presentation fields can differ from prep. The scoreboard,
  // timer, rescue, out state, and charges remain exactly unstarted prep.
  q.rule=copy(baseRule);q.phase=base.phase;q.directorCargo=null;q.directorLoading=null;q.directorTow=null;q.palms=D.order.map(()=>false);q.rescue=base.rescue;q.rescueActive=false;q.podState=base.podState;q.cat=copy(base.cat);
  for(const id of D.ids){q.players[id].charges=base.players[id].charges;q.players[id].out=false;}
  q.ruleDemo={active:true,seconds:t,duration:DURATION,mainClock:0,preparationSeconds:PREP_SECONDS,phase,shot,air,ownPalmVerified:false};
  return q;
 }
 function visible(o){for(let p=o;p;p=p.parent)if(!p.visible)return false;return true;}
 function belongs(o,g){for(let p=o;p;p=p.parent)if(p===g)return true;return false;}
 function otherShoeBlocks(id,target){
  for(const other of D.ids){if(other===id)continue;const rig=view.cast.native(view.actors[other]);
   for(const side of ['L','R']){const foot=rig['foot'+side],b=new T.Box3().makeEmpty();if(!foot)continue;foot.traverseVisible(o=>{if(o.isMesh&&visible(o)&&o.geometry?.attributes?.position)b.union(new T.Box3().setFromObject(o,true));});
    if(!b.isEmpty()&&target[0]>=b.min.x-.0018&&target[0]<=b.max.x+.0018&&target[2]>=b.min.z-.0018&&target[2]<=b.max.z+.0018&&b.min.y<=target[1]+.003)return true;
   }
  }return false;
 }
 function actualVisible(id,target){
  const a=view.actors[id],o=new T.Vector3(a.position.x,a.position.y+.027,a.position.z),end=new T.Vector3(...target),direction=end.clone().sub(o),len=direction.length();
  if(len<1e-6)return true;const ray=new T.Raycaster(o,direction.normalize(),.0005,Math.max(.0005,len-.003));
  return !ray.intersectObject(worldRoot,true).some(h=>!h.object.userData.nonSolidDecal&&visible(h.object)&&!belongs(h.object,people)&&(Array.isArray(h.object.material)?h.object.material:[h.object.material]).some(m=>m&&(!m.transparent||m.opacity>.45)));
 }
 function realKeySeat(){
  const k=view.key,actual=k.localToWorld(new T.Vector3(.0095,.001,0)),target=new T.Vector3(A.lock[0],GM.h+.003,A.lock[1]);
  return k.visible&&actual.distanceTo(target)<.0008&&Math.abs(k.rotation.z+Math.PI/2)<.01&&view.keyPad.getObjectByName('keySlidingHatch').position.x>=.02999;
 }
 function clearHold(){priorVerified=null;heldSeconds=0;}
 function resetHold(){clearHold();pending=null;fixedKey=null;stageSample=null;}
 function whiteOwnRing(){const m=view.palmRings[D.order.indexOf('zhou')].material;m.color.setHex(0xe9e5d8);m.emissive?.setHex(0xe9e5d8);m.emissiveIntensity=0;}
 // Fixed source excerpts have identical authored geometry at every
 // illustration time; only reuse an exact last stage sample in isolated
 // observed mode. Actual current contact is still measured below.
 function prepareFrame(t,reuseFixed=false){
  if(pending!==null)clearHold(); // unobserved frame cannot accrue contact
  const q=sample(t),phase=q.ruleDemo.phase,key=reuseFixed&&['invalidShoe','ownPalm'].includes(phase)?phase+':'+q.t:null;
  const reused=!!key&&key===fixedKey&&stageSample!==null&&view.last()===stageSample;
  if(!reused){view.render(q);stageSample=view.last();fixedKey=key;}
  for(let i=0;i<3;i++){const p=q.ruleDemo.air[i];if(p)view.chipGroups[i].position.set(...p);}
  if(phase==='ownPalm')whiteOwnRing();
  worldRoot.updateMatrixWorld(true,true);
  q.ruleDemo.reusedStagePose=reused;pending=q;return q;
 }
 function measureOwnPalm(){
   const id='zhou',target=[D.palms[id][0],GM.h+.0026,D.palms[id][1]],p=inspector?.inspectDirector?.(id);
   const ok=!!p?.ok&&realKeySeat()&&view.auditContact(id,target,'R')<=.002&&!otherShoeBlocks(id,target)&&actualVisible(id,target);
   return {ok,p};
 }
 function observeFrame(q){
  if(q!==pending){resetHold();whiteOwnRing();throw Error('unobserved or duplicate rule demo frame');}
  pending=null;
  // In browser QA this runs only after a completed actual WebGL draw.
  worldRoot.updateMatrixWorld(true,true);
  if(q.ruleDemo.phase==='ownPalm'){
   const id='zhou',result=measureOwnPalm(),p=result.p,proof=result.ok;
   if(proof){const now=q.ruleDemo.seconds,dt=priorVerified===null?0:now-priorVerified;
    if(dt<=0||dt>.075+1e-9)heldSeconds=0;else heldSeconds+=dt;priorVerified=now;
   }else clearHold();
   const verified=proof&&heldSeconds>=.30-1e-9;
   q.ruleDemo.ownPalmVerified=verified;q.ruleDemo.heldSeconds=heldSeconds;q.ruleDemo.palmProof=p||null;
   if(verified){const ring=view.palmRings[D.order.indexOf(id)],m=ring.material;m.color.setHex(0x45c680);m.emissive?.setHex(0x45c680);m.emissiveIntensity=.13;}
   // q.rule and q.palms never change; only the isolated physical indicator.
  }else clearHold();
  return q;
 }
 // Reconfirm the actual rendered green frame without adding hold time.
 function confirmGreen(q){
  if(!q?.ruleDemo?.ownPalmVerified)return false;
  worldRoot.updateMatrixWorld(true,true);
  if(measureOwnPalm().ok)return true;
  clearHold();q.ruleDemo.ownPalmVerified=false;q.ruleDemo.heldSeconds=0;whiteOwnRing();return false;
 }
 // Native geometry fixture compatibility: no browser acknowledgement claim.
 function render(t){return observeFrame(prepareFrame(t));}
 function preparation(t){if(!Number.isFinite(t)||t<0||t>PREP_SECONDS)throw Error('prep time must be 0..10');
  // The isolated start signal does not start the actual game or show a
  // walking pose from t=0. Keep its final pre-motion pose at the boundary.
  return D.sample(t===PREP_SECONDS?-1e-6:-10+t);
 }
 function sequence(seconds){if(!Number.isFinite(seconds)||seconds<0||seconds>DURATION+PREP_SECONDS)throw Error('invalid demonstration sequence time');if(seconds<DURATION)return {phase:'demo',mainClock:0,q:sample(seconds)};const prep=seconds-DURATION;return {phase:prep<PREP_SECONDS?'preparation':'startCue',mainClock:0,preparationElapsed:prep,q:preparation(prep)};}
 return {sample,render,prepareFrame,observeFrame,confirmGreen,preparation,sequence,resetHold,duration:DURATION,preparationSeconds:PREP_SECONDS,dropTime:DROP_TIME,phases:{RELEASES:[...RELEASES],HATCH_START,HATCH_END,INSERT_END,SHOE_END}};
}
// Exact source-time frame itinerary. Short falling intervals use 60Hz
// samples; key movement uses <=1/30s, own-palm proof <=.05s. Long stationary
// preparation uses a bounded 0.25s source step, not an unobserved jump.
// Cuts preserve both a frame immediately before and one at the boundary.
function observedTimes(){
 const times=new Set(),add=t=>times.add(+t.toFixed(9)),span=(a,b,max)=>{const n=Math.ceil((b-a)/max-1e-9);for(let j=0;j<=n;j++)add(a+(b-a)*j/n);};
 for(let i=0;i<3;i++){const begin=RELEASES[i],end=i<2?RELEASES[i+1]:HATCH_START;span(begin,begin+DROP_TIME,1/60);span(begin+DROP_TIME,end-.000001,.05);}
 add(.16);span(HATCH_START,HATCH_START+.4,1/30);span(HATCH_START+.4,HATCH_END-.000001,1/30);
 span(HATCH_END,INSERT_END-.000001,1/30);span(INSERT_END,SHOE_END-.000001,.05);
 span(SHOE_END,DURATION-.000001,.05);add(SHOE_END+.30);add(DURATION);
 span(DURATION,DURATION+PREP_SECONDS,.25);
 return Object.freeze([...times].sort((a,b)=>a-b));
}
root.EP01RuleDemo={create,cues:CUES,scheduleCues,observedTimes};
})(typeof window!=='undefined'?window:globalThis);
