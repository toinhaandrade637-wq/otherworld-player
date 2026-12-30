import * as T from 'three';
// A cheaper vertex-light pass for mobile and software rasterizers. Uses original
// geometry, albedo, emissive windows and the same water plane, no shadow atlas.
export function speed(scene,bounce){
 const links=[],pairs=new Map(),white=new T.Texture(),day={value:0},mist={value:0};
 let on=false;
 scene.traverse(o=>{
  const m=o.material;
  if(!m?.isMeshStandardMaterial||m.transparent||m.userData.quay)return;
  if(!pairs.has(m)){
   const uniforms={...bounce.uniforms,day,mist,albedo:{value:m.color},em:{value:m.emissive},strength:{value:m.emissiveIntensity},
     fogTint:{value:scene.fog.color},map:{value:m.map||white},shine:{value:(1-m.roughness)*.25+m.metalness*.61}};
   const alt=new T.ShaderMaterial({side:m.side,uniforms,vertexColors:m.vertexColors,
    defines:m.map?{TEX:1}:{},
    vertexShader:bounce.glsl+`
    uniform float day,mist,shine;
    uniform vec3 albedo;
    varying vec3 C;
    varying vec3 H;
    varying vec2 U;
    varying float F;
    void main(){
     vec4 v=vec4(position,1.);vec3 n=normal;
     #ifdef USE_INSTANCING
      v=instanceMatrix*v;
      mat3 R=mat3(instanceMatrix);
      n=R*(n/vec3(dot(R[0],R[0]),dot(R[1],R[1]),dot(R[2],R[2])));
     #endif
     vec3 w=(modelMatrix*v).xyz; n=normalize(vec3(vec4(normalMatrix*n,0.)*viewMatrix));
     vec3 e=cameraPosition-w;
     vec3 sun=normalize(vec3(-25.,29.,13.)),l=vec3(clamp(floor(w.x/7.+.5),0.,4.)*7.,2.34,-4.06)-w;
     vec3 base=mix(vec3(.084,.119,.18),vec3(.64,.635,.55),day)*(.9+.27*n.y);
     base+=max(0.,dot(n,sun))*mix(vec3(.082,.132,.186),vec3(1.16,1.,.7),day);
     vec3 p=vec3(1.,.407,.136)*(max(0.,dot(normalize(l),n))+.144)*mix(1.89,.57,day)/(.35+dot(l,l));
     vec3 gate=vec3(-10.,4.,8.6)-w;p+=(1.-day)*vec3(1.,.51,.22)*7.3/ (2.+dot(gate,gate));
     vec3 cool=vec3(28.32,3.031,-6.461)-w;
     p+=(1.-day)*vec3(.17,.68,1.)*3.85/(1.+dot(cool,cool));
     vec3 lamp=vec3(22.86,-.03,11.72)-w;
     p+=(1.-day)*vec3(1.,.42,.16)*.8/(.275+dot(lamp,lamp));
     C=albedo*(base+p+lampDiffuse(lanternField(w),n)+lampBounce(w+.12*n));
     #ifdef USE_COLOR
      C*=color;
     #endif
     H=shine*(p*.65+base*.3)*pow(max(0.,dot(normalize(e),reflect(-normalize(l),n))),10.);
     U=uv;F=1.-exp(-dot(e,e)*mist*mist);
     gl_Position=projectionMatrix*modelViewMatrix*v;
    }`,
    fragmentShader:`
    varying vec3 C;varying vec3 H;varying vec2 U;varying float F;
    uniform vec3 fogTint,em;uniform float strength;uniform sampler2D map;
    void main(){
     vec3 c=C+em*strength;
     #ifdef TEX
      vec4 sampleColor=texture2D(map,U);if(sampleColor.a<.34)discard;c*=sampleColor.rgb;
     #endif
     gl_FragColor=vec4(mix(c+H,fogTint,F),1.);
     #include <tonemapping_fragment>
     #include <colorspace_fragment>
    }`});
   pairs.set(m,alt)
  }
  links.push([o,m,pairs.get(m)])
 });
 return (enable,isDay)=>{
  if(on!==enable){for(const [o,m,alt] of links)o.material=enable?alt:m;on=enable}
  if(enable){day.value=Number(isDay);mist.value=scene.fog.density;
   for(const [m,a] of pairs)a.uniforms.strength.value=m.emissiveIntensity}
 }
}
