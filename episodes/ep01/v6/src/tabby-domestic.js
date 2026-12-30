/* EP01 / V37 domestic cat. The original CC0 short-hair skin, PBR maps,
 * binding and contact solver stay authoritative. All coordinates below
 * are from this rig, in bind space (scene scale 0.5) unless specified.
 * No source photographs are shipped. */
(function (root) {
  'use strict';

  const coat = `
varying vec3 coatRest;
float furHash(vec3 p) {
  p=fract(p*.1031); p+=dot(p,p.yzx+33.33); return fract((p.x+p.y)*p.z);
}
float strands(vec3 p) {
  // Fade directionally correlated guard hairs below the pixel footprint.
  float footprint=max(length(dFdx(p)),length(dFdy(p)));
  vec3 i=floor(p),v=fract(p); v*=v*(3.-2.*v);
  float q=mix(mix(mix(furHash(i),furHash(i+vec3(1,0,0)),v.x),
                  mix(furHash(i+vec3(0,1,0)),furHash(i+vec3(1,1,0)),v.x),v.y),
              mix(mix(furHash(i+vec3(0,0,1)),furHash(i+vec3(1,0,1)),v.x),
                  mix(furHash(i+vec3(0,1,1)),furHash(i+vec3(1,1,1)),v.x),v.y),v.z);
  return (q-.5)*(1.-smoothstep(.65,2.5,footprint));
}
float oval(vec3 p,vec3 center,vec3 radii) {
  return 1.-smoothstep(.75,1.04,length((p-center)/radii));
}
// Optical coordinates are fitted to the two separate corneal caps in V37.
// The right cap is foreshortened in bind space. Keep the canthi in place.
uniform vec4 attention; // x, y, pupil aperture, lid closure
varying vec3 eyeDirection;
vec2 socket(vec3 p){
  float right=step(-.019,p.x);
  vec2 q=(p.xy-mix(vec2(-.0492,.5095),vec2(.0106,.50925),right))
               /mix(vec2(.01364,.01206),vec2(.01045,.01196),right);
  q.x+=q.y*mix(-.015,-.115,right);
  return q;
}
float globe(vec2 a,vec3 p){
  float edge=max(fwidth(a.y),.042);
  // The imported corneal caps are larger than the natural visible eye
  // opening at giant-scene scale. Tighten the optical aperture while keeping
  // the measured socket coordinates and pupil focus unchanged.
  float lid=length(a*vec2(1.34,1.22));
  return (1.-smoothstep(.97-edge*.55,1.035+edge*.35,lid))
      *smoothstep(.462,.467,p.z)*(1.-smoothstep(.476,.479,p.z));
}
vec3 wetEye(vec3 base,vec2 a,float wet,vec3 dir,float nap,vec3 face){
  float s=sign(face.x+.019);
  vec2 focus=attention.xy+vec2(-.052*s,.02);
  vec2 iris=a-focus;
  float r=length(iris);
  float theta=atan(iris.y,iris.x);
  // Cats have a narrow vertical pupil. A round pupil made the giant face
  // read as a toy or cartoon eye even when the socket was aligned correctly.
  // Keep the animated aperture, but compress it across X and preserve the
  // tall slit through the iris.
  vec2 pupilAxes=vec2(max(.20,attention.z*.58),.86);
  float pupil=length(iris/pupilAxes);
  float blur=clamp(fwidth(pupil),.04,.25);
  float ray=strands(vec3(cos(theta),sin(theta),r*.22)*35.);
  float gild=smoothstep(.0,.94,r);
  // Leave a readable green-gold iris around the slit instead of a nearly
  // black circular disc. The source tabby remains responsible for markings.
  vec3 amber=mix(vec3(.055,.090,.038),vec3(.285,.305,.105),gild);
  amber*=.96+.56*ray+.12*cos(67.*theta+1.9*sin(theta*22.)+r*3.);
  amber*=1.-.73*smoothstep(-.15,.83,a.y);
  amber*=1.-.87*smoothstep(.77,1.02,r);
  amber+=vec3(.09,.063,.02)*exp(-abs(pupil-1.)*15.);
  vec3 cornea=mix(vec3(.0021,.0017,.0013),amber,smoothstep(1.-blur*.51,1.+blur*.40,pupil));
  // Window and pendant reflections travel across the convex surface.
  vec2 sky=a-vec2(-.308,.369)-clamp(dir.xy,vec2(-.75),vec2(.75))*.41;
  float radius=length(sky*vec2(.81,1.22));
  float aa=clamp(fwidth(radius),.034,.176);
  float key=1.-smoothstep(.08-aa*.48,.118+aa*.56,radius);
  float fill=exp(-7.*dot(sky,sky));
  float pin=length(sky-vec2(.29,.06));
  cornea+=vec3(.044,.056,.079)*fill + vec3(.61,.66,.79)*key
      +vec3(.28,.22,.15)*(1.-smoothstep(.019,.063+aa*.34,pin));
  float rim=smoothstep(.83,1.,length(a));
  cornea=mix(cornea,vec3(.011,.005,.004),rim);
  // The canthi stay fixed as the upper lid sweeps down. Cover a
  // little of the round scleral cap even when the cat is alert.
  float lidY=-.147+.117*a.x*a.x+.152*s*a.x;
  float profile=pow(max(0.,1.-a.x*a.x*.976),.68);
  float open=1.-attention.w;
  float upper=lidY+1.028*open*profile;
  float lower=lidY-.733*open*profile;
  float margin=min(upper-a.y,a.y-lower);
  float up=smoothstep(-.04,.24,a.y-lidY);
  vec3 lidFur=mix(vec3(.166,.135,.115),vec3(.055,.047,.042),up);
  vec3 lid=mix(vec3(.011,.008,.006),lidFur,smoothstep(.028,.34,-margin));
  lid*=1.+.4*nap+.65*strands(face*vec3(1110.,310.,240.));
  lid=mix(lid,base,.49*smoothstep(.58,1.,length(a)));

  vec3 surface=mix(lid*.82,cornea,smoothstep(-.014,.09,margin));
  surface*=.42+.58*smoothstep(0.,.22,abs(margin));
  return mix(base,surface,wet);
}
float rhinarium(vec3 p) {
  return oval(p,vec3(-.008,.466,.513),vec3(.0155,.012,.0085));
}
float nap(vec3 p) {
  vec3 plume=p*vec3(1200.,1120.,134.);
  vec3 fall=vec3(p.x*1400.,p.y*151.,(p.z+.19*p.y)*1440.);
  vec3 lanes=mix(plume,fall,max(smoothstep(.325,.42,p.z),1.-smoothstep(.14,.26,p.y)));
  return strands(lanes*.44)*.72+strands(lanes)*.50;
}
vec3 tabby(vec3 texel,vec3 p,float hair,float eyes,float nose) {
  float luma=dot(texel,vec3(.2126,.7152,.0722));
  float pigment=pow(luma+.001,.74);
  // Preserve the UV markings and the short guard hairs. Reduce red/yellow
  // pheomelanin, particularly the orange of the original front legs.
  vec3 silver=vec3(.992,.975,.969)*(.023+.39*pigment);
  vec3 c=mix(silver,texel,.073);
  float ear=smoothstep(.542,.606,p.y)*smoothstep(.36,.41,p.z);
  c=mix(c,texel*vec3(.79,.83,.92),ear*.30);
  float fuzz=.0050*strands(p*vec3(173.,86.,115.))+.003*hair;
  // Front mittens stop at the wrist. Rear stockings rise to the hock.
  float rear=1.-smoothstep(.03,.22,p.z);
  float cuff=mix(.047,.138,rear)+.004*sin(p.x*104.+p.z*72.)
           +.010*smoothstep(-.01,.01,p.x)+fuzz;
  float white=1.-smoothstep(cuff-.007,cuff+.004,p.y);
  // A narrow white line between the eyes opens into whisker pads,
  // the underside of the jaw, and an asymmetric bib along the sternum.
  float bridge=abs(p.x+.009+.29*(p.y-.482));
  float blaze=(1.-smoothstep(.001,.008,bridge+fuzz))*smoothstep(.477,.493,p.z)
            *(1.-smoothstep(.483,.502,p.y));
  float muzzle=(1.-smoothstep(.043,.063,abs(p.x+.009)+fuzz))
            *(1.-smoothstep(.462,.483,p.y+fuzz))*smoothstep(.453,.491,p.z);
  float collar=abs(p.x+.002+.009*sin(23.*p.y))+fuzz;
  float width=.064+.016*sin((p.y-.287)*18.);
  float bib=(1.-smoothstep(width-.009,width+.006,collar))
           *smoothstep(.326,.369,p.z+fuzz)*(1.-smoothstep(.410,.449,p.y));
  float belly=(1.-smoothstep(.185,.223,p.y+fuzz))*smoothstep(.009,.081,p.z)
            *(1.-smoothstep(.247,.315,p.z))*(1.-smoothstep(.031,.071,abs(p.x)));
  white=max(white,max(max(bib,belly),max(blaze,muzzle)));
  vec3 ivory=vec3(.96,.921,.865)*(.40+.31*pigment+.085*hair);
  // Preserve the dark lip seam, nostrils, and individual whisker follicles.
  white*=mix(1.,smoothstep(.004,.095,luma),smoothstep(.414,.440,p.y));
  c=mix(c,ivory,white);
  c*=1.+hair*.36;
  vec3 rose=vec3(.96,.51,.48)*(.008+.86*luma);
  c=mix(c,rose,nose*(1.-smoothstep(.77,1.,texel.g/max(.001,texel.r))));
  // Retain the true pupil and eyelid contours in the original UV map.
  vec3 hazel=vec3(1.12,.88,.37)*(.007+.82*luma);
  hazel=mix(hazel,texel,smoothstep(.39,.72,luma));
  return mix(c,hazel,eyes);
}
`;

  // Comparison only: the licensed UV pattern already carries mackerel
  // stripes and the natural lighter muzzle. Do not paint new stockings,
  // belly, bib or blaze on the actual short-haired skin.
  const darkCoat = `
vec3 tabbyDark(vec3 texel,vec3 p,float hair,float eyes,float nose) {
  float luma=dot(texel,vec3(.2126,.7152,.0722));
  vec3 c=mix(texel,vec3(luma),.12)*.93;
  c*=1.+hair*.20;
  return mix(c,texel,max(eyes,nose));
}
`;
  function material(T, original, dark=false) {
    const m = new T.MeshPhysicalMaterial();
    T.MeshStandardMaterial.prototype.copy.call(m, original);
    m.name=dark?'A29 | natural dark mackerel · native UV markings':'A29 | smoky grey mackerel · ivory bib and mittens';
    const focus={value:new T.Vector4(0,-.055,.53,.06)};
    m.userData.gaze=focus;
    m.sheen=.19;
    m.normalScale.multiplyScalar(.44);
    m.map.anisotropy=4;
    m.sheenRoughness=.84;
    m.sheenColor.set(0x867e78);
    m.envMapIntensity=.68;
    m.roughness=.91;
    m.specularIntensity=.36;
    m.onBeforeCompile = shader => {
      shader.uniforms.attention=focus;
      shader.vertexShader='attribute vec3 furSource; varying vec3 eyeDirection; varying vec3 coatRest;\n'+shader.vertexShader.replace(
        '#include <begin_vertex>','#include <begin_vertex>\ncoatRest=furSource;')
        .replace('#include <project_vertex>',`#include <project_vertex>
          vec3 direction=normalize(-mvPosition.xyz);
          eyeDirection=normalize(direction * mat3(modelViewMatrix) * mat3(skinMatrix));`);
      shader.fragmentShader=coat+(dark?darkCoat:'')+shader.fragmentShader
        .replace('#include <map_fragment>',`#include <map_fragment>
          vec2 eyeCoord=socket(coatRest); float eyeMask=globe(eyeCoord,coatRest), noseMask=rhinarium(coatRest);
          float coatNap=nap(coatRest)*(1.-max(eyeMask,noseMask));
          diffuseColor.rgb=${dark?'tabbyDark':'tabby'}(diffuseColor.rgb,coatRest,coatNap,eyeMask,noseMask);`)
        .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
          roughnessFactor=mix(clamp(roughnessFactor+coatNap*.075,.79,.98),.46,noseMask);
          roughnessFactor=mix(roughnessFactor,.14,eyeMask);`)
        .replace('#include <lights_physical_fragment>',`#include <lights_physical_fragment>
          #ifdef USE_SHEEN
            material.sheenColor *= (1.-max(eyeMask,noseMask))*(.82+coatNap*.18);
          #endif
          material.specularColor=mix(material.specularColor,vec3(.072),eyeMask);`)
        .replace('#include <opaque_fragment>',`
          if(eyeMask>.0001)outgoingLight=wetEye(outgoingLight,eyeCoord,eyeMask,eyeDirection,coatNap,coatRest);
          #include <opaque_fragment>`);
    };
    m.customProgramCacheKey=()=>dark?'ep01-domestic-native-dark-r41-eye':'ep01-guarded-tabby-r41-eye';
    return m;
  }

  // Production face material. The imported V37 skin already contains the
  // measured UV markings, eye openings and PBR maps. Cloning that material
  // keeps the renderer's original face intact and avoids painting a second
  // pair of eyes or a synthetic muzzle over the scan.
  function nativeMaterial(original) {
    const m=original.clone();
    m.name='A29 | imported V37 skin · native PBR';
    m.userData={...original.userData,faceSource:'imported-v37'};
    m.customProgramCacheKey=()=> 'ep01-domestic-native-original';
    return m;
  }

  function closeSeams(T, skin, dark=false) {
    // The decimated UV islands of the source leave pinholes in the bib,
    // flank and neck. Stitch only short closed boundaries, never the feet,
    // eyes or mouth. Reuse the actual joints, morphs and UV vertices.
    const source=skin.geometry, {position:p}=source.attributes, index=source.index;
    const ids=new Uint32Array(p.count), weld=new Map(), edges=new Map();
    for(let i=0;i<p.count;i++) {
      const k=[p.getX(i),p.getY(i),p.getZ(i)].map(x=>Math.round(x*1e6)).join(',');
      if(!weld.has(k))weld.set(k,i);
      ids[i]=weld.get(k);
    }
    function edge(a,b) {
      if(a===b)return;
      const k=Math.min(a,b)*p.count+Math.max(a,b);
      if(edges.has(k))edges.delete(k); else edges.set(k,b*p.count+a);
    }
    for(let i=0;i<index.count;i+=3) {
      const a=ids[index.getX(i)],b=ids[index.getX(i+1)],c=ids[index.getX(i+2)];
      if(Math.min(p.getY(a),p.getY(b),p.getY(c))<.115)continue;
      edge(a,b);edge(b,c);edge(c,a);
    }
    const next=new Map();
    for(const pair of edges.values()){
      const a=Math.floor(pair/p.count),b=pair%p.count;
      if(!next.has(a))next.set(a,[]);
      next.get(a).push(b);
    }
    const fill=[], point=i=>new T.Vector3().fromBufferAttribute(p,i);
    for(const [first] of next) {
      let q=first, loop=[first];
      while(next.get(q)?.length) {
        q=next.get(q).pop();
        if(q===first)break;
        loop.push(q);
      }
      if(q!==first||loop.length<3||loop.length>16)continue;
      const origin=point(first);
      if(loop.some(i=>p.getY(i)<.135 || p.getY(i)>.419 && p.getZ(i)>.324 ||
          point(i).distanceToSquared(origin)>.014**2))continue;
      for(let k=1;k<loop.length-1;k++)fill.push(first,loop[k],loop[k+1]);
    }
    const patch=new T.BufferGeometry();
    for(const [name,attribute] of Object.entries(source.attributes))patch.setAttribute(name,attribute);
    patch.morphAttributes=source.morphAttributes;
    patch.morphTargetsRelative=source.morphTargetsRelative;
    patch.setIndex(fill);
    const m=material(T,skin.material,dark);
    m.normalMap=null;
    m.defines.USE_SKINNING='';
    if(!skin.skeleton.boneTexture)skin.skeleton.computeBoneTexture();
    const grade=m.onBeforeCompile;
    m.onBeforeCompile=shader=>{
      grade(shader);
      shader.uniforms.bindMatrix={value:skin.bindMatrix};
      shader.uniforms.bindMatrixInverse={value:skin.bindMatrixInverse};
      shader.uniforms.boneTexture={value:skin.skeleton.boneTexture};
    };
    m.customProgramCacheKey=()=>dark?'ep01-domestic-native-dark-seams-r41-eye':'ep01-domestic-bib-seams-r41-eye';
    const o=new T.Mesh(patch,m);
    o.frustumCulled=false;
    o.morphTargetInfluences=skin.morphTargetInfluences;
    o.name='A29 | closed UV boundaries';
    o.raycast=()=>{};
    o.userData.nonSolidDecal=true;
    o.receiveShadow=true;
    skin.add(o);
    return fill.length/3;
  }

  function coldOpen(T,rig) {
    const {head,neck2,earL_01,frontUprL,frontLwrL,frontHorselinkL,frontFootL}=rig.bones;
    const chain=[rig.bones.clavicleL,frontFootL,frontHorselinkL,frontLwrL,frontUprL];
    const update=rig.update, saved=[];
    const limit=x=>Math.max(0,Math.min(1,x));
    const smooth=x=>{x=limit(x);return x*x*(3-2*x);};
    const V=(...x)=>new T.Vector3(...x);
    function turn(b,axis,angle) {
      const pq=b.parent.getWorldQuaternion(new T.Quaternion());
      const world=axis.applyQuaternion(rig.group.getWorldQuaternion(new T.Quaternion()));
      const rotation=new T.Quaternion().setFromAxisAngle(world,angle);
      b.quaternion.premultiply(pq.clone().invert().multiply(rotation).multiply(pq)).normalize();
    }
    rig.update=function(q,...rest) {
      if(saved.length) {
        saved.splice(0).forEach(([bone,rotation,position])=>{bone.quaternion.copy(rotation);bone.position.copy(position);});
        rig.group.updateMatrixWorld(true);
      }
      const tilt=limit(q.cat?.lookDown||0);
      if(!tilt || q.live || q.cat.moving || q.cat.pressRise || q.cat.thirdPressY!=null || q.cat.paperPress)
        return update(q,...rest);
      // Pre-clock only. Solve from the same four planted feet each time.
      // Do not pollute the original walking or contact caches on scrubbing.
      update({...q,paw:0},...rest);
      for(const b of [head,neck2,earL_01,...chain])saved.push([b,b.quaternion.clone(),b.position.clone()]);
      // The retargeted head pivot is at the crown. Pivot at the weighted
      // lower neck as the head pitches, to avoid stretching the throat.
      const base=neck2.getWorldPosition(V());
      const axis=V(0,0,1).applyQuaternion(rig.group.getWorldQuaternion(new T.Quaternion()));
      const arc=V(-.009,.063,0).applyQuaternion(rig.group.getWorldQuaternion(new T.Quaternion()));
      const shift=arc.clone().applyAxisAngle(axis,tilt*.95).sub(arc);
      neck2.position.copy(neck2.parent.worldToLocal(base.add(shift)));
      turn(neck2,V(0,0,1),.44*tilt);
      turn(head,V(0,0,1),.60*tilt);
      turn(head,V(0,1,0),.18*tilt);
      turn(earL_01,V(0,1,0),-.32*tilt);
      const reach=limit(q.paw||0);
      if(reach) {
        const goal=rig.group.localToWorld(V(-.17*smooth(reach/.88),
          .016+.092*smooth(reach/.57)-.092*smooth((reach-.71)/.29),-.014*smooth(reach)));
        rig.reachLeft(goal,smooth(reach/.88));
      }
      rig.group.updateMatrixWorld(true);
    };
  }
  function attend(rig,skin) {
    const state=skin.material.userData.gaze.value;
    const update=rig.update;
    const tail=['tail1','tail2','tail3','tail4','tail_05'].map(name=>rig.bones[name]);
    const neutral=skin.quaternion.clone().identity(), last=tail.map(b=>b.quaternion.clone());
    let styled=false;
    // Evaluate from absolute time. No random increments accumulate on replay.
    const ramp=x=>(x=Math.max(0,Math.min(1,x)),x*x*(3-2*x));
    rig.update=function(q,...args){
      if(styled)tail.forEach((bone,i)=>bone.quaternion.copy(last[i]));
      const result=update(q,...args);
      styled=!q.cat?.moving&&!q.live;
      if(styled) {
        // Keep a long arc from the sacrum. The original idle key compresses
        // three caudal joints into a tight vertical curl.
        tail.forEach((bone,i)=>{
          last[i].copy(bone.quaternion);
          const wave=Math.sin((q.t||0)*1.34-i*.52);
          bone.quaternion.slerp(neutral,.87+.026*wave);
          bone.rotateY((.045+.011*i)*wave);
        });
        rig.group.updateMatrixWorld(true);
      }
      const t=q.t??0, cold=t< -11, sound=t>=480 && t<486;
      const w=cold?t+21:t;
      const cycle=w-Math.floor(w/12.4)*12.4;
      const blink=(phase,duration)=>{
        const x=(cycle-phase)/duration;
        return ramp(x/.32)*(1-ramp((x-.41)/.59));
      };
      const listen=sound?ramp((t-480)/.113)*(1-ramp((t-481)/3)):0;
      const move=ramp((cycle-1.1)/.102)-ramp((cycle-2.48)/.126);
      const blinkAmount=Math.max(blink(3.26,.314),blink(10.01,.246),.55*blink(7.06,.254));
      const soft=.064+.035*Math.sin(t*1.49)+.04*(q.cat?.thirdReaction||0);
      state.set(.031*Math.sin(t*.76)+.083*move-.12*listen,
        (cold?-.16:-.065)+.025*Math.cos(t*1.019)-.092*listen,
        (cold?.59:.512)+.031*Math.cos(t*.92)+.101*listen,
        Math.min(1,soft+(1-soft)*blinkAmount));
      return result;
    };
  }

  function apply(T, world) {
    const rig=world.hooks.catRig;
    if(rig.group.userData.domesticCoat)return rig.group.userData.domesticCoat;
    let skin;
    rig.group.traverse(o=>{if(o.isSkinnedMesh)skin=o;});
    if(!skin || skin.geometry.attributes.position.count!==83336 || !rig.bones?.head)
      throw Error('A29 domestic coat requires the V37 short-haired skin');
    const original=skin.material;
    // Keep the imported caudal silhouette by default. The old R22 taper was
    // useful as a comparison, but its large vertex pull made the tail curl
    // too tightly in the giant low-angle shots. Opt into it with catTail=sculpt.
    const attr=skin.geometry.attributes.position;
    const query=new URLSearchParams(globalThis.location?.search||'');
    const faceMode=query.get('catFace')||'natural',tailMode=query.get('catTail');
    const materialMode=query.get('catMaterial')||'original';
    const graded=materialMode==='grade' || materialMode==='shader';
    if(tailMode==='sculpt') {
      for(let i=0;i<attr.count;i++) {
        const y=attr.getY(i),z=attr.getZ(i);
        if(z>-.28||y<.555)continue;
        const u=(y-.555)/.09;
        attr.setY(i,y-.032*u*u);
        attr.setZ(i,z-.039*u*u);
      }
      attr.needsUpdate=true;
    }
    const dark=query.get('catCoat')!=='grey';
    // Keep the default production face on the imported material. The former
    // procedural eye, blaze and bib shader remains available only for an
    // explicit comparison URL, ?catMaterial=grade.
    skin.material=graded?material(T,original,dark):nativeMaterial(original);
    coldOpen(T,rig);
    root.EP01TabbyLife.apply(T,rig,skin);
    // Keep only the small non-face boundary stitch. It closes source UV
    // pinholes on the bib, flank and neck without touching the imported head.
    const seams=closeSeams(T,skin,dark);
    const count=root.EP01TabbyWhiskers.create(T,skin,rig.bones.head);
    if(graded)attend(rig,skin);
    // Diagnostic only: keep the exact closed skin, coat, eyes, whiskers, rig
    // and contact meshes; remove only the non-solid guard hair overlay.
    const guardEnabled=query.get('guardHairs')==='1' || (graded && query.get('guardHairs')!=='0');
    const fibres=guardEnabled?(root.EP01TabbyGuard?.groom(T,skin,(lib,m)=>material(lib,m,dark))??0):0;
    return rig.group.userData.domesticCoat={
      mode:dark?'natural dark mackerel, original UV markings':'smoky grey tabby, asymmetric ivory bib and paws', whiskers:count, guardHairs:fibres, seamTriangles:seams,
      originalUV:skin.material.map===original.map, originalNormals:skin.material.normalMap===original.normalMap,
      rootScale:rig.scale, coldOpen:true, faceProfile:faceMode==='sculpt'?'sculpt':'native',
      tailProfile:tailMode==='sculpt'?'sculpt':'native', materialProfile:graded?'graded':'native-original'
    };
  }
  root.EP01TabbyDomestic={apply};
})(window);
