import * as T from 'three';
import {mergeGeometries} from '../../assets/props/vendor/three-r170/utils/BufferGeometryUtils.js';
import {mountDoors} from './doors.js';

const PI=Math.PI, cache=new Map(),materials=new Map(), maps=new Map();
function cached(key,gen){if(!cache.has(key))cache.set(key,gen());return cache.get(key)}
function tex(w,h,draw){
 const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
 draw(canvas.getContext('2d'),w,h);
 const t=new T.CanvasTexture(canvas);t.colorSpace=T.SRGBColorSpace;t.anisotropy=K.compact?1:4;return t
}
// Seeded seamless surface noise. Separate micro-normal, roughness and albedo responses.
let common;
function surface(kind){
 if(maps.has(kind))return maps.get(kind);
 let seed=47;const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const n=K.compact?128:256,raw=common?.raw??Float32Array.from({length:n*n},rnd),height=new Float32Array(n*n);
 function noise(x,y,s){
  x*=s;y*=s;const i=Math.floor(x),j=Math.floor(y),a=(x-i)**2*(3-2*(x-i)),b=(y-j)**2*(3-2*(y-j));
  const row=k=>raw[(k&s-1)*n+(i&s-1)]*(1-a)+raw[(k&s-1)*n+(i+1&s-1)]*a;
  return row(j)*(1-b)+row(j+1)*b;
 }
 if(!common){
  const field=new Float64Array(n*n);
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
   const u=i/n,v=j/n;
   field[j*n+i]=noise(u,v,8)*.51+noise(u,v,16)*.28+noise(u,v,32)*.14+noise(u,v,64)*.07
  }
  common={raw,field}
 }
 const pixels=()=>new Uint8ClampedArray(n*n*4),col=pixels(),normal=pixels(),rough=pixels();
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){
  const u=i/n,v=j/n,p=j*n+i,f=raw[p],m=common.field[p];
  let c=190+65*m+30*(f-.5),h=m+.14*f,r=m;
  if(kind==='stone'||kind==='tile'||kind==='brick'){
   const row=kind==='brick'?8:4,d=kind==='brick'?4:row,shift=kind==='brick'?Math.floor(v*row)%2*.5:0;
   const seam=kind==='stone'?1:Math.min(.5-Math.abs((u*d+shift)%1-.5),.5-Math.abs((v*row)%1-.5));
   const block=raw[Math.floor(v*row)*n+Math.floor(u*d+shift)%d];
   const g=Math.min(1,seam*35);
   c=(161+87*m+31*(f-.5)+26*(block-.5))*(.4+.6*g);h=m*.8+g*.77+f*.18;r=.4+m*.48+.12*f;
  }else if(kind==='wood'||kind==='bark'){
   const g=Math.sin(PI*2*(u*19+3*noise(u,v*.25,4)+m*2)),k=Math.pow(.5+.5*g,5);
   c=167+75*m+f*20+22*g;h=(kind==='bark'?.85:.2)*(m-k*.7)+.1*f;r=.6+.32*k;
  }else if(kind==='marble'){
   const vein=Math.pow(1-Math.abs(Math.sin(PI*(2*u+v+3*m+noise(u,v,4)))),7);
   c=166+63*m+13*f+80*vein;h=.12*m+.029*f+.02*vein;r=.6+f*.13+m*.27;
  }else if(kind==='metal'){
   const stain=Math.pow(m,3);c=206+32*f-86*stain+15*raw[j*n];
   h=stain*.35+.066*f;r=.42+.48*m+.1*f;
  }else if(kind==='velvet'||kind==='paper'||kind==='leaf'){
   const g=kind==='velvet'?(i%2===j%2?1:0):0;c=181+61*m+27*f-10*g;h=.2*m+.085*f+.03*g;r=.85+.15*m;
  }
  height[p]=h;const k=p*4;
  col[k]=col[k+1]=col[k+2]=c;col[k+3]=rough[k]=rough[k+2]=rough[k+3]=255;
  rough[k+1]=98+157*r;
 }
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){
  const H=(a,b)=>height[(b&(n-1))*n+(a&(n-1))], x=(H(i-1,j)-H(i+1,j))*1.38,y=(H(i,j-1)-H(i,j+1))*1.38;
  const d=127/Math.sqrt(x*x+y*y+1),k=4*(j*n+i);
  normal[k]=128+d*x;normal[k+1]=128+d*y;normal[k+2]=128+d;normal[k+3]=255
 }
 const set=[col,normal,rough].map((a,i)=>{const t=new T.DataTexture(new Uint8Array(a.buffer),n,n);t.colorSpace=i?T.NoColorSpace:T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.anisotropy=K.compact?1:4;t.needsUpdate=true;return t});
 maps.set(kind,set);return set;
}
function mat(name,color,roughness=.55,metalness=0,pattern='',scale=1){
 const key=[name,color,roughness,metalness,pattern,scale].join('|');
 if(materials.has(key))return materials.get(key);
 const m=new T.MeshStandardMaterial({color,roughness,metalness});m.name=name;
 if(pattern){
  [m.map,m.normalMap,m.roughnessMap]=surface(pattern).map((t,i)=>cached('tex'+pattern+':'+scale+':'+i,()=>{const a=t.clone();a.repeat.set(scale,scale);return a}));
  m.normalScale.setScalar(pattern==='marble'?.29:pattern==='stone'?.68:.48)
 }
 if(['limestone','pale stone','slate','mortared','vault ribs','山石','浸水石','苍枝','蟠桃树皮','白鹿'].includes(name))patina(m);
 materials.set(key,m);return m;
}
function put(p,m,x,y,z,ry=0){m.position.set(x,y,z);m.rotation.y=ry;if(p)p.add(m);return m}
const group=(p,x=0,y=0,z=0,ry=0)=>put(p,new T.Group(),x,y,z,ry);
function mesh(p,g,m,x=0,y=0,z=0){
 const o=put(p,new T.Mesh(g,m),x,y,z);o.castShadow=o.receiveShadow=m?.isMeshStandardMaterial&&!m.transparent;return o;
}
const unit=new T.BoxGeometry(),plane=new T.PlaneGeometry(),up=new T.Vector3(0,1,0);
function box(p,m,x,y,z,w,h,d,ry=0){const o=mesh(p,unit,m,x,y,z);o.scale.set(w,h,d);o.rotation.y=ry;return o}
function cyl(p,m,x,y,z,a,b,h,n=24){const r=Math.max(a,b);if(K.compact&&n>=8)n=Math.min(n,r<.1?6:r<.3?10:r<.7?14:36);const k=[a/r,b/r,n];let o=mesh(p,cached('cy'+k,()=>new T.CylinderGeometry(k[0],k[1],1,n)),m,x,y,z);o.scale.set(r,h,r);return o}
function ring(p,m,x,y,z,r,t,n=48){const s=K.compact?4:8;if(K.compact)n=Math.min(n,r<.14?10:r<.45?16:r<1.6?28:56);let o=mesh(p,cached('ring'+[t/r,s,n],()=>new T.TorusGeometry(1,t/r,s,n)),m,x,y,z);o.scale.setScalar(r);return o}
function ball(p,m,x,y,z,a,b=a,c=a,n=16){if(K.compact)n=Math.min(n,Math.max(a,b,c)<.135?6:12);const o=mesh(p,cached('sp'+n,()=>new T.SphereGeometry(1,n,Math.max(K.compact?4:6,n>>1))),m,x,y,z);o.scale.set(a,b,c);return o}
function rod(p,m,a,b,r,r2=r,n=10){a=new T.Vector3(...a);b=new T.Vector3(...b);const c=a.clone().lerp(b,.5),d=b.sub(a);const o=cyl(p,m,...c,r2,r,d.length(),n);o.quaternion.setFromUnitVectors(up,d.normalize());return o}
function tube(p,m,pts,r,n=24,s=8,loop=false){
 if(K.compact&&r<.09){n=Math.max(5,Math.round(n*.55));s=Math.min(s,5)}
 return mesh(p,new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(v=>new T.Vector3(...v)),loop),n,r,s,loop),m)
}
const vignette=(dark)=>tex(128,128,c=>{const g=c.createRadialGradient(64,64,0,64,64,64);const k=dark?'0,0,0':'255,255,255';for(const [i,a] of (dark?[[0,1],[.45,.65],[.82,.13],[1,0]]:[[0,1],[.09,.68],[.34,.25],[.7,.06],[1,0]]))g.addColorStop(i,'rgba('+k+','+a+')');c.fillStyle=g;c.fillRect(0,0,128,128)});
function shade(p,x,y,z,w,d,opacity=.75){const o=mesh(p,plane,cached('sm'+opacity,()=>new T.MeshBasicMaterial({map:cached('shade',()=>vignette(true)),opacity,transparent:true,depthWrite:false})),x,y+.005,z);o.scale.set(w,d,1);o.rotation.x=-PI/2;o.userData.contact=true;return o}
function glow(p,x,y,z,color,size,opacity=.45){
 const o=put(p,new T.Sprite(cached('gm'+[color,opacity],()=>new T.SpriteMaterial({map:cached('glow',()=>vignette(false)),color,transparent:true,depthWrite:false,opacity,blending:T.AdditiveBlending,toneMapped:false}))),x,y,z);
 o.scale.set(size,size,1);return o;
}
function light(p,x,y,z,color,intensity,distance){const o=group(p,x,y,z);o.userData.pilot={color,intensity,distance};return o}
export const K={T,mat,tex,mesh,group,box,ring,cyl,rod,ball,tube,shade,light,glow,portals:p=>mountDoors(K,p),eco:false};

