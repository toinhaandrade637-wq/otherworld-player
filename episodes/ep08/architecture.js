// EP08 fabricated finishes. Coordinate-stable noise keeps highlights still across cuts.
function rng08(seed){
 return ()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
}
function upholstery08(color){
 return cached(materials,'leather'+color,()=>{
  const rand=rng08(302),bump=paintCanvas(256,256,(g,w,h)=>{
   const data=g.createImageData(w,h);
   for(let j=0;j<w*h;j++){
    const a=110+rand()*84;data.data.set([a,a,a,255],4*j)
   }
   g.putImageData(data,0,0)
  });
  bump.colorSpace=THREE.NoColorSpace;bump.wrapS=bump.wrapT=THREE.RepeatWrapping;bump.repeat.set(2,3);
  const m=new THREE.MeshStandardMaterial({color,roughness:.475,bumpMap:bump,bumpScale:.0008,side:THREE.DoubleSide});
  m.addEventListener('dispose',()=>bump.dispose());return m
 })
}
function satin08(){
 return cached(materials,'champagne',()=>new THREE.MeshStandardMaterial({color:'#cfc7b5',metalness:.83,roughness:.28,envMapIntensity:1.22}))
}
function terminalChair(x,z,angle,inside=false){
 const g=group(x,0,z);g.rotation.y=angle;
 const wide=inside?.438:.319,cream=inside&&Math.abs(x)<2.5;
 const leather=upholstery08(cream?'#f9ecda':inside?'#b3421c':'#b34115'),piping=cream?'#bc9c7c':'#ec9355';
 const edge=satin08();
 // Moulded bucket, shaped seat pan, padded wings, fitted back, piping and real swivel foot.
 function skin(u,v,off=0){
  const a=2*u-1,c=Math.abs(a),s=clamp((v-.37)/.63,0,1),w=s*s*(3-2*s);
  const y=.442+.464*w+.044*Math.exp(-((v-.03)**2)*100)+.105*c**3+.054*c**4*Math.sin(PI*v);
  const depth=.331-.68*v+.088*w+.121*c**4*w;
  return [a*wide*(.974-.092*v+.034*Math.sin(v*PI)),y-off*(1-w*.8),depth-off*(.22+.78*w)]
 }
 surface08(18,23,skin,leather,g);
 surface08(16,22,(u,v)=>skin(u,v,.064),inside?'ivory':edge,g);
 for(const a of [0,1]){
  for(const vertical of [true,false]){
   const line=(t,d)=>vertical?skin(a,t,d):skin(t,a,d);
   surface08(20,3,(t,s)=>line(t,.064*s),inside?'ivory':edge,g);
   path08(Array.from({length:14},(_,i)=>line(i/13,.005)),.006,piping,g)
  }
  const hingeX=(a?1:-1)*(wide-.024);
  if(inside){
   const side=group(hingeX,.635,-.159,g);
   cyl(0,0,0,.042,.05,'steel',.042,side).rotation.z=PI/2;
   box(0,0,.162,.065,.066,.39,'ivory',.029,side);
   box(0,.032,.157,.056,.013,.32,edge,.006,side);
   motion(t=>{side.rotation.x=-1.36*clamp((t-.12)/.64,0,1)**2*(3-2*clamp((t-.12)/.64,0,1))},side)
  }
 }
 const base=inside?'ivory':edge;
 cyl(0,.013,0,.237,.028,'rubber',.237,g);
 cyl(0,.055,0,.245,.066,base,.192,g);
 cyl(0,.102,0,.161,.036,'chrome',.135,g);
 cyl(0,.22,0,.132,.24,base,.094,g);
 cyl(0,.355,0,.108,.044,'steel',.176,g);
 box(0,.378,0,.388,.063,.365,base,.03,g);
 shade(0,0,1.15,1,.005,g)
}
function trainTrim08(Z,X,profile){
 const silver=satin08(),charcoal=paint('#39424a',.42,.54),enamel=paint('#ecede8',.225,.19);
 // Flexible seals follow the curvature on both faces instead of floating on the glass.
 for(let s of [-1,1]){
  for(let d of [-1,1]){
   for(let [y,r,h,m] of [[.292,2.007,.253,enamel],[.401,2.044,.046,silver],[.445,2.049,.026,charcoal],[2.348,1.886,.058,silver],[2.317,1.9,.02,charcoal]]){
    const from=s===1?1.001:0;
    box(d*(X+from)/2,y,Z+s*r,X-from,h,.066,m,.009)
   }
   for(let n=0;n<3;n++){
    const x=d*(1.025+n*2.024);
    for(let off of [-.043,.043]){
     const points=profile.slice(6,11).map(([r,y])=>[x+off,y,Z+(r-.002)*s]);
     path08(points,.011,charcoal)
    }
   }
  }
  for(let i=0;i<=12;i++){
   const a=PI*i/12,baseX=s*X;
   if(i%3===0)path08(profile.slice(5,12).map(([r,y])=>[baseX+s*(r+.016)*Math.sin(a),y,Z+(r+.016)*Math.cos(a)]),.024,silver);
  }
  for(const [r,y,m] of [[2.038,.443,charcoal],[2.027,.33,silver],[1.892,2.325,silver]]){
   path08(Array.from({length:40},(_,i)=>[s*(X+r*Math.sin(PI*i/39)),y,Z+r*Math.cos(PI*i/39)]),.019,m)
  }
  // End saloon and empty driver's console.
  const cab=group(s*5.74,0,Z);cab.rotation.y=-s*PI/2;
  box(0,1.174,.077,1.35,.125,.279,charcoal,.042,cab).rotation.x=.31;
  for(let x of [-.37,0,.37]){
   box(x,1.245,.09,.312,.034,.184,'steel',.012,cab).rotation.x=.31;
   box(x,1.263,.092,.29,.015,.165,'black',.005,cab).rotation.x=.31
  }
  box(0,.003,Z+s*.456,10.28,.006,.027,silver);
  box(0,2.486,Z+s*.706,9.8,.093,.103,silver,.029);
  for(let k=-4;k<=4;k++){
   box(k*1.056,2.418,Z+s*.708,.95,.052,.084,'glow',.024);
   box(k*1.056,2.797,Z+s*.297,.012,.032,.62,silver)
  }
 }
 // End caps, not just a floating window ribbon. Keep the central boarding gap clear.
 for(let side of [-1,1]){
  for(const [y,depth,r,h,m] of [[-.061,1.986,.115,.134,charcoal],[.127,1.986,.096,.083,silver],[.215,2.006,.05,.044,enamel]]){
   for(let s of [-1,1]){
    const from=s===1?.985:0;
    box(side*(X+from)/2,y,Z+s*depth,X-from,h,r,m,.009)
   }
   path08(Array.from({length:42},(_,k)=>[side*(X+depth*Math.sin(PI*k/41)),y,Z+depth*Math.cos(PI*k/41)]),.5*h,m)
  }
 }
 box(0,2.808,Z,10.02,.045,.47,'ivory',.022);
 for(const s of [-1,1])box(0,2.786,Z+s*.245,10.08,.025,.038,'glow');
 box(0,-.009,Z,10.25,.022,1.109,paint('#d5cbba',.6,.14));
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
    vec2 r=vec2(.0026,.0068)*(1.+length(ray)*.1);
    vec3 reflection=texture2D(image,uv).rgb*.24;
    reflection+=.19*(texture2D(image,uv+r).rgb+texture2D(image,uv-r).rgb+
      texture2D(image,uv+vec2(r.x,-r.y)).rgb+texture2D(image,uv+vec2(-r.x,r.y)).rgb);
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
 let saved=-5;
 layout.reflect=()=>{
  screen.visible=false;
  if(mono||fast||camera.position.y<.12)return;
  camera.updateMatrixWorld();
  stamp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
  if(last.equals(stamp)&&elapsed-saved<.43){screen.visible=true;return}
  last.copy(stamp);saved=elapsed;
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
