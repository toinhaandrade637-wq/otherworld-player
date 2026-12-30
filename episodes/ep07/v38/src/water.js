/* EP07 mirror sea; Three r160; no CDN. Main calls update(t,camera,mode) before renderer.render. */
(function(){
'use strict';
window.buildWater=function(ctx){
 const T=ctx.THREE||window.THREE,R=ctx.renderer,S=ctx.scene, opts=ctx.waterOptions||{};
 const G=new T.Group(); G.name='EP07_Sea';
 const target=new T.WebGLRenderTarget(256,144,{depthBuffer:true,stencilBuffer:false,minFilter:T.LinearFilter,magFilter:T.LinearFilter,generateMipmaps:false,type:T.UnsignedByteType});
 target.texture.name='EP07_Sea_Reflection'; target.texture.generateMipmaps=false;
 const scalarData=(n=1)=>{let a=new Uint8Array(n*4);for(let i=0;i<n;i++)a[i*4+3]=255;let q=new T.DataTexture(a,n,1,T.RGBAFormat,T.UnsignedByteType);q.colorSpace=T.NoColorSpace;q.minFilter=q.magFilter=T.LinearFilter;q.generateMipmaps=false;q.needsUpdate=true;return q;};
 const blank=scalarData(),hullProfile=scalarData(192);
 // Baked angular radiance of the same procedural cloudy sky used by the
 // scene backdrop. In software mode there is no offscreen scene reflection;
 // reflect this real environment (not a flat colour or invented buildings).
 // One mipmapped lookup replaces a per-pixel fBm loop, with exact Y=0 kept.
 const skyProbe=(function(){
   const w=256,h=128,d=new Uint8Array(w*h*4),fract=x=>x-Math.floor(x),mix=(a,b,t)=>a+(b-a)*t;
   const hash=(x,y)=>fract(Math.sin(x*127.1+y*311.7)*43758.5453);
   const noise=(x,y)=>{let i=Math.floor(x),j=Math.floor(y),a=fract(x),b=fract(y);a=a*a*(3-2*a);b=b*b*(3-2*b);return mix(mix(hash(i,j),hash(i+1,j),a),mix(hash(i,j+1),hash(i+1,j+1),a),b);};
   for(let y=0;y<h;y++){const theta=((y+.5)/h-.5)*Math.PI,yy=Math.abs(Math.sin(theta)),xz=Math.cos(theta)/(0.2+yy)*3;
     for(let x=0;x<w;x++){let phi=(x/(w-1)-.5)*Math.PI*2,px=Math.cos(phi)*xz,pz=Math.sin(phi)*xz,a=.5,c=0;
       for(let i=0;i<5;i++){c+=a*noise(px,pz);px=px*2.08+3.17;pz=pz*2.08+3.17;a*=.52}
       let k=Math.max(0,Math.min(1,(c-.28)/(.72-.28)));k=k*k*(3-2*k);let v=Math.pow(yy,.48),l=[.39,.48,.54],dark=[.115,.225,.335],bright=[.62,.69,.72],t=(y*w+x)*4;
       for(let z=0;z<3;z++)d[t+z]=Math.round(255*mix(l[z],mix(dark[z],bright[z],k),v));d[t+3]=255;
     }
   }
   const t=new T.DataTexture(d,w,h,T.RGBAFormat,T.UnsignedByteType);t.name='EP07 cloudy angular sky probe';t.colorSpace=T.NoColorSpace;t.wrapS=T.RepeatWrapping;t.wrapT=T.ClampToEdgeWrapping;t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.needsUpdate=true;return t;
 })();
 const shoreCache=new Map();let shoreBuilds=0,hullSampleCount=0,shoreSegments=0,shorePosts=0,hullRoot=null;
 const getSoftGL=()=>{try{let gl=R?.getContext?.(),ext=gl?.getExtension('WEBGL_debug_renderer_info'),name=ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):gl?.getParameter(gl.RENDERER);return /swiftshader|llvmpipe|software/i.test(String(name||''));}catch{return false;}};
 const softGL=getSoftGL();
 const U={uSun49:{value:new T.Vector3(-.80,.50,-.34)},uLight49:{value:new T.Color(.98,.78,.51)},uSkyProbe:{value:skyProbe},uHullProfile:{value:hullProfile},uHullBounds:{value:new T.Vector3(-22,22,6.6)},uHullValid:{value:0},uShoreMap:{value:blank},uShoreFrame:{value:new T.Vector4(0,0,1,0)},uContactGain:{value:1},uReflectionWeight:{value:1},uMembranePresence:{value:1},uReflection:{value:target.texture},uTex:{value:new T.Matrix4()},uTime:{value:0},uHasReflection:{value:0},uSection:{value:0},uCross:{value:0},uEyeSide:{value:1},uTexel:{value:new T.Vector2(1/256,1/144)},uHorizon:{value:new T.Color().setRGB(.52,.62,.65)},
 uWater:{value:new T.Color(0x17333e)},uSky:{value:new T.Color(0x8b9da8)},uWake:{value:new T.Vector4(1e5,1e5,1,0)},uWakeInfo:{value:new T.Vector4(0,16,3.4,0)}};
 const M=new T.ShaderMaterial({name:'EP07 Sea Fresnel',uniforms:U,side:T.DoubleSide,transparent:false,depthWrite:true,depthTest:true,toneMapped:true,extensions:{derivatives:true},
 vertexShader:`
 #include <common>
 #include <logdepthbuf_pars_vertex>
 uniform mat4 uTex; varying vec3 vWorld; varying vec4 vReflect;
 void main(){vec4 w=modelMatrix*vec4(position,1.);vWorld=w.xyz;vReflect=uTex*w;gl_Position=projectionMatrix*viewMatrix*w;
 #include <logdepthbuf_vertex>
 }`,
 fragmentShader:`
 uniform vec3 uSun49,uLight49;
 #include <common>
 #include <logdepthbuf_pars_fragment>
 uniform sampler2D uReflection,uHullProfile,uShoreMap,uSkyProbe;uniform vec3 uHullBounds;uniform vec4 uShoreFrame;uniform float uHullValid,uContactGain;uniform float uTime,uHasReflection,uReflectionWeight,uMembranePresence,uSection,uCross,uEyeSide;uniform vec3 uWater,uSky,uHorizon;uniform vec2 uTexel;uniform vec4 uWake,uWakeInfo;
 varying vec3 vWorld;varying vec4 vReflect;
 // Screen footprint filters each spectral wave analytically; high frequency
 // normals must not alias into apparent broad checkerboards in distant water.
 float cell49(vec2 x){vec3 a=fract(x.xyx*.1031);a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
 float surface49(vec2 p){
  vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(cell49(i),cell49(i+vec2(1,0)),f.x),mix(cell49(i+vec2(0,1)),cell49(i+vec2(1)),f.x),f.y);
 }
 float waveWeight(float phase){return 1.-smoothstep(.70,2.60,fwidth(phase));}
 float unresolvedSlope(float amplitude,float weight){return .5*amplitude*amplitude*(1.-weight*weight);}
 float sampledSin(float phase){float footprint=fwidth(phase);return sin(phase)*(1.-smoothstep(.70,2.60,footprint));}
 void main(){
 #include <logdepthbuf_fragment>
 vec2 p=vWorld.xz;vec3 delta=cameraPosition-vWorld;float dist=length(delta);vec3 V=normalize(delta);
 float fade=1.-smoothstep(45.,210.,dist),nearSurface=1.-smoothstep(7.,65.,dist);
 float shoreNear=1.-smoothstep(30.,150.,dist);
 // Sheltered mirror harbour: short directional wind ripples (0.34-2.6m),
 // low amplitude, differing wavelengths and continuous dispersion. Unlike
 // perpendicular sinusoidal stripes, the local directional spread is narrow.
 // The membrane itself stays exactly Y=0: no geometry displacement.
 vec2 w1=vec2(.79,.6131),w2=vec2(.553,.8332),w3=vec2(.946,.3242),w4=vec2(.690,.7238);
 float phaseWarp=.70*sin(dot(p,vec2(.297,.172))-uTime*.16)+.36*cos(dot(p,vec2(.096,-.104))+uTime*.103);
 float a=dot(p,w1)*2.42-uTime*.90+phaseWarp;
 float b=dot(p,w2)*5.40-uTime*1.37+.60*phaseWarp;
 float c=dot(p,w3)*9.50-uTime*2.05-.85*phaseWarp;
 float e=dot(p,w4)*18.3-uTime*2.80+.41*phaseWarp;
 // Patches of differing exposure are broad and low contrast, not a tile.
 float windZone=.76+.13*sin(dot(p,vec2(.041,.029))+.49*cos(dot(p,vec2(.021,-.046))));
 float filterA=waveWeight(a),filterB=waveWeight(b),filterC=waveWeight(c),filterE=waveWeight(e);
 float waveA=cos(a)*filterA,waveB=cos(b)*filterB,waveC=cos(c)*filterC,waveE=cos(e)*filterE;
 float shortGain=windZone*fade*(.20+.80*nearSurface);
 // A bounded extra wind field is strongest beside the camera and softly
 // disables during the physically important membrane cross-section.
 float v16WaterGain=(1.-uSection)*(1.-uCross)*uMembranePresence*windZone*fade*(.32+.68*nearSurface);
 vec2 slope=(w1*.00145*waveA+w2*.00180*waveB+w3*.00115*waveC+w4*.00048*waveE)*shortGain;
 // The resolved spectral slope above remains exactly the old one; keep the
 // variance of its discarded subpixel part rather than losing it to a mirror.
 float lostVar=shortGain*shortGain*(unresolvedSlope(.00145,filterA)+unresolvedSlope(.00180,filterB)+unresolvedSlope(.00115,filterC)+unresolvedSlope(.00048,filterE));
 // Shared resolved/amplitude budget and unresolved covariance: no hard
 // phase switch, no extra reflection samples, no true Y displacement.
 slope+=v16WaterGain*(w1*.00165*waveA+w2*.00215*waveB+w3*.00110*waveC);
 lostVar+=v16WaterGain*v16WaterGain*(unresolvedSlope(.00165,filterA)+unresolvedSlope(.00215,filterB)+unresolvedSlope(.00110,filterC));
 // The added waves use the same phases, so include the cross covariance
 // when both the original and additional components are unresolved.
 lostVar+=shortGain*v16WaterGain*(.00145*.00165*(1.-filterA*filterA)+.00180*.00215*(1.-filterB*filterB)+.00115*.00110*(1.-filterC*filterC));
 // Long, very low slope open-water swell remains beyond the short-ripple fade.
 // It only perturbs the reflection normals by milliradians; the traversable
 // membrane and two actual gravity-side reflection sources remain unchanged.
 float farSwell=smoothstep(35.,115.,dist)*(1.-smoothstep(350.,900.,dist));
 vec2 w5=vec2(.835,.550),w6=vec2(.636,.772);
 float phase5=dot(p,w5)*.26-uTime*.45+phaseWarp*.22,phase6=dot(p,w6)*.41-uTime*.62-phaseWarp*.18;
 float filter5=waveWeight(phase5),filter6=waveWeight(phase6);
 slope+=farSwell*(w5*.00255*cos(phase5)*filter5+w6*.00115*cos(phase6)*filter6);
 lostVar+=farSwell*farSwell*(unresolvedSlope(.00255,filter5)+unresolvedSlope(.00115,filter6));
 // Subtle, resolved wind texture at real metre scales in the foreground.
 // It changes surface normals only: no collision plane or mirror identity
 // moves. The unresolved normal variance follows the same slope gain.
 float rippleGain=1.+2.05*nearSurface*fade*(1.-uSection)*(1.-uCross);
 // Cross-swell and capillary peaks at two physical wavelengths.
 float shelter=(1.-uSection)*(1.-uCross)*(1.-smoothstep(125.,450.,dist));
 vec2 current=p+vec2(-.28,.12)*uTime;
 float chop49=surface49(current*.42+vec2(9.3,17.4)), gust49=surface49(current*.109);
 float grain49=surface49(current*vec2(1.21,2.64)+vec2(.2,-.35)*uTime);
 float ea=dot(p,vec2(1.62,-.73))-.83*uTime+3.8*chop49+1.6*phaseWarp;
 float eb=dot(p,vec2(4.1,2.6))-1.65*uTime+sin(ea)*.67+6.3*grain49;
 float ec=dot(p,vec2(.52,3.14))-.97*uTime+3.5*chop49-4.5*grain49;
 slope+=shelter*(.46+.69*gust49)*(vec2(.0078,-.005)*cos(ea)*waveWeight(ea)+vec2(.007,.006)*cos(eb)*waveWeight(eb)+vec2(.003,.009)*cos(ec)*waveWeight(ec)+vec2(.013,-.022)*(grain49-.5));
 slope*=rippleGain;lostVar*=rippleGain*rippleGain;
 vec2 d=p-uWake.xy;float along=dot(d,uWake.zw),side=dot(d,vec2(-uWake.w,uWake.z)),across=abs(side);
 float hCoord=(along-uHullBounds.x)/max(.01,uHullBounds.y-uHullBounds.x);
 float hWidth=texture2D(uHullProfile,vec2(clamp(hCoord,0.,1.),.5)).r*uHullBounds.z;
 float overLong=max(max(uHullBounds.x-along,along-uHullBounds.y),0.);
 float outward=max(across-hWidth,0.);
 float hd=length(vec2(overLong,outward));
 float hullOutside=step(hWidth,across)+step(.0001,overLong);
 float contactEnable=uContactGain*(1.-uCross)*(1.-uSection)*shoreNear;
 float hullBand=uHullValid*min(1.,hullOutside)*exp(-hd*2.45)*contactEnable;
 float hullRip=uHullValid*min(1.,hullOutside)*exp(-hd*2.60)*contactEnable;
 vec2 shoreUV=(p-uShoreFrame.xy)/uShoreFrame.z;
 float mapValid=step(0.,shoreUV.x)*step(0.,shoreUV.y)*step(shoreUV.x,1.)*step(shoreUV.y,1.)*uShoreFrame.w;
 float shoreBand=texture2D(uShoreMap,clamp(shoreUV,vec2(.001),vec2(.999))).r*mapValid*contactEnable;
 float rPhase=hd*21.-uTime*3.2+along*.40+1.40*sin(along*.52-uTime*.38)+.50*cos(along*2.47+uTime*.66);
 float rZone=.47+.35*sin(along*.78+uTime*.16)+.16*cos(along*1.57-uTime*.29);
 float ripple=sampledSin(rPhase)*rZone;
 vec2 sideN=vec2(-uWake.w,uWake.z)*sign(side);
 slope+=sideN*ripple*(.0034+.00135*(1.-uSection)*(1.-uCross))*hullRip;
 // Local reflected wind breaks and run-up along real contact only. The
 // existing contact field has graded metre widths: suppress the exact dry seam
 // and concentrate broken short glints just outside it. No new texture reads.
 float littoral=smoothstep(.035,.24,shoreBand)*(1.-smoothstep(.38,.80,shoreBand));
 float chop=smoothstep(.18,.72,.52+.30*waveB+.18*waveC);
 slope*=1.+shoreBand*.23+littoral*(.64+.16*(1.-uSection)*(1.-uCross))*chop;
 float astern=-along-uWakeInfo.y;
 float spread=uWakeInfo.z+max(0.,astern)*.255;
 float wx=(across-spread)/(.38+max(0.,astern)*.018);
 float wake=exp(-wx*wx)*smoothstep(0.,1.1,astern)*(1.-smoothstep(32.,75.,astern))*uWakeInfo.x;
 wake*=.58+.42*sin(astern*3.0-uTime*4.0);
 slope+=vec2(.0037,-.0029)*wake;
 // Only moving hull produces a discontinuous thin froth trace at its actual seam.
 float froth=hullBand*uWakeInfo.x*exp(-hd*12.)*smoothstep(.38,.84,.50+.26*sin(along*3.7-uTime*4.7)+.22*cos(along*8.4+uTime*.87));
 vec3 N=normalize(vec3(-slope.x,uEyeSide,-slope.y));
 float cosVN=clamp(dot(V,N),0.,1.);
 float fresnel=.02037+.97963*pow(1.-cosVN,5.);
 // Low-power analytic environment only when the true scene reflection
 // is unavailable: integrate the same gradient through the *reflected*
 // normal, not the camera pitch. This preserves water ripples without
 // inventing upside-down objects or moving the exact Y=0 membrane.
 vec3 reflectedDirection=reflect(-V,N);
 float elev=clamp(reflectedDirection.y*uEyeSide,0.,1.);
 vec3 skyDir=normalize(vec3(-.44,.75*uEyeSide,-.49));
 float skyPatch=pow(max(0.,dot(reflectedDirection,skyDir)),8.);
 vec2 probeUV=vec2(atan(reflectedDirection.z,reflectedDirection.x)/6.28318530718+.5,asin(clamp(reflectedDirection.y,-1.,1.))/3.14159265359+.5);
 vec3 cloudRadiance=texture2D(uSkyProbe,probeUV).rgb;
 vec3 fallback=mix(mix(uHorizon*vec3(1.07,1.02,.97),uSky*vec3(.73,.90,1.12),smoothstep(.0,1.,elev)),cloudRadiance,.84);
 fallback+=vec3(.105,.124,.132)*skyPatch;
 // Roughness limits sharp distant patches instead of flashing them.
 float skyRough=smoothstep(.0000008,.000014,lostVar);
 fallback=mix(fallback,mix(uHorizon,uSky,.35),skyRough*.24);
 vec2 uv=vReflect.xy/max(abs(vReflect.w),.00001);
 float slopeUV=clamp(.067/max(abs(V.y),.20),.047,.30);
 uv+=slope*slopeUV;
 float edge=min(min(uv.x,1.-uv.x),min(uv.y,1.-uv.y));float valid=smoothstep(0.,.125,edge)*step(0.,vReflect.w);
 // A small bounded, vertically elongated reconstruction footprint emulates
 // the predominantly horizontal ripple streaks. It suppresses quantized RT
 // edges without blurring the recognizable reflected silhouette.
 vec2 ss=clamp(uv,vec2(.002),vec2(.998));
 float rec=mix(.78,1.58,smoothstep(20.,210.,dist));
 // Existing seven reflection taps, same total energy, same Y0 and UV center.
 // Convert unresolved normal variance into a bounded extra footprint in
 // actual reflection texture pixels. Approx. two sigma of the lost slope,
 // limited to 1.30 pixels; no new samples and no unbounded horizon smear.
 float sigmaPx=sqrt(max(0.,lostVar))*slopeUV/max(.0001,min(uTexel.x,uTexel.y));
 float extraFoot=min(1.30,2.*sigmaPx)*(1.-uSection)*(1.-uCross)*uHasReflection;
 rec=sqrt(rec*rec+extraFoot*extraFoot);
 vec2 dx=uTexel*vec2(rec*.70,0.),dy=uTexel*vec2(0.,rec*.96);
 vec3 re=fallback;
 if(uHasReflection>.5){
 re=texture2D(uReflection,ss).rgb*.44;
 re+=(texture2D(uReflection,ss+dx).rgb+texture2D(uReflection,ss-dx).rgb)*.10;
 re+=(texture2D(uReflection,ss+dy).rgb+texture2D(uReflection,ss-dy).rgb)*.14;
 re+=(texture2D(uReflection,ss+dy*2.).rgb+texture2D(uReflection,ss-dy*2.).rgb)*.04;
 }
 vec3 reflection=mix(fallback,re,valid*uHasReflection*uReflectionWeight);
 // Water absorbs the downward-looking portion of the sky; grazing silhouettes
 // still mirror. Contact darkening is local to actual physical shore/hull.
 vec3 base=mix(uWater*vec3(.77,.91,.99),uWater*vec3(1.08,1.09,1.07),clamp(.50+.012*windZone,0.,1.));
 vec3 waterReflection=reflection*mix(vec3(.82,.90,.94),vec3(1.),smoothstep(40.,220.,dist));
 float reflectionRatio=fresnel*(1.-nearSurface*.10-littoral*.035*chop);
 vec3 col=mix(base,waterReflection,reflectionRatio);
 // Observed contrast comes primarily from the sampled reflected sky and
 // objects. Do not paint global sine-wave light/dark bands over the water.
 // Only narrow, actual intersecting shore geometry gets a damp contact seam.
 float damp=smoothstep(.23,.88,shoreBand);
 col*=1.-min(.30,hullBand*.30+damp*.19);
 col+=vec3(.006,.013,.014)*hullRip*(.42+.42*ripple);
 col+=vec3(.005,.010,.012)*shoreBand*(1.-damp)*windZone;
 // Broken thin low-energy run-up, shared real shoreline field. It cannot
 // appear away from physical Y0 intersections or during section/transit.
 float shoreFroth=littoral*chop*chop*(.55+.45*waveA);
 col+=vec3(.025,.040,.040)*shoreFroth;
 col+=vec3(.16,.22,.24)*froth+vec3(.063,.095,.104)*wake;
 // Reflect the actual key. Widen the unresolved glint, without
 // moving the crossing plane or leaking the opposite gravity side.
 float gloss=max(0.,dot(reflectedDirection,normalize(uSun49)));
 float haze=smoothstep(12.,230.,dist);
 float gleam=pow(gloss,mix(1050.,120.,haze))*(1.65-haze)+.085*pow(gloss,12.);
 col+=uLight49*gleam*(1.-uSection)*(1.-uCross)*(.14+.86*fresnel);
 col+=vec3(.007,.034,.032)*shelter*(.28+.26*chop49+.41*grain49)*(.26+.74*shoreBand);
 float fog=smoothstep(210.,1270.,dist);float horizon=(1.-smoothstep(.0015,.014,abs(V.y)))*smoothstep(160.,800.,dist);col=mix(col,uHorizon,max(fog,horizon));
 float alpha=mix(1.,.14+.13*fresnel,uSection);
 alpha*=mix(1.,.08+.22*fresnel,uCross)*uMembranePresence;
 gl_FragColor=vec4(col,alpha);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`});
 const sea=new T.Mesh(new T.PlaneGeometry(opts.size||9000,opts.size||9000,1,1),M);sea.name='Y0 sea';sea.rotation.x=-Math.PI/2;sea.renderOrder=3;G.add(sea);
 const mirrorP=new T.PerspectiveCamera(),mirrorO=new T.OrthographicCamera(),plane=new T.Plane(),n=new T.Vector3(),p=new T.Vector3(),p2=new T.Vector3(),up=new T.Vector3(),dir=new T.Vector3(),lastP=new T.Vector3(Infinity,Infinity,Infinity),lastQ=new T.Quaternion(),bias=new T.Matrix4().set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1);
 const clip=new T.Vector4(),q=new T.Vector4(),size=new T.Vector2(),vp=new T.Vector4(),sc=new T.Vector4(),invP=new T.Matrix4(),projSig=new Array(16).fill(Infinity);
 let nearRT=false,captureMode=false,lastFastToken='';let mode='normal',lastRender=-Infinity,lastSide=0,dirty=true,inPass=false,enabled=opts.reflection!==false,lastCost=0,passes=0,errors=0,alive=true;
 function normMode(v){v=String(v||'normal').toLowerCase();return /section|cutaway|crosssection|剖面|双面/.test(v)?'section':/transit|crosswater|underwater|穿水/.test(v)?'transit':/lower|invert|down|^b$|倒面|倒置/.test(v)?'lower':'upper';}
 function smooth(a,b,v){let x=T.MathUtils.clamp((v-a)/(b-a),0,1);return x*x*(3-2*x);}
 function setMode(v){let next=normMode(v);if(next!==mode){mode=next;dirty=true;}}
 function updateTarget(){if(!R?.getDrawingBufferSize)return;R.getDrawingBufferSize(size);const dw=Math.max(1,size.x),dh=Math.max(1,size.y),cssW=R.domElement?.clientWidth||dw,cssH=R.domElement?.clientHeight||dh;
 // CSS-relative near-water floor avoids a second severe resolution drop when
 // the main renderer's adaptive pixel ratio already reduced the drawing buffer.
 // Hysteresis stops repeated texture allocations near the view-mode threshold.
 const y=Math.abs(p.y),range=Math.hypot(p.x-U.uWake.value.x,p.z-U.uWake.value.y);if(y<18&&range<175)nearRT=true;else if(y>28||range>220)nearRT=false;
 const nearFloor=nearRT?(opts.nearReflectionFloor??.91):0;
 const req=Math.max((opts.reflectionScale||1.0)*dw,cssW*nearFloor),maxW=ctx.fastReflectionPermitted?Math.min(384,opts.maxReflection||1280):softGL&&!captureMode?Math.min(384,opts.maxReflection||1280):(opts.maxReflection||1280);
 let w=Math.max(192,Math.round(Math.min(req,maxW))),h=Math.max(108,Math.round(w*dh/dw));
 const samples=opts.reflectionSamples??((!softGL&&maxW>=960&&R.capabilities?.isWebGL2)?2:0);
 if(target.samples!==samples){target.samples=samples;target.dispose();dirty=true;}
 if(w!==target.width||h!==target.height){target.setSize(w,h);U.uTexel.value.set(1/w,1/h);dirty=true;}}
 // A/B hull contact comes from triangle intersections, not a guessed rectangular boat.
 function collectPlaneSegments(mesh,mat,emit){
  const g=mesh.geometry,pa=g?.attributes?.position;if(!pa)return 0;
  const arr=new Float64Array(pa.count*3),v=new T.Vector3();for(let i=0;i<pa.count;i++){v.fromBufferAttribute(pa,i).applyMatrix4(mat);arr[3*i]=v.x;arr[3*i+1]=v.y;arr[3*i+2]=v.z;}
  const ix=g.index,n=ix?ix.count:pa.count;let count=0;
  for(let j=0;j<n;j+=3){let ids=[ix?ix.getX(j):j,ix?ix.getX(j+1):j+1,ix?ix.getX(j+2):j+2],p0=[],hit=[];
   for(let k=0;k<3;k++){let a=ids[k]*3,b=ids[(k+1)%3]*3,ay=arr[a+1],by=arr[b+1];
    if((ay<0&&by>=0)||(by<0&&ay>=0)){let t=-ay/(by-ay);hit.push([arr[a]+(arr[b]-arr[a])*t,arr[a+2]+(arr[b+2]-arr[a+2])*t]);}}
   if(hit.length===2&&Math.hypot(hit[0][0]-hit[1][0],hit[0][1]-hit[1][1])>1e-5){emit(hit[0],hit[1]);count++;}
  }return count;
 }
 function refreshHull(){
  if(hullRoot)return;const root=S?.getObjectByName?.('ship.one_hull')||ctx.shipRoot;if(!root)return;
  root.updateWorldMatrix(true,true);const inv=root.matrixWorld.clone().invert(),m=new T.Matrix4(),pts=[];
  root.traverse(o=>{if(o.isMesh&&/hull\.curved_plates/.test(o.name)){m.multiplyMatrices(inv,o.matrixWorld);collectPlaneSegments(o,m,(a,b)=>{pts.push(a,b);});}});
  if(!pts.length)return;
  const bins=new Map();for(let [x,z] of pts){let k=Math.round(x*1e5)/1e5;bins.set(k,Math.max(bins.get(k)||0,Math.abs(z)));}
  const seq=[...bins.entries()].sort((a,b)=>a[0]-b[0]);if(seq.length<4)return;
  let lo=seq[0][0],hi=seq.at(-1)[0],wmax=Math.max(...seq.map(a=>a[1]));if(!(hi>lo&&wmax>0))return;
  const d=hullProfile.image.data;let j=1;for(let i=0;i<192;i++){let x=lo+(hi-lo)*i/191;while(j<seq.length-1&&seq[j][0]<x)j++;let a=seq[j-1],b=seq[j],f=T.MathUtils.clamp((x-a[0])/Math.max(1e-7,b[0]-a[0]),0,1),w=a[1]+f*(b[1]-a[1]);d[i*4]=Math.round(255*w/wmax);d[i*4+3]=255;}
  hullProfile.needsUpdate=true;U.uHullBounds.value.set(lo,hi,wmax);U.uHullValid.value=1;hullRoot=root;hullSampleCount=seq.length;
 }
 function islandFor(side,eye){
  let candidates=(side>0?ctx.upperGroup:ctx.lowerGroup)?.children||[],best=null,dist=Infinity;
  const vv=new T.Vector3();for(let parent of candidates){let g=parent.children?.find(x=>/^island[1-6][AB]/i.test(x.name));if(!g)continue;parent.getWorldPosition(vv);let dd=Math.hypot(vv.x-eye.x,vv.z-eye.z);if(dd<dist){best=g;dist=dd;}}
  return dist<225?best:null;
 }
 function makeShoreField(g){
  if(typeof document==='undefined')return null;
  g.updateWorldMatrix(true,true);let at=new T.Vector3();g.getWorldPosition(at);const extent=280,N=768,minx=at.x-extent*.5,minz=at.z-extent*.5,scale=N/extent;
  let cv=document.createElement('canvas');cv.width=cv.height=N;let c=cv.getContext('2d');if(!c)return null;
  const x=x=>(x-minx)*scale,z=z=>N-(z-minz)*scale;
  c.fillStyle='#000';c.fillRect(0,0,N,N);c.lineCap='round';c.lineJoin='round';const path=new Path2D(),postPath=new Path2D(),box=new T.Box3(),im=new T.Matrix4(),mat=new T.Matrix4();
  let segments=0,posts=0;
  g.traverse(o=>{
   if(!o.isMesh||!o.geometry?.attributes?.position)return;
   if(!o.isInstancedMesh&&/coastal.*bedrock|coast.*terrain/i.test(o.name)){segments+=collectPlaneSegments(o,o.matrixWorld,(a,b)=>{path.moveTo(x(a[0]),z(a[1]));path.lineTo(x(b[0]),z(b[1]));});return;}
   if(!o.isInstancedMesh)return;
   if(!o.geometry.boundingBox)o.geometry.computeBoundingBox();
   for(let j=0;j<o.count;j++){o.getMatrixAt(j,im);mat.multiplyMatrices(o.matrixWorld,im);box.copy(o.geometry.boundingBox).applyMatrix4(mat);
    if(box.min.y>-.025||box.max.y<.025)continue;const a=box.min,b=box.max,wx=b.x-a.x,wz=b.z-a.z,h=b.y-a.y;
    // Only load-bearing elements crossing the membrane, never the deck above it.
    if(wx<.05||wz<.05||h<.16||Math.max(wx,wz)>50||Math.min(wx,wz)>5)continue;
    if(a.x>minx+extent||b.x<minx||a.z>minz+extent||b.z<minz)continue;
    let cx=x((a.x+b.x)*.5),cz=z((a.z+b.z)*.5);
    if(o.geometry.type==='CylinderGeometry'&&wx<2.5&&wz<2.5){postPath.moveTo(cx+wx*scale*.5,cz);postPath.ellipse(cx,cz,wx*scale*.5,wz*scale*.5,0,0,Math.PI*2);}
    else postPath.rect(x(a.x),z(b.z),wx*scale,wz*scale);posts++;
   }
  });
  if(!segments&&!posts)return null;
  for(let [w,f] of [[4.0,15],[2.0,33],[.85,103],[.36,193],[.14,242]]){c.strokeStyle='rgb('+f+','+f+','+f+')';c.lineWidth=Math.max(.5,w*scale);c.stroke(path);}
  for(let [w,f] of [[2.0,20],[.95,58],[.42,135],[.18,222]]){c.strokeStyle='rgb('+f+','+f+','+f+')';c.lineWidth=Math.max(.6,w*scale);c.stroke(postPath);}
  const tex=new T.CanvasTexture(cv);tex.name='EP07 measured membrane contact';tex.colorSpace=T.NoColorSpace;tex.minFilter=tex.magFilter=T.LinearFilter;tex.generateMipmaps=false;
  shoreBuilds++;shoreSegments=segments;shorePosts=posts;return {tex,frame:[minx,minz,extent,1],segments,posts};
 }
 let lastShore=null;
 function updateContacts(side,eye){
  refreshHull();const g=islandFor(side,eye);if(g===lastShore)return;lastShore=g;
  if(!g){U.uShoreMap.value=blank;U.uShoreFrame.value.set(0,0,1,0);return;}
  let v=shoreCache.get(g.uuid);if(!v){try{v=makeShoreField(g);}catch(e){console.warn('EP07 coast contact fallback',e.message);}if(v){shoreCache.set(g.uuid,v);while(shoreCache.size>4){let k=shoreCache.keys().next().value;shoreCache.get(k)?.tex?.dispose();shoreCache.delete(k);}}}
  if(v){U.uShoreMap.value=v.tex;U.uShoreFrame.value.fromArray(v.frame);shoreSegments=v.segments;shorePosts=v.posts;}else{U.uShoreMap.value=blank;U.uShoreFrame.value.set(0,0,1,0);}
 }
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
  const sky=ctx.sky||opts.skyObject, oldSky=sky?.position?.clone(),oldTarget=R.getRenderTarget(),oldVis=G.visible,oldXr=R.xr?.enabled,oldShadow=R.shadowMap?.autoUpdate,oldScissor=R.getScissorTest?.();
  // The actual oblique water-plane clip would discard these entire objects.
  // Skip them conservatively for the reflection draw only; restore before
  // main scene/navigation. Bounds intersecting the plane are never skipped.
  const reflectedHidden=[],sphere=new T.Sphere();S.updateMatrixWorld(true);S.traverseVisible(o=>{
   if(!o.isMesh||o===sky||!o.geometry||o.material?.transparent||o.userData?.skipWaterClip)return;
   let b;if(o.isInstancedMesh){if(o.boundingSphere==null)o.computeBoundingSphere();b=o.boundingSphere;}else{if(!o.geometry.boundingSphere)o.geometry.computeBoundingSphere();b=o.geometry.boundingSphere;}
   if(!b)return;sphere.copy(b).applyMatrix4(o.matrixWorld);if(sphere.center.y*side+sphere.radius<-.03){o.visible=false;reflectedHidden.push(o);}
  });R.getViewport?.(vp);R.getScissor?.(sc);
  inPass=true;G.visible=false;if(sky&&oldSky)sky.position.copy(vc.position);
  try{if(R.xr)R.xr.enabled=false;if(R.shadowMap)R.shadowMap.autoUpdate=false;R.setRenderTarget(target);R.setScissorTest?.(false);R.state?.buffers?.depth?.setMask(true);if(R.autoClear===false)R.clear();if(ctx.renderReflectionCamera)ctx.renderReflectionCamera(vc,side);else R.render(S,vc);passes++;return true;}
  finally{for(const o of reflectedHidden)o.visible=true;R.setRenderTarget(oldTarget);if(R.xr)R.xr.enabled=oldXr;if(R.shadowMap)R.shadowMap.autoUpdate=oldShadow;if(R.getViewport)R.setViewport(vp);if(R.getScissor)R.setScissor(sc);if(oldScissor!==undefined)R.setScissorTest(oldScissor);G.visible=oldVis;if(sky&&oldSky)sky.position.copy(oldSky);inPass=false;}
 }
 function update(t,camera,v){
  if(!alive||!camera||inPass)return;
  if(v!==undefined)setMode(v);
  U.uTime.value=Number.isFinite(t)?t:0;
  camera.updateMatrixWorld(true);p.setFromMatrixPosition(camera.matrixWorld);
  let side=p.y>=0?1:-1;updateContacts(side,p);U.uEyeSide.value=side;U.uSection.value=mode==='section'?1:0;
  U.uCross.value=mode==='transit'?1-smooth(.10,1.35,Math.abs(p.y)):0;
  // Blend through the undefined near-coplanar reflection zone. Both worlds stay real.
  U.uReflectionWeight.value=mode==='transit'?smooth(.13,.85,Math.abs(p.y)):1;
  // An infinitely thin plane seen exactly edge-on is numerically ill-conditioned.
  // Fade membrane out over a measured near-field band. The same real geometry
  // becomes visible behind it, rather than swapping geometry/scene/camera.
  U.uMembranePresence.value=mode==='transit'?smooth(.42,1.06,Math.abs(p.y)):1;
  sea.visible=U.uMembranePresence.value>.001;
  const translucent=mode==='section'||U.uCross.value>.005;if(M.transparent!==translucent){M.transparent=translucent;M.depthWrite=!translucent;M.needsUpdate=true;}
  const idleFast=!!ctx.fastReflectionPermitted&&!ctx.fastReflectionFailed&&mode!=='transit';
  if((!enabled&&!idleFast)||mode==='section'||!sea.visible||Math.abs(p.y)<.12||!R?.render||!S){U.uHasReflection.value=0;dirty=true;return;}
  updateTarget();
  camera.getWorldQuaternion?.(lastTmpQ);const posDelta=lastP.distanceTo(p),angle=lastQ.angleTo(lastTmpQ),changedProj=camera.projectionMatrix.elements.some((x,i)=>Math.abs(x-projSig[i])>1e-6);
  let now=(typeof performance!=='undefined'?performance.now():Date.now()),budget=softGL&&!captureMode?Math.max(1000,lastCost*1.35):lastCost>50?140:lastCost>25?85:42;
  const fastToken=ctx.fastReflectionToken||'',tokenChanged=idleFast&&lastFastToken!==fastToken;if(tokenChanged)dirty=true;
  const needs=dirty||side!==lastSide||changedProj||posDelta>.12||angle>.005||tokenChanged||(!idleFast&&(ctx.reflectionMotion?now-lastRender>Math.max(budget,150):now-lastRender>2400));
  if(softGL&&!captureMode&&!dirty&&side===lastSide&&now-lastRender<budget){if(posDelta>.55||angle>.021||changedProj)U.uHasReflection.value=0;return;}if(!needs||(!dirty&&side===lastSide&&!changedProj&&posDelta<.55&&angle<.021&&now-lastRender<budget))return;
  try{let start=(typeof performance!=='undefined'?performance.now():Date.now());if(reflect(camera,side)){U.uHasReflection.value=1;lastRender=now;lastFastToken=fastToken;lastSide=side;lastP.copy(p);lastQ.copy(lastTmpQ);for(let i=0;i<16;i++)projSig[i]=camera.projectionMatrix.elements[i];dirty=false;}else{U.uHasReflection.value=0;dirty=true;}lastCost=(typeof performance!=='undefined'?performance.now():Date.now())-start;}
  catch(err){U.uHasReflection.value=0;errors++;enabled=false;ctx.fastReflectionPermitted=false;ctx.fastReflectionFailed=true;console.warn('EP07 reflection disabled after render failure',err);}
 }
 const lastTmpQ=new T.Quaternion();
 function setWake(position,heading,speed,length=32,beam=6.8){
  let hx,hz;if(typeof heading==='number'){hx=Math.cos(heading);hz=Math.sin(heading);}else{hx=heading?.x||0;hz=heading?.z||0;}
  let norm=Math.hypot(hx,hz)||1;U.uWake.value.set(position?.x||0,position?.z||0,hx/norm,hz/norm);U.uWakeInfo.value.set(T.MathUtils.clamp((speed||0)/2.5,0,1),length*.5,beam*.5,0);
 }
 function setReflection(v){enabled=!!v;dirty=true;if(!enabled)U.uHasReflection.value=0;}
 function dispose(){alive=false;sea.geometry.dispose();M.dispose();target.dispose();blank.dispose();hullProfile.dispose();skyProbe.dispose();for(let v of shoreCache.values())v.tex.dispose();shoreCache.clear();}
 return {group:G,update,setMode,setWake,setReflection,setCaptureMode(v){if(captureMode!==!!v){captureMode=!!v;dirty=true;}},dispose,sea,target,stats:()=>({mode,passes,lastCost,errors,reflectionEnabled:enabled,lowPowerReflection:!!ctx.fastReflectionPermitted&&!ctx.fastReflectionFailed,reflectionSampleValid:U.uHasReflection.value>.5,side:lastSide,hullSamples:hullSampleCount,shoreBuilds,shoreSegments,shorePosts,reflectionSamples:target.samples,softGL,reflectionAge:Math.max(0,(typeof performance!=='undefined'?performance.now():Date.now())-lastRender),target:[target.width,target.height]})};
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