// Share immutable geometry and consolidate one-off trim, preserving movable hierarchies.
export function batch(root){
 root.updateMatrixWorld(true);const inv=root.matrixWorld.clone().invert(),groups=new Map(),lamps=[];
 function scan(o,skip){
  if(o.userData.pilot)lamps.push(o);
  skip=skip||o.userData.live||!o.visible;
  if(o.isMesh&&!skip&&!o.isInstancedMesh&&!o.isSkinnedMesh&&!Array.isArray(o.material)&&(!o.material.transparent||o.userData.contact)&&!o.material.isShaderMaterial&&!o.morphTargetInfluences&&o.matrixWorld.determinant()>0){
   const key=[o.material.id,+!!o.castShadow,+!!o.receiveShadow,o.renderOrder].join('/');
   if(!groups.has(key))groups.set(key,new Map());
   const a=groups.get(key),id=o.geometry.id;if(!a.has(id))a.set(id,[]);a.get(id).push(o);
  }
  for(const c of o.children)scan(c,skip)
 }
 scan(root,false);
 for(const parts of groups.values()){
  let loose=[];
  for(const list of parts.values()){
   if(list.length<3){loose.push(...list);continue}
   const a=list[0],o=new T.InstancedMesh(a.geometry,a.material,list.length);
   list.forEach((m,i)=>{o.setMatrixAt(i,new T.Matrix4().multiplyMatrices(inv,m.matrixWorld));m.removeFromParent()});
   o.castShadow=a.castShadow;o.receiveShadow=a.receiveShadow;o.renderOrder=a.renderOrder;root.add(o);
  }
  const layouts=new Map();
  for(const a of loose){const g=a.geometry,k=[!!g.index,...Object.keys(g.attributes).sort()].join('/');if(!layouts.has(k))layouts.set(k,[]);layouts.get(k).push(a)}
  for(const list of layouts.values()){
   if(list.length<3)continue;
   const a=list[0],geo=mergeGeometries(list.map(m=>m.geometry.clone().applyMatrix4(new T.Matrix4().multiplyMatrices(inv,m.matrixWorld))));
   if(!geo)continue;
   const o=mesh(root,geo,a.material);o.castShadow=a.castShadow;o.receiveShadow=a.receiveShadow;o.renderOrder=a.renderOrder;list.forEach(m=>m.removeFromParent());
  }
 }
 return lamps;
}

