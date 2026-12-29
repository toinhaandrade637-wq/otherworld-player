/* Actual observed WebGL/native stage audit. Every iteration calls the same
 * public 75ms driver. No source mutation, controller state mutation, pose or
 * score injection. Read-only instrumentation aggregates all observed frames.
 * Physical gates retain exact first offending state as well as maxima. */
(v)=>{
 const I=EP01.firstLive,V=EP01.story.view,C=I.controller,R=window.EP01ActorRealism,T=THREE,ids=EP01Story.ids;
 const n=v.count, ss=[], gaitRows=[], handRows=[], errors=[], phaseRows=[], issues={}, prevGait=v.previousGait||{};
 let prev=I.state(),processed=0,elapsedFrames=0,maxStep=0,minGap=Infinity,maxClockJump=0,resourceFailures=[],walking=Object.fromEntries(ids.map(id=>[id,0])),minGreen=Object.fromEntries(ids.map(id=>[id,Infinity])),shaftTravel=0;
 let gait=Object.fromEntries(ids.map(id=>[id,{moving:0,stationary:0,pod:0,phaseSamples:0,phaseMissing:0,stanceSwitches:0,observedFootSamples:0,plantedFootSamples:0,minSupportGap:null,maxPlantedGap:null,maxPenetration:0,maxRamp:0,transportFallback:0,nativeMovingWithoutPhase:0,nativeMovingWithoutSupport:0,directNativeFootFrames:0,retargetFootFrames:0,rampMeasuredFrames:0,rampUnmeasuredNearFixture:0,actualClothFrames:0,actualClothVertexTests:0,actualClothOverlaps:0,maxActualClothPenetration:0,maxAnchorMismatch:0,sameStanceSamples:0,maxSameStanceSlip:0,sumSameStanceSlip:0}]));
 let hands={},compression=[],winding=[],unwind=[],mechanical={max:0,violations:0,checks:0,missing:0};
 const problem=(type,row)=>{const a=issues[type]||(issues[type]={count:0,examples:[]});a.count++;if(a.examples.length<8)a.examples.push(row);}
 const catAudit=v.catAudit?new Function('return ('+v.catAudit+')')()({T,V,root:EP01.world.root,D:EP01Story,expected:v.expectedCat}):null;let catFrame=v.catFrame||0,catRows=[];
 const prop=v.propAudit?new Function('return ('+v.propAudit+')')()({I,V,T,problem,previous:v.propPrevious}):null;
 const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
 // Older/native live poses deliberately bypass the distance-retarget inspect
 // record. Observe the existing rendered native shoe/foot vertices directly
 // instead of pretending missing inspect is skin penetration or ignoring it.
 const visible=o=>{for(let p=o;p;p=p.parent)if(!p.visible)return false;return true;};
 const directFeet=(actor,q)=>{
   const rig=V.cast.native(actor),feet={};if(!rig?.footL||!rig?.footR)return null;
   for(const side of ['L','R']){
     const f=rig['foot'+side];f.updateWorldMatrix(true,true);let sole=Infinity,vertexCount=0;
     for(const mesh of f.children){if(!mesh.isMesh||!(/ shoe$| sandal$/.test(mesh.name)||mesh.name==='')||!visible(mesh)||!mesh.geometry?.attributes?.position)continue;
       const p=mesh.geometry.attributes.position,m=mesh.matrixWorld.elements;
       for(let k=0;k<p.count;k++){sole=Math.min(sole,m[1]*p.getX(k)+m[5]*p.getY(k)+m[9]*p.getZ(k)+m[13]);vertexCount++;}
     }
     feet[side]={plant:false,floor:q?.y,sole:Number.isFinite(sole)?sole:null,ankle:f.getWorldPosition(new T.Vector3()).toArray(),rampAfter:null,vertexCount};
   }
   return feet;
 };
 // Build a short-lived XZ acceleration grid from the actual dynamic cloth
 // triangles, not the authored height function. Uppermost triangle height
 // at each native shoe/calf vertex detects true support penetration.
 const rampSurface=mesh=>{
   if(!mesh?.visible||!mesh.geometry?.attributes?.position)return null;
   mesh.updateWorldMatrix(true,false);const p=mesh.geometry.attributes.position,index=mesh.geometry.index,m=mesh.matrixWorld.elements,vertices=[];
   for(let i=0;i<p.count;i++){let x=p.getX(i),y=p.getY(i),z=p.getZ(i);vertices.push([m[0]*x+m[4]*y+m[8]*z+m[12],m[1]*x+m[5]*y+m[9]*z+m[13],m[2]*x+m[6]*y+m[10]*z+m[14]])}
   const count=index?index.count:p.count,cell=.006,grid=new Map(),key=(x,z)=>x+','+z;
   for(let i=0;i+2<count;i+=3){
     const a=vertices[index?index.getX(i):i],b=vertices[index?index.getX(i+1):i+1],c=vertices[index?index.getX(i+2):i+2];
     let den=(b[2]-c[2])*(a[0]-c[0])+(c[0]-b[0])*(a[2]-c[2]);if(Math.abs(den)<1e-12)continue;
     let t={a,b,c,den},mnx=Math.min(a[0],b[0],c[0]),mxx=Math.max(a[0],b[0],c[0]),mnz=Math.min(a[2],b[2],c[2]),mxz=Math.max(a[2],b[2],c[2]);
     for(let x=Math.floor(mnx/cell);x<=Math.floor(mxx/cell);x++)for(let z=Math.floor(mnz/cell);z<=Math.floor(mxz/cell);z++){const k=key(x,z),arr=grid.get(k)||[];arr.push(t);grid.set(k,arr);}
   }
   return {at:(x,z)=>{let h=null;for(const {a,b,c,den} of grid.get(key(Math.floor(x/cell),Math.floor(z/cell)))||[]){
     const u=((b[2]-c[2])*(x-c[0])+(c[0]-b[0])*(z-c[2]))/den,w=((c[2]-a[2])*(x-c[0])+(a[0]-c[0])*(z-c[2]))/den,v=1-u-w;
     if(u>=-1e-7&&w>=-1e-7&&v>=-1e-7){const y=u*a[1]+w*b[1]+v*c[1];h=h===null?y:Math.max(h,y);}
   }return h;},triangles:count/3};
 };
 const actualRampFeet=(a,surface)=>{
   let rig=V.cast.native(a),max=0,worst=null,tested=0,overlaps=0;
   for(let side of ['L','R']){
     const f=rig['foot'+side],model=f?.parent,calf=model?.getObjectByName('calf.'+side),meshSet=new Set();
     for(let m of f?.children||[])if(m.isMesh&&visible(m)&&m.geometry?.attributes?.position)meshSet.add(m);
     calf?.traverse(m=>{if(m.isMesh&&visible(m)&&m.geometry?.attributes?.position)meshSet.add(m)});
     for(let mesh of meshSet){mesh.updateWorldMatrix(true,false);let p=mesh.geometry.attributes.position,m=mesh.matrixWorld.elements;
       for(let i=0;i<p.count;i++){let x=p.getX(i),y=p.getY(i),z=p.getZ(i),X=m[0]*x+m[4]*y+m[8]*z+m[12],Y=m[1]*x+m[5]*y+m[9]*z+m[13],Z=m[2]*x+m[6]*y+m[10]*z+m[14];tested++;const h=surface.at(X,Z);if(h===null)continue;overlaps++;if(h-Y>max){max=h-Y;worst={side,mesh:mesh.name,vertex:i,point:[X,Y,Z],clothY:h};}}
     }
   }return{max,worst,tested,overlaps,triangles:surface.triangles};
 };
 for(let i=0;i<n;i++){
   I.step(.075);let s=I.state(),view=V.last(),active=['running','prep','gap'].includes(s.rule.phase),dt=s.rule.elapsed-prev.rule.elapsed;processed++;
   if(dt>0)elapsedFrames++;
   if(s.resource&&!s.resource.ok&&resourceFailures.length<10)resourceFailures.push({t:s.rule.elapsed,...s.resource});
   maxClockJump=Math.max(maxClockJump,dt);shaftTravel+=dist(s.spool.p,prev.spool.p);
   const surface=V.liveRamp?.visible&&ids.some(id=>Math.abs(s.players[id].p[0]+3.825)<.12&&Math.abs(s.players[id].p[1]-.35)<.10)?rampSurface(V.liveRamp):null;
   for(let id of ids){
     let p=s.players[id],old=prev.players[id],p0=old.p,p1=p.p;
     if(!s.pod.occupants[id]&&!prev.pod.occupants[id]){let d=dist(p1,p0);maxStep=Math.max(maxStep,d);walking[id]+=d;}
     minGreen[id]=Math.min(minGreen[id],dist(p1,EP01Story.anchors.green));
     for(let k of ids){if(k===id||s.pod.occupants[id]||s.pod.occupants[k]||s.rule.out?.[id]||s.rule.out?.[k])continue;minGap=Math.min(minGap,dist(p1,s.players[k].p));}
     if(!active||s.rule.phase!=='running'||dt<=0)continue;
     let a=V.actors[id],m=R?.inspect(a),q=view?.players?.[id],z=gait[id],moving=dist(p1,p0)>1e-7||p.moving,carrier=(s.spool.holder===id||q?.transport);
     if(s.pod.occupants[id]||s.rule.out?.[id]){z.pod++;delete prevGait[id];continue}
     if(moving)z.moving++;else z.stationary++;
     let world=a?.getWorldPosition(new T.Vector3());
     if(!world||!Number.isFinite(world.x)){problem('missingNativeActor',{id,t:s.rule.elapsed});continue}
     let anchor=Math.hypot(world.x-p1[0],world.z-p1[1]);z.maxAnchorMismatch=Math.max(z.maxAnchorMismatch,anchor);
     if(anchor>.00025)problem('actorAnchorMismatch',{id,t:s.rule.elapsed,anchor,p:p1,world:world.toArray()});
     let feet=m?.feet?.L&&m?.feet?.R?m.feet:directFeet(a,q);
     if(!feet){problem('missingNativeSoleAudit',{id,t:s.rule.elapsed,moving,carrier});continue}
     if(feet===m?.feet)z.retargetFootFrames++;else z.directNativeFootFrames++;
     if(m?.towFallback)z.transportFallback++;
     if(surface&&Math.abs(p1[0]+3.825)<.12&&Math.abs(p1[1]-.35)<.10){
       const a0=actualRampFeet(a,surface);z.actualClothFrames++;z.actualClothVertexTests+=a0.tested;z.actualClothOverlaps+=a0.overlaps;z.maxActualClothPenetration=Math.max(z.maxActualClothPenetration,a0.max);
       if(a0.max>.0002)problem('actualClothNativeLimbPenetration',{id,t:s.rule.elapsed,...a0});
     }
     let finiteGaps=[],planted=[],all={};
     for(let side of ['L','R']){
       const f=feet[side],floor=f.floor,sole=f.sole,gap=Number.isFinite(sole)&&Number.isFinite(floor)?sole-floor:null;
       let ramp=Number.isFinite(f.rampAfter)?f.rampAfter:null;
       if(gap===null){problem('missingFiniteSole',{id,t:s.rule.elapsed,side,moving,carrier,foot:f});continue}
       z.observedFootSamples++;z.minSupportGap=z.minSupportGap===null?gap:Math.min(z.minSupportGap,gap);z.maxPenetration=Math.max(z.maxPenetration,Math.max(0,-gap));if(ramp!==null){z.maxRamp=Math.max(z.maxRamp,ramp);z.rampMeasuredFrames++;}else if(V.liveRamp?.visible&&Math.abs(p1[0]+3.825)<.12&&Math.abs(p1[1]-.35)<.10)z.rampUnmeasuredNearFixture++;
       // The audit uses the actor's actual authored support reference.
       // Report penetrations independent from whether the renderer labels the foot planted.
       if(gap<-.00035)problem('soleBelowSupport',{id,t:s.rule.elapsed,side,gap,moving,carrier,kind:q?.kind});
       if(ramp!==null&&ramp>.0002)problem('rampMeshPenetration',{id,t:s.rule.elapsed,side,penetration:ramp});
       if(f.plant){z.plantedFootSamples++;z.maxPlantedGap=z.maxPlantedGap===null?gap:Math.max(z.maxPlantedGap,gap);planted.push(side);if(gap>.00070)problem('plantedSoleAboveSupport',{id,t:s.rule.elapsed,side,gap,moving,carrier,kind:q?.kind});}
       finiteGaps.push([side,gap]);all[side]={plant:!!f.plant,gap,ramp,ankle:f.ankle};
     }
     if(moving){
       if(Number.isFinite(m?.phase)&&['L','R'].includes(m?.stance)){z.phaseSamples++;if(prevGait[id]?.stance&&prevGait[id].stance!==m.stance)z.stanceSwitches++;}
       else {z.phaseMissing++;z.nativeMovingWithoutPhase++;if(!carrier&&!q?.dangerWalk&&!q?.target)problem('freeWalkingPhaseMissing',{id,t:s.rule.elapsed,kind:q?.kind});}
       if(planted.length===0&&!finiteGaps.some(x=>x[1]>=-.00035&&x[1]<=.00070)){z.nativeMovingWithoutSupport++;if(q?.kind!=='run'&&!q?.dangerWalk)problem('movingNoSupportedSole',{id,t:s.rule.elapsed,carrier,kind:q?.kind,gaps:finiteGaps});}
       let same=prevGait[id],f0=all[m?.stance];if(same?.moving&&same.stance===m?.stance&&same.ankle?.length===3&&f0?.ankle?.length===3&&f0.plant&&same.plant){
        let slip=Math.hypot(f0.ankle[0]-same.ankle[0],f0.ankle[2]-same.ankle[2]);z.sameStanceSamples++;z.sumSameStanceSlip+=slip;z.maxSameStanceSlip=Math.max(z.maxSameStanceSlip,slip);
       }
       prevGait[id]={moving:true,stance:m?.stance||null,phase:m?.phase??null,ankle:f0?.ankle||null,plant:!!f0?.plant};
       if(i%12===0||i===n-1)gaitRows.push({id,t:s.rule.elapsed,p:p1,carrier,kind:q?.kind,stance:m?.stance||null,phase:m?.phase??null,feet:all,towFallback:!!m?.towFallback});
     }else delete prevGait[id];
   }
   // Every actual active physical contact target, not only the old selected subset.
   for(const [id,h] of Object.entries(C.hands)){
     if(!h?.target?.length)continue;const side=h.hand||'R',error=V.auditContact(id,h.target,side),key=id+':'+h.action,a=hands[key]||(hands[key]={id,action:h.action,count:0,maxError:0,first:null,last:null});
     a.count++;a.first??=s.rule.elapsed;a.last=s.rule.elapsed;
     if(!Number.isFinite(error)){problem('missingActualHandError',{id,action:h.action,t:s.rule.elapsed,side,target:h.target});continue}
     a.maxError=Math.max(a.maxError,error);
     if(error>.002+1e-8)problem('actualHandOver2mm',{id,action:h.action,t:s.rule.elapsed,error,side,target:h.target,world:V.cast.handWorld(V.actors[id],side)?.toArray()});
   }
   if(i%12===0||i===n-1){let hs=Object.entries(C.hands).filter(([id,h])=>h?.target?.length).map(([id,h])=>({id,action:h.action,error:V.auditContact(id,h.target,h.hand||'R')}));if(hs.length)ss.push({t:s.rule.elapsed,stage:s.second.stage,spool:s.spool.p,chip:s.second.p,turns:s.second.turns,flip:s.second.flip,third:s.third?.stage,pulses:s.third?.pulses,paw:s.third?.pawAudit,hands:hs});}
   if(s.pawContactNow||s.pawPressAmount>0||prev.pawPressAmount>0)compression.push({t:s.rule.elapsed,contact:!!s.pawContactNow,pressed:!!s.pawPressed,value:s.pawPressAmount});
   if(s.first.state==='winding'||prev.first.state==='winding')winding.push({t:s.rule.elapsed,wind:s.first.wind,paused:!!s.first.windPaused,state:s.first.state,spool:s.spool.p});
   if(s.second.stage==='unwinding'||prev.second.stage==='unwinding')unwind.push({t:s.rule.elapsed,turns:s.second.turns,drive:s.second.drive?.id||null,ji:s.players.ji.p,target:C.secondTarget('ji','deskUnwind'),handError:C.hands.ji?.action==='deskUnwind'?V.auditContact('ji',C.hands.ji.target,C.hands.ji.hand||'R'):null});
   // Actual displayed prop ownership/geometry is sampled before stopping.
   if(prop)prop.frame(s,prev);
   catFrame++;
   if(catAudit&&['running','success'].includes(s.rule.phase)){
    let rendered=V.last(),cp=rendered?.cat?.p,near=cp&&ids.some(id=>Math.hypot(rendered.players[id].p[0]-cp[0],rendered.players[id].p[1]-cp[1])<=1),transition=s.first.state!==prev.first.state||s.second.state!==prev.second.state||s.third.state!==prev.third.state||s.pawContactNow!==prev.pawContactNow||s.third.pulses!==prev.third.pulses||s.third.shoe?.caught!==prev.third.shoe?.caught||s.third.shoe?.detached!==prev.third.shoe?.detached;
    if(catFrame===1||transition||catFrame%(near?4:100)===0){
     try{let a=catAudit(rendered.t);a.observedFrame=catFrame;a.reason=transition?'state-transition':near?'near-.3s':'periodic-7.5s';catRows.push(a);
      for(let z of a.actors){if(z.properSurfaceCrossings>0)problem('catHumanSurfaceCrossing',{t:a.t,id:z.id,first:z.first,count:z.properSurfaceCrossings});if(z.containment?.insideActualVertices>0)problem('catHumanSampledContainment',{t:a.t,id:z.id,containment:z.containment});if(z.containment?.ambiguousParity>0)problem('catHumanContainmentAmbiguous',{t:a.t,id:z.id,count:z.containment.ambiguousParity});}
     }catch(e){problem('catHumanActualAuditUnavailable',{t:s.rule.elapsed,error:String(e)});}
    }
   }
   // Exact stop is an observation predicate, not an injected game event.
   prev=s;
   if(v.until==='paw-contact'&&s.pawContactNow&&!s.pawPressed)break;
   if(v.until==='paw-pressed'&&s.pawPressed)break;
   if(v.until==='first-winding'&&s.first.state==='winding'&&s.first.wind>0&&s.first.wind<.7)break;
   if(v.until==='slotted'&&s.rule.chipsIn>v.beforeCount)break;
 }
 return{s:I.state(),ss,gaitRows,catRows,catFrame,processed,elapsedFrames,maxStep,minGap,maxClockJump,resourceFailures,walking,minGreen,shaftTravel,gait,previousGait:prevGait,hands,compression,winding,unwind,issues,propAudit:prop?.finish()||null};
}
