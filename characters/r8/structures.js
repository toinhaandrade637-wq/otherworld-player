// EP03 / A18. Metric sets. Coordinates within each batch are relative to its pivot.
// All geometry and surface maps are built locally. No network or seed-dependent topology.
import * as T from './three.js';
import {waterBase,shelterFrame} from './layout.js';

const {PI, sin, cos, sqrt, abs, floor, min, max, pow} = Math;
const TAU=2*PI, V=(...v)=>new T.Vector3(...v);
const clamp=x=>Math.max(0,Math.min(1,x));
function random(seed) { return ()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296 }

// Cache only the four deterministic pixel sets (3 MiB), never materials,
// texture handles or references to the previous season's scene.
const surfacePixels=[]
function makeSurfacePixels(mode){
  const n=256, r=random(890+mode), hash=Float32Array.from({length:n*n},r);
  function noise(x,y,s){
    let a=x*s,b=y*s,i=floor(a),j=floor(b),u=a-i,v=b-j;
    u=u*u*(3-2*u);v=v*v*(3-2*v);
    const h=(x,y)=>hash[(x&(s-1))+n*(y&(s-1))];
    return ((1-u)*h(i,j)+u*h(i+1,j))*(1-v)+v*((1-u)*h(i,j+1)+u*h(i+1,j+1));
  }
  const base=new Uint8Array(n*n*4), norm=base.slice(), rough=base.slice(), ht=new Float32Array(n*n);
  const pixel=(arr,i,a,b,c)=>{arr[i*4]=255*clamp(a);arr[i*4+1]=255*clamp(b);arr[i*4+2]=255*clamp(c);arr[i*4+3]=255};
  for(let i=0;i<n*n;i++){
    const x=(i%n)/n,y=floor(i/n)/n,p=noise(x,y,4),q=noise(x,y,16),w=noise(x,y,64),g=hash[i];
    const pore=noise(x,y,128),warp=noise(x,y,8);
    let a,red,green,blue,finish,metal=1,occlusion;
    if(mode===0){
      // Irregular, interrupted bedding. Individual pits affect the surface
      // slope more than the pigment, with deep voids collecting mineral dirt.
      const lens=noise(2*x+.15*p,8*y+.38*warp+.07*q,8);
      const chips=clamp((.49*w+.34*pore+.17*g-.694)*4.3);
      const crust=clamp((.38*p+.32*q+.15*lens+.15*w-.599)*5);
      const grain=.30*p+.22*warp+.17*lens+.14*q+.10*w+.07*pore;
      const v=.691+.46*grain-.109*chips;
      red=v-.111*crust;green=v-.04*crust;blue=v-.173*crust;
      finish=.775+.133*grain+.091*crust+.083*chips;
      occlusion=1-.48*chips-.072*(1-lens);
      a=.26*lens+.23*q+.22*w+.12*pore+.064*g-.31*chips+.045*crust;
    }else if(mode===1){
      // Fibre bundles bend with the growth rings. Use integral periods
      // on both axes, so that neither end of a long post has a splice.
      const u=x+.061*p+.011*warp+.0023*q+.0009*g;
      const fibre=noise(u*8,y,16),band=pow(.5+.5*cos(TAU*18*u+2.36*fibre+.8*q),4);
      const checks=clamp((noise(u*8,y,8)-.72)*6)*clamp((.51-.33*q-.27*warp+.19*w)*2);
      const ash=clamp(4*(.46*p+.27*w+.27*q-.61));
      const v=.67+.18*p+.233*fibre+.11*q+.083*w-.157*band-.17*checks;
      red=v+.024*band;green=v-.031*band+.024*ash;blue=v-.08*band+.069*ash;
      finish=.75+.139*w+.077*band+.08*ash;
      occlusion=1-.52*checks-.063*band;
      a=.24*fibre+.17*band-.39*checks+.038*pore+.024*g+.041*ash;
    }else if(mode===2){
      // Patina replaces metal, rather than tinting a still reflective
      // substrate. Shallow casting pores and abrasion run across the oxide.
      const pits=clamp((.59*pore+.41*g-.755)*5);
      const bloom=clamp((.31*p+.33*warp+.16*q+.12*w+.08*g-.572)*6.8);
      const rubbed=clamp((noise(x,y*8,16)-.63)*3.2);
      const v=.81+.11*p+.11*q+.055*w-.119*pits+.043*rubbed;
      red=v*(1-.46*bloom);green=v*(1-.08*bloom);blue=v*(1+.23*bloom);
      finish=.52+.25*bloom+.117*w+.086*pits-.13*rubbed;
      metal=1-.88*bloom;occlusion=1-.35*pits-.089*bloom;
      a=.047*w+.029*pore+.035*warp+.06*bloom-.15*pits-.026*rubbed;
    }else{
      // Three strands with finer, counter-wound yarns inside each strand.
      const turn=TAU*(6*x-3*y)+.17*warp;
      const strand=pow(.5+.5*cos(turn),.43);
      const yarn=sin(5*turn+TAU*11*y+1.6*warp);
      const v=.714+.218*strand+.046*yarn+.099*g+.046*w;
      red=v;green=v;blue=v;finish=.81+.17*w;
      occlusion=.55+.45*strand;
      a=.471*strand+.034*yarn+.055*g+.035*pore;
    }
    ht[i]=a;
    pixel(base,i,red,green,blue);
    pixel(rough,i,occlusion,finish,metal);
  }
  // Sobel filtering suppresses sparkles from isolated half-texel grains.
  // DataTexture has flipY=false, so both tangent components use -dh.
  for(let i=0;i<n*n;i++){
    const h=(x,y)=>ht[((i+x)&255)+n*((floor(i/n)+y)&255)], k=[2.03,1.68,1.32,1.35][mode]*.25;
    const tl=h(-1,-1),tr=h(1,-1),bl=h(-1,1),br=h(1,1);
    const a=k*(tl+bl-tr-br+2*(h(-1,0)-h(1,0)));
    const b=k*(tl+tr-bl-br+2*(h(0,-1)-h(0,1)));
    const c=.5/sqrt(1+a*a+b*b);
    pixel(norm,i,.5+a*c,.5+b*c,.5+c);
  }
  return {n,base,norm,rough};
}
function surface(mode){
  const {n,base,norm,rough}=surfacePixels[mode]??=makeSurfacePixels(mode);
  function map(buf,sRGB=false){
    const t=new T.DataTexture(buf,n,n);
    if(sRGB)t.colorSpace=T.SRGBColorSpace;
    t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4;t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;
    t.needsUpdate=true;return t;
  }
  const roughnessMap=map(rough);
  return {map:map(base,true),normalMap:map(norm),aoMap:roughnessMap,aoMapIntensity:.82,roughnessMap,...(mode===2?{metalnessMap:roughnessMap}:{})};
}
export function structures(scene,ctx){
  const season=ctx.season, rain=season===1, autumn=season===2, snow=season===3;
  let r=random(12); const rand=(a,b)=>a+(b-a)*r();
  const mats=[], make=(name,options)=>{let m=new T.MeshStandardMaterial({name,vertexColors:true,...options});mats.push(m);return m};
  const stone=make('weathered basalt',{...surface(0),roughness:rain?.69:1});
  // The normal and mineral grain use two spatial frequencies. Keep the
  // basalt blocks, abraded edges, and mortar as independent geometry.
  stone.onBeforeCompile=sh=>{
    sh.fragmentShader=sh.fragmentShader.replace('#include <map_fragment>',`
      #include <map_fragment>
      vec2 fineStone=mat2(5.87,3.87,-3.87,5.87)*vMapUv;
      vec3 chips=texture2D(map,fineStone).rgb;
      diffuseColor.rgb*=clamp(vec3(.71)+chips*.53,vec3(.76),vec3(1.19));`)
      .replace('#include <normal_fragment_maps>',`
      #include <normal_fragment_maps>
      vec3 fineN=texture2D(normalMap,fineStone).rgb*2.-1.;
      normal=normalize(normal+tbn*vec3(fineN.xy*.41,0.));`)
  }
  const timber=make('cedar',{...surface(1),roughness:rain?.7:.96});
  const bronze=make('oxidized bronze',{...surface(2),metalness:.72,roughness:rain?.72:.91});
  // Skin oil and friction polish only the hand contact band.
  const grip=bronze.clone();grip.name='worn copper rim';
  grip.normalScale.setScalar(.51);grip.roughness=rain?.51:.63;grip.metalness=.82;
  const plant=make('satin leaves',{side:T.DoubleSide,roughness:rain?.34:.77});
  // A single 96 x 160 vein field follows the actual width of the ivy
  // blade. Midrib, branching veins and edge darkening use its own UVs.
  function ivyMaterial(){
    const w=96,h=160,buf=new Uint8Array(w*h*4),prng=random(3426);
    for(let i=0;i<w*h;i++){
      const u=(i%w+.5)*2/w-1,t=1-(floor(i/w)+.5)/h,r=abs(u);
      const rib=pow(max(0,1-r*28),2);
      const q=8*(t-.21*r+.054*r*r)+.031*sin(23*r+8*t)+(u<0?.27:0);
      const vein=max(0,1-18*abs(q-Math.round(q)))*(1-r);
      const fleck=sin(42*t+12*u)*cos(q*2.82)+sin(23*u+9*t);
      const light=clamp(.806+.158*vein+.221*rib+.045*fleck+.069*prng()-.129*r*r);
      buf.set([249*light,254*light,223*light,255],i*4);
    }
    const map=new T.DataTexture(buf,w,h);
    map.colorSpace=T.SRGBColorSpace;map.generateMipmaps=true;map.minFilter=T.LinearMipmapLinearFilter;
    map.magFilter=T.LinearFilter;map.needsUpdate=true;
    return make('sluice ivy',{map,side:T.DoubleSide,roughness:rain?.4:.69});
  }
  const ivy=ivyMaterial();
  // Thin ivory tissue transmits sky and diffuse light from the sun-facing
  // reverse side. Keep cast and received shadows on the opaque surface.
  const tissue=season===0?make('sunlit ivory tissue',{side:T.DoubleSide,roughness:.713}):plant;
  if(season===0)tissue.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      float reverseLight = 0.0;
      #if NUM_DIR_LIGHTS > 0
        reverseLight = max(0.0,-dot(normal,directionalLights[0].direction));
      #endif
      float thinRim = smoothstep(0.2,1.0,diffuseColor.g);
      vec3 skylight = vec3(0.17,0.185,0.203);
      vec3 transmitted = vec3(0.83,0.75,0.57)*reverseLight;
      outgoingLight += diffuseColor.rgb*(skylight+transmitted)*(0.39+0.66*thinRim);
      #include <opaque_fragment>`);
  };
  const matte=make('wool and snow',{roughness:.96});
  const cord=make('salt-stained laid hemp',{...surface(3),roughness:rain?.71:.994});
  const shine=[0xcffe83,0x77e7fa,0xffbc4f,0xd7edff], gems=shine.map((c,i)=>make('carving '+i,{color:0xfff8ee,emissive:c,emissiveIntensity:0,roughness:.3,metalness:.22}));
  const rock=0x888c7d, dark=0x4e514c, gold=0xc69862, brass=0xa06c48, patina=0x4a776f, log=0x7c5a40, bark=0x5d4b38, rope=rain?0x786950:snow?0xa2957d:0x978365;
  const moss=[0x78813a,0x3d633d,0xa86526,0xe4edf3][season], leaf=[0x849637,0x386149,0xb97224,0xfaf4ed][season];
  const temps=new Map(), color=new T.Color(), v=V(), vn=V(), mat=new T.Matrix4(), nm=new T.Matrix3(), quat=new T.Quaternion(), up=V(0,1,0);
  let active,current,weathering;
  function group(name,x=0,y=0,z=0){
    flush();
    const key=[...name].reduce((sum,c)=>(Math.imul(sum,31)+c.charCodeAt(0))|0,12);
    r=random(key);weathering=random(key+131);
    const obj=new T.Group();obj.name=name;obj.position.set(x,y,z);scene.add(obj);
    active=new Map();current=obj;return obj;
  }
  function cache(id,f){if(!temps.has(id))temps.set(id,f());return temps.get(id)}
  function emit(g,m,c,x=0,y=0,z=0,rot=null,w=1,h=1,d=1,s=1,t=1){
    if(m===matte&&c===rope)m=cord;
    if(!active.has(m))active.set(m,{p:[],n:[],uv:[],co:[],ix:[]});
    const o=active.get(m), off=o.p.length/3, attr=g.attributes, a=attr.position, uv=attr.uv;
    if(!g.attributes.normal)g.computeVertexNormals();
    if(rot?.isQuaternion)quat.copy(rot);
    else if(rot)quat.setFromEuler(new T.Euler(...rot,'YXZ'));
    else quat.identity();
    mat.compose(V(x,y,z),quat,V(w,h,d));nm.getNormalMatrix(mat);
    const du=weathering(),dv=weathering(),vary=.866+.233*weathering();
    color.set(c).multiplyScalar(vary);
    const rockFace=m===stone && g.type==='BoxGeometry',width=min(w,h,d);
    const boxUV=g.type==='BoxGeometry' && (m===stone||m===timber||m===bronze);
    const wood=m===timber,lay=m===cord;
    for(let j=0;j<a.count;j++){
      v.fromBufferAttribute(a,j).applyMatrix4(mat);vn.fromBufferAttribute(attr.normal,j).applyNormalMatrix(nm);
      let f=(attr.tint?.getX(j)??1)*(season===0&&m===tissue?.81:1);
      let U=(uv?.getX(j)??0)*s,W=(uv?.getY(j)??0)*t;
      if(boxUV){
        // Per-face metric mapping avoids stretching grain over the full post height.
        const xx=abs(attr.normal.getX(j)),yy=abs(attr.normal.getY(j)),zz=abs(attr.normal.getZ(j));
        const A=xx>yy&&xx>zz?d:w,B=yy>xx&&yy>zz?d:h;
        U=uv.getX(j)*A;W=uv.getY(j)*B;
        if(wood&&A>B){const tmp=U;U=W;W=tmp}
        U*=wood?1.21:m===bronze?2.45:.87;W*=wood?.52:m===bronze?2.45:.87;
      }else if(lay){
        if(g.type==='CylinderGeometry'){U=uv.getY(j)*h*1.79;W=uv.getX(j)}
        else{U=g.type==='TubeGeometry'?U*3:uv.getX(j)*Math.max(1,Math.round(s*6));W=uv.getY(j)}
      }else if(m===grip){
        const a=TAU*uv.getX(j),side=uv.getY(j);
        U=uv.getX(j)*7;W=side;
        // Contact smooths the outer crown, with oxide remaining where
        // the spokes meet the inner surface. No view-dependent paint.
        const inner=clamp(-cos(TAU*side)),contact=.5+.5*cos(8*a);
        f*=1-inner*(.11+.31*contact**3);
      }else if(m===bronze&&g.type==='CylinderGeometry'){
        // End grain belongs to timber. Machine metal end caps in local
        // coordinates instead of collapsing a whole face to the short
        // axis UV of the shaft.
        if(abs(attr.normal.getY(j))>.98){
          U=a.getX(j)*w*2.65;W=a.getZ(j)*d*2.65
        }else{U*=2.3;W*=2.3;}
      }else if(m===bronze&&g.type==='LatheGeometry'&&abs(attr.normal.getY(j))>.76){
        U=a.getX(j)*5.52;W=a.getZ(j)*5.52;
      }else if(wood&&g.type==='TubeGeometry'){
        const tmp=U;U=W;W=tmp;
      }else if(wood&&g.type==='TorusGeometry'){
        const tmp=U;U=W;W=tmp*2;
      }
      if(rockFace){
        const wear=sin(12.3*v.x+3.4*v.z+v.y)*cos(17.9*v.z-v.x+5.12*v.y);
        const exposed=clamp((abs(vn.x)+abs(vn.y)+abs(vn.z)-1)*2.4);
        const chip=min(.032,width*.062)*wear;
        // The stone blocks share the same local coordinates at UV seams.
        v.addScaledVector(vn,chip*(.21+.79*exposed));
        // The lower course collects damp silt. Do not bake in a light
        // direction or darken every exposed, chipped arris.
        const dirt=clamp(.42-a.getY(j))**3;
        f*=1-(.073+.051*wear)*dirt;
      }
      if(wood&&current.name==='F05 • sluice leaf'){
        f*=1-.24*clamp((-v.y-.85)*.72);
      }
      o.p.push(v.x,v.y,v.z);o.n.push(vn.x,vn.y,vn.z);
      o.co.push(color.r*f,color.g*f,color.b*f);
      if(m===ivy)o.uv.push(U,W);else o.uv.push(du+U,dv+W);
    }
    if(g.index){const a=g.index.array;for(let i=0;i<a.length;i++)o.ix.push(a[i]+off)}
    else for(let i=0;i<a.count;i++)o.ix.push(i+off);
  }
  function box(m,c,x,y,z,w,h,d,rot=null){
    // Mortar joints read even at high incidence via a narrow bevel on the stonework.
    const bevel=m===stone&&min(w,h,d)>.225;
    const g=cache('box'+bevel,()=>{
      const k=bevel?3:1,b=new T.BoxGeometry(1,1,1,k,k,k);
      if(bevel){
        const a=b.attributes.position,n=b.attributes.normal;
        for(let j=0;j<a.count;j++){
          let l=V().fromBufferAttribute(a,j);
          const core=l.clone().clampScalar(-.466,.466);
          for(let i of ['x','y','z'])if(abs(l[i])<.4)core[i]=Math.sign(l[i])*.466;
          const nor=V().fromBufferAttribute(n,j);
          for(let i of ['x','y','z'])if(abs(l[i])===.5)nor[i]=2*Math.sign(l[i]);
          nor.normalize();l.copy(core).addScaledVector(nor,.034);
          a.setXYZ(j,l.x,l.y,l.z);n.setXYZ(j,nor.x,nor.y,nor.z);
        }
      }
      return b;
    });
    emit(g,m,c,x,y,z,rot,w,h,d,max(w,d)*.75,h*.75);
  }
  function cyl(m,c,x,y,z,a,b,h,n=12,rot=null){
    const k=a/b;
    const g=cache('c'+k+':'+n,()=>new T.CylinderGeometry(k,1,1,n));
    emit(g,m,c,x,y,z,rot,b,h,b,TAU*b*.62,.67*h);
  }
  function ball(m,c,x,y,z,w,h,d,rot=null){
    emit(cache('sphere',()=>new T.SphereGeometry(1,10,6)),m,c,x,y,z,rot,w,h,d,w*2,h*2);
  }
  function rod(m,c,a,b,rad,end=rad,n=7){
    const delta=V(...b).sub(V(...a)),len=delta.length();if(len<1e-4)return;
    const mid=delta.clone().multiplyScalar(.5).add(V(...a));
    cyl(m,c,mid.x,mid.y,mid.z,end,rad,len,n,new T.Quaternion().setFromUnitVectors(up,delta.normalize()));
  }
  function ring(m,c,x,y,z,R,e,rot=null,n=32){
    emit(cache('r'+R+':'+e+':'+n,()=>new T.TorusGeometry(R,e,6,n)),m,c,x,y,z,rot,1,1,1,R*2,max(.14,e*4));
  }
  function tube(m,c,points,start,end=start,steps=12,sides=6){
    const curve=new T.CatmullRomCurve3(points.map(p=>V(...p)));
    const g=new T.TubeGeometry(curve,steps,1,sides,false),a=g.attributes.position;
    for(let j=0;j<=steps;j++){
      const u=j/steps, ctr=curve.getPointAt(u), rad=start+(end-start)*u;
      for(let i=0;i<=sides;i++){
        const k=j*(sides+1)+i;
        v.fromBufferAttribute(a,k).sub(ctr).multiplyScalar(rad).add(ctr);a.setXYZ(k,v.x,v.y,v.z);
      }
    }
    emit(g,m,c,0,0,0,null,1,1,1,curve.getLength()*.6,start*4);
  }
  const flat=[PI/2,0,0], rz=[0,0,PI/2];
  // Convert each station's staging lists at the next group boundary. The
  // transient arrays no longer coexist for every prop in the valley.
  function flush(){
    if(!active)return;
    for(const [material,a] of active){
      const geom=new T.BufferGeometry();
      for(const [attr,buf,n] of [['position',a.p,3],['normal',a.n,3],['color',a.co,3],['uv',a.uv,2]])geom.setAttribute(attr,new T.Float32BufferAttribute(buf,n));
      geom.setIndex(a.ix);geom.computeBoundingSphere();
      const mesh=new T.Mesh(geom,material);mesh.castShadow=mesh.receiveShadow=true;current.add(mesh);
    }
    active=null;
  }
  function finish(){
    flush();
    for(const [,g] of temps)g.dispose();
    temps.clear();
  }
  // Camp ring, lean-to, drying frame, stools and cold hearth, all offset from the north exit.
  group('F02 • camp',-88,4,101);
  // Each flag is a shallow annular sector with a broken arris and dark lower edge.
  const mason=random(1189);
  function flag(a,index){
    const positions=[],tint=[],uv=[],ix=[],n=12,baseY=.08+.012*mason();
    const push=(x,y,z,shade)=>{positions.push(x,y,z);tint.push(shade);uv.push(x*.98,z*.98)};
    push(0,baseY+.006,0,1);
    const points=[[-.43,-.92],[.15,-.97],[.91,-.94],[.99,-.54],[1,.38],[.81,.93],[.32,1],[-.6,.96],[-.93,.79],[-1,.16],[-.98,-.61],[-.81,-.93]];
    for(let j=0;j<n;j++){
      const [u,v]=points[j],z=v*(.31+.084*mason()),x=u*(.478+.027*mason())*(5+z)/5;
      const y=baseY+.018*(mason()-.5),edge=.82+.142*mason();
      push(x*edge,y,z*edge,.84+.25*mason());
      push(x,y-.022-mason()*.027,z,.78+.22*mason());
      push(x*.98,-.076,z*.98,.34);
      const h=1+j*3,k=1+((j+1)%n)*3;
      ix.push(0,k,h,h,k,k+1,h,k+1,h+1,h+1,k+1,k+2,h+1,k+2,h+2);
    }
    const b=new T.BufferGeometry();
    for(const [name,vs,size] of [['position',positions,3],['uv',uv,2],['tint',tint,1]])b.setAttribute(name,new T.Float32BufferAttribute(vs,size));
    b.setIndex(ix);b.computeVertexNormals();
    const x=5*sin(a),z=5*cos(a);
    emit(b,stone,[0x939182,0x86867b,0x787f73,0x959485][index%4],x,0,z,[0,a,0]);
    if(snow)ball(matte,moss,x,.086,z,.51,.049,.324,[0,a,0]);
    if(index%5===0){
      ring(bronze,brass,x,baseY+.012,z,.194,.013,flat,24);
      ring(bronze,patina,x,baseY+.012,z,.108,.012,flat,16);
      for(let j=0;j<4;j++){
        const u=a+j*PI/2;
        box(bronze,brass,x+.231*sin(u),baseY+.012,z+.231*cos(u),.025,.013,.112,[0,u,0]);
      }
    }
    if(index%3!==1){
      const dx=.433*cos(a),dz=-.433*sin(a);
      ball(matte,snow?moss:autumn?0x735d38:0x485430,x+dx,.046,z+dz,.071,.038,.079+.157*mason(),[0,a,0]);
    }
  }
  for(let i=0;i<30;i++)flag(i*TAU/30,i);
  // Irregular ash pit and charred split billets. Leave the six-person north lane clear.
  const soot=0x382a23,iron=0x433d35;
  const pitX=3.45,pitZ=-6.29;
  current.userData.hearth=V(pitX,.28,pitZ);
  ball(stone,soot,pitX,.008,pitZ,.82,.05,.72);
  for(let i=0;i<16;i++){
    const a=i*TAU/16;
    ball(stone,i%3?dark:rock,pitX+.75*cos(a),.084,pitZ+.68*sin(a),rand(.138,.242),rand(.116,.19),.169,[.23,-a,.13]);
  }
  for(let i=0;i<7;i++){
    const a=i*2.4;
    rod(timber,i%3?soot:0x211d1a,[pitX+.53*cos(a),.089,pitZ+.49*sin(a)],[pitX-.18*cos(a),.224,pitZ-.18*sin(a)],.075,.046,8);
  }
  for(let i=0;i<3;i++){
    const a=i*TAU/3;
    rod(timber,bark,[pitX+.94*cos(a),-.03,pitZ+.94*sin(a)],[pitX-.13*cos(a),1.49,pitZ-.13*sin(a)],.041,.031);
  }
  for(let j=0;j<3;j++)ring(matte,rope,pitX,1.285+j*.028,pitZ,.079,.018,flat,12);
  rod(bronze,iron,[pitX,1.31,pitZ],[pitX,.88,pitZ],.016);
  ring(bronze,iron,pitX,.654,pitZ,.23,.017);
  ball(bronze,iron,pitX,.534,pitZ,.257,.188,.257);
  cyl(bronze,iron,pitX,.66,pitZ,.245,.23,.102,18);
  ring(bronze,brass,pitX,.714,pitZ,.245,.017,flat,18);
  for(const [x,z] of [[5.1,-4.8],[4.2,-8.07],[1.76,-6.19],[2.68,-4.98],[2.63,-7.64],[5.48,-6.86]]){
    const h=rand(.39,.48);
    cyl(timber,bark,x,h/2-.03,z,.231,.286,h+.06,15);
    cyl(timber,0xb39068,x,h,z,.209,.221,.024,15);
    for(let j=0;j<4;j++)ring(timber,log,x,h+.011,z,.051+.042*j,.006,flat,16);
    if(snow)ball(matte,moss,x,h,z,.228,.051,.217);
  }
  // Wet draped wool, transverse creases and a weighted, curved selvage.
  for(const x of [-9.57,-5.79]){
    rod(timber,bark,[x,-.25,-1.4],[x+.16,2.15,-1.4],.06,.042);
    rod(timber,log,[x-.29,-.2,-.68],[x+.11,1.92,-1.46],.042,.034);
    for(let j=0;j<3;j++)ring(matte,rope,x+.128,1.8+j*.034,-1.41,.083,.018,flat,10);
  }
  tube(timber,log,[[-9.81,1.84,-1.4],[-7.84,1.797,-1.405],[-5.41,1.91,-1.4]],.046,.035);
  for(let [x,width,h,colour] of [[-7.24,.85,1.31,0x542b24],[-8.76,.57,.61,0x59504a]]){
    const drape=new T.PlaneGeometry(1,1,20,12),p=drape.attributes.position,fade=[];
    for(let j=0;j<=12;j++)for(let i=0;i<=20;i++){
      const v=j/12,u=i/20-.5,pleat=sin(24*u+.53*sin(4*v))+cos(u*41+v*.63)*.36;
      p.setXYZ(j*21+i,x+width*u*(.77+.23*v)+.029*sin(4*v),1.857-v*h+.056*v*cos(13*u)-.03*u,-1.36+.044*pleat*sqrt(v)+.046*sin(6*v));
      fade.push((.78+.18*pleat)*(j===12?.48:1));
    }
    drape.setAttribute('tint',new T.Float32BufferAttribute(fade,1));drape.computeVertexNormals();
    emit(drape,plant,colour);
    for(let s of [-1,1])box(timber,log,x+width*.31*s,1.841,-1.35,.033,.142,.035,[.11,0,s*.087]);
  }
  // Lean-to faces the ring. Door-free opening, 2.28 m clear under the front beam.
  const hut=group('F02 • cedar shelter',shelterFrame.x,shelterFrame.y,shelterFrame.z);hut.rotation.y=shelterFrame.heading;
  for(const x of [-2.87,.26,2.87])for(const z of [-1.59,1.59]){
    const h=z<0?3.37:2.54;
    cyl(stone,dark,x,.09,z,.24,.286,.45,8);
    rod(timber,bark,[x,.17,z],[x+.022,h,z],.139,.106,11);
    for(const d of [-1,1])if(abs(x+d)<3)rod(timber,log,[x,h-.89,z],[x+d*.76,h-.1,z],.084,.068);
    for(let j=0;j<4;j++)ring(matte,rope,x,h-.25-j*.031,z,.122,.017,flat,10);
  }
  for(const s of [-1,1])box(timber,log,0,2.879-.414*s,1.59*s,6.47,.163,.191);
  for(let i=0;i<26;i++)box(timber,i%3?bark:log,-2.75+i*.221,1.674,-1.595,.218,3.31,.105,[0,rand(-.046,.046),0]);
  const deckTop=.094+.11/2;
  for(let i=0;i<16;i++)box(timber,log,0,.094,-1.54+i*.212,5.93,.11,.206);
  for(const s of [-1,1]){
    for(let i=0;i<11;i++)box(timber,i%3?bark:log,s*2.92,.272+i*.183,-.85, .109,.17,1.55);
    for(let i=0;i<7;i++)rod(timber,bark,[s*2.87,.22+i*.398,-1.54],[s*2.87,.22+i*.398,-1.17],.082);
  }
  // Riven boards overlap down slope. Ridge and drip edges vary independently.
  const pitch=.255;
  hut.userData.eaves=[];
  for(let i=0;i<8;i++)rod(timber,log,[-3.11+i*.89,3.39,-2.06],[-3.11+i*.89,2.257,2.32],.093,.086);
  for(let j=0;j<4;j++)for(let i=0;i<25;i++){
    const x=-3.31+.275*i+.028*(j%2),z=-1.655+1.13*j+rand(-.068,.067),y=2.991-.261*z;
    const length=rand(1.36,1.51),rot=[pitch-.049,rand(-.014,.014),rand(-.028,.028)];
    box(timber,[0x715039,0x62432b,0x866045,0x74533a][floor(mason()*4)],x,y,z,.282,.076,length,rot);
    if(j===3){
      box(bronze,iron,x,y-.048,z+.39,.031,.06,.04);
      // Drips originate from this particular board's low edge.
      for(const dx of [-.103,.012,.095]){
        const point=V(dx,-.032,length*.5).applyEuler(new T.Euler(...rot,'YXZ')).add(V(x,y,z));
        hut.userData.eaves.push(point);
      }
    }
    if(snow)box(matte,moss,x,y+.069,z,.289,.093,length,rot);
    else if((i*39+j*83)%17<4)ball(matte,autumn?0x875838:0x51592b,x,y+.048,z,.105,.04,.331,rot);
  }
  // Shelf, table and workbench at human reach, with lathed crockery and copper lips.
  function vessel(x,y,z,k){
    const profile=[[.051,.006],[.056,0],[.074,0],[.076,.007],[.094,.013],[.107,.022],
      [.117,.045],[.125,.103],[.124,.148],[.119,.172],[.11,.19],[.094,.209],[.074,.222],
      [.065,.234],[.064,.244],[.068,.263],[.08,.267],[.082,.274],[.079,.281],[.075,.283],
      [.059,.283],[.055,.278],[.052,.229],[.093,.179],[.103,.12],[.084,.051],[0,.029]];
    const variant=abs(Math.round(x*8.7))%4,tall=[.77,1.04,.93,1.16][variant];
    const g=cache('jar'+variant,()=>new T.LatheGeometry(profile.map(([a,b])=>{
      const shoulder=sin(PI*min(1,b/.233));
      return new T.Vector2(a*(1+[.15,-.17,.04,-.12][variant]*shoulder),b*tall);
    }),28));
    emit(g,stone,[0x88452a,0xa7774c,0x684435,0x755646][variant],x,y,z,null,k,k,k);
    if(variant!==1)ring(bronze,brass,x,y+.26*k*tall,z,.076*k,.009*k,flat,16);
  }
  const shelfTop=1.589+.074/2;
  box(timber,bark,.04,1.589,-1.231,5.32,.074,.46);
  for(let x of [-2.37,-.43,1.48,2.37]){
    rod(timber,log,[x,1.19,-1.51],[x,1.56,-1.04],.054);
    vessel(x,shelfTop,-1.24,.91);
  }
  // The tabletop, cutting board, vessel feet, bench legs and coils share
  // exact support planes, including the extrema of the sampled torus.
  const top=.91+.093/2,underside=.91-.093/2,boardTop=top+.055;
  for(let i=0;i<4;i++)box(timber,log,.45,.91,-.964+i*.231,3.27,.093,.222);
  for(const x of [-.92,1.84])for(const z of [-.9,-.24])
    box(timber,bark,x,(deckTop+underside)/2,z,.105,underside-deckTop,.105);
  for(let i=0;i<4;i++)vessel(-.82+i*.375,top,-.57+.14*sin(i*4),.73+.16*i);
  box(timber,bark,1.36,top+.055/2,-.51,.798,.055,.393);
  const coil=cache('workbench-coil',()=>new T.TorusGeometry(.169,.021,12,36));
  for(let j=0;j<3;j++)emit(coil,cord,rope,1.34,boardTop+.021+.042*j,-.51,flat,1,1,1,.338,.14);
  for(let j=0;j<2;j++){
    const x=-1.69-j*.62,z=.61;
    cyl(timber,0x785237,x,deckTop+.358,z,.25,.288,.716,24);
    for(let y of [.24,.77]){
      const outer=.288-.038*(y-deckTop)/.716;
      ring(bronze,dark,x,y,z,outer+.011,.012,flat,32);
    }
    cyl(timber,bark,x,deckTop+.716+.012,z,.234,.234,.024,24);
  }
  // Both assemblies sit on the level camp apron. Resolve the ground in
  // the shelter frame; the local +Z axis points diagonally into the glade.
  {
    const c=cos(shelterFrame.heading),s=sin(shelterFrame.heading);
    const floorAt=(x,z)=>ctx.height(hut.position.x+c*x+s*z,hut.position.z-s*x+c*z)-hut.position.y;
    // Saw each stile flat at the foot, then plumb-cut the last 52 mm to
    // bear against the front beam. Its rear face stops at the beam face,
    // below the rafters. Rung tenons end inside the two stiles.
    const feet=2.514,depth=.086,stop=1.59+.191/2,head=2.446,seat=head-.052;
    const railZ=y=>feet+(stop+depth/2-feet)*min(1,y/seat);
    const ladder=cache('roof ladder stiles',()=>{
      const g=new T.BoxGeometry(1,1,1,1,2,1),p=g.attributes.position,uv=g.attributes.uv;
      for(let i=0;i<p.count;i++){
        const t=p.getY(i)===0?seat/head:p.getY(i)+.5;
        p.setXYZ(i,p.getX(i),t,(railZ(t*head)-feet)/depth+p.getZ(i));
        if(abs(g.attributes.normal.getY(i))<.5)uv.setY(i,t);
      }
      g.computeVertexNormals();return g;
    });
    for(const x of [2.097,2.615]){
      const y=floorAt(x,feet);
      emit(ladder,timber,bark,x,y,feet,null,.078,head-y,depth);
    }
    for(let i=0;i<8;i++){
      const y=.273+i*.282,z=railZ(y);
      rod(timber,log,[2.097,y,z],[2.615,y,z],.03,.03,12);
    }

    // Two sleepers lift the firewood clear of the damp floor. Four end
    // stops prevent rolling. A 24-sided profile has vertices at 0, 60
    // and 120 degrees so both contacts in every upper course are real.
    const centre=-2.16,R=.087,base=.029,ledge=6*R;
    for(const z of [1.998,2.581]){
      const y=floorAt(centre,z);
      box(timber,bark,centre,(base+y)*.5,z,1.148,base-y,.104);
      for(const side of [-1,1])box(timber,log,centre+side*(ledge+.024),base+.068,z,.048,.136,.103);
    }
    for(let j=0;j<3;j++)for(let i=0;i<6-j;i++){
      const x=centre+R*(2*i-5+j),y=base+R*(1+sqrt(3)*j);
      const rear=1.91+.023*sin(4.63*i+1.7*j),face=2.69+.028*cos(2.75*i+4.29*j);
      cyl(timber,bark,x,y,(rear+face)/2,R,R,face-rear,24,flat);
      cyl(timber,0xac875d,x,y,face+.004,.079,.079,.008,16,flat);
    }
  }
  // Flower valley. Petal profile with a cupped rim, ribs and a translucent-coloured tip.
  function blade(type,n=type?18:5,h=type?14:6){
    const a=new T.PlaneGeometry(1,1,n,h),p=a.attributes.position,tint=[];
    for(let j=0;j<=h;j++)for(let i=0;i<=n;i++){
      const u=i*2/n-1,t=j/h,w=pow(max(.00001,sin(PI*pow(t,type?1.65:.95))),type?.38:.77);
      const curl=w*(.16*u*u+.024*cos(u*9+t)+.084*t*u+.019*cos(u*18+t*3)),rim=t*t*t;
      p.setXYZ(j*(n+1)+i,u*w*(type?.438:.18)+(type?.068*rim:0),type?(.249*t+.55*t*t+curl-.12*rim*rim+.015*rim*sin(12*u)):(sin(3*t)*.39+.055*abs(u)),t);
      // Grooves follow the fan shape of the petal. Less light penetrates the throat.
      const vein=pow(.5+.5*cos(23*u+.82*sin(t*6+u*3)),8);
      tint.push(type?(.245+.755*sqrt(t))*(.95+.047*cos(u*6.2)-.16*vein-.14*pow(1-abs(u),20)):(.44+.56*sqrt(t))*(i===n/2?.83:1)*(.98+.045*cos(i*PI)));
    }
    a.setAttribute('tint',new T.Float32BufferAttribute(tint,1));a.computeVertexNormals();return a;
  }
  const petal=blade(true),bladeLeaf=blade(false),roots=group('F04 • flood breach',-87,4,26);
  function braid(zAxis){
    for(let j=0;j<11;j++){
      const h=rand(.14,2.12),p=rand(-.3,.3),points=[];
      for(let i=0;i<=8;i++){
        const f=(i-4)*.64,y=h*sin(i*PI/8)+.37*sin(j+i*1.95),d=p+.17*sin(j*3+i*1.51);
        points.push(zAxis?[d,y,f]:[f,y,d]);
      }
      tube(timber,0x63562e,points,rand(.075,.185),rand(.05,.14),18);
      for(let i=0;i<4;i++){
        const [x,y,z]=points[1+floor(7*r())];
        emit(bladeLeaf,plant,leaf,x,y,z,[rand(-1.3,.42),rand(0,TAU),0],.77,.64,.7);
      }
    }
  }
  braid(true);
  group('F02 • shed leaves',-88,4,101);
  const scatter=random(151),fallenLeaf=blade(false,2,4);
  for(let i=0;i<(autumn?390:169);i++){
    let a=scatter()*TAU,rad=3.6+4.7*scatter(),x=rad*cos(a),z=rad*sin(a),k=rand(.066,.284);
    emit(fallenLeaf,plant,i%3?0x866338:leaf,x,rad>4.62&&rad<5.34?(snow?.129:.088):.004,z,[.02,a+i,.06],k,k*.28,k);
  }
  group('F04 • ivory magnolias',-92,4,24);
  const flowers=random(812);
  for(let j=0;j<48;j++){
    // Place a pair on either side of the opening. The eastern fork is
    // kept open at z=2. The northern track between the stems stays clear.
    const hero=[[-3.03,3.48,2.68],[3.32,5.04,2.03],[-2.87,4.94,1.04],[2.52,4.84,.91],[-3.22,4.43,.6],[2.38,5.48,1.63]][j-42];
    const s=j%2?1:-1,z=hero?hero[1]:flowers()*19-11,site=hero?hero[0]:s*(2.1+flowers()*4.5)+max(0,-z)*.26;
    // Keep the alternate west fork clear at knee, shoulder and eye height.
    // Still sample each original site so every other seed and bloom stays fixed.
    const x=({10:-5.61,14:-3.56,16:-6.38,18:-7.43,24:-3.03,32:-7.53,36:-3.58,40:-2.70})[j]??site;
    if(s>0&&abs(z-2-.4*(x-5))<1.95)continue;
    const y=ctx.height(x-92,z+24)-4-.06;
    const f=hero?hero[2]:.36+pow(flowers(),2)*3.42,g=f*(snow?.64:1);
    const lean=.16+.121*sin(j*13.61),cx=x-s*g*lean,cz=z+.327*sin(j);
    const bud=hero?(rain||j===44||j===47):j%6===1||j%7===0||rain&&j%3!==0;
    const tip=hero?(j%2?.43:-.46):.41*sin(j*7.74)+.24*cos(j*15.39);
    tube(plant,autumn||snow?0x614022:0x698433,[[x,y,z],[x+.1*s,y+g*.42,z+.12],[cx,y+g,cz]],.046+.012*g,.032,9,6);
    const b=(hero&&j<44?1.32:1)*(.196+.259*g)*(.947+.147*sin(j*5.3));
    for(let i=0;i<5;i++)emit(bladeLeaf,plant,snow?0x68523e:leaf,x,y+.04+g*i*.072,z,[-.35+i*.04,i*2.39+j,.12],b,b,b*1.32);
    ball(plant,autumn||snow?0x5c3f29:bud?0x586932:0xc39851,cx,y+g,cz,.165*b,.157*b,.165*b);
    if(bud){
      const size=.302*b;
      ball(plant,rain?0x3b6046:autumn||snow?0x765334:0x8c9a45,cx,y+g+size*.71,cz,size*.61,size*1.29,size*.61,[tip,0,tip*.51]);
      for(let k=0;k<4;k++)emit(petal,plant,rain?0x678674:autumn||snow?0x725a35:0xd5cb95,cx,y+g,cz,[-.91,k*PI/2,.12],.23*b,.47*b,.48*b);
    }else for(let i=0;i<9;i++){
      const u=b*(i<5?1:.77)*rand(.91,1.151);
      const tilt=season===0?rand(-.17,.54)+tip*cos(i*2.4+.15*j)-(i<5?0:.48)+.19*sin(j*4.1):rain?rand(-.78,-.48):rand(1.31,1.95);
      emit(petal,tissue,[i%2?0xfbf6df:0xf1e6c8,0xd0ddcf,0x97613c,0x675a49][season],cx,y+g,cz,[tilt,i*2.4+.15*j,.11],u,u,u);
      if(season===0)rod(plant,0xd7ae52,[cx,y+g,cz],[cx+.112*b*sin(i*2.4),y+g+.28*b,cz+.112*b*cos(i*2.4)],.017*b,.035*b,5);
    }
    if(snow)ball(matte,moss,cx,y+g+.072,cz,b*.44,.129,b*.42);
    if(j%3===0||hero){
      const p=[[x+.33,y,z]];for(let i=0;i<=18;i++){
        const a=i*.44,radius=.18*(1-i/20);p.push([x+.45-radius*cos(a),y+.98+radius*sin(a),z]);
      }
      tube(plant,autumn?0x8f592b:0x648034,p,.032,.008,22,5);
    }
  }

  // Repeated motifs. Four carvings on the clock, only three touch stones.
  function glyph(m,id,x,y,z,k){
    const line=(a,b)=>rod(m,0xffe4ac,[x+k*a[0],y+k*a[1],z],[x+k*b[0],y+k*b[1],z],.058*k);
    const path=p=>{for(let i=1;i<p.length;i++)line(p[i-1],p[i])};
    if(id===0){
      path([[0,-.81],[0,.2],[.21,.52],[.73,.73],[.58,.26],[0,.06]]);
      path([[0,-.2],[-.44,.02],[-.66,.44],[-.19,.34],[0,-.2]]);
    }else if(id===1)path([[0,.82],[-.48,.08],[-.51,-.31],[-.34,-.58],[0,-.72],[.34,-.58],[.51,-.31],[.48,.08],[0,.82]]);
    else if(id===2){
      path([[-.62,-.77],[.24,.43]]);path([[-.43,-.52],[-.46,.12],[-.16,.53],[.61,.81],[.48,.01],[.17,-.44],[-.43,-.52]]);
      path([[-.25,.31],[-.1,-.08],[.22,-.04]]);
    }else for(let i=0;i<6;i++){
      let a=TAU*i/6;line([0,0],[.83*cos(a),.83*sin(a)]);
      for(let s of [-1,1])line([.48*cos(a),.48*sin(a)],[.71*cos(a+.31*s),.71*sin(a+.31*s)]);
    }
  }
  const altars=[];
  function altar(id,x,y,z){
    const g=group(['F05 • bud','F07 • rain','F09 • leaf'][id],x,y,z);altars.push(g);
    for(let i=0;i<3;i++){
      const radius=2.58-i*.36;
      cyl(stone,i===1?dark:rock,0,.117*i+.018,0,radius,radius+.03,.127,36);
      ring(bronze,brass,0,.117*i+.09,0,radius-.086,.019,flat,48);
      for(let j=0;j<24;j++){
        let a=j*TAU/24;
        box(matte,dark,(radius-.19)*sin(a),.117*i+.086,(radius-.19)*cos(a),.022,.01,.36,[0,a,0]);
      }
      if(snow)ring(matte,moss,0,.117*i+.078,0,radius-.155,.057,flat,42);
    }
    cyl(stone,dark,0,.76,0,.296,.364,.93,8);
    for(let [Y,R,H] of [[.35,.51,.115],[.48,.43,.16],[.65,.32,.053],[.96,.45,.085],[1.32,.443,.084]]){
      cyl(bronze,Y===.48?patina:brass,0,Y,0,R,R*1.06,H,12);ring(bronze,gold,0,Y+H/2,0,R,.018,flat,16);
    }
    for(let i=0;i<8;i++){
      let a=TAU*i/8;cyl(bronze,gold,.292*sin(a),.81,.292*cos(a),.023,.033,.43,6);
    }
    cyl(stone,0x486053,0,1.22,0,.35,.35,.364,12);
    cyl(bronze,brass,0,1.19,.343,.202,.202,.087,24,flat);
    cyl(stone,dark,0,1.19,.398,.173,.173,.027,24,flat);
    glyph(gems[id],id,0,1.19,.428,.155);
    ring(gems[id],0xffe6ba,0,1.19,.429,.18,.013);
    ring(gems[id],0xffedc3,0,.328,0,1.34,.021,flat,40);
    cyl(bronze,patina,0,1.43,0,.055,.416,.132,12);ball(bronze,gold,0,1.508,0,.072,.09,.072);
  }
  altar(0,-55,8,-35);altar(1,44,1,56);altar(2,57,5,-30);
  const covered=group('F05 • spring roots',-55,8,-34.22);braid(false);
  const litter=group('F09 • windfall',57,5,-30);
  for(let i=0;i<114;i++){
    const a=r()*TAU,b=r()**2*2.12;
    emit(fallenLeaf,plant,i%2?0x996127:0xcb8224,b*sin(a),b<.45?rand(.94,1.47):.295,b*cos(a),[rand(-.24,.17),a,rand(-.8,.8)],.58,.38,.39);
  }

  // F05. Foundation toes below the riverbed. Dry controls on the west bank.
  group('F05 • retaining wall',-43,8,-36);
  // 7.82 m clear lift leaf. Fully raised top at 7.28 m clears the lintel soffit.
  const algae=snow?0xd6dfe0:autumn?0x675a2f:rain?0x365337:0x596327;
  function ivyBlade(close,shape){
    return cache('ivy'+close+':'+shape,()=>{
      const n=close?8:4,m=close?16:7,g=new T.PlaneGeometry(1,1,n,m);
      const p=g.attributes.position,shade=[],sway=.041*sin(7*shape+1);
      for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){
        const u=i*2/n-1,t=j/m,f=sin(PI*t);
        const width=.002+pow(max(0,f),.72)*(.382-.153*t+.034*cos(14*t+shape));
        const lobe=1+.06*sin(t*27+shape)+.025*sin(t*39+u);
        const spine=f*(.131+.025*sin(shape))-.106*t*t+.014*sin(PI*2*t);
        const fold=width*(.158*u*u+.042*abs(u)+.043*sin(8*t+shape)*u);
        const curl=sway*t*u*f+.008*sin(t*26+u*5+shape)*u*u*f;
        p.setXYZ(j*(n+1)+i,sway*t*t+u*width*lobe,spine+fold+curl,t+.034*u*u*f);
        shade.push(.85+.163*f+.108*t-.072*u*u);
      }
      g.setAttribute('tint',new T.Float32BufferAttribute(shade,1));g.computeVertexNormals();
      return g;
    });
  }
  function creeper(x,y,z,h,dx=0){
    const seed=x*7.19+y*2.3,run=t=>[x+.082*sin(9*t+seed)+t*dx,y-h*t,z+.052*cos(10*t+seed)];
    const close=current.name.startsWith('F05')&&x< -5&&x> -11.3&&y-h<4;
    const line=Array.from({length:7},(_,i)=>run(i/6));
    const stem=new T.CatmullRomCurve3(line.map(p=>V(...p))),chance=random(floor(7919*seed));
    const steps=close?18:9;
    tube(plant,0x4c5225,line,.013,.004,steps,close?6:4);
    const count=close?Math.round(min(17,7+h*4.6)):9;
    for(let i=0;i<count;i++){
      // Root each leaf on a real stem segment, even at its fine tip.
      const slot=i*steps/count,j=floor(slot);
      const p=stem.getPointAt(j/steps).lerp(stem.getPointAt((j+1)/steps),slot-j);
      const k=(.135+.098*chance())*(1-i/count*.51),d=i%2?1:-1;
      const shade=snow?0x95a189:autumn?0x867137:rain?0x54794b:[0x739045,0x66823b,0x5f7840][i%3];
      const angle=[.48+.53*chance(),d*(.78+.63*chance()),d*(.49+.46*chance())];
      emit(ivyBlade(close,i%5),ivy,shade,p.x,p.y,p.z,angle,k*(.88+.29*chance()),k,k);
    }
  }
  for(const s of [-1,1]){
    box(stone,dark,s*7.41,3,0,6.81,14.61,2.53);
    for(let j=0;j<18;j++){
      const count=j%2?5:4;
      let start=4;
      for(let i=1;i<=count;i++){
        const end=i===count?10.85:4+6.85*i/count+rand(-.216,.216);
        const y=.81*j-3.64;
        const tint=j<5?0x505947:j===5?0x606c51:[0x727567,0x858476,0x787969][(i+j)%3];
        box(stone,tint,s*(start+end)*.5,y,-.06,end-start-.009,.802,rand(2.93,3.12),[0,rand(-.013,.013),0]);
        start=end;
      }
    }
    for(const x of [4.99,9.79]){
      // Sloping stiles, drip mouldings and stepped, broken caps.
      box(stone,0x515446,x*s,4.2,-.12,1.58,15.72,3.64);
      for(let j=0;j<14;j++){
        const k=1-j/14;
        box(stone,j<3?dark:0x7d806e,x*s,.884*j+.17,1.53+.135*k,1.02+k*.48,.875,.73+.33*k);
      }
      for(let y of [-.14,5.43,9.52,11.8]){
        box(stone,dark,x*s,y,-.09,1.99,.34,4.54);
        box(stone,rock,x*s,y+.239,-.09,1.83,.145,4.44);
        if(snow)box(matte,moss,x*s,y+.345,-.09,1.87,.094,4.44);
      }
      for(let j=0;j<3;j++)box(stone,j===2?rock:dark,s*x,12.29+.337*j,0,1.48-.18*j,.32,3.16-.42*j);
      box(stone,0x515446,s*x,13.23,0,1.54,.24,2.88);
      for(let j=0;j<8;j++){
        const u=x*s+.71*sin(8*j),y=[5.71,9.82,12.07][j%3];
        ball(matte,algae,u,y,2.11,.208,.093,.16);
        creeper(u,y,2.168,.68+1.74*abs(sin(j*2.4+x)),s*.28);
      }
    }
    // Channel guides remain clear of both the travelling leaf and waterwheel.
    for(let y of [-.64,2.1,4.78,7.18]){
      box(bronze,brass,4.101*s,y,.06,.172,.34,3.07);
      for(let j=0;j<4;j++)cyl(bronze,gold,s*(4.03+j*.258),y,1.58,.057,.067,.042,6,flat);
    }
    for(const z of [-.263,.625])box(bronze,0x674333,s*3.936,2.36,z,.167,10.8,.195);
    // Lift leads run over paired sheaves, from the gate shoulder to the return weight.
    cyl(bronze,iron,s*3.59,8.16,.33,.376,.376,.33,16,flat);
    ring(bronze,brass,s*3.59,8.16,.529,.314,.037,null,20);
    // Each axle seats in the recessed headwall. A loop ends at the
    // moving eye and the other side returns to its own counterweight.
    cyl(bronze,iron,s*3.59,8.16,-.044,.115,.115,1.35,14,flat);
    cyl(bronze,brass,s*3.59,8.16,.586,.166,.166,.098,12,flat);
    const crown=[];
    for(let j=0;j<=16;j++){
      const a=PI*j/16;
      crown.push([s*(3.59-.369*cos(a)),8.16+.369*sin(a),.312]);
    }
    tube(bronze,iron,crown,.032,.032,16,6);
    // Cut voussoirs follow a low segmental arch around a real opening.
    for(let j=0;j<7;j++){
      const k=(j+.5)/7,angle=.5*k;
      const x=8.26*sin(angle),y=1.42+8.26*cos(angle);
      box(stone,j%2?0x747566:0x636653,s*x,y,.08,.604,1.85,3.12,[0,0,-s*angle]);
    }
    for(let j=0;j<3;j++)box(stone,rock,s*(.68+1.31*j),10.23,-.06,1.298,.51,2.99);
  }
  // A rear breast wall hides the lift pocket above the upstream race. Leave
  // 0.30 m between the pocket's face and the travelling gate on the dry side.
  for(let j=0;j<4;j++)for(let i=0;i<5;i++){
    const x=(i-2)*1.62;
    box(stone,j?0x646959:0x4d564c,x,6.31+j*.818,-1.01,1.616,.814,1.17);
  }
  box(stone,0x515446,0,10.14,-.36,8.32,.84,2.11);
  box(stone,dark,0,9.89,1.687,.758,2.09,.46);
  box(stone,0x515446,0,10.63,0,22.46,.334,3.55);
  box(stone,rock,0,10.92,0,22.87,.24,3.81);
  if(snow)box(matte,moss,0,11.084,0,22.85,.14,3.83);
  for(let j=0;j<43;j++){
    const x=10.87*sin(j*2.19);
    if(abs(abs(x)-4.99)<1||abs(abs(x)-9.79)<1)continue;
    const h=.38+3.24*abs(cos(j*4.93));
    ball(matte,algae,x,11.016,1.79,.247,.13,.24);
    creeper(x,11.01,1.91,h,.45*sin(j));
  }
  // The two returns follow the valley contour. The west face is set back
  // behind both the spring touch stone and the playable bypass. The stepped
  // eastern return meets the upstream bluff and drops toward the spillway.
  group('F05 • stepped wing walls',-43,8,-36);
  for(const side of [-1,1]){
    const east=side>0,turn=east?-.49:.57;
    for(let k=0;k<7;k++){
      const h=13-k+(k===1?1:0),xx=side*(11.64+k*1.47),zz=(east?.22:-1.67)+side*.84*k;
      for(let j=-5;j<h;j++){
        const shift=(j%2)*.27;
        const c=j<1?0x565744:(j+k)%3===1?0x717363:0x838373;
        box(stone,c,xx+shift,.78*j+.07,zz+shift*.54,1.702,.77,2.39,[.004*sin(j*23),turn,.004*cos(k*19)]);
      }
      const crown=.78*h-.13;
      box(stone,rock,xx,crown,zz,1.722,.4,2.68,[0,turn,0]);
      if(snow)box(matte,moss,xx,crown+.244,zz,1.731,.09,2.7,[0,turn,0]);
      const X=xx-.678,Z=zz+1.204;
      for(let j=0;j<4;j++){
        const u=rand(-.6,.6);
        ball(matte,algae,X+u,crown+.14,Z+.54*u,.24,.125,.24,[0,turn,0]);
        creeper(X+u,crown+.17,Z+.54*u,rand(.9,3.7),rand(-.41,.41));
      }
      if(k%3===1){
        for(let j=-2;j<h;j++){
          const taper=(h-j)*.045;
          box(stone,dark,X-.19-.42*taper,.78*j,Z+.46+taper,1.4+.3*taper,.763,1.34+taper,[0,turn,0]);
        }
        box(stone,rock,X-.19,crown-.15,Z+.46,1.66,.27,1.67,[0,turn,0]);
      }
    }
  }
  // Square chain guides, inner axle caps, links and uneven leached
  // mortar leave several independent size references on the tall façade.
  for(const side of [-1,1]){
    for(const y of [2.56,6.15,9.27]){
      box(bronze,0x694832,side*5,y,2.29,1.35,.22,.149);
      for(let j=-2;j<3;j++)cyl(bronze,brass,5*side+.273*j,y,2.37,.039,.041,.043,6,flat);
    }
    for(let j=0;j<45;j++){
      const z=2.469+.024*sin(j*.31),y=1.84+j*.194;
      const geo=cache('lift-link',()=>new T.TorusGeometry(1,.19,5,10));
      emit(geo,bronze,j%6===1?0x9d6639:0x76553b,side*4.9,y,z,[0,j%2?1.11:.17,0],.069,.121,.079);
    }
    for(let j=0;j<16;j++){
      const xx=side*(5.94+rand(.1,3.05)),yy=.81*(2+floor(13*r()))-3.275;
      if(yy<.1)continue;
      ball(matte,algae,xx,yy,1.463,rand(.076,.39),rand(.031,.093),.139);
      if(j%3===0)creeper(xx,yy,1.543,.47+rand(.2,1.32));
    }
  }
  const leads=group('F05 • lifting lines',-43,16.16,-36);
  for(const s of [-1,1])rod(bronze,iron,[s*3.221,0,.312],[s*3.221,-1,.312],.032);
  const returns=group('F05 • return lines',-43,16.16,-36);
  for(const s of [-1,1])rod(bronze,iron,[s*3.959,0,.312],[s*3.959,-1,.312],.032);
  const weights=group('F05 • counterweights',-43,14.78,-36);
  for(const s of [-1,1]){
    // Narrow return runners slide in the slot between the gate and jamb.
    box(bronze,iron,s*3.959,-.61,.312,.061,1.22,.254);
    for(let j=0;j<7;j++)box(bronze,patina,s*3.959,-.154-.151*j,.312,.067,.122,.279);
  }
  const gate=group('F05 • sluice leaf',-43,8,-36);
  box(timber,bark,0,.42,-.053,7.82,6.41,.094);
  for(let i=0;i<18;i++)box(timber,i%3?log:bark,(i-8.5)*.434,.42,.06,.426,6.42,.29);
  for(let y of [-1.84,.11,2.73,3.51]){
    box(timber,bark,0,y,.263,7.79,.361,.195);
    for(let d of [-1,1]){
      box(bronze,brass,2.41*d,y,.39,2.82,.24,.07);
      for(let j=0;j<5;j++)cyl(bronze,gold,d*(1.19+j*.59),y,.451,.052,.061,.076,6,flat);
    }
  }
  for(let x of [-.22,.22])box(bronze,brass,x,.42,.384,.19,6.47,.12);
  for(let d of [-1,1]){
    box(bronze,0x64472f,d*3.754,.42,.373,.179,6.45,.146);
    for(let j=0;j<14;j++)for(const x of [.219,3.754])cyl(bronze,brass,x*d,-2.46+j*.45,.475,.041,.054,.09,6,flat);
    box(bronze,iron,d*3.24,3.54,.301,.292,.481,.143);
    ring(bronze,brass,d*3.24,3.792,.311,.148,.041,null,14);
  }
  // Sediment and bruising are anchored to the leaf, not the moving waterline.
  for(let i=0;i<17;i++){
    const x=(i-8)*.434;
    box(timber,0x463d2a,x,-2.42,.224,.034,.71,.023);
  }
  group('F05 • bypass and handwheel mount',-51,8,-34);
  box(stone,dark,0,.08,-.52,1.44,.31,1.13);
  for(let x of [-.28,.28]){
    // Flanged bearing feet, through-bolts and an inset web connect the
    // handwheel housing to the stone slab. Keep its original footprint.
    box(bronze,patina,x,.271,-.43,.393,.092,.43);
    box(bronze,patina,x,.765,-.43,.166,.915,.163);
    for(const d of [-1,1]){
      box(bronze,patina,x,.769,-.43+d*.089,.222,.927,.039);
      for(const sign of [-1,1])cyl(bronze,brass,x+.145*sign,.337,-.43+.15*d,.025,.027,.047,6);
    }
    rod(bronze,brass,[x,.23,-.99],[x,1.03,-.43],.065);
  }
  cyl(bronze,dark,0,1.05,-.97,.095,.095,2.16,12,flat);
  // The duct passes under the rotating grip, beside the left race wall,
  // and discharges downstream of the paddles rather than through them.
  tube(bronze,patina,[[.39,.16,-1.92],[.39,.16,-.12],[.39,.177,.38],[.39,.347,.79],
    [.39,.44,1.762],[.469,.46,2.21],[.715,.47,2.414],[1.05,.47,2.414]],.103,.129,32,10);
  for(const z of [.67,1.68,2.188]){
    const x=z>2?.46:.39,y=z>2?.458:z<1?.292:.44;
    box(bronze,iron,x,.5*y-.044,z,.146,y-.064,.141);
    ring(bronze,brass,x,y,z,.133,.024,null,16);
  }
  for(const x of [.85,1.05])ring(bronze,brass,x,.47,2.414,.143,.027,[0,PI/2,0],16);
  // Cast-iron lugs straddle a fixed, horizontal lever pin.
  for(const x of [-.815,-.665])box(bronze,patina,x,.105,.01,.059,.253,.177);
  rod(bronze,brass,[-.881,.19,.01],[-.599,.19,.01],.041,.041,12);
  // Captive slide keeps a fixed toe pitch throughout its 78 mm stroke.
  cyl(bronze,iron,-.74,.028,.51,.055,.072,.102,12);
  // Flanged axle and locknuts on the fixed housing, away from the hand contact surface.
  for(let z of [-.465,-.278]){
    cyl(bronze,patina,0,1.05,z,.272,.281,.093,20,flat);
    ring(bronze,brass,0,1.05,z+.056,.249,.017,null,20);
    for(let j=0;j<6;j++){
      const a=j*TAU/6;cyl(bronze,brass,.213*cos(a),1.05+.213*sin(a),z+.064,.033,.034,.036,6,flat);
    }
  }
  const lever=group('F05 • relief lever',-51.74,8.19,-33.99);
  cyl(bronze,patina,0,0,0,.065,.065,.089,14,rz);
  rod(bronze,brass,[0,0,.01],[0,0,.5],.035,.028,10);
  rod(bronze,iron,[-.087,0,.5],[.087,0,.5],.024,.024,12);
  const pedal=group('F05 • pressure pedal',-51,8,-34);
  box(bronze,brass,-.74,.205,.51,.28,.041,.24,[.14,0,0]);
  for(let i=0;i<5;i++)box(bronze,gold,-.74,.231+.00634*(2-i),.42+.045*i,.24,.014,.021,[.14,0,0]);
  for(const x of [-.796,-.684])box(bronze,patina,x,.177,.509,.033,.061,.071);
  cyl(bronze,brass,-.74,.109,.51,.033,.033,.125,12);
  const wheel=group('F05 • copper handwheel',-51,9.05,-34);
  // One continuous grip profile instead of two intersecting rims.
  // Machined hexagons. A narrow chamfer takes the rim light, while the
  // washer seats against the hub. z is measured from the wheel centre.
  function nut(x,y,z,r,depth){
    const cut=Math.min(.006,r*.113);
    const shell=cache('nut'+r,()=>{
      const g=new T.LatheGeometry([
       [r*.958,0],[r,cut],[r,depth-cut],[r-cut,depth],[0,depth]
      ].map(([a,b])=>new T.Vector2(a,b)),6).toNonIndexed()
      // A lathe emits a duplicate pole for each segment. Exclude
      // zero-area faces before both the contact solver and normal build.
      const p=g.attributes.position,tri=new T.Triangle(),valid=[];
      for(let i=0;i<p.count;i+=3){
        tri.a.fromBufferAttribute(p,i)
        tri.b.fromBufferAttribute(p,i+1)
        tri.c.fromBufferAttribute(p,i+2)
        if(tri.getArea()>1e-12)valid.push(i,i+1,i+2)
      }
      g.setIndex(valid);g.computeVertexNormals();return g
    });
    emit(shell,bronze,0xd0a26d,x,y,z,flat,1,1,1,r*13,r*8)
    ring(bronze,brass,x,y,z+.003,r*1.02,cut*.79,null,24)
  }
  const rim=cache('handwheel',()=>new T.TorusGeometry(.642,.059,12,72));
  emit(rim,grip,0xad754c);
  for(let i=0;i<8;i++){
    const a=TAU*i/8;
    rod(bronze,brass,[.135*cos(a),.135*sin(a),0],[.611*cos(a),.611*sin(a),0],.043,.029,10);
    nut(.534*sin(a),.534*cos(a),.026,.033,.028);
  }
  cyl(bronze,patina,0,0,0,.143,.177,.23,12,flat);nut(0,0,.115,.079,.054);
  // Turned wooden crank with ferrules seated on the pin.
  const crank=cache('crank',()=>new T.LatheGeometry([[.029,-.135],[.037,-.07],[.034,-.032],[.042,.017],[.046,.102],[.042,.127],[.027,.135],[.013,.135]].map(([x,y])=>new T.Vector2(x,y)),14));
  emit(crank,timber,log,.64,0,.124,flat,1,1,1,.44,.22);
  cyl(bronze,brass,.64,0,.258,.017,.018,.012,8,flat);
  ring(bronze,gold,0,0,.117,.113,.012,null,24);
  for(let j=0;j<8;j++){
    let a=j*TAU/8;const x=cos(a),y=sin(a);
    rod(bronze,patina,[x*.481,y*.481,0],[x*.526,y*.526,0],.044,.046,9);
    rod(bronze,gold,[x*.201,y*.201,0],[x*.216,y*.216,0],.048,.047,9);
  }
  for(let z of [.068,.241])ring(bronze,gold,.64,0,z,z<.1?.038:.044,.007,null,16);
  // A 3.226 m wheel in the tailrace. Its paddles skim the spring flow
  // and engage deeper in summer. Both bearings sit outside the sweep.
  const rotor=[-48.8,8.64,-32.75];
  group('F05 • overshot axle',...rotor);
  for(const z of [-.84,.84]){
    for(const d of [-1,1]){
      cyl(stone,dark,d*.98,-2.35,z,.246,.32,1.094,10);
      rod(timber,bark,[d*.98,-1.95,z],[d*.068,.026,z],.132,.114,10);
      cyl(bronze,iron,d*.98,-1.821,z,.199,.206,.096,12);
    }
    box(timber,log,0,-.235,z,.862,.183,.312);
    cyl(bronze,patina,0,0,z,.234,.234,.261,16,flat);
    for(const d of [-1,1])ring(bronze,brass,0,0,z+.131*d,.179,.027,null,16);
  }
  cyl(bronze,patina,0,0,0,.142,.142,2.127,16,flat);
  const mill=group('F05 • waterwheel',...rotor);
  mill.scale.set(.84,.84,.86);
  for(let z of [-.41,.41]){
    ring(timber,log,0,0,z,1.62,.105,null,24);
    for(let j=0;j<10;j++){
      let a=j*TAU/10;
      rod(timber,log,[0,0,z],[1.63*sin(a),1.63*cos(a),z],.071);
    }
    ring(bronze,brass,0,0,z,.29,.068,null,16);
    const s=Math.sign(z);
    cyl(timber,log,0,0,z,.341,.374,.143,12,flat);
    cyl(bronze,patina,0,0,z+s*.083,.221,.212,.086,16,flat);
    ring(bronze,brass,0,0,z+s*.093,1.623,.028,null,30);
    for(let i=0;i<20;i++){
      const a=i*TAU/20;
      box(bronze,i%3?0x604938:patina,1.626*sin(a),1.626*cos(a),z+s*.102,.113,.273,.033,[0,0,-a]);
      cyl(bronze,gold,1.626*sin(a),1.626*cos(a),z+s*.134,.029,.034,.044,6,flat);
    }
  }
  for(let j=0;j<20;j++){
    let a=j*TAU/20;
    box(timber,j%3?log:0x936639,1.65*sin(a),1.65*cos(a),0,.071,.54,.94,[0,0,-a]);
  }

  // The remains of the old bridge take a blow below the sluice. Footings
  // extend well below the bed, leaving no traversable crossing in this reach.
  const pierX=-46.16,pierZ=-31.74;
  group('F05 • broken pier',pierX,7,pierZ);
  for(const s of [-1,1]){
    const x=(s+1)*2.74;
    cyl(stone,dark,x,-1.22,0,.52,.78,2.69,9);
    cyl(timber,bark,x,.64,0,.268,.301,2.097,11);
    for(let j=0;j<3;j++)ring(bronze,iron,x,.81+j*.26,0,.291,.033,flat,14);
    for(let j=0;j<6;j++){
      const a=j*TAU/6;
      rod(timber,j%2?log:bark,[x+.184*sin(a),1.52,.184*cos(a)],[x+.193*sin(a),1.71+.19*sin(a*3.8),.194*cos(a)],.076,.014);
    }
    rod(timber,log,[x,.39,0],[x+.86*s,1.49,.017],.106,.124);
    box(timber,bark,x+.34*s,1.53,0,1.47,.24,.355);
  }
  // Driftwood pivots around its broken end when the upstream side catches.
  const debris=group('F05 • driftwood',pierX,7.61,pierZ);
  rod(timber,0x513726,[0,0,0],[2.61,0,0],.187,.134,13);
  rod(timber,0x926536,[-.013,0,0],[0,0,0],.171,.169,13);
  for(let i=0;i<4;i++){
    const a=i*1.85;
    tube(timber,bark,[[.32+i*.39,.081,.06],[.52+i*.38,.29,.23*sin(a)],[.83+i*.43,.36+.21*sin(a),.48*sin(a)]],.061,.018,6,5);
  }
  const spume=group('F05 • pier splash',pierX,7.553,pierZ-.31);
  for(let i=0;i<28;i++){
    const a=i*2.4,h=.21+r()*.47;
    tube(matte,i%3?0xb7ccd2:0xe2ece8,[[0,0,0],[.22*cos(a),h,.24*sin(a)],[.52*cos(a),.61*h,.48*sin(a)]],.034,.004,5,4);
  }

  // The summer team assembles the raft on low, removable trestles. These same
  // stripped door leaves are only on shore before the gangway is lashed.
  const jig=group('F07 • salvage benches',0,2.45,0);
  function shutter(x,z,cross){
    const point=(u,v)=>cross?[x+v,z+u]:[x+u,z+v];
    function board(m,c,u,y,v,w,h,d){
      const [a,b]=point(u,v);
      box(m,c,a,y,b,cross?d:w,h,cross?w:d);
    }
    for(let d of [-1,1]){
      board(timber,bark,0,.377,d*.69,.648,.105,.106);
      for(let s of [-1,1])board(timber,bark,s*.223,.156,d*.69,.092,.4,.091);
      board(bronze,0x65452c,0,.504,d*.74,.593,.014,.073);
      for(let s of [-1,1])board(bronze,brass,s*.241,.519,d*.74,.039,.025,.031);
    }
    for(let j=0;j<4;j++)board(timber,j%2?0x865735:0xa1764c,(j-1.5)*.158,.465,0,.154,.07,2.04);
    board(timber,bark,.262,.51,-.212,.047,.032,.271);
    const [a,b]=point(.217,-.211);
    ring(bronze,brass,a,.534,b,.068,.013,flat,12);
  }
  shutter(11.67,51.881,false);shutter(13.84,51.908,false);shutter(9.399,51.503,true);
  box(timber,0xb4804b,11.67,.548,51.08,.167,.097,.37,[.025,.14,0]);
  for(let j=0;j<5;j++)ring(matte,rope,11.68,.523+.039*j,52.554,.211-.017*j,.022,flat,20);
  for(const x of [9.23,9.98,10.73]){
    cyl(timber,0x755138,x,.321,52.641,.316,.316,1.24,16,flat);
    for(const dz of [-.47,.47])ring(bronze,dark,x,.321,52.641+dz,.321,.024,null,16);
    for(const dz of [-.627,.627])cyl(timber,bark,x,.321,52.641+dz,.296,.298,.025,16,flat);
  }
  // F07. Nine hinged door rafts with twin drums. They beach beside the east bank after drawdown.
  // Five rigid barrel-supported modules in the middle. Each shore has two
  // independent 2 m leaves pivoting around the brass pins on the water side.
  const raft=group('F07 • pontoon',23,2.45,51);
  const hinges=[];
  for(const side of [-1,1]){
    const inner=group('F07 • inner shoe '+side,5*side);
    const outer=group('F07 • outer shoe '+side,2*side);
    raft.add(inner);inner.add(outer);hinges.push({side,inner,outer});
  }
  // Sample a bank profile across each panel's swept width. Each angle is
  // solved from the current level, not a previous frame, so reverse playback
  // can never leave a ramp on the wrong shore.
  let shorePhase;
  function beach(drop){
    if(shorePhase===drop)return;
    shorePhase=drop;
    if(!drop){
      for(const {inner,outer} of hinges)inner.rotation.z=outer.rotation.z=0;
      return;
    }
    const a=-raft.rotation.y,ca=cos(a),sa=sin(a);
    for(const {side,inner,outer} of hinges){
      let reach=5,level=raft.position.y,before=0;
      for(const part of [inner,outer]){
        let angle=before;
        for(let iteration=0;iteration<6;iteration++){
          let fit=0;
          for(let j=1;j<=10;j++){
            const p=j*.2,x=side*(reach+p*cos(angle));
            for(const z of [-1.045,0,1.045]){
              const floorY=ctx.height(raft.position.x+ca*x-sa*z,raft.position.z+sa*x+ca*z);
              const gap=floorY-level+.091*clamp(22*drop);
              if(gap>0)fit=max(fit,Math.asin(clamp(gap/p)));
            }
          }
          if(abs(fit-angle)<.0004)break;
          angle=.43*angle+.57*fit;
        }
        part.rotation.z=(angle-before)*side;
        reach+=2*cos(angle);level+=2*sin(angle);before=angle;
      }
    }
  }
  // Build each module in its own hinge frame, keeping the nine door widths
  // and the 18 m high-water tread invariant.
  for(let i=0;i<9;i++){
    const hinge=hinges[i<2?0:1],wing=i<2||i>6;
    if(wing)(i===0||i===8?hinge.outer:hinge.inner).add(group('F07 • panel '+i));
    else if(i===2)raft.add(group('F07 • barrel stringers'));
    const x=wing?hinge.side:2*i-8;
    for(let z of [-.69,.69]){
      if(i>=2&&i<=6){
      cyl(timber,0x855135,x,-.41,z,.325,.325,1.52,12,rz);
      for(let d of [-.54,.54])ring(bronze,dark,x+d,-.41,z,.326,.029,[0,PI/2,0],12);
      }
      box(timber,log,x,-.101,z,1.98,.109,.143);
    }
    for(let j=0;j<7;j++){
      box(timber,j%3?0x89573b:0xa57a4f,x+(j-3)*.278,-.033,0,.269,.066,2.05+rand(-.035,.031));
    }
    if(snow)for(let z of [-.86,.8])ball(matte,moss,x,.034,z,.875,.047,.168);
    for(let z of [-.925,.925]){
      for(let q of [-.59,.59])cyl(bronze,0x765034,x+q,.019,z,.031,.036,.039,6);
      if(i<8){
        cyl(bronze,0x725239,x+1,.004,z,.044,.044,.182,8,flat);
        for(let k of [-1,1])box(bronze,0x765034,x+1+.091*k,.018,z,.141,.042,.144);
      }
      box(bronze,dark,x,-.006,z,1.94,.035,.093);
      box(timber,0xbc864d,x+.92,.038,z,.128,.115,.21,[.211,.174,.04]);
      // End each hemp run on its own hinged panel, with room for posts to
      // tilt toward one another on the steepest part of the eastern bank.
      const terminal=i<=1||i>=6;
      const start=x-([1,2,7,8].includes(i)?.706:.88);
      const end=x+(i===8?.878:terminal?.706:1.12);
      function stanchion(u){
        rod(timber,bark,[u,-.18,z],[u,.62,z],.05);
        for(let j=0;j<3;j++)ring(matte,rope,u,.46+j*.034,z,.067,.018,flat,8);
      }
      stanchion(start);if(terminal)stanchion(end);
      tube(matte,rope,[[start,.5,z],[(start+end)/2,.337,z],[end,.5,z]],.023,.023,8,5);
      if(i>=2&&i<=6)for(let d of [-.469,.47]){
        const s=Math.sign(z);
        tube(matte,rope,[[x+d,.037,z],[x+d,.021,s*1.025],[x+d,-.34,s*1.044],[x+d,-.727,s*.773],
          [x+d,-.683,s*.477],[x+d,-.114,s*.347],[x+d,.038,s*.364],[x+d,.033,z]],.021,.023,12,5);
      }
    }
  }

  // F08. Pivot on south scar. Flattened crown gives a 2.30 m tread at y=3.
  const trunk=group('F08 • windthrow',50,1.85,22.16);
  const shaft=new T.CylinderGeometry(1,1,1,62,57),p=shaft.attributes.position;
  const tintShaft=[];
  for(let i=0;i<p.count;i++){
    const u=p.getY(i)+.5,a=p.getX(i),b=p.getZ(i),az=Math.atan2(a,b);
    const wave=az+.023*sin(31*u+az*2)+.007*cos(53*u);
    const furrow=.5+.5*cos(wave*21+sin(wave*3)+.31*cos(44*u));
    const k=1.69-u*.14+.043*sin(19*a+u*5)+.019*cos(b*55)+.046*furrow-.022;
    const x=a*k+.028*sin(9*u);
    // Keep the main tread at y=3. The weathered outer lips drop around the trunk.
    const edge=clamp((abs(x)-.84)/.36);
    // Recess the broken crown below the movable landing boards; leave the
    // lashing shoulder intact. The plank bottoms still clear after the drop.
    const socket=clamp((u*25.9-21.74)/.39);
    const top=1.15-.115*clamp(1.155-u*25.9)-.19*socket-.068*edge*edge+.009*(furrow-.4);
    const isTop=b*k>=top;
    const cut=isTop?1.04+.28*pow(clamp(1-abs(x)*1.08),2)+.1*sin(17*x+u*4):.67+.45*furrow;
    const underRope=clamp(1.5-2*min(abs(u*25.9-2.15),abs(u*25.9-21.15)));
    tintShaft.push(cut*(1-.26*underRope)*(.95+.069*sin(37*u+17*a)));
    p.setXYZ(i,x,min(top,b*k),-25.9*u);
  }
  shaft.setAttribute('tint',new T.Float32BufferAttribute(tintShaft,1));
  shaft.computeVertexNormals();emit(shaft,timber,0x705840,0,0,0,null,1,1,1,7,8.6);
  // Short longitudinal splits with a pale weathered shoulder, away from the wedge.
  const splitRng=random(438);
  for(let i=0;i<75;i++){
    const x=(splitRng()-.5)*1.72,z=-3.08-splitRng()*17.14;
    const reach=.14+splitRng()**2*2.95;
    const knots=[];
    for(let k=0;k<5;k++){
      const t=k*.25;
      knots.push([x+.033*sin(6*t+i)+.011*sin(14*t),1.157+.002*sin(t*5),z-reach*t]);
    }
    tube(matte,i%7?0x362c22:0xb19467,knots,i%7?.009:.015,.001,5,3);
  }
  for(let j=0;j<14;j++){
    const a=rand(2.56,6.92);
    const f=rand(2.5,6.1),len=rand(1.1,4),z=rand(-25,-19);
    tube(timber,bark,[[1.18*cos(a),1.18*sin(a),z],[f*.6*cos(a),f*.6*sin(a)-.34,z-len*.5],[f*cos(a),f*sin(a),z-len]],.22,.023);
  }
  for(let i=0;i<24;i++){
    const a=rand(2.55,6.88);
    const x=1.56*cos(a),y=1.56*sin(a);
    tube(timber,i%3?log:bark,[[x*1.04,y*1.04,0],[x*1.05,y*1.05,-5],[x+.06,y-.09,-11],[x-.07,y+.04,-18],[x,y,-25.5]],.068,.034,20,5);
  }
  const deck=group('F08 • broken landing boards',50,3,22.16);
  for(let j=0;j<7;j++){
    const z=-22.31-j*.315;
    if(j>=3)box(timber,log,0,.027,z,2.07,.078,.303,[0,.009*sin(j),0]);
    else box(timber,log,.673,.027,z,.724,.078,.303);
    for(let s of [-1,1])if(s>0||j>=3)cyl(bronze,iron,.902*s,.066,z,.024,.028,.012,6);
  }
  // Firm east rail carries the north knot. The split west panels settle
  // onto a lower bearer. Their fall does not pull the knot out of Lin's hand.
  for(const x of [-.918,.881]){
    box(timber,bark,x,-.087,-23.44,.137,.144,1.81);
    box(timber,bark,x,x<0?-.201:-.086,-22.611,.14,.144,.974);
  }
  box(timber,bark,.202,-.201,-22.61,.146,.144,.994);
  if(snow){
    // Wind-packed snow adheres to the broken edge in continuous drifts. Keep both
    // lashing bands exposed and the centre line visibly scuffed through to wood.
    for(const sign of [-1,1]){
      const drift=new T.PlaneGeometry(1,1,7,128),dp=drift.attributes.position,lum=[];
      for(let i=0;i<=128;i++)for(let j=0;j<=7;j++){
        const z=-.48-i*.187,t=j/7;
        const from=.73+.102*sin(.9*z+sign)+.074*sin(z*2.7-.39*sign)+.03*sin(z*13);
        const to=1.25+.051*sin(z*2.3)+.031*sin(z*17);
        const pinch=clamp(3*(min(abs(z+2.15),abs(z+21.15))-.64));
        const billow=.104+.044*sin(z*2.2+sign)+.025*sin(z*5.3)+.01*sin(z*14.1);
        const y=pinch*billow*pow(max(.001,sin(PI*t)),.64)-.015-.285*pow(t,7);
        dp.setXYZ(i*8+j,sign*(from+(to-from)*t),y,z);
        lum.push(.80+.18*pinch+.112*sin(z+sign*t)-.3*pow(t,5));
      }
      if(sign>0){
        const idx=drift.index.array;
        for(let j=0;j<idx.length;j+=3){const a=idx[j];idx[j]=idx[j+1];idx[j+1]=a}
      }
      drift.setAttribute('tint',new T.Float32BufferAttribute(lum,1));
      drift.computeVertexNormals();emit(drift,matte,0xe3ebf1);
      for(let j=0;j<56;j++){
        const z=-3.24-r()*16.86;
        ball(matte,0xc7d2d9,sign*rand(.57,.89),.013,z,rand(.025,.126),rand(.014,.039),rand(.039,.241));
      }
      for(let j=0;j<13;j++){
        const z=-3.28-r()*16.3;
        cyl(matte,0xabbfc6,sign*1.26,-.286,z,.044,.003,rand(.13,.55),5);
      }
    }
  }else{
    for(let j=0;j<114;j++){
      const z=-3.28-r()*16.3,side=j%2?-1:1,k=rand(.087,.306);
      emit(fallenLeaf,plant,j%3?0x916032:0xc58639,side*rand(.48,1.01),.018,z,[.016,rand(0,TAU),.14],k,k*.26,k);
    }
  }
  const loose=group('F08 • settling boards',50,3,22.16);
  for(let j=0;j<3;j++){
    const z=-22.31-j*.315;
    box(timber,log,-.366,.027,z,1.337,.078,.303);
    cyl(bronze,iron,-.902,.066,z,.024,.028,.012,6);
    if(snow)ball(matte,moss,-.847,.063,z,.189,.034,.128);
  }
  const split=group('F08 • winter fissure',50,3,22.16);
  if(snow){
    tube(matte,0x251b17,[[1.12,.022,-1.69],[.67,.016,-1.88],[.37,.01,-1.82],[-.2,.013,-2.3]],.062,.006);
  }
  function wrap(z,j){
    const e=z+j*.142,R=z<-10?1.56:1.68,g=new T.TorusGeometry(R,.074,6,34);
    const a=g.attributes.position,shade=[];
    for(let i=0;i<a.count;i++){
      const x=a.getX(i),y=a.getY(i),nz=g.attributes.normal.getZ(i);
      if(y>1.15)a.setY(i,1.17+.059*g.attributes.normal.getY(i));
      // At the contact point keep the first two wraps still under the fingers.
      if(j>1)a.setZ(i,a.getZ(i)+.017*sin(2.7*x+.31*j)+.018*cos(2*y-.81*j));
      shade.push(1-.25*abs(nz)-.06*(j%3)+.054*sin(6*x+y*4));
    }
    g.setAttribute('tint',new T.Float32BufferAttribute(shade,1));
    g.computeVertexNormals();emit(g,matte,rope,0,0,e,null,1,1,1,R*2,1);
  }
  function mooring(d,anchor){
    cyl(timber,log,d*1.69,1.23,anchor,.132,.174,1.27,10);
    for(let j=0;j<4;j++)ring(matte,rope,d*1.69,1.36+j*.096,anchor,.161,.053,flat,12);
  }
  // The rehearsal starts on the southwest post, the story shot at the log lip.
  const working=group('F08 • first wraps',50,1.85,22.16);
  mooring(-1,.67);
  wrap(-2.65,0);wrap(-2.65,1);
  const tie=group('F08 • lashings',50,1.85,22.16);
  for(const z of [-2.65,-21.65]){
    for(let j=z< -10?0:2;j<8;j++)wrap(z,j);
    for(let d of [-1,1]){
      const anchor=z<-10?-24.76:.67;
      if(z< -10||d>0)mooring(d,anchor);
      // The two taut leads run outside the deck. A crossing turn and frapping
      // bind the broad wraps down into the flank, with a short unravelled tail.
      for(let j=0;j<2;j++){
        const zza=z+j*.67+.12;
        tube(matte,rope,[[d*1.69,1.37+j*.14,anchor],[d*1.71,1.18+j*.12,.7*anchor+.3*zza],
          [d*1.55,.88+j*.07,zza],[d*1.48,.69,zza]],.054,.049,9);
      }
      for(let j=0;j<2;j++){
        const t=.078*j;
        tube(matte,rope,[[d*1.58,.24,z+1.08],[d*1.65,.58+t,z+.89],[d*1.51,.927+t,z+.46],
          [d*1.23,1.16+t,z+.05],[d*1.15,1.162,z-.09]],.046,.04,10);
      }
      for(let j=0;j<4;j++){
        const h=1.43+j*.048;
        ring(matte,rope,d*1.69,h,anchor,.188,.024,[PI*.5+.21,j*.34,.34],15);
      }
      const tail=[[d*1.86,1.51,anchor],[d*1.91,1.33,anchor+.18],[d*1.88,1.08,anchor+.22]];
      tube(matte,rope,tail,.042,.036,7);
      for(let j=0;j<5;j++)tube(matte,rope,[tail[2],[d*(1.88+.026*sin(j)),1.03,anchor+.219+.026*cos(j)],
        [d*(1.86+.069*sin(j)),.93+r()*.059,anchor+.185+.058*cos(j)]],.012,.002,5,4);
    }
  }
  tube(matte,rope,[[.46,1.235,-22.88],[.78,1.258,-22.49],[1.09,1.234,-22.13],[1.32,1.082,-21.57]],.049,.054,11);
  tube(matte,rope,[[.45,1.241,-22.89],[.88,1.248,-23.17],[1.31,1.35,-24.15],[1.67,1.47,-24.76]],.048,.052,12);
  const loop=group('F08 • north knot',50.45,3.017,-.72);
  for(let j=0;j<3;j++)ring(matte,rope,-.056*j,.078,0,.168,.048,[.18,1.02,.26],14);
  tube(matte,rope,[[0,.13,0],[.23,.135,-.44],[.32,.043,-.74],[.57,-.37,-1.11]],.052,.033);
  const wedge=group('F08 • cedar key',50.285,3,22.16);
  box(timber,0xe3ac66,.69,.094,-1.79,.25,.23,.147,[.13,.44,-.11]);
  box(timber,0xc99052,.71,.224,-1.79,.33,.062,.165,[.13,.44,-.11]);
  const spray=group('F05 • relief spray',-49.95,8.47,-31.586);
  for(let j=0;j<10;j++){
    const d=rand(-.084,.078), e=rand(1.24,1.79);
    const jet=Array.from({length:10},(_,k)=>{
      const u=k/9;
      return [u*e,d*.48-.985*u*u,d*(.73+.38*u)-.072*u];
    });
    tube(matte,j%3?0xa5cbd0:0xe7fffb,jet,.035,.012,9,4);
  }

  // F10. A true four-metre portal between piers. No solid cube behind the doors.
  group('F10 • clock masonry',44,7,-66);
  const slate=0x46493d, cobble=0x747266;
  box(stone,slate,0,3.52,-4.6,11.54,7.5,2.36);
  for(const side of [-1,1]){
    // Door pockets span z 5.49 to 6.17. Even the proud face pulls clear.
    box(stone,slate,side*5.048,3.53,0,1.57,7.45,11.49);
    for(let j=0;j<9;j++){
      box(stone,cobble,side*3.89,.406+.808*j,4.481,3.72,.795,1.94);
      box(stone,dark,side*3.89,.406+.808*j,6.323,3.72,.795,.286);
    }
    for(const y of [-.077,6.165])box(bronze,brass,side*2.118,y,5.77,4.236,.117,.311);
    for(let x of [2.44,3.28])cyl(stone,rock,side*x,3.24,6.533,.28,.323,6.46,12);
    for(let y of [.27,1.12,5.74,6.12])box(stone,dark,side*2.94,y,6.547,1.82,.286,.667);
    for(let i=0;i<6;i++)cyl(bronze,brass,side*2.47,1.69+i*.68,6.847,.053,.056,.1,8,flat);
  }
  box(stone,dark,0,6.81,4.72,5.82,1.22,2.44);
  for(const side of [-1,1])rod(stone,rock,[side*3.45,6.32,6.414],[0,8.85,6.414],.25,.26,8);
  for(let j=0;j<22;j++){
    const h=7.15+(j+.5)*1.47;
    box(stone,j%3?slate:dark,0,h,0,11.52,1.48,11.51);
    for(let d of [-1,1])for(let x of [-5.14,5.14]){
      const wd=1.76-j*.038;
      box(stone,cobble,x,h,5.16*d,wd,1.466,wd);
    }
  }
  for(let y of [7.25,12,19.22,25.36,26,37.53,39.3]){
    box(stone,dark,0,y,0,12.24,.27,12.21);
    box(stone,cobble,0,y+.235,0,12.52,.208,12.5);
    if(snow)box(matte,moss,0,y+.386,0,12.44,.118,12.49);
  }
  for(let i=0;i<7;i++){
    const x=(i-3)*.754;
    box(matte,0x201d17,x,14.15,5.79,.58,9.12,.067);
    box(stone,rock,x+.32,14.17,5.91,.133,9.67,.31);
    for(let j=0;j<5;j++)box(bronze,brass,x,10.72+j*1.72,5.88,.62,.064,.087);
  }
  ring(bronze,brass,0,22.23,5.84,2.83,.137,null,42);
  for(let j=0;j<8;j++){
    const a=TAU*j/8;
    ring(bronze,patina,1.83*sin(a),22.23+1.83*cos(a),5.93,.86,.079,null,16);
    rod(bronze,brass,[0,22.23,5.97],[2.67*sin(a),22.23+2.67*cos(a),5.97],.054);
  }
  // Deeply set lancets, paired shafts and stepped stone buttresses. Original dial
  // pitch, threshold plane and sight lines into the chamber remain unchanged.
  for(const sign of [-1,1]){
    for(let j=0;j<3;j++){
      const x=sign*(2.79+j*.28),z=6.59-j*.109;
      tube(stone,cobble,[[x,5.79,z],[x*.89,6.89,z],[x*.54,7.93+j*.16,z],[0,9.09+j*.34,z]],.111,.093,10,7);
    }
    for(const s of [-1,1]){
      for(let j=0;j<5;j++){
        const w=2.42-j*.301,h=5.29;
        const x=sign*(6.69-j*.34);
        box(stone,slate,x,2.56+j*h,s*4.94,w,h+.17,2.44);
        box(stone,cobble,x,j*h+h,s*4.94,w+.32,.31,2.69);
        box(stone,dark,x,j*h+h+.44,s*4.94,w*.93,1.11,2.22,[0,0,.38*sign]);
        cyl(stone,dark,x+sign*w*.42,2.61+j*h,s*5.81,.253,.336,h,9);
      }
      cyl(stone,cobble,sign*5.38,32.51,s*5.31,.639,.846,14.18,10);
      for(let h of [26.61,27.1,35.76,37.09,38.42,39.56])cyl(stone,dark,sign*5.38,h,s*5.31,.86,.97,.34,12);
    }
    for(let j=0;j<3;j++){
      const z=(j-1)*2.16;
      for(const [low,high] of [[8.25,17.88],[20.12,24.34],[28.2,36.28]]){
        const h=high-low,x=sign*5.76;
        box(matte,0x231f19,x,(low+high)*.5,z,.127,h,1.24);
        for(const d of [-1,1])tube(stone,cobble,[[x,low,z+.68*d],[x,high-.76,z+.68*d],[x,high,z+.51*d],[x,high+.77,z]],.132,.109,8,6);
        for(let i=1;i<=3;i++)box(bronze,0x674c34,x+sign*.09,low+h*(i/4),z,.094,.066,1.25);
      }
    }
    for(let j=0;j<5;j++){
      const x=sign*(.37+j*.63);
      rod(stone,cobble,[x,18.58,5.98],[0,20.41,5.98],.059,.082);
    }
    for(let k=0;k<8;k++){
      const y=9.66+k*2.16;
      box(stone,dark,sign*3.41,y,5.99,.593,.26,.64);
      cyl(stone,rock,sign*3.41,y+1.14,6.14,.157,.188,2.14,8);
    }
  }
  // Belfry: real clear gaps behind the colonnade, sheltered receding galleries,
  // dark copper pitched roofs with hip rolls, finials and a 62 m overall height.
  function canopy(y,w,height){
    const a=w*.5;
    cyl(bronze,0x495448,0,y+.5*height,0,w*.326,w*.735,height,4,[0,PI/4,0]);
    for(let side of [-1,1])for(let j=-4;j<=4;j++){
      const k=j*.239;
      rod(bronze,0x72603e,[a*k,y,side*a*1.04],[a*k*.444,y+height,side*a*.46],.052,.042);
      rod(bronze,0x72603e,[side*a*1.04,y,a*k],[side*a*.46,y+height,a*k*.444],.052,.042);
    }
    for(let j=0;j<4;j++){
      const f=j*.237,b=w*(1.076-.604*f);
      box(bronze,0x514b37,0,y+height*f,0,b,.113,b);
      if(snow)box(matte,moss,0,y+height*f+.088,0,b,.092,b);
    }
  }
  function gallery(base,w,h,n){
    box(stone,slate,0,base+h*.5,0,w*.58,h,w*.58);
    for(let d of [-1,1])for(let i=0;i<=n;i++){
      const x=w*(i/n-.5),z=w*.5*d;
      for(let [a,b] of [[x,z],...(i&&i<n?[[z,x]]:[])]){
        cyl(stone,cobble,a,base+h*.5,b,.208,.283,h,9);
        for(let dy of [.29,h-.23])cyl(stone,dark,a,base+dy,b,.39,.38,.364,9);
      }
      if(i<n)for(let s of [-1,1]){
        const k=x+(s<0?w/n:0);
        rod(stone,cobble,[k,base+h-1.17,z],[x+w/(n*2),base+h-.16,z],.118);
      }
    }
    for(let [dy,k] of [[.29,1.18],[.68,1.12],[h-.31,1.15],[h,1.21]])box(stone,dy===h?dark:cobble,0,base+dy,0,w*k,.293,w*k);
  }
  gallery(39.44,10.73,4.92,7);
  canopy(44.52,12.32,3.78);
  gallery(48.24,5.36,4.44,4);
  canopy(52.83,6.58,3.43);
  for(const s of [-1,1])for(const d of [-1,1]){
    const x=5.44*s,z=5.44*d;
    cyl(stone,dark,x,43.06,z,.415,.78,7.19,8);
    for(let h of [45.24,46.51])cyl(bronze,brass,x,h,z,.56,.69,.21,8);
    cyl(bronze,0x405043,x,49.11,z,.012,.581,5.21,8);
    ball(bronze,gold,x,51.46,z,.138,.174,.138);
  }
  box(stone,slate,0,56.51,0,3.21,.51,3.21);
  cyl(bronze,0x4c503e,0,58.69,0,.092,1.687,4.01,8);
  ball(bronze,brass,0,60.78,0,.259,.37,.254);
  cyl(bronze,gold,0,61.53,0,.024,.073,.94,8);
  // Eastern apse is a smaller attached mass, with ribs following the dome.
  const ax=8.27,az=-1.58;
  cyl(stone,slate,ax,4.62,az,3.369,3.559,10.21,20);
  cyl(matte,0x241f19,ax,11.13,az,2.577,2.676,3.23,24);
  for(let j=0;j<16;j++){
    const a=j*TAU/16;
    cyl(stone,cobble,ax+3.124*cos(a),11.183,az+3.124*sin(a),.204,.277,3.35,9);
    cyl(stone,dark,ax+3.418*cos(a),4.42,az+3.418*sin(a),.226,.384,9.4,8);
    tube(bronze,brass,[[ax+3.3*cos(a),13.21,az+3.3*sin(a)],[ax+2.96*cos(a),14.23,az+2.96*sin(a)],[ax+1.84*cos(a),15.21,az+1.84*sin(a)],[ax,15.62,az]],.072,.044,9,5);
  }
  ball(bronze,0x465449,ax,13.134,az,3.3,2.46,3.3);
  for(let y of [.42,8.82,9.57,12.74,13.22])cyl(stone,dark,ax,y,az,3.667,3.789,.36,24);
  cyl(bronze,brass,ax,16.13,az,.033,.36,1.52,9);
  // Old spreading roots knit the foundations into the banks. Their toes follow
  // real terrain, with asymmetrical forks and a 5.7 m clear central approach.
  const thorn=random(9668);
  for(const s of [-1,1])for(let j=0;j<7;j++){
    const x=s*(3.8+j*.48+thorn()*.44),z=j<5?5.72:2.88-thorn()*7.88;
    const reach=(8.1+thorn()*6.18)*s,ez=z+2.11+thorn()*5.19;
    const rad=.69+thorn()*.81,top=16.1+thorn()*12.85;
    const low=ctx.height(44+reach,-66+ez)-7;
    const path=[[reach,low-.46,ez],[reach*.79,.69,ez-.65],[x*1.37,2.12,z+2.33],[x+1.24*s,5.21,z+1.87],
      [x+.26*s,7.48,z+1.06],[x+.51*s,10.11,z+1.08],[x-.14*s,top*.76,z+.47],[x+.44*s,top,z-.53]];
    tube(timber,0x473c2b,path,rad,.124,31,10);
    for(let k=0;k<4;k++){
      const rib=path.map(([a,b,c],i)=>[a+rad*.76*sin(i*1.067+k*2.22),b+.31*cos(i*.43+k),c+rad*.69*cos(i*1.067+k*2.22)]);
      tube(timber,k%2?0x5f4933:0x503e2f,rib,rad*.36,.037,29,6);
    }
    if(snow)tube(matte,moss,path.slice(0,3).map(([a,b,c])=>[a,b+rad*.72,c]),rad*.52,.081);
    for(let i=0;i<5;i++){
      const [a,b,c]=path[2+floor(thorn()*4)];
      tube(timber,bark,[[a,b,c],[a+s*.68,b-1.44,c+.682],[a+s*1.22,b-3.34,c+.41],[a+s*.66,b-5.11,c-.64]],.157,.022,10,5);
    }
  }
  for(let j=0;j<68;j++){
    const s=j%2?-1:1,x=s*(3.45+thorn()*2.46),y=[12.3,19.48,26.16,39.56,44.47][j%5];
    if(abs(x)<4.62&&y===26.16)continue;
    ball(matte,algae,x,y,6.233,.346,.183,.242);
    creeper(x,y,6.43,.73+thorn()*4.68,s*.36);
  }
  // Raised dial. A quarter turn = one season. The slim sweep makes one turn a minute.
  const markings=gems.map(g=>g.clone());
  group('F10 • season dial',44,39,-59.63);
  cyl(stone,dark,0,0,-.28,5.45,5.51,.84,64,flat);
  cyl(bronze,0x4b4133,0,0,.15,5.09,5.15,.21,64,flat);
  for(let [radius,depth] of [[5.29,.132],[5.02,.067],[4.62,.038],[3.66,.065],[3.37,.033],[.69,.072]])
    ring(bronze,gold,0,0,.285,radius,depth,null,64);
  for(let i=0;i<60;i++){
    const a=TAU*i/60,major=i%5===0;
    box(bronze,gold,4.82*sin(a),4.82*cos(a),.312,major?.085:.042,major?.36:.153,.095,[0,0,-a]);
  }
  for(let j=0;j<92;j++){
    const a=j*TAU/92;
    box(bronze,j%3?brass:patina,5.425*sin(a),5.425*cos(a),.16,.142,.309,.246,[0,0,-a]);
  }
  for(let i=0;i<12;i++){
    const a=i*TAU/12;
    rod(bronze,0x765639,[.66*sin(a),.66*cos(a),.297],[3.42*sin(a),3.42*cos(a),.297],.023,.034);
  }
  const roman=['XII','I','II','III','IV','V','VI','VII','VIII','IX','X','XI'];
  for(let i=0;i<12;i++){
    const a=TAU*i/12;
    [...roman[i]].forEach((v,j)=>{
      let u=(j-(roman[i].length-1)/2)*.398;
      function bar(slope,off){
        const x=4.11*sin(a)+(u+off)*cos(a),y=4.11*cos(a)-(u+off)*sin(a);
        box(bronze,0xffda8f,x,y,.312,.081,.653,.114,[0,0,-a+slope]);
      }
      if(v==='I')bar(0,0);else {bar(-.397,v==='X'?0:.113);bar(.397,v==='X'?0:-.113)}
    });
  }
  for(let i=0;i<4;i++){
    const a=i*PI/2,x=2.16*sin(a),y=2.16*cos(a);
    ring(bronze,brass,x,y,.34,.99,.075,null,28);
    glyph(markings[i],i,x,y,.37,.78);
  }
  cyl(bronze,gold,0,0,.53,.346,.38,.61,16,flat);
  const hand=group('F10 • season hand',44,39,-59.09);
  box(bronze,0xf4bf73,0,1.27,0,.164,4.61,.125);box(bronze,gold,0,3.49,0,.36,.36,.17,[0,0,PI*.25]);
  ring(bronze,gold,0,-1.03,0,.264,.072);
  const sweep=group('F10 • second sweep',44,39,-58.94);
  box(bronze,0xf0c293,0,1.76,0,.085,5.43,.092);
  const doors=[];
  for(let side of [-1,1]){
    doors.push(group('F10 • sliding doors',44+side,7,-60.22));
    box(timber,bark,0,3.04,-.133,2.004,6.08,.066);
    for(let j=0;j<6;j++)box(timber,log,(j-2.5)*.332,3.04,0,.324,6.06,.221);
    for(let y of [.35,1.49,4.61,5.82]){
      box(bronze,patina,0,y,.156,1.98,.23,.115);
      for(let i=0;i<6;i++)cyl(bronze,gold,(i-2.5)*.332,y,.233,.048,.053,.06,8,flat);
    }
    ring(bronze,brass,-.39*side,2.68,.17,.41,.086);
  }
  group('F10 • threshold',44,7,-60);
  for(let j=0;j<6;j++)box(stone,cobble,0,-.029,1.46-j*.73,4.02,.088,.72);
  box(bronze,brass,0,.019,0,4.023,.016,.088);
  for(let j=0;j<3;j++)ring(gems[j],0xffecbd,0,.027,-5.5,1.55+j*.274,.028,flat,42);
  for(let j=0;j<3;j++){
    const x=(j-1)*1.08;cyl(bronze,brass,x,7.28,.36,.453,.474,.25,18,flat);
    glyph(gems[j],j,x,7.28,.51,.39);
  }
  // Interior gallery, visible only through the actual aperture. A smaller repeater
  // carries the same hands as the facade so the time remains legible from inside.
  group('F10 • vaulted chamber',44,7,-66);
  for(let side of [-1,1])for(let j=0;j<4;j++){
    const x=side*3.39,z=-2.92+j*2.34;
    cyl(stone,cobble,x,2.63,z,.238,.32,5.31,10);
    for(let y of [.18,.46,4.95,5.18])cyl(bronze,brass,x,y,z,.421,.45,.164,10);
    tube(stone,rock,[[x,5.26,z],[x*.86,5.95,z],[x*.51,6.4,z],[0,6.89,z]],.245,.136,10,8);
  }
  for(let j=0;j<8;j++){
    let x=(j-3.5)*.756;
    box(stone,dark,x,3.34,-3.38,.738,6.66,.118);
    rod(bronze,brass,[x,.21,-3.29],[x,6.21,-3.29],.032);
  }
  cyl(bronze,0x423b33,0,3.19,-3.19,2.18,2.18,.18,40,flat);
  for(let k of [1.56,2.11])ring(bronze,gold,0,3.19,-3.031,k,.066,null,48);
  for(let i=0;i<12;i++){
    const a=TAU*i/12;
    box(markings[floor(i/3)],0xffe1ad,1.84*sin(a),3.19+1.84*cos(a),-3.01,.063,i%3===0?.42:.25,.098,[0,0,-a]);
  }
  for(let j=0;j<4;j++)glyph(markings[j],j,1.16*sin(j*PI/2),3.19+1.16*cos(j*PI/2),-3.016,.368);
  const insideHand=group('F10 • inner hand',44,10.19,-68.89);
  box(bronze,0xffdb84,0,.66,0,.092,1.95,.098);
  cyl(bronze,gold,0,0,.086,.153,.155,.26,12,flat);
  const insideSweep=group('F10 • inner sweep',44,10.19,-68.76);
  box(bronze,0xffcd8b,0,.87,0,.032,2.2,.057);
  // Light travels up the clock facade from the three receivers after the last crossing.
  const rays=group('F10 • final relay',44,7,-60);
  const beam=new T.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:.56,blending:T.AdditiveBlending,depthWrite:false});
  for(let i=0;i<3;i++){
    const x=(i-1)*1.08;
    tube(beam,shine[i],[[x,7.3,.62],[x*3,11.3,1.1],[x*5.73,28.3,1.25],[x*5.59,35.2,1.31],[x*6.91,45.1,1.41],[x*3.8,52.8,-1.52],[0,62,-5.96]],.068,.019,30);
  }
  finish();rays.children.forEach(m=>{m.castShadow=m.receiveShadow=false});
  // Analytic integral of a smoothstep velocity ramp. Scrubbing in either direction
  // preserves rotor phase. The vanes coast for four seconds after the gate seats.
  function span(t,start,seconds){
    const f=clamp((t-start)/seconds);
    return seconds*f*f*f*(1-.5*f)+max(0,t-start-seconds);
  }
  function scriptedWheel(clock){
    const a=min(clock,584);
    return -.58*span(a,135,11)-.97*span(a,360,6)+1.55*span(a,572,12);
  }
  // Director mode has no prescribed opening or closing time. Respond to its own gate.
  let previousTime,velocity=0,angle=0;
  return (t,state)=>{
    const clock=state.time??(state.won?1431:t);
    const lift=state.lift??Number(!!state.gate),drop=state.drop??Number(!!state.low);
    const travel=3.65*lift;
    gate.position.y=8+travel;
    leads.scale.y=4.22-travel;
    returns.scale.y=1.38+travel;
    weights.position.y=returns.position.y-returns.scale.y;
    wheel.rotation.z=-lift*TAU*1.65;
    if(state.pass===undefined){
      // In a fitting only, the still cue holds the sluice state while
      // the physical water turbine follows the flowing water's time.
      mill.rotation.z=scriptedWheel(clock)-(ctx.fitting?(rain?1.55:.58)*lift*t:0);
    }else{
      const dt=Math.max(0,clock-(previousTime??clock));
      if(previousTime===undefined||clock<previousTime){angle=0;velocity=0}
      previousTime=clock;
      const target=season<2?(rain?1.55:.58)*lift:0;
      const next=target+(velocity-target)*Math.exp(-2.6*dt);
      angle-=dt*target+(velocity-next)/2.6;
      velocity=next<.0005?0:next;
      mill.rotation.z=angle;
    }
    rays.visible=!!state.won;
    const stroke=.078*clamp(state.pedal??Number(!!state.bypass));
    pedal.position.y=8-stroke;
    lever.rotation.x=Math.asin(stroke/.5);
    spray.visible=!!state.bypass;
    const impact=state.impact??0,away=clamp(2*impact-1);
    debris.visible=rain&&impact>0&&impact<1;
    spume.visible=debris.visible&&impact>=.5&&away<.39;
    if(debris.visible){
      const u=clamp(impact*2),arc=min(1,away*3.53)*1.571;
      const x=pierX+.485*sin(arc)+away*2.96;
      const z=pierZ-2.63*(1-u)-.478*cos(arc)+away*away*6.87;
      debris.position.set(x,waterBase(z)+.689+.038*sin(impact*32),z);
      debris.rotation.set(.12*sin(impact*15),.06*(1-u)-.67*sin(away*PI),.024*cos(impact*22));
      const size=sin(PI*clamp((away+.057)/.447));
      spume.scale.set(.3+size,max(.01,size),.3+size);
    }
    spray.scale.z=1+.107*sin(17*t);
    roots.visible=covered.visible=!state.roots;
    altars[1].visible=season>0;
    altars[2].visible=season>1;
    litter.visible=autumn&&!state.swept&&state.lights<3;
    jig.visible=rain&&!state.floating;
    raft.visible=!!state.floating;
    raft.position.set(23+.3*drop,2.45-2.05*drop,51-6.85*drop);
    raft.rotation.y=-1.123*drop;
    if(raft.visible)beach(drop);
    const u=state.fallT??Number(!!state.fallen);
    trunk.rotation.x=(1-u)*1.24;
    deck.visible=loose.visible=!!state.fallen;
    loose.position.y=3-(snow?.12*(state.sag??0):0);
    working.visible=!!(state.lashing||state.tied);
    tie.visible=!!state.tied;
    wedge.visible=!!state.wedge;
    split.visible=snow&&!!state.crack;
    loop.visible=!!state.tied;
    const loosen=state.knot===undefined?clamp((clock-1408)/2)*(1-clamp((clock-1410)/.42)):Number(state.pass===0&&state.sag>.9&&!state.knot)
    loop.rotation.x=snow?-.42*loosen:0;
    loop.rotation.y=snow?.28*loosen:0;
    hand.rotation.z=-clock*TAU/1440;
    sweep.rotation.z=-clock*TAU/60;
    insideHand.rotation.z=hand.rotation.z;
    insideSweep.rotation.z=sweep.rotation.z;
    for(let j=0;j<4;j++)gems[j].emissiveIntensity=(j<state.lights||j===3&&state.open)?(state.won?2.7:1.36):.012;
    for(let j=0;j<4;j++)markings[j].emissiveIntensity=clock<5?(clock>=j?1.52:.01):(j===season?1.63:.04);
    for(let j=0;j<2;j++)doors[j].position.x=44+(j*2-1)*(state.open?3.16:1);
  };
}