// A continuous, metric stain layer across separate blocks and the joints of the arcade.
function patina(material){
 const grain=cached('weathering',()=>{
  let seed=31561;
  const noise=Uint8Array.from({length:65536},()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)>>>24));
  const t=new T.DataTexture(noise,256,256,T.RedFormat);
  t.wrapS=t.wrapT=T.RepeatWrapping;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;
  t.generateMipmaps=t.needsUpdate=true;return t;
 });
 const rock=material.name==='山石',bark=['苍枝','蟠桃树皮'].includes(material.name),coat=material.name==='白鹿';
 material.onBeforeCompile=shader=>{
  shader.uniforms.grainField={value:grain};
  shader.uniforms.stoneMode={value:rock?1:bark?2:coat?3:0};
  shader.vertexShader='varying vec3 masonry;\n'+shader.vertexShader.replace('#include <project_vertex>',[
    '#include <project_vertex>',
    'vec4 wP=vec4(transformed,1.);',
    '#ifdef USE_INSTANCING',
    ' wP=instanceMatrix*wP;',
    '#endif',
    'masonry=(modelMatrix*wP).xyz;'
  ].join('\n'));
  shader.fragmentShader='varying vec3 masonry;uniform sampler2D grainField;uniform float stoneMode;\n'+shader.fragmentShader.replace('#include <roughnessmap_fragment>',[
   '#include <roughnessmap_fragment>',
   'vec2 u=vec2(masonry.x+.72*masonry.z,masonry.y+.35*masonry.z-.19*masonry.x);',
   'float patchy=texture2D(grainField,u*.009).r;',
   'float seams=texture2D(grainField,(u*vec2(.082,.023)+.024*patchy)).r;',
   'float grit=texture2D(grainField,u*.273+.02*seams).r;',
   'float w=.35*patchy+.39*seams+.26*grit;',
   'float tide=1.-smoothstep(-26.58,-26.03,masonry.y+w*.39-.21);',
   'if(stoneMode<.5){',
   ' float scale=smoothstep(.46,.84,w+.26*tide);',
   ' diffuseColor.rgb*=mix(vec3(.30,.31,.32),vec3(1.36,1.30,1.22),smoothstep(.19,.78,w));',
   ' diffuseColor.rgb+=scale*scale*vec3(.095,.092,.078);',
   ' roughnessFactor=mix(roughnessFactor,.28,tide);',
   '}else if(stoneMode<1.5){',
   ' diffuseColor.rgb*=mix(vec3(.24,.25,.26),vec3(1.61,1.73,1.55),smoothstep(.22,.79,w));',
   ' diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.084,.128,.036),smoothstep(.57,.76,patchy*.66+grit*.34)*.58);',
   '}else if(stoneMode<2.5){',
   ' float grain=texture2D(grainField,u*vec2(.485,.054)+.026*patchy).r;',
   ' diffuseColor.rgb*=.32+1.32*smoothstep(.21,.79,w*.54+grain*.46);',
   '}else {',
   ' float hairs=texture2D(grainField,u*vec2(.32,1.1)+.041*patchy).r;',
   ' diffuseColor.rgb*=.73+.32*w+.24*hairs;',
   '}'
  ].join('\n'));
 };
}

