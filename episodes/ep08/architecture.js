// EP08 fabricated finishes. Coordinate-stable noise keeps highlights still across cuts.
function rng08(seed){
 return ()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
}
// Limestone wash over the original scanned stone. Preserve pores at real floor scale.
function limestone08(){
 if(!textures.stone.map)return null;
 if(!textures.limestone){
  const t=paintCanvas(768,768,(g,w,h)=>{
   g.fillStyle='#f7f6f2';g.fillRect(0,0,w,h);
   g.globalAlpha=.196;g.drawImage(textures.stone.map.image,0,0,w,h)
  });
  t.wrapS=t.wrapT=THREE.RepeatWrapping;t.userData.persistent=true;textures.limestone=t;
 }
 return textures.limestone
}
// Grain cells in a hide are irregular, with more tightly packed fibres in the
// seams. One repeatable height field also drives dye variations and gloss.
function hideGrain08(){
 if(textures.hideGrain)return textures.hideGrain;
 const rand=rng08(4517),W=384,N=72;
 const sites=Array.from({length:N*N},()=>[rand()*.93,rand()*.93,rand()]);
 const data=new Uint8Array(W*W*4),colour=new Uint8Array(data.length);
 for(let y=0;y<W;y++)for(let x=0;x<W;x++){
  const a=x*N/W+.22*Math.sin(PI*2*y*5/W),b=y*N/W+.28*Math.cos(PI*2*x*3/W);
  let d1=3,d2=3,level=.5;
  for(let v=Math.floor(b)-1;v<=Math.floor(b)+1;v++)for(let u=Math.floor(a)-1;u<=Math.floor(a)+1;u++){
   const q=sites[((v+N)%N)*N+(u+N)%N],r=(q[0]+u-a)**2+.72*(q[1]+v-b)**2;
   if(r<d1){d2=d1;d1=r;level=q[2]}else d2=Math.min(d2,r)
  }
  const crest=Math.min(1,4.2*(d2-d1)),pore=rand()-.5;
  const h=clamp(115+crest*73+26*level+pore*77,0,255);
  const albedo=clamp(223+crest*19+8*level+pore*15,0,255);
  const p=(x+y*W)*4;
  data[p]=data[p+1]=data[p+2]=h;colour[p]=colour[p+1]=colour[p+2]=albedo;
  data[p+3]=colour[p+3]=255
 }
 const tune=(data,srgb)=>{
  const t=new THREE.DataTexture(data,W,W,THREE.RGBAFormat);
  if(srgb)t.colorSpace=THREE.SRGBColorSpace;
  t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(3.12,4.46);t.anisotropy=4;
  t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;t.generateMipmaps=true;t.needsUpdate=true;
  return t
 };
 return textures.hideGrain={relief:tune(data,false),albedo:tune(colour,true)}
}
function upholstery08(color){
 return cached(materials,'leather'+color,()=>{
  const {relief,albedo}=hideGrain08();
  return new THREE.MeshStandardMaterial({color,roughness:.611,roughnessMap:relief,map:albedo,
   bumpMap:relief,bumpScale:.0028,side:THREE.DoubleSide})
 })
}
function satin08(){
 return cached(materials,'champagne',()=>{
  const rand=rng08(2301);
  const brush=paintCanvas(128,256,(g,w,h)=>{
   const strip=g.createImageData(w,h);
   for(let j=0;j<h;j++){
    let k=162+rand()*63;
    for(let i=0;i<w;i++){
     const v=k+rand()*24;strip.data.set([v,v,v,255],(j*w+i)*4)
    }
   }g.putImageData(strip,0,0)
  });
  brush.colorSpace=THREE.NoColorSpace;brush.wrapS=brush.wrapT=THREE.RepeatWrapping;brush.repeat.set(1,3);
  const m=new THREE.MeshStandardMaterial({color:'#d9cfc1',metalness:.905,roughness:.331,roughnessMap:brush,envMapIntensity:1.42});
  m.addEventListener('dispose',()=>brush.dispose());return m
 })
}
// Each facade is laid out from storeys, mullions, spandrels, recesses and blind panels.
function district08(){
 const rand=rng08(490862),stone=paint('#ded9c8',.58,.085),dark=paint('#233d49',.35,.4);
 const wall=i=>cached(materials,'curtain'+i,()=>{
  const texture=paintCanvas(768,1536,(g,W,H)=>{
   const cols=6,rows=14,w=W/cols,h=H/rows;
   g.fillStyle='#425360';g.fillRect(0,0,W,H);
   for(let r=0;r<rows;r++)for(let c=0;c<cols;c++){
    const x=c*w,y=r*h,v=rand(),light=rand()>.92;
    const grad=g.createLinearGradient(0,y,0,y+h);
    grad.addColorStop(0,light?'#ffe3ba':i===1?'#98b0b8':'#a0b9c6');
    grad.addColorStop(.38,i===2?'#576672':'#617f8b');
    grad.addColorStop(1,i===0?'#293944':'#3f515f');
    g.fillStyle=grad;g.fillRect(x+3,y+5,w-5,h-6);
    g.fillStyle='rgba(249,242,207,'+(.12+v*.49)+')';
    if(v>.38)g.fillRect(x+4,y+5,w-7,Math.round((v-.19)*h));
    if(v>.68)for(let t=0;t<6;t++)g.fillRect(x+4,y+7+9*t,w-7,1.51);
    g.fillStyle='#21384d55';g.fillRect(x+2,y+h-25,w-4,25);
    g.fillStyle='#21344499';g.fillRect(x+3,y+5,7,h-6);
    g.fillStyle='#cad6d5';g.fillRect(x,y,2,h);g.fillRect(x,y,w,2.9);
    g.fillStyle='#203344';g.fillRect(x+w*.54,y,2,h);
    if(light){g.fillStyle='#fff6d9';g.fillRect(x+18,y+14,w-32,3)}
   }
  });texture.wrapT=texture.wrapS=THREE.RepeatWrapping;texture.anisotropy=4;
  const m=new THREE.MeshStandardMaterial({map:texture,metalness:.266,roughness:.256,envMapIntensity:1.09});
  m.userData.batch=true;return m
 });
 function blockHouse(x,z,w,d,floors,kind){
  const h=floors*3.22,side=Math.sign(x),roof=h-13;
  const shell=box(x,h/2-13,z,w,h,d,wall(kind));
  // The shared unit box has normalised UVs, clone just the cladding.
  const g=shell.geometry=shell.geometry.clone(),u=g.attributes.uv;
  for(let j=0;j<u.count;j++)u.setY(j,u.getY(j)*floors/14);
  const edge=kind===1?'ivory':stone;
  for(let j of [-1,1]){
   box(x+j*(w*.5-.067),h*.5-13,z,.19,h+.35,.437,edge);
   for(let k of [-1,1])box(x+k*(w*.5-.045),h*.5-13,z+j*(d*.5-.091),.32,h+.32,.42,edge);
   for(let k=-2;k<=2;k++)box(x+k*w/6,h*.5-13,z+j*(d*.5+.06),.087,h,.143,edge);
   for(let q=-1;q<=1;q++)box(x-side*(w*.5+.077),h*.5-13,z+(j*2+q)*d/8,.189,h,.093,kind?'steel':edge)
  }
  for(let k=3;k<=floors;k+=kind===2?1:3)box(x,3.22*k-13,z,w+.48,.184,d+.47,edge);
  box(x,roof+.09,z,w+.64,.34,d+.68,edge,.15);
  box(x,roof+.39,z,w*.64,.52,d*.63,dark);
  box(x,roof+.78,z,w*.56,.43,d*.54,'steel');
  for(let j=0;j<3;j++)box(x-.71+j*.71,roof+1.06,z,.48,.16,1.01,'ivory');
  if(kind===1)rod([x+.6,roof+.86,z],[x+.6,roof+4.66,z],.061,'steel');
  for(let y of [-12.1,-10.92])box(x,y,z,w+.4,.52,d+.49,dark);
  cyl(x,-24,z,w*.22,22,'ivory',w*.42)
 }
 for(let side of [-1,1]){
  for(let k=0;k<3;k++)for(let j=0;j<5;j++){
   let x=side*(22.3+k*12.8+rand()*1.66),z=16.42+j*13.61+rand()*3.2-3*k;
   blockHouse(x,z,7.2+rand()*2.7,8.85+rand()*1.08,7+Math.floor(6*rand())+k*3,(k+j+(side===1?1:0))%3)
  }
  for(let j=0;j<6;j++)blockHouse(side*(4.98+10.8*j),72+rand()*5,7.5,8.8,9+Math.floor(rand()*10),j%3);
  box(side*28.73,-7.04,35,24,1.18,57,stone,.31);
  for(let j=0;j<5;j++){
   box(side*(12+2*j),-3.24+j*.272,30.96+j*.3,7.12,.344,1.63,stone,.14);
   box(side*(12+2*j),-3.15+j*.272,30.18+j*.3,7,.061,.046,'glow')
  }
 }
 // Elevated public transport guideway with expansion joints, pier caps and cables.
 for(let z=14;z<92;z+=14){
  box(13.61,-.76,z,3.95,.79,13.96,'ivory',.22);cyl(13.61,-17,z,.67,32,'ivory',.94);
  box(13.61,-1.21,z,4.06,.44,2.48,'steel',.18);
  for(let s of [-1,1]){
   box(13.61+s*2.16,.012,z,.116,.21,13.91,'ivory');
   box(13.61+s*1.96,-.67,z,.052,.13,13.92,'steel')
  }
 }
 box(11.12,-.185,14,.78,.352,5.25,'steel',.035);
 box(13.608,.164,7.38,4.57,.393,.657,stone,.17);
 for(let s of [-1,1])box(13.608+s*1.438,.349,7.38,1.009,.066,.49,'brass',.021);
 for(let d of [-1,1])box(0,3.921,27.4+d*.57,22,.046,.128,'steel')
}
// Fine mode. Reflect the active camera across the finished floor and clip out its underside.
// A rough finish spreads distant highlights. No reflection pass in CPU, grey or fast mode.
function glazedFloor08(x,z,w,d,strength){
 if(renderer.cpu||!renderer.extensions.has('EXT_color_buffer_float'))return;
 const rt=new THREE.WebGLRenderTarget(384,216,{type:THREE.HalfFloatType,depthBuffer:true});
 const virtual=new THREE.PerspectiveCamera(),plane=new THREE.Plane(v3(0,1,0),-.012);
 const film=new THREE.ShaderMaterial({
  uniforms:{image:{value:rt.texture},intensity:{value:strength}},
  vertexShader:`
   varying vec4 projection;varying vec3 ray;
   void main(){
    vec4 wp=modelMatrix*vec4(position,1.);
    ray=wp.xyz-cameraPosition;projection=projectionMatrix*viewMatrix*wp;
    gl_Position=projection;
   }`,
  fragmentShader:`
   uniform sampler2D image;uniform float intensity;varying vec4 projection;varying vec3 ray;
   void main(){
    vec2 uv=projection.xy/projection.w*vec2(.5,-.5)+.5;
    vec2 r=vec2(.0035,.0085)*(1.+length(ray)*.11);
    vec3 reflection=vec3(0.);
    vec2 v=vec2(.948,.318);
    for(int k=0;k<16;k++){
     v=mat2(-.73737,.67549,-.67549,-.73737)*v;
     vec2 p=clamp(uv+r*v*sqrt((float(k)+.5)/16.),vec2(.001),vec2(.999));
     reflection+=min(texture2D(image,p).rgb,vec3(2.4))/16.;
    }
    float f=pow(1.-abs(normalize(ray).y),2.);
    gl_FragColor=vec4(reflection,intensity*(.12+f*.88));
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`,transparent:true,depthWrite:false
 });
 const screen=mesh(new THREE.PlaneGeometry(w,d),film,x,.0016,z);
 screen.rotation.x=-PI*.5;screen.renderOrder=-5;
 film.addEventListener('dispose',()=>rt.dispose());
 const last=new THREE.Matrix4(),stamp=new THREE.Matrix4();
 let saved=-5,revision=-1;
 layout.reflect=()=>{
  screen.visible=false;
  if(mono||fast||camera.position.y<.12)return;
  camera.updateMatrixWorld();
  stamp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
  if(last.equals(stamp)&&revision===layout.castRevision&&!renderer.shadowMap.needsUpdate&&elapsed>=saved&&elapsed-saved<.43){screen.visible=true;return}
  last.copy(stamp);saved=elapsed;revision=layout.castRevision;
  virtual.position.copy(camera.position);virtual.position.y*=-1;
  const dir=camera.getWorldDirection(v3());dir.y*=-1;
  virtual.lookAt(virtual.position.clone().add(dir));
  virtual.projectionMatrix.copy(camera.projectionMatrix);
  virtual.projectionMatrixInverse.copy(camera.projectionMatrixInverse);
  const target=renderer.getRenderTarget(),planes=renderer.clippingPlanes,prev=renderer.shadowMap.needsUpdate;
  try{renderer.clippingPlanes=[plane];renderer.setRenderTarget(rt);renderer.render(scene,virtual)}
  finally{renderer.setRenderTarget(target);renderer.clippingPlanes=planes;renderer.shadowMap.needsUpdate=prev;screen.visible=true}
 }
}

