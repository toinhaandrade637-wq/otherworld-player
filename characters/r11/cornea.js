// All optical distances are in the neutral head's local millimetres.
// The parent supplies a similarity transform for the fitted character.
import * as T from '../r8/three.js'
import {lid} from './cilia.js'
const {sin,cos,abs,hypot,max,min,sqrt,exp,PI}=Math
const {smoothstep,lerp,clamp}=T.MathUtils
const R=14.60
// Iris / canthus-span ratio and horizontal decentration from the
// frontal fitting plates. Averting a gaze offsets both eyes together.
// The last fields control pupil radius, pigment and capillary density.
const traits=[
 [.447,-.20,.010,2.10,0x4b342d,.84], [.464,-.26,.055,2.01,0x583830,.78],
 [.466,-.15,.027,2.17,0x5d4034,.68], [.446,-.87,.065,2.07,0x48312c,.79],
 [.455, .29,.034,1.89,0x523b31,.95], [.444,-.34,.047,1.84,0x49312a,.96],
 [.456, .13,.020,1.94,0x533f35,.73], [.438,-.09,.062,1.87,0x4c352e,.92]
]

// Track the lid opening in the rest frame of the socket. Sampling
// by abscissa permits a different canthus tilt on the two sides.
// This is also the frame of reference of the occlusion shader.
function aperture(g,center,scale,side,id){
 const [ratio,bias,elevation]=traits[id]
 const upper=lid(g,side,true).nodes,lower=lid(g,side,false).nodes
 const start=(upper[0][0].x-center[0])/scale
 const end=(upper[20][0].x-center[0])/scale
 const span=abs(end-start)
 const edges=new T.Vector2(start,end)
 const knots=Array.from({length:17},()=>new T.Vector2())
 const xAt=(p,t)=>(p[0].x+p[1].x*(t===1)+p[2].x*(t===2)-center[0])/scale
 const yAt=(p,t)=>(p[0].y+p[1].y*(t===1)+p[2].y*(t===2)-center[1])/scale
 const limit=(path,which,k)=>{
  const x=lerp(start,end,k/16)
  for(let i=1;i<=20;i++){
   const a=path[i-1],b=path[i]
   const xa=xAt(a,which),xb=xAt(b,which)
   if(side*(x-xb)>0||side*(xb-xa)<.0001)continue
   return lerp(yAt(a,which),yAt(b,which),clamp((x-xa)/(xb-xa),0,1))
  }
  return yAt(path[20],which)
 }
 const samples=[0,1,2].map(t=>knots.map((v,i)=>new T.Vector2(limit(upper,t,i),limit(lower,t,i))))
 const temp=new T.Vector2()
 function update(blink,lift){
  for(let i=0;i<knots.length;i++){
   const p=samples[0][i]
   knots[i].copy(p).lerp(samples[1][i],blink)
    .addScaledVector(temp.subVectors(samples[2][i],p),lift)
  }
 }
 update(0,0)
 const mx=(start+end)*.5
 // Fit the entrance pupil inside each individual's aperture. Symmetric
 // rotations alone cannot correct an asymmetric pair of lid openings.
 const registration=[.42,.35,.12,.06,.2,-.12,-.06,.18][id]
 // The aperture and axis must not both compensate for the same lid
 // asymmetry. Use only the principal component along the palpebral slit.
 const x=clamp(mx*.76+.28*bias-side*registration,-1.54,1.54)
 const index=clamp(16*(x-start)/(end-start),2,14)
 const k=Math.floor(index)
 const measured=knots[k].clone().lerp(knots[k+1],index-k)
 const height=measured.x-measured.y
 const y=clamp((measured.x+measured.y)*.5+elevation*height+[.28,.03,.57,.35,.19,.18,.18,.31][id],-2.38,.26)
 // The image shows the entrance pupil, magnified by the dome. A
 // spherical offset keeps upper and lower limbal widths continuous.
 const radius=clamp(.5*span*ratio+[.43,.31,.18,.44,.39,.42,.36,.39][id],5.31,5.83)
 return {knots,edges,update,radius,axis:new T.Vector2(x,y)}
}

