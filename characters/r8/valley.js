import * as T from './three.js'
import {paths,sheltered,rx,cut,waterBase,floorInfo,clamp,mix,smooth} from './layout.js'
import {detail,rockBatch,backlight} from './detail.js'
const C=v=>new T.Color(v)
export function random(seed=74){return ()=>((seed=Math.imul(1664525,seed)+1013904223|0)>>>0)/4294967296}
// The relief and the first paint layer have no seasonal state. Preserve
// the two original pigment curves and the exact sequence of litter strokes.
let soilPixels
function makeSoilPixels(){
 const r=random(),n=512,relief=new Uint8Array(n*n*4)
 const green=new Uint8ClampedArray(n*n*4),snow=new Uint8ClampedArray(n*n*4)
 const grid=Float32Array.from({length:256*256},r)
 function field(i,j,w){
  let a=i*w/n,b=j*w/n,x=Math.floor(a),y=Math.floor(b),u=smooth(0,1,a-x),v=smooth(0,1,b-y),d=(i,j)=>grid[i%w+(j%w)*256]
  return mix(mix(d(x,y),d(x+1,y),u),mix(d(x,y+1),d(x+1,y+1),u),v)
 }
 function paint(dst,index,k){
  dst[index]=dst[index+1]=k;dst[index+2]=Math.min(255,k*1.02);dst[index+3]=255
 }
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){
  const a=field(i,j,18),b=field(i,j,72),index=4*(j*n+i)
  const val=.18*field(i,j,4)+.19*field(i,j,9)+.13*a+.18*field(i,j,40)+.12*b+.2*r()
  const crack=smooth(.022,0,Math.abs(a+.08*b-.56))
  relief[index]=clamp(32+val*196-49*crack,0,255)
  relief[index+1]=clamp(108+val*177+21*crack,80,255)
  relief[index+2]=clamp(232+35*val-89*crack,90,255)
  relief[index+3]=255
  paint(green,index,clamp((val-.45)*352+191,106,251))
  paint(snow,index,clamp((val-.45)*125+191,106,251))
 }
 return {n,relief,green,snow,strokes:Float64Array.from({length:4200*4},r)}
}
function moss(s){
 const {n,relief,green,snow,strokes}=soilPixels??=makeSoilPixels()
 // A fresh canvas and GPU resources belong to this scene alone.
 const cv=document.createElement('canvas');cv.width=cv.height=n
 const g=cv.getContext('2d'),im=g.createImageData(n,n)
 im.data.set(s===3?snow:green)
 g.putImageData(im,0,0)
 for(let j=0;j<(s===3?450:4200);j++){
  const i=4*j,x=strokes[i]*n,y=strokes[i+1]*n,b=strokes[i+2]**3
  g.fillStyle=s===2?['#fcb95c99','#b2512155','#3a201075','#ffdc91ac'][j%4]:['#473c2399','#ffdf9388','#37281455','#fafbec87'][j%4]
  g.beginPath();g.ellipse(x,y,.55+b,1.1+b*(s===2?6:2.2),strokes[i+3]*3.14,0,Math.PI*2);g.fill()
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
// Partition once. Only the per-season BufferAttributes go to the renderer.
// The static index data replaces the original full-size triangle list.
function groundTiles(g){
 const ix=g.index.array,p=g.attributes.position,tiles=[],q=new T.Vector3()
 for(let z=0;z<400;z+=50)for(let x=0;x<400;x+=50){
  const indices=new Uint32Array(50*50*6),box=new T.Box3()
  for(let i=0;i<50;i++){
   const start=((z+i)*400+x)*6
   indices.set(ix.subarray(start,start+300),300*i)
  }
  for(let i=0;i<=50;i++)for(let j=0;j<=50;j++)box.expandByPoint(q.fromBufferAttribute(p,(z+i)*401+x+j))
  tiles.push({indices,box})
 }
 g.setIndex(null)
 return tiles
}
let baseline
function ground(scene,s){
 if(!baseline){
  const g=new T.PlaneGeometry(320,320,400,400);g.rotateX(-Math.PI/2)
  const p=g.attributes.position,a=[]
  for(let i=0;i<p.count;i++){
   const x=p.getX(i),z=p.getZ(i),[y,d]=floorInfo(x,z)
   p.setY(i,embankment(x,z,y,d));a.push(d)
   g.attributes.uv.setXY(i,x/6,z/6)
  }
  g.computeVertexNormals()
  baseline={g,a,tiles:groundTiles(g)}
 }
 const geo=baseline.g.clone(),p=geo.attributes.position,n=geo.attributes.normal
 const colors=new Float32Array(p.count*3),c=new T.Color()
 const earth=C([0x746f5a,0x504d41,0x956e43,0xe1e6e9][s]),leaf=C([0x63753a,0x375437,0x8b5b28,0xe9eef0][s]),stone=C([0x554e40,0x3d4140,0x57483b,0x777673][s])
 const light=C([0xb1ad63,0x4c724c,0xe39e40,0xffffff][s])
 const r=random(111)
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),z=p.getZ(i),d=baseline.a[i],y=p.getY(i)
  let m=Math.sin(x*.5+Math.sin(z*.8))+Math.cos(z*.64)+Math.sin((x+z)*1.63)*.48
  c.copy(leaf).lerp(light,smooth(-.3,2.5,m)*.52)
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
  c.toArray(colors,i*3)
 }
 geo.setAttribute('color',new T.BufferAttribute(colors,3))
 const [map,bump]=moss(s),mat=new T.MeshStandardMaterial({map,vertexColors:true,roughness:s===1?.58:.98,roughnessMap:bump,aoMap:bump,bumpMap:bump,bumpScale:s===3?.032:.115})
 // A broad oblique sample and an undistorted detail layer break up the
 // repeated six-metre texture. Occlusion is stored in blue, height in red.
 mat.onBeforeCompile=sh=>{
  sh.fragmentShader=sh.fragmentShader.replace('#include <map_fragment>',`
    #include <map_fragment>
    vec2 earth=vMapUv*6.;
    vec2 strata=mat2(.74,.68,-.68,.74)*earth;
    vec3 macro=texture2D(map,strata*.049+vec2(.39,.76)).rgb;
    float loam=smoothstep(.19,.76,macro.g);
    vec3 grain=texture2D(map,strata*.481+macro.rr*.027).rgb;
    diffuseColor.rgb*=mix(vec3(.78,.74,.68),vec3(1.18,1.22,1.07),loam);
    vec2 pebbleUV=mat2(.839,-.546,.546,.839)*earth*1.062;
    vec3 pebbles=texture2D(map,pebbleUV+grain.rg*.018).rgb;
    float bed=texture2D(bumpMap,strata*.69).r;
    diffuseColor.rgb*=clamp(.61+.46*grain+.29*pebbles,.65,1.25);
    diffuseColor.rgb*=mix(vec3(.83,.74,.69),vec3(1.16,1.13,.96),smoothstep(.31,.72,bed));`)
  .replace('#include <aomap_fragment>',`
    float cavity=texture2D(aoMap,vAoMapUv).b*(.79+.21*texture2D(aoMap,pebbleUV).b);
    float lip=1.-smoothstep(.21,.54,abs(length(earth-vec2(-88.,101.))-5.));
    reflectedLight.indirectDiffuse*=cavity*(1.-.32*lip);`)
 }
 // Dampen a narrow mineral fringe when the channel spreads. Flood marks
 // remain after drawdown, while specular response follows the current level.
 if(s!==3){
  const prior=mat.onBeforeCompile,waterline={value:.73},clock={value:0}
  // Shared by all terrain tiles. No extra water geometry is drawn over
  // the ring, and no texture remains bound during the reflected pass.
  const campMirror=s===1?{mirrorImage:{value:null},mirrorVP:{value:new T.Matrix4()},
    mirrorPlane:{value:new T.Vector4()},mirrorMix:{value:0}}:null
  mat.userData.campMirror=campMirror
  mat.userData.clock=clock
  mat.userData.waterline=waterline
  mat.onBeforeCompile=sh=>{
   prior.call(mat,sh)
   sh.uniforms.waterline=waterline
   sh.vertexShader='varying vec3 catchment;\n'+sh.vertexShader.replace('#include <begin_vertex>',
     '#include <begin_vertex>\ncatchment=position;')
   sh.fragmentShader='varying vec3 catchment; uniform float waterline;\n'+sh.fragmentShader.replace('#include <roughnessmap_fragment>',`
     #include <roughnessmap_fragment>
     float zBank=catchment.z;
     float datum=6.45*(1.-smoothstep(-12.,-9.,zBank))+.5*(1.-smoothstep(-38.,-12.,zBank));
     float reach=mix(.3,1.,smoothstep(-12.,-9.,zBank));
     float dBank=catchment.y-datum-waterline*reach;
     float grainBank=texture2D(map,catchment.xz*.071).g;
     float channel=1.-smoothstep(10.,21.,abs(catchment.x-(zBank<0.?.97*zBank-5.:.47*zBank-1.)));
     float bankFilm=channel*(1.-smoothstep(.17,.68,dBank+.31*(grainBank-.5)));
     float tideLine=channel*(1.-smoothstep(.16,.58,catchment.y-datum-2.2*reach+grainBank*.17));
     float rainFilm=${s===1?'1.':'0.'};
     diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.72,.59,.48),tideLine*rainFilm);
     diffuseColor.rgb*=1.-.35*bankFilm;
     roughnessFactor=mix(roughnessFactor,.235+.23*grainBank,max(bankFilm,.44*rainFilm));
   `)
   if(s===1){
    sh.uniforms.stormSeconds=clock
    Object.assign(sh.uniforms,campMirror)
    sh.fragmentShader=`uniform float stormSeconds;
     uniform sampler2D mirrorImage;
     uniform mat4 mirrorVP;
     uniform vec4 mirrorPlane;
     uniform float mirrorMix;
     // Each impact starts in the interior of a jittered cell. Slope, ring
     // highlight and the brief central splash all share the same age.
     vec4 rainTap(vec2 xy,float t){
       vec3 h=fract(floor(xy).xyx*vec3(.1031,.11369,.13787));
       h+=dot(h,h.yzx+19.19);
       vec3 seed=fract((h.xxy+h.yzz)*h.zyx);
       vec2 d=fract(xy)-.5-.24*(seed.xy-.5);
       float age=fract(t*(1.92+seed.z*1.5)+seed.x);
       float r=length(d),gap=r-.34*age;
       float crest=exp(-385.*gap*gap)*(1.-age);
       float slope=cos(94.*gap)*crest;
       float splash=(1.-smoothstep(.022,.102,r))*(1.-smoothstep(.04,.34,age));
       return vec4(d*slope/max(.018,r),slope,splash);
     }
     `+sh.fragmentShader.replace('#include <opaque_fragment>',`
     vec2 area=catchment.xz-vec2(-88.,101.);
     float radius=length(area);
     float film=0.;
     float rings=0.;
     float mirrored=0.;
     if(radius<12.){
       float noiseFloor=texture2D(map,area*.186).g;
       float pond=1.-smoothstep(3.45,4.81,radius+.78*(noiseFloor-.43));
       float trickles=(1.-smoothstep(5.9,11.3,radius))*smoothstep(.45,.66,noiseFloor);
       film=(pond*.92+.33*trickles)*(1.-smoothstep(.035,.117,abs(catchment.y-4.)));
       vec4 taps=rainTap(area*3.24,stormSeconds);
       vec4 fineRain=rainTap(mat2(.8,-.6,.6,.8)*area*5.9+1.37,stormSeconds);
       vec2 slope=taps.xy+mat2(.8,.6,-.6,.8)*fineRain.xy;
       rings=taps.z+.89*fineRain.z;
       float drops=taps.w+fineRain.w;
       // The existing relief tile supplies a band-limited short chop.
       // Camera motion never moves it across the ground.
       float wind=texture2D(bumpMap,area*vec2(.74,1.54)+vec2(.09,-.38)*stormSeconds).r-.5;
       float glints=smoothstep(.095,.24,wind+.106*rings);
       float skyPatch=texture2D(map,area*.078+vec2(.55,.643)).g;
       float reflected=pow(1.-abs(dot(normal,normalize(vViewPosition))),2.)*(.065+.33*skyPatch);
       vec3 puddleLight=vec3(.034,.073,.102)*(.22+noiseFloor)+vec3(.44,.72,1.)*(reflected+.065*rings);
       if(mirrorMix>0. && film>.02){
         float offsetY=dot(mirrorPlane,vec4(catchment,1.));
         vec4 projected=mirrorVP*vec4(catchment-mirrorPlane.xyz*offsetY,1.);
         vec2 reflectionUv=.5+.5*projected.xy/max(.001,projected.w);
         vec2 disturbance=slope+vec2(.48,1.)*wind;
         reflectionUv+=vec2(.008,.016)*disturbance+vec2(.003,.007)*(noiseFloor-.5);
         vec2 edge=min(reflectionUv,1.-reflectionUv);
         mirrored=mirrorMix*smoothstep(.0,.045,min(edge.x,edge.y))*step(.025,projected.w);
         vec3 image=min(texture2D(mirrorImage,clamp(reflectionUv,.0,1.)).rgb,vec3(2.2));
         float grazing=1.-clamp(abs(normalize(cameraPosition-catchment).y),0.,1.);
         float fresnel=.117+.62*pow(grazing,3.4);
         vec3 wetSoil=outgoingLight*.39+vec3(.009,.014,.016);
         vec3 wetSpecular=image*vec3(.89,.957,1.)+vec3(.038,.052,.065)*rings;
         puddleLight=mix(puddleLight,mix(wetSoil,wetSpecular,fresnel),mirrored);
       }
       // Bounded cool highlights, independent of reflected geometry.
       float speck=min(.58,.32*glints+.47*drops+.225*max(0.,rings));
       puddleLight+=vec3(.55,.82,1.)*(.021+speck);
       outgoingLight=mix(outgoingLight,puddleLight,min(.97,film));
       outgoingLight=max(vec3(0.),outgoingLight);
     }
     // Rain washes down the western bank north of the ring. Foam
     // follows the actual slope without raising the walking surface.
     if(area.x<-.62 && area.x> -12. && area.y< -9. && area.y> -16.){
       vec2 runoff=vec2(area.x,area.y+12.05+.28*sin(area.x*1.74)+.21*(area.x+5.));
       float cover=smoothstep(-11.7,-8.,area.x)*(1.-smoothstep(-4.1,-.9,area.x));
       cover*=1.-smoothstep(.21,1.47,abs(runoff.y));
       float speed=stormSeconds*.68;
       float stream=texture2D(bumpMap,runoff*vec2(.24,.65)-vec2(speed,.067)).r;
       float foam=texture2D(map,runoff*vec2(.55,.74)-vec2(1.62*speed,.14)).r;
       float bubbles=smoothstep(.44,.74,.57*stream+.43*foam);
       outgoingLight=mix(outgoingLight,vec3(.49,.78,.97)*(.044+.59*bubbles),cover*.91);
     }
     #include <opaque_fragment>
     if(film>.51)gl_FragColor.a=mix(clamp(.5+.13*rings,.15,.83),1.,mirrored);`)
   }
  }
  mat.customProgramCacheKey=()=> 'ep03-shore-'+s
 }
 // Tile the index buffers only. Adjacent patches share normals, texture coordinates and vertices.
 for(const {indices,box} of baseline.tiles){
  const subset=new T.BufferGeometry()
  for(const key in geo.attributes)subset.setAttribute(key,geo.attributes[key])
  subset.setIndex(new T.BufferAttribute(indices,1))
  subset.boundingBox=box.clone();subset.boundingSphere=box.getBoundingSphere(new T.Sphere())
  const ground=new T.Mesh(subset,mat)
  ground.receiveShadow=true;ground.name='Valley · 0.8 m grid';scene.add(ground)
 }
 // Recessed gorge, denser natural stone faces outside the two landing zones.
 const rocks=rockBatch(s,1800)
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
 // Broken ledges shelter the fall's edge and interrupt the regular lip.
 const shelf=random(12643)
 for(const [x,z,size] of [[-23.64,-11.8,1.19],[-21.77,-12.04,.47],[-19.74,-12.24,.37],[-16.33,-12.1,.64],[-15.37,-11.9,.96],[-11.52,-11.87,.72]]){
  for(let j=0;j<6;j++){
   const w=size*(.48+.58*shelf()),h=(.51+.87*shelf())*size
   o.position.set(x+(shelf()-.5)*size,6.35-h*.83+(shelf()-.35)*size*.95,z-.4+.92*shelf())
   o.rotation.set(.22*shelf(),shelf()*2.71,.37*(shelf()-.5))
   o.scale.set(w,h,w*(.84+.61*shelf()));o.updateMatrix()
   rocks.setMatrixAt(at,o.matrix)
   rocks.setColorAt(at++,C(s===3?0x8595a4:j%3?0x696851:0x777b49).multiplyScalar(.65+.4*shelf()))
  }
 }
 // Accumulations of river stones on the inside bends. Follow the real
 // triangle plane and leave clearance around the ford and the working raft.
 for(let j=0;j<46;j++){
  const z=j<24?-7+shelf()*25:j<36?-35+shelf()*12:54+shelf()*8
  const x=rx(z)+(j%2?1:-1)*(5.14+shelf()*2.99)
  for(let k=0;k<6;k++){
   const a=x+1.23*(shelf()-.5),b=z+2.62*(shelf()-.5)
   const w=.052+.49*shelf()**2
   const [,d]=floorInfo(a,b)
   if(d<1+w||cut(a,b)>-1||b< -29&&a< -45)continue
   const terrain=bedAt(a,b)
   o.position.set(a,terrain-.044*w,b)
   o.rotation.set(.4*shelf(),3.14*shelf(),.36*shelf())
   o.scale.set(w,.43*w+.038,w*(.59+.46*shelf()));o.updateMatrix()
   rocks.setMatrixAt(at,o.matrix)
   rocks.setColorAt(at++,C(s===3?0x80929d:k%2?0x83765b:0x767665).multiplyScalar(.63+.65*shelf()))
  }
 }
 rocks.name='F08 rocks';rocks.count=at;rocks.receiveShadow=true;scene.add(rocks)
 return {rocks,waterline:mat.userData.waterline,clock:mat.userData.clock}
}
// Height at the exact surface triangle used by the shared terrain. This matters
// at the drawdown edge: bilinear interpolation cut across the diagonal of steep
// bank cells and produced bright right-angled foam fragments.
function bedAt(x,z){
 const p=baseline.g.attributes.position
 const u=(x+160)/.8,v=(z+160)/.8,i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j,k=j*401+i
 return a+b<1?p.getY(k)*(1-a-b)+a*p.getY(k+1)+b*p.getY(k+401)
   :p.getY(k+402)*(a+b-1)+(1-b)*p.getY(k+1)+(1-a)*p.getY(k+401)
}
const waterVertex=`
 #include <fog_pars_vertex>
 attribute float bed;
 attribute vec2 stream;
 #ifdef RACE
 attribute float falling;
 #endif
 uniform float time,level,winter;
 varying vec3 wp;
 varying float falls,depthAtBank;
 varying vec2 flow;
 void main(){
  wp=position;flow=stream;
  #ifdef RACE
   falls=falling;
  #else
   falls=smoothstep(-12.67,-11.7,wp.z)*(1.-smoothstep(-9.36,-8.48,wp.z));
   wp.y+=level*mix(.3,1.,smoothstep(-12.,-9.,wp.z))+(1.-winter)*(.025*sin(4.1*wp.x+3.2*wp.z-2.4*time)+.017*cos(2.*wp.x-7.*wp.z+3.*time));
   float surge=1.-smoothstep(2.,7.2,distance(wp.xz,vec2(44.,56.)));
   wp.y+=surge*smoothstep(1.42,2.18,level)*(.54+.035*sin(wp.x*1.63+time*4.));
   wp.y-=.054*smoothstep(1.46,2.16,level)*(1.-smoothstep(1.35,3.4,distance(wp.xz,vec2(33.25,51.43))));
  #endif
  depthAtBank=wp.y-bed;
  vec4 mvPosition=viewMatrix*vec4(wp,1.);
  gl_Position=projectionMatrix*mvPosition;
  #include <fog_vertex>
 }`
