(function(){
window.buildDarkBox=function(ctx={}){
const T=window.THREE||globalThis.THREE,group=new T.Group();group.name="EP07_DarkBox_ActualDesk";
const standard=(c,r=.75,m=.55,e={})=>new T.MeshStandardMaterial({color:c,roughness:r,metalness:m,...e});
const palette={
 steel:standard(0x576268,.75,.54), wall:standard(0x303b40,.91,.48), edge:standard(0x829095,.51,.72), dark:standard(0x232a2e,.66,.57), drilled:standard(0x101416,.9,.28), bronze:standard(0x796f5b,.55,.66),
 wood:standard(0x513d30,.63,.05), rubber:standard(0x151719,.9,.07), cloth:standard(0x323b3f,1,0,{side:T.DoubleSide}),
 glass:standard(0xaacbd3,.2,.05,{transparent:true,opacity:.125,depthWrite:false,side:T.DoubleSide}), tape:standard(0x251b15,.45,.14), plastic:standard(0x171c1f,.32,.18), screen:standard(0x0a1111,.32,.23), label:standard(0xaaa9a0,.84,.2),
 lamp:standard(0xdde5df,.65,.02,{emissive:0x9bbaa9,emissiveIntensity:.52}), neon:standard(0x592923,.36,.1,{emissive:0xff4028,emissiveIntensity:0})
};
// Surface families are physically distinct; no cloned base color used as a bump texture.
if(window.EP07PBR?.make){
 palette.steel=EP07PBR.make('iron',0x727d7c);palette.wall=EP07PBR.make('paint',0x3e4648);
 palette.edge=EP07PBR.make('steel',0x859091);palette.dark=EP07PBR.make('iron',0x323a3c);
 palette.bronze=EP07PBR.make('brass',0x8c8065);palette.wood=EP07PBR.make('wood',0x69533c);
 palette.rubber=EP07PBR.make('rubber',0x202422);palette.cloth=EP07PBR.make('fabric',0x343735);palette.cloth.side=T.DoubleSide;
}
// Industrial instrument metals retain a restrained directional highlight
// even in the interactive software fallback. Distinguish old brass, steel
// and the dark enclosure; retain original PBR maps in the full-quality path.
for(const k of ['steel','edge','dark','bronze'])palette[k].userData.ep07FastMarineMetal=k;
palette.plastic.metalness=0;palette.plastic.roughness=.62;palette.plastic.color.setHex(0x202421);palette.screen.metalness=0;palette.drilled.metalness=0;
// V41: shipboard instrumentation finish hierarchy. Painted wall is opaque matte
// enamel, not reflective iron or woven checkerboard; machined faces retain
// metal response. Separate housing, machined shoulder, nickel shaft and rubber.
palette.wall.metalness=.02;palette.wall.roughness=.92;palette.wall.color.setHex(0x454d4b);palette.wall.bumpScale=.008;if(palette.wall.normalScale)palette.wall.normalScale.set(.12,.12);palette.wall.map=null;palette.wall.roughnessMap=null;
palette.steel.color.setHex(0x777e79);palette.steel.metalness=.52;palette.steel.roughness=.54;if(palette.steel.normalScale)palette.steel.normalScale.set(.32,.32);
palette.dark.color.setHex(0x353c3a);palette.dark.metalness=.14;palette.dark.roughness=.79;if(palette.dark.normalScale)palette.dark.normalScale.set(.24,.24);
// A real oil-sealed timber handle has a warmer darker dielectrical
 // response than the housing; retain the existing wood texture, not plastic.
 palette.wood.color.setHex(0x775538);palette.wood.metalness=0;palette.wood.roughness=.78;
 palette.edge.color.setHex(0x89958f);palette.edge.metalness=.74;palette.edge.roughness=.38;if(palette.edge.normalScale)palette.edge.normalScale.set(.22,.22);
const instrumentNickel=standard(0x9da5a1,.31,.74);instrumentNickel.userData.ep07FastMarineMetal='edge';
const engravedAlloy=standard(0x7b867f,.56,.58);engravedAlloy.userData.ep07FastMarineMetal='edge';

palette.glass=new T.MeshPhysicalMaterial({color:0xd9e2df,roughness:.10,metalness:0,ior:1.5,clearcoat:.22,transparent:true,opacity:.14,depthWrite:false,side:T.DoubleSide});
palette.glass.name='Darkbox observation glazing';palette.glass.userData.ep07Glass=true;
let seed=773001;function rand(){seed=(1664525*seed+1013904223)>>>0;return seed/4294967296}
function surface(c,d,amount=.18,texels=384){
 if(typeof document==="undefined")return null;
 const cn=document.createElement("canvas");cn.width=cn.height=texels;const cx=cn.getContext("2d");if(!cx)return null;
 const im=cx.createImageData(texels,texels),p=im.data;
 for(let j=0;j<texels;j++)for(let i=0;i<texels;i++){let k=(j*texels+i)*4;let val=(rand()-.50)*amount*255+7*Math.sin(i*.048+j*.032)+4*Math.sin(i*.19-j*.082);
 for(let n=0;n<3;n++)p[k+n]=Math.max(0,Math.min(255,c[n]+val+(n===2?d:0)));p[k+3]=255}
 cx.putImageData(im,0,0);
 for(let i=0;i<1000;i++){let x=rand()*texels,y=rand()*texels,a=rand()*.38+.04;cx.strokeStyle=rand()<.52?"rgba(220,225,224,"+a*.30+")":"rgba(13,20,23,"+a*.45+")";cx.lineWidth=rand()<.87?.48:.85;cx.beginPath();cx.moveTo(x,y);cx.lineTo(x+(rand()-.5)*42,y+(rand()-.5)*5);cx.stroke();}
 const tx=new T.CanvasTexture(cn);tx.wrapS=tx.wrapT=T.RepeatWrapping;tx.colorSpace=T.SRGBColorSpace;tx.anisotropy=4;return tx
}
if(ctx.textures!==false&&!window.EP07PBR?.make){
 const gray=surface([167,172,171],3,.12),black=surface([139,148,149],2,.10),wood=surface([182,152,123],0,.14),cloth=surface([140,160,160],1,.12,256);
 if(gray){palette.steel.map=gray;palette.wall.map=black;palette.wood.map=wood;palette.cloth.map=cloth;}
}
const add=(p,o,x=0,y=0,z=0)=>{o.position.set(x,y,z);p.add(o);return o},g=(p,n,x=0,y=0,z=0)=>{let q=new T.Group();q.name=n;return add(p,q,x,y,z)};
const mesh=(p,geo,m,x=0,y=0,z=0)=>{const o=new T.Mesh(geo,m);o.castShadow=true;o.receiveShadow=true;return add(p,o,x,y,z)};
const b=(p,x,y,z,w,h,d,m=palette.steel)=>mesh(p,new T.BoxGeometry(w,h,d),m,x,y,z);
const c=(p,x,y,z,r,h,m=palette.steel,n=20)=>mesh(p,new T.CylinderGeometry(r,r,h,n),m,x,y,z);
const tor=(p,x,y,z,r,t,m=palette.edge,n=32)=>mesh(p,new T.TorusGeometry(r,t,8,n),m,x,y,z);
const ball=(p,x,y,z,r,m=palette.plastic)=>mesh(p,new T.SphereGeometry(r,20,12),m,x,y,z);
const rod=(p,a,bb,r,m=palette.edge)=>{let A=new T.Vector3(...a),B=new T.Vector3(...bb),D=B.clone().sub(A);const ob=mesh(p,new T.CylinderGeometry(r,r,D.length(),10),m,...A.clone().add(B).multiplyScalar(.5).toArray());ob.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),D.normalize());return ob};
const bevel=(p,x,y,z,w,h,d,m=palette.steel,r=.007)=>{
 r=Math.min(r,w*.12,h*.12,d*.12);
 const s=new T.Shape();let a=w/2-r,bv=h/2-r;
 s.moveTo(-a,-bv);s.lineTo(a,-bv);s.lineTo(a,bv);s.lineTo(-a,bv);s.closePath();
 let geo=new T.ExtrudeGeometry(s,{steps:1,depth:d-2*r,bevelEnabled:true,bevelSegments:2,bevelSize:r,bevelThickness:r,curveSegments:1});geo.translate(0,0,-d/2+r);return mesh(p,geo,m,x,y,z)
};
const anchor=(p,n,x,y,z)=>{let a=new T.Object3D();a.name=n;return add(p,a,x,y,z)};
const screw=(p,x,y,z,face="top",r=.010)=>{let s=g(p,"screw",x,y,z);if(face==="front")s.rotation.x=Math.PI/2;else if(face==="side")s.rotation.z=Math.PI/2;c(s,0,0,0,r,.004,palette.edge,8);b(s,0,.0023,0,r*1.5,.001,.0017,palette.drilled);return s};
const screws=(p,x0,x1,z0,z1,y,r=.010)=>{for(const x of [x0,x1])for(const z of [z0,z1])screw(p,x,y,z,"top",r)};
const anchors={},parts={};
const desk=g(group,"continuous_steel_counter",0,.82,0);
const ds=new T.Shape();ds.moveTo(-1.17,-.36);ds.lineTo(1.17,-.36);ds.lineTo(1.17,.36);ds.lineTo(-1.17,.36);ds.closePath();const dh=new T.Path();dh.moveTo(.181,-.105);dh.lineTo(.181,-.075);dh.lineTo(.299,-.075);dh.lineTo(.299,-.105);dh.closePath();ds.holes.push(dh);const topFinish=window.EP07LocalMetalFinish?.(T,{width:2.34,depth:.72,seed:9241,pads:[{x:-.73,y:.16,rx:.31,ry:.11,amount:.26},{x:-.73,y:-.145,rx:.15,ry:.10,amount:.33},{x:0,y:-.105,rx:.10,ry:.14,amount:.30},{x:.24,y:-.09,rx:.105,ry:.12,amount:.28},{x:.818,y:-.016,rx:.35,ry:.20,amount:.21}]})||palette.steel;
topFinish.userData.ep07FastMarineMetal='counter';
 // Local counter uses the true independent metal maps; restrain its direct
 // specular response so the recess, key and skin contact retain separation.
 topFinish.color.setHex(0xc4c8bf);topFinish.metalness=.67;topFinish.envMapIntensity=.64;if(topFinish.normalScale)topFinish.normalScale.set(.27,.27);
const dtop=mesh(desk,new T.ExtrudeGeometry(ds,{depth:.067,bevelEnabled:true,bevelSize:.004,bevelThickness:.004,bevelSegments:2,steps:1,curveSegments:1}),[topFinish,palette.dark],0,-.071,0);dtop.rotation.x=-Math.PI/2;
b(desk,0,-.018,.362,2.34,.02,.01,palette.edge);
for(const z of [-.315,.315])b(desk,0,-.093,z,2.30,.065,.026,palette.dark);
for(const x of [-1.11,1.11])b(desk,x,-.093,0,.026,.065,.63,palette.dark);
for(const x of [-1.06,1.06])for(const z of [-.26,.26]){rod(desk,[x,-.22,z],[x*.88,-.106,z],.012,palette.edge);}

for(const x of [-1.115,1.115])for(const z of [-.28,.28]){
  bevel(desk,x,-.427,z,.075,.79,.075,palette.dark,.004).name='contact.counter_leg';
  b(desk,x,-.818,z,.135,.012,.135,palette.steel);
}
for(const x of [-1.115,1.115])b(desk,x,-.54,0,.060,.065,.55,palette.dark);
for(const x of [-.73,.72])b(desk,x,-.11,-.28,.58,.038,.06,palette.dark);
screws(desk,-1.155,1.155,-.31,.31,.005,.008);
for(let i=0;i<8;i++){const z=-.26+i*.075; b(desk,-1.16,-.008,z,.035,.001,.012,palette.edge);}
anchors.floor=anchor(group,"floor",0,0,0);
anchors.desk=anchor(desk,"desk_center",0,0,0);
function cable(p,pts,r=.006,mat=palette.rubber){let cv=new T.CatmullRomCurve3(pts.map(q=>new T.Vector3(...q)));return mesh(p,new T.TubeGeometry(cv,28,r,8,false),mat);}
bevel(desk,-.78,-.16,-.22,.39,.135,.22,palette.dark,.005);screw(desk,-.91,-.09,-.22,'top',.007);
for(let k=0;k<2;k++)cable(desk,[[-.70+k*.11,-.02,-.17],[-.70+k*.11,-.12,-.17],[-.76+k*.12,-.235,-.24],[-1.02,-.25,-.27],[-1.02,-.47,-.27]],.006,palette.rubber);

const controls=g(desk,"dual_manual_handles",-.73,0,0);
const handles=[];
for(let i=0;i<2;i++){
 const z=i===0?-.16:.145,h=i===0?.092:.022;
 const base=g(controls,"independent_handle_"+i,0,h,z);
 if(i===0){bevel(base,.10,-.05,0,.63,.1,.24,palette.dark,.008);for(const x of [-.15,.35])screw(base,x,.004,-.105,"top",.011);}
 bevel(base,0,.010,0,.235,.022,.18,palette.steel,.004);
 screws(base,-.09,.09,-.064,.064,.026,.010);
 c(base,-.03,.065,0,.052,.085,palette.dark,24);
 c(base,-.03,.109,0,.057,.012,palette.edge,24);
 const pivot=g(base,"handle_pivot_"+i,-.03,.099,0);
 rod(pivot,[.005,0,0],[.22,0,0],.014,palette.edge);
 c(pivot,.065,0,0,.022,.034,palette.steel,16).rotation.z=-Math.PI/2;
 const profile=[[0,0],[.015,.012],[.024,.02],[.027,.035],[.018,.052],[.018,.132],[.025,.153],[.025,.162],[.012,.171],[0,.172]].map(([r,y])=>new T.Vector2(r,y));
 const knob=mesh(pivot,new T.LatheGeometry(profile,24),palette.wood,.19,0,0);knob.rotation.z=-Math.PI/2;knob.name='physical_grip_knob_'+i;
 tor(pivot,.197,0,0,.022,.004,palette.bronze).rotation.y=Math.PI/2;
 anchor(pivot,"grip_"+i,.27,0,0);handles.push(pivot);
}
const selector=g(desk,"standalone_selector",.0,0,.105);
bevel(selector,0,.017,0,.105,.035,.275,engravedAlloy,.006);
for(const x of [-.038,.038])for(const z of [-.106,.106])screw(selector,x,.039,z,"top",.007);
b(selector,0,.038,0,.035,.007,.191,palette.drilled);
const sel=g(selector,"selector_lever",0,.05,.015);rod(sel,[0,0,0],[0,.242,0],.0117,instrumentNickel);
ball(sel,0,.247,0,.029,palette.plastic);c(sel,0,.019,0,.025,.04,palette.dark,16);
anchors.selector=anchor(sel,"selector_knob",0,.247,0);
// Engraved travel/throw indices, corresponding to the actual sign of sel.rotation.x.
// Labels sit flat on the counter outside the full knob/hand envelope.
function controlLegend(p,text,x,z,w=.050,h=.036,y=.0016){if(typeof document==='undefined')return;const cv=document.createElement('canvas');cv.width=256;cv.height=128;const cx=cv.getContext('2d');cx.fillStyle='#626962';cx.fillRect(0,0,256,128);cx.strokeStyle='#a5a69b';cx.lineWidth=4;cx.strokeRect(3,3,250,122);cx.fillStyle='#e7dfc6';cx.font='bold 56px sans-serif';cx.textAlign='center';cx.textBaseline='middle';cx.fillText(text,128,64);const tx=new T.CanvasTexture(cv);tx.colorSpace=T.SRGBColorSpace;const mat=new T.MeshStandardMaterial({color:0xffffff,map:tx,roughness:.78,metalness:.04});const label=mesh(p,new T.PlaneGeometry(w,h),mat,x,y,z);label.name='actual selector detent engraved '+text;label.rotation.x=-Math.PI/2;label.castShadow=false;return label;}
controlLegend(desk,'上窗',-.093,.011,.065,.043);controlLegend(desk,'下窗',-.093,.199,.065,.043);
const slot=g(desk,"central_key_slot",.24,0,.09);
for(const sx of [-1,1]){bevel(slot,sx*.082,.032,0,.051,.060,.235,palette.dark,.004);bevel(slot,0,.032,sx*.072,.111,.060,.091,palette.dark,.004)}
const pshape=new T.Shape();pshape.moveTo(-.097,-.105);pshape.lineTo(.097,-.105);pshape.lineTo(.097,.105);pshape.lineTo(-.097,.105);pshape.closePath();
const hole=new T.Path();hole.moveTo(-.056,-.012);hole.lineTo(-.056,.012);hole.lineTo(.056,.012);hole.lineTo(.056,-.012);hole.closePath();pshape.holes.push(hole);
// Actual slot plate receives its own satin finish, independent from the
 // adjacent selector and counter. Aperture/keys/interlock geometry unchanged.
 const slotPlateFinish=window.EP07LocalMetalFinish?.(T,{width:.194,depth:.210,seed:6643,pads:[{x:0,y:0,rx:.066,ry:.025,amount:.48}]})||standard(0x4c5853,.73,.35,{envMapIntensity:.55});
 slotPlateFinish.name='dark satin machined keyway face';slotPlateFinish.color.setHex(slotPlateFinish.map?0x89958b:0x4c5853);slotPlateFinish.metalness=.42;slotPlateFinish.envMapIntensity=.53;if(slotPlateFinish.normalScale)slotPlateFinish.normalScale.set(.29,.29);slotPlateFinish.userData.ep07FastMarineMetal='slot';
 const slotFace=mesh(slot,new T.ExtrudeGeometry(pshape,{depth:.006,steps:1,bevelEnabled:true,bevelThickness:.002,bevelSize:.002,bevelSegments:1,curveSegments:1}),slotPlateFinish,0,.064,0);slotFace.name='actual machined recessed key-slot face';slotFace.rotation.x=-Math.PI/2;
// physical aperture through the plate and into desktop, black slot walls rather than a fake surface
screws(slot,-.080,.080,-.083,.083,.074,.0075);
anchors.keySlot=anchor(slot,"key_slot",0,.08,0);anchors.keyUnder=anchor(slot,"key_under_plate",0,-.16,0);
// The slot guard and the timed pawl have separate drives. A sailing ship remains closed.
const lid61=g(slot,'v61 boarding interlock steel lid',0,.082,0);
bevel(lid61,0,0,0,.131,.008,.045,palette.steel,.001);
b(lid61,0,.006,.012,.08,.005,.006,palette.bronze);
const bolt61=g(slot,'v61 ninety second pawl',.074,.09,0);
b(bolt61,0,0,0,.052,.009,.018,palette.bronze);
for(let x of [-.074,.074])b(slot,x,.082,-.032,.01,.009,.114,palette.edge);
const lampMat=new T.MeshStandardMaterial({color:0x451d17,emissive:0xff3311,emissiveIntensity:0});
const lamp61=ball(slot,-.076,.083,.063,.014,lampMat);lamp61.name='v61 pawl warning lens';
parts.interlock61={lid:lid61,bolt:bolt61,lamp:lamp61};
const rec=g(desk,"dual_reel_recorder",.818,0,.016);
const castCase=window.EP07PBR?.make?EP07PBR.make('paint',0x353d3e):standard(0x353d3e,.84,.03);castCase.roughness=.82;castCase.metalness=.04;if(castCase.normalScale)castCase.normalScale.set(.2,.2);
const faceAlloy=window.EP07PBR?.make?EP07PBR.make('steel',0x626c67):standard(0x626c67,.72,.46);faceAlloy.roughness=.72;faceAlloy.metalness=.46;faceAlloy.userData.ep07FastMarineMetal='counter';
const headAlloy=standard(0x8b928d,.42,.71),contactAlloy=standard(0x7b7468,.53,.62);
bevel(rec,0,.112,0,.666,.224,.40,castCase,.014);
bevel(rec,0,.217,0,.647,.018,.386,faceAlloy,.008);
bevel(rec,0,.113,.207,.643,.204,.016,faceAlloy,.005);
for(const x of [-.302,.302])for(const y of [.038,.187])screw(rec,x,y,.217,"front",.009);
for(let i=0;i<8;i++) b(rec,-.214,.045+i*.010,.219,.133,.004,.004,palette.drilled);
const monitor=g(rec,"waveform_monitor",.024,.131,.224);
bevel(monitor,0,0,0,.268,.094,.012,palette.drilled,.003);
b(monitor,0,0,.008,.247,.073,.010,palette.screen);
for(let i=-2;i<=2;i++)b(monitor,0,i*.012,.014,.233,.0007,.001,palette.dark);
for(let i=-5;i<=5;i++)b(monitor,i*.023,0,.014,.0005,.063,.001,palette.dark);
let N=144,arr=new Float32Array(N*3),geo=new T.BufferGeometry();geo.setAttribute("position",new T.BufferAttribute(arr,3).setUsage(T.DynamicDrawUsage));const wave=new T.Line(geo,new T.LineBasicMaterial({color:0xe34b33,transparent:true,opacity:.79}));wave.frustumCulled=false;monitor.add(wave);
// Actual REC control is the existing interaction point (0,.19,.235).
const recordSwitch=bevel(rec,0,.19,.227,.036,.018,.020,palette.rubber,.003);recordSwitch.name='REC physical push key';
b(rec,0,.19,.238,.016,.006,.002,contactAlloy);
const memory=[],memoryMat=[];
for(let i=0;i<6;i++){let x=-.266+(i%3)*.047,y=.181-Math.floor(i/3)*.026;
 let carrier=bevel(rec,x,y,.224,.040,.019,.010,palette.drilled,.002);carrier.name='memory.station_'+(i+1);
 let lamp=standard(0x53564c,.62,.08,{name:'Darkbox.stationMemory.'+(i+1),emissive:0x8c9478,emissiveIntensity:0});
 let status=b(rec,x+.010,y,.232,.012,.010,.004,lamp);status.name='memory.station_status_'+(i+1);memory.push(status);memoryMat.push(lamp);
 if(typeof document!=='undefined'){const cn=document.createElement('canvas');cn.width=64;cn.height=48;let cx=cn.getContext('2d');cx.clearRect(0,0,64,48);cx.font='bold 36px sans-serif';cx.textBaseline='middle';cx.textAlign='center';cx.fillStyle='#c3c0ae';cx.fillText(String(i+1),32,24);let tx=new T.CanvasTexture(cn);tx.colorSpace=T.SRGBColorSpace;let label=new T.MeshStandardMaterial({name:'StationLabelLocal',map:tx,color:0xffffff,transparent:true,roughness:.9,metalness:0,depthWrite:false});let p=mesh(rec,new T.PlaneGeometry(.014,.012),label,x-.009,y,.235);p.castShadow=false;}
}
const alarm=ball(rec,.252,.167,.228,.013,palette.neon);alarm.scale.z=.65;
const knobs=[[-.069,.045,.016],[-.011,.045,.014],[.045,.045,.010],[.119,.045,.021],[.238,.088,.018]];
for(const [x,y,r] of knobs){let o=c(rec,x,y,.232,r,.016,palette.plastic,20);o.rotation.x=Math.PI/2;let w=c(rec,x,y,.247,r*.76,.003,palette.edge,20);w.rotation.x=Math.PI/2;b(rec,x,y+r*.40,.25,.002,r*.60,.001,palette.label);}
for(let i=0;i<3;i++)b(rec,.208+i*.034,.046,.228,.018,.012,.014,palette.rubber);
const reels=[];
for(let i=0;i<2;i++){
 let x=i===0?-.177:.177,z=-.035,base=g(rec,"reel_"+i,x,.235,z);
 c(base,0,.008,0,.104,.012,palette.dark,40);c(base,0,.024,0,.076,.028,palette.tape,48);
 const rot=g(base,"reel_hub_"+i,0,.041,0);let ring=tor(rot,0,0,0,.091,.013,palette.edge,40);ring.rotation.x=Math.PI/2;
 let hub=c(rot,0,0,0,.033,.025,palette.edge,24);
 for(let j=0;j<4;j++){const a=j*Math.PI/2+.21*i;let spoke=b(rot,Math.sin(a)*.060,0,Math.cos(a)*.060,.028,.013,.077,palette.steel);spoke.rotation.y=a}
 c(rot,0,.019,0,.021,.014,palette.bronze,18);reels.push(rot);
}
// Continuous 12 mm magnetic ribbon, tangent on both actual wound reels, around
// idler guides and head. The tape's wide face is vertical, not a skinny round rod.
{const pts=[[-.177,.268,.041],[-.149,.268,.038],[-.131,.268,.057],[-.131,.268,.084],[-.124,.268,.102],[-.105,.268,.111],[-.080,.268,.093],[-.066,.268,.071],[-.056,.268,.076],[-.041,.268,.079],[0,.268,.079],[.041,.268,.079],[.056,.268,.076],[.066,.268,.071],[.080,.268,.093],[.105,.268,.111],[.124,.268,.102],[.131,.268,.084],[.131,.268,.057],[.149,.268,.038],[.177,.268,.041]];
 let curve=new T.CatmullRomCurve3(pts.map(p=>new T.Vector3(...p))),pos=[],uv=[],ind=[],N=112;
 for(let j=0;j<=N;j++){let q=curve.getPoint(j/N);pos.push(q.x,q.y-.006,q.z,q.x,q.y+.006,q.z);uv.push(j/N,0,j/N,1);if(j<N){let k=j*2;ind.push(k,k+1,k+2,k+1,k+3,k+2);}}
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(ind);geo.computeVertexNormals();const mt=palette.tape.clone();mt.side=T.DoubleSide;
 mesh(rec,geo,mt).name='actual magnetic tape ribbon';
 bevel(rec,0,.247,.063,.065,.034,.036,headAlloy,.004).name='magnetic playback head';
 bevel(rec,0,.264,.073,.040,.016,.009,contactAlloy,.002).name='head contact face';
}
cable(rec,[[-.26,.14,-.19],[-.27,.07,-.235],[-.23,-.04,-.23],[-.21,-.115,-.24]],.006,palette.rubber);
for(let side of [-1,1]){for(let i=0;i<4;i++)b(rec,side*.333,.075+i*.025,-.07,.004,.006,.105,palette.drilled);}
if(typeof document!=='undefined'){
 const cv=document.createElement('canvas');cv.width=384;cv.height=96;const cx=cv.getContext('2d');cx.fillStyle='#424b49';cx.fillRect(0,0,384,96);cx.fillStyle='#bdc1b8';cx.font='bold 20px sans-serif';cx.fillText('TAPE  ·  LEVEL  ·  REC',15,32);cx.font='13px sans-serif';cx.fillText('0      2      4      6      8',15,68);let tx=new T.CanvasTexture(cv);tx.colorSpace=T.SRGBColorSpace;
 let label=new T.MeshStandardMaterial({map:tx,color:0xffffff,roughness:.84,metalness:0});b(rec,.024,.208,.225,.249,.013,.002,label);
}

for(const x of [-.105,.105])c(rec,x,.247,.084,.026,.037,palette.steel,24);
for(const x of [-.056,.056])c(rec,x,.248,.06,.014,.036,palette.dark,16);
anchors.recorder=anchor(rec,"recorder_input",0,.19,.235);anchors.waveform=anchor(monitor,"waveform_view",0,.014,.017);parts.recorder=rec;
const wall=g(group,"actual_open_observation_slits",0,0,-.410);
const frame=g(wall,"rear_wall",0,0,0);
if(ctx.darkboxBackWall!==false){
 // V40: two separate true apertures, not three windows or a transparent wall.
 // Upper observation port is genuinely high enough for the standing actor to
 // see above the external service enclosure. Keep the lower narrow slit.
 const panels=[[-1.26,1.26,0,.808],[-1.26,-1.15,.808,.922],[1.15,1.26,.808,.922],[-1.26,1.26,.922,1.24],[-1.26,-.62,1.24,1.60],[.16,1.26,1.24,1.60],[-1.26,1.26,1.60,2.29]];
 for(const [x0,x1,y0,y1] of panels){let o=b(frame,(x0+x1)/2,(y0+y1)/2,0,x1-x0,y1-y0,.105,palette.wall);o.name='actual finite observation wall steel';}
 for(const x of [-1.21,1.21]){b(frame,x,1.11,.045,.085,2.22,.044,palette.dark);for(let i=0;i<9;i++)screw(frame,x,.13+i*.244,.073,"front",.0075);}
 // Actual folded panel joints and sealing straps; never decorative random black squares.
 for(const x of [-.72,.74]){b(frame,x,.404,.055,.005,.808,.005,palette.dark);b(frame,x,1.711,.055,.005,1.158,.005,palette.dark);}
 for(const y of [.21,.69,1.23,1.76,2.25])for(const x of [-.92,-.45,0,.45,.92])screw(frame,x,y,.059,"front",.006);
 for(const x of [-1.235,1.235])b(frame,x,1.12,.035,.055,2.25,.38,palette.wall);
}
// Original sender's left-window-bottom maintenance release, 12-26 text finale.
// Separate physical control, never a new scoring or timing condition.
const ladderLatch=g(wall,"mirror_maintenance_latch", -.20,1.240,.112);
bevel(ladderLatch,0,0,0,.103,.132,.044,palette.dark,.004);
for(let x of [-.036,.036])for(let y of [-.046,.046])screw(ladderLatch,x,y,.025,'front',.007);
// Wall-mounted actuator, rigid braced reach extension above counter. Real
// pivot and hand anchor are both moved; no hidden grip surrogate.
for(let side of [-1,1]){
 rod(ladderLatch,[side*.037,.032,.020],[side*.075,-.068,.400],.012,palette.edge);
 rod(ladderLatch,[side*.037,-.046,.022],[side*.075,-.068,.390],.009,palette.dark);
}
bevel(ladderLatch,0,-.068,.327,.108,.067,.054,palette.dark,.004);
const latchPivot=g(ladderLatch,"mirror_maintenance_latch_pivot",0,-.068,.410);

let latchAxle=c(latchPivot,0,0,0,.022,.158,palette.edge,16);latchAxle.rotation.z=Math.PI*.5;
rod(latchPivot,[-.021,0,0],[-.021,-.065,.024],.0065,palette.bronze);
rod(latchPivot,[.021,0,0],[.021,-.065,.024],.0065,palette.bronze);
tor(latchPivot,0,-.067,.024,.022,.006,palette.bronze,24);
const latchGrip=anchor(latchPivot,"mirror_maintenance_release_grip",0,-.081,.031);
 // A22.07 reach ergonomics: the latch is now just left of the true key
 // aperture rather than 1.44m away. Both marks are fixed presentation
 // positions, not rule triggers. The hand still follows the moving latch.
 const releaseStance=anchor(group,"stage4_release_actual_foot",.02,0,.67);
 const releaseKeyHold=anchor(group,"stage4_right_protected_key",.245,1.14,.345);

// A real pinned pushrod links moving handle crank to the wall guide.
// Side crank avoids running the pushrod through the gripping palm.
rod(latchPivot,[-.086,0,0],[-.086,-.045,.023],.009,palette.bronze);
const latchLink=rod(ladderLatch,[-.086,-.038,.028],[-.086,-.128,.412],.008,palette.bronze);
latchLink.name="stage4_outboard_release_pushrod";
const latchLinkBase=new T.Vector3(-.086,-.038,.028),latchLinkCrank=new T.Vector3(-.086,-.045,.023),latchLinkLength=latchLink.geometry.parameters.height;
function setLadderRelease(progress){
 latchPivot.rotation.x=-Math.max(0,Math.min(1,Number(progress)||0))*.62;latchPivot.updateMatrix();
 const tip=latchLinkCrank.clone().applyMatrix4(latchPivot.matrix),delta=tip.clone().sub(latchLinkBase);
 latchLink.position.copy(latchLinkBase).addScaledVector(delta,.5);
 latchLink.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),delta.clone().normalize());latchLink.scale.y=delta.length()/latchLinkLength;
}


