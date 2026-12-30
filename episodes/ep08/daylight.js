// Radiance is separate from the display sky. Preserve the brightness of the window
// strips and the sun in metal reflections without clipping the backplate to white.
const probes08=new Map();
function radiance08(mode){
 if(renderer.cpu)return scene.background;
 if(probes08.has(mode))return probes08.get(mode);
 const w=512,h=256,texels=new Uint16Array(w*h*4);
 const c=document.createElement('canvas');c.width=w;c.height=h;
 const g=c.getContext('2d');g.drawImage(skyTexture(mode).image,0,0,w,h);
 const src=g.getImageData(0,0,w,h).data;
 for(let j=0;j<h;j++){
  const phi=(.5-(j+.5)/h)*PI,dy=Math.sin(phi),rad=Math.cos(phi);
  for(let i=0;i<w;i++){
   const a=((i+.5)/w-.5)*PI*2,dx=rad*Math.cos(a),dz=rad*Math.sin(a);
   const dot=mode==='dusk'?-.185*dx+.095*dy-.978*dz:-.743*dx+.358*dy-.565*dz;
   const low=clamp(.52+2.65*dy,.04,1);
   // Below the sill the probe sees the shaded platform and its horizon band.
   const band=dy<-.24?.145+.067*Math.sin(a*4):dy<-.046?.076:.53+.24*low;
   const skylight=mode==='night'?.02:Math.pow(clamp(dot,0,1),4100)*180+Math.pow(clamp(dot,0,1),52)*2.45;
   const reflection=(Math.abs(dy-.215)<.029&&Math.cos(a*3.7)>.54?2.35:0)+(Math.abs(dy+.172)<.009?1.65:0);
   const p=((h-1-j)*w+i)*4;
   for(let k=0;k<3;k++){
    const sky=(src[(j*w+i)*4+k]/255)**2.2;
    texels[p+k]=THREE.DataUtils.toHalfFloat(sky*band+(.045+.019*low)+
      (skylight+reflection*(mode==='night'?.46:1))*(k===0?1:k===1?.859:.695));
   }
   texels[p+3]=15360
  }
 }
 const t=new THREE.DataTexture(texels,w,h,THREE.RGBAFormat,THREE.HalfFloatType);
 t.mapping=THREE.EquirectangularReflectionMapping;t.needsUpdate=true;
 probes08.set(mode,t);return t
}
// A thin sheet stays clear head-on, while grazing views pick up the environment.
function lowIron08(){
 const m=new THREE.MeshStandardMaterial({color:0xa4b5bd,roughness:.064,metalness:.68,
 envMapIntensity:1.56,transparent:true,opacity:.145,depthWrite:false,side:THREE.DoubleSide,forceSinglePass:true});
 m.userData.lowIron=true;return m
}
function glaze08(m){
 if(!m.userData.lowIron||m.userData.glazed)return;
 m.userData.glazed=true;
 m.onBeforeCompile=s=>{
  s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
   float rim=pow(1.-clamp(abs(dot(normal,normalize(vViewPosition))),0.,1.),3.);
   // Reflected light from the long warm canopy and cool open sky.
   vec3 r=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
   float band=smoothstep(.21,.26,r.y)*(1.-smoothstep(.275,.35,r.y));
   float high=pow(max(r.y,0.),.68);
   float line=1.-smoothstep(.005,.019,abs(r.y-.278));
   diffuseColor.a=clamp(diffuseColor.a*(.79+rim*3.11+high*.72),0.,.74);
   outgoingLight=mix(outgoingLight,vec3(.22,.362,.495),.24+high*.275);
   outgoingLight+=vec3(.93,.862,.74)*(band*.92+line*.57)*max(0.,r.z);
   outgoingLight+=vec3(.054,.068,.091)*rim;
   float skyLine=exp(-pow(abs(r.y-.014)*8.,2.));
   outgoingLight+=vec3(.47,.538,.612)*skyLine*(.28+rim*.7);
   #include <opaque_fragment>`);
 };
}
// Screen-space ambient occlusion in camera metres, with a constrained near field.
// Kept out of the CPU and compatibility paths. Only the main view pays for it.
let resolve08;
function finish08(){
 if(renderer.cpu||fast||!renderer.extensions.has('EXT_color_buffer_float'))return renderer.render(scene,camera);
 if(!resolve08){
  const target=new THREE.WebGLRenderTarget(4,4,{type:THREE.HalfFloatType,depthBuffer:true});
  // Multisampling preserves sub-pixel trim and fine seams.
  target.samples=Math.min(4,renderer.capabilities.maxSamples);
  target.depthTexture=new THREE.DepthTexture(4,4,THREE.UnsignedIntType);
  const size=new THREE.Vector2(),pass=new THREE.Scene(),ortho=new THREE.OrthographicCamera(-1,1,1,-1,.1,4);
  ortho.position.z=1;
  const m=new THREE.ShaderMaterial({
   depthTest:false,depthWrite:false,uniforms:{
    ...opticUniforms08(),frameColor:{value:target.texture},zBuf:{value:target.depthTexture},pixel:{value:new THREE.Vector2()},
    scale:{value:new THREE.Vector2()},planes:{value:new THREE.Vector2()},radius:{value:.37}
   },vertexShader:`
    varying vec2 tc;
    void main(){tc=uv;gl_Position=vec4(position.xy,0.,1.);}
   `,fragmentShader:`
    uniform sampler2D frameColor,zBuf;
    uniform vec2 pixel,scale,planes;
    uniform float radius;
    varying vec2 tc;
    vec3 eye(vec2 uv){
      float d=texture2D(zBuf,uv).r;
      float z=planes.x*planes.y/(planes.y*(1.-d)+planes.x*d);
      return vec3((uv*2.-1.)*scale*z,-z);
    }
    ${opticsShader08}
    vec3 shorter(vec3 a,vec3 b){return abs(a.z)<abs(b.z)?a:b;}
    float contact(vec3 p){
      if(p.z< -115.)return 0.;
      vec3 dx=shorter(eye(tc+vec2(pixel.x,0.))-p,p-eye(tc-vec2(pixel.x,0.)));
      vec3 dy=shorter(eye(tc+vec2(0.,pixel.y))-p,p-eye(tc-vec2(0.,pixel.y)));
      vec3 n=normalize(cross(dx,dy));
      float nearBias=max(.002,-p.z*.00062);
      float spread=clamp(radius/(-p.z*scale.y*pixel.y*2.),2.,86.);
      float phi=6.2831853*fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))));
      vec2 v=vec2(sin(phi),cos(phi));
      float a=0.;
      for(int j=0;j<20;j++){
       v=mat2(-.73737,.67549,-.67549,-.73737)*v;
       float u=(float(j)+.45)/20.;
       vec2 uv=tc+floor(v*(1.65+spread*u*u)+.5)*pixel;
       vec3 d=eye(uv)-p;
       float l=max(.0001,length(d));
       a+=max(0.,(dot(n,d)-nearBias)/l-.047)*(1.-smoothstep(.036*radius,1.14*radius,l));
      }
      return min(.59,a*.118);
    }
    void main(){
     vec3 p=eye(tc);
     vec3 color=texture2D(frameColor,tc).rgb;
     vec3 x=texture2D(frameColor,tc+vec2(pixel.x,0.)).rgb;
     vec3 y=texture2D(frameColor,tc-vec2(pixel.x,0.)).rgb;
     vec3 a=texture2D(frameColor,tc+vec2(0.,pixel.y)).rgb;
     vec3 b=texture2D(frameColor,tc-vec2(0.,pixel.y)).rgb;
     vec3 smoothColor=.25*(x+y+a+b);
     float edge=length(max(abs(x-y),abs(a-b)));
     color=mix(color,smoothColor,.31*smoothstep(.23,1.1,edge));
     color*=1.-contact(p)*vec3(.986,.984,.938);
     vec3 haze=vec3(0.);
     for(int k=0;k<8;k++){
      float t=float(k)*2.39996;
      vec3 s=texture2D(frameColor,tc+vec2(cos(t),sin(t))*pixel*(2.+1.48*float(k))).rgb;
      haze+=min(vec3(4.),max(s-1.36,vec3(0.)));
     }
     color+=haze*.0065;
     color=defocus08(color,-p.z);
     color=scatter08(p,color);
     vec2 film=tc*(1.-tc);
     color*=.903+.097*pow(max(.0001,16.*film.x*film.y),.44);
     gl_FragColor=vec4(color,1.);
     #include <tonemapping_fragment>
     #include <colorspace_fragment>
     float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.062111,.008837))));
     gl_FragColor.rgb+=vec3((grain-.5)*.008);
    }`
  });
  const quad=new THREE.Mesh(new THREE.PlaneGeometry(2,2),m);quad.frustumCulled=false;pass.add(quad);
  resolve08=()=>{
   renderer.getDrawingBufferSize(size);
   if(size.x!==target.width||size.y!==target.height)target.setSize(size.x,size.y);
   const u=m.uniforms,e=camera.projectionMatrix.elements;
   u.pixel.value.set(1/size.x,1/size.y);u.scale.value.set(1/e[0],1/e[5]);
   u.planes.value.set(camera.near,camera.far);u.radius.value=layout.flyOnly?1.77:.38;
   try{renderer.setRenderTarget(target);renderer.render(scene,camera)}
   finally{renderer.setRenderTarget(null)}
   configureOptics08(u,size);renderer.render(pass,ortho);
  }
 }
 resolve08()
}
// Let the sun and the cloud tops retain a range of luminance in the HDR pass.
// Keep the background at infinity. The horizon is a little below eye height.
function skyWindow08(){
 if(renderer.cpu)return;
 const m=new THREE.ShaderMaterial({
  depthWrite:false,side:THREE.BackSide,uniforms:{radiance:{value:skyTexture('day')}},
  vertexShader:`varying vec3 bearing;
   void main(){bearing=position;vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);gl_Position=p.xyww;}`,
  fragmentShader:`varying vec3 bearing;uniform sampler2D radiance;
   void main(){
    vec3 d=normalize(bearing);
    float h=asin(d.y);
    vec2 coord=vec2(.5+atan(d.z,d.x)/6.283185,.5+(h-.034)/3.14159);
    vec3 plate=texture2D(radiance,coord).rgb;
    float light=dot(d,normalize(vec3(-.743,.358,-.565)));
    float v=smoothstep(-.038,.108,h);
    vec3 cloud=pow(max(plate,vec3(.002)),vec3(1.46))*vec3(1.32,1.285,1.26);
    vec3 sky=mix(vec3(.74,.84,.96),vec3(.117,.274,.548),smoothstep(.009,.636,d.y));
    float aureole=.21*pow(max(0.,light),9.)+1.21*pow(max(0.,light),94.)+12.*pow(max(0.,light),2158.);
    vec3 color=mix(cloud,sky,v)+aureole*vec3(1.,.86,.706);
    gl_FragColor=vec4(color,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`
 });
 const o=mesh(new THREE.SphereGeometry(294,40,20),m,0,0,0);
 o.castShadow=o.receiveShadow=false;o.renderOrder=-40;o.frustumCulled=false;
 layout.cloudDome=o
}
