// Procedural skydome with layered cloud density, sunrise haze and sun-glint.
function sky05(scene,renderer,RoomEnvironment,low=false){
 const T=THREE;
 let env;
 if(!low){let pm=new T.PMREMGenerator(renderer),room=new RoomEnvironment();env=pm.fromScene(room,.035);scene.environment=env.texture;scene.environmentIntensity=.82;room.dispose();pm.dispose()}
 let sun=new T.DirectionalLight(0xffd4a5,4.37),hemi=new T.HemisphereLight(0xc3ddf0,0xab7756,.64);
 // Diffuse light returned by the glazed bay doors. A single short-radius
 // source follows the inspection point, away from the axis of the lens.
 const windowFill=new T.PointLight(0xffe1ba,0,8.5,2);
 scene.add(windowFill,sun,sun.target,hemi);sun.castShadow=true;sun.shadow.mapSize.setScalar(low?768:innerWidth<700?1536:2048);
 sun.shadow.bias=low?-.00032:-.000095;sun.shadow.normalBias=low?.077:.038;sun.shadow.radius=2.5;
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=low?T.BasicShadowMap:T.PCFShadowMap;
 renderer.shadowMap.autoUpdate=false;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05;
 const texdata=Uint8Array.from({length:256*256},()=>rand05()*256),noise=new T.DataTexture(texdata,256,256,T.RedFormat);
 noise.wrapS=noise.wrapT=T.RepeatWrapping;noise.magFilter=noise.minFilter=T.LinearFilter;noise.needsUpdate=true;
 let uniforms={f:{value:noise},dir:{value:V(68,64,-74).normalize()},topC:{value:new T.Color()},edge:{value:new T.Color()},sunC:{value:new T.Color()}};
 const sky=new T.Mesh(new T.SphereGeometry(660,32,16),new T.ShaderMaterial({
   side:T.BackSide,depthWrite:false,fog:false,uniforms,
   vertexShader:'varying vec3 ray; void main(){ray=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
   fragmentShader:`varying vec3 ray;
    uniform vec3 dir,topC,edge,sunC;uniform sampler2D f;
    float n(vec2 x){return texture2D(f,x/256.).r;}
    void main(){
     vec3 v=normalize(ray);float h=max(v.y,0.0);float a=max(dot(v,dir),0.0);
     vec2 q=2.34*v.xz/(.095+h);float d=0.,w=.51;
     for(int i=0;i<6;i++){d+=n(q)*w;w*=.53;q=mat2(1.58,1.23,-1.23,1.58)*q;}
     vec3 sky=mix(edge,topC,pow(h,.46));
     float c=smoothstep(.503,.702,d)*smoothstep(.015,.19,h);
     vec3 cloud=mix(edge*1.56+sunC*.63,edge*.66,smoothstep(.62,.87,d));
     gl_FragColor=vec4(mix(sky,cloud,c)+sunC*(.68*pow(a,13.)+2.35*pow(a,301.)+6.*pow(a,2800.)),1.);
     #include <tonemapping_fragment>
     #include <colorspace_fragment>
    }`
 }));sky.frustumCulled=false;sky.renderOrder=100;scene.add(sky);
 let focus=V(),size=0;scene.fog=new T.FogExp2(0xd5d1c4,.0064);
 function aim(p,r){
   focus.copy(p);size=r;
   const bay=clamp05((14.6-Math.abs(p.x+75))*.53)*clamp05((10-Math.abs(p.z-33))*.4);
   windowFill.position.set(p.x-1.85,3.45,p.z+2.32);windowFill.intensity=bay*(preset==='dusk'?13:31);
   sun.position.copy(p).addScaledVector(uniforms.dir.value,240);sun.target.position.copy(p);
   let c=sun.shadow.camera;Object.assign(c,{near:10,far:520,left:-r,right:r,top:r,bottom:-r});c.updateProjectionMatrix();renderer.shadowMap.needsUpdate=true
 }
 function set(id){
   preset=id;
   let dusk=id==='dusk',soft=id==='soft';
   uniforms.dir.value.copy(dusk?V(-90,39,46):V(68,64,-74)).normalize();
   uniforms.topC.value.set(dusk?0x486483:soft?0x7b97aa:0x25647c);uniforms.edge.value.set(dusk?0xff9b53:soft?0xd8dce4:0xecdcc4);
   uniforms.sunC.value.set(dusk?0xff9d54:soft?0xb3b7c1:0xffecd3);
   sun.color.set(dusk?0xff9950:soft?0xf3f7ff:0xffd4a5);sun.intensity=dusk?3.1:soft?1.57:4.37;
   hemi.intensity=dusk?.55:soft?1.2:.57;scene.environmentIntensity=dusk?.57:soft?.87:.68;
   if(fogMat)fogMat.uniforms.tint.value.set(dusk?0xffae6f:soft?0xd2e1ef:0xfff3d9);
   if(low){hemi.intensity*=2.55;sun.intensity*=.87}
   scene.fog.color.set(dusk?0xc2957b:soft?0xb3c5d1:0xb6ccd9);scene.fog.density=dusk?.0049:soft?.0059:.0049;
   aim(focus,size||100)
 }
 // Capture the surroundings at the working height, then prefilter them by
 // roughness. Never sample the render target that is currently being written.
 let lastCast=-1,probe,target,pm,local,probeFailed=false,last=V(1e5,0,0),lastLight='',preset='day';
 function capture(at,force=false){
   if(probeFailed||low||typeof renderer.setRenderTarget!=='function'||!T.WebGLCubeRenderTarget)return;
   const cast=castMask();
   if(!force&&at.distanceTo(last)<28&&lastLight===preset&&lastCast===cast)return;
   if(!target){
    target=new T.WebGLCubeRenderTarget(128,{type:T.HalfFloatType,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter});
    pm=new T.PMREMGenerator(renderer);probe=new T.CubeCamera(2.4,900,target)
   }
   const old=sky.position.clone(),ref=scene.environment;
   const rt=renderer.getRenderTarget(),face=renderer.getActiveCubeFace(),
     level=renderer.getActiveMipmapLevel(),xr=renderer.xr.enabled;
   const priorShadow=renderer.shadowMap.autoUpdate;
   scene.environment=env.texture;
   try{
    probe.position.copy(at);sky.position.copy(at);
    probe.update(renderer,scene);
    const next=pm.fromCubemap(target.texture);
    scene.environment=next.texture;local?.dispose();local=next;
    last.copy(at);lastLight=preset;lastCast=cast
   }catch(e){
    probeFailed=true;scene.environment=ref;console.warn('EP05 · 环境反射保持上一档',e)
   }finally{
    sky.position.copy(old);renderer.xr.enabled=xr;
    renderer.shadowMap.autoUpdate=priorShadow;
    renderer.setRenderTarget(rt,face,level)
   }
 }
 // Each visible exhaust packet is a volume with a closed boundary, animated
 // world-space density and a short light transmittance estimate inside it.
 let packets=[],fogMat,shell;
 function install(){
   if(low||!renderer.capabilities?.isWebGL2)return;
   shell=new T.SphereGeometry(.5,12,8);
   const sources=[];scene.traverse(o=>{
    if(o.isSprite&&o.userData.vapour)sources.push(o);
    if(o.isMesh&&o.userData.canal)canal=o;
    if(o.isSkinnedMesh)performers.push(o)
   });
   fogMat=new T.ShaderMaterial({
    transparent:true,depthWrite:false,side:T.FrontSide,toneMapped:true,
    uniforms:{atlas:{value:noise},sunDir:uniforms.dir,tint:{value:new T.Color(0xfff3d9)}},
    vertexShader:`varying vec3 pointV;varying vec3 eyeV;varying vec3 shiftV;
     void main(){
       pointV=position*2.;
       float radius=length(modelMatrix[0].xyz)*.5;
       eyeV=(cameraPosition-modelMatrix[3].xyz)/max(.0001,radius);
       shiftV=modelMatrix[3].xyz*.19;
       gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
     }`,
    fragmentShader:`varying vec3 pointV;varying vec3 eyeV;varying vec3 shiftV;
     uniform sampler2D atlas;uniform vec3 sunDir;uniform vec3 tint;
     float grain(vec3 x){
       vec3 cell=floor(x);vec3 f=fract(x);f=f*f*(3.-2.*f);
       vec2 uv=(cell.xy+f.xy+vec2(37.,17.)*cell.z+.5)/256.;
       return mix(texture2D(atlas,uv).r,texture2D(atlas,uv+vec2(37.,17.)/256.).r,f.z);
     }
     float mass(vec3 p){
       vec3 q=p*1.72+shiftV;
       float cloud=.61*grain(q)+.27*grain(q*2.13)+.12*grain(q*4.26);
       return smoothstep(.265,.74,cloud)*max(0.,1.-dot(p,p));
     }
     void main(){
       vec3 ray=normalize(pointV-eyeV);
       float interval=max(.0,-dot(pointV,ray)*2.)/9.;
       float trans=1.;vec3 sum=vec3(0.);
       for(int i=0;i<9;i++){
         vec3 p=pointV+(float(i)+.5)*interval*ray;
         float m=mass(p);
         float a=1.-exp(-interval*m*.94);
         float lit=exp(-1.45*mass(p+sunDir*.37));
         sum+=(vec3(.28,.33,.4)+tint*(.28+lit*1.1))*trans*a;
         trans*=1.-a;
       }
       float alpha=1.-trans;
       if(alpha<.004)discard;
       gl_FragColor=vec4(sum/max(alpha,.004),alpha);
       #include <tonemapping_fragment>
       #include <colorspace_fragment>
     }`
   });
   for(const source of sources){
    const volume=new T.Mesh(shell,fogMat);
    source.visible=false;volume.userData.volume=true;
    scene.add(volume);packets.push([source,volume])
   }
 }
 function vapour(camera,moving,map){
   for(const [src,m] of packets){
    const d=src.position.distanceTo(camera.position),r=src.scale.x;
    const keep=!map&&r>.08&&d>r*.54;
    m.visible=keep&&d<r*(moving?9:32);
    src.visible=keep&&!m.visible;
    if(m.visible){m.position.copy(src.position);m.scale.copy(src.scale)}
   }
 }
 // The neighbouring quays, bridge undersides and towers are reflected from
 // a second physical viewpoint, including buildings outside the main frustum.
 // Only the water sheet changes material, and only during the full HDR pass.
 let canal,mirror,mirrorMap,ripple,mirrorFailed=false,stamp=-1e6,mirrorCast=-1,mirrorLight='';
 let oldEye=V(1e5,0,0),oldLook=new T.Quaternion(),oldFov=-1;
 const performers=[];
 function castMask(){
   let mask=0;
   for(const part of performers){
     let o=part;while(o&&o.visible)o=o.parent;
     mask=mask*2+(o?0:1)
   }
   return mask
 }
 function prepareWater(camera,viewport){
   if(!canal?.visible||mirrorFailed)return false;
   const p=camera.position,level=canal.matrixWorld.elements[13];
   if(p.y<level+.04||camera.matrixWorld.elements[9]<-Math.sin(camera.fov*Math.PI/360)-.03)return false;
   // Entirely enclosed spaces have no line of sight to the canal.
   if(p.y>=-.05&&p.y<14&&Math.abs(p.x+75)<12&&Math.abs(p.z-14)<26||
      p.y>=7.75&&p.y<29&&Math.hypot(p.x-20,p.z+120)<13)return false;
   const width=Math.max(128,Math.min(768,Math.round(viewport.x*.45)));
   const height=Math.max(96,Math.min(768,Math.round(viewport.y*.45)));
   if(!mirrorMap){
    mirrorMap=new T.WebGLRenderTarget(width,height,{type:T.HalfFloatType,generateMipmaps:false});
    mirror=new T.PerspectiveCamera();
    ripple=new T.ShaderMaterial({
     uniforms:{reflected:{value:mirrorMap.texture},projector:{value:new T.Matrix4()},
      atlas:{value:noise},lightDir:uniforms.dir,clock:{value:0},tint:{value:sun.color},mist:{value:scene.fog.color}},
     vertexShader:`
       varying vec3 surface;
       varying vec4 projection;
       uniform mat4 projector;
       void main(){
         vec4 p=modelMatrix*vec4(position,1.);
         projection=projector*p;
         surface=p.xyz;
         gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
       }`,
     fragmentShader:`
       varying vec3 surface;
       varying vec4 projection;
       uniform sampler2D reflected,atlas;
       uniform vec3 lightDir,tint,mist;
       uniform float clock;
       void main(){
         vec3 eye=cameraPosition-surface;
         float travel=length(eye);
         vec3 V=eye/max(.001,travel);
         vec2 p=surface.xz;
         // World-locked wavelets ride on two intersecting, slower swells.
         vec2 small=texture2D(atlas,(p*vec2(2.04,6.1)+vec2(.9,.37)*clock)/256.).rr;
         small.y=texture2D(atlas,(p.yx*vec2(1.35,4.89)-vec2(.27,.54)*clock)/256.).r;
         vec2 swell=sin(vec2(dot(p,vec2(1.76,.35))+clock*.98,dot(p,vec2(.62,3.5))-clock*1.44));
         vec2 tilt=((small-.5)*.096+.016*swell)*clamp(48./max(4.,travel),.2,1.);
         vec3 N=normalize(vec3(tilt.x,1.,tilt.y));
         float grazing=1.-clamp(dot(N,V),0.,1.);
         float fresnel=.106+.85*pow(grazing,4.);
         vec2 uv=projection.xy/max(.0001,projection.w)*.5+.5;
         float border=smoothstep(0.,.036,min(min(uv.x,uv.y),1.-max(uv.x,uv.y)));
         uv+=tilt*vec2(.102,.196)*border;
         vec2 tap=vec2(.00042,.00117);
         vec3 image=.58*texture2D(reflected,uv).rgb+
          .21*(texture2D(reflected,uv+tap).rgb+texture2D(reflected,uv-tap).rgb);
         vec3 deep=vec3(.014,.066,.079)*(1.+.18*swell.x+.09*swell.y);
         vec3 wet=mix(deep,min(image,vec3(6.)),fresnel*border);
         float sunspot=pow(max(0.,dot(reflect(-V,N),lightDir)),340.);
         wet+=tint*sunspot*(1.8+small.y);
         gl_FragColor=vec4(mix(wet,mist,(1.-exp(-.000019*travel*travel))*.87),1.);
       }`
    })
   }
   const u=ripple.uniforms,now=performance.now(),mask=castMask();
   u.clock.value=camera.userData.clock05??now*.001;
   const moving=camera.userData.motion05;
   // Animated ripples continue at the display cadence. Reuse the reflection
   // briefly while the observer is still; cuts never reuse a former view.
   if(now-stamp<(moving?67:115)&&oldEye.distanceToSquared(p)<.09&&
      oldLook.angleTo(camera.quaternion)<.031&&oldFov===camera.fov&&
      mirrorMap.width===width&&mirrorMap.height===height&&mirrorCast===mask&&mirrorLight===preset)return true;
   mirrorMap.setSize(width,height);
   const eye=mirror.position.copy(p);eye.y=2*level-p.y;
   const aim=camera.getWorldDirection(V());aim.y*=-1;
   mirror.up.set(0,1,0).transformDirection(camera.matrixWorld);mirror.up.y*=-1;
   mirror.lookAt(aim.add(eye));mirror.updateMatrixWorld(true);
   mirror.near=camera.near;mirror.far=camera.far;mirror.fov=camera.fov;mirror.aspect=camera.aspect;
   mirror.projectionMatrix.copy(camera.projectionMatrix);
   // Replace the reflected camera's near clip plane in view space. Geometry
   // underwater and all sections crossing the waterline are cut by the GPU.
   const plane=new T.Plane(V(0,1,0),-level-.012).applyMatrix4(mirror.matrixWorldInverse);
   const n=plane.normal,P=mirror.projectionMatrix.elements;
   const invW=n.x*(Math.sign(n.x)+P[8])/P[0]+n.y*(Math.sign(n.y)+P[9])/P[5]-n.z+plane.constant*(1+P[10])/P[14];
   if(invW<.0005)return false;
   const k=2/invW;
   P[2]=n.x*k;P[6]=n.y*k;P[10]=n.z*k+1;P[14]=plane.constant*k;
   mirror.projectionMatrixInverse.copy(mirror.projectionMatrix).invert();
   u.projector.value.multiplyMatrices(mirror.projectionMatrix,mirror.matrixWorldInverse);
   const rt=renderer.getRenderTarget(),prior=renderer.shadowMap.needsUpdate,center=sky.position.clone();
   try{
    canal.visible=false;sky.position.copy(eye);
    renderer.shadowMap.needsUpdate=false;renderer.setRenderTarget(mirrorMap);
    const gl=renderer.getContext();
    if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('canal framebuffer');
    renderer.render(scene,mirror);
    oldEye.copy(p);oldLook.copy(camera.quaternion);stamp=now;oldFov=camera.fov;mirrorCast=mask;mirrorLight=preset;
    return true
   }catch(e){
    mirrorFailed=true;mirrorMap.dispose();console.warn('EP05 · 运河使用环境反射',e);return false
   }finally{
    canal.visible=true;sky.position.copy(center);renderer.shadowMap.needsUpdate=prior;
    renderer.setRenderTarget(rt)
   }
 }
 // Linear HDR pass for capable WebGL2 devices. Both the depth comparison and
 // the sunlight samples use the current camera, including during a free orbit.
 let hdr,screen,post,flat,fault=false;
 const physical=new T.Vector2();
 function renderFilm(camera,quick,plan){
  if(low||quick||plan||fault||!renderer.capabilities?.isWebGL2||
     !renderer.extensions?.has?.('EXT_color_buffer_float')||renderer.xr?.isPresenting)return false;
  const old=renderer.getRenderTarget();
  try{
   renderer.getDrawingBufferSize(physical);
   camera.updateMatrixWorld();
   if(canal)canal.updateWorldMatrix(true,false);
   const useWater=prepareWater(camera,physical);
   if(!hdr){
    const dep=new T.DepthTexture(physical.x,physical.y,T.UnsignedIntType);
    hdr=new T.WebGLRenderTarget(physical.x,physical.y,{type:T.HalfFloatType,depthTexture:dep,depthBuffer:true,
     samples:physical.x*physical.y>1750000?0:Math.min(2,renderer.capabilities.maxSamples||0),generateMipmaps:false});
    flat=new T.OrthographicCamera(-1,1,1,-1,0,1);screen=new T.Scene();
    post=new T.ShaderMaterial({
     depthWrite:false,depthTest:false,toneMapped:true,
     uniforms:{beauty:{value:hdr.texture},depthTex:{value:dep},sunDepth:{value:null},
      ppm:{value:new T.Vector2()},eyeClip:{value:new T.Vector2()},invP:{value:camera.projectionMatrixInverse},
      lens:{value:new T.Vector2()},camToSun:{value:new T.Matrix4()},ink:{value:new T.Color()},dust:{value:0},power:{value:0}},
     vertexShader:`varying vec2 coord; void main(){coord=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}`,
     fragmentShader:`
      varying vec2 coord;
      uniform sampler2D beauty, depthTex, sunDepth;
      uniform vec2 ppm, eyeClip, lens;
      uniform vec3 ink;
      uniform mat4 camToSun,invP;
      uniform float dust,power;
      float linearZ(float z){return eyeClip.x*eyeClip.y/(eyeClip.y-z*(eyeClip.y-eyeClip.x));}
      float shadeAt(vec2 p,float d,float reach){
       float dz=d-linearZ(texture2D(depthTex,p).x);
       return smoothstep(.006*reach,.12*reach,dz)*(1.-smoothstep(.18*reach,reach,dz));
      }
      void main(){
       vec3 lit=texture2D(beauty,coord).rgb;
       float z=texture2D(depthTex,coord).r;
       float distZ=linearZ(z);
       vec4 pos=invP*vec4(coord*2.-1.,z*2.-1.,1.);
       vec3 centre=pos.xyz/pos.w;
       // Thin-lens CoC in pixels, evaluated in linear colour. A depth gate
       // keeps in-focus faces and spokes sharp against defocused scenery.
       if(lens.y>.0){
        float inv=1./distZ;
        float zone=.108*lens.x;
        float coc=clamp((abs(inv-lens.x)-zone)*lens.y,0.,6.);
        if(coc>.7){
         vec3 sum=lit*1.5;float total=1.5;
         vec2 disk=vec2(1.,0.);
         for(int t=0;t<14;t++){
          vec2 hit=coord+ppm*disk*(coc*sqrt((float(t)+.5)/14.));
          float iz=1./linearZ(texture2D(depthTex,hit).x);
          float weight=(1.-smoothstep(.05*lens.x,.102*lens.x,iz-inv))*
             smoothstep(zone*.7,zone,abs(iz-lens.x));
          weight*=1.-.77*smoothstep(0.,lens.x*.12,inv-iz);
          sum+=weight*texture2D(beauty,hit).rgb;total+=weight;
          disk=mat2(-.737369,.67549,-.67549,-.737369)*disk;
         }
         lit=mix(lit,sum/total,smoothstep(.7,1.8,coc));
        }
       }
       float radius=clamp(.164/(distZ*ppm.y),2.,16.);
       float contact=0.;
       vec3 shine=vec3(0.);
       for(int i=0;i<6;i++){
        float a=1.04719755*float(i);
        vec2 off=vec2(cos(a),sin(a))*ppm;
        float reach=clamp(.055*distZ,.094,.54);
        contact+=shadeAt(coord+off*radius,distZ,reach)+.64*shadeAt(coord+off*(radius*.39),distZ,reach*.42);
        shine+=max(vec3(0.),texture2D(beauty,coord+off*3.2).rgb-vec3(1.48));
       }
       float edgeWeight=lens.y>0.?1.-smoothstep(.7,3.,abs(1./distZ-lens.x)*lens.y):1.;
       lit*=1.-min(.40,contact*.071)*(1.-smoothstep(18.,55.,distZ))*edgeWeight;
       if(z<.999999){
         float air=smoothstep(30.,162.,distZ);
         lit=mix(lit,vec3(dot(lit,vec3(.23,.66,.11)))*vec3(.90,1.,1.085),air*.28);
       }
       lit+=min(shine*.01,vec3(.14));
       // Project camera rays into the existing light frustum. The sample
       // volume stops on the first opaque surface, never behind the walls.
       if(dust>.00001&&distZ>1.){
        vec3 beam=(camToSun*vec4(centre*min(1.,32./distZ),0.)).xyz;
        vec3 start=camToSun[3].xyz;
        float phase=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
        float gas=0.;
        for(int j=0;j<14;j++){
         vec3 q=start+beam*((float(j)+phase)/14.);
         if(min(q.x,q.y)>.001&&max(q.x,q.y)<.999&&q.z>0.&&q.z<1.){
          vec4 raw=texture2D(sunDepth,q.xy);
          float block=dot(raw,vec4(.99609375,.0038909912,.00001519918,.0000000596046));
          gas+=step(q.z-.00018,block);
         }
        }
        lit+=ink*gas*(dust/14.)*min(32.,distZ);
       }
       vec2 edge=coord-.5;
       gl_FragColor=vec4(lit*(1.-power*dot(edge,edge)),1.);
       #include <tonemapping_fragment>
       #include <colorspace_fragment>
      }`
    });
    let quad=new T.Mesh(new T.PlaneGeometry(2,2),post);quad.frustumCulled=false;screen.add(quad)
   }
   hdr.setSize(physical.x,physical.y);
   renderer.setRenderTarget(hdr);
   const gl=renderer.getContext();
   if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('HDR framebuffer');
   const surface=canal?.material;
   try{
    if(useWater)canal.material=ripple;
    renderer.render(scene,camera)
   }finally{if(useWater)canal.material=surface}
   const p=camera.position,u=post.uniforms,shade=sun.shadow;
   const shop=clamp05((16.7-Math.abs(p.x+75))*.35)*clamp05((29.2-Math.abs(p.z-15))*.33)*clamp05((17-p.y)*.4);
   const tower=clamp05((23-Math.hypot(p.x-20,p.z+120))*.25)*clamp05((42-p.y)*.2);
   const point=camera.userData.focus05||focus,back=camera.matrixWorld.elements;
   const dist=(p.x-point.x)*back[8]+(p.y-point.y)*back[9]+(p.z-point.z)*back[10];
   if(camera.userData.dof05!==false&&dist>.14&&dist<14){
    u.lens.value.set(1/dist,.0105*physical.y*camera.projectionMatrix.elements[5]*clamp05((14-dist)/5))
   }else u.lens.value.set(0,0);
   u.ppm.value.set(1/physical.x,1/physical.y);u.eyeClip.value.set(camera.near,camera.far);
   u.camToSun.value.multiplyMatrices(shade.matrix,camera.matrixWorld);
   u.sunDepth.value=shade.map?.texture||null;u.ink.value.copy(sun.color);
   u.dust.value=shade.map?(.00069+.0087*shop+.0053*tower)*(preset==='soft'?.29:1):0;
   u.power.value=.46;
   renderer.setRenderTarget(old);renderer.render(screen,flat);
   return true
  }catch(e){
   fault=true;renderer.setRenderTarget(old);hdr?.dispose();console.warn('EP05 · 直接绘制三维',e);
   return false
  }
 }
 set('day');
 return {renderFilm,capture,install,vapour,set,aim,sky,focus,get size(){return size},dispose(){mirrorMap?.dispose();ripple?.dispose();hdr?.dispose();screen?.children[0]?.geometry.dispose();post?.dispose();local?.dispose();target?.dispose();pm?.dispose();fogMat?.dispose();shell?.dispose();env?.dispose();noise.dispose()}}
}

// Software rasterizers keep the complete meshes. Replace multi-pass environment
// reflections and extra texture samples with one coloured highlight per surface.
function lightMaterials05(scene){
 const T=THREE,bank=new Map();
 function swap(m){
   if(!m.isMeshStandardMaterial)return m;
   if(bank.has(m))return bank.get(m);
   let a=new T.MeshPhongMaterial({color:m.color,vertexColors:m.vertexColors,map:m.map,
     side:m.side,transparent:m.transparent,opacity:m.opacity,depthWrite:m.depthWrite,
     emissive:m.emissive,emissiveIntensity:m.emissiveIntensity,
     specular:new T.Color(0x333333).lerp(m.color,m.metalness*.65),shininess:8+(1-m.roughness)*72});
   if(a.map)a.map.anisotropy=1;
   bank.set(m,a);return a
 }
 scene.traverse(o=>{if(o.isMesh)o.material=Array.isArray(o.material)?o.material.map(swap):swap(o.material)})
}