// A crown is made from three-dimensional sprays, each with its own midrib,
// branch tips and translucent young leaves. An alpha-tested texture gives
// the shadow map the same silhouette as the camera, including the gaps.
function boughs08(clusters,seed){
 if(renderer.cpu)return;
 const rand=rng08(seed),tex=paintCanvas(512,512,(c,w,h)=>{
  function twig(x,y,theta,length,depth,width){
   const X=x+Math.sin(theta)*length,Y=y-Math.cos(theta)*length;
   c.strokeStyle=depth?'#564932':'#8b9042';c.lineWidth=width;
   c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);c.stroke();
   if(depth){
    for(let j=0;j<5;j++){
     const u=.32+j*.167;
     twig(x+(X-x)*u,y+(Y-y)*u,theta+(j===4?0:j%2?1:-1)*(.51+rand()*.52),length*(.48+rand()*.19),depth-1,width*.52)
    }
   }else{
    for(let i=0;i<8;i++){
     const side=i%2?1:-1,t=.13+i*.12;
     c.save();c.translate(x+(X-x)*t,y+(Y-y)*t);c.rotate(theta+side*(.29+rand()*.91));
     const l=19+rand()*25,b=l*(.21+rand()*.19);
     const g=c.createLinearGradient(-b,0,b,0);
     const a=26+rand()*18;
     g.addColorStop(0,'hsl(85,35%,'+a+'%)');g.addColorStop(.45,'hsl(82,40%,'+(a+8)+'%)');
     g.addColorStop(.5,'hsl(88,36%,'+(a-6)+'%)');g.addColorStop(1,'hsl(77,39%,'+(a+6)+'%)');
     c.fillStyle=g;c.beginPath();c.moveTo(0,0);
     c.quadraticCurveTo(-b,-l*.47,0,-l);c.quadraticCurveTo(b,-l*.58,0,0);c.fill();c.restore()
    }
   }
  }
  twig(w*.5,h,0,173,3,6);
 });
 tex.alphaTest=.37;tex.anisotropy=4;
 const m=new THREE.MeshStandardMaterial({map:tex,roughness:.89,side:THREE.DoubleSide,alphaTest:.335});
 m.onBeforeCompile=shader=>{
  shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
   float backlit=pow(max(0.,dot(normalize(vViewPosition),normalize((viewMatrix*vec4(.7,-.65,-.23,0.)).xyz))),2.);
   outgoingLight+=diffuseColor.rgb*(.19+backlit*.47)*vec3(1.01,1.,.68);
   #include <opaque_fragment>`);
 };
 const total=clusters.reduce((n,c)=>n+c[5],0);
 const geom=new THREE.PlaneGeometry(1,1,2,2);
 const pos=geom.attributes.position;
 for(let i=0;i<pos.count;i++)pos.setZ(i,Math.abs(pos.getX(i))*.242-Math.pow(pos.getY(i),2)*.41);
 geom.computeVertexNormals();
 const spray=new THREE.InstancedMesh(geom,m,total),dummy=new THREE.Object3D();
 spray.castShadow=spray.receiveShadow=true;
 let index=0;
 for(const [x,y,z,r,h,count] of clusters){
  const offset=rand()*2*PI;
  for(let j=0;j<count;j++){
   const a=j*2.39996+offset,b=2*((j+.5)/count)-1,rad=Math.sqrt(1-b*b),reach=.62+.4*rand();
   const dx=Math.sin(a)*rad,dz=Math.cos(a)*rad;
   dummy.position.set(x+dx*r*reach,y+b*h*reach,z+dz*r*reach);
   dummy.rotation.set(-.38-b*.85+rand()*.48,a+(rand()-.5)*1.48,(rand()-.5)*2.96,'YXZ');
   dummy.scale.setScalar((.4+.49*rand())*Math.min(r,1.52));dummy.updateMatrix();
   spray.setMatrixAt(index,dummy.matrix);
   const tint=(.66+.21*b+.28*rand())*(1+.2*dx);
   spray.setColorAt(index++,new THREE.Color(.77,1.014,.86).multiplyScalar(tint))
  }
 }
 spray.computeBoundingSphere();world.add(spray)
}
