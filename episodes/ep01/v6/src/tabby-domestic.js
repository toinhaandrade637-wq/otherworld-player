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
float cornea(vec3 p) {
  return max(oval(p,vec3(-.046,.510,.473),vec3(.016,.015,.008)),
             oval(p,vec3(.011,.509,.474),vec3(.016,.015,.008)));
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
  vec3 silver=vec3(1.02,.965,.94)*(.041+.59*pigment);
  vec3 c=mix(silver,texel,.115);
  float ear=smoothstep(.542,.606,p.y)*smoothstep(.36,.41,p.z);
  c=mix(c,texel*vec3(.79,.83,.92),ear*.47);
  float fuzz=.0050*strands(p*vec3(173.,86.,115.))+.003*hair;
  // Front mittens stop at the wrist. Rear stockings rise to the hock.
  float rear=1.-smoothstep(.03,.22,p.z);
  float cuff=mix(.047,.138,rear)+.004*sin(p.x*104.+p.z*72.)
           +.010*smoothstep(-.01,.01,p.x)+fuzz;
  float white=1.-smoothstep(cuff-.007,cuff+.004,p.y);
  // A narrow white line between the eyes opens into whisker pads,
  // the underside of the jaw, and an asymmetric bib along the sternum.
  float bridge=abs(p.x+.009+.29*(p.y-.482));
  float blaze=(1.-smoothstep(.004,.012,bridge+fuzz))*smoothstep(.477,.493,p.z)
            *(1.-smoothstep(.489,.509,p.y));
  float muzzle=(1.-smoothstep(.036,.059,abs(p.x+.009)+fuzz))
            *(1.-smoothstep(.459,.479,p.y+fuzz))*smoothstep(.474,.505,p.z);
  float collar=abs(p.x+.002+.009*sin(23.*p.y))+fuzz;
  float width=.052+.014*sin((p.y-.287)*18.);
  float bib=(1.-smoothstep(width-.009,width+.006,collar))
           *smoothstep(.331,.398,p.z+fuzz)*(1.-smoothstep(.410,.455,p.y));
  float belly=(1.-smoothstep(.185,.223,p.y+fuzz))*smoothstep(.009,.081,p.z)
            *(1.-smoothstep(.247,.315,p.z))*(1.-smoothstep(.031,.071,abs(p.x)));
  white=max(white,max(max(bib,belly),max(blaze,muzzle)));
  vec3 ivory=vec3(.96,.921,.865)*(.52+.28*pigment+.08*hair);
  // Preserve the dark lip seam, nostrils, and individual whisker follicles.
  white*=mix(1.,smoothstep(.003,.13,luma),smoothstep(.414,.440,p.y));
  c=mix(c,ivory,white);
  c*=1.+hair*.36;
  vec3 rose=vec3(1.1,.47,.46)*(.008+.86*luma);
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
    m.sheen=.28;
    m.sheenRoughness=.84;
    m.sheenColor.set(0x867e78);
    m.envMapIntensity=.68;
    m.roughness=.91;
    m.specularIntensity=.36;
    m.onBeforeCompile = shader => {
      shader.vertexShader='varying vec3 coatRest;\n'+shader.vertexShader.replace(
        '#include <begin_vertex>','#include <begin_vertex>\ncoatRest=position;');
      shader.fragmentShader=coat+(dark?darkCoat:'')+shader.fragmentShader
        .replace('#include <map_fragment>',`#include <map_fragment>
          float eyeMask=cornea(coatRest), noseMask=rhinarium(coatRest);
          float coatNap=nap(coatRest)*(1.-max(eyeMask,noseMask));
          diffuseColor.rgb=${dark?'tabbyDark':'tabby'}(diffuseColor.rgb,coatRest,coatNap,eyeMask,noseMask);`)
        .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
          roughnessFactor=mix(clamp(roughnessFactor+coatNap*.075,.79,.98),.46,noseMask);
          roughnessFactor=mix(roughnessFactor,.14,eyeMask);`)
        .replace('#include <lights_physical_fragment>',`#include <lights_physical_fragment>
          #ifdef USE_SHEEN
            material.sheenColor *= (1.-max(eyeMask,noseMask))*(.82+coatNap*.18);
          #endif
          material.specularColor=mix(material.specularColor,vec3(.072),eyeMask);`);
    };
    m.customProgramCacheKey=()=>dark?'ep01-domestic-native-dark-r17':'ep01-domestic-bind-ivory-r2';
    return m;
  }

  function whiskers(T, skin, head) {
    // The whisker pads of this rig are weighted entirely to head. Convert
    // the roots, control points and widths with the same inverse bind.
    const j=skin.skeleton.bones.indexOf(head);
    const local=skin.skeleton.boneInverses[j].clone().multiply(skin.bindMatrix);
    const P=[], N=[], C=[], I=[], V=(...p)=>new T.Vector3(...p);
    const count=16, sides=5;
    function filament(a,b,c,d,r,brightness) {
      const path=new T.CubicBezierCurve3(a,b,c,d);
      const frame=path.computeFrenetFrames(count,false);
      const offset=P.length/3;
      for(let k=0;k<=count;k++) {
        const t=k/count, center=path.getPointAt(t), radius=r*(1.-.90*Math.pow(t,1.45));
        for(let i=0;i<sides;i++) {
          const angle=i*2*Math.PI/sides;
          const n=frame.normals[k].clone().multiplyScalar(Math.cos(angle))
            .addScaledVector(frame.binormals[k],Math.sin(angle));
          const point=center.clone().addScaledVector(n,radius).applyMatrix4(local);
          P.push(point.x,point.y,point.z);
          n.transformDirection(local);
          N.push(n.x,n.y,n.z);
          const tint=brightness*(.56+.34*Math.min(1,t*3.5));
          C.push(tint,tint*.94,tint*.84);
          if(k) {
            const i0=offset+(k-1)*sides+i, i1=offset+(k-1)*sides+(i+1)%sides;
            I.push(i0,i1,i0+sides,i1,i1+sides,i0+sides);
          }
        }
      }
    }
    let number=0;
    for(const side of [-1,1]) {
      for(let i=0;i<12;i++) {
        const variation=Math.sin(i*5.37+side*2.93);
        const t=(i+.42*variation)/11;
        const x=-.008+side*(.018+.0034*(i%4)), y=.444+.017*t+.0016*variation;
        const end=.122+.042*Math.sin(t*Math.PI)+variation*.013;
        filament(
          V(x,y,.503), V(x+side*.033,y+.007*t,.538+variation*.004),
          V(side*end*.67,y-.013+.053*t,.559+.009*variation),
          V(side*end-.009,y-.068+.107*t+.011*variation,.522+variation*.024),
          .000405+.000071*variation, .90+.11*variation);
        number++;
      }
      for(let i=0;i<4;i++) {
        const x=-.018+side*(.043+.005*i);
        filament(V(x,.533,.45),V(x,.546,.495),V(x+side*.012,.589,.502),
          V(x+side*(.023+.008*i),.626-i*.017,.51+.013*Math.sin(i*3.7)),.000205,.81);
        number++;
      }
    }
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(P,3));
    g.setAttribute('normal',new T.Float32BufferAttribute(N,3));
    g.setAttribute('color',new T.Float32BufferAttribute(C,3));
    g.setIndex(I);
    const o=new T.Mesh(g,new T.MeshStandardMaterial({
      vertexColors:true,roughness:.57,envMapIntensity:.28,side:T.DoubleSide
    }));
    o.name='A29 | tapered vibrissae'; o.receiveShadow=true;
    // Cosmetic fibres cannot obstruct a sightline or certify a press.
    o.userData.nonSolidDecal=true;
    o.raycast=()=>{};
    head.add(o);
    return number;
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
    m.customProgramCacheKey=()=>dark?'ep01-domestic-native-dark-seams-r17':'ep01-domestic-bib-seams';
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
    const chain=[frontFootL,frontHorselinkL,frontLwrL,frontUprL];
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
          .015+.092*smooth(reach/.57)-.092*smooth((reach-.71)/.29),-.014*smooth(reach)));
        for(let i=0;i<14;i++) {
          for(const b of chain) {
            const origin=b.getWorldPosition(V());
            const from=rig.toe.getWorldPosition(V()).sub(origin).normalize();
            const to=goal.clone().sub(origin).normalize();
            if(from.dot(to)>.999999)continue;
            const parent=b.parent.getWorldQuaternion(new T.Quaternion());
            const delta=new T.Quaternion().setFromUnitVectors(from,to);
            b.quaternion.premultiply(parent.clone().invert().multiply(delta).multiply(parent)).normalize();
          }
        }
      }
      rig.group.updateMatrixWorld(true);
    };
  }
  function apply(T, world) {
    const rig=world.hooks.catRig;
    if(rig.group.userData.domesticCoat)return rig.group.userData.domesticCoat;
    let skin;
    rig.group.traverse(o=>{if(o.isSkinnedMesh)skin=o;});
    if(!skin || skin.geometry.attributes.position.count!==83336 || !rig.bones?.head)
      throw Error('A29 domestic coat requires the V37 short-haired skin');
    const dark=new URLSearchParams(globalThis.location?.search||'').get('catCoat')==='dark';
    const original=skin.material;
    skin.material=material(T,original,dark);
    const seams=closeSeams(T,skin,dark);
    const count=whiskers(T,skin,rig.bones.head);
    coldOpen(T,rig);
    return rig.group.userData.domesticCoat={
      mode:dark?'natural dark mackerel, original UV markings':'smoky grey tabby, asymmetric ivory bib and paws', whiskers:count, seamTriangles:seams,
      originalUV:skin.material.map===original.map, originalNormals:skin.material.normalMap===original.normalMap,
      rootScale:rig.scale, coldOpen:true
    };
  }
  root.EP01TabbyDomestic={apply};
})(window);
