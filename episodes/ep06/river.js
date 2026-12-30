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
   vec3 top=mix(vec3(.009,.017,.056),vec3(.245,.438,.674),day);
   vec3 C=mix(skyline,top,pow(min(1.,h*1.7),.62));
   C+=smoothstep(.39,.75,.83*n+.17*wisps)*mix(vec3(.04,.037,.06),vec3(.73,.626,.525),day);
   float mu=max(0.,dot(d,normalize(vec3(-1.,.385,.51))));
   C+=pow(mu,14.)*mix(vec3(.045,.029,.025),vec3(1.44,1.05,.76),day)+smoothstep(.99977,.99982,mu)*vec3(1.6,1.77,2.1);
   float ridge=.065+.09*clouds(d.xz*8.)+.015*noise(d.xz*310.);
   C=mix(C,skyline*.79,1.-smoothstep(ridge-.002,ridge+.003,h));
   gl_FragColor=vec4(C,1.);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
  }`}));
 sky.renderOrder=-100;scene.add(sky);
 const rt=new T.WebGLRenderTarget(720,420,{type:renderer.extensions.has('EXT_color_buffer_float')?T.HalfFloatType:T.UnsignedByteType});
 uniforms.reflection.value=rt.texture;
 const water=new T.Mesh(new T.PlaneGeometry(205,17.2).rotateX(-Math.PI/2),new T.ShaderMaterial({
  uniforms,vertexShader:vs,fragmentShader:`
   uniform float time,day;uniform mat4 M;uniform sampler2D reflection;uniform vec3 skyline;
   varying vec3 W;
   ${field}
   float height(vec2 p){
    vec2 a=p*vec2(3.2,6.1);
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
    uv+=vec2(dot(delta,vec2(-e.z,e.x))*.033,q*.10+delta.y*.055)*clamp(13./(d+2.),.42,1.4);
    uv=clamp(uv,.003,.997);
    vec3 blur=texture2D(reflection,uv).rgb*.56+texture2D(reflection,uv+vec2(.0007,.0016)).rgb*.22+texture2D(reflection,uv-vec2(.0007,.0021)).rgb*.22;
    vec3 C=mix(vec3(.006,.022,.033),vec3(.045,.102,.086),day)*(h*.44+.69);
    vec3 refl=reflect(-e,n);
    float sun=pow(clamp(dot(refl,normalize(vec3(-1.,.385,.51))),0.,1.),310.);
    C=mix(C,blur,clamp(.29+f*.64,0.,.91))+sun*mix(vec3(.11,.13,.19),vec3(1.6,1.42,1.18),day);
    C=mix(C,skyline,.41*smoothstep(18.,76.,d));
    gl_FragColor=vec4(C,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`}));
 water.position.set(8,-1.25,8.5);scene.add(water);
 const virtual=new T.PerspectiveCamera(),plane=new T.Plane(),q=new T.Vector4(),p=new T.Vector4(),aim=new T.Vector3();
 function reflect(camera,fast){
  if(camera.position.y<=water.position.y+.03)return;
  virtual.copy(camera);
  virtual.position.y=2*water.position.y-camera.position.y;
  camera.getWorldDirection(aim);aim.y*=-1;virtual.up.set(0,-1,0);
  virtual.lookAt(aim.add(virtual.position));virtual.updateMatrixWorld();
  uniforms.M.value.multiplyMatrices(virtual.projectionMatrix,virtual.matrixWorldInverse);
  // Oblique near plane prevents submerged hulls and pilings reflecting above the quay.
  plane.setComponents(0,1,0,-water.position.y).applyMatrix4(virtual.matrixWorldInverse);
  p.set(plane.normal.x,plane.normal.y,plane.normal.z,plane.constant);
  const m=virtual.projectionMatrix.elements;
  q.set((Math.sign(p.x)+m[8])/m[0],(Math.sign(p.y)+m[9])/m[5],-1,(1+m[10])/m[14]);
  p.multiplyScalar(2/p.dot(q));m[2]=p.x;m[6]=p.y;m[10]=p.z+1-.001;m[14]=p.w;
  water.visible=false;renderer.setRenderTarget(rt);
  try{renderer.render(scene,virtual)}finally{renderer.setRenderTarget(null);water.visible=true}
 }
 const pm=new T.PMREMGenerator(renderer),room=new RoomEnvironment(),env=pm.fromScene(room,.035);
 scene.environment=env.texture;pm.dispose();room.dispose();
 const skyLight=new T.HemisphereLight(),sun=new T.DirectionalLight(),bounce=new T.DirectionalLight();
 scene.add(sun,sun.target,skyLight,bounce);sun.target.position.set(12,0,2);
 Object.assign(sun.shadow.camera,{left:-26,right:26,top:18,bottom:-18,near:1,far:96});
 sun.shadow.mapSize.set(2048,2048);sun.shadow.bias=-.00023;sun.shadow.normalBias=.018;
 sun.castShadow=true;bounce.position.set(8,4,19);
 const points=[0,7,14,21,28, -10].map((x,i)=>{
  const light=new T.PointLight(i===4?0xffad65:0xffad60,11,i===5?13:7.1,2);
  light.position.set(x,i===5?3.9:2.31,i===5?8.6:-4.04);scene.add(light);return light
 });
 // Floating pollen below the roof eaves, with sparse highlights at night.
 const rng=seeded(193),buffer=[];
 for(let i=0;i<520;i++)buffer.push(rng()*54-14,rng()*7,rng()*16-5);
 const motes=new T.Points(new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(buffer,3)),new T.PointsMaterial({size:.043,map:k.halo,color:0xffc47d,transparent:true,opacity:.56,depthWrite:false,blending:T.AdditiveBlending}));
 scene.add(motes);let key='';
 function update(s,t,fast){
  uniforms.time.value=t;water.position.y=-1.25+.89*s.tide;
  motes.position.set(.38*Math.sin(t*.2),.18*Math.cos(t*.4),.22*Math.sin(t*.41));
  let next=[s.day,s.closed,fast].join();if(key===next)return;key=next;
  const d=s.day;uniforms.day.value=d?1:0;
  scene.environmentIntensity=d?.28:.088;
  renderer.toneMappingExposure=d?1.08:1.23;
  fog.color.set(d?0xc7cbc8:s.closed?0x425973:0x34435a);fog.density=d?.021:s.closed?.038:.024;
  skyLight.color.set(d?0xfff8ef:0x9fbfff);skyLight.groundColor.set(d?0xe4bf95:0x906760);skyLight.intensity=d?1.73:.74;
  sun.position.set(-13,29,15);sun.color.set(d?0xffe3b2:0x96beff);sun.intensity=d?4.9:.84;
  bounce.color.set(d?0xfff5e2:0x88b6ed);bounce.intensity=d?.37:.28;
  points.forEach((l,i)=>l.intensity=(i===5?56:i===4?7:10)*(d?.13:s.closed?.45:1));
  renderer.shadowMap.enabled=!fast;renderer.shadowMap.needsUpdate=true;
  rt.setSize(fast?448:1024,fast?254:570);motes.visible=!d
 }
 return {update,reflect,dispose(){rt.dispose();env.dispose()}}
}