const waterFragment=`
 #include <fog_pars_fragment>
 varying float depthAtBank,falls;
 uniform vec3 hi,lo;
 uniform float time,winter,mud,level,lift;
 #ifndef RACE
 uniform sampler2D mirrorImage;
 uniform mat4 mirrorVP;
 uniform vec4 mirrorPlane;
 uniform float mirrorMix;
 #endif
 varying vec3 wp;
 varying vec2 flow;
 float hash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
 // Cubic value field and its analytic horizontal slope. Gradients preserve
 // small highlights without a derivative of a derivative or a texture fetch.
 vec3 waves(vec2 p){
  vec2 i=floor(p),d=fract(p),u=d*d*(3.-2.*d);
  float a=hash(i),b=hash(i+vec2(1.,0.)),c=hash(i+vec2(0.,1.)),k=a-b-c+hash(i+vec2(1.));
  return vec3(a+(b-a)*u.x+(c-a)*u.y+k*u.x*u.y,6.*d*(1.-d)*(vec2(b-a,c-a)+k*u.yx));
 }
 float n(vec2 p){return waves(p).x;}
 // Two offset rain fields. Each expanding circle has a different birth
 // time. Amplitude and slope go to zero before reaching its cell boundary.
 vec2 taps(vec2 p,float t){
  vec2 cell=floor(p),d=fract(p)-.5;
  float r=hash(cell),phase=fract(t*(1.74+r*.87)+13.53*r);
  d-=vec2(.22*r-.11,.18*fract(7.47*r)-.09);
  float radius=length(d);
  float band=(radius-phase*.322)*97.;
  return d/max(.015,radius)*cos(band)*exp(-band*band*.041)*(1.-phase);
 }
 void main(){
  float t=time*(1.-winter);
  float flood=smoothstep(.24,2.18,level)*mud;
  vec3 v=normalize(cameraPosition-wp);
  float distanceFade=1.-smoothstep(8.,42.,distance(cameraPosition,wp));
  vec3 normalShape=cross(dFdx(wp),dFdy(wp));
  vec3 face=normalShape*inversesqrt(max(dot(normalShape,normalShape),1.e-14));
  if(dot(face,v)<0.)face=-face;
  vec3 color=lo;
  float ripple=.5,opaque=winter;
  #ifndef RACE
  vec2 p=wp.xz;
  float speed=.48+.56*flood+.27*lift;
  vec2 drift=vec2(flow.x,wp.z-t*speed);
  float shoal=1.-smoothstep(.025,1.09,depthAtBank);
  float nearEdge=1.-smoothstep(.018,.295,depthAtBank);
  float cloud=n(drift*.26);
  vec2 bend=drift+vec2(.57,-.36)*cloud;
  vec3 current=waves(bend*vec2(.95,1.53));
  vec3 crest=waves(bend*vec2(1.87,5.2)+vec2(current.x,.14*t));
  vec3 fine=waves(bend*vec2(4.66,14.3)+vec2(crest.x,t*1.47));
  vec2 slope=.082*current.yz+.083*crest.yz+(.024+.057*distanceFade)*fine.yz;
  slope*=vec2(.46,1.)*(.74+.68*flood);
  slope.x-=slope.y*flow.y*.53;
  if(mud>.5&&distanceFade>0.)slope+=distanceFade*.126*(taps(p*2.83,t)+taps(p*2.32+vec2(4.71,-.62),t));
  // Short wavelets travelling obliquely against the main current. Suppress
  // wavelengths smaller than the pixel footprint at grazing angles.
  float micro=(1.-winter)*(1.-smoothstep(.0024,.023,max(length(dFdx(p)),length(dFdy(p)))));
  vec3 streak=vec3(0.);
  if(micro>0.){
   vec2 roll=mat2(.92,.392,-.392,.92)*drift;
   streak=waves(roll*vec2(18.8,44.)+vec2(crest.x+t*1.17,2.41*fine.x-.86*t));
   slope+=micro*(.017+.072*flood)*streak.yz;
  }
  vec3 N=normalize(vec3(slope.x,1.,slope.y));
  vec3 reflected=reflect(-v,N);
  float grazing=1.-clamp(dot(v,N),0.,1.);
  float fresnel=.026+.87*pow(grazing,4.3);
  // Warm exposed minerals give way to deep shaded green water. The eye
  // travels farther through a shallow layer when looking along the surface.
  vec3 tint=mix(lo,vec3(.119,.079,.043),flood*.75);
  float gravel=n(22.8*p+fine.xy*.29);
  vec3 mineral=mix(vec3(.045,.037,.024),vec3(.243,.205,.131),gravel);
  vec3 bottom=mineral*(.57+.63*n(p*3.34));
  vec3 attenuation=exp(-max(0.,depthAtBank)*vec3(3.41,1.82,1.61)/max(.26,1.-grazing));
  color=mix(tint,bottom,attenuation*(1.-flood*.72));
  float bankShade=1.-.49*smoothstep(2.85,8.31,abs(flow.x));
  float sky=n(vec2(p.x*.096,p.y*.057)+reflected.xz*3.1+vec2(.63*fine.x,.51*crest.x));
  float shafts=smoothstep(.44,.77,sky)*(.45+.55*cloud);
  vec3 surface=mix(tint*.55,hi,shafts*bankShade);
  float reflection=fresnel*.78+.06;
  if(mirrorMix>0.){
   // Project the calm sheet first so crests perturb the image only once.
   float delta=dot(mirrorPlane,vec4(wp,1.));
   vec4 proj=mirrorVP*vec4(wp-mirrorPlane.xyz*delta,1.);
   vec2 uv=.5+.5*proj.xy/max(.001,proj.w);
   uv+=vec2(slope.x*.048,slope.y*.074)*(1.-nearEdge*.74);
   vec2 border=min(uv,1.-uv);
   float cover=mirrorMix*smoothstep(.0,.034,min(border.x,border.y))*step(.02,proj.w);
   cover*=1.-smoothstep(.08,.39,abs(delta));
   cover*=smoothstep(.0,.12,depthAtBank)*(1.-smoothstep(.0,.3,falls));
   vec3 image=min(texture2D(mirrorImage,clamp(uv,.0,1.)).rgb,vec3(2.6));
   surface=mix(surface,image,cover*(1.-.31*flood));
   reflection=mix(reflection,.13+.68*pow(grazing,2.7),cover);
   // Alpha is the lens' SSR eligibility channel, not optical opacity.
   if(cover>.04)opaque=1.;
  }
  color=mix(color*(.56+.49*cloud+.16*current.x)*bankShade,surface,reflection);
  vec3 sun=normalize(vec3(32.,62.,-31.));
  float flash=pow(max(0.,dot(reflected,sun)),217.)*(1.-mud*.92);
  color+=vec3(2.4,2.13,1.74)*flash*bankShade;
  // Turbulent wakes stay tied to the gate throat, the broken piers and the
  // incoming jet. Slow, shallow reaches stay clear instead of foaming all over.
  float gate=lift*(1.-smoothstep(1.3,4.22,abs(p.x+43.-.22*(p.y+35.))))*exp(-abs(p.y+34.)*.38);
  float jet=exp(-.14*abs(p.x+18.)-.82*abs(p.y+8.+cloud*.82));
  float threads=n(vec2(flow.x*6.11+current.x*.56,drift.y*1.73));
  float eddy=smoothstep(.48,.83,.38*crest.x+.27*fine.x+.35*threads);
  float wake=gate*(.11+.71*eddy)+jet*(.28+1.12*eddy);
  float debris=flood*.13*smoothstep(.72,.93,threads)*smoothstep(.4,.78,current.x);
  // Suspended grit and thin strings of entrained bubbles crest with the
  // current, leaving still and frozen reaches undisturbed.
  float beads=micro*flood*smoothstep(.59,.88,streak.x)*smoothstep(.48,.83,eddy);
  debris+=beads*(.24+.31*threads);
  float swash=nearEdge*(.026+.38*eddy)*(.38+.72*flood);
  float capillary=smoothstep(.15,.56,fine.x)*smoothstep(.79,.98,crest.x);
  color+=hi*capillary*(.074+.11*flood)*distanceFade;
  color=mix(color,hi,clamp(debris+swash+wake,0.,.89)*(1.-winter));
  float fracture=abs(fract(1.8*current.x+flow.x*.64+p.y*.3)-.5);
  color+=winter*(.062+.067*fine.x+.136*smoothstep(.464,.497,fracture));
  ripple=clamp(.49+.94*slope.y+.31*slope.x,.15,.83);
  #endif
  if(falls>.001){
   // Lateral eddies drift much more slowly than descending strands.
   float lengthwise=sqrt(max(.001,6.47+.30*level-wp.y));
   float curl=n(vec2(wp.x*1.18,wp.y*.44+t*.87));
   float line=wp.x+.103*sin(wp.x*2.7+wp.y*.94+t*1.3)+.126*curl;
   float channel=n(vec2(line*1.72,wp.y*.234));
   float streamPhase=lengthwise*1.36-t*3.02;
   float strand=n(vec2(8.47*line,streamPhase));
   float filaments=n(vec2(21.3*line,2.3*streamPhase));
   float turbulence=n(vec2(2.48*wp.x-.3*wp.y,.75*streamPhase));
   float air=.23*channel+.33*strand+.27*filaments+.17*turbulence;
   float recede=1.-smoothstep(.28,1.2,wp.y-level);
   #ifdef RACE
    float volume=.25+.65*flow.y+.09*abs(dot(face,v));
    float opacity=smoothstep(.046,.39,flow.x)*volume;
    float cotton=n(vec2(line*13.5+.5*turbulence,streamPhase*4.3));
    float broken=.62*air+.22*cotton+opacity*.245+recede*.042;
    if(winter<.5&&broken<.469)discard;
    float foam=smoothstep(.43,.84,broken);
    float sunlit=smoothstep(-22.7,-19.44,wp.x)*(1.-smoothstep(-18.87,-13.02,wp.x));
    float density=.12+foam*(.82+.25*channel);
    color=mix(lo*.58,hi*(.53+.36*sunlit+.31*strand),density);
   #else
    float stem=smoothstep(.21,.79,air);
    float cover=.035+.25*stem*stem+.27*recede;
    vec3 sheet=mix(lo*.54,hi,cover*(.37+.89*channel));
    color=mix(color,sheet,falls);
   #endif
   opaque=1.;
  }
  gl_FragColor=vec4(color,mix(ripple,1.,opaque));
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  #include <fog_fragment>
 }`
