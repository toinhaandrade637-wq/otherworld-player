import * as T from 'three';
import {seeded} from './kit.js';

// All positions are in metres. Large-scale moisture is shared by neighbouring
// stones. Gaps, chipped lips and joints belong to the geometry, not the pigment.
const weatherGLSL=`
 uniform float riverY;
 float stainHash(vec2 p){
  vec3 q=fract(p.xyx*vec3(.1031,.1030,.0973));
  q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);
 }
 float stainNoise(vec2 p){
  vec2 cell=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(stainHash(cell),stainHash(cell+vec2(1,0)),f.x),
             mix(stainHash(cell+vec2(0,1)),stainHash(cell+1.),f.x),f.y);
 }
`;
const patina=`
 vec3 wp=cameraPosition-(vec4(vViewPosition,0.)*viewMatrix).xyz;
 vec2 planeUV=wp.xz+wp.y*vec2(.31,.83);
 float broad=stainNoise(planeUV*.387+5.7);
 float fleck=stainNoise(planeUV*2.36+vec2(0.,7.1)*broad);
 float salt=stainNoise(vec2((wp.x+wp.z)*24.+.215*fleck,wp.y*1.9));
 float course=wp.y-riverY+.19*(fleck-.5)+.037*(salt-.5);
 float wetBand=(1.-smoothstep(.04,.57,course))*(1.-smoothstep(-.2,.05,wp.y));
 float runoff=smoothstep(.54,.97,salt)*smoothstep(.42,1.23,wp.y)*(1.-smoothstep(1.22,2.47,wp.y));
 float touch=(1.-smoothstep(.016,.086,abs(wp.y-.909)))*smoothstep(-4.9,-4.46,wp.z);
 float track=1.-smoothstep(.12,1.18,abs(wp.z+2.07+.35*broad));
 float pooling=(1.-smoothstep(.013,.071,abs(wp.y)))*smoothstep(.34,.84,broad*.59+fleck*.41);
 float oxidation=smoothstep(.64,.93,fleck*.51+salt*.49);
 float polish=(.15*touch+.064*track*(1.-smoothstep(.01,.14,abs(wp.y))))*(.65+.35*salt);
 diffuseColor.rgb*=clamp(.91+.15*broad+.055*fleck-.22*wetBand-.096*runoff-.18*pooling,.43,1.12);
 diffuseColor.rgb*=mix(vec3(1.),vec3(.68,.92,.89),oxidation*metalness);
 roughnessFactor=clamp(roughnessFactor+.074*(broad-.5)+.088*(fleck-.5)+.14*metalness*oxidation
  -.127*wetBand-.061*runoff-.067*pooling-polish*roughness,.092,1.);
`;

export function weather(root,k){
 const riverY={value:-1.25},seen=new Set();
 root.traverse(o=>{
  const m=o.material;
  if(!m?.isMeshStandardMaterial||m.transparent||!o.geometry.attributes.uv||seen.has(m)||m.userData.personal)return;
  seen.add(m);
  const family=m.metalness>.38?'bronze':m.roughness>.73?'cloth':'paper';
  const detail=k.texture(family);
  m.roughnessMap??=detail.roughnessMap;
  m.aoMap??=detail.aoMap;
  if(m.metalness>.38)m.metalnessMap??=detail.roughnessMap;
  if(!m.normalMap&&!m.bumpMap){m.normalMap=detail.normalMap;m.normalScale.setScalar(.33)}
  const prior=m.onBeforeCompile,key=m.customProgramCacheKey();
  m.customProgramCacheKey=()=>key+'|tide';
  m.onBeforeCompile=function(g,r){
   prior.call(this,g,r);g.uniforms.riverY=riverY;
   g.fragmentShader=weatherGLSL+g.fragmentShader.replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\n'+patina)
  }
 });
 return tide=>{riverY.value=-1.25+.89*tide}
}

// Curl a dried leaf along its vein. The central rib has two grounded vertices.
// The whole local footprint fits inside one actual slab, even at a broken lip.
export function litter(k){
 const rng=seeded(6821),byBlock=new Map(),rot=new T.Object3D();
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute([-.5,.054,0,-.19,.038,-.19,-.18,0,0,-.17,.095,.15,.17,.053,-.135,.19,0,0,.19,.061,.153,.51,.14,0],3));
 g.setAttribute('uv',new T.Float32BufferAttribute([0,.5,.3,0,.3,.5,.3,1,.7,0,.7,.5,.7,1,1,.5],2));
 g.setIndex([0,2,1,0,3,2,1,2,4,2,5,4,2,3,5,3,6,5,4,5,7,5,6,7]);g.computeVertexNormals();
 const leaf=k.mat(0xae8255,.78,0,'paper').clone();leaf.side=T.DoubleSide;
 for(const [x,z,w,d] of k.roadTiles||[]){
  if(z< -4.31||w<.22||rng()<(z>-.49||z< -3.6?.33:.933))continue;
  const key=Math.floor(x/6);if(!byBlock.has(key))byBlock.set(key,[]);
  for(let i=0,n=1+Math.floor(rng()*6);i<n;i++){
   const size=.021+rng()**2*.074;
   rot.position.set(x+(rng()-.5)*(w-.17),0,z+(rng()-.5)*(d-.16));
   rot.scale.set(size,size*(.3+.65*rng()),size*(.55+.58*rng()));
   rot.rotation.y=rng()*6.28;rot.updateMatrix();
   byBlock.get(key).push([rot.matrix.clone(),new T.Color().setHSL(.056+rng()*.096,.27+rng()*.38,.23+rng()*.52)])
  }
 }
 const chunks=[];
 for(const list of byBlock.values()){
  const o=new T.InstancedMesh(g,leaf,list.length);
  list.forEach(([m,c],i)=>{o.setMatrixAt(i,m);o.setColorAt(i,c)});
  o.computeBoundingSphere();o.name='石沿 · 落叶';o.receiveShadow=true;k.root.add(o);chunks.push(o)
 }
 return camera=>{for(const o of chunks)o.visible=o.boundingSphere.distanceToPoint(camera.position)<22}
}
