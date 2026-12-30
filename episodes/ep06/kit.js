import * as T from 'three';

const tau=2*Math.PI;
export function seeded(seed=42){return ()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296)}
// Periodic fBm. Luminance and surface response are independent data maps.
function texels(kind){
 const n=512, wood=kind==='wood'||kind==='vertical', cloth=kind==='cloth', stone=kind==='stone';
 const rgb=new Uint8Array(n*n*4),data=new Uint8Array(n*n*4),rng=seeded(kind.charCodeAt(1));
 const noise=new Float32Array(n*n),fine=new Float32Array(n*n);
 for(let step=128;step>=1;step/=2){
  const m=n/step,g=new Float32Array(m*m),weight=Math.pow(step/128,.32);
  for(let j=0;j<g.length;j++)g[j]=rng()-.5;
  for(let i=0;i<n*n;i++){
   let x=(i%n)/step,y=(i>>9)/step,u=x|0,v=y|0,a=x-u,b=y-v;
   a=a*a*(3-2*a);b=b*b*(3-2*b);
   let u1=(u+1)%m,v1=(v+1)%m,h=(g[v*m+u]*(1-a)+g[v*m+u1]*a)*(1-b)+(g[v1*m+u]*(1-a)+g[v1*m+u1]*a)*b;
   noise[i]+=h*weight; if(step<=8)fine[i]+=h*.55;
  }
 }
 const byte=x=>Math.max(0,Math.min(255,x));
 const warp=new Float64Array(n),weft=new Float64Array(n);
 if(wood)for(let j=0;j<n;j++){warp[j]=1.2*Math.sin(tau*j/n*2);weft[j]=Math.sin(tau*j/n)}
 for(let i=0;i<n*n;i++){
  let x=i%n,y=i>>9,j=kind==='vertical'?x*n+y:i;
  if(kind==='vertical')[x,y]=[y,x];
  const v=noise[j],f=fine[j],a=wood?y+9*v+warp[x]+3*noise[(y>>1)*n+(x>>3)]*weft[y]:0;
  let p=.86+v*.17+f*.2,h=.5+v*.15+f*.24,r=.88-v*.15+f*.08;
  if(wood){
   const grain=Math.pow(.5+.5*Math.sin(tau*a*49/n),5),flaw=noise[(Math.floor(a+512)%512)*512+Math.floor(x/8)];
   p=.84+v*.19+f*.23-.22*grain+.13*flaw;
   const knot=Math.hypot((x-336)*.37,y-245+v*5);
   const ring=knot<52?(1-knot/52)**2*(.6+.42*Math.cos(knot*1.7+v)):0;
   p+=.041*Math.sin(tau*(a*11+x*.5)/512)-.39*ring;
   const fibre=noise[(Math.floor(a+512)%512)*512+((x>>2)+193)],bruise=Math.max(0,-v-.21);
   const split=Math.max(0,Math.abs(fibre)-.58)*Math.max(0,flaw+.33);
   p+=fibre*.122-.20*bruise-.44*split;
   h+=.10*flaw-.124*grain-.18*ring-.39*split;
   r=.746+grain*.096+f*.19+.12*ring-.19*v+.165*bruise;
  }else if(cloth){let thread=(x%4<2?1:-1)*(y%4<2?1:-1);p+=thread*.09;h+=thread*.22}
  else if(stone){const pit=Math.max(0,-f-.22),seam=Math.max(0,1.-Math.abs(v-f*.17)*58.);
   p-=pit*.13;h+=f*.21-.56*pit-.14*seam;r=.685+v*.52+f*.087+pit*.46}
  else if(kind==='bronze'){p=.91+v*.12+f*.14;h=.52+f*.09;r=.7+v*.34+f*.18}
  let c=i*4,oxide=0;
  rgb[c]=byte(255*p);rgb[c+1]=byte(255*p-2*v);rgb[c+2]=byte(255*p-7*v);rgb[c+3]=255;
  if(kind==='bronze'){
   const patina=Math.min(1,Math.max(0,(-v-.31+f*.29)*2.6));
   oxide=patina;rgb[c]=byte(rgb[c]*(1-patina*.62));rgb[c+1]=byte(rgb[c+1]+7*patina);
   rgb[c+2]=byte(rgb[c+2]+35*patina);r+=.42*patina;h-=.11*patina
  }
  data[c]=byte(h*255);data[c+1]=byte(r*255);data[c+2]=byte(255*(1-.83*oxide));data[c+3]=byte(255*h);
 }
 // Convert periodic heights to tangent normals. Red stores height and green
 // stores roughness independently, so wet patches stay smooth between pits.
 const packed=new Uint8Array(n*n*4);
 const strength=stone?1.13:wood?.94:cloth?.38:.56;
 const at=(x,y)=>data[4*((x&511)+(y&511)*512)]/255;
 for(let i=0;i<n*n;i++){
  const x=i&511,y=i>>9,b=i*4;
  const a=(at(x-1,y)-at(x+1,y))*strength,c=(at(x,y-1)-at(x,y+1))*strength;
  const s=127.49/Math.sqrt(1+a*a+c*c);
  packed[b]=128+a*s;packed[b+1]=128+c*s;packed[b+2]=128+s;packed[b+3]=255
 }
 // R = ambient occlusion from multi-scale valleys, G = roughness,
 // B = bare metal after oxidation, A = height for wet-film distortion.
 function valley(x,y,z,d){
  const row=(y<<11)+3,col=(x<<2)+3;
  const sum=data[row+((x+d&511)<<2)]+data[row+((x-d&511)<<2)]+
    data[col+((y+d&511)<<11)]+data[col+((y-d&511)<<11)];
  return Math.max(0,sum*.25-z)/(1+.24*d)
 }
 for(let i=0;i<n*n;i++){
  const x=i&511,y=i>>9,z=data[4*i+3];
  const occlusion=valley(x,y,z,1)+valley(x,y,z,4)+valley(x,y,z,13);
  data[i*4]=byte(Math.max(139,255-occlusion*1.32))
 }
 return {rgb,data,packed}
}
// Only transfer typed arrays. Textures, space and object state have one
// owner on the main thread. The fallback uses the identical seed and math.
export async function prepareSurfaces(notify){
 const all=['wood','stone','bronze','vertical','cloth','paper'],queue=all.slice(),out={};
 let complete=0,url;
 const done=(key,planes)=>{out[key]=planes;notify(++complete,all.length)};
 try{
  if(typeof Worker!=='undefined'){
   const source='const tau=2*Math.PI;\n'+seeded.toString()+'\n'+texels.toString()+
    '\nself.onmessage=e=>{const a=texels(e.data);postMessage(a,[a.rgb.buffer,a.data.buffer,a.packed.buffer])}';
   url=URL.createObjectURL(new Blob([source],{type:'text/javascript'}));
   const start=async()=>{
    let worker;
    try{
     worker=new Worker(url);
     while(queue.length){
      const key=queue.shift();
      const planes=await new Promise((resolve,reject)=>{
       worker.onmessage=e=>resolve(e.data);
       worker.onerror=e=>{e.preventDefault();reject(new Error('worker unavailable'))};
       worker.onmessageerror=reject;
       worker.postMessage(key)
      });
      done(key,planes)
     }
    }catch{/* Offline browser disabled worker creation. Fill missing maps below. */}
    finally{worker?.terminate()}
   };
   await Promise.all(Array.from({length:navigator.hardwareConcurrency>=4?2:1},start))
  }
 }finally{if(url)URL.revokeObjectURL(url)}
 for(const key of all)if(!out[key]){
  await new Promise(resolve=>setTimeout(resolve,9));done(key,texels(key))
 }
 return out
}
function surface(kind,planes=texels(kind)){
 const {rgb,data,packed}=planes,n=512,wood=kind==='wood'||kind==='vertical',cloth=kind==='cloth',stone=kind==='stone';
 function make(arr,c=false){
  let t=new T.DataTexture(arr,n,n); t.wrapS=t.wrapT=T.RepeatWrapping;
  t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.anisotropy=c?4:1;
  if(c)t.colorSpace=T.SRGBColorSpace;t.needsUpdate=true;return t
 }
 const map=make(rgb,true),d=make(data);
 const normalMap=make(packed);
 return {map,normalMap,aoMap:d,roughnessMap:d,bumpScale:stone?.012:wood?.004:cloth?.001:.0017}
}
export function kit(root,planes={}){
 const textures={},materials=new Map(),geo=new Map(),lamps=[];
 const texture=kind=>textures[kind]??=surface(kind,planes[kind]);
 function mat(color,roughness=.72,metalness=0,kind=''){
  const key=[color,roughness,metalness,kind].join('_');
  if(!materials.has(key))materials.set(key,new T.MeshStandardMaterial({color,roughness,metalness,...(kind?texture(kind):null)}));
  return materials.get(key)
 }
 function lit(color,intensity=1){
  let key='L'+color+'_'+intensity;
  if(!materials.has(key))materials.set(key,new T.MeshBasicMaterial({color:new T.Color(color).multiplyScalar(intensity)}));
  return materials.get(key)
 }
 function place(o,p,x,y,z){p.add(o);o.position.set(x,y,z);return o}
 const group=(p=root,x=0,y=0,z=0)=>place(new T.Group(),p,x,y,z);
 function mesh(p,m,x,y,z,key,make,a,b,c){
  if(!geo.has(key))geo.set(key,make());
  const o=place(new T.Mesh(geo.get(key),m),p,x,y,z);o.scale.set(a,b,c);return o
 }
 const box=(p,m,x,y,z,w,h,d)=>mesh(p,m,x,y,z,'box',()=>new T.BoxGeometry(),w,h,d);
 const ball=(p,m,x,y,z,a,b,c,n=12)=>mesh(p,m,x,y,z,'s'+n,()=>new T.SphereGeometry(1,n,Math.max(5,n>>1)),a,b,c);
 function cyl(p,m,x,y,z,r,b,h,n=12){
  let q=Math.max(r,b)||1;
  return mesh(p,m,x,y,z,'c'+[r/q,b/q,n],()=>new T.CylinderGeometry(r/q,b/q,1,n),q,h,q)
 }
 function ring(p,m,x,y,z,r,t,n=24){return mesh(p,m,x,y,z,'t'+[t/r,n],()=>new T.TorusGeometry(1,t/r,6,n),r,r,r)}
 function rod(p,m,a,b,r,n=8){
  const v=new T.Vector3().fromArray(b).sub(new T.Vector3().fromArray(a));
  const o=cyl(p,m,(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2,r,r,v.length(),n);
  o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.normalize());return o
 }
 function label(p,text,x,y,z,w,h,fg='#ffe3aa',bg='transparent'){
  const canvas=document.createElement('canvas'), c=canvas.getContext('2d',{willReadFrequently:true});
  canvas.width=Math.min(1536,Math.max(128,Math.ceil(512*w/Math.max(w,h)),text.length*90));canvas.height=Math.min(1536,Math.round(canvas.width*h/w));
  c.fillStyle=bg;c.fillRect(0,0,canvas.width,canvas.height);c.fillStyle=fg;c.textAlign='center';c.textBaseline='middle';
  const lines=h>w*1.25?[...text]:text.split('\n'),l=canvas.height/lines.length;
  c.font='700 '+Math.floor(l*.82)+'px "Noto Serif CJK SC","Songti SC",serif';
  lines.forEach((s,i)=>c.fillText(s,canvas.width/2,l*(i+.5),canvas.width*.94));
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
  return place(new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,side:T.DoubleSide})),p,x,y,z)
 }
 const gl=document.createElement('canvas');gl.height=gl.width=128;
 let ctx=gl.getContext('2d',{willReadFrequently:true}),g=ctx.createRadialGradient(64,64,0,64,64,64);
 [1,.6,.27,.135,.065,.03,0].forEach((v,i)=>g.addColorStop([0,.09,.2,.35,.52,.74,1][i],'rgba(255,255,255,'+v+')'));ctx.fillStyle=g;ctx.fillRect(0,0,128,128);
 const halo=new T.CanvasTexture(gl);
 function glow(p,x,y,z,size,color='#ff983e',opacity=.4){
  let o=place(new T.Sprite(new T.SpriteMaterial({map:halo,color,depthWrite:false,opacity,transparent:true,blending:T.AdditiveBlending})),p,x,y,z);
  o.scale.set(size,size,1);return o
 }
 function batch(){
  root.updateMatrixWorld(true);
  const sets=new Map();
  function visit(o){
   if(o.userData.live||!o.visible)return;
   if(o.isMesh&&!o.isInstancedMesh&&!Array.isArray(o.material)&&!o.material.transparent){
    let key=[o.geometry.id,o.material.id,Math.floor(o.matrixWorld.elements[12]/16)].join(':');
    if(!sets.has(key))sets.set(key,[]);sets.get(key).push(o)
   }
   for(const ch of o.children)visit(ch)
  }
  visit(root);
  for(const row of sets.values()){
   if(row.length<2)continue;
   const m=new T.InstancedMesh(row[0].geometry,row[0].material,row.length);
   row.forEach((o,i)=>{
    m.setMatrixAt(i,o.matrixWorld);
    if(o.material.isMeshStandardMaterial){
     const e=o.matrixWorld.elements,q=Math.sin(e[12]*52.71+e[13]*91.64+e[14]*23.7);
     m.setColorAt(i,new T.Color(1+.048*q,1+.039*q,1+.034*q))
    }
    o.removeFromParent()});root.add(m);
  }
  root.traverse(o=>{if(o.isMesh&&!o.material.transparent&&!o.material.isMeshBasicMaterial){// Respect authored distant facade exclusions. Tiny loose objects
    // receive contact shading without consuming shadow-map resolution.
    if(o.name==='远巷'||o.material.userData.quay)return;
    if(!o.geometry.boundingSphere)o.geometry.computeBoundingSphere();
    o.castShadow=o.isInstancedMesh||o.geometry.boundingSphere.radius*o.matrixWorld.getMaxScaleOnAxis()>.031;o.receiveShadow=true}})
 }
 return {T,texture,root,group,box,cyl,ball,rod,ring,mat,lit,label,glow,lamps,batch,halo}
}