// A cut in the rock lip ejects a separate curved ribbon. Gravity controls
// the vertical component and different launch speeds create overlapping
// sheets, dark recesses and a broken silhouette all the way to the basin.
function cataract(scene,s,uniforms){
 const r=random(31456),runs=[],indices=[],stream=[],falling=[],bed=[]
 const strips=[[-22.15,-16.37,26],[-14.14,-11.9,7],[-20.86,-20.45,4]]
 const rows=20,cols=4
 for(const [a,b,count] of strips)for(let i=0;i<count;i++){
  const x=mix(a,b,(i+.2+.61*r())/count)
  const width=(.13+.63*r()**2)*(i%4===1?.38:1)
  const offset=falling.length
  const speed=2.16+1.32*r()+.27*Math.sin(x*4)
  const phase=r()*6.283,z=-12.19+.36*Math.sin(1.41*x)+.13*r()
  const drift=(r()-.49)*.52
  runs.push({x,z,width,speed,phase,drift})
  for(let j=0;j<=rows;j++)for(let k=0;k<=cols;k++){
   const v=j/rows,u=k/cols,l=offset+j*(cols+1)+k
   stream.push(4*u*(1-u),.43+.21*Math.sin(u*3.14)+.35*r())
   falling.push(.78+.22*Math.sin(v*3.14))
   bed.push(-3)
   if(j&&k)indices.push(l-cols-2,l-1,l,l-cols-2,l,l-cols-1)
  }
 }
 const g=new T.BufferGeometry(),p=new T.BufferAttribute(new Float32Array(3*bed.length),3)
 p.setUsage(T.DynamicDrawUsage)
 g.setIndex(indices);g.setAttribute('position',p)
 for(const [name,data,n] of [['stream',stream,2],['bed',bed,1],['falling',falling,1]])g.setAttribute(name,new T.Float32BufferAttribute(data,n))
 const mat=new T.ShaderMaterial({defines:{RACE:1},uniforms,vertexShader:waterVertex,fragmentShader:waterFragment,fog:true,side:T.DoubleSide})
 const mesh=new T.Mesh(g,mat)
 g.boundingSphere=new T.Sphere(new T.Vector3(-18,4,-10),11)
 mesh.name='F06 • falling streams';scene.add(mesh)
 let lastH,lastTime
 return (t,h)=>{
  const time=s===3?0:t
  if(lastH===h&&lastTime===time)return
  lastH=h;lastTime=time
  let i=0
  const rise=6.45+.3*h
  for(const {x,z,width,speed,phase,drift} of runs){
   const start=rise+.025+.051*Math.sin(phase+1.7*time)
   const flight=Math.sqrt(2*(start-h+.36)/9.81)
   const spread=width*(.68+h*.48)
   for(let j=0;j<=rows;j++){
    const u=j/rows,dt=u*flight
    const curl=Math.sin(phase+11.*u-3.52*time)*u
    const centreX=x+drift*u+.165*curl+.074*u*Math.sin(phase+15*u-4.92*time),centreZ=z+dt*(speed+.29*h)
    const radius=spread*(.95-.52*u+.77*u*u+.31*curl)
    for(let k=0;k<=cols;k++){
     const v=k/cols-.5,face=Math.cos(6.28*v+phase+4.2*u)
     const riseAtEdge=.089*v*face+.04*curl
     p.setXYZ(i++,centreX+v*radius,start-4.905*dt*dt+riseAtEdge,centreZ+.067*face+.089*curl)
    }
   }
  }
  p.needsUpdate=true
 }
}

