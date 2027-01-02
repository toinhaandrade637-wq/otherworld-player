import * as T from 'three';
import {makeSeated,seatDepths,seatCenters} from './roles.js?v=r20';
import {makeChair} from './chairs.js';
import {court} from '../showcase-court.js?v=r29';
import {K,batch} from '../kit.js';
import {makeLedger} from './ledger.js';
import {loadBagua} from './die.js';
const {sin,cos,PI}=Math;
const top=.765, width=1.484,length=5.383, north=-1.217, center=north+length/2;
export const dieZ=.724;
function woven(){
 const N=384,data=new Uint8Array(N*N*4);let seed=133655;
 const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 for(let j=0;j<N;j++)for(let i=0;i<N;i++){
  let u=2*PI*i/N,v=2*PI*j/N;
  const nap=sin(2*u+sin(v)+.4*cos(17*v))+sin(5*v+.6*cos(5*u))+sin(11*u-2*v);
  const threads=sin(124*u+cos(124*v))*.6+.55*sin(124*v);
  const n=nap*1.8+threads*6+(random()-.5)*20;
  data.set([212+n,212+n,212+n,255],4*(i+j*N));
 }
 const t=new T.DataTexture(data,N,N);t.wrapS=t.wrapT=T.RepeatWrapping;
 t.generateMipmaps=true;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;
 t.repeat.set(width/.58,length/.58);t.anisotropy=8;t.needsUpdate=true;
 return t;
}
function shadowPlane(parent,x,y,z,w,d,opacity){
 const g=new T.PlaneGeometry(w,d), n=96,p=new Uint8Array(n*n*4);
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){
  const q=((i+.5)/n*2-1)**2+((j+.5)/n*2-1)**2;
  p[(i+n*j)*4+3]=255*Math.max(0,1-q)**3;
 }
 const map=new T.DataTexture(p,n,n);map.magFilter=map.minFilter=T.LinearFilter;map.needsUpdate=true;
 const m=new T.MeshBasicMaterial({transparent:true,depthWrite:false,map,opacity,polygonOffset:true,polygonOffsetFactor:-.25,polygonOffsetUnits:-.5});
 const plane=new T.Mesh(g,m);plane.rotation.x=-PI/2;plane.position.set(x,y,z);
 parent.add(plane);return plane;
}
// Orthographic contact mask in tabletop coordinates. Hidden together with its owner.
function imprint(person){
 const mask=new T.Group();person.updateWorldMatrix(true,true);
 const v=new T.Vector3();
 const w=600,h=992,z0=-1.22,span=h/w*width;
 const cloud=document.createElement('canvas');cloud.width=w;cloud.height=h;
 const ctx=cloud.getContext('2d');
 person.traverseVisible(node=>{
  if(!node.isMesh)return;
  const pos=node.geometry.attributes.position;
  for(let i=0;i<pos.count;i++){
  node.getVertexPosition(i,v);v.applyMatrix4(node.matrixWorld);
  if(v.y<top-.003||v.y>top+.115||Math.abs(v.x)>width*.56)continue;
  const r=4+225*(v.y-top);
  ctx.fillStyle='rgba(0,0,0,'+(.145*Math.exp(-40*Math.max(v.y-top,0)))+')';
  ctx.beginPath();ctx.arc(w*(.5+v.x/width),w*(v.z-z0)/width,r,0,PI*2);ctx.fill();
  }
 });
 const out=document.createElement('canvas');out.width=w;out.height=h;
 const o=out.getContext('2d');o.filter='blur(2px)';o.drawImage(cloud,0,0);o.filter='blur(16px)';o.globalAlpha=.53;o.drawImage(cloud,0,0);
 const map=new T.CanvasTexture(out);map.anisotropy=4;
 const g=new T.Mesh(new T.PlaneGeometry(width,span),new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,opacity:.66}));
 g.rotation.x=-PI/2;g.position.set(0,top+.0005,z0+span/2);mask.add(g);
 return mask;
}
export function buildStage(renderer){
 const scene=new T.Scene(),objects=new T.Group(),cast=new T.Group(),mark=new T.Group(),hall=new T.Group();
 // The physical rotunda, door reliefs, chandeliers and floor use the same builder as the three-domain view.
 // Place the close-set seats and ledger once, without the survey table or its occupants.
 K.compact=true;K.motionScale=1;
 const room=court(K,hall,{setTable:false});
 room.roof.visible=true;
 room.roof.userData.live=false;batch(hall);
 const glows=[];
 hall.traverse(o=>{
  if(o.isSprite)glows.push(o);
  if(o.isMesh)o.castShadow=false;
 });

 scene.background=new T.Color(0x26252a);scene.add(hall,objects,cast,mark);
 hall.position.z=center;
 const mat=(name,color,clay,roughness=.65,metalness=.01)=>{
  const m=new T.MeshStandardMaterial({name,color,roughness,metalness});
  m.userData.clay=clay;return m;
 };
 const wine=mat('绛红桌呢',0x821320,0xc4c1bf,.89,0),oak=mat('长桌 · 胡桃木',0x421714,0x968e85,.43),gold=mat('嵌线 · 旧金',0xdca362,0xbab6ad,.36,.59);
 const grain=woven();wine.map=wine.roughnessMap=wine.bumpMap=grain;wine.bumpScale=.0004;
 function mesh(g,m,x,y,z){
  const a=new T.Mesh(g,m);a.position.set(x,y,z);
  a.receiveShadow=true;a.castShadow=true;objects.add(a);return a;
 }
 const box=(m,x,y,z,w,h,d)=>mesh(new T.BoxGeometry(w,h,d),m,x,y,z);
 box(oak,0,.702,center,width,.103,length);
 box(wine,0,.758,center,width,.014,length);
 for(const side of [-1,1]){
  box(gold,side*.743,.751,center,.012,.022,length+.008);
  box(gold,0,.751,center+side*length/2,width+.016,.022,.01);
  for(const end of [-1,1]){
   const x=.609*side,z=center+end*2.495;
   const leg=mesh(new T.LatheGeometry([[.074,0],[.077,.028],[.063,.04],[.05,.09],[.04,.21],[.05,.30],[.076,.37],[.062,.44],[.075,.52],[.075,.653]].map(v=>new T.Vector2(...v)),24),oak,x,0,z);
   for(const [r,y] of [[.077,.028],[.075,.37],[.076,.55]])mesh(new T.TorusGeometry(r,.005,6,28),gold,x,y,z).rotation.x=PI/2;
  }
 }
 const chair=makeChair(T),chairs=[];
 const seats=[1,0,2,5,4,3].map((id,n)=>[n<3?-1:1,seatCenters[id],id]);
 seats.forEach(([side,z,index])=>{
  const ch=chair.clone(),actor=makeSeated(T,index);
  for(const o of [ch,actor]){o.rotation.y=-side*PI/2;o.position.set(side*(width*.5+seatDepths[index]),0,z)}
  objects.add(ch);chairs.push(ch);cast.add(actor);cast.add(imprint(actor));
  shadowPlane(objects,ch.position.x,.006,z,.92,.84,.58);
 });
 const head=makeSeated(T,6);head.position.z=seatCenters[6];mark.add(head);mark.add(imprint(head));
 const ledger=makeLedger(T);ledger.position.set(0,top,-.967);ledger.rotation.y=PI;
 objects.add(ledger);shadowPlane(objects,0,top+.0004,-.967,.88,.65,.75);
 const dieContact=new T.Group();objects.add(dieContact);
 shadowPlane(dieContact,0,top+.0005,dieZ,.38,.29,.38);
 shadowPlane(dieContact,-.008,top+.00065,dieZ,.142,.10,.61);
 shadowPlane(dieContact,-.01,top+.00077,dieZ,.044,.037,.8);
 dieContact.visible=false;
 // All opaque surfaces are re-lit with untextured white plaster. Use
 // the original buffers, vertex occlusion and shadow casters, including A24.
 // The key falls off toward the far arches, leaving readable separation.
 let white=false;
 const swaps=[],plasters=new Map();
 function addPlaster(root){
  root.traverse(o=>{
   const m=o.material;
   if(!o.isMesh||!m||root!==die&&m.transparent&&m.opacity<.99)return;
   if(m.isMeshBasicMaterial&&root===hall){
    const mono=m.clone();mono.color.setHex(0xfefefe);swaps.push([o,m,mono,root]);return;
   }
   if(!m.isMeshStandardMaterial)return;
   const lantern=m.emissive?.r>0&&!m.emissiveMap&&root===hall;
   const id=[+m.vertexColors,m.side,+lantern].join('/');
   if(!plasters.has(id)){
    const clay=new T.MeshStandardMaterial({name:'白石膏',color:0xe4e4e4,roughness:.82,metalness:0,side:m.side,vertexColors:m.vertexColors});
    if(lantern)clay.emissive.setHex(0xf0f0f0);
    clay.onBeforeCompile=s=>{
     s.vertexShader='varying vec3 roomPoint;\n'+s.vertexShader.replace('#include <project_vertex>',
      '#include <project_vertex>\nvec4 roomPos=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nroomPos=instanceMatrix*roomPos;\n#endif\nroomPoint=(modelMatrix*roomPos).xyz;');
     s.fragmentShader='varying vec3 roomPoint;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 d=roomPoint-vec3(0.,1.40,.25);
      d.y*=1.10;
      float pool=1./(1.+.127*dot(d,d));
      outgoingLight=vec3(dot(outgoingLight,vec3(.2126,.7152,.0722)))*(.10+.9*pool)*mix(1.,.73,smoothstep(.28,.60,abs(normal.y))*(1.-smoothstep(.015,.105,abs(roomPoint.y-.765))))+totalEmissiveRadiance*.68;
      #include <opaque_fragment>`);
    };
    plasters.set(id,clay);
   }
   const clay=plasters.get(id);
   swaps.push([o,m,clay,root]);
   if(white)o.material=clay;
  });
 }
 let die=null;
 for(const g of [hall,objects,cast,mark])addPlaster(g);
 const ready=Promise.all([loadBagua(renderer),...room.reliefs]).then(([d])=>{die=d;addPlaster(die);die.position.z=dieZ;scene.add(die);dieContact.visible=true;renderer.shadowMap.needsUpdate=true;return d});
 const key=new T.DirectionalLight(),back=new T.DirectionalLight(),hemi=new T.HemisphereLight();
 key.position.set(-3.1,5.9,2.8);back.position.set(1.2,3.4,-3.1);
 scene.add(key,back,hemi);key.castShadow=true;
 Object.assign(key.shadow.camera,{left:-2.26,right:2.26,bottom:-2,top:2.8,near:2.1,far:13});
 key.shadow.camera.updateProjectionMatrix();key.shadow.bias=-.00018;key.shadow.normalBias=.003;key.shadow.intensity=.31;key.shadow.radius=4;key.shadow.mapSize.set(1536,1536);
 function light(mode,gi=true,allWhite=false){
  white=!!allWhite;
  for(const o of glows)o.visible=!white;
  const color=!white,side=mode==='side';
  for(const [o,original,plaster] of swaps)o.material=white?plaster:original;
  scene.background.setHex(white?0x303030:0x26252a);
  key.color.setHex(color?0xffe2c4:0xffffff);back.color.setHex(color?0xffb575:0xffffff);
  hemi.color.setHex(color?0xe1ebff:0xffffff);hemi.groundColor.setHex(color?0xffbe99:0xd5d5d5);
  key.position.set(side?6:-3.1,side?3:5.9,side?.6:2.8);
  key.intensity=side?2.55:color?2.24:1.96;back.intensity=side?1.85:color?2.55:2.14;
  hemi.intensity=gi?(side?.65:color?1.1:1.16):.19;
  scene.fog=new T.FogExp2(color?0x553136:0x676767,.029);
  renderer.shadowMap.needsUpdate=true;
 }
 function people(mode){cast.visible=mode!==0;mark.visible=mode===7;renderer.shadowMap.needsUpdate=true}
 light('soft');
 return {scene,ready,people,light,get die(){return die},get finish(){
  return {white,meshes:swaps.length,plaster:swaps.filter(([o,,p])=>o.material===p).length,
    die:swaps.filter(([o,,p,g])=>o.material===p&&g===die).length};
 }};
}
