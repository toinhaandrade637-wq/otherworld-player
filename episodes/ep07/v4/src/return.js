(function(){
"use strict";
window.buildReturnShip=function(ctx){
 const T=ctx.THREE||window.THREE, root=new T.Group(); root.name="returnShip.one_hull";
 const mats=ctx.mats||{}, M={}; let seed=0x1616abcd;
 function rnd(){seed=(1664525*seed+1013904223)>>>0;return seed/4294967296;}
 function mat(color,roughness=.64,metalness=.25,extra={}){return new T.MeshStandardMaterial({color,roughness,metalness,...extra});}
 function noiseTexture(kind){
  if(typeof document==="undefined")return null;
  const c=document.createElement("canvas"); c.width=c.height=256;const q=c.getContext("2d");
  q.fillStyle=kind==="deck"?"#9ca4a2":"#e1ded3";q.fillRect(0,0,256,256);
  for(let i=0;i<10000;i++){let v=Math.floor(95+rnd()*70),a=.018+rnd()*.105;q.fillStyle="rgba("+v+","+v+","+v+","+a+")";q.fillRect(rnd()*256,rnd()*256,.6+rnd()*2.5,.5+rnd()*2);}
  if(kind==="deck"){for(let x=0;x<256;x+=16)for(let y=0;y<256;y+=16){q.strokeStyle="rgba(30,40,43,.17)";q.lineWidth=1.1;q.beginPath();q.moveTo(x+3+(y%32?4:0),y+2);q.lineTo(x+9+(y%32?4:0),y+8);q.stroke();q.strokeStyle="rgba(180,185,182,.16)";q.beginPath();q.moveTo(x+3,y+3);q.lineTo(x+9,y+9);q.stroke();}}
  else{for(let i=0;i<180;i++){let x=rnd()*256,y=rnd()*256,hh=rnd()*2.8,w=.4+rnd()*1.4;q.fillStyle="rgba(78,45,26,.10)";q.fillRect(x,y,w,hh);}}
  let tx=new T.CanvasTexture(c);tx.colorSpace=T.SRGBColorSpace;tx.wrapS=tx.wrapT=T.RepeatWrapping;tx.anisotropy=4;return tx;
 }
 const pNoise=noiseTexture("paint"),dNoise=noiseTexture("deck");
 M.paint=mat(0xe9e7df,.74,.34,pNoise?{map:pNoise}:{}); // weathered blue-gray top
 M.blue=mat(0x78352f,.73,.33);M.boot=mat(0x69342f,.77,.25);M.deck=mat(0xb1b7b3,.55,.40,dNoise?{map:dNoise}:{});M.under=mat(0xbfc0b6,.78,.24);M.steel=mat(0x7d8888,.39,.7);M.dark=mat(0x4c5657,.83,.4);M.frame=mat(0x8f8b83,.79,.10);M.rust=mat(0x704b35,.89,.15);M.wood=mat(0x3e352d,.87,.02);M.paper=mat(0xb7b6ad,.96,.0);M.binding=mat(0x61565a,.95,.0);M.rubber=mat(0x181e20,.96,.04);M.rope=mat(0x81796a,.95,.0);M.white=mat(0xc9cfc9,.7,.1);M.brass=mat(0x786b4b,.56,.72);M.bronze=mat(0x63583d,.54,.74);M.red=mat(0x763d31,.88,.0);M.black=mat(0x10191b,.82,.25);M.fabric=mat(0x252d30,.98,.0);M.glass=new T.MeshPhysicalMaterial({color:0x93afb6,metalness:0,roughness:.12,clearcoat:.55,clearcoatRoughness:.14,transparent:true,opacity:.23,side:T.DoubleSide,depthWrite:false});
 M.lamp=mat(0xd8e5dc,.3,.05,{emissive:0xb9d7de,emissiveIntensity:1.25});
 M.indicator=mat(0x263b3d,.55,.2);M.flashRed=mat(0xa32d24,.45,.1,{emissive:0x5e130d,emissiveIntensity:.5});
 function mesh(geo,m,pos,par,name){const q=new T.Mesh(geo,m);q.castShadow=true;q.receiveShadow=true;if(pos)q.position.set(...pos);if(name)q.name=name;(par||root).add(q);return q;}
 function box(w,h,d,x,y,z,m,par,name){return mesh(new T.BoxGeometry(w,h,d),m,[x,y,z],par,name);}
 function cyl(r,h,x,y,z,m,par,r2=r,s=12){return mesh(new T.CylinderGeometry(r2,r,h,s),m,[x,y,z],par);}
 function sphere(r,x,y,z,m,par,scale=[1,1,1]){let q=mesh(new T.SphereGeometry(r,14,10),m,[x,y,z],par);q.scale.set(...scale);return q;}
 function rod(a,b,r,m,par,r2=r,s=9){let va=new T.Vector3(...a),vb=new T.Vector3(...b),q=mesh(new T.CylinderGeometry(r2,r,va.distanceTo(vb),s),m,null,par);q.position.copy(va.clone().add(vb).multiplyScalar(.5));q.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),vb.clone().sub(va).normalize());return q;}
 function ring(rad,tub,x,y,z,m,par,axis="z"){let q=mesh(new T.TorusGeometry(rad,tub,8,24),m,[x,y,z],par);if(axis==="y")q.rotation.x=Math.PI/2;else if(axis==="x")q.rotation.y=Math.PI/2;return q;}
 function tube(pts,r,m,par,closed=false,segments=64){let c=new T.CatmullRomCurve3(pts.map(p=>new T.Vector3(...p)),closed);return mesh(new T.TubeGeometry(c,segments,r,6,closed),m,null,par);}
 function named(s,par=root){const g=new T.Group();g.name=s;par.add(g);return g;}
 function openWallX(x0,x1,y0,y1,z,d,windows,par){
  // Segment window/door openings along x, retain solid perimeters. 
  let cur=x0;
  for(const w of windows){let [a,b,lo,hi,open,frameMat]=w;
   if(a-cur>.001)box(a-cur,y1-y0,d,(a+cur)/2,(y0+y1)/2,z,M.paint,par);
   if(lo-y0>.001)box(b-a,lo-y0,d,(a+b)/2,(lo+y0)/2,z,M.paint,par);
   if(y1-hi>.001)box(b-a,y1-hi,d,(a+b)/2,(hi+y1)/2,z,M.paint,par);
   const f=frameMat||M.frame, fw=.065;
   box(fw,hi-lo+.10,d+.025,a,(lo+hi)/2,z,f,par);box(fw,hi-lo+.10,d+.025,b,(lo+hi)/2,z,f,par);
   box(b-a,fw,d+.025,(a+b)/2,hi,z,f,par); if(lo>y0+.05)box(b-a,fw,d+.025,(a+b)/2,lo,z,f,par);
   if(!open){let p=box(Math.max(.01,b-a-fw),Math.max(.01,hi-lo-fw),.013,(a+b)/2,(lo+hi)/2,z,M.glass,par);p.castShadow=false;}
   cur=b;
  }
  if(x1-cur>.001)box(x1-cur,y1-y0,d,(x1+cur)/2,(y0+y1)/2,z,M.paint,par);
 }
 function windowX(x,y,z,w,h,par,frame=M.steel){let d=.065;
  box(w,h,.018,x,y,z,M.glass,par).castShadow=false;
  box(w+.075,d,.09,x,y+h*.5,z,frame,par);box(w+.075,d,.09,x,y-h*.5,z,frame,par);box(d,h,.09,x-w*.5,y,z,frame,par);box(d,h,.09,x+w*.5,y,z,frame,par);
 }
 function doorFrame(x0,side,w=0.9,h=1.98,base=0,par,label){let z=side,g=named(label||"door",par);g.position.set(x0-w/2,base,z);
  box(.075,h,.11,0,h/2,0,M.frame,g);box(.075,h,.11,w,h/2,0,M.frame,g);box(w+.08,.075,.11,w/2,h,0,M.frame,g);
  const d=named("open_leaf",g);d.rotation.y=side>0?-Math.PI*.43:Math.PI*.43;
  box(w-.08,.87,.052,w/2,.455,0,M.paint,d);box(w-.08,.07,.055,w/2,.91,0,M.frame,d);box(w-.08,.92,.016,w/2,1.39,0,M.glass,d).castShadow=false;
  box(.06,h-.06,.055,.06,h/2,0,M.frame,d);box(.06,h-.06,.055,w-.06,h/2,0,M.frame,d);box(w-.08,.07,.055,w/2,h-.06,0,M.frame,d);
  rod([w-.16,1.03,-.065],[w-.16,1.16,-.065],.027,M.steel,d);return d;
 }
 // Main hull: longitudinal stations sampled from the reference's pointed bow and squared rounded stern.
 const ST=[[-14,1.98,1.5],[-13.6,2.65,1.9],[-12.4,3.04,2.07],[-10.5,3.19,2.18],[-7.5,3.25,2.22],[-4,3.25,2.22],[0,3.25,2.22],[4.5,3.17,2.15],[8,2.91,1.95],[10.5,2.28,1.37],[12.2,1.53,.80],[13.5,.62,.33],[14,.08,.04]];
 const shell=named("returnShip.continuous_shell");
 function surfaceBand(y0,y1,f0,f1,m,cap=false){
  const verts=[],uv=[],idx=[];
  const n=ST.length;
  for(let side of [-1,1]){
   const b=verts.length/3;
   for(let i=0;i<n;i++){let [x,w,wb]=ST[i],w0=typeof f0==="function"?f0(w,wb):w*f0,w1=typeof f1==="function"?f1(w,wb):w*f1;
    let endRaise=x>10?Math.pow((x-10)/4,1.8)*.60:0,sternRise=x< -12?(-12-x)*.071:0;
    verts.push(x,y0+endRaise*.65+sternRise,side*w0,x,y1+endRaise+sternRise,side*w1);uv.push(i/(n-1),0,i/(n-1),1);
    if(i<n-1){let a=b+2*i; if(side<0)idx.push(a,a+2,a+1,a+1,a+2,a+3);else idx.push(a,a+1,a+2,a+1,a+3,a+2);}
   }
  }
  // Stem and transom caps per band.
  for(let i of [0,n-1]){let [x,w,wb]=ST[i],w0=typeof f0==="function"?f0(w,wb):w*f0,w1=typeof f1==="function"?f1(w,wb):w*f1;let er=x>10?Math.pow((x-10)/4,1.8)*.60:0,sr=x< -12?(-12-x)*.071:0,b=verts.length/3;verts.push(x,y0+er*.65+sr,-w0,x,y0+er*.65+sr,w0,x,y1+er+sr,-w1,x,y1+er+sr,w1);uv.push(0,0,1,0,0,1,1,1);idx.push(b,b+1,b+2,b+1,b+3,b+2);}
  const geo=new T.BufferGeometry();geo.setAttribute("position",new T.Float32BufferAttribute(verts,3));geo.setAttribute("uv",new T.Float32BufferAttribute(uv,2));geo.setIndex(idx);geo.computeVertexNormals(); const q=mesh(geo,m,null,shell); q.material.side=T.DoubleSide;return q;
 }
 surfaceBand(-2.45,-1.55,(w,b)=>b*.4,(w,b)=>b*.93,M.blue);
 surfaceBand(-1.55,-.10,(w,b)=>b*.93,.97,M.blue);
 surfaceBand(-.10,.1,.97,1,M.boot);
 surfaceBand(.1,1.25,1,1,M.paint);
 function deck(st,y,mat,par,label,curve=false){const v=[],idx=[],uv=[];for(let i=0;i<st.length;i++){let [x,w]=st[i];let ry=curve?(x>10?Math.pow((x-10)/4,1.8)*.60:0)+(x< -12?(-12-x)*.071:0):0;v.push(x,y+ry,-w,x,y+ry,w);uv.push((x+14)/28,0,(x+14)/28,1);if(i<st.length-1){let b=i*2;idx.push(b,b+1,b+2,b+1,b+3,b+2);}}const g=new T.BufferGeometry();g.setAttribute("position",new T.Float32BufferAttribute(v,3));g.setAttribute("uv",new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();const q=mesh(g,mat,null,par,label);q.material.side=T.DoubleSide;return q;}
 const upperDeck=deck(ST,1.25,M.deck,root,"returnShip.deck.walk",true);deck(ST.map(([x,w,b])=>[x,b*.4]),-2.45,M.blue,shell,"hull.closed_keel",true);
  for(let side of [-1,1]){
  const line=ST.slice(1,-1).map(([x,w])=>[x,.50,side*(w+.015)]);tube(line,.043,M.steel,shell,false,60);
  const line2=ST.slice(2,-2).map(([x,w])=>[x,-.33,side*(w+.012)]);tube(line2,.058,M.paint,shell,false,60);
  const ps=[];for(let i=0;i<=90;i++){let t=i/90*Math.PI*2;let x=2.2*Math.sin(t),yy=.52*Math.sin(2*t);ps.push([x-1.0,.18+yy,side*3.274]);}tube(ps,.041,M.white,shell,true,90);
  // Painted braid motif: parallel slender offset lines, not luminous icon.
  for(let k of [-1,1]) {let qs=[];for(let i=0;i<=90;i++){let t=i/90*Math.PI*2;qs.push([2.2*Math.sin(t)-1.0,.18+.52*Math.sin(2*t)+k*.062*Math.cos(t),side*3.277]);}tube(qs,.012,M.white,shell,true,90);}
 }
 // Stern shaft, rudder and propeller visible in the ship's dry inspection view.
 const sternGear=named("returnShip.stern_gear",shell);rod([-13.1,-1.83,0],[-14.13,-1.83,0],.13,M.steel,sternGear);
 box(.09,1.05,.65,-14.03,-1.9,0,M.blue,sternGear);let hub=cyl(.18,.35,-14.06,-1.83,0,M.brass,sternGear);hub.rotation.z=Math.PI/2;
 for(let j=0;j<3;j++){let g=named("prop.blade",sternGear);g.position.set(-14.07,-1.83,0);g.rotation.x=j*Math.PI*2/3;let b=box(.11,.52,.20,0,.30,0,M.brass,g);b.rotation.y=.4; }

 const l=named("returnShip.upper",root);l.position.y=1.25;const walls=named("returnShip.upper.walls",l),roof=named("returnShip.upper.roof",l),rooms=named("returnShip.upper.passenger_salon",l),detail=named("returnShip.upper.fittings",l);
 const upper={layer:l,roof,walls,rooms,detail};
 const L0=-7.85,L1=7.62,Z=2.25,H=2.23;
 // Passenger ferry: a single conventional deck behind weathered cream steel glazing.
 for(let side of [-1,1]){
  const wins=[[-7.45,-6.25,.84,1.90,false,M.steel],[-6.03,-4.85,.84,1.90,false,M.steel],[-4.63,-3.47,.84,1.90,false,M.steel],[-3.20,-2.03,.84,1.90,false,M.steel]];
  if(side>0)wins.push([-1.13,1.13,.02,2.04,true,M.steel]);else wins.push([-1.77,-.65,.84,1.90,false,M.steel],[-.43,.69,.84,1.90,false,M.steel]);
  wins.push([1.39,2.57,.84,1.90,false,M.steel],[2.79,3.95,.84,1.90,false,M.steel],[4.29,5.50,.86,2.0,false,M.steel],[5.75,7.04,.86,2.0,false,M.steel]);
  openWallX(L0,L1,0,H,side*Z,.105,wins,walls);
 }
 // Aft passenger access and front wheelhouse bulkhead contain actual through openings.
 box(.12,H,1.46,L0,H/2,-1.51,M.paint,walls);box(.12,H,1.46,L0,H/2,1.51,M.paint,walls);box(.12,.18,1.56,L0,H-.09,0,M.paint,walls);
 box(.14,.88,4.45,L1,.44,0,M.paint,walls);box(.14,.25,4.45,L1,H-.125,0,M.paint,walls);
 const ww=[-2.17,-1.64,-1.05,-.38,.38,1.05,1.64,2.17];
 for(let z of ww)box(.14,1.12,.09,L1,1.43,z,M.steel,walls);
 for(let j=0;j<ww.length-1;j++)box(.018,1.10,ww[j+1]-ww[j]-.09,L1,1.43,(ww[j+1]+ww[j])/2,M.glass,walls).castShadow=false;
 // Hinged board-door forks into inward two leaf-clearance, open state all the way apart.
 const landingDoors=[];
 for(let s of [-1,1]){let g=named("returnShip.boarding_door_"+s,walls);g.position.set(s*1.13,0,Z);
  const leaf=named("boarding_leaf",g);leaf.rotation.y=-s*Math.PI/2;let x=-s*.54;
  box(1.06,.91,.055,x,.465,0,M.paint,leaf);box(1.06,.07,.065,x,.94,0,M.frame,leaf);box(1.06,1.01,.018,x,1.49,0,M.glass,leaf).castShadow=false;
  for(let j of [-1,1])box(.06,1.99,.062,x+j*.525,1.0,0,M.frame,leaf);
  box(1.06,.065,.065,x,1.99,0,M.frame,leaf);
  rod([x-s*.40,1.00,-.06],[x-s*.40,1.18,-.06],.021,M.steel,leaf); landingDoors.push({s,leaf});
 }
 // Traversable cross-passage from rail opening at z=3.25 through side door at z=2.25 and central aisle.
 box(2.27,.026,1.021,0,.011,2.75,M.deck,detail);
 // Practical marine passenger salon: continuous 1.5 m aisle, forward wheelhouse partition, window benches.
 for(let side of [-1,1])for(let x of [-6.80,-5.05,-3.31,2.25,3.70]){
  const g=named("returnShip.passenger_bench",rooms);let z=side*1.53;
  box(1.50,.08,.55,x,.49,z,M.wood,g);box(1.50,.44,.075,x,.75,z+side*.268,M.frame,g);
  box(1.45,.05,.50,x,.554,z,mat(0x525958,.91,.0),g);box(1.43,.36,.045,x,.77,z+side*.223,mat(0x525958,.91,.0),g);
  for(let j of [-1,1]){rod([x+j*.54,.47,z-.19],[x+j*.54,.02,z-.19],.028,M.dark,g);rod([x+j*.54,.47,z+.19],[x+j*.54,.02,z+.19],.028,M.dark,g);}
 }
 // Common access through one forward bulkhead to real wheelhouse.
 for(let side of [-1,1])box(.105,H,1.47,4.82,H/2,side*1.51,M.paint,walls);
 box(.105,.20,1.50,4.82,H-.10,0,M.paint,walls);
 box(.48,.87,2.78,7.18,.45,0,M.paint,rooms);box(.42,.09,2.95,7.08,.89,0,M.dark,rooms);
 for(let z=-1.2;z<=1.2;z+=.48){box(.10,.10,.36,6.97,.95,z,M.black,rooms);cyl(.067,.025,6.93,.96,z,M.brass,rooms);}
 ring(.28,.032,6.77,1.21,0,M.wood,rooms,"x");for(let j=0;j<6;j++){let a=j*Math.PI/3;rod([6.77,1.21,0],[6.77,1.21+.26*Math.cos(a),.26*Math.sin(a)],.012,M.brass,rooms);}
 cyl(.15,.48,5.82,.27,0,M.dark,rooms);box(.47,.13,.49,5.82,.55,0,M.wood,rooms);box(.10,.51,.50,5.62,.80,0,M.dark,rooms);
 // White cabin roof carries low square ventilation hatches, analog deck lamps, utility mast.
 box(15.5,.17,4.7,-.1,H+.085,0,M.paint,roof);
 for(let x=-7.65;x<7.7;x+=1.22)box(.15,.14,4.51,x,H-.07,0,M.dark,roof);
 for(let side of [-1,1]){rod([L0,H-.15,side*.65],[L1,H-.15,side*.65],.027,M.dark,roof);for(let x=-7.3;x<7.2;x+=1.28)box(.05,.07,.16,x,H-.155,side*.65,M.steel,roof);}
 for(let x=-6.9;x<6.7;x+=2.45){cyl(.035,.09,x,H-.07,0,M.dark,roof);cyl(.15,.06,x,H-.15,0,M.dark,roof,.10);cyl(.116,.018,x,H-.187,0,M.lamp,roof);}
 for(let x=-7.75;x<7.6;x+=1.04)box(.013,.006,1.51,x,.003,0,M.dark,detail);
 for(let z of [-1.08,1.08]){box(.63,.08,.63,2.70,H+.22,z,M.steel,roof);box(.55,.025,.55,2.7,H+.27,z,M.dark,roof);}
 // Outer side walkway, with true gap for loading at x0/Z+.
 const rail=named("returnShip.upper.outer_rail",l);for(let side of [-1,1])for(let i=0;i<ST.length-1;i++){
  let [a,wa]=ST[i],[b,wb]=ST[i+1],pieces=side>0?[[a,Math.min(b,-1.16)],[Math.max(a,1.16),b]]:[[a,b]];
  for(let [u,v] of pieces){if(v-u<.1)continue;let f=t=>side*(wa+(wb-wa)*(t-a)/(b-a)-.09);let ht=t=>t>10?Math.pow((t-10)/4,1.8)*.60:t< -12?(-12-t)*.071:0;
   // Wide lower bulwark with round top rail, preserving boarding gap.
   let za=f(u),zb=f(v);rod([u,.99+ht(u),za],[v,.99+ht(v),zb],.040,M.steel,rail);rod([u,.48+ht(u),za],[v,.48+ht(v),zb],.028,M.steel,rail);
   let n=Math.ceil((v-u)/1.20);for(let j=0;j<n;j++){let t=u+(v-u)*j/n;rod([t,ht(t),f(t)],[t,1.02+ht(t),f(t)],.033,M.dark,rail);box(.14,.028,.14,t,.015+ht(t),f(t),M.dark,rail);}
  }
 }
 // Mooring gangway is a real walking floor hinged at z=3.25, 1.65m wide.
 const gang=named("returnShip.gangway",l);gang.position.set(0,0,3.25);
 box(1.65,.11,1,0,-.055,.50,M.steel,gang);
 for(let s of [-1,1]){box(.095,.11,1,s*.78,.06,.50,M.dark,gang);rod([s*.77,.94,0],[s*.77,.94,1],.035,M.steel,gang);rod([s*.77,.47,0],[s*.77,.47,1],.026,M.steel,gang);
  for(let j=0;j<=2;j++)rod([s*.77,.02,j*.48],[s*.77,.97,j*.48],.033,M.steel,gang);}
 for(let j=0;j<14;j++)box(1.52,.015,.023,0,.007,(j+.5)/14,M.dark,gang);
 let bridgeLen=2.20;gang.scale.z=bridgeLen;
 // Bow wheelhouse rounded wrap, above roof makes clear silhouette in 3-view.
 const bowSup=named("returnShip.bow_superstructure",upper.layer);
 box(2.95,.18,4.48,6.10,2.50,0,M.paint,bowSup);
 for(let side of [-1,1])box(.35,.24,1.35,7.68,2.43,side*1.48,M.paint,bowSup);
 for(let side of [-1,1])for(let i=0;i<2;i++) {
  // Angular wrapped front glazing, actual panes.
  let g=named("pilot.front_window",bowSup);g.position.set(7.72,1.34,side*(1.42+i*.55));g.rotation.y=side*(.10+i*.35);let pane=box(.018,.82,.47,0,0,0,M.glass,g);pane.castShadow=false;
  box(.07,.06,.55,0,.44,0,M.steel,g);box(.07,.06,.55,0,-.44,0,M.steel,g);box(.07,.86,.05,0,0,-.25,M.steel,g);box(.07,.86,.05,0,0,.25,M.steel,g);
 }
 for(let z of [-.65,0,.65]){let g=named("pilot.front_window",bowSup);g.position.set(7.70,1.34,z);box(.020,.80,.57,0,0,0,M.glass,g).castShadow=false;box(.07,.065,.63,0,.43,0,M.steel,g);box(.07,.065,.63,0,-.43,0,M.steel,g);box(.07,.86,.05,0,0,-.30,M.steel,g);box(.07,.86,.05,0,0,.30,M.steel,g);}
 const roofEquip=named("returnShip.upper.roof_equipment",upper.roof);
 for(let x of [-5.9,-3.7,1.5]){let p=cyl(.11,.35,x,2.57,0,M.steel,roofEquip);cyl(.14,.08,x,2.76,0,M.dark,roofEquip);}
 rod([6,2.55,0],[5.65,4.66,0],.048,M.steel,roofEquip);rod([5.76,3.77,-.75],[5.76,3.77,.75],.028,M.steel,roofEquip);rod([5.65,4.66,0],[3.5,2.6,1.4],.009,M.steel,roofEquip);rod([5.65,4.66,0],[3.5,2.6,-1.4],.009,M.steel,roofEquip);sphere(.08,5.65,4.75,0,M.lamp,roofEquip);
 for(let z of [-.72,.72]){let q=cyl(.125,.22,6.85,2.76,z,M.dark,roofEquip);q.rotation.z=-Math.PI/2;cyl(.09,.024,6.96,2.76,z,M.lamp,roofEquip).rotation.z=Math.PI/2;}
 let radar=box(.11,.09,1.15,5.73,3.47,0,M.white,roofEquip);cyl(.10,.25,5.73,3.35,0,M.dark,roofEquip);
 // Actual mooring/fender equipment, not generic decoration.
 const fore=named("returnShip.foredeck.mooring",upper.layer);
 function bollard(x,z,par){cyl(.14,.08,x,.04,z,M.dark,par);cyl(.10,.32,x,.22,z,M.rust,par);cyl(.15,.06,x,.40,z,M.dark,par);}
 for(let side of [-1,1])for(let i=0;i<2;i++){bollard(11.55-i*.40,side*1.38,fore);let q=ring(.39,.13,12.72,.14,side*.98,M.rubber,fore,"z");q.rotation.y=side*.77;}
 ring(.38,.12,13.63,.38,0,M.rubber,fore,"x");
 box(1.30,.11,.83,10.65,.065,0,M.dark,fore);let winch=cyl(.22,1.12,10.58,.34,0,M.steel,fore);winch.rotation.x=Math.PI/2; for(let s of [-1,1]){let q=cyl(.30,.06,10.58,.34,s*.57,M.dark,fore);q.rotation.x=Math.PI/2;}
 for(let i=0;i<8;i++){let q=ring(.222,.026,10.58,.34,-.43+i*.12,M.rope,fore,"z");}
 for(let s of [-1,1])for(let i=0;i<7;i++){let ps=[];for(let j=0;j<52;j++){let a=j/51*Math.PI*2;ps.push([11.5+Math.cos(a)*(.27+i*.016),.085+i*.014,s*.54+Math.sin(a)*(.23+i*.013)]);}tube(ps,.022,M.rope,fore,true,48);}

 // Aft open shelter and cargo tarpaulin visible in white vessel reference. No game instruments or mechanical bird.
 const aft=named("returnShip.upper.stern",l),canopy=named("returnShip.upper.aft_canopy",roof);
 box(3.02,.09,3.66,-9.52,2.34,0,M.fabric,canopy);
 for(let x of [-11.07,-8.02])for(let z of [-1.80,1.8])rod([x,0,z],[x,2.32,z],.036,M.dark,canopy);
 for(let x=-10.95;x<-8;x+=.51)rod([x,2.27,-1.8],[x,2.27,1.8],.031,M.dark,canopy);
 box(1.8,.13,1.45,-10.55,.10,-.15,M.wood,aft);let tarp=mat(0x38586f,.87,.0);
 box(1.68,.57,1.35,-10.55,.45,-.15,tarp,aft);for(let z of [-.73,.43])rod([-11.32,.73,z],[-9.78,.73,z],.024,M.rope,aft);
 for(let s of [-1,1]){bollard(-12.65,s*2.25,aft);bollard(-12.20,s*2.25,aft);rod([-13.65,.95,s*1.5],[-13.0,.95,s*2.55],.04,M.steel,aft);}
 // Fat black mooring tires and stern transom, weathered steel not opaque tarp panel.
 for(let s of [-1,1]){let q=ring(.32,.11,-11.8,.25,s*3.0,M.rubber,aft,"z");box(.37,.57,.04,-13.3,.29,s*1.45,M.paint,aft);}
 for(let side of [-1,1])for(let i=0;i<7;i++){let ps=[];for(let j=0;j<52;j++){let a=j/51*Math.PI*2;ps.push([-12.65+Math.cos(a)*(.25+i*.013),.08+i*.015,side*1.74+Math.sin(a)*(.21+i*.013)]);}tube(ps,.022,M.rope,aft,true,52);}
 const anchor={origin:[0,0,0],bow:[14,1.25,0],stern:[-14,1.25,0],deck:[0,1.25,0],upperDeck:[0,1.25,0],board:[0,1.25,3.25],shoreBridge:[0,1.25,3.25],boardingDoor:[0,1.25,2.25],gangwayBase:[0,1.25,3.25],gangwayTip:[0,1.25,3.25+bridgeLen],cabin:[0,1.25,0],pilot:[6,1.25,0],waterline:[0,0,0],shipLength:28,shipBeam:6.5,roomCount:0};
 const animation={setGangwayLength(length){bridgeLen=Math.max(.10,Number(length)||.10);gang.scale.z=bridgeLen;anchor.gangwayTip=[0,1.25,3.25+bridgeLen];return anchor.gangwayTip;},setGangwayVisible(visible){gang.visible=!!visible;},setBoardingDoor(open){for(const {s,leaf} of landingDoors)leaf.rotation.y=open?-s*Math.PI/2:0;},setCutaway(mode){roof.visible=mode!=="upper"&&mode!=="both";},upper};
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
 batchStatic(root);
 return {group:root,anchors:anchor,animation,upper,gangway:gang};
};})();
