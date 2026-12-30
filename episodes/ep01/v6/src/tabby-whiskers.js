/* EP01 · V37 head-bound vibrissae. One strip mesh, lit by the scene. */
(function (root) {
  'use strict';

  // Four staggered rows on the muzzle, then the shorter supraorbital hairs.
  // Bind-space mm before the rig's 0.5 scale. Columns are lateral distance
  // from the face centre, height, left/right surface depths and tip offsets.
  // Depths sampled along -Z on the original V37 triangles (100% head weight).
  const follicles = [
    [12,447,517.47,517.61,  84,-62,  9],
    [17,448,515.88,516.74, 103,-55, 18],
    [22,449,510.93,517.13,  91,-41,-12],
    [13,451,519.01,517.88, 106,-42, 24],
    [19,452,516.49,516.68, 117,-34, 10],
    [24,453,513.62,514.66, 128,-31,-20],
    [12,455,518.00,517.44, 114,-25, 26],
    [18,456,515.56,514.74, 135,-18,  3],
    [25,457,510.98,510.34, 124,-12,-24],
    [15,459,515.08,514.14, 122, -6, 15],
    [21,460,512.39,510.48, 111,  3,  6],
    [26,461,508.67,505.55,  93,  9,-15],
    [31,534,477.11,477.05,  11, 69, 40],
    [36,536,472.35,469.89,  24, 62, 37],
    [41,536,469.15,464.31,  32, 47, 31],
    [46,535,467.26,457.17,  38, 33, 21]
  ];

  // Centre the ribbon on its spatial curve. Use the projected tangent to
  // keep its width independent of twist. Only the filter's support extends
  // beyond the actual diameter; the extra pixels are not opaque geometry.
  const spread = `
    vec2 pixelSize = max(vibrissaViewport.zw,vec2(1.0));
    vec4 deltaClip = projectionMatrix * vec4(vibrissaDir,0.0);
    vec2 travel = (deltaClip.xy*gl_Position.w-gl_Position.xy*deltaClip.w)*pixelSize;
    vec2 across = vec2(-travel.y,travel.x)/max(length(travel),1e-8);
    float radiusPx = abs(vibrissa.w)*length(vibrissaDir)*0.5*pixelSize.y
                    *projectionMatrix[1][1]/max(gl_Position.w,1e-5);
    float edgePx = sign(vibrissa.w)*(radiusPx+0.95);
    gl_Position.xy += across*edgePx*2.0*gl_Position.w/pixelSize;
    vFilament = vec2(edgePx,radiusPx);
  `;

  function material(T, viewport) {
    const m = new T.MeshStandardMaterial({
      vertexColors:true, transparent:true, opacity:.79, depthWrite:false,
      roughness:.84, envMapIntensity:.38, side:T.DoubleSide
    });
    m.name='A29 | warm grey keratin';
    m.forceSinglePass=true;
    m.customProgramCacheKey=()=>'ep01-v37-vibrissae-coverage-v1';
    m.onBeforeCompile=shader=>{
      shader.uniforms.vibrissaViewport={value:viewport};
      shader.vertexShader=`
        uniform vec4 vibrissaViewport;
        attribute vec4 vibrissa;
        varying vec2 vFilament;
      `+shader.vertexShader
        .replace('#include <defaultnormal_vertex>',`#include <defaultnormal_vertex>
          vec3 vibrissaDir=mat3(modelViewMatrix)*vibrissa.xyz;
          vec3 shaft=normalize(vibrissaDir);
          vec3 eyeRay=normalize(-(modelViewMatrix*vec4(position,1.0)).xyz);
          transformedNormal=normalize(eyeRay-.98*shaft*dot(eyeRay,shaft));`)
        .replace('#include <begin_vertex>',`#include <begin_vertex>
          transformed-=cross(normal,vibrissa.xyz)*vibrissa.w;`)
        .replace('#include <project_vertex>','#include <project_vertex>\n'+spread);
      // Integrate a smooth pixel filter between the two real fibre edges.
      // A receding hair loses opacity continuously, including at the tip.
      shader.fragmentShader='varying vec2 vFilament;\n'+shader.fragmentShader
        .replace('#include <alphamap_fragment>',`#include <alphamap_fragment>
          diffuseColor.a *= smoothstep(-.95,.95,vFilament.x+vFilament.y)
                           -smoothstep(-.95,.95,vFilament.x-vFilament.y);`);
    };
    return m;
  }

  function create(T, skin, head) {
    const bone=skin.skeleton.bones.indexOf(head);
    const local=skin.skeleton.boneInverses[bone].clone().multiply(skin.bindMatrix);
    const V=(x,y,z)=>new T.Vector3(x*.001,y*.001,z*.001).applyMatrix4(local);
    const front=new T.Vector3(0,0,1).transformDirection(local);
    const points=[], normals=[], fibres=[], colors=[], indices=[];
    const segments=24;
    for(const side of [-1,1])follicles.forEach(([u,y,zL,zR,run,drop,sweep],i)=>{
      const brow=i>=12;
      const x=(brow?-17:-9)+side*u, z=(side<0?zL:zR)-.32;
      // Keep whisker roots on the active face profile. The old unconditional
      // skull map offset native-face diagnostics away from the cheek surface.
      const facePoint=root.EP01TabbyLife?.facePoint||root.EP01TabbyLife?.skull;
      const [rx,ry,rz]=facePoint?.(x,y,z)??[x,y,z];
      const rooted=(a,b,c)=>V(rx+a-x,ry+b-y,rz+c-z);
      const jitter=Math.sin(i*3.71+side*1.63);
      const dx=side*(run+4*jitter), dy=drop+2.8*jitter, dz=sweep+4*jitter;
      // Lift slightly out of the pad, then curl down under the weight of
      // the shaft. Inner and outer hairs also fan in depth in side views.
      const path=new T.CubicBezierCurve3(
        rooted(x,y,z),
        brow ? rooted(x+.08*dx,y+.31*dy,z+19) : rooted(x+.26*dx,y+1+.012*dy,z+23),
        brow ? rooted(x+.57*dx,y+.82*dy,z+dz+9) : rooted(x+.72*dx,y+12+.36*dy,z+25+.53*dz),
        rooted(x+dx,y+dy,z+dz)
      );
      const width=(brow?.00017:.000245)*(1+.14*jitter);
      for(let k=0;k<=segments;k++){
        const t=k/segments, center=path.getPoint(t), axis=path.getTangent(t);
        const across=front.clone().cross(axis).normalize();
        const normal=axis.clone().cross(across);
        const radius=width*(1-.98*Math.pow(t,1.45));
        const shade=(.18+.34*Math.min(1,t*4))*(1+.14*jitter);
        const n=points.length/3;
        for(const r of [-radius,radius]){
          points.push(...center.clone().addScaledVector(across,r).toArray());
          normals.push(...normal.toArray());
          fibres.push(axis.x,axis.y,axis.z,r);
          colors.push(shade,shade*.94,shade*.85);
        }
        if(k)indices.push(n-2,n,n-1,n-1,n,n+1);
      }
    });
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(points,3));
    g.setAttribute('normal',new T.Float32BufferAttribute(normals,3));
    g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    g.setAttribute('vibrissa',new T.Float32BufferAttribute(fibres,4));
    g.setIndex(indices);
    const viewport=new T.Vector4(), mesh=new T.Mesh(g,material(T,viewport));
    mesh.name='A29 | tapered vibrissae';
    mesh.onBeforeRender=renderer=>renderer.getCurrentViewport(viewport);
    mesh.receiveShadow=true;
    mesh.userData.nonSolidDecal=true;
    mesh.raycast=()=>{};
    head.add(mesh);
    return 2*follicles.length;
  }
  root.EP01TabbyWhiskers={create};
})(window);
