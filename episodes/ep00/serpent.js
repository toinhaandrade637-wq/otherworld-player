// EP00 • one suspended ouroboros. Coordinates are metres about the centre of the ring.
import * as T from 'three';
import {mergeGeometries} from '../../assets/props/vendor/three-r170/utils/BufferGeometryUtils.js';
import {scaleMaterial} from './serpent-skin.js?v=r22';

const {PI,sin,cos,abs,max,min,pow,sign}=Math,tau=2*PI;
const V=(...a)=>new T.Vector3(...a);
const power=(v,k)=>sign(v)*pow(abs(v),k);
const ease=(x,a,b)=>T.MathUtils.smoothstep(x,a,b);
const rows=(n,fn)=>Array.from({length:n+1},(_,i)=>fn(i/n,i));

// A lifted lemniscate. In the reference view the diagonal from lower
// left to upper right passes in front of the other strand. The normal
// offset at the crossing gives both strands room to turn in 3D.
export const incline=.39;
const bite=1.025;
const front=V(0,sin(incline),cos(incline));
class Spine extends T.Curve {
 getPoint(t,out=V()){
  const a=bite-t*tau,s=sin(a),sweep=sin(2*a),cross=cos(a)**5;
  // The lobes bank in opposite directions. The low arc swings away
  // from the viewer, while the upper arc reaches towards the light.
  return out.set(.965*s*(.74+.26*s*s)*(1-.035*s),
   .437*s*(.92+.08*s*s)+(.214-.026*s)*sweep+.061*cross,
   .165*s-(.243+.038*s)*sweep+.116*cross+.078*(s*s-.37));
 }
}
const path=new Spine();
path.arcLengthDivisions=1024;
export const length=path.getLength();

// Use a periodic reference frame, not a Frenet normal (it can flip at an
// inflection). Distances inside the jaws use the same local coordinates
// as the body, unrolled through s=0. The twist is quiet under the eyes.
export function section(s){
 const u=s/length,t=path.getUtoTmapping(u<0?u+1:u);
 const p=path.getPoint(t);
 const tangent=path.getPoint(t+.00001).sub(path.getPoint(t-.00001)).normalize();
 const roll=PI*ease(u,.044,.953)+.66*sin(tau*u)**3+.64*ease(u,.35,.57)*(1-ease(u,.57,.716));
 const w=front.clone().addScaledVector(tangent,-front.dot(tangent)).normalize().applyAxisAngle(tangent,roll);
 const n=V().crossVectors(tangent,w);
 const point=(x,y)=>p.clone().addScaledVector(w,x).addScaledVector(n,y);
 const shoulder=ease(u,.005,.055),broad=ease(u,.067,.195),tail=.52*ease(u,.58,1)+.48*ease(u,.915,1);
 const width=.030+.011*shoulder+.007*broad-.018*tail;
 const depth=.021+.011*shoulder+.003*broad-.014*tail;
 return {p,tangent,w,n,point,width,depth};
}

function shell(f,a,offset=0){
 const x=cos(a),y=sin(a);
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
 return loft(rings,true);
}

