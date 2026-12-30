// EP08 · optics. All distances are in world metres. No extra render is
// requested in grey, CPU or low quality modes.
function updateShadow08(){
 if(renderer.cpu||!sun?.shadow)return;
 const s=sun.shadow,side=fast?1024:innerWidth<680?1536:2048;
 if(s.mapSize.x!==side){s.dispose();s.map=null;s.mapSize.setScalar(side)}
 renderer.shadowMap.needsUpdate=true;
}
// The mirror camera is below the sea surface. Its vertically flipped view
// is projected onto waves with their instantaneous, world-anchored normal.
function bindSea08(sea,water,night){
 if(renderer.cpu||!renderer.extensions.has('EXT_color_buffer_float'))return;
 const height=sea.position.y,rt=new THREE.WebGLRenderTarget(480,270,{type:THREE.HalfFloatType});
 const virtual=new THREE.PerspectiveCamera(),plane=new THREE.Plane(v3(0,1,0),-height-.015);
 water.uniforms.coast={value:rt.texture};water.uniforms.tide={value:0};
 water.vertexShader='varying vec4 coastClip;\n'+water.vertexShader.replace(/(gl_Position\s*=[^;]*;)/,'$1 coastClip=gl_Position;');
 water.fragmentShader='uniform sampler2D coast;uniform float tide;varying vec4 coastClip;\n'+water.fragmentShader.replace(/gl_FragColor\s*=\s*vec4\(c,\s*1\.\);/, `
   if(tide>0.){
    vec2 uv=coastClip.xy/coastClip.w*vec2(.424,-.424)+.5;
    vec2 bend=(mat3(viewMatrix)*vec3(N.x,0.,N.z)).xy;
    vec2 off=vec2(bend.x*.12,bend.y*.24+N.z*.068)*att;
    vec2 edge=min(uv,1.-uv);
    float mask=smoothstep(0.,.056,min(edge.x,edge.y));
    vec3 reflected=texture2D(coast,clamp(uv+off,.001,.999)).rgb;
    float strength=(.105+.517*F)*mask*tide;
    c=mix(c,min(reflected,vec3(1.7)),strength);
   }
   gl_FragColor=vec4(c,1.);`);
 water.addEventListener('dispose',()=>rt.dispose());
 const stamp=new THREE.Matrix4(),last=new THREE.Matrix4();
 let saved=-10,revision=-1;
 layout.reflect=()=>{
  water.uniforms.tide.value=0;
  if(fast||mono||camera.position.y<height+.08)return;
  camera.updateMatrixWorld();stamp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
  water.uniforms.tide.value=night?.68:1;
  if(last.equals(stamp)&&revision===layout.castRevision&&elapsed-saved<.2&&saved<=elapsed)return;
  saved=elapsed;revision=layout.castRevision;last.copy(stamp);
  virtual.position.copy(camera.position);virtual.position.y=2*height-camera.position.y;
  const dir=camera.getWorldDirection(v3());dir.y*=-1;
  virtual.lookAt(virtual.position.clone().add(dir));
  // Overscan prevents the reflected coast fading into flat water along the frame edges.
  virtual.projectionMatrix.copy(camera.projectionMatrix);
  virtual.projectionMatrix.elements[0]*=.848;virtual.projectionMatrix.elements[5]*=.848;
  virtual.projectionMatrixInverse.copy(virtual.projectionMatrix).invert();
  const dest=renderer.getRenderTarget(),clip=renderer.clippingPlanes,shadow=renderer.shadowMap.needsUpdate;
  sea.visible=false;
  try{renderer.clippingPlanes=[plane];renderer.setRenderTarget(rt);renderer.render(scene,virtual)}
  finally{renderer.setRenderTarget(dest);renderer.clippingPlanes=clip;renderer.shadowMap.needsUpdate=shadow;sea.visible=true}
 }
}
// Head matrices and the camera were updated in the colour pass. Project only
// central, front-facing subjects. The depth pass rejects obscured eye targets.
function focusEyes08(out){
 out.set(0,0,0);
 if(empty08)return;
 const p=v3(),dir=v3(),toward=v3();
 let best=.38;
 for(const head of layout.heads){
  let o=head;while(o&&o.visible)o=o.parent;
  if(o)continue;
  dir.set(0,0,1).transformDirection(head.matrixWorld);
  toward.setFromMatrixPosition(head.matrixWorld).sub(camera.position).normalize();
  if(dir.dot(toward)>-.25)continue;
  for(const eye of head.userData.eyes){
   p.fromArray(eye).applyMatrix4(head.matrixWorld).applyMatrix4(camera.matrixWorldInverse);
   const z=-p.z;
   if(z<.21||z>5.5)continue;
   p.applyMatrix4(camera.projectionMatrix);
   const score=Math.hypot(p.x,p.y)+z*.008;
   if(score<best){best=score;out.set(.5+.5*p.x,.5+.5*p.y,z)}
  }
 }
}
function opticUniforms08(){
 return {portrait:{value:v3()},sunDepth:{value:null},eyeToLight:{value:new THREE.Matrix4()},shaft:{value:0},lens:{value:0},lightVector:{value:v3()}};
}
function configureOptics08(u,size){
 const day=(layout.sky||'day')==='day',light=sun.shadow;
 const strength=roomID==='campus'?.018:roomID==='class'?.016:roomID==='station'?.007:
   ['life0','life3','life4'].includes(roomID)?.026:0;
 u.shaft.value=day&&!mono&&light.map?strength:0;
 u.sunDepth.value=light.map?.texture||null;
 u.eyeToLight.value.multiplyMatrices(light.matrix,camera.matrixWorld);
 u.lightVector.value.subVectors(sun.position,sun.target.position).normalize().transformDirection(camera.matrixWorldInverse);
 // Full frame sensor height, f/1.6. Limit defocus to preserve small text.
 const f=.012/Math.tan(camera.fov*PI/360);
 u.lens.value=depth08&&!mono?size.y*f*f/(.024*3.2):0;
 if(u.lens.value)focusEyes08(u.portrait.value);
}
const opticsShader08=`
 #include <packing>
 uniform float shaft,lens;
 uniform sampler2D sunDepth;
 uniform mat4 eyeToLight;
 uniform vec3 lightVector,portrait;
 // Integrate only up to the first opaque surface. Window mullions, rafters,
 // canopy and moving doors all use the same light-space depth as the set.
 vec3 scatter08(vec3 p,vec3 rgb){
  if(shaft<=0.)return rgb;
  float reach=min(length(p),18.);
  vec3 direction=normalize(p);
  vec3 start=eyeToLight[3].xyz,stepL=(mat3(eyeToLight)*direction)*reach/24.;
  float phase=pow(max(0.,dot(direction,lightVector)),5.);
  float jitter=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))));
  float lit=0.;
  for(int i=0;i<24;i++){
   float t=float(i)+jitter;
   vec3 q=start+stepL*t;
   if(any(lessThan(q,vec3(0.)))||any(greaterThan(q,vec3(1.))))continue;
   float d=unpackRGBAToDepth(texture2D(sunDepth,q.xy));
   lit+=step(q.z-.00014,d)*exp(-t*reach*.0029);
  }
  float air=shaft*reach/24.;
  return rgb*exp(-air*4.1)+lit*air*vec3(1.,.866,.654)*(.51+1.6*phase);
 }
 float z08(vec2 uv){return -eye(uv).z;}
 float center08(){
  if(portrait.z>0.&&abs(z08(portrait.xy)-portrait.z)<.028)return portrait.z;
  // Median avoids focusing past a thin lip, or on one stray depth sample.
  vec2 centre=vec2(.5);
  float d=z08(centre),l=z08(centre-pixel*vec2(3.,1.)),r=z08(centre+pixel*vec2(3.,1.));
  return clamp(max(min(d,l),min(max(d,l),r)),.21,65.);
 }
 vec3 defocus08(vec3 rgb,float z){
  if(lens<=0.)return rgb;
  float focus=center08();
  float blur=min(13.,lens*abs(1./max(.1,z)-1./focus));
  if(blur<.6)return rgb;
  vec2 v=vec2(1.,0.);
  vec3 sum=rgb;float total=1.;
  for(int i=0;i<24;i++){
   v=mat2(-.73737,.67549,-.67549,-.73737)*v;
   vec2 q=clamp(tc+pixel*blur*sqrt((float(i)+.5)/24.)*v,.001,.999);
   float z1=z08(q);
   float w=smoothstep(.07,.74,lens*abs(1./z1-1./focus));
   w*=smoothstep(.69,.99,z1/z);
   sum+=texture2D(frameColor,q).rgb*w;
   total+=w;
  }
  return mix(rgb,sum/total,smoothstep(.6,1.68,blur));
 }
`;
