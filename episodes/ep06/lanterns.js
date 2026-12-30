import * as T from 'three';

// Low frequency light from fixed paper lanterns. Bake the irradiance and its
// first directional moment into a half-metre grid. No per-pixel lamp loop.
// Floating hulls, sun and the six nearest task lights are handled separately.
export function lanterns(scene,positions){
 const nx=144,ny=24,nz=64,field=new Float32Array(nx*ny*nz*4);
 const start=[-28,-2,-8],scale=2;
 for(const [x,y,z] of positions){
  if(y<.56||y>10||x< -31||x>47)continue;
  const a=(x-start[0])*scale-.5,b=(y-start[1])*scale-.5,c=(z-start[2])*scale-.5;
  const power=(z>14?1.74:z<1?1.09:1.33)*(y>4?.72:1);
  for(let k=Math.max(0,Math.ceil(c-8));k<nz&&k<=c+8;k++)
   for(let j=Math.max(0,Math.ceil(b-8));j<ny&&j<=b+8;j++)
    for(let i=Math.max(0,Math.ceil(a-8));i<nx&&i<=a+8;i++){
     const u=(a-i)/scale,v=(b-j)/scale,w=(c-k)/scale;
     const r2=u*u+v*v+w*w;if(r2>=16)continue;
     const fall=power*(1-r2/16)**2/(.23+r2)*(v>0?1:.73);
     const index=4*(i+j*nx+k*nx*ny),f=fall/Math.sqrt(.01+r2);
     field[index]+=f*u;field[index+1]+=f*v;field[index+2]+=f*w;field[index+3]+=fall
    }
 }
 const bytes=new Uint8Array(field.length);
 for(let i=0;i<field.length;i+=4){
  const e=field[i+3],unit=126/Math.max(e,.0001);
  for(let a=0;a<3;a++)bytes[i+a]=128+field[i+a]*unit;
  bytes[i+3]=Math.round(255*e/(e+1))
 }
 const tex=new T.Data3DTexture(bytes,nx,ny,nz);
 tex.minFilter=tex.magFilter=T.LinearFilter;tex.needsUpdate=true;
 const uniforms={bankLight:{value:tex},bankGain:{value:1}};
 const glsl=`
  uniform highp sampler3D bankLight;
  uniform float bankGain;
  vec4 lanternField(vec3 p){
   vec3 uv=(p+vec3(28.,2.,8.))/vec3(72.,12.,32.);
   vec4 data=texture(bankLight,uv);
   vec3 edge=smoothstep(vec3(0.),vec3(.035),min(uv,1.-uv));
   return vec4((data.xyz-vec3(.50196))*2.02,bankGain*edge.x*edge.y*edge.z*data.a/(1.016-data.a));
  }
  vec3 lampDiffuse(vec4 lamp,vec3 n){
   return vec3(1.,.383,.117)*lamp.w*(.095+.52*max(0.,dot(n,lamp.xyz)));
  }
`;
 const seen=new Set();
 scene.traverse(o=>{
  const m=o.material;
  if(!m?.isMeshStandardMaterial||m.transparent||seen.has(m))return;
  seen.add(m);
  const program=m.onBeforeCompile,cache=m.customProgramCacheKey();
  m.customProgramCacheKey=()=>cache+'|paperlight';
  m.onBeforeCompile=function(g,r){
   program.call(this,g,r);Object.assign(g.uniforms,uniforms);
   // Use the final, normal-mapped surface. Derive world position from view
   // position, including instances, so the light stays put during pans.
   g.fragmentShader=glsl+g.fragmentShader.replace('#include <opaque_fragment>',`
    vec3 Nw=inverseTransformDirection(normal,viewMatrix);
    vec3 Vw=(vec4(vViewPosition,0.)*viewMatrix).xyz;
    vec4 glowField=lanternField(cameraPosition-Vw);
    vec3 localLight=lampDiffuse(glowField,Nw);
    float gloss=1.-roughnessFactor;
    vec3 reflected=reflect(-normalize(Vw),Nw);
    float glossPoint=pow(clamp(dot(reflected,glowField.xyz),0.,1.),6.+gloss*49.);
    outgoingLight+=localLight*(diffuseColor.rgb*(1.-.79*metalnessFactor)+
       glossPoint*gloss*mix(vec3(.105),diffuseColor.rgb*.85,metalnessFactor));
    #include <opaque_fragment>`)
  }
 });
 return {uniforms,glsl,update(s){uniforms.bankGain.value=s.day?.045:s.closed?.42:1},dispose(){tex.dispose()}}
}
