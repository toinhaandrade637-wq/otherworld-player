import * as T from './three.js'
import {height,clear,rx,mix,smooth,clamp} from './layout.js'
// Reused sedimentary blocks. Unequal rings create a broken leading edge,
// and a separate linear height / roughness map holds the smaller fractures.
export function rockBatch(s,count){
 const g=new T.CylinderGeometry(.85,1,2,14,5),p=g.attributes.position
 const colours=[],rock=new T.Color(0xddd8ce)
 const cap=new T.Color(s===3?0xf1f6ff:s===2?0xb89d65:0x9dad6e)
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
  const a=Math.atan2(z,x),r=.91-.12*y**4+.12*Math.sin(3*a+y*.38)+.083*Math.cos(5*a+1.67*y)+.045*Math.sin(11*a-3*y)
  const h=.88*y+.056*x-.049*z+.056*Math.sin(x*5.6+z*4.1)+.04*Math.cos(x*7+y*3-z*2.1)
  p.setXYZ(i,x*r+.08*y,h,z*r-.033*y)
  const col=rock.clone().lerp(cap,smooth(.16,.93,h)*(.84+.13*Math.sin(a*3.12)))
  colours.push(...col.multiplyScalar(.79+h*.23).toArray())
 }
 g.computeVertexNormals();g.setAttribute('color',new T.Float32BufferAttribute(colours,3))
 const n=256,base=new Uint8Array(n*n*4),relief=new Uint8Array(n*n*4)
 let state=78611
 const field=Float32Array.from({length:n*n},()=>((state=Math.imul(state,1664525)+1013904223)>>>0)/4294967296)
 function noise(u,v,sx,sy){
  u*=sx;v*=sy
  const i=Math.floor(u),j=Math.floor(v),a=smooth(0,1,u-i),b=smooth(0,1,v-j)
  const q=(x,y)=>field[(x&(sx-1))+n*(y&(sy-1))]
  return mix(mix(q(i,j),q(i+1,j),a),mix(q(i,j+1),q(i+1,j+1),a),b)
 }
 for(let i=0;i<n*n;i++){
  const u=i%n/n,v=Math.floor(i/n)/n
  const coarse=noise(u,v,8,4),grain=noise(u,v,64,64)
  const t=v+.055*coarse+.015*grain,bed=noise(u,t,8,32)
  const seam=smooth(.117,0,Math.abs(noise(u+.025*bed,t,16,4)-.5))
  const layers=smooth(.15,.04,Math.abs(bed-.5)),shade=.31*bed+.25*coarse+.29*grain+.15*field[i]-.22*layers-.19*seam
  const k=clamp(141+coarse*52+grain*56,118,248),ht=clamp(105+shade*121,0,255)
  base.set([k,k,k*.975,255],i*4)
  relief.set([ht,clamp(172+91*grain-25*seam,0,255),246-73*seam-35*layers,255],i*4)
 }
 function map(data,srgb=false){
  const t=new T.DataTexture(data,n,n)
  t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(2,1.12)
  if(srgb)t.colorSpace=T.SRGBColorSpace
  t.generateMipmaps=true;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.needsUpdate=true
  return t
 }
 const bump=map(relief)
 const mat=new T.MeshStandardMaterial({map:map(base,true),bumpMap:bump,bumpScale:.085,
  roughnessMap:bump,aoMap:bump,roughness:s===1?.64:.98,vertexColors:true})
 mat.onBeforeCompile=sh=>{
  sh.fragmentShader=sh.fragmentShader.replace('#include <aomap_fragment>',
   'reflectedLight.indirectDiffuse*=texture2D(aoMap,vAoMapUv).b;')
  sh.vertexShader=sh.vertexShader.replace('#include <uv_vertex>',`
   #include <uv_vertex>
   vec2 grainOffset=fract(instanceMatrix[3].xz*vec2(.7482,.4987));
   vMapUv+=grainOffset; vRoughnessMapUv+=grainOffset; vBumpMapUv+=grainOffset; vAoMapUv+=grainOffset;`)
 }
 return new T.InstancedMesh(g,mat,count)
}

