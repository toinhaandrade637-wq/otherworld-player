/* Actual same-scene, same Game carrier candidate from new near-red sign.
   Independent dry proof. No score/role changes, no Lin boarding fabricated. */
module.exports=function(T,{game,scene,dock5,dock6,pier,formal=false}){
 const C=require('./inspection-carrier-local-lift.js'),Source=require('../v17_s5_transport_integrated/source_route_west_supported.js'),Ferry=require('../v17_s5_transport_integrated/ferry_new_source_west.js'),V=(...a)=>new T.Vector3(...a),m5=dock5.m,m6=dock6.m,sign=pier.sign,carrier=C.create(T);
 // Asset build: actual final panel pose yields contact rail coordinates,
 // then immediately restore actual initial geometry, no stamp/pigment state.
 sign.previewFlip(1);m5.group.updateWorldMatrix(true,true);carrier.register(5,m5);carrier.register(6,m6);let source=Source.install(T,carrier,m5,sign),localSix=require('./local_rail.js')(T,carrier,m6);sign.previewFlip(0);scene.updateMatrixWorld(true,true);
 const p5=carrier.stations.get(5),p6=carrier.stations.get(6),ferry=Ferry.create(T);scene.add(ferry.group);ferry.update(Ferry.DEP);ferry.setBrow(1,1);
 const steel=new T.MeshStandardMaterial({color:0x536266,metalness:.58,roughness:.71}),rails=[...source.rails];
 for(let s of [p6])s.g.traverse(o=>{if(o.name==='inspection_running_flange')rails.push(o)});rails.push(ferry.flange,...ferry.brows.map(q=>q.rail));
 function makeRail(parent,curve){let n=Math.ceil(curve.getLength()/.05);for(let i=0;i<n;i++){let A=curve.getPointAt(i/n),B=curve.getPointAt((i+1)/n),d=B.clone().sub(A),mid=A.clone().lerp(B,.5);for(let [y,h,w,k] of [[5.05-.065,.043,.155,'running flange'],[5.05,.11,.028,'rail web'],[5.05+.065,.035,.135,'upper flange']]){let o=new T.Mesh(new T.BoxGeometry(d.length()+.005,h,w),steel);o.name='actual target shore '+k;o.position.copy(mid).add(V(0,y,0));o.rotation.y=-Math.atan2(d.z,d.x);parent.add(o);if(k==='running flange')rails.push(o);}}}
 function localCurve(s,m,def){let frame=s.g,curve=new T.CurvePath(),local=([x,z])=>frame.worldToLocal(m.group.localToWorld(V(x,-2.45,z)));for(let seg of def){let p=seg.map(local);for(let i=1;i<p.length;i++)curve.add(new T.LineCurve3(p[i-1],p[i]));}return curve;}
 let arc=[];for(let i=0;i<=80;i++){let a=Math.PI*(1-i/80);arc.push([-7.225+1.775*Math.cos(a),27.6+1.775*Math.sin(a)]);}
 let C6=localCurve(p6,m6,[[[-9,14.5],[-9,27.6]],arc,[arc.at(-1),[-5.45,27.45]]]),fixed6=localCurve(p6,m6,[[[-9,20.4],[-9,27.6]],arc,[arc.at(-1),[-5.45,27.45]]]);makeRail(p6.g,fixed6);
 const targetSupports=require('../v16_s6_transport/shore-supports.js').install(T,m5.group,m6.group);
 const sourceLoadCurve=localCurve(p5,m5,[[source.points.at(-1),[Ferry.START.x,Ferry.START.z]]]),deckCurve=new T.LineCurve3(V(0,0,4.8),V(0,0,-4.8));scene.updateWorldMatrix(true,true);
 let samples=0,maxGap=0,err=null,log=[],phase='prepare',progress=1,fold=0,atRub=null,atArrive=null,uuid=carrier.body.uuid,minBlue=Infinity,maxSpeed=0,prevShip=null;
 function fail(s){err=s;phase='failed';throw Error(s);}
 function note(type,detail={}){log.push({type,time:game.currentState().elapsed,...detail});}
 function verify(body){body.updateWorldMatrix(true,true);let ok=true;body.traverse(o=>{if(o.name!=='inspection_wheel')return;let p=o.getWorldPosition(V()),dir=V(1,0,0).transformDirection(body.matrixWorld),gap=Infinity;for(let off of [0,.004,-.004,.008,-.008,.012,-.012,.016,-.016]){let ray=new T.Raycaster(p.clone().addScaledVector(dir,off),V(0,1,0),.001,.1),h=ray.intersectObjects(rails,false).find(q=>q.object.visible&&q.object.parent);if(h)gap=Math.min(gap,Math.abs(h.distance-Math.sqrt(.055*.055-off*off)));}samples++;maxGap=Math.max(maxGap,gap);if(gap>.003)ok=false;});return ok;}
 function check(q,s){if(!q)fail(s);}
 check(carrier.start(),'same source bucket initial placement failed');check(verify(carrier.body),'initial source brow wheel support failed');
 const observer=require('./transport-witness-local.js').create({game,carrier,getScope:()=>formal?'formal':'director'});observer.sample();
 function actualStamp(actor,native){
   let state=game.currentState();if(phase!=='waiting'||state.station!==5||!state.docked||actor?.id!=='orig:ji'||!actor.original||!native?.handR?.isObject3D||sign.state.paintedHand!==native.handR||!sign.state.stamped||sign.state.flip<.999)return false;
   if(formal){let k=state.keys?.find(q=>q.id==='K5');if(k?.status!=='delivered'||k.holder!=='ji')return false;}
   note('actual same native stamp observed',{actor:actor.id,nativeHand:native.handR.uuid,sign:sign.group.uuid,formalK5Required:formal});phase='rubApproach';return true;
 }
 function travel(q){check(carrier.travel(q),'actual short local rail step denied');check(verify(carrier.body),'actual local wheel lost');progress=q;}
 function transported(q,dt){check(carrier.transportMove(q,dt),'actual transported wheel lost');progress=q;}
 function tick(dt){if(phase==='failed')return false;if(phase==='done'){observer.sample();return true;}let t=game.currentState().elapsed;try{
   if(phase==='prepare'){let q=Math.max(.10,progress-1.15*dt/p5.curve.getLength());travel(q);if(q===.10){phase='waiting';note('same physical bucket ready clear of sign turn');}}
   else if(phase==='rubApproach'){let q=Math.max(0,progress-1.15*dt/p5.curve.getLength());travel(q);if(q===0){check(carrier.rub(),'actual native stamped sign rub denied');atRub=t;phase='outbound';note('same actual source rub',{distance:carrier.contact.getWorldPosition(V()).distanceTo(sign.paintEdge.getWorldPosition(V()))});}}
   else if(phase==='outbound'){let q=Math.min(1,progress+1.15*dt/p5.curve.getLength());travel(q);if(q===1){check(carrier.beginTransport(p5.g,sourceLoadCurve,verify),'actual seaward loading rail seam failed');phase='load';progress=0;note('actual physical source seam');}}
   else if(phase==='load'){let q=Math.min(1,progress+1.15*dt/sourceLoadCurve.getLength());transported(q,dt);if(q===1){check(carrier.changeTransport(ferry.lower,deckCurve,.5,verify),'actual same deck centre seam failed');phase='fold';fold=0;note('actual loaded same bucket on ferry');}}
   else if(phase==='fold'){fold=Math.min(1,fold+dt/2);ferry.setBrow(1,1-fold);check(verify(carrier.body),'wheel support lost during fold');if(fold===1){phase='onboard';note('actual source brow folded');}}
   else if(phase==='onboard'&&t>=Ferry.DEP){phase='voyage';note('actual voyage begins');}
   if(t>=Ferry.DEP&&['prepare','waiting','rubApproach','outbound','load','fold'].includes(phase))fail('source missed actual ferry departure');
   if(phase==='voyage'){
     let now=Math.min(t,Ferry.ARR),tr=ferry.update(now),p=carrier.body.getWorldPosition(V());if(prevShip&&dt>1e-6)maxSpeed=Math.max(maxSpeed,p.distanceTo(prevShip)/dt);prevShip=p;check(carrier.body.uuid===uuid&&carrier.red.visible&&verify(carrier.body),'actual same bucket/paint support lost during voyage');
     let frac=Math.max(0,Math.min(1,(now-750)/150)),u=frac*frac*(3-2*frac),a=Ferry.stationPose(5).a-u*Math.PI/3,bx=410*Math.cos(a),bz=410*Math.sin(a),yaw=Math.atan2(Math.cos(a),Math.sin(a)),dx=tr.x-bx,dz=tr.z-bz,X=Math.cos(yaw)*dx-Math.sin(yaw)*dz,Z=Math.sin(yaw)*dx+Math.cos(yaw)*dz,blue=Math.hypot(Math.max(Math.abs(X)-18.75,0),Math.max(-2.15-Z,Z-6.65,0))-Math.hypot(5.25,2.25);minBlue=Math.min(minBlue,blue);check(blue>0,'actual conservative ferry blue hull conflict');
     if(t>=Ferry.ARR){phase='unfold';fold=0;note('actual vessel at six berth');}}
   else if(phase==='unfold'){fold=Math.min(1,fold+dt/2);ferry.setBrow(-1,fold);check(verify(carrier.body),'wheel lost on target unfolding');if(fold===1){check(carrier.changeTransport(p6.g,C6,0,verify),'actual target seam from ferry failed');phase='target';progress=0;}}
   else if(phase==='target'){let q=Math.min(1,progress+1.15*dt/C6.getLength());transported(q,dt);if(q===1){check(carrier.finishTransport(verify),'actual six native rail seam failed');progress=0;phase='finalRail';note('actual target original rail seam');}}
   else if(phase==='finalRail'){let q=Math.min(1,progress+1.05*dt/p6.curve.getLength());travel(q);if(q===1){phase='done';atArrive=t;note('actual same bucket at final six physical observation position');}}
   observer.sample();return true;
 }catch(e){err=e.message;phase='failed';throw e;}}
 function report(){return{phase,uuid,atRub,atArrive,samples,maxGap,err,minBlue,maxSpeed,log,carrier:carrier.inspect(),proof:observer.read()?{entity:observer.read().body.uuid,paintObject:observer.read().pigmentObject.uuid,paintAt:observer.read().physicalPaintAt,arriveAt:observer.read().physicalArrivalAt}:null};}
 return{carrier,source,ferry,localSix,actualStamp,tick,report,sample:observer.sample,observer};
};
