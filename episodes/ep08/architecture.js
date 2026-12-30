// EP08 fabricated finishes. Coordinate-stable noise keeps highlights still across cuts.
function rng08(seed){
 return ()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
}
// No shaded or photographed diffuse patterns. The limestone tint lives on
// each physical slab, surface variation comes from its packed finish channels.
function limestone08(){return null}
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
  const albedo=clamp(241+8*level+pore*8,0,255);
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
// Query supported half-float sample counts once, outside the draw loop.
const reflectionSamples08=new WeakMap();
// Clip each finite mirror in homogeneous coordinates, before the divide by w.
// Cropping only the render target's scissor keeps the projection, texel density
// and MSAA pattern unchanged. The viewport and the main scene are untouched.
function reflectionScissor08(surface,rt,vertical,inset){
 const geometry=surface.geometry;
 if(!geometry.boundingBox)geometry.computeBoundingBox();
 const {min,max}=geometry.boundingBox;
 const matrix=new THREE.Matrix4();
 // A convex quadrilateral gains at most one vertex per clip plane.
 const vertices=()=>Array.from({length:10},()=>new THREE.Vector4());
 const one=vertices(),two=vertices();
 return view=>{
  const w=rt.width,h=rt.height;
  rt.scissorTest=false;
  rt.scissor.set(0,0,w,h);
  // Future curved or displaced receivers need a different envelope.
  if(geometry.type!=='PlaneGeometry'||min.z!==max.z)return true;
  matrix.multiplyMatrices(view,surface.matrixWorld);
  let src=one,dst=two,n=4;
  src[0].set(min.x,min.y,min.z,1).applyMatrix4(matrix);
  src[1].set(max.x,min.y,min.z,1).applyMatrix4(matrix);
  src[2].set(max.x,max.y,min.z,1).applyMatrix4(matrix);
  src[3].set(min.x,max.y,min.z,1).applyMatrix4(matrix);
  // Clip the near and far planes first. Expand all six half-spaces slightly
  // for the difference between CPU doubles and shader matrix precision.
  for(let k=0;k<6;k++){
   const axis=(2+(k>>1))%3,sign=(k&1)?-1:1;
   let count=0,p=src[n-1];
   let a=p.w*1.00001+.00001+sign*p.getComponent(axis);
   for(let j=0;j<n;j++){
    const q=src[j],b=q.w*1.00001+.00001+sign*q.getComponent(axis);
    if(a*b<0)dst[count++].lerpVectors(p,q,a/(a-b));
    if(b>=0)dst[count++].copy(q);
    p=q;a=b
   }
   if(!count)return false;
   const swap=src;src=dst;dst=swap;n=count
  }
  let left=1,right=0,bottom=1,top=0;
  for(let k=0;k<n;k++){
   const p=src[k];
   if(!(p.w>1e-6))return true;
   // Both samplers flip one axis and leave a margin around the frame.
   // Render target and texture coordinates both start at the lower left.
   const s=(vertical?-.5:.5)*inset/p.w;
   const u=.5+p.x*s,v=.5-p.y*s;
   left=Math.min(left,u);right=Math.max(right,u);
   bottom=Math.min(bottom,v);top=Math.max(top,v)
  }
  if(!Number.isFinite(left+right+bottom+top))return true;
  // East glass uses four taps at 0.71 texels. For stone enclose the entire
  // 16-tap spiral, even for tall aspect ratios. Add a texel guard for MSAA,
  // sub-pixel edge coverage, rounding and bilinear filtering in both cases.
  const dx=vertical?4:5+Math.min(.035*w,.029*.81*h);
  const dy=vertical?4:5+.029*h;
  const x=Math.max(0,Math.floor(left*w-dx)),y=Math.max(0,Math.floor(bottom*h-dy));
  const r=Math.min(w,Math.ceil(right*w+dx)),t=Math.min(h,Math.ceil(top*h+dy));
  if(r<=x||t<=y)return true;
  rt.scissor.set(x,y,r-x,t-y);
  rt.scissorTest=r-x<w||t-y<h;
  return true
 }
}
// One off-screen pass per visible reflector. Keep every overlay out of all
// captures, so the window never projects the floor from the previous viewpoint.
function registerReflection08(surface,height,vertical){
 const {material:coat}=surface,canvas=renderer.domElement;
 let samples=0;
 if(vertical&&renderer.capabilities.maxSamples>=2)samples=cached(reflectionSamples08,renderer,()=>{
  const gl=renderer.getContext();
  const counts=gl.getInternalformatParameter(gl.RENDERBUFFER,gl.RGBA16F,gl.SAMPLES);
  return Math.max(0,...Array.from(counts||[]).filter(n=>n<=4))
 });
 const rt=new THREE.WebGLRenderTarget(1,1,{
  type:THREE.HalfFloatType,depthBuffer:true,samples,resolveDepthBuffer:false
 });
 const pixel=new THREE.Vector2(1,1),inset=vertical?.971:.918;
 Object.assign(coat.uniforms,{plate:{value:rt.texture},pixel:{value:pixel},inset:{value:inset}});
 coat.addEventListener('dispose',()=>rt.dispose());
 const eye=new THREE.PerspectiveCamera();
 const plane=vertical?new THREE.Plane(v3(-1,0,0),height-.028):new THREE.Plane(v3(0,1,0),-height-.003);
 const flip=new THREE.Matrix4().makeScale(vertical?-1:1,vertical?1:-1,1);
 const reflection=flip.clone().setPosition(vertical?2*height:0,vertical?0:2*height,0);
 const bounds=new THREE.Box3().setFromObject(surface),stamp=new THREE.Matrix4();
 const clip=[plane],crop=reflectionScissor08(surface,rt,vertical,inset);
 let saved=-1,revision=-1,indirect=-1,people=null,valid=false;
 const pass={surface,active:false,update(view,frustum,shadow){
  const visible=vertical?camera.position.x<height-.024:camera.position.y>.12;
  pass.active=!fast&&!mono&&visible&&frustum.intersectsBox(bounds);
  if(!pass.active){valid=false;return}
  // Drawing-buffer pixels account for DPR, portrait framing and renderer
  // scaling. Cap the long edge, without stretching a portrait view to 16:9.
  const w=canvas.width,h=canvas.height;
  const scale=vertical?Math.min(samples?1.03:1.31,(samples?1280:1600)/Math.max(w,h)):
   Math.min(.57,832/Math.max(w,h));
  const width=Math.max(1,Math.round(w*scale)),rows=Math.max(1,Math.round(h*scale));
  if(rt.width!==width||rt.height!==rows){
   rt.setSize(width,rows);pixel.set(1/width,1/rows);valid=false
  }
  if(valid&&stamp.equals(view)&&revision===layout.castRevision&&indirect===indirect08.value&&
   people===empty08&&!shadow&&saved<=elapsed&&elapsed-saved<.32)return;
  valid=false;
  if(!crop(view)){pass.active=false;return}
  // Reflect the complete camera basis, including roll. The second axis flip
  // restores a right-handed camera and is reversed in the fragment sampler.
  eye.near=camera.near;eye.far=camera.far;
  eye.matrix.multiplyMatrices(reflection,camera.matrixWorld).multiply(flip);
  eye.matrix.decompose(eye.position,eye.quaternion,eye.scale);
  eye.projectionMatrix.multiplyMatrices(flip,camera.projectionMatrix).multiply(flip);
  const e=eye.projectionMatrix.elements;
  for(let k=0;k<16;k+=4){e[k]*=inset;e[k+1]*=inset}
  eye.projectionMatrixInverse.copy(eye.projectionMatrix).invert();
  renderer.clippingPlanes=clip;
  renderer.setRenderTarget(rt);
  renderer.render(scene,eye);
  stamp.copy(view);revision=layout.castRevision;saved=elapsed;
  indirect=indirect08.value;people=empty08;valid=true
 }};
 if(!layout.sheets){
  const sheets=layout.sheets=[],view=new THREE.Matrix4(),frustum=new THREE.Frustum();
  layout.reflect=()=>{
   camera.updateMatrixWorld();
   view.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
   frustum.setFromProjectionMatrix(view);
   const target=renderer.getRenderTarget(),planes=renderer.clippingPlanes,shadow=renderer.shadowMap.needsUpdate;
   for(const p of sheets)p.surface.visible=false;
   try{for(const p of sheets)p.update(view,frustum,shadow)}
   finally{
    renderer.setRenderTarget(target);renderer.clippingPlanes=planes;
    for(const p of sheets)p.surface.visible=p.active
   }
  }
 }
 surface.visible=false;layout.sheets.push(pass)
}
// Spread distant highlights over honed stone. A margin in the reflected
// projection keeps the filter inside the image, even at the edge of a pan.
function glazedFloor08(x,z,w,d,strength,galleryZ=0,galleryWidth=0){
 if(renderer.cpu||!renderer.extensions.has('EXT_color_buffer_float'))return;
 const film=new THREE.ShaderMaterial({
  uniforms:{stone:{value:finishTile08('limestone')},intensity:{value:strength},limits:{value:new THREE.Vector4(w*.5,d*.5,galleryZ-z,galleryWidth*.5)}},
  vertexShader:`
   varying vec4 projection;varying vec3 ray;varying vec2 local;
   void main(){
    vec4 wp=modelMatrix*vec4(position,1.);
    local=vec2(position.x,-position.y);
    ray=wp.xyz-cameraPosition;projection=projectionMatrix*viewMatrix*wp;
    gl_Position=projection;
   }`,
  fragmentShader:`
   uniform sampler2D plate,stone;uniform float intensity,inset;
   uniform vec2 pixel;uniform vec4 limits;
   varying vec4 projection;varying vec3 ray;varying vec2 local;
   void main(){
    float side=limits.x-abs(local.x);
    float bay=min(limits.w-abs(local.x),local.y-limits.z);
    float trim=smoothstep(0.,.155,min(limits.y-abs(local.y),max(side,bay)));
    vec2 uv=projection.xy/projection.w*vec2(.5,-.5)*inset+.5;
    // Two stationary scales of limestone pores scatter only the reflected ray.
    vec4 pits=texture2D(stone,local/1.46);
    vec4 broad=texture2D(stone,mat2(.86,.51,-.51,.86)*local*.127);
    float variation=clamp((pits.b-.5)*.85+(broad.b-.5)*.52,-.38,.38);
    uv+=pixel*clamp((pits.rg-.5)*3.2+(broad.rg-.5)*2.4,vec2(-1.4),vec2(1.4));
    float blur=min(.029,.0046*(1.+length(ray)*.127)*(1.+variation));
    vec2 r=blur*vec2(.81*pixel.x/pixel.y,1.);
    r=min(r,vec2(.035));
    vec3 reflection=vec3(0.);
    vec2 v=vec2(.948,.318);
    for(int k=0;k<16;k++){
     v=mat2(-.73737,.67549,-.67549,-.73737)*v;
     vec2 p=uv+r*v*sqrt((float(k)+.5)/16.);
     reflection+=min(texture2D(plate,p).rgb,vec3(2.1))/16.;
    }
    float f=pow(1.-abs(normalize(ray).y),4.4);
    gl_FragColor=vec4(reflection,trim*intensity*(.11+f*1.19)*(1.-variation*.52));
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`,transparent:true,depthWrite:false
 });
 const screen=mesh(new THREE.PlaneGeometry(Math.max(w,galleryWidth),d),film,x,.0016,z);
 screen.rotation.x=-PI*.5;screen.renderOrder=-5;
 registerReflection08(screen,screen.position.y,false)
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