// Both glazed slits share the rule state, but are visually and geometrically independent.
const curtains=[],observationPanes=[],windowYs=[.865,1.42];
const shutterDepth=.052;
for(let i=0;i<2;i++){
 const y=windowYs[i],w=i===0?2.30:.78,h=i===0?.114:.36;const q=g(wall,"observation_window_"+i,i===0?0:-.23,y,.052);
 for(const z of [-.042,.043]){
   bevel(q,0,h*.5,z,w+.024,.023,.027,palette.edge,.0025);
   bevel(q,0,-h*.5,z,w+.024,.023,.027,palette.dark,.0025);
 }
 for(const x of [-w/2,w/2]){bevel(q,x,0,0,.034,h+.022,.105,palette.edge,.0028);}
 // Rubber seal is recessed behind the steel lip; pane is thin solid glazing, not an invisible hole.
 for(const sy of [-1,1])b(q,0,sy*(i===0?h/2+.002:h/2-.011),-.017,w-.032,.009,.016,palette.rubber);
 for(const sx of [-1,1])b(q,sx*(w/2-.011),0,-.017,.009,h-.023,.016,palette.rubber);
 if(ctx.darkboxGlass!==false){const pane=b(q,0,0,-.019,w-.034,h-.024,.009,palette.glass);if(i===1){pane.material=palette.glass.clone();pane.material.name='V40 clean laminated observation pane';pane.material.opacity=.037;pane.material.roughness=.055;pane.material.color.set(0xe1e8e5);}pane.castShadow=false;pane.name='actual_private_glazed_slit_'+i;pane.userData.actualPrivateObservationPane=true;observationPanes.push(pane);}
 for(const x of [-1.13,-.37,.37,1.13]){screw(q,x,h/2+.006,.058,'front',.004);screw(q,x,-h/2-.006,.058,'front',.004);}
 // Recessed top roller with practical side bearings, separate textile with weighted lower hem.
 rod(q,[-w/2-.012,h/2+.020,.058],[w/2+.012,h/2+.020,.058],.014,palette.dark);
 for(const x of [-w/2-.016,w/2+.016]){let o=c(q,x,h/2+.020,.058,.023,.02,palette.edge,20);o.rotation.z=Math.PI/2;}
 const curtain=g(q,"roll_down_curtain",0,h/2+.013,.070);
 const clothH=h+.030;
 b(curtain,0,-clothH/2,0,w-.018,clothH,.009,palette.cloth);
 b(curtain,0,-clothH,.002,w-.018,.010,.018,palette.dark);
 rod(q,[w/2-.022,h/2+.031,.083],[w/2-.022,-h/2-.035,.083],.0017,palette.wood);
 c(q,w/2-.022,-h/2-.034,.083,.004,.011,palette.bronze);
 anchors[i?'upperWindow':'lowerWindow']=anchor(q,i?"upperWindow":"lowerWindow",0,0,.09);
 curtains.push(curtain);
}
// Keep existing single legacy aim anchor at the centre of the assembly.
anchors.observationWindow=anchor(wall,"observationWindow",0,.970,.142);
// V6.1 A22.03: actual independent 2.40 x 2.20m clear viewing cell. Side panels
// extend behind operator shoulders, not glass between two private rooms.
const room=g(group,'A22.03_actual_private_window_cell'),opaque=palette.wall;
const sideWalls=[];for(let x of [-1.235,1.235]){let o=b(room,x,1.16,.7425,.07,2.32,2.20,opaque);o.name='window_cell_opaque_shoulder_partition';sideWalls.push(o);}
const roof=b(room,0,2.355,.7425,2.54,.07,2.20,opaque);roof.name='window_cell_opaque_ceiling';
const rear=g(room,'actual_window_cell_entry');const entryZ=1.8775,openingX=.40,doorW=.96;
for(let [a,bb] of [[-1.2,openingX-doorW/2],[openingX+doorW/2,1.2]]){let o=b(rear,(a+bb)/2,1.16,entryZ,bb-a,2.32,.07,opaque);o.name='window_cell_entry_return_baffle';}
b(rear,openingX,2.22,entryZ,doorW,.20,.07,opaque).name='window_cell_entry_header';
const entryLeaf=g(rear,'window_cell_actual_opaque_sliding_leaf',openingX,0,entryZ+.05);
b(entryLeaf,0,1.06,0,.972,2.12,.055,palette.dark).name='window_cell_door_panel';rod(entryLeaf,[.31,.93,.06],[.31,1.15,.06],.016,palette.edge);const entryLeaves=[{o:entryLeaf,sign:-1}];
b(rear,openingX-.47,2.15,entryZ+.05,2.00,.055,.078,palette.edge).name='window_cell_slider_header';
function setCellEntry(open){const q=Math.max(0,Math.min(1,+open||0));entryLeaf.position.x=openingX-q*.99;room.updateWorldMatrix(true,true);return q;}
setCellEntry(1);anchors.cellEntry=anchor(room,'window_cell_entry_center',openingX,0,1.8425);anchors.cellOperator=anchor(room,'window_cell_operator_foot',0,0,.72);
function setObservationSeal({communicationOpen,observationOpen,observationProgress,communicationProgress}={}){if(Number.isFinite(observationProgress))curtains[0].scale.y=.035+1.04*(1-Math.max(0,Math.min(1,observationProgress)));else if(typeof observationOpen==='boolean')curtains[0].scale.y=observationOpen?.035:1.075;if(Number.isFinite(communicationProgress))curtains[1].scale.y=.035+1.04*(1-Math.max(0,Math.min(1,communicationProgress)));else if(typeof communicationOpen==='boolean')curtains[1].scale.y=communicationOpen?.035:1.075;group.updateMatrixWorld(true,true);}
parts.cell={room,sideWalls,roof,rear,entryLeaf,entryLeaves,setCellEntry,setObservationSeal,clear:[2.4,2.2],slitLower:.82,slitUpper:.91};

