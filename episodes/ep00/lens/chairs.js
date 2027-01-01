// EP00 · six seats sharing one set of geometries. +Z is forward, y=.45 at the seat.
function setChairClay(group,white=true){
  group.traverse(node=>{
    const m=node.material,p=m?.userData;
    if(!p?.seatPart)return;
    m.color.setHex(white?p.clayColor:p.originalColor);
    m.metalness=white?0:p.metal;
    m.roughness=white?.81:p.roughness;
  });
  return group;
}
function makeChair(THREE,white=false){
  const T=THREE,chair=new T.Group(),{PI,sin,cos,abs,pow,min,max,sqrt,exp}=Math,TAU=2*PI;
  chair.name='骰庭 · 卷顶雕花高背椅';
  const batches=[];
  function part(name,color,clayColor,roughness,metal,cloth=false){
    const N=128,pixels=new Uint8Array(N*N*4);
    let seed=14317;
    const rnd=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
    for(let j=0;j<N;j++)for(let i=0;i<N;i++){
      const u=i/N*TAU,v=j/N*TAU;
      const thread=.36*sin(u*48)+.4*sin(v*48)+.2*sin(48*(u+v));
      const grain=sin(25*u+1.27*sin(2*u+v)+.64*cos(7*u-v)+.11*sin(11*v));
      const f=(cloth?thread:grain)*.56+(rnd()-.5);
      const a=min(255,229+f*23);
      pixels.set([a,a,a,255],(i+N*j)*4);
    }
    const t=new T.DataTexture(pixels,N,N,T.RGBAFormat);
    t.wrapS=t.wrapT=T.RepeatWrapping;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=t.needsUpdate=true;
    const m=new T.MeshStandardMaterial({name,color,roughness,metalness:metal,map:t,roughnessMap:t,bumpMap:t,bumpScale:cloth?.0007:.00038,vertexColors:true,side:T.DoubleSide});
    m.userData={seatPart:true,originalColor:color,clayColor,roughness,metal};
    const b={m,p:[],idx:[],uv:[],c:[]};batches.push(b);return b;
  }
  const oak=part('座椅 · 胡桃木',0x593326,0xb1aba3,.54,.03);
  const trim=part('座椅 · 鎏铜线脚',0xb99055,0xd6d1c8,.54,.44);
  const pad=part('座椅 · 酒红织绒',0x722934,0xada9a4,.94,0,true);
  const welt=part('座椅 · 编绳滚边',0x965744,0xc7c1ba,.78,.07,true);
  function patch(b,n,m,fn,U=1,V=1){
    const start=b.p.length/3;
    for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){
      const u=i/n,v=j/m,[x,y,z,o=1]=fn(u,v,i,j);
      b.p.push(x,y,z);b.c.push(o,o,o);b.uv.push(u*U,v*V);
      if(i&&j){let r=start+j*(n+1)+i,s=r-n-1;b.idx.push(s-1,s,r,s-1,r,r-1)}
    }
  }
  function spindle(b,x,z,profile,n=12,flute=0){
    patch(b,n,profile.length-1,(u,v,i,j)=>{
      const [y,r,a=1]=profile[j],t=u*TAU,g=flute*sin(t*7),rad=r*(1+.035*g);
      return [x+rad*cos(t),y,z+rad*sin(t),a*(1+.067*g)];
    },.75,2);
  }
  function pipe(b,curve,r,steps=28,div=6,A=1){
    const points=Array.from({length:steps+1},(_,i)=>new T.Vector3(...curve(i/steps)));
    const frames=points.map((p,i)=>{
      const f=points[min(steps,i+1)].clone().sub(points[max(0,i-1)]).normalize();
      const h=(abs(f.z)>.97?new T.Vector3(1,0,0):new T.Vector3(0,0,1)).cross(f).normalize();
      return [p,h,f.clone().cross(h)];
    });
    patch(b,div,steps,(u,v,i,j)=>{
      const [p,h,t]=frames[j],a=u*TAU;
      const q=p.clone().addScaledVector(h,r*cos(a)).addScaledVector(t,r*sin(a));
      return [q.x,q.y,q.z,A*(.84+.16*sin(a))];
    },.3,3);
  }
  function joiner(x,y,z,w,h,d){
    for(const k of [-1,1]){
      patch(oak,1,1,(u,v)=>[x+(u-.5)*w,y+(v-.5)*h,z+k*.5*d,.76]);
      patch(oak,1,1,(u,v)=>[x+k*.5*w,y+(v-.5)*h,z+(u-.5)*d,.82]);
      patch(oak,1,1,(u,v)=>[x+(u-.5)*w,y+k*.5*h,z+(v-.5)*d,.67]);
    }
  }
  const signed=(x,k)=>Math.sign(x)*pow(abs(x),k);
  const perimeter=(u,w,d)=>[w*signed(cos(TAU*u),.235),d*signed(sin(TAU*u),.235)];
  function cushion(b,profile,n=44){
    patch(b,n,profile.length-1,(u,v,i,j)=>{
      const [y,w,d,a=1]=profile[j],[x,z]=perimeter(u,w,d);
      return [x,y,z,a];
    },6,1.4);
  }
  // Separate rail, sprung cushion, and a continuous corded seam.
  cushion(oak,[[.313,0,0,.48],[.313,.225,.202,.72],[.317,.239,.213,.87],[.326,.243,.214],[.33,.236,.209,.59],[.352,.238,.211,.84],[.362,.244,.215],[.372,.245,.216,.69],[.374,.0,.0,.47]],36);
  cushion(trim,[[.353,.239,.212,.54],[.357,.245,.216],[.365,.244,.216,.93],[.369,.237,.21,.56]],36);
  cushion(pad,[[.363,.206,.192,.46],[.373,.232,.206,.61],[.383,.242,.217,.82],[.399,.245,.22,.96],[.422,.244,.218],[.436,.233,.208,.94],[.446,.205,.185],[.45,.135,.13],[.45,0,0,.9]]);
  cushion(welt,[[.411,.244,.218,.68],[.414,.246,.22],[.418,.245,.22,.94],[.42,.244,.218,.57]],44);
  for(const s of [-1,1])for(const t of [-1,1]){
    const x=.205*s,z=.185*t;
    spindle(oak,x,z,[[0,.0,.34],[0,.024,.49],[.015,.024,.76],[.032,.021],[.04,.024],[.056,.017,.82],[.19,.022],[.218,.024],[.232,.018,.62],[.246,.03],[.269,.031],[.284,.023,.62],[.296,.033],[.318,.037,.68],[.334,.031,.54]],12);
    spindle(trim,x,z,[[.002,.0245,.71],[.008,.0257],[.018,.0257],[.024,.022,.72]],12);
    spindle(trim,x,z,[[.22,.023,.56],[.225,.025],[.232,.023,.86],[.235,.02,.52]],10);
  }
  // Curved channel back. The crown is an ogee, echoed by three turned finials.
  const crest=t=>1.224+.071*exp(-4*t*t)+.011*exp(-55*(abs(t)-.76)**2);
  const Z=y=>-.219-.039*(y-.42);
  for(const side of [1,-1]){
    patch(side>0?pad:oak,side>0?60:26,side>0?13:6,(u,v)=>{
      const t=2*u-1,x=.219*t,y=.492+(crest(t)-.492)*v;
      const f=sin(PI*u)**.45*sin(PI*v)**.31;
      const fold=cos(22*PI*u),tuck=pow(.5+.5*fold,3);
      const depth=side>0?.011+f*(.022-.004*tuck):.012+.006*f;
      return [x,y,Z(y)+side*depth,(.59+.4*f)*(side>0?1-.148*tuck:1)];
    },3.8,5.8);
  }
  for(const side of [1,-1]){
    const rail=u=>{let y=.484+(crest(1)-.484)*u;return [side*.215,y,Z(y)+.019]};
    pipe(welt,rail,.0058,7,7);
    const x=side*.239;
    // Housed rear posts, dowelled into the corner blocks over the rear legs.
    joiner(side*.223,.347,-.196,.067,.056,.09);
    spindle(oak,x,Z(.34),[[.318,.024,.54],[.326,.027,.79],[.351,.03],[.37,.032,.8],[.383,.029,.64]],16);
    spindle(trim,x,Z(.38),[[.371,.031,.53],[.378,.033],[.385,.032],[.39,.029,.66]],16);
    patch(oak,24,5,(u,v)=>{
      const y=.35+v*.875,a=u*TAU,t=sin(a*8),r=.026+.0016*t;
      return [x+r*cos(a),y,Z(y)+r*sin(a),(.91+.102*t)*(.65+.35*sin(PI*v)**.21)];
    },1,5);
    for(const h of [.453,.581,1.188,1.213]){
      spindle(trim,x,Z(h),[[h-.011,.025,.55],[h-.006,.032,.89],[h+.003,.032],[h+.009,.025,.7]],16);
    }
    // Low padded arm rails, set outside the hip and terminating behind the table edge.
    const arm=[[x,.603,-.22],[x,.572,-.135],[x,.565,.077],[x,.579,.143],[x,.549,.163],[x,.48,.153],[x,.364,.157]].map(v=>new T.Vector3(...v));
    const spline=new T.CatmullRomCurve3(arm);
    patch(oak,10,20,(u,v)=>{
      const a=u*TAU,p=spline.getPoint(v),d=spline.getTangent(v),r=.018+.006*exp(-130*(v-.54)**2);
      return [x+r*cos(a),p.y+d.z*r*sin(a),p.z-d.y*r*sin(a),.94+.06*sin(a)];
    },.6,1.85);
    spindle(trim,x,.157,[[.352,.022,.61],[.371,.023],[.38,.019,.68]],14);
    patch(pad,10,9,(u,v)=>{
      const a=TAU*u,q=sin(PI*v)**.47;
      return [x+cos(a)*.026*q,.58+.008*(2*v-1)**2+sin(a)*.016*q,-.15+.255*v,.69+.3*q];
    },.7,1.4);
  }
  const crown=u=>{const t=2*u-1,y=crest(t);return [.232*t,y,Z(y)]};
  pipe(oak,crown,.022,36,9);
  for(const side of [-1,1])pipe(trim,u=>{const [x,y,z]=crown(u);return [x,y+.005,z+side*.019]},.006,34,6);
  pipe(welt,u=>{const [x,y,z]=crown(u);return [x*.94,y-.021,z+.02]},.005,32,5);
  pipe(oak,u=>[(u-.5)*.469,.492,Z(.492)],.025,5,9);
  for(const k of [-1,0,1]){
    const x=.238*k,y=k?1.217:1.283,z=Z(y);
    const path=[[0,.026,.6],[.007,.032,.68],[.013,.034],[.021,.031],[.026,.022,.52],[.035,.021,.68],[.038,.031],[.046,.032],[.051,.021,.59],[.074,.015],[.082,.022],[.091,.023],[.095,.016,.57],[.105,.014],[.113,.018,.83],[.125,.016],[.136,.011],[.139,.008,.74],[.143,.01],[.15,.009],[.155,0,.91]];
    spindle(trim,x,z,path.map(([h,r,a])=>[y+h,r*(k?1:1.16),a]),14);
    spindle(oak,x,z,[[y+.051,.0225,.69],[y+.056,.024],[y+.074,.018,.84],[y+.079,.017,.56]],14);
  }
  // Narrow upholstered flutes carry the cushion highlights into the crown.
  for(let k=0;k<11;k++){
    const t=((k+.5)/11)*2-1;
    patch(pad,5,8,(u,v)=>{
      const x=t*.219+(u-.5)*.037;
      const l=x/.219,y=.492+(crest(l)-.492)*v;
      const f=sin(PI*(.5+l*.5))**.45*sin(PI*v)**.31, q=sin(PI*u)**.66;
      return [x,y,Z(y)+.011+f*(.017+.009*q),(.6+.4*f)*(.69+.31*q)];
    },.21,5.8);
  }
  for(const b of batches){
    const g=new T.BufferGeometry();
    for(const [k,values,n] of [['position',b.p,3],['color',b.c,3],['uv',b.uv,2]])g.setAttribute(k,new T.Float32BufferAttribute(values,n));
    g.setIndex(b.idx);g.computeVertexNormals();g.computeBoundingSphere();
    const mesh=new T.Mesh(g,b.m);mesh.castShadow=mesh.receiveShadow=true;mesh.name=b.m.name;chair.add(mesh);
  }
  return setChairClay(chair,white);
}
export {makeChair,setChairClay};
