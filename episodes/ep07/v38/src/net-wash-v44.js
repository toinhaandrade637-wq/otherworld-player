/* EP07 S3 neutral gear maintenance. One real hand-scale net on the original
 * slatted receiving bench; gravity feed valve, water, slat drain and screened tub.
 * No score, clue, player replacement, fish or drying-time claim. Island-local +Y. */
(function(global,f){const api=f();global.EP07NetWashV44=api;if(typeof module==='object'&&module.exports)module.exports=api;})(globalThis,function(){'use strict';
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),smooth=v=>{v=clamp(v);return v*v*(3-2*v)},mix=(a,b,t)=>a+(b-a)*t;
const integr=v=>{v=clamp(v);return v*v*v-.5*v*v*v*v};
function attach(T,{island,cast,sx,x,z,base,panY,tub,waterMat,wetSlat,wood,metal,brass,screen,spout,handlePoint,netPoint}){
 const V=(...a)=>new T.Vector3(...a),Y=base+.82,top=Y+.092,netX=netPoint[0],netZ=netPoint[2],w=.87,d=.60,U=16,K=10,D=12;
 const root=new T.Group();root.name='S3 neutral single source wet net wash';root.userData.neutralWorkOnly=true;island.add(root);
 const net=new T.Group();net.name='actual single folded seine maintenance bundle';net.userData={netIdentity:'S3 single receiving net',neutralWorkOnly:true};net.position.set(netX,Y,netZ);root.add(net);
 const twine=new T.MeshStandardMaterial({name:'S3 actual damp rope',color:0x6d7660,roughness:.91,metalness:0});
 const line=new T.MeshStandardMaterial({name:'S3 actual weighted wet hemp leadline',color:0x8a785b,roughness:.84,metalness:0});
 const cork=new T.MeshStandardMaterial({name:'S3 weathered cork float',color:0x9d8e62,roughness:.91,metalness:0});
 const steel=new T.MeshStandardMaterial({name:'S3 wet lead sinker',color:0x687571,roughness:.65,metalness:.34});
 const cGeo=new T.CylinderGeometry(1,1,1,6),sGeo=new T.SphereGeometry(1,10,7),m4=new T.Matrix4(),quat=new T.Quaternion(),up=V(0,1,0);
 function rodMatrix(a,b,r){const A=V(...a),B=V(...b),v=B.clone().sub(A);return new T.Matrix4().compose(A.add(B).multiplyScalar(.5),new T.Quaternion().setFromUnitVectors(up,v.clone().normalize()),V(r,v.length()+.0005,r));}
 // One continuous open lattice in three slack, stacked folds. Same native
 // mesh and material through the entire operation. The lowest knot stays
 // on the real bench top, not below the slats.
 const P=(i,j,k)=>[-w*.5+i*w/U,.006+k*.032+.006*Math.sin(i/U*Math.PI)*Math.sin(j/K*Math.PI),-d*.5+j*d/K];
 const E=(i,j,k)=>{let p=P(i,j,k);p[1]+=.006;return p;};let rods=[],edges=[],floats=[],sinkers=[];
 for(let k=0;k<3;k++){
  for(let i=0;i<U;i++)for(let j=0;j<K;j++){rods.push(rodMatrix(P(i,j,k),P(i+1,j+1,k),.006),rodMatrix(P(i+1,j,k),P(i,j+1,k),.006));}
  for(let i=0;i<U;i++){edges.push(rodMatrix(E(i,0,k),E(i+1,0,k),.011),rodMatrix(E(i,K,k),E(i+1,K,k),.011));}
  for(let j=0;j<K;j++){edges.push(rodMatrix(E(0,j,k),E(0,j+1,k),.010),rodMatrix(E(U,j,k),E(U,j+1,k),.010));}
 }
 // Folded cloth is one connected open lattice, not three independent
 // stacked nets. Opposite turn-back hems join all nodes of consecutive
 // layers with a real rounded fold outside the original flat segment.
 for(let k=0;k<2;k++){const j=k%2===0?K:0,sg=k%2===0?1:-1;for(let i=0;i<=U;i++){
  const A=P(i,j,k),B=P(i,j,k+1),C=[A[0],(A[1]+B[1])*.5,A[2]+sg*.019];rods.push(rodMatrix(A,C,.006),rodMatrix(C,B,.006));
 }}
 function batch(G,M,matrices,name){const im=new T.InstancedMesh(G,M,matrices.length);im.name=name;for(let i=0;i<matrices.length;i++)im.setMatrixAt(i,matrices[i]);im.instanceMatrix.needsUpdate=true;im.castShadow=true;im.receiveShadow=true;im.computeBoundingBox();im.computeBoundingSphere();net.add(im);return im;}
 const body=batch(cGeo,twine,rods,'actual open folded fishing mesh');
 batch(cGeo,line,edges,'continuous perimeter and weighted hem');
 for(let i=0;i<=U;i+=2){let q=P(i,K,2);floats.push(new T.Matrix4().compose(V(q[0],q[1]+.019,q[2]),quat,V(.036,.026,.027)));q=P(i,0,2);sinkers.push(new T.Matrix4().compose(V(q[0],q[1]+.009,q[2]),quat,V(.018,.019,.019)));}
 batch(sGeo,cork,floats,'actual net corks');batch(sGeo,steel,sinkers,'actual net weights');
 // One physical three-lobe valve body with a 90 degree real lever. The
 // pipe installed by the island terminates at the actual valve housing.
 const valve=new T.Group();valve.name='gravity wash actual quarter-turn brass valve';valve.position.set(...handlePoint);root.add(valve);
 const mk=(parent,geo,mat,name,p)=>{const o=new T.Mesh(geo,mat);o.name=name;o.position.set(...p);o.castShadow=true;o.receiveShadow=true;parent.add(o);return o;};
 const bodyValve=mk(valve,new T.CylinderGeometry(.066,.066,.15,24),brass,'inline brass ball valve body',[0,-.075,0]);bodyValve.rotation.z=Math.PI*.5;
 mk(valve,new T.CylinderGeometry(.024,.024,.075,20),brass,'actual vertical valve stem',[0,.004,0]);
 const lever=new T.Group();lever.name='actual lever / ball stem';lever.position.y=.043;valve.add(lever);
 mk(lever,new T.BoxGeometry(.190,.022,.035),metal,'steel operating lever',[.070,0,0]);
 // Raised mushroom knob on an actual steel neck; the fingers can
 // turn it without intersecting the flattened lever arm.
 const knobStem=mk(lever,new T.CylinderGeometry(.013,.013,.066,16),metal,'actual knob retaining neck',[.149,.033,0]);
 const knob=mk(lever,new T.SphereGeometry(.029,16,10),brass,'rounded hand grip',[.149,.068,0]);knob.userData.neutralWorkOnly=true;
 // Actual source outlet over a lattice crossing, actual table slat
 // gaps and exact physical gravity-drain destination.
 const nozzle=[spout[0],spout[1],spout[2]],hitX=spout[0],hitZ=spout[2];
 const probe=new T.Raycaster(V(hitX,Y+1,hitZ),V(0,-1,0),0,2);root.updateMatrixWorld(true);net.updateMatrixWorld(true);
 const nh=probe.intersectObject(body,false)[0],impactY=nh?.point.y??top;
 const water=new T.MeshStandardMaterial({name:'S3 real small clear water stream',color:0xa5c1bd,transparent:true,opacity:.58,roughness:.16,metalness:0,depthWrite:false});
 const waterDrop=new T.MeshStandardMaterial({name:'S3 draining wet gear droplets',color:0x9bb5af,transparent:true,opacity:.72,roughness:.21,metalness:0,depthWrite:false});
 const jet=mk(root,new T.CylinderGeometry(.016,.011,1,10),water,'gravity supply stream (real outlet to net)',[0,0,0]);jet.castShadow=false;jet.receiveShadow=false;
 const outJet=mk(root,new T.CylinderGeometry(.010,.007,1,8),water,'screened catch-tub outflow',[0,0,0]);outJet.castShadow=false;outJet.receiveShadow=false;
 const drop=new T.InstancedMesh(new T.SphereGeometry(1,6,5),waterDrop,D*3);drop.name='net→real slat gaps→sloped tray runoff';drop.castShadow=false;drop.receiveShadow=false;drop.frustumCulled=false;root.add(drop);
 const G=[];for(let i=1;i<15;i++){let X=x-1.25+i*(2.5/15);if(Math.abs(X-netX)<w*.45)G.push(X);}
 const catchX=tub[0],catchY=tub[1],catchZ=tub[2],catchSurface=mk(root,new T.BoxGeometry(.495,.004,.415),waterMat,'actual catch tub rising water surface',[catchX,catchY+.24,catchZ]);catchSurface.castShadow=false;
 const panHeight=X=>panY+.0175-sx*.038*(X-x),outX=catchX+sx*.026,outZ=catchZ+.026;
 // Net bench has actual rail/leg positions. Stand on original working
 // apron, to front of valve and reachable by native right hand.
 const foot=[handlePoint[0]+.20,base,z-.78],yaw=0,duration=14,openT0=1.1,openT1=2.4,closeT0=7.8,closeT1=9.1,Q=.36;
 let rig=null,state=null,time=0;const initialSlat=wetSlat?.color.clone(),initialSlatR=wetSlat?.roughness;
 function part(t){if(t<=openT0)return 0;if(t<openT1)return smooth((t-openT0)/(openT1-openT0));if(t<=closeT0)return 1;if(t<closeT1)return 1-smooth((t-closeT0)/(closeT1-closeT0));return 0;}
 function litres(t){const a=openT1-openT0,b=closeT1-closeT0;if(t<=openT0)return 0;if(t<openT1)return Q*a*integr((t-openT0)/a);if(t<=closeT0)return Q*(a*.5+t-openT1);if(t<closeT1){let u=(t-closeT0)/b;return Q*(a*.5+closeT0-openT1+b*(u-integr(u)));}return Q*(a*.5+closeT0-openT1+b*.5);}
 function fitJet(o,A,B,flow){o.visible=flow>.0001;if(!o.visible)return;const a=V(...A),b=V(...B),v=b.clone().sub(a);o.position.copy(a.add(b).multiplyScalar(.5));o.quaternion.setFromUnitVectors(up,v.clone().normalize());o.scale.set(.45+.55*Math.sqrt(flow),v.length(),.45+.55*Math.sqrt(flow));}
 function setDrops(t){
  let visible=0,stages=[part(t-.14),part(t-.38),part(t-2.5)];
  for(let i=0;i<D*3;i++){const k=Math.floor(i/D),j=i%D,f=stages[k];let pos=V(),scale=0;
   if(f>.002){
    const a=G[j%G.length],zz=netZ+((j%5)-2)*.072,phase=((t*(k===0?3.3:k===1?1.9:.7)+j*.113)%1+1)%1;
    if(k===0){const h=panHeight(a);pos.set(a,mix(Y-.009,h+.012,phase*phase),zz);}
    else if(k===1){const X=mix(a,x+sx*1.055,phase);pos.set(X,panHeight(X)+.012,mix(zz,z,phase));}
    else {const y=mix(catchY+.415,catchY+.24,phase*phase);pos.set(outX+.022*Math.sin(j*5),y,outZ+.021*Math.cos(j*6));}
    scale=.0045+.004*Math.sqrt(f);visible++;
   }
   m4.compose(pos,quat,V(scale,scale*(k===0?1.5:1),scale));drop.setMatrixAt(i,m4);
  }
  drop.instanceMatrix.needsUpdate=true;drop.visible=visible>0;return {visible,stages};
 }
 function showRig(){if(!rig&&cast){rig=cast.makeWorkOperator(island);rig.name='S3 neutral wash worker / original porter rig';rig.userData.neutralWorkOnly=true;}return rig;}
 function seek(t){
  time=clamp(t,0,duration);const f=part(time),angle=Math.PI*.5*f;lever.rotation.y=Math.PI*.5-sx*angle;root.updateMatrixWorld(true);lever.updateWorldMatrix(true,true);
  const cumulative=litres(time),arrived=litres(time-2.8),wet=clamp(cumulative/1.3),knobCenter=knob.getWorldPosition(V()),localGrip=knobCenter.clone().addScaledVector(V(0,1,0).transformDirection(island.matrixWorld),.0295);
  twine.color.setHex(0x6d7660).lerp(new T.Color(0x354e48),wet*.84);twine.roughness=mix(.91,.57,wet);line.color.setHex(0x8a785b).lerp(new T.Color(0x5a5846),wet*.63);
  if(wetSlat){wetSlat.color.copy(initialSlat).multiplyScalar(1-.29*wet);wetSlat.roughness=mix(initialSlatR,.53,.72*wet);}
  fitJet(jet,nozzle,[hitX,impactY,hitZ],f);fitJet(outJet,[outX,catchY+.415,outZ],[outX,catchY+.243+arrived*.001/(.495*.415),outZ],part(time-2.8));
  catchSurface.position.y=catchY+.24+arrived*.001/(.495*.415);const particles=setDrops(time);
  const actor=time>.0001?showRig():rig;let gripError=null;
  if(actor){
   actor.visible=time>.0001;const native=cast.native(actor);
   const held=time>=.9&&time<=9.25,reach=smooth((time-.10)/.8)*(1-smooth((time-9.25)/.9));
   // Continuous approach and withdrawal from native resting hand; not
   // a mid-cut snap onto the handle when the opening phase starts.
   native.handPoseOverride=null;cast.update(actor,{position:V(...foot),yaw,layer:'upper',kind:'idle',time:0,amount:1,force:true,visible:time>.0001});
   const idleHand=cast.handWorld(actor,'R'),poseQ=native.handR.parent.quaternion.clone().slerp(new T.Quaternion().setFromAxisAngle(V(1,0,0),-Math.PI*.5),reach);
   native.handPoseOverride=reach>0?{R:{curl:.94*reach,quaternion:poseQ}}:null;
   try{cast.update(actor,{position:V(...foot),yaw,layer:'upper',kind:'idle',time,amount:1,handTargetsWorld:reach>0?{R:idleHand.clone().lerp(localGrip,reach)}:{},force:true,visible:time>.0001});}
   finally{native.handPoseOverride=null;}
   if(held)gripError=cast.contactError(actor,localGrip,'R');
  }
  state={time,duration,stage:time<.9?'approach':time<openT1?'open valve':time<closeT0?'actual wash':time<closeT1?'close valve':time<duration?'gravity drainage':'settled',valveAngle:angle,flow:f,sourceLitres:cumulative,catchLitres:arrived,wetFraction:wet,activeDrops:particles.visible,flowStages:particles.stages,netIdentity:net.userData.netIdentity,gripError,storyIndependent:true};
  return inspect();
 }
 function inspect(){return{...state};}
 function cameraAt(){return time<2.4?{eye:[x+sx*.28,1.78,z-1.5],target:[handlePoint[0]+sx*.12,1.30,handlePoint[2]],fov:37}:time<9.2?{eye:[x+sx*.48,2.52,z-1.32],target:[netX,1.04,netZ],fov:42}:{eye:[x+sx*2.15,1.34,z-1.35],target:[x+sx*1.08,.56,z-.04],fov:42};}
 seek(0);
 return{duration,seek,inspect,cameraAt,pause(){return true;},reset(){return seek(0);},washQA:{root,net,body,lever,knob,knobStem,jet,outJet,drop,catchSurface,foot,nozzle,impact:[hitX,impactY,hitZ],gapXs:G,getRig:()=>rig,panHeight,part,litres,outlet:[outX,catchY+.415,outZ]}};
}
return{attach};
});
