import * as T from './three.js';

import {rx,paths,nearest} from './layout.js';

// Seeded planting plan. Keep tree SITES invariant under phenology and art changes.
const PI=Math.PI, TAU=PI*2, {sin,cos,sqrt,abs,hypot,min,max,pow}=Math;
const vec=(...p)=>new T.Vector3(...p);
const rnd=seed=>()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
const sat=v=>min(1,max(0,v));
const rgb=(v,m=1)=>new T.Color(v).multiplyScalar(m);
function canvas(w,h) {
  const c=document.createElement('canvas'); c.width=w; c.height=h;
  return c.getContext('2d');
}
function texture(g){
  const t=new T.CanvasTexture(g.canvas);
  t.colorSpace=T.SRGBColorSpace; t.anisotropy=2;
  return t;
}
// Seamless multiscale relief. Vertical furrows follow the transported frame of
// the branch. Albedo uses sRGB, the independent normal texture is linear.
// Relief tiles are deterministic and do not change with the weather.
// Reuse their pixel buffers while retaining a new texture per scene.
const tiles=new Map()
function surface(bark){
 if(!tiles.has(bark))tiles.set(bark,makeSurface(bark))
 return Object.fromEntries(Object.entries(tiles.get(bark)).map(([key,t])=>[key,t.isTexture?t.clone():t]))
}
function makeSurface(bark) {
  const R=rnd(bark?265:932), N=bark?512:256, H=new Float32Array(N*N);
  const roughness=new Uint8Array(N*N*4);
  const field=Float32Array.from({length:N*N},()=>R()-.5);
  function noise(x,y,w,h){
    x*=w; y*=h;
    const i=Math.floor(x),j=Math.floor(y),dx=x-i,dy=y-j;
    const u=dx*dx*(3-2*dx),v=dy*dy*(3-2*dy);
    const a=i&(w-1),b=(i+1)&(w-1),l=(j&(h-1))*N,m=((j+1)&(h-1))*N;
    return (field[l+a]*(1-u)+field[l+b]*u)*(1-v)+(field[m+a]*(1-u)+field[m+b]*u)*v;
  }
  // Trace split fibres through a warped periodic field. A fork widens
  // when the periderm is dry and closes gradually as it meets wet wood.
  // A separate, much finer grain crosses the lean of the deep channels.
  function grain(x,y,k,q,s){
    const wet=noise(x,y,4,4),oil=noise(x+.437,y-.16,8,4);
    const twist=noise(x,y,16,4),tear=noise(x,y,64,16);
    const u=x+.033*twist+.023*q+.008*tear+.0031*s+.003*noise(x,y,128,64);
    const v=y+.046*oil+.021*s+.005*noise(x,y,128,128);
    const broad=noise(u,v,16,4),plate=noise(u,v,32,8),strand=noise(u,v,64,8);
    const thread=noise(u,v,128,32),chip=noise(u,v,128,128);
    const ridges=abs(plate+.27*strand+.13*thread);
    const split=sat(1-ridges*(8+oil*5));
    const depth=split*split*sat(.58-.96*broad+.58*wet-.29*chip);
    const fissure=sat(1-8*abs(strand-.24*thread+.12*chip));
    const edge=sat(1-11*abs(ridges-.142))*sat(.52+plate+thread);
    // Centimetre grain disappears at the camp lens. These wider furrows
    // stay resolved after minification. Both banks follow the grain, and
    // disappear independently where a section of bark has healed.
    const fold=broad+.31*plate+.09*strand+.052*thread;
    const channel=sat(1-abs(fold)*(5.1+1.9*wet));
    const cleft=channel*channel*sat(.8+.68*oil-.49*strand+.38*q);
    const bank=sat(1-abs(fold-.16)*8)*(.45+.45*strand);
    const pore=R()-.5;
    const relief=.31*broad+.166*plate+.131*strand+.133*thread+.1*chip+.083*pore+
      .123*edge-.54*depth-.167*fissure*fissure+.13*q-.81*cleft+.20*bank;
    H[k]=relief;
    const growth=sat(5.3*(.4*wet+.29*q+.33*oil+.24*s+.19*chip-.084));
    const lichen=growth*sat(.62+chip+strand*.41+thread*.39-.54*depth);
    // Pigment follows the fibres and weathering, never the height gradient.
    // Cavity visibility goes into the red channel, not burnt into the albedo.
    const clay=211+59*broad+45*plate+41*strand+38*thread+28*chip+26*s+21*pore-32*depth-52*cleft+14*bank;
    const warm=.69*broad+.32*s-.57*oil;
    pix.data.set([clay-25*lichen+23*warm,clay+31*lichen,clay-19*lichen-31*warm,255],4*k);
    // The packed channels store cavity visibility, roughness and moss.
    roughness[k*4]=255*sat(1-.47*depth-.115*fissure-.55*cleft);
    roughness[k*4+2]=255*lichen;
  }
  const pix={data:new Uint8ClampedArray(4*N*N)},norm={data:new Uint8ClampedArray(4*N*N)};
  for(let j=0;j<N;j++)for(let i=0;i<N;i++){
    const x=i/N,y=j/N,k=i+j*N;
    const q=noise(x,y,8,8), s=noise(x,y,32,32);
    if(bark){grain(x,y,k,q,s);continue}
    const u=x+.1*q+.014*s,v=y+.024*noise(x,y,8,16);
    const a=noise(u,v,4,4),b=noise(u,v,16,8),d=noise(u,v,128,128);
    const crack=pow(max(0,1-abs(a+.3*b)*12),2);
    const val=.43*a+.29*b+.15*d+.26*q+.24*s+.17*(R()-.5)-.34*crack;
    H[k]=val;
    const base=196+65*a+39*b+41*d+38*s+25*q+(R()-.5)*25;
    roughness[k*4]=255*(1-.27*crack);
    pix.data.set([base,base+5*q,base-24*s,255],k*4);
  }
  for(let j=0;j<N;j++)for(let i=0;i<N;i++){
    const k=j*N+i;
    const dx=2*(H[j*N+((i-1)&(N-1))]-H[j*N+((i+1)&(N-1))]);
    const dy=2*(H[((j+1)&(N-1))*N+i]-H[((j-1)&(N-1))*N+i]);
    const l=127/sqrt(dx*dx+dy*dy+1);
    norm.data.set([128+dx*l,128+dy*l,128+l,255],4*k);
    // Horizon samples at two radii. Both edges wrap exactly like the normals.
    const rim=r=>.25*(H[j*N+((i-r)&(N-1))]+H[j*N+((i+r)&(N-1))]+
        H[((j-r)&(N-1))*N+i]+H[((j+r)&(N-1))*N+i]);
    const hollow=sat(.76*rim(3)+.44*rim(11)-1.20*H[k]);
    roughness[k*4]*=1-.76*hollow;
    const grain=255*sat(.868-.34*H[k]+.11*abs(dx)+.17*hollow);
    roughness[k*4+1]=grain;roughness[k*4+3]=255;
  }
  const map=new T.DataTexture(new Uint8Array(pix.data.buffer),N,N);
  const normalMap=new T.DataTexture(new Uint8Array(norm.data.buffer),N,N);
  const roughnessMap=new T.DataTexture(roughness,N,N);
  map.colorSpace=T.SRGBColorSpace;
  for(const t of [map,normalMap,roughnessMap]){
    t.wrapS=t.wrapT=T.RepeatWrapping;t.flipY=true;
    t.anisotropy=2;t.generateMipmaps=true;
    t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.needsUpdate=true;
  }
  return {map,normalMap,roughnessMap};
}
// A branch spray and a forest-floor atlas. Individual leaflets, midribs and
// gaps are drawn at native texture resolution, never fetched remotely.
const leafTiles=new Map();
function spray(season,ground=false){
  if(typeof document==='undefined')return null; // Headless geometry probes
  const key=Number(ground)+2*Number(season===3);
  if(!leafTiles.has(key))leafTiles.set(key,makeSpray(season,ground));
  return leafTiles.get(key).clone();
}
function makeSpray(season,ground){
  const g=canvas(512,512), R=rnd(ground?87:43), snow=season===3;
  const gray=v=>'rgb('+v+','+v+','+v+')';
  function leaf(x,y,a,len,width,lum){
    g.save();g.translate(x,y);g.rotate(a);g.fillStyle=gray(lum);
    g.beginPath();g.moveTo(0,0);g.bezierCurveTo(len*.3,-width,len*.65,-width,len,0);
    g.bezierCurveTo(len*.8,width,len*.32,width,0,0);g.fill();
    if(len>9){
      g.fillStyle=gray(lum*.72);g.beginPath();g.moveTo(0,0);g.lineTo(len,0);
      g.bezierCurveTo(len*.8,width,len*.32,width,0,0);g.fill();
    }
    g.restore();
  }
  function line(x,y,u,v,width,lum){
    g.strokeStyle=gray(lum);g.lineWidth=width;g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.stroke();
  }
  if(!ground){
    // Unequal, forked sprays. Small clear gaps survive at the rim, whereas
    // crossings near the woody centre hold their shape in the lower mip levels.
    const forks=[[71,172],[154,78],[239,121],[337,57],[416,162],
      [354,255],[453,303],[311,351],[182,411],[111,312],[212,223],[270,297]];
    for(const [tx,ty] of forks){
      const mx=243+(tx-243)*.56+R()*40-20,my=290+(ty-290)*.54+R()*40-20;
      line(243,290,mx,my,4,62);
      line(mx,my,tx,ty,2,94);
      for(let k=0;k<10;k++){
        const u=.18+R()*.86, a=TAU*R(),r=R()*58;
        const x=mx+(tx-mx)*u+cos(a)*r,y=my+(ty-my)*u+sin(a)*r;
        line(mx+(tx-mx)*u,my+(ty-my)*u,x,y,1.3,105);
        const key=168+R()*90+(233-y)*.23;
        for(let j=0;j<8;j++){
          const t=R()*TAU,xx=x+cos(t)*R()*39,yy=y+sin(t)*R()*36;
          line(x,y,xx,yy,1,120);
          for(let u=0;u<5;u++)leaf(xx+R()*13-7,yy+R()*16-8,t+R()*4-2,
            6+R()*13,(snow?6:2.2)+R()*3,key+R()*72-27);
        }
      }
    }
  } else {
    // Lower half is a tuft of ribbon grass, upper two quadrants are an
    // arching fern and a lanceolate understory plant.
    for(let k=0;k<120;k++){
      const x=58+R()*392,dx=R()*106-53,h=42+R()*192;
      g.beginPath();g.moveTo(x-3,512); g.quadraticCurveTo(x,512-h*.92,x+dx,512-h);
      g.quadraticCurveTo(x+5,512-h*.92,x+4,512);g.fillStyle=gray(105+R()*145);g.fill();
    }
    for(let k=0;k<9;k++){
      const xx=(k-4)*28, h=108+R()*55+68*(1-abs(xx)/120);
      for(let j=0;j<24;j++){
        const q=j/24, b=q+1/24, x=128+xx*q,y=256-h*(1.62*q-.62*q*q);
        const a=Math.atan2(-h*(1.62-1.24*q),xx);
        line(x,y,128+xx*b,256-h*(1.62*b-.62*b*b),2-q,196);
        if(j<4)continue;
        for(let s of [-1,1])leaf(x,y,a+s*1.11,3+19*sin(q*PI),2.7,133+R()*118);
      }
    }
    for(let k=0;k<26;k++){
      const a=-PI/2+R()*2.56-1.28;
      const l=min(205+R()*40,113/abs(cos(a)))*(.5+R()*.5);
      leaf(384,255,a,l,l*.12,136+R()*128);
    }
  }
  return texture(g);
}

