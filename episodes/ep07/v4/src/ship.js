(function(){
"use strict";
window.buildShip=function(ctx){
 const T=ctx.THREE||window.THREE, root=new T.Group(); root.name="ship.one_hull";
 const mats=ctx.mats||{}, M={}; let seed=0x1616abcd;
 function rnd(){seed=(1664525*seed+1013904223)>>>0;return seed/4294967296;}
 function mat(color,roughness=.64,metalness=.25,extra={}){return new T.MeshStandardMaterial({color,roughness,metalness,...extra});}
 function noiseTexture(kind){
  if(typeof document==="undefined")return null;
  const c=document.createElement("canvas"); c.width=c.height=256;const q=c.getContext("2d");
  q.fillStyle=kind==="deck"?"#aab5b6":kind==="wood"?"#a19787":"#bec8c9";q.fillRect(0,0,256,256);
  for(let i=0;i<10000;i++){let v=Math.floor(95+rnd()*70),a=.006+rnd()*.035;q.fillStyle="rgba("+v+","+v+","+v+","+a+")";q.fillRect(rnd()*256,rnd()*256,.6+rnd()*2.5,.5+rnd()*2);}
  if(kind==="deck"){for(let x=0;x<256;x+=16)for(let y=0;y<256;y+=16){q.strokeStyle="rgba(30,40,43,.17)";q.lineWidth=1.1;q.beginPath();q.moveTo(x+3+(y%32?4:0),y+2);q.lineTo(x+9+(y%32?4:0),y+8);q.stroke();q.strokeStyle="rgba(180,185,182,.16)";q.beginPath();q.moveTo(x+3,y+3);q.lineTo(x+9,y+9);q.stroke();}}
  else{for(let i=0;i<180;i++){let x=rnd()*256,y=rnd()*256,hh=rnd()*1.3,w=.22+rnd()*.55;q.fillStyle="rgba(78,45,26,.035)";q.fillRect(x,y,w,hh);}}
  if(kind==="wood"){for(let i=0;i<180;i++){let x=rnd()*256;q.strokeStyle=i%5===0?"rgba(42,25,17,.072)":"rgba(55,41,27,.035)";q.lineWidth=.35+rnd()*1.8;q.beginPath();q.moveTo(x,0);q.bezierCurveTo(x+(rnd()-.5)*2,80,x+(rnd()-.5)*9,160,x+(rnd()-.5)*2,256);q.stroke();}}
  if(kind!=="deck"&&kind!=="wood"){for(let i=0;i<48;i++){let x=rnd()*256,y=rnd()*256,ww=1+rnd()*5,hh=5+rnd()*36;let gd=q.createLinearGradient(x,y,x,y+hh);gd.addColorStop(0,"rgba(64,55,44,.045)");gd.addColorStop(1,"rgba(55,59,54,0)");q.fillStyle=gd;q.fillRect(x,y,ww,hh);}q.strokeStyle="rgba(35,35,32,.035)";q.lineWidth=1.2;q.strokeRect(.6,.6,254.8,254.8);}
  let tx=new T.CanvasTexture(c);tx.colorSpace=T.SRGBColorSpace;tx.wrapS=tx.wrapT=T.RepeatWrapping;tx.anisotropy=4;return tx;
 }
 const pNoise=noiseTexture("paint"),dNoise=noiseTexture("deck"),wNoise=noiseTexture("wood"); const bump=t=>{if(!t)return null;let b=t.clone();b.colorSpace=T.NoColorSpace;b.needsUpdate=true;return b};if(dNoise)dNoise.repeat.set(5,3);
 M.paint=mat(0x869397,.67,.065,pNoise?{map:pNoise,bumpMap:bump(pNoise),bumpScale:.0025}:{}); // weathered light-grey steel superstructure in reference
 M.blue=mat(0x344957,.68,.10);M.boot=mat(0x203240,.73,.07);M.deck=mat(0x596366,.57,.12,dNoise?{map:dNoise,bumpMap:bump(dNoise),bumpScale:.007}:{});M.under=mat(0x566c77,.81,.10);M.steel=mat(0x879393,.51,.60);M.dark=mat(0x38464a,.79,.15);M.frame=mat(0x5c4837,.84,.04,wNoise?{map:wNoise,bumpMap:bump(wNoise),bumpScale:.012}:{});M.rust=mat(0x704b35,.89,.15);M.wood=mat(0x3e352d,.87,.02);M.paper=mat(0xb7b6ad,.96,.0);M.binding=mat(0x61565a,.95,.0);M.rubber=mat(0x181e20,.96,.04);M.rope=mat(0x81796a,.95,.0);M.white=mat(0xc9cfc9,.7,.1);M.brass=mat(0x786b4b,.56,.72);M.bronze=mat(0x63583d,.54,.74);M.red=mat(0x763d31,.88,.0);M.black=mat(0x10191b,.82,.25);M.fabric=mat(0x252d30,.98,.0);M.glass=new T.MeshPhysicalMaterial({color:0xc5d2cc,metalness:0,roughness:.105,ior:1.46,clearcoat:.58,clearcoatRoughness:.14,transparent:true,opacity:.15,envMapIntensity:.88,side:T.DoubleSide,depthWrite:false});
 M.inner=mat(0x788789,.74,.035,pNoise?{map:pNoise,bumpMap:bump(pNoise),bumpScale:.0025}:{});M.lowerTrim=mat(0x637478,.77,.075,pNoise?{map:pNoise,bumpMap:bump(pNoise),bumpScale:.004}:{});M.innerDark=mat(0x83908e,.75,.03,pNoise?{map:pNoise,bumpMap:bump(pNoise),bumpScale:.0025}:{});M.hardwood=mat(0x6f5140,.62,.04,wNoise?{map:wNoise,bumpMap:bump(wNoise),bumpScale:.004}:{});M.seatVinyl=mat(0x354141,.76,.01);M.edgeRubber=mat(0x282b28,.86,.0);M.mattSteel=mat(0x727f7b,.57,.42);M.cream=mat(0xc0c1ac,.77,.07);M.signDark=mat(0x354441,.68,.15);
 // Semantic names connect production PBRs by physical material, not approximate color.
 Object.assign(M.paint,{name:'EP07 marine cabin paint'});Object.assign(M.under,{name:'EP07 exterior deck paint'});for(let k of ['blue','boot','dark','inner','lowerTrim','innerDark','cream'])M[k].name='EP07 interior or dark paint '+k;
 for(let k of ['wood','frame','hardwood'])M[k].name='EP07 solid wood '+k;for(let k of ['steel','mattSteel'])M[k].name='EP07 steel '+k;M.deck.name='EP07 deck';M.rust.name='EP07 rust';M.rubber.name='EP07 rubber';M.glass.name='EP07 glass';
 M.lamp=mat(0xd8e5dc,.3,.05,{emissive:0xb9d7de,emissiveIntensity:.92});
 M.indicator=mat(0x263b3d,.55,.2);M.flashRed=mat(0xa32d24,.45,.1,{emissive:0x5e130d,emissiveIntensity:.5});
 function mesh(geo,m,pos,par,name){const q=new T.Mesh(geo,m);q.castShadow=true;q.receiveShadow=true;if(pos)q.position.set(...pos);if(name)q.name=name;(par||root).add(q);return q;}
 function box(w,h,d,x,y,z,m,par,name){let g=new T.BoxGeometry(w,h,d);
  // Generate physical UVs before static batching. The dimensions belong to the actual geometry.
  let uv=g.attributes.uv,n=g.attributes.normal;for(let i=0;i<uv.count;i++){let xx=Math.abs(n.getX(i)),yy=Math.abs(n.getY(i)),zz=Math.abs(n.getZ(i)),a=w,b=h;if(xx>yy&&xx>zz){a=d;b=h;}else if(yy>zz)b=d;let u=uv.getX(i)*a,v=uv.getY(i)*b;if(m===M.frame||m===M.wood||m===M.hardwood){if(a>b)[u,v]=[v,u];}uv.setXY(i,u,v);}g.type='EP07MetricBox';
  return mesh(g,m,[x,y,z],par,name);}
 function cyl(r,h,x,y,z,m,par,r2=r,s=12){return mesh(new T.CylinderGeometry(r2,r,h,s),m,[x,y,z],par);}
 function sphere(r,x,y,z,m,par,scale=[1,1,1]){let q=mesh(new T.SphereGeometry(r,14,10),m,[x,y,z],par);q.scale.set(...scale);return q;}
 function rod(a,b,r,m,par,r2=r,s=9){let va=new T.Vector3(...a),vb=new T.Vector3(...b),q=mesh(new T.CylinderGeometry(r2,r,va.distanceTo(vb),s),m,null,par);q.position.copy(va.clone().add(vb).multiplyScalar(.5));q.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),vb.clone().sub(va).normalize());return q;}
 function ring(rad,tub,x,y,z,m,par,axis="z"){let q=mesh(new T.TorusGeometry(rad,tub,8,24),m,[x,y,z],par);if(axis==="y")q.rotation.x=Math.PI/2;else if(axis==="x")q.rotation.y=Math.PI/2;return q;}
 function tube(pts,r,m,par,closed=false,segments=64){let c=new T.CatmullRomCurve3(pts.map(p=>new T.Vector3(...p)),closed);return mesh(new T.TubeGeometry(c,segments,r,6,closed),m,null,par);}
 function named(s,par=root){const g=new T.Group();g.name=s;par.add(g);return g;}
 function roundRectPath(w,h,r,reverse=false){const q=reverse?new T.Path():new T.Shape(),a=w/2,b=h/2;
  q.moveTo(-a+r,-b);q.lineTo(a-r,-b);q.quadraticCurveTo(a,-b,a,-b+r);q.lineTo(a,b-r);q.quadraticCurveTo(a,b,a-r,b);q.lineTo(-a+r,b);q.quadraticCurveTo(-a,b,-a,b-r);q.lineTo(-a,-b+r);q.quadraticCurveTo(-a,-b,-a+r,-b);q.closePath();return q;}
 function marineWindowFlange(w,h,x,y,z,d,par,side){
  const shape=roundRectPath(w+.11,h+.11,.13);shape.holes.push(roundRectPath(w-.066,h-.066,.086,true));
  const g=new T.ExtrudeGeometry(shape,{depth:.018,bevelEnabled:true,bevelSegments:1,bevelSize:.008,bevelThickness:.006,steps:1,curveSegments:4});
  const f=mesh(g,M.steel,[x,y,z+side*(d*.5+.014)],par);if(side<0)f.rotation.y=Math.PI;
  // Thin black compression gasket along inner radiused reveal, behind the outer flange.
  const gs=roundRectPath(w-.058,h-.058,.088);gs.holes.push(roundRectPath(w-.095,h-.095,.078,true));
  const gg=new T.ExtrudeGeometry(gs,{depth:.009,bevelEnabled:false,curveSegments:4});const gsk=mesh(gg,M.edgeRubber,[x,y,z+side*(d*.5+.036)],par);if(side<0)gsk.rotation.y=Math.PI;
 }
 function openWallX(x0,x1,y0,y1,z,d,windows,par,interior=false,liner=false){
  // Segment window/door openings along x, retain solid perimeters. 
  function wb(a,b,lo,hi){if(!interior){box(b-a,hi-lo,d,(a+b)/2,(lo+hi)/2,z,M.paint,par);return;}if(lo<.79){let top=Math.min(hi,.79);if(top>lo)box(b-a,top-lo,d,(a+b)/2,(top+lo)/2,z,M.lowerTrim,par);}if(hi>.79){let bot=Math.max(lo,.79);if(hi>bot)box(b-a,hi-bot,d,(a+b)/2,(hi+bot)/2,z,M.inner,par);}}
  let cur=x0;
  for(const w of windows){let [a,b,lo,hi,open,frameMat]=w;
   if(a-cur>.001)wb(cur,a,y0,y1);
   if(lo-y0>.001)wb(a,b,y0,lo);
   if(y1-hi>.001)wb(a,b,hi,y1);
   if(liner){cur=b;continue;}
   const f=frameMat||M.frame, fw=.065;
   box(fw,hi-lo+.10,d+.025,a,(lo+hi)/2,z,f,par);box(fw,hi-lo+.10,d+.025,b,(lo+hi)/2,z,f,par);
   box(b-a,fw,d+.025,(a+b)/2,hi,z,f,par); if(lo>y0+.05)box(b-a,fw,d+.025,(a+b)/2,lo,z,f,par);
   if(!open){if(!interior&&Math.abs(z)>2)marineWindowFlange(b-a,hi-lo,(a+b)/2,(lo+hi)/2,z,d,par,Math.sign(z));for(let dz of [-.018,.018]){let p=box(Math.max(.01,b-a-fw),Math.max(.01,hi-lo-fw),.009,(a+b)/2,(lo+hi)/2,z+dz,M.glass,par);p.castShadow=false;}
     for(let side of [-1,1]){let zz=z+side*(d*.52+.015);for(let x of [a+.039,b-.039])box(.016,hi-lo-.075,.013,x,(lo+hi)/2,zz,M.edgeRubber,par);for(let y of [lo+.039,hi-.039])box(b-a-.085,.016,.013,(a+b)/2,y,zz,M.edgeRubber,par);}
   }
   cur=b;
  }
  if(x1-cur>.001)wb(cur,x1,y0,y1);
 }
 function windowX(x,y,z,w,h,par,frame=M.steel){let d=.065;
  box(w,h,.018,x,y,z,M.glass,par).castShadow=false;
  box(w+.075,d,.09,x,y+h*.5,z,frame,par);box(w+.075,d,.09,x,y-h*.5,z,frame,par);box(d,h,.09,x-w*.5,y,z,frame,par);box(d,h,.09,x+w*.5,y,z,frame,par);
 }
 function doorFrame(x0,side,w=0.9,h=1.98,base=0,par,label){let z=side,g=named(label||"door",par);g.position.set(x0-w/2,base,z);
  box(.075,h,.11,0,h/2,0,M.frame,g);box(.075,h,.11,w,h/2,0,M.frame,g);box(w+.08,.075,.11,w/2,h,0,M.frame,g);
  for(let dx of [.038,w-.038])box(.015,h-.08,.018,dx,h/2,0,M.edgeRubber,g);box(w-.09,.014,.018,w/2,h-.04,0,M.edgeRubber,g);
  for(let dx of [.020,w-.020]){for(let yy of [.22,1.02,h-.21]){box(.020,.043,.015,dx,yy,-.061,M.mattSteel,g);box(.020,.043,.015,dx,yy,.061,M.mattSteel,g);}}
  const d=named("open_leaf",g);d.rotation.y=side>0?-Math.PI*.43:Math.PI*.43;
  box(w-.08,.87,.052,w/2,.455,0,M.paint,d);box(w-.08,.07,.055,w/2,.91,0,M.frame,d);box(w-.08,.92,.016,w/2,1.39,0,M.glass,d).castShadow=false;
  box(.06,h-.06,.055,.06,h/2,0,M.frame,d);box(.06,h-.06,.055,w-.06,h/2,0,M.frame,d);box(w-.08,.07,.055,w/2,h-.06,0,M.frame,d);
  for(let side of [-1,1]){box(.20,.075,.028,w-.19,1.04,side*.050,M.dark,d);rod([w-.18,1.04,side*.075],[w-.06,1.04,side*.075],.020,M.steel,d);sphere(.027,w-.18,1.04,side*.075,M.steel,d);}
   for(let yy of [.28,h-.27]){cyl(.032,.18,.035,yy,0,M.mattSteel,d);box(.074,.198,.05,.07,yy,0,M.mattSteel,d);}box(.025,.18,.036,w-.044,1.04,0,M.brass,d);return d;
 }

 // Design scale, not traced raster dimensions. X longitudinal, positive Z quay.
 const U=1.25,L=-2.45,XL=-22,XR=22,H=3.04,Z=5.34,C=1.4;
 const shipLen=44,beam=13.2;
 const shell=named("ship.continuous_shell");

 // One riveted/plate-built working ferry: rounded transom shoulders, slight aft rake,
 // fine forward waterline entry and broad deck. Longitudinal walk envelope remains 44 x 13.2m.
 const spec=[[-22,3.9],[-21.75,4.80],[-21.1,5.63],[-20.0,6.19],[-18.3,6.49],[-15.5,6.60],[-10.0,6.60],[-2,6.60],[5.0,6.60],[10.2,6.50],[13.5,6.12],[15.5,5.57],[17.5,4.60],[19.1,3.30],[20.5,2.04],[21.45,.91],[22,.045]];
 const curve=new T.CatmullRomCurve3(spec.map(([x,z])=>new T.Vector3(x,0,z)),false,"centripetal");
 const st=[];for(let i=0;i<=144;i++){let p=curve.getPoint(i/144);st.push([p.x,Math.min(6.6,p.z)]);}
 function halfW(x){for(let i=1;i<st.length;i++)if(x<=st[i][0]){let a=st[i-1],b=st[i];return a[1]+(b[1]-a[1])*(x-a[0])/(b[0]-a[0]);}return st[st.length-1][1]}
 function sheer(x){return x>13?Math.pow((x-13)/9,1.7)*.42:x<-19?Math.pow((-19-x)/3,1.7)*.17:0}
 // The lower deck is an external face of the same hull; shell profile closes against both deck skins.
 // At the waterline the forward hull is visibly finer than the broad rising bulwark, and the stem rakes.
 const section=[[-2.45,1],[-2.38,1],[-2.27,.999],[-2.04,.998],[-1.78,.997],[-1.33,.995],[-.84,.991],[-.40,.988],[-.16,.989],[.04,.991],[.23,.994],[.57,.997],[.93,1],[1.15,1],[1.25,1]];
 function hullPoint(x,y,f=1,side=1){
   const t=(y-L)/(U-L),front=Math.pow(Math.max(0,(x-12)/10),1.45),rear=Math.pow(Math.max(0,(-x-17)/5),1.4);
   // Stem rake toward the keel, buttock curvature and fine waterline entry at the bow.
   const X=x-front*1.16*(1-t)+rear*.43*(1-t);
   const Y=y+(t*2-1)*sheer(x);
   const taperedBow=Math.pow(Math.max(0,(x-14)/8),1.4);
   // Fine lower stem/V-entry only beyond all real walk zones. Both deck skins use the identical taper;
   // do not pinch the B-face walkable corridor or handoff aperture.
   const neck=1-front*.09*Math.sin(Math.PI*t)-taperedBow*.40*Math.pow(1-t,1.45);
   return new T.Vector3(X,Y,side*halfW(x)*f*neck);
 }
 function factorAt(y){for(let i=1;i<section.length;i++){let a=section[i-1],b=section[i];if(y<=b[0])return a[1]+(b[1]-a[1])*(y-a[0])/(b[0]-a[0]);}return 1}
 const hullBlue=M.blue.clone();hullBlue.side=T.DoubleSide;hullBlue.name="EP07 hull paint";hullBlue.color.setHex(0x293c4d);hullBlue.roughness=.64;
 const boot=M.boot.clone();boot.side=T.DoubleSide;boot.name="EP07 dark waterline paint";boot.color.setHex(0x263b42);boot.roughness=.45;
 const hullTop=M.paint.clone();hullTop.side=T.DoubleSide;hullTop.name="EP07 hull paint";hullTop.color.setHex(0x576d75);hullTop.roughness=.65;
 // Exact deck plane at a local X: interpolate the same adjacent stations used to build each deck.
 // Returns physical Y, not a nominal flat layer. The aft A face is needed for the key station.
 function deckHeightAt(x,face="A"){
   const sign=face==="B"||face==="lower"?-1:1,base=sign===1?U:L;
   let a=hullPoint(st[0][0],base,1,1),b=a;
   if(x<=a.x)return a.y;
   for(let i=1;i<st.length;i++){b=hullPoint(st[i][0],base,1,1);if(x<=b.x){let f=(x-a.x)/Math.max(1e-9,b.x-a.x);return a.y+(b.y-a.y)*f;}a=b;}
   return a.y;
 }
 function matIndex(y){return y<-.16?0:y<.23?1:2;}
 function skinAt(x,y,side,off=0){let p=hullPoint(x,y,factorAt(y),side);p.z+=side*off;return p;}
 // Build skins with continuous normals and meter UVs; multi-material bands only three draw groups per side.
 for(let side of [-1,1]){
  const v=[],uv=[],idx=[],by=[[],[],[]];let ng=section.length;
  for(let [x,w] of st)for(let [y,f] of section){let p=hullPoint(x,y,f,side);v.push(p.x,p.y,p.z);uv.push((x+22)/3.5,(y-L)/1.05);}
  for(let i=0;i<st.length-1;i++)for(let j=0;j<ng-1;j++){let a=i*ng+j,b=a+ng;let tri=side===1?[a,b,a+1,a+1,b,b+1]:[a,a+1,b,a+1,b+1,b];by[matIndex((section[j][0]+section[j+1][0])/2)].push(...tri)}
  const g=new T.BufferGeometry();for(let k=0;k<3;k++){g.addGroup(idx.length,by[k].length,k);idx.push(...by[k]);}g.setAttribute("position",new T.Float32BufferAttribute(v,3));g.setAttribute("uv",new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();
  mesh(g,[hullBlue,boot,hullTop],null,shell,"hull.curved_plates_"+side);
 }
 // Welded end closures reuse precisely the same edge vertices as the curved hull sides.
 for(let x of [st[0][0],st[st.length-1][0]]){
  const v=[],uv=[],ix=[],bands=[[],[],[]];
  for(const [y,f] of section)for(let side of [-1,1]){v.push(...hullPoint(x,y,f,side).toArray());uv.push((side+1)*.5,(y-L)/(U-L));}
  for(let j=0;j<section.length-1;j++){let a=j*2,k=matIndex((section[j][0]+section[j+1][0])/2);bands[k].push(...(x>0?[a,a+2,a+1,a+1,a+2,a+3]:[a,a+1,a+2,a+1,a+3,a+2]));}
  const g=new T.BufferGeometry();for(let k=0;k<3;k++){g.addGroup(ix.length,bands[k].length,k);ix.push(...bands[k]);}g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ix);g.computeVertexNormals();
  mesh(g,[hullBlue,boot,hullTop],null,shell,x>0?'hull.closed_stem':'hull.closed_transom');
 }
 function deck(par,base,sign,label){let v=[],uv=[],idx=[];
  for(let [x,w] of st){let a=hullPoint(x,base,1,-1),b=hullPoint(x,base,1,1);v.push(...a.toArray(),...b.toArray());uv.push((x+22)/2.0,-w/2.0,(x+22)/2.0,w/2.0);}
  for(let i=0;i<st.length-1;i++){let a=i*2;idx.push(...(sign>0?[a,a+1,a+2,a+1,a+3,a+2]:[a,a+2,a+1,a+1,a+2,a+3]))}const g=new T.BufferGeometry();g.setAttribute("position",new T.Float32BufferAttribute(v,3));g.setAttribute("uv",new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();M.deck.side=T.DoubleSide;return mesh(g,M.deck,null,par,label)
 }
 deck(root,U,1,"deck.upper.walk");deck(root,L,-1,"deck.lower.walk");
 // Hull stripe / rail construction with shaped rectangular flanges rather than decorative cylinders.
 const seamMat=mat(0x455459,.82,.12),rubMat=mat(0x2b3638,.67,.08),chalk=mat(0xd4d3c8,.78,.015);
 seamMat.name="EP07 exterior deck paint";rubMat.name="EP07 rubber";chalk.name="EP07 painted hull insignia";
 function skinStrip(side,y,w,out,depth,m,parent=shell){
  const v=[],uv=[],ix=[];
  for(let i=0;i<st.length;i++){let x=st[i][0];for(let [dy,dz] of [[-w/2,out],[w/2,out],[w/2,out+depth],[-w/2,out+depth]]){let p=skinAt(x,y+dy,side,dz);v.push(...p.toArray());uv.push((x+22)/2,dy/w+.5);}}
  for(let i=0;i<st.length-1;i++)for(let k=0;k<4;k++){let a=i*4+k,b=i*4+(k+1)%4,c=a+4,d=b+4;ix.push(a,c,b,b,c,d)}
  const g=new T.BufferGeometry();g.setAttribute("position",new T.Float32BufferAttribute(v,3));g.setAttribute("uv",new T.Float32BufferAttribute(uv,2));g.setIndex(ix);g.computeVertexNormals();m.side=T.DoubleSide;return mesh(g,m,null,parent);
 }
 const fenderMount=named("ship.actual_welded_fenders",shell);
 for(let side of [-1,1]){
  // Waterline boot-top clean edge and strong raised rubbing bands with actual section thickness.
  skinStrip(side,.22,.115,.012,.012,M.under);
  skinStrip(side,1.085,.145,.008,.063,rubMat);
  skinStrip(side,-2.31,.085,.009,.026,rubMat);
  skinStrip(side,-.78,.025,.007,.009,seamMat);
  skinStrip(side,.57,.026,.008,.008,seamMat);
  // Plate welds offset at the strakes, conform to curvature including the forward quarters.
  for(let [yb,yt,offset] of [[.24,.56,0],[.59,1.035,1.1],[-.74,-.22,.7],[-1.77,-.81,0]]){
   for(let x=-20+offset;x<=20;x+=2.78){
      const pts=[];for(let i=0;i<=8;i++){let y=yb+(yt-yb)*i/8;pts.push(skinAt(x,y,side,.012).toArray())}tube(pts,.008,seamMat,shell,false,8);
      // Limited plate spot repairs below welds: stains follow drainage and are skin-conforming.
      if((Math.floor(x*3)%4+4)%4===1){let a=skinAt(x+.045,yt-.035,side,.014),b=skinAt(x+.057,yt-.14,side,.014);rod(a.toArray(),b.toArray(),.010,M.rust,shell);}
   }
  }
  // Hull paint mark. Flat conformal ribbon, no luminous rope on top of hull.
  for(let k of [0]){
   const a=[],uv=[],ix=[];for(let j=0;j<=144;j++){let t=j/144*2*Math.PI,x=3.62*Math.sin(t)-1.25,y=.42+.54*Math.sin(2*t)+k*.035*Math.cos(t),dx=3.22*Math.cos(t),dy=.96*Math.cos(2*t),l=Math.hypot(dx,dy);for(let edge of [-1,1]){let off=.097*edge,p=skinAt(x-dy/l*off,y+dx/l*off,side,.009);a.push(...p.toArray());uv.push(j/144,(edge+1)/2)}}for(let j=0;j<144;j++){let i=j*2;ix.push(i,i+2,i+1,i+1,i+2,i+3)}const g=new T.BufferGeometry();g.setAttribute("position",new T.Float32BufferAttribute(a,3));g.setAttribute("uv",new T.Float32BufferAttribute(uv,2));g.setIndex(ix);g.computeVertexNormals();chalk.side=T.DoubleSide;mesh(g,chalk,null,shell);
  }
  // Scupper mouths below bulwark; each pair sits flush in upper hull and is placed away from bridge aperture.
  for(let x of [-19.1,-15.9,-12.7,-8.2,5.0,8.9,12.5,15.1]){
   let q=skinAt(x,1.02,side,.048);box(.29,.075,.075,q.x,q.y,q.z,M.dark,shell);for(let yoff of [-.046,.046])box(.35,.021,.08,q.x,q.y+yoff,q.z,M.mattSteel,shell);
  }
 }
 // Propeller at aft end; not an additional face or a duplicated silhouette.
 const sg=named("ship.stern_gear",shell);rod([-20.2,-1.48,0],[-22.1,-1.48,0],.17,M.steel,sg);
 let hub=cyl(.22,.45,-22.16,-1.48,0,M.brass,sg);hub.rotation.z=Math.PI/2;
 box(.10,1.38,.8,-22.25,-1.46,0,M.blue,sg);for(let k=0;k<3;k++){let g=named("prop.blade",sg);g.position.set(-22.27,-1.48,0);g.rotation.x=k*2*Math.PI/3;let q=box(.12,.8,.24,0,.57,0,M.brass,g);q.rotation.y=.42;}
 function bird(x,y,z,par,name,scale=1,angle=0){
  const g=named(name||"bronze_mechanical_bird",par);g.position.set(x,y,z);g.scale.setScalar(scale);g.rotation.y=angle;
  cyl(.19,.054,0,.03,0,M.brass,g);sphere(.18,.01,.32,0,M.bronze,g,[1.24,.89,.73]);
  const neck=tube([[.10,.36,0],[.18,.47,0],[.19,.59,0]],.069,M.bronze,g,false,14);
  sphere(.092,.21,.60,0,M.brass,g,[1.1,.9,.91]);let b=mesh(new T.ConeGeometry(.045,.18,12),M.brass,[.35,.585,0],g);b.rotation.z=-Math.PI/2;
  for(let side of [-1,1]){sphere(.016,.235,.625,.078*side,M.black,g);let w=sphere(.13,-.045,.335,.145*side,M.brass,g,[1.5,.48,.30]);w.rotation.z=-.24;
   ring(.069,.010,-.006,.35,.187*side,M.dark,g,"z");ring(.026,.009,-.006,.35,.191*side,M.brass,g,"z");
   for(let j=0;j<7;j++){let a=j*2*Math.PI/7;rod([-.006+Math.cos(a)*.031,.35+Math.sin(a)*.031,.192*side],[-.006+Math.cos(a)*.061,.35+Math.sin(a)*.061,.192*side],.006,M.brass,g);}
   for(let k=0;k<4;k++)rod([-.095,.36-k*.019,.151*side],[-.28-k*.018,.36-k*.029,.115*side],.013,M.bronze,g);
   rod([.035,.20,.07*side],[.045,.061,.083*side],.016,M.brass,g);for(let k=-1;k<=1;k++)rod([.045,.06,.083*side],[.14,.055,.083*side+k*.027],.009,M.brass,g);}
  for(let j=-1;j<=1;j++)rod([-.13,.32,j*.04],[-.37,.26,j*.075],.021,M.bronze,g);
  return g;
 }

 const roomX=[-13.3,-9.9,-6.5], roomHalf=1.625, seats=[], gateCabin=[],gateRail=[],leaves=[];
 const layers=[];
 function railLinear(a,b,z,par){if(b-a<.12)return;for(let y of [1.02,.54])rod([a,y,z],[b,y,z],y>.9?.037:.027,M.steel,par);let n=Math.ceil((b-a)/1.24);for(let i=0;i<=n;i++){let x=a+(b-a)*i/n;rod([x,.035,z],[x,1.06,z],.037,M.dark,par);box(.12,.036,.12,x,.018,z,M.dark,par);}}
 function solidWall(x0,x1,z,par,windows=[]){openWallX(x0,x1,0,H,z,.13,windows,par,Math.abs(z)<=C+.01);}
 function transverse(x,z0,z1,par,opening=null){if(!opening){box(.14,.79,z1-z0,x,.395,(z0+z1)/2,M.lowerTrim,par);box(.14,H-.79,z1-z0,x,(H+.79)/2,(z0+z1)/2,M.innerDark,par);return;}let [a,b,h]=opening;if(a>z0)box(.14,H,a-z0,x,H/2,(z0+a)/2,M.paint,par);if(b<z1)box(.14,H,z1-b,x,H/2,(b+z1)/2,M.paint,par);box(.14,H-h,b-a,x,(H+h)/2,(a+b)/2,M.paint,par);for(let z of [a,b])box(.17,h,.08,x,h/2,z,M.steel,par);box(.17,.08,b-a,x,h,(a+b)/2,M.steel,par);}
 function lamp(x,z,par,hy=H-.27){
    // Deck-mounted light with gasket, cast bell, rolled lip, opaque body & inset frosted lens.
    cyl(.11,.055,x,hy+.14,z,M.dark,par);cyl(.045,.15,x,hy+.065,z,M.mattSteel,par);
    const g=named("ship.bounded_lamp",par);g.position.set(x,hy,z);
    const pts=[[.195,-.082],[.22,-.082],[.22,-.065],[.19,-.045],[.145,.015],[.12,.05],[.10,.08]].map(p=>new T.Vector2(...p));
    mesh(new T.LatheGeometry(pts,24),M.signDark,null,g);ring(.199,.012,0,-.077,0,M.mattSteel,g,"y");
    cyl(.178,.021,0,-.077,0,M.lamp,g);for(let t=0;t<3;t++){let a=t*Math.PI*2/3;rod([.196*Math.cos(a),-.081,.196*Math.sin(a)],[.177*Math.cos(a),-.081,.177*Math.sin(a)],.009,M.mattSteel,g);}
 }
 function floorSeams(x0,x1,z0,z1,par){
    // Narrow steel butt seams and only a few removable floor service plates, always flush.
    for(let x=x0+.8;x<x1-.1;x+=1.22)box(.010,.004,z1-z0,x,.003,(z0+z1)/2,M.dark,par);
    for(let z=z0+.06;z<z1;z+=1.28)box(x1-x0,.004,.010,(x0+x1)/2,.003,z,M.dark,par);
    if(z1-z0>2&&x1-x0>15)for(let x of [x0+3.40,x0+11.9,x0+20.6])if(x<x1-.8){let z=(z0+z1)/2;for(let dx of [-.38,.38])box(.01,.004,.52,x+dx,.003,z,M.steel,par);for(let dz of [-.26,.26])box(.77,.004,.01,x,.003,z+dz,M.steel,par);for(let dx of [-.33,.33])for(let dz of [-.215,.215])cyl(.013,.005,x+dx,.004,z+dz,M.mattSteel,par,.013,7);}
 }

 // Small bevel geometry, materially separated edge band & wear, no extra occupancy.
 function filletBox(w,h,d,x,y,z,m,par,r=.02){
   r=Math.max(.004,Math.min(r,w*.19,h*.29,d*.19));let sh=new T.Shape();let a=w/2-r,b=d/2-r;
   sh.moveTo(-a,-b-r);sh.lineTo(a,-b-r);sh.quadraticCurveTo(a+r,-b-r,a+r,-b);sh.lineTo(a+r,b);sh.quadraticCurveTo(a+r,b+r,a,b+r);sh.lineTo(-a,b+r);sh.quadraticCurveTo(-a-r,b+r,-a-r,b);sh.lineTo(-a-r,-b);sh.quadraticCurveTo(-a-r,-b-r,-a,-b-r);
   let q=mesh(new T.ExtrudeGeometry(sh,{depth:h-2*r,bevelEnabled:true,bevelThickness:r,bevelSize:r*.52,bevelSegments:1,curveSegments:3,steps:1}),m,[x,y-h/2+r,z],par);q.rotation.x=-Math.PI/2;return q;
 }
 function simpleSeat(x,z,side,par,v=0){
   // Practical old ferry bench with tube frame, bolted plates, upholstered removable pads.
   for(let dx of [-.51,.51]){
     let pts=[[x+dx,.032,z-.20],[x+dx,.39,z-.20],[x+dx,.42,z+.19],[x+dx,.032,z+.19]];
     for(let j=0;j<pts.length-1;j++)rod(pts[j],pts[j+1],.026,M.mattSteel,par);
     for(let dz of [-.20,.20]){box(.11,.025,.10,x+dx,.014,z+dz,M.dark,par);cyl(.017,.015,x+dx,.031,z+dz,M.steel,par);}
     rod([x+dx,.37,z+side*.19],[x+dx,.77,z+side*.24],.026,M.mattSteel,par);
   }
   rod([x-.51,.22,z-.20],[x+.51,.22,z-.20],.023,M.mattSteel,par);
   filletBox(1.23,.075,.49,x,.428,z,M.hardwood,par,.016);
   // Upholstery differs only in small practical repair variations; no extravagant fantasy props.
   let pad=M.seatVinyl;filletBox(1.15,.065,.44,x,.493,z,pad,par,.018);
   filletBox(1.20,.265,.065,x,.654,z+side*.23,M.hardwood,par,.014);
   filletBox(1.10,.224,.047,x,.661,z+side*.19,pad,par,.012);
   for(let dx of [-.37,.37])box(.016,.004,.30,x+dx,.527,z,M.edgeRubber,par);
 }
 function table(x,z,par,w=1.35,d=.65){
   // Old tabletop laminate with rounded front corners and steel chassis.
   filletBox(w,.055,d,x,.83,z,M.hardwood,par,.015);filletBox(w-.035,.016,d-.035,x,.864,z,M.deck,par,.007);
   for(let dx of [-1,1])for(let dz of [-1,1]){let xx=x+dx*w*.43,zz=z+dz*d*.39;
     rod([xx,.040,zz],[xx,.795,zz],.032,M.mattSteel,par);box(.13,.024,.11,xx,.013,zz,M.dark,par);cyl(.015,.015,xx,.029,zz,M.steel,par);}
   for(let side of [-1,1]){rod([x-w*.43,.25,z+side*d*.39],[x+w*.43,.25,z+side*d*.39],.022,M.dark,par);
   box(w-.075,.05,.035,x,.787,z+side*(d*.39),M.dark,par);}
   for(let side of [-1,1])box(.035,.05,d*.80,x+side*w*.43,.787,z,M.dark,par);
 }
 function locker(x,z,side,par){
   // Actual two-compartment storage, flange, inset doors, louver seams and mechanical catches.
   filletBox(.55,1.04,.42,x,.545,z,M.lowerTrim,par,.014);
   box(.47,1.00,.032,x,.555,z-side*.216,M.dark,par);
   for(let k=0;k<2;k++){let y=.300+k*.51;box(.44,.475,.042,x,y,z-side*.237,M.innerDark,par);
     for(let m=0;m<3;m++)box(.18,.014,.016,x,y+.14-m*.038,z-side*.263,M.dark,par);
     rod([x+.12,y-.07,z-side*.275],[x+.12,y+.06,z-side*.275],.012,M.mattSteel,par);
     for(let yoff of [-.14,.14])box(.03,.073,.03,x-.21,y+yoff,z-side*.263,M.mattSteel,par);
   }
   filletBox(.59,.045,.46,x,1.095,z,M.hardwood,par,.01);
 }
 function intercom(x,z,faceSide,par,id){
   // Script's public voice terminal only; not an identity detector or puzzle clue display.
   let g=named("cabin.public_phone_"+id,par);g.position.set(x,1.36,z);g.rotation.y=Math.PI/2*faceSide;
   box(.31,.42,.10,0,0,0,M.dark,g);box(.292,.403,.024,0,0,.062,M.mattSteel,g);
   box(.18,.085,.021,-.025,.093,.079,M.black,g);for(let j=0;j<3;j++)box(.12,.007,.014,-.028,.115-j*.023,.095,M.dark,g);
   box(.10,.11,.027,.078,-.105,.086,M.edgeRubber,g);cyl(.025,.019,.078,-.105,.104,M.steel,g).rotation.x=Math.PI/2;
   // Receiver with end caps and hooked coiled cable, mounted on body.
   rod([-.10,-.10,.13],[-.10,.14,.13],.026,M.edgeRubber,g);for(let h of [-.105,.145])box(.075,.065,.071,-.10,h,.13,M.black,g);
   let ps=[];for(let j=0;j<30;j++){let u=j/29;ps.push([-.10+.03*Math.cos(u*8*Math.PI),-.14-u*.13,.112+.018*Math.sin(u*8*Math.PI)]);}tube(ps,.008,M.edgeRubber,g,false,28);
 }
 function paperTray(x,z,par,i){
   // Tray containing folded sheet, printed fine rules and pen; remains a neutral waiting-room object.
   box(.365,.016,.275,x,.878,z,M.dark,par);for(let s of [-1,1])box(.018,.028,.253,x+s*.177,.895,z,M.dark,par);
   let q=filletBox(.292,.014,.215,x,.895,z,M.paper,par,.004);q.rotation.y=(i%3-1)*.06;
   for(let j=0;j<5;j++)box(.23,.002,.002,x,.904,z-.071+j*.026,M.frame,par);
   rod([x-.13,.918,z+.11],[x+.085,.918,z+.085],.0065,M.black,par);sphere(.009,x+.085,.918,z+.085,M.steel,par);
 }
 function roller(x,z,par){for(let dx of [-.3,.3])cyl(.06,.034,x+dx,.017,z,M.steel,par);box(.70,.04,.15,x,.025,z,M.dark,par);}

 function exteriorRail(par,face){
   // Each face's rail follows its own genuine deck edge position, including the raked B stem.
   function foot(x,side){let p=hullPoint(x,face==="upper"?U:L,1,side);return [p.x,sheer(x),p.z-side*.10];}
   for(let side of [-1,1])for(let i=0;i<st.length-1;i+=3){
     let j=Math.min(st.length-1,i+3),a=st[i][0],b=st[j][0];if(b-a<.10)continue;
     const pcs=side>0?[[a,Math.min(-4.6,b)],[Math.max(2.82,a),b]]:(side<0&&face==="upper"?[[a,Math.min(-1.45,b)],[Math.max(1.45,a),b]]:[[a,b]]);
     for(let [u,v] of pcs){if(v-u<.10)continue;let p=foot(u,side),q=foot(v,side);for(let h of [1.02,.54])rod([p[0],p[1]+h,p[2]],[q[0],q[1]+h,q[2]],.032,M.steel,par);rod(p,[p[0],p[1]+1.04,p[2]],.038,M.dark,par);}
   }
 }
 function buildLayer(id,base,sign){
   const l=named("ship."+id,root);l.position.y=base;l.scale.y=sign;
   const walls=named(id+".walls",l),roof=named(id+".roof",l),rooms=named(id+".rooms",l),details=named(id+".fittings",l);
   const x0=-15.05,x1=13.85,rc=-4.85;const candidate=[],roomDoors=[],path=[];
   // 3 independent rooms per side; full central passage 2.66m net, clear side room door swings.
   for(let side of [-1,1])for(let i=0;i<3;i++){
     const x=roomX[i],a=x-roomHalf,b=x+roomHalf,z=side*C,oz=side*Z,g=named(id+"_candidate_"+(candidate.length+1),rooms);
     let dc=x-.91,da=dc-.56,db=dc+.56;candidate.push([x-.60,base,side*3.05]);roomDoors.push([dc,base,side*1.4]);path.push([[x-.60,base,side*3.05],[dc,base,side*2.0],[dc,base,side*1.36],[dc,base,0],[0,base,0]]);
     // Side walls are opaque; corridor side upper observation window not inter-room visual leakage.
     for(let xx of [a,b])transverse(xx,Math.min(z,oz),Math.max(z,oz),g);
     solidWall(a,b,z,g,[[da,db,.025,2.16,true,M.steel],[x-.22,b-.18,.99,2.11,false,M.frame]]);
     // Open glazed door sits at side of doorway, rotated away clear from internal approach.
     let d=doorFrame(dc,z,1.08,2.12,0,g,id+".candidate_door_"+candidate.length);d.rotation.y=(side>0?-1:1)*Math.PI*.49;
     const roomWin=[[a+.27,x-.13,1.16,2.16,false,M.steel],[x+.13,b-.28,1.16,2.16,false,M.steel]];solidWall(a,b,oz,g,roomWin);openWallX(a,b,0,H,oz-side*.074,.018,roomWin,g,true,true);
     // Desk against outer wall leaves 3m open floor; seat faces desk with actual knee-clearance.
     table(x+.58,side*4.72,g,1.56,.72);simpleSeat(x+.58,side*3.86,-side,g,i);
     const cabinetX=x-.95;locker(cabinetX,side*4.96,side,g);paperTray(x+.42,side*4.72,g,i);
     // Each compartment has a voice terminal, cable conduit, wall strip, and a physically mounted lamp.
     intercom(a+.155,side*3.88,1,g,id+"_"+candidate.length);
     rod([a+.08,1.17,side*3.88],[a+.08,.82,side*3.88],.013,M.dark,g);
     rod([a+.08,.82,side*3.88],[a+.08,.82,side*4.96],.012,M.dark,g);
     for(let zz of [side*4.08,side*4.60])box(.026,.055,.046,a+.081,.82,zz,M.mattSteel,g);
     // Maritime recessed utility plate; tiny variations of repaired insignia without introducing rule signals.
     let pan=named("cabin.utility_plate",g);pan.position.set(b-.10,1.38,side*4.22);pan.rotation.y=-Math.PI/2;
     box(.24,.18,.045,0,0,0,M.cream,pan);for(let xx of [-.060,.060]){box(.036,.065,.018,xx,0,.031,M.dark,pan);cyl(.013,.008,xx,.025,.047,M.mattSteel,pan).rotation.x=Math.PI/2;}
     for(let yy of [.055,-.055])box(.026,.008,.015,0,yy,.039,M.mattSteel,pan);
     // Stiffening seam and a scuff rail mounted against inner transverse panel, away from walking path.
     for(let xx of [a+.08,b-.08]){rod([xx,.16,side*1.48],[xx,.16,side*5.25],.025,M.dark,g);rod([xx,.79,side*1.48],[xx,.79,side*5.25],.019,M.mattSteel,g);}
     // Interior window liner sill and timber lip with proper support, gaskets remain behind frames.
     box(2.94,.045,.16,x,1.12,oz-side*.12,M.hardwood,g);box(2.93,.071,.052,x,1.065,oz-side*.075,M.mattSteel,g);
     
     lamp(x,side*3.55,g);
     // Real corridor door reveal, threshold and signage plaque.
     box(1.18,.023,.18,dc,.013,z,M.dark,g);box(.36,.20,.026,x+.50,2.42,z-side*.082,M.dark,g);
     if(typeof document!=="undefined"){let can=document.createElement("canvas");can.width=128;can.height=72;let cx=can.getContext("2d");cx.fillStyle="#233538";cx.fillRect(0,0,128,72);cx.strokeStyle="#8e9c99";cx.lineWidth=3;cx.strokeRect(4,4,120,64);cx.fillStyle="#d7d9cd";cx.font="bold 30px sans-serif";cx.textAlign="center";cx.textBaseline="middle";cx.fillText((id==="upper"?"A":"B")+"-"+String(candidate.length).padStart(2,"0"),64,36);let tex=new T.CanvasTexture(can);tex.colorSpace=T.SRGBColorSpace;let label=mesh(new T.PlaneGeometry(.34,.18),new T.MeshStandardMaterial({map:tex,roughness:.7,metalness:.12}),[x+.50,2.42,z-side*.099],g,"cabin_id_sign");if(side>0)label.rotation.y=Math.PI;}
     // Dark kick plate and metallic end cover real panel junctions; corridor wall does not extend across doorway.
     for(let [a0,b0] of [[a,da],[db,b]]){box(b0-a0,.15,.025,(a0+b0)/2,.075,z-side*.083,M.dark,g);box(b0-a0,.044,.025,(a0+b0)/2,.79,z-side*.085,M.steel,g);}
     for(let px of [a+.03,b-.03])box(.035,H-.19,.026,px,H*.5,z-side*.088,M.innerDark,g);
     // Small wall repairs sit flush, never consume walking space. Rivets/pressed seam at metal bulkhead joints.
     for(let xx of [a+.09,b-.09]){box(.024,H-.27,.018,xx,(H+.02)/2,z-side*.092,M.dark,g);for(let h of [.24,.69,2.52,2.77]){let q=sphere(.014,xx,h,z-side*.106,M.mattSteel,g,[1,1,.5]);}}
     for(let xx of [a+.24,b-.22])box(.065,.38,.015,xx,.24,oz-side*.096,M.lowerTrim,g);
     // Stitched bench seams inset from upholstery edges.
     for(let yy of [.51,.72])rod([x+.11,yy,side*3.86-side*.17],[x+1.05,yy,side*3.86-side*.17],.0045,M.fabric,g);
     floorSeams(a+.08,b-.08,Math.min(z,oz)+.08,Math.max(z,oz)-.08,g);
   }
   // Join room bank gap segments to continuous outer skin.
   for(let s of [-1,1]){
    solidWall(x0,roomX[0]-roomHalf,s*Z,walls);for(let j=0;j<2;j++)solidWall(roomX[j]+roomHalf,roomX[j+1]-roomHalf,s*Z,walls);
    solidWall(roomX[2]+roomHalf,rc,s*Z,walls);solidWall(rc,-4.6,s*Z,walls);
   }
   // True separate approach to handoff room; external exchange window is not a walking doorway.
   const exchange=named(id+".handoff_room",l);
   transverse(-4.60,C,6.75,exchange);transverse(2.82,C,6.75,exchange);
   // Entry at x -3.1 (1.4m clear), equipment at x0, with sight oriented +Z.
   solidWall(-4.6,2.82,C,exchange,[[-3.79,-2.39,.02,2.21,true,M.steel]]);
   const exchWin=[[-4.12,-1.10,1.17,2.03,false,M.steel],[-.73,.73,.95,2.05,true,M.steel],[1.07,2.42,1.12,2.32,false,M.steel]];solidWall(-4.6,2.82,6.75,exchange,exchWin);openWallX(-4.6,2.82,0,H,6.676,.018,exchWin,exchange,true,true);
   // Reinforced bay extension, contiguous with cabin deck and hull; no suspended window.
   box(7.55,.18,.20,-.89,-.091,6.69,M.deck,exchange);box(7.55,.18,1.52,-.89,H+.09,6.05,M.paint,roof);for(let x of [-4.45,-2.65,-.85,.95,2.68]){box(.12,.25,1.49,x,-.138,6.07,M.dark,exchange);rod([x,-.27,5.1],[x,-.2,6.74],.055,M.dark,exchange);}
   box(1.46,.09,.42,0,.955,6.55,M.steel,exchange);
   // Two window stop plates outside visual aperture, opaque room sides; no window-spanning rails.
   for(let x of [-.91,.91])box(.12,1.15,.13,x,1.49,6.65,M.dark,exchange);
   // Blank console mounting point for root's separate darkbox, no duplicate table.
   lamp(-1.35,3.3,exchange);lamp(1.50,3.3,exchange);
   // Work room's real wall power conduit and box; intercom close to entrance but inside opaque wall.
   intercom(2.68,2.65,-1,exchange,id+"_handoff");
   for(let xx of [-4.49,2.71])rod([xx,.16,1.56],[xx,.16,6.58],.025,M.dark,exchange);
   for(let x of [-4.4,2.64]){rod([x,2.78,6.56],[x,.82,6.56],.021,M.dark,exchange);for(let y of [1.02,2.10])box(.09,.055,.07,x,y,6.56,M.mattSteel,exchange);}
   box(.42,.40,.13,2.58,1.8,6.51,M.lowerTrim,exchange);box(.36,.34,.022,2.58,1.8,6.43,M.mattSteel,exchange);for(let k=0;k<3;k++)box(.038,.084,.026,2.50+k*.08,1.81,6.40,M.dark,exchange);
   // Ship's ordinary safety equipment mounted against opaque inner bulkhead, outside both gameplay stance and doorway.
   const exting=named(id+".ordinary_fire_extinguisher",exchange);exting.position.set(2.50,.64,1.61);
   box(.20,.42,.055,0,-.02,-.13,M.dark,exting);cyl(.082,.36,0,0,0,M.red,exting,.082,18);
   sphere(.082,0,.15,0,M.red,exting,[1,.57,1]);sphere(.082,0,-.15,0,M.red,exting,[1,.55,1]);
   for(let y of [-.11,.08])ring(.088,.014,0,y,0,M.dark,exting,"y");
   cyl(.035,.055,0,.204,0,M.brass,exting);rod([-.055,.24,0],[.065,.24,0],.018,M.mattSteel,exting);
   tube([[.033,.23,0],[.125,.20,.03],[.154,.095,.025],[.133,-.04,.01]],.014,M.edgeRubber,exting,false,16);
   box(.085,.105,.012,0,-.005,.083,M.cream,exting);for(let y of [-.043,-.018,.007])box(.057,.003,.012,0,y,.091,M.black,exting);
   // Observation window lower timber sill, no visual bars over the opening, no additional clue.
   box(3.02,.045,.16,-2.61,1.14,6.60,M.hardwood,exchange);
   
   // Port side circulation: genuine return door at x0, sliding two leaves; adjacent storage room.
   solidWall(-4.6,2.82,-Z,walls,[[-4.1,-2.0,.98,2.20,false,M.steel],[-1.35,1.35,.02,2.39,true,M.steel]]);
   for(let xx of [-4.6,2.82])transverse(xx,-Z,-C,walls);
   solidWall(-4.6,2.82,-C,walls,[[-1.40,1.40,.02,2.35,true,M.steel]]);
   if(id==="upper"){for(let s of [-1,1]){let g=named("return.cabin_gate.leaf_"+s,l);g.position.set(s*.66,0,-Z);
     box(1.34,1.17,.09,0,.60,0,M.paint,g);box(1.34,.25,.09,0,2.27,0,M.paint,g);for(let xx of [-.61,.61])box(.12,.97,.09,xx,1.73,0,M.paint,g);windowX(0,1.72,.015,1.08,.89,g,M.steel);rod([-.45,1.12,-.08],[-.45,1.28,-.08],.022,M.steel,g);gateCabin.push({s,g});}
     box(5.38,.07,.14,0,2.44,-Z,M.dark,l);
   }
   // Separate fore passage enables crew access to outer deck independent of handoff aperture.
   for(let s of [-1,1])solidWall(2.82,8.48,s*Z,walls,[[3.22,4.52,.025,2.22,true,M.steel],[5.1,6.7,1.06,2.26,false,M.steel],[6.94,8.15,1.06,2.26,false,M.steel]]);
   transverse(2.84,-C,C,walls,[-1.28,1.28,2.34]);
   transverse(8.49,-Z,Z,walls,[-.75,.75,2.25]);
   // Raised wheelhouse: separate higher roof and faceted wrap around bow, not a duplicate flat passenger cabin.
   const wheelhouse=named(id+".wheelhouse",l),PH=H+.85,PZ=3.95;
   // Passenger cabin's small step rises over its forward front. Real glazing extends into the taller pilot cab.
   for(let side of [-1,1])openWallX(8.49,13.36,0,PH,side*PZ,.13,[[8.74,10.1,1.17,2.96,false,M.steel],[10.27,11.62,1.17,2.96,false,M.steel],[11.79,13.16,1.17,2.96,false,M.steel]],wheelhouse);
   const contour=[[-PZ,13.36],[-3.48,13.80],[-2.78,14.12],[-1.63,14.35],[0,14.43],[1.63,14.35],[2.78,14.12],[3.48,13.80],[PZ,13.36]];
   // Build forward glazing precisely between physical sills and corner pillars along curved outline.
   for(let j=0;j<contour.length-1;j++){
     let [z0,x0]=contour[j],[z1,x1]=contour[j+1],dx=x1-x0,dz=z1-z0,w=Math.hypot(dx,dz);
     let f=named("pilot.wrap.pane_"+j,wheelhouse);f.position.set((x0+x1)/2,0,(z0+z1)/2);f.rotation.y=Math.atan2(dx,dz);
     box(.15,1.15,w+.025,0,.575,0,M.paint,f);box(.15,PH-3.24,w+.025,0,(PH+3.24)/2,0,M.paint,f);
     box(.022,2.08,w-.085,0,2.195,0,M.glass,f).castShadow=false;
     for(let z of [-w/2,w/2])box(.18,2.11,.09,0,2.195,z,M.steel,f);
     for(let y of [1.15,3.24])box(.18,.055,w,0,y,0,M.dark,f);
   }
   // Separate beveled roof: overhanging rounded contour makes the bow wheelhouse profile legible.
   const sh=new T.Shape();sh.moveTo(8.26,-PZ-.16);sh.lineTo(13.43,-PZ-.16);sh.lineTo(14.06,-3.55);sh.lineTo(14.45,-2.83);sh.lineTo(14.69,-1.70);sh.lineTo(14.75,0);sh.lineTo(14.69,1.70);sh.lineTo(14.45,2.83);sh.lineTo(14.06,3.55);sh.lineTo(13.43,PZ+.16);sh.lineTo(8.26,PZ+.16);sh.quadraticCurveTo(8.13,PZ+.16,8.13,PZ);sh.lineTo(8.13,-PZ);sh.quadraticCurveTo(8.13,-PZ-.16,8.26,-PZ-.16);
   let cap=mesh(new T.ExtrudeGeometry(sh,{depth:.16,bevelEnabled:true,bevelSize:.09,bevelThickness:.07,bevelSegments:2,curveSegments:8}),M.paint,[0,PH+.07,0],roof,"wheelhouse.cap");cap.rotation.x=-Math.PI/2;
   for(let j=0;j<contour.length-1;j++){let [z0,x0]=contour[j],[z1,x1]=contour[j+1];rod([x0+.055,PH-.02,z0],[x1+.055,PH-.02,z1],.035,M.dark,roof);}
   box(.80,.84,4.30,12.78,.44,0,M.paint,wheelhouse);box(.84,.08,4.38,12.64,.90,0,M.dark,wheelhouse);for(let z=-1.75;z<=1.76;z+=.48){box(.22,.12,.33,12.31,.98,z,M.black,wheelhouse);cyl(.07,.027,12.30,1.08,z,M.brass,wheelhouse);}
   ring(.36,.034,12.08,1.36,0,M.wood,wheelhouse,"x");for(let k=0;k<6;k++){let a=k*Math.PI/3;rod([12.08,1.36,0],[12.08,1.36+.34*Math.cos(a),.34*Math.sin(a)],.016,M.brass,wheelhouse);}
   cyl(.19,.47,10.95,.25,0,M.dark,wheelhouse);box(.60,.14,.58,10.95,.51,0,M.wood,wheelhouse);box(.09,.50,.57,10.70,.80,0,M.dark,wheelhouse);
   // At aft bulkhead true corridor door into open stern deck.
   transverse(x0,-Z,Z,walls,[-1.28,1.28,2.30]);
   // Ceiling: structural beams and lamp mounts. clear beam underside 2.90m.
   // Passenger cabin roof uses rounded overhang and formed drip edge, preserving height.
   const rs=new T.Shape();rs.moveTo(x0-.17,-Z+.10);rs.quadraticCurveTo(x0-.17,-Z-.19,x0+.15,-Z-.19);rs.lineTo(8.54,-Z-.19);rs.lineTo(8.54,Z+.19);rs.lineTo(x0+.15,Z+.19);rs.quadraticCurveTo(x0-.17,Z+.19,x0-.17,Z-.10);rs.closePath();
   // One rolled steel roof, not a rectangular plate. Bevel/overhang at perimeter and gentle transverse crown.
   const rv=[],ru=[],ri=[],nx=44,nz=18,xa=x0-.17,xb=8.54,hw=Z+.19;
   for(let layer=0;layer<2;layer++)for(let i=0;i<=nx;i++)for(let j=0;j<=nz;j++){
    const u=i/nx,v=j/nz,xx=xa+(xb-xa)*u,corner=.21*(Math.pow(Math.max(0,.06-u)/.06,2)+Math.pow(Math.max(0,u-.96)/.04,2)),zz=(v*2-1)*(hw-corner);
    const cy=H+.035+(layer?.15:0)+(layer?.215:0)*(1-Math.pow(zz/hw,2));
    rv.push(xx,cy,zz);ru.push((xx-xa)/2,zz/2);
   }
   const ns=(nx+1)*(nz+1),ii=(i,j)=>i*(nz+1)+j;
   for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){let a=ii(i,j),b=ii(i+1,j),c=ii(i+1,j+1),d=ii(i,j+1);ri.push(a,b,d,b,c,d,a+ns,d+ns,b+ns,b+ns,d+ns,c+ns);}
   function rim(a,b){ri.push(a,a+ns,b,b,a+ns,b+ns);}for(let i=0;i<nx;i++){rim(ii(i,0),ii(i+1,0));rim(ii(i+1,nz),ii(i,nz));}for(let j=0;j<nz;j++){rim(ii(0,j+1),ii(0,j));rim(ii(nx,j),ii(nx,j+1));}
   const rg=new T.BufferGeometry();rg.setAttribute('position',new T.Float32BufferAttribute(rv,3));rg.setAttribute('uv',new T.Float32BufferAttribute(ru,2));rg.setIndex(ri);rg.computeVertexNormals();let roofMat=M.paint.clone();roofMat.name='EP07 marine roof paint';roofMat.color.setHex(0x647578);roofMat.roughness=.83;roofMat.side=T.DoubleSide;mesh(rg,roofMat,null,roof,'passenger.roof');
   for(let side of [-1,1]){
     rod([x0+.10,H-.03,side*(Z+.14)],[8.40,H-.03,side*(Z+.14)],.065,M.dark,roof);
     rod([x0+.12,H+.14,side*(Z+.17)],[8.43,H+.14,side*(Z+.17)],.040,M.steel,roof);
     // External welded panels and a continuous low rub strip interrupt the broad plain wall.
     rod([x0+.15,.77,side*(Z+.09)],[-4.75,.77,side*(Z+.09)],.045,M.dark,details);
     rod([2.98,.77,side*(Z+.09)],[8.39,.77,side*(Z+.09)],.045,M.dark,details);
     for(let x of [-14.98,-11.60,-8.20,-4.88,2.91,8.38]){box(.13,H-.10,.045,x,(H-.1)/2,side*(Z+.082),M.dark,details);}
     // Vent housings, drained by a short continuous external conduit.
     for(let x of [-11.60,-8.20,-4.88]){box(.32,.48,.16,x,2.52,side*(Z+.135),M.dark,details);for(let q=0;q<4;q++)box(.27,.035,.04,x,2.35+q*.105,side*(Z+.23),M.steel,details);}
   }
   for(let x=x0+.26;x<x1;x+=1.8)box(.18,.15,2*Z-.08,x,H-.075,0,M.dark,roof);
   for(let z of [-1.1,1.10]){rod([x0,H-.20,z],[x1,H-.20,z],.046,M.dark,roof);for(let x=x0+.45;x<x1;x+=1.8)box(.08,.12,.16,x,H-.20,z,M.steel,roof);}
   for(let x=-13.3;x<8;x+=3.4)lamp(x,0,roof);
   floorSeams(x0+.08,x1-.08,-C+.08,C-.08,details);
   // Narrow bulkhead panels, conduits and emergency equipment at service node rather than repeating every room.
   for(let side of [-1,1]){rod([x0+.1,2.64,side*(C-.06)],[rc-.14,2.64,side*(C-.06)],.021,M.mattSteel,details);
     for(let x of [-14.6,-11.9,-8.6,-5.3])box(.055,.061,.07,x,2.64,side*(C-.06),M.dark,details);
   }
   // Mounted connection box is deliberately shallow and above the normal elbow height.
   box(.32,.26,.083,-2.65,2.02,-C+.048,M.lowerTrim,walls);box(.28,.22,.016,-2.65,2.02,-C+.097,M.mattSteel,walls);
   rod([-2.65,2.15,-C+.063],[-2.65,2.64,-C+.063],.019,M.dark,walls);
   
   // Aft canopy with service corridor remains open. Upper outside boundary; side-to-quay platform real solid.
   const rail=named(id+".outer_rail",l);exteriorRail(rail,id);
   // Quay deck broad enough to reach bridge centerline; y=0 exactly.
   box(2.88,.17,.55,0,-.085,6.73,M.deck,l);for(let x of [-1.42,1.42])rod([x,0,6.88],[x,1.02,6.94],.035,M.dark,l);
   if(id==="upper"){box(2.85,.17,.37,0,-.085,-6.59,M.deck,l);box(5.6,.042,.09,0,.025,-6.56,M.dark,l);for(let s of [-1,1]){
     let g=named("return.rail_gate.leaf_"+s,l);g.position.set(s*.70,0,-6.56);box(1.43,.63,.08,0,.345,0,M.paint,g);for(let xx of [-.64,.64])rod([xx,.68,0],[xx,1.03,0],.035,M.dark,g);rod([-.70,1.03,0],[.70,1.03,0],.035,M.steel,g);gateRail.push({s,g});}}
   // Service lanes run beside hull: no table at exchange window, no camera-only facade.
   layers.push({layer:l,walls,roof,rooms,detail:details,walkY:base,candidate,roomDoors,path,exchange});return layers[layers.length-1];
 }
 const upper=buildLayer("upper",U,1), lower=buildLayer("lower",L,-1);
 // Upper raised wheelhouse mask / radar / funnel / ventilation: silhouette deliberately higher at bow.
 const sup=named("ship.upper.roofgear",upper.roof);
 // Raised pilot cabin weather canopy, independent navigation gear and functional tied roof equipment.
 let wf=named("ship.pilot.rain_guard",upper.roof);
 for(let z of [-3.84,3.84]){rod([8.42,H+.55,z],[13.31,H+.55,z],.051,M.dark,wf);rod([8.40,H+.61,z],[13.39,H+.61,z],.028,M.mattSteel,wf);}
 // Low dorsal ventilation trunk has flashed penetrations and a removable access panel, not floating blocks.
 const vent=named("ship.roof.ventilation",sup);box(3.65,.12,.88,4.32,H+.26,-1.25,M.dark,vent);filletBox(3.42,.47,.77,4.32,H+.515,-1.25,M.under,vent,.05);
 for(let k=0;k<6;k++)box(.34,.06,.022,3.0+k*.53,H+.58,-.85,M.dark,vent);
 
 // Single roof emergency raft cradle, canister and lash straps, visually identifiable ferry equipment.
 const em=named("ship.roof.safety_raft",sup);
 for(let x of [-13.65,-12.63]){
   box(.22,.10,.79,x,H+.25,-3.63,M.dark,em);rod([x,H+.30,-3.94],[x,H+.56,-3.87],.04,M.dark,em);rod([x,H+.30,-3.32],[x,H+.56,-3.39],.04,M.dark,em);
 }
 let life=cyl(.34,1.32,-13.14,H+.61,-3.63,M.cream,em,.34,24);life.rotation.z=Math.PI/2;
 for(let x of [-13.8,-12.48])sphere(.34,x,H+.61,-3.63,M.cream,em,[.34,1,1]);
 for(let x of [-13.62,-12.66]){let r=ring(.348,.021,x,H+.61,-3.63,M.dark,em,"x");rod([x,H+.33,-3.95],[x,H+.18,-3.95],.021,M.dark,em);rod([x,H+.33,-3.31],[x,H+.18,-3.31],.021,M.dark,em);}
// Compact weather cowl and sealed stacks located over service room, with continuous base flashing.
 for(let x of [6.08,6.72]){cyl(.20,.085,x,H+.285,-1.25,M.dark,vent);cyl(.143,.47,x,H+.52,-1.25,M.mattSteel,vent);cyl(.235,.073,x,H+.79,-1.25,M.dark,vent);}

 for(let z of [-3.65,3.65])rod([8.60,H+1.12,z],[13.55,H+1.12,z],.035,M.dark,sup);
 for(let x of [-13.8,-10.4,-2.1,5.8]){cyl(.20,.41,x,H+.39,-.65,M.dark,sup);cyl(.27,.07,x,H+.61,-.65,M.steel,sup);}
 rod([12.4,H+1.10,0],[11.6,H+3.04,0],.065,M.steel,sup);rod([11.8,H+2.12,-.97],[11.8,H+2.12,.97],.04,M.steel,sup);for(let s of [-1,1])rod([11.6,H+3.04,0],[9.1,H+1.10,s*2],.012,M.steel,sup);sphere(.105,11.6,H+3.14,0,M.lamp,sup);
 box(.14,.11,1.58,11.9,H+1.72,0,M.white,sup);cyl(.13,.42,11.9,H+1.49,0,M.dark,sup);
 function bollard(x,z,p,base=0){cyl(.22,.08,x,base+.040,z,M.dark,p);cyl(.15,.39,x,base+.235,z,M.dark,p);cyl(.23,.07,x,base+.43,z,M.steel,p);}
 const forecastle=named("ship.upper.foredeck",upper.layer);
 for(let s of [-1,1]){for(let x of [15.8,17.35])bollard(x,s*(halfW(x)-.62),forecastle);for(let x of [18.9,20.65]){let gg=ring(.48,.15,x,.39,s*(halfW(x)+.08),M.rubber,forecastle,"z");gg.rotation.y=s*(x-17)*.18;}}
 box(1.63,.15,1.22,17.6,.095,0,M.dark,forecastle);let winch=cyl(.32,1.22,17.6,.42,0,M.steel,forecastle);winch.rotation.x=Math.PI/2;for(let s of [-1,1]){cyl(.42,.07,17.6,.42,s*.66,M.dark,forecastle).rotation.x=Math.PI/2;}for(let i=0;i<10;i++)ring(.335,.029,17.6,.42,-.54+i*.12,M.rope,forecastle,"z");
 // Stern dry deck entry and split key rack space with realistic weather cover; not duplicate interactive hero props.
 const aft=named("ship.upper.aft",upper.layer);
 // Aft working canopy is a lower half-roof stepped down and backed by passenger cabin; open on stern and port.
 let roofA=named("ship.upper.aft_canopy",upper.roof);
 filletBox(5.84,.10,4.84,-18.19,H-.48,2.80,M.under,roofA,.036);
 for(let x of [-21.03,-18.12,-15.31])for(let z of [.47,5.06]){let y=deckHeightAt(x,'A')-U;box(.17,.030,.17,x,y+.015,z,M.dark,roofA);rod([x,y+.03,z],[x,H-.52,z],.053,M.dark,roofA);rod([x,y+2.08,z],[x+.29,H-.55,z],.033,M.mattSteel,roofA);}
 for(let x of [-20.45,-19.1,-17.75,-16.4])box(.07,.10,4.66,x,H-.56,2.80,M.dark,roofA);
 for(let z of [.51,5.04])rod([-21.14,H-.48,z],[-15.25,H-.48,z],.041,M.steel,roofA);
 // Raised bow bulwark plates, curving with hull sheer and actual paint breaks.
 for(let side of [-1,1])for(let i=0;i<st.length-1;i+=3){let j=Math.min(st.length-1,i+3),[a,aw]=st[i],[b,bw]=st[j];if(a<15)continue;
  let za=side*(aw-.10),zb=side*(bw-.10),ha=.58+Math.max(0,a-15)*.145,hb=.58+Math.max(0,b-15)*.145;
  const va=[a,sheer(a),za,b,sheer(b),zb,a,sheer(a)+ha,za,b,sheer(b)+hb,zb],g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(va,3));g.setAttribute('uv',new T.Float32BufferAttribute([0,0,1,0,0,1,1,1],2));g.setIndex([0,1,2,1,3,2]);g.computeVertexNormals();mesh(g,M.paint,null,forecastle);rod([a,sheer(a)+ha,za],[b,sheer(b)+hb,zb],.045,M.dark,forecastle);
 }

 // Keep the stern work aisle and key furniture clear: the positive-side mooring gear
 // is placed on actual outboard deck, beyond the cabinet, and feet follow deck sheer.
 const aftMooring=named("ship.upper.aft_mooring",aft);
 for(let side of [-1,1]){
    let sideGroup=named(side>0?"ship.aft_mooring_starboard":"ship.aft_mooring_port",aftMooring);
    let bx=side>0?-19.80:-20.25,bz=side>0?5.38:-4.40,base=deckHeightAt(bx,"A")-U;
    bollard(bx,bz,sideGroup,base);
    // continuous nested stowed rope, not five intersecting floating donuts: each turn bears on deck
    let cx=side>0?-20.57:-20.30,cz=side>0?5.19:-3.95,pts=[];
    const turns=4.85,n=240;
    for(let i=0;i<=n;i++){let u=i/n,a=u*Math.PI*2*turns,r=.175+.232*u,x=cx+Math.cos(a)*r,z=cz+Math.sin(a)*r*.83;let y=deckHeightAt(x,"A")-U+.026;pts.push([x,y,z]);}
    tube(pts,.026,M.rope,sideGroup,false,n);
    const last=pts[pts.length-1],lead=[last,[last[0]+.14,last[1]+.005,last[2]],[bx-.22,deckHeightAt(bx-.22,'A')-U+.029,bz-.12],[bx-.18,base+.20,bz-.10],[bx-.09,base+.225,bz-.16],[bx+.16,base+.225,bz-.05],[bx+.10,base+.25,bz+.14],[bx-.15,base+.25,bz+.07]];
    tube(lead,.026,M.rope,sideGroup,false,38);
 }
 for(let s of [-1,1]){let g=named("stern.gate."+s,aft);g.position.set(-21.47,0,s*2.15);rod([0,0,0],[0,2.0,0],.064,M.dark,g);let leaf=named("stern.gate.leaf."+s,g);leaf.rotation.y=s*Math.PI*.45;box(.11,1.48,1.35,0,.94,-s*.68,M.paint,leaf);for(let y of [.25,1.63])box(.15,.07,1.37,0,y,-s*.68,M.steel,leaf);leaves.push({s,leaf});}
 const apron=named("stern.six_panel_hinged_apron",aft);apron.position.set(-21.5,.035,0);box(.15,.65,4.35,0,.325,0,M.paint,apron);for(let i=0;i<6;i++){let z=-1.8+i*.72;box(.02,.41,.54,.09,.35,z,M.black,apron);for(let k of [-1,1]){box(.042,.045,.59,.12,.35+k*.225,z,M.steel,apron);box(.042,.48,.05,.12,.35,z+k*.285,M.steel,apron);}}apron.rotation.z=Math.PI/2;

 // Old tires properly tethered to reinforced shell brackets; no attachments placed within bridge envelope.
 const fenderSet=named("ship.tethered_tire_fenders",root);
 for(let side of [-1,1])for(let x of [-18.3,-14.9,-10.9,-6.0,5.7,9.7,13.1,16.2]){
    let top=skinAt(x,1.08,side,.06),center=skinAt(x,.63,side,.145),a=new T.Vector3(center.x,center.y,center.z);let q=ring(.415,.13,a.x,a.y,a.z,M.rubber,fenderSet,"z");
    // Facing hull's curved sides; rotate tangent by local change in hull width.
    let slope=(halfW(x+.05)-halfW(x-.05))/.10;q.rotation.y=-side*Math.atan(slope);
    let p=skinAt(x,1.14,side,.043);box(.23,.12,.11,p.x,p.y,p.z,M.dark,fenderSet);ring(.048,.013,p.x,p.y+.045,p.z+side*.064,M.steel,fenderSet);
    // Chain links alternate orientation and follow short fall from fixed pad eye to tire crown.
    let tz=a.z+side*.024,ty=a.y+.43,px=p.x,py=p.y+.045,pz=p.z+side*.06;
    for(let i=0;i<4;i++){let f=i/3,cx=px*(1-f)+a.x*f,cy=py*(1-f)+ty*f,cz=pz*(1-f)+tz*f;let r=ring(.031,.010,cx,cy,cz,M.mattSteel,fenderSet);r.rotation.y=i%2*Math.PI/2;}
 }
 const marks=[];for(let la of layers)for(let s of [-1,1])for(let x=-14.9;x<8.44;x+=.44)if(!(s===1&&x> -4.60&&x<2.82))for(let yy of [.18,H-.16])marks.push([x,la.walkY+la.layer.scale.y*yy,s*(Z+.072)]);
 const inst=new T.InstancedMesh(new T.SphereGeometry(.016,5,4),M.steel,marks.length),obj=new T.Object3D();marks.forEach(([x,y,z],i)=>{obj.position.set(x,y,z);obj.scale.set(1,1,.62);obj.updateMatrix();inst.setMatrixAt(i,obj.matrix)});root.add(inst);inst.name="rivet_rows";
 const anchor={origin:[0,0,0],waterline:[0,0,0],bow:[22,U,0],stern:[-22,U,0],upperDeck:[0,U,0],lowerDeck:[0,L,0],upperWalk:[0,U,0],lowerWalk:[0,L,0],
 upperHandoff:[0,U+1.35,6.75],lowerHandoff:[0,L-1.35,6.75],upperWindow:[0,U+1.35,6.75],lowerWindow:[0,L-1.35,6.75],handoffUpper:[0,U+1.35,6.75],handoffLower:[0,L-1.35,6.75],upperObserveWindow:[-2.61,U+1.60,6.75],lowerObserveWindow:[-2.61,L-1.60,6.75],
 upperSender:[0,U,5.90],lowerSender:[0,L,5.90],upperHandoffEntry:[-3.09,U,C],lowerHandoffEntry:[-3.09,L,C],
 upperBridge:[0,U,7],lowerBridge:[0,L,7],bridgeUpper:[0,U,7],bridgeLower:[0,L,7],shoreUpper:[0,U,7],shoreLower:[0,L,7],
 upperCorridor:[-14.3,U,0],lowerCorridor:[-14.3,L,0],candidateUpper:upper.candidate,candidateLower:lower.candidate,
 candidateDoorsUpper:upper.roomDoors,candidateDoorsLower:lower.roomDoors,candidatePathUpper:upper.path,candidatePathLower:lower.path,
 keyStation:[-20.95,U+.865,3.5],keyStationFeet:[[-21.66,deckHeightAt(-21.66),3.16],[-21.66,deckHeightAt(-21.66),3.84],[-20.24,deckHeightAt(-20.24),3.16],[-20.24,deckHeightAt(-20.24),3.84]],sternEntrance:[-21.5,deckHeightAt(-21.5),0],pilotUpper:[11,U,0],pilotLower:[11,L,0],
 returnGate:[0,U,-6.6],returnGateDeck:[0,U,-6.56],returnGateCabin:[0,U,-Z],returnMerge:[0,U,0],
 returnPath:[[0,U,0],[0,U,-1.4],[0,U,-Z],[0,U,-6.6]],returnGateOpen:false,
 roomCount:12,shipLength:shipLen,shipBeam:beam,corridorClearWidth:2*C-.13,roomClearSize:[3.11,3.80,H-.15],referenceOpenSternLength:6.95,previewCameras:{corridor:{eye:[-14.35,U+1.65,0],target:[0,U+1.65,0]},cabin:{eye:[-12.25,U+1.67,2.02],target:[-13.56,U+1.20,4.72]}}};
 const animation={setReturnGate(open){let k=!!open;for(let {s,g} of gateCabin)g.position.x=s*(k?2.1:.66);for(let {s,g} of gateRail)g.position.x=s*(k?2.15:.70);anchor.returnGateOpen=k;return k;},setSternGate(open){apron.rotation.z=open?Math.PI/2:0;for(let {s,leaf} of leaves)leaf.rotation.y=open?s*Math.PI*.45:0;},setCutaway(mode){upper.roof.visible=mode!=="upper"&&mode!=="both";lower.roof.visible=mode!=="lower"&&mode!=="both";},upper,lower};

 // Collision data derived from the same geometry before visible static batching.
 // World ship-local meter frame; each face describes its actual Y span. Use dynamic return state.
 function collectWalk(){
   root.updateMatrixWorld(true);
   const staticOb=[],dynamic=[];
   
   function addBounds(o,face,tag,out){
     const inv=new T.Matrix4().copy(root.matrixWorld).invert();const b=new T.Box3();o.traverse(q=>{if(!q.isMesh||!q.geometry?.attributes?.position)return;if(!q.geometry.boundingBox)q.geometry.computeBoundingBox();const m=new T.Matrix4().multiplyMatrices(inv,q.matrixWorld);let r=q.geometry.boundingBox.clone().applyMatrix4(m);b.union(r);});if(b.isEmpty())return;
     let base=face==="A"?U:L,sign=face==="A"?1:-1;
     const lo=Math.min(sign*(b.min.y-base),sign*(b.max.y-base)),hi=Math.max(sign*(b.min.y-base),sign*(b.max.y-base));
     if(hi<.11||lo>2.35||b.max.x-b.min.x<.018||b.max.z-b.min.z<.018)return;
     // local y extent (+global y in upper, -global y in lower); retain real wall apertures.
     out.push({face,id:tag+"::"+o.id,dynamic:out!==staticOb,xMin:b.min.x,xMax:b.max.x,zMin:b.min.z,zMax:b.max.z,yMin:b.min.y,yMax:b.max.y,active:true});
   }
   // Candidate furniture and wall components captured individually. Exclude lamps/small loose items.
   for(let lay of layers){
     const face=lay===upper?"A":"B",sign=face==="A"?1:-1,base=lay.walkY;
     const collect=g=>g.traverse(o=>{
       if(!o.isMesh||!o.visible)return;
       const label=o.parent?.name||g.name;
       if(o.material===M.lamp||o.material===M.paper||o.material===M.binding||o.material===M.brass)return;
       // Glass is a collision pane; handoff opening has no pane. Cabinet, desks, seatbacks remain solid.
       addBounds(o,face,label,staticOb);
     });
     collect(lay.walls);collect(lay.rooms);collect(lay.exchange);
     // Wheelhouse fittings and partitions.
     if(face==="A"){let mooring=lay.layer.getObjectByName("ship.upper.aft_mooring");if(mooring)collect(mooring);}
     const pilot=lay.layer.getObjectByName((face==="A"?"upper":"lower")+".wheelhouse");if(pilot)collect(pilot);
   }
   for(let {g} of gateCabin.concat(gateRail))dynamic.push({g,face:"A"});
   return {staticOb,dynamic,addBounds};
 }
 const walking=collectWalk();
 function getWalkSurfaces(){
   let out=[];
   // Actual deck flat middle; boundary stripes conservative with no footprint beyond physical hull.
   for(let face of ["A","B"]){let base=face==="A"?U:L;
     const zones=[[-19,-17,6.35],[-17,10,6.55],[10,13.7,6.00],[-4.6,2.82,6.74],[-1.43,1.43,6.99]];
     for(let [a,b,w] of zones){let z0=-w,z1=w;if(w>6.66){z0=6.58;z1=w;}out.push({face,id:"deck",xMin:a,xMax:b,zMin:z0,zMax:z1,yMin:base-.04,yMax:base+.04,y:base});}
     // Actual aft working deck (A only). Small continuous strips use conservative width of
     // the same deck geometry and actual piecewise-linear Y; no rectangle projects over water.
     if(face==="A"){
       const lo=-21.90,hi=-19.00,step=.10;
       for(let i=0,a=lo;a<hi-1e-6;i++,a=lo+i*step){
         const b=Math.min(hi,a+step),c=(a+b)*.5;
         // Sample all intersecting hull stations as well as both strip endpoints.
         let w=Math.min(halfW(a),halfW(b),halfW(c));
         for(let [x,z] of st)if(x>a&&x<b)w=Math.min(w,z);
         w-=.10;
         const y=deckHeightAt(c,"A"),ya=deckHeightAt(a,"A"),yb=deckHeightAt(b,"A");
         out.push({face,id:"aft_deck_strip_"+i,xMin:a,xMax:b,zMin:-w,zMax:w,yMin:Math.min(ya,yb)-.012,yMax:Math.max(ya,yb)+.012,y});
       }
     }
     // Return extension exists only on A.
     if(face==="A")out.push({face,id:"return_extension",xMin:-1.39,xMax:1.39,zMin:-6.76,zMax:-6.50,y:base,yMin:base-.04,yMax:base+.04});
   }
   return out;
 }
 function getWalkObstacles(){
   root.updateMatrixWorld(true);let a=walking.staticOb.slice();
   for(let {g,face} of walking.dynamic)walking.addBounds(g,face,g.name,a);
   return a;
 }
 // Batch only unnamed, static direct Mesh siblings; keep all named interaction pivots and IDs.
 function batchStatic(g){
   g.children.slice().forEach(ch=>{if(ch.isGroup)batchStatic(ch);});
   const buckets=new Map();
   for(const ch of g.children.slice()){
    if(!ch.isMesh||ch.isInstancedMesh||ch.name||!ch.visible||Array.isArray(ch.material))continue;
    const gg=ch.geometry;if(!gg.attributes.position||!gg.attributes.normal)continue;
    const key=ch.material.uuid+"|"+ch.castShadow+"|"+ch.receiveShadow;
    if(!buckets.has(key))buckets.set(key,[]);buckets.get(key).push(ch);
   }
   for(const xs of buckets.values()){
    if(xs.length<3)continue;
    let p=[],n=[],uv=[],idx=[],nV=0;
    for(const mesh0 of xs){
     mesh0.updateMatrix();let a=mesh0.geometry.attributes,normalMatrix=new T.Matrix3().getNormalMatrix(mesh0.matrix);
     for(let i=0;i<a.position.count;i++){let v=new T.Vector3().fromBufferAttribute(a.position,i).applyMatrix4(mesh0.matrix),nn=new T.Vector3().fromBufferAttribute(a.normal,i).applyMatrix3(normalMatrix).normalize();p.push(v.x,v.y,v.z);n.push(nn.x,nn.y,nn.z);if(a.uv)uv.push(a.uv.getX(i),a.uv.getY(i));else uv.push(0,0);}
     if(mesh0.geometry.index){for(let j=0;j<mesh0.geometry.index.count;j++)idx.push(nV+mesh0.geometry.index.getX(j));}
     else for(let j=0;j<a.position.count;j++)idx.push(nV+j);
     nV+=a.position.count;
    }
    const geo=new T.BufferGeometry();geo.setAttribute("position",new T.Float32BufferAttribute(p,3));geo.setAttribute("normal",new T.Float32BufferAttribute(n,3));geo.setAttribute("uv",new T.Float32BufferAttribute(uv,2));geo.setIndex(idx);
    let out=new T.Mesh(geo,xs[0].material);out.castShadow=xs[0].castShadow;out.receiveShadow=xs[0].receiveShadow;out.name="static_batch";
    for(const q of xs){g.remove(q);q.geometry.dispose();}g.add(out);
   }
 }

 batchStatic(root);return {group:root,anchors:anchor,animation,upper,lower,getWalkSurfaces,getWalkObstacles,deckHeightAt};
};})();
