// Facial surface in the original, bottom-origin GNM atlas. The pigment map
// remains independent of relief, sebum and the wet edge of the vermilion.
import * as T from '../r8/three.js'

// Relief, pore density, sebum, lip moisture, broad specular, blush, creases.
// Art direction per actor. No fixed light direction or painted reflections.
const variations=[
 [1.00,.98,.93,.72,.57,.78,.71],[.82,.76,.85,1.02,.54,1.13,.68],
 [.84,.80,.91,.86,.54,.88,.52],[.94,.88,1.03,.68,.58,.69,.74],
 [1.15,1.14,.81,.53,.55,.96,.89],[1.01,1.02,1.06,.76,.60,.84,.93],
 [1.04,.91,.70,.61,.51,.73,1.11],[1.13,1.07,.94,.70,.59,.79,1.21]
]
const sat=t=>Math.min(1,Math.max(0,t))
const ease=t=>t*t*(3-2*t)
function spot(x,y){
 const d=Math.max(0,1-x*x-y*y)
 return d*d
}

// Retain the facial texel pitch of a 2048 atlas while omitting unused rows
// and columns. Clamp to neutral at all four edges. The GLB writer exports
// these same transforms and samples the green channel for roughness.
function layer(bytes,w,h,name){
 const t=new T.DataTexture(bytes,w,h)
 t.name=name
 t.repeat.set(4/3,2)
 t.offset.set(-1/6,-.625)
 t.magFilter=T.LinearFilter
 t.minFilter=T.LinearMipmapLinearFilter
 t.anisotropy=4
 t.generateMipmaps=true
 t.needsUpdate=true
 return t
}