const lightRig=g(group,"pendant_lamp",0,2.09,-.11);
c(lightRig,0,.11,0,.014,.20,palette.dark,12);
const shadeProfile=[[.035,.185],[.037,.14],[.068,.102],[.105,.061],[.19,.02],[.196,.0],[.186,-.004]].map(([r,y])=>new T.Vector2(r,y));
const shade=mesh(lightRig,new T.LatheGeometry(shadeProfile,48),palette.dark,0,0,0);
const inner=c(lightRig,0,-.006,0,.184,.005,palette.lamp,48);inner.castShadow=false;
const rim=tor(lightRig,0,-.004,0,.19,.006,palette.edge,48);rim.rotation.x=Math.PI/2;
if(ctx.darkboxLight!==false){const L=new T.PointLight(0xece1c8,2.15,2.8,2);add(lightRig,L,0,-.07,.012);L.castShadow=false;parts.lamp=L;}
anchors.lamp=anchor(lightRig,"lamp",0,-.08,0);
anchors.camera=anchor(group,"front_view",0,1.42,2.50);
anchors.aim=anchor(group,"camera_target",0,1.12,0);
parts.wall=wall;parts.observationPanes=observationPanes;parts.handles=handles;parts.selector=sel;parts.curtains=curtains;parts.reels=reels;parts.wave=wave;parts.memory=memory;parts.recordKey=recordSwitch;parts.ladderRelease=latchGrip;parts.ladderReleasePivot=latchPivot;parts.releaseStance=releaseStance;parts.releaseKeyHold=releaseKeyHold;parts.setLadderRelease=setLadderRelease;
const clamp=(v)=>Math.max(0,Math.min(1,Number(v)||0));
function update(state={},t=0){
 const phase=String(state.phase??"").toLowerCase();
 const sailing61=state.docked===false||phase==='sailing',locked61=!!state.locked;
 const shut61=sailing61||locked61||phase==='sealed'||phase==='complete'||phase==='failed';
 lid61.position.z=shut61?0:-.071;bolt61.position.x=locked61?.074:.110;
 lampMat.emissiveIntensity=locked61?2.1:0;
 lid61.userData.closed=shut61;bolt61.userData.engaged=locked61;
 const motion=state.handleProgress??state.keyProgress??(/process|submit/.test(phase)?.7:0);
 const shared=clamp(motion);let cClose=state.curtainProgress;
 const chosen=Object.prototype.hasOwnProperty.call(state,"selectedRoute")?state.selectedRoute:state.selected??null;if(cClose==null)cClose=(shut61||state.locked||chosen||/select|processing|submit|lock|reject|fail|accepted|sealed|close/.test(phase))?1:0;
 for(let i=0;i<2;i++){const m=clamp(Array.isArray(motion)?motion[i]:shared);handles[i].rotation.y=-m*.72;}
 const s=Object.prototype.hasOwnProperty.call(state,"selectedRoute")?(state.selectedRoute??""):(state.selected??state.route??"");sel.rotation.x=(s==="up"||s==="upper"?-.29:s==="down"||s==="lower"?.29:0);
 const close=.035+1.04*clamp(cClose);for(const q of curtains)q.scale.y=close;if(state.observationOpen!==undefined||state.communicationOpen!==undefined)setObservationSeal({observationOpen:state.observationOpen,communicationOpen:state.communicationOpen});if(state.cellEntryOpen!==undefined)setCellEntry(state.cellEntryOpen);const host=window.EP07V61CanonicalHost;if(state.variant==='v3'&&host){const policy=host.roomPolicy(group.scale.y<0?'lower':'upper');setObservationSeal(policy);}
 const w=state.windowSide==='mirror'?'mirror':'original';
 const now=Number(state.elapsed??0),v0=Number(state.visit??(now>=1080?2:1)),textFinal=state.variant!=='v3'&&Number(state.station)===4&&v0===2;
 ladderLatch.visible=w==='original'&&state.variant!=='v3';
 const latchP=textFinal?clamp((now-1620)/4):0;setLadderRelease(latchP);ladderLatch.userData.released=latchP>=.999;

 const recOn=state.recording===true||state.recordActive===true;
 const records=Array.isArray(state.recordings)?state.recordings:[];
 const recSlot=records.find(x=>x.station===+(state.recordStation??state.station??1));
 const recData=recSlot?.[w]??null;
 const samples=state.waveform??recData?.waveform??null;
 const hasSamples=Array.isArray(samples)&&samples.length>0&&samples.every(Number.isFinite);
 // Storage rows never indicate identity or correctness: 01–06 record presence only.
 for(let i=0;i<6;i++){const has=Boolean(records.find(x=>x.station===i+1)?.[w]);
   memoryMat[i].emissiveIntensity=has?.68:0;memoryMat[i].color.set(has?0x9c9e89:0x53564c);
   memory[i].userData={station:i+1,stored:has,side:w};
 }
 palette.neon.emissiveIntensity=recOn?1.35:0;
 const tm=Number(t)||0,display=hasSamples;
 for(let i=0;i<2;i++)reels[i].rotation.y=recOn?tm*(i?-.9:.9):0;
 recordSwitch.position.z=recOn?.221:.227;
 for(let i=0;i<N;i++){
  const x=i/(N-1);let f=hasSamples?x*(samples.length-1):0,j=Math.floor(f),frac=f-j;
  let v=hasSamples?(samples[j]*(1-frac)+samples[Math.min(j+1,samples.length-1)]*frac):0;
  arr[i*3]=(x-.5)*.23;arr[i*3+1]=Math.max(-1,Math.min(1,v))*.031;arr[i*3+2]=.018;
 }
 group.userData.recordingDisplay={side:w,station:+(state.recordStation??state.station??1),hasSamples,recording:recOn,storedStations:memory.filter(m=>m.userData.stored).map(m=>m.userData.station)};
 geo.attributes.position.needsUpdate=true;
 wave.visible=display;group.updateMatrixWorld(true);
}
// Preserve all dynamic pivots and named interaction anchors; coalesce only sibling static meshes.
// Tiny screw groups have no rule identity, so flatten them before batching. The scene's existing
// root batcher can still run; this removes the counter's otherwise-unbatched per-fastener draws.
function batchDetails(parent){
 for(const child of parent.children.slice()){
  if(child.isGroup&&child.name==='screw'){child.updateMatrix();for(let o of child.children.slice()){o.updateMatrix();let mt=new T.Matrix4().multiplyMatrices(child.matrix,o.matrix);child.remove(o);parent.add(o);mt.decompose(o.position,o.quaternion,o.scale);}parent.remove(child);}
  else if(child.isGroup)batchDetails(child);
 }
 const bins=new Map();
 for(const o of parent.children){if(!o.isMesh||o.name||o.isInstancedMesh||Array.isArray(o.material)||!o.geometry.attributes.position||!o.geometry.attributes.normal||o===alarm)continue;let k=o.material.uuid+'|'+o.castShadow+'|'+o.receiveShadow;if(!bins.has(k))bins.set(k,[]);bins.get(k).push(o);}
 for(const arr of bins.values()){
  if(arr.length<2)continue;let pp=[],nn=[],uu=[],ind=[],count=0;
  for(const o of arr){o.updateMatrix();let a=o.geometry.attributes,nm=new T.Matrix3().getNormalMatrix(o.matrix);
   for(let i=0;i<a.position.count;i++){let p=new T.Vector3().fromBufferAttribute(a.position,i).applyMatrix4(o.matrix),n=new T.Vector3().fromBufferAttribute(a.normal,i).applyMatrix3(nm).normalize();pp.push(p.x,p.y,p.z);nn.push(n.x,n.y,n.z);let u=a.uv?.getX(i)||0,v=a.uv?.getY(i)||0,p0=o.geometry.parameters;if(o.geometry.type==='BoxGeometry'&&p0&&o.material.userData.ep07PBR){let W=p0.width,H=p0.height,D=p0.depth,ax=Math.abs(a.normal.getX(i)),ay=Math.abs(a.normal.getY(i)),az=Math.abs(a.normal.getZ(i));let sx=ax>ay&&ax>az?D:W,sy=ay>az&&ay>ax?D:H;u*=sx;v*=sy;if(o.material.userData.ep07Texture==='wood'&&sx>sy){let t=u;u=v;v=t;}}uu.push(u,v);}
   if(o.geometry.index)for(let j=0;j<o.geometry.index.count;j++)ind.push(count+o.geometry.index.getX(j));else for(let j=0;j<a.position.count;j++)ind.push(count+j);count+=a.position.count;}
  let geom=new T.BufferGeometry();geom.setAttribute('position',new T.Float32BufferAttribute(pp,3));geom.setAttribute('normal',new T.Float32BufferAttribute(nn,3));geom.setAttribute('uv',new T.Float32BufferAttribute(uu,2));geom.setIndex(ind);let q=new T.Mesh(geom,arr[0].material);q.castShadow=arr[0].castShadow;q.receiveShadow=arr[0].receiveShadow;q.name='darkbox.static_batch';for(let o of arr){parent.remove(o);o.geometry.dispose();}parent.add(q);
 }
}
batchDetails(group);
update({},0);
return {group,update,anchors,parts,localBounds:{width:2.54,depth:2.305,height:2.39},operatorSide:"+Z",windowSide:"-Z"};
};
})();
