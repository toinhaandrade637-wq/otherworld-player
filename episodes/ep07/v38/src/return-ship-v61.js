/* EP07 white return vessel with an enclosed passenger cabin, boarding vestibule
 * and an auxiliary open aft deck. No original private reference image embedded. Meters. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.EP07ReturnShipV61=api;})(globalThis,function(){'use strict';
function build(T){
 const root=new T.Group();root.name='returnShip.one_hull';const V=(...a)=>new T.Vector3(...a);
 const M={upper:new T.MeshPhysicalMaterial({color:0xd8ddde,metalness:.42,roughness:.26,clearcoat:.48,clearcoatRoughness:.20}),lower:new T.MeshPhysicalMaterial({color:0xa1a9ae,metalness:.55,roughness:.31,clearcoat:.32,clearcoatRoughness:.22}),boot:new T.MeshStandardMaterial({color:0x34393a,roughness:.62,metalness:.23}),steel:new T.MeshStandardMaterial({color:0xced1cf,metalness:.78,roughness:.27}),rubber:new T.MeshStandardMaterial({color:0x222628,metalness:.04,roughness:.92}),wood:new T.MeshStandardMaterial({color:0xd6c8b1,roughness:.76,metalness:.02}),seam:new T.MeshStandardMaterial({color:0x7c7060,roughness:.95}),glass:new T.MeshPhysicalMaterial({color:0x263844,roughness:.11,metalness:.19,clearcoat:1,clearcoatRoughness:.07,transparent:true,opacity:.78,side:T.DoubleSide}),black:new T.MeshStandardMaterial({color:0x202426,metalness:.15,roughness:.38}),seat:new T.MeshStandardMaterial({color:0xe4ddcf,roughness:.93,metalness:0}),warm:new T.MeshStandardMaterial({color:0xf7d5a1,emissive:0xffd49b,emissiveIntensity:1.5,roughness:.33}),rope:new T.MeshStandardMaterial({color:0xece8df,roughness:.88,metalness:0})};
 const fittingApi=globalThis.EP07CabinFittings||(typeof module==='object'&&module.exports?require('./cabin-fittings.js'):null);
 const cabinFittings=fittingApi?.create?.(T,M)||null;let cabinDoorLeaf=null;
 // Deterministic, small material texture sets; independent of geometry and
 // renderer. They describe actual surface properties, never baked shadows.
 const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),smooth=(a,b,x)=>{const u=clamp((x-a)/(b-a));return u*u*(3-2*u);},
 hash=(i,j=0)=>{let a=Math.imul(i+991,374761393)^Math.imul(j+271,668265263);a=Math.imul(a^(a>>>13),1274126177);return ((a^(a>>>16))>>>0)/4294967295;};
 function materialMaps(W,H,surface,scaleX,scaleY,repeat=false){
  if(globalThis.EP07BootStatus?.device==='canvas-cpu')return null;
  const C=new Uint8Array(W*H*4),R=new Uint8Array(W*H*4),N=new Uint8Array(W*H*4),height=new Float32Array(W*H);
  for(let j=0;j<H;j++)for(let i=0;i<W;i++){const k=j*W+i,q=surface((i+.5)/W,(j+.5)/H,i,j);height[k]=q.h;for(let n=0;n<3;n++){C[4*k+n]=Math.round(clamp(q.c[n],0,255));R[4*k+n]=Math.round(clamp(q.r)*255);}C[4*k+3]=R[4*k+3]=255;}
  const at=(i,j)=>height[(repeat?(j+H)%H:clamp(j,0,H-1))*W+(repeat?(i+W)%W:clamp(i,0,W-1))];
  for(let j=0;j<H;j++)for(let i=0;i<W;i++){let dx=(at(i+1,j)-at(i-1,j))*W/(2*scaleX),dy=(at(i,j+1)-at(i,j-1))*H/(2*scaleY),l=Math.hypot(dx,dy,1),k=4*(j*W+i);N[k]=Math.round(127.5-127.5*dx/l);N[k+1]=Math.round(127.5-127.5*dy/l);N[k+2]=Math.round(127.5+127.5/l);N[k+3]=255;}
  function tx(data,srgb){const t=new T.DataTexture(data,W,H,T.RGBAFormat);t.colorSpace=srgb?T.SRGBColorSpace:T.NoColorSpace;t.wrapS=t.wrapT=repeat?T.RepeatWrapping:T.ClampToEdgeWrapping;t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.anisotropy=4;t.needsUpdate=true;return t;}
  return {map:tx(C,true),roughnessMap:tx(R,false),normalMap:tx(N,false)};
 }
 const apply=(m,kind,maps,normal=1)=>{if(!maps){
  m.userData.marineFinish=kind;
  if(kind==='embossed anti-slip aluminium tread')m.color.setHex(0x969c9d);
  return m;
 }Object.assign(m,maps);m.color.setHex(0xffffff);m.roughness=1;m.normalScale.set(normal,normal);m.userData.marineFinish=kind;m.needsUpdate=true;return m;};
 // 44 courses of real nominal 148mm teak, dark flexible caulk at staggered
 // butt joints, weathered fibres. No painted seams across arbitrary props.
 const teak=materialMaps(1024,512,(u,v,i,j)=>{
  const x=u*28,z=v*6.5,course=Math.min(43,Math.floor(v*44)),frac=v*44-course,joint=.148*Math.min(frac,1-frac),length=2.72+hash(course,11)*.54,offset=hash(course,17)*length,butt=Math.abs(((x+offset)/length+.5)%1-.5)*length;
  const caulk=1-smooth(.001,.010,Math.min(joint,butt)),base=hash(course,2)-.5,
  grain=.5*Math.sin(z*2330+1.7*Math.sin(x*2.9)+course)+.22*Math.sin(z*890+x*.55)+.28*(hash(i,j)-.5),
  grey=.50+.19*Math.sin(x*.32+course*.11)+.1*Math.sin(z*.8-x*.13),
  light=base*14+grain*(5+grey*5),wood=[177+light+grey*9,158+light+grey*12,126+light+grey*18],rubber=[76,75,66];
  return{c:wood.map((k,n)=>k*(1-caulk*.78)+rubber[n]*caulk*.78),r:.72+.10*grey+.05*grain+.13*caulk,h:grain*.00008-caulk*.0007};
 },28,6.5);
 apply(M.wood,'weathered-oiled-teak-caulk',teak,.75);M.wood.metalness=0;
 // Marine gelcoat is dielectric resin, not white metal. Salt residue and
 // subtle micro-orange peel change surface roughness, not the ship shape.
 const gel=materialMaps(128,128,(u,v,i,j)=>{let q=hash(i,j)-.5,streak=.5*Math.sin(u*24+v*4)+.3*Math.sin(v*18-u*10)+.2*q;
   return {c:[207+3*streak,211+3*streak,210+3*streak],r:.42+.045*streak+.02*q,h:q*.00012};
 },1.7,1.7,true);
 apply(M.upper,'satin-white-fibreglass-gelcoat',gel,.55);M.upper.metalness=.015;M.upper.clearcoat=.26;M.upper.clearcoatRoughness=.35;M.upper.envMapIntensity=.72;
 // A darker molded liner is intentionally separate from the weather face.
 M.canopy=M.upper.clone();M.canopy.name='Yacht.weather-facing gelcoat crown';
 // Roof-scale material weathering: salt/dust gathers at a molded runoff
 // perimeter and dries in fine streaks. A pristine uniform white panel
 // makes the broad canopy look like a floating toy roof.
 const canopyFinish=materialMaps(256,128,(u,v,i,j)=>{const edge=Math.min(u*8.57,(1-u)*8.57,v*3.96,(1-v)*3.96),runoff=1-smooth(.022,.115,edge),film=1-smooth(.10,.48,edge),streak=Math.max(0,.50+.33*Math.sin(u*108+v*4)+.17*Math.sin(u*228-v*6)),grain=hash(i,j)-.5,age=3.4*Math.sin(u*8-v*6)+1.6*Math.sin(v*19+u*8),light=age-4.5*runoff-6*film*streak+1.5*grain;
  return{c:[199+light,204+light,203+light],r:.44+.11*runoff+.05*film*streak+.027*grain,h:grain*.00015};
 },8.57,3.96);
 apply(M.canopy,'weather-facing crown',canopyFinish,.55);M.canopy.envMapIntensity=.64;
 M.canopyLiner=new T.MeshStandardMaterial({name:'Yacht.molded canopy liner',color:0xb6b8b4,roughness:.64,metalness:.015,envMapIntensity:.58});
 M.canopyLiner.userData.marineFinish='molded canopy liner';
 // UV-safe anodized/stainless hardware: satin machined silver, directional
 // brush variation and dull oxide-free metal. Keep genuine polished accents.
 const brushed=materialMaps(128,128,(u,v,i,j)=>{let q=hash(i,0)-.5,f=hash(i,j)-.5,l=3*q+1.8*f;
   return{c:[189+l,198+l,201+l],r:.29+.085*q+.035*f,h:q*.000009};
 },.20,.20,true);
 apply(M.steel,'brushed marine stainless',brushed,.7);M.steel.metalness=.91;M.steel.envMapIntensity=.8;
 // UV-resistant marine textile with a coarse visible weave, no fake seams.
 const canvas=materialMaps(128,128,(u,v,i,j)=>{let a=Math.sin(u*Math.PI*64),b=Math.sin(v*Math.PI*64),w=a*b,q=hash(i,j)-.5;
   return{c:[195+4*w+2*q,190+4*w+2*q,177+4*w+2*q],r:.86+.035*w,h:w*.00009};
 },.064,.064,true);
 apply(M.seat,'woven marine upholstery',canvas,.8);M.seat.metalness=0;
 // Load-bearing gangway plate is a distinct hard non-skid metal finish.
 // Raised lozenges are surface normals only (sub-mm), so support/collision
 // dimensions and real grip endpoints remain those of original mechanism.
 const tread=materialMaps(128,128,(u,v,i,j)=>{const x=u*.24,z=v*.24,row=Math.floor(z/.04),col=Math.floor(x/.06),dx=(x/.06-col-.5)*.06,dz=(z/.04-row-.5)*.04,s=(row+col)%2?1:-1,along=(dx+dz*s)*.7071,across=(dz*s-dx)*.7071;
   const diamond=1-smooth(.82,1.16,Math.abs(along)/.023+Math.abs(across)/.007),grain=hash(i,j)-.5,l=4*grain+10*diamond;
   return {c:[115+l,125+l,126+l],r:.80-.12*diamond+.03*grain,h:diamond*.00065+grain*.000035};
 },.24,.24,true);
 M.bridgeDeck=apply(new T.MeshStandardMaterial({name:'White ferry embossed non-slip aluminium',metalness:.7,envMapIntensity:.7}),'embossed anti-slip aluminium tread',tread,1);
 // Preserve all triangle positions/indices. These helper UVs scale Box
 // surfaces by physical metres rather than placing the entire 28m deck on
 // a 0.3m stair or the whole cloth swatch on a multi-metre bench.
 function metreUV(o,tile){const g=o.geometry,p=g.attributes.position,n=g.attributes.normal,uv=g.attributes.uv;if(!p||!n||!uv)return;
  for(let i=0;i<p.count;i++){let x=p.getX(i),y=p.getY(i),z=p.getZ(i),nx=Math.abs(n.getX(i)),ny=Math.abs(n.getY(i)),nz=Math.abs(n.getZ(i)),u,v;if(ny>=nx&&ny>=nz){u=x/tile;v=z/tile;}else if(nx>=nz){u=z/tile;v=y/tile;}else{u=x/tile;v=y/tile;}uv.setXY(i,u,v);}uv.needsUpdate=true;
 }
 function teakUV(o){const g=o.geometry,p=g.attributes.position,n=g.attributes.normal,uv=g.attributes.uv;if(!p||!n||!uv)return;
  for(let i=0;i<p.count;i++){let x=p.getX(i)+o.position.x,y=p.getY(i),z=p.getZ(i)+o.position.z;let vert=Math.abs(n.getY(i))<.55;uv.setXY(i,((Math.abs(n.getX(i))>.7&&vert?p.getZ(i)+o.position.z:x)+14)/28,((vert?z+y:z)+3.25)/6.5);}uv.needsUpdate=true;
 }
 const bridgeFinish={steel:M.steel,finishPart(o,name){if(!o?.isMesh)return o;if(/gangway_(rigid_steel_non_skid_floor|fixed_hinge_threshold|sliding_tread_cover|real_seat_toe)/.test(name)){o.material=M.bridgeDeck;metreUV(o,.24);}return o;}};
 const group=(n,p=root)=>{let g=new T.Group();g.name=n;p.add(g);return g;},mesh=(g,geo,m,p,n)=>{let o=new T.Mesh(geo,m);o.position.copy(V(...p));o.name=n;o.castShadow=o.receiveShadow=true;g.add(o);return o;},box=(g,n,p,d,m)=>mesh(g,new T.BoxGeometry(...d),m,p,n);
 const rod=(g,n,a,b,r,m=M.steel)=>{a=V(...a);b=V(...b);let d=b.clone().sub(a),o=mesh(g,new T.CylinderGeometry(r,r,d.length(),12),m,a.lerp(b,.5).toArray(),n);o.quaternion.setFromUnitVectors(V(0,1,0),d.normalize());return o;};
 const deckY=1.25,gateX=-5.35,gateZ=3.25,gateWidth=2.28;
 // A long fine bow occupies nearly half the total hull. Greatest beam
 // aft/mid, not a blunt rounded passenger-ferry bow.
 const S=[[-12.40,2.45,.20],[-12.10,2.90,.15],[-11.0,3.12,.0],[-9,3.21,0],[-6.5,3.25,0],[-4.0,3.25,0],[-1.5,3.18,0],[1.0,3.02,0],[3.5,2.68,0],[6,2.16,0],[8.5,1.51,0],[10.5,.95,.025],[12.25,.40,.09],[13.5,.095,.15],[14,.018,.18]];
 function rake(x,y){const f=Math.max(0,Math.min(1,(x-7.0)/7));return x-4.25*Math.pow(f,1.42)*Math.max(0,Math.min(1,(deckY-y)/(deckY+1.42)));}
 function hullPoint(x,z,raise,y,scale,side){return [rake(x,y),y+(y>=deckY-.001?raise:raise*.45),side*z*scale];}
 function band(name,lo,hi,scale0,scale1,mat){
   let p=[],uv=[],ix=[],K=5;
   function row(x,z,raise,j,side){let u=j/K,y=lo+(hi-lo)*u,w=scale0+(scale1-scale0)*u;const q=(hi-lo)>1 ? .027*Math.sin(Math.PI*u):.006*Math.sin(Math.PI*u);w=Math.min(1,w+q);return hullPoint(x,z,raise,y,w,side);}
   for(let side of [-1,1]){let k=p.length/3;for(let [x,z,raise] of S)for(let j=0;j<=K;j++){p.push(...row(x,z,raise,j,side));uv.push((x+14)/28,j/K);}
    for(let i=0;i<S.length-1;i++)for(let j=0;j<K;j++){let a=k+i*(K+1)+j,b=a+K+1;ix.push(...(side===1?[a,a+1,b,a+1,b+1,b]:[a,b,a+1,a+1,b,b+1]));}}
   for(let [x,z,raise] of [S[0],S.at(-1)]){let k=p.length/3;for(let j=0;j<=K;j++)for(let side of [-1,1]){p.push(...row(x,z,raise,j,side));uv.push(j/K,side<0?0:1);}for(let j=0;j<K;j++){let a=k+j*2;ix.push(a,a+1,a+3,a,a+3,a+2);}}
   let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ix);g.computeVertexNormals();let o=mesh(shell,g,mat,[0,0,0],name);o.material.side=T.DoubleSide;return o;
 }
 const shell=group('returnShip.continuous_shell');
 band('yacht.fine_hull_beveled_keel',-1.42,-1.31,.10,.52,M.boot);
 band('yacht.silver_lower_hull',-1.31,.18,.52,.95,M.lower);
 band('yacht.satin_white_topside',.18,deckY,.95,1,M.upper);
 let p=[],uv=[],ix=[];for(let i=0;i<S.length;i++){let [x,z,r]=S[i];p.push(x,deckY+r,-z,x,deckY+r,z);uv.push((x+14)/28,(-z+3.25)/6.5,(x+14)/28,(z+3.25)/6.5);if(i<S.length-1){let a=2*i;ix.push(a,a+1,a+2,a+1,a+3,a+2);}}
 let dg=new T.BufferGeometry();dg.setAttribute('position',new T.Float32BufferAttribute(p,3));dg.setAttribute('uv',new T.Float32BufferAttribute(uv,2));dg.setIndex(ix);dg.computeVertexNormals();const deck=mesh(root,dg,M.wood,[0,0,0],'returnShip.deck.walk');deck.material.side=T.DoubleSide;
 // Real raised outer deck trim follows the taper but is omitted across the
 // actual aft starboard boarding cut. Never enclose the side route.
 const edge=group('yacht.deck.edge');
 const locker=group('yacht.flush_foredeck_mooring_locker');const lx=8.2,ly=deckY+.018;
 // Thin closed hatch with gasket, flush with deck at finished sailing state.
 const hatch=mesh(locker,new T.BoxGeometry(2.25,.014,.38),M.wood,[lx,ly,0],'flush closed foredeck anchor locker hatch');hatch.castShadow=false;
 for(let z of [-.195,.195])box(locker,'flush dark gasket',[lx,ly+.002,z],[2.28,.008,.015],M.seam);
 for(let x of [lx-1.13,lx+1.13])box(locker,'flush dark gasket end',[x,ly+.002,0],[.015,.008,.40],M.seam);
 box(locker,'recessed stainless pull cover',[lx-.78,ly+.009,0],[.16,.009,.11],M.steel);
 function width(x){for(let i=0;i<S.length-1;i++)if(x>=S[i][0]&&x<=S[i+1][0]){let t=(x-S[i][0])/(S[i+1][0]-S[i][0]);return S[i][1]*(1-t)+S[i+1][1]*t;}return 2.5;}
 for(let side of [-1,1])for(let i=0;i<S.length-1;i++){
  let [a,wa,ra]=S[i],[b,wb,rb]=S[i+1];let segments=side>0?[[a,Math.min(b,gateX-gateWidth/2)],[Math.max(a,gateX+gateWidth/2),b]]:[[a,b]];
  for(let [l,r] of segments){if(r-l<.03)continue;let z0=side*(width(l)-.055),z1=side*(width(r)-.055),y0=deckY+ra+.07,y1=deckY+rb+.07;rod(edge,'white satin gunwale',[l,y0,z0],[r,y1,z1],.073,M.upper);
   if(l<-1.6&&r>-12.2){let n=Math.ceil((r-l)/1.2);for(let j=0;j<=n;j++){let x=l+(r-l)*j/n,z=side*(width(x)-.12);rod(edge,'slender aft safety upright',[x,deckY+.1,z],[x,deckY+.88,z],.021);}
    rod(edge,'aft safety top rail',[l,deckY+.88,z0],[r,deckY+.88,z1],.03);}}
 }
 // True aft boarding portal at deck-level, warm demarcation above an open
 // side access rather than the reference's impractical underwater doorway.
 const entry=group('yacht.aft_side_portal');
 for(let x of [gateX-1.16,gateX+1.16]){box(entry,'side portal satin jamb',[x,deckY+.47,gateZ-.10],[.07,.94,.14],M.steel);}
 box(entry,'side threshold underside plate',[gateX,deckY-.075,gateZ-.085],[2.2,.15,.14],M.upper);
 // Warm strips protected below portal lip, not tall obstructive lintel.
 box(entry,'warm side entry light',[gateX,deckY-.03,gateZ+.036],[1.78,.065,.045],M.warm);
 // Keep deck-side gate opening exactly 2.28m. Adapter builds actual sliding
 // safety leaves when used for boarding. No duplicate closed decorative door.
 // Tapered black wrap-around driver glazing, low windshield like the reference.
 const helm=group('yacht.short_black_driver_cockpit');helm.position.x=-1.40;
 const sectionControl=[{x:5.55,w:1.20,low:deckY+.04,high:deckY+.42},{x:4.40,w:1.88,low:deckY+.04,high:deckY+1.35},{x:1.3,w:2.06,low:deckY+.04,high:deckY+1.43},{x:.55,w:1.95,low:deckY+.04,high:deckY+1.40}];
 const sections=[];for(let k=0;k<sectionControl.length-1;k++){let a=sectionControl[k],b=sectionControl[k+1];for(let j=0;j<7;j++){let u=j/7,v=u*u*(3-2*u),x=a.x+(b.x-a.x)*u;sections.push({x,w:a.w+(b.w-a.w)*v,low:a.low+(b.low-a.low)*u,high:a.high+(b.high-a.high)*v});}}sections.push(sectionControl.at(-1));
 function surfaceQuad(g,n,pts,m){let geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pts.flat(),3));geo.setIndex([0,1,2,0,2,3]);geo.computeVertexNormals();return mesh(g,geo,m,[0,0,0],n);}
 // Join the glazing strips into connected, shared-vertex optical surfaces;
 // rounded upper shoulders no longer reveal faceting at every section seam.
 function glassStrip(name,start,end,rows,material){let pos=[],ix=[];for(let i=start;i<=end;i++){const a=sections[i];for(let j=0;j<=rows;j++){const t=j/rows;pos.push(...name(a,t));}}for(let i=0;i<end-start;i++)for(let j=0;j<rows;j++){let u=i*(rows+1)+j,v=u+rows+1;ix.push(u,v,u+1,u+1,v,v+1);}let geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setIndex(ix);geo.computeVertexNormals();return mesh(helm,geo,material,[0,0,0],material===M.glass?'connected real optical panel':'connected marine cockpit roof');}
 for(const side of [-1,1]){
   glassStrip((a,t)=>{let r=t*t*(3-2*t);return [a.x,a.low+(a.high-a.low)*t,side*a.w*(1-.16*r)]},0,sections.length-1,8,M.glass);
   const q=sections.map(a=>V(a.x,a.high,side*a.w*.84));mesh(helm,new T.TubeGeometry(new T.CatmullRomCurve3(q),56,.022,8,false),M.steel,[0,0,0],'continuous polished glazing upper edge');
 }
 glassStrip((a,t)=>[a.x,a.high+.025*(1-Math.pow(2*t-1,2)),(2*t-1)*a.w*.84],0,7,10,M.glass);
 glassStrip((a,t)=>[a.x,a.high+.025*(1-Math.pow(2*t-1,2)),(2*t-1)*a.w*.84],7,sections.length-1,10,M.black);
 let front=sections[0];surfaceQuad(helm,'sloped front windshield',[[front.x,front.low,-front.w],[front.x+.12,front.low,front.w],[front.x,front.high,front.w*.84],[front.x,front.high,-front.w*.84]],M.glass);
 // Marine cockpit glazing uses actual roof/windshield facets and reflective
 // black laminate with clearcoat. Non-window roof stays a distinct solid part.
 const glassRoof=new T.MeshPhysicalMaterial({color:0x171f24,metalness:.25,roughness:.14,clearcoat:.93,clearcoatRoughness:.10});
 for(const o of helm.children)if(o.name==='connected marine cockpit roof'&&o.material===M.black)o.material=glassRoof;
 // Real helm cockpit details behind glass; not a display-only solid wedge.
 box(helm,'driver console',[4.18,deckY+.56,0],[.68,.98,2.25],M.black);
 for(let z of [-.66,.66]){box(helm,'driver seat pedestal',[2.82,deckY+.28,z],[.50,.55,.50],M.steel);box(helm,'driver seat cushion',[2.82,deckY+.59,z],[.73,.17,.65],M.black);box(helm,'driver seat back',[2.52,deckY+.94,z],[.16,.73,.67],M.black);}
 // Real steering assembly and recessed split instrument unit inside existing console.
 const wheelGroup=group('actual helm steering assembly',helm);wheelGroup.position.set(3.81,deckY+1.02,-.58);
 const wheel=mesh(wheelGroup,new T.TorusGeometry(.235,.026,10,36),M.black,[0,0,0],'steering wheel rim');wheel.rotation.y=Math.PI/2;
 for(let j=0;j<3;j++){let a=j*Math.PI*2/3;rod(wheelGroup,'steering spoke',[0,0,0],[0,.209*Math.cos(a),.209*Math.sin(a)],.017,M.steel);}
 rod(wheelGroup,'steering shaft',[.02,0,0],[.25,0,0],.029,M.dark||M.black);
 box(helm,'recessed helm instrument bezel',[4.05,deckY+.89,.26],[.065,.12,.53],M.steel);box(helm,'black marine instrument glass',[4.008,deckY+.89,.26],[.015,.095,.46],M.black);
 for(let z of [-.39,-.28,-.17]){const b=mesh(helm,new T.CylinderGeometry(.025,.025,.015,12),M.dark||M.black,[4.008,deckY+.83,z],'helm toggle');b.rotation.z=Math.PI/2;}
 if(cabinFittings)cabinFittings.instrumentCluster(helm,3.91,deckY+1.18,0,'returnShip.helm.instrument_cluster');
 // The aft lounge is now backed by a closed passenger cabin and a short, safe boarding vestibule.
 if(cabinFittings){const cabin=cabinFittings.createWhiteCabin(root,{deckY,gateX,gateZ});cabinDoorLeaf=cabin.door;}
 // The aft U lounge remains an auxiliary open deck. Passenger circulation
 // enters through the vestibule into the enclosed cabin, with the deck
 // retained as an observable exterior area.
 const lounge=group('yacht.open_aft_U_lounge');
 function cushion(parent,name,center,dims,rad,mat){const geo=new T.BoxGeometry(...dims,6,6,6),at=geo.attributes.position,half=V(...dims).multiplyScalar(.5),inter=half.clone().addScalar(-rad);
  for(let j=0;j<at.count;j++){let q=V().fromBufferAttribute(at,j),clamped=q.clone().clamp(inter.clone().negate(),inter),n=q.clone().sub(clamped);if(n.lengthSq()>0)q.copy(clamped).addScaledVector(n.normalize(),rad);at.setXYZ(j,q.x,q.y,q.z)}at.needsUpdate=true;geo.computeVertexNormals();return mesh(parent,geo,mat,center,name);}
 function seat(x,z,w,d,backAxis){
  cushion(lounge,'marine rounded lower support',[x,deckY+.21,z],[w,.42,d],.045,M.upper);
  cushion(lounge,'stitched pale seat cushion',[x,deckY+.47,z],[w-.04,.16,d-.04],.045,M.seat);
  if(backAxis==='x')cushion(lounge,'pale cushioned back',[x-w/2+.10,deckY+.74,z],[.18,.48,d],.05,M.seat);
  else cushion(lounge,'pale cushioned back',[x,deckY+.74,z+Math.sign(z)*(d/2-.10)],[w,.48,.18],.05,M.seat);
 }
 seat(-10.15,0,1.0,3.6,'x');seat(-8.28,-1.84,2.7,.70,'z');seat(-5.73,-1.84,2.1,.70,'z');seat(-8.38,1.84,2.5,.70,'z');
 // Central low coffee table shifted aft to leave actual entrance clear.
 box(lounge,'low table pedestal',[-8.25,deckY+.28,0],[.5,.56,.50],M.upper);cushion(lounge,'low rounded table top',[-8.25,deckY+.59,0],[1.68,.11,.74],.032,M.wood);
 // One thin streamlined canopy with rounded plan perimeter, not a full
 // passenger-ferry roof. Four polished real support columns, clearance 2.1m.
 const shade=group('yacht.single_floating_canopy');
 const x0=-9.85,x1=-1.28,z0=-1.98,z1=1.98,r=.78,cx=(x0+x1)*.5,cz=0,hw=(x1-x0)*.5,hd=z1;
 // Closed physical thin canopy with tessellated real crown, not a flat
 // cap triangulated only at its perimeter. Interpolated ellipse-like dome
 // is supported by the same real posts and contained in the old footprint.
 const boundary=[];for(let k=0;k<4;k++)for(let j=0;j<12;j++){let a=(k*Math.PI/2)+j/11*Math.PI/2;boundary.push([cx+([1,-1,-1,1][k])*(hw-r)+r*Math.cos(a),([1,1,-1,-1][k])*(hd-r)+r*Math.sin(a)]);}const N=boundary.length,NR=7,pp=[],ii=[];
 const top=(u,v)=>3.46+.095*Math.max(0,1-u*u)*Math.max(0,1-v*v);
 // Top and underside ring grids share a central vertex and common outline.
 for(let layer=0;layer<2;layer++){let start=pp.length/3;pp.push(cx,top(0,0)+(layer===0?.065:0),cz);for(let k=1;k<=NR;k++)for(const b of boundary){let f=k/NR,x=cx+(b[0]-cx)*f,z=b[1]*f;pp.push(x,top((x-cx)/hw,z/hd)+(layer===0?.065:0),z);}const rev=layer===1;function tri(a,b,c){ii.push(...(rev?[a,c,b]:[a,b,c]));}for(let j=0;j<N;j++){tri(start,start+1+(j+1)%N,start+1+j);}for(let k=1;k<NR;k++)for(let j=0;j<N;j++){let a=start+1+(k-1)*N+j,b=start+1+(k-1)*N+(j+1)%N,c=a+N,d=b+N;tri(a,b,c);tri(b,d,c);}}
 const A=1+(NR-1)*N,B=1+NR*N+A;for(let j=0;j<N;j++){let a=A+j,b=A+(j+1)%N,c=B+j,d=B+(j+1)%N;ii.push(a,b,c,b,d,c);}const canopyGeo=new T.BufferGeometry();canopyGeo.setAttribute('position',new T.Float32BufferAttribute(pp,3));canopyGeo.setIndex(ii);canopyGeo.computeVertexNormals();let canopyUV=[];for(let i=0;i<pp.length;i+=3)canopyUV.push((pp[i]-x0)/(x1-x0),(pp[i+2]-z0)/(z1-z0));canopyGeo.setAttribute('uv',new T.Float32BufferAttribute(canopyUV,2));const canopyLayerIndices=N*3+(NR-1)*N*6;canopyGeo.addGroup(0,canopyLayerIndices,0);canopyGeo.addGroup(canopyLayerIndices,canopyLayerIndices,1);canopyGeo.addGroup(canopyLayerIndices*2,ii.length-canopyLayerIndices*2,0);mesh(shade,canopyGeo,[M.canopy,M.canopyLiner],[0,0,0],'sculpted marine canopy crown');

 for(let x of [-9.15,-1.90])for(let z of [-2.12,2.12]){rod(shade,'polished canopy load post',[x,deckY,z],[x,3.41,z],.045);rod(shade,'actual canopy support angle',[x,3.41,z],[x,3.44,Math.sign(z)*1.88],.038);}
 // Rear stepped swim platform physically follows the deck. Main level to
 // lower platform transition with 3 short real treads, no inaccessible trim.
 const stern=group('yacht.aft_swim_platform');
 for(let k=0;k<4;k++)box(stern,'actual aft stair tread',[-12.51-.30*k,1.32-.13*k-.06,0],[.32,.12,4.78],M.wood);
 box(stern,'real aft swim platform',[-13.70,.72,0],[.59,.16,4.78],M.wood);
 box(stern,'platform stainless underframe',[-13.70,.60,0],[.64,.11,4.83],M.steel);
 for(let side of [-1,1]){const z=side*2.39;const points=[[-12.38,.91,z],[-12.38,1.24,z],[-12.68,1.11,z],[-12.98,.98,z],[-13.28,.85,z],[-13.58,.81,z],[-13.99,.80,z],[-13.99,.54,z],[-12.38,.54,z]];const shape=new T.Shape();shape.moveTo(points[0][0],points[0][1]);for(let v of points.slice(1))shape.lineTo(v[0],v[1]);shape.closePath();const geo=new T.ExtrudeGeometry(shape,{depth:.055,bevelEnabled:true,bevelThickness:.012,bevelSize:.01,bevelSegments:2});mesh(stern,geo,M.upper,[0,0,z-.027],'integrated stern stair load-bearing cheek');}
 for(let z of [-1.85,1.85])rod(stern,'aft platform cantilever brace',[-12.34,.10,z],[-13.65,.61,z],.047,M.steel);
 // White rope infinity logo as actual geometry on both sides near mid aft.
 for(let side of [-1,1]){
  let g=group('white_rope_infinity_emblem');let points=[];for(let i=0;i<=96;i++){let a=i/96*Math.PI*2;points.push(V(-.1+1.06*Math.sin(a),.53+.29*Math.sin(2*a),side*(width(-.1)+.023)));}let curve=new T.CatmullRomCurve3(points,true,'centripetal');for(let strand=0;strand<3;strand++){let q=[];for(let j=0;j<=240;j++){let u=j/240,base=curve.getPointAt(u),dir=curve.getTangentAt(u).normalize(),n=V(-dir.y,dir.x,0).normalize(),zz=V(0,0,side);let th=u*Math.PI*2*23+strand*Math.PI*2/3;let o=base.clone().addScaledVector(n,.031*Math.cos(th)).addScaledVector(zz,.031*Math.sin(th));q.push(o);}mesh(g,new T.TubeGeometry(new T.CatmullRomCurve3(q,true),240,.036,6,true),M.rope,[0,0,0],'true twisted rope strand');}
 }
 const gang=group('returnShip.gangway');gang.position.set(gateX,deckY,gateZ);
 const anchors={origin:[0,0,0],bow:[14,deckY+.18,0],stern:[-14,deckY-.48,0],deck:[0,deckY,0],upperDeck:[0,deckY,0],board:[gateX,deckY,gateZ],boardingDoor:[gateX,deckY,gateZ],gangwayBase:[gateX,deckY,gateZ],gangwayTip:[gateX,deckY,gateZ+2.25],waterline:[0,0,0],shipLength:28,shipBeam:6.5,boardingDoorOpen:false};
 const animation={setGangwayLength(l){anchors.gangwayTip=[gateX,deckY,gateZ+l];},setGangwayVisible(v){gang.visible=!!v;},setBoardingDoor(open){const isOpen=!!open;anchors.boardingDoorOpen=isOpen;if(cabinDoorLeaf)cabinDoorLeaf.rotation.y=isOpen?-Math.PI*.48:0;const leaf=root.getObjectByName('boarding_leaf');if(leaf&&leaf.parent?.name==='returnShip.boarding_door_1')leaf.rotation.y=isOpen?-Math.PI*.48:0;return isOpen;},setCutaway(mode){shade.visible=mode!=='upper'&&mode!=='both';}};
 root.traverse(o=>{if(!o.isMesh)return;if(o.material===M.wood&&o!==deck)teakUV(o);if(o.material===M.seat)metreUV(o,.064);});
 return{group:root,anchors,animation,gangway:gang,bridgeFinish,upper:{layer:root,roof:shade},source:'V61 original procedural white vessel design'};
}
return{build};
});
