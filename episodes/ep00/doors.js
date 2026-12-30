// Three independent pairs of solid bronze leaves. The relief maps are trimmed details,
// never the room image. Hinge, light, medallion and lintel states are separate.
const PI=Math.PI;
export const artworks=['main','museum','garden','seal'];
const pending=[],reliefJobs=[];
let prepared=0;
export const reliefCount=()=>prepared;
// The light pass samples the original colour maps only. Keep their full
// resolution. Generate displacement once, just before the first lit draw.
export function prepareRelief(){
 while(reliefJobs.length){
  const build=reliefJobs.pop();
  try{build();prepared++}catch(e){console.warn('门雕细节生成失败，保留彩色图',e)}
 }
}
export const readyArt=()=>Promise.all(pending);
export function mountDoors(K,root){
 const {T,group,mat,mesh,cyl,box,rod,ring,ball,light,glow,tex}=K,
 bronze=mat('door bronze',0x775141,.42,.65,'metal'),edge=mat('brushed edge',0xc58c59,.29,.79,'metal'),
 black=mat('burnished iron',0x28191a,.36,.52,'metal'), red=mat('inner door',0x571f1b,.66,.22,'wood'),
 gold=mat('inlay',0xe5b172,.29,.68), doors={}, slotLights=[];
 const relief={};
 for(const name of artworks){
  let loaded,failed;
  const wait=new Promise((resolve,reject)=>{loaded=resolve;failed=reject});
  const map=new T.TextureLoader().load(new URL('./art/'+name+'.webp',import.meta.url).href,loaded,undefined,()=>failed(Error('贴图读取失败 '+name)));
  map.anisotropy=K.compact?2:8;map.colorSpace=T.SRGBColorSpace;
  const m=relief[name]=new T.MeshStandardMaterial({map,color:new T.Color(1.61,1.47,1.46),roughness:.47,metalness:.31,emissiveMap:map,emissive:0xeadfcd,emissiveIntensity:.24});
  pending.push(wait.then(()=>reliefJobs.push(()=>{
    const {width:w,height:h}=map.image;
    // Build a linear micro-relief map from the metal luminance. Clamp hot baked highlights.
    const detail=tex(w,h,c=>{
     c.drawImage(map.image,0,0);const px=c.getImageData(0,0,w,h),a=px.data;
     for(let i=0;i<a.length;i+=4){const y=Math.min(218,(a[i]*.36+a[i+1]*.53+a[i+2]*.11)*1.35);a[i]=a[i+1]=a[i+2]=y}
     c.putImageData(px,0,0);
    });detail.colorSpace=T.NoColorSpace;
    m.bumpMap=detail;m.bumpScale=name==='seal'?.012:.024;
    m.displacementMap=detail;m.displacementScale=name==='seal'?.018:.041;m.needsUpdate=true;
  })));
 }
 function extrusion(parent,material,pts,depth,z,bevel=.016){
  const s=new T.Shape(pts.map(p=>new T.Vector2(...p)));s.closePath();
  return mesh(parent,new T.ExtrudeGeometry(s,{depth,bevelEnabled:!!bevel,bevelSegments:2,bevelSize:bevel,bevelThickness:bevel}),material,0,0,z);
 }
 for(const [name,X,Z,rot,r,h] of [['main',0,-15.5,0,2.4,5.6],['garden',-11,0,PI/2,2.1,5],['museum',11,0,-PI/2,2.1,5]]){
  const g=group(root,X,0,Z,rot),main=name==='main',leaves=[];
   g.name='portal-'+name;
  const garden=name==='garden',bolts=[];
  const spring=h-r*.98;
  // Both sides share the same line of bronze across the floor.
  let seam,spill;
  if(!main){
   const sill=mat('sill '+name,garden?0xb2ab8e:0x344850,.32,.15,'stone',3);
   box(g,sill,0,.005,-.13,r*2,.01,.57);
   for(const z of [-.398,-.32,.06,.137])box(g,edge,0,.012,z,4.17,.004,.016);
   for(let i=-12;i<=12;i++){
    const a=i*.166;
    if(garden)ball(g,gold,a,.012,-.13,.037,.0035,.104,8).rotation.y=(i%2?.41:-.41);
    else box(g,gold,a,.012,-.13,.018,.005,i%3?.112:.244)
   }
   const hue=garden?0xffde91:0x92defd;
   const glowMat=new T.MeshBasicMaterial({color:hue,transparent:true,opacity:0,depthWrite:false,blending:T.AdditiveBlending});
   seam=box(g,glowMat,0,2.41,-.156,.014,4.75,.455);
   const beams=tex(96,192,c=>{
    for(let j=0;j<192;j++){
     const k=j/192,g=c.createLinearGradient(0,0,96,0),v=(1-k)**2;
     g.addColorStop(0,'rgba(255,255,255,0)');g.addColorStop(.15,'rgba(255,255,255,'+v*.74+')');
     g.addColorStop(.48,'rgba(255,255,255,'+v+')');g.addColorStop(.85,'rgba(255,255,255,'+v*.74+')');
     g.addColorStop(1,'rgba(255,255,255,0)');c.fillStyle=g;c.fillRect(0,j,96,1)
    }
   });
   spill=mesh(g,new T.PlaneGeometry(1,4.45),new T.MeshBasicMaterial({map:beams,color:hue,transparent:true,opacity:0,blending:T.AdditiveBlending,depthWrite:false}),0,.016,2.22);
   spill.rotation.x=-PI/2;
  }
  // Smooth pointed arch, tip at (0,h), jamb at (±r,spring).
  function point(u,i,d=0){const t=u*PI*.5;return [i*(r+d)*Math.cos(t),spring+(r*.98+d)*Math.sin(t)*(1-.18*Math.cos(t))]}
  const arc=(i,d=0,n=32)=>Array.from({length:n+1},(_,k)=>point(k/n,i,d));
  for(const i of [-1,1]){
   extrusion(g,mat("reveal",0x6c211c,.61,.06,"marble",2),[[0,h+.05],[i*r,h+.05],...arc(i)],.32,-.32,0);
   extrusion(g,bronze,[[i*r,.01],...arc(i),...arc(i,.71).reverse(),[i*(r+.71),.01]],.21,-.08);
   for(const [d,w,m] of [[.02,.054,black],[.08,.024,edge],[.18,.048,black],[.24,.018,gold],[.58,.03,black],[.63,.021,edge],[.72,.063,black]]){
    const p=[[i*(r+d),0],...arc(i,d)].map(([x,y])=>new T.Vector3(x,y,.17));
    const path=new T.CurvePath();
    // Straight immutable arch segments have exact lengths. Avoid sampling
    // every segment 200 times when building the trim's arc length table.
    for(let j=1;j<p.length;j++){
     const line=new T.LineCurve3(p[j-1],p[j]),len=p[j-1].distanceTo(p[j]);
     line.getLength=()=>len;path.add(line);
    }
    mesh(g,new T.TubeGeometry(path,K.compact?36:78,w,K.compact?4:8),m);
   }
   for(let k=0;k<23;k++){
    const t=k/23,d=.41+.044*Math.sin(t*PI*8);
    const [x,y]=t<.42?[i*(r+d),spring*t/.42]:point((t-.42)/.58,i,d);
    const petal=ball(g,edge,x,y,.155,.044,.118,.023,10);petal.rotation.z=i*(t*1.18+(k%2?.61:-.61));
    ball(g,black,x+i*.075,y,.166,.027,.027,.015,8)
   }
   const hinge=group(g,i*r,0,-.174);hinge.userData.live=true;leaves.push([hinge,i]);
   const leaf=group(hinge,-i*r,0,0);
   extrusion(leaf,red,[[i*.009,.024],[i*(r-.027),.024],...arc(i,-.027).map(([x,y])=>[x+i*.006,y-.016])],.316,-.158,.009);
   // Tessellated relief supports shallow displacement under raking light.
   const rows=K.compact?8:86,cols=K.compact?26:52,geo=new T.PlaneGeometry(1,1,cols,rows),p=geo.attributes.position,uv=geo.attributes.uv;
   for(let b=0;b<=rows;b++)for(let a=0;a<=cols;a++){
    const x=i*((i===1?a:cols-a)/cols*(r-.04)+.009),v=1-b/rows;
    const y=.022+(point(Math.acos(Math.abs(x)/r)*2/PI,i)[1]-.046)*v,j=b*(cols+1)+a;
    p.setXYZ(j,x,y,.172);uv.setXY(j,.5+x/(2*r),y/h);
   }
   mesh(leaf,geo,relief[name]);
   for(const side of [-1,1]){
    box(leaf,bronze,i*.05,h*.492,.182*side,.058,h*.973,.052);
    box(leaf,edge,i*r*.5,.098,.189*side,r-.072,.038,.033);
    for(let j=0;j<12;j++)ball(leaf,edge,i*.053,.25+j*(h-.56)/11,.217*side,.018,.018,.015,8);
    for(let y of [.47,1.86,2.46]){
     box(leaf,black,i*(r-.36),y,side*.19,.68,.068,.035);
     cyl(leaf,edge,i*(r-.05),y,side*.15,.057,.057,.21,12)
    }
   }
   if(!main){
    // Solid reverse face, hardware at hand height and sliding brass bolts.
    const rear=mesh(leaf,geo,relief[name]);rear.rotation.y=PI;rear.scale.x=-1;
    for(const dir of [-1,1]){
     const x=i*.173;
     rod(leaf,gold,[x,1.03,.283*dir],[x,1.59,.283*dir],.03);
     for(let y of [1.03,1.59]){
      rod(leaf,bronze,[x,y,.176*dir],[x,y,.287*dir],.048);
      ring(leaf,edge,x,y,.229*dir,.065,.012,20);
     }
     const bolt=group(leaf,0,0,0);bolt.userData.live=true;bolts.push([bolt,i]);
     rod(bolt,edge,[i*.006,.795,dir*.245],[i*.46,.795,dir*.245],.026);
     for(const a of [.23,.47])box(leaf,bronze,i*a,.795,dir*.238,.068,.101,.094)
    }
   }
  }
  let seal;
  if(main){
   seal=group(g,0,2.37,.151);seal.userData.live=true;
    seal.scale.setScalar(1.21);const cap=cyl(seal,bronze,0,0,.07,1.278,1.278,.145,96);cap.rotation.x=PI/2;
   const disc=new T.RingGeometry(.001,1.254,K.compact?64:160,K.compact?3:48);const a=disc.attributes.uv,b=disc.attributes.position;
   for(let j=0;j<b.count;j++)a.setXY(j,.5+b.getX(j)/2.508,.5+b.getY(j)/2.508);
   mesh(seal,disc,relief.seal,0,0,.147);
   for(let radius of [1.27,1.235,.723,.364])ring(seal,edge,0,0,.156,radius,.015,96);
   for(let k=-3;k<=3;k++){
    const x=k*.6,y=h+1.04-.24*(k/3)**2;
    const s=group(g,x,y,.14);
    const cup=cyl(s,black,0,0,-.025,.183,.183,.17,12);cup.rotation.x=PI/2;
    ring(s,edge,0,0,.069,.148,.026,12);
    const mat=new T.MeshStandardMaterial({color:0x3c2621,roughness:.43,metalness:.3});
    mesh(s,new T.CircleGeometry(.125,20),mat,0,0,.066);slotLights.push(mat);
    if(k<3)rod(g,edge,[x,y,.14],[x+.6,h+1.04-.24*((k+1)/3)**2,.14],.018);
   }
   const plaque=tex(1024,256,c=>{
    c.fillStyle='#29191a';c.fillRect(0,0,1024,256);c.strokeStyle='#e8bb79';c.lineWidth=7;c.strokeRect(14,14,996,228);
    c.fillStyle='#ebc385';c.font='bold 63px serif';c.textAlign='center';c.fillText('七局须走完',512,102);c.font='44px serif';c.fillText('归途资格  ·  未达标',512,184);
   });
   box(g,bronze,3.06,1.38,.365,1.22,.34,.09);
   mesh(g,new T.PlaneGeometry(1.18,.302),new T.MeshBasicMaterial({map:plaque}),3.06,1.38,.414);
   box(g,black,0,3,-4.04,5.7,6,.24);
   for(const i of [-1,1])box(g,bronze,i*2.45,3,-2,.16,6,4);
   box(g,black,0,-.14,-2,5.2,.28,4);
   box(g,black,0,5.78,-2,5.2,.3,4);
   light(g,0,3,-2,0xffb767,14,6);
  }
  for(const i of [-1,1])light(g,i*(r+.51),2.6,1.29,0xffb073,8,5.4);
  doors[name]=v=>{
   const u=main?Math.max(0,(v-.31)/.69):Math.max(0,(v-.095)/.905);
   if(!main){
    const released=Math.min(1,v/.095);
    for(const [bolt,i] of bolts)bolt.position.x=.18*i*released;
    seam.material.opacity=.88*released*Math.max(0,1-u*18);
    spill.material.opacity=(garden?.23:.155)*released;
    spill.scale.x=.08+4.78*Math.sin(u*1.52);
   }
   if(seal)seal.position.y=2.37+Math.min(1,v/.31)*4.67;
   leaves.forEach(([hinge,i])=>hinge.rotation.y=-i*u*PI*.49)
  };
 }
 doors.slots=n=>slotLights.forEach((s,i)=>{s.emissive.setHex(i<n?0xffa340:0);s.emissiveIntensity=2});
 return doors
}
