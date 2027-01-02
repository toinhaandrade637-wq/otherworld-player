// EP00 • one suspended ouroboros. Coordinates are metres about the centre of the ring.
import * as T from 'three';
import {mergeGeometries} from '../../assets/props/vendor/three-r170/utils/BufferGeometryUtils.js';
import {scaleMaterial} from './serpent-skin.js?v=r29';

const {PI,sin,cos,abs,max,min,pow,sign}=Math,tau=2*PI;
const V=(...a)=>new T.Vector3(...a);
const power=(v,k)=>sign(v)*pow(abs(v),k);
const ease=(x,a,b)=>T.MathUtils.smoothstep(x,a,b);
const rows=(n,fn)=>Array.from({length:n+1},(_,i)=>fn(i/n,i));

// From the entrance (+Z), +X is the right side of the short end.
// A sweep about the table's short axis, with two banks and a lifted return.
// Angle zero is the near pass through the waist. The return runs behind it.
const bite=2.22;
export const along=V(1,0,0),vertical=V(0,1,0);
const lift=.18;
export const hallY=3.96+lift,stageY=3.13+lift;
// Periodic centreline in metres. In each row: XYZ sine, XYZ cosine.
// The lobes have different banks. Their front/back and up/down extrema
// occur at different stations so the returns do not collapse edge-on.
const sweep=[
 [1.190312092, 0.269377983, 0.066605876, 0.007010217, -0.066070943, 0.043360667],
 [-0.059159453, 0.523288729, 0.541474398, -0.022664052, -0.082378602, 0.127622286],
 [-0.136525941, -0.046394761, 0.013032535, -0.010961145, -0.052838154, 0.096292818],
 [0.005967100, 0.052733413, -0.009731584, -0.009912059, 0.007527317, 0.004316485],
 [-0.035705336, -0.015538242, 0.025363590, -0.002723659, -0.023367405, -0.002384144],
 [0.000479494, 0.003362822, -0.002034972, 0.007928521, 0.002501166, -0.009048061],
 [0.001267948, -0.012199100, -0.003833501, 0.005314043, 0.011113337, 0.015710793]
];
function centre(a,out=V()){
 out.set(0,0,0);
 for(let i=0;i<sweep.length;i++){
  const [x,y,z,X,Y,Z]=sweep[i],s=sin((i+1)*a),c=cos((i+1)*a);
  out.x+=x*s+X*c;out.y+=y*s+Y*c;out.z+=z*s+Z*c;
 }
 return out;
}
const jaw=centre(bite);

// Pairs of half-frame slopes keep the same standing mark and sightline on
// landscape and portrait screens. The last mark frames only the mouth.
const mark=(label,x,z,y,wide,tall,dx=0,dz=0)=>({
 label,pos:[x,1.63,z],look:[dx,y,dz],wide,tall
});
export const stands={
 table:mark('桌边仰视',.464,3.45,hallY-.019,.436,.307),
 below:mark('近仰',.49,3.119,hallY-.024,.456,.333),
 back:mark('对侧',-.08,-10.65,hallY,.174,.11),
 far:mark('远望',.264,6.32,hallY,.296,.18),
 hall:mark('厅内全景',0,9.85,2.85,.464,.358),
 bite:mark('咬合特写',jaw.x-.48,jaw.z+3.82,hallY+jaw.y,.096,.073,jaw.x,jaw.z)
};
export function standFov(stand,aspect,clearWidth=1,clearHeight=1){
 return Math.atan(max(stand.tall/clearHeight,stand.wide/(aspect*clearWidth)))*360/PI;
}

class Spine extends T.Curve {
 getPoint(t,out=V()){return centre(bite-t*tau,out)}
}
const path=new Spine();
path.arcLengthDivisions=1024;
export const length=path.getLength();