// Grow native buffers by cell. No boxed JS number arrays for an entire
// forest; a season swap should never retain both a staging mesh and its copy.
class Batch {
  count=0; size=0; used=0;
  put(p,n,c,u,v){
    if(this.count===this.size){
      this.size=this.size?Math.ceil(this.size*1.48):96;
      const grow=(old,k)=>{
        const a=new Float32Array(this.size*k);
        if(old)a.set(old);
        return a;
      };
      this.p=grow(this.p,3);this.n=grow(this.n,3);this.c=grow(this.c,3);this.uv=grow(this.uv,2);
    }
    const i=3*this.count,j=2*this.count++;
    this.p[i]=p.x;this.p[i+1]=p.y;this.p[i+2]=p.z;
    this.n[i]=n.x;this.n[i+1]=n.y;this.n[i+2]=n.z;
    this.c[i]=c.r;this.c[i+1]=c.g;this.c[i+2]=c.b;
    this.uv[j]=u;this.uv[j+1]=v;
  }
  tri(a,b,c){
    if(!this.idx||this.used===this.idx.length||(this.idx.BYTES_PER_ELEMENT===2&&Math.max(a,b,c)>=65535)){
      const Type=this.size>=65535?Uint32Array:Uint16Array;
      const next=new Type(this.idx?Math.ceil(this.used*.5)*3:384);
      if(this.idx)next.set(this.idx);
      this.idx=next;
    }
    this.idx[this.used++]=a;this.idx[this.used++]=b;this.idx[this.used++]=c;
  }
  quad(a,b,c,d){this.tri(a,b,c);this.tri(a,c,d)}
  emit(root,mat,shadow,label){
    if(!this.count)return;
    const g=new T.BufferGeometry();
    for(const [name,src,size] of [['position',this.p,3],['normal',this.n,3],['color',this.c,3],['uv',this.uv,2]])
      g.setAttribute(name,new T.BufferAttribute(src.slice(0,this.count*size),size));
    g.setIndex(new T.BufferAttribute(this.idx.slice(0,this.used),1));
    const m=new T.Mesh(g,mat);m.name=label;
    m.castShadow=shadow;m.receiveShadow=true;root.add(m);
    this.p=this.n=this.c=this.uv=this.idx=null;
  }
}
const UP=vec(0,1,0);
function card(batch,origin,angle,width,height,tilt,col,vbox=[0,0,1,1],base=.4){
  const sx=cos(angle),sz=sin(angle), c=cos(tilt),s=sin(tilt);
  const axis=vec(sx,0,sz).multiplyScalar(width/2), d=vec(sz*s,c,-sx*s).multiplyScalar(height);
  const l=vec(-sz*c,s,sx*c).normalize(),p=origin.clone().sub(axis),q=origin.clone().add(axis);
  const k=batch.count,[u,v,U,V]=vbox;
  const dark=col.clone().multiplyScalar(base);
  batch.put(p,l,dark,u,v);batch.put(q,l,dark,U,v);
  batch.put(q.add(d),l,col,U,V);batch.put(p.add(d),l,col,u,V);
  batch.quad(k,k+1,k+2,k+3);
}
// Fold the spray around a central rib. Tail and sunward outer tips have
// different normals; this prevents hard flat highlights on whole tree crowns.
function bough(batch,o,a,w,h,tilt,c,flip){
  const x=cos(a),z=sin(a),ct=cos(tilt),st=sin(tilt);
  const e=vec(x,0,z),d=vec(z*st,ct,-x*st),n=vec(-z*ct,st,x*ct);
  const k=batch.count;
  const q=(i,j,bulge,gain)=>{
    const p=o.clone().addScaledVector(e,i*w).addScaledVector(d,j*h).addScaledVector(n,bulge*w);
    const nor=n.clone().addScaledVector(e,i*1.24).addScaledVector(d,j*1.64).normalize();
    batch.put(p,nor,c.clone().multiplyScalar(gain),.5+i*flip,.5+j);
  };
  q(-.5,-.5,-.03,.52);q(.5,-.5,-.08,.61);
  q(.5,.5,.015,1.23);q(-.5,.5,-.06,1.06);q(0,0,.125,.77);
  for(let i=0;i<4;i++)batch.tri(k+i,k+(i+1)%4,k+4);
}
// Large sprays read as blades viewed edge-on, especially on the tower
// approach. Wrap six unequal leaf fans over a lifted central leader. The
// shared UVs describe a single crown and the rim breaks up its silhouette.
function crownWhorl(batch,p,a,w,h,tilt,col,phase){
  const k=batch.count,x=cos(a),z=sin(a),ca=cos(tilt),sa=sin(tilt);
  const e=vec(x,0,z),d=vec(z*sa,ca,-x*sa),n=vec(-z*ca,sa,x*ca);
  const put=(i,j,r,gain)=>{
    const pt=p.clone().addScaledVector(e,i*w).addScaledVector(d,j*h).addScaledVector(n,r*w);
    const nor=n.clone().addScaledVector(e,i*1.77).addScaledVector(d,j*1.83).normalize();
    batch.put(pt,nor,col.clone().multiplyScalar(gain),sat(.5+i),sat(.5+j));
  };
  // A high, asymmetric leader and alternately cupped tips give each
  // spray a different profile without lowering the route-side canopy.
  put(.16*cos(phase),.13*sin(phase),.182+.047*cos(phase*3),1.12);
  for(let i=0;i<6;i++){
    const t=i*PI/3+phase,flute=sin(phase*3.67+i*2.4);
    const radius=.54+.052*flute;
    put(radius*cos(t),radius*sin(t),-.024+.082*flute+.102*(.5+.5*cos(3*t+phase)),.71+.23*sin(t)+.19*flute);
    batch.tri(k,k+1+i,k+1+(i+1)%6);
  }
}
const palette=[
  {wood:0x665a48,moss:0x697f35,leaf:[0x778b3d,0x5a7836,0xa6b94c,0x426543,0x7b9547],stone:0x77736a},
  {wood:0x4d4840,moss:0x426749,leaf:[0x3c704f,0x427447,0x618947,0x2f5945,0x508656],stone:0x515754},
  {wood:0x65472e,moss:0x81602c,leaf:[0xb47720,0xcf7424,0xc69833,0x9d471c,0xa7a053],stone:0x817261},
  {wood:0x514a43,moss:0xe5ecf3,leaf:[0x879898,0xcad5de,0xd7e0e9,0x748583,0xb9c9d0],stone:0x64615c}
];
// Radially fluted, tapered sweep. Radii are real metres, texture scale is
// carried by cumulative length rather than stretching a texture to fit.
function sweep(batch,points,radii,sides,col,moss,snow,phase){
  let across=vec(1,0,0),distance=0;
  const repeats=max(1,Math.round(TAU*max(radii[0]*.76,radii[1])/1.61));
  const spacing=1.72+.33*sin(phase*5),depth=.34+.13*cos(phase);
  for(let j=0;j<points.length;j++){
    const start=batch.count;
    const p=points[j], a=points[max(0,j-1)],b=points[min(points.length-1,j+1)];
    const axis=b.clone().sub(a).normalize();
    if(j===0&&abs(axis.x)>.88)across=vec(0,0,1);
    across.addScaledVector(axis,-axis.dot(across)).normalize();
    const next=axis.clone().cross(across);
    const dr=(radii[max(0,j-1)]-radii[min(points.length-1,j+1)])/max(.001,a.distanceTo(b));
    if(j>0)distance+=p.distanceTo(a);
    for(let k=0;k<=sides;k++){
      const t=k*TAU/sides,spin=t+.044*j;
      const relief=sat((radii[j]-.22)*1.3);
      const normal=across.clone().multiplyScalar(cos(spin)).addScaledVector(next,sin(spin));
      const ridge=.11*sin(3*t+phase+j*.14)+.057*sin(7*t+phase)+.027*cos(12*t-j*.17);
      const heel=.07*cos(t*5+phase+.19*j)*sat((5-j)/4)*relief;
      const v=ridge+heel;
      const pos=p.clone().addScaledVector(normal,radii[j]*(1+v));
      // Rotate normals into the flutes, strongest on the heavy buttressed
      // trunks. A low grazing sun can then pick up each individual fold.
      const slope=relief*(.33*cos(3*t+phase+j*.14)+.37*cos(7*t+phase)-.235*sin(12*t-j*.17)-.27*sin(t*5+phase+.19*j)*sat((5-j)/4));
      normal.addScaledVector(across,slope*sin(spin)).addScaledVector(next,-slope*cos(spin));
      normal.addScaledVector(axis,dr).normalize();
      const damp=relief*sat((6-j)/5)*(.27+.19*sin(t*3+phase)+.22*cos(t*8+phase+j*.82));
      const mask=sat((normal.y+.2*sin(t*5+j*.62)+(snow?0:damp)-(snow?.19:.12))*1.72);
      const tint=col.clone().multiplyScalar((1+v*1.18+.099*cos(t*3+j*.11))*(1+.08*sin(4*t+phase+j*.34)))
        .lerp(moss,mask*(snow?1:.59+.19*sin(t*4+j*1.3+phase))).multiplyScalar(.73+.27*sat(j*.43));
      // Keep integer winding at the seam. Use independent offsets across
      // and along the trunk so that no two rings expose the same tile.
      let warp=0,drift=0;
      if(relief>0){
        warp=relief*(.092*sin(phase+3*t+.69*j)+.049*cos(8*t-.81*j+phase));
        drift=relief*(.196*sin(phase+5*t+.52*j)+.129*cos(t*3-phase-.28*j));
        const drag=relief*depth*sin(4*t+phase-.21*j);
        const band=.16*sin(phase*2.41+distance*.8+t*2)+.074*cos(t*7+distance*.15);
        tint.multiplyScalar(1+.21*drag+band*relief);
        drift+=band*.66;
      }
      batch.put(pos,normal,tint,repeats*k/sides+phase+warp,distance/spacing+phase*.83+drift);
      if(j&&k<sides){
        const q=start+k;
        batch.quad(q-sides-1,q-sides,q+1,q);
      }
    }
  }
}
function rock(batch,x,y,z,r,h,angle,R,pal,snow){
  const color=rgb(pal.stone,.52+R()*.45),green=rgb(pal.moss),m=R()*.37+.52,jitter=R()*4;
  const steps=r>.9?10:6,layers=r>.9?5:3;
  const c=cos(angle),s=sin(angle);
  for(let j=0;j<=layers;j++){
    const a=PI*(.5-j/layers),cosA=cos(a),sinA=sin(a);
    const ring=batch.count;
    for(let k=0;k<=steps;k++){
      const t=k*TAU/steps;
      const bulge=1+.16*sin(t*3+jitter)+.087*sin(t*4+a+jitter);
      const dx=cos(t)*cosA*bulge,dz=sin(t)*cosA*bulge*m;
      const p=vec(x+r*(dx*c-dz*s), y+h*(sinA+.2*dx-.12*dz+.11*cosA*sin(t*5)),z+r*(dz*c+dx*s));
      const n=vec(dx*c-dz*s/(m*m),sinA*r/h,dz*c/(m*m)+dx*s).normalize();
      const factor=sat((n.y-.31+.26*sin(t*3+jitter))*2.5);
      const tint=color.clone().lerp(green,factor*(snow?1:.74)).multiplyScalar(.68+.32*sinA);
      batch.put(p,n,tint,(dx+dz*.65)*r/2,(dz+sinA*.72)*r/2);
      if(j&&k<steps){
        const q=ring+k;
        if(j>1)batch.tri(q-steps-1,q-steps,q+1);
        if(j<layers)batch.tri(q-steps-1,q+1,q);
      }
    }
  }
}
function segmentDistance(x,z,[a,b,c,d]){
  const dx=c-a,dz=d-b;
  const u=sat(((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz));
  return hypot(a+u*dx-x,b+u*dz-z);
}
const sight=[
 [-88,116,-88,84],[-92,32,-92,16],[-56,-23,-46,-35],[-7,9,-17,-12],
 [31,67,38,52],[28,16,52,9.2],[40,28,50,11],[55.5,-15,56,-30],[44,-27,44,-66]
];
const cameraClear=(x,z)=>min(...sight.map(s=>segmentDistance(x,z,s)))-3.25;

export function grove(scene,ctx){
  const {height,season,wet,clear}=ctx;
  // Optional portrait stations. The full episode never passes this filter.
  const nearSet=ctx.nearSet || (()=>true);
  // The 10 m return ring has a dry apron for six performers. Keep the root
  // system out of the shelter, the clothesline and the line of march.
  const campFree=(x,z)=>hypot(x+88,z-101)>6.9 &&
    !(z<103&&z>93&&x>-84&&x<-76) && !(z<102&&z>98&&x<-92&&x>-98);
  const root=new T.Group();root.name='四季林冠 · 乔木与林下层';scene.add(root);
  const pal=palette[season], snow=season===3;
  const moss=rgb(pal.moss);
  const wood=new T.MeshStandardMaterial({...surface(true),vertexColors:true,
    normalScale:new T.Vector2(1.88,1.24),roughness:season===1?.57:.95});
  wood.aoMap=wood.roughnessMap;wood.aoMapIntensity=1;
  wood.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader
      .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
        #ifdef USE_ROUGHNESSMAP
        diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.84,1.27,.79),texelRoughness.b);
        roughnessFactor=mix(roughnessFactor,.94,texelRoughness.b);
        #endif`);
  };
  const stone=new T.MeshStandardMaterial({...surface(false),vertexColors:true,
    normalScale:new T.Vector2(.90,.90),roughness:season===1?.52:.96});
  stone.aoMap=stone.roughnessMap;stone.aoMapIntensity=.80;
  const foliage=ground=>new T.MeshLambertMaterial({
    vertexColors:true,map:spray(season,ground),side:T.DoubleSide,alphaTest:ground?.34:.29,
    shadowSide:T.DoubleSide
  });
  const leaves=foliage(false),meadow=foliage(true);
  // Approximate the diffuse daylight transmitted through leaf backs.
  leaves.onBeforeCompile=shader=>{
    // A small negative mip bias keeps holes between leaflets at middle
    // distances. Restore contrast in the lower mip levels without a second
    // alpha texture lookup on every overlapping leaf layer.
    shader.fragmentShader=shader.fragmentShader
      .replace('#include <map_fragment>',`
       #ifdef USE_MAP
       vec4 sprayColor=texture2D(map,vMapUv,-.99);
       sprayColor.rgb*=.77+.31*sprayColor.g;
       diffuseColor*=sprayColor;
       #endif`)
      .replace('#include <opaque_fragment>',
      `float backSun=pow(max(0.,dot(normalize(vViewPosition),mat3(viewMatrix)*normalize(vec3(-32.,-62.,31.)))),3.);
       vec3 scatter=sqrt(max(diffuseColor.rgb,vec3(0.)));
       outgoingLight += scatter * backSun * vec3(.135,.118,.037);
       #include <opaque_fragment>`);
  };
  // A compound understory shoot. Each alternating leaf has a rolled spine,
  // shaded underside and a tapered petiole, with a 6–18 cm blade. Geometry
  // is confined to stems within a few metres of the principal viewpoints.
  const blades=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
  function sprig(batch,p,a,len,drop,col,F){
    const side=vec(-sin(a),0,cos(a)),axis=vec(cos(a),drop,sin(a)).normalize();
    const up=side.clone().cross(axis).normalize(),k=batch.count;
    const w=len*(.17+F()*.21), twist=F()*.8-.4;
    const put=(x,y,z,gain)=>{
      const point=p.clone().addScaledVector(axis,len*x).addScaledVector(side,w*y).addScaledVector(up,w*(z+twist*y));
      const n=up.clone().addScaledVector(axis,x-.5).addScaledVector(side,y*.72-twist).normalize();
      batch.put(point,n,col.clone().multiplyScalar(gain),0,0);
    };
    put(0,0,0,.39);put(.32,1,.17,.74);put(.74,.58,.22,.92);put(1,0,-.32,1.23);
    put(.68,-.73,.1,.84);put(.26,-1,.14,.6);put(.44,0,.61,1.09);
    for(let j=0;j<6;j++)batch.tri(k+j,k+6,k+(j+1)%6);
  }
  const cells=new Map();
  function cell(x,z){
    const key=Math.floor((x+150)/38)+':'+Math.floor((z+150)/38);
    if(!cells.has(key))cells.set(key,{limb:new Batch(),canopy:new Batch(),rock:new Batch(),floor:new Batch(),ivy:new Batch()});
    return cells.get(key);
  }
  // Read the shared position stream, including raised river banks. A
  // stand-alone grove has no terrain mesh and uses the surveyed floor.
  const grid=scene.getObjectByName('Valley · 0.8 m grid')?.geometry.attributes.position;
  function soil(x,z){
    if(!grid)return height(x,z);
    const u=(x+160)/.8,v=(z+160)/.8,i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j,k=j*401+i;
    const e=grid.getY(k+1),s=grid.getY(k+401);
    return a+b<1?grid.getY(k)*(1-a-b)+a*e+b*s:grid.getY(k+402)*(a+b-1)+(1-b)*e+(1-a)*s;
  }
  // A steep bank can expose one edge of the open bottom ring while its
  // centre is metres underground. The signed gap is linear inside each
  // terrain triangle. Test all three families of edges, then lower only
  // the buried ring. All above-ground stem and branch anchors stay put.
  function seat(batch,first,sides){
    const p=batch.p;
    let sink=0;
    for(let i=3*first;i<3*(first+sides);i+=3){
      const x=p[i],y=p[i+1],z=p[i+2],dx=p[i+3]-x,dy=p[i+4]-y,dz=p[i+5]-z;
      const probe=t=>{sink=max(sink,y+t*dy-soil(x+t*dx,z+t*dz)+.13)};
      probe(0);
      if(!grid)continue;
      const cross=(a,d)=>{
        for(let m=Math.floor(min(a,a+d)/.8)+1;m*.8<max(a,a+d);m++)probe((m*.8-a)/d);
      };
      cross(x,dx);cross(z,dz);cross(x+z,dx+dz);
    }
    if(sink>0)for(let i=first;i<=first+sides;i++)p[3*i+1]-=sink;
  }
  function tree(x,z,h,r,quality,seed,arch=0){
    if(!nearSet(x,z))return;
    const R=rnd(seed),y=height(x,z),{limb,canopy}=cell(x,z);
    const fiber=rnd(seed^77313);
    const tint=rgb(pal.wood,.74+R()*.52);
    const paint=rgb(pal.leaf[Math.floor(R()*5)],.85+R()*.35);
    const trunk=(points,radii,sides)=>sweep(limb,points,radii,sides,tint,moss,snow,R()*3);
    const leanAngle=TAU*R(),lean=(R()*.18+.027)*h;
    const bendAngle=leanAngle+.91+fiber()*1.3,bendAmp=h*(.016+fiber()*.042);
    const close=quality===2&&(hypot(x+88,z-101)<22||hypot(x+92,z-24)<18||hypot(x-44,z-56)<17);
    // Secondary motion travels along the trunk and continues into each
    // branch origin. Keep the stump fixed in the surveyed planting plan.
    const bow=close?r*.24:r*.097;
    const arc=a=>bow*sin(18*a)*sin(PI*a+.13);
    const at=(a,l=sin(a*PI*.53))=>vec(
      x+lean*cos(leanAngle)*l+bendAmp*cos(bendAngle)*sin(5.7*a)+r*sin(a*8)*.38+arc(a),y+a*h,
      z+lean*sin(leanAngle)*l+bendAmp*sin(bendAngle)*sin(5.7*a)+.35*r*(cos(a*11)-1)-.62*arc(a));
    const low=quality===0, hero=quality===2;
    const heights=low?[-.09,.038,.31,.65,1]:[-.09,0,.046,.116,.26,.41,.57,.73,.87,1];
    const main=heights.map(f=>at(f));
    main[0].set(x,y-max(2.4,r*2.2),z);
    const bank=low&&((abs(x-rx(z))<21&&abs(z)<83)||cameraClear(x,z)<8);
    const mainStart=limb.count,sides=close?36:hero?24:bank?13:low?5:9;
    trunk(main,(low?[1.63,1.18,.79,.46,.06]:[1.68,1.48,1.17,1.03,.9,.78,.64,.48,.28,.04]).map(v=>v*r),sides);
    seat(limb,mainStart,sides);
    if(bank){
      // Roots on the far bank are visible in low-angle views from the
      // water. Run the longest toe down the local fall line. Its own
      // random stream keeps the tree skeleton and foliage unchanged.
      const F=rnd(seed^906917);
      const downhill=Math.atan2(soil(x,z-r)-soil(x,z+r),soil(x-r,z)-soil(x+r,z));
      for(let j=0;j<6;j++){
        const a=downhill+j*TAU/6+(F()-.5)*.43,bend=(F()-.5)*.52;
        const reach=r*(2.54+F()*1.03+.51*cos(a-downhill));
        const points=[at(2.21*r/h)];
        for(const u of [0,.25,.53,.81,1]){
          const d=r*1.04+(reach-r*1.04)*u,angle=a+bend*u;
          const xx=x+cos(angle)*d,zz=z+sin(angle)*d;
          if(wet(xx,zz)||clear(xx,zz)<r*.58+.42)break;
          const gy=soil(xx,zz);
          if(abs(gy-y)>2.7||u>0&&abs(gy-points.at(-1).y)>2.2*r)break;
          const lift=[.92,.37,.14,-.03,-.32][points.length-1];
          points.push(vec(xx,gy+lift*r,zz));
        }
        if(points.length!==6)continue;
        points[1].lerp(at(1.2*r/h),.11);
        const rootColor=tint.clone().lerp(moss,F()*.22);
        sweep(limb,points,[.24,.47,.39,.27,.16,.026].map(v=>v*r),7,rootColor,moss,snow,F()*TAU);
      }
    }
    if(!low){
      const count=hero?11:5;
      function rootFree(u,v,margin){
        if(wet(u,v))return false;
        if(arch)return abs(u+88)>6.56+margin&&campFree(u,v);
        return clear(u,v)>.22+margin;
      }
      for(let j=0;j<count;j++){
        const a=TAU*(j+R()*.56)/count,reach=(2.64+R()*2.15)*r*(arch?.78:1);
        const bend=R()-.5,points=[];
        let scale=1;
        for(let k=1;k<=5;k++){
          const d=reach*k/5,theta=a+bend*k*.2,xx=x+cos(theta)*d,zz=z+sin(theta)*d;
          if(!rootFree(xx,zz,r*(.52-.074*k))||abs(height(xx,zz)-y)>2.9){scale=(k-1)*.2;break}
        }
        if(scale*reach<1.42*r)continue;
        for(const u of [0,.18,.35,.6,.78,1]){
          const d=(.47*r+(reach*scale-.47*r)*u),xx=x+cos(a+bend*u)*d,zz=z+sin(a+bend*u)*d;
          const gy=height(xx,zz),yy=gy+r*([1.9,.9,.34,.085,-.05,-.32][points.length]);
          points.push(vec(xx,yy,zz));
        }
        points[0]=at(1.88*r/h);
        points[1].lerp(at(.96*r/h),.15);
        trunk(points,[.34,.58,.48,.35,.22,.06].map(v=>v*r),hero?8:5);
        if(hero){
          // Finer, divergent feeder roots follow the ground before sinking in.
          // Keep the random stream separate from the parent tree skeleton.
          for(let side of [-1,1]){
            const axis=a+bend*.65+side*(.23+fiber()*.83),length=r*(.83+fiber()*.8);
            const from=points[2],sx=from.x,sz=from.z;
            const branch=[from.clone()];
            for(const u of [.21,.48,.79,1]){
              const d=u*length;
              const xx=sx+cos(axis+.2*sin(u*6))*d,zz=sz+sin(axis+.2*sin(u*6))*d;
              if(!rootFree(xx,zz,.16))break;
              const gy=height(xx,zz);
              if(abs(gy-from.y)>1.7*r)break;
              const lift=.28*pow(1-u,2)+.07*sin(u*5)-.07*u;
              branch.push(vec(xx,gy+lift*r,zz));
            }
            if(branch.length===5)sweep(limb,branch,[.24,.17,.125,.075,.012].map(v=>v*r),
              6,tint.clone().multiplyScalar(.72),moss,snow,fiber()*3);
          }
          if(arch){
            // Moss and polypody settle into grooves on the upper face.
            const floor=cell(x,z).floor;
            for(let k=0;k<17;k++){
              const u=1.1+2.85*fiber(),i=Math.floor(u),t=u-i;
              const pos=points[i].clone().lerp(points[i+1],t);
              const breadth=(.63-u*.102)*r, lateral=(fiber()-.5)*1.5;
              pos.x+=sin(a)*lateral*breadth; pos.z-=cos(a)*lateral*breadth;
              pos.y+=breadth*(.76-lateral*lateral*.48);
              const h=.24+.45*fiber(),th=fiber()*TAU;
              const hue=paint.clone().lerp(moss,.5).multiplyScalar(1+fiber()*.9);
              card(floor,pos,th,h*1.15,h*(snow?.52:1),.6,hue,[.005,.504,.494,.996],.28);
              card(floor,pos,th+1.94,h,h*.77,.84,hue,[.005,.504,.494,.996],.2);
            }
          }
        }
      }
    }
    if(hero){
      // Keep the climbing vine in contact by interpolating the same two
      // fluted rings as the trunk. Avoid floating foliage at sharp bends.
      const F=rnd(seed^51539),leafRand=rnd(seed^34375),{ivy}=cell(x,z);
      const ring=sides+1,stem=mainStart;
      const vertex=(k,j)=>{
        const p=3*(stem+j*ring+((k%sides)+sides)%sides);
        return vec(limb.p[p],limb.p[p+1],limb.p[p+2]);
      };
      function onStem(u,v){
        u*=sides/24;
        const k=Math.floor(u),j=Math.floor(v),x=u-k,y=v-j;
        const a=vertex(k,j),b=vertex(k+1,j+1);
        if(x>y)return a.multiplyScalar(1-x).addScaledVector(vertex(k+1,j),x-y).addScaledVector(b,y);
        return a.multiplyScalar(1-y).addScaledVector(vertex(k,j+1),y-x).addScaledVector(b,x);
      }
      if(close){
        // Raised bark scales: their boundaries are sampled on the actual
        // trunk triangles. The lip is 1–3 cm high and breaks the silhouette
        // where the bark has begun to lift. Vary individual plate length
        // in metres rather than magnifying the pattern on the larger trees.
        const S=rnd(seed^171601),floor=cell(x,z).floor;
        const eye=x>0?[31,67]:z>55?[-88,115]:[-92,31];
        const toward=-Math.atan2(eye[1]-z,eye[0]-x)*24/TAU;
        const level=metres=>{
          const f=metres/h;
          let j=1;while(j<8&&heights[j+1]<f)j++;
          return j+(f-heights[j])/(heights[j+1]-heights[j]);
        };
        const lowMoss=moss.clone().multiplyScalar(.85);
        for(let j=0;j<(arch?34:21);j++){
          const base=toward+(S()-.5)*(j%4?10:24);
          const line=rnd(seed^j*3389);
          const width=(.043+.077*S())*24/(TAU*r),tone=tint.clone().multiplyScalar(.72+.37*S());
          let bottom=.04+S()**2.1*4.67;
          const axis=t=>base+.27*sin(t*1.67+j)+.088*cos(t*2.1-j*3);
          for(let i=0;i<5&&bottom<6.6;i++){
            const length=.28+.73*line(),top=bottom+length,lift=.008+.023*line();
            const mossy=sat((1-bottom*.63)*(.34+line()));
            const pigment=tone.clone().lerp(lowMoss,mossy*.68);
            const k=limb.count;
            const chip=rnd(seed^j*54319^i*27349);
            const skew=chip()-.5,flake=chip()*.6+.54;
            const point=(x,y,bulge,gain)=>{
              const metres=bottom+length*y,uu=axis(metres)+width*(x*flake+skew*(y-.5)),vv=level(metres);
              const p=onStem(uu,vv),a=onStem(uu+.04,vv).sub(p).normalize(),b=onStem(uu,vv+.04).sub(p);
              const n=a.clone().cross(b).normalize();
              p.addScaledVector(n,bulge*lift);
              n.addScaledVector(a,.69*x).normalize();
              limb.put(p,n,pigment.clone().multiplyScalar(gain),uu*.38,metres/1.95);
            };
            point(-.13,0,-.58,.69);point(.41,.08+.31*chip(),-.11,.82);point(.45,.61+.28*chip(),.06,.94);
            point(.11,1,-.42,.79);point(-.39,.58+.33*chip(),.19,1.08);point(-.54,.13+.3*chip(),-.27,.76);
            point(.027,.39+.18*chip(),1,1.16);
            for(let m=0;m<6;m++)limb.tri(k+m,k+(m+1)%6,k+6);
            bottom=top+.012+.061*line();
          }
          // Buttress ridges rise out of the forest floor and taper back
          // into the same fluted bark surface. The side with less sun holds
          // small colonies of moss and epiphytic fern.
          if(j%3)continue;
          const crest=[],radii=[],span=1.7+S()*3.29;
          for(let k=0;k<=10;k++){
            const u=k/10,t=u*span,p=onStem(axis(t),level(t));
            const w=(.033+.046*line())*r*(1-u*.87);
            crest.push(p);radii.push(w);
            if(k>=5)continue;
            const az=-axis(t)*TAU/24,size=.22+line()*.24,gain=.64+line();
            // Retraction of fronds must not advance or rewind the stem seed.
            if(snow&&k>1)continue;
            const hue=paint.clone().lerp(lowMoss,.68).multiplyScalar(gain);
            card(floor,p,az+PI*.5,size,size*.82,.96,hue,[.005,.505,.496,.996],.19);
          }
          crest[0].y-=.48;
          sweep(limb,crest,radii,5,tint.clone().multiplyScalar(.74),moss,snow,S()*3);
        }
      }
      for(let j=0;j<(arch?6:2);j++){
        const pts=[],radii=[],side=j%2?-1:1;
        const base=arch?(arch>0?22:14)+F()*3:j*8+F()*7;
        const high=2.4+F()*2.34,L=arch?23:16;
        const shoot=rnd(seed^j*149963^98243),knot=rnd(seed^j*11393^47107);
        for(let k=0;k<=L;k++){
          const t=(k===0||k===L?k:k+.49*(knot()-.5))/L,ang=base+side*(3*t+.46*sin(10*t+j)+.2*sin(22*t));
          const u=.86+high*t,p=onStem(ang,u);
          pts.push(p);radii.push(.01+.033*(1-t)*r);
          if(k<2||k===L||snow&&k%4)continue;
          const col=paint.clone().lerp(moss,.3).multiplyScalar(.58+leafRand()*.94);
          // Unevenly spaced rosettes with drooping old leaves and upright
          // new growth. Keep their seed independent of the canopy.
          const flush=shoot(),count=flush<.24?0:flush<.56?2:5;
          for(let h=0;h<count;h++){
            const az=-ang*TAU/24+(shoot()-.5)*2.56;
            const start=p.clone().lerp(pts[k-1],shoot()*.52);
            start.addScaledVector(vec(cos(az),0,sin(az)),radii[k]*.62);
            const young=h>1?.35:-.74;
            sprig(ivy,start,az,.086+shoot()*.198,young+.96*(shoot()-.5),col,shoot);
          }
        }
        sweep(limb,pts,radii,4,tint.clone().multiplyScalar(.52),moss,snow,F());
      }
    }
    const rngEdge=rnd(seed^293051);
    const vigour=.72+.35*sin(x*.097+z*.139)*cos(x*.031-z*.07);
    // Prune upper branchlets at two small canopy gaps. Project the crown
    // onto the glade along the actual 32 : 62 : -31 directional light.
    function crownGap(p){
      if(p.x> -42||p.z< -5)return 1;
      const d=p.y-4,xx=p.x-d*32/62,zz=p.z+d*.5;
      return sat((min(hypot(xx+89,zz-101),hypot(xx+92,zz-24))-1.1)*.21)*.76+.24;
    }
    function crown(p,diam,k){
      const opening=crownGap(p),age=sat((p.y-y)/h);
      const breadth=diam*opening*(low?.97:.92)*(hero?.85:1);
      for(let j=0;j<k;j++){
        const a=j*2.41+R()*.68+.092*p.z, lean=.35+R()*1.18;
        const w=breadth*(.64+R()*.54), h=w*(.49+R()*.37);
        const ny=R()-.5;
        const centre=p.clone().add(vec(w*(R()-.5)*.73,ny*h*.35,w*(R()-.5)*.73));
        const fade=(.82+.88*ny+R()*.62)*(.56+.57*age)*(.65+.47*vigour);
        const col=paint.clone().lerp(rgb(pal.leaf[(j+Math.floor(p.y))%5]),.22+.24*ny)
          .multiplyScalar(fade*(.98+.14*sin(p.z*.64+p.x*.4)));
        if(w>3.1){
          const phase=rngEdge()*TAU;
          crownWhorl(canopy,centre,a,w,h,lean*.52+.66,col,phase);
          // Secondary upright branchlets intersect the horizontal spray
          // and break its long rim in profile. Never consume planting RNG.
          if(!low && (j===0 || (close && j===2)) && centre.y-y>4+w*.25){
            const th=a+phase, off=.23*w, tilt=.1+.47*abs(sin(phase));
            const tip=centre.clone().add(vec(off*cos(th),w*.074,off*sin(th)));
            bough(canopy,tip,th+1.1,w*.51,w*.36,tilt,col.clone().multiplyScalar(.89),-1);
          }
        }
        else bough(canopy,centre,a,w,h,lean,col,rngEdge()>.5?1:-1);
        if(hero&&j<2){
          const edge=centre.clone().add(vec(.28*w*cos(a),-.16*h,.28*w*sin(a)));
          bough(canopy,edge,a+1.72,w*.53,h*.46,lean*.67,col.clone().multiplyScalar(.83),-1);
        }
      }
    }
    // Repeated asymmetric side forks break the long bare lower trunk.
    // Use a separate stream to preserve the location of the upper canopy.
    if(!low&&(hero||x<0)){
      const F=rnd(seed^72118);
      for(let j=0;j<(hero?3:1);j++){
        const u=.25+.075*j+.043*F(),base=at(u);
        if(base.y-y<3.8)continue;
        const dir=leanAngle+j*2.28+.4*F(),across=vec(cos(dir),0,sin(dir)),side=vec(-sin(dir),0,cos(dir));
        const width=r+1.55+F()*1.83,thick=.28*r;
        const elbow=base.clone().addScaledVector(across,width*.53).addScaledVector(UP,.63+F()*.41);
        const fork=elbow.clone().addScaledVector(across,width*.26).addScaledVector(side,.43).addScaledVector(UP,.19);
        const tip=fork.clone().addScaledVector(across,width*.25).addScaledVector(UP,.68+F());
        sweep(limb,[base,elbow,fork,tip],[thick,.7*thick,.45*thick,.011],6,tint,moss,snow,F());
        for(let sign of [-1,1]){
          const p=sign===1?fork:elbow,q=p.clone().addScaledVector(side,sign*(.74+F())).addScaledVector(UP,.28+F());
          const end=q.clone().addScaledVector(across,.68+F()*.65).addScaledVector(UP,F()*.9);
          sweep(limb,[p,q,end],[thick*.48,thick*.27,.013],4,tint,moss,snow,F());
          for(let k=0;k<4;k++){
            const leaf=k===3?tip:end;
            const cap=clear(leaf.x,leaf.z)<1.7?max(.28,(leaf.y-height(leaf.x,leaf.z)-2.35)/.69):3;
            const h=min(cap,.78+F()*1.38);
            const hue=paint.clone().lerp(rgb(pal.leaf[k]),.48).multiplyScalar(.95+F()*.74);
            bough(canopy,leaf,dir+1.97*k,h*1.3,h,.35+F()*.96,hue,sign);
          }
        }
      }
    }
    const n=low?3:hero?9:5;
    for(let j=0;j<n;j++){
      const level=(low?.58:.31)+(.94-(low?.58:.31))*(j+.4*R())/n;
      const anchor=at(level),angle=leanAngle+j*2.399+R()*.8;
      const reach=h*(.14+.26*R())*(1.14-.58*level), rise=h*(.09+R()*.18);
      const bend=sin(seed*1.39+j)*.17,archHeight=.13*cos(seed*.053+j*7.1);
      const dir=vec(cos(angle),0,sin(angle)),right=vec(-sin(angle),0,cos(angle));
      const point=(f,a=0)=>anchor.clone().addScaledVector(dir,reach*f).addScaledVector(right,reach*(a+bend*sin(f*PI))).addScaledVector(UP,rise*(f+archHeight*sin(5.8*f)));
      const thick=r*(1.25-level)*.47;
      if(low)trunk([anchor,point(.54),point(1)],[thick,.6*thick,.05*thick],4);
      else trunk([anchor,point(.24,.08),point(.5,-.03),point(.76),point(1,.05)],[thick,thick*.84,thick*.59,thick*.31,.014],hero?7:5);
      crown(point(.96),h*(low?.61:.38),low?2:4);
      if(!low){
        for(let s=0;s<(hero?2:1);s++){
          const side=(s%2?1:-1)*(.3+R()*.3);
          const start=point(.5,-.03);
          const end=point(.73+R()*.3,side);end.y+=rise*(R()-.46);
          trunk([start,point(.65,side*.54),end],[thick*.54,thick*.37,.012],4);
          crown(end,h*(.18+R()*.1),3);
        }
      }
    }
    crown(at(.993),h*.5,low?3:6);
    if(!hero)return;
    function vine(p,d){
      const way=Array.from({length:7},(_,k)=>p.clone().add(vec(.09*sin(k*1.67),-d*k/6,.14*sin(k*1.22))));
      trunk(way,[.055,.048,.039,.03,.022,.014,.004],4);
      for(let j=0;j<5;j++){
        const q=way[j],a=R()*TAU;
        card(canopy,q.clone().addScaledVector(UP,-.48),a,.28+R()*.34,.72,.1,paint,undefined,.45);
      }
    }
    for(let i=0;i<3;i++){
      const p=at(.3+.3*R()),a=TAU*R();
      p.add(vec(cos(a)*r*.83,0,sin(a)*r*.83));
      vine(p,min(p.y-y-1.4,2+R()*6));
    }
    // Camp: a dedicated pair of curved lateral limbs frames the opening
    // without closing the sightline at eye level or growing over the ring.
    if(arch){
      const way=[[0,1.94,0],[1.32,3.63,.13],[3.22,4.8,.58],[5.39,5.28,-.21],[7.4,6.56,-.57],[10.6,7.11,-2.43]]
        .map(([u,v,w])=>vec(x+arch*u,y+v-(arch<0?.49:.12),z+w-(arch<0?.17*u:0)));
      const radius=[1.45,1.09,.8,.57,.32,.06];
      const curve=new T.CatmullRomCurve3(way);
      const spine=curve.getPoints(25);
      const widths=spine.map((p,i)=>{
        const j=Math.min(4,Math.floor(i/5)),a=i/5-j;
        return (radius[j]*(1-a)+radius[j+1]*a)*(1+.047*sin(i*1.53));
      });
      trunk(spine,widths,24);
      const F=rnd(seed^2281);
      const face=(i,a)=>spine[i].clone().add(vec(-.24*arch*cos(a),cos(a),sin(a)).multiplyScalar(widths[i]));
      // Interlacing ridges on the cambium taper into the two forks.
      for(let j=0;j<11;j++){
        const a=1.06+j*.23,pts=[],rad=[];
        for(let i=2;i<=17;i++){
          pts.push(face(i,a+.21*sin(i*.61+j*.6)+.017*i));
          rad.push(.007+.08*widths[i]*sin((i-2)*PI/15));
        }
        sweep(limb,pts,rad,6,tint.clone().lerp(moss,j%3?.09:.39),moss,snow,F());
      }
      // A second, finer silhouette leans towards the opening.
      for(let j=0;j<3;j++){
        const p=spine[7+4*j],q=p.clone().add(vec(arch*.88,-.26,.53));
        const elbow=q.clone().add(vec(arch*.94,.11,.29)),end=elbow.clone().add(vec(arch*1.27,.32,-.22));
        const w=.193-j*.043;
        sweep(limb,[p,q,elbow,end],[w,w*.74,w*.47,.013],9,tint,moss,snow,F());
        for(let k=0;k<6;k++){
          const u=F(),a=q.clone().lerp(end,u),b=a.clone().add(vec(arch*(.26+F()*.42),-.09-F()*.4,(k%2?1:-1)*(.38+F()*.57)));
          const c=b.clone().add(vec(.47*arch,.13-F()*.27,F()*.28));
          sweep(limb,[a,b,c],[.043,.026,.004],5,tint,moss,snow,F());
          const hue=paint.clone().lerp(rgb(pal.leaf[(j+k)%5]),.59).multiplyScalar(1.36+F());
          bough(canopy,c,F()*PI,.51+F()*.51,.41+F()*.34,.41+F()*.75,hue,1);
          bough(canopy,b,k*2.1,.48,.36,.43,hue,-1);
          const leafRand=rnd(seed^k*673^j*472);
          for(let m=0;m<9;m++){
            if(snow&&m%3)continue;
            const t=m/8,pt=b.clone().lerp(c,t);
            sprig(cell(x,z).ivy,pt,(m%2?.93:-1.27)+(arch<0?PI:0)+.44*leafRand(),
              .082+leafRand()*.156,-.42+.67*leafRand(),hue,leafRand);
          }
        }
      }
      for(let i=5;i<18;i++){
        const p=face(i,1.7+.46*F()),h=.2+F()*.4;
        const hue=paint.clone().lerp(moss,.38).multiplyScalar(1.32+F());
        for(let j=0;j<3;j++)card(cell(x,z).floor,p,j*2.19,h,h*(snow?.5:1),.79+F()*.6,hue,[.005,.504,.494,.996],.29);
      }
      for(let j=2;j<=5;j++){
        const p=way[j],q=p.clone().add(vec(arch*(.5+R()),1.7+R(),-1-R()*2));
        trunk([p,p.clone().lerp(q,.58).add(vec(.27,.27,.24)),q],[.4,.27,.035],9);
        crown(q,4.2,6);
        if(j!==4)vine(p,1.3+R()*1.5);
      }
      for(let j=0;j<9;j++){
        const p=way[1+Math.floor(R()*3)].clone().add(vec(0,.55,.21));
        crown(p,1.17,3);
      }
      // Thin aerial roots make a second silhouette below the arch.
      for(let j=0;j<11;j++){
        const u=1.7+R()*2.7,k=Math.floor(u),p=way[k].clone().lerp(way[k+1],u-k);
        const q=p.clone().add(vec(.42*R(),-.9-R()*1.26,.4*R()));
        trunk([p,p.clone().lerp(q,.43).add(vec(.13,-.1,.1)),
          p.clone().lerp(q,.82).add(vec(-.1,0,0)),q],[.049,.026,.016,.003],4);
        if(j%3===0){
          const shade=paint.clone().multiplyScalar(1.45);
          for(let k=0;k<4;k++){
            const o=p.clone().lerp(q,.24+k*.19);
            bough(canopy,o,k*1.87,.29+fiber()*.42,.44,.64,shade,k%2?1:-1);
          }
        }
      }
    }
  }
  // Hero trees stay registered across all four seasons. Two gateposts are
  // placed inside the broad clear pad, outside the 5 m camp and shed.
  const sites=[
    [-97.55,107.2,35,2.48,1],[-78.2,107.7,39,2.69,-1],[-101,88,32,1.92],[-76,91,34,2.43],
    [-101.6,26,29,2.04],[-80.5,23,32,2.14],[-88,-11,32,2.04],[-65,-25,30,1.93],
    [-32,1,19,1.32],[5,-10,23,1.74],[53,58,23,1.82],[38,43,20,1.58],
    [31,23,18,1.29],[61,24,18,1.6],[41,-6,22,1.61],[64,-19,23,1.49],
    [29,-38,26,1.94],[64,-34,22,1.54],
    [-101.6,99,29,1.56],[-83,76,34,2.19],[-109,63,35,2.32],[-99,44,30,1.85],
    [-83,39,22,1.14],[-99,9,36,2.51],[-104,34,31,1.78],[-80,12,28,1.53],
    [-69,24,28,1.85],[-35,54,32,2.01],[-16,37,29,1.46],[37,-6,31,1.76],
    [67,54,35,2.17],[73,33,29,1.45],[59,37,28,1.67],[34,-19,33,1.86]
  ];
  // Fit a graded stand beneath the two sightlines to the south portal.
  // Heights include a 25% allowance for side leaders above the main bole.
  // Retain mature trees on both shoulders instead of clearing a straight lane.
  function standHeight(x,z,h){
    const up=z+66;
    if(up<0||up>100||x<2||x>86)return h;
    const overview=abs(x-(44-35*up/212));
    const facade=up<=74?abs(x-(44+10*up/73)):100;
    const shoulder=max(0,min(overview,facade)-9-.65*sin(z*.43));
    const limit=(7+.391*up-height(x,z)+1.6*shoulder)/1.25;
    return min(h,max(0,limit));
  }
  sites.forEach(([x,z,h,r,arch],i)=>{
    if(!arch&&i!==18&&(wet(x,z)||clear(x,z)<=r*1.24||cameraClear(x,z)<=r))return;
    const top=standHeight(x,z,h);
    if(top>=7)tree(x,z,top,r*Math.sqrt(top/h),2,986+i*511,arch);
  });
  const R=rnd(41625);
  for(let ix=-18;ix<=18;ix++)for(let iz=-18;iz<=18;iz++){
    const x=ix*8+R()*6.45-3.225,z=iz*8+R()*6.45-3.225;
    // Shade-tolerant juveniles share the same irregular stands as the
    // emergents. Stream margins are lower to keep the valley legible.
    const groveHeight=sin(z*.067+x*.07)*cos(z*.034-x*.088);
    const h=9+pow(R(),.76)*(16+8*groveHeight),r=h*(.021+.038*R()),seed=Math.floor(R()*1e8);
    const gap=clear(x,z);
    if(gap<r*1.74||wet(x,z)||cameraClear(x,z)<r||sites.some(([a,b])=>hypot(x-a,z-b)<4.6))continue;
    // Narrow solar corridors above F02 and F04. A tree rooted in these
    // two small ellipses would cast an unbroken shadow across the action.
    if(segmentDistance(x,z,[-85,98,-70,83])<3.6||segmentDistance(x,z,[-89,21,-77,9])<3.4)continue;
    if((z>82&&z<119&&x>-101&&x<-75)||(z>-45&&z<-26&&x>-60&&x<-31))continue;
    if((z<-24&&z>-64&&abs(x-44)<10)||(z>21&&z<32&&x>32&&x<56))continue;
    const top=standHeight(x,z,h);
    if(top>=5.8)tree(x,z,top,r*Math.sqrt(top/h),gap<7.4?1:0,seed);
  }
  const G=rnd(23551);
  // Saplings on the perimeter fill the gap between low herbs and mature trees.
  // Their upper shoots stay below the overhead branch crossing the clearing.
  for(const [x,z,seed] of [[-99,97,33],[-100,101,65],[-97,88,173],[-81,86,293],
    [-79,92,54],[-75,101,56],[-99,109,37],[-77,109,31],[-103,89,26],[-85,83,186],
    [-96,77,208],[-82,68,184],[-100,22,955],[-85,19,757],[-101,15,922],[-90,9,612],
    [37,-8,245],[63,-10,934],[60,23,178],[38,-23,471],[63,-23,452],[53,-42,193]]){
    const r=rnd(seed),{limb,canopy}=cell(x,z);
    for(let i=0;i<8;i++){
      const a=r()*TAU,d=r()*1.3,xx=x+d*cos(a),zz=z+d*sin(a);
      const base=vec(xx,height(xx,zz)-.14,zz);
      if(!campFree(xx,zz)||cameraClear(xx,zz)<.75||wet(xx,zz)||zz<85&&clear(xx,zz)<1.35)continue;
      const h=.62+r()*2.34,lean=.26+r()*.59;
      const end=base.clone().add(vec(cos(a)*lean,h,sin(a)*lean));
      const elbow=base.clone().lerp(end,.52).add(vec(.1,.15,-.13));
      sweep(limb,[base,elbow,end],[.039,.022,.006],4,rgb(pal.wood),moss,snow,a);
      for(let j=0;j<5;j++){
        const t=a+j*2.4,c=rgb(pal.leaf[(i+j)%5],1.1+r()*.76);
        const pivot=elbow.clone().lerp(end,j*.245);
        const p=pivot.clone().add(vec(.34*cos(t),.16+r()*.27,.34*sin(t)));
        sweep(limb,[pivot,p],[.014,.003],3,rgb(pal.wood),moss,snow,a);
        bough(canopy,p,t,1.12+r()*.59,.84+r()*.44,.52+r()*.72,c,j%2?-1:1);
      }
    }
  }
  // Preserve a central stepping strip even on the two narrower tracks.
  function stepping(x,z){
    const d=clear(x,z);
    return d< -1.01 || (d<0 && (nearest(paths.bypass,x,z)[0]<1.27||nearest(paths.ridge,x,z)[0]<1.27));
  }
  function undergrowth(x,z,r,d){
    if(!nearSet(x,z))return;
    const y=height(x,z), {floor,rock:stones}=cell(x,z);
    const w=min(r,d+.2),a=G()*TAU;
    if(w>.16)rock(stones,x,y-.05*w,z,w,w*(.38+G()*.57),a,G,pal,snow);
    const count=w>.16?6:2;
    for(let i=0;i<count;i++){
      const theta=i*2.39+a,dr=w*(.6+G()*.62)+G()*.41;
      const xx=x+cos(theta)*dr,zz=z+sin(theta)*dr;
      if(wet(xx,zz)||zz>90&&!campFree(xx,zz))continue;
      const p=vec(xx,height(xx,zz)-.045,zz);
      const species=G(),h=(.16+G()*.48)*(species<.48?.58:1.19)*(d<1.25&&zz<85&&stepping(xx,zz)?.23:1);
      const col=rgb(pal.leaf[Math.floor(G()*5)],.55+G()*.86);
      const crop=species<.48?[0,.001,1,.499]:species<.85?[.003,.502,.495,.997]:[.502,.502,.998,.998];
      const angle=G()*TAU;
      if(snow&&i>0)continue;
      for(let j=0;j<3;j++){
        const width=(species<.48?2.1:1.16)*h;
        card(floor,p,angle+2.095*j,width,h*(snow?.49:1),.15+.18*j,col,crop,.16);
      }
    }
  }
  for(let i=0;i<4580;i++){
    const x=R()*219-128,z=R()*207-85,d=clear(x,z);
    if(wet(x,z)||d<-.26||d>21||(d>8&&R()<.6))continue;
    let r=(.1+1.5*pow(R(),3.5));
    if(cameraClear(x,z)<.6)r=min(r,.29);
    undergrowth(x,z,r,d);
  }
  for(const [x,z] of [[-95,112],[-83,112],[-99,98],[-80,93],[-99,29],[-86,30],[40,59],[53,55],[45,26],[48,-25]]){
    for(let i=0;i<8;i++){
      const a=R()*TAU,d=R()*2;
      undergrowth(x+d*cos(a),z+d*sin(a),.1+R()*.58,1);
    }
  }
  // Keep the view through the giant blooms legible. Plant low, broken
  // swathes at the path shoulders, leaving the centreline free for feet.
  const meadowRand=rnd(3047);
  function verge(x,z,width,scale){
    if(!nearSet(x,z))return;
    const F=meadowRand;
    for(let j=0;j<65;j++){
      const a=TAU*F(),rad=width*sqrt(F()),u=x+rad*cos(a),v=z+rad*sin(a);
      if(wet(u,v))continue;
      const {floor,rock:stones}=cell(u,v),ground=height(u,v),p=vec(u,ground-.042,v);
      const onTrail=v<85&&stepping(u,v);
      const s=(.18+.29*F())*scale*(onTrail?.23:1),theta=F()*TAU;
      const clr=rgb(pal.leaf[Math.floor(F()*5)],.73+F()*.74);
      if(j%23===0&&s>.24){
        const pebble=onTrail||clear(u,v)<-.55?min(.12,s):s;
        rock(stones,u,ground-.04,v,pebble*1.1,pebble*.77,a,F,pal,snow);
      }
      const tilt=F(),cross=F();
      if(snow&&j%5)continue;
      const crop=j%5===0?[.004,.505,.496,.996]:j%4===0?[.503,.505,.996,.996]:[0,.002,1,.498];
      const h=s*(snow?.56:1)*(crop[0]===0?.73:1);
      card(floor,p,theta,s*1.55,h,.18+.24*tilt,clr,crop,.12);
      card(floor,p,theta+1.55,s*1.48,h,.23+.36*cross,clr,crop,.19);
    }
  }
  for(const [x,z,w,s] of [
    [-95,111,2,1.43],[-93,113,1.8,1.84],[-84,112,2.1,1.67],[-80,106,2.5,1.23],
    [-92,111.8,1.15,1.69],[-85.8,111,1.44,1.63],[-95,102.7,1.45,1.54],
    [-95,100,2.1,.7],[-92,94,2.7,1.25],[-82,92,2,1.3],[-87,100,4,.38],
    [-96,32,2.8,1.57],[-95,27,2.2,1.44],[-97,24,3,1.5],[-90,32,1.6,1.35],
    [-88,28,1.8,1.35],[-89,21,1.8,1.21],[-96,18,3,1.43],[-101,27,2,1.6],
    [-59,-25,2,1.2],[-51,-23,2.2,1.25],[-58,-34,2.1,.98],[37,61,2.8,1.23],
    [-58,-30,1.5,1.03],[-52,-28,1.42,.93],[-28,-9,3,1.16],[-24,-5,2.1,1.49],
    [-17,5,2.6,1.52],[3,4,2.7,1.51],[1,-6,3,1.72],
    [50,54,3,1.5],[39,48,2,1.16],[48,62,3.2,1.33],[44,24,2.2,.86],
    [44,-4,3,1.5],[57,-6,3,1.21],[48,-25,2.6,1.46],[61,-25,3.3,1.5],
    [50,-41,2.6,1.42],[38,-43,2.6,1.61],[38,-51,2.8,1.45],[50,-54,2.8,1.53],
    [39,59,1.3,.76],[33,57,1.8,.82],[42,48,2.2,1.16],[37,44,1.9,1.54],
    [38,39,2.28,1.3],[41,24,1.75,.93],[48,23,1.44,.68],[56,24,1.64,.95],
    [45,-6,1.68,.85],[61,-26,2.1,1.4],[51,-29,2,.61],[58,-20,1.82,1.1],
    [-95,106,1.35,1.32],[-81,106,1.52,1.1],[-94,111,1.8,1.8],[-85,111.4,1.15,1.42]
  ])verge(x,z,w,s);
  // Close-up litter follows the rendered .8 m terrain triangles. One
  // folded blade, scaled into different stages of curl, and a tapered twig
  // share all patches. Local matrices keep culling bounds tight per patch.
  {
    const leaf=new T.BufferGeometry(),pts=[],idx=[],tone=[];
    for(let i=0;i<=5;i++){
      const u=i/5,w=pow(max(0,sin(PI*u)),.71)*(.28-.11*u);
      for(const s of [-1,0,1]){
        const x=w*(s+.18*sin(4*u)),y=.009+.072*(u-.39)**2+w*(.15*abs(s)+.24*s*(u-.37));
        pts.push(x,y,u-.42);
        const f=s===0?.98:.73+.12*u;
        tone.push(f,f,f);
        const n=pts.length/3-1;
        if(i&&s>-1)idx.push(n-4,n-1,n,n-4,n,n-3);
      }
    }
    leaf.setAttribute('position',new T.Float32BufferAttribute(pts,3));
    leaf.setAttribute('color',new T.Float32BufferAttribute(tone,3));
    leaf.setIndex(idx);leaf.computeVertexNormals();
    const stick=new T.CylinderGeometry(.014,.028,1,5,2);
    stick.rotateX(PI*.5);stick.translate(0,.021,0);
    const woodTone=new T.MeshStandardMaterial({roughness:season===1?.55:.91});
    const litter=new T.MeshStandardMaterial({vertexColors:true,roughness:season===1?.48:.86,side:T.DoubleSide});
    const dry=[[0x76532e,0x978257,0x715332,0x6a773b],[0x473824,0x554431,0x6c5a42,0x465634],
      [0x9c4b22,0x853322,0xc68737,0x855827],[0x534439,0x644636,0x973c23,0x947d60]][season];
    const patches=[[-93,108,3],[-85,109,3.7],[-90,112,2.5],[-94,103,2.4],[-92,97,2.1],
      [-83,104,2.2],[-87,101,3.5],[-89,92,3.1],[-96,95,2.6],[-80,107,2.3],
      [-95,29,2.4],[-90,27,2.1],[-55,-27,3.2],[-59,-31,2.4],[-54,-31,2.6]];
    const grid=(x,z)=>{
      const i=Math.floor(x/.8),j=Math.floor(z/.8),u=x/.8-i,v=z/.8-j;
      const h=(a,b)=>height(.8*(i+a),.8*(j+b)),a=h(1,0),b=h(0,1);
      return u+v<1?h(0,0)*(1-u-v)+u*a+v*b:h(1,1)*(u+v-1)+(1-v)*a+(1-u)*b;
    };
    const temp=new T.Object3D(),normal=vec();
    for(const [j,[x,z,radius]] of patches.entries()){
      if(!nearSet(x,z))continue;
      const F=rnd(7381+j*417),patch=new T.Group(),base=height(x,z);
      const samples=[];
      for(let k=0;k<(snow?3:season===2?24:14);k++){
        const a=TAU*F(),d=radius*sqrt(F()),cx=x+cos(a)*d,cz=z+sin(a)*d;
        const angle=F()*TAU,drift=.14+F()*.61;
        for(let n=0;n<6;n++){
          const u=cx+(F()-.5)*drift,v=cz+(F()-.5)*drift;
          if(wet(u,v)||abs(hypot(u+88,v-101)-5)<.51||
             (v>93&&v<101&&u> -83)||(v< -31&&u> -53)||hypot(u+55,v+35)<2.84)continue;
          const y=grid(u,v),h=grid(u+.08,v),q=grid(u,v+.08);
          if(abs(h-y)+abs(q-y)>.045)continue;
          normal.set(y-h,.08,y-q).normalize();
          temp.position.set(u-x,y-base+.001,v-z);
          temp.quaternion.setFromUnitVectors(UP,normal);
          temp.rotateY(angle+(F()-.5)*3.3);
          const twig=n===0,len=twig?.084+F()*.26:.047+F()*.101;
          temp.scale.set(len*(.59+.57*F()),len*(twig?.91:.52+1.86*F()),len);
          temp.updateMatrix();
          samples.push([twig,temp.matrix.clone(),rgb(twig?0x543c29:dry[Math.floor(F()*4)],.65+.54*F())]);
        }
      }
      for(const twig of [true,false]){
        const pieces=samples.filter(([stick])=>stick===twig);
        if(!pieces.length)continue;
        const mesh=new T.InstancedMesh(twig?stick:leaf,twig?woodTone:litter,pieces.length);
        pieces.forEach(([,matrix,color],i)=>{mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,color)});
        mesh.receiveShadow=true;mesh.computeBoundingSphere();
        mesh.name=twig?'折枝':'卷叶';patch.add(mesh);
      }
      if(!patch.children.length)continue;
      const lod=new T.LOD();lod.name='林下散落物 '+j;lod.position.set(x,base,z);
      lod.addLevel(patch,0);lod.addLevel(new T.Group(),21+radius,0);root.add(lod);
    }
  }
  // Alternating low herbs soften the ground under the three trunks.
  // Keep geometry below ankle level within the apron and off the stone ring.
  for(const [x,z] of [[-94.2,103.1],[-95,105.4],[-81.5,105.2],[-93.7,98.3],
      [-91.3,106.61],[-85.46,107.21],[-88.76,109.6],[-94.7,94.8],[-58.9,-31.3]]){
    if(!nearSet(x,z)||snow)continue;
    const F=rnd(Math.round(351*x-451*z)),{ivy}=cell(x,z);
    for(let k=0;k<19;k++){
      const a=F()*TAU,d=.12+F()*1.02,u=x+cos(a)*d,v=z+sin(a)*d;
      if(hypot(u+88,v-101)<5.61)continue;
      const pivot=vec(u,height(u,v)-.003,v),h=.045+.115*F();
      const tint=rgb(pal.leaf[k%5],.65+.37*F());
      for(let j=0;j<6;j++)sprig(ivy,pivot,a+j*2.4,h*(.64+F()*.64),.21+F()*.83,tint,F);
    }
  }
  // At the low camp camera, individual pinnules follow the arch of each
  // frond. These tiny folded blades use real, two-sided geometry.
  {
    const F=rnd(421277);
    const step=(p,dir,length)=>p.clone().addScaledVector(dir,length);

    for(const [x,z,scale] of [
      [-91.26,111.73,1.06],[-90.68,111.67,.82],[-92.15,110.5,1.12],
      [-90.44,111.21,.67],[-86.21,111.56,.97],[-86.75,111.12,.67],
      [-85.13,110.19,1.2],[-85.67,109.95,.62],[-93.62,106.39,.67],
      [-92.83,107.28,.73],[-93.46,104.56,.85],[-83.29,107.03,.72],
      [-94.05,29.16,1.02],[-94.48,28.52,1.06],[-95.14,28.21,.89],
      [-90.06,28.92,.75],[-89.67,28.42,.87],[-89.34,27.63,.99]
    ]){
      if(!nearSet(x,z))continue;
      const {limb:stems,ivy:leaves}=cell(x,z);
      const root=vec(x,height(x,z)-.031,z);
      for(let j=0;j<(snow?3:8);j++){
        const a=j*2.404+F()*.32,w=scale*(.57+F()*.62)*(snow?.54:1);
        const axis=vec(cos(a),0,sin(a)),side=vec(-sin(a),0,cos(a));
        const h=.38+F()*.49,reach=1.11-.43*h;
        const leaf=rgb(pal.leaf[j%5],1.16+F()*.86);
        const point=u=>step(root,axis,reach*u*w).addScaledVector(UP,w*h*u*(2.6-1.95*u))
          .addScaledVector(side,.08*w*sin(u*4));
        const stem=Array.from({length:9},(_,k)=>point(k/8));
        sweep(stems,stem,stem.map((p,k)=>w*(.011-.00118*k)),3,leaf,moss,snow,a);
        for(let i=0;i<15;i++)for(let sign of [-1,1]){
          const u=.195+.05*i+(sign>0?.018:0),p=point(u),v=point(u+.026).sub(p).normalize();
          const l=.18*w*pow(sin(PI*u),.77)*(.79+.3*F()),b=.016*w*(1.24-u*.71);
          const rib=step(p,side,sign*l*.43).addScaledVector(v,l*.19).addScaledVector(UP,.018*w);
          const tip=step(p,side,sign*l).addScaledVector(v,l*.53).addScaledVector(UP,.032*w*sin(i*.33+j));
          const start=leaves.count;
          const n=side.clone().cross(v).normalize();if(n.y<0)n.negate();
          const tint=leaf.clone().multiplyScalar(.55+.54*u+.19*F());
          const emit=(pt,r,val)=>leaves.put(pt,n.clone().addScaledVector(v,r).normalize(),tint.clone().multiplyScalar(val),0,0);
          emit(p,0,.47);emit(step(rib,v,b),.54,.81);emit(tip,0,1.22);emit(step(rib,v,-b),-.64,.58);
          emit(step(rib,n,.007*w),0,1.03);
          for(let k=0;k<4;k++)leaves.tri(start+k,start+(k+1)%4,start+4);
        }
      }
    }

  }
  // The cliffs are instanced asymmetric blocks. Probe from the open channel
  // into the actual face, then bury the first rhizome segment in the hit.
  // A missing shelf means no growth, never an unsupported ivy curtain.
  function wallGarden(rocks,fall){
    if(!rocks?.isInstancedMesh||!nearSet(fall?-24:45,fall?0:10))return;
    const stoneRay=new T.Raycaster(),hits=[];
    const green=rgb(season===1?0x658f55:season===3?0xbccbc5:season===2?0x9c813a:0x99b54d);
    function pocket(station,level,side,seed,pine=false){
      const F=rnd(seed),leafRand=rnd(seed^80153);
      const alongBank=fall&&side!==0;
      const origin=alongBank?vec(rx(station),level,station):vec(station,level,fall?1:10);
      const out=alongBank?vec(-side,0,0):vec(0,0,fall?1:-side),rim=alongBank?vec(0,0,1):vec(1,0,0);
      stoneRay.set(origin,out.clone().negate());
      hits.length=0;stoneRay.intersectObject(rocks,false,hits);
      if(!hits.length||hits[0].distance>15||hits[0].distance<5.65)return;
      const tip=hits[0].point,{limb,ivy,canopy,floor}=cell(tip.x,tip.z);
      const p=tip.clone().addScaledVector(out,-.14);
      const bark=rgb(pal.wood,.66),scale=.66+F()*.56;
      const faceAngle=Math.atan2(out.z,out.x);
      const offset=(u,v,h)=>p.clone().addScaledVector(out,u).addScaledVector(rim,v).addScaledVector(UP,h);
      const leaf=green.clone().lerp(moss,.28+.28*F()).multiplyScalar(.9+F()*.75);
      // A few wind-bent stems extend across the shadow and turn upwards to
      // catch the light. Forks and the tips of each spray share endpoints.
      if(pine){
        const axis=[p,offset(.55,.14,.18),offset(.97,.29,.76),offset(1.46,.05,1.29),
          offset(1.68,.31,1.97),offset(1.67,.14,2.72),offset(1.98,.13,3.11)];
        sweep(limb,axis,[.23,.17,.143,.117,.079,.042,.006],8,bark,moss,snow,F());
        for(let j=1;j<7;j++){
          const drift=(j%2?-1:1)*(.68+F()*.65)*(1-j*.084);
          const q=axis[j],elbow=q.clone().addScaledVector(rim,drift*.53).addScaledVector(out,.31).addScaledVector(UP,.18);
          const end=elbow.clone().addScaledVector(rim,drift*.49).addScaledVector(UP,.28+F()*.18);
          sweep(limb,[q,elbow,end],[.082-j*.01,.028,.003],5,bark,moss,snow,F());
          for(let k=0;k<5;k++){
            const size=1.53+F()*.84-.12*j,clr=leaf.clone().multiplyScalar(.51+F()*.54);
            const c=elbow.clone().lerp(end,k*.25);
            bough(canopy,c,F()*TAU,size,size*.6,.96+F()*.5,clr,k%2?1:-1);
          }
        }
      }
      // Moss seam, fern rosettes, then clustered trailing vines. Widths
      // vary independently so no two hanging plants end in the same plane.
      for(let k=0;k<5;k++){
        const h=scale*(.33+.69*F()),a=faceAngle+PI/2+.73*(F()-.5);
        const q=offset(.13+F()*.1,(F()-.5)*.4,F()*.11);
        const crest=leaf.clone().multiplyScalar(.66+F()*.64);
        card(floor,q,a,h*1.26,h*(snow?.42:1),.53+.84*F(),crest,
          k%3?[.004,.505,.496,.996]:[.502,.502,.998,.998],.19);
      }
      const count=fall&&side<0?4:2;
      for(let j=0;j<count;j++){
        const length=min(level+(fall?-.12:9),.61+F()**1.53*(fall&&side<0?3.9:2.87));
        const drift=(F()-.5)*1.13,pts=[p],radii=[.047];
        for(let k=0;k<7;k++){
          const u=k/6;
          const drop=u*length;
          const stem=offset(.29+.52*sqrt(u)+.11*sin(u*7+j),
            drift*(.32+.68*u)+.09*sin(j+u*9),.04-drop);
          pts.push(stem);radii.push(.033*(1-u)+.004);
          if(snow&&k%3)continue;
          const c=leaf.clone().multiplyScalar(.63+leafRand()*.53);
          const w=scale*(.48+leafRand()*.48)*(1-.52*u);
          if(k<6)bough(canopy,stem,faceAngle+1.55+leafRand()-.5,w,w*.94,.22+leafRand()*.56,c,k%2?-1:1);
          if(j===0||fall&&side<0)for(let sign of [-1,1]){
            sprig(ivy,stem,faceAngle+sign*(.76+leafRand()),.085+.17*leafRand(),-.51-.49*leafRand(),c,leafRand);
          }
        }
        sweep(limb,pts,radii,3,bark,moss,snow,F());
      }
    }
    if(fall){
      // The wet western face carries the longest vines. A smaller eastern
      // shelf holds a single bent tree above the spray. Leave the falls open.
      const west=[[-7.9,5.3],[-7.2,5.1],[-6.7,8.2],[-4.2,3.2],[-3.4,3.47],[-2,7.6],
        [-1.4,7.4],[.74,5.75],[1.4,5.32],[1.67,4.39],[3.24,2.36],[4.39,6.71]];
      const east=[[-10.66,6.69],[-9.39,6.24],[-8.91,5.84],[-8.13,4.91],
        [-7.53,7.76],[-6.83,7.52],[-6.09,2.56],[-5.41,3.34],[-4.14,6.11]];
      west.forEach(([z,y],i)=>pocket(z,y,-1,1737+i*321));
      east.forEach(([z,y],i)=>pocket(z,y,1,5961+i*547,i===1));
      // Short upstream probes catch the return face of the east spur.
      // Side probes alone would miss this recessed wall below the pine.
      [[-8.82,4.65],[-8.34,4.51],[-7.05,3.78],[-5.68,6.2],[-5.28,5.87],[-4.74,2.55]]
        .forEach(([x,y],i)=>pocket(x,y,0,734+i*313));
    }else{
      // No anchor, wedge or bridge station lies in the planted strips.
      for(let i=0;i<25;i++){
        const side=i%3?1:-1,x=30+i*1.88+sin(i*2.62);
        if(abs(x-50)<4.5)continue;
        pocket(x,-1.7+3.1*sin(i*3.23+.76),side,17394+i*167);
      }
    }
  }
  wallGarden(scene.getObjectByName('F06 rocks'),true);
  wallGarden(scene.getObjectByName('F08 rocks'),false);
  // Hanging moss follows the rock lip down into the cleft. Keep the log
  // landing and both anchor stations clear, even when the bridge has fallen.
  const J=rnd(1849);
  for(let k=0;k<155;k++){
    const x=18+J()*64,far=J()>.5,z=far?-1:21,dir=far?1:-1;
    if(abs(x-50)<3||(!far&&x>31&&x<62))continue;
    const y=height(x,z),d=.95+pow(J(),2)*3.6;
    const {canopy,limb}=cell(x,z);
    const bottom=vec(x+.14*sin(k),y-d,z+dir*.94);
    sweep(limb,[vec(x,y-.22,z-dir*.15),vec(x+.12,y-.01,z+dir*.37),
      vec(x+.17,y-.35,z+dir*.9),bottom],[.082,.075,.038,.012],4,rgb(pal.wood),moss,snow,J());
    const tint=rgb(pal.leaf[k%5],.62+J()*.8);
    card(canopy,bottom,J()-.5,.38+J()*.73,d+.08,.04,tint,undefined,.43);
  }
  for(const c of cells.values()){
    c.limb.emit(root,wood,true,'板根 · 树干 · 侧枝');
    c.rock.emit(root,stone,true,'苔岩');
    c.canopy.emit(root,leaves,true,'透光林冠');
    c.floor.emit(root,meadow,false,'林下蕨草');
    c.ivy.emit(root,blades,false,'林窗 · 附生藤叶与幼枝');
  }
  return root;
}
