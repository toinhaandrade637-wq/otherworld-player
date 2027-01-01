// Portrait lighting in linear radiance. The auxiliary attachment contains
// diffuse illumination with a partial pigment term. A negative alpha stores view-space
// depth in metres, leaving ordinary clear colours and non-skin draws unmarked.
import * as T from '../r8/three.js'

function kind(mesh,material){
 if(!material.isMeshStandardMaterial||material.transparent)return 'other'
 if(mesh.name.startsWith('Face_')||mesh.name==='Tarsal folds')return 'face'
 if(mesh.name==='Helix · antihelix'||mesh.name.startsWith('颈肩')||
    material.name==='手臂 · 肤色'||material.name==='dermis')return 'skin'
 return 'other'
}

// Integrate a mixture of a shallow and a deeper exponential transport profile
// over non-uniform intervals, in millimetres. The last interval includes the
// tail. Only the diffuse light is redistributed, and the three integrals are 1.
const offsets=[0,.18,.43,.79,1.31,2.08,3.24,4.75]
const weights=offsets.map((r,i)=>{
 const lo=i?(r+offsets[i-1])*.5:0
 const hi=i+1<offsets.length?(r+offsets[i+1])*.5:Infinity
 const mass=l=>Math.exp(-lo/l)-Math.exp(-hi/l)
 return new T.Vector3(...[1.22,.46,.265].map((l,j)=>
  (.26*mass([.19,.12,.09][j])+.74*mass(l))/(i?2:1)))
})

const vertexShader=`
 varying vec2 st;
 void main(){
  st=position.xy*.5+.5;
  gl_Position=vec4(position.xy,0.,1.);
 }`

const fragmentShader=`
 varying vec2 st;
 uniform sampler2D layer;
 uniform sampler2D beauty;
 uniform sampler2D directSkin;
 uniform vec2 axis;
 uniform float offsetMM[COUNT];
 uniform vec3 mass[COUNT];

 vec3 transport(vec4 center) {
  // The camera projection converts one millimetre at this depth to UV.
  vec2 uvStep=axis/max(.025,-center.a);
  vec3 numerator=center.rgb*mass[0];
  vec3 denominator=mass[0];
  for(int i=1;i<COUNT;i++){
   float radius=offsetMM[i];
   vec2 jump=uvStep*radius;
   for(int side=-1;side<=1;side+=2){
    vec4 tap=textureLod(layer,st+jump*float(side),0.);
    // A change in view depth increases the path through tissue. Suppress
    // distant surfaces as well as occluders even if both are skin.
    float dz=(tap.a-center.a)*1000.;
    float width=.84+.58*radius;
    vec3 w=mass[i]*exp2(-dz*dz/(width*width))*float(tap.a<0.);
    numerator+=tap.rgb*w;
    denominator+=w;
   }
  }
  return numerator/denominator;
 }

 void main(){
  ivec2 p=ivec2(gl_FragCoord.xy);
  vec4 local=texelFetch(layer,p,0);
  #ifdef PRESENT
   vec4 sceneLight=texelFetch(beauty,p,0);
   if(local.a<0.){
    // At entry and exit the light crosses the epidermis. Recover the
    // exit factor from the unfiltered layers (bounded where highlights
    // or MSAA coverage affect their ratio). Preserve local reflections.
    vec3 raw=texelFetch(directSkin,p,0).rgb;
    vec3 exitTint=clamp(sceneLight.rgb/max(raw,vec3(.004)),vec3(.2),vec3(.94));
    vec3 change=(transport(local)-raw)*exitTint;
    sceneLight.rgb+=.78*clamp(change,-sceneLight.rgb*.34,sceneLight.rgb*.4+.008);
   }
   #ifdef BEFORE_LENS
    gl_FragColor=sceneLight;
   #else
   // Resolve in linear space. Tone map straight colour once, then return
   // to the canvas's alpha convention for compositing over the room.
   gl_FragColor=vec4(max(sceneLight.rgb,vec3(0.))/max(sceneLight.a,1.e-6),sceneLight.a);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
   #include <premultiplied_alpha_fragment>
   #endif
  #else
   gl_FragColor=local.a<0.?vec4(transport(local),local.a):vec4(0.);
  #endif
 }`

