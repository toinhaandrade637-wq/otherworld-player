// A single shaded pass for machines that rasterize in software.
// Same transforms, textures, animated parts, walk surfaces and depth test.
import * as T from 'three';
const vertexShader=`
 varying vec2 coords;
 #ifdef SEPARATE_GLOW
 varying vec2 glowUV;
 #endif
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
  #ifdef SEPARATE_GLOW
   glowUV=uv;
  #endif
  dir=normalize(normalMatrix*n)*mat3(viewMatrix);
  world=(modelMatrix*p).xyz;
  gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
 }`;
const fragmentShader=`
 varying vec2 coords;
 #ifdef SEPARATE_GLOW
 varying vec2 glowUV;
 #endif
 varying vec3 world,dir,tint;
 uniform vec3 ink,selfLit,sky,ground,sun,sunDir,mist,glint;
 uniform vec4 spots[4],details;
 uniform sampler2D image;
 #ifdef SCALE_NORMAL
 uniform sampler2D relief;
 #endif
 #ifdef SEPARATE_GLOW
 uniform sampler2D emission;
 #endif
 float strip(float d,float w,float px){
  return clamp(min(2.*w,w+.5*px-abs(d))/px,0.,1.);
 }
 uniform float haze,exposure,stone;
 void main(){
  vec4 texel=texture2D(image,coords);
  if(texel.a<details.w)discard;
  vec3 albedo=ink*tint*texel.rgb;
  vec3 N=normalize(dir)*(gl_FrontFacing?1.:-1.);
  #ifdef SCALE_NORMAL
   // Follow the half turn in the reduced pass, too. Compute the local
   // basis per pixel so the UV seam needs no additional vertex buffer.
   vec3 a=cross(dFdy(world),N),b=cross(N,dFdx(world));
   vec2 dx=dFdx(coords),dy=dFdy(coords);
   vec3 T=a*dx.x+b*dy.x,B=a*dx.y+b*dy.y;
   vec3 map=texture2D(relief,coords).xyz*2.-1.;
   N=normalize(N*map.z+.825*(T*map.x*inversesqrt(dot(T,T)+1e-22)
                            +B*map.y*inversesqrt(dot(B,B)+1e-22)));
  #endif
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
  vec3 col=albedo*(light*(1.-.44*metal)+bounce*metal*.72);
  #ifdef SEPARATE_GLOW
   col+=selfLit*texture2D(emission,glowUV).rgb;
  #else
   col+=selfLit*texel.rgb;
  #endif
  col+=highlights*mix(vec3(.012+.094*fresnel),albedo,metal)*(.46+gloss);
  col+=fresnel*(.025*gloss*sky+albedo*.14);
  #ifdef WARM_GOLD
   // Broad neutral reflections keep the red velvet bounce out of the
   // highlights. Two soft strips follow the changing plane of the metal.
   float band=abs(dot(R,vec3(.74,.54,-.4)));
   float rim=abs(dot(R,vec3(-.26,.38,.888)));
   float box=.45*pow(band,12.)+.29*pow(rim,16.);
   float edge=pow(max(R.y,0.),4.)+.36*pow(max(0.,dot(R,vec3(.93,.36,.065))),14.);
   col=col*vec3(.95,1.027,1.3)+albedo*(vec3(.135,.205,.39)+box);
   col+=vec3(1.,.88,.76)*box*(.108+.27*fresnel)*metal;
   col+=vec3(1.,.765,.54)*edge*metal*(.186+.62*fresnel);
   col+=albedo.r*vec3(.0,.003,.022);
  #endif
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
   // Carry the same inlay dimensions as the full pass. Integrate thin
   // lines over a pixel so distant pairs merge instead of flashing.
   float radius=length(p);
   float dr=max(.0001,fwidth(radius)),px=max(.0001,length(fwidth(p))*.62);
   float a=atan(p.y,p.x+.000001)/6.28318531;
   float rim=max(strip(abs(radius-3.505)-.024,.008,dr),strip(abs(radius-9.695)-.03,.011,dr));
   rim=max(rim,max(strip(radius-10.4,.012,dr),strip(radius-5.76,.009,dr)));
   float cuts=(fract(a*32.+.5)-.5)*radius*.19634954;
   float recess=strip(cuts,.006,px)*step(3.505,radius)*step(radius,10.4);
   float star=abs(fract(a*8.+.5)-.5)*radius*.78539816;
   float knot=min(abs(star-(radius-5.76)*.079),abs(star-(9.66-radius)*.079));
   rim=max(rim,strip(knot,.009,px)*step(5.76,radius)*step(radius,9.66));
   float vein=clamp(texel.r*3.,.0,1.);
   float pool=(.62+.47*vein)/(1.+lobes*80.+f*f*2.5);
   float shade=smoothstep(.0,.62,length(max(abs(p)-vec2(1.13,2.11),vec2(.0))));
   col=col*(.71-.25*recess)+vec3(.32,.136,.067)*(.08+fresnel)*(.042+2.2*pool);
   col=mix(col,vec3(.34,.144,.056),rim*.72)*(.42+.58*shade);
  }
  #ifdef ORB_GLASS
   // Thin, clear centre and bright grazing angles. The miniature behind
   // the front surface remains actual geometry in both quality modes.
   float sparkle=pow(max(0.,dot(R,sunDir)),56.);
   float arc=smoothstep(.91,.985,R.y);
   col=col*.64+vec3(.52,.69,.55)*fresnel+vec3(1.,.89,.61)*(.76*arc+3.5*sparkle);
   texel.a=clamp(.17+.76*fresnel+.56*arc+sparkle,0.,1.)/details.z;
  #endif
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
  // The gramophone has an independent, non-repeating throat gradient.
  const separate=m.emissiveMap&&m.map!==m.emissiveMap;
  const shader=new T.ShaderMaterial({
   defines:separate?{SEPARATE_GLOW:1}:m.name==='garden_orb'?{ORB_GLASS:1}:{},
   uniforms:{...shared,emission:{value:m.emissiveMap||flat},stone:{value:m.name==='court_polished'?1:0},st:{value:new T.Vector4()},ink:{value:m.color},selfLit:col(),image:{value:m.map||flat},details:{value:new T.Vector4(m.metalness||0,m.roughness??.78,m.opacity,m.alphaTest)}},
   name:m.name,vertexShader,fragmentShader,side:m.side,depthWrite:m.depthWrite,depthTest:m.depthTest,
   vertexColors:m.vertexColors,blending:m.blending,transparent:m.transparent,forceSinglePass:true,
   polygonOffset:m.polygonOffset,polygonOffsetFactor:m.polygonOffsetFactor,polygonOffsetUnits:m.polygonOffsetUnits
  });
  if(m.userData.gold){
   shader.defines.WARM_GOLD=1;
   if(m.normalMap){shader.defines.SCALE_NORMAL=1;shader.uniforms.relief={value:m.normalMap}}
  }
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
   if(!o.isInstancedMesh||!o.frustumCulled||o.count<4||o.geometry.attributes.drift||o.userData.live&&!o.instanceColor)return;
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