// Diffuse transmission through thin blades, kept proportional to albedo so
// grass tips stay legible in shade without glowing against an exposed bank.
export function backlight(mat){
 if(!mat||mat.userData.transmissionDone)return
 mat.userData.transmissionDone=true
 mat.onBeforeCompile=shader=>{
  shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',
   'outgoingLight += sqrt(max(diffuseColor.rgb,vec3(0.))) * vec3(.062,.096,.028);\n#include <opaque_fragment>')
 }
 mat.needsUpdate=true
}
// Moss is kept below shin height and grows into, rather than across, the departure line.
export function detail(scene,s,r,facies,rockRandom,ridgeRandom,surface=height){
 const color=x=>new T.Color(x)
 const pos=[],col=[]
 function tri(a,b,c,f,k){
  pos.push(...a,...b,...c)
  col.push(f.r*.53,f.g*.53,f.b*.53,f.r*.78,f.g*.78,f.b*.78,f.r*k,f.g*k,f.b*k)
 }
 if(s!==3)for(let j=0;j<8700;j++){
  const hx=j<3800?-88:j<6100?-92:j<7200?55:-55,hz=j<3800?101:j<6100?24:j<7200?-28:-29
  const a=r()*6.283,dis=12*Math.sqrt(r()),x=hx+Math.cos(a)*dis,z=hz+Math.sin(a)*dis
  if(dis<1.2 || (hz===101&&Math.abs(dis-5)<.34)||Math.abs(x-rx(z))<8.5)continue
  const h=surface(x,z),v=dis<4.9&&hz===101?.05:.12
  const roots=smooth(-.98,.46,Math.sin(x*1.3+Math.sin(z*3))+Math.cos(z*1.32+x*.55))
  if(r()>.16+.83*roots)continue
  const m=clamp(.2+Math.abs(x-hx)*.4,.2,1),f=color(s===2?[0xb77926,0x957038,0x76452b][j%3]:s===1?0x537653:[0x9da948,0x708339,0x879c41,0x596d2d][j%4])
  f.multiplyScalar((.6+r()*.55)*(.58+.6*roots))
  const ground=h-.004
  for(let k=0;k<5;k++){
   const angle=6*r(),dx=Math.cos(angle),dz=Math.sin(angle),i=x+.13*dx,l=z+.13*dz
   const b=v*(.26+r()*.92)*m
   const root=surface(i,l)-.003;tri([i,root,l],[i+.026*dz,root,l-.026*dx],[i+.54*b*dx,root+b,l+.54*b*dz],f,1.23)
  }
  if(s===0&&r()<.084&&m>.72){
   const y=h+.115+.19*r(),white=color(0xfff5d7).multiplyScalar(1.45)
   // Keep flower heads out of the masonry footings, front work
   // apron and the open timber floor. Sample before rejection to leave
   // the seeded arrangement of neighbouring plants unchanged.
   if((z< -31.3&&z> -39.4&&x> -54.15&&x< -36.7)||
      (z>93&&z<101.9&&x> -83&&x< -75))continue
   tri([x,ground,z],[x+.014,ground,z-.012],[x+.018,y,z+.01],f,1.4)
   for(let k=0;k<5;k++){
    const a=k*1.256+.3*j
    tri([x+.018,y,z],[x+.018+.034*Math.cos(a),y+.032,z+.036*Math.sin(a)],[x+.018+.058*Math.cos(a+.85),y+.02,z+.056*Math.sin(a+.85)],white,1.2)
   }
  }
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(col,3));g.computeVertexNormals()
 if(pos.length){
  const m=new T.Mesh(g,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}));m.name='Forest floor · oxalis';m.receiveShadow=true;backlight(m.material);scene.add(m)
 }
 // Granite shelves and wet joints frame the fall. Leave the river and crest open.
 r=rockRandom
 const count=725,rocks=facies?new T.InstancedMesh(facies.geometry,facies.material,count):rockBatch(s,count)
 let i=0
 const o=new T.Object3D()
 for(let a of [-1,1])for(let k=0;k<24;k++){
  const z=-24+k*1.45
  for(let l=0;l<7;l++){
   const x=rx(z)+a*(11.6+r()*1.7+l*.43)
   const y=-.7+l*1.87+2.5*Math.sin(k*.16)+r()*.62
   if(clear(x,z)<2||Math.hypot(x+7,z-9)<4)continue
   o.position.set(x,y+.41*Math.sin(k+l),z+.34*Math.sin(l));o.rotation.set(.09*r(),r()*2.63,.17*r()-.085)
   o.scale.set(2.07+r()*.94,1.38+r()*.83,2.18+r()*1.31);o.updateMatrix()
   const mossy=r()<.26,light=.82+r()*.64
   if(x< -40&&z< -18&&y>6)continue
   rocks.setMatrixAt(i,o.matrix)
   rocks.setColorAt(i++,color(s===3&&l===6?0xdde1e4:mossy?0x7b8649:0x656454).multiplyScalar(light))
  }
 }
 // Notches in the lip divide the sheet of water into separate channels.
 // Restrict outcrops to the plunge pool, away from the upstream ridge.
 for(const [x,y,z,w,h,d] of [
  [-28.4,4.16,-11.83,4.67,3.86,2.04],[-24.8,4.1,-11.28,2.49,3.25,1.54],
  [-22.7,4.21,-11.96,1.06,3.12,1.63],[-15.03,4.25,-11.92,1.26,3.22,1.63],
  [-9.02,4.33,-11.26,4.03,3.55,2.2],[-7.17,3.8,-9.16,3.93,3.41,2.34],
  [-25.6,1.51,-9.08,3.63,2.07,2.21],[-14.91,1.85,-10,1.48,2.32,1.18],[-15.02,3.51,-10.63,1.17,1.6,1.83],
  [-15.4,.86,-8.72,1.74,1.21,1.29],[-22.7,.54,-7.55,1.63,1.37,1.22],
  [-11.4,.54,-6.1,1.87,1.15,1.15],[-20.3,.32,-5.76,1.35,1.11,.85]
 ]){
  o.position.set(x,y,z);o.scale.set(w,h,d);o.rotation.set(.11*Math.sin(z),.3*Math.cos(x),.08*Math.sin(x))
  o.updateMatrix();rocks.setMatrixAt(i,o.matrix)
  rocks.setColorAt(i++,color(s===3?0x9ca3a0:0x59584b).multiplyScalar(.87+.22*Math.cos(x)))
 }
 // Heavy talus packed into the foot of the ledges, with just a few
 // exposed upstream faces. They are fixed rather than following water level.
 for(let k=0;k<245;k++){
  const z=-11.7+r()*19,bank=k%2?1:-1,t=k%9===0
  const x=rx(z)+bank*(t?2.2+r()*5.3:7.6+r()*3.4)
  const w=t?.23+r()**3*.84:.27+r()**2*1.68
  const y=(z<-9.9?.16:.025)+r()*.33
  o.position.set(x,y,z);o.scale.set(w,.58+w*.47,w*(.71+r()*.84))
  o.rotation.set(-.42+r()*.84,r()*3,.48-r()*.91);o.updateMatrix()
  rocks.setMatrixAt(i,o.matrix)
  rocks.setColorAt(i++,color(s===3?0xa6b1ad:k%5===0?0x777948:0x615f50).multiplyScalar(.68+r()*.71))
 }
 rocks.name='F06 rocks';rocks.count=i;rocks.receiveShadow=true;rocks.castShadow=true;scene.add(rocks)
 shoulders(scene,s,rocks,r)
 watershed(scene,s,ridgeRandom)
}

