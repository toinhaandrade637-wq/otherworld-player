/* EP07 mirror sea; Three r160; no CDN. Main calls update(t,camera,mode) before renderer.render. */
(function(){
'use strict';
window.buildWater=function(ctx){
 const T=ctx.THREE||window.THREE,R=ctx.renderer,S=ctx.scene, opts=ctx.waterOptions||{};
 const G=new T.Group(); G.name='EP07_Sea';
 const target=new T.WebGLRenderTarget(256,144,{depthBuffer:true,stencilBuffer:false,minFilter:T.LinearFilter,magFilter:T.LinearFilter,generateMipmaps:false,type:T.UnsignedByteType});
 target.texture.name='EP07_Sea_Reflection'; target.texture.generateMipmaps=false;
 const U={uReflectionWeight:{value:1},uMembranePresence:{value:1},uReflection:{value:target.texture},uTex:{value:new T.Matrix4()},uTime:{value:0},uHasReflection:{value:0},uSection:{value:0},uCross:{value:0},uEyeSide:{value:1},uTexel:{value:new T.Vector2(1/256,1/144)},uHorizon:{value:new T.Color().setRGB(.52,.62,.65)},
 uWater:{value:new T.Color(0x17333e)},uSky:{value:new T.Color(0x8b9da8)},uWake:{value:new T.Vector4(1e5,1e5,1,0)},uWakeInfo:{value:new T.Vector4(0,16,3.4,0)}};
 const M=new T.ShaderMaterial({name:'EP07 Sea Fresnel',uniforms:U,side:T.DoubleSide,transparent:false,depthWrite:true,depthTest:true,toneMapped:true,
 vertexShader:`
 #include <common>
 #include <logdepthbuf_pars_vertex>
 uniform mat4 uTex; varying vec3 vWorld; varying vec4 vReflect;
 void main(){vec4 w=modelMatrix*vec4(position,1.);vWorld=w.xyz;vReflect=uTex*w;gl_Position=projectionMatrix*viewMatrix*w;
 #include <logdepthbuf_vertex>
 }`,
 fragmentShader:`
 #include <common>
 #include <logdepthbuf_pars_fragment>
 uniform sampler2D uReflection;uniform float uTime,uHasReflection,uReflectionWeight,uMembranePresence,uSection,uCross,uEyeSide;uniform vec3 uWater,uSky,uHorizon;uniform vec2 uTexel;uniform vec4 uWake,uWakeInfo;
 varying vec3 vWorld;varying vec4 vReflect;
 void main(){
 #include <logdepthbuf_fragment>
 vec2 p=vWorld.xz;vec3 delta=cameraPosition-vWorld;float dist=length(delta);vec3 V=normalize(delta);
 float fade=1.-smoothstep(32.,165.,dist); float nearSurface=1.-smoothstep(8.,37.,dist);
 vec2 w1=vec2(.73,.68),w2=vec2(-.84,.54),w3=vec2(.16,-.99);
 float a=dot(p,w1)*2.6-uTime*.52,b=dot(p,w2)*4.1+uTime*.71,c=dot(p,w3)*.56-uTime*.20;
 vec2 slope=(w1*(.00052+.00125*nearSurface)*cos(a)+w2*(.00033+.00090*nearSurface)*cos(b)+w3*(.00046+.00030*nearSurface)*cos(c))*fade;
 // Broader long swell and fine capillary streaks, with one directional flow.
 float slow=sin(dot(p,vec2(.34,.21))-uTime*.29+.19*sin(dot(p,vec2(.11,-.17))));
 slope+=vec2(.63,.38)*slow*.00055*nearSurface;

 // Fine residual waves vary in patches (world locked, no screen-space noise).
 float waveZone=.60+.40*sin(dot(p,vec2(.053,.071))+.27*sin(dot(p,vec2(-.027,.043))));
 float micro=cos(dot(p,vec2(7.2,-6.1))+uTime*.95)*(.00009+.00019*nearSurface);
 slope=(slope*waveZone+vec2(.61,-.49)*micro)*fade;
 vec2 d=p-uWake.xy;float along=dot(d,uWake.zw),across=abs(dot(d,vec2(-uWake.w,uWake.zw)));
 float astern=-along-uWakeInfo.y;
 float spread=uWakeInfo.z+max(0.,astern)*.24;
 float wx=(across-spread)/(.38+max(0.,astern)*.014);float wake=exp(-wx*wx) * smoothstep(0.,1.1,astern)*(1.-smoothstep(32.,75.,astern))*uWakeInfo.x;
 wake*=.6+.4*sin(astern*3.0-uTime*4.0);
 slope+=vec2(.0018,-.0013)*wake;
 vec3 N=normalize(vec3(-slope.x,uEyeSide,-slope.y));
 float cosVN=clamp(dot(V,N),0.,1.);
 float fresnel=.02037+.97963*pow(1.-cosVN,5.);
 vec3 fallback=mix(uHorizon*vec3(.61,.72,.76),uHorizon,clamp(1.-abs(V.y),0.,1.));
 vec2 uv=vReflect.xy/max(abs(vReflect.w),.00001);
 uv+=slope*clamp(.18/max(abs(V.y),.15),.10,.78)*fade;
 float edge=min(min(uv.x,1.-uv.x),min(uv.y,1.-uv.y));float valid=smoothstep(0.,.018,edge)*step(0.,vReflect.w);
 vec2 ss=clamp(uv,vec2(.002),vec2(.998));float tap=mix(.22,1.00,smoothstep(24.,150.,dist));vec2 dx=uTexel*vec2(tap,0.),dy=uTexel*vec2(0.,tap);vec3 re=texture2D(uReflection,ss).rgb*.60+(texture2D(uReflection,ss+dx).rgb+texture2D(uReflection,ss-dx).rgb+texture2D(uReflection,ss+dy).rgb+texture2D(uReflection,ss-dy).rgb)*.10;
 vec3 reflection=mix(fallback,re,valid*uHasReflection*uReflectionWeight);
 vec3 base=mix(uWater*vec3(.72,.88,1.03),uWater,clamp(.47+.08*sin(c)*waveZone,0.,1.));
 vec3 col=mix(base,reflection,fresnel);
 // Barely visible moving ripple albedo over the water body, not a noise overlay.
 col+=vec3(.016,.021,.024)*(cos(a)*.36+cos(b)*.24+slow*.20)*nearSurface*(1.-fresnel)*waveZone;

 col+=vec3(.075,.11,.12)*wake;
 float fog=smoothstep(420.,1700.,dist);float horizon=(1.-smoothstep(.0015,.014,abs(V.y)))*smoothstep(160.,800.,dist);col=mix(col,uHorizon,max(fog,horizon));
 float alpha=mix(1.,.14+.13*fresnel,uSection);
 alpha*=mix(1.,.08+.22*fresnel,uCross)*uMembranePresence;
 gl_FragColor=vec4(col,alpha);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`});
 const sea=new T.Mesh(new T.PlaneGeometry(opts.size||9000,opts.size||9000,1,1),M);sea.name='Y0 sea';sea.rotation.x=-Math.PI/2;sea.renderOrder=3;G.add(sea);
 const mirrorP=new T.PerspectiveCamera(),mirrorO=new T.OrthographicCamera(),plane=new T.Plane(),n=new T.Vector3(),p=new T.Vector3(),p2=new T.Vector3(),up=new T.Vector3(),dir=new T.Vector3(),lastP=new T.Vector3(Infinity,Infinity,Infinity),lastQ=new T.Quaternion(),bias=new T.Matrix4().set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1);
 const clip=new T.Vector4(),q=new T.Vector4(),size=new T.Vector2(),vp=new T.Vector4(),sc=new T.Vector4(),invP=new T.Matrix4(),projSig=new Array(16).fill(Infinity);
 let nearRT=false;let mode='normal',lastRender=-Infinity,lastSide=0,dirty=true,inPass=false,enabled=opts.reflection!==false,lastCost=0,passes=0,errors=0,alive=true;
 function normMode(v){v=String(v||'normal').toLowerCase();return /section|cutaway|crosssection|剖面|双面/.test(v)?'section':/transit|crosswater|underwater|穿水/.test(v)?'transit':/lower|invert|down|^b$|倒面|倒置/.test(v)?'lower':'upper';}
 function smooth(a,b,v){let x=T.MathUtils.clamp((v-a)/(b-a),0,1);return x*x*(3-2*x);}
 function setMode(v){let next=normMode(v);if(next!==mode){mode=next;dirty=true;}}
 function updateTarget(){if(!R?.getDrawingBufferSize)return;R.getDrawingBufferSize(size);const dw=Math.max(1,size.x),dh=Math.max(1,size.y),cssW=R.domElement?.clientWidth||dw,cssH=R.domElement?.clientHeight||dh;
 // CSS-relative near-water floor avoids a second severe resolution drop when
 // the main renderer's adaptive pixel ratio already reduced the drawing buffer.
 // Hysteresis stops repeated texture allocations near the view-mode threshold.
 const y=Math.abs(p.y);if(y<7)nearRT=true;else if(y>11)nearRT=false;
 const nearFloor=nearRT?(opts.nearReflectionFloor??.86):0;
 const req=Math.max((opts.reflectionScale||1.0)*dw,cssW*nearFloor),maxW=opts.maxReflection||1280;
 let w=Math.max(192,Math.round(Math.min(req,maxW))),h=Math.max(108,Math.round(w*dh/dw));if(w!==target.width||h!==target.height){target.setSize(w,h);U.uTexel.value.set(1/w,1/h);dirty=true;}}
 function reflect(camera,side){
  camera.updateMatrixWorld(true);p.setFromMatrixPosition(camera.matrixWorld);n.set(0,side,0);
  let vc=camera.isOrthographicCamera?mirrorO:mirrorP;
  vc.position.copy(p).reflect(n);
  camera.getWorldDirection(dir);dir.add(p).reflect(n);
  up.set(0,1,0).transformDirection(camera.matrixWorld).reflect(n);vc.up.copy(up);
  vc.lookAt(dir);vc.near=camera.near;vc.far=camera.far;vc.layers.mask=camera.layers.mask;
  vc.updateMatrixWorld(true);vc.projectionMatrix.copy(camera.projectionMatrix);
  U.uTex.value.copy(bias).multiply(vc.projectionMatrix).multiply(vc.matrixWorldInverse);
  // Clip the opposite real half-space in the reflected view. General oblique projection (perspective + orthographic).
  plane.setFromNormalAndCoplanarPoint(n,p2.set(0,0,0)).applyMatrix4(vc.matrixWorldInverse);
  clip.set(plane.normal.x,plane.normal.y,plane.normal.z,plane.constant);
  invP.copy(vc.projectionMatrix).invert();q.set(Math.sign(clip.x)||1,Math.sign(clip.y)||1,1,1).applyMatrix4(invP);
  let denom=clip.dot(q);if(!Number.isFinite(denom)||Math.abs(denom)<1e-7)return false;
  clip.multiplyScalar(2/denom);const e=vc.projectionMatrix.elements;
  e[2]=clip.x-e[3];e[6]=clip.y-e[7];e[10]=clip.z-e[11];e[14]=clip.w-e[15];vc.projectionMatrixInverse.copy(vc.projectionMatrix).invert();
  const sky=ctx.sky||opts.skyObject, oldSky=sky?.position?.clone(),oldTarget=R.getRenderTarget(),oldVis=G.visible,oldXr=R.xr?.enabled,oldShadow=R.shadowMap?.autoUpdate,oldScissor=R.getScissorTest?.();R.getViewport?.(vp);R.getScissor?.(sc);
  inPass=true;G.visible=false;if(sky&&oldSky)sky.position.copy(vc.position);
  try{if(R.xr)R.xr.enabled=false;if(R.shadowMap)R.shadowMap.autoUpdate=false;R.setRenderTarget(target);R.setScissorTest?.(false);R.state?.buffers?.depth?.setMask(true);if(R.autoClear===false)R.clear();R.render(S,vc);passes++;return true;}
  finally{R.setRenderTarget(oldTarget);if(R.xr)R.xr.enabled=oldXr;if(R.shadowMap)R.shadowMap.autoUpdate=oldShadow;if(R.getViewport)R.setViewport(vp);if(R.getScissor)R.setScissor(sc);if(oldScissor!==undefined)R.setScissorTest(oldScissor);G.visible=oldVis;if(sky&&oldSky)sky.position.copy(oldSky);inPass=false;}
 }
 function update(t,camera,v){
  if(!alive||!camera||inPass)return;
  if(v!==undefined)setMode(v);
  U.uTime.value=Number.isFinite(t)?t:0;
  camera.updateMatrixWorld(true);p.setFromMatrixPosition(camera.matrixWorld);
  let side=p.y>=0?1:-1;U.uEyeSide.value=side;U.uSection.value=mode==='section'?1:0;
  U.uCross.value=mode==='transit'?1-smooth(.10,1.35,Math.abs(p.y)):0;
  // Blend through the undefined near-coplanar reflection zone. Both worlds stay real.
  U.uReflectionWeight.value=mode==='transit'?smooth(.13,.85,Math.abs(p.y)):1;
  // An infinitely thin plane seen exactly edge-on is numerically ill-conditioned.
  // Fade membrane out over a measured near-field band. The same real geometry
  // becomes visible behind it, rather than swapping geometry/scene/camera.
  U.uMembranePresence.value=mode==='transit'?smooth(.42,1.06,Math.abs(p.y)):1;
  sea.visible=U.uMembranePresence.value>.001;
  const translucent=mode==='section'||U.uCross.value>.005;if(M.transparent!==translucent){M.transparent=translucent;M.depthWrite=!translucent;M.needsUpdate=true;}
  if(!enabled||mode==='section'||!sea.visible||Math.abs(p.y)<.12||!R?.render||!S){U.uHasReflection.value=0;dirty=true;return;}
  updateTarget();
  camera.getWorldQuaternion?.(lastTmpQ);const posDelta=lastP.distanceTo(p),angle=lastQ.angleTo(lastTmpQ),changedProj=camera.projectionMatrix.elements.some((x,i)=>Math.abs(x-projSig[i])>1e-6);
  let now=(typeof performance!=='undefined'?performance.now():Date.now()),budget=lastCost>50?140:lastCost>25?85:42;
  const needs=dirty||side!==lastSide||changedProj||posDelta>.12||angle>.005||(ctx.reflectionMotion?now-lastRender>Math.max(budget,150):now-lastRender>2400);
  if(!needs||(!dirty&&side===lastSide&&!changedProj&&posDelta<.55&&angle<.021&&now-lastRender<budget))return;
  try{let start=(typeof performance!=='undefined'?performance.now():Date.now());if(reflect(camera,side)){U.uHasReflection.value=1;lastRender=now;lastSide=side;lastP.copy(p);lastQ.copy(lastTmpQ);for(let i=0;i<16;i++)projSig[i]=camera.projectionMatrix.elements[i];dirty=false;}else{U.uHasReflection.value=0;dirty=true;}lastCost=(typeof performance!=='undefined'?performance.now():Date.now())-start;}
  catch(err){U.uHasReflection.value=0;errors++;enabled=false;console.warn('EP07 reflection disabled after render failure',err);}
 }
 const lastTmpQ=new T.Quaternion();
 function setWake(position,heading,speed,length=32,beam=6.8){
  let hx,hz;if(typeof heading==='number'){hx=Math.cos(heading);hz=Math.sin(heading);}else{hx=heading?.x||0;hz=heading?.z||0;}
  let norm=Math.hypot(hx,hz)||1;U.uWake.value.set(position?.x||0,position?.z||0,hx/norm,hz/norm);U.uWakeInfo.value.set(T.MathUtils.clamp((speed||0)/2.5,0,1),length*.5,beam*.5,0);
 }
 function setReflection(v){enabled=!!v;dirty=true;if(!enabled)U.uHasReflection.value=0;}
 function dispose(){alive=false;sea.geometry.dispose();M.dispose();target.dispose();}
 return {group:G,update,setMode,setWake,setReflection,dispose,sea,target,stats:()=>({mode,passes,lastCost,errors,reflectionEnabled:enabled,side:lastSide,reflectionAge:Math.max(0,(typeof performance!=='undefined'?performance.now():Date.now())-lastRender),target:[target.width,target.height]})};
};
// A single physical crossing in the ship's rigid LOCAL frame.
// origin: waterline at ship centre. +X bow, +Z shore, +Y upper world.
// Keep hull and both worlds in their own geometry; only camera crosses.
// Default V2 dimensions are 44 x 13.2 m, shore quay starts +Z=20 m.
// At all t, camera remains sternward of central bridges; verify against
// the actual scene collision hulls, not just these envelope assumptions.
window.waterCamPath=function(shipTransform,t,reverse=false){
 const T=window.THREE,s=shipTransform||{};
 const L=Number(s.length||s.L)||44,beam=Number(s.beam||s.B)||13.2,shore=Number(s.shoreZ)||20;
 const lo=beam*.5+1.2,hi=shore-1.2;
 if(!(hi>lo+1.5))throw Error('EP07 camera passage insufficient: measured shore/hull clearance');
 const u=T.MathUtils.clamp((reverse?12-t:t)/12,0,1);
 const ease=x=>x*x*x*(10-15*x+6*x*x),rng=(a,b,x)=>T.MathUtils.clamp((x-a)/(b-a),0,1);
 const e=ease(u),mid=lo+(hi-lo)*.51;
 // 0-5.6s approach from above, 5.6s cross, 0.7s upside-down hold then roll.
 const pos=new T.Vector3(-L*.568+L*.3295*e,4.4-9.9*e,mid+(hi-mid)*.35*e);
 const aimZ=Number.isFinite(s.aimZ)?s.aimZ:beam*.5+.40;
 const aim=new T.Vector3(1.0*e,.10-3.60*e,aimZ);
 let mx;
 if(s.isObject3D){s.updateWorldMatrix(true,false);mx=s.matrixWorld;}
 else if(s.isMatrix4){mx=s;}
 else if(s.matrixWorld?.isMatrix4){mx=s.matrixWorld;}
 else {let q=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),Number(s.yaw)||0);mx=new T.Matrix4().compose(new T.Vector3().copy(s.position||{x:0,y:0,z:0}),q,new T.Vector3(1,1,1));}
 const localPos=pos.clone(),localTarget=aim.clone();
 pos.applyMatrix4(mx);aim.applyMatrix4(mx);
 const vCam=new T.PerspectiveCamera();vCam.position.copy(pos);vCam.up.set(0,1,0);vCam.lookAt(aim);
 const roll=Math.PI*ease(rng(6.35/12,10.85/12,u));
 vCam.quaternion.multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0,0,1),roll));
 const cameraUp=new T.Vector3(0,1,0).applyQuaternion(vCam.quaternion);
 return {position:pos,target:aim,quaternion:vCam.quaternion.clone(),up:cameraUp,roll,progress:u,mode:'transit',fov:52,localPos,localTarget,
   side:localPos.y>=0?'upper':'lower',clearance:{toHull:localPos.z-beam*.5,toShore:shore-localPos.z,toBridgeCenter:Math.abs(localPos.x)}};
};
})();