// Thin lens in metres. With a vertical 24 mm gate the active focal length
// comes from the camera projection. The signed circle of confusion is zero
// at the eye plane. Light is integrated in linear premultiplied form.
const objective=`
 varying vec2 st;
 uniform sampler2D radiance;
 uniform sampler2D zBuffer;
 uniform vec4 optics; // near, far, focus and axial aperture scale (pixels)
 float rangeAt(vec2 uv){
   float d=textureLod(zBuffer,uv,0.).r;
   return optics.x*optics.y/mix(optics.y,optics.x,d);
 }
 float radius(float z){
   return min(5.2,abs(z-optics.z)/max(z,.001)*optics.w);
 }
 void main(){
   vec2 texel=1./vec2(textureSize(radiance,0));
   float z=rangeAt(st);
   float r=radius(z);
   vec4 sum=textureLod(radiance,st,0.);
   float mass=1.;
   if(r>.25&&z<.999*optics.y){
     // Fermat disc. Stop a foreground edge from bleeding into a different focal plane.
     vec2 d=vec2(1.,0.);
     for(int i=0;i<12;i++){
       vec2 offset=d*sqrt((float(i)+.53)/12.);
       vec2 uv=st+offset*texel*r;
       float sampleZ=rangeAt(uv);
       float cover=smoothstep(-.45,.35,radius(sampleZ)-length(offset)*r);
       float w=sampleZ<z-.005?cover:1.;
       sum+=w*textureLod(radiance,uv,0.);
       mass+=w;
       d=mat2(-.737369,.67549,-.67549,-.737369)*d;
     }
   }
   sum/=mass;
   gl_FragColor=vec4(max(sum.rgb,vec3(0.))/max(sum.a,1.e-6),sum.a);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
   // Sub-code-value dither avoids a hard edge on soft halftones.
   vec2 pixel=gl_FragCoord.xy;
   float noise=fract(52.982*fract(.06711056*pixel.x+.00583715*pixel.y));
   gl_FragColor.rgb+=(noise-.5)*(.009*sum.a);
   #include <premultiplied_alpha_fragment>
 }`

function separate(shader,tag,transparent){
 // Transparent occluders attenuate the underlying diffuse radiance using
 // the same source alpha as the scene colour.
 let data=transparent?'vec4(0.,0.,0.,gl_FragColor.a)':'vec4(0.)'
 if(tag!=='other'){
  // Divide out the exit pigment and micro-occlusion before transport.
  // Keep an absorbance floor in deep shadows and near nostrils.
  const light='totalDiffuse * inversesqrt(max(diffuseColor.rgb,vec3(.04)))'
  data='vec4('+light+',-vViewPosition.z)'
  if(tag==='face'){
   if(shader.fragmentShader.includes('varying vec4 skinCoord;'))
    data='vec4(('+light+')/max(cavity,.6),-vViewPosition.z)'
   // Rest coordinates in the head's own millimetre frame follow morphs.
   // The mouth is painted on the same material as the cheek.
   shader.vertexShader='varying vec3 restMM;\n'+shader.vertexShader.replace(
    '#include <begin_vertex>','#include <begin_vertex>\nrestMM=position;')
   shader.fragmentShader='varying vec3 restMM;\n'+shader.fragmentShader
   data=`(restMM.z>37. && length((restMM.xy+vec2(0.,49.))/vec2(28.,11.))<1.)
      ?vec4(0.):${data}`
  }
 }
 shader.fragmentShader='layout(location=1) out highp vec4 dermis;\n'+
  shader.fragmentShader.replace('#include <tonemapping_fragment>',
   `dermis=${data};\n#include <tonemapping_fragment>`)
}

