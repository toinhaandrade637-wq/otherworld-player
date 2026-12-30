// EP03 / A18. Metric sets. Coordinates within each batch are relative to its pivot.
// All geometry and surface maps are built locally. No network or seed-dependent topology.
import * as T from '../../assets/props/vendor/three-r170/three.module.min.js';

const {PI, sin, cos, sqrt, abs, floor, min, max, pow} = Math;
const TAU=2*PI, V=(...v)=>new T.Vector3(...v);
const clamp=x=>Math.max(0,Math.min(1,x));
function random(seed) { return ()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296 }

// Tileable strata, annual grain or cast speckle. sRGB colour and linear tangent data.
function surface(mode){
  const n=256, r=random(890+mode), hash=Float32Array.from({length:n*n},r);
  function noise(x,y,s){
    let a=x*s,b=y*s,i=floor(a),j=floor(b),u=a-i,v=b-j;
    u=u*u*(3-2*u);v=v*v*(3-2*v);
    const h=(x,y)=>hash[(x&(s-1))+n*(y&(s-1))];
    return ((1-u)*h(i,j)+u*h(i+1,j))*(1-v)+v*((1-u)*h(i,j+1)+u*h(i+1,j+1));
  }
  const base=new Uint8Array(n*n*4), norm=base.slice(), rough=base.slice(), ht=new Float32Array(n*n);
  const pixel=(arr,i,a,b,c)=>{arr[i*4]=255*clamp(a);arr[i*4+1]=255*clamp(b);arr[i*4+2]=255*clamp(c);arr[i*4+3]=255};
  for(let i=0;i<n*n;i++){
    const x=(i%n)/n,y=floor(i/n)/n,p=noise(x,y,4),q=noise(x,y,16),w=noise(x,y,64),g=hash[i];
    const pore=noise(x,y,128), warp=noise(x,y,8);
    // Separate relief, reflectance and roughness. Copper corrosion is dielectric.
    let a,red,green,blue,finish,metal=1;
    if(mode===0){
      const ridge=noise(x+.061*p,4*y+.102*warp,16);
      const crack=clamp(1-abs(.72*warp+.22*ridge+.06*pore-.51)*45);
      const strata=.31*p+.18*q+.18*w+.11*g+.22*ridge;
      const lichen=clamp(7*(.28*warp+.3*p+.24*q+.15*w+.03*g-.628));
      const pits=clamp((.46*g+.54*pore-.73)*5);
      const v=.316+.942*strata-.275*crack-.19*pits;
      red=v-.098*lichen;green=v+.028*lichen;blue=v-.273*lichen;
      finish=.56+.48*strata+.13*lichen-.11*crack;
      a=strata-.14*pits-.21*crack+.04*pore+.042*lichen;
    }else if(mode===1){
      const u=x+.049*p+.014*warp+.0031*q+.0018*g;
      const fibre=noise(u*8,y,16), band=sin(TAU*23*u+2.3*fibre);
      const split=clamp((noise(u*8,y,8)-.69)*6)*clamp((.58-.44*g+.25*q)*1.5);
      const grain=.20*p+.14*q+.32*fibre+.12*band+.14*g+.18*warp-.41*split;
      const ash=clamp(4*(.58*p+.27*w+.15*q-.64));
      const v=.377+.91*grain;
      red=v;green=v+.063*ash;blue=v+.151*ash;
      a=grain+.082*pore;finish=.47+.41*p+.29*split+.1*g;
    }else if(mode===2){
      const pits=clamp((.6*pore+.4*g-.72)*5);
      const bloom=clamp((.33*p+.31*warp+.15*q+.17*w+.04*g-.54)*7);
      const rubbed=clamp((noise(x,y*8,16)-.72)*4);
      const v=.58+.28*w+.16*q+.09*g-.28*pits+.17*rubbed;
      red=v*(1-.69*bloom);green=v*(1-.11*bloom);blue=v+.38*bloom;
      metal=.99-.82*bloom;finish=.43+.51*bloom+.11*g-.13*rubbed;
      a=.25*p+.31*w+.21*g+.11*rubbed+.24*bloom-.46*pits;
    }else{
      // Three-ply hemp. u follows the lay, v turns once around the cross-section.
      const turn=TAU*(6*x-3*y)+.17*warp;
      const strand=pow(.5+.5*cos(turn),.43);
      const strands=.52*sin(8*turn+6*warp)+.48*cos(11*turn+4*q);
      const v=.382+.507*strand+.082*strands+.157*g-.136*q+.048*warp;
      red=v;green=v*.976;blue=v*.95;
      finish=.76+.18*strand+.04*g;
      a=.52*strand+.068*strands+.081*g+.034*pore;
    }
    ht[i]=a;
    pixel(base,i,red,green,blue);
    pixel(rough,i,1,finish,metal);
  }
  for(let i=0;i<n*n;i++){
    const h=(x,y)=>ht[((i+x)&255)+n*((floor(i/n)+y)&255)], k=[1.86,1.38,.78,2.45][mode];
    const a=k*(h(-1,0)-h(1,0)), b=k*(h(0,-1)-h(0,1)), c=.5/sqrt(1+a*a+b*b);
    pixel(norm,i,.5+a*c,.5+b*c,.5+c);
  }
  function map(buf,sRGB=false){
    const t=new T.DataTexture(buf,n,n);
    if(sRGB)t.colorSpace=T.SRGBColorSpace;
    t.wrapS=t.wrapT=T.RepeatWrapping;t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.anisotropy=4;
    t.needsUpdate=true;return t;
  }
  const roughnessMap=map(rough);
  return {map:map(base,true),normalMap:map(norm),roughnessMap,...(mode===2?{metalnessMap:roughnessMap}:{})};
}
export function structures(scene,ctx){
  const season=ctx.season, rain=season===1, autumn=season===2, snow=season===3;
  let r=random(12); const rand=(a,b)=>a+(b-a)*r();
  const mats=[], make=(name,options)=>{let m=new T.MeshStandardMaterial({name,vertexColors:true,...options});mats.push(m);return m};
  const stone=make('weathered basalt',{...surface(0),roughness:rain?.54:1});
  const timber=make('cedar',{...surface(1),roughness:rain?.55:.95});
  const bronze=make('oxidized bronze',{...surface(2),metalness:.57,roughness:rain?.56:.82});
  const plant=make('satin leaves',{side:T.DoubleSide,roughness:rain?.34:.77});
  const matte=make('wool and snow',{roughness:.96});
  const cord=make('salt-stained laid hemp',{...surface(3),roughness:rain?.71:.994});
  const shine=[0xcffe83,0x77e7fa,0xffbc4f,0xd7edff], gems=shine.map((c,i)=>make('carving '+i,{color:0xfff8ee,emissive:c,emissiveIntensity:0,roughness:.3,metalness:.22}));
  const rock=0x888c7d, dark=0x4e514c, gold=0xc69862, brass=0xa06c48, patina=0x4a776f, log=0x7c5a40, bark=0x5d4b38, rope=rain?0x786950:snow?0xa2957d:0x978365;
  const moss=[0x78813a,0x3d633d,0xa86526,0xe4edf3][season], leaf=[0x849637,0x386149,0xb97224,0xfaf4ed][season];
  const batches=[], temps=new Map(), color=new T.Color(), v=V(), vn=V(), mat=new T.Matrix4(), nm=new T.Matrix3(), quat=new T.Quaternion(), up=V(0,1,0);
  let active;
  function group(name,x=0,y=0,z=0){
    r=random([...name].reduce((sum,c)=>(Math.imul(sum,31)+c.charCodeAt(0))|0,12));
    const obj=new T.Group();obj.name=name;obj.position.set(x,y,z);scene.add(obj);
    active=new Map();batches.push([obj,active]);return obj;
  }
  function cache(id,f){if(!temps.has(id))temps.set(id,f());return temps.get(id)}
  function emit(g,m,c,x=0,y=0,z=0,rot=null,w=1,h=1,d=1,s=1,t=1){
    if(m===matte&&c===rope)m=cord;
    if(!active.has(m))active.set(m,{p:[],n:[],uv:[],co:[],ix:[]});
    const o=active.get(m), off=o.p.length/3, attr=g.attributes, a=attr.position, uv=attr.uv;
    if(!g.attributes.normal)g.computeVertexNormals();
    if(rot?.isQuaternion)quat.copy(rot);
    else if(rot)quat.setFromEuler(new T.Euler(...rot,'YXZ'));
    else quat.identity();
    mat.compose(V(x,y,z),quat,V(w,h,d));nm.getNormalMatrix(mat);
    const du=r(),dv=r(),vary=rand(.78,1.13);
    color.set(c).multiplyScalar(vary);
    const rockFace=m===stone && g.type==='BoxGeometry',width=min(w,h,d);
    const boxUV=g.type==='BoxGeometry' && (m===stone||m===timber||m===bronze);
    const wood=m===timber,lay=m===cord;
    for(let j=0;j<a.count;j++){
      v.fromBufferAttribute(a,j).applyMatrix4(mat);vn.fromBufferAttribute(attr.normal,j).applyNormalMatrix(nm);
      let f=(attr.tint?.getX(j)??1)*(.87+.13*vn.y);
      let U=(uv?.getX(j)??0)*s,W=(uv?.getY(j)??0)*t;
      if(boxUV){
        // Per-face metric mapping avoids stretching grain over the full post height.
        const xx=abs(attr.normal.getX(j)),yy=abs(attr.normal.getY(j)),zz=abs(attr.normal.getZ(j));
        const A=xx>yy&&xx>zz?d:w,B=yy>xx&&yy>zz?d:h;
        U=uv.getX(j)*A;W=uv.getY(j)*B;
        if(wood&&A>B){const tmp=U;U=W;W=tmp}
        U*=wood?1.21:m===bronze?2.45:.87;W*=wood?.52:m===bronze?2.45:.87;
      }else if(lay){
        if(g.type==='CylinderGeometry'){U=uv.getY(j)*h*1.79;W=uv.getX(j)}
        else{U*=g.type==='TubeGeometry'?3:5.62;W=uv.getY(j)}
      }else if(wood&&g.type==='TubeGeometry'){
        const tmp=U;U=W;W=tmp;
      }else if(wood&&g.type==='TorusGeometry'){
        const tmp=U;U=W;W=tmp*2;
      }
      if(rockFace){
        const wear=sin(12.3*v.x+3.4*v.z+v.y)*cos(17.9*v.z-v.x+5.12*v.y);
        const exposed=clamp((abs(vn.x)+abs(vn.y)+abs(vn.z)-1)*2.4);
        const chip=min(.032,width*.062)*wear;
        // The stone blocks share the same local coordinates at UV seams.
        v.addScaledVector(vn,chip*(.21+.79*exposed));
        f*=clamp(.92+.11*wear+.056*sin(.9*v.x+1.38*v.z))*(1-.24*exposed);
      }
      if(lay)f*=.72+.29*abs(sin(Math.PI*W));
      o.p.push(v.x,v.y,v.z);o.n.push(vn.x,vn.y,vn.z);
      o.co.push(color.r*f,color.g*f,color.b*f);
      o.uv.push(du+U,dv+W);
    }
    if(g.index){const a=g.index.array;for(let i=0;i<a.length;i++)o.ix.push(a[i]+off)}
    else for(let i=0;i<a.count;i++)o.ix.push(i+off);
  }
  function box(m,c,x,y,z,w,h,d,rot=null){
    // Mortar joints read even at high incidence via a narrow bevel on the stonework.
    const bevel=m===stone&&min(w,h,d)>.18;
    const g=cache('box'+bevel,()=>{
      const k=bevel?3:1,b=new T.BoxGeometry(1,1,1,k,k,k);
      if(bevel){
        const a=b.attributes.position,n=b.attributes.normal;
        for(let j=0;j<a.count;j++){
          let l=V().fromBufferAttribute(a,j);
          const core=l.clone().clampScalar(-.466,.466);
          for(let i of ['x','y','z'])if(abs(l[i])<.4)core[i]=Math.sign(l[i])*.466;
          const nor=V().fromBufferAttribute(n,j);
          for(let i of ['x','y','z'])if(abs(l[i])===.5)nor[i]=2*Math.sign(l[i]);
          nor.normalize();l.copy(core).addScaledVector(nor,.034);
          a.setXYZ(j,l.x,l.y,l.z);n.setXYZ(j,nor.x,nor.y,nor.z);
        }
      }
      return b;
    });
    emit(g,m,c,x,y,z,rot,w,h,d,max(w,d)*.75,h*.75);
  }
  function cyl(m,c,x,y,z,a,b,h,n=12,rot=null){
    const k=a/b;
    const g=cache('c'+k+':'+n,()=>new T.CylinderGeometry(k,1,1,n));
    emit(g,m,c,x,y,z,rot,b,h,b,TAU*b*.62,.67*h);
  }
  function ball(m,c,x,y,z,w,h,d,rot=null){
    emit(cache('sphere',()=>new T.SphereGeometry(1,10,6)),m,c,x,y,z,rot,w,h,d,w*2,h*2);
  }
  function rod(m,c,a,b,rad,end=rad,n=7){
    const delta=V(...b).sub(V(...a)),len=delta.length();if(len<1e-4)return;
    const mid=delta.clone().multiplyScalar(.5).add(V(...a));
    cyl(m,c,mid.x,mid.y,mid.z,end,rad,len,n,new T.Quaternion().setFromUnitVectors(up,delta.normalize()));
  }
  function ring(m,c,x,y,z,R,e,rot=null,n=32){
    emit(cache('r'+R+':'+e+':'+n,()=>new T.TorusGeometry(R,e,6,n)),m,c,x,y,z,rot,1,1,1,R*2,max(.14,e*4));
  }
  function tube(m,c,points,start,end=start,steps=12,sides=6){
    const curve=new T.CatmullRomCurve3(points.map(p=>V(...p)));
    const g=new T.TubeGeometry(curve,steps,1,sides,false),a=g.attributes.position;
    for(let j=0;j<=steps;j++){
      const u=j/steps, ctr=curve.getPointAt(u), rad=start+(end-start)*u;
      for(let i=0;i<=sides;i++){
        const k=j*(sides+1)+i;
        v.fromBufferAttribute(a,k).sub(ctr).multiplyScalar(rad).add(ctr);a.setXYZ(k,v.x,v.y,v.z);
      }
    }
    emit(g,m,c,0,0,0,null,1,1,1,curve.getLength()*.6,start*4);
  }
  const flat=[PI/2,0,0], rz=[0,0,PI/2];
  function finish(){
    for(const [obj,maps] of batches)for(const [material,a] of maps){
      const geom=new T.BufferGeometry();
      for(const [attr,buf,n] of [['position',a.p,3],['normal',a.n,3],['color',a.co,3],['uv',a.uv,2]])geom.setAttribute(attr,new T.Float32BufferAttribute(buf,n));
      geom.setIndex(a.ix);geom.computeBoundingSphere();
      const mesh=new T.Mesh(geom,material);mesh.castShadow=mesh.receiveShadow=true;obj.add(mesh);
    }
    for(const [,g] of temps)g.dispose();
    temps.clear();batches.length=0;active=null;
  }
  // Camp ring, lean-to, drying frame, stools and cold hearth, all offset from the north exit.
  group('F02 • camp',-60,4,65);
  // Each flag is a shallow annular sector with a broken arris and dark lower edge.
  const mason=random(1189);
  function flag(a,index){
    const positions=[],tint=[],uv=[],ix=[],n=12,baseY=.08+.012*mason();
    const push=(x,y,z,shade)=>{positions.push(x,y,z);tint.push(shade);uv.push(x*.98,z*.98)};
    push(0,baseY+.006,0,1);
    const points=[[-.43,-.92],[.15,-.97],[.91,-.94],[.99,-.54],[1,.38],[.81,.93],[.32,1],[-.6,.96],[-.93,.79],[-1,.16],[-.98,-.61],[-.81,-.93]];
    for(let j=0;j<n;j++){
      const [u,v]=points[j],z=v*(.31+.084*mason()),x=u*(.478+.027*mason())*(5+z)/5;
      const y=baseY+.018*(mason()-.5),edge=.82+.142*mason();
      push(x*edge,y,z*edge,.84+.25*mason());
      push(x,y-.022-mason()*.027,z,.78+.22*mason());
      push(x*.98,-.076,z*.98,.34);
      const h=1+j*3,k=1+((j+1)%n)*3;
      ix.push(0,k,h,h,k,k+1,h,k+1,h+1,h+1,k+1,k+2,h+1,k+2,h+2);
    }
    const b=new T.BufferGeometry();
    for(const [name,vs,size] of [['position',positions,3],['uv',uv,2],['tint',tint,1]])b.setAttribute(name,new T.Float32BufferAttribute(vs,size));
    b.setIndex(ix);b.computeVertexNormals();
    const x=5*sin(a),z=5*cos(a);
    emit(b,stone,[0x939182,0x86867b,0x787f73,0x959485][index%4],x,0,z,[0,a,0]);
    if(snow)ball(matte,moss,x,.086,z,.51,.049,.324,[0,a,0]);
    if(index%5===0)box(bronze,brass,x,baseY+.009,z,.042,.017,.49,[0,a,0]);
    if(index%3!==1){
      const dx=.433*cos(a),dz=-.433*sin(a);
      ball(matte,snow?moss:autumn?0x735d38:0x485430,x+dx,.046,z+dz,.071,.038,.079+.157*mason(),[0,a,0]);
    }
  }
  for(let i=0;i<30;i++)flag(i*TAU/30,i);
  for(let i=0;i<14;i++){
    const a=i*TAU/14;ball(stone,dark,3.1+.67*cos(a),.096,-5.5+.67*sin(a),.18,.134,.18);
  }
  for(let i=0;i<6;i++)cyl(timber,0x352416,3.1,.12+i*.036,-5.5,.092,.08,.9,8,[PI/2,i*1.7,0]);
  for(const [x,z] of [[5,-4.8],[3.9,-7],[1.4,-6.1],[2,-4.2]]){
    cyl(timber,bark,x,.207,z,.238,.29,.47);cyl(timber,0xba8f5a,x,.451,z,.22,.23,.028);
  }
  for(const x of [-8.4,-5.3]){
    rod(timber,bark,[x,-.25,-1.4],[x+.16,2.15,-1.4],.06,.042);
    rod(timber,log,[x-.29,-.2,-.68],[x+.11,1.92,-1.46],.042,.034);
    for(let j=0;j<3;j++)ring(matte,rope,x+.128,1.8+j*.034,-1.41,.083,.018,flat,10);
  }
  rod(timber,log,[-8.7,1.84,-1.4],[-4.91,1.91,-1.4],.046,.035);
  for(let i=0;i<13;i++)box(matte,i<9?0x683427:0xc8b391,-7.25+i*.078,1.24,-1.4+.025*sin(i*1.86),.085,1.23+sin(i)*.031,.074,[.03,i*.23,0]);
  const hut=group('F02 • cedar shelter',-52.5,4,62);hut.rotation.y=-.85;
  for(const x of [-2.62,0,2.62])for(const z of [-1.45,1.45]){
    cyl(stone,dark,x,.12,z,.22,.25,.46,7);
    cyl(timber,log,x,1.36,z,.113,.148,2.26,9);
    for(const d of [-1,1])if(abs(x+d)<3)rod(timber,log,[x,1.74,z],[x+d*.68,2.43,z],.073);
  }
  for(const z of [-1.45,1.45])box(timber,log,0,2.39,z,5.9,.2,.19);
  for(let i=0;i<24;i++)box(timber,i%3?bark:log,-2.65+i*.23,1.2,-1.44,.214,2.42,.105);
  for(let i=0;i<14;i++)box(timber,log,0,.10,-1.35+i*.215,5.44,.12,.201);
  for(const s of [-1,1]){
    for(let i=0;i<=26;i++){
      let x=-3.03+i*.233,z=s*rand(.95,1.02);
      box(timber,i%4?log:0x89663d,x,2.76,z,.224,.105,2.35,[s*.454,0,0]);
      if(snow)box(matte,moss,x,2.82,z,.236,.081,2.364,[s*.454,0,0]);
      else if(r()<.47){
        let a=rand(.36,1.86);
        ball(matte,autumn?0x966032:0x51592b,x,3.284-a*.486,s*a,rand(.06,.133),.025,rand(.151,.28),[s*.454,0,0]);
      }
    }
    for(let i=0;i<5;i++)rod(timber,bark,[-2.8+i*1.4,3.13,0],[-2.8+i*1.4,2.12,s*2.11],.076);
  }
  rod(timber,log,[-3.34,3.25,0],[3.34,3.25,0],.12);
  for(const x of [-2.58,2.58])rod(timber,log,[x,2.36,0],[x,3.24,0],.116);
  box(timber,log,.45,.96,-.52,3.2,.14,.98);
  for(const x of [-.92,1.8])for(const z of [-.9,-.15])box(timber,bark,x,.52,z,.105,.83,.105);
  for(let i=0;i<5;i++){
    const x=-.85+i*.61,z=rand(-.89,-.37);
    cyl(bronze,i%2?patina:brass,x,1.14,z,.098,.111,.22);ring(bronze,gold,x,1.25,z,.097,.013,flat,12);
  }
  for(let j=0;j<2;j++){
    let x=-1.7-j*.48;
    cyl(timber,0x956838,x,.53,.6,.24,.26,.75,11);
    for(let y of [.28,.76])ring(bronze,dark,x,y,.6,.259,.025,flat,14);
  }

  // Flower valley. Petal profile with a cupped rim, ribs and a translucent-coloured tip.
  function blade(type,n=6,h=8){
    const a=new T.PlaneGeometry(1,1,n,h),p=a.attributes.position,tint=[];
    for(let j=0;j<=h;j++)for(let i=0;i<=n;i++){
      const u=i*2/n-1,t=j/h,w=pow(max(.00001,sin(PI*pow(t,type?1.65:.95))),type?.38:.77);
      p.setXYZ(j*(n+1)+i,u*w*(type?.40:.18),type?(.20*t+.65*t*t+.15*w*u*u+.018*sin(u*9)):(sin(3*t)*.39+.055*abs(u)),t);
      tint.push((.44+.56*sqrt(t))*(i===n/2?.83:1)*(.98+.045*cos(i*PI)));
    }
    a.setAttribute('tint',new T.Float32BufferAttribute(tint,1));a.computeVertexNormals();return a;
  }
  const petal=blade(true),bladeLeaf=blade(false),roots=group('F04 • flood breach',-60,4,26);
  function braid(zAxis){
    for(let j=0;j<11;j++){
      const h=rand(.14,2.12),p=rand(-.3,.3),points=[];
      for(let i=0;i<=8;i++){
        const f=(i-4)*.64,y=h*sin(i*PI/8)+.37*sin(j+i*1.95),d=p+.17*sin(j*3+i*1.51);
        points.push(zAxis?[d,y,f]:[f,y,d]);
      }
      tube(timber,0x63562e,points,rand(.075,.185),rand(.05,.14),18);
      for(let i=0;i<4;i++){
        const [x,y,z]=points[1+floor(7*r())];
        emit(bladeLeaf,plant,leaf,x,y,z,[rand(-1.3,.42),rand(0,TAU),0],.77,.64,.7);
      }
    }
  }
  braid(true);
  group('F02 • shed leaves',-60,4,65);
  const scatter=random(151),fallenLeaf=blade(false,2,4);
  for(let i=0;i<(autumn?390:169);i++){
    let a=scatter()*TAU,rad=3.6+4.7*scatter(),x=rad*cos(a),z=rad*sin(a),k=rand(.066,.284);
    emit(fallenLeaf,plant,i%3?0x866338:leaf,x,rad>4.62&&rad<5.34?(snow?.129:.088):.004,z,[.02,a+i,.06],k,k*.28,k);
  }
  group('F04 • ivory magnolias',-65,4,24);
  const flowers=random(812);
  for(let j=0;j<42;j++){
    const s=j%2?1:-1,z=flowers()*19-11,x=s*(2.1+flowers()*4.5)+max(0,-z)*.26;
    if(s>0&&abs(z-2-.4*(x-5))<1.95)continue;
    const y=ctx.height(x-65,z+24)-4-.06;
    const f=.35+pow(flowers(),2)*2.96,g=f*(snow?.64:1),cx=x-s*g*.19,cz=z+.21*sin(j);
    tube(plant,autumn||snow?0x614022:0x698433,[[x,y,z],[x+.1*s,y+g*.42,z+.12],[cx,y+g,cz]],.046+.012*g,.032,9,6);
    const b=.18+.25*g;
    for(let i=0;i<5;i++)emit(bladeLeaf,plant,snow?0x68523e:leaf,x,y+.04+g*i*.072,z,[-.35+i*.04,i*2.39+j,.12],b,b,b*1.32);
    ball(plant,autumn||snow?0x5c3f29:0xe7be4c,cx,y+g,cz,.19*b,.16*b,.19*b);
    for(let i=0;i<10;i++){
      const u=b*rand(.84,1.18);
      const tilt=season===0?rand(-.17,.34):rain?rand(.14,.57):rand(1.31,1.95);
      emit(petal,plant,[0xfff8db,0xd0ddcf,0x97613c,0x675a49][season],cx,y+g,cz,[tilt,i*2.4+.15*j,.11],u,u,u);
    }
    if(snow)ball(matte,moss,cx,y+g+.072,cz,b*.44,.129,b*.42);
    if(j%3===0){
      const p=[[x+.33,y,z]];for(let i=0;i<=18;i++){
        const a=i*.44,radius=.18*(1-i/20);p.push([x+.45-radius*cos(a),y+.98+radius*sin(a),z]);
      }
      tube(plant,autumn?0x8f592b:0x648034,p,.032,.008,22,5);
    }
  }

  // Repeated motifs. Four carvings on the clock, only three touch stones.
  function glyph(m,id,x,y,z,k){
    const line=(a,b)=>rod(m,0xffe4ac,[x+k*a[0],y+k*a[1],z],[x+k*b[0],y+k*b[1],z],.058*k);
    const path=p=>{for(let i=1;i<p.length;i++)line(p[i-1],p[i])};
    if(id===0){
      path([[0,-.81],[0,.2],[.21,.52],[.73,.73],[.58,.26],[0,.06]]);
      path([[0,-.2],[-.44,.02],[-.66,.44],[-.19,.34],[0,-.2]]);
    }else if(id===1)path([[0,.82],[-.48,.08],[-.51,-.31],[-.34,-.58],[0,-.72],[.34,-.58],[.51,-.31],[.48,.08],[0,.82]]);
    else if(id===2){
      path([[-.62,-.77],[.24,.43]]);path([[-.43,-.52],[-.46,.12],[-.16,.53],[.61,.81],[.48,.01],[.17,-.44],[-.43,-.52]]);
      path([[-.25,.31],[-.1,-.08],[.22,-.04]]);
    }else for(let i=0;i<6;i++){
      let a=TAU*i/6;line([0,0],[.83*cos(a),.83*sin(a)]);
      for(let s of [-1,1])line([.48*cos(a),.48*sin(a)],[.71*cos(a+.31*s),.71*sin(a+.31*s)]);
    }
  }
  const altars=[];
  function altar(id,x,y,z){
    const g=group(['F05 • bud','F07 • rain','F09 • leaf'][id],x,y,z);altars.push(g);
    for(let i=0;i<3;i++){
      const radius=2.58-i*.36;
      cyl(stone,i===1?dark:rock,0,.117*i+.018,0,radius,radius+.03,.127,36);
      ring(bronze,brass,0,.117*i+.09,0,radius-.086,.019,flat,48);
      for(let j=0;j<24;j++){
        let a=j*TAU/24;
        box(matte,dark,(radius-.19)*sin(a),.117*i+.086,(radius-.19)*cos(a),.022,.01,.36,[0,a,0]);
      }
      if(snow)ring(matte,moss,0,.117*i+.078,0,radius-.155,.057,flat,42);
    }
    cyl(stone,dark,0,.76,0,.296,.364,.93,8);
    for(let [Y,R,H] of [[.35,.51,.115],[.48,.43,.16],[.65,.32,.053],[.96,.45,.085],[1.32,.443,.084]]){
      cyl(bronze,Y===.48?patina:brass,0,Y,0,R,R*1.06,H,12);ring(bronze,gold,0,Y+H/2,0,R,.018,flat,16);
    }
    for(let i=0;i<8;i++){
      let a=TAU*i/8;cyl(bronze,gold,.292*sin(a),.81,.292*cos(a),.023,.033,.43,6);
    }
    cyl(stone,0x486053,0,1.22,0,.35,.35,.364,12);
    cyl(bronze,brass,0,1.19,.343,.202,.202,.087,24,flat);
    cyl(stone,dark,0,1.19,.398,.173,.173,.027,24,flat);
    glyph(gems[id],id,0,1.19,.428,.155);
    ring(gems[id],0xffe6ba,0,1.19,.429,.18,.013);
    ring(gems[id],0xffedc3,0,.328,0,1.34,.021,flat,40);
    cyl(bronze,patina,0,1.43,0,.055,.416,.132,12);ball(bronze,gold,0,1.508,0,.072,.09,.072);
  }
  altar(0,-55,8,-35);altar(1,44,1,56);altar(2,57,5,-30);
  const covered=group('F05 • spring roots',-55,8,-34.22);braid(false);
  const litter=group('F09 • windfall',57,5,-30);
  for(let i=0;i<114;i++){
    const a=r()*TAU,b=r()**2*2.12;
    emit(fallenLeaf,plant,i%2?0x996127:0xcb8224,b*sin(a),b<.45?rand(.94,1.47):.295,b*cos(a),[rand(-.24,.17),a,rand(-.8,.8)],.58,.38,.39);
  }

  // F05. Foundation toes below the riverbed. Dry controls on the west bank.
  group('F05 • retaining wall',-43,8,-36);
  for(let side of [-1,1]){
    box(stone,dark,7.2*side,1.35,0,6.36,10.88,2.11);
    for(let j=0;j<11;j++){
      const count=j%2?5:4;
      let start=4;
      for(let i=1;i<=count;i++){
        const end=i===count?10.4:4+6.4*i/count+rand(-.227,.227);
        const y=j-3.65;
        const tint=j<=3?0x525847:j===4?0x69715a:[0x727567,0x928f83,0x808577][(i+j)%3];
        box(stone,tint,side*(start+end)*.5,y,0,end-start-.014,.987,rand(2.48,2.78),[0,rand(-.009,.009),0]);
        start=end;
      }
    }
    for(let x of [4.81,9.68]){
      box(stone,dark,x*side,1.28,0,1.41,10.7,3.24);
      for(let j=0;j<10;j++)box(stone,rock,x*side,j*.82-.5,1.71,1.03,.806,.41);
      for(let y of [0,4.15,5.28,7.13]){
        box(stone,dark,x*side,y,0,1.86,.34,3.92);
        box(stone,rock,x*side,y+.245,0,1.69,.154,3.69);
        if(snow)box(matte,moss,x*side,y+.36,0,1.78,.086,3.78);
      }
      box(stone,rock,x*side,7.8,0,1.25,.86,2.61);
      box(stone,dark,x*side,8.29,0,1.52,.21,2.84);
    }
    for(let y of [-.64,2.1,4.78])box(bronze,brass,4.02*side,y,.34,.24,.34,2.32);
    rod(bronze,brass,[3.67*side,-3,.39],[3.67*side,6.8,.39],.09);
    box(stone,dark,3.69*side,4.88,.16,1.48,1.62,2.12,[0,0,side*PI/4]);
  }
  for(let i=0;i<7;i++)box(stone,rock,1.255*(i-3),5.66,0,1.247,1.45,2.84);
  box(stone,dark,0,6.58,0,21.9,.58,2.92);
  box(stone,rock,0,6.97,0,22.15,.21,3.15);
  if(snow)box(matte,moss,0,7.142,0,22.12,.14,3.14);
  for(let i=0;i<27;i++){
    const x=rand(-10,10),h=rand(.34,2.8),z=abs(x)<4?1.64:2.04;
    tube(plant,0x4c5126,[[x,7.07,z-.56],[x,6.97,z],[x-.07,6.64,z+.05],[x+.21,6.69-h,z+.04]],.026,.011,6,4);
    for(let j=0;j<5;j++)emit(bladeLeaf,plant,moss,x+.04*j,6.69-h*j/5,z+.07,[.66,j%2?1.02:-1.05,.12],.7,.31,.34);
  }
  // Runoff collects below drip mouldings, with trailing moss only outside moving parts.
  for(let i=0;i<57;i++){
    const side=i%2?-1:1,lip=i%3?4.81:9.68,x=side*(lip+rand(-.69,.69));
    const cap=[4.15,5.28,7.13][i%3],extent=rand(.09,.84),ledge=snow?moss:autumn?0x756538:0x59652c;
    ball(matte,ledge,x,cap+.31,1.835,rand(.08,.29),.073,.116);
    tube(plant,ledge,[[x,cap+.25,1.89],[x,cap+.13,2.01],[x+.048,cap-extent,1.96]],.048,.009,5,4);
  }
  const gate=group('F05 • sluice leaf',-43,8,-36);
  box(timber,bark,0,.42,-.053,7.82,6.41,.094);
  for(let i=0;i<18;i++)box(timber,i%3?log:bark,(i-8.5)*.434,.42,.06,.426,6.42,.29);
  for(let y of [-1.84,.11,2.73,3.51]){
    box(timber,bark,0,y,.263,7.79,.361,.195);
    for(let d of [-1,1]){
      box(bronze,brass,2.41*d,y,.39,2.82,.24,.07);
      for(let j=0;j<5;j++)cyl(bronze,gold,d*(1.19+j*.59),y,.451,.052,.061,.076,6,flat);
    }
  }
  for(let x of [-.22,.22])box(bronze,brass,x,.42,.384,.19,6.47,.12);
  group('F05 • bypass and handwheel mount',-51,8,-34);
  box(stone,dark,0,.08,-.52,1.44,.31,1.13);
  for(let x of [-.28,.28]){
    box(bronze,patina,x,.67,-.43,.21,1.18,.23);
    rod(bronze,brass,[x,.23,-.99],[x,1.03,-.43],.065);
  }
  cyl(bronze,dark,0,1.05,-.97,.095,.095,2.16,12,flat);
  tube(bronze,patina,[[.41,.51,-1.92],[.41,.51,-.24],[.61,.48,.35],[1.05,.47,.35]],.17,.175);
  for(let x of [.85,1.08])ring(bronze,brass,x,.47,.35,.194,.04,[0,PI/2,0],14);
  rod(bronze,brass,[-.46,.2,-.27],[-.742,.19,.51],.043);
  const pedal=group('F05 • pressure pedal',-51,8,-34);
  box(bronze,brass,-.74,.19,.51,.28,.07,.24,[-.25,0,0]);
  for(let i=0;i<4;i++)box(bronze,gold,-.74,.22+i*.015,.42+.055*i,.24,.026,.021);
  // Flanged axle and locknuts on the fixed housing, away from the hand contact surface.
  for(let z of [-.465,-.278]){
    cyl(bronze,patina,0,1.05,z,.272,.281,.093,20,flat);
    ring(bronze,brass,0,1.05,z+.056,.249,.017,null,20);
    for(let j=0;j<6;j++){
      const a=j*TAU/6;cyl(bronze,brass,.213*cos(a),1.05+.213*sin(a),z+.064,.033,.034,.036,6,flat);
    }
  }
  const wheel=group('F05 • copper handwheel',-51,9.05,-34);
  ring(bronze,brass,0,0,0,.642,.059,null,40);ring(bronze,gold,0,0,.032,.637,.029,null,40);
  for(let i=0;i<8;i++){
    const a=TAU*i/8;
    rod(bronze,brass,[0,0,0],[.64*cos(a),.64*sin(a),0],.043,.029);
    cyl(bronze,gold,.534*sin(a),.534*cos(a),.025,.031,.033,.058,6,flat);
  }
  cyl(bronze,patina,0,0,0,.143,.177,.23,12,flat);cyl(bronze,gold,0,0,.135,.072,.079,.068,6,flat);
  cyl(timber,log,.64,0,.124,.044,.03,.27,9,flat);
  ring(bronze,gold,0,0,.117,.113,.012,null,24);
  for(let j=0;j<8;j++){
    let a=j*TAU/8;const x=cos(a),y=sin(a);
    rod(bronze,patina,[x*.481,y*.481,0],[x*.526,y*.526,0],.044,.046,9);
    rod(bronze,gold,[x*.201,y*.201,0],[x*.216,y*.216,0],.048,.047,9);
  }
  for(let z of [.068,.251])ring(bronze,gold,.64,0,z,.043,.009,null,16);
  group('F05 • overshot axle',-49.1,8,-33);
  for(let z of [-.59,.59]){
    rod(timber,bark,[-1.05,-1.5,z],[0,1.31,z],.16);rod(timber,bark,[1.05,-1.5,z],[0,1.31,z],.16);
  }
  cyl(bronze,patina,0,1.31,-.65,.16,.16,3.21,12,flat);
  const mill=group('F05 • waterwheel',-49.1,9.31,-33);
  for(let z of [-.41,.41]){
    ring(timber,log,0,0,z,1.62,.105,null,24);
    for(let j=0;j<10;j++){
      let a=j*TAU/10;
      rod(timber,log,[0,0,z],[1.63*sin(a),1.63*cos(a),z],.071);
    }
    ring(bronze,brass,0,0,z,.29,.068,null,16);
    const s=Math.sign(z);
    cyl(timber,log,0,0,z,.341,.374,.143,12,flat);
    cyl(bronze,patina,0,0,z+s*.083,.221,.212,.086,16,flat);
    ring(bronze,brass,0,0,z+s*.093,1.623,.028,null,30);
    for(let i=0;i<20;i++){
      const a=i*TAU/20;
      box(bronze,i%3?0x604938:patina,1.626*sin(a),1.626*cos(a),z+s*.102,.113,.273,.033,[0,0,-a]);
      cyl(bronze,gold,1.626*sin(a),1.626*cos(a),z+s*.134,.029,.034,.044,6,flat);
    }
  }
  for(let j=0;j<20;j++){
    let a=j*TAU/20;
    box(timber,j%3?log:0x936639,1.65*sin(a),1.65*cos(a),0,.071,.54,.94,[0,0,-a]);
  }

  // F07. Nine hinged door rafts with twin drums. They beach beside the east bank after drawdown.
  const raft=group('F07 • pontoon',23,2.45,51);
  for(let i=0;i<9;i++){
    let x=2*i-8;
    for(let z of [-.69,.69]){
      if(i>=2&&i<=6){
      cyl(timber,0x855135,x,-.41,z,.325,.325,1.52,12,rz);
      for(let d of [-.54,.54])ring(bronze,dark,x+d,-.41,z,.326,.029,[0,PI/2,0],12);
      }
      box(timber,log,x,-.101,z,1.98,.109,.143);
    }
    for(let j=0;j<7;j++){
      box(timber,j%3?0x89573b:0xa57a4f,x+(j-3)*.278,-.033,0,.269,.066,2.05+rand(-.035,.031));
    }
    if(snow)for(let z of [-.86,.8])ball(matte,moss,x,.034,z,.875,.047,.168);
    for(let z of [-.925,.925]){
      box(bronze,dark,x,-.006,z,1.94,.035,.093);
      box(timber,0xbc864d,x+.92,.038,z,.128,.115,.21,[.211,.174,.04]);
      rod(timber,bark,[x-.88,-.18,z],[x-.88,.62,z],.05);
      for(let j=0;j<3;j++)ring(matte,rope,x-.88,.46+j*.034,z,.067,.018,flat,8);
      if(i<8)tube(matte,rope,[[x-.88,.5,z],[x+.1,.28,z],[x+1.12,.5,z]],.023,.023,6,5);
    }
  }

  // F08. Pivot on south scar. Flattened crown gives a 2.30 m tread at y=3.
  const trunk=group('F08 • windthrow',50,1.85,22.16);
  const shaft=new T.CylinderGeometry(1,1,1,62,57),p=shaft.attributes.position;
  const tintShaft=[];
  for(let i=0;i<p.count;i++){
    const u=p.getY(i)+.5,a=p.getX(i),b=p.getZ(i),az=Math.atan2(a,b);
    const wave=az+.023*sin(31*u+az*2)+.007*cos(53*u);
    const furrow=.5+.5*cos(wave*21+sin(wave*3)+.31*cos(44*u));
    const k=1.69-u*.14+.043*sin(19*a+u*5)+.019*cos(b*55)+.046*furrow-.022;
    const x=a*k+.028*sin(9*u);
    // Keep the main tread at y=3. The weathered outer lips drop around the trunk.
    const edge=clamp((abs(x)-.84)/.36);
    const top=1.15-.115*clamp(max(1.155-u*25.9,u*25.9-23.10))-.068*edge*edge+.009*(furrow-.4);
    const isTop=b*k>=top;
    const cut=isTop?1.04+.28*pow(clamp(1-abs(x)*1.08),2)+.1*sin(17*x+u*4):.67+.45*furrow;
    const underRope=clamp(1.5-2*min(abs(u*25.9-2.15),abs(u*25.9-21.15)));
    tintShaft.push(cut*(1-.26*underRope)*(.95+.069*sin(37*u+17*a)));
    p.setXYZ(i,x,min(top,b*k),-25.9*u);
  }
  shaft.setAttribute('tint',new T.Float32BufferAttribute(tintShaft,1));
  shaft.computeVertexNormals();emit(shaft,timber,0x705840,0,0,0,null,1,1,1,7,8.6);
  // Short longitudinal splits with a pale weathered shoulder, away from the wedge.
  const splitRng=random(438);
  for(let i=0;i<75;i++){
    const x=(splitRng()-.5)*1.72,z=-3.08-splitRng()*17.14;
    const reach=.14+splitRng()**2*2.95;
    const knots=[];
    for(let k=0;k<5;k++){
      const t=k*.25;
      knots.push([x+.033*sin(6*t+i)+.011*sin(14*t),1.157+.002*sin(t*5),z-reach*t]);
    }
    tube(matte,i%7?0x362c22:0xb19467,knots,i%7?.009:.015,.001,5,3);
  }
  for(let j=0;j<14;j++){
    const a=rand(2.56,6.92);
    const f=rand(2.5,6.1),len=rand(1.1,4),z=rand(-25,-19);
    tube(timber,bark,[[1.18*cos(a),1.18*sin(a),z],[f*.6*cos(a),f*.6*sin(a)-.34,z-len*.5],[f*cos(a),f*sin(a),z-len]],.22,.023);
  }
  for(let i=0;i<24;i++){
    const a=rand(2.55,6.88);
    const x=1.56*cos(a),y=1.56*sin(a);
    tube(timber,i%3?log:bark,[[x*1.04,y*1.04,0],[x*1.05,y*1.05,-5],[x+.06,y-.09,-11],[x-.07,y+.04,-18],[x,y,-25.5]],.068,.034,20,5);
  }
  const deck=group('F08 • broken landing boards',50,3,22.16);
  for(let j=0;j<7;j++)box(timber,log,0,.027,-22.31-j*.315,2.07,.078,.303,[0,.016*sin(j),0]);
  if(snow){
    // Wind-packed snow adheres to the broken edge in continuous drifts. Keep both
    // lashing bands exposed and the centre line visibly scuffed through to wood.
    for(const sign of [-1,1]){
      const drift=new T.PlaneGeometry(1,1,7,128),dp=drift.attributes.position,lum=[];
      for(let i=0;i<=128;i++)for(let j=0;j<=7;j++){
        const z=-.48-i*.187,t=j/7;
        const from=.73+.102*sin(.9*z+sign)+.074*sin(z*2.7-.39*sign)+.03*sin(z*13);
        const to=1.25+.051*sin(z*2.3)+.031*sin(z*17);
        const pinch=clamp(3*(min(abs(z+2.15),abs(z+21.15))-.64));
        const billow=.104+.044*sin(z*2.2+sign)+.025*sin(z*5.3)+.01*sin(z*14.1);
        const y=pinch*billow*pow(max(.001,sin(PI*t)),.64)-.015-.285*pow(t,7);
        dp.setXYZ(i*8+j,sign*(from+(to-from)*t),y,z);
        lum.push(.80+.18*pinch+.112*sin(z+sign*t)-.3*pow(t,5));
      }
      if(sign>0){
        const idx=drift.index.array;
        for(let j=0;j<idx.length;j+=3){const a=idx[j];idx[j]=idx[j+1];idx[j+1]=a}
      }
      drift.setAttribute('tint',new T.Float32BufferAttribute(lum,1));
      drift.computeVertexNormals();emit(drift,matte,0xe3ebf1);
      for(let j=0;j<56;j++){
        const z=-3.24-r()*16.86;
        ball(matte,0xc7d2d9,sign*rand(.57,.89),.013,z,rand(.025,.126),rand(.014,.039),rand(.039,.241));
      }
      for(let j=0;j<13;j++){
        const z=-3.28-r()*16.3;
        cyl(matte,0xabbfc6,sign*1.26,-.286,z,.044,.003,rand(.13,.55),5);
      }
    }
  }else{
    for(let j=0;j<114;j++){
      const z=-3.28-r()*16.3,side=j%2?-1:1,k=rand(.087,.306);
      emit(fallenLeaf,plant,j%3?0x916032:0xc58639,side*rand(.48,1.01),.018,z,[.016,rand(0,TAU),.14],k,k*.26,k);
    }
  }
  const split=group('F08 • winter fissure',50,3,22.16);
  if(snow){
    tube(matte,0x251b17,[[1.12,.022,-1.69],[.67,.016,-1.88],[.37,.01,-1.82],[-.2,.013,-2.3]],.062,.006);
  }
  function wrap(z,j){
    const e=z+j*.142,R=z<-10?1.56:1.68,g=new T.TorusGeometry(R,.074,6,34);
    const a=g.attributes.position,shade=[];
    for(let i=0;i<a.count;i++){
      const x=a.getX(i),y=a.getY(i),nz=g.attributes.normal.getZ(i);
      if(y>1.15)a.setY(i,1.17+.059*g.attributes.normal.getY(i));
      // At the contact point keep the first two wraps still under the fingers.
      if(j>1)a.setZ(i,a.getZ(i)+.017*sin(2.7*x+.31*j)+.018*cos(2*y-.81*j));
      shade.push(1-.25*abs(nz)-.06*(j%3)+.054*sin(6*x+y*4));
    }
    g.setAttribute('tint',new T.Float32BufferAttribute(shade,1));
    g.computeVertexNormals();emit(g,matte,rope,0,0,e,null,1,1,1,R*2,1);
  }
  function mooring(d,anchor){
    cyl(timber,log,d*1.69,1.23,anchor,.132,.174,1.27,10);
    for(let j=0;j<4;j++)ring(matte,rope,d*1.69,1.36+j*.096,anchor,.161,.053,flat,12);
  }
  // The rehearsal starts on the southwest post, the story shot at the log lip.
  const working=group('F08 • first wraps',50,1.85,22.16);
  mooring(-1,.67);
  wrap(-2.65,0);wrap(-2.65,1);
  const tie=group('F08 • lashings',50,1.85,22.16);
  for(const z of [-2.65,-21.65]){
    for(let j=z< -10?0:2;j<8;j++)wrap(z,j);
    for(let d of [-1,1]){
      const anchor=z<-10?-24.76:.67;
      if(z< -10||d>0)mooring(d,anchor);
      // The two taut leads run outside the deck. A crossing turn and frapping
      // bind the broad wraps down into the flank, with a short unravelled tail.
      for(let j=0;j<2;j++){
        const zza=z+j*.67+.12;
        tube(matte,rope,[[d*1.69,1.37+j*.14,anchor],[d*1.71,1.18+j*.12,.7*anchor+.3*zza],
          [d*1.55,.88+j*.07,zza],[d*1.48,.69,zza]],.054,.049,9);
      }
      for(let j=0;j<2;j++){
        const t=.078*j;
        tube(matte,rope,[[d*1.58,.24,z+1.08],[d*1.65,.58+t,z+.89],[d*1.51,.927+t,z+.46],
          [d*1.23,1.16+t,z+.05],[d*1.15,1.162,z-.09]],.046,.04,10);
      }
      for(let j=0;j<4;j++){
        const h=1.43+j*.048;
        ring(matte,rope,d*1.69,h,anchor,.188,.024,[PI*.5+.21,j*.34,.34],15);
      }
      const tail=[[d*1.86,1.51,anchor],[d*1.91,1.33,anchor+.18],[d*1.88,1.08,anchor+.22]];
      tube(matte,rope,tail,.042,.036,7);
      for(let j=0;j<5;j++)tube(matte,rope,[tail[2],[d*(1.88+.026*sin(j)),1.03,anchor+.219+.026*cos(j)],
        [d*(1.86+.069*sin(j)),.93+r()*.059,anchor+.185+.058*cos(j)]],.012,.002,5,4);
    }
  }
  tube(matte,rope,[[.46,1.235,-22.88],[.78,1.258,-22.49],[1.09,1.234,-22.13],[1.32,1.082,-21.57]],.049,.054,11);
  tube(matte,rope,[[.45,1.241,-22.89],[.88,1.248,-23.17],[1.31,1.35,-24.15],[1.67,1.47,-24.76]],.048,.052,12);
  const loop=group('F08 • north knot',50.45,3.017,-.72);
  for(let j=0;j<3;j++)ring(matte,rope,-.056*j,.078,0,.168,.048,[.18,1.02,.26],14);
  tube(matte,rope,[[0,.13,0],[.23,.135,-.44],[.32,.043,-.74],[.57,-.37,-1.11]],.052,.033);
  const wedge=group('F08 • cedar key',50.285,3,22.16);
  box(timber,0xe3ac66,.69,.094,-1.79,.25,.23,.147,[.13,.44,-.11]);
  box(timber,0xc99052,.71,.224,-1.79,.33,.062,.165,[.13,.44,-.11]);
  const spray=group('F05 • relief spray',-49.91,8.47,-33.65);
  for(let j=0;j<10;j++){
    const d=rand(-.22,.22), e=rand(.98,1.45);
    tube(matte,j%3?0xa5cbd0:0xe7fffb,[[0,0,0],[.68,d*.3,d],[e,-.19,d*1.9],[e*1.7,-1.45,d*3.8]],.035,.012,9,4);
  }

  // F10. A true four-metre portal between piers. No solid cube behind the doors.
  group('F10 • clock masonry',44,7,-66);
  const slate=0x46493d, cobble=0x747266;
  box(stone,slate,0,3.52,-4.6,11.54,7.5,2.36);
  for(const side of [-1,1]){
    box(stone,slate,side*4.81,3.53,0,1.93,7.45,11.49);
    for(let j=0;j<9;j++)box(stone,cobble,side*3.89,.406+.808*j,4.73,3.72,.795,2.37);
    for(let x of [2.44,3.28])cyl(stone,rock,side*x,3.24,5.98,.28,.323,6.46,12);
    for(let y of [.27,1.12,5.74,6.12])box(stone,dark,side*2.94,y,5.22,1.82,.286,2.36);
    for(let i=0;i<6;i++)cyl(bronze,brass,side*2.47,1.69+i*.68,6.27,.053,.056,.1,8,flat);
  }
  box(stone,dark,0,6.81,4.72,5.82,1.22,2.44);
  for(const side of [-1,1])rod(stone,rock,[side*3.45,6.32,6.01],[0,8.85,6.01],.25,.26,8);
  for(let j=0;j<22;j++){
    const h=7.15+(j+.5)*1.47;
    box(stone,j%3?slate:dark,0,h,0,11.52,1.48,11.51);
    for(let d of [-1,1])for(let x of [-5.14,5.14]){
      const wd=1.76-j*.038;
      box(stone,cobble,x,h,5.16*d,wd,1.466,wd);
    }
  }
  for(let y of [7.25,12,19.22,25.36,26,37.53,39.3]){
    box(stone,dark,0,y,0,12.24,.27,12.21);
    box(stone,cobble,0,y+.235,0,12.52,.208,12.5);
    if(snow)box(matte,moss,0,y+.386,0,12.44,.118,12.49);
  }
  for(let i=0;i<7;i++){
    const x=(i-3)*.754;
    box(matte,0x201d17,x,14.15,5.79,.58,9.12,.067);
    box(stone,rock,x+.32,14.17,5.91,.133,9.67,.31);
    for(let j=0;j<5;j++)box(bronze,brass,x,10.72+j*1.72,5.88,.62,.064,.087);
  }
  ring(bronze,brass,0,22.23,5.84,2.83,.137,null,42);
  for(let j=0;j<8;j++){
    const a=TAU*j/8;
    ring(bronze,patina,1.83*sin(a),22.23+1.83*cos(a),5.93,.86,.079,null,16);
    rod(bronze,brass,[0,22.23,5.97],[2.67*sin(a),22.23+2.67*cos(a),5.97],.054);
  }
  for(let i=0;i<4;i++){
    const a=i*PI/2;
    for(let j=-2;j<=2;j++){
      const x=5*cos(a)+1.71*j*sin(a),z=5*sin(a)-1.71*j*cos(a);
      box(stone,rock,x,40.62,z,.55,2.21,.62);
    }
    const x=5.2*(cos(a)-sin(a)),z=5.2*(cos(a)+sin(a));
    cyl(stone,slate,x,40.55,z,.55,.79,2.5,8);cyl(bronze,patina,x,43.17,z,.041,.82,3.23,8);
    ball(bronze,gold,x,44.83,z,.128,.166,.128);
  }
  box(stone,dark,0,41.56,0,10.65,.41,10.61);
  cyl(bronze,patina,0,43.02,0,.54,7.84,2.62,4,[0,PI/4,0]);
  cyl(bronze,gold,0,44.57,0,.04,.32,.94,8);
  // Ancient buttress roots leave the full door reveal free.
  for(let side of [-1,1])for(let j=0;j<6;j++){
    const z=j<3?5.67:rand(-5,4),x=(j<3?3.92+j*.82:5.72)*side;
    const reach=rand(8.3,13.6)*side, end=j<3?rand(8,13):z+rand(-4,2);
    const radius=rand(.42,1.14),top=rand(17.7,32);
    const path=[[reach,-.61,end],[x*1.34,1.33,.43*end+.57*z],[x+.41*side,5.15,z+.83],
      [x+.23*side,10,z+.37],[x-.08*side,top*.72,z-.47],[x+.33*side,top,z-.61]];
    tube(timber,bark,path,radius,.105,22,9);
    tube(timber,log,path.map(([a,b,c])=>[a-side*.32,b,c+.24]),radius*.69,.058,22,7);
    if(snow)tube(matte,moss,path.slice(0,3).map(([a,b,c])=>[a,b+radius*.72,c]),radius*.54,.084);
    for(let q=0;q<5;q++){
      const pos=path[1+floor(r()*4)];
      tube(timber,bark,[pos,[pos[0]+side*.67,pos[1]-.77,pos[2]+.68],[pos[0]+side*1.54,pos[1]-rand(1.2,3.3),pos[2]+1.48]],.11,.018,6,5);
    }
  }
  for(let j=0;j<36;j++){
    const side=r()<.5?-1:1,x=side*rand(3.28,6.16),y=[12.3,19.48,26.17,39.45][j%4],h=rand(.61,3.35);
    tube(plant,0x4a592f,[[x,y,5.76],[x,y+.013,6.36],[x+.09,y-h*.43,6.52],[x-.24,y-h,6.52]],.04,.018,6,4);
    for(let i=0;i<7;i++)emit(bladeLeaf,plant,moss,x-.032*i,y-i*h*.14,6.49,[.92,i%2?-1.18:1.15,.27],1.48,.46,.74);
  }
  // Raised dial. A quarter turn = one season. The slim sweep makes one turn a minute.
  const markings=gems.map(g=>g.clone());
  group('F10 • season dial',44,39,-59.63);
  cyl(stone,dark,0,0,-.28,5.45,5.51,.84,64,flat);
  cyl(bronze,0x4b4133,0,0,.15,5.09,5.15,.21,64,flat);
  for(let [radius,depth] of [[5.29,.132],[5.02,.067],[4.62,.038],[3.66,.065],[3.37,.033],[.69,.072]])
    ring(bronze,gold,0,0,.285,radius,depth,null,64);
  for(let i=0;i<60;i++){
    const a=TAU*i/60,major=i%5===0;
    box(bronze,gold,4.82*sin(a),4.82*cos(a),.312,major?.085:.042,major?.36:.153,.095,[0,0,-a]);
  }
  const roman=['XII','I','II','III','IV','V','VI','VII','VIII','IX','X','XI'];
  for(let i=0;i<12;i++){
    const a=TAU*i/12;
    [...roman[i]].forEach((v,j)=>{
      let u=(j-(roman[i].length-1)/2)*.398;
      function bar(slope,off){
        const x=4.11*sin(a)+(u+off)*cos(a),y=4.11*cos(a)-(u+off)*sin(a);
        box(bronze,0xffda8f,x,y,.312,.081,.653,.114,[0,0,-a+slope]);
      }
      if(v==='I')bar(0,0);else {bar(-.397,v==='X'?0:.113);bar(.397,v==='X'?0:-.113)}
    });
  }
  for(let i=0;i<4;i++){
    const a=i*PI/2,x=2.16*sin(a),y=2.16*cos(a);
    ring(bronze,brass,x,y,.34,.99,.075,null,28);
    glyph(markings[i],i,x,y,.37,.78);
  }
  cyl(bronze,gold,0,0,.53,.346,.38,.61,16,flat);
  const hand=group('F10 • season hand',44,39,-59.09);
  box(bronze,0xf4bf73,0,1.27,0,.164,4.61,.125);box(bronze,gold,0,3.49,0,.36,.36,.17,[0,0,PI*.25]);
  ring(bronze,gold,0,-1.03,0,.264,.072);
  const sweep=group('F10 • second sweep',44,39,-58.94);
  box(bronze,0xf0c293,0,1.76,0,.085,5.43,.092);
  const doors=[];
  for(let side of [-1,1]){
    doors.push(group('F10 • sliding doors',44+side,7,-60.22));
    box(timber,bark,0,3.04,-.133,2.004,6.08,.066);
    for(let j=0;j<6;j++)box(timber,log,(j-2.5)*.332,3.04,0,.324,6.06,.221);
    for(let y of [.35,1.49,4.61,5.82]){
      box(bronze,patina,0,y,.156,1.98,.23,.115);
      for(let i=0;i<6;i++)cyl(bronze,gold,(i-2.5)*.332,y,.233,.048,.053,.06,8,flat);
    }
    ring(bronze,brass,-.39*side,2.68,.17,.41,.086);
  }
  group('F10 • threshold',44,7,-60);
  for(let j=0;j<6;j++)box(stone,cobble,0,-.029,1.46-j*.73,4.02,.088,.72);
  box(bronze,brass,0,.019,0,4.023,.016,.088);
  for(let j=0;j<3;j++)ring(gems[j],0xffecbd,0,.027,-5.5,1.55+j*.274,.028,flat,42);
  for(let j=0;j<3;j++){
    const x=(j-1)*1.08;cyl(bronze,brass,x,7.28,.36,.453,.474,.25,18,flat);
    glyph(gems[j],j,x,7.28,.51,.39);
  }
  // Interior gallery, visible only through the actual aperture. A smaller repeater
  // carries the same hands as the facade so the time remains legible from inside.
  group('F10 • vaulted chamber',44,7,-66);
  for(let side of [-1,1])for(let j=0;j<4;j++){
    const x=side*3.39,z=-2.92+j*2.34;
    cyl(stone,cobble,x,2.63,z,.238,.32,5.31,10);
    for(let y of [.18,.46,4.95,5.18])cyl(bronze,brass,x,y,z,.421,.45,.164,10);
    tube(stone,rock,[[x,5.26,z],[x*.86,5.95,z],[x*.51,6.4,z],[0,6.89,z]],.245,.136,10,8);
  }
  for(let j=0;j<8;j++){
    let x=(j-3.5)*.756;
    box(stone,dark,x,3.34,-3.38,.738,6.66,.118);
    rod(bronze,brass,[x,.21,-3.29],[x,6.21,-3.29],.032);
  }
  cyl(bronze,0x423b33,0,3.19,-3.19,2.18,2.18,.18,40,flat);
  for(let k of [1.56,2.11])ring(bronze,gold,0,3.19,-3.031,k,.066,null,48);
  for(let i=0;i<12;i++){
    const a=TAU*i/12;
    box(markings[floor(i/3)],0xffe1ad,1.84*sin(a),3.19+1.84*cos(a),-3.01,.063,i%3===0?.42:.25,.098,[0,0,-a]);
  }
  for(let j=0;j<4;j++)glyph(markings[j],j,1.16*sin(j*PI/2),3.19+1.16*cos(j*PI/2),-3.016,.368);
  const insideHand=group('F10 • inner hand',44,10.19,-68.89);
  box(bronze,0xffdb84,0,.66,0,.092,1.95,.098);
  cyl(bronze,gold,0,0,.086,.153,.155,.26,12,flat);
  const insideSweep=group('F10 • inner sweep',44,10.19,-68.76);
  box(bronze,0xffcd8b,0,.87,0,.032,2.2,.057);
  // Light travels up the clock facade from the three receivers after the last crossing.
  const rays=group('F10 • final relay',44,7,-60);
  const beam=new T.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:.56,blending:T.AdditiveBlending,depthWrite:false});
  for(let i=0;i<3;i++){
    const x=(i-1)*1.08;
    tube(beam,shine[i],[[x,7.3,.58],[x*3,11.3,1.1],[x*5.73,28.3,1.25],[x*5.59,35.2,1.31],[0,45.1,-5.81]],.068,.019,30);
  }
  finish();rays.children.forEach(m=>{m.castShadow=m.receiveShadow=false});
  // Analytic integral of a smoothstep velocity ramp. Scrubbing in either direction
  // preserves rotor phase. The vanes coast for four seconds after the gate seats.
  function span(t,start,seconds){
    const f=clamp((t-start)/seconds);
    return seconds*f*f*f*(1-.5*f)+max(0,t-start-seconds);
  }
  function scriptedWheel(clock){
    const a=min(clock,584);
    return -.58*span(a,135,11)-.97*span(a,360,6)+1.55*span(a,572,12);
  }
  // Director mode has no prescribed opening or closing time. Respond to its own gate.
  let previousTime,velocity=0,angle=0;
  return (t,state)=>{
    const clock=state.time??(state.won?1431:t);
    const lift=state.lift??Number(!!state.gate),drop=state.drop??Number(!!state.low);
    gate.position.y=8+lift*3.65;
    wheel.rotation.z=-lift*TAU*1.65;
    if(state.pass===undefined){
      mill.rotation.z=scriptedWheel(clock);
    }else{
      const dt=Math.max(0,clock-(previousTime??clock));
      if(previousTime===undefined||clock<previousTime){angle=0;velocity=0}
      previousTime=clock;
      const target=season<2?(rain?1.55:.58)*lift:0;
      const next=target+(velocity-target)*Math.exp(-2.6*dt);
      angle-=dt*target+(velocity-next)/2.6;
      velocity=next<.0005?0:next;
      mill.rotation.z=angle;
    }
    rays.visible=!!state.won;
    pedal.position.y=8-.078*(state.pedal??Number(!!state.bypass));
    spray.visible=!!state.bypass;
    spray.scale.z=1+.107*sin(17*t);
    roots.visible=covered.visible=!state.roots;
    altars[1].visible=season>0;
    altars[2].visible=season>1;
    litter.visible=autumn&&!state.swept&&state.lights<3;
    raft.visible=!!state.floating;
    raft.position.set(23+.3*drop,2.45-2.05*drop,51-6.85*drop);
    raft.rotation.y=-1.123*drop;
    const u=state.fallT??Number(!!state.fallen);
    trunk.rotation.x=(1-u)*1.24;
    deck.visible=!!state.fallen;
    working.visible=!!(state.lashing||state.tied);
    tie.visible=!!state.tied;
    wedge.visible=!!state.wedge;
    split.visible=snow&&!!state.crack;
    loop.visible=!!state.tied;
    const loosen=state.knot===undefined?clamp((clock-1408)/2):Number(state.pass===0&&state.crack&&!state.knot)
    loop.rotation.x=snow?-.42*loosen:0;
    loop.rotation.y=snow?.28*loosen:0;
    hand.rotation.z=-clock*TAU/1440;
    sweep.rotation.z=-clock*TAU/60;
    insideHand.rotation.z=hand.rotation.z;
    insideSweep.rotation.z=sweep.rotation.z;
    for(let j=0;j<4;j++)gems[j].emissiveIntensity=(j<state.lights||j===3&&state.open)?(state.won?2.7:1.36):.012;
    for(let j=0;j<4;j++)markings[j].emissiveIntensity=clock<5?(clock>=j?1.52:.01):(j===season?1.63:.04);
    for(let j=0;j<2;j++)doors[j].position.x=44+(j*2-1)*(state.open?3.16:1);
  };
}
