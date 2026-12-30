// A single shaded pass for machines that rasterize in software.
// Same transforms, textures, animated parts, walk surfaces and depth test.
import * as T from 'three';
const vertexShader=`
 varying vec2 coords;
 varying vec3 world,dir,tint;
 uniform vec4 st;
 void main(){
  vec4 p=vec4(position,1.);
  vec3 n=normal;
  tint=vec3(1.);
  #ifdef USE_INSTANCING
   p=instanceMatrix*p;
   mat3 a=mat3(instanceMatrix);
   n=a*(n/max(vec3(1e-10),vec3(dot(a[0],a[0]),dot(a[1],a[1]),dot(a[2],a[2]))));
  #endif
  #ifdef USE_INSTANCING_COLOR
   tint*=instanceColor;
  #endif
  #ifdef USE_COLOR
   tint*=color;
  #endif
  coords=uv*st.xy+st.zw;
  dir=normalize(normalMatrix*n)*mat3(viewMatrix);
  world=(modelMatrix*p).xyz;
  gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
 }`;
const fragmentShader=`
 varying vec2 coords;
 varying vec3 world,dir,tint;
 uniform vec3 ink,selfLit,sky,ground,sun,sunDir,mist,glint;
 uniform vec4 spots[4],details;
 uniform sampler2D image;
 uniform float haze,exposure,stone;
 void main(){
  vec4 texel=texture2D(image,coords);
  if(texel.a<details.w)discard;
  vec3 albedo=ink*tint*texel.rgb;
  vec3 N=normalize(dir)*(gl_FrontFacing?1.:-1.);
  vec3 eye=cameraPosition-world;
  vec3 V=normalize(eye);
  vec3 R=reflect(-V,N);
  float metal=details.x;
  float gloss=1.-details.y;
  float fresnel=1.-clamp(dot(N,V),0.,1.);
  fresnel*=fresnel;
  vec3 beam=sun*max(0.,dot(N,sunDir));
  vec3 light=mix(ground,sky,.5+.5*N.y)+beam;
  vec3 highlights=sun*pow(max(0.,dot(R,sunDir)),20.)*.30;
  vec3 bounce=mix(vec3(.07,.045,.033),sky,.55+.45*R.y);
  for(int i=0;i<4;i++){
   vec3 ray=spots[i].xyz-world;
   float rad=dot(ray,ray);
   vec3 L=ray*inversesqrt(rad+.0001);
   float fall=spots[i].w/(.42+rad);
   float h=max(0.,dot(R,L));
   h*=h;h*=h;h*=h;h*=h;
   light+=glint*(fall*(.074+max(0.,dot(N,L))));
   highlights+=glint*fall*h*(.44+2.*gloss);
  }
  vec3 col=albedo*(light*(1.-.44*metal)+bounce*metal*.72)+selfLit*texel.rgb;
  col+=highlights*mix(vec3(.012+.094*fresnel),albedo,metal)*(.46+gloss);
  col+=fresnel*(.025*gloss*sky+albedo*.14);
  if(stone>.5&&world.z<11.5&&abs(world.y)<.025){
   // Local reflection on the wine-coloured floor. Project the reflected ray
   // onto the ring of sconces, widening the highlights at a grazing angle.
   vec2 v=normalize(R.xz+vec2(.00001));
   vec2 p=world.xz;
   float q=dot(v,p);
   float t=sqrt(max(.0,q*q-dot(p,p)+129.))-q;
   vec2 hit=p+v*t;
   float h=R.y*t/max(.01,length(R.xz));
   float f=(h-1.38)*.93;
   vec2 v2=hit*.088;
   v2=vec2(v2.x*v2.x-v2.y*v2.y,2.*v2.x*v2.y);
   v2=vec2(v2.x*v2.x-v2.y*v2.y,2.*v2.x*v2.y);
   float lobes=1.-abs(2.*v2.x*v2.y);
   float band=1./(1.+13.*f*f);
   float radius=length(p);
   float rim=min(abs(radius-3.505),min(abs(radius-9.695),abs(radius-5.76)));
   float width=max(.001,fwidth(radius));
   float brass=clamp(min(.025,.0125+.5*width-rim)/width,0.,1.);
   col=col*.73+vec3(.26,.112,.049)*(.05+fresnel)*(.07+.43*band+1.6/(1.+lobes*67.+f*f*2.));
   col=mix(col,vec3(.31,.119,.027),brass*.57);
  }
  col*=exposure;
  col=col*(2.51*col+.03)/(col*(2.43*col+.59)+.14);
  col=mix(col,mist,clamp(dot(eye,eye)*haze,0.,.97));
  gl_FragColor=vec4(sqrt(max(vec3(0.),col)),texel.a*details.z);
 }`;