function river(scene,s){
 const geom=new T.PlaneGeometry(2,2,76,640),p=geom.attributes.position
 const bed=[],stream=[]
 for(let i=0;i<p.count;i++){
  // Spend additional longitudinal samples at the brink and toe.
  const q=(1-p.getY(i))*.5
  const z=q<.412?mix(-144,-13.7,q/.412):q<.49?mix(-13.7,-7.7,(q-.412)/.078):mix(-7.7,144,(q-.49)/.51)
  const [l,m,r]=banks(z),u=p.getX(i)
  const fall=smooth(-13.5,-11.5,z)*smooth(-7,-9,z)
  const x=m+u*(u>0?r-m:m-l)+fall*(-18-m)*.78*(1-u*u)
  const rim=Math.max(smooth(.954,1,Math.abs(u)),smooth(143,144,Math.abs(z)))
  const seam=.24*Math.sin(x*1.41)+.109*Math.cos(x*3.14+z*.31)
  const surfaceZ=z+fall*(seam-.414)
  p.setXYZ(i,x,waterBase(z)-2.55*rim,surfaceZ)
  bed.push(bedAt(x,surfaceZ))
  stream.push(x-rx(surfaceZ),(rx(surfaceZ+1)-rx(surfaceZ-1))*.5)
 }
 geom.setAttribute('bed',new T.Float32BufferAttribute(bed,1))
 geom.setAttribute('stream',new T.Float32BufferAttribute(stream,2))
 geom.computeVertexNormals()
 const u={time:{value:0},level:{value:0},lift:{value:0},winter:{value:s===3?1:0},mud:{value:s===1?1:0},
  hi:{value:C([0xc3d2c4,0xabc4cf,0xe2d4b5,0xe1edf2][s])},lo:{value:C([0x294c37,0x2a464e,0x495036,0x7c919b][s])}}
 Object.assign(u,T.UniformsUtils.clone(T.UniformsLib.fog))
 Object.assign(u,{mirrorImage:{value:null},mirrorVP:{value:new T.Matrix4()},mirrorPlane:{value:new T.Vector4()},mirrorMix:{value:0}})
 const mat=new T.ShaderMaterial({uniforms:u,side:T.DoubleSide,fog:true,vertexShader:waterVertex,fragmentShader:waterFragment})
 const mesh=new T.Mesh(geom,mat);mesh.name='Upstream → falls → floodplain';scene.add(mesh)
 mesh.userData.riverSample=(x,z,h)=>{
  const [l,,r]=banks(z)
  return Math.abs(z)<143&&x>l&&x<r&&h-bedAt(x,z)>.02
 }
 const spill=cataract(scene,s,u)
 const r=random(7),drips=new Float32Array(1780*3),g=new T.BufferGeometry()
 g.setAttribute('position',new T.BufferAttribute(drips,3))
 const mist=new T.Points(g,new T.PointsMaterial({color:0xe2f3ed,size:.187,opacity:.27,transparent:true,depthWrite:false}));mist.frustumCulled=false;scene.add(mist)
 mist.material.onBeforeCompile=shader=>{
  shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',
   'diffuseColor.a *= 1.0-smoothstep(.04,.5,length(gl_PointCoord-.5));\n#include <opaque_fragment>')
 }
 const seeds=Array.from({length:drips.length/3},()=>[r(),r(),r(),r()])
 return (t,state)=>{
  const h=s===1?mix(2.2,.15,state.drop):s===0?.73+state.lift*.25:s===3?.27:.15
  u.time.value=t;u.level.value=h;u.lift.value=state.lift??Number(!!state.gate)
  spill(t,h)
  mist.visible=s!==3
  if(mist.visible)for(let i=0;i<seeds.length;i++){
   const [x,off,q,k]=seeds[i],l=(off+t*(.84+.76*k))%1
   const z=-9.14+q*1.17+l*1.43
   drips[i*3]=(i%4===0?-14.47+3.04*x:-22.31+5.79*x)+(k-.38)*l
   drips[i*3+1]=h+4*l*(1-l)*q**2*(1.18+.42*h)
   drips[i*3+2]=z+.46*Math.sin(x*8.8)
  }
  g.attributes.position.needsUpdate=true
  return h
 }
}
// The storm drains from the crest of the old bypass into the west side of
// the flower valley. Stop before the party's eastern turn. All heights come
// from the same terrain triangles as the visible ground, including the rim.
function wash(scene,s){
 if(s!==1)return ()=>{}
 const points=paths.bypass.slice(1,5).reverse().map(([x,z])=>new T.Vector3(x,0,z))
 for(const [x,z] of [[-97,19.57],[-95.2,21.8],[-94.39,24.38],[-94.77,26.61],[-94.21,28.4]])points.push(new T.Vector3(x,0,z))
 const axis=new T.CatmullRomCurve3(points),length=axis.getLength(),rows=398,cols=12
 const geom=new T.PlaneGeometry(1,1,cols,rows),p=geom.attributes.position
 const base=new Float32Array(p.count),strength=base.slice(),phase=base.slice(),rgb=new Float32Array(3*p.count)
 for(let i=0;i<=rows;i++){
  const u=i/rows,d=u*length,centre=axis.getPointAt(u),tangent=axis.getTangentAt(u)
  const width=(.96+.21*Math.sin(d*.83)+.061*Math.sin(d*4.83))*smooth(0,3,d)*smooth(length,length-2.16,d)
  for(let k=0;k<=cols;k++){
   const index=i*(cols+1)+k,v=2*k/cols-1
   const offset=v*width+.12*Math.sin(d*1.3)+.051*Math.cos(d*2.48)
   const x=Math.min(-93.26,centre.x+tangent.z*offset),z=centre.z-tangent.x*offset
   base[index]=bedAt(x,z)
   strength[index]=smooth(1,.59,Math.abs(v))*smooth(0,.45,width)
   phase[index]=d*3.8+.86*Math.cos(v*5.31+d*.52)
   p.setXYZ(index,x,base[index]+.042*strength[index]-.008,z)
  }
 }
 geom.computeVertexNormals()
 p.setUsage(T.DynamicDrawUsage)
 const colour=new T.BufferAttribute(rgb,3).setUsage(T.DynamicDrawUsage)
 geom.setAttribute('color',colour)
 const mat=new T.MeshStandardMaterial({roughness:.193,metalness:.12,vertexColors:true,side:T.DoubleSide})
 const mesh=new T.Mesh(geom,mat)
 mesh.receiveShadow=true;mesh.name='F04 • bypass runoff';scene.add(mesh)
 return (t,state)=>{
  const volume=1-.87*state.drop
  for(let i=0;i<p.count;i++){
   const wave=.64*Math.sin(phase[i]-t*5.4)+.36*Math.cos(phase[i]*3.67-t*15.31)
   const foam=smooth(.56,.99,wave)*(.72+.24*Math.sin(13*i))
   p.setY(i,base[i]-.012+volume*strength[i]*(.088+.028*wave))
   const a=(.108+.049*wave+.58*foam)*(.54+.62*strength[i])
   colour.setXYZ(i,a*.72,a,a*1.046)
  }
  colour.needsUpdate=p.needsUpdate=true
 }
}
function air(scene,s){
 const r=random(37),n=s===1?13900:1450,count=s===1?2:1
 const pos=new Float32Array(n*3*count),p=new T.BufferAttribute(pos,3),g=new T.BufferGeometry()
 g.setAttribute('position',p)
 const starts=Array.from({length:n},()=>[r()*48,r()*29,r()*48,.67+.54*r()])
 const cloud=s===1?new T.LineSegments(g,new T.LineBasicMaterial({color:0xc7e5eb,transparent:true,opacity:.235,vertexColors:true,depthWrite:false})):new T.Points(g,new T.PointsMaterial({size:[.03,.1,.095,.06][s],color:[0xffec96,0xbad2dc,0xffb641,0xffffff][s],transparent:true,opacity:s===0?.52:.79,depthWrite:false}))
 // A shutter streak has a brighter leading edge and a near-invisible tail.
 if(s===1){
  const tint=new Float32Array(n*8)
  for(let i=0;i<n;i++){
   const a=.29+.68*r()
   tint.set([1,1,1,a, 1,1,1,.082*a],i*8)
  }
  g.setAttribute('color',new T.BufferAttribute(tint,4))
 }
 if(s!==1)cloud.material.onBeforeCompile=shader=>{
  shader.vertexShader=shader.vertexShader.replace('#include <logdepthbuf_vertex>','gl_PointSize=min(gl_PointSize,5.);\n#include <logdepthbuf_vertex>')
  shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>','diffuseColor.a*=1.-smoothstep(.07,.5,length(gl_PointCoord-.5));\n#include <opaque_fragment>')
 }
 cloud.frustumCulled=false;scene.add(cloud)
 const speed=[.12,18,1.38,1.1][s],wind=[.21,3.25,4.3,.65][s]
 return (t,cam)=>{
  const {x,y,z}=cam.position
  for(let i=0;i<n;i++){
   const [a,b,c,spread]=starts[i],j=i*3*count
   pos[j]=((a-x+wind*t)%48+48)%48-24+x
   pos[j+1]=((b-y-t*speed*spread)%29+29)%29+y-10
   pos[j+2]=((c-z+.21*Math.sin(t+i))%48+48)%48-24+z
   if(count===2){
    const dx=pos[j]-x,dz=pos[j+2]-z
    const exposure=sheltered(pos[j],pos[j+1],pos[j+2])?0:.48*spread*smooth(1.3,6.7,Math.sqrt(dx*dx+dz*dz))
    pos[j+3]=pos[j]-.18*exposure;pos[j+4]=pos[j+1]+exposure;pos[j+5]=pos[j+2]-.012*exposure
   }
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
 const {rocks:rockFaces,waterline,clock}=ground(scene,s)
 detail(scene,s,random(976),rockFaces,random(229),random(590),bedAt)
 const water=river(scene,s),weather=air(scene,s),runoff=wash(scene,s)
 let linked=false
 return (t,state,cam,aim)=>{
  if(!linked){
   const herb=scene.getObjectByName('林下蕨草')
   if(herb)backlight(herb.userData.nativeMat||herb.material)
   linked=true
  }
  const high=smooth(13,45,cam.position.y)
  scene.fog.density=mix([.0106,.0198,.0127,.0146][s],.00222,high)
  if(sun.target.position.distanceTo(aim)>3||!sun.shadow.map||scene.userData.sunDirty){
   sun.target.position.copy(aim);sun.position.copy(aim).add(new T.Vector3(32,62,-31))
  }
  const h=water(t,state)
  if(clock)clock.value=t
  if(waterline)waterline.value=h
  runoff(t,state);weather(t,cam)
 }
}