// Nested drainage basins, not a set of vertical cyclorama walls. The main
// channel cuts through the first two ridges north of the working watercourse.
function watershed(scene,s,r){
 const land=new T.Color([0x43552e,0x233e42,0x80613a,0xadbcc2][s])
 const bare=new T.Color([0x777768,0x4a5660,0x826647,0x707c85][s])
 const seed=Float32Array.from({length:16384},r)
 function n(x,y,mask=127){
  const u=Math.floor(x),v=Math.floor(y),f=smooth(0,1,x-u),g=smooth(0,1,y-v)
  const at=(x,z)=>seed[(x&mask)+((z&mask)<<7)]
  return mix(mix(at(u,v),at(u+1,v),f),mix(at(u,v+1),at(u+1,v+1),f),g)
 }
 // Keep sub-metre leaf texture off the elevation grid. Crown clumps
 // occupy 2–7 metres, with a soft lee side and a sharper sunward edge.
 const grain=new Uint8Array(512*512*4)
 for(let i=0;i<grain.length;i+=4){
  const x=(i>>2)%512/512,z=(i>>11)/512
  const fine=n(x*128,z*128),fold=n(x*64,z*64,63),mass=n(x*32,z*32,31)
  const light=.6*(fold-n(x*64+.48,z*64-.4,63))+.4*(fine-n(x*128+.48,z*128-.42))
  const v=.25*mass+.35*fold+.28*fine+.12*r()
  const f=clamp(82+v*193+light*119,42,255)
  grain[i]=f;grain[i+1]=f;grain[i+2]=f*.97;grain[i+3]=255
 }
 const tex=new T.DataTexture(grain,512,512)
 tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.minFilter=T.LinearMipmapLinearFilter
 tex.magFilter=T.LinearFilter;tex.generateMipmaps=true;tex.colorSpace=T.SRGBColorSpace;tex.needsUpdate=true
 const mat=new T.MeshLambertMaterial({map:tex,side:T.DoubleSide,vertexColors:true})
 // At survey altitude the observer is above the dense mist pooled in the
 // valleys. Keep the normal scene fog for the ground and reflected cameras.
 mat.onBeforeCompile=shader=>{
  shader.vertexShader='varying float ridgeHeight;\n'+shader.vertexShader.replace('#include <begin_vertex>',
   '#include <begin_vertex>\nridgeHeight=position.y;')
  shader.fragmentShader='varying float ridgeHeight;\n'+shader.fragmentShader.replace('#include <fog_fragment>',`
   #if defined(USE_FOG) && defined(FOG_EXP2)
    float high=smoothstep(18.,50.,cameraPosition.y);
    float clearAir=smoothstep(18.,93.,ridgeHeight);
    float optical=vFogDepth*fogDensity*mix(1.,1.17-.47*clearAir,high);
    gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor,1.-exp(-optical*optical));
   #else
    #include <fog_fragment>
   #endif`)
 }
 // Irregular watersheds, separated by lighter mist at the foot of each
 // slope. Both the crest spacing and the drainage cuts vary in world space.
 const crest=(t,width)=>Math.exp(-(t*t)/(width*width))
 const nx=68,rows=55,pitch=nx+3
 const indices=[],skirts=[]
 for(let j=0;j<rows;j++)for(let k=-1;k<=nx;k++){
  const l=j*pitch+k+1
  const row=k===-1||k===nx?skirts:indices
  row.push(l,l+pitch,l+1,l+1,l+pitch,l+pitch+1)
 }
 const faces=indices.concat(skirts)
 for(let tile=0;tile<16;tile++){
  const pos=[],col=[],uv=[]
  for(let j=0;j<=rows;j++)for(let k=-1;k<=nx+1;k++){
   const u=((tile*nx+k+16*nx)%(16*nx))*Math.PI/(8*nx),h=j/rows
   const d=145+620*h*h+95*h
   const x=d*Math.sin(u),z=d*Math.cos(u)
   const basin=n(x*.004,z*.004),drift=n(7+x*.006,5+z*.006)
   const fold=n(x*.014+.67*drift,z*.014+.73*basin)
   const shelf=n(x*.029+.71*fold,z*.029-.5*drift)
   const shade=n(x*.065,z*.065),fine=n(x*.127,z*.127)
   const range=d+(basin-.5)*(36+d*.12)+(drift-.5)*37
   const relief=18*(basin-.5)+23*(fold-.5)+10*(shelf-.5)+3.4*(shade-.5)+1.28*(fine-.5)
   const near=crest(range-219,62),middle=crest(range-351,77)
   const outer=crest(range-509,94),far=crest(range-713,119)
   const course=x+40+20*Math.sin((z+150)*.023)+23*(drift-.5)
   const cut=smooth(6,75+57*h,Math.abs(course))
   const valley=1-.67*(1-cut)*smooth(-25,-118,z)*(1-smooth(-340,-575,z))
   const y=mix(-40,valley*(13+30*near+47*middle+63*outer+73*far+
    relief*(.59+.96*h)+9*(drift-.5)),smooth(0,9,j))
   pos.push(x,y,z)
   uv.push((x-.34*y+8*drift)/217,(z-.24*y-12*fold)/217)
   const c=land.clone().lerp(bare,smooth(.5,.9,fold)*(.29+.56*shelf))
   c.multiplyScalar(.48+.37*fold+.34*shade+.35*fine+.17*shelf)
   col.push(c.r,c.g,c.b)
  }
  const g=new T.BufferGeometry()
  g.setIndex(faces);g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setAttribute('color',new T.Float32BufferAttribute(col,3))
  // Neighbour samples share the exact seam normal, then leave the draw list.
  g.computeVertexNormals();g.setIndex(indices)
  const mesh=new T.Mesh(g,mat);mesh.name='分水岭 · '+tile;scene.add(mesh)
 }
 // Concentrate the sky samples around the horizon where long, low bands
 // of cloud pass behind several ranges. No horizon card or camera offset.
 const dome=new T.SphereGeometry(1200,192,44),p=dome.attributes.position,hues=[]
 const overcast=new T.Color([0xfff9de,0x91b1c1,0xfce2bf,0xf1f3f5][s])
 const blue=new T.Color([0x7b95a1,0x253747,0x91a1b7,0x8ea4b6][s])
 for(let i=0;i<p.count;i++){
  let x=p.getX(i)/1200,y=p.getY(i)/1200,z=p.getZ(i)/1200
  const altitude=y*(.14+.86*y**4),scale=Math.sqrt(Math.max(0,1-altitude*altitude))/Math.max(1e-7,Math.hypot(x,z))
  x*=scale;z*=scale;y=altitude;p.setXYZ(i,x*1200,y*1200,z*1200)
  const mass=n(x*3.4+z*1.9,y*15+z*.65)
  const fold=n(x*9+z*6,y*54+.83*mass),fleck=n(x*22+z*12,y*104+1.8*fold)
  const f=smooth(-.053,.21,y)*(.15+.78*smooth(.29,.8,.48*mass+.33*fold+.19*fleck))
  const c=overcast.clone().lerp(blue,f).multiplyScalar((s===1?.71:1.19)*(.78+.38*mass))
  hues.push(c.r,c.g,c.b)
 }
 dome.setAttribute('color',new T.Float32BufferAttribute(hues,3))
 const sky=new T.Mesh(dome,new T.MeshBasicMaterial({vertexColors:true,side:T.BackSide,depthWrite:false,fog:false}))
 // Put the sky at infinity in the main view and in the reflected lens.
 // Using homogeneous far depth keeps the dome when the walk view has
 // a 92 m far plane, without moving the landscape with the observer.
 sky.material.onBeforeCompile=shader=>{
  shader.vertexShader=shader.vertexShader.replace('#include <project_vertex>',`
   vec4 mvPosition=vec4(mat3(viewMatrix)*transformed,1.);
   gl_Position=projectionMatrix*mvPosition;
   gl_Position.z=gl_Position.w;`)
 }
 sky.name='云顶';sky.frustumCulled=false;sky.renderOrder=100;scene.add(sky)
}
// Foundations grown into the shore, with a gravel fan at their feet.
// All dimensions in metres. Caps, wall faces and talus use a shared rock mesh.
function shoulders(scene,s,base,r){
 const o=new T.Object3D(),C=new T.Color()
 const batch=(count,name)=>{
   const mesh=new T.InstancedMesh(base.geometry,base.material,count)
   mesh.name=name;mesh.count=0;mesh.receiveShadow=mesh.castShadow=true;scene.add(mesh)
   return (x,y,z,w,h,d,shade,angle=0,tilt=.07)=>{
    o.position.set(x,y,z);o.rotation.set((r()-.5)*tilt,angle,(r()-.5)*tilt)
    o.scale.set(w,h,d);o.updateMatrix()
    mesh.setMatrixAt(mesh.count,o.matrix)
    mesh.setColorAt(mesh.count++,C.set(shade).multiplyScalar(.78+.44*r()))
   }
 }
 const green=[0x707240,0x435739,0x907046,0xd3dbdd][s],rock=[0x646052,0x4b4940,0x685948,0x838784][s]
 const gate=batch(140,'F05 • folded sandstone')
 for(const a of [-1,1]){
  for(let j=0;j<6;j++){
   const x=-43+a*(13.7+j*2.5),z=a>0?-39+j*1.28:-42-j*.65
   const upper=18.3+1.4*Math.sin(j*1.2)+r()*2
   for(let k=0;k<5;k++){
    const f=k/4,top=k===4
    gate(x,1.2+f*(upper-1.2),z-f,3.3+r(),2.94,2.65+r()*.68,top?green:rock,.2+.14*r(),.24)
   }
  }
  for(let j=0;j<26;j++){
   const x=a<0?-59.4-j*.42:-30.6+j*.43,z=a<0?-39.9-r()*1.4:-32.6+j*.64+r()*1.5
   if(clear(x,z)<2.3)continue
   const h=.64+r()**2*3.29
   gate(x,height(x,z)+h*.19,z,1.08+.47*h,h,1.65,r()<.38?green:rock,r()*3,.36)
  }
 }
 const flat=batch(169,'F07 • flood-scoured shelves')
 // Follow the 0.78 m contour. The ford runs south and must remain free.
 function shoreline(z){
  let x=rx(z)+5
  while(x<37&&height(x,z)<.78)x+=.052
  return x
 }
 for(let j=0;j<22;j++){
  const z=53.12+j*.31,x=shoreline(z)+.14*r()-.04
  if(clear(x,z)<1.14)continue
  const w=.43+.49*r()
  flat(x,.345,z,w,.61,w*.81,rock,.43+r()*.48,.25)
  if(j%2===0)flat(x+.12,.88,z,w*1.16,.105+.12*r(),w*.95,green,.18+r()*.37,.12)
 }
 for(let j=0;j<94;j++){
  const z=53.25+r()*6.19,x=shoreline(z)-.23-r()*1.09
  if(clear(x,z)<.72||height(x,z)<-.56)continue
  const w=.072+r()**2*.36
  flat(x,height(x,z)-.03,z,w,w*.66,.76*w,rock,r()*3,.41)
 }
 const fore=batch(47,'F02 • near-side moss shelf')
 for(let j=0;j<42;j++){
  const side=j%2?1:-1,x=-88+side*(1.75+r()*4.22),z=108.85+r()*3.3
  const w=.36+r()**2*1.31
  fore(x,height(x,z)-.2*w,z,w,w*.52,w*.87,j%3?green:rock,r()*3,.56)
 }
}