// Parallel transport gives the body a smooth frame even where the
// centreline has an inflection. Carry the first cross section along the
// spine and account for the small accumulated roll of this closed path.
const divisions=path.arcLengthDivisions;
const direction=t=>path.getPoint(t+.00001).sub(path.getPoint(t-.00001)).normalize();
const tangents=rows(divisions,direction);
const axes=[V().crossVectors(V(-.18,.46,.785),tangents[0]).normalize().applyAxisAngle(tangents[0],-.26)];
const step=new T.Quaternion();
for(let i=1;i<=divisions;i++){
 step.setFromUnitVectors(tangents[i-1],tangents[i]);
 axes.push(axes[i-1].clone().applyQuaternion(step));
}
const endAxis=axes[divisions];
const halfTurn=PI+Math.atan2(V().crossVectors(endAxis,axes[0]).dot(tangents[0]),endAxis.dot(axes[0]));

export function section(s){
 const u=s/length,t=path.getUtoTmapping(u<0?u+1:min(1,u));
 const p=path.getPoint(t),tangent=direction(t);
 const j=Math.min(divisions,Math.round(t*divisions));
 // Roll in one direction. The tips remain quiet where the teeth meet.
 const progress=.385*ease(u,.141,.401)+.24*ease(u,.24,.727)+.375*ease(u,.632,.906);
 const w=axes[j].clone().applyQuaternion(step.setFromUnitVectors(tangents[j],tangent))
  .applyAxisAngle(tangent,u<0?halfTurn-PI:halfTurn*progress);
 const n=V().crossVectors(tangent,w);
 const point=(x,y)=>p.clone().addScaledVector(w,x).addScaledVector(n,y);
 // Flare out behind the cheek. Draw the last bend back into the bite.
 const shoulder=ease(u,.009,.032),broad=ease(u,.022,.062);
 const swell=ease(u,.058,.155)*(1-ease(u,.762,.938));
 const muscle=swell*(.004-.0006*p.dot(along)+.0035*cos(2*tau*(u-.184)));
 const taper=ease(u,.821,.97),tail=ease(u,.935,.989);
 // Broad, convex shoulders and a narrow flank reveal the half-turn in silhouette.
 // Fade out the bank near the neck so that the taper still fits between the teeth.
 const bank=ease(u,.046,.14)*(1-ease(u,.82,.936));
 const width=.0445+.0185*shoulder+.011*broad+muscle-.005*taper-.0245*tail+.041*bank;
 const depth=.031+.025*shoulder+.0165*broad+muscle-.005*taper-.0365*tail-.026*bank;
 return {p,tangent,w,n,point,width,depth};
}

function shell(f,a,offset=0){
 // Keep a convex belly on the wider part of the sweep. The cheek
 // and tail are elliptical at the bite.
 const flat=ease(f.width,.082,.116);
 const x=cos(a),y=sin(a)*(1+.26*flat*cos(a)**2);
 return f.point((f.width+offset)*x,(f.depth+offset)*y);
}

// A duplicated UV boundary may only split texture coordinates. Join its
// normals too. At the mouth column j meets column j + half the perimeter.
function loft(rings,turn=false,caps=true){
 const count=rings.length-1,m=rings[0].length-1,stride=m+1;
 const g=new T.BufferGeometry(),xyz=[],uv=[],idx=[];
 for(let i=0;i<=count;i++)for(let j=0;j<=m;j++){
  const k=i*stride+j;
  xyz.push(...rings[i][j]);uv.push(i/count,j/m);
  if(i<count&&j<m){
   // Use the shorter diagonal on tight tapers at the ends of the scutes.
   const a=rings[i],b=rings[i+1],l=k+stride;
   if(!turn&&a[j].distanceToSquared(b[j+1])<a[j+1].distanceToSquared(b[j]))
    idx.push(k,k+1,l+1,k,l+1,l);
   else idx.push(k,k+1,l,l,k+1,l+1);
  }
 }
 if(!turn&&caps){
  for(const i of [0,count]){
   // Pair the two lips at the same transverse coordinate. A fan to
   // the centroid can fold back inside a concave cheek plate.
   const k=xyz.length/3;
   for(let j=0;j<m;j++){
    xyz.push(...rings[i][j]);uv.push(i/count,j/m);
   }
   const cap=(a,b,c)=>i?idx.push(k+a,k+b,k+c):idx.push(k+a,k+c,k+b);
   for(let j=0;j<m/2;j++){
    if(j>0)cap(j,m-1-j,m-j);
    if(j+1<m/2)cap(j,j+1,m-1-j);
   }
  }
 }
 g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
 g.setIndex(idx);g.computeVertexNormals();
 const n=g.attributes.normal,v=V(),b=V();
 function weld(a,c){
  v.fromBufferAttribute(n,a).add(b.fromBufferAttribute(n,c)).normalize();
  n.setXYZ(a,...v);n.setXYZ(c,...v);
 }
 for(let i=0;i<=count;i++)weld(i*stride,i*stride+m);
 if(turn){
  for(let j=0;j<m;j++)weld(j,count*stride+(j+m/2)%m);
  n.copyAt(m,n,0);n.copyAt(count*stride+m,n,count*stride);
 }
 return g;
}

