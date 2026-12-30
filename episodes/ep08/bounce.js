// Static diffuse returns in world metres. Animated actors receive both
// bounces without being baked into the empty scene.
const fields08={};
async function loadFields08(){
 if(renderer.cpu)return;
 const loader=new THREE.TextureLoader();
 await Promise.all(['class','station'].flatMap(id=>{
  const f=fields08[id]={};
  return ['bounce','secondary','floor'].map(async k=>{
   try{
    const t=await loader.loadAsync('lighting/'+id+'-'+k+'.png?v=71');
    t.flipY=false;t.colorSpace=THREE.NoColorSpace;t.generateMipmaps=false;
    t.minFilter=t.magFilter=THREE.LinearFilter;t.needsUpdate=true;
    f[k]=t
   }catch(e){console.warn('未能加载间接照明',id,k)}
  })
 }))
}
const ambientHeader08=`
 uniform sampler2D lightField08,secondField08,groundField08;
 uniform vec4 fieldRect08;
 uniform vec3 lightMode08;
 uniform float indirect08;
 vec4 volume08(sampler2D field,vec3 uv){
  float y=clamp(uv.y*36.-.5,0.,35.);
  vec2 layers=vec2(floor(y),min(35.,floor(y)+1.));
  vec2 xz=clamp(uv.xz,vec2(.005),vec2(.995));
  vec2 u=(mod(layers,6.)+xz.x)/6.;
  vec2 v=(floor(layers/6.)+xz.y)/6.;
  vec4 p=mix(texture2D(field,vec2(u.x,v.x)),texture2D(field,vec2(u.y,v.y)),fract(y));
  return vec4(p.rgb*p.rgb,clamp(p.a*2.-1.,0.,1.));
 }
`;
const bounceLight08=`
 {
  vec3 wp=cameraPosition-(vec4(vViewPosition,0.)*viewMatrix).xyz;
  vec3 wn=inverseTransformDirection(normal,viewMatrix);
  vec3 face=wp+wn*.118;
  vec3 uv=vec3((face.x-fieldRect08.x)/fieldRect08.z,face.y/4.5,(face.z-fieldRect08.y)/fieldRect08.w);
  float w=1.-smoothstep(.47,.514,max(max(abs(uv.x-.5),abs(uv.z-.5)),abs(uv.y-.49)*.92));
  if(w>.0){
   vec4 first=volume08(lightField08,uv),second=volume08(secondField08,uv);
   float openAir=min(1.,second.a*2.28);
   float night=lightMode08.y,room=lightMode08.x;
   float onFloor=(1.-smoothstep(.006,.027,abs(wp.y)))*smoothstep(.68,.97,wn.y);
   float ground=onFloor>0.?texture2D(groundField08,(wp.xz-fieldRect08.xy)/fieldRect08.zw).r:1.;
   float nearOcclusion=mix(smoothstep(.15,.94,first.a),ground,onFloor);
   float shade=.42+.64*nearOcclusion;
   float deck=smoothstep(-3.30,-2.85,wp.z)*(1.-room);
   // Keep sky irradiance, occlusion and floor contacts identical in both takes.
   float daylight=1.-night;
   vec3 fill=vec3(.763,.858,1.19)*openAir*(1.-.34*wn.y);
   vec3 lift=vec3(.58+.22*room-.12*deck)+daylight*fill*.72;
   lift+=night*vec3(.23,.211,.208);
   reflectedLight.indirectDiffuse*=mix(vec3(1.),lift*shade,w);
   reflectedLight.indirectSpecular*=mix(1.,.51+.53*nearOcclusion,w);
   reflectedLight.directDiffuse*=mix(1.,.83+.19*nearOcclusion,w);
   // The Embree estimates are linear and per unit solar irradiance.
   // Apply the sun colour and receiving Lambertian albedo only once.
   vec3 sunRGB=mix(vec3(1.,.87137,.67244),vec3(1.,.87137,.70110),room);
   vec3 energy=sunRGB*(lightMode08.z*RECIPROCAL_PI)*material.diffuseColor;
   vec3 returns=(first.rgb+second.rgb)*energy;
   reflectedLight.indirectDiffuse+=returns*(indirect08*daylight*w*shade);
   // The irradiance probe sees open sky on both sides of the room.
   // The gallery, unlike the left aperture, is covered. Account for the
   // diminishing solid angle of visible sky with distance from the window.
   float covered=room*daylight*w*smoothstep(-4.96,4.92,wp.x);
   float low=1.-smoothstep(.75,3.37,wp.y);
   reflectedLight.indirectDiffuse*=1.-covered*(.174+.454*low);
   reflectedLight.indirectSpecular*=1.-covered*.366;
   float seam=1.-smoothstep(.012,.88,ground);
   reflectedLight.indirectDiffuse*=1.-.29*seam*onFloor*w;
  }
 }
`;
function lightStage08(){
 const id=roomID,f=fields08[id],bay=id==='class',night=layout.sky==='night';
 const hemi=world.children.find(o=>o.isHemisphereLight);
 if(bay||id==='station'){
  if(!night){
   sun.color.set(bay?'#fff0da':'#fff0d6');
   sun.intensity=bay?6.62:6.35;
   hemi.color.set(bay?'#deebff':'#d9e9ff');hemi.groundColor.set('#fff1e3');
   hemi.intensity=bay?.758:.531;
   scene.environmentIntensity=bay?.681:.455;
   if(scene.fog)scene.fog.density=bay?.008:.0029;
  }else{
   hemi.color.set('#94baff');hemi.groundColor.set('#d8bfa9');hemi.intensity=.76;
   sun.intensity=1.39;scene.environmentIntensity=.436;
  }
 }else if(id==='life0'){
  hemi.intensity*=.74;scene.environmentIntensity*=.69
 }else if(id==='life5'&&!night){
  hemi.color.set('#c6deff');hemi.groundColor.set('#ceac94');
  hemi.intensity=1.04;scene.environmentIntensity=.335;
  if(scene.fog)scene.fog.color.set('#c3bfcb')
 }
 if(renderer.cpu||!f?.bounce||!f.secondary||!f.floor)return;
 const rect=bay?new THREE.Vector4(-7,-5.5,14,14.5):new THREE.Vector4(-11,-7.5,34,17);
 const mode=v3(bay?1:0,night?1:0,sun.intensity);
 const seen=new Set();
 world.traverse(o=>{
  const m=o.material;
  if(!o.isMesh||!m?.isMeshStandardMaterial||m.transparent||seen.has(m))return;
  seen.add(m);
  const prior=m.onBeforeCompile,key=m.customProgramCacheKey();
  m.customProgramCacheKey=()=>key+'-diffuse08x2'+(m.userData.below?'cloud':'');
  m.onBeforeCompile=function(s,r){
   prior.call(this,s,r);
   if(m.userData.below)beneathCloud08(s);
   Object.assign(s.uniforms,{lightField08:{value:f.bounce},secondField08:{value:f.secondary},
    groundField08:{value:f.floor},indirect08,
    fieldRect08:{value:rect},lightMode08:{value:mode}});
   s.fragmentShader=ambientHeader08+s.fragmentShader.replace('#include <aomap_fragment>',bounceLight08+'\n#include <aomap_fragment>');
  }
 })
}