// Smooth junction between the measured scleral sphere and aspheric cap.
// Also used to set the minimum clearance for the moving lids.
export function eyeDepth(r){
 const sphere=sqrt(max(0,R*R-r*r)),cap=16.22-.076*r*r
 return max(sphere,cap)+max(0,.32-abs(cap-sphere))**2/1.28
}
function slope(r){
 return (eyeDepth(r-.001)-eyeDepth(r+.001))*500
}

function pigment(c,side,orbit){
 const {radius}=orbit,[,,,pupil,hex,density]=traits[c.id],phase=c.id*1.83+side*2.53
 const brown=new T.Color(hex),black=new T.Color(0x191519),rim=new T.Color(0x392927)
 const white=new T.Color(0xdcd9d6),pink=new T.Color(0xb9776d)
 const albedo=new T.Color()
 // Evaluate pigmentation independently of lighting. A CPU sample from this
 // same field gives GLB viewers the frontal appearance of the refracted iris.
 function iris(r,a){
  const u=(r-pupil)/(radius-pupil)
  if(r<pupil-.10)return albedo.copy(black)
  const spoke=a+phase+.028*sin(a*13+phase+u*1.9)+.011*sin(31*a-2.6*u)
  const fiber=.14*sin(37*spoke)+.13*cos(68*spoke+u)+.09*sin(123*spoke+.9)
  const gap=sin(11*spoke+.3*u)+.46*cos(17*spoke+u)
  const crypt=.19*max(0,gap)**2*exp(-24*(u-.61)**2)
  const spokes=.108*sin(21*spoke+.27*sin(11*u))+.048*sin(127*spoke)
  const collar=u-.31-.045*sin(9*a+phase)-.037*cos(24*a-phase)
  const gold=exp(-125*collar*collar)*(.32+.22*sin(43*spoke))
  const fold=.058*cos(83*u+sin(15*a)+2.5*sin(7*a))*smoothstep(u,.56,.84)
  const value=.99+fiber+fold+gold+spokes-crypt-.185*exp(-220*(collar-.08)**2)
  albedo.copy(brown).multiplyScalar(max(.21,value))
  albedo.r*=1+.12*gold
  albedo.lerp(rim,smoothstep(r+.06*sin(27*spoke),radius-1.21,radius-.01))
  return albedo.lerp(black,1-smoothstep(r,pupil-.12,pupil+.17))
 }
 function sclera(x,y){
  const corner=smoothstep(abs(x),6.1,13.2)
  const inner=smoothstep(-side*x,8.1,12.9)
  // Sparse, narrowing conjunctival vessels remain in the rotating sclera.
  let vein=0
  const t=abs(x)
  for(let i=0;i<5;i++){
   const a=phase+2.17*i
   const branch=1.84*i-4.3+.55*sin(.58*t+a)+.17*cos(1.9*t+a)
   const w=.135+.117*smoothstep(t,6,11)
   const d=(y-branch)/w
   if(abs(d)<3)vein+=exp(-d*d)*smoothstep(t,6+sin(a),10.8)
  }
  const red=min(.9,.24*corner+.33*inner+.18*density*vein)
  return albedo.copy(white).lerp(pink,red).multiplyScalar(.86-.15*corner)
 }
 // Linear filtering and mipmapping resolve radiating fibres at distance.
 // Pack sRGB to retain precision in the darkest folds of a brown iris.
 function atlas(){
  const n=c.detail==='preview'?96:192,data=new Uint8Array(n*n*4)
  for(let j=0,k=0;j<n;j++)for(let i=0;i<n;i++){
   const x=((i+.5)/n-.5)*14,y=((j+.5)/n-.5)*14
   const rgb=iris(hypot(x,y),Math.atan2(y,x)).convertLinearToSRGB()
   data[k++]=Math.round(rgb.r*255);data[k++]=Math.round(rgb.g*255)
   data[k++]=Math.round(rgb.b*255);data[k++]=255
  }
  const tex=new T.DataTexture(data,n,n)
  tex.colorSpace=T.SRGBColorSpace
  tex.generateMipmaps=true;tex.minFilter=T.LinearMipmapLinearFilter
  tex.magFilter=T.LinearFilter;tex.needsUpdate=true
  return tex
 }
 return {radius,pupil,iris,sclera,atlas,orbit}
}

