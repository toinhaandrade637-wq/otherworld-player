/* EP07 V6.1 pre-clock scene 07-02: physical ship-local water-curtain staging.
 * Standalone director candidate, never a formal scoring certificate.
 * Six pairs sequentially use the existing two passenger doors. No teleport,
 * island re-entry, scene duplication, whole hull cutaway or identity recolor.
 */
(function(G){'use strict';
const IDS=['aye','zhou','cheng','ji','chen','lin'],sign=f=>f==='lower'?-1:1,other=f=>f==='lower'?'upper':'lower';
const clamp=(n,a=0,b=1)=>Math.max(a,Math.min(b,n)),ease=x=>{x=clamp(x);return x*x*x*(10+x*(-15+6*x))};
const RINGS={upper:1.25,lower:-2.45},gateX=3.85,gateZ=6.60,tipZ=8.03,waterZ=8.33,outerZ=9.65;
// Verified overlapping approach/return reservations. The shared landing and
// curtain themselves remain strictly single-pair occupation intervals.
const PARALLEL=[['cheng',2.2],['lin',8.7],['aye',31.45],['ji',37.95],['zhou',70.2],['chen',76.7]];
function create(T,shipObj,actors,opt={}){
 const ship=shipObj?.group, a=shipObj?.anchors;
 const map=new Map(actors?.map(o=>[o.name,o])||[]);
 if(!ship||!a||map.size!==12||IDS.some(i=>!map.has('orig:'+i)||!map.has('mirror:'+i)))return {ok:false,reason:'蓝船水幕需要同一船体及12个确切身份模型'};
 const V=(...v)=>new T.Vector3(...v),shipLocal=(v)=>ship.localToWorld(v.clone());
 const mats={
  deck:new T.MeshStandardMaterial({color:0x596b6d,roughness:.68,metalness:.42}),
  edge:new T.MeshStandardMaterial({color:0x9faaa3,roughness:.54,metalness:.61}),
  black:new T.MeshStandardMaterial({color:0x354246,roughness:.79,metalness:.22})
 };
 // A short inspection platform is hinged to the EXISTING ship passenger plate.
 // It only opens during 07-02. Edge y agrees with original deck 1.25/-2.45.
 // Nothing protrudes into the primary bridge X range around zero.
 const group=new T.Group();group.name='07-02 ship-local paired water curtain landing';ship.add(group);
 const leaves=[];
 function box(g,w,h,d,x,y,z,m,name){const q=new T.Mesh(new T.BoxGeometry(w,h,d),m);q.name=name;q.position.set(x,y,z);q.castShadow=q.receiveShadow=true;g.add(q);return q;}
 function rod(g,a,b,r,mat,name){const p=V(...a),q=V(...b),v=q.clone().sub(p),o=new T.Mesh(new T.CylinderGeometry(r,r,v.length(),8),mat);o.name=name;o.position.copy(p.add(q).multiplyScalar(.5));o.quaternion.setFromUnitVectors(V(0,1,0),v.normalize());o.castShadow=o.receiveShadow=true;g.add(o);return o;}
 for(const face of ['upper','lower']){
  const sg=sign(face),h=RINGS[face],base=new T.Group();base.name=face+' gravity-side curtain threshold';const hingeZ=6.915,shaftDrop=.084;base.position.set(gateX,h-sg*shaftDrop,hingeZ);base.scale.y=sg;group.add(base);
  const leaf=new T.Group();leaf.name='swing-down non-slip landing deck';base.add(leaf);leaves.push(leaf);
  const depth=tipZ-hingeZ;
  // Axis lies beneath the tread; downward rotation moves the entire
  // plate outside the landing edge instead of cutting into the hull.
  const heel=.026;box(leaf,1.78,.084,depth-heel,0,.042,(depth+heel)/2,mats.deck,'actual load-bearing marine plate');
  for(let z=.12;z<depth-.04;z+=.15)box(leaf,1.66,.005,.016,0,.0865,z,mats.edge,'raised anti-slip tread');
  box(leaf,1.78,.036,.075,0,.068,depth-.038,mats.edge,'exposed plate nose');
  // Real 10 mm threshold closure and a transverse X-axis steel pin.
  box(base,1.76,.035,.046,0,.0665,.003,mats.deck,'fixed hinge threshold seam');
  rod(base,[-.84,0,0],[.84,0,0],.024,mats.black,'transverse watergate hinge shaft');
  for(const x of [-.71,.71]){
   box(base,.11,.11,.13,x,-.026,-.065,mats.black,'watergate fixed bearing shoe');
   box(leaf,.09,.038,depth-.18,x,-.019,(depth+.12)*.5,mats.black,'longitudinal stiffener');
   const side=x>0?1:-1;
   // The real cabin gate opens along x=±.90. Keep .14 m centre clearance
   // so its bars cannot overlap the watergate rail during their full sweep.
   for(let z of [.12,depth-.15])rod(leaf,[side*.76,.084,z],[side*.76,1.104,z],.037,mats.edge,'edge safety stanchion');
   for(let y of [.564,1.084])rod(leaf,[side*.76,y,.12],[side*.76,y,depth-.15],.028,mats.edge,'side rail to water gate');
  }
 }
 // Continuous local membrane, not a whole-ocean cutaway. Physical plane
 // stays 1.81 x 7.35 m at z=8.33; the shading is optical only. The shared
 // ocean's real angular sky radiance is reused when present. No second
 // render target, fake reflected ship, hidden hull or new navigation mesh.
 const skyProbe=G.ep07?.water?.sea?.material?.uniforms?.uSkyProbe?.value||null;
 const contact0=new T.Vector4(0,0,0,.23),contact1=new T.Vector4(0,0,0,.23);
 const curtainMat=new T.ShaderMaterial({
  uniforms:{t:{value:0},gain:{value:0},skyProbe:{value:skyProbe},hasSkyProbe:{value:skyProbe?1:0},contact0:{value:contact0},contact1:{value:contact1}},
  transparent:true,side:T.DoubleSide,depthWrite:false,depthTest:true,toneMapped:true,
  vertexShader:`
   varying vec2 p;varying vec3 w,tx,ty,n0;
   void main(){p=uv;vec4 world=modelMatrix*vec4(position,1.);w=world.xyz;
    tx=normalize(mat3(modelMatrix)*vec3(1.,0.,0.));
    ty=normalize(mat3(modelMatrix)*vec3(0.,1.,0.));
    n0=normalize(cross(tx,ty));
    gl_Position=projectionMatrix*viewMatrix*world;}`,
  fragmentShader:`
   #include <common>
   varying vec2 p;varying vec3 w,tx,ty,n0;
   uniform float t;uniform float gain,hasSkyProbe;
   uniform sampler2D skyProbe;uniform vec4 contact0,contact1;
   // Advected metre-scale surface waves. Unresolved subpixel frequencies
   // fade continuously, rather than creating a picket fence or flicker.
   float resolved(float q){return 1.-smoothstep(.75,2.8,fwidth(q));}
   float wave(float q){return sin(q)*resolved(q);}
   vec2 contactFlow(vec2 m,vec4 c){
    vec2 d=m-c.xy;float r=length(d*vec2(1.,.72));
    float v=c.z*exp(-r*r/max(.018,c.w*c.w*5.6));
    float front=wave(r*31.-t*8.)*.50+wave(r*51.-t*10.7)*.20;
    return vec2(v,v*front);
   }
   void main(){
    vec2 m=(p-.5)*vec2(1.81,7.35);
    // Both mirrored gravity fields move towards the common water line.
    // A smooth sign transition at y0 avoids a moving seam at the middle.
    float vertical=sqrt((m.y-.61)*(m.y-.61)+.014);
    float a=m.x*11.4+vertical*1.8+t*2.15;
    float b=m.x*24.7-vertical*4.9-t*3.2;
    float c=m.x*43.+vertical*6.3+sin(m.x*9.7-vertical*4.3-t*.9)*1.10+t*4.0;
    float thickness=.44+.18*wave(a)+.11*wave(b)+.07*wave(c);
    vec2 h=contactFlow(m,contact0)+contactFlow(m,contact1);
    vec2 slope=vec2(wave(a)*.105-wave(b)*.049+wave(c)*.018,
                    wave(a*.81+vertical*2.6)*.038+wave(b*.77)*.025);
    // Only a physically intersecting actor modulates the local sheet.
    slope+=vec2(h.y,h.x*.06)*vec2(.27,.13);
    vec3 N=normalize(n0+tx*slope.x+ty*slope.y),V=normalize(cameraPosition-w);
    if(dot(N,V)<0.)N=-N;
    float F=.02037+.97963*pow(1.-clamp(dot(N,V),0.,1.),5.);
    vec3 refl=reflect(-V,N);float pi=3.141592653589793;
    vec2 skyUV=vec2(atan(refl.z,refl.x)/(2.*pi)+.5,asin(clamp(refl.y,-1.,1.))/pi+.5);
    vec3 sky=mix(vec3(.19,.29,.35),vec3(.51,.61,.67),sqrt(abs(refl.y)));
    if(hasSkyProbe>.5)sky=texture2D(skyProbe,skyUV).rgb;
    // Transmitted colour is water absorption, not a copied camera image.
    // Reflection is actual angular environment radiance; hull/actors remain
    // visible through the sheet under normal depth testing.
    vec3 transmission=mix(vec3(.075,.19,.22),vec3(.17,.34,.35),thickness);
    float glint=pow(max(0.,wave(a+b*.23)),7.)*.055;
    float edge=(1.-smoothstep(.0,.075,min(p.x,1.-p.x)))*
               smoothstep(.015,.10,min(p.y,1.-p.y));
    float whiteContact=min(.32,h.x*.10+abs(h.y)*.22);
    vec3 col=mix(transmission,sky,.26+F*.66);
    col+=vec3(.36,.47,.49)*(glint+edge*.065+whiteContact);
    // Same bounded see-through coverage as the earlier sheet. No opaque
    // texture layer: the native deck and identity remain readable.
    float rim=smoothstep(.0,.075,min(p.x,1.-p.x))*smoothstep(.0,.055,min(p.y,1.-p.y));
    float alpha=clamp(.10+.29*thickness+.18*F+glint*.4+whiteContact*.18,.0,.445)*rim*gain;
    gl_FragColor=vec4(col,alpha);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`
 });
 const curtain=new T.Mesh(new T.PlaneGeometry(1.81,7.35),curtainMat);
 curtain.name='water curtain / transparent physical transition plane';curtain.position.set(gateX,-.61,waterZ);
 curtain.renderOrder=9;curtain.userData.navExclude=true;curtain.userData.visualOnly=true;group.add(curtain);
 // Pose-derived contacts are analytic and contemporaneous: the rendered
 // capsule's actual foot and world orientation determine the intersection
 // with z=8.33. This is not a scripted splash at a guessed timestamp.
 function updateCurtainContacts(rows,time=0){
  const localQ=ship.getWorldQuaternion(new T.Quaternion()).invert(),hits=[];
  for(const r of rows){if(r.phase!=='crossing'||!r.airborne)continue;
   const h=opt.height?.(r.id)||1.72,up=V(0,1,0).applyQuaternion(localQ.clone().multiply(r.quaternion));
   const foot=V(...r.local),a=foot.clone().addScaledVector(up,.13*h),b=foot.clone().addScaledVector(up,.93*h);
   const dz=b.z-a.z,u=Math.abs(dz)<1e-8?.5:clamp((waterZ-a.z)/dz),hit=a.clone().lerp(b,u);
   const gap=Math.abs(hit.z-waterZ),rad=.19+.028*h;
   const phase=routes.get(r.id),edge=phase?ease((time-phase.entry)/.24)*ease((phase.exit-time)/.24):0;
   const strength=edge*Math.exp(-gap*gap/(rad*rad*1.7))*
        ease((.905-Math.abs(hit.x-gateX))/.11)*ease((3.675-Math.abs(hit.y+.61))/.15);
   if(strength>1e-5)hits.push({id:r.id,x:hit.x-gateX,y:hit.y+.61,weight:strength,rad});
  }
  // Stable role order; the original and mirror never exchange uniform slots.
  hits.sort((a,b)=>a.id.localeCompare(b.id));
  [contact0,contact1].forEach((u,i)=>{const h=hits[i];u.set(h?.x||0,h?.y||0,h?.weight||0,h?.rad||.23);});
  return hits;
 }
 group.visible=false;

 // Path consists solely of measured ship anchors and the passenger opening
 // checked against the actual corridor/door/deck provider. Sequential pairs
 // leave their original slots free before returning opposite.
 const routes=new Map(),stepSpeed=1.38;
 function route(face,k,lane){
  const h=RINGS[face],base=a[face==='upper'?'candidatePathUpper':'candidatePathLower'][k].map(p=>V(...p));
  for(const [x,z] of [[3.75,2.25],[3.75,5.30],[3.85,5.82],[3.85,6.40],[lane,6.61],[lane,7.93]])base.push(V(x,h,z));
  const len=[0];for(let i=1;i<base.length;i++)len.push(len[i-1]+base[i].distanceTo(base[i-1]));
  // Unwrap the actual path tangents once. A corner contributes one
  // bounded continuous turn; short adjacent edges no longer overwrite
  // one another (the former 30cm branch jumped >25 degrees per frame).
  const headings=base.slice(1).map((q,i)=>Math.atan2(q.x-base[i].x,q.z-base[i].z)),turns=[];
  for(let i=1;i<headings.length;i++){
   const prev=headings[i-1],delta=Math.atan2(Math.sin(headings[i]-prev),Math.cos(headings[i]-prev));headings[i]=prev+delta;
   const width=Math.max(.72,Math.abs(delta)*.90),start=clamp(len[i]-width/2,0,Math.max(0,len.at(-1)-width)),end=Math.min(len.at(-1),start+width);
   if(Math.abs(delta)>1e-6)turns.push({start,end,delta});
  }
  return {base,len,length:len.at(-1),face,lane,heading:headings[0],turns};
 }
 // Pair order places Cheng first for the director's key reveal; all twelve
 // still take the exact same mechanism. One pair on the landing at a time.
 const phases=[];let duration=0,fromFaces={};
 function setup(schedule,faces){phases.length=0;routes.clear();fromFaces={...faces};let total=2.2;
 for(const [role,start] of schedule){
  const k=IDS.indexOf(role),lanes=[gateX-.39,gateX+.39],f=fromFaces[role]||(['aye','ji'].includes(role)?'upper':'lower'),fromA=route(f,k,lanes[0]),toA=route(other(f),k,lanes[0]),fromB=route(other(f),k,lanes[1]),toB=route(f,k,lanes[1]);
  const out=Math.max(fromA.length,fromB.length)/stepSpeed+.4,back=Math.max(toA.length,toB.length)/stepSpeed+.4,cross=4.4;
  const p={role,k,start,entry:start+out,exit:start+out+cross,finish:start+out+cross+back,fromA,toA,fromB,toB};
  phases.push(p);routes.set('orig:'+role,p);routes.set('mirror:'+role,p);total=Math.max(total,p.finish+.34);
 }
 duration=total+2.3;}
 setup(opt.schedule||PARALLEL,opt.fromFaces||{});
 const camera=new T.PerspectiveCamera(50,1,.08,2600);
 let state={active:false,time:0,copied:true,completed:0,side:'lower',count:12,kind:'ship-swap'},lastNow=null;
 function distanceAt(r,dt,duration){
  const e=.52,u=clamp(dt,0,duration),denom=duration-e;
  const dist=u<e?(u*u/(2*e)):u>duration-e?denom-(duration-u)*(duration-u)/(2*e):u-e/2;
  return r.length*clamp(dist/denom);
 }
 function speedAt(r,dt,duration){const e=.52,u=clamp(dt,0,duration);return r.length/(duration-e)*Math.min(1,u/e,(duration-u)/e);}
 function atPath(r,d){
  const n=r.base.length-1,d0=clamp(d,0,r.length);let i=1;while(i<n&&r.len[i]<d0)i++;
  const p=r.base[i-1],q=r.base[i],f=(d0-r.len[i-1])/Math.max(1e-9,r.len[i]-r.len[i-1]),w=p.clone().lerp(q,f);
  // Yaw changes independently of the verified foot support polyline.
  // Add overlapping angular transitions rather than replacing tangents.
  // Endpoints remain the real arrival/crossing headings.
  let yaw=r.heading;for(const k of r.turns)yaw+=k.delta*ease((d0-k.start)/(k.end-k.start));
  return {foot:w,yaw};
 }
 function pose(id,k,mirror,t){
  const p=routes.get(id);
  if(!p){const originalFace=fromFaces[IDS[k]]||'upper',face=mirror?other(originalFace):originalFace,local=V(...a[face==='upper'?'candidateUpper':'candidateLower'][k]),path=a[face==='upper'?'candidatePathUpper':'candidatePathLower'][k],yaw=Math.atan2(path[1][0]-path[0][0],path[1][2]-path[0][2]),roll=face==='lower'?Math.PI:0,q=new T.Quaternion().setFromEuler(new T.Euler(0,yaw,roll,'YXZ'));
   return{id,local:local.toArray(),foot:shipLocal(local),face,kind:'idle',amount:1,yaw,roll,quaternion:ship.getWorldQuaternion(new T.Quaternion()).multiply(q),phase:'unchanged-candidate',airborne:false};}
  const from=mirror?p.fromB:p.fromA,to=mirror?p.toB:p.toA,fromSign=sign(from.face),toSign=-fromSign;
  const out=t-p.start,back=t-p.exit,ft=from.base[0],tt=to.base[0];
  let local=ft.clone(),face=from.face,roll=face==='lower'?Math.PI:0,yaw=atPath(from,0).yaw,kind='idle',amount=1,gaitTime=0,phase='wait',progress=0,airborne=false;
  if(t>=p.start&&t<p.entry){
   const d=distanceAt(from,out,p.entry-p.start),v=atPath(from,d);local.copy(v.foot);yaw=v.yaw;kind=d<from.length?'walk':'idle';amount=ease(speedAt(from,out,p.entry-p.start)/.4);gaitTime=d/1.1;phase='approach';
  }else if(t>=p.entry&&t<p.exit){
   // Piecewise C2 curve: step off dry metal nose, rotate around torso
   // centre outside ship hull, enter the opposite plate. Keep mirror lanes
   // distinct. This is explicitly fantasy water-gate gravity, not ordinary
   // freefall or a claim of a real-world swim.
   const u=clamp((t-p.entry)/(p.exit-p.entry)),h=opt.height?.(id)||1.72;
   const lift=ease(u/.24),turn=ease((u-.22)/.56),land=ease((u-.76)/.24);
   local.x=from.lane;
   roll=(from.face==='lower'?Math.PI:0)+(from.face==='lower'?-Math.PI:Math.PI)*turn;
   const centreY=(RINGS[from.face]+fromSign*h*.5)*(1-turn)+(RINGS[to.face]+toSign*h*.5)*turn;
   // Keep pelvis entirely beyond plate while rotating, never pass hull.
   local.y=centreY;
   // Turn rotates in the sagittal Y/Z plane, not across adjacent lanes.
   local.z=u<.24?7.93+(outerZ-7.93)*lift:u>.76?outerZ-(outerZ-7.93)*land:outerZ;
   local.y=centreY-Math.cos(roll)*h*.5;
   local.z-=Math.sin(roll)*h*.5;
   yaw=0;
   airborne=true;
   kind='waterBrace';amount=.67*ease(u/.22)*(1-ease((u-.78)/.22));phase='crossing';progress=turn;face=turn<.5?from.face:to.face;
  }else if(t>=p.exit&&t<p.finish){
   const d=Math.max(0,to.length-distanceAt(to,back,p.finish-p.exit)),v=atPath(to,d);local.copy(v.foot);face=to.face;roll=face==='lower'?Math.PI:0;yaw=v.yaw+Math.PI;kind=d>0?'walk':'idle';amount=ease(speedAt(to,back,p.finish-p.exit)/.4);gaitTime=(to.length-d)/1.1;phase='return';
  }else if(t>=p.finish){local.copy(tt);face=to.face;roll=face==='lower'?Math.PI:0;yaw=atPath(to,0).yaw+Math.PI;phase='arrived';}
  // While crossing, rotate about camera-local lateral / actor sagittal axis,
  // but rest meshes on the standard roll convention at BOTH ends. Blend the
  // ship-relative orientation via quaternion slerp, preserving up and shoulder
  // handedness. For geometry certification, use the same orientation as renderer.
  const q1=new T.Quaternion().setFromEuler(new T.Euler(0,yaw,face==='lower'?Math.PI:0,'YXZ'));
  if(airborne){
   const fromQ=new T.Quaternion().setFromEuler(new T.Euler(0,0,from.face==='lower'?Math.PI:0,'YXZ'));

   // Exact pitch around a lateral actor axis maintains lane centre.
   // The final pitch equals opposite-gravity convention facing the ship.
   const flip=new T.Quaternion().setFromAxisAngle(V(1,0,0),Math.PI*progress);

   q1.copy(fromQ).multiply(flip).normalize();
   // Recompute against actual up, not a nominal Euler approximation.
   const up=V(0,1,0).applyQuaternion(q1),ctrY=(RINGS[from.face]+fromSign*(opt.height?.(id)||1.72)*.5)*(1-progress)+(RINGS[to.face]+toSign*(opt.height?.(id)||1.72)*.5)*progress;
   const centreZ=local.z+Math.sin(roll)*(opt.height?.(id)||1.72)*.5;
   local.set(from.lane,ctrY,centreZ).addScaledVector(up,-(opt.height?.(id)||1.72)*.5);
  }
  const qWorld=ship.getWorldQuaternion(new T.Quaternion()).multiply(q1);
  return {id,local:local.toArray(),foot:shipLocal(local),face,kind,amount,gaitTime,yaw,roll,quaternion:qWorld,phase,airborne,swim:false};
 }
 function setVisual(t,manageGate=true){
  group.visible=true;const deploy=ease((t-.45)/1.75)*(1-ease((t-(duration-2.3))/1.75)),gate=ease(t/.45)*(1-ease((t-(duration-.55))/.55));
  // Stow down the OUTSIDE hull instead of upright across the only passenger
  // door. The two opposed gravity faces fold toward the central hull band;
  // grips remain on the native rig and the parked platform remains modeled.
  for(const leaf of leaves)leaf.rotation.x=(1-deploy)*Math.PI/2;
  curtainMat.uniforms.t.value=t;curtainMat.uniforms.gain.value=deploy;curtain.visible=deploy>1e-4;
  if(manageGate){if(shipObj.animation.setPassengerGateProgress)shipObj.animation.setPassengerGateProgress(gate);else shipObj.animation.setPassengerGate(gate>.999);}
 }
 function sample(t,view={}){
  if(!state.active)return null;
  const time=clamp(t,0,duration);state.time=time;ship.updateWorldMatrix(true,false);setVisual(time);
  const rows=[];for(let k=0;k<6;k++)for(const mirror of [false,true])rows.push(pose((mirror?'mirror:':'orig:')+IDS[k],k,mirror,time));
  updateCurtainContacts(rows,time);
  // Stable 3/4 exterior camera; watches both gravity faces simultaneously.
  // Do not switch the entire world's orientation in the middle of the shot.
  let eye,aim,fov,cameraMode='section';
  camera.up.set(0,1,0);
  if(view.focus===true){
   // Follow the SAME original Cheng through the genuine water plane, not
   // a translucent whole-ocean cutaway. True hull/service enclosure remain.
   const r=rows.find(x=>x.id==='orig:cheng'),p=V(...r.local),h=opt.height?.(r.id)||1.62,shipQ=ship.getWorldQuaternion(new T.Quaternion());
   const upLocal=V(0,1,0).applyQuaternion(shipQ.clone().invert().multiply(r.quaternion));
   const ctr=p.clone().addScaledVector(upLocal,h*.61),roll=r.roll;
   // Frontal, tight, from the passenger opening side: fixed black keyway
   // enclosure at x=-4..-1 drops out of frame without hiding or cutting it.
   const e=V(4.20,ctr.y+.60*Math.cos(roll),13.28+.25*Math.abs(Math.cos(roll)));
   eye=shipLocal(e);aim=shipLocal(V(4.20,ctr.y*(1-.14*Math.sin(roll))-.6*.14*Math.sin(roll),ctr.z));
   camera.position.copy(eye);camera.lookAt(aim);camera.quaternion.multiply(new T.Quaternion().setFromAxisAngle(V(0,0,1),roll));fov=42;
   cameraMode='follow';
  }else{
   // Complete route QA uses a stationary director sectional overview, NOT
   // the cinematic focus clip. Preserve both real gravity decks in frame.
   eye=shipLocal(V(4.9,.38,15.2));aim=shipLocal(V(4.65,-.60,8.1));camera.position.copy(eye);camera.lookAt(aim);fov=55;
  }
  const done=time>=duration;
  return {time,rows,count:12,first:false,copied:true,from:'lower',to:'upper',phase:done?'complete':phases.some(p=>time>=p.entry&&time<p.exit)?'cross':'approach',eye,aim,quaternion:camera.quaternion.clone(),up:V(0,1,0).applyQuaternion(camera.quaternion),fov,space:'ship',cameraMode,pairs:phases.map(p=>({role:p.role,start:p.start,entry:p.entry,exit:p.exit,finish:p.finish}))};
 }
 function park(){updateCurtainContacts([]);setVisual(0,false);return true;}
 function configureSubset(selected,faces){if(state.active||!Array.isArray(selected)||new Set(selected).size!==selected.length||selected.some(id=>!IDS.includes(id))||IDS.some(id=>!['upper','lower'].includes(faces?.[id])))return false;setup(subsetSchedule(T,shipObj,selected),faces);state={...state,time:0};park();return true;}
 function start(){if(state.active)return false;state={...state,active:true,time:0};lastNow=null;group.visible=true;return true;}
 function advance(now){const dt=lastNow===null?0:clamp((now-lastNow)/1000,0,.25);lastNow=now;return sample(state.time+dt);}
 function finish(){if(!state.active||state.time<duration)return false;state.active=false;state.completed++;state.side='upper';setVisual(duration);return true;}
 function cancel(){state.active=false;updateCurtainContacts([]);shipObj.animation.setPassengerGate(false);group.visible=false;lastNow=null;}
 function dispose(){cancel();group.removeFromParent();group.traverse(o=>{if(o.isMesh)o.geometry.dispose();});for(const o of Object.values(mats))o.dispose();curtainMat.dispose();}
 function applyActor(cast,rig,q,time,visible){cast.update(rig,{position:q.foot,kind:q.kind,time:q.kind==='walk'?q.gaitTime:time,amount:q.amount??1,force:q.airborne,visible,layer:q.face,yaw:0,motionPosition:V(...q.local),motionFrame:ship.uuid});rig.quaternion.copy(q.quaternion);rig.updateWorldMatrix(true,true);}
 return {ok:true,kind:'ship-swap',start,sample,advance,finish,cancel,dispose,park,configureSubset,applyActor,actor:id=>map.get(id),state:()=>({...state}),get duration(){return duration},group,phases,routes};
}
function duration(T,shipObj){let end=0;const a=shipObj.anchors;
 for(let k=0;k<6;k++){let lengths=[];for(const face of ['lower','upper'])for(const lane of [gateX-.39,gateX+.39]){let last=null,l=0;for(const p of [...a[face==='upper'?'candidatePathUpper':'candidatePathLower'][k],...[ [3.75,2.25],[3.75,5.30],[3.85,5.82],[3.85,6.40],[lane,6.61],[lane,7.93] ].map(([x,z])=>[x,RINGS[face],z])]){const q=new T.Vector3(...p);if(last)l+=last.distanceTo(q);last=q}lengths.push(l)}
 const start=PARALLEL.find(q=>q[0]===IDS[k])[1];end=Math.max(end,start+(Math.max(...lengths)/1.38+.4)*2+4.4+.34);}return end+2.3}
 function subsetSchedule(T,shipObj,selected){const a=shipObj.anchors;
 let start=2.2;const schedule=[];for(const role of selected){const k=IDS.indexOf(role),lengths=[];for(const face of ['lower','upper'])for(const lane of [gateX-.39,gateX+.39]){let last=null,l=0;
   for(const p of [...a[face==='upper'?'candidatePathUpper':'candidatePathLower'][k],...[ [3.75,2.25],[3.75,5.30],[3.85,5.82],[3.85,6.40],[lane,6.61],[lane,7.93] ].map(([x,z])=>[x,RINGS[face],z])]){const q=new T.Vector3(...p);if(last)l+=last.distanceTo(q);last=q;}lengths.push(l);}
  schedule.push([role,start]);start+=(Math.max(...lengths)/1.38+.4)*2+4.4+.75;}
 return schedule;
}
function createSubset(T,shipObj,actors,opt={}){const selected=[...new Set(opt.selected||[])];if(!selected.length||selected.some(id=>!IDS.includes(id)))return{ok:false,reason:'voyage requires real subset roles'};return create(T,shipObj,actors,{...opt,schedule:subsetSchedule(T,shipObj,selected)});}
G.EP07ShipWaterSwap={create,createSubset,IDS,duration};if(typeof module==='object'&&module.exports)module.exports=G.EP07ShipWaterSwap;
})(typeof window!=='undefined'?window:globalThis);