function surface(c){
 const [relief,density,oil,moisture,,flush,lines]=variations[c.id]
 let state=(c.id+17)*7919
 function random(){
  state^=state<<13;state^=state>>>17;state^=state<<5
  return (state>>>0)/4294967296
 }
 const lattice=Float32Array.from({length:65536},()=>random()*2-1)
 function noise(x,y){
  const i=Math.floor(x),j=Math.floor(y),a=ease(x-i),b=ease(y-j)
  const lo=(j&255)<<8,hi=((j+1)&255)<<8,l=i&255,r=(i+1)&255
  return (1-b)*((1-a)*lattice[lo+l]+a*lattice[lo+r])+b*((1-a)*lattice[hi+l]+a*lattice[hi+r])
 }

 const pitch=c.detail==='preview'?1024:2048
 const w=pitch*3/4,h=pitch/2
 const normals=new Uint8Array(w*h*4),rough=new Uint8Array(w*h)
 const lift=new Float32Array(w*h)
 // Store heights in texel units. Each follicle depresses a small elliptical
 // bowl with a low rounded rim. Shift the centres off the sampling grid.
 function pore(x,y,amount){
  const cx=random()*2,cy=random()*2
  const radius=.87+.90*random(),sx=1/(radius*radius),sy=sx*(.56+.65*random())
  const depth=amount*(.13+.22*random())
  const skew=.65*(random()-.5)
  for(let j=-2;j<=4;j++)for(let i=-2;i<=4;i++){
   const X=i-cx+skew*(j-cy)
   const q=X*X*sx+(j-cy)*(j-cy)*sy
   if(q<2){
    const bowl=Math.max(0,1-q),rim=Math.max(0,1-1.8*Math.abs(q-1))
    lift[(y+j)*w+x+i]+=depth*(.13*rim*rim-bowl*bowl)
   }
  }
 }
 // Each roughness sample spans a two-by-two patch of the normal field.
 for(let y=0;y<h;y+=2){
  const v=.3125+(y+1)/pitch
  for(let x=0;x<w;x+=2){
   const u=(x+1)/pitch-.375,a=Math.abs(u)
   const edge=sat(Math.min(x,y,w-2-x,h-2-y)/12)
   const nose=spot(a/.048,(v-.566)/.078)
   const bridge=spot(a/.032,(v-.61)/.076)
   const ala=spot((a-.035)/.029,(v-.54)/.03)
   const orbit=spot((a-.073)/.061,(v-.627)/.045)
   const temple=spot((a-.136)/.069,(v-.623)/.064)
   const cheek=spot((a-.082)/.085,(v-.549)/.073)
   const forehead=spot(a/.139,(v-.702)/.071)
   const chin=spot(a/.069,(v-.402)/.043)
   const face=sat((.269-a)*12)*sat((v-.316)*15)*sat((.808-v)*17)
   // The two lip contours narrow differently towards each commissure.
   const p=a/.051,p2=p*p
   const upper=.4866-.010*p2-.006*p2*p2
   const lower=.4575+.002*p2+.011*p2*p2
   const lip=ease(sat(.5+Math.min(upper-v,v-lower,.05-a)/.003))
   const seam=.4723+.002*p2-.003*p2*p2
   const patch=noise(u*39,v*37),grain=noise(u*198,v*191)
   // A different orientation at each scale keeps the vascular and
   // sebaceous mottling from following the rows of the relief field.
   const mid=noise(u*79-v*45,v*77+u*48)
   const stipple=noise(u*371+v*263,v*363-u*273)
   // Moisture continues onto the outward roll of the lower lip, with
   // breaks before the dry border. The contact seam itself is recessed.
   const d=v-seam+.0008*grain
   const wet=lip*Math.max(spot(p,d/.0095),.59*spot(p,(d+.0065)/.0058))
   const sebaceous=sat(nose+.58*bridge+.62*ala+.61*forehead+.39*chin+.27*cheek)
   const base=.541+.028*patch+.026*mid+.039*grain+.039*stipple
   const skin=base-.138*oil*sebaceous+.037*bridge+.018*nose-.056*orbit+.024*temple
   const vermilion=.474+.052*grain+.04*stipple-.086*moisture-.091*moisture*wet
   const r=.59+edge*(skin+lip*(vermilion-skin)-.59)
   const k=y*w+x*2
   const blush=spot((a-.102)/.076,(v-.566-.1*a)/.049)
   const vessels=flush*(.22*blush+.12*nose+.19*ala+.06*orbit+.06*chin+
      (.125*patch+.18*mid+.26*grain+.16*stipple)*(.52+.37*blush+.17*nose))
   rough[k]=Math.round(128+127*Math.max(-1,Math.min(1,vessels*face*(1-.84*lip))))
   rough[k+1]=Math.round(255*Math.max(.295,sat(r)))
   // The B channel records a scale-independent pigmentation variation.
   // Avoid applying pigment over the lips or across the crown seam.
   const local=face*edge*(1-lip)*(.27+.45*cheek+.18*forehead+.21*chin)
   const warmth=local*(.31*patch+.39*mid+.27*grain+.21*stipple)
   rough[k+2]=Math.round(128+127*Math.max(-1,Math.min(1,warmth)))
   rough[k+3]=255

   const activity=(.055+.22*cheek+.25*nose+.127*ala+.094*chin+.068*forehead)*(.92+.38*mid)
   const gain=1.37*relief*edge*(.47+.53*face)*(1-.43*orbit-.23*wet)
   if(edge===1&&random()<density*activity*(1-lip)*(1-orbit))
    pore(x,y,gain*(c.detail==='preview'?.63:1))
   for(let j=0;j<2;j++)for(let i=0;i<2;i++){
    const X=x+i,Y=y+j
    const finer=noise(.48*X,.41*Y),broad=noise(.132*X,.168*Y)
    let z=.077*finer+.092*broad+.045*(random()-.5)
    if(lip>0){
     // Short vertical furrows bend outwards along the lower lip.
     const along=X+2.2*broad+u*(v-seam)*pitch*2.3
     const furrow=Math.max(0,noise(.31*along,.064*Y))
     z+=lip*(-.61*z-.287*furrow*furrow*(1-.45*wet))
    }
    if(temple+forehead>.01){
     const line=noise(X*.025,Y*.285+.95*patch+u*u*32)
     const crease=Math.max(0,line-.27)
     z-=(.23*temple+.19*forehead)*crease*crease*lines
    }
    if(orbit>.001&&v<.619){
     const crease=noise(.044*X,Y*.29-260*(a-.059)*(a-.059)+.25*mid)
     z-=lines*.27*orbit*Math.max(0,crease-.11)**2
    }
    lift[Y*w+X]+=gain*z
   }
  }
 }

 // Negative gradient in +U / +V, normalised before quantisation. The same
 // tangent-space normal texture is used in Three and in the GLB.
 for(let k=0;k<w*h;k++){
  const x=k%w
  const dx=x&&x<w-1?(lift[k-1]-lift[k+1])*.5:0
  const dy=k>=w&&k<w*(h-1)?(lift[k-w]-lift[k+w])*.5:0
  const scale=127.5/Math.sqrt(1+dx*dx+dy*dy)
  normals[k*4]=Math.round(127.5+scale*dx)
  normals[k*4+1]=Math.round(127.5+scale*dy)
  normals[k*4+2]=Math.round(127.5+scale)
  // A concavity stores less unscattered light. Measure against the local
  // surface, not a global elevation, to retain the shoulders of broad folds.
  const pit=x&&x<w-1&&k>=w&&k<w*(h-1)?
    (lift[k-1]+lift[k+1]+lift[k-w]+lift[k+w])*.25-lift[k]:0
  normals[k*4+3]=255-Math.round(86*sat(2.58*(pit-.025)))
 }
 return {normalMap:layer(normals,w,h,'Epidermal relief'),
  roughnessMap:layer(rough,w/2,h/2,'Sebum and vermilion')}
}

