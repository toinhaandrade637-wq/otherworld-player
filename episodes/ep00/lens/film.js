// A linear colour buffer and metric depth are shared by the contact and focus passes.
import * as T from 'three';
export function film(renderer){
 const uniforms={frame:{value:null},depth:{value:null},clip:{value:new T.Vector2()},scale:{value:new T.Vector2()},res:{value:new T.Vector2()},focal:{value:18},focus:{value:1},stop:{value:0},gain:{value:1},detail:{value:1}};
 const material=new T.ShaderMaterial({depthTest:false,depthWrite:false,uniforms,vertexShader:`
 varying vec2 q;
 void main(){q=uv;gl_Position=vec4(position.xy,0.,1.);}`,
 fragmentShader:`
 varying vec2 q;
 uniform sampler2D frame,depth;
 uniform vec2 clip,scale,res;
 uniform float focal,focus,stop,gain,detail;
 float Z(vec2 u){float d=texture2D(depth,u).x;return clip.x*clip.y/(clip.y-d*(clip.y-clip.x));}
 vec3 P(vec2 u){return vec3((u*2.-1.)*scale,-1.)*Z(u);}
 float hash(vec2 p){return fract(52.982*fract(dot(p,vec2(.06711056,.00583715))));}
 vec2 rot(vec2 d){return vec2(-.737369*d.x-.675490*d.y,.675490*d.x-.737369*d.y);}
 float ao(vec2 uv,vec3 base,float h){
  vec2 du=vec2(1./res.x,0.),dv=vec2(0.,1./res.y);
  vec3 x1=P(uv+du)-base,x2=base-P(uv-du),y1=P(uv+dv)-base,y2=base-P(uv-dv);
  vec3 n=normalize(cross(abs(x1.z)<abs(x2.z)?x1:x2,abs(y1.z)<abs(y2.z)?y1:y2));
  float r=clamp(.055*(-base.z),.036,.42);
  vec2 d=vec2(cos(h*6.28318),sin(h*6.28318))*r/(-2.*scale*base.z);
  float a=0.;
  for(int j=0;j<16;j++){
   d=rot(d);float t=(float(j)+.65)/16.;
   vec2 pt=uv+d*t*t;
   vec3 v=P((floor(pt*res)+.5)/res)-base;
   float l=length(v);
   a+=max(0.,dot(v,n)/max(.00005,l)-.11)*(1.-smoothstep(.0,r*1.72,l))*smoothstep(.00045,.0025,l);
  }
  return clamp(1.-1.93*a/16.,.45,1.);
 }
 vec3 focusPass(vec3 c,float z,float h){
   float f=focal*.001;
   float rad=clamp(abs(z-focus)/z*f*f*res.x/(.072*stop*max(.06,focus-f)),0.,res.x*.013);
   if(rad<.65)return c;
   vec2 r=vec2(cos(6.28318*h),sin(6.28318*h))*rad/res;
   float sum=1.;
   for(int j=0;j<24;j++){
    r=rot(r);vec2 pt=q+r*sqrt((float(j)+.5)/24.);
    float w=Z(pt)<z-.04?.15:1.;
    c+=texture2D(frame,pt).rgb*w;sum+=w;
   }
   return c/sum;
 }
 void main(){
  float h=hash(gl_FragCoord.xy);vec3 p=P(q);
  vec3 c=texture2D(frame,q).rgb;
  if(stop>.01)c=focusPass(c,-p.z,h);
  if(detail>.5)c*=ao(q,p,h);
  c*=gain*(1.045-.155*dot(q-.5,q-.5));
  c=max(c,vec3(.0));
  c=mix(c,vec3(.64)+.36*(1.-exp(-max(c-.64,0.)/.42)),smoothstep(vec3(.61),vec3(.68),c));
  c=pow(c,vec3(1.025))+.0015;
  gl_FragColor=vec4(c,1.);
  #include <colorspace_fragment>
  gl_FragColor.rgb+=(h-.5)*.007;
 }`
 });
 const post=new T.Scene(),quad=new T.Mesh(new T.PlaneGeometry(2,2),material),cam=new T.OrthographicCamera(-1,1,1,-1,0,1);
 quad.frustumCulled=false;post.add(quad);
 const target=new T.WebGLRenderTarget(1,1,{type:renderer.extensions.has('EXT_color_buffer_float')?T.HalfFloatType:T.UnsignedByteType,depthTexture:new T.DepthTexture(1,1,T.UnsignedIntType)});
 renderer.shadowMap.type=T.PCFSoftShadowMap;
 renderer.shadowMap.autoUpdate=false;
 return function(scene,camera,state,w,h,quick=false){
  const u=uniforms,shadows=state.quality!=='low';
  if(renderer.shadowMap.enabled!==shadows){renderer.shadowMap.enabled=shadows;renderer.shadowMap.needsUpdate=shadows}
  if(renderer.domElement.width!==w||renderer.domElement.height!==h)renderer.setSize(w,h,false);
  const samples=quick||!shadows||w*h>4000000?0:Math.min(4,renderer.capabilities.maxSamples);
  if(target.samples!==samples){target.dispose();target.samples=samples}
  target.setSize(w,h);
  renderer.setRenderTarget(target);renderer.render(scene,camera);
  u.res.value.set(w,h);u.clip.value.set(camera.near,camera.far);
  const v=Math.tan(camera.fov*Math.PI/360);
  u.scale.value.set(v*camera.aspect,v);
  u.frame.value=target.texture;u.depth.value=target.depthTexture;
  u.focal.value=state.mm;u.stop.value=quick?0:state.stop;u.focus.value=state.distance;
  u.detail.value=quick||!shadows?0:1;u.gain.value=2**state.ev;
  renderer.setRenderTarget(null);renderer.render(post,cam);
 };
}
