// Procedural skydome with layered cloud density, sunrise haze and sun-glint.
function sky05(scene,renderer,RoomEnvironment,low=false){
 const T=THREE;
 let env;
 if(!low){let pm=new T.PMREMGenerator(renderer),room=new RoomEnvironment();env=pm.fromScene(room,.035);scene.environment=env.texture;scene.environmentIntensity=.82;room.dispose();pm.dispose()}
 let sun=new T.DirectionalLight(0xffe1b3,3.4),hemi=new T.HemisphereLight(0xd9efff,0xd09b6e,.82);
 scene.add(sun,sun.target,hemi);sun.castShadow=true;sun.shadow.mapSize.setScalar(low?768:innerWidth<700?1536:2048);
 sun.shadow.bias=low?-.00032:-.000095;sun.shadow.normalBias=low?.077:.038;sun.shadow.radius=2.5;
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=low?T.BasicShadowMap:T.PCFShadowMap;
 renderer.shadowMap.autoUpdate=false;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05;
 const texdata=Uint8Array.from({length:256*256},()=>rand05()*256),noise=new T.DataTexture(texdata,256,256,T.RedFormat);
 noise.wrapS=noise.wrapT=T.RepeatWrapping;noise.magFilter=noise.minFilter=T.LinearFilter;noise.needsUpdate=true;
 let uniforms={f:{value:noise},dir:{value:V(65,90,42).normalize()},topC:{value:new T.Color()},edge:{value:new T.Color()},sunC:{value:new T.Color()}};
 const sky=new T.Mesh(new T.SphereGeometry(660,32,16),new T.ShaderMaterial({
   side:T.BackSide,depthWrite:false,fog:false,uniforms,
   vertexShader:'varying vec3 ray; void main(){ray=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
   fragmentShader:`varying vec3 ray;
    uniform vec3 dir,topC,edge,sunC;uniform sampler2D f;
    float n(vec2 x){return texture2D(f,x/256.).r;}
    void main(){
     vec3 v=normalize(ray);float h=max(v.y,0.0);float a=max(dot(v,dir),0.0);
     vec2 q=2.34*v.xz/(.095+h);float d=0.,w=.51;
     for(int i=0;i<6;i++){d+=n(q)*w;w*=.53;q=mat2(1.58,1.23,-1.23,1.58)*q;}
     vec3 sky=mix(edge,topC,pow(h,.46));
     float c=smoothstep(.503,.702,d)*smoothstep(.015,.19,h);
     vec3 cloud=mix(edge*1.56+sunC*.63,edge*.66,smoothstep(.62,.87,d));
     gl_FragColor=vec4(mix(sky,cloud,c)+sunC*(.68*pow(a,13.)+2.35*pow(a,301.)+6.*pow(a,2800.)),1.);
     #include <tonemapping_fragment>
     #include <colorspace_fragment>
    }`
 }));sky.frustumCulled=false;sky.renderOrder=100;scene.add(sky);
 let focus=V(),size=0;scene.fog=new T.FogExp2(0xd6c9b7,.00435);
 function aim(p,r){
   focus.copy(p);size=r;sun.position.copy(p).addScaledVector(uniforms.dir.value,240);sun.target.position.copy(p);
   let c=sun.shadow.camera;Object.assign(c,{near:10,far:520,left:-r,right:r,top:r,bottom:-r});c.updateProjectionMatrix();renderer.shadowMap.needsUpdate=true
 }
 function set(id){
   let dusk=id==='dusk',soft=id==='soft';
   uniforms.dir.value.copy(dusk?V(-90,39,46):V(65,90,42)).normalize();
   uniforms.topC.value.set(dusk?0x486483:soft?0x7b97aa:0x337099);uniforms.edge.value.set(dusk?0xff9b53:soft?0xd8dce4:0xecdcc4);
   uniforms.sunC.value.set(dusk?0xff9d54:soft?0xb3b7c1:0xffecd3);
   sun.color.set(dusk?0xff9950:soft?0xf3f7ff:0xffdfaf);sun.intensity=dusk?3.1:soft?1.43:3.38;
   hemi.intensity=dusk?.55:soft?1.2:.73;scene.environmentIntensity=dusk?.46:soft?.88:.71;
   if(low){hemi.intensity*=2.55;sun.intensity*=.87}
   scene.fog.color.set(dusk?0xbd8f78:soft?0xadbaca:0xdcc9b2);scene.fog.density=dusk?.005:soft?.0058:.0041;
   aim(focus,size||100)
 }
 set('day');
 return {set,aim,sky,focus,get size(){return size},dispose(){env?.dispose();noise.dispose()}}
}

// Software rasterizers keep the complete meshes. Replace multi-pass environment
// reflections and extra texture samples with one coloured highlight per surface.
function lightMaterials05(scene){
 const T=THREE,bank=new Map();
 function swap(m){
   if(!m.isMeshStandardMaterial)return m;
   if(bank.has(m))return bank.get(m);
   let a=new T.MeshPhongMaterial({color:m.color,vertexColors:m.vertexColors,map:m.map,
     side:m.side,transparent:m.transparent,opacity:m.opacity,depthWrite:m.depthWrite,
     emissive:m.emissive,emissiveIntensity:m.emissiveIntensity,
     specular:new T.Color(0x333333).lerp(m.color,m.metalness*.65),shininess:8+(1-m.roughness)*72});
   if(a.map)a.map.anisotropy=1;
   bank.set(m,a);return a
 }
 scene.traverse(o=>{if(o.isMesh)o.material=Array.isArray(o.material)?o.material.map(swap):swap(o.material)})
}
