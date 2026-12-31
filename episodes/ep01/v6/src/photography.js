/* EP01. The same physical light rig and exposure are used for all lenses.
 * The depth pass reads a render of the actual world, including animated meshes.
 * No image cards or eye-space masks for the performers. */
(function(root){
'use strict';
function create(T,scene,renderer,camera,world,renderTrace) {
  const options=new URLSearchParams(location.search);
  const idleShadowOptions=options.getAll('idleLocalShadow');
  const skipIdleLocalShadow=idleShadowOptions.length===0||(idleShadowOptions.length===1&&idleShadowOptions[0]==='skip');
  // Isolate only the extra HDR/depth pass during startup diagnostics.
  const useDepth=renderer.capabilities.isWebGL2 && options.get('quality')!=='lite' && options.get('photoPass')!=='direct'
    && renderer.extensions.has('EXT_color_buffer_float');
  // A raking sun passes under the west lintel. The old elevation put the
  // centre of the rug in the shadow of the roof for the entire day.
  const lights=scene.children.filter(x=>x.isLight);
  for(const l of lights){
    if(l.isDirectionalLight && l.shadow.mapSize.width>=2048){
      l.position.set(-14.5,3.50,3.85);
      l.target.position.set(.5,0,-.2);l.intensity=7.95;l.color.setHex(0xffecd0);
      Object.assign(l.shadow.camera,{left:-7.3,right:7.3,top:4.9,bottom:-4.9});
      l.shadow.camera.updateProjectionMatrix();l.shadow.bias=-.00004;l.shadow.normalBias=.0007;
    }else if(l.isDirectionalLight && l.castShadow){
      l.intensity=.94;l.shadow.normalBias=.00010;l.shadow.bias=-.000045;
    }else if(l.isHemisphereLight)l.intensity=.27;
    else if(l.name==='EP01Grade_ceilingRearBounce'){
      l.color.setHex(0xffebd4);l.position.set(-1.3,1.53,3.9);l.intensity=.72;
    }else if(l.isDirectionalLight&&!l.intensity)l.visible=false;
    else if(l.isRectAreaLight){
      l.intensity=l.position.x< -6?5.7:.29;
    }else if(l.isPointLight && l.name==='EP01DeskLanternBulbLight'){
      l.intensity=.34;l.distance=1.75;
    }
  }
  world.root.traverse(m=>{
    if(m.name==='residentialWindowGlass')m.castShadow=false;
    if(m.name==='glazedCeilingPanel')m.material.color.multiplyScalar(1.36);
  });
  renderer.toneMappingExposure=.96;
  // Comparison only: couple the visible unlit ribbed panel radiance to
  // the final modeled direct emitter, after Photography changes both.
  // Match area-integrated linear luminance; retain the existing panel
  // drift and rib transmission. No change to light power, PMREM or geometry.
  const query=options;
  if(query.get('ceilingRadiance')==='match'&&query.get('architecture')!=='1'&&query.get('finish')!=='0'&&query.get('grade')!=='2'&&query.get('optics')!=='1'){
   const light=scene.getObjectByName('EP01Grade3_ceilingArea'),rows=[],means=new Map();
   const lin=x=>x<=.04045?x/12.92:Math.pow((x+.055)/1.055,2.4);
   const lum=(r,g,b)=>.2126*r+.7152*g+.0722*b;
   world.root.updateMatrixWorld(true);
   world.root.traverse(o=>{if(o.name!=='glazedCeilingPanel')return;
    const m=o.material,g=o.geometry,p=g?.parameters,t=m?.map,im=t?.image;
    if(!m?.isMeshBasicMaterial||!m.toneMapped||!im?.data||t.colorSpace!==T.SRGBColorSpace||!p?.width||!p?.height){rows.push(null);return;}
    if(!means.has(t)){const v=[0,0,0],d=im.data,n=d.length/4;for(let i=0;i<d.length;i+=4)for(let k=0;k<3;k++)v[k]+=lin(d[i+k]/255);means.set(t,v.map(v=>v/n));}
    const rgb=means.get(t),scale=o.getWorldScale(new T.Vector3()),area=p.width*p.height*Math.abs(scale.x*scale.y),L=lum(m.color.r*rgb[0],m.color.g*rgb[1],m.color.b*rgb[2]);
    rows.push({m,area,L});
   });
   if(light?.isRectAreaLight&&rows.length&&rows.every(Boolean)){
    const before=rows.reduce((n,x)=>n+x.area*x.L,0),target=light.width*light.height*light.intensity*lum(light.color.r,light.color.g,light.color.b),gain=target/before;
    if(Number.isFinite(gain)&&gain>0&&gain<=1){for(const x of rows)x.m.color.multiplyScalar(gain);
     world.root.userData.ep01CeilingRadianceMatch={ok:true,panels:rows.length,visibleArea:rows.reduce((n,x)=>n+x.area,0),emitterArea:light.width*light.height,before,target,gain,after:before*gain,lightIntensityUnchanged:light.intensity,scope:'relative modeled area-integrated linear visible radiance; no absolute photometric calibration'};
    }else world.root.userData.ep01CeilingRadianceMatch={ok:false,reason:'invalid or upward source match refused'};
   }else world.root.userData.ep01CeilingRadianceMatch={ok:false,reason:'actual Grade3 rectangular source and Grade5 tone-mapped data panels required'};
  }

  // Broad contact occlusion fills in the penumbra outside the screen-space
  // kernel. Shadows follow the four toe bones and the actual floor levels.
  const occluders=new T.Group();occluders.name='Soft floor contacts';scene.add(occluders);
  const geom=new T.PlaneGeometry(1,1);
  const brush=document.createElement('canvas');brush.width=brush.height=128;
  const g=brush.getContext('2d'),fall=g.createRadialGradient(64,64,0,64,64,64);
  for(const [s,a] of [[0,1],[.32,.82],[.65,.28],[1,0]])fall.addColorStop(s,'rgba(255,255,255,'+a+')');
  g.fillStyle=fall;g.fillRect(0,0,128,128);
  const mask=new T.CanvasTexture(brush);
  function shade(x,z,w,d,opacity,y){
    const f=new T.Mesh(geom,new T.MeshBasicMaterial({color:0x180d07,transparent:true,depthWrite:false,
      polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1,opacity,map:mask}));
    f.scale.set(w,d,1);f.rotation.x=-Math.PI/2;f.raycast=()=>{};f.userData.nonSolidDecal=true;
    f.position.set(x,y??root.EP01Story.floorHeight([x,z])+.00006,z);f.renderOrder=-12;occluders.add(f);return f;
  }
  for(const o of root.EP01Layout.OBSTACLES){
    if(!o.r||o.dynamic||!/^sofa_|_table$|^chair_black|^pink_chair|^palm_box/.test(o.id))continue;
    const soft=/sofa_|pink_chair/.test(o.id);
    shade(o.x,o.z,o.r*(soft?3.28:2.48),o.r*(soft?2.85:1.87),soft?.53:.41);
  }
  const bones=world.hooks.catRig?.bones||{},v=new T.Vector3(),body=shade(0,0,.55,.25,.55);
  const toes=['frontToeL','frontToeR','rearToeL','rearToeR'].map(k=>[bones[k],shade(0,0,.066,.057,.78)]);
  function seat(floor,bone,f,alpha){
    if(!bone){f.visible=false;return;}
    bone.getWorldPosition(v);
    let y=floor([v.x,v.z]);
    f.position.set(v.x,y+.00009,v.z);
    f.material.opacity=alpha*Math.max(0,1-Math.max(0,v.y-y-.022)/.074);
  }
  const south=[];
  world.root.traverse(o=>{if(o.userData.southReturn&&o.visible)south.push(o);});
  const small=lights.find(l=>l.isDirectionalLight&&l.castShadow&&l.shadow.mapSize.width===512);
  const hip=new T.Vector3(),chest=new T.Vector3();
  // Optional, warmed existing zero-energy local shadow only. Never
  // change the active micro light, light list, shadow type or global flags.
  let warmLocalMap=null,guardedDrawRequests=0;
  if(skipIdleLocalShadow&&small){
    const forget=()=>{warmLocalMap=null;};
    renderer.domElement?.addEventListener?.('webglcontextlost',forget);
    renderer.domElement?.addEventListener?.('webglcontextrestored',forget);
  }
  const contextOK=()=>renderer.getContext?.()?.isContextLost?.()===false;
  const shadowUpdateAllowed=()=>renderer.shadowMap.enabled&&(renderer.shadowMap.autoUpdate||renderer.shadowMap.needsUpdate);
  function idleLocalShadowStats(){return {enabled:skipIdleLocalShadow,guardedDrawRequests};}
  function prepare(){
    const floor=root.EP01Story.floorHeight;
    for(const [bone,f] of toes)seat(floor,bone,f,.78);
    if(bones.chest&&bones.hips){
      bones.chest.getWorldPosition(chest);bones.hips.getWorldPosition(hip);
      body.rotation.order='YXZ';body.rotation.y=Math.atan2(hip.z-chest.z,chest.x-hip.x);
      hip.lerp(chest,.54);body.position.set(hip.x,floor([hip.x,hip.z])+.00008,hip.z);
    }else body.visible=false;
    // Exclude only the cut wall, grid and chair pierced by the section
    // plane. Never remove the room or its physical scene colliders.
    if(camera.userData.cutaway)for(const o of south)o.visible=false;
    if(!small)return null;
    const was=small.visible,sh=small.shadow;
    small.visible=true;small.intensity=was?1.34:0;
    if(!skipIdleLocalShadow)return {visible:was};
    const canUpdate=shadowUpdateAllowed()&&(sh.autoUpdate||sh.needsUpdate);
    const canSkip=!was&&canUpdate&&renderer.shadowMap.type===T.PCFSoftShadowMap&&contextOK()&&sh.autoUpdate===true&&sh.needsUpdate===false&&sh.map!==null&&warmLocalMap===sh.map&&sh.map.width===sh.mapSize.x&&sh.map.height===sh.mapSize.y;
    if(canSkip){sh.autoUpdate=false;guardedDrawRequests++;}
    return {visible:was,skipped:canSkip,couldWarm:canUpdate&&!canSkip};
  }
  function restore(state,worldDrawReturned){
    if(camera.userData.cutaway)for(const o of south)o.visible=true;
    if(!small)return;
    small.visible=state.visible;
    if(state.skipped)small.shadow.autoUpdate=true;
    else if(state.couldWarm&&worldDrawReturned&&contextOK()&&small.shadow.map&&renderer.shadowMap.type===T.PCFSoftShadowMap)warmLocalMap=small.shadow.map;
  }
  scene.background=new T.Color(0xdce5e8);
  function drawDirect(){const was=prepare();let returned=false;try{renderer.render(scene,camera);returned=true;renderTrace?.pixels?.('direct-display',renderer.domElement.width,renderer.domElement.height);}finally{restore(was,returned)}}
  if(!useDepth)return {draw:drawDirect,depth:false,idleLocalShadowStats,recreateGpuTargets:()=>{warmLocalMap=null;return{depth:false};}};

  // Three does not apply an output transform to an offscreen linear target.
  // Keep the HDR highlights for the final lens transfer. Colour and depth are
  // resolved together, followed by an edge-aware subpixel filter.
  const makeTarget=()=>new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType,
    samples:0,
    depthTexture:new T.DepthTexture(1,1,T.UnsignedIntType)});
  let target=makeTarget();
  const out=new T.Scene(),cam=new T.OrthographicCamera(-1,1,1,-1,0,1);
  const uniforms={beauty:{value:target.texture},depthMap:{value:target.depthTexture},
    pixel:{value:new T.Vector2()},lens:{value:new T.Vector4()},eye:{value:camera.matrixWorld}};
  const lens=new T.ShaderMaterial({uniforms,depthWrite:false,depthTest:false,toneMapped:true,
    vertexShader:`varying vec2 st;
      void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader:`
    varying vec2 st;
    uniform sampler2D beauty,depthMap;
    uniform vec2 pixel;
    uniform mat4 eye;
    uniform vec4 lens;
    vec3 viewPos(vec2 uv){
      float d=texture2D(depthMap,uv).x;
      float z=lens.x*lens.y/(lens.x+(1.-d)*(lens.y-lens.x));
      return vec3((uv*2.-1.)*lens.zw,-1.)*z;
    }
    vec3 delta(vec3 p,vec2 v){
      vec3 a=viewPos(st+v)-p,b=p-viewPos(st-v);
      return abs(a.z)<abs(b.z)?a:b;
    }
    float contact(vec3 p){
      vec3 normal=normalize(cross(delta(p,vec2(pixel.x,0.)),delta(p,vec2(0.,pixel.y)))+vec3(0.,0.,1e-11));
      // Interleaved spiral, two radii in physical metres. Reject points
      // beyond the sampled hemisphere and steps behind the tangent.
      float r=clamp(-p.z*.115,.003,.58);
      float phi=6.283185*fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))));
      vec2 v=vec2(cos(phi),sin(phi));
      float occ=0.;
      for(int i=0;i<16;i++){
        float t=(float(i)+1.)*.0625;
        vec2 d=v*(r*(.018+.84*t*t)/(-2.*p.z))/lens.zw;
        vec3 dir=viewPos(st+d)-p;
        float len=max(length(dir),1e-6);
        occ+=max(0.,dot(normal,dir)/len-.09)*(1.-smoothstep(.10,1.,len/r));
        v=mat2(-.73737,.67549,-.67549,-.73737)*v;
      }
      return max(.26,exp(-.186*occ));
    }
    // Luminance in display range keeps tiny glints local. Sample along
    // the edge, preserving the texture across the edge.
    float lum(vec3 x){
      float y=dot(x,vec3(.213,.715,.072));
      return sqrt(y/(1.+y));
    }
    vec3 antialias(){
      vec3 c=texture2D(beauty,st).rgb;
      vec2 x=vec2(pixel.x,0.),y=vec2(0.,pixel.y);
      float n=lum(texture2D(beauty,st+y).rgb),s=lum(texture2D(beauty,st-y).rgb);
      float w=lum(texture2D(beauty,st-x).rgb),e=lum(texture2D(beauty,st+x).rgb);
      float m=lum(c),lo=min(min(n,s),min(e,w)),hi=max(max(n,s),max(e,w));
      float diff=max(hi,m)-min(lo,m);
      if(diff<max(.045,hi*.10))return c;
      vec2 v=vec2(n-s,w-e);
      vec2 d=pixel*clamp(v/(min(abs(v.x),abs(v.y))+.035),-3.,3.);
      vec3 a=(texture2D(beauty,st-d*.18).rgb+texture2D(beauty,st+d*.18).rgb)*.5;
      vec3 b=.5*a+.25*(texture2D(beauty,st-d*.45).rgb+texture2D(beauty,st+d*.45).rgb);
      vec3 r=lum(b)<lo||lum(b)>hi?a:b;
      float spike=smoothstep(.38,1.,abs(m-.25*(n+s+w+e))/diff);
      vec3 neighbours=.25*(texture2D(beauty,st+x).rgb+texture2D(beauty,st-x).rgb
                       +texture2D(beauty,st+y).rgb+texture2D(beauty,st-y).rgb);
      return mix(mix(c,r,.83),min(neighbours,c+vec3(1.15)),spike*.37);
    }
    void main(){
      vec3 p=viewPos(st);
      vec3 c=antialias();
      vec3 wp=(eye*vec4(p,1.)).xyz;
      float occlusion=contact(p);
      vec3 blur=vec3(0.);
      for(int i=0;i<8;i++){
        float angle=float(i)*2.39996;
        vec2 offs=vec2(cos(angle),sin(angle))*pixel*float(i+1)*1.85;
        vec3 tap=texture2D(beauty,st+offs).rgb;
        blur+=clamp(tap-.86,0.,3.)*.010;
      }
      // Cool skylight near the garden, warm spill at the opposite end.
      float west=1.-smoothstep(-8.,1.,wp.x);
      float base=mix(.81,1.26,west);
      float room=1.-smoothstep(-8.3,-7.8,wp.x);
      vec3 balance=mix(vec3(1.07,.997,.95),vec3(.96,1.01,1.08),west);
      c*=occlusion*balance*(base+room*.64);
      c+=blur+vec3(.004,.005,.006)*smoothstep(1.,12.,-p.z);
      c*=1.-.30*dot(st-.5,st-.5);
      gl_FragColor=vec4(max(vec3(0.),c),1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      gl_FragColor.rgb=clamp((gl_FragColor.rgb-.41)*1.065+.41,0.,1.);
    }`});
  const quad=new T.Mesh(new T.PlaneGeometry(2,2),lens);quad.frustumCulled=false;out.add(quad);
  const size=new T.Vector2();
  let diagnosticDirect=false;
  function setDiagnosticDirect(value){diagnosticDirect=value===true;return true;}
  function draw(){
    if(diagnosticDirect)return drawDirect();
    renderer.getDrawingBufferSize(size);
    if(size.x===0||size.y===0)return;
    target.setSize(size.x,size.y);uniforms.pixel.value.set(1/size.x,1/size.y);
    const h=Math.tan(camera.fov*Math.PI/360);
    uniforms.lens.value.set(camera.near,camera.far,h*camera.aspect,h);
    const old=renderer.getRenderTarget(),was=prepare();let returned=false;
    try{renderer.setRenderTarget(target);renderer.render(scene,camera);returned=true;renderTrace?.pixels?.('linear-hdr',target.width,target.height);}
    finally{try{renderer.setRenderTarget(old);}finally{restore(was,returned);}}
    renderer.render(out,cam);renderTrace?.pixels?.('lens-display',renderer.domElement.width,renderer.domElement.height);
  }
  function recreateGpuTargets(){
    const prior={color:target.texture.uuid,depth:target.depthTexture.uuid};
    // Called only after a real WebGL context generation change. Old GL
    // handles are invalid; drop them without dispatching stale disposers.
    target=makeTarget();uniforms.beauty.value=target.texture;uniforms.depthMap.value=target.depthTexture;warmLocalMap=null;
    return {depth:true,prior,color:target.texture.uuid,depthTexture:target.depthTexture.uuid};
  }
  return {draw,depth:true,setDiagnosticDirect,idleLocalShadowStats,recreateGpuTargets};
}
root.EP01Photography={create};
})(window);