export function createDiffusion(renderer){
 const plain=(scene,camera)=>renderer.render(scene,camera)
 if(!renderer.extensions.has('EXT_color_buffer_float'))return {render:plain,dispose(){}}
 const gl=renderer.getContext(),options=gl.getContextAttributes()
 const limit=Math.min(renderer.capabilities.maxTextureSize,gl.getParameter(gl.MAX_RENDERBUFFER_SIZE))
 const samples=options.antialias?gl.getInternalformatParameter(gl.RENDERBUFFER,gl.RGBA16F,gl.SAMPLES):[]
 const msaa=samples.includes(2)?2:samples.includes(4)?4:0
 const frame=new T.WebGLRenderTarget(1,1,{count:2,type:T.HalfFloatType,resolveDepthBuffer:true})
 frame.depthTexture=new T.DepthTexture(1,1,T.UnsignedIntType)
 const linear=new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType,depthBuffer:false})
 const horizontal=new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType,depthBuffer:false})
 const size=new T.Vector2(),camera2D=new T.OrthographicCamera()
 const triangle=new T.BufferGeometry()
 triangle.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3))
 function pass(present,beforeLens=false){
  const uniforms={axis:{value:new T.Vector2()},offsetMM:{value:offsets},mass:{value:weights},
   layer:{value:present?horizontal.texture:frame.textures[1]}}
  if(present){
   uniforms.beauty={value:frame.texture}
   uniforms.directSkin={value:frame.textures[1]}
  }
  return new T.ShaderMaterial({uniforms,vertexShader,fragmentShader,
   defines:{COUNT:offsets.length,...(present?{PRESENT:1}:{}),...(beforeLens?{BEFORE_LENS:1}:{})},
   depthTest:false,depthWrite:false,blending:T.NoBlending,toneMapped:present,
   premultipliedAlpha:present&&options.premultipliedAlpha})
 }
 const across=pass(false),finish=pass(true),screen=new T.Mesh(triangle,across)
 const lit=pass(true,true),optics=new T.Vector4()
 const lens=new T.ShaderMaterial({
  vertexShader,fragmentShader:objective,depthTest:false,depthWrite:false,blending:T.NoBlending,
  uniforms:{radiance:{value:linear.texture},zBuffer:{value:frame.depthTexture},optics:{value:optics}},
  toneMapped:true,premultipliedAlpha:options.premultipliedAlpha
 })
 const eye=new T.Vector3(),other=new T.Vector3()
 screen.frustumCulled=false

 // Chain the existing studio and face hooks, retaining their program keys.
 // Release references when actors leave the viewer or the effect is removed.
 const restore=new Map()
 function attach(mesh,m){
  if(restore.has(m))return
  const tag=kind(mesh,m),compile=m.onBeforeCompile,cache=m.customProgramCacheKey
  const key=m.customProgramCacheKey()+'|diffusion:'+tag
  m.onBeforeCompile=function(shader,context){
   compile.call(this,shader,context)
   separate(shader,tag,this.transparent)
  }
  m.customProgramCacheKey=()=>key
  m.needsUpdate=true
  function reset(){
   m.onBeforeCompile=compile;m.customProgramCacheKey=cache;m.needsUpdate=true
   m.removeEventListener('dispose',reset);restore.delete(m)
  }
  m.addEventListener('dispose',reset);restore.set(m,reset)
 }

 function render(scene,camera){
  if(scene.overrideMaterial||!camera.isPerspectiveCamera||renderer.getRenderTarget()||
     scene.background?.isTexture||gl.isContextLost())return plain(scene,camera)
  renderer.getDrawingBufferSize(size)
  if(size.x<1||size.y<1||size.x>limit||size.y>limit||size.x*size.y>3840*2160)return plain(scene,camera)
  let custom=false,skin=false
  function visit(mesh,m){
   // Custom fragment outputs may not write the required second attachment.
   if(m.isShaderMaterial){custom=true;return}
   if(kind(mesh,m)!=='other')skin=true
   attach(mesh,m)
  }
  scene.traverseVisible(mesh=>{
   if(!mesh.material)return
   if(Array.isArray(mesh.material))mesh.material.forEach(m=>visit(mesh,m))
   else visit(mesh,mesh.material)
  })
  if(!skin||custom)return plain(scene,camera)
  // Bound multisample storage for large portrait canvases. The diffusion
  // targets retain the requested native drawing-buffer resolution up to 4K.
  frame.samples=size.x*size.y*msaa<=6700000?msaa:0
  frame.setSize(size.x,size.y);horizontal.setSize(size.x,size.y)
  const projection=camera.projectionMatrix.elements
  across.uniforms.axis.value.set(.0005*projection[0],0)
  finish.uniforms.axis.value.set(0,.0005*projection[5])
  try{
   renderer.setRenderTarget(frame)
   renderer.render(scene,camera)
   renderer.setRenderTarget(horizontal)
   screen.material=across
   renderer.render(screen,camera2D)
  }finally{renderer.setRenderTarget(null)}
  const left=scene.getObjectByName('Eye.L'),right=scene.getObjectByName('Eye.R')
  const f=.012*projection[5]
  const focus=left&&right?-left.getWorldPosition(eye).lerp(right.getWorldPosition(other),.5).applyMatrix4(camera.matrixWorldInverse).z:0
  if(focus>f+.01&&focus/projection[5]<.32&&size.x*size.y<=4200000){
   linear.setSize(size.x,size.y)
   optics.set(camera.near,camera.far,focus,size.y*f*f/(2*.024*4.*(focus-f)))
   try{
    renderer.setRenderTarget(linear)
    screen.material=lit
    renderer.render(screen,camera2D)
   }finally{renderer.setRenderTarget(null)}
   screen.material=lens
  }else screen.material=finish
  renderer.render(screen,camera2D)
 }
 function dispose(){
  restore.forEach(reset=>reset())
  triangle.dispose();across.dispose();finish.dispose()
  frame.dispose();horizontal.dispose();linear.dispose();lit.dispose();lens.dispose()
 }
 return {render,dispose}
}
