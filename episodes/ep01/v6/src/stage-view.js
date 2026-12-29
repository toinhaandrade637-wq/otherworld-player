/* Shared residential staging geometry. All links to EP01Story's exact anchors.
 * Story rendering remains separate; q.live renders geometry from the actual first-chip controller. */
(function(root){
'use strict';
function create(T,L,D,world,TX){
 const {root:scene,hooks}=world,A=D.anchors,gm=L.GREEN_MAT,pod=L.POD;
 const cast=hooks.cast,actors=Object.fromEntries(hooks.people.children.map(o=>[o.userData.characterId,o]));
 const stage=new T.Group();stage.name='EP01_v6_physicalProps';scene.add(stage);
 const secondView=root.EP01SecondView?.create(T,stage,D);
 const mat=(color,r=.8,m=0,extra={})=>new T.MeshStandardMaterial({color,roughness:r,metalness:m,...extra});
 // Fine parallel tooling marks, generated as physical data maps rather than wood grain.
 const toolNormal=document.createElement('canvas'),toolRough=document.createElement('canvas');toolNormal.width=toolNormal.height=toolRough.width=toolRough.height=256;
 const gN=toolNormal.getContext('2d'),gR=toolRough.getContext('2d'),nI=gN.createImageData(256,256),rI=gR.createImageData(256,256);
 let seed=1387;const rnd=()=>((seed=(1664525*seed+1013904223)>>>0)/4294967296);
 const groove=Array.from({length:256},()=>rnd()-.5);
 for(let y=0;y<256;y++)for(let x=0;x<256;x++){let i=(y*256+x)*4,g=groove[x],rough=Math.round(132+g*27+rnd()*6);nI.data.set([128+g*19,128+(rnd()-.5)*3,253,255],i);rI.data.set([rough,rough,rough,255],i)}
 gN.putImageData(nI,0,0);gR.putImageData(rI,0,0);
 const metalN=new T.CanvasTexture(toolNormal),metalR=new T.CanvasTexture(toolRough);for(let t of [metalN,metalR]){t.colorSpace=T.NoColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(2,2)}
 const brushed=(color,m=1,r=.42)=>new T.MeshPhysicalMaterial({color,metalness:m,roughness:r,normalMap:metalN,roughnessMap:metalR,normalScale:new T.Vector2(.12,.055),anisotropy:.42,envMapIntensity:1.05});
 const dark=mat(0x292521,.93),brass=brushed(0x9e8658,.90,.42),steel=brushed(0x9aa3a5,1,.41),iron=brushed(0x394243,.91,.53),
 wood=mat(0xa58e70,.92,0,{map:TX.v6oakColor,normalMap:TX.v6oakNormal,roughnessMap:TX.v6oakRough}),green=mat(0x354b3a,.93),rubber=mat(0x303b34,.98,0,{normalMap:TX.v6hessianNormal,roughnessMap:TX.v6hessianRough,normalScale:new T.Vector2(.13,.13)});
 // Separate visibly aged underside frame: unfinished timber loses colour and
 // reflectance next to dust-darkened textile. Never put a 'wood' map on metal.
 const agedWood=wood.clone();agedWood.name='sofa_aged_oak';agedWood.color.setHex(0x755c43);agedWood.normalScale.set(.47,.47);
 const endGrain=wood.clone();endGrain.name='plywood_cut_edge';endGrain.color.setHex(0x7e6142);endGrain.roughness=.98;
 const edgeLight=wood.clone();edgeLight.name='plywood_light_veneer';edgeLight.color.setHex(0xb59c7b);
 // Physically sized flax weave (16 threads per 6.25mm tile). The same map
 // follows belt UVs around the spindle; neither cloth nor wood is painted flat.
 function wovenMaps(){
  const n=256,c=['color','normal','roughness'].map(()=>{let c=document.createElement('canvas');c.width=c.height=n;return c;});
  const g=c.map(c=>c.getContext('2d')),im=g.map(g=>g.createImageData(n,n)),H=new Float32Array(n*n);let sd=1839;
  function nse(){return ((sd=Math.imul(sd,1664525)+1013904223>>>0)/4294967296)-.5}
  function h(x,y){let u=(x+.5)/16,v=(y+.5)/16,wx=Math.pow(Math.abs(Math.sin(Math.PI*u)),.6),wy=Math.pow(Math.abs(Math.sin(Math.PI*v)),.6),o=(Math.floor(u)+Math.floor(v))%2===0;
   return o?wx*.72+wy*.20:wy*.72+wx*.20;}
  for(let y=0;y<n;y++)for(let x=0;x<n;x++)H[y*n+x]=h(x,y)+nse()*.045;
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){let k=4*(y*n+x),v=H[y*n+x],f=nse()*3;
   im[0].data.set([129+v*54+f,111+v*51+f,85+v*46+f,255],k);
   let a=H[y*n+(x+1)%n]-H[y*n+(x+n-1)%n],b=H[((y+1)%n)*n+x]-H[((y+n-1)%n)*n+x];
   im[1].data.set([128-a*54,128-b*54,252,255],k);
   let r=226+v*16;im[2].data.set([r,r,r,255],k);
  }
  g.forEach((g,i)=>g.putImageData(im[i],0,0));return c.map((c,i)=>{let m=new T.CanvasTexture(c);m.colorSpace=i===0?T.SRGBColorSpace:T.NoColorSpace;m.wrapS=m.wrapT=T.RepeatWrapping;m.repeat.set(4,4);m.anisotropy=8;return m;});
 }
 const [weaveColor,weaveNormal,weaveRough]=wovenMaps();
 const linen=mat(0xffffff,.98,0,{name:'coarse_flax_weave_0p39mm',map:weaveColor,normalMap:weaveNormal,roughnessMap:weaveRough,normalScale:new T.Vector2(.40,.40),side:T.DoubleSide,envMapIntensity:.35});
 const thread=mat(0x88765e,.98,0),clothEdge=mat(0x988468,.98,0);
 // A unique 360x240 mm rubber surface. Its image-space wear is located on
 // the physical plate edge; the sub-mm grain is not a blown-up woven carpet.
 // Draw deterministic colour/roughness/normal maps locally; no external art.
 function padSurface(){
  const w=1024,h=683,cs=['color','normal','roughness'].map(()=>{let c=document.createElement('canvas');c.width=w;c.height=h;return c;});
  const gs=cs.map(c=>c.getContext('2d')),ims=gs.map(g=>g.createImageData(w,h));let sd=9183;
  const noise=()=>((sd=(Math.imul(sd,1664525)+1013904223)>>>0)/4294967296);
  function roughen(x,y){return Math.sin(.393*x+Math.sin(y*.017)*.35)*Math.cos(y*.456+Math.sin(x*.024)*.32)*.32+Math.sin(x*.91+y*.52)*.08;}
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   let k=(y*w+x)*4,ed=Math.min(x,w-1-x,y,h-1-y),m=roughen(x,y),v=noise()-.5;
   // Shoe scuffs: discontinuous, desaturated wear in the outer 2.8mm,
   // not a hard neon outline. A second very subtle wiped arc stays flat.
   let wear=Math.max(0,1-ed/9)*(.48+.30*Math.sin(x*.058+y*.082)+.18*v);
   let wiped=Math.exp(-Math.pow((Math.hypot((x-w*.45)*.85,y-h*.72)-158)/3.4,2))*.029;
   let pat=m*6+v*5+4*Math.sin(x*.043+y*.021)+wiped*95;
   let c=[93+pat,130+pat,114+pat];for(let i=0;i<3;i++)ims[0].data[k+i]=c[i]+wear*([175,186,176][i]-c[i]);ims[0].data[k+3]=255;
   let dx=roughen(x+1,y)-roughen(x-1,y),dy=roughen(x,y+1)-roughen(x,y-1);
   ims[1].data.set([128-dx*16,128-dy*16,254,255],k);
   let rr=229+Math.round(m*10+v*8-wear*15);ims[2].data.set([rr,rr,rr,255],k);
  }
  // Long barely perceptible sole rubs, not six painted footprints.
  gs.forEach((g,i)=>g.putImageData(ims[i],0,0));gs[0].strokeStyle='rgba(205,219,202,.11)';gs[0].lineWidth=1.7;gs[0].lineCap='round';
  for(let k=0;k<23;k++){let x=35+noise()*(w-70),y=32+noise()*(h-64);gs[0].beginPath();gs[0].moveTo(x,y);gs[0].quadraticCurveTo(x+noise()*13,y+3,x+6+noise()*22,y-1-noise()*4);gs[0].stroke();}
  return cs.map((c,i)=>{const tx=new T.CanvasTexture(c);tx.colorSpace=i===0?T.SRGBColorSpace:T.NoColorSpace;tx.wrapS=tx.wrapT=T.ClampToEdgeWrapping;tx.anisotropy=8;return tx;});
 }
 const [padColor,padNormal,padRough]=padSurface();
 const paint=mat(0xffffff,.98,0,{name:'embossed_mint_rubber_pad',map:padColor,normalMap:padNormal,roughnessMap:padRough,normalScale:new T.Vector2(.22,.22),envMapIntensity:.28});
 const glass=new T.MeshPhysicalMaterial({name:'polycarbonate_sheet',color:0xcbdcda,roughness:.125,metalness:0,transparent:true,opacity:.17,clearcoat:.48,clearcoatRoughness:.09,depthWrite:false,side:T.DoubleSide,ior:1.46,envMapIntensity:.9});
 const frosted=mat(0xe5e8df,.46,0,{name:'ground_acrylic_edge',transparent:true,opacity:.38,depthWrite:false});
 wood.normalScale.set(.42,.42);const V=(x,y,z)=>new T.Vector3(x,y,z);
 function mesh(geo,m,x=0,y=0,z=0,parent=stage){const o=new T.Mesh(geo,m);o.position.set(x,y,z);o.castShadow=!m.transparent;o.receiveShadow=true;parent.add(o);return o}
 function box(x,y,z,w,h,d,m,parent=stage){const bevel=Math.min(w,h,d)*.10;const sh=new T.Shape();sh.moveTo(-w/2+bevel,-h/2+bevel);sh.lineTo(w/2-bevel,-h/2+bevel);sh.lineTo(w/2-bevel,h/2-bevel);sh.lineTo(-w/2+bevel,h/2-bevel);sh.closePath();const g=new T.ExtrudeGeometry(sh,{depth:d-2*bevel,bevelEnabled:true,bevelThickness:bevel,bevelSize:bevel,bevelSegments:2,steps:1,curveSegments:1});g.translate(0,0,-d/2+bevel);
 const uv=g.attributes.uv,fac=m===linen?40:[wood,agedWood,endGrain,edgeLight].includes(m)?7:m===rubber||m===paint?55:10;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*fac,uv.getY(i)*fac);uv.needsUpdate=true;return mesh(g,m,x,y,z,parent);}
 function cylinder(x,y,z,r,h,m,parent=stage){return mesh(new T.CylinderGeometry(r,r,h,32),m,x,y,z,parent);}
 function torus(x,y,z,r,t,m,parent=stage){let q=mesh(new T.TorusGeometry(r,t,8,36),m,x,y,z,parent);q.rotation.x=Math.PI/2;return q;}
 function group(name,x=0,y=0,z=0,p=stage){const g=new T.Group();g.name=name;g.position.set(x,y,z);p.add(g);return g}
 function segment(a,b,r,m,parent=stage){let d=b.clone().sub(a),me=mesh(new T.CylinderGeometry(r,r,d.length(),8),m,...a.clone().add(b).multiplyScalar(.5).toArray(),parent);me.quaternion.setFromUnitVectors(V(0,1,0),d.normalize());return me;}
 // Stream actual dynamic geometry using resident buffers when the topology
 // is unchanged. Prevent thousands of transient WebGL allocations while
 // replaying or testing the 30-minute continuous state.
 function streamed(g,P,U,I){function attr(name,a,size){let x=g.getAttribute(name);if(!x||x.array.length!==a.length){if(name==='position')g.deleteAttribute('normal');g.setAttribute(name,new T.Float32BufferAttribute(a,size));}else{x.array.set(a);x.needsUpdate=true;}}
  attr('position',P,3);attr('uv',U,2);let ix=g.getIndex();if(!ix||ix.array.length!==I.length){g.setIndex(I);}else{ix.array.set(I);ix.needsUpdate=true;}
  g.computeVertexNormals();g.computeBoundingSphere();
 }
 function floor(p){return D.floorHeight(p)}
 const pad=group('A16_036x024',gm.x,gm.h,gm.z);
 // Low-profile recesses. The original large woven green mat is household decor;
 // the 360×240 mm game insert is a separate physical plate at the same floor.
 // Real cutouts: base, upper plate with bored holes and metal recess sleeves.
 const padBase=box(0,.0005,0,.36,.001,.24,rubber,pad);padBase.name='pressure_moulded_pad_base';
 // Moulded rubber has a shallow 2mm feathered lip, no shiny steel perimeter.
 // Retain exact 360x240 envelope and floor contact at the established y.
 const plateShape=new T.Shape();plateShape.moveTo(-.177,-.117);plateShape.lineTo(.177,-.117);plateShape.lineTo(.177,.117);plateShape.lineTo(-.177,.117);plateShape.closePath();
 for(let p of A.slot){const hole=new T.Path();hole.absarc(p[0]-gm.x,-(p[1]-gm.z),.0066,0,Math.PI*2,true);plateShape.holes.push(hole);}
 // Real central hatch opening; no black sticker over solid rubber.
 const keyCavity=new T.Path();keyCavity.moveTo(-.013,-.008);keyCavity.lineTo(-.013,.008);keyCavity.lineTo(.013,.008);keyCavity.lineTo(.013,-.008);keyCavity.closePath();plateShape.holes.push(keyCavity);
 const top=new T.ExtrudeGeometry(plateShape,{depth:.0013,bevelEnabled:false,curveSegments:40});top.rotateX(-Math.PI/2);
 const topUv=top.attributes.uv,topP=top.attributes.position;for(let i=0;i<topUv.count;i++)topUv.setXY(i,topP.getX(i)/.36+.5,.5-topP.getZ(i)/.24);topUv.needsUpdate=true;
 const plate=mesh(top,[paint,rubber],0,.001,0,pad);plate.name='rubber_pad_with_recesses';
 const lipGeo=new T.BufferGeometry(),lp=[],lu=[],li=[];
 let corners=[[-.18,-.12],[.18,-.12],[.18,.12],[-.18,.12]],inner=[[-.177,-.117],[.177,-.117],[.177,.117],[-.177,.117]];
 for(let i=0;i<4;i++){let p=corners[i],q=inner[i];lp.push(p[0],.00025,p[1],q[0],.0023,q[1]);for(let a of [p,q])lu.push(a[0]/.36+.5,.5-a[1]/.24);}
 for(let i=0;i<4;i++){let a=i*2,b=((i+1)%4)*2;li.push(a,a+1,b,b,a+1,b+1)}
 lipGeo.setAttribute('position',new T.Float32BufferAttribute(lp,3));lipGeo.setAttribute('uv',new T.Float32BufferAttribute(lu,2));lipGeo.setIndex(li);lipGeo.computeVertexNormals();const lip=mesh(lipGeo,paint,0,0,0,pad);lip.name='worn_2mm_tapered_rubber_lip';lip.material.side=T.DoubleSide;
 for(let x of [-.167,.167])for(let z of [-.107,.107]){cylinder(x,.0024,z,.002,.0005,steel,pad);box(x,.0027,z,.0025,.00015,.00035,dark,pad);}
 const slots=[],slotRings=[],palmRings=[];
 for(let i=0;i<3;i++){
  let p=A.slot[i],x=p[0]-gm.x,z=p[1]-gm.z;
  slots[i]=cylinder(x,.0011,z,.006,.00025,dark,pad);slots[i].name='chip_recess_bottom_'+i;
  const sleeve=mesh(new T.CylinderGeometry(.0060,.0060,.00115,48,1,true),steel,x,.00166,z,pad);sleeve.name='machined_recess_inner_wall_'+i;sleeve.material.side=T.DoubleSide;
  let ring=torus(x,.0023,z,.0063,.00045,brass.clone(),pad);ring.name='chip_recess_rolled_brass_lip_'+i;slotRings.push(ring);
  for(let n=0;n<i+1;n++){const etched=box(x+(n-i/2)*.0028,.00231,z+.009,.00125,.000035,.0018,dark,pad);etched.userData.nonSolidDecal=true;}
 }
 // Recessed sensor ring stays a pale engraved contact until valid. No bloom
 // or green illumination is generated by an invalid palm.
  const light=(c)=>new T.MeshStandardMaterial({color:c,emissive:c,emissiveIntensity:0,roughness:.68});
 for(const id of D.order){let p=D.palms[id],x=p[0]-gm.x,z=p[1]-gm.z;const ring=torus(x,.0026,z,.0023,.0004,light(0x9ba49a),pad);ring.name='palm_'+id;palmRings.push(ring);cylinder(x,.002,z,.00165,.0006,iron,pad);}
 // Genuine keyed bore, not a dark mark over a solid cylinder. The 1.4mm
 // blade cross-section and asymmetric teeth have an open 3×5.2mm keyway.
 const lockShape=new T.Shape();lockShape.absarc(0,0,.0048,0,Math.PI*2,false);
 const lockHole=new T.Path();lockHole.moveTo(-.0015,-.0014);lockHole.lineTo(-.0015,.0038);lockHole.lineTo(.0015,.0038);lockHole.lineTo(.0015,-.0014);lockHole.closePath();lockShape.holes.push(lockHole);
 const lockGeo=new T.ExtrudeGeometry(lockShape,{depth:.0021,bevelEnabled:false,curveSegments:32});lockGeo.rotateX(-Math.PI/2);
 const lock=mesh(lockGeo,brass,A.lock[0]-gm.x,.0014,A.lock[1]-gm.z,pad);lock.name='actual-keyed-lock-bore';
 cylinder(A.lock[0]-gm.x,.0015,A.lock[1]-gm.z,.0035,.0005,dark,pad);
 // Key hatch, slide and spring occupy different volumes (rather than a colour button).
 // Recessed stainless rails support the hatch even while it is fully
 // displaced. A shallow stamped groove forms a grip on the lid itself.
 box(0,.00076,0,.0258,.00040,.0157,iron,pad);
 for(let z of [-.0082,.0082])box(.014,.0015,z,.055,.00065,.0016,iron,pad);
 const hatch=group('keySlidingHatch',0,.0021,0,pad);box(0,.00038,0,.026,.00076,.016,iron,hatch);
 for(let z=-.004;z<=.004;z+=.002)box(.008,.00079,z,.004,.0001,.00045,dark,hatch);
 // Visible mechanical spring below the key/aperture, remains below pad top.
 const keySpringPoints=[];for(let i=0;i<=45;i++){let a=i/45*Math.PI*10;keySpringPoints.push(V(-.009+i/45*.008,.00145+.0006*Math.sin(a),.0007*Math.cos(a)));}
 mesh(new T.TubeGeometry(new T.CatmullRomCurve3(keySpringPoints),45,.00012,5,false),steel,0,0,0,pad);
 const key=group('A16_SafetyKey');
 torus(-.004,.001,0,.0035,.00065,brass,key);box(.003,.001,0,.013,.0014,.0018,brass,key);
 for(let i=0;i<3;i++)box(.004+i*.002,.001,-.0018,.001,.0014,.003,brass,key);
 key.visible=false;
 // Refuge: actual separate transparent leaf and rigid frame, not a solid glass box.
 const ref=group('A15.05_Refuge',pod.x,0,pod.z),hw=pod.w/2,hd=pod.d/2;
 // Plywood base, bolted aluminium uprights, clear acrylic panels with metal glazing channels.
 box(0,.0025,0,.12,.005,.125,wood,ref);
 // The plinth is laminated plywood, with the end grain visible along the
 // two side edges only; no added obstacle along the pressure/exit ramps.
 for(let z of [-.0622,.0622])for(let i=0;i<5;i++)box(0,.0006+.0008*i,z,.119,.00044,.00018,i%2?edgeLight:endGrain,ref);
 for(let x of [-.0597,.0597])for(let i=0;i<5;i++)box(x,.0006+.0008*i,0,.00018,.00044,.124,i%2?edgeLight:endGrain,ref);
 // Unobstructed egress off the 5mm plinth: keep the ramp offset from the
 // lever. The floor profile in FirstLive uses these same endpoints.
 const rampShape=new T.Shape();rampShape.moveTo(-.090,0);rampShape.lineTo(-.060,0);rampShape.lineTo(-.060,.005);rampShape.closePath();
 const exitRampGeo=new T.ExtrudeGeometry(rampShape,{depth:.034,bevelEnabled:false});exitRampGeo.translate(0,0,.011);
 const exitRamp=mesh(exitRampGeo,wood,0,0,0,ref);exitRamp.name='refugeExitRamp';
 // Thin elastomer panel seals distinguish clear acrylic edges from metal.
 const seal=mat(0x43494a,.93);
 for(let z of [-hd,hd])box(0,.0065,z,.077,.002,.0022,seal,ref);
 box(hw,.0065,0,.0022,.002,.096,seal,ref);
 // Channels reveal the ground/milky 1.5mm plate edge; all strips remain
 // translucent rather than opaque obstacles in the sight probe.
 for(let z of [-hd,hd])box(0,.0548,z,.073,.00075,.00175,frosted,ref);
 for(let z of [-hd,hd])box(hw,.030,z,.0016,.047,.0015,frosted,ref);

 for(let x of [-.052,.052])for(let z of [-.054,.054]){cylinder(x,.0052,z,.0023,.0008,steel,ref);box(x,.0057,z,.0024,.00017,.00045,dark,ref);}
 for(let z of [-hd,hd])box(0,.030,z,pod.w,.050,.0015,glass,ref);
 box(hw,.030,0,.0015,.050,pod.d,glass,ref);
 for(let x of [-hw,hw])for(let z of [-hd,hd])box(x,.031,z,.0036,.055,.0036,steel,ref);
 // Roof is an open metal perimeter, so occupants and the actual sliding gate remain visible.
 for(let x of [-hw,hw])box(x,.057,0,.004,.003,.103,iron,ref);
 for(let z of [-hd,hd])box(0,.057,z,.081,.003,.004,iron,ref);
 box(0,.0575,0,.073,.0015,.092,glass,ref);
 // Rail and counterweighted lift. Actual 60mm gate travel remains captured to the rails.
 for(let z of [-.050,.050]){
    box(-hw-.001,.062,z,.0055,.114,.0048,iron,ref);
    box(-hw-.004,.062,z,.0014,.114,.0016,steel,ref);
    box(-hw+.002,.062,z,.0014,.114,.0016,steel,ref);
 }
 box(-hw,.119,0,.009,.006,.107,iron,ref);
 const door=group('refugeSlidingLeaf',-hw,.005,0,ref);
 box(0,.0275,0,.0018,.052,.093,glass,door);
 // Frosted edge is part of the leaf, travels with it and never becomes
 // a second static, visually 'closed' panel after the rail rises.
 for(let z of [-.045,.045])box(0,.0275,z,.0019,.048,.00075,frosted,door);
 for(let z of [-.047,.047]){box(0,.0275,z,.0034,.055,.0034,steel,door);box(0,.048,z,.0058,.009,.0068,brass,door);for(let y of [.0444,.0516]){let m=cylinder(-.0032,y,z,.0008,.0005,steel,door);m.rotation.z=Math.PI/2;}}
 box(0,.0014,0,.003,.0028,.096,iron,door);box(0,.0535,0,.003,.003,.096,iron,door);
 const cableMat=mat(0x292d2c,.6,.6),pul=torus(-hw-.005,.117,.051,.003,.00065,steel,ref);pul.rotation.y=Math.PI/2;pul.rotation.x=0;
 const cable=box(-hw,.083,.046,.00065,.055,.00065,cableMat,ref);
 const counterCable=box(-hw-.011,.104,.051,.00065,.038,.00065,cableMat,ref);
 const counter=box(-hw-.011,.095,.051,.009,.015,.008,iron,ref);
 // Pivot, 17 mm arm, 1.6 mm stroke, spring and fixed pressure contact.
 const bx=A.lever[0]+.017,bz=A.lever[1];
 box(bx-.012,.0025,bz,.041,.005,.024,wood);
 const pressRampShape=new T.Shape();pressRampShape.moveTo(-.028,0);pressRampShape.lineTo(-.0155,0);pressRampShape.lineTo(-.0155,.005);pressRampShape.closePath();
 const pressRampGeo=new T.ExtrudeGeometry(pressRampShape,{depth:.024,bevelEnabled:false});pressRampGeo.translate(0,0,-.012);
 const pressRamp=mesh(pressRampGeo,wood,A.lever[0],0,bz);pressRamp.name='rescuePressureBoardEntry';

 for(let z of [-.007,.007])box(bx,.0107,bz+z,.008,.010,.003,iron);
 const pin=cylinder(bx,.0141,bz,.0021,.017,steel);pin.rotation.x=Math.PI/2;
 const lever=group('rescueLeverPivot',bx,.0141,bz);
 box(-.009,.0013,0,.024,.0026,.006,steel,lever);
 const handle=box(-.017,.0025,0,.018,.002,.009,brass,lever);
 for(let i=0;i<7;i++)box(-.024+i*.0024,.00355,0,.0008,.0003,.008,rubber,lever);
 const springPts=[];for(let i=0;i<=96;i++){const a=i/96*Math.PI*12;springPts.push(V(bx-.013+.0021*Math.cos(a),.0055+.0068*i/96,bz+.0021*Math.sin(a)));}
 const spring=mesh(new T.TubeGeometry(new T.CatmullRomCurve3(springPts),96,.00033,6,false),steel);
 const contact=box(bx-.014,.009,bz,.006,.003,.010,iron);
 const leverRing=torus(A.lever[0]-.010,.005,A.lever[1]-.009,.0041,.00065,new T.MeshStandardMaterial({color:0xaeb6b2,emissive:0xaeb6b2,emissiveIntensity:.65,roughness:.48}));
  const clockCanvas=document.createElement('canvas');clockCanvas.width=512;clockCanvas.height=216;const cg=clockCanvas.getContext('2d'),clockTex=new T.CanvasTexture(clockCanvas);clockTex.colorSpace=T.SRGBColorSpace;
 const clockMount=group('A24_dualClock',pod.x-.072,.092,pod.z+.071);clockMount.rotation.y=-Math.PI/3;segment(V(pod.x-.040,.092,pod.z+.050),V(pod.x-.072,.092,pod.z+.071),.00135,steel);
 // Smaller framed dual display, visibly mechanically linked to the rail.
 // Digits retain the same real state; macro framing preserves legibility.
 clockMount.scale.setScalar(.84);box(0,0,-.004,.008,.018,.006,steel,clockMount);box(0,0,-.001,.049,.022,.003,iron,clockMount);mesh(new T.PlaneGeometry(.046,.020),new T.MeshBasicMaterial({map:clockTex}),0,0,.0006,clockMount);
 let clockKey='';
 function renderClock(q){let main=Math.max(0,Math.floor(q.t+1e-6)),key=main+' '+Math.ceil(q.rescue)+' '+q.podState;if(key===clockKey)return;clockKey=key;cg.fillStyle='#142923';cg.fillRect(0,0,512,216);cg.strokeStyle='#5e8c75';cg.lineWidth=3;cg.strokeRect(5,5,502,206);cg.fillStyle='#b5d6bd';cg.font='27px sans-serif';cg.fillText('MASTER',22,42);cg.fillText('RESCUE',280,42);cg.font='bold 72px monospace';const f=t=>String(Math.floor(t/60)).padStart(2,'0')+':'+String(t%60).padStart(2,'0');cg.fillText(f(main),16,145);cg.fillStyle=(q.live?q.podState==='green-open':q.t>=765&&q.t<790)?'#6ce99c':'#f4d179';cg.fillText(String(Math.ceil(q.rescue)).padStart(2,'0'),310,145);clockTex.needsUpdate=true;}
 const hook=group('laceReleaseHook',A.hook[0],.006,A.hook[1]);
 // The release hook has a pinned shallow throat, wooden block and keeper.
 // It is not a free-standing floating gold cuboid. Keep the contact pose.
 box(0,0,0,.013,.003,.008,wood,hook);let hookFinger=box(.004,.003,0,.004,.007,.003,iron,hook);hookFinger.rotation.z=-.35;
 const hookPivot=cylinder(.003,.002,0,.0009,.004,steel,hook);hookPivot.rotation.x=Math.PI/2;
 box(-.008,.0002,0,.011,.0024,.008,wood,hook);box(-.012,.004,0,.008,.003,.006,brass,hook);
 for(let x of [-.004,.003])cylinder(x,.0016,0,.00075,.00035,steel,hook);
 // Sofa opening has a 50×8mm throat. The 6mm axis is geometrically able
 // to pass; the 30mm player cannot. Reference paper tiger on independent board.
 const sf=A.sofa, baseY=floor(sf);
 const cavity=group('A15.03_underside',-3.93,baseY,.35);
 // Rail extensions run into the sofa underside, rather than an isolated free-floating board.
 const underside=mat(0x403329,.96,0,{map:TX.v6linenColor,normalMap:TX.v6linenNormal,roughnessMap:TX.v6linenRough,normalScale:new T.Vector2(.24,.24)});
 // Continuous underside framing, not a freestanding tabletop. The roof
 // is the dark upholstered dust cover over age-darkened continuous timber
 // members that extend through the rear cut boundary, under the sofa.
 const roof=box(-.120,.073,0,.393,.006,.222,underside,cavity);roof.name='sofa_continuous_underbody_dust_cover';
 for(let z of [-.105,.105]){
  const beam=box(-.178,.057,z,.358,.027,.027,agedWood,cavity);beam.name='sofa_continuous_longitudinal_frame';
  box(-.155,.035,z,.048,.008,.035,iron,cavity);
  // Seat webbing is hidden behind the wood rails, tightly fixed.
  box(-.141,.071,z,.281,.002,.021,underside,cavity);
 }
 box(-.023,.064,0,.009,.025,.218,agedWood,cavity);
 // The original upholstery underside continues behind and between rails.
 // A sewn dust-cover mesh gently sags only within the interior roof volume.
 const dustP=[],dustUV=[],dustI=[],du=28,dv=12;
 for(let j=0;j<=dv;j++)for(let i=0;i<=du;i++){let u=i/du,v=j/dv,x=-.314+.29*u,z=-.094+.188*v,y=.069-.0037*Math.sin(Math.PI*u)*Math.sin(Math.PI*v)-.0007*Math.sin(9*Math.PI*u)*Math.sin(Math.PI*v);dustP.push(x,y,z);dustUV.push(x*4,z*4);if(i&&j){let k=j*(du+1)+i;dustI.push(k,k-1,k-du-2,k,k-du-2,k-du-1)}}
 const dustG=new T.BufferGeometry();dustG.setAttribute('position',new T.Float32BufferAttribute(dustP,3));dustG.setAttribute('uv',new T.Float32BufferAttribute(dustUV,2));dustG.setIndex(dustI);dustG.computeVertexNormals();const dustMaterial=underside.clone();dustMaterial.side=T.DoubleSide;mesh(dustG,dustMaterial,0,0,0,cavity).name='stapled_sagging_dustcloth';
 // Old steel staple U profiles follow the actual hem, not the empty roof.
 for(let z of [-.098,.098])for(let k=0;k<12;k++){let x=-.305+k*.023;box(x,.0654,z,.0045,.00065,.0011,steel,cavity);for(let sign of [-1,1])box(x+sign*.0019,.0646,z,.0007,.0027,.0008,steel,cavity)}
 for(let z of [-.105,.105]){box(-.132,.027,z,.028,.054,.027,agedWood,cavity);box(-.132,.0015,z,.030,.003,.029,rubber,cavity);for(let j=0;j<2;j++){let screw=cylinder(-.115,.025+j*.020,z,.0016,.0014,steel,cavity);screw.rotation.z=Math.PI/2;}}
 // Back lining is behind the protected recess. The tiger illustration remains
 // in shadow, facing the physical opening, as in the actual reference.
 box(-.12,.032,0,.012,.064,.22,agedWood,cavity);
 for(let k=0;k<4;k++)box(-.085+k*.045,.058,0,.010,.004,.218,iron,cavity);
 for(let z of [-.042,.042])box(.066,.022,z,.008,.044,.033,agedWood,cavity);
 // fixed lintel bottom exactly 8mm; no enlargement of the tested throat.
 box(.066,.011,0,.008,.006,.050,agedWood,cavity);
 const flap=group('hingedFlap',.060,.009,0,cavity);box(.011,0,0,.022,.0018,.050,wood,flap);
 // Short separate knuckles, pin, leaf and countersunk heads communicate
 // a functioning hinge, while preserving the original rotation axis.
 for(let k=0;k<5;k++){let h=cylinder(.060,.009,-.020+k*.010,.0018,.0097,k%2?iron:brass,cavity);h.rotation.x=Math.PI/2;}
 const hingePin=cylinder(.060,.009,0,.00095,.050,steel,cavity);hingePin.rotation.x=Math.PI/2;
 for(let z of [-.019,-.006,.006,.019]){let plate=box(.004,.00105,z,.006,.0003,.005,iron,flap);let screw=cylinder(.005,.00128,z,.0008,.00020,steel,flap);}
 const notchFocus=group('liveNotchObservation',-.001,0,0,cavity),focusMat=new T.MeshBasicMaterial({color:0xf0c372});
 for(let z of [-.025,.025]){box(.069,.013,z,.002,.008,.00045,focusMat,notchFocus);box(.069,.017,z+(z>0?-.003:.003),.002,.00045,.006,focusMat,notchFocus);}
 notchFocus.visible=false;
 
 const paper=mat(0xd3bd91,.98,0,{map:TX.under_sofa_tiger,name:'aged_tiger_paper'});
 const paperGeom=new T.PlaneGeometry(.09,.052);let tiger=mesh(paperGeom,paper,-.113,.035,0,cavity);tiger.rotation.y=Math.PI/2;
 // Slight lifted paper corners and old pinheads, at the existing rear wall.
 for(let z of [-.041,.041])for(let y of [.011,.059]){let p=cylinder(-.112,y,z,.0009,.00035,iron,cavity);p.rotation.z=Math.PI/2;}
 // The throat has a true 8mm lower lintel; spindle's common axis is Z, roll radius 3.0mm.
 const clothRamp=box(.105,.0030,0,.080,.001,.050,linen,cavity);clothRamp.rotation.z=.055;
 // A local reflective packaging tab is a transparent prototype substitute for
 // the still-unfinished long-distance glass/cup optical path.
 const foil=group('live_reflector_tab',-3.56,.019,.35);
 // Metallic film faces outward; paper/heavy-wrapper backing remains distinct.
 // Reflection solver continues to use the exact centre and plane normal.
 const foilTab=box(0,0,0,.016,.0012,.016,brass,foil);foilTab.name='live_reflector_rotating_surface';
 box(0,-.00058,0,.0158,.00012,.0158,mat(0xb4a089,.94),foilTab);
 const filmMat=brushed(0xbfc0aa,1,.22);box(0,.00059,0,.0158,.00008,.0158,filmMat,foilTab);
 box(0,-.0065,0,.004,.013,.004,iron,foil);foil.visible=false;
 const liveRampGeo=new T.BufferGeometry(),liveRamp=mesh(liveRampGeo,linen,0,0,0,stage);liveRamp.name='live_tensioned_cloth';liveRamp.visible=false;
 function updateCloth(pressed,tension){
  const P=[],uv=[],idx=[],nx=24,nz=12,layer=(nx+1)*(nz+1);
  for(let side=0;side<2;side++)for(let i=0;i<=nx;i++)for(let j=0;j<=nz;j++){
   const u=i/nx,v=j/nz,x=-3.865+.080*u,width=.050+.025*u*u,z=.35+(v-.5)*width;
   // Central running surface matches the 6mm shaft support equation; the
   // outer edge lifts in slack and settles against the paw when pressed.
   const edge=Math.pow(Math.abs(v-.5)*2,3),y=floor([x,z])+.0013+.0044*u+(pressed?.0002: .005)*Math.sin(u*Math.PI/2)*edge+(tension?0:.0025)*Math.sin(Math.PI*u)*(1-edge)-side*.0009;
   P.push(x,y,z);uv.push(u*.080/.025,v*width/.025);if(i&&j){let k=side*layer+i*(nz+1)+j;if(!side)idx.push(k,k-1,k-nz-2,k,k-nz-2,k-nz-1);else idx.push(k,k-nz-2,k-1,k,k-nz-1,k-nz-2)}
  }
  // Close the fabric hem faces (0.9mm folded edge); the upper support
  // vertices used for the actual paw and rolling throat remain unchanged.
  for(let i=0;i<nx;i++)for(let j of [0,nz]){let a=i*(nz+1)+j,b=(i+1)*(nz+1)+j,c=a+layer,e=b+layer;idx.push(a,c,b,b,c,e);}
  for(let j=0;j<nz;j++)for(let i of [0,nx]){let a=i*(nz+1)+j,b=a+1,c=a+layer,e=b+layer;idx.push(a,b,c,b,e,c);}
  streamed(liveRampGeo,P,uv,idx);
 }
 
 // fixed turning roller routes the cloth, and the wood frame is held by threaded metal fasteners.
 const fulcrum=cylinder(.085,.007,.036,.004,.014,steel,cavity);cylinder(.085,.0008,.036,.007,.0016,iron,cavity);
 for(let z of [-.041,.041])for(let y of [.012,.035]){const screw=cylinder(.071,y,z,.0016,.002,steel,cavity);screw.rotation.z=Math.PI/2;}
 
 const spool=group('A15_transportAxis42mm'),roll=group('spindleAxialRoll',0,.003,0,spool);
 // Custom cylindrical UV: grain runs along the shaft, not as a tiny
 // repeated rectangular plank; end caps show turned rings and pin heads.
 const shaftGeo=new T.CylinderGeometry(.0028,.0028,.037,48);
 const shaftUv=shaftGeo.attributes.uv;for(let i=0;i<shaftUv.count;i++)shaftUv.setXY(i,shaftUv.getY(i)*.74,shaftUv.getX(i)*.075);shaftUv.needsUpdate=true;
 const barrel=mesh(shaftGeo,wood,0,0,0,roll);barrel.rotation.x=Math.PI/2;
 for(let z of [-.01975,.01975]){let cap=cylinder(0,0,z,.003,.0025,brass,roll);cap.rotation.x=Math.PI/2;
  let pin=cylinder(0,0,z,.0012,.0025,steel,roll);pin.rotation.x=Math.PI/2;
  const face=z+Math.sign(z)*.00118;for(let r of [.0016,.00245]){let ann=torus(0,0,face,r,.00005,iron,roll);ann.rotation.x=0;}
 }
 // Asymmetric longitudinal mark makes contact-driven rolling visually traceable.
 box(0,.00276,0,.001,.00025,.035,dark,roll);
 const sampleStep=.05,spoolTrack=[];let total=0,prev=null;
 for(let t=0;t<=1800.0001;t+=sampleStep){const p=D.propSpool(t);if(prev)total+=Math.hypot(p[0]-prev[0],p[1]-prev[1]);spoolTrack.push(total);prev=p;}
 function spoolPose(t){
  const k=Math.min(spoolTrack.length-2,Math.floor(Math.max(0,t)/sampleStep)),u=t/sampleStep-k;
  const length=spoolTrack[k]+(spoolTrack[k+1]-spoolTrack[k])*u;
  const p=D.propSpool(t),a=D.propSpool(Math.max(0,t-.025)),b=D.propSpool(Math.min(1800,t+.025));
  let dx=b[0]-a[0], dz=b[1]-a[1],yaw;
  // Keep shaft fixed transverse to its x-track at the sofa, reversing spin on the return.
  if(t>=52&&t<403){yaw=0;roll.rotation.z=-(p[0]+3.82)/.003;}
  else {yaw=Math.hypot(dx,dz)>1e-7?Math.atan2(-dz,dx):0;roll.rotation.z=-length/.003;}
  const x=p[0],onRamp=t>=88&&t<403;
  const support=onRamp?(x>=-3.865?.0013+Math.min(.08,x+3.865)*.055:x>=-3.870?.00065+.00065*(x+3.870)/.005:.00065):.0007;
  spool.rotation.y=yaw;spool.position.set(p[0],floor(p)+support,p[1]);
 }
  const cloth=group('A15_wovenTransportBelt');
 // Closed linen loop hangs onto a shallow wooden barb beside the chair.
 // It is a physical hook with a tapered shoulder, not a detached gold ring.
 const loop=torus(.967,.010,1.59,.007,.0008,linen);loop.name='third_chip_linen_loop';
 const barb=box(.982,.013,1.59,.006,.018,.007,agedWood);barb.name='chair_foot_wooden_barb';
 const barbFoot=box(.986,.0018,1.59,.015,.0036,.013,wood);
 const barbPin=cylinder(.983,.007,1.59,.0011,.0062,steel);barbPin.rotation.z=Math.PI/2;
 let beltGeo=new T.BufferGeometry(),beltMesh=mesh(beltGeo,linen,0,0,0,cloth);
 const towGeo=new T.BufferGeometry(),tow=mesh(towGeo,linen);tow.name='firstAxleFoldedTowLoop';tow.visible=false;
 const gripLoop=torus(0,0,0,.0032,.0007,linen);gripLoop.visible=false;
 function drawTow(a,b){
   a=V(...a);b=V(...b);let pts=[a,a.clone().lerp(b,.33).add(V(0,-.0013,0)),a.clone().lerp(b,.66).add(V(0,-.0009,0)),b],P=[],uv=[],idx=[];
   let delta=b.clone().sub(a),l=Math.hypot(delta.x,delta.z)||1,nx=-delta.z/l*.0035,nz=delta.x/l*.0035;
   pts.forEach((v,i)=>{P.push(v.x+nx,v.y,v.z+nz,v.x-nx,v.y,v.z-nz);uv.push(0,i/2,1,i/2);if(i){let k=i*2;idx.push(k-2,k-1,k,k-1,k+1,k)}});
   streamed(towGeo,P,uv,idx);gripLoop.position.copy(b);
 }
 beltMesh.material.side=T.DoubleSide;
 function beltLine(path){let P=[],uv=[],indices=[],dist=0,cols=5,rows=path.length,layer=cols*rows;
  // Give the 25mm linen strip actual thickness and gently rolled edges.
  // Its centreline/upper contact height and width are unchanged.
  for(let i=0;i<rows;i++){const a=path[i],pre=path[Math.max(0,i-1)],next=path[Math.min(rows-1,i+1)];if(i)dist+=Math.hypot(a[0]-pre[0],a[1]-pre[1]);let dx=next[0]-pre[0],dz=next[1]-pre[1],l=Math.hypot(dx,dz)||1,nx=-dz/l*.0125,nz=dx/l*.0125,y=a.length>2?a[2]:floor(a)+.00065;
   for(let j=0;j<cols;j++){let u=j/(cols-1),f=1-2*u,yy=y-.00025*Math.pow(Math.abs(f),4);P.push(a[0]+nx*f,yy,a[1]+nz*f);uv.push(u,dist/.025);if(i&&j){let k=i*cols+j;indices.push(k-cols-1,k-cols,k,k-cols-1,k,k-1)}}
  }
  for(let i=0;i<layer;i++){P.push(P[i*3],P[i*3+1]-.00032,P[i*3+2]);uv.push(uv[i*2],uv[i*2+1]);}
  const topFaces=indices.slice();for(let i=0;i<topFaces.length;i+=3)indices.push(topFaces[i]+layer,topFaces[i+2]+layer,topFaces[i+1]+layer);
  for(let i=0;i<rows-1;i++)for(let j of [0,cols-1]){let a=i*cols+j,b=a+cols;indices.push(a,a+layer,b,b,a+layer,b+layer)}
  streamed(beltGeo,P,uv,indices);}
 // Distinct chip faces at guide's ring scale, with a gold rim and symbol.
 const pocket=box(0,0,0,.014,.0008,.014,linen);pocket.name='firstChipFlatClothPocket';pocket.visible=false;
 const chipGroups=[];
 for(let i=0;i<3;i++){const c=group('chip_'+(i+1));cylinder(0,.001,0,.0049,.0019,brass,c);cylinder(0,.0021,0,.0042,.0009,mat([0x4a9a89,0x9d633a,0xa6a23d][i],.48,.2),c);
  if(i===0)torus(0,.0027,0,.0024,.0004,iron,c);if(i===1)for(let k=0;k<3;k++){let a=k*Math.PI*2/3;box(Math.cos(a)*.0017,.0028,Math.sin(a)*.0017,.001,.0004,.001,iron,c);}
  if(i===2)box(0,.0028,0,.0027,.0004,.0027,iron,c);chipGroups.push(c);
 }
 // Cup and visible local reflection marks; the glass is separate from water.
 const cup=group('A15.06_Cup',A.cups[0],floor(A.cups),A.cups[1]);
 // Compressed woven coaster on the floor, a separate glass with a true
 // thick base and inner wall, plus separate liquid body and meniscus.
 const coasterMat=mat(0x86765c,.98,0,{name:'woven_cup_coaster',map:TX.v6linenColor,normalMap:TX.v6hessianNormal,roughnessMap:TX.v6hessianRough,normalScale:new T.Vector2(.75,.75)});
 cylinder(0,.0025,0,.047,.005,coasterMat,cup);torus(0,.0039,0,.0455,.00045,thread,cup);
 const cupGlass=new T.MeshPhysicalMaterial({name:'thick_clear_drinking_glass',color:0xd8e3de,roughness:.085,metalness:0,transparent:true,opacity:.095,ior:1.48,clearcoat:.95,clearcoatRoughness:.045,depthWrite:false,side:T.DoubleSide,envMapIntensity:1.25});
 const profile=[[0,0],[.0275,0],[.0323,.001],[.034,.0035],[.0345,.010],[.0377,.086],[.039,.1082],[.0388,.1098],[.0373,.110],[.0368,.1085],[.036,.086],[.0325,.014],[.0318,.0084],[.0284,.0076],[0,.0076]].map(x=>new T.Vector2(...x));
 const cupwall=mesh(new T.LatheGeometry(profile,72),cupGlass,0,.005,0,cup);cupwall.name='cup_single_thick_inner_outer_wall';
 const rimMaterial=cupGlass.clone();rimMaterial.opacity=.27;torus(0,.1147,0,.038,.00042,rimMaterial,cup).name='polished_rounded_glass_lip';
 const liquid=new T.MeshPhysicalMaterial({name:'separate_water_volume',color:0xc7ded9,roughness:.10,metalness:0,transparent:true,opacity:.085,depthWrite:false,side:T.DoubleSide,ior:1.333,envMapIntensity:1.1});
 const waterProfile=[[0,.0126],[.03165,.0126],[.032,.018],[.0346,.056],[.03515,.071],[0,.071]].map(x=>new T.Vector2(...x));
 mesh(new T.LatheGeometry(waterProfile,64),liquid,0,0,0,cup).name='water_volume_and_surface';
 torus(0,.071,0,.03483,.00034,new T.MeshPhysicalMaterial({color:0xdde9e5,roughness:.055,transparent:true,opacity:.37,depthWrite:false}),cup).name='water_meniscus';
 // A broken lime-residue ring and half-dry contact ring on the coaster.
 const lime=mat(0xe9dcc4,.94,0,{transparent:true,opacity:.32,depthWrite:false});
 let residue=mesh(new T.TorusGeometry(.0314,.00024,5,60,Math.PI*1.56),lime,0,.0129,0,cup);residue.rotation.x=Math.PI/2;residue.rotation.z=.7;
 const wet=mat(0x514d3d,.72,0,{transparent:true,opacity:.27,depthWrite:false});let waterRing=mesh(new T.TorusGeometry(.0398,.00075,5,52,Math.PI*1.65),wet,0,.00513,0,cup);waterRing.rotation.x=Math.PI/2;waterRing.rotation.z=1.8;
 const glints=[group('CupReflection'),group('ShoeReflection')];
 for(let q of glints)mesh(new T.CircleGeometry(.014,28),new T.MeshBasicMaterial({color:0xfff2b4,transparent:true,opacity:.62,depthWrite:false}),0,0,0,q).rotation.x=-Math.PI/2;
 // Borrowed shoe identities are not conflated with Aye's final blocking foot.
 const shoes={};
 for(let [tag,id,side] of [['chengR','cheng','R'],['jiL','ji','L']]){
  const rig=cast.native(actors[id]),foot=side==='R'?rig.footR:rig.footL,original=foot.children.find(o=>o.isMesh&&o.name.endsWith(' shoe'));
  if(!original)continue;
  const prop=original.clone();prop.name='detached_'+tag;stage.add(prop);prop.visible=false;
  const bare=mesh(new T.SphereGeometry(.15,16,10),mat(0xd3ad8e,.85),0,0,.06,foot);bare.scale.set(.53,.34,1.22);bare.visible=false;
  shoes[tag]={original,prop,bare,foot,actor:actors[id]};
 }
 const lace=group('ChenLace'),laceSegments=Array.from({length:4},()=>mesh(new T.CylinderGeometry(.00028,.00028,1,8),thread,0,0,0,lace));
 // Tie endpoint to the actual visible shoe's top eyelet rather than the
 // root/ankle. Two tight segments wrap around the keeper, with a short end.
 function setLace(a,b){let pts=[a,b.clone().add(V(.0014,.0006,-.00035)),b.clone().add(V(.0011,-.0010,.001)),b.clone().add(V(-.0005,-.0012,.001)),b.clone().add(V(-.0023,-.0018,.0001))];for(let k=0;k<laceSegments.length;k++){let seg=laceSegments[k],x=pts[k],y=pts[k+1],d=y.clone().sub(x);seg.position.copy(x.clone().add(y).multiplyScalar(.5));seg.quaternion.setFromUnitVectors(V(0,1,0),d.clone().normalize());seg.scale.set(1,d.length(),1);}}
 function setColor(m,hex){m.color.setHex(hex);m.emissive?.setHex(hex);}
 let last=null;
 function render(q){
  last=q;renderClock(q);
  for(let id of D.ids){const a=actors[id],p=q.players[id],target=p.target?V(...p.target):null;
   let yaw=p.yaw;if(target&&!p.faceLocked){let d=target.clone().sub(V(p.p[0],p.y,p.p[1]));yaw=Math.atan2(d.x,d.z);}
   const rig=cast.native(a);rig.lean=p.kind==='reach'?.16:0;
   const pulse=(t,c,w)=>Math.max(0,1-Math.abs(t-c)/w);
   rig.rescueStrain=q.live?(q.rule.rescue.holder===id?Math.min(.45,q.rule.rescue.progress/45*.4)*(1+.12*Math.sin(q.t*6)):0):id==='chen'&&q.t>=720&&q.t<=765?(.60*pulse(q.t,728,2.7)+.25*pulse(q.t,739,2)+.48*pulse(q.t,751,3)+.07*Math.sin(q.t*13)*pulse(q.t,751,3)):0;
   rig.footLiftR=!q.live&&id==='cheng'&&q.t>=1311&&q.t<1410?.13:0;rig.footLiftL=!q.live&&id==='ji'&&q.t>=1311&&q.t<1410?.20:0;

   const pose={position:V(p.p[0],p.y,p.p[1]),yaw,time:q.live?q.t:(p.poseTime??q.t),kind:p.kind==='floorPress'?(p.target&&p.target[1]-p.y>.012?'kneelPress':'prone'):p.kind,amount:p.kind==='floorPress'&&!(p.target&&p.target[1]-p.y>.012)?.95:(!q.live?(p.amount??1):1),charges:p.charges,out:p.out,force:true,hand:p.hand,handTargetWorld:target||undefined};
   cast.update(a,pose);
   // Calibrate the input of the native contact solver, not the game target.
   // Some transitional poses miss by 2-3mm even within reachable space.
   // The measured hand must still touch the unmodified physical target.
   if((q.live||p.transport)&&target&&p.hand){let command=target.clone();for(let n=0;n<2;n++){let h=cast.handWorld(a,p.hand);if(!h)break;let err=target.clone().sub(h);if(err.length()<=.0012||err.length()>.006)break;command.add(err);let delta=command.clone().sub(target);if(delta.length()>.004)command.copy(target).add(delta.setLength(.004));cast.update(a,{...pose,handTargetWorld:command});}}

  }
  // Stage time drives geometry; repeat/scrub never leaves a stale transform.
  const ps=q.props.spool;let beltPath=null;
  notchFocus.visible=!!q.live?.skill;
  if(q.live){spool.position.set(ps[0],floor(ps)+q.live.support,ps[1]);spool.rotation.y=q.live.yaw;roll.rotation.z=q.live.spin;beltPath=q.live.beltPath;foil.visible=true;foilTab.quaternion.identity();if(q.live.reflection)foilTab.quaternion.setFromUnitVectors(V(0,1,0),V(...q.live.reflection.normal));liveRamp.visible=q.flip>.02;clothRamp.visible=false;if(liveRamp.visible)updateCloth(q.live.pawPressed,!!beltPath);}
  else {spoolPose(q.t);foil.visible=false;liveRamp.visible=false;clothRamp.visible=true;}
  if(!q.live){
  if(q.t>=52&&q.t<403)beltPath=[ps,[-3.861,.35],[-3.849,.371],[-3.845,.386],[-3.835,.389],[-3.791,.389],[-3.791,.35]];
  else if(q.t>=630&&q.t<790)beltPath=[ps,[4.08,1.58],[4.08,1.34],A.chip2];
  else if(q.t>=1128&&q.t<1631)beltPath=[ps,[.967,1.59],[1.06,1.63],[1.15,1.69],A.chip3];}
  cloth.visible=!!beltPath;if(beltPath)beltLine(beltPath);const towState=q.live||q.directorTow;tow.visible=gripLoop.visible=!!towState?.gripTarget;if(tow.visible)drawTow(towState.shaftAnchor,towState.gripTarget);
  for(let i=0;i<3;i++){let p=q.props.chips[i];// A seated disc rests on the real recessed cup, not on top of the plate.
  chipGroups[i].position.set(p[0],q.chips[i]?gm.h+.0012:floor(p),p[1]);
   if(i===0&&q.live){
    // 8mm opening cannot admit a chip stacked on top of a 6mm spindle.
    // A thin flat trailing cloth pocket carries the chip beside the axle.
    if(q.live.chipState==='onAxle')chipGroups[i].position.y=floor(p)+q.live.chipSupport+.0008;
    else if(q.live.chipState==='winding')chipGroups[i].position.y=floor(p)+(q.live.chipSupport+.0008)*(q.live.wind||0);
    else if(q.live.chipState==='held'&&q.live.chipOwner){let h=cast.handWorld(actors[q.live.chipOwner],'R');if(h)chipGroups[i].position.set(h.x,h.y-.0013,h.z);}}
   if(i===1&&q.live?.second){let s=q.live.second;if(['hauling','onAxle'].includes(s.state))chipGroups[i].position.y=s.chipY;else if(s.state==='held'&&s.owner){let h=cast.handWorld(actors[s.owner],'R');if(h)chipGroups[i].position.set(h.x,h.y-.0013,h.z);}}
   setColor(slotRings[i].material,q.chips[i]?0x6eb58d:0xb59a5f);}
  secondView?.render(q);
  pocket.visible=!!q.live&&['winding','onAxle'].includes(q.live.chipState);
  if(pocket.visible){let p=q.props.chips[0];pocket.position.set(p[0],floor(p)+q.live.chipSupport+.0003,p[1]);pocket.rotation.y=q.live.yaw;}
  // Rings use independent materials; no simultaneous false positives.
  for(let i=0;i<palmRings.length;i++){const m=palmRings[i].material;setColor(m,q.palms[i]?0x45c680:q.key==='inserted'?0xe9e5d8:0x68796c);m.emissiveIntensity=q.palms[i]?.48:0;}
  // Live key hatch has a real travel; the ring remains at the measured
  // hand position and the blade rotates down into the lock.
  if(q.live?.final){
   const f=q.live.final;hatch.position.x=.030*f.hatch;key.visible=q.key!=='hidden'&&f.reveal>0;key.rotation.set(0,0,0);
   if(f.inserted){key.rotation.z=-Math.PI/2;key.position.set(...f.world);}
   else if(f.holder){const h=cast.handWorld(actors[f.holder],'R');if(h){if(f.active?.action==='insertPhysicalKey'){
      key.rotation.z=-Math.PI/2;const grip=V(...f.grip);
      // The real guide centres a blade only while the ring remains within
      // measured hand reach; outside it, retain the actual held position.
      if(h.distanceTo(grip)<=.002)key.position.set(...f.seat);else key.position.set(h.x-.001,h.y-.004,h.z);
     }else key.position.set(h.x+.004,h.y-.001,h.z);}}
   else if(f.world)key.position.set(...f.world);
  }else {
   hatch.position.x=q.key==='hidden'?0:.030;key.visible=q.key!=='hidden';key.rotation.set(0,0,0);
   let keypos=A.key;
   if(q.key==='zhou'||q.key==='lin'){let hand=cast.handWorld(actors[q.key],'R');if(hand)key.position.copy(hand);}
   else key.position.set((q.key==='inserted'?A.lock:keypos)[0],gm.h+.004,(q.key==='inserted'?A.lock:keypos)[1]);
  }
  const ease=u=>{u=Math.max(0,Math.min(1,u));return u*u*(3-2*u)};
  // A green confirmation precedes motion. The leaf remains in its rails
  // throughout the closing and 1.5 second powered/counterbalanced opening.
  door.position.y=q.live?q.live.door:q.t<690?.065:q.t<690.75?.065-.06*ease((q.t-690)/.75):q.t<765.25?.005:.005+.06*ease((q.t-765.25)/1.50);
  setColor(leverRing.material,q.podState==='green-open'||!q.live&&q.t>=766&&q.t<790?0x57d396:q.rescueActive?0xffbd62:0x9aa59d);
  const active=q.live?q.live.rescueDown>0:(q.rescueActive||q.t>=710&&q.t<712||q.t>=765&&q.t<765.12);lever.rotation.z=(q.live?q.live.rescueDown:active?1:q.t>=765.12&&q.t<765.28?1-ease((q.t-765.12)/.16):0)*Math.asin(.0016/.017);
  const travel=door.position.y-.005;counter.position.y=.095-travel;
  const top=door.position.y+.0535; cable.position.y=(.122+top)/2;cable.scale.y=Math.max(.0003,.122-top)/.055;
  const topCounter=counter.position.y+.0075;counterCable.position.y=(.117+topCounter)/2;counterCable.scale.y=(.117-topCounter)/.038;
  spring.scale.y=active?.78:1;spring.position.y=active?.0012:0;flap.rotation.z=q.flip*.95;
  hookFinger.rotation.z=!q.live&&q.t>=1538&&q.t<1560?-.95:-.35;
  if(hooks.cat){hooks.cat.position.set(q.cat.p[0],floor(q.cat.p),q.cat.p[1]);hooks.cat.rotation.y=q.cat.yaw;}
  if(hooks.catRig)hooks.catRig.update(q);
  if(hooks.catEar)hooks.catEar.rotation.z=(q.live?q.live.reflect:q.t>=58&&q.t<403||q.t>=1390&&q.t<1618)?.24*Math.sin(q.t*1.8):0;
  glints[0].visible=q.live?!!q.live.reflect:q.t>=58&&q.t<403||q.t>=1108&&q.t<1118;glints[0].scale.setScalar(q.live?.35:1);
  if(q.live?.reflection&&liveRamp.visible){
   liveRamp.updateMatrixWorld(true);let a=V(...q.live.reflection.mirror),dir=V(...q.live.reflection.out);
   const hits=new T.Raycaster(a,dir,.002,.35).intersectObject(liveRamp,false);
   if(hits.length){glints[0].position.copy(hits[0].point).add(V(0,.00025,0))}else glints[0].visible=false;
  }else glints[0].position.set(A.chip1[0]+.1,floor(A.chip1)+.002,A.chip1[1]-.05);
  glints[1].visible=!q.live&&q.t>=1390&&q.t<1618;glints[1].position.set(1.31,.010,1.40);
  for(let [tag,s] of Object.entries(shoes)){
   const detached=q.shoe[tag]==='loan';s.original.visible=!detached;s.bare.visible=detached;s.prop.visible=detached;
   if(detached){s.original.updateWorldMatrix(true,false);s.original.matrixWorld.decompose(s.prop.position,s.prop.quaternion,s.prop.scale);
    const hand=id=>cast.handWorld(actors[id],'R')||V(q.players[id].p[0],q.players[id].y+.010,q.players[id].p[1]);
    const foot=(id,side)=>cast.native(actors[id])['foot'+side].getWorldPosition(V(0,0,0));
    const lerpV=(a,b,u,h=0)=>a.clone().lerp(b,Math.max(0,Math.min(1,u))).add(V(0,h*Math.sin(Math.PI*Math.max(0,Math.min(1,u))),0));
    if(tag==='chengR'){
     if(q.t<1290)s.prop.position.copy(lerpV(foot('cheng','R'),hand('cheng'),(q.t-1288)/2));
     else if(q.t<1368)s.prop.position.copy(hand('cheng'));
     else if(q.t<1370)s.prop.position.copy(lerpV(hand('cheng'),foot('aye','R').add(V(0,.003,0)),(q.t-1368)/2,.018));
     else if(q.t<1372)s.prop.position.copy(lerpV(foot('aye','R').add(V(0,.003,0)),hand('aye'),(q.t-1370)/2));
     else if(q.t<1628)s.prop.position.copy(hand('aye'));
     else s.prop.position.copy(lerpV(hand('aye'),foot('cheng','R'),(q.t-1628)/2,.005));
    }else{
     if(q.t<1307)s.prop.position.copy(lerpV(foot('ji','L'),hand('ji'),(q.t-1305)/2));
     else if(q.t<1311)s.prop.position.copy(lerpV(hand('ji'),foot('cheng','R').add(V(0,-.002,0)),(q.t-1307)/4));
     else if(q.t<1410)s.prop.position.copy(foot('cheng','R').add(V(0,-.002,0)));
     else if(q.t<1630)s.prop.position.copy(hand('ji'));
     else s.prop.position.copy(lerpV(hand('ji'),foot('ji','L'),(q.t-1630)/2));
    }
   }
  }
  lace.visible=q.shoe.chenL==='caught';
  if(lace.visible){const foot=cast.native(actors.chen).footL,shoe=foot.children.find(o=>o.isMesh&&/ shoe$| sandal$/.test(o.name));let f=foot.getWorldPosition(V(0,0,0));if(shoe){shoe.updateWorldMatrix(true,false);shoe.geometry.computeBoundingBox();const b=shoe.geometry.boundingBox;f=V((b.min.x+b.max.x)/2,b.max.y,(b.min.z+b.max.z)*.5).applyMatrix4(shoe.matrixWorld);}setLace(f,V(A.hook[0]+.004,.009,A.hook[1]));}
 }
 function auditContact(id,target,side='R'){return cast.contactError(actors[id],V(...target),side)}
 return{render,auditContact,actors,cast,stage,cavity,flap,clothRamp,liveRamp,foil,foilTab,pocket,spool,roll,lever,handle,counter,door,leverRing,palmRings,slots,chipGroups,key,shoes,last:()=>last};
}
root.EP01StageView={create};
})(window);
