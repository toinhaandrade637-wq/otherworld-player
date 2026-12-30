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
 // Secondary diffuse transport. At the static receivers, splat a short
 // cosine lobe into the adjacent air cells. Stop at shop party walls,
 // the roof and the rear wall. The ferry window separates the two decks.
 const energy=new Float32Array(field.length);
 const wood=[1,.294,.069],stone=[.72,.365,.166],water=[.154,.151,.126];
 for(let k=1;k<nz-1;k++)for(let j=1;j<12;j++)for(let i=1;i<nx-1;i++){
  const id=4*(i+nx*(j+ny*k)),e=field[id+3];
  if(e<.006)continue;
  const x=i*.5-27.75,y=j*.5-1.75,z=k*.5-7.75;
  const shop=Math.round(x/7),dx=Math.abs(x-shop*7);
  const inside=z< -4.5&&shop>=0&&shop<=4;
  const cabin=Math.abs(x)<1.75&&z>3&&z<5.5;
  const deck=cabin||Math.abs(x)<3.5&&z>=2&&z<5.5||x>10.5&&x<24.5&&z>4&&z<6.5;
  const bank=z<0||z>17;
  const wall=inside&&y>0&&y<3.5&&(dx===2.75||z===-7.25||y===3.25);
  const albedo=wall?wood:y===.25&&(bank||deck)?(inside||deck?wood:stone):
    y===-.75&&!bank&&!deck?water:null;
  if(!albedo)continue;
  for(let c=-3;c<=3;c++)for(let b=-3;b<=3;b++)for(let a=-3;a<=3;a++){
   const d=a*a+b*b+c*c;
   if(d>12||i+a<1||i+a>=nx-1||j+b<1||k+c<1||k+c>=nz-1||!wall&&b<0)continue;
   const X=x+.5*a,Y=y+.5*b,Z=z+.5*c;
   if(inside&&(Math.abs(X-shop*7)>=3||Z< -7.5||Y>3.5||Y<0))continue;
   if(cabin&&Z<3)continue;
   if(!inside&&Z< -4.5&&Math.abs(X-7*Math.round(X/7))>=3)continue;
   const off=id+4*(a+nx*(b+ny*c));
   const gain=Math.min(2,e)*.012*(1-d/13)**2;
   for(let q=0;q<3;q++)energy[off+q]+=gain*albedo[q]
  }
 }
 // Diffuse candle return from the flagstones in front of the pawn bay.
 // The skirt of the cabinet blocks the lobe toward the rear wall.
 for(let k=7;k<=11;k++)for(let j=4;j<=6;j++)for(let i=106;i<=117;i++){
  const x=.5*i-27.75,y=.5*j-1.75,z=.5*k-7.75;
  const d=(x-26.83)**2*.78+(z+4.05)**2*1.6+y*y;
  const indirect=.21*Math.max(0,1-d/11)**2/(.93+d);
  const at=4*(i+nx*(j+ny*k));
  energy[at]+=indirect;energy[at+1]+=.52*indirect;energy[at+2]+=.19*indirect
 }
 const indirect=new T.Data3DTexture(Uint8Array.from(energy,v=>Math.round(255*v/(.24+v))),nx,ny,nz);
 indirect.minFilter=indirect.magFilter=T.LinearFilter;indirect.needsUpdate=true;
 const uniforms={bankLight:{value:tex},bankGain:{value:1},bankBounce:{value:indirect},giEnabled:{value:1}};
 const glsl=`
  uniform highp sampler3D bankLight;
  uniform float bankGain;
  uniform float giEnabled;
  uniform highp sampler3D bankBounce;
  vec3 lampBounce(vec3 p){
   vec3 uv=(p+vec3(28.,2.,8.))/vec3(72.,12.,32.);
   // Undo the saturating radiance encoding. The old linear lookup
   // clipped the return precisely where paper lamps meet a dark jamb.
   vec3 e=texture(bankBounce,uv).rgb;
   vec3 band=smoothstep(vec3(0.),vec3(.032),min(uv,1.-uv));
   return min(vec3(.58,.31,.15),.24*e/max(vec3(.01),1.-e))*
          (band.x*band.y*band.z*bankGain*giEnabled);
  }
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
    outgoingLight+=lampBounce(cameraPosition-Vw+.12*Nw)*diffuseColor.rgb*(1.-metalnessFactor);
    #include <opaque_fragment>`)
  }
 });
 return {uniforms,glsl,update(s){uniforms.bankGain.value=s.day?.045:s.closed?.42:1},dispose(){tex.dispose();indirect.dispose()}}
}