export function lightweight(scene,renderer,lights){
 const {hemi,sun,crown,rakes,bulbs}=lights;
 const flat=new T.DataTexture(new Uint8Array([255,255,255,255]),1,1);
 flat.needsUpdate=true;
 const col=()=>({value:new T.Color()});
 const shared={sky:col(),ground:col(),sun:col(),mist:col(),glint:col(),haze:{value:0},
  sunDir:{value:new T.Vector3()},exposure:{value:1},spots:{value:Array.from({length:4},()=>new T.Vector4())}};
 const materials=new WeakMap(),meshes=new WeakMap();
 function build(m){
  const shader=new T.ShaderMaterial({
   uniforms:{...shared,stone:{value:m.name==='court_polished'?1:0},st:{value:new T.Vector4()},ink:{value:m.color},selfLit:col(),image:{value:m.map||flat},details:{value:new T.Vector4(m.metalness||0,m.roughness??.78,m.opacity,m.alphaTest)}},
   name:m.name,vertexShader,fragmentShader,side:m.side,depthWrite:m.depthWrite,depthTest:m.depthTest,
   vertexColors:m.vertexColors,blending:m.blending,transparent:m.transparent,forceSinglePass:true,
   polygonOffset:m.polygonOffset,polygonOffsetFactor:m.polygonOffsetFactor,polygonOffsetUnits:m.polygonOffsetUnits
  });
  materials.set(m,shader);return shader
 }
 function replace(o){
  if(!o.isMesh)return;
  let rec=meshes.get(o);
  if(!rec){
   const m=o.material;
   if(!m?.isMeshStandardMaterial&&!m?.isMeshLambertMaterial)return;
   rec={m,shader:materials.get(m)||build(m)};meshes.set(o,rec);
  }
  const {m,shader}=rec,s=shader.uniforms;
  s.selfLit.value.copy(m.emissive).multiplyScalar(m.emissiveIntensity);
  s.details.value.z=m.opacity;
  if(m.map){
   const {offset,repeat}=m.map;s.st.value.set(repeat.x,repeat.y,offset.x,offset.y)
  }
  o.material=shader;
 }
 function restore(o){
  const rec=meshes.get(o);
  if(rec)o.material=rec.m
 }
 let was=false;
 return function(active){
  if(!active){if(was)scene.traverse(restore);was=false;return}
  was=true;
  const s=shared;
  s.sky.value.copy(hemi.color).multiplyScalar(hemi.intensity*.45);
  s.ground.value.copy(hemi.groundColor).multiplyScalar(hemi.intensity*.36);
  s.sun.value.copy(sun.color).multiplyScalar(sun.intensity*.30);
  s.sunDir.value.subVectors(sun.position,sun.target.position).normalize();
  s.exposure.value=renderer.toneMappingExposure;
  s.mist.value.copy(scene.fog.color);s.haze.value=scene.fog.density**2;
  s.glint.value.set(crown.intensity>1?0xffbb78:0xffdfb8);
  const pool=[crown,...rakes,...bulbs].filter(l=>l.intensity>.01);
  const list=crown.intensity>1?[crown,...bulbs]:pool;
  s.spots.value.forEach((v,i)=>{
   const l=list[i];if(!l){v.set(0,0,0,0);return}
   v.set(l.position.x,l.position.y,l.position.z,Math.min(l.intensity,78)*.235)
  });
  scene.traverseVisible(replace);
 };
}

// Short offscreen draw in the actual WebGL context. Only keep a mode flag.
// The first draw warms the pipeline. Do not block the page waiting for the GPU.
export async function preferLightPass(renderer){
 const q=new URLSearchParams(location.search);
 if(q.has('full'))return false;
 if(q.has('fast'))return true;
 const gl=renderer.getContext(),surface=new T.WebGLRenderTarget(416,240);
 const scene=new T.Scene(),camera=new T.Camera(),geo=new T.PlaneGeometry(2,2,100,60);
 const mat=new T.ShaderMaterial({depthTest:false,depthWrite:false,
  vertexShader:`varying vec2 p; void main(){
   vec4 v=instanceMatrix*vec4(position,1.);
   p=uv+v.z;gl_Position=vec4(v.xy,0.,1.);
  }`,
  fragmentShader:`varying vec2 p; void main(){
   vec3 a=vec3(p,.3);
   for(int i=0;i<4;++i)a=normalize(a+vec3(p,float(i)*.15))+.27*a;
   gl_FragColor=vec4(a,1.);
  }`
 });
 const sample=new T.InstancedMesh(geo,mat,6);
 sample.frustumCulled=false;scene.add(sample);
 const matrix=new T.Matrix4();
 for(let i=0;i<6;i++)sample.setMatrixAt(i,matrix.makeTranslation(0,0,i*.01));
 async function draw(){
  const t=performance.now();
  renderer.render(scene,camera);
  const fence=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0);
  gl.flush();
  if(!fence)return Infinity;
  try{
   do{
    await new Promise(resolve=>setTimeout(resolve,3));
    if(gl.clientWaitSync(fence,0,0)!==gl.TIMEOUT_EXPIRED)break;
   }while(performance.now()-t<160);
   return performance.now()-t
  }finally{gl.deleteSync(fence)}
 }
 try{
  renderer.setRenderTarget(surface);
  if(await draw()>=160)return true;
  return await draw()>35;
 }finally{
  renderer.setRenderTarget(null);
  renderer.renderLists.dispose();sample.dispose();mat.dispose();geo.dispose();surface.dispose()
 }
}