export function ribbon(compact=false){
 const slices=compact?200:320,sides=compact?24:40;
 const frames=rows(slices,u=>section(u*length));
 const rings=frames.map(f=>rows(sides,v=>shell(f,tau*v)));
 const g=loft(rings,true);
 // Soft occlusion between the two runs. Only surfaces facing the other
 // run lose light. The colour field stays attached as the viewer moves.
 const points=g.attributes.position,normals=g.attributes.normal;
 const rgb=new Float32Array(points.count*3),dir=V(),p=V(),normal=V();
 const crossings=[0,-PI].map(a=>path.getPoint((bite-a)/tau));
 for(let i=0;i<points.count;i++){
  p.fromBufferAttribute(points,i);
  const other=crossings[p.distanceToSquared(crossings[0])<p.distanceToSquared(crossings[1])?1:0];
  dir.subVectors(other,p);
  const d=dir.length(),face=max(0,dir.dot(normal.fromBufferAttribute(normals,i))/d);
  const shadow=.87*face*Math.exp(-5.5*d*d)*max(0,1-abs(p.dot(along))/.64);
  rgb[3*i]=1-.94*shadow;rgb[3*i+1]=rgb[3*i+2]=1-shadow;
 }
 g.setAttribute('color',new T.BufferAttribute(rgb,3));
 return g;
}

