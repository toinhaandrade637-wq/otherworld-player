// HDR colour pass. Sample the depth buffer in view space so joints, mouldings and
// crevices gain contact contrast without printing dark shapes onto the albedo.
import * as T from 'three';
export function finish(renderer,scene,camera,K){
 const size=new T.Vector2(),pass=new T.Scene(),ortho=new T.OrthographicCamera(-1,1,1,-1,0,1);
 const supported=renderer.extensions.has('EXT_color_buffer_float');
 const rt=new T.WebGLRenderTarget(64,64,{type:supported?T.HalfFloatType:T.UnsignedByteType,depthTexture:new T.DepthTexture(64,64),generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter});
 rt.isBeauty=true;
 const uniforms={source:{value:rt.texture},depthMap:{value:rt.depthTexture},inv:{value:camera.projectionMatrixInverse},pixels:{value:new T.Vector2()},look:{value:0},mixWing:{value:0},wide:{value:0}};
 const mat=new T.ShaderMaterial({uniforms,depthWrite:false,depthTest:false,
 vertexShader:'varying vec2 coord; void main(){coord=uv;gl_Position=vec4(position.xy,0.,1.);}',
 fragmentShader:`
 uniform sampler2D source,depthMap; uniform mat4 inv; uniform vec2 pixels; uniform float look,wide,mixWing;
 varying vec2 coord;
 vec3 positionAt(vec2 t){
  vec4 q=inv*vec4(t*2.-1.,texture2D(depthMap,t).r*2.-1.,1.);
  return q.xyz/q.w;
 }
 void main(){
  // Cylindrical lens for the three-door master shot. Vertical edges stay straight.
  vec2 uv=coord;
  if(wide>.5){
   float u=coord.x*2.-1.;
   uv.x=.5+.5*tan(.93*u)/tan(.93);
   uv.y=.5+(coord.y-.5)*(.706+.284*u*u);
  }
  vec2 centre=(floor(uv/pixels)+.5)*pixels;
  vec3 p=positionAt(centre);
  vec3 a=positionAt(centre+vec2(pixels.x,0.))-p,b=p-positionAt(centre-vec2(pixels.x,0.));
  vec3 f=positionAt(centre+vec2(0.,pixels.y))-p,g=p-positionAt(centre-vec2(0.,pixels.y));
  vec3 nor=normalize(cross(abs(a.z)<abs(b.z)?a:b,abs(f.z)<abs(g.z)?f:g));
  float occl=0.;
  float seed=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))));
  vec2 d=vec2(cos(seed*6.28),sin(seed*6.28));
  float rad=clamp(0.36/(-p.z*inv[1][1]*pixels.y),6.,45.);
  for(int i=0;i<14;i++){
   d=mat2(-.737,-.675,.675,-.737)*d;
   vec3 diff=positionAt(centre+pixels*d*(2.+rad*float(i)*.065))-p;
   float len=length(diff);
   occl+=max(0.,dot(diff,nor)/(len+.002)-.12)*max(0.,1.-len*.87);
  }
  // Edge-adaptive reconstruction from the linear colour buffer.
  vec3 c=texture2D(source,uv).rgb;
  vec3 L=vec3(.21,.71,.08);
  float nw=dot(texture2D(source,uv+pixels*vec2(-1.,1.)).rgb,L);
  float ne=dot(texture2D(source,uv+pixels).rgb,L);
  float sw=dot(texture2D(source,uv-pixels).rgb,L);
  float se=dot(texture2D(source,uv+pixels*vec2(1.,-1.)).rgb,L);
  vec2 axis=vec2((se+sw)-(ne+nw),ne+se-nw-sw);
  float delta=length(axis);
  axis=axis/(delta+.001)*pixels*.86;
  vec3 edge=.5*(texture2D(source,uv-axis).rgb+texture2D(source,uv+axis).rgb);
  c=mix(c,edge,.43*smoothstep(.02,.15,delta/(.4+ne+nw+se+sw)));
  vec3 mid=textureLod(source,uv,2.3).rgb;
  vec3 low=textureLod(source,uv,4.7).rgb;
  vec3 haze=textureLod(source,uv,6.35).rgb;
  c*=max(.39,1.-.165*occl);
  if(any(isnan(mid))||any(isinf(mid)))mid=c;
  if(any(isnan(low))||any(isinf(low)))low=mid;
  if(any(isnan(haze))||any(isinf(haze)))haze=low;
  c=mix(c,mid,.052);
  c+=max(vec3(0.),mid-.46)*.14+max(vec3(0.),low-.21)*.19+max(vec3(0.),haze-.13)*.14;
  vec2 v=(coord-.5)*1.6;
  c*=1.-.37*smoothstep(.15,1.15,dot(v,v));
  vec3 warm=c*vec3(1.,.935,.89);
  warm=mix(warm,vec3(dot(warm,vec3(.21,.71,.08))),.087);
  vec3 wing=look>1.5?c*vec3(.83,.956,.94)+vec3(.0008,.0024,.0032):c*vec3(1.03,1.,.91)+vec3(.002,.005,.004);
  c=mix(warm,wing,mixWing);
  gl_FragColor=vec4(max(vec3(0.),c),1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  gl_FragColor.rgb=clamp((gl_FragColor.rgb-.4)*1.047+.4+vec3((seed-.5)*.011),0.,1.);
 }`});
 pass.add(new T.Mesh(new T.PlaneGeometry(2,2),mat));
 return (zone,wide,blend)=>{
  uniforms.mixWing.value=blend;
  uniforms.wide.value=wide?1:0;
  if(K.eco||!supported||scene.overrideMaterial){renderer.render(scene,camera);return}
  renderer.getDrawingBufferSize(size);
  if(K.motionScale<1)size.multiplyScalar(K.motionScale).round();
  else if(wide)size.multiplyScalar(Math.min(1.43,Math.sqrt(3600000/(size.x*size.y)))).round();
  if(rt.width!==size.x||rt.height!==size.y)rt.setSize(size.x,size.y);
  uniforms.pixels.value.set(1/size.x,1/size.y);uniforms.look.value=zone==='garden'?1:zone==='museum'?2:0;
  renderer.setRenderTarget(rt);renderer.render(scene,camera);renderer.setRenderTarget(null);
  renderer.render(pass,ortho);
 };
}
// A separate, obliquely clipped reflection camera for the oxblood floor.
export function polish(scene,K){
 const g=new T.Shape([[-4.5,-15.5],[4.5,-15.5],[7.8,-12.5],[10,-8],[11,-4.3],[11,4.3],[9,8],[5,11.5],[2.18,11.5],[2.18,24],[-2.18,24],[-2.18,11.5],[-5,11.5],[-9,8],[-11,4.3],[-11,-4.3],[-10,-8],[-7.8,-12.5]].map(([x,z])=>new T.Vector2(x,-z)));
 const target=new T.WebGLRenderTarget(576,320,{generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter}),mirror=new T.PerspectiveCamera(),matrix=new T.Matrix4();
 const material=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{reflectMap:{value:target.texture},vp:{value:matrix}},
 vertexShader:`varying vec3 vP;void main(){vP=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);}`,
 fragmentShader:`varying vec3 vP;uniform mat4 vp;uniform sampler2D reflectMap;
 void main(){
 vec4 clip=vp*vec4(vP,1.);vec2 uv=.5+.5*clip.xy/clip.w;
 float angle=1.-abs(normalize(cameraPosition-vP).y);
 vec3 m=textureLod(reflectMap,uv,1.17+sin(vP.z*212.+vP.x*18.)*.17).rgb;
 gl_FragColor=vec4(m*vec3(.95,.68,.53),.07+.31*pow(max(0.,angle),2.));
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`});
 const ground=new T.Mesh(new T.ShapeGeometry(g),material);ground.rotation.x=-Math.PI/2;ground.position.y=.0038;ground.userData.live=true;ground.renderOrder=-1;
 ground.onBeforeRender=(r,s,c)=>{
  const old=r.getRenderTarget();if(old&&!old.isBeauty||K.eco||c.position.y<.03||c.position.z>24.3||s.overrideMaterial)return;
  const eye=c.position.clone(),look=c.getWorldDirection(new T.Vector3()),up=new T.Vector3(0,1,0).transformDirection(c.matrixWorld);
  eye.y*=-1;look.y*=-1;up.y*=-1;
  mirror.position.copy(eye);mirror.up.copy(up);mirror.lookAt(eye.add(look));mirror.updateMatrixWorld();
  mirror.projectionMatrix.copy(c.projectionMatrix);
  const plane=new T.Plane(new T.Vector3(0,1,0),-.022).applyMatrix4(mirror.matrixWorldInverse);
  const v=new T.Vector4(...plane.normal,plane.constant),e=mirror.projectionMatrix.elements;
  const q=new T.Vector4((Math.sign(v.x)+e[8])/e[0],(Math.sign(v.y)+e[9])/e[5],-1,(1+e[10])/e[14]);
  v.multiplyScalar(2/v.dot(q));e[2]=v.x;e[6]=v.y;e[10]=v.z+1;e[14]=v.w;
  matrix.multiplyMatrices(mirror.projectionMatrix,mirror.matrixWorldInverse);
  ground.visible=false;
  try{r.setRenderTarget(target);r.render(s,mirror)}finally{ground.visible=true;r.setRenderTarget(old)}
 };
 scene.add(ground);return ground;
}