// Fine variations in the head shields are independent of the scale map.
// Red is height, green is roughness. The eyes and teeth have separate finishes.
function finishes(compact){
 const metal=(name,color,roughness,metalness)=>new T.MeshStandardMaterial({name,color,roughness,metalness});
 const N=compact?128:256,bytes=new Uint8Array(N*N*4),tint=new Uint8ClampedArray(bytes.length);
 let seed=638;
 for(let j=0;j<N;j++)for(let i=0;i<N;i++){
  const u=tau*i/N,v=tau*j/N,k=4*(j*N+i);
  const noise=(seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296-.5;
  const grain=sin(13*u+22*v+2*sin(6*u))*.32+sin(41*v+7*sin(4*u))*.21+noise;
  bytes[k]=128+62*grain;bytes[k+1]=191+43*grain+16*sin(4*u+3*v);
  bytes[k+2]=bytes[k+3]=255;
  // Darken only the undercut. Keep a narrow polished rim on each scute,
  // so the individual plates still read in the single-texture pass.
  const arc=max(0,-sin(v)),lip=pow(sin(u*.5),.45)*arc;
  const worn=.23+.53*pow(lip,.64)+.14*sin(3.4*lip)+.127*grain+.09*sin(u);
  tint[k]=125+156*worn;tint[k+1]=49+166*worn;tint[k+2]=6+91*worn;tint[k+3]=255;
 }
 const pores=new T.DataTexture(bytes,N,N);
 pores.wrapS=pores.wrapT=T.RepeatWrapping;pores.generateMipmaps=true;
 pores.minFilter=T.LinearMipmapLinearFilter;pores.magFilter=T.LinearFilter;pores.needsUpdate=true;
 function gold(name,color,r,m){
  const a=metal(name,color,r,m);
  a.roughnessMap=a.bumpMap=pores;a.bumpScale=.044;
  return a;
 }
 const shield=gold('琥珀金 · 头盾',0xffffff,.51,.76);
 const enamel=new T.DataTexture(new Uint8Array(tint.buffer),N,N);
 enamel.colorSpace=T.SRGBColorSpace;enamel.generateMipmaps=true;
 enamel.magFilter=T.LinearFilter;enamel.minFilter=T.LinearMipmapLinearFilter;enamel.needsUpdate=true;
 shield.map=enamel;
 return {
  shield,scales:scaleMaterial(T,compact),
  base:gold('蜜金 · 颊鳞',0x6b3b11,.64,.68),
  gold:gold('赤金 · 盾鳞',0xcf882e,.5,.76),
  edge:gold('浅金 · 鳞缘',0xeebe69,.45,.78),
  umber:metal('琥珀褐 · 鳞根',0x4e240d,.56,.35),
  mouth:metal('深绛 · 口腔',0x200909,.64,.08),
  ivory:metal('牙尖',0xffedba,.32,.14),
  eye:irisMaterial(),
  dark:metal('瞳孔与鼻腔',0x100708,.23,.04)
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

const headScale=.677;
function headSection(s){
 // Work in head-local units, including the curved centre of each section.
 const f=section(s*headScale);
 f.p.divideScalar(headScale);
 return f;
}

// Longitudinal sections of the two jaws [distance, half breadth, underside, crown].
// The widening cheek leads into a narrower nape. The tongue of the ribbon
// continues between both jaws and disappears into the throat.
const skull=[
 [-.119,.006,.028,.036],[-.108,.035,.020,.057],[-.088,.057,.018,.066],
 [-.044,.070,.010,.074],[.016,.086,-.002,.088],[.075,.106,-.009,.093],
 [.115,.112,-.015,.089],[.159,.103,-.025,.077],[.208,.083,-.028,.058],
 [.254,.061,-.023,.032],[.278,.022,-.011,.014]
];
const mandible=[
 [-.095,.005,-.057,-.053],[-.090,.032,-.068,-.048],[-.067,.057,-.077,-.039],
 [-.024,.070,-.076,-.030],[.036,.084,-.067,-.018],[.105,.10,-.058,.003],
 [.157,.095,-.058,.018],[.209,.073,-.046,.022],[.249,.042,-.025,.011]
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
  const a=Math.atan2(y,x),r=Math.hypot(x,y),d=abs(x)*3.9+y*y*1.35;
  const fibre=sin(115*a+.9*cos(14*r))*.16+.17*cos(57*a+8*r)+.12*sin(183*a-5*r);
  const v=(.75+.45*(1-r)+fibre)*(1-.78*ease(r,.7,.94))*ease(d,.99,1.08);
  data[k]=5+212*v;data[k+1]=3+v*(107+96*(1-ease(d,1.06,1.47)));
  data[k+2]=1+26*v;data[k+3]=255;
 }
 const map=new T.DataTexture(new Uint8Array(data.buffer),N,N);
 map.colorSpace=T.SRGBColorSpace;map.magFilter=T.LinearFilter;map.generateMipmaps=true;
 map.minFilter=T.LinearMipmapLinearFilter;map.needsUpdate=true;
 return new T.MeshStandardMaterial({name:'金琥珀 · 竖瞳',map,roughness:.16,metalness:.18});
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
   const breadth=.265+.735*pow(sin(u*PI),.18);
   return rows(compact?10:16,v=>{
    const a=v*tau;
    return base(angle+drift*(u-.5)+half*breadth*power(cos(a),.8),
     -.0002-.78*rise*breadth*power(sin(a),.8));
   });
  })));
 }
 // A median rostral shield, a long frontal plate and paired parietals.
 shield(skull,-.108,-.046,PI/2,.48,.0048,m.gold);
 shield(skull,-.049,.025,PI/2,.55,.006,m.gold);
 shield(skull,.019,.143,PI/2,.39,.0085,m.gold);
 shield(skull,.136,.237,PI/2,.28,.0057,m.gold);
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
  cheek(mandible,.154,.215,-.04,.62,.0042,m.gold,-.34);
  cheek(mandible,.123,.158,.035,.62,.0036,m.gold,-.2);
  cheek(mandible,.131,.195,-.877,.45,.004,m.gold,-.25);
  cheek(skull,.207,.253,.185,.39,.004,m.gold,-.26);
  cheek(skull,.188,.246,.905,.21,.0043,m.gold,-.17);
  for(let j=0;j<7;j++){
   const a=-.106+.032*j;
   cheek(skull,a,a+.035,-.384,.418,.0036,j===0?m.edge:m.gold,-.08);
   cheek(mandible,max(-.089,a+.008),a+.040,.076,.72,.0036,m.gold,-.14);
   cheek(mandible,max(-.086,a+.010),a+.043,-.866,.366,.0032,m.gold,-.18);
  }
  cheek(mandible,-.089,-.066,-.42,.72,.0044,m.gold,-.2);
  for(let j=0;j<5;j++){
   const a=-.071+.052*j;
   cheek(mandible,a,a+.053,-1.35,.23,.0032,m.gold,-.14);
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
  cheek(skull,.012,.187,.276,.247,.010,m.umber,-.32);
  cheek(skull,-.081,.01,.39,.094,.008,m.umber,-.16);
  const eye=feature(.013,.32,.47,.22);
  eye.lens(m.umber,.001,.034,.022,.006);
  eye.lens(m.dark,.003,.030,.020,.006);
  // Tapered raised brow, with a distinct groove above the lower lid.
  const lid=(a,r)=>eye.p.clone().addScaledVector(eye.x,.024*cos(a)).addScaledVector(eye.y,.017*sin(a)).addScaledVector(eye.out,r);
  wire(m.gold,rows(32,u=>lid(tau*u,.009)).slice(0,-1),.0019,7,true);
  iris(parts,m,eye);
  cheek(skull,-.029,.117,.568,.151,.026,m.gold,-.39);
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

// Two independent vertical drops flank the sculpture. Keep the swept
// throat and crossover free of strings, including in the overhead shot.
export const suspension=[-1.86,1.426].map(angle=>{
 const u=path.getLengths()[Math.round(((bite-angle)/tau+1)%1*path.arcLengthDivisions)]/length;
 const f=section(u*length);
 const bearing=V(Math.sign(angle)*.38,1,0);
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
  stem(cord,.068,reach,.0045);
  stem(m.gold,reach-.095,reach-.04,.013,.061);
  stem(m.edge,reach-.046,reach-.028,.068,.076);
  stem(m.umber,reach-.029,reach,.083);
 }
 finish();
}

export function makeSerpent({compact=false,scale=1,drop=7.32}={}){
 const root=new T.Group(),snake=new T.Group(),rig=new T.Group();
 root.name='莫比乌斯衔尾蛇';root.userData.live=true;
 snake.name='衔尾蛇';rig.name='两侧悬挂';
 const materials=finishes(compact);
 const cranium=new T.Group();cranium.name='单首 · 衔尾';cranium.scale.setScalar(headScale);
 snake.add(cranium);
 const jaws=parts(cranium);head(jaws,materials,compact);jaws.finish();
 const trunk=new T.Mesh(ribbon(compact),materials.scales);
 trunk.name='单面半扭转 · 鳞身';trunk.castShadow=trunk.receiveShadow=true;
 snake.add(trunk);
 hangers(rig,materials,drop/scale);
 root.add(snake,rig);root.scale.setScalar(scale);
 return root;
}