// Fine variations in the head shields are independent of the scale map.
// Red is height, green is roughness. The eyes and teeth have separate finishes.
function finishes(compact){
 function metal(name,color,roughness,metalness){
  const material=new T.MeshStandardMaterial({name,color,roughness,metalness});
  if(metalness>.6)material.userData.gold=true;
  return material;
 }
 const N=compact?128:256,bytes=new Uint8Array(N*N*4),tint=new Uint8ClampedArray(bytes.length);
 let seed=638;
 for(let j=0;j<N;j++)for(let i=0;i<N;i++){
  const u=tau*i/N,v=tau*j/N,k=4*(j*N+i);
  const noise=(seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296-.5;
  const grain=sin(13*u+22*v+2*sin(6*u))*.32+sin(41*v+7*sin(4*u))*.21+noise;
  bytes[k]=128+62*grain;bytes[k+1]=195+44*grain+22*sin(4*u+3*v);
  bytes[k+2]=bytes[k+3]=255;
  // Darken only the undercut. Keep a narrow polished rim on each scute,
  // so the individual plates still read in the single-texture pass.
  const arc=max(0,-sin(v)),lip=pow(sin(u*.5),.45)*arc;
  const worn=.23+.53*pow(lip,.64)+.14*sin(3.4*lip)+.102*grain+.073*sin(u)+.018*sin(11*u+9*lip);
  tint[k]=110+177*worn;tint[k+1]=40+175*worn;tint[k+2]=6+91*worn;tint[k+3]=255;
 }
 const pores=new T.DataTexture(bytes,N,N);
 pores.wrapS=pores.wrapT=T.RepeatWrapping;pores.generateMipmaps=true;
 pores.minFilter=T.LinearMipmapLinearFilter;pores.magFilter=T.LinearFilter;pores.needsUpdate=true;
 function gold(name,color,r,m){
  const a=metal(name,color,r,m);
  a.roughnessMap=a.bumpMap=pores;a.bumpScale=.044;
  return a;
 }
 const shield=gold('琥珀金 · 头盾',0xffffff,.64,.79);
 const enamel=new T.DataTexture(new Uint8Array(tint.buffer),N,N);
 enamel.colorSpace=T.SRGBColorSpace;enamel.generateMipmaps=true;
 enamel.magFilter=T.LinearFilter;enamel.minFilter=T.LinearMipmapLinearFilter;enamel.needsUpdate=true;
 shield.map=enamel;
 return {
  shield,scales:scaleMaterial(T,compact),
  base:gold('蜜金 · 颊鳞',0x60330e,.64,.68),
  gold:gold('赤金 · 盾鳞',0xcf882e,.5,.76),
  edge:gold('浅金 · 鳞缘',0xeebe69,.45,.78),
  umber:metal('琥珀褐 · 鳞根',0x4e240d,.56,.35),
  mouth:metal('深绛 · 口腔',0x200909,.64,.08),
  ivory:metal('牙尖',0xffedba,.32,.14),
  eye:irisMaterial(),
  dark:metal('瞳孔与鼻腔',0x100708,.32,.04)
 };
}

// Local geometry is baked once per finish. All three sets use the same
// sculpture, even when the cutaway hides the complete suspension.
function parts(parent){
 const pieces=new Map();
 function add(m,g){
  if(!pieces.has(m))pieces.set(m,[]);
  pieces.get(m).push(g);
 }
 function oval(m,p,x,y,z,a,b,c,n=16){
  const basis=new T.Matrix4().makeBasis(x,y,z).setPosition(p);
  const g=new T.SphereGeometry(1,n,max(6,n>>1)).scale(a,b,c);
  add(m,g.applyMatrix4(basis));
 }
 function wire(m,pts,r,k=8,closed=false){
  const curve=new T.CatmullRomCurve3(pts,closed);
  add(m,new T.TubeGeometry(curve,max(8,pts.length-1),r,k,closed));
 }
 function finish(){
  for(const [m,list] of pieces){
   const o=new T.Mesh(list.length===1?list[0]:mergeGeometries(list),m);
   o.castShadow=o.receiveShadow=true;o.name=m.name;parent.add(o);
  }
 }
 return {add,oval,wire,finish};
}

const headScale=1.008;
function headSection(s){
 // Work in head-local units, including the curved centre of each section.
 // Lengthen the nape behind the hinge. This keeps the eyes, snout,
 // fangs and bite fixed while the last shields taper into the neck.
 const f=section((s+.100*ease(s,.097,.275))*headScale);
 f.p.divideScalar(headScale);
 return f;
}

// Longitudinal sections of the two jaws [distance, half breadth, underside, crown].
// The widening cheek leads into a narrower nape. The tongue of the ribbon
// continues between both jaws and disappears into the throat.
const skull=[
 [-.119,.006,.028,.036],[-.108,.035,.020,.057],[-.088,.057,.018,.066],
 [-.044,.070,.010,.074],[.016,.086,-.002,.088],[.075,.106,-.009,.093],
 [.115,.112,-.015,.089],[.159,.101,-.025,.079],[.208,.078,-.033,.058],
 [.254,.061,-.023,.032],[.278,.022,-.011,.014]
];
const mandible=[
 [-.095,.005,-.045,-.041],[-.090,.032,-.059,-.039],[-.067,.057,-.07,-.032],
 [-.024,.070,-.071,-.028],[.036,.084,-.067,-.018],[.105,.10,-.058,.003],
 [.157,.093,-.059,.018],[.209,.073,-.055,.022],[.249,.042,-.025,.011]
];
function profile(keys,s){
 let i=1;while(i<keys.length-1&&keys[i][0]<s)i++;
 const a=keys[max(0,i-2)],b=keys[i-1],c=keys[i],d=keys[min(i+1,keys.length-1)];
 const span=c[0]-b[0],u=(s-b[0])/span;
 return [1,2,3].map(k=>{
  const t0=span*(c[k]-a[k])/(c[0]-a[0]),t1=span*(d[k]-b[k])/(d[0]-b[0]);
  return b[k]+(c[k]-b[k])*u*u*(3-2*u)+u*(1-u)*((1-u)*t0-u*t1);
 });
}
function face(keys,s){
 const [r,lo,hi]=profile(keys,s),f=headSection(s);
 return (a,d=0)=>f.point((r+d)*power(cos(a),.78),(hi+lo)/2+((hi-lo)/2+d)*power(sin(a),.81));
}

function irisMaterial(){
 const N=256,data=new Uint8ClampedArray(4*N*N);
 for(let j=0;j<N;j++)for(let i=0;i<N;i++){
  const k=4*(j*N+i),x=2*(i+.5)/N-1,y=2*(j+.5)/N-1;
  const a=Math.atan2(y,x),r=Math.hypot(x,y),d=abs(x)*4.65+y*y*1.41;
  const fibre=sin(115*a+.9*cos(14*r))*.16+.17*cos(57*a+8*r)+.12*sin(183*a-5*r);
  const v=(.77+.43*(1-r)+fibre)*(1-.78*ease(r,.7,.94))*ease(d,.99,1.08);
  data[k]=5+212*v;data[k+1]=3+v*(107+96*(1-ease(d,1.06,1.47)));
  data[k+2]=1+26*v;data[k+3]=255;
 }
 const map=new T.DataTexture(new Uint8Array(data.buffer),N,N);
 map.colorSpace=T.SRGBColorSpace;map.magFilter=T.LinearFilter;map.generateMipmaps=true;
 map.minFilter=T.LinearMipmapLinearFilter;map.needsUpdate=true;
 return new T.MeshStandardMaterial({name:'金琥珀 · 竖瞳',map,roughness:.23,metalness:.16});
}
function iris(parts,m,eye){
 const g=new T.SphereGeometry(1,32,20);
 const {position,uv}=g.attributes;
 for(let i=0;i<position.count;i++)uv.setXY(i,.5+.5*position.getX(i),.5+.5*position.getY(i));
 const basis=new T.Matrix4().makeBasis(eye.x,eye.y,eye.out);
 basis.setPosition(eye.p.clone().addScaledVector(eye.out,.007));
 parts.add(m.eye,g.scale(.022,.016,.0085).applyMatrix4(basis));
}

function head(parts,m,compact){
 const {add,wire,oval}=parts;
 const seg=compact?24:40;
 for(const jaw of [skull,mandible]){
  add(m.base,loft(rows(compact?42:68,u=>{
   const surface=face(jaw,T.MathUtils.lerp(jaw[0][0],jaw.at(-1)[0],u));
   return rows(seg,v=>surface(tau*v));
  })));
 }
 // The long fangs close on opposite sides of the tail. The darker
 // lining hides the seam and narrows the opening towards the hinge.
 const mouth=rows(36,u=>{
  const s=-.002+.175*u,f=headSection(s),a=profile(skull,s),b=profile(mandible,s);
  const r=min(a[0],b[0])*(.16+.58*ease(u,0,.21)+.21*ease(u,.24,.68));
  const h=.022+.016*sin(PI*u);
  return rows(seg,v=>{
   const t=tau*v;
   return f.point(r*power(cos(t),.68),h*power(sin(t),.76));
  });
 });
 add(m.mouth,loft(mouth));
 // Raised shields fitted to the actual jaw surface. Their curved bases
 // are buried in the cheek; the small differences in height catch a rake.
 function shield(jaw,s0,s1,angle,half,rise,finish,drift=0){
  add(finish===m.gold?m.shield:finish,loft(rows(compact?8:12,u=>{
   const s=s0+(s1-s0)*u,base=face(jaw,s);
   const breadth=.21+.79*pow(sin(u*PI),.273);
   return rows(compact?10:16,v=>{
    const a=v*tau;
    return base(angle+drift*(u-.5)+half*breadth*power(cos(a),.8),
     -.0002-.82*rise*breadth*power(sin(a),.8));
   });
  })));
 }
 // A median rostral shield, a long frontal plate and paired parietals.
 shield(skull,-.108,-.046,PI/2,.48,.0048,m.gold);
 shield(skull,-.047,.022,PI/2,.51,.006,m.gold);
 shield(skull,.017,.136,PI/2,.34,.0085,m.gold);
 shield(skull,.136,.237,PI/2,.28,.0057,m.gold);
 shield(mandible,.144,.221,-PI/2,.249,.0035,m.gold);
 for(const side of [-1,1]){
  const angle=a=>side===1?a:PI-a;
  const cheek=(jaw,s,e,a,h,r,g,lean=0)=>shield(jaw,s,e,angle(a),h,r,g,side*lean);
  cheek(skull,.068,.19,.94,.335,.008,m.gold,-.24);
  cheek(skull,.147,.237,.67,.29,.005,m.gold,-.26);
  cheek(skull,-.096,-.022,.52,.37,.0045,m.gold,.09);
  cheek(skull,-.045,.059,.93,.29,.0054,m.gold,.08);
  cheek(skull,.063,.151,.36,.26,.0056,m.gold,-.16);
  cheek(skull,.121,.206,.17,.245,.0047,m.gold,-.24);
  // Imbricated temporal, supralabial and chin scales.
  cheek(skull,.158,.236,1.18,.185,.0044,m.gold,-.07);
  cheek(skull,.067,.127,-.11,.194,.0045,m.gold,-.24);
  cheek(skull,.126,.18,-.27,.24,.0058,m.gold,-.23);
  cheek(skull,.164,.223,-.18,.202,.0041,m.gold,-.24);
  cheek(skull,.038,.082,.115,.233,.0048,m.gold,-.18);
  cheek(skull,-.075,-.034,.107,.14,.0044,m.gold);
  cheek(mandible,.154,.229,-.04,.62,.0042,m.gold,-.34);
  cheek(mandible,.103,.13,-.03,.677,.004,m.gold,-.26);
  cheek(mandible,.126,.158,.035,.65,.0036,m.gold,-.2);
  cheek(mandible,.105,.142,-.901,.42,.0038,m.gold,-.19);
  cheek(mandible,.131,.214,-.877,.45,.004,m.gold,-.25);
  cheek(skull,.207,.253,.185,.39,.004,m.gold,-.26);
  cheek(skull,.188,.246,.905,.21,.0043,m.gold,-.17);
  // The lips meet in short, rounded plates at the snout. They lengthen
  // and lean backwards towards the hinge instead of forming a straight row.
  const upper=[-.106,-.087,-.063,-.037,-.008,.024,.063,.105];
  const lower=[-.089,-.074,-.055,-.031,-.004,.027,.063,.105];
  for(let j=0;j<7;j++){
   const a=upper[j],b=upper[j+1],c=lower[j],d=lower[j+1];
   const k=j/6;
   cheek(skull,a,b+.004,-.384,.345+.084*k,.0034+.0005*k,j===0?m.edge:m.gold,-.06-.147*k);
   cheek(mandible,c,d+.005,.1-.11*k,.556+.158*k,.0037,m.gold,-.11-.255*k);
   cheek(mandible,c+.003,d+.007,-.83,.38+.04*k,.0032,m.gold,-.13-.15*k);
  }
  cheek(mandible,-.089,-.068,-.44,.64,.004,m.gold,-.16);
  for(let j=0;j<5;j++){
   const a=-.071+.052*j;
   cheek(mandible,a,a+(j===4?.081:.053),-1.35,.23,.0032,m.gold,-.14);
  }
  // Recessed amber iris, upright pupil, eyelid and a swept supraocular ridge.
  function feature(s,a,lift,forward){
   const f=headSection(s),p=face(skull,s)(angle(a));
   const out=f.w.clone().multiplyScalar(side).addScaledVector(f.n,lift).addScaledVector(f.tangent,-forward).normalize();
   const x=V().crossVectors(f.n,out).normalize(),y=V().crossVectors(out,x);
   const lens=(g,d,w,h,r,dx=0,dy=0)=>oval(g,p.clone().addScaledVector(out,d).addScaledVector(x,dx).addScaledVector(y,dy),x,y,out,w,h,r,compact?16:24);
   return {lens,p,out,x,y};
  }
  // A swept cheek marking leads the eye towards the hinge.
  cheek(skull,.012,.187,.29,.169,.009,m.umber,-.34);
  // Overlap on the temple, following the changing plane of the cheek.
  for(let j=0;j<3;j++){
   const a=.068+.031*j;
   cheek(skull,a,a+.038,.054-.069*j,.114,.009,m.gold,-.28);
  }
  cheek(skull,-.081,.01,.39,.094,.008,m.umber,-.16);
  const eye=feature(.013,.32,.47,.22);
  eye.lens(m.umber,.001,.034,.022,.006);
  eye.lens(m.dark,.003,.030,.020,.006);
  // Tapered raised brow, with a distinct groove above the lower lid.
  const lid=(a,r)=>eye.p.clone().addScaledVector(eye.x,.024*cos(a)).addScaledVector(eye.y,.017*sin(a)).addScaledVector(eye.out,r);
  wire(m.gold,rows(32,u=>lid(tau*u,.009)).slice(0,-1),.0019,7,true);
  iris(parts,m,eye);
  cheek(skull,-.029,.117,.588,.167,.019,m.gold,-.34);
  cheek(skull,-.028,.123,.742,.094,.0124,m.edge,-.29);
  const nostril=feature(-.078,.66,1.07,.74);
  nostril.lens(m.umber,.0022,.013,.008,.0031);
  nostril.lens(m.dark,.0039,.0084,.004,.0026);
  for(const [s0,w,r,h] of [[-.077,.045,.009,.083],[-.038,.051,.004,.049]]){
   add(m.ivory,loft(rows(14,u=>{
    const s=s0+.029*u*u, f=headSection(s),width=r*pow(1-.989*u,1.15);
    return rows(12,v=>f.point(side*(w-.003*u)+width*cos(tau*v),.028-h*u)
     .addScaledVector(f.tangent,width*sin(tau*v)));
   })));
  }
 }
}

// One vertical suspension on each outer turn, clear of the mouth.
// Their projected span passes through the estimated balance point of the sweep.
export const suspension=[-1.799,1.465].map(angle=>{
 const u=path.getLengths()[Math.round(((bite-angle)/tau+1)%1*divisions)]/length;
 const f=section(u*length);
 const bearing=V(0,1,0);
 const surface=rows(180,v=>shell(f,v*tau,.0025)).reduce((a,b)=>a.dot(bearing)>b.dot(bearing)?a:b);
 return {u,surface};
});

function cordMaterial(){
 const n=128,bytes=new Uint8Array(n*n*4);
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const p=tau*(3*x-2*y)/n,rib=.5+.5*cos(p),thread=.5+.5*cos(6*p+tau*y/n*4);
  const k=(x+n*y)*4;
  bytes[k]=78+rib*95+thread*40;bytes[k+1]=47+rib*77+thread*25;bytes[k+2]=14+rib*32+thread*8;bytes[k+3]=255;
 }
 const map=new T.DataTexture(bytes,n,n);
 map.wrapS=map.wrapT=T.RepeatWrapping;map.generateMipmaps=true;
 map.minFilter=T.LinearMipmapLinearFilter;map.magFilter=T.LinearFilter;
 map.colorSpace=T.SRGBColorSpace;map.needsUpdate=true;
 // Keep the braid in albedo. A height derivative on a subpixel cable
 // can overflow the distant HDR pass and contaminate the bloom mipmaps.
 return new T.MeshStandardMaterial({name:'绞绳 · 金棕丝',map,roughness:.65,metalness:.22});
}
function hangers(parent,m,height){
 const {add,finish,wire}=parts(parent),Y=V(0,1,0),cord=cordMaterial();
 // All terminal hardware is measured along its cord, including the
 // small link through the eyelet. No vertical posts through the body.
 function fittings(origin,dir){
  const q=new T.Quaternion().setFromUnitVectors(Y,dir);
  return (material,a,b,r1,r2=r1)=>{
   const g=new T.CylinderGeometry(r2,r1,b-a,16);
   if(material===cord){
    const uv=g.attributes.uv;
    for(let i=0;i<uv.count;i++)uv.setY(i,uv.getY(i)*(b-a)/(.96*r1*10));
   }
   add(material,g.translate(0,(a+b)/2,0).applyQuaternion(q).translate(...origin));
  };
 }
 for(const {u,surface} of suspension){
  const axis=Y,reach=height-surface.y;
  const stem=fittings(surface,axis);
  const station=u*length;
  const hoop=offset=>{
   const f=section(station+offset);
   return rows(36,v=>shell(f,v*tau,.0028)).slice(0,-1);
  };
  const band=rows(5,t=>{
   const f=section(station+(t-.5)*.015);
   return rows(36,v=>shell(f,v*tau,.0019+.0008*sin(PI*t)));
  });
  // A strap, not a solid plug. Both ends turn under the raised piping.
  add(m.umber,loft(band,false,false));
  for(const d of [-1,1])wire(m.edge,hoop(.0075*d),.0018,6,true);
  stem(m.gold,-.005,.005,.013,.010);
  stem(m.edge,.004,.009,.011,.0075);
  const ring=new T.TorusGeometry(.011,.0028,8,24);
  const centre=surface.clone().addScaledVector(axis,.019);
  add(m.gold,ring.translate(...centre));
  stem(m.base,.028,.072,.008,.0046);
  stem(m.gold,.031,.042,.009,.007);
  for(const t of [.035,.042,.056,.065])stem(m.edge,t,t+.002,.0098-(t-.035)*.14);
  stem(cord,.068,reach,.0062);
  stem(m.gold,reach-.095,reach-.04,.013,.061);
  stem(m.edge,reach-.046,reach-.028,.068,.076);
  stem(m.umber,reach-.029,reach,.083);
 }
 finish();
}