function globe(c,field){
 const g=new T.BufferGeometry(),p=[],n=[],rgb=[],white=[],tri=[]
 const preview=c.detail==='preview',count=preview?64:144
 const {radius,pupil}=field
 const rings=[0,.48,1.04,1.48,pupil*1.125-.12,pupil*1.125+.09]
 const steps=preview?9:18,start=rings.at(-1)
 for(let j=1;j<=steps;j++)rings.push(lerp(start,radius+.16,j/steps))
 rings.push(radius+.33,6.21,6.40,6.64,6.94,7.32,7.67,8.08,8.5,8.93,9.45,9.82,10.23)
 const arc=preview?21:36,phi=Math.asin(rings.at(-1)/R)
 const s=new T.Color()
 let previous=0
 for(let j=0;j<rings.length+arc;j++){
  const end=j===rings.length+arc-1,pole=!j||end
  const theta=lerp(phi,PI,(j-rings.length+1)/arc)
  const r=end?0:(rings[j]??R*sin(theta)),z=j<rings.length?eyeDepth(r):R*cos(theta)
  const normal=j<rings.length?Math.atan(slope(r)):theta
  const first=p.length/3
  for(let k=0;k<(pole?1:count);k++){
   const a=k*2*PI/count,x=cos(a)*r,y=sin(a)*r
   p.push(x,y,z)
   n.push(cos(a)*sin(normal),sin(a)*sin(normal),cos(normal))
   s.copy(field.sclera(x,y));white.push(s.r,s.g,s.b)
   if(z>11.5){
    // Entrance pupil is magnified by the curved front interface.
    const ax=x-field.orbit.axis.x,ay=y-field.orbit.axis.y
    const rho=hypot(ax,ay),entry=sqrt(max(0,8.35**2-rho**2))
    const theta=Math.asin(min(1,rho/8.35)),bend=theta-Math.asin(sin(theta)/1.336)
    const fac=1.-Math.tan(bend)*max(0,entry-5.18)/max(.01,rho)
    const u=ax*fac,v=ay*fac,d=hypot(u,v)
    const cover=1-smoothstep(d,radius-.72,radius+.68)
    s.lerp(field.iris(d,Math.atan2(v,u)),cover)
   }
   const {edges,knots}=field.orbit
   const along=clamp((x-edges.x)/(edges.y-edges.x),0,.99999)*16
   const j0=Math.floor(along),top=lerp(knots[j0].x,knots[j0+1].x,along-j0)
   const base=lerp(knots[j0].y,knots[j0+1].y,along-j0)
   s.multiplyScalar((.43+.57*smoothstep(top-y,-.35,4.3))*(.81+.19*smoothstep(y-base,.1,1.8)))
   rgb.push(s.r,s.g,s.b)
  }
  if(j)for(let k=0;k<count;k++){
   const l=(k+1)%count
   if(j===1)tri.push(0,first+k,first+l)
   else if(end)tri.push(previous+k,first,previous+l)
   else tri.push(previous+k,first+k,first+l,previous+k,first+l,previous+l)
  }
  previous=first
 }
 for(const [key,data] of Object.entries({position:p,normal:n,color:rgb,sclera:white})){
  g.setAttribute(key,new T.Float32BufferAttribute(data,3))
 }
 g.setIndex(tri)
 return g
}