// All coordinates below are in the original, uncropped UV frame. Forward
// the rest UV separately so a transformed colour atlas or a clay preview
// cannot move the oil film. Both eyelid and smile weights come from the rig.
const dermalVertex=`
 #include <project_vertex>
 collarHeight=118.+position.y*headFactor;
 junctionCoord=vec2(position.x,position.z)*headFactor+vec2(0.,14.);
 skinCoord=vec4(uv,0.,0.);
 #ifdef USE_MORPHTARGETS
  #if MORPHTARGETS_COUNT > 1
   skinCoord.zw=vec2(morphTargetInfluences[0],morphTargetInfluences[1]);
  #endif
 #endif`

// Sample the relief only once, sharing the cavity term with the two BRDFs.
// Use a shorter, smoother normal for the diffuse/broad specular component.
const epidermis=`
 vec4 relief=texture2D(normalMap,vNormalMapUv,-.28);
 ${T.ShaderChunk.normal_fragment_maps.replaceAll('texture2D( normalMap, vNormalMapUv )','relief')}
 float a=abs(skinCoord.x-.5),v=skinCoord.y;
 vec2 uvFace=vec2(a,v);
 float lidClose=skinCoord.z,smile=skinCoord.w;
 float crease=skinArea((uvFace-vec2(.066,.644-.012*lidClose))/vec2(.042,.014));
 float lid=skinArea((uvFace-vec2(.068,.614))/vec2(.042,.01));
 float cheek=skinArea((uvFace-vec2(.095,.557))/vec2(.084,.057));
 float tuck=skinArea((uvFace-vec2(.056,.476+.012*smile))/vec2(.012,.018));
 float orbit=skinArea((uvFace-vec2(.067,.625))/vec2(.049,.033));

 // Suppress the dye response in the red channel. More oxygenated tissue
 // absorbs disproportionately more green than red in reflected light.
 // Measure smile lines on the deformed cheek. The crease darkens on its
 // compressed bank. Its shoulder retains the same spatial pore pattern.
 float creaseX=.041+.47*(.532-v)+.009*smile;
 float foldBand=skinArea(vec2((a-creaseX)/.008,(v-.501)/.041));
 float canthus=skinArea((uvFace-vec2(.104,.611))/vec2(.023,.012));
 float press=smile*foldBand+.33*lidClose*canthus;
 diffuseColor.rgb*=1.-press*vec3(.092,.125,.12);
 roughnessFactor+=.026*press;
 float blood=(texelRoughness.r*255.-128.)/127.+.17*smile*cheek;
 float pigment=(texelRoughness.b*255.-128.)/127.;
 diffuseColor.rgb*=1.+blood*vec3(.063,-.206,-.14)-pigment*vec3(.140,.171,.194);
 // The vermilion edge and two nostril wings reflect a broader lobe
 // than the narrow film on the lip roll. This is evaluated per pixel.
 float alaEdge=skinArea((uvFace-vec2(.034,.542))/vec2(.017,.016));
 float vermilionEdge=skinArea((uvFace-vec2(.022,.479))/vec2(.035,.006));
 roughnessFactor+=.042*alaEdge+.048*vermilionEdge;
 diffuseColor.rgb*=1.-vec3(.039,.067,.061)*alaEdge;
 diffuseColor.rgb*=1.-.092*smile*tuck-.068*(1.-lidClose)*crease;
 float cavity=relief.a;
 roughnessFactor=clamp(roughnessFactor+.26*(1.-cavity)
      -.052*lid-.036*lidClose*orbit-.026*smile*cheek,.285,.82);

 // Integrate the variance lost to minification into microfacet width.
 float lost=max(0.,.994-dot(mapN,mapN));
 float alpha2=roughnessFactor*roughnessFactor;
 roughnessFactor=sqrt(sqrt(alpha2*alpha2+.29*lost));
 float neckWeight=1.-smoothstep(.1,32.,collarHeight);
 float z= junctionCoord.y;
 vec2 ring=vec2(junctionCoord.x/neckWidth,z/(z>0.?48.:60.));
 float az=atan(ring.x,ring.y+.0001);
 vec2 neckUV=vec2((.5+az/6.28318530718)*.39,1.507+.001*collarHeight);
 vec3 skinPatch=texture2D(clavicle,neckUV*11.).rgb;
 float anterior=max(cos(az),0.);
 float tendons=skinArea(vec2((abs(junctionCoord.x)-30.-.26*collarHeight)/9.,collarHeight/28.));
 float occlusion=.94-.08*anterior-(.16*anterior+.09*tendons)*smoothstep(.1,15.,collarHeight);
 vec3 nape=junction*skinPatch*occlusion;
 float chinShade=smoothstep(0.,16.,collarHeight)*(1.-smoothstep(29.,60.,collarHeight))
    *smoothstep(1.,36.,z)*(1.-smoothstep(54.,85.,z));
 diffuseColor.rgb*=1.-.34*chinShade;
 normal=normalize(mix(nonPerturbedNormal,normal,.84*(1.-neckWeight)));
 diffuseColor.rgb=mix(diffuseColor.rgb,nape,neckWeight);
 roughnessFactor=mix(roughnessFactor,.696,neckWeight);
 cavity=mix(cavity,1.,neckWeight);
 skinThin=skinArea((uvFace-vec2(.033,.544))/vec2(.022,.017))
         +skinArea((uvFace-vec2(.327,.606))/vec2(.057,.095));`

