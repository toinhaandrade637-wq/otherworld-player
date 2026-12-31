(function(){
"use strict";
// Hero counters: genuinely localized finish in the actual top plane, one independent set of PBR channels.
// The case/pads are where the specific prop contacts the metal, not random repeated grime.
window.EP07LocalMetalFinish=function(T,opt={}){
 if(window.EP07BootStatus?.device==='canvas-cpu'){
  const m=new T.MeshStandardMaterial({name:'Hero.counter_alloy_local',color:opt.width<.3?0x4c5853:0x818681,metalness:.55,roughness:.63});
  m.userData.localFinish=true;return m;
 }
 const N=256,w=opt.width||1.7,d=opt.depth||.9,pads=opt.pads||[],n=N*N,C=new Uint8Array(n*4),R=new Uint8Array(n*4),M=new Uint8Array(n*4),Q=new Uint8Array(n*4),H=new Float32Array(n);
 let seed=opt.seed||7211;const h=(i,j)=>{let a=Math.imul(i,374761393)^Math.imul(j,668265263)^seed;a=Math.imul(a^(a>>>13),1274126177);return ((a^(a>>>16))>>>0)/4294967295;},cl=(a,b=0,c=1)=>Math.max(b,Math.min(c,a)),sm=(a,b,x)=>{let t=cl((x-a)/(b-a));return t*t*(3-2*t)};
 const vnoise=(x,y,f)=>{x*=f;y*=f;let ix=Math.floor(x),iy=Math.floor(y),u=x-ix,v=y-iy;u=u*u*(3-2*u);v=v*v*(3-2*v);return (1-v)*((1-u)*h(ix,iy)+u*h(ix+1,iy))+v*((1-u)*h(ix,iy+1)+u*h(ix+1,iy+1))};
 for(let y=0;y<N;y++)for(let x=0;x<N;x++){
  let u=x/(N-1),v=y/(N-1),X=(u-.5)*w,Y=(v-.5)*d,i=y*N+x,k=4*i;
  let m=vnoise(u,v,8),f=vnoise(u,v,61),grain=h(x,y),front=sm(.70,.99,v)*sm(.06,.24,u)*(1-sm(.76,.97,u)),edge=1-sm(0,.028,Math.min(u,v,1-u,1-v)),rub=front*.56+edge*.34;
  for(const p of pads){let dx=(X-p.x)/(p.rx||.09),dy=(Y-p.y)/(p.ry||.09);rub=Math.max(rub,(1-sm(.55,1.45,Math.hypot(dx,dy)))*(p.amount??.36));}
  const corros=sm(.65,.91,m*.64+f*.36)*(.20+.35*sm(.05,0,Math.min(u,v,1-u,1-v)))*(1-rub);
  let base=118+9*m+3*grain+8*rub-19*corros;
  C[k]=cl(base+8*corros,0,255);C[k+1]=cl(base+4-4*corros,0,255);C[k+2]=cl(base+3-9*corros,0,255);C[k+3]=255;
  const rr=cl(.59+.10*(m-.5)+.035*(f-.5)-.25*rub+.24*corros),metal=cl(1-corros*.92);
  R[k]=R[k+1]=R[k+2]=rr*255;R[k+3]=255;M[k]=M[k+1]=M[k+2]=metal*255;M[k+3]=255;H[i]=.035*f+.018*grain-.022*corros;
 }
 const at=(x,y)=>H[cl(y,0,N-1)*N+cl(x,0,N-1)];for(let y=0;y<N;y++)for(let x=0;x<N;x++){let dx=(at(x+1,y)-at(x-1,y))*2,dy=(at(x,y+1)-at(x,y-1))*2,l=Math.hypot(dx,dy,1),k=4*(x+y*N);Q[k]=127.5*(1-dx/l);Q[k+1]=127.5*(1-dy/l);Q[k+2]=127.5*(1+1/l);Q[k+3]=255;}
 const tex=(data,srgb)=>{let t=new T.DataTexture(data,N,N,T.RGBAFormat);t.colorSpace=srgb?T.SRGBColorSpace:T.NoColorSpace;t.wrapS=t.wrapT=T.ClampToEdgeWrapping;t.offset.set(.5,.5);t.repeat.set(1/w,1/d);t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.anisotropy=4;t.needsUpdate=true;return t;};
 const mm=new T.MeshStandardMaterial({name:'Hero.counter_alloy_local',map:tex(C,true),roughnessMap:tex(R,false),metalnessMap:tex(M,false),normalMap:tex(Q,false),roughness:1,metalness:1,normalScale:new T.Vector2(.40,.40)});mm.userData.localFinish=true;return mm;
};
// Local marine-metal material atlas; normalized UV, NOT the generic tiled brass
// pass. Bronze oxide is dielectric, clean rubs are conductive, and marks follow
// water exposure, seams, edges and handling. All channels independently authored.
window.EP07SleeveFinish=function(T,kind='sleeve',seed=19){
 if(window.EP07BootStatus?.device==='canvas-cpu'){
  const copper=kind==='sleeve',m=new T.MeshStandardMaterial({name:copper?'Hero.sleeveLocal':'Hero.silverLocal',color:copper?0x937554:0xc4c0b5,metalness:.85,roughness:.50});
  m.userData.localFinish=true;return m;
 }
 const W=256,H=128,n=W*H,C=new Uint8Array(n*4),R=new Uint8Array(n*4),M=new Uint8Array(n*4),N=new Uint8Array(n*4);
 const cl=x=>Math.max(0,Math.min(1,x)),sm=(a,b,x)=>{let t=cl((x-a)/(b-a));return t*t*(3-2*t)},hash=(x,y)=>{let h=Math.imul(x+seed,73856093)^Math.imul(y+23,19349663);h=Math.imul(h^(h>>>13),1274126177);return ((h^(h>>>16))>>>0)/4294967295};
 function noise(u,v,a,b){let x=u*a,y=v*b,ix=Math.floor(x),iy=Math.floor(y),f=x-ix,g=y-iy;f=f*f*(3-2*f);g=g*g*(3-2*g);let a0=hash(ix%a,iy),a1=hash((ix+1)%a,iy),b0=hash(ix%a,iy+1),b1=hash((ix+1)%a,iy+1);return (a0+(a1-a0)*f)*(1-g)+(b0+(b1-b0)*f)*g}
 const skin=new Float32Array(n),copper=kind==='sleeve';let stats={oxide:0,metal:0,roughness:0};
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){let u=x/(W-1),v=y/(H-1),i=y*W+x,k=i*4;
  let cloud=noise(u,v,9,7)*.55+noise(u,v,27,17)*.29+noise(u,v,59,51)*.16;
  // Assembly seam and lower salt/wetting zone. Top lip / polished bands wear back to metal.
  let edge=1-sm(.015,.10,Math.min(v,1-v)),seam=1-sm(.006,.039,Math.min(u,1-u)),
      flow=noise(u,v,43,4),grain=hash(x,y),machining=noise(u,v,73,4);
  let rub=copper?Math.max(edge*.68,(1-sm(.04,.13,Math.abs(v-.50)))*(.18+.42*noise(u,.5,5,2))):.70+.20*noise(u,v,2,5),
      ox=copper?sm(.40,.76,cloud+.21*(1-sm(.06,.29,v))+.14*seam+.10*flow)*(1-rub):sm(.55,.82,cloud)*.10,
      salt=copper?sm(.55,.81,flow)*sm(.03,.24,.31-v)*ox*.42:0;
  let base=copper?[115,98,78]:[156,163,164],oxide=copper?[75,80,72]:[75,82,82],
      shade=(machining-.5)*12+(grain-.5)*7;
  for(let j=0;j<3;j++)C[k+j]=Math.max(0,Math.min(255,(1-ox)*base[j]+ox*oxide[j]+salt*(copper?29:58)+rub*(copper?13:29)+shade));
  C[k+3]=255;let rough=cl((copper?.46:.36)+ox*.43-rub*.18+(cloud-.5)*.10),metal=cl(1-ox*.96-salt*.66);
  R[k]=R[k+1]=R[k+2]=rough*255;M[k]=M[k+1]=M[k+2]=metal*255;R[k+3]=M[k+3]=255;
  skin[i]=(grain-.5)*.018+(machining-.5)*.021+ox*.020+salt*.013;
  stats.oxide+=ox;stats.metal+=metal;stats.roughness+=rough;
 }
 const height=(x,y)=>skin[Math.max(0,Math.min(H-1,y))*W+(x+W)%W];
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){let i=y*W+x,k=i*4,dx=(height(x+1,y)-height(x-1,y))*3,dy=(height(x,y+1)-height(x,y-1))*3,l=Math.hypot(dx,dy,1);N[k]=127.5*(1-dx/l);N[k+1]=127.5*(1-dy/l);N[k+2]=127.5*(1+1/l);N[k+3]=255}
 function tex(data,srgb){let t=new T.DataTexture(data,W,H,T.RGBAFormat);t.colorSpace=srgb?T.SRGBColorSpace:T.NoColorSpace;t.wrapS=T.RepeatWrapping;t.wrapT=T.ClampToEdgeWrapping;t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.anisotropy=4;t.needsUpdate=true;return t}
 const m=new T.MeshStandardMaterial({name:copper?'Hero.sleeveLocal':'Hero.silverLocal',map:tex(C,true),normalMap:tex(N,false),roughnessMap:tex(R,false),metalnessMap:tex(M,false),color:0xffffff,metalness:1,roughness:1,normalScale:new T.Vector2(.37,.37),envMapIntensity:1.0});
 m.userData.localFinish=true;m.userData.finishStats=Object.fromEntries(Object.entries(stats).map(([k,v])=>[k,v/n]));return m;
};
window.upgradeShipProps=function(ctx,shipObj){
 const T=ctx.THREE||window.THREE, ship=shipObj.group||shipObj, old=ship.getObjectByName("ship.upper.aft_key_station");
 if(!old)throw Error("hero: missing ship.upper.aft_key_station");
 const outer=old.parent, originalTransform={position:old.position.clone(),quaternion:old.quaternion.clone(),scale:old.scale.clone()};outer.remove(old);
 const hero=new T.Group();hero.name="ship.upper.aft_key_station";hero.position.copy(originalTransform.position);hero.quaternion.copy(originalTransform.quaternion);hero.scale.copy(originalTransform.scale);outer.add(hero);
 let state=884421;function rand(){state=(1664525*state+1013904223)>>>0;return state/4294967296;}
 function material(color,roughness,metalness,extra={}){return new T.MeshStandardMaterial({color,roughness,metalness,...extra});}
 function paintedTexture(kind){
  if(ctx.renderer?.isSoftware38){
   // Preserve the shared sequence for all 18 physical cabinet marks.
   const extra={bronze:180*5,edge:180*5,steel:720*4,wood:180*2,blue:350*4};
   for(let i=0,n=18000*6+(extra[kind]||0);i<n;i++)rand();
   return null;
  }
  if(typeof document==="undefined")return null;
  let cvs=document.createElement("canvas");cvs.width=cvs.height=512;let c=cvs.getContext("2d");
  const bases={bronze:"#7f7052",steel:"#a7aaab",blue:"#80969d",wood:"#504235",paper:"#d5d0c3",edge:"#c0ab7d"};c.fillStyle=bases[kind]||"#838383";c.fillRect(0,0,512,512);
  for(let i=0;i<18000;i++){let x=rand()*512,y=rand()*512,v=rand(),r=kind==="wood"?1+rand()*13:.7+rand()*2.9;
   c.fillStyle=v<.52?'rgba(18,20,17,'+(rand()*.10)+')':'rgba(223,220,205,'+(rand()*.16)+')';c.fillRect(x,y,r,.5+rand()*2.4);}
  if(kind==="bronze"||kind==="edge"){for(let i=0;i<180;i++){let x=rand()*512,y=rand()*512,r=1+rand()*9;c.fillStyle='rgba(44,90,78,'+(rand()*.10)+')';c.beginPath();c.ellipse(x,y,r,r*.75,rand()*6,0,6.29);c.fill();}}
  if(kind==="steel"){for(let i=0;i<720;i++){let x=rand()*512,y=rand()*512;c.strokeStyle="rgba(235,238,237,.14)";c.lineWidth=.4;c.beginPath();c.moveTo(x,y);c.lineTo(x+5+rand()*56,y+.12+rand()*.8);c.stroke();}}
  if(kind==="blue"){for(let i=0;i<350;i++){let x=rand()*512,y=rand()*512,r=.8+rand()*3;c.fillStyle="rgba(105,65,37,.14)";c.beginPath();c.ellipse(x,y,r,r*.60,rand()*6,0,6.29);c.fill();}}
  if(kind==="wood"){for(let i=0;i<180;i++){let y=rand()*512;c.strokeStyle='rgba(19,14,10,.17)';c.lineWidth=.6+rand()*.9;c.beginPath();c.moveTo(0,y);for(let x=0;x<512;x+=32)c.lineTo(x,y+3*Math.sin(x*.04+i));c.stroke();}}
  let tx=new T.CanvasTexture(cvs);tx.colorSpace=T.SRGBColorSpace;tx.wrapS=tx.wrapT=T.RepeatWrapping;tx.anisotropy=8;return tx;
 }
 const tex={};for(let k of ["bronze","steel","blue","wood","paper","edge"])tex[k]=paintedTexture(k);
 const M={
  bronze:material(0x8b7958,.48,.47,tex.bronze?{map:tex.bronze,color:0xe9ddc8}:{}),
  edge:material(0xc0aa79,.34,.52,tex.edge?{map:tex.edge,color:0xf3e9d6}:{}),
  cavity:material(0x3e4238,.73,.31),patina:material(0x46564a,.71,.32),
  steel:material(0xccd0d1,.36,.48,tex.steel?{map:tex.steel,color:0xf6f6f6}:{}),
  steelDark:material(0x596464,.69,.24),charcoal:material(0x242b28,.76,.20),
  blue:material(0x83979c,.69,.08,tex.blue?{map:tex.blue,color:0xf5f5ef}:{}),
  blueDark:material(0x56686b,.72,.11),rust:material(0x785741,.80,.16),
  paper:material(0xd8d5c7,.95,0,tex.paper?{map:tex.paper,color:0xf6f3e9}:{}),paperEdge:material(0xbab7a8,.96,0),
  cover:material(0x6c756f,.90,.01),binding:material(0x73655c,.94,.01),
  wood:material(0x6b5944,.86,.02,tex.wood?{map:tex.wood,color:0xe1c6a8}:{}),eye:material(0x211d18,.16,.10),iris:material(0x96703b,.26,.18)
 };
 // Material identity tags let the shared physical pipeline retain the intended metal and wood distinctions.
 M.blue.name='EP07 hero painted steel';M.blueDark.name='EP07 dark paint';M.steel.name='EP07 steel';M.steelDark.name='EP07 steel dark';M.bronze.name='EP07 bronze';M.edge.name='EP07 brass';M.wood.name='EP07 solid wood';M.rust.name='EP07 rust';M.bronze.color.set(0x8b7958);M.edge.color.set(0xb39a64);
 // Die-cast bronze, polished bearing rims and nonconductive oxide are separate surfaces.
 M.blue.color.set(0x67797f);M.blueDark.color.set(0x45585c);M.bronze.color.set(0x7d7154);M.bronze.metalness=1;M.edge.color.set(0xa8976b);M.edge.metalness=1;
 M.cavity.metalness=0;M.patina.metalness=0;M.rust.metalness=0;M.steel.color.set(0xb3babc);M.steel.metalness=1;M.steelDark.metalness=1;
 const keyShared=window.EP07SleeveFinish(T,'key',61),keyAlloy=Array.from({length:6},(_,i)=>{let m=keyShared.clone();m.roughness=[.94,1,.98,.93,1,.96][i];return m});
 const sleeveAlloy=Array.from({length:6},(_,i)=>window.EP07SleeveFinish(T,'sleeve',79+i*13));
 const agedEdge=material(0x8f7352,.52,.74,{name:'Hero.wornRimLocal'}),oxidizedLip=material(0x56645c,.84,.05,{name:'Hero.depositLocal'});
 const rimFinish=material(0x7e7163,.54,.61,{name:'Hero.tableEdgeLocal'}),edgeGlint=material(0xb7b4a6,.38,.78,{name:'Hero.exposedEdgeLocal'});
 const recipients=['阿野','程希','周之之','陈默','纪衡','林序'];
 const keyEdge=material(0xbcc1bd,.19,1,{name:'Hero.key_contact_edge'});
 const cordHook=material(0x879391,.31,1,{name:'Hero.hanger_steel'});
 const bronzePanel=material(0x70684f,.55,1,{name:'Hero.shell_alloy'});
 function g(name,par=hero){let x=new T.Group();x.name=name;par.add(x);return x;}
 function m(geo,mat,pos,par=hero,name=""){let x=new T.Mesh(geo,mat);x.castShadow=true;x.receiveShadow=true;if(pos)x.position.set(...pos);x.name=name;par.add(x);return x;}
 function bx(w,h,d,x,y,z,mat,par){return m(new T.BoxGeometry(w,h,d),mat,[x,y,z],par);}
 function cy(r,h,x,y,z,mat,par,r2=r,seg=24){return m(new T.CylinderGeometry(r2,r,h,seg),mat,[x,y,z],par);}
 function sp(r,x,y,z,mat,par,scale=[1,1,1],seg=28){let q=m(new T.SphereGeometry(r,seg,Math.floor(seg*.65)),mat,[x,y,z],par);q.scale.set(...scale);return q;}
 function rod(a,b,r,mat,par,r2=r,seg=10){let va=new T.Vector3(...a),vb=new T.Vector3(...b),q=m(new T.CylinderGeometry(r2,r,va.distanceTo(vb),seg),mat,null,par);q.position.copy(va.clone().add(vb).multiplyScalar(.5));q.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),vb.clone().sub(va).normalize());return q;}
 function tor(rad,tub,x,y,z,mat,par,axis="z",seg=48){let q=m(new T.TorusGeometry(rad,tub,8,seg),mat,[x,y,z],par);if(axis==="x")q.rotation.y=Math.PI/2;else if(axis==="y")q.rotation.x=Math.PI/2;return q;}
 function tube(pts,r,mat,par,seg=32,closed=false){return m(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p=>new T.Vector3(...p)),closed),seg,r,8,closed),mat,null,par);}
 function roundedShape(w,d,r){let s=new T.Shape(),a=w/2,b=d/2;s.moveTo(-a+r,-b);s.lineTo(a-r,-b);s.quadraticCurveTo(a,-b,a,-b+r);s.lineTo(a,b-r);s.quadraticCurveTo(a,b,a-r,b);s.lineTo(-a+r,b);s.quadraticCurveTo(-a,b,-a,b-r);s.lineTo(-a,-b+r);s.quadraticCurveTo(-a,-b,-a+r,-b);return s;}
 function plate(w,d,h,x,y,z,mat,par,r=.018){let q=m(new T.ExtrudeGeometry(roundedShape(w,d,r),{depth:h,bevelEnabled:true,bevelSegments:2,steps:1,bevelSize:Math.min(.005,h*.25),bevelThickness:Math.min(.004,h*.25),curveSegments:8}),mat,[x,y,z],par);q.rotation.x=-Math.PI/2;return q;}
 function bolthead(x,y,z,r,mat,par,axis='y'){let b=cy(r,r*.42,x,y,z,mat,par,r,6);if(axis==='z')b.rotation.x=Math.PI/2;else if(axis==='x')b.rotation.z=Math.PI/2;return b;}
 function loftX(rows,mat,par,segments=44){let p=[],uv=[],idx=[];for(let i=0;i<rows.length;i++){let [x,y,ry,rz]=rows[i];for(let j=0;j<=segments;j++){let a=j/segments*Math.PI*2;p.push(x,y+Math.cos(a)*ry,Math.sin(a)*rz);uv.push(i/(rows.length-1),j/segments);if(i<rows.length-1&&j<segments){let k=i*(segments+1)+j;idx.push(k,k+1,k+segments+1,k+1,k+segments+2,k+segments+1);}}}let geo=new T.BufferGeometry();geo.setAttribute("position",new T.Float32BufferAttribute(p,3));geo.setAttribute("uv",new T.Float32BufferAttribute(uv,2));geo.setIndex(idx);geo.computeVertexNormals();return m(geo,mat,null,par);}
 function feather(start,end,w,side,par,mat=M.bronze,groove=true){
   // Volumetric tapering feather plate in the bird's side plane, bevel-like central raised shaft.
   let a=new T.Vector3(...start),b=new T.Vector3(...end),d=b.clone().sub(a),normal=new T.Vector3(-d.y,d.x,0).normalize(),pts=[],verts=[],uv=[],idx=[];
   const widths=[.42,.82,1,.88,.55,.08];
   for(let i=0;i<6;i++){let f=i/5,c=a.clone().lerp(b,f),h=w*widths[i]*.5;let l=c.clone().addScaledVector(normal,h),r=c.clone().addScaledVector(normal,-h),ridge=c.clone();ridge.z+=side*(.006*(1-f)+.001);verts.push(l.x,l.y,l.z,ridge.x,ridge.y,ridge.z,r.x,r.y,r.z);uv.push(0,f,.5,f,1,f); if(i<5){let k=i*3;idx.push(k,k+3,k+1,k+1,k+3,k+4,k+1,k+4,k+2,k+2,k+4,k+5);}if(i>0&&i<5)pts.push([ridge.x,ridge.y,ridge.z+side*.0012]);}
   let geo=new T.BufferGeometry();geo.setAttribute("position",new T.Float32BufferAttribute(verts,3));geo.setAttribute("uv",new T.Float32BufferAttribute(uv,2));geo.setIndex(idx);geo.computeVertexNormals();mat.side=T.DoubleSide;m(geo,mat,null,par);
   if(groove){let c0=a.clone().lerp(b,.14),c1=a.clone().lerp(b,.9);tube([[c0.x,c0.y,c0.z+side*.008],[pts[1][0],pts[1][1],pts[1][2]],[c1.x,c1.y,c1.z+side*.004]],.0015,mat,par,10);}
 }
 function createBird(name,par,options={}){
  let b=g(name,par);
  const birdSkin=window.EP07SleeveFinish(T,'sleeve',983);
  birdSkin.name='Hero.marineBirdSkinLocal';birdSkin.color.set(0xc7c6b9);birdSkin.normalScale.set(.23,.23);
  const birdMat={...M,bronze:birdSkin,edge:material(0x998c72,.47,.67,{name:'Hero.marineBirdEdgeLocal'})};
  const birdPanel=material(0x676b62,.64,.53,{name:'Hero.marineBirdPanelLocal'});
  // real gull-like slender ellipsoidal fuselage, small head, horizontal long pointed bill.
  let bodyRows=[[-.299,.272,.012,.008],[-.264,.279,.048,.040],[-.219,.293,.074,.076],[-.153,.305,.100,.104],[-.078,.310,.115,.116],[.015,.318,.112,.112],[.086,.325,.102,.093],[.149,.333,.077,.064],[.185,.354,.035,.025],[.191,.361,.003,.002]];
  loftX(bodyRows.slice(0,5),birdPanel,b,44);loftX(bodyRows.slice(4,8),birdMat.bronze,b,44);loftX(bodyRows.slice(7),birdPanel,b,44);
  // Cast panels share the same body envelope. Narrow gasket joints live on real shell coordinates.
  for(const i of [2,4,7]){const [cx,cyy,ry,rz]=bodyRows[i],pts=[];for(let j=0;j<=36;j++){let a=j/36*Math.PI*2;pts.push([cx,cyy+Math.cos(a)*(ry+.0008),Math.sin(a)*(rz+.0008)]);}tube(pts,.00115,birdMat.cavity,b,36);for(let side of [-1,1]){let q=cy(.0045,.0028,cx-.010,cyy+.023,side*(rz+.0015),birdMat.edge,b,.0045,10);q.rotation.x=Math.PI/2;}}

  // Tapered neck rising out of the chest; transition built via curved shell profiles, not a cylinder.
  let neckRows=[[.069,.345,.048,.051],[.105,.372,.084,.067],[.141,.420,.103,.066],[.177,.457,.112,.056],[.209,.491,.087,.046],[.221,.504,.055,.036],[.226,.511,.012,.010]];
  loftX(neckRows,birdMat.bronze,b,36);
  const neckBase=tor(.052,.0037,.125,.395,0,birdMat.steelDark,b,'x',40);neckBase.scale.y=1.16;neckBase.scale.z=.97;
  for(let side of [-1,1]){tube([[.125,.416,.065*side],[.160,.467,.058*side],[.189,.500,.047*side]],.0017,birdMat.cavity,b,18);let pin=cy(.014,.006,.145,.455,.060*side,birdMat.edge,b,.014,20);pin.rotation.x=Math.PI/2;}

  sp(.067,.207,.518,0,birdMat.bronze,b,[1.42,.94,.85],36);
  // Access cap and service screws on the mechanical head, not an organic painted eye alone.
  for(let side of [-1,1]){tube([[.154,.493,.050*side],[.164,.539,.056*side],[.196,.572,.041*side],[.228,.576,.031*side]],.0016,birdMat.cavity,b,20);let screw=cy(.0042,.003,.179,.523,.060*side,birdMat.edge,b,.0042,10);screw.rotation.x=Math.PI/2;}

  // Separate upper/lower mandible with shallow down-turned end and actual seam.
  let billRows=[[.258,.505,.030,.037],[.285,.502,.025,.031],[.328,.500,.019,.022],[.378,.495,.013,.014],[.410,.486,.004,.006],[.415,.482,.0015,.002]];
  loftX(billRows,birdMat.edge,b,28);for(let side of [-1,1]){
   tube([[.257,.497,.034*side],[.287,.495,.028*side],[.333,.491,.019*side],[.379,.486,.012*side],[.413,.477,.002*side]],.0016,birdMat.charcoal,b,16);
   sp(.005,.288,.514,.031*side,birdMat.charcoal,b,[1.8,.55,.42],12);
   // Recessed narrow metal eyelid ring, actual iris/glossy dark pupil (not cartoon dot).
   tor(.0138,.0027,.225,.531,.059*side,birdMat.edge,b,"z",28);
   sp(.0106,.225,.531,.061*side,birdMat.eye,b,[1,.91,.60],24);
   sp(.006,.227,.532,.066*side,birdMat.iris,b,[1,.9,.36],18);
   sp(.003,.229,.534,.069*side,birdMat.eye,b,[1,.93,.42],16);
   tube([[.171,.548,.038*side],[.197,.568,.043*side],[.232,.566,.038*side],[.252,.552,.034*side]],.0015,birdMat.edge,b,18);
   tube([[.114,.413,.050*side],[.132,.435,.057*side],[.161,.449,.062*side]],.0017,birdMat.edge,b,12);
   // Circular shoulder mechanics sit within a cutaway wing region; gear teeth, concentric rings and open spokes.
   const wing=g("wing_axis_"+side,b);
   const gx=.026,gy=.338,gz=.111*side;
   sp(.074,gx,gy,gz,birdMat.cavity,wing,[1,.98,.28],30);tor(.075,.006,gx,gy,gz+side*.020,birdMat.edge,wing,"z",56);tor(.062,.0036,gx,gy,gz+side*.025,birdMat.steelDark,wing,"z",42);tor(.019,.0043,gx,gy,gz+side*.032,birdMat.edge,wing,"z",32);
   let ax=cy(.011,.020,gx,gy,gz+side*.035,birdMat.steel,wing,.011,16);ax.rotation.x=Math.PI/2;
   for(let j=0;j<16;j++){let a=j/16*Math.PI*2;let q=bx(.012,.012,.007,gx+.053*Math.cos(a),gy+.053*Math.sin(a),gz+side*.027,birdMat.edge,wing);q.rotation.z=a;}
   for(let j=0;j<6;j++){let a=j/6*Math.PI*2;rod([gx+Math.cos(a)*.02,gy+Math.sin(a)*.02,gz+side*.033],[gx+Math.cos(a)*.048,gy+Math.sin(a)*.048,gz+side*.032],.003,birdMat.edge,wing,.002,8);}
   // Smaller offset gear, visible triangular truss links, etched fastener ring.
   const gx2=gx-.081,gy2=gy-.020;tor(.027,.0038,gx2,gy2,gz+side*.018,birdMat.edge,wing,"z",32);
   for(let j=0;j<10;j++){let a=j*Math.PI/5;let q=bx(.007,.008,.006,gx2+Math.cos(a)*.025,gy2+Math.sin(a)*.025,gz+side*.017,birdMat.edge,wing);q.rotation.z=a;}
   for(let j=0;j<8;j++){let a=j*Math.PI/4;let q=cy(.004,.004,gx+.071*Math.cos(a),gy+.071*Math.sin(a),gz+side*.026,birdMat.edge,wing,.004,6);q.rotation.x=Math.PI/2;}
   rod([gx-.052,gy-.044,gz+side*.016],[-.186,.292,gz*.70],.007,birdMat.dark||birdMat.cavity,wing,.005);
   rod([gx-.091,gy+.016,gz+side*.018],[-.209,.351,gz*.75],.005,birdMat.edge,wing,.004);
   // Wing plates overlap in correct feather direction: rooted shoulders to pointed tail tips.
   for(let j=0;j<8;j++){let A=[-.025-j*.019,.396-j*.010,side*(.127-j*.004)],B=[-.304-j*.016,.322-j*.012,side*(.091-j*.004)];feather(A,B,.038,side,b,j%3===0?birdMat.edge:birdMat.bronze,j%2===0);}
   for(let j=0;j<7;j++){let A=[.014-j*.024,.427-j*.010,side*(.126-j*.004)],B=[-.162-j*.024,.357-j*.011,side*(.126-j*.005)];feather(A,B,.036,side,b,j%3===1?birdMat.edge:birdMat.bronze,true);}
   // Scalelike collar plates and stamped feather lines follow chest, never a toy wing decal.
   for(let j=0;j<4;j++){let z=side*(.083+j*.005),xx=.087-j*.018,yy=.393-j*.012;tube([[xx+.009,yy+.040,z*.91],[xx-.01,yy,z],[xx-.018,yy-.041,z*.91]],.0014,birdMat.edge,b,12);}
   tube([[.144,.402,.046*side],[.094,.358,.084*side],[.027,.281,.101*side],[-.065,.234,.096*side]],.0016,birdMat.edge,b,24);
  }
  // Four overlapping tail plates slope downward behind fuselage.
  for(let j=-2;j<=2;j++){let A=[-.229,.292,j*.018],B=[-.416+(Math.abs(j)*.014),.260-Math.abs(j)*.005,j*.030];let blade=sp(.085,(A[0]+B[0])/2,(A[1]+B[1])/2,(A[2]+B[2])/2,birdMat.bronze,b,[1.15,.13,.18],20);blade.rotation.z=.16;rod(A,B,.0021,birdMat.edge,b,.0013,8);}
  // Detailed articulated metal legs, true separated toes and swept claws.
  for(let side of [-1,1]){let z=side*.058;
   rod([-.044,.243,z],[-.006,.155,z+side*.008],.018,birdMat.bronze,b,.012);sp(.018,-.006,.151,z+side*.008,birdMat.edge,b,[1.05,.90,.85],18);
   rod([-.006,.145,z+side*.008],[-.025,.071,z+side*.013],.011,birdMat.edge,b,.008);tor(.012,.002,-.006,.148,z+side*.021,birdMat.dark||birdMat.cavity,b,"z",18);
   let ankle=[-.025,.065,z+side*.013];sp(.012,...ankle,birdMat.bronze,b,[1.15,.8,1],18);
   for(let j=-1;j<=1;j++){let kn=[.011,.051,ankle[2]+j*.015],tip=[.070-Math.abs(j)*.011,.044,ankle[2]+j*.027];rod(ankle,kn,.007,birdMat.bronze,b,.005);rod(kn,tip,.005,birdMat.edge,b,.0038);tube([tip,[tip[0]+.010,.040,tip[2]],[tip[0]+.012,.035,tip[2]]],.0033,birdMat.cavity,b,8);}
   rod(ankle,[-.077,.043,ankle[2]-side*.018],.006,birdMat.edge,b,.0038);tube([[-.077,.043,ankle[2]-side*.018],[-.087,.038,ankle[2]-side*.019],[-.090,.035,ankle[2]-side*.021]],.0033,birdMat.cavity,b,8);
  }
  // A single portable mechanical sea bird: gripping feet, no display pedestal.
  // The optical head is physically under its beak; no luminous laser or color-coded clue.
  const scanner=g('bird.wrist_scan_sensor',b);scanner.position.set(.279,.472,0);
  let housing=cy(.0135,.028,0,0,0,birdPanel,scanner,.0135,20);housing.rotation.z=-Math.PI*.5;
  const lensMat=material(0x2c3939,.29,.25,{name:'Hero.scanOpticLocal',emissive:0x000000,emissiveIntensity:0});
  let lens=cy(.0093,.004,.016,0,0,lensMat,scanner,.0093,24);lens.rotation.z=-Math.PI*.5;lens.name='bird.scan_aperture';
  // Visual-only director action. Caller must provide a real, rendered wrist Object3D
  // in front of the bird and within staging range; never reaches into EP07Game.
  b.previewWristScan=function(wrist,active=true){
   b.updateWorldMatrix(true,true);const origin=scanner.getWorldPosition(new T.Vector3());
   if(!active||!wrist?.isObject3D){scanner.quaternion.identity();lensMat.emissive.setRGB(0,0,0);lensMat.emissiveIntensity=0;return false;}
   const world=wrist.getWorldPosition(new T.Vector3()),distance=world.distanceTo(origin),local=b.worldToLocal(world.clone()).sub(scanner.position);
   const forward=local.x/Math.max(.00001,local.length());if(distance>.95||distance<.08||forward<.35){scanner.quaternion.identity();lensMat.emissive.setRGB(0,0,0);lensMat.emissiveIntensity=0;return false;}
   scanner.quaternion.setFromUnitVectors(new T.Vector3(1,0,0),local.normalize());lensMat.emissive.setRGB(.42,.53,.47);lensMat.emissiveIntensity=.24;return true;
  };
  b.userData={...b.userData,role:'pre-game wrist-ring scan only',scriptLine:20,visualOnly:true,scanTargetCount:12,allWristResults:'green',noIdentityVerification:true};
  b.rotation.y=options.angle||0;if(options.scale)b.scale.setScalar(options.scale);return b;
 }
 // Key table and cabinet preserve the anchor geometry; authentic edge details and restrained saline wear.
 const table=g("hero.key_table"),cab=g("hero.storage_cabinet"),stool=g("hero.stool");
 const tableFeet=[],stoolFeet=[],cabFeet=[];
 const pads=Array.from({length:6},(_,i)=>({x:-.69+i*.276,y:.22,rx:.105,ry:.093,amount:.28})).concat([{x:0,y:-.225,rx:.34,ry:.18,amount:.23}]);
 const topFinish=window.EP07LocalMetalFinish(T,{width:1.73,depth:.89,pads,seed:33815});
 plate(1.73,.89,.045,-9.90,.816,1.27,[topFinish,M.steelDark],table,.045);
 for(let side of [-1,1]){bx(1.64,.060,.026,-9.90,.774,1.27+side*.367,M.blueDark,table);bx(.026,.060,.73,-9.90+side*.83,.774,1.27,M.blueDark,table);}

 // thin oxidized bronze rim wraps the tabletop, real ledge below surface.
 for(let s of [-1,1]){bx(1.66,.032,.015,-9.90,.821,1.27+s*.442,rimFinish,table);bx(.015,.032,.81,-9.90+s*.858,.821,1.27,rimFinish,table);
 // narrow exposed metal at the exact fold, interrupted by corrosion near rivets and corners
 for(let j=0;j<12;j++){let x=-10.66+j*.138;let len=.055+.047*(.5+.5*Math.sin(j*2.37+s));rod([x,.830,1.27+s*.450],[x+len,.830,1.27+s*.450],.00125,edgeGlint,table,.00125,6)}
 }
 for(let dx of [-.71,.71])for(let dz of [-.34,.34]){let x=-9.90+dx,z=1.27+dz,leg=bx(.065,.79,.055,x,.40,z,M.blueDark,table);leg.name='contact.table_leg';let foot=plate(.13,.10,.012,x,.012,z,M.steelDark,table,.015);foot.name='contact.table_foot';let bolt=bolthead(x,.028,z,.012,M.rust,table);bolt.name='contact.table_foot_bolt';tableFeet.push({x,z,leg,foot,bolt});

  for(let k of [-1,1]){let q=rod([-9.90+dx,.67,1.27+dz],[-9.90+dx*.79,.79,1.27+dz+k*.07],.015,M.steelDark,table);}}
 for(let s of [-1,1]){bx(1.50,.043,.043,-9.9,.265,1.27+s*.34,M.blueDark,table);bx(.043,.043,.68,-9.9+s*.71,.265,1.27,M.blueDark,table);for(let j=0;j<7;j++)bolthead(-10.65+j*.245,.82,1.27+s*.45,.008,M.steel,table,"z");}
 plate(.89,.65,.022,-8.47,.009,2.05,M.blueDark,cab,.026);bx(.86,.855,.60,-8.47,.448,2.05,M.blue,cab);plate(.92,.67,.037,-8.47,.89,2.05,M.blue,cab,.027);
 for(let side of [-1,1]){let xx=-8.47+side*.219;bx(.412,.612,.02,xx,.36,1.738,M.blueDark,cab);bx(.398,.598,.028,xx,.36,1.719,M.blue,cab);boxCabHandle(xx-side*.12,.37,1.691,cab);for(let yy of [.14,.58]){let q=cy(.018,.08,xx+side*.18,yy,1.694,M.rust,cab,.018,12);}}
 // Upper closed drawer, visible recessed shadow reveal and a real projecting handle.
 bx(.832,.142,.022,-8.47,.765,1.738,M.cavity,cab);bx(.808,.123,.032,-8.47,.765,1.714,M.blue,cab);
 for(let x of [-8.58,-8.36])bx(.027,.029,.028,x,.765,1.684,M.steelDark,cab);rod([-8.58,.765,1.663],[-8.36,.765,1.663],.011,M.steel,cab,.011,12);
 for(let dx of [-.31,.31])for(let dz of [-.22,.22]){let x=-8.47+dx,z=2.05+dz,foot=plate(.095,.084,.013,x,.002,z,M.steelDark,cab,.008);foot.name='contact.cabinet_foot';let block=bx(.065,.055,.065,x,.002,z,M.steelDark,cab);block.name='contact.cabinet_leg';cabFeet.push({x,z,foot,block});}
 function boxCabHandle(x,y,z,p){bx(.035,.13,.025,x,y,z,M.steelDark,p);rod([x,y-.04,z-.018],[x,y+.04,z-.018],.010,M.edge,p);}
 for(let j=0;j<18;j++){let x=-8.88+rand()*.82,y=.11+rand()*.70;bx(.003+rand()*.017,.004+rand()*.021,.004,x,y,1.701,M.rust,cab);}
 // Rounded seat, underside support ring, four splayed weathered legs with feet.
 let seat=m(new T.LatheGeometry([new T.Vector2(0,0),new T.Vector2(.235,0),new T.Vector2(.253,.015),new T.Vector2(.25,.044),new T.Vector2(.235,.065),new T.Vector2(0,.065)],52),M.wood,[-8.85,.453,.77],stool);
 // Lathed seat cap gets planar grain, not radial texture spokes from the revolved UV.
 {let g=seat.geometry,p=g.attributes.position,n=g.attributes.normal,u=g.attributes.uv;for(let i=0;i<u.count;i++)if(p.getY(i)>=.061||p.getY(i)<=.001||Math.abs(n.getY(i))>.88)u.setXY(i,p.getX(i)+.28,p.getZ(i)+.28);u.needsUpdate=true;}
 for(let j=0;j<4;j++){let a=j*Math.PI/2+.4,top=new T.Vector3(-8.85+Math.cos(a)*.133,.46,.77+Math.sin(a)*.133),base=new T.Vector3(-8.85+Math.cos(a)*.22,.014,.77+Math.sin(a)*.22),leg=rod(top.toArray(),base.toArray(),.035,M.wood,stool,.028,12);leg.name='contact.stool_leg';let pad=cy(.032,.012,base.x,.006,base.z,M.steelDark,stool,.032,18);pad.name='contact.stool_pad';stoolFeet.push({top,base,leg,pad,len:top.distanceTo(base)});}
 tor(.166,.020,-8.85,.23,.77,M.wood,stool,"y",40);
 // Cabinet is a working storage cupboard, not a second bird display pedestal.
 // Vertical contact against the actual deck skin, never a guessed flat y=0. 
 // This can be rerun after the root moves the cabinet/bird externally.
 const deckSurface=ship.getObjectByName('deck.upper.walk'),ray=new T.Raycaster(),up=new T.Vector3(0,1,0),down=new T.Vector3(0,-1,0);
 function supportAt(parent,x,z){
   if(!deckSurface)return {y:0,normal:new T.Vector3(0,1,0),hit:false};
   ship.updateMatrixWorld(true);const origin=parent.localToWorld(new T.Vector3(x,2.5,z));ray.set(origin,down);ray.near=0;ray.far=6;
   const h=ray.intersectObject(deckSurface,true)[0];if(!h)return{y:0,normal:new T.Vector3(0,1,0),hit:false};
   let p=parent.worldToLocal(h.point.clone()),n=h.face.normal.clone().applyMatrix3(new T.Matrix3().getNormalMatrix(h.object.matrixWorld)).normalize(),qi=new T.Quaternion();parent.getWorldQuaternion(qi);n.applyQuaternion(qi.invert());if(n.y<0)n.negate();return{y:p.y,normal:n,hit:true};
 }
 const footTilt=(mesh,n,plate=true)=>{let q=new T.Quaternion().setFromUnitVectors(up,n);if(plate)q.multiply(new T.Quaternion().setFromEuler(new T.Euler(-Math.PI/2,0,0)));mesh.quaternion.copy(q);};
 function fitDeckSupports(){
   const info={table:[],stool:[],cabinet:[],missing:0};
   for(const p of tableFeet){const s=supportAt(table,p.x,p.z),fy=s.y+.012,top=.795;let hi=Math.max(.25,top-fy);p.leg.position.y=fy+hi*.5;p.leg.scale.y=hi/.79;p.foot.position.y=s.y+.001;footTilt(p.foot,s.normal);p.bolt.position.y=s.y+.020;info.table.push({x:p.x,z:p.z,y:s.y,hit:s.hit});if(!s.hit)info.missing++;}
   for(const p of stoolFeet){const s=supportAt(stool,p.base.x,p.base.z),base=new T.Vector3(p.base.x,s.y+.018,p.base.z),delta=base.clone().sub(p.top),l=delta.length();p.leg.position.copy(p.top).add(base).multiplyScalar(.5);p.leg.quaternion.setFromUnitVectors(up,delta.clone().normalize());p.leg.scale.y=l/p.len;p.pad.position.y=s.y+.006;footTilt(p.pad,s.normal,false);info.stool.push({x:p.base.x,z:p.base.z,y:s.y,hit:s.hit});if(!s.hit)info.missing++;}
   // Cabinet body stays level; feet independently bridge the real local deck gradient.
   cab.position.y=0;ship.updateMatrixWorld(true);const ys=cabFeet.map(p=>supportAt(cab,p.x,p.z));let cabinetLift=Math.max(0,...ys.map(x=>x.y))+.035;
   cab.position.y=cabinetLift;
   for(let i=0;i<cabFeet.length;i++){let p=cabFeet[i],s=ys[i],y=s.y-cabinetLift,h=Math.max(.025,.011-y);p.block.scale.y=h/.055;p.block.position.y=y+h*.5;p.foot.position.y=y+.0005;footTilt(p.foot,s.normal);info.cabinet.push({x:p.x,z:p.z,y:s.y,hit:s.hit});if(!s.hit)info.missing++;}
   ship.updateMatrixWorld(true);hero.userData.deckSupport=info;return info;
 }
 fitDeckSupports();

 // Each hollow cylinder retains a real open rim, thick copper wall, separate baseplate and fasteners.
 function holder(i,x,z){
  const base=.865, R=.082, H=.255,p=g("key_holder_"+(i+1),hero);
  p.position.set(x,base,z);plate(.211,.221,.017,0,.002,0,M.bronze,p,.025);plate(.191,.204,.009,0,.019,0,M.edge,p,.022);
  for(let a of [-1,1])for(let d of [-1,1])bolthead(a*.087,.023,d*.086,.008,M.steelDark,p);
  const v=[new T.Vector2(0,.015),new T.Vector2(R-.010,.015),new T.Vector2(R-.006,.021),new T.Vector2(R-.006,H-.011),new T.Vector2(R-.005,H-.004),new T.Vector2(R,H),new T.Vector2(R+.005,H-.006),new T.Vector2(R+.005,.025),new T.Vector2(R+.009,.017),new T.Vector2(R+.008,.013),new T.Vector2(0,.013)];
  const bodyGeo=new T.LatheGeometry(v,72);const at=bodyGeo.attributes.position,uv=bodyGeo.attributes.uv;
  for(let j=0;j<uv.count;j++)uv.setY(j,Math.max(0,Math.min(1,at.getY(j)/H)));
  uv.needsUpdate=true;let q=m(bodyGeo,sleeveAlloy[i],[0,.022,0],p,'Sleeve.cast_and_rolled_wall');q.material.side=T.DoubleSide;
  tor(R-.003,.0039,0,H+.017,0,agedEdge,p,"y",72);tor(R+.004,.0042,0,.039,0,agedEdge,p,"y",72);
  // thin oxidized seam immediately beneath the lip, not a painted band;
  // three dark gaps + burnished rim visually distinguish the hollow body.
  tor(R+.003,.0016,0,H+.010,0,oxidizedLip,p,'y',64);
  tor(R+.005,.0018,0,.045,0,oxidizedLip,p,'y',64);
  p.userData={...p.userData,station:i+1,recipient:recipients[i],material:'rolled copper alloy; exposed lip and salt oxidation'};
  cy(R-.010,.013,0,.039,0,M.cavity,p,R-.010,44);
  // Cross-pin bridges the hollow copper body. The lower open blade cradle handles retrieval.
  rod([-.082,H+.013,0],[.082,H+.013,0],.0048,cordHook,p,.0048,12);
  for(let s of [-1,1]){let pin=cy(.009,.006,s*.086,H+.013,0,M.edge,p,.009,14);pin.rotation.z=Math.PI/2;}
  // Open-top, shallow removable blade cradle. The entire 16mm key ring
  // is free for a hand, whereas a closed cord and a ring peg both block
  // the actual palm. Lower tip bears on the 8mm shelf; low lips retain
  // the blade against ship motion but permit a short vertical withdrawal.
  bx(.046,.008,.048,0,.030,-.166,M.bronze,p).name='actual key cradle bearing shelf';
  for(let d of [-1,1])bx(.046,.009,.003,0,.0385,-.166+d*.007,M.steelDark,p).name='actual low key cradle retaining lip '+d;
  for(let d of [-1,1])bx(.004,.009,.017,d*.021,.0385,-.166,M.steelDark,p).name='actual low key cradle side lip '+d;
  // Rigid bolted tongue ties the open slot to the cylinder foot.
  bx(.044,.008,.050,0,.027,-.130,M.bronze,p).name='actual cradle mounting tongue';
  // Backrest below the unoccupied head; leaves the ring and hand clear.
  bx(.033,.051,.007,0,.069,-.1545,M.cavity,p).name='actual blade cradle backrest';
  // Curved enamel number plate, clear of the blade's withdrawal path.
  const stamp=new T.MeshStandardMaterial({name:'Issuer enamel fired station index',color:0xf9edcf,roughness:.51,metalness:.09});
  if(typeof document!=='undefined'){
   const label=document.createElement('canvas');label.width=384;label.height=192;
   const t=label.getContext('2d');t.fillStyle='#163738';t.fillRect(0,0,384,192);
   t.strokeStyle='#d3c59b';t.lineWidth=7;t.strokeRect(10,10,364,172);
   t.fillStyle='#f3e2bc';t.textAlign='center';t.font='600 120px Georgia,serif';t.fillText('0'+(i+1),192,138);
   const map=new T.CanvasTexture(label);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;stamp.map=map;
  }
  const band=new T.CylinderGeometry(.0885,.0885,.064,22,1,true,Math.PI-.744,1.488);
  m(band,stamp,[0,.207,0],p,'Sleeve.enamel.station.'+(i+1));
  for(const side of [-1,1]){
   const fastener=bolthead(side*.047,.207,-.0755,.0038,agedEdge,p,'z');fastener.rotation.y=-side*.554;
   fastener.name='Sleeve.retaining stud';
  }
  tor(.0871,.0014,0,.158,0,oxidizedLip,p,'y',48);
  tor(.0872,.0011,0,.164,0,agedEdge,p,'y',48);
  // Body seam and two restrained fasteners: actual fabrication of the brass sleeve.
  rod([-.077,.054,.024],[-.077,H+.002,.024],.0011,M.cavity,p,.0011,10);
  return p;
 }
 const patterns=[[.006,.013,.005],[.014,.005,.011],[.009,.015,.003],[.003,.009,.016],[.014,.013,.004],[.006,.004,.014]];
 function key(i,x,y,z){
  let q=g("ship.key_"+(i+1),hero);q.position.set(x,y,z);q.rotation.z=(i-2.5)*.028;q.rotation.y=i%2?.045:-.025;
  const s=new T.Shape();s.moveTo(0,.034);s.bezierCurveTo(.025,.034,.032,.016,.025,.000);s.quadraticCurveTo(.021,-.013,.010,-.017);s.lineTo(.010,-.029);
  let yy=-.030;for(let j=0;j<3;j++){s.lineTo(.010+patterns[i][j],yy);s.lineTo(.010+patterns[i][j],yy-.006);s.lineTo(.010,yy-.009);s.lineTo(.010,yy-.013);yy-=.015;}
  s.lineTo(.009,-.084);s.lineTo(.005,-.091);s.lineTo(-.009,-.091);s.lineTo(-.010,-.019);s.quadraticCurveTo(-.028,-.012,-.029,.009);s.bezierCurveTo(-.031,.025,-.020,.034,0,.034);s.closePath();
  const hole=new T.Path();hole.absarc(0,.016,.0082,0,Math.PI*2,true);s.holes.push(hole);
  const keyGeo=new T.ExtrudeGeometry(s,{depth:.0035,bevelEnabled:true,bevelThickness:.0010,bevelSize:.0011,bevelSegments:2,steps:1,curveSegments:20});
  const kp=keyGeo.attributes.position,ku=keyGeo.attributes.uv;for(let j=0;j<ku.count;j++)ku.setXY(j,(kp.getX(j)+.035)/.07,(kp.getY(j)+.095)/.135);ku.needsUpdate=true;
  let k=m(keyGeo,[keyAlloy[i],keyEdge],[0,0,-.0018],q,'Key.unique_cut_alloy');
  // Engraving is a genuine face-space decal, not floating labels or colored hints.
  // Both faces use the designated recipient for the corresponding stop.
  const inscription='交给'+recipients[i],ink=new T.MeshStandardMaterial({name:'Hero.keyStampLocal',color:0x535655,roughness:.71,metalness:.08,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1});
  if(typeof document==='undefined')ink.opacity=0;
  if(typeof document!=='undefined'){let c=document.createElement('canvas');c.width=512;c.height=160;let gc=c.getContext('2d');gc.clearRect(0,0,512,160);gc.font='bold 94px sans-serif';gc.textAlign='center';gc.textBaseline='middle';gc.fillStyle='rgba(57,60,56,.92)';gc.fillText(inscription,256,80);const label=new T.CanvasTexture(c);label.colorSpace=T.SRGBColorSpace;label.anisotropy=4;ink.map=label;ink.color.set(0xffffff);}
  for(const side of [-1,1]){let g=new T.PlaneGeometry(.040,.012);let d=m(g,ink,[0,-.004,side*.0033],q,'Key.recipient_engraving_'+side);if(side<0)d.rotation.y=Math.PI;d.castShadow=false;d.userData={text:inscription,recipient:recipients[i],side};}
  q.userData.recipient=recipients[i];q.userData.inscription=inscription;
  for(let side of [-1,1]){bx(.0032,.053,.0008,-.004,-.050,side*.0027,M.steelDark,q);tor(.0088,.0009,0,.016,side*.0028,keyEdge,q,"z",28);}
  return q;
 }
 for(let i=0;i<6;i++){
  // Present every true key within actual arm's reach at the near table edge.
  // The far edge was beyond legal player reach; the book remains on table.
  let x=-10.59+i*.276,z=1.05;let holderObj=holder(i,x,z);let keyY=.865+.1261,keyZ=z-.166,q=key(i,x,keyY,keyZ);
  q.rotation.set(0,0,0);q.userData={...q.userData,keyIndex:i+1,holderName:holderObj.name,attachedLanyard:false,gripLocal:[0,.016,0],pickupVerticalRelease:true};
  let grip=new T.Object3D();grip.name='key.grip';grip.position.set(0,.016,0);q.add(grip);
 }
 // Open sewn ledger on tabletop, separate bound cover(s), page layers and slightly curved facing sheets.
 const book=g("hero.open_ledger"),bookX=-9.90,bookZ=1.49;
 plate(.681,.386,.012,bookX,.866,bookZ,M.cover,book,.015);
 plate(.655,.369,.014,bookX,.879,bookZ,M.binding,book,.010);
 for(let i=0;i<8;i++){let dy=.892+i*.002;for(let s of [-1,1]){let q=plate(.316-(i%3)*.001,.353-i*.0007,.0018,bookX+s*.161,dy,bookZ+(i%2)*.0006,i%4===0?M.paperEdge:M.paper,book,.005);q.rotation.z=s*(.008+i*.001);}}
 // Actual legible ledger, not randomly generated glyphs. The geometry and page edges are unchanged.
 function ledgerMat(side){if(typeof document==='undefined')return M.paper;let c=document.createElement('canvas');c.width=512;c.height=560;let q=c.getContext('2d');q.fillStyle='#d8d0bc';q.fillRect(0,0,512,560);q.strokeStyle='#a6a28e';for(let y=60;y<545;y+=43){q.beginPath();q.moveTo(32,y);q.lineTo(480,y);q.stroke()}q.fillStyle='#3f443d';q.font='bold 33px sans-serif';q.fillText(side<0?'领钥登记':'交接须知',32,47);q.font='28px sans-serif';let rows=side<0?['01  陈默 → 阿野','02  周之之 → 程希','03  阿野 → 周之之','04  林序 → 陈默','05  程希 → 纪衡','06  纪衡 → 林序']:['每站只收本站钥匙','靠泊 30 秒','双方在位才验','错交退钥 · 锁 90 秒','旧录音不能验真','六原身登上白船'];rows.forEach((t,i)=>q.fillText(t,37,100+i*62));let m=M.paper.clone();let tx=new T.CanvasTexture(c);tx.colorSpace=T.SRGBColorSpace;tx.anisotropy=4;m.map=tx;m.color.set(0xe4e0d5);m.side=T.DoubleSide;return m;}
 // Page surfaces flex from spine toward broad edges; no hard toy-like slabs.
 for(let side of [-1,1]){let p=[],uv=[],idx=[];for(let i=0;i<=12;i++){let f=i/12,x=side*(.006+.317*f),y=.909+.012*Math.sin(f*Math.PI)*Math.exp(-f*1.8)+.002*f;for(let j=0;j<=6;j++){let t=j/6;let z=-.173+t*.346;p.push(bookX+x,y+.001*Math.pow(t-.5,2),bookZ+z);uv.push(side<0?1-f:f,1-t);if(i<12&&j<6){let n=i*7+j;idx.push(n,n+1,n+7,n+1,n+8,n+7);}}}let gg=new T.BufferGeometry();gg.setAttribute("position",new T.Float32BufferAttribute(p,3));gg.setAttribute("uv",new T.Float32BufferAttribute(uv,2));gg.setIndex(idx);gg.computeVertexNormals();M.paper.side=T.DoubleSide;m(gg,ledgerMat(side),null,book).name=side<0?"hero.ledger_page_left":"hero.ledger_page_right";
   tube([[bookX+side*.322,.911,bookZ-.173],[bookX+side*.322,.912,bookZ],[bookX+side*.322,.911,bookZ+.173]],.0009,M.paperEdge,book,10);}
 tube([[bookX,.906,bookZ-.180],[bookX,.911,bookZ],[bookX,.906,bookZ+.18]],.0019,M.binding,book,12);
 for(let i=0;i<7;i++){const z=bookZ-.145+i*.048;tube([[bookX-.006,.906,z],[bookX,.910,z+.005],[bookX+.006,.906,z+.010]],.00065,M.binding,book,8);}
 // Small retaining clip bears on the page margin; separate leaf spring and hinge pin.
 bx(.031,.003,.065,bookX+.284,.916,bookZ+.122,M.steelDark,book);
 tube([[bookX+.299,.916,bookZ+.095],[bookX+.301,.927,bookZ+.108],[bookX+.295,.925,bookZ+.145],[bookX+.278,.915,bookZ+.15]],.0027,M.steel,book,14);

 // Official 12-26 screenplay line20: one bird only, put on a railing by captain.
 // Empty port post retains its actual guardrail cap; no copy of the scanner.
 let mechanicalBird=null,perchPoint=null;
 for(const nm of ['ship.gate_bird_-1','ship.gate_bird_1']){
  const oldBird=ship.getObjectByName(nm);if(!oldBird)continue;const par=oldBird.parent,p=oldBird.position.clone(),r=oldBird.quaternion.clone();par.remove(oldBird);
  if(nm==='ship.gate_bird_1'){
   mechanicalBird=createBird(nm,par,{scale:.68,angle:0});perchPoint=new T.Object3D();perchPoint.name='ship.scanner_perch_contact';perchPoint.position.copy(p);par.add(perchPoint);
   mechanicalBird.position.copy(p);mechanicalBird.position.y-=.0315*.68;mechanicalBird.quaternion.copy(r);
  }
 }
 if(!mechanicalBird)throw Error('hero: missing authored ship starboard scanner railing cap');
 // Batch static sibling meshes per material only, retaining all interactable named groups.
 function batch(parent){
  parent.children.slice().forEach(c=>{if(c.isGroup)batch(c);});
  const bs=new Map();for(let c of parent.children.slice()){if(!c.isMesh||c.isInstancedMesh||c.name||Array.isArray(c.material)||!c.geometry.attributes.position||!c.geometry.attributes.normal)continue;let key=c.material.uuid+"|"+c.castShadow+"|"+c.receiveShadow;if(!bs.has(key))bs.set(key,[]);bs.get(key).push(c);}
  for(let xs of bs.values()){if(xs.length<2)continue;let p=[],n=[],uv=[],idx=[],N=0;
   for(let o of xs){o.updateMatrix();let a=o.geometry.attributes,nm=new T.Matrix3().getNormalMatrix(o.matrix);
    for(let i=0;i<a.position.count;i++){let v=new T.Vector3().fromBufferAttribute(a.position,i).applyMatrix4(o.matrix),vn=new T.Vector3().fromBufferAttribute(a.normal,i).applyMatrix3(nm).normalize();p.push(v.x,v.y,v.z);n.push(vn.x,vn.y,vn.z);if(a.uv){let u=a.uv.getX(i),v=a.uv.getY(i),p0=o.geometry.parameters;if(o.geometry.type==='BoxGeometry'&&p0&&o.material.name&&/wood|steel|paint|bronze|brass|rust/i.test(o.material.name)){let W=p0.width,H=p0.height,D=p0.depth,ax=Math.abs(a.normal.getX(i)),ay=Math.abs(a.normal.getY(i)),az=Math.abs(a.normal.getZ(i));let sx=ax>ay&&ax>az?D:W,sy=ay>az&&ay>ax?D:H;u*=sx;v*=sy;if(/wood/i.test(o.material.name)&&sx>sy){let q=u;u=v;v=q;}}uv.push(u,v);}else uv.push(0,0);}
    if(o.geometry.index)for(let i=0;i<o.geometry.index.count;i++)idx.push(N+o.geometry.index.getX(i));else for(let i=0;i<a.position.count;i++)idx.push(N+i);N+=a.position.count;}
   let geo=new T.BufferGeometry();geo.setAttribute("position",new T.Float32BufferAttribute(p,3));geo.setAttribute("normal",new T.Float32BufferAttribute(n,3));geo.setAttribute("uv",new T.Float32BufferAttribute(uv,2));geo.setIndex(idx);let out=new T.Mesh(geo,xs[0].material);out.name="hero.static_batch";out.castShadow=xs[0].castShadow;out.receiveShadow=xs[0].receiveShadow;for(let q of xs){parent.remove(q);q.geometry.dispose();}parent.add(out);
  }
 }
 batch(hero);batch(mechanicalBird);
 return {group:hero,fitDeckSupports,birds:[mechanicalBird],bird:mechanicalBird,perchPoint,previewWristScan:(wrist,active)=>mechanicalBird.previewWristScan(wrist,active),keys:Array.from({length:6},(_,i)=>ship.getObjectByName("ship.key_"+(i+1))),holders:Array.from({length:6},(_,i)=>ship.getObjectByName("key_holder_"+(i+1)))};
};
})();