// One opaque optical boundary avoids depth and alpha sorting errors. Compute
// the view ray in the rotating eye's frame, where the iris has fixed depth.
// The direct and environment specular responses stay on the wet surface.
function optics(field,orientation,lids){
 const m=new T.MeshPhysicalMaterial({vertexColors:true,ior:1.376,roughness:.194,specularIntensity:.48})
 m.name='眼球 · 虹膜与泪膜'
 // Keep the custom texture reachable by the cast's material disposal pass.
 m.stroma=field.atlas()
 const vars=`
  varying vec3 eyePoint, eyeView, eyeRight, eyeUp, eyeAxis, eyeWhite;
 `
 m.onBeforeCompile=shader=>{
  Object.assign(shader.uniforms,{
   stroma:{value:m.stroma},irisSize:{value:field.radius},irisOffset:{value:field.orbit.axis},
   eyelids:{value:field.orbit.knots},canthus:{value:field.orbit.edges},
   apertureRadius:{value:field.pupil},
   globeToHead:{value:orientation},lidPose:{value:lids}
  })
  shader.vertexShader=vars+'attribute vec3 sclera;\n'+shader.vertexShader.replace(
   '#include <project_vertex>',`#include <project_vertex>
    eyePoint=position;
    eyeRight=normalize(normalMatrix[0]);
    eyeUp=normalize(normalMatrix[1]);
    eyeAxis=normalize(normalMatrix[2]);
    eyeWhite=sclera;
    eyeView=(isOrthographic?vec3(0.,0.,1.):-mvPosition.xyz)*mat3(modelViewMatrix);
   `)
  const lighting=T.ShaderChunk.lights_physical_pars_fragment.replace(
   'reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );',
   `// Scattered light leaves the iris on the side opposite the key.
    float front=max(0.,dot(eyeAxis,directLight.direction));
    vec2 beam=vec2(dot(eyeRight,directLight.direction),dot(eyeUp,directLight.direction));
    float delivered=smoothstep(-.22,.8,-dot(irisCoord,beam));
    float focused=front*(.54+1.73*delivered)*(.85+.31*max(0.,-irisCoord.y));
    float incidentPower=front*dot(directLight.color,vec3(.20,.63,.17));
    if(incidentPower>sourcePower){
      sourcePower=incidentPower;
      sourceDirection=directLight.direction;
    }
    windowGain+=incidentPower;
    vec3 irisFlux=mix(irradiance,focused*directLight.color,irisWeight);
    reflectedLight.directDiffuse+=irisFlux*BRDF_Lambert(material.diffuseColor);`)
  shader.fragmentShader=vars+`
   uniform sampler2D stroma;
   uniform float irisSize,apertureRadius;
   uniform vec2 irisOffset,canthus;
   uniform vec2 eyelids[17];
   vec2 irisCoord;
   uniform mat3 globeToHead;
   uniform vec2 lidPose;
   float irisWeight;
   float windowGain=0.;
   float sourcePower=0.;
   vec3 sourceDirection=vec3(0.,0.,1.);

   // The two rectangular sources are stationary in the studio. Integrate
   // their solid angles across the reflected pixel footprint to preserve
   // the glints as the camera pulls back. All vectors are in world space.
   float pane(vec3 ray,vec3 light,vec2 halfSize){
    vec3 right=abs(light.y)>.9999?vec3(1.,0.,0.):normalize(vec3(light.z,0.,-light.x));
    vec2 p=vec2(dot(ray,right),dot(ray,cross(light,right)));
    vec2 span=clamp(fwidth(p),vec2(.038),vec2(2.));
    vec2 area=max(vec2(0.),min(p+.5*span,halfSize)-max(p-.5*span,-halfSize))/span;
    return area.x*area.y*smoothstep(.4,.86,dot(light,ray));
   }
  `+shader.fragmentShader
   .replace('#include <lights_physical_pars_fragment>',lighting)
   .replace('#include <color_fragment>',`
    // Recover the optical entrance on a smooth corneal dome. The
    // curved surface is decentered per eye independently of mesh LOD.
    vec3 opticRay=normalize(eyeView);
    vec3 relative=eyePoint-vec3(irisOffset,7.87);
    vec3 impact=relative-opticRay*dot(opticRay,relative);
    float inside=8.35*8.35-dot(impact,impact);
    vec3 entry=impact+opticRay*sqrt(max(0.,inside));
    vec3 opticalNormal=normalize(entry+vec3(0.,0.,.00001));
    vec3 inward=refract(-opticRay,opticalNormal,1./1.336);
    float depthToIris=max(0.,entry.z-5.18)/max(-inward.z,.22);
    vec2 stromaPoint=entry.xy+depthToIris*inward.xy;
    irisCoord=stromaPoint/irisSize;
    float rr=length(stromaPoint);
    float filterWidth=clamp(.67*fwidth(rr),.43,1.47);
    float lensRegion=smoothstep(4.45,5.62,entry.z)*smoothstep(0.,4.,inside);
    irisWeight=(1.-smoothstep(irisSize-filterWidth,irisSize+filterWidth,rr))*lensRegion;
    vec3 stromalColor=texture2D(stroma,stromaPoint/14.+.5).rgb;
    float pupilMix=1.-smoothstep(apertureRadius-.31,apertureRadius+.13,rr);

    // Project the animated slit into the frame fixed to the skull.
    // Prefer the soft shade of the upper tarsus over a flat dark disc.
    vec3 socket=globeToHead*eyePoint;
    float fraction=clamp((socket.x-canthus.x)/(canthus.y-canthus.x),0.,.99999);
    float sampleIndex=16.*fraction;
    int col=int(floor(sampleIndex));
    vec2 lidsNow=mix(eyelids[col],eyelids[col+1],fract(sampleIndex));
    float below=lidsNow.x-socket.y;
    float above=socket.y-lidsNow.y;
    // Finite penumbra of the lash row continues across the upper iris.
    // The open waterline reflects the adjacent lower eyelid.
    float lashShade=1.-smoothstep(.22,2.40,below);
    float underLid=smoothstep(.14,6.09,below);
    float insideCorner=1.-smoothstep(.02,.26,fraction);
    float outsideCorner=smoothstep(.68,1.06,fraction);
    float edgeShade=(.74+.26*smoothstep(-.24,1.77,above))*(1.-.3*outsideCorner-.15*insideCorner);
    float exposure=edgeShade*(.29+.71*underLid)*(1.-.30*lashShade);
    float waterline=1.-smoothstep(.12,1.65,above);
    exposure*=1.-.15*waterline;
    float angle=1.-smoothstep(.31,.89,dot(normalize(eyePoint),opticRay));
    vec3 conjunctiva=eyeWhite*mix(vec3(1.),vec3(.79,.60,.53),angle);
    vec3 reflectedTissue=vec3(.39,.139,.107);
    conjunctiva=mix(conjunctiva,reflectedTissue,.42*insideCorner+.15*outsideCorner+.16*waterline);
    diffuseColor.rgb=mix(conjunctiva*.72,stromalColor*(.68+.28*smoothstep(-.23,.85,-irisCoord.y)),irisWeight)*exposure;
    diffuseColor.rgb+=vec3(.038,.016,.012)*(1.-exposure)*(1.-irisWeight);
    // Normal in eye-local space, then rotate for the physical BRDF.
    vec3 film=normalize(mix(normalize(eyePoint),opticalNormal,lensRegion));
    vec3 viewNormal=normalize(mat3(eyeRight,eyeUp,eyeAxis)*film);
   `)
   .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
    normal=viewNormal;
    float footprint=max(length(dFdx(normal)),length(dFdy(normal)));
    roughnessFactor=clamp(sqrt(roughnessFactor*roughnessFactor+.21*footprint),.16,.41);
   `)
   .replace('#include <opaque_fragment>',`
    vec3 ray=reflect(-geometryViewDir,normal)*mat3(viewMatrix);
    // The highest incident power determines the main catchlight. Taking
    // this vector after shadows lets the cap and brow dim the reflection.
    vec3 sourceWorld=sourceDirection*mat3(viewMatrix);
    // Integrate the broad lens-facing diffuser. The falloff at the
    // outer baffle is softer than the central transmitting fabric.
    float key=.37*pane(ray,sourceWorld,vec2(.162,.127))
             +.63*pane(ray,sourceWorld,vec2(.113,.094));
    float fill=pane(ray,normalize(vec3(-.57,.36,.74)),vec2(.098,.142));
    float wet=mix(.20,.96,lensRegion);
    float transmission=(1.-smoothstep(.22,.85,lidPose.x))*smoothstep(.10,2.06,below);
    float luminance=clamp(.99*windowGain,0.,1.59);
    float keyPower=clamp(sourcePower,.0,1.62);
    // The integrated source replaces the analytic point reflection.
    // Keep the room contribution and a little of the moist sheen.
    outgoingLight-=.90*reflectedLight.directSpecular;
    outgoingLight+=vec3(.94,.98,1.)*wet*transmission*(.57*keyPower*key+.085*luminance*fill);
    // The lower tear meniscus has a water-like surface sloping away
    // from the globe. Integrate a 0.34 mm strip over the pixel footprint,
    // so the highlight tapers continuously at the canthi and in motion.
    float pixel=max(fwidth(above),.08);
    float ridge=clamp((min(above+pixel*.5,.58)-max(above-pixel*.5,.24))/pixel,0.,1.);
    float meniscus=smoothstep(.11,.31,fraction)*(1.-smoothstep(.72,.95,fraction));
    vec3 halfFilm=normalize(geometryViewDir+sourceDirection+eyeUp*.00001);
    float slip=dot(halfFilm,eyeRight)-.76*socket.x/14.6;
    float wetArc=.008+.186*exp(-38.*slip*slip);
    outgoingLight+=vec3(.98,.96,1.)*ridge*meniscus*wetArc*keyPower*transmission;
    // Diffuse reflection of the lower sky and tear film prevents
    // the neutral tone curve from pinning dark-brown irides to black.
    float coat=1.-smoothstep(-.24,.88,ray.y);
    float lowLight=.63+.37*underLid;
    vec3 darkReturn=vec3(.005,.005,.006)*pupilMix+
       vec3(.018,.017,.016)*(1.-pupilMix)*(.55+1.13*coat);
    outgoingLight+=darkReturn*irisWeight*lowLight*clamp(windowGain*1.5,0.,1.);
    outgoingLight*=1.-.85*lidPose.x*lidPose.x;
    #include <opaque_fragment>
   `)
 }
 return m
}

export function addCorneas(c,parent,centers,scale=1){
 const lids=new T.Vector2()
 const eyes=centers.map((xyz,j)=>{
  const side=j?1:-1,group=new T.Group(),orientation=new T.Matrix3()
  group.name=j?'Eye.L':'Eye.R'
  group.position.fromArray(xyz)
  group.scale.setScalar(scale)
  parent.add(group)
  const orbit=aperture(parent.getObjectByName('Face_'+c.id).geometry,xyz,scale,side,c.id)
  const field=pigment(c,side,orbit)
  const mesh=new T.Mesh(globe(c,field),optics(field,orientation,lids))
  mesh.name='Globe';group.add(mesh)
  return {group,side,orientation,orbit}
 })
 return (blink=0,smile=0,time=0,gaze=0,tilt=0)=>{
  lids.set(clamp(blink,0,1),clamp(smile,0,1))
  const t=time+c.id*.83,open=1-smoothstep(lids.x,.37,.91)
  // Microsaccades share one visual target; a nearer target
  // increases convergence. Suppress the jitter during a blink.
  const focus=[1570,1190,1420,1830,1400,1660,1760,1480][c.id]
  // Brief fixations share the same target in both eyes. Attenuate the
  // individual baseline as a director's explicit look target takes over.
  const settle=1-smoothstep(hypot(gaze,tilt),.01,.105)
  const aimX=[-.005,.013,.007,-.018,.021,-.004,-.008,.009][c.id]
  const aimY=[.004,.002,-.035,-.041,-.014,.013,.007,-.019][c.id]
  const sweep=.011*Math.tanh(14*sin(t*1.71+sin(t*.77)))+.005*sin(2.2*t)
  // Limit the *shared* target before vergence. Independently clipping
  // the rotating globes loses convergence at the extremes. The visible
  // pupil stays between the tarsal margins when the head turns away.
  const hLimit=[.145,.134,.143,.149,.131,.146,.138,.151][c.id]
  const vLimit=[.085,.071,.093,.084,.064,.079,.083,.078][c.id]
  const yaw=hLimit*Math.tanh((gaze+settle*aimX+sweep)/hLimit)
  const pitch=vLimit*Math.tanh((tilt+settle*aimY+.0048*Math.tanh(9*sin(2.07*t+.57)))/vLimit)
  const tx=focus*Math.tan(yaw),ty=focus*Math.tan(pitch)
  for(const {group,orientation,orbit} of eyes){
   orbit.update(lids.x,lids.y)
   const ax=clamp(Math.atan2(tx-group.position.x,focus),-.23,.23)
   const ay=clamp(Math.atan2(ty,Math.hypot(tx-group.position.x,focus)),-.13,.13)
   // Rotate about the centre of the sclera. Bell's reflex is deliberately
   // small and occurs only under an already closed upper lid.
   const blinkRoll=.017*smoothstep(lids.x,.73,.96)
   group.rotation.set(open*ay-blinkRoll,open*ax,0,'YXZ')
   group.updateMatrixWorld(true)
   orientation.setFromMatrix4(group.matrix).multiplyScalar(1/scale)
  }
 }
}
