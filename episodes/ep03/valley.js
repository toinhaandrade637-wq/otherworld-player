import * as T from '../../assets/props/vendor/three-r170/three.module.min.js'
import {rx,cut,waterBase,floorInfo,clamp,mix,smooth} from './layout.js?v=20'
import {detail,rockBatch,backlight} from './detail.js?v=20'
const C=v=>new T.Color(v)
export function random(seed=74){return ()=>((seed=Math.imul(1664525,seed)+1013904223|0)>>>0)/4294967296}
function moss(s){
 const r=random(),n=512,cv=document.createElement('canvas');cv.width=cv.height=n
 const g=cv.getContext('2d'),im=g.createImageData(n,n)
 const relief=new Uint8Array(n*n*4)
 const grid=Float32Array.from({length:256*256},r)
 function field(i,j,w){
  let a=i*w/n,b=j*w/n,x=Math.floor(a),y=Math.floor(b),u=smooth(0,1,a-x),v=smooth(0,1,b-y),d=(i,j)=>grid[i%w+(j%w)*256]
  return mix(mix(d(x,y),d(x+1,y),u),mix(d(x,y+1),d(x+1,y+1),u),v)
 }
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){
  let val=.18*field(i,j,4)+.19*field(i,j,9)+.13*field(i,j,18)+.18*field(i,j,40)+.12*field(i,j,72)+.2*r()
  const crack=smooth(.022,0,Math.abs(field(i,j,18)+.08*field(i,j,72)-.56))
  const k=clamp((val-.45)*(s===3?130:420)+184-(s===3?7:53)*crack,53,251)
  relief.set([k,clamp(120+val*174,80,255),0,255],4*(j*n+i))
  im.data.set([k,k,Math.min(255,k*1.02),255],4*(j*n+i))
 }
 g.putImageData(im,0,0)
 for(let j=0;j<(s===3?450:4200);j++){
  const x=r()*n,y=r()*n,b=r()**3
  g.fillStyle=s===2?['#fcb95c99','#b2512155','#3a201075','#ffdc91ac'][j%4]:['#473c2399','#ffdf9388','#37281455','#fafbec87'][j%4]
  g.beginPath();g.ellipse(x,y,.55+b,1.1+b*(s===2?6:2.2),r()*3.14,0,Math.PI*2);g.fill()
 }
 const tex=new T.CanvasTexture(cv);tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4
 const bump=new T.DataTexture(relief,n,n);bump.flipY=true;bump.wrapS=bump.wrapT=T.RepeatWrapping
 bump.generateMipmaps=true;bump.minFilter=T.LinearMipmapLinearFilter;bump.magFilter=T.LinearFilter;bump.needsUpdate=true
 return [tex,bump]
}
// Bank limits are shared by the river mesh and the terrain shoulder. The
// eastern channel turns away before the open gorge instead of overhanging it.
function banks(z){
 const mid=rx(z),main=10.1+5.2*smooth(-31,-17,z)
 const cove=16.4*smooth(19,7,Math.abs(z-56))
 const edge=mid+main+cove
 const east=mix(Math.min(edge,12.85),edge,smooth(22,30,z))
 const west=main-2.42*smooth(-30,-20,z)*smooth(0,-9,z)
 return [mid-west,mid,east]
}
function embankment(x,z,y,clearance){
 const [l,,r]=banks(z),side=Math.min(Math.abs(x-l),Math.abs(x-r))
 const cap=Math.abs(Math.abs(z)-144)
 if((side>3.4&&cap>4)||x<l-3.5||x>r+3.5||Math.abs(z)>149)return y
 const rim=Math.max(smooth(3.4,.65,side),smooth(4,1,cap))
 const crest=waterBase(z)+2.2*mix(.3,1,smooth(-12,-9,z))+.62+.17*Math.sin(x*1.13+z*.72)
 return mix(y,Math.max(y,crest),rim*smooth(.04,.85,clearance))
}
let baseline
function ground(scene,s){
 if(!baseline){
  const g=new T.PlaneGeometry(320,320,400,400);g.rotateX(-Math.PI/2)
  const p=g.attributes.position,a=[]
  for(let i=0;i<p.count;i++){
   const x=p.getX(i),z=p.getZ(i),[y,d]=floorInfo(x,z)
   p.setY(i,embankment(x,z,y,d));a.push(d)
  }
  g.computeVertexNormals()
  baseline={g,a}
 }
 const geo=baseline.g.clone(),p=geo.attributes.position,n=geo.attributes.normal
 const colors=[], earth=C([0x746f5a,0x504d41,0x956e43,0xe1e6e9][s]),leaf=C([0x63753a,0x375437,0x8b5b28,0xe9eef0][s]),stone=C([0x554e40,0x3d4140,0x57483b,0x777673][s])
 const light=C([0xb1ad63,0x4c724c,0xe39e40,0xffffff][s])
 const r=random(111)
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),z=p.getZ(i),d=baseline.a[i],y=p.getY(i)
  let m=Math.sin(x*.5+Math.sin(z*.8))+Math.cos(z*.64)+Math.sin((x+z)*1.63)*.48
  let c=leaf.clone().lerp(light,smooth(-.3,2.5,m)*.52)
  c.lerp(earth,1-smooth(-1.6,1.3,d+m*.4))
  const ring=Math.hypot(x+88,z-101)
  if(ring<11&&s<3){
   c.lerp(leaf,.19+.45*smooth(-1,1,m)+.25*smooth(6,3,ring))
   c.multiplyScalar(.77+.44*smooth(7,2,ring))
  }
  c.lerp(stone,1-smooth(.24,.89,n.getY(i)))
  if(s!==3&&Math.abs(x-rx(z))<31){
   const damp=smooth(1.3,.08,y-waterBase(z)-[.73,1.54,.15][s]+.11*m)
   c.lerp(earth,.56*damp).multiplyScalar(1-.29*damp)
  }
  c.multiplyScalar((.88+.25*r()+.12*m)*(y<0?.59:1))
  if(s===0||s===2){
   const patch=Math.sin(x*1.22+z*.23+Math.cos(z*.99))+Math.sin(z*.93+x*.32)+Math.sin(x*2.85+z*3.19)*.44
   c.multiplyScalar((.76+.67*smooth(-.5,1.4,patch))*(d>4?.85:1.16))
  }
  colors.push(c.r,c.g,c.b)
  geo.attributes.uv.setXY(i,x/6,z/6)
 }
 geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 const [map,bump]=moss(s),mat=new T.MeshStandardMaterial({map,vertexColors:true,roughness:s===1?.58:.98,roughnessMap:bump,bumpMap:bump,bumpScale:s===3?.04:.14})
 // Displaced earth, sheen and the shadow-pattern of the overhead leaf clusters.
 // Separate the large forest opening from granular contact shading at the stone seats.
 if(s===0||s===2)mat.onBeforeCompile=sh=>{
  sh.fragmentShader=sh.fragmentShader.replace('#include <opaque_fragment>',`
    vec2 earth=vMapUv*6.;
    vec2 local=earth-vec2(-88.,101.);
    float distanceToHut=length((local-vec2(7.5,-3.))*vec2(.87,1.12));
    float penumbra=smoothstep(1.2,5.,distanceToHut);
    float windows=dot(local-vec2(.2,-3.1),vec2(.49,.84));
    float cloud=texture2D(map,earth*.064+vec2(.44,.17)).r;
    float holes=texture2D(map,earth*.24).r;
    float sun=smoothstep(.48,.59,.38*cloud+.62*holes);
    float pool=exp(-.097*windows*windows)*exp(-.006*dot(local,local));
    float ring=1.-smoothstep(.26,.57,abs(length(local)-5.));
    float patches=pool*(.26+.74*sun)+.14*sun;
    outgoingLight*=mix(.56,1.,penumbra)*(1.-.27*ring);
    outgoingLight+=diffuseColor.rgb*vec3(2.85,2.17,1.27)*patches*penumbra;
    #include <opaque_fragment>`)
 }
 // Tile the index buffers only. Adjacent patches share normals, texture coordinates and vertices.
 const ix=geo.index.array
 for(let z=0;z<400;z+=50)for(let x=0;x<400;x+=50){
  const subset=new T.BufferGeometry(),box=new T.Box3(),q=new T.Vector3()
  for(const key in geo.attributes)subset.setAttribute(key,geo.attributes[key])
  const indices=new Uint32Array(50*50*6)
  for(let i=0;i<50;i++){
   const start=((z+i)*400+x)*6
   indices.set(ix.subarray(start,start+300),300*i)
  }
  for(let i=0;i<=50;i++)for(let j=0;j<=50;j++)box.expandByPoint(q.fromBufferAttribute(p,(z+i)*401+x+j))
  subset.setIndex(new T.BufferAttribute(indices,1))
  subset.boundingBox=box;subset.boundingSphere=box.getBoundingSphere(new T.Sphere())
  const ground=new T.Mesh(subset,mat)
  ground.receiveShadow=true;ground.name='Valley · 0.8 m grid';scene.add(ground)
 }
 // Recessed gorge, denser natural stone faces outside the two landing zones.
 const rocks=rockBatch(s,1550)
 const o=new T.Object3D(),base=C(s===3?0x908f8d:0x736e64)
 let at=0
 for(let i=0;i<2;i++)for(let x=15;x<135;x+=2.6){
  for(let j=0;j<9;j++){
   const lip=Math.sin(x*.38+i+j*.51),seam=Math.sin(1.27*x+.45*j+i)
   const z=(i?20.6:-.6)+(r()-.5)*1.4+.61*lip
   o.position.set(x+.86*Math.sin(2*j+x*.32),.94-3*j+.38*r()+.58*seam,z)
   o.scale.set(1.91+r()+.21*lip,2.02+r()+.21*seam,.9+r()*.86)
   o.rotation.set(r()*.4-.22,r()*.8-.39,r()*.38-.16)
   if(j<=1&&Math.abs(x-50)<5.6)o.position.y=Math.min(o.position.y,2.8-o.scale.y*1.2)
   o.updateMatrix()
   rocks.setMatrixAt(at,o.matrix);rocks.setColorAt(at++,base.clone().multiplyScalar((.53+r()*.8)*(1-j*.093)))
  }
 }
 for(let i=0;i<480;i++){
  const z=r()*104-42,x=rx(z)+(r()>.5?1:-1)*(7.5+r()*3.7),[y,d]=floorInfo(x,z)
  if(d<.5||cut(x,z)>0)continue
  const f=.12+r()**3*.83
  o.position.set(x,y-.14*f-.05,z);o.scale.set(f,f*(.35+r()*.55),f*.79);o.rotation.set(r(),r(),r());o.updateMatrix();rocks.setMatrixAt(at,o.matrix);rocks.setColorAt(at++,base.clone().multiplyScalar(.66+r()*.8))
 }
 for(let k=0;k<111;k++){
  const z=40+r()*32,x=rx(z)+7.20+1.53*r(),[y,d]=floorInfo(x,z)
  const w=.41+r()*.88
  if(d<w+.45||Math.abs(z-51)<2.1||z>62&&z<69)continue
  o.position.set(x,y-.13,z);o.scale.set(w,.25+r()*.21,w*.89)
  o.rotation.set(.12*r(),r()*3.1,.23*r());o.updateMatrix()
  rocks.setMatrixAt(at,o.matrix)
  rocks.setColorAt(at++,C(s===3?0xc0c8bf:k%3?0x77755a:0x858550).multiplyScalar(.8+.35*r()))
 }
 rocks.name='F08 rocks';rocks.count=at;rocks.receiveShadow=true;scene.add(rocks)
 return rocks
}
function river(scene,s){
 const geom=new T.PlaneGeometry(2,2,76,640),p=geom.attributes.position
 const bed=[],grid=baseline.g.attributes.position
 for(let i=0;i<p.count;i++){
  const z=-p.getY(i)*144,[l,m,r]=banks(z),u=p.getX(i)
  const fall=smooth(-13.5,-11.5,z)*smooth(-7,-9,z)
  const x=m+u*(u>0?r-m:m-l)+fall*(-18-m)*.78*(1-u*u)
  // Close the final strip beneath the bank, including the distant ends.
  const rim=Math.max(smooth(.954,1,Math.abs(u)),smooth(143,144,Math.abs(z)))
  const seam=.16*Math.sin(x*1.6)+.12*Math.cos(x*3.1+z)
  p.setXYZ(i,x,waterBase(z)-2.55*rim,z+fall*(.5*(-10.5-z)+seam))
  const u0=(x+160)/.8,v0=(z+160)/.8,a=Math.floor(u0),b=Math.floor(v0),q=b*401+a
  bed.push(mix(mix(grid.getY(q),grid.getY(q+1),u0-a),mix(grid.getY(q+401),grid.getY(q+402),u0-a),v0-b))

 }
 geom.setAttribute('bed',new T.Float32BufferAttribute(bed,1))
 geom.computeVertexNormals()
 const u={time:{value:0},level:{value:0},winter:{value:s===3?1:0},mud:{value:s===1?1:0},hi:{value:C([0xacc5b3,0xabc4cf,0xd8b77e,0xe1edf2][s])},lo:{value:C([0x244735,0x314c56,0x495036,0x7c919b][s])}}
 Object.assign(u,T.UniformsUtils.clone(T.UniformsLib.fog))
 const mat=new T.ShaderMaterial({uniforms:u,side:T.DoubleSide,fog:true,vertexShader:`
  #include <fog_pars_vertex>
  attribute float bed;varying float depthAtBank;
  uniform float time,level,winter;varying vec3 wp;varying float falls;
  void main(){wp=position;falls=smoothstep(-12.55,-11.65,wp.z)*(1.-smoothstep(-9.,-8.25,wp.z));
  wp.y+=level*mix(.3,1.,smoothstep(-12.,-9.,wp.z))+(1.-winter)*(.025*sin(4.1*wp.x+3.2*wp.z-2.4*time)+.017*cos(2.*wp.x-7.*wp.z+3.*time));
  float surge=1.-smoothstep(2.,7.2,distance(wp.xz,vec2(44.,56.)));
  wp.y+=surge*smoothstep(1.42,2.18,level)*(.54+.035*sin(wp.x*1.63+time*4.));
  // The eastern landing lies in the lee of the pontoon.
  wp.y-=.054*smoothstep(1.46,2.16,level)*(1.-smoothstep(1.35,3.4,distance(wp.xz,vec2(33.25,51.43))));
  depthAtBank=wp.y-bed;
  vec4 mvPosition=viewMatrix*vec4(wp,1.);
  gl_Position=projectionMatrix*mvPosition;
  #include <fog_vertex>
 }`,
 fragmentShader:`
 #include <fog_pars_fragment>
 varying float depthAtBank;
 uniform vec3 hi,lo;uniform float time,winter,mud,level;varying vec3 wp;varying float falls;
 float hash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
 float n(vec2 p){vec2 a=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(a),hash(a+vec2(1,0)),f.x),mix(hash(a+vec2(0,1)),hash(a+vec2(1,1)),f.x),f.y);}
 void main(){
 vec2 p=wp.xz;float t=time*(1.-winter);
 float meander=n(p*.29-vec2(.1,t*.19));
 p.y+=meander*.66;p.x+=meander*1.25;
 float a=n(p*vec2(1.14,4.8)-vec2(.16,t*1.55));float b=n(p*vec2(5.5,13.)+vec2(t*.6,-t*2.6));
 float d=n(p*vec2(.46,1.1)+vec2(a*.42,-t*.9));
 vec3 v=normalize(cameraPosition-wp);
 vec3 face=normalize(cross(dFdx(wp),dFdy(wp)));
 if(dot(face,v)<0.)face=-face;
 vec3 N=normalize(mix(vec3(0.,1.,0.),face,falls)+vec3(.2*(a-.5),0.,.32*(b-.5)+.31*(d-.5)));
 float f=pow(1.-clamp(dot(v,N),0.,1.),3.);
 vec3 base=mix(lo,vec3(.11,.079,.053),mud*level*.34);
 float shelf=1.-smoothstep(.02,1.16,depthAtBank);
 base=mix(base,vec3(.126,.109,.064),shelf*.66*(1.-winter));
 vec2 reflected=reflect(-v,N).xz;
 float canopy=n(wp.xz*.22+reflected*2.7+vec2(.55*a,1.8*b));
 float clearSky=smoothstep(.49,.89,canopy)*(.45+.48*d);
 vec3 reflection=mix(lo*.44,hi,clearSky);
 vec3 color=mix(base*(.55+.53*d+.19*meander),reflection,.075+f*.71);
 color+=vec3(.96,.93,.82)*pow(max(dot(reflect(-v,N),normalize(vec3(32.,62.,-31.))),0.),146.)*.44;
 float froth=smoothstep(.56,.89,a*.37+b*.28+d*.35);
 float edge=(1.-smoothstep(.03,.31,depthAtBank))*(.07+.55*froth);
 float foam=froth*mud*.37+edge;
 if(falls>.001){
  float channel=n(vec2(wp.x*1.31,wp.y*.16));
  float threads=n(vec2(wp.x*6.4,(wp.y-wp.z)*.92+t*4.5))*.61+.39*n(vec2(wp.x*18.,wp.y*1.2+t*6.));
  float spray=smoothstep(.24,.82,.64*threads+.36*channel);
  color=mix(color,mix(lo*.64,hi,.06+.11*channel+.74*spray*spray),falls);
 }
 float churn=exp(-abs(wp.z+8.+meander*.9)*1.14)*(.14+.59*b+.25*froth);
 color=mix(color,hi,clamp(foam+churn,0.,.88)*(1.-winter));
 color+=winter*(.08+.08*b+.18*smoothstep(.465,.495,abs(fract(1.8*d+p.x*.9+p.y*.25)-.5)));
 gl_FragColor=vec4(color,(falls>.01||winter>.5)?1.:.13+.74*b);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 #include <fog_fragment>
 }`})
 const mesh=new T.Mesh(geom,mat);mesh.name='Upstream → falls → floodplain';scene.add(mesh)
 const r=random(7),drips=new Float32Array(1860*3),g=new T.BufferGeometry()
 g.setAttribute('position',new T.BufferAttribute(drips,3))
 const mist=new T.Points(g,new T.PointsMaterial({color:0xe2f3ed,size:.115,opacity:.19,transparent:true,depthWrite:false}));mist.frustumCulled=false;scene.add(mist)
 mist.material.onBeforeCompile=shader=>{
  shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',
   'diffuseColor.a *= 1.0-smoothstep(.04,.5,length(gl_PointCoord-.5));\n#include <opaque_fragment>')
 }
 const seeds=Array.from({length:1860},()=>[r(),r(),r()])
 return (t,state)=>{
  const h=s===1?mix(2.2,.15,state.drop):s===0?.73+state.lift*.25:s===3?.27:.15
  u.time.value=t;u.level.value=h
  mist.visible=s!==3
  for(let i=0;i<1860;i++){
   const [x,off,q]=seeds[i],l=(off+t*.69)%1
   const z=-8.83+q*2.4+l*1.57
   drips[i*3]=-18.1+(2*x-1)*(4.73+h*.77)+l*1.4
   drips[i*3+1]=h+4*l*(1-l)*q**2*1.15;drips[i*3+2]=z
  }
  g.attributes.position.needsUpdate=true
 }
}
function air(scene,s){
 const r=random(37),n=s===1?3400:1450,count=s===1?2:1
 const pos=new Float32Array(n*3*count),p=new T.BufferAttribute(pos,3),g=new T.BufferGeometry()
 g.setAttribute('position',p)
 const starts=Array.from({length:n},()=>[r()*48,r()*29,r()*48])
 const cloud=s===1?new T.LineSegments(g,new T.LineBasicMaterial({color:0xc7e5eb,transparent:true,opacity:.26,depthWrite:false})):new T.Points(g,new T.PointsMaterial({size:[.03,.1,.095,.06][s],color:[0xffec96,0xbad2dc,0xffb641,0xffffff][s],transparent:true,opacity:s===0?.52:.79,depthWrite:false}))
 cloud.frustumCulled=false;scene.add(cloud)
 const speed=[.12,18,1.38,1.1][s],wind=[.21,3.25,4.3,.65][s]
 return (t,cam)=>{
  const {x,y,z}=cam.position
  for(let i=0;i<n;i++){
   const [a,b,c]=starts[i],j=i*3*count
   pos[j]=((a-x+wind*t)%48+48)%48-24+x
   pos[j+1]=((b-y-t*speed)%29+29)%29+y-10
   pos[j+2]=((c-z+.21*Math.sin(t+i))%48+48)%48-24+z
   if(count===2){pos[j+3]=pos[j]-.09;pos[j+4]=pos[j+1]+.62;pos[j+5]=pos[j+2]}
  }p.needsUpdate=true
 }
}
export function valley(scene,s){
 scene.background=C([0xeff1df,0x92adb6,0xf8d9a4,0xe4e8e9][s])
 scene.fog=new T.FogExp2([0xb8cabc,0x6f959f,0xe6c69c,0xcbd4dc][s],.017)
 const sky=new T.HemisphereLight([0xf4fff6,0xbbe3ff,0xfff6db,0xfffbfe][s],[0x65573a,0x42484a,0x7e5545,0x9da9bc][s],[1.63,1.38,1.55,1.77][s])
 const sun=new T.DirectionalLight([0xfff2c3,0xc6e2fb,0xffd097,0xfff8e3][s],[2.75,1.04,3.02,1.56][s])
 sun.castShadow=true;sun.shadow.mapSize.set(1536,1536);Object.assign(sun.shadow.camera,{left:-31,right:31,bottom:-31,top:31,near:2,far:165});sun.shadow.normalBias=.046;sun.shadow.bias=-.00022
 scene.add(sun,sky,sun.target)
 const rockFaces=ground(scene,s)
 detail(scene,s,random(976),rockFaces,random(229),random(590))
 const water=river(scene,s),weather=air(scene,s)
 let linked=false
 return (t,state,cam,aim)=>{
  if(!linked){
   const herb=scene.getObjectByName('林下蕨草')
   if(herb)backlight(herb.userData.nativeMat||herb.material)
   linked=true
  }
  const high=smooth(13,45,cam.position.y)
  scene.fog.density=mix([.013,.021,.014,.016][s],.00245,high)
  if(sun.target.position.distanceTo(aim)>3||!sun.shadow.map||scene.userData.sunDirty){
   sun.target.position.copy(aim);sun.position.copy(aim).add(new T.Vector3(32,62,-31))
  }
  water(t,state);weather(t,cam)
 }
}