export function makeSerpent({compact=false,scale=1,drop=7.32,centred=false}={}){
 const root=new T.Group(),snake=new T.Group(),rig=new T.Group();
 root.name='莫比乌斯衔尾蛇';root.userData.live=true;
 snake.name='衔尾蛇';rig.name='两侧悬挂';
 const materials=finishes(compact);
 const cranium=new T.Group();cranium.name='单首 · 衔尾';cranium.scale.setScalar(headScale);
 snake.add(cranium);
 const jaws=parts(cranium);head(jaws,materials,compact);jaws.finish();
 materials.scales.userData.gold=true;
 const trunk=new T.Mesh(ribbon(compact),materials.scales);
 trunk.name='单面半扭转 · 鳞身';trunk.castShadow=trunk.receiveShadow=true;
 snake.add(trunk);
 // A narrow, rolled edge follows the two lips of the twisted strip.
 // Both runs belong to one boundary. Follow each station twice, indexing
 // the opposite lip on lap two. Leave the last few cm under the head.
 const bevels=parts(snake);
 for(const side of [-1,1]){
  const band=rows(compact?160:288,v=>{
   const s=.186+v*(length-.265),f=section(s);
   const fringe=.15+.85*ease(v,0,.052)*(1-ease(v,.902,1));
   return rows(compact?6:8,j=>{
    const t=tau*j;
    return f.point(side*(f.width+fringe*(.0032*cos(t)-.001)),side*fringe*.0062*sin(t));
   });
  });
  bevels.add(materials.edge,loft(band));
 }
 bevels.finish();
 // Inspection views orbit the centre of the sculpture. Installed instances
 // keep the room anchor and both fittings flush with the ceiling.
 const rise=centred?0:lift;
 snake.position.y=rig.position.y=rise/scale;
 hangers(rig,materials,(drop-lift)/scale);
 root.add(snake,rig);root.scale.setScalar(scale);
 return root;
}