// Scatter grazing light through the alae and outer ear. Use each actual
// incident light's direction, colour and shadow attenuation, even in scenes
// outside the studio. No fixed rim or painted-in specular points.
const incident=T.ShaderChunk.lights_physical_pars_fragment.replace(
 'reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );',`
 float cosNL=dot(geometryNormal,directLight.direction);
 float wrap=clamp((cosNL+.225)/1.225,0.,1.);
 float back=max(-cosNL,0.);
 vec3 scatter=(wrap-dotNL)*vec3(.316,.107,.067)
            +skinThin*back*back*vec3(.31,.045,.021);
 reflectedLight.directDiffuse += (irradiance+directLight.color*scatter)
                                  * BRDF_Lambert(material.diffuseColor);`)

export function makeDermis(c,map,stature=1,clavicle=map){
 const m=new T.MeshPhysicalMaterial({
  name:'皮肤 · 微表面与唇纹',map,vertexColors:true,metalness:0,roughness:1,
  specularIntensity:variations[c.id][4]*.85,...surface(c)
 })
 m.clearcoat=[.117,.107,.105,.13,.079,.144,.088,.128][c.id]
 m.clearcoat*=.52
 m.clearcoatRoughness=.8
 m.clearcoatNormalMap=m.normalMap
 m.clearcoatNormalScale.setScalar(1.05)
 m.clearcoatRoughnessMap=m.roughnessMap
 m.onBeforeCompile=shader=>{
  // Extend the shoulder material across the UV boundary. Shade in
  // head-local millimetres so this does not slide when the character moves.
  shader.uniforms.junction={value:new T.Color(c.skin??0xd5a995)}
  shader.uniforms.clavicle={value:clavicle}
  shader.uniforms.neckWidth={value:c.female?53:58}
  shader.uniforms.headFactor={value:stature}
  shader.vertexShader='varying vec2 junctionCoord; varying float collarHeight; uniform float headFactor;\n'+'varying vec4 skinCoord;\n'+shader.vertexShader.replace('#include <project_vertex>',dermalVertex)
  shader.fragmentShader=`varying vec4 skinCoord;
   varying float collarHeight; varying vec2 junctionCoord; uniform vec3 junction; uniform sampler2D clavicle; uniform float neckWidth;
   float skinThin;
   float skinArea(vec2 delta){
    float inside=max(0.,1.-dot(delta,delta));
    return inside*inside;
   }
   `+shader.fragmentShader
    .replace('#include <map_fragment>',T.ShaderChunk.map_fragment.replace(
     'texture2D( map, vMapUv )','texture2D( map, vMapUv, -.32 )'))
    .replace('#include <normal_fragment_maps>',epidermis)
    .replace('#include <lights_physical_pars_fragment>',incident)
    .replace('#include <lights_physical_fragment>',`
     #include <lights_physical_fragment>
     material.clearcoatRoughness=clamp(material.clearcoatRoughness+.46*lost,.24,.79);
     material.clearcoat*=clamp(1.18-2.35*(roughnessFactor-.45),.22,1.46)*cavity*(1.-neckWeight);
     material.specularColor=mix(material.specularColor,vec3(.04),neckWeight);`)
    .replace('#include <aomap_fragment>',`
     #include <aomap_fragment>
     reflectedLight.directDiffuse*=cavity;
     reflectedLight.indirectDiffuse*=cavity;
     reflectedLight.directSpecular*=cavity*cavity;
     reflectedLight.indirectSpecular*=cavity*cavity;`)
 }
 return m
}
