import * as T from 'three';
import {RoomEnvironment} from '../../assets/props/vendor/three-r170/environments/RoomEnvironment.js';
import {seeded} from './kit.js';
const field=`
 float hash(vec2 p){
  vec3 q=fract(vec3(p.xyx)*.1031);
  q+=dot(q,q.yzx+33.33);
  return fract((q.x+q.y)*q.z);
 }
 float noise(vec2 p){
   vec2 i=floor(p),f=fract(p);
   f=f*f*(3.-2.*f);
   return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1)),f.x),f.y);
 }
 float clouds(vec2 p){
  return .55*noise(p)+.27*noise(p*2.15)+.13*noise(p*4.41)+.05*noise(p*9.14);
 }`;
const vs=`varying vec3 W;
 void main(){W=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(W,1.);}`;
export function river(scene,k,renderer){
 const fog=new T.FogExp2(0x3c4c66,.029);scene.fog=fog;
 const uniforms={time:{value:0},day:{value:0},skyline:{value:fog.color},reflection:{value:null},M:{value:new T.Matrix4()}};
 const sky=new T.Mesh(new T.SphereGeometry(175,40,20),new T.ShaderMaterial({
  side:T.BackSide,depthWrite:false,uniforms,vertexShader:vs,fragmentShader:`
  uniform float day;
  uniform vec3 skyline;
  varying vec3 W;
  ${field}
  void main(){
   vec3 d=normalize(W-cameraPosition);float h=max(0.,d.y);
   vec2 p=d.xz/(h+.15);
   float n=clouds(p*1.52),wisps=clouds(p*4.+n*.7);
   vec3 top=mix(vec3(.008,.016,.039),vec3(.245,.438,.674),day);
   vec3 C=mix(skyline,top,pow(min(1.,h*1.7),.62));
   C+=smoothstep(.39,.75,.83*n+.17*wisps)*mix(vec3(.026,.032,.057),vec3(.73,.626,.525),day);
   float mu=max(0.,dot(d,normalize(vec3(-25.,29.,13.))));
   C+=pow(mu,14.)*mix(vec3(.045,.029,.025),vec3(1.44,1.05,.76),day)+smoothstep(.99977,.99982,mu)*vec3(1.6,1.77,2.1);
   float ridge=.065+.09*clouds(d.xz*8.)+.015*noise(d.xz*310.);
   C=mix(C,skyline*.79,1.-smoothstep(ridge-.002,ridge+.003,h));
   gl_FragColor=vec4(C,1.);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
  }`}));
 sky.renderOrder=100;scene.add(sky);
 const rt=new T.WebGLRenderTarget(720,420,{type:renderer.extensions.has('EXT_color_buffer_float')?T.HalfFloatType:T.UnsignedByteType});
 uniforms.reflection.value=rt.texture;
 // Each narrow glint comes from a real river-facing lantern, including boat lamps.
 const lights=k.lamps.filter(([x,y,z])=>x>-33&&x<48&&y<4.5&&z>-.4&&z<20);
 const floats=k.floatLights||[];
 uniforms.sources={value:lights.slice(0,19).map(p=>new T.Vector3(...p))};
 const quayRT=new T.WebGLRenderTarget(640,384,{type:rt.texture.type});
 const onRoad=k.quay,wet=[],roadMatrix=new T.Matrix4(),shine={value:0};
 scene.traverse(o=>{if(o.material===onRoad)wet.push(o)});
 // The horizontal wet stone and the tidal water have different mirror planes.
 // Texture channels erode the reflection. The darker mortar and edge bevels stay dry.
 onRoad.onBeforeCompile=g=>{
  Object.assign(g.uniforms,{wetImage:{value:quayRT.texture},silver:{value:roadMatrix},glaze:shine});
  g.vertexShader='varying vec3 surfacePos;\n'+g.vertexShader.replace('#include <project_vertex>',
   'surfacePos=(modelMatrix*vec4(transformed,1.)).xyz;\n#include <project_vertex>');
  // Filter the microfacet width by the actual screen-space variation of
  // the normal. This only broadens unresolved highlights at grazing angles.
  g.fragmentShader=g.fragmentShader.replace('#include <normal_fragment_maps>',`
    #include <normal_fragment_maps>
    vec3 sx=dFdx(normal),sy=dFdy(normal);
    float cone=min(.077,.36*(dot(sx,sx)+dot(sy,sy)));
    roughnessFactor=sqrt(roughnessFactor*roughnessFactor+cone);
  `);
  g.fragmentShader='varying vec3 surfacePos; uniform sampler2D wetImage;uniform mat4 silver;uniform float glaze;\n'+
   g.fragmentShader.replace('#include <opaque_fragment>',`
    vec4 ray=silver*vec4(surfacePos,1.);
    vec2 uvWet=ray.xy/max(.01,ray.w)*.5+.5;
    vec2 pit=texture2D(roughnessMap,vRoughnessMapUv*1.21).ag;
    float fine=texture2D(roughnessMap,vRoughnessMapUv*2.71).a;
    float wear=1.-smoothstep(.53,.845,pit.g*.73+fine*.27);
    uvWet+=(vec2(pit.r-.5,fine-.5)*.035+vec2(0.,pit.g-.65)*.049)*(.73+wear*.41);
    vec3 roadLight=texture2D(wetImage,clamp(uvWet,.003,.997)).rgb;
    float fres=1.-clamp(normalize(cameraPosition-surfacePos).y,.0,1.);
    float F=.026+.974*pow(fres,5.);
    float weight=glaze*(.13+.78*wear*wear)*(.47*fres+.53*F)*smoothstep(.0,.05,uvWet.y);
    weight*=smoothstep(.55,.94,inverseTransformDirection(normal,viewMatrix).y);
    outgoingLight=mix(outgoingLight,roadLight*.92,weight);
    #include <opaque_fragment>`)
 };

 const water=new T.Mesh(new T.PlaneGeometry(205,17.2).rotateX(-Math.PI/2),new T.ShaderMaterial({
  uniforms,vertexShader:vs,fragmentShader:`
   uniform vec3 sources[${Math.max(1,uniforms.sources.value.length)}];
   uniform float time,day;uniform mat4 M;uniform sampler2D reflection;uniform vec3 skyline;
   varying vec3 W;
   ${field}
   float height(vec2 p){
    vec2 a=p*vec2(3.82,6.12);
    float u=time*.57;
    return noise(a+vec2(u,0.))*.42+noise(a*2.04-vec2(u,u*.67))*.26+noise(a*4.8+u)*.12+.18*sin(p.x*4.1+p.y*10.8+u*3.2+noise(p*3.)*2.);
   }
   void main(){
    vec2 p=W.xz;vec3 e=cameraPosition-W;float d=length(e);e/=d;
    float h=height(p);
    vec2 delta=vec2(height(p+vec2(.024,0))-h,height(p+vec2(0,.024))-h);
    vec3 n=normalize(vec3(-delta.x,1.,-delta.y));
    float f=pow(clamp(1.-dot(n,e),0.,1.),3.);
    vec4 proj=M*vec4(W,1.);
    vec2 uv=proj.xy/proj.w*.5+.5;
    float q=dot(e.xz,delta);
    uv+=vec2(dot(delta,vec2(-e.z,e.x))*.041,q*.217+delta.y*.064)*clamp(13./(d+2.),.42,1.4);
    uv=clamp(uv,.003,.997);
    vec3 blur=texture2D(reflection,uv).rgb*.56+texture2D(reflection,uv+vec2(.0007,.0016)).rgb*.22+texture2D(reflection,uv-vec2(.0007,.0021)).rgb*.22;
    vec3 C=mix(vec3(.006,.022,.033),vec3(.038,.078,.051),day)*(h*.44+.69);
    vec3 refl=reflect(-e,n);
    float sun=pow(clamp(dot(refl,normalize(vec3(-25.,29.,13.))),0.,1.),310.);
    blur+=max(vec3(0.),blur-.38)*.38;
    C=mix(C,blur,clamp(.39+f*.58,0.,.95))+sun*mix(vec3(.11,.13,.19),vec3(.54,.49,.36),day);
    float glint=0.;
    for(int i=0;i<${uniforms.sources.value.length};i++){
      vec3 toLight=sources[i]-cameraPosition;
      vec2 toward=W.xz-cameraPosition.xz;
      float len=length(toLight.xz);vec2 tangent=toLight.xz/max(.01,len);
      float along=dot(tangent,toward);
      float gap=abs(dot(tangent.yx*vec2(-1.,1.),toward)+delta.y*.32);
      float stretch=abs(along/max(.001,len)-e.y*d/max(.02,e.y*d+sources[i].y-W.y));
      float width=.048+along*.019;
      if(along>0.&&along<len&&gap<width*2.7){
       float spread=1./(1.+pow(gap/width,2.)+stretch*stretch*22.);
       glint+=spread*spread*pow(clamp(.245+abs(q)*3.48,0.,1.),4.);
      }
    }
    C+=glint*mix(vec3(2.48,.966,.295),vec3(.16,.132,.074),day);
    C=mix(C,skyline,.77*smoothstep(20.,72.,d));
    gl_FragColor=vec4(C,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`}));
 water.position.set(8,-1.25,8.5);scene.add(water);
 const crop=new T.Matrix4(),virtual=new T.PerspectiveCamera(),plane=new T.Plane(),q=new T.Vector4(),p=new T.Vector4(),aim=new T.Vector3();
 function mirror(camera,y,target,matrix,vertices){
  if(camera.position.y<=water.position.y+.03)return;
  virtual.copy(camera);
  virtual.position.y=2*y-camera.position.y;
  camera.getWorldDirection(aim);aim.y*=-1;virtual.up.set(0,-1,0);
  virtual.lookAt(aim.add(virtual.position));virtual.updateMatrixWorld();
  matrix.multiplyMatrices(virtual.projectionMatrix,virtual.matrixWorldInverse);
  // Oblique near plane prevents submerged hulls and pilings reflecting above the quay.
  plane.setComponents(0,1,0,-y).applyMatrix4(virtual.matrixWorldInverse);
  p.set(plane.normal.x,plane.normal.y,plane.normal.z,plane.constant);
  const m=virtual.projectionMatrix.elements;
  q.set((Math.sign(p.x)+m[8])/m[0],(Math.sign(p.y)+m[9])/m[5],-1,(1+m[10])/m[14]);
  p.multiplyScalar(2/p.dot(q));m[2]=p.x;m[6]=p.y;m[10]=p.z+1-.001;m[14]=p.w;
  // Keep both full-resolution targets. Limit rasterization to UVs the
  // receiving polygon can actually sample, including wave and filter guard bands.
  let left=1,bottom=1,right=0,top=0;
  for(const v of vertices){
   v.applyMatrix4(matrix);
   const u=v.x*.5+.5,t=v.y*.5+.5;
   left=Math.min(left,u);right=Math.max(right,u);
   bottom=Math.min(bottom,t);top=Math.max(top,t)
  }
  const margin=target===quayRT?.082:.4;
  const a=Math.max(0,Math.floor(target.width*(left-.087))-2);
  const b=Math.max(0,Math.floor(target.height*(bottom-margin))-2);
  const c=Math.min(target.width,Math.ceil(target.width*(right+.087))+2);
  const d=Math.min(target.height,Math.ceil(target.height*(top+margin))+2);
  if(a>=c||b>=d)return;
  // Crop the *mirror frustum* to exactly the sub-rectangle receiving
  // light. Its viewport is offset by precisely the same pixel rectangle.
  // Thus the receiving surface still uses the original, uncropped matrix.
  // WebGL and the opaque-block culler now agree on these four clip planes.
  const w=c-a,h=d-b;
  target.scissor.set(a,b,w,h);target.scissorTest=true;
  target.viewport.set(a,b,w,h);
  crop.set(target.width/w,0,0,(target.width-c-a)/w,
           0,target.height/h,0,(target.height-d-b)/h,
           0,0,1,0,0,0,0,1);
  virtual.projectionMatrix.premultiply(crop);
  virtual.projectionMatrixInverse.copy(virtual.projectionMatrix).invert();
  water.visible=false;renderer.setRenderTarget(target);
  try{renderer.render(scene,virtual)}finally{renderer.setRenderTarget(null);water.visible=true}
 }
 let passes=0;
 const frustum=new T.Frustum(),pv=new T.Matrix4();
 // A long AABB can intersect each frustum half-space separately without
 // meeting their intersection. Clip the actual planar receiver to all six.
 function footprint(l,r,b,f,y){
  let poly=[new T.Vector3(l,y,b),new T.Vector3(r,y,b),new T.Vector3(r,y,f),new T.Vector3(l,y,f)];
  for(const plane of frustum.planes){
   let prev=poly[poly.length-1],a=plane.distanceToPoint(prev);
   const next=[];
   for(const cur of poly){
    const d=plane.distanceToPoint(cur);
    if((d>=0)!==(a>=0))next.push(prev.clone().lerp(cur,a/(a-d)));
    if(d>=0)next.push(cur);
    prev=cur;a=d
   }
   if(!next.length)return [];
   poly=next
  }
  return poly
 }
 function reflect(camera,fast){
  passes=0;frustum.setFromProjectionMatrix(pv.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
  const y=camera.position.y;
  const road=y>.025?footprint(-6,34,-8,0,0):[];
  shine.value=road.length?1:0;
  if(shine.value){
   for(const mesh of wet)mesh.visible=false;
   try{passes++;mirror(camera,0,quayRT,roadMatrix,road)}
   finally{for(const mesh of wet)mesh.visible=true}
  }
  const surface=water.position.y;
  const channel=y>surface+.03?footprint(-94.5,110.5,-.1,17.1,surface):[];
  if(channel.length){
   passes++;mirror(camera,surface,rt,uniforms.M.value,channel)
  }
 }
 // The fast street shader uses the measured lamp field instead of an
 // environment convolution. Defer that GPU pass until first use of PBR.
 let env;
 function environment(){
  if(env)return;
  const pm=new T.PMREMGenerator(renderer),room=new RoomEnvironment();
  try{env=pm.fromScene(room,.035);scene.environment=env.texture}
  finally{pm.dispose();room.dispose()}
 }
 const skyLight=new T.HemisphereLight(),sun=new T.DirectionalLight(),bounce=new T.DirectionalLight();
 scene.add(sun,sun.target,skyLight,bounce);sun.target.position.set(12,0,2);
 Object.assign(sun.shadow.camera,{left:-26,right:26,top:18,bottom:-18,near:1,far:96});
 sun.shadow.mapSize.set(2048,2048);sun.shadow.bias=-.00023;sun.shadow.normalBias=.018;
 scene.userData.keyLight=sun;sun.castShadow=true;bounce.position.set(8,4,19);
 const pawn=new T.PointLight(0x60c7fa,6.6,3.44,2);
 pawn.position.set(28.32,3.031,-6.461);scene.add(pawn);
 const boatLight=new T.PointLight(0xffa257,1.22,3.76,2);
 boatLight.position.set(22.86,-.03,11.72);scene.add(boatLight);
 const sideLight=new T.PointLight(0x8cbada,1,7.86,2);
 sideLight.position.set(18.15,2.38,14.71);scene.add(sideLight);
 const rims=[[3.77,1.39,13.18],[-2.04,.93,6.59],[12.2,1.6,15.92],[10.09,1.82,-2.93],[20.17,1.35,-3.72]];
 const edgeLights=rims.map((p,i)=>{const l=new T.PointLight(i===3?0xace3ff:0xffa254,1.,i===3?6.2:5.72,2);
  scene.add(l);l.position.fromArray(p);return l});
 const points=[0,7,14,21,28, -10].map((x,i)=>{
  const light=new T.PointLight(i===4?0xffad65:0xffad60,11,i===5?13:7.1,2);
  light.position.set(x,i===5?3.9:i===4?2.4:2.27,i===5?8.6:i===4?-5.175:-4.45);scene.add(light);return light
 });
 // Floating pollen below the roof eaves, with sparse highlights at night.
 // Keep the compiled shader independent of street length. A lamp farther than
 // its throw from the camera's subject yields to a nearer source in that bay.
 const candle=new T.PointLight(0xffa15a,.33,1.53,2);
 candle.position.set(26.77,1.142,-4.885);
 const sources=[...points,pawn,sideLight,boatLight,...edgeLights,candle];
 scene.remove(...sources);
 const pool=Array.from({length:5},()=>new T.PointLight());
 scene.add(...pool);
 const gaze=new T.Vector3(),target=new T.Vector3();
 function illuminate(camera){
  // Prefer lights illuminating the subject, including the far face of
  // the water gate. A nearby lamp behind the photographer cannot displace it.
  camera.getWorldDirection(gaze);target.copy(camera.position).addScaledVector(gaze,3.4);
  const throughGate=Math.max(0,Math.min(1,(-gaze.x-.24)/.53))*
    T.MathUtils.smoothstep(camera.position.z,4,7)*T.MathUtils.smoothstep(camera.position.x,-5,1);
  const order=lights.map(p=>{
   const dx=p[0]-camera.position.x,dz=p[2]-camera.position.z;
   // Prefer the low lamps actually reflected below the gate arch.
   return [p,Math.hypot(dx,dz)+Math.max(0,-dx*gaze.x-dz*gaze.z)*3+
    Math.max(0,p[1]-2.3)*3-(p[0]<-10&&p[2]>4&&p[2]<13?throughGate*16:0)]
  }).sort((a,b)=>a[1]-b[1]);
  uniforms.sources.value.forEach((v,i)=>v.fromArray(order[i][0]));
  if(floats[3])boatLight.position.fromArray(floats[3]);
  if(floats[2])edgeLights[0].position.fromArray(floats[2]);
  const ranked=sources.map(l=>[l,Math.sqrt(l.position.distanceToSquared(target))-.38*l.distance-
    (l===points[5]?throughGate*39:0)]);
  ranked.sort((a,b)=>a[1]-b[1]);
  for(const [i,slot] of pool.entries()){
   const l=ranked[i][0];
   slot.position.copy(l.position);slot.color.copy(l.color);// At a rank exchange the last slot must approach zero continuously.
   // All light mounts stay fixed in the same world and mirror pass.
   const headroom=ranked[pool.length][1]-ranked[i][1];
   slot.intensity=l.intensity*T.MathUtils.smoothstep(headroom,0,.58);slot.distance=l.distance;
  }
 }
 const rng=seeded(193),buffer=[];
 for(let i=0;i<520;i++)buffer.push(rng()*54-14,rng()*7,rng()*16-5);
 const motes=new T.Points(new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(buffer,3)),new T.PointsMaterial({size:.043,map:k.halo,color:0xffc47d,transparent:true,opacity:.56,depthWrite:false,blending:T.AdditiveBlending}));
 scene.add(motes);let key='';
 function update(s,t,fast,quality){
  uniforms.time.value=t;water.position.y=-1.25+.89*s.tide;
  boatLight.position.y=-.064+.89*s.tide;
  motes.position.set(.38*Math.sin(t*.2),.18*Math.cos(t*.4),.22*Math.sin(t*.41));
  let next=[s.day,s.closed,quality].join();if(key===next)return;key=next;
  const d=s.day;uniforms.day.value=d?1:0;
  if(!fast)environment();
  scene.environment=fast?null:env.texture;
  scene.environmentIntensity=d?.24:.044;
  renderer.toneMappingExposure=d?.957:1.25;
  fog.color.set(d?0xb3c2d0:s.closed?0x344d64:0x23364b);fog.density=d?.0093:s.closed?.033:.0189;
  skyLight.color.set(d?0xdbeaff:0x9fbfff);skyLight.groundColor.set(d?0xe4bf95:0x906760);skyLight.intensity=d?1.24:.49;
  sun.position.set(-13,29,15);sun.color.set(d?0xffe3b2:0x96beff);sun.intensity=d?5.68:.86;
  bounce.color.set(d?0xfff5e2:0x88b6ed);bounce.intensity=d?.37:.16;
  edgeLights.forEach((l,i)=>l.intensity=(d?.08:1)*[3.23,3.66,4.84,1.61,.86][i]);
  points.forEach((l,i)=>l.intensity=[5.52,6.19,4.54,6.28,2.91,22.4][i]*(d?.19:s.closed?.54:1));
  candle.intensity=d?.09:s.closed?.114:.346;pawn.intensity=d?.87:4.61;boatLight.intensity=d?.18:.95;sideLight.intensity=d?.7:4.26;
  renderer.shadowMap.enabled=!fast;renderer.shadowMap.needsUpdate=true;
  const multiplier=quality==='4k'?1.75:quality==='native'?1.25:1;
  quayRT.setSize(fast?384:768*multiplier,fast?216:432*multiplier);rt.setSize(fast?512:1024*multiplier,fast?288:576*multiplier);motes.visible=!d
 }
 return {update,illuminate,reflect,get passes(){return passes},dispose(){quayRT.dispose();rt.dispose();env?.dispose()}}
}
