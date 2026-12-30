import * as T from '../../assets/props/vendor/three-r170/three.module.min.js';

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
function surface(bark) {
  const R=rnd(bark?265:932), N=bark?512:256, H=new Float32Array(N*N), c=canvas(N,N), n=canvas(N,N);
  const roughness=new Uint8Array(N*N*4);
  const field=Float32Array.from({length:N*N},()=>R()-.5);
  function noise(x,y,w,h){
    x*=w; y*=h;
    const i=Math.floor(x),j=Math.floor(y),dx=x-i,dy=y-j;
    const u=dx*dx*(3-2*dx),v=dy*dy*(3-2*dy);
    const a=i&(w-1),b=(i+1)&(w-1),l=(j&(h-1))*N,m=((j+1)&(h-1))*N;
    return (field[l+a]*(1-u)+field[l+b]*u)*(1-v)+(field[m+a]*(1-u)+field[m+b]*u)*v;
  }
  let pix=c.createImageData(N,N), norm=n.createImageData(N,N);
  for(let j=0;j<N;j++)for(let i=0;i<N;i++){
    const x=i/N,y=j/N,k=i+j*N;
    const q=noise(x,y,8,8), s=noise(x,y,32,32);
    let u=x+(bark?.035:.1)*q+.014*s, v=y+.024*noise(x,y,8,16);
    if(bark)u+=.011*noise(x,y,32,8)+.004*sin(12.566*y+25.133*x);
    const a=noise(u,v,bark?16:4,4),b=noise(u,v,bark?64:16,8),d=noise(u,v,128,bark?32:128);
    const crack=pow(max(0,1-abs(a+.3*b)*12),2);
    const furrow=bark?pow(max(0,1-abs(b+.24*d)*8),2):0;
    const val=.43*a+.29*b+.15*d+.26*q+.24*s+.17*(R()-.5)-.34*crack-.18*furrow;
    H[k]=val;
    const base=(bark?222:200)+val*208+(R()-.5)*30;
    if(bark){
      const lichen=sat((q-.06+noise(x,y,64,64)*.34+a*.26)*5);
      pix.data.set([base-16*lichen,base+13*lichen,base-18*lichen+10*d,255],k*4);
      continue;
    }
    pix.data.set([base,base+5*q,base-24*s,255],k*4);
  }
  for(let j=0;j<N;j++)for(let i=0;i<N;i++){
    const k=j*N+i;
    const dx=2*(H[j*N+((i-1)&(N-1))]-H[j*N+((i+1)&(N-1))]);
    const dy=2*(H[((j+1)&(N-1))*N+i]-H[((j-1)&(N-1))*N+i]);
    const l=127/sqrt(dx*dx+dy*dy+1);
    norm.data.set([128+dx*l,128+dy*l,128+l,255],4*k);
    const grain=255*sat(.92-.49*H[k]+.07*abs(dx));
    roughness.set([255,grain,0,255],k*4);
  }
  c.putImageData(pix,0,0); n.putImageData(norm,0,0);
  const map=texture(c), normalMap=texture(n);
  normalMap.colorSpace=T.NoColorSpace;
  const roughnessMap=new T.DataTexture(roughness,N,N);
  roughnessMap.flipY=true;roughnessMap.generateMipmaps=true;
  roughnessMap.minFilter=T.LinearMipMapLinearFilter;
  roughnessMap.magFilter=T.LinearFilter;roughnessMap.needsUpdate=true;
  for(const t of [map,normalMap,roughnessMap]) t.wrapS=t.wrapT=T.RepeatWrapping;
  return {map,normalMap,roughnessMap};
}
// A branch spray and a forest-floor atlas. Individual leaflets, midribs and
// gaps are drawn at native texture resolution, never fetched remotely.
function spray(season,ground=false){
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
      for(let k=0;k<12;k++){
        const u=.18+R()*.86, a=TAU*R(),r=R()*58;
        const x=mx+(tx-mx)*u+cos(a)*r,y=my+(ty-my)*u+sin(a)*r;
        line(mx+(tx-mx)*u,my+(ty-my)*u,x,y,1.3,105);
        const key=168+R()*90+(233-y)*.23;
        for(let j=0;j<9;j++){
          const t=R()*TAU,xx=x+cos(t)*R()*39,yy=y+sin(t)*R()*36;
          line(x,y,xx,yy,1,120);
          for(let u=0;u<6;u++)leaf(xx+R()*13-7,yy+R()*16-8,t+R()*4-2,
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

class Batch {
  constructor(){ this.p=[];this.c=[];this.n=[];this.uv=[];this.idx=[]; }
  put(p,n,c,u,v){
    this.p.push(p.x,p.y,p.z);this.n.push(n.x,n.y,n.z);this.c.push(c.r,c.g,c.b);this.uv.push(u,v);
  }
  quad(a,b,c,d){this.idx.push(a,b,c,a,c,d)}
  emit(root,mat,shadow,label){
    if(!this.p.length)return;
    const g=new T.BufferGeometry();
    for(const [name,src,size] of [['position',this.p,3],['normal',this.n,3],['color',this.c,3],['uv',this.uv,2]])
      g.setAttribute(name,new T.Float32BufferAttribute(src,size));
    g.setIndex(this.idx);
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
  const k=batch.p.length/3,[u,v,U,V]=vbox;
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
  const k=batch.p.length/3;
  const q=(i,j,bulge,gain)=>{
    const p=o.clone().addScaledVector(e,i*w).addScaledVector(d,j*h).addScaledVector(n,bulge*w);
    const nor=n.clone().addScaledVector(e,i*1.24).addScaledVector(d,j*1.64).normalize();
    batch.put(p,nor,c.clone().multiplyScalar(gain),.5+i*flip,.5+j);
  };
  q(-.5,-.5,-.03,.52);q(.5,-.5,-.08,.61);
  q(.5,.5,.015,1.23);q(-.5,.5,-.06,1.06);q(0,0,.125,.77);
  for(let i=0;i<4;i++)batch.idx.push(k+i,k+(i+1)%4,k+4);
}
const palette=[
  {wood:0x786551,moss:0x72903b,leaf:[0x86a940,0x739e39,0xb6cd68,0x498454,0x86a952],stone:0x77736a},
  {wood:0x4c4339,moss:0x477451,leaf:[0x3b7747,0x467d41,0x69a444,0x305c44,0x559357],stone:0x515754},
  {wood:0x65472e,moss:0x9a6924,leaf:[0xc37919,0xea971c,0xdda52e,0xb25716,0xf8bb3b],stone:0x817261},
  {wood:0x514a43,moss:0xe5ecf3,leaf:[0xcad6df,0xf3f6fa,0xedf2f5,0xb6bfc8,0xe3e5ea],stone:0x64615c}
];
// Radially fluted, tapered sweep. Radii are real metres, texture scale is
// carried by cumulative length rather than stretching a texture to fit.
function sweep(batch,points,radii,sides,col,moss,snow,phase){
  let across=vec(1,0,0),distance=0;
  const repeats=max(1,Math.round(TAU*radii[0]/1.43));
  for(let j=0;j<points.length;j++){
    const start=batch.p.length/3;
    const p=points[j], a=points[max(0,j-1)],b=points[min(points.length-1,j+1)];
    const axis=b.clone().sub(a).normalize();
    if(j===0&&abs(axis.x)>.88)across=vec(0,0,1);
    across.addScaledVector(axis,-axis.dot(across)).normalize();
    const next=axis.clone().cross(across);
    const dr=(radii[max(0,j-1)]-radii[min(points.length-1,j+1)])/max(.001,a.distanceTo(b));
    if(j>0)distance+=p.distanceTo(a);
    for(let k=0;k<=sides;k++){
      const t=k*TAU/sides,spin=t+.07*j;
      const normal=across.clone().multiplyScalar(cos(spin)).addScaledVector(next,sin(spin));
      const v=.07*sin(3*t+phase+j*.14)+.07*sin(7*t+phase)+.032*cos(12*t-j*.17);
      const pos=p.clone().addScaledVector(normal,radii[j]*(1+v));
      normal.addScaledVector(axis,dr).normalize();
      const mask=sat((normal.y+.2*sin(t*5+j*.62)-(snow?.19:.12))*1.72);
      const tint=col.clone().multiplyScalar((.9+v*1.68+.075*cos(t*3+j*.11))*(1+.08*sin(4*t+phase+j*.34)))
        .lerp(moss,mask*(snow?1:.43+.12*sin(t*4.2+j*1.3+phase)));
      batch.put(pos,normal,tint,repeats*k/sides+phase,distance/2.8);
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
    const ring=batch.p.length/3;
    for(let k=0;k<=steps;k++){
      const t=k*TAU/steps;
      const bulge=1+.16*sin(t*3+jitter)+.087*sin(t*4+a+jitter);
      const dx=cos(t)*cosA*bulge,dz=sin(t)*cosA*bulge*m;
      const p=vec(x+r*(dx*c-dz*s), y+h*(sinA+.2*dx-.12*dz+.11*cosA*sin(t*5)),z+r*(dz*c+dx*s));
      const n=vec(dx*c-dz*s/(m*m),sinA*r/h,dz*c/(m*m)+dx*s).normalize();
      const factor=sat((n.y-.31+.26*sin(t*3+jitter))*2.5);
      const tint=color.clone().lerp(green,factor*(snow?1:.74)).multiplyScalar(.68+.32*sinA);
      batch.put(p,n,tint,(dx+dz*.65)*r/2,(dz+sinA*.72)*r/2);
      if(j&&k<steps){const q=ring+k;batch.quad(q-steps-1,q-steps,q+1,q)}
    }
  }
}
function segmentDistance(x,z,[a,b,c,d]){
  const dx=c-a,dz=d-b;
  const u=sat(((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz));
  return hypot(a+u*dx-x,b+u*dz-z);
}
const sight=[
 [-61,77,-60,55],[-65,35,-65,21],[-56,-23,-46,-35],[-7,9,-17,-12],
 [34,63,45,52],[40,28,50,11],[53,-19,57,-30],[44,-27,44,-66]
];
const cameraClear=(x,z)=>min(...sight.map(s=>segmentDistance(x,z,s)))-3.25;

export function grove(scene,ctx){
  const {height,season,wet,clear}=ctx;
  const root=new T.Group();root.name='四季林冠 · 乔木与林下层';scene.add(root);
  const pal=palette[season], snow=season===3;
  const moss=rgb(pal.moss);
  const wood=new T.MeshStandardMaterial({...surface(true),vertexColors:true,
    normalScale:new T.Vector2(.92,.85),roughness:season===1?.57:.95});
  wood.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',
      'outgoingLight += diffuseColor.rgb * vec3(.105,.122,.069);\n#include <opaque_fragment>');
  };
  const stone=new T.MeshStandardMaterial({...surface(false),vertexColors:true,
    normalScale:new T.Vector2(.94,.94),roughness:season===1?.44:.96});
  const foliage=ground=>new T.MeshLambertMaterial({
    vertexColors:true,map:spray(season,ground),side:T.DoubleSide,alphaTest:ground?.34:.29,
    shadowSide:T.DoubleSide
  });
  const leaves=foliage(false),meadow=foliage(true);
  // Approximate the diffuse daylight transmitted through leaf backs.
  leaves.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',
      `float backSun=pow(max(0.,dot(normalize(vViewPosition),mat3(viewMatrix)*normalize(vec3(-32.,-62.,31.)))),3.);
       vec3 scatter=sqrt(max(diffuseColor.rgb,vec3(0.)));
       outgoingLight += diffuseColor.rgb * vec3(.105,.123,.066)
                     + scatter * (vec3(.018,.028,.008)+backSun * vec3(.187,.157,.04));
       #include <opaque_fragment>`);
  };
  const cells=new Map();
  function cell(x,z){
    const key=Math.floor((x+150)/38)+':'+Math.floor((z+150)/38);
    if(!cells.has(key))cells.set(key,{limb:new Batch(),canopy:new Batch(),rock:new Batch(),floor:new Batch()});
    return cells.get(key);
  }
  function tree(x,z,h,r,quality,seed,arch=0){
    const R=rnd(seed),y=height(x,z),{limb,canopy}=cell(x,z);
    const fiber=rnd(seed^77313);
    const tint=rgb(pal.wood,.74+R()*.52);
    const paint=rgb(pal.leaf[Math.floor(R()*5)],.85+R()*.35);
    const trunk=(points,radii,sides)=>sweep(limb,points,radii,sides,tint,moss,snow,R()*3);
    const leanAngle=TAU*R(),lean=(R()*.14+.03)*h;
    const at=(a,l=sin(a*PI*.53))=>vec(
      x+lean*cos(leanAngle)*l+r*sin(a*8)*.38,y+a*h,
      z+lean*sin(leanAngle)*l+.35*r*(cos(a*11)-1));
    const low=quality===0, hero=quality===2;
    const heights=low?[-.09,.04,.39,.72,1]:[-.09,0,.065,.15,.31,.45,.58,.74,.87,1];
    const main=heights.map(f=>at(f));
    main[0].set(x,y-max(2.4,r*2.2),z);
    trunk(main,(low?[1.63,1.18,.79,.46,.06]:[1.68,1.48,1.17,1.03,.9,.78,.64,.48,.28,.04]).map(v=>v*r),low?5:hero?18:9);
    if(!low){
      const count=hero?11:5;
      for(let j=0;j<count;j++){
        const a=TAU*(j+R()*.56)/count,reach=(2.64+R()*2.15)*r*(arch?.78:1);
        const bend=R()-.5,points=[];
        let scale=1;
        for(let k=1;k<=5;k++){
          const d=reach*k/5, xx=x+cos(a)*d,zz=z+sin(a)*d;
          if(wet(xx,zz)||(arch?hypot(xx+60,zz-65)<6.45:clear(xx,zz)<.35)||abs(height(xx,zz)-y)>2.9){scale=(k-1)*.2;break}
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
              if(wet(xx,zz)||(arch?hypot(xx+60,zz-65)<5.94:clear(xx,zz)<.4))break;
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
    const rngEdge=rnd(seed^293051);
    function crown(p,diam,k){
      for(let j=0;j<k;j++){
        const a=j*2.41+R()*.41, lean=.24+R()*1.24;
        const w=diam*(.78+R()*.45), h=w*(.65+R()*.31);
        const ny=R()-.5;
        const centre=p.clone().add(vec(w*(R()-.5)*.39,ny*h*.31,w*(R()-.5)*.39));
        const fade=1.16+.6*ny+R()*.55;
        const col=paint.clone().lerp(rgb(pal.leaf[(j+Math.floor(p.y))%5]),.22+.24*ny)
          .multiplyScalar(fade*(.98+.14*sin(p.z*.64+p.x*.4)));
        if(low){
          const start=centre.addScaledVector(vec(sin(a)*sin(lean),cos(lean),-cos(a)*sin(lean)),-h*.5);
          card(canopy,start,a,w,h,lean,col,undefined,.64);
        }else{
          bough(canopy,centre,a,w,h,lean,col,rngEdge()>.5?1:-1);
          if(hero&&j<2){
            const edge=centre.clone().add(vec(.28*w*cos(a),-.16*h,.28*w*sin(a)));
            bough(canopy,edge,a+1.72,w*.53,h*.46,lean*.67,col.clone().multiplyScalar(.83),-1);
          }
        }
      }
    }
    // Repeated asymmetric side forks break the long bare lower trunk.
    // Use a separate stream to preserve the location of the upper canopy.
    if(!low&&z>7&&z<70&&x<0){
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
            const leaf=k===3?tip:end,h=.78+F()*1.38;
            const hue=paint.clone().lerp(rgb(pal.leaf[k]),.48).multiplyScalar(.95+F()*.74);
            bough(canopy,leaf,dir+1.97*k,h*1.3,h,.35+F()*.96,hue,sign);
          }
        }
      }
    }
    const n=low?3:hero?10:6;
    for(let j=0;j<n;j++){
      const level=(low?.58:.31)+(.94-(low?.58:.31))*(j+.4*R())/n;
      const anchor=at(level),angle=leanAngle+j*2.399+R()*.8;
      const reach=h*(.14+.26*R())*(1.14-.58*level), rise=h*(.11+R()*.19);
      const dir=vec(cos(angle),0,sin(angle)),right=vec(-sin(angle),0,cos(angle));
      const point=(f,a=0)=>anchor.clone().addScaledVector(dir,reach*f).addScaledVector(right,reach*a).addScaledVector(UP,rise*(f+.13*sin(5.8*f)));
      const thick=r*(1.25-level)*.47;
      if(low)trunk([anchor,point(.54),point(1)],[thick,.6*thick,.05*thick],4);
      else trunk([anchor,point(.24,.08),point(.5,-.03),point(.76),point(1,.05)],[thick,thick*.84,thick*.59,thick*.31,.014],hero?7:5);
      crown(point(.96),h*(low?.55:.34),low?3:4);
      if(!low){
        for(let s=0;s<(hero?3:1);s++){
          const side=(s%2?1:-1)*(.3+R()*.3);
          const start=point(.5,-.03);
          const end=point(.73+R()*.3,side);end.y+=rise*(R()-.46);
          trunk([start,point(.65,side*.54),end],[thick*.54,thick*.37,.012],4);
          crown(end,h*(.18+R()*.1),3);
        }
      }
    }
    crown(at(.99),h*.5,low?4:7);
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
        .map(([u,v,w])=>vec(x+arch*u,y+v+(arch<0?.75:0),z+w));
      const radius=[1.45,.97,.73,.47,.25,.06];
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
    [-68,70,22,1.84,1],[-51,72,24,2.13,-1],[-70,56,22,1.51],[-54,54,26,1.64],
    [-74,28,20,1.65],[-57,17,21,1.26],[-73,-10,24,1.53],[-65,-29,24,1.37],
    [-32,1,19,1.32],[5,-10,23,1.74],[53,58,23,1.82],[38,43,20,1.58],
    [31,23,18,1.29],[61,24,18,1.6],[41,-6,22,1.61],[64,-19,23,1.49],
    [29,-38,24,1.73],[64,-34,19,1.36]
  ];
  sites.forEach(([x,z,h,r,arch],i)=>{
    if(arch||(!wet(x,z)&&clear(x,z)>r*1.25&&cameraClear(x,z)>r))tree(x,z,h,r,2,986+i*511,arch);
  });
  // A polypody colony and its winding rhizomes follow the saddle of the
  // western buttress at the camp. Stem positions are local to that tree.
  {
    const [x,z]=sites[0],y=height(x,z),{limb,canopy,floor}=cell(x,z);
    const R=rnd(1057),bark=rgb(pal.wood,.72);
    const spine=[[3.12,.03,2.17],[3.07,.78,1.91],[2.85,1.37,1.45],
      [2.63,1.91,1.23],[2.38,2.16,1.02],[2.17,2.41,1.02],[2.05,2.83,1.2]];
    for(let j=0;j<5;j++){
      const points=spine.map(([dx,dy,dz],i)=>vec(x+dx+.053*sin(i+j)-j*.053,
        y+dy-.05*j,z+dz+.12*sin(i+j*.4)+j*.12));
      sweep(limb,points,[.018,.052,.044,.048,.038,.026,.009],6,bark,moss,snow,j);
      for(let i=0;i<17;i++){
        const u=1+R()*4.25,k=Math.floor(u),a=R()*TAU;
        const p=points[k].clone().lerp(points[k+1],u-k);
        const c=rgb(pal.leaf[(i+j)%5],.55+R()*.74),w=.16+R()*.3;
        if(i%3===0) bough(canopy,p,a,w*1.2,w,.56,c,-1);
        card(floor,p,a,w,w*(snow?.48:1.26),.8+.39*R(),c,[.006,.51,.49,.996],.14);
      }
    }
  }
  const R=rnd(41625);
  for(let ix=-17;ix<=17;ix++)for(let iz=-16;iz<=16;iz++){
    const x=ix*8+R()*6-3,z=iz*8+R()*6-3;
    const h=9+R()*13+2*sin(z*.082+x*.08),r=h*(.024+.033*R()),seed=Math.floor(R()*1e8);
    const gap=clear(x,z);
    if(gap<r*1.55||wet(x,z)||cameraClear(x,z)<r||sites.some(([a,b])=>hypot(x-a,z-b)<4.6))continue;
    if((z>45&&z<81&&x>-70&&x<-50)||(z>-45&&z<-26&&x>-60&&x<-31))continue;
    if((z<-24&&z>-64&&abs(x-44)<10)||(z>21&&z<32&&x>32&&x<56))continue;
    tree(x,z,h,r,gap<10?1:0,seed);
  }
  const G=rnd(23551);
  // Saplings on the perimeter fill the gap between low herbs and mature trees.
  // Their upper shoots stay below the overhead branch crossing the clearing.
  for(const [x,z,seed] of [[-69,61,33],[-71,65,65],[-68,54,173],[-56,52,293],
    [-51,54,54],[-48,64,56],[-70,72,37],[-50,70,31],[-75,53,26],[-57,47,186]]){
    const r=rnd(seed),{limb,canopy}=cell(x,z);
    for(let i=0;i<8;i++){
      const a=r()*TAU,d=r()*1.3,xx=x+d*cos(a),zz=z+d*sin(a);
      const base=vec(xx,height(xx,zz)-.14,zz);
      if(hypot(xx+60,zz-65)<6.9||zz<58&&abs(xx+60)<3.4)continue;
      const h=.76+r()*1.86,lean=.26+r()*.59;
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
  function undergrowth(x,z,r,d){
    const y=height(x,z), {floor,rock:stones}=cell(x,z);
    const w=min(r,d+.2),a=G()*TAU;
    if(w>.16)rock(stones,x,y-.05*w,z,w,w*(.38+G()*.57),a,G,pal,snow);
    const count=w>.16?6:2;
    for(let i=0;i<count;i++){
      const theta=i*2.39+a,dr=w*(.6+G()*.62)+G()*.41;
      const xx=x+cos(theta)*dr,zz=z+sin(theta)*dr;
      if(wet(xx,zz))continue;
      const p=vec(xx,height(xx,zz)-.045,zz);
      const species=G(),h=(.24+G()*.45)*(species<.48?.64:1.25);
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
  for(let i=0;i<3400;i++){
    const x=R()*194-103,z=R()*172-84,d=clear(x,z);
    if(wet(x,z)||d<-.26||d>21||(d>8&&R()<.6))continue;
    let r=(.1+1.5*pow(R(),3.5));
    if(cameraClear(x,z)<.6)r=min(r,.29);
    undergrowth(x,z,r,d);
  }
  for(const [x,z] of [[-66,73],[-56,74],[-69,62],[-52,57],[-72,29],[-59,30],[40,59],[53,55],[45,26],[48,-25]]){
    for(let i=0;i<8;i++){
      const a=R()*TAU,d=R()*2;
      undergrowth(x+d*cos(a),z+d*sin(a),.1+R()*.58,1);
    }
  }
  // Keep the view through the giant blooms legible. Plant low, broken
  // swathes at the path shoulders, leaving the centreline free for feet.
  const meadowRand=rnd(3047);
  function verge(x,z,width,scale){
    const F=meadowRand;
    for(let j=0;j<65;j++){
      const a=TAU*F(),rad=width*sqrt(F()),u=x+rad*cos(a),v=z+rad*sin(a);
      if(wet(u,v))continue;
      const {floor,rock:stones}=cell(u,v),ground=height(u,v),p=vec(u,ground-.042,v);
      const s=(.18+.29*F())*scale,theta=F()*TAU;
      const clr=rgb(pal.leaf[Math.floor(F()*5)],.73+F()*.74);
      if(j%23===0&&s>.24){
        const pebble=clear(u,v)<-.55?min(.12,s):s;
        rock(stones,u,ground-.04,v,pebble*1.1,pebble*.77,a,F,pal,snow);
      }
      if(snow&&j%5)continue;
      const crop=j%5===0?[.004,.505,.496,.996]:j%4===0?[.503,.505,.996,.996]:[0,.002,1,.498];
      const h=s*(snow?.56:1);
      card(floor,p,theta,s*1.55,h,.22,clr,crop,.12);
      card(floor,p,theta+1.55,s*1.48,h,.38,clr,crop,.19);
    }
  }
  for(const [x,z,w,s] of [
    [-66,73,2,1.43],[-65,76,1.8,1.84],[-56,74,2.1,1.67],[-52,70,2.5,1.23],
    [-64,73.8,1.15,1.69],[-57.8,73,1.44,1.63],[-67,66.7,1.45,1.54],
    [-67,64,2.1,.7],[-64,58,2.7,1.25],[-54,56,2,1.3],[-59,64,4,.38],
    [-69,32,2.8,1.57],[-68,27,2.2,1.44],[-70,24,3,1.5],[-63,32,1.6,1.35],
    [-61,28,1.8,1.35],[-62,21,1.8,1.21],[-69,18,3,1.43],[-74,27,2,1.6],
    [-59,-25,2,1.2],[-51,-23,2.2,1.25],[-58,-34,2.1,.98],[37,61,2.8,1.23],
    [-58,-30,1.5,1.03],[-52,-28,1.42,.93],[-28,-9,3,1.16],[-24,-5,2.1,1.49],
    [-17,5,2.6,1.52],[3,4,2.7,1.51],[1,-6,3,1.72],
    [50,54,3,1.5],[39,48,2,1.16],[48,62,3.2,1.33],[44,24,2.2,.86],
    [44,-4,3,1.5],[57,-6,3,1.21],[48,-25,2.6,1.46],[61,-25,3.3,1.5],
    [50,-41,2.6,1.42],[38,-43,2.6,1.61],[38,-51,2.8,1.45],[50,-54,2.8,1.53]
  ])verge(x,z,w,s);
  // At the low camp camera, individual pinnules follow the arch of each
  // frond. These tiny folded blades use real, two-sided geometry.
  {
    const leaves=new Batch(),F=rnd(421277);
    const step=(p,dir,length)=>p.clone().addScaledVector(dir,length);
    const stems=cell(-62,74).limb;
    for(const [x,z,scale] of [
      [-63.26,73.73,.76],[-62.68,73.67,.52],[-64.15,72.5,.79],
      [-62.44,73.21,.37],[-58.21,73.56,.74],[-58.75,73.12,.53],
      [-57.13,72.19,.85],[-57.67,71.95,.62],[-65.62,70.39,.67],
      [-64.83,71.28,.73],[-65.46,68.56,.85],[-55.29,71.03,.72]
    ]){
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
          const start=leaves.p.length/3;
          const n=side.clone().cross(v).normalize();if(n.y<0)n.negate();
          const tint=leaf.clone().multiplyScalar(.55+.54*u+.19*F());
          const emit=(pt,r,val)=>leaves.put(pt,n.clone().addScaledVector(v,r).normalize(),tint.clone().multiplyScalar(val),0,0);
          emit(p,0,.47);emit(step(rib,v,b),.54,.81);emit(tip,0,1.22);emit(step(rib,v,-b),-.64,.58);
          emit(step(rib,n,.007*w),0,1.03);
          for(let k=0;k<4;k++)leaves.idx.push(start+k,start+(k+1)%4,start+4);
        }
      }
    }
    leaves.emit(root,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}),false,'营地前景 · 羽状蕨叶');
  }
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
  }
  return root;
}
