/* EP01 A15.04 desk guide. Geometry is driven by the same measured live positions as the controller. */
(function(root){
 'use strict';
 function create(T,stage,D){
 const group=new T.Group();group.name='A15.04_deskSeamMechanism';stage.add(group);
 const V=(p)=>new T.Vector3(...p), F=D.floorHeight;
 // Separate physically sampled micro-surfaces. A 25mm belt has ~64
 // thread crossings; metal scratches and oxide vary roughness rather than
 // painted specular highlights. These maps are original deterministic data.
 const N=256;let seed=1417;const rand=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296;
 function materialMap(fn,color=true){let c=document.createElement('canvas');c.width=c.height=N;let ctx=c.getContext('2d'),im=ctx.createImageData(N,N);
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){let rgb=fn(x/N,y/N,x,y);let i=(y*N+x)*4;im.data.set([Math.max(0,Math.min(255,rgb[0])),Math.max(0,Math.min(255,rgb[1])),Math.max(0,Math.min(255,rgb[2])),255],i)}ctx.putImageData(im,0,0);
  let t=new T.CanvasTexture(c);t.colorSpace=color?T.SRGBColorSpace:T.NoColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=8;t.needsUpdate=true;return t;
 }
 const scratches=Array.from({length:N},()=>rand()-.5),metalNorm=materialMap((u,v,x,y)=>[128+scratches[x]*24,128+(rand()-.5)*3,253],false);
 const metalRough=materialMap((u,v,x,y)=>{let g=137+scratches[x]*31+9*(rand()-.5);return[g,g,g]},false);
 const metalColor=materialMap((u,v,x,y)=>{let g=164+scratches[x]*12+5*Math.sin(v*47+u*31);return[g-1,g,g+1]});
 const woodField=(u,v)=>.56+.18*Math.sin(v*47+2.0*Math.sin(u*10)+.35*Math.sin(u*31))+.07*Math.sin(v*151+u*4.8);
 const woodColor=materialMap((u,v)=>{let h=woodField(u,v),d=(rand()-.5)*7;return[116+77*h+d,85+70*h+d,51+53*h+d]});
 const woodHeight=materialMap((u,v)=>{let g=120+60*woodField(u,v)+(rand()-.5)*8;return[g,g,g]},false);
 const woodRough=materialMap((u,v)=>{let g=184+30*woodField(u,v);return[g,g,g]},false);
 const woodEnd=materialMap((u,v)=>{let x=u-.43,y=v-.66,r=Math.hypot(x,y*.77),h=.5+.5*Math.sin(r*105+1.2*Math.sin(Math.atan2(y,x)*8));return[136+45*h,98+38*h,62+28*h]});
 const linenH=(u,v)=>{const n=64,uu=u*n,vv=v*n,iu=Math.floor(uu),iv=Math.floor(vv),x=uu-iu,y=vv-iv,a=Math.max(0,1-Math.abs(x-.5)/.45),b=Math.max(0,1-Math.abs(y-.5)/.45);return (iu+iv)%2===0?Math.max(a*.9,b*.62):Math.max(a*.62,b*.9);};
 const linenColor=materialMap((u,v)=>{let h=linenH(u,v),d=(rand()-.5)*9;return[143+38*h+d,126+33*h+d,101+26*h+d]});
 const linenHeight=materialMap((u,v)=>{let h=linenH(u,v),g=107+109*h;return[g,g,g]},false);
 const linenRough=materialMap((u,v)=>{let g=205+27*(1-linenH(u,v));return[g,g,g]},false);
 const metal=new T.MeshPhysicalMaterial({name:'desk_guide_brushed_steel',color:0xb4b3ae,map:metalColor,normalMap:metalNorm,roughnessMap:metalRough,metalness:.92,roughness:.55,normalScale:new T.Vector2(.22,.045),envMapIntensity:.55,anisotropy:.38});
 const brass=new T.MeshPhysicalMaterial({name:'desk_buckle_tarnished_brass',color:0x927747,metalness:.9,roughness:.53,normalMap:metalNorm,roughnessMap:metalRough,normalScale:new T.Vector2(.12,.045),envMapIntensity:.64,anisotropy:.28});
 const wood=new T.MeshStandardMaterial({name:'desk_guide_aged_longgrain',color:0xf5ebd3,map:woodColor,bumpMap:woodHeight,bumpScale:.00018,roughnessMap:woodRough,roughness:.93,metalness:0,envMapIntensity:.17});
 const endWood=wood.clone();endWood.name='desk_guide_endgrain';endWood.map=woodEnd;endWood.bumpMap=null;
 const edge=new T.MeshStandardMaterial({name:'desk_latch_dark_oxidized_steel',color:0x41403a,metalness:.5,roughness:.79,normalMap:metalNorm,normalScale:new T.Vector2(.12,.06),envMapIntensity:.27});
 const cloth=new T.MeshStandardMaterial({name:'desk_return_flax_039mm_weave',color:0xffffff,map:linenColor,bumpMap:linenHeight,bumpScale:.00012,roughnessMap:linenRough,roughness:1,metalness:0,side:T.DoubleSide,envMapIntensity:.11});
 function box(name,p,s,m,parent=group){
  const geo=new T.BoxGeometry(...s),uv=geo.attributes.uv,scale=m===cloth?.025:m===wood?.040:[metal,brass,edge].includes(m)?.012:0;
  // BoxGeometry has four unique vertices per face. UV metre scale follows
  // the actual face length, not one texture stretched across every object.
  if(scale){const dims=[[s[2],s[1]],[s[2],s[1]],[s[0],s[2]],[s[0],s[2]],[s[0],s[1]],[s[0],s[1]]];for(let f=0;f<6;f++)for(let i=f*4;i<f*4+4;i++)uv.setXY(i,uv.getX(i)*dims[f][0]/scale,uv.getY(i)*dims[f][1]/scale);uv.needsUpdate=true;}
  const o=new T.Mesh(geo,m===wood?[endWood,endWood,wood,wood,wood,wood]:m);o.name=name;o.position.set(...p);o.castShadow=o.receiveShadow=true;parent.add(o);return o;
 }
 function cylinder(name,p,r,h,m,parent=group){let o=new T.Mesh(new T.CylinderGeometry(r,r,h,32),m);o.name=name;o.position.set(...p);o.castShadow=o.receiveShadow=true;parent.add(o);return o}
 function beam(name,a,b,w,h,m){let p=V(a),r=V(b),delta=r.clone().sub(p),mid=p.add(r).multiplyScalar(.5);let o=box(name,mid.toArray(),[delta.length(),h,w],m);o.quaternion.setFromUnitVectors(new T.Vector3(1,0,0),delta.normalize());return o;}
 // True carpet-edge transfer shoe: its rise is along the actual oblique
 // axle rolling direction, not the global X axis. Both 42mm ferrules
 // share one elevation; the level landing reaches 6.2mm before any part
 // of the shaft meets the 6mm carpet edge. Shared controller profile.
 const slope=.251/.562,sl=Math.hypot(1,slope),station=x=>(x-3.47)*sl;
 const seamFrame=(u,v,y)=>[3.47+(u-slope*v)/sl,y,1.307+(slope*u+v)/sl];
 const rampStations=[[3.599,.006],[3.611,.0062],[3.639,.0062],[3.668,0]];
 const rampHeight=p=>{const u=((p[0]-3.47)+slope*(p[1]-1.307))/sl,v=((p[1]-1.307)-slope*(p[0]-3.47))/sl;
  if(Math.abs(v)>.027||u<station(3.599)||u>station(3.668))return 0;
  if(u>=station(3.639))return .0062*(station(3.668)-u)/(station(3.668)-station(3.639));
  if(u>=station(3.611))return .0062;
  return .006+.0002*(u-station(3.599))/(station(3.611)-station(3.599));};
 {const P=[],uv=[],ind=[],W=.027;
  const face=(a,b,c,d)=>{const k=P.length/3;for(const p of [a,b,c,d]){P.push(...p);uv.push((p[0]-3.47)/.04,(p[2]-1.307)/.04);}ind.push(k,k+1,k+2,k,k+2,k+3);};
  for(let i=0;i<rampStations.length-1;i++){const [x,ya]=rampStations[i],[xx,yb]=rampStations[i+1],u=station(x),v=station(xx),a=seamFrame(u,-W,ya),b=seamFrame(u,W,ya),c=seamFrame(v,W,yb),d=seamFrame(v,-W,yb);
   face(a,b,c,d); // actual upper running surface
   face(a,d,seamFrame(v,-W,0),seamFrame(u,-W,0));
   face(b,seamFrame(u,W,0),seamFrame(v,W,0),c);
   face(seamFrame(u,-W,0),seamFrame(v,-W,0),seamFrame(v,W,0),seamFrame(u,W,0));}
  const [x,y]=rampStations[0];face(seamFrame(station(x),-W,y),seamFrame(station(x),-W,0),seamFrame(station(x),W,0),seamFrame(station(x),W,y));
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ind);g.computeVertexNormals();
  const m=new T.Mesh(g,new T.MeshStandardMaterial({name:'desk_taper_solid_aged_wood',color:0xd0bfa1,map:woodColor,bumpMap:woodHeight,bumpScale:.00014,roughnessMap:woodRough,roughness:.95,metalness:0,side:T.DoubleSide}));m.name='DeskSeamCarpetTaper';m.receiveShadow=m.castShadow=true;group.add(m);}
 // The lifted metal seam follows the support surface, with a small lip
 // embedded in the timber; it no longer crosses through the ferrules.
 const seam=[[4.032,1.558],[3.47,1.307]];
 {const end=station(4.032),breaks=[0,...rampStations.map(r=>station(r[0])),end],W=.002;
  for(let k=1;k<breaks.length;k++){const a=breaks[k-1],b=breaks[k],n=Math.ceil((b-a)/.035);
   for(let j=0;j<n;j++){const u=a+(b-a)*j/n,v=a+(b-a)*(j+1)/n,p=seamFrame(u,0,0),q=seamFrame(v,0,0),h=P=>Math.max(F([P[0],P[2]]),rampHeight([P[0],P[2]]))-.00020;
    beam('DeskSeamLiftedEdge',[p[0],h(p),p[2]],[q[0],h(q),q[2]],W*2,.00065,edge);}}}
 // Guide cheek and actual translucent screen at the far side of the pod;
 // chip remains on the far side outside the refuge. A 16mm gap is left
 // below the edge of the screen for the 25mm ribbon laid flat horizontally.
 const screenMat=new T.MeshPhysicalMaterial({name:'second_chip_clear_polycarbonate',color:0xe1efeb,transparent:true,opacity:.13,roughness:.105,ior:1.49,clearcoat:.42,clearcoatRoughness:.12,metalness:0,side:T.DoubleSide,depthWrite:false,envMapIntensity:.74});
 box('SecondChipScreen',[4.405,.029,1.30],[.002,.046,.064],screenMat);
 for(let z of [1.267,1.333]){box('ScreenUpright',[4.405,.027,z],[.005,.054,.005],metal);box('ScreenFoot',[4.405,.0015,z],[.016,.003,.016],wood)}
 box('ScreenTop',[4.405,.050,1.30],[.005,.004,.066],metal);
 // A one-sided fairlead at each direction change. The roller is on
 // the inside of the bend, seated in an outboard timber mounting shoe;
 // the carrier travels in unobstructed floor corridor, not through a
 // decorative 3mm-high solid block. The open side also leaves Ji's loop
 // and Zhou's grasp unchanged. Each pin has a fixed stem and free sleeve.
 const rails=[[4.08,1.535],[4.16,1.385],[4.39,1.37]],railPath=[[3.47,1.339],...rails,D.anchors.chip2];
 const fairlead=[[-1,.0215,.00325],[1,.0185,.0042],[-1,.0165,.0037]];
 const unit=(a,b)=>{let x=b[0]-a[0],z=b[1]-a[1],l=Math.hypot(x,z);return[x/l,z/l];};
 for(let i=0;i<rails.length;i++){const p=rails[i],a=unit(railPath[i],p),b=unit(p,railPath[i+2]),k=Math.hypot(a[0]+b[0],a[1]+b[1]),[side,offset,rollerRadius]=fairlead[i],n=[-side*(a[1]+b[1])/k,side*(a[0]+b[0])/k];
  const pin=[p[0]+offset*n[0],p[1]+offset*n[1]],foot=[pin[0]+.0038*n[0],pin[1]+.0038*n[1]],h=F(pin);
  const shoe=box('SecondBeltFairleadTimberFoot',[foot[0],h+.0015,foot[1]],[.011,.003,.010],wood);shoe.rotation.y=Math.atan2(-n[1],n[0]);
  cylinder('SecondBeltFairleadStem',[pin[0],h+.005,pin[1]],.0012,.010,edge);
  cylinder('SecondBeltFairleadMountWasher',[pin[0],h+.0031,pin[1]],.00255,.0005,brass);
  cylinder('SecondBeltFairleadSideRoller',[pin[0],h+.0062,pin[1]],rollerRadius,.0060,metal);
  cylinder('SecondBeltFairleadPinCap',[pin[0],h+.00955,pin[1]],.00238,.00070,brass);
  cylinder('SecondBeltFairleadFootScrew',[foot[0]+.0032*n[0],h+.0031,foot[1]+.0032*n[1]],.00078,.00035,edge);
 }
 // A separate linen loop reaches Ji's grasp pad; Zhou keeps the
 // primary return tail, so their hands are separated rather than overlapped.
 beam('DeskReturnLoop',[4.080,.004,1.535],[4.115,.004,1.580],.008,.001,cloth);
 box('DeskReturnLoopHandle',[4.115,.004,1.580],[.009,.002,.009],cloth);
 // The moving buckle, rescue mark, and its wood shaft are attached to the
 // real spindle position. Two wound turns disappear only as the roll unwinds.
 const buckle=new T.Group();buckle.name='SecondBeltHingedBuckle';group.add(buckle);
 box('BuckleSatinFace',[.004,0,0],[.013,.0012,.020],brass,buckle);
 box('BuckleDarkReverse',[.004,-.0008,0],[.012,.0006,.020],edge,buckle);
 for(let z of [-.009,.009])box('BuckleRail',[.004,.001,z],[.016,.002,.002],metal,buckle);
 const hinge=cylinder('BuckleHinge',[0,0,0],.0015,.024,metal,buckle);hinge.rotation.x=Math.PI/2;
 const mark=new T.Group();group.add(mark);mark.name='SecondRescueMark';
 box('RescueMarkCopper',[0,0,0],[.0038,.0005,.009],brass,mark);
 box('RescueMarkCross1',[0,.0004,0],[.0034,.0003,.0012],edge,mark);
 box('RescueMarkCross2',[0,.0004,0],[.0012,.0003,.007],edge,mark);
 const crank=new T.Group();crank.name='DeskReverseCrankPeg';group.add(crank);
 for(let z of [-.022,.022]){const pin=cylinder('DeskCrankPeg',[.0023,0,z],.0014,.003,brass,crank);pin.rotation.x=Math.PI/2;}
 const wraps=new T.Group();wraps.name='SecondTwoBeltWraps';group.add(wraps);
 const wrapMeshes=[];
 for(let n=0;n<2;n++){let g=new T.CylinderGeometry(.0038+n*.00055,.0038+n*.00055,.025,36,1,true,Math.PI/12,Math.PI*1.92);g.rotateX(Math.PI/2);let m=new T.Mesh(g,cloth);m.castShadow=true;wraps.add(m);wrapMeshes.push(m)}
 const pocket=box('SecondFlatCarrier',[0,0,0],[.014,.0007,.014],cloth);
 buckle.visible=mark.visible=wraps.visible=pocket.visible=crank.visible=false;
 function render(q){
  const director=!q.live?q.directorDesk:null,live=q.live?.second||director,show=!!live&&live.active&&live.stage!=='slotted';buckle.visible=mark.visible=wraps.visible=crank.visible=show&&live.attached; pocket.visible=show&&['hauling','onAxle'].includes(live.state);
  if(!show)return;
  const p=q.props.spool,z=q.live?q.live.yaw:director.yaw,support=F(p)+(q.live?q.live.support:director.support),spin=q.live?q.live.spin:director.spin;
  if(live.attached){
    // Target coordinates are provided by the state, so palm contact and
    // visible latch trajectory use the identical hinge frame.
    buckle.position.set(...live.buckle);buckle.rotation.set(0,z,0);buckle.rotateZ(live.flip*Math.PI);
    mark.position.set(p[0],support+.006,p[1]);mark.rotation.y=z;mark.visible=director?director.markVisible:live.turns>=2;
    crank.position.set(p[0],support+.003,p[1]);crank.rotation.set(0,z,0);crank.rotateZ(spin);
    wraps.position.set(p[0],support+.003,p[1]);wraps.rotation.set(0,z,0);wraps.rotateZ(spin);
    wrapMeshes[0].visible=live.turns<2;wrapMeshes[1].visible=live.turns<1;
    wrapMeshes[0].geometry.setDrawRange(0,Math.ceil(Math.max(0,Math.min(1,2-live.turns))*36)*6);
    wrapMeshes[1].geometry.setDrawRange(0,Math.ceil(Math.max(0,1-live.turns)*36)*6);
  }
  if(pocket.visible){const c=q.props.chips[1];pocket.position.set(c[0],live.chipY-.00035,c[1]);pocket.rotation.y=live.state==='onAxle'?z:0}
 }
 return {group,render};
 }
 root.EP01SecondView={create};
})(globalThis);