// Repeated trim is normally submitted as a single batch. In the light pass
// on slow devices, test instances individually against the lens and the door.
// Restore the full batch immediately so its transforms never become scene state.
export function visibleParts(){
 const cache=new WeakMap(),changed=[];
 const matrix=new T.Matrix4(),sphere=new T.Sphere(),node=new T.Sphere();
 function index(o){
  const m=o.instanceMatrix.array,count=o.count;
  const bounds=new Float32Array(count*4);
  const g=o.geometry;
  if(!g.boundingSphere)g.computeBoundingSphere();
  if(!o.boundingSphere)o.computeBoundingSphere();
  for(let i=0;i<count;i++){
   o.getMatrixAt(i,matrix);
   sphere.copy(g.boundingSphere).applyMatrix4(matrix);
   sphere.center.toArray(bounds,4*i);bounds[4*i+3]=sphere.radius;
  }
  const r={bounds,m:m.slice(),count,colors:o.instanceColor?.array.slice(),o};
  cache.set(o,r);return r
 }
 function restore(){
  for(const {o,count,m,colors} of changed){
   o.count=count;
   if(count===0)continue;
   o.instanceMatrix.array.set(m);o.instanceMatrix.needsUpdate=true;
   if(colors){o.instanceColor.array.set(colors);o.instanceColor.needsUpdate=true}
  }
  changed.length=0;
 }
 function submit(scene,camera,sight,render){
  scene.updateMatrixWorld();
  const e=camera.position;
  const minimum=Math.tan(camera.fov*Math.PI/360)*.010;
  const ex=Math.abs(e.x),side=e.x<0?-1:1,through=ex>11;
  const dx=11-ex;
  // Plane normals for the two side jambs and the upper lintel.
  const right=2.2-e.z,left=-2.2-e.z,top=5.18-e.y;
  const nr=Math.hypot(right,dx),nl=Math.hypot(left,dx),nt=Math.hypot(top,dx);
  function behindWall(x,y,z,r){
   const across=x*side;
   if(ex<4||(through?across+r>=11:across-r<=11))return false;
   const sx=Math.abs(across-ex),dd=Math.abs(dx);
   return (z-e.z)*dd-right*sx>nr*r||left*sx-(z-e.z)*dd>nl*r||(y-e.y)*dd-top*sx>nt*r
  }
  function select(o){
   if(!o.isInstancedMesh||o.count<4||o.geometry.attributes.drift||o.userData.live&&!o.instanceColor)return;
   const item=cache.get(o)||index(o);
   if(!sight.intersectsSphere(node.copy(o.boundingSphere).applyMatrix4(o.matrixWorld)))return;
   const {m,bounds:b,count,colors}=item,dst=o.instanceMatrix.array,col=o.instanceColor?.array;
   const mat=o.matrixWorld.elements,foliage=count>10000&&colors;
   const scale=o.matrixWorld.getMaxScaleOnAxis();
   let k=0;
   for(let i=0;i<count;i++){
    const off=i*4,a=b[off],h=b[off+1],c=b[off+2],r=b[off+3]*scale;
    const x=mat[0]*a+mat[4]*h+mat[8]*c+mat[12],y=mat[1]*a+mat[5]*h+mat[9]*c+mat[13],z=mat[2]*a+mat[6]*h+mat[10]*c+mat[14];
    const d=(x-e.x)**2+(y-e.y)**2+(z-e.z)**2;
    if(r*r<minimum*minimum*d||behindWall(x,y,z,r))continue;
    if(foliage&&d>25&&(i%(d>200?4:2)))continue;
    sphere.center.set(x,y,z);sphere.radius=r;
    if(!sight.intersectsSphere(sphere))continue;
    if(k!==i){
     for(let j=0;j<16;j++)dst[16*k+j]=m[16*i+j];
     if(col)for(let j=0;j<3;j++)col[3*k+j]=colors[3*i+j];
    }
    k++;
   }
   if(k===count)return;
   changed.push(item);o.count=k;
   if(k){
    o.instanceMatrix.needsUpdate=true;
    if(col)o.instanceColor.needsUpdate=true;
   }
  }
  try{scene.traverseVisible(select);render()}finally{restore()}
 }
 return submit
}
