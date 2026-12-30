// EP06, A21. All frames use metres. The positive local z side faces the water.
// The quay, arcade openings and sightline across the channel share one datum.
export function market(k){
  const {T,mat,group,glow,root}=k;
  const town=group(root), tau=Math.PI*2;
  town.name='北岸五铺 · 水门 · 对岸街坊';
  town.userData.live=true;
  let seed=43122;
  const rnd=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const range=(a,b)=>a+(b-a)*rnd(), pick=a=>a[Math.floor(rnd()*a.length)];
  const surface=(color,r,m,kind)=>{
    const v=mat(color,r,m,kind).clone();
    v.vertexColors=true;
    return v;
  };
  const oak=surface(0x764d3a,.71,0,'wood'),post=surface(0x6b422d,.58,0,'vertical'),
        ash=surface(0x382b22,.69,0,'wood'),lime=surface(0xb1a796,.94,0,'stone'),
        foot=surface(0x746b5e,.75,0,'stone'),road=surface(0x776e64,.348,.015,'stone'),
        slate=surface(0x444849,.75,.03,'stone'),metal=surface(0xb38a4b,.47,.57,'bronze'),
        cloth=surface(0xb99974,.85,0,'cloth');
  road.normalScale.setScalar(.67);
  k.quay=road;road.userData.quay=true;
  const paper=(w,h,draw,repeat=false)=>{
    const c=document.createElement('canvas'); c.width=w;c.height=h;
    draw(c.getContext('2d',{willReadFrequently:true}),w,h);
    const tex=new T.CanvasTexture(c);
    tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
    if(repeat)tex.wrapT=tex.wrapS=T.RepeatWrapping;
    return tex;
  };
  function weather(ctx,w,h,n,color){
    ctx.fillStyle=color;
    for(let i=0;i<n;i++)ctx.fillRect(rnd()*w,rnd()*h,.4+rnd()*w*.044,.8+rnd()*2);
  }
  // The old painted roof consumed this segment of the layout generator.
  // Reserve it exactly, independent of the tessellation and the material.
  for(let i=0;i<96+11500*4;i++)rnd();
  const roofMat=surface(0x384242,.58,.025,'stone');
  roofMat.side=T.DoubleSide;
  // Painted lintels. Each row has the same joinery but a different ground and
  // flower. Wear has its own seed so a paint edit never moves a building.
  const paintings=paper(1024,768,(c,w,h)=>{
    let state=173;
    const grain=()=>((state=Math.imul(state,1664525)+1013904223|0)>>>0)/4294967296;
    const gild=(p,width)=>{
      c.strokeStyle='#180f11';c.lineWidth=width+4;c.stroke(p);
      c.strokeStyle='#c89b58';c.lineWidth=width;c.stroke(p);
    };
    for(let i=0;i<6;i++){
      c.save();c.translate(0,i*128);
      c.fillStyle=['#2a4443','#713c23','#2b5954','#554131','#582721','#30403f'][i];
      c.fillRect(0,0,w,128);
      for(let d of [0,1]){
        c.save();c.translate(w*d,0);c.scale(1-d*2,1);
        const scroll=new Path2D('M 4 64 H 45 C 45 44 61 41 70 49 Q 71 24 102 37 Q 114 16 151 29 C 201 46 148 87 136 58 Q 143 43 153 57 M 49 66 C 57 99 126 111 191 75 S 282 35 319 52 S 385 108 444 71 L 466 64 M 220 63 C 264 30 302 91 262 94 Q 237 94 251 79 M 323 55 C 391 10 458 48 422 63 Q 385 74 390 46');
        gild(scroll,4);
        for(const t of [1,-1]){
          c.save();c.translate(0,64);c.scale(1,t);
          const bar=new Path2D('M 512 52 H 110 L 80 39 H 22 V 20 H 39 V 31 H 32 M 512 48 H 123');
          gild(bar,3);
          c.restore();
        }
        c.restore();
      }
      c.translate(512,64);
      for(let j=0;j<6+i;j++){
        c.rotate(tau/(6+i));
        const petal=new Path2D('M 0 9 Q -19 23 0 43 Q 19 23 0 9');
        c.fillStyle='#a44224';c.fill(petal);gild(petal,3);
      }
      c.fillStyle='#d3a966';c.beginPath();c.arc(0,0,10,0,tau);c.fill();
      c.restore();
    }
    for(let i=0;i<17000;i++){
      c.fillStyle=i%4?'#220d0970':'#cba16752';
      c.fillRect(grain()*w,grain()*h,grain()*22,grain()*2);
    }
  });
  const carved=new T.MeshStandardMaterial({map:paintings,bumpMap:paintings,bumpScale:.006,roughness:.56,metalness:.08,vertexColors:true});
  // Plain mulberry paper. All bars and reveals stand in front of this skin.
  const windowMap=paper(384,512,(c,w,h)=>{
    c.fillStyle='#e6ceaa';c.fillRect(0,0,w,h);
    weather(c,w,h,14000,'rgba(87,58,29,.073)');
  });
  const litWindows=[.012,.18,.57,1.22].map((v,j)=>{
    const m=surface([0x433830,0x645443,0x86725e,0x9d8061][j],.76,0,'paper');
    m.map=m.emissiveMap=windowMap;
    m.emissive.set(0xffab53);
    m.emissiveIntensity=v;
    return m;
  });
  const silk=paper(256,256,(c,w,h)=>{
    const g=c.createLinearGradient(0,0,0,h);
    for(const [t,v] of [[0,'#8c2b0c'],[.22,'#e97634'],[.52,'#ffe3ae'],[.78,'#f69648'],[1,'#761709']])g.addColorStop(t,v);
    c.fillStyle=g;c.fillRect(0,0,w,h);
    c.fillStyle='#52160346';
    for(let i=0;i<256;i+=16)c.fillRect(i,0,2,256);
    for(let i=0;i<256;i+=8)c.fillRect(0,i,256,1);
    c.fillStyle='#41150c55';for(let i=0;i<256;i+=32)c.fillRect(i,0,4,256);
    for(let y of [11,235]){
      c.fillStyle='#321207';c.fillRect(0,y,256,8);
      c.fillStyle='#b37837';c.fillRect(0,y+3,256,3);
    }
    weather(c,w,h,1800,'rgba(255,247,192,.16)');
  });
  const lampMat=new T.MeshBasicMaterial({map:silk,vertexColors:true,toneMapped:false}), spill=[];
  const badges=paper(1024,1024,(c,w,h)=>{
    const banners=['渡口票亭','旧饭桌摊','卖梦婆婆','秤　铺','记忆当铺','梦境集市'];
    for(let i=0;i<6;i++){
      const x=(i%2)*512,y=Math.floor(i/2)*256;
      c.fillStyle=['#382318','#3f281b','#2b3937','#4a3021','#332223','#4e3329'][i];c.fillRect(x,y,512,256);
      c.strokeStyle='#a67a47';c.lineWidth=3;c.strokeRect(x+12,y+16,488,224);
      c.lineWidth=1.5;c.strokeRect(x+19,y+23,474,210);
      for(const a of [0,1])for(const b of [0,1])c.strokeRect(x+21+a*446,y+25+b*182,24,24);
      c.fillStyle='#edcd86';c.shadowBlur=5;c.shadowColor='#1d1207';c.shadowOffsetY=4;
      c.font='bold 105px "Noto Serif CJK SC","STKaiti","KaiTi",serif';
      c.save();c.translate(x+256,y+128);c.scale(1,1.44);c.textAlign='center';c.textBaseline='middle';c.fillText(banners[i],0,2,440);c.restore();c.shadowBlur=0;c.shadowOffsetY=0;
    }
    // Foliate wave carving on the two smaller gate bays.
    c.fillStyle='#654732';c.fillRect(0,768,1024,256);
    for(let y=780;y<1120;y+=58)for(let x=(y%116?0:-55);x<=1100;x+=110){
      for(let r=12;r<68;r+=9){
        c.beginPath();c.arc(x,y+50,r,Math.PI,tau);
        c.strokeStyle='#2c201d';c.lineWidth=6;c.stroke();c.strokeStyle='#af7649';c.lineWidth=2;c.stroke();
      }
    }
    weather(c,w,h,23000,'rgba(20,14,7,.17)');
  });
  const ink=new T.MeshStandardMaterial({map:badges,emissiveMap:badges,emissive:0xffd39b,roughness:.72,side:T.DoubleSide,vertexColors:true});
  // Cull by stretch of street. Faces in one stretch share their own indexed buffers.
  let ox=0,oz=0,cs=1,sn=0,zone='岸',bank=new Map();
  const frame=(x,z,angle=0)=>{ox=x;oz=z;cs=Math.cos(angle);sn=Math.sin(angle)};
  const point=(x,y,z)=>[ox+cs*x+sn*z,y,oz+cs*z-sn*x];
  function face(m,p0,p1,p2,p3,light=1,w=1,h=1,u=0,v=0){
    let b=bank.get(m);
    if(!b){b={chunks:[],count:0};bank.set(m,b)}
    // Keep writes bounded. The old temporary double arrays expanded
    // geometrically and duplicated all four vertex streams on each flush.
    const slot=b.count++&1023;
    if(!slot)b.chunks.push({v:new Float32Array(12288),uv:new Float32Array(8192),
      rgb:m.vertexColors?new Float32Array(12288):null});
    const chunk=b.chunks[b.chunks.length-1],pos=chunk.v,uv=chunk.uv,col=chunk.rgb;
    if(zone==='水门'&&m!==lampMat)light*=m===ink?.51:.71;
    const multi=Array.isArray(light);
    const red=multi?light[0]:light,green=multi?light[1]:light,blue=multi?light[2]:light;
    let g=slot*12;
    for(let t=0;t<4;t++){
      const p=t<2?(t?p1:p0):(t===2?p2:p3),x=p[0],z=p[2];
      pos[g]=ox+cs*x+sn*z;pos[g+1]=p[1];pos[g+2]=oz+cs*z-sn*x;
      if(col){col[g]=red;col[g+1]=green;col[g+2]=blue}
      g+=3
    }
    const k=slot*8;
    uv[k]=uv[k+6]=u;uv[k+1]=uv[k+3]=v;
    uv[k+2]=uv[k+4]=u+w;uv[k+5]=uv[k+7]=v+h
  }
  function packed(attribute,count,width,chunks){
    const data=new Float32Array(count*width);
    let offset=0;
    for(const group of chunks){
      const part=group[attribute];
      data.set(part.subarray(0,Math.min(data.length-offset,part.length)),offset);
      group[attribute]=null;offset+=part.length
    }
    return new T.BufferAttribute(data,width/4)
  }
  // The static town spans 178 m. A bounding sphere for each material alone
  // makes even a close-up submit both banks. Sort opaque quads once along
  // their longest street axis. Retain a contiguous range including every
  // visible block, so each material still requires only one draw call.
  const pv=new T.Matrix4(),frustum=new T.Frustum(),vtx=new T.Vector3();
  function rangeLimit(mesh){
    const g=mesh.geometry,ix=g.index.array,pos=g.attributes.position;
    if(ix.length<384||mesh.material.transparent)return;
    g.computeBoundingBox();
    const extent=g.boundingBox.getSize(vtx),axis=extent.x>extent.z?'getX':'getZ';
    const blocks=[],stride=6*32;
    const centres=new Float32Array(ix.length/6);
    for(let i=0;i<centres.length;i++){
      const v=ix[i*6];
      centres[i]=pos[axis](v)+pos[axis](v+1)+pos[axis](v+2)+pos[axis](v+3)
    }
    const order=Array.from(centres.keys()).sort((a,b)=>centres[a]-centres[b]);
    for(let i=0;i<order.length;i++){
      const n=4*order[i],j=i*6;
      ix[j]=ix[j+3]=n;ix[j+1]=n+1;ix[j+2]=ix[j+4]=n+2;ix[j+5]=n+3;
      if(j%stride===0)blocks.push(new T.Box3());
      const b=blocks[blocks.length-1];
      for(let k=0;k<4;k++)b.expandByPoint(vtx.fromBufferAttribute(pos,n+k))
    }
    for(const b of blocks)b.expandByScalar(.003);
    mesh.onBeforeRender=function(renderer,scene,camera){
      pv.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse).multiply(this.matrixWorld);
      frustum.setFromProjectionMatrix(pv);
      let a=0,b=blocks.length;
      while(a<b&&!frustum.intersectsBox(blocks[a]))a++;
      while(b>a&&!frustum.intersectsBox(blocks[b-1]))b--;
      g.setDrawRange(Math.min(a*stride,ix.length),Math.max(0,Math.min(b*stride,ix.length)-a*stride))
    };
    // Do not let a camera crop bias the full shadow pass, picking or exports.
    mesh.onAfterRender=()=>g.setDrawRange(0,Infinity)
  }
  function flush(name){
    for(const [m,b] of bank){
      const g=new T.BufferGeometry();
      g.setAttribute('position',packed('v',b.count,12,b.chunks));
      if(m.vertexColors)g.setAttribute('color',packed('rgb',b.count,12,b.chunks));
      g.setAttribute('uv',packed('uv',b.count,8,b.chunks));
      const ix=b.count>=16384?new Uint32Array(6*b.count):new Uint16Array(6*b.count);
      for(let j=0,n=0;j<ix.length;j+=6,n+=4){
        ix[j]=ix[j+3]=n;ix[j+1]=n+1;ix[j+2]=ix[j+4]=n+2;ix[j+5]=n+3
      }
      g.setIndex(new T.BufferAttribute(ix,1));g.computeVertexNormals();g.computeBoundingSphere();
      const mesh=new T.Mesh(g,m);mesh.name=zone;
      mesh.castShadow=zone!=='远巷'&&m!==road&&m!==lampMat;
      mesh.receiveShadow=zone!=='远巷'&&m!==lampMat;
      rangeLimit(mesh);town.add(mesh);
    }
    bank.clear();zone=name;
  }
  function box(m,x,y,z,w,h,d,light=1){
    const l=x-w/2,r=x+w/2,a=y-h/2,b=y+h/2,f=z+d/2,t=z-d/2;
    const A=[l,a,f],B=[r,a,f],C=[r,b,f],D=[l,b,f],
          E=[l,a,t],F=[r,a,t],G=[r,b,t],H=[l,b,t];
    const u=(x+y+z)*.413,v=y*.866-z*.192;
    face(m,A,B,C,D,light,w*.8,h*.8,u,v);face(m,F,E,H,G,light,w*.8,h*.8,u,v);
    face(m,B,F,G,C,light,d*.8,h*.8,u,v);face(m,E,A,D,H,light,d*.8,h*.8,u,v);
    face(m,D,C,G,H,light,w*.8,d*.8,u,v);face(m,E,F,B,A,light*.58,w*.8,d*.8,u,v);
  }
  // A tapered sloping member in a vertical plane, for struts and lifted corner ridges.
  function rail(m,a,b,w,h=w,c=1){
    const [x,y,z]=a,[X,Y,Z]=b,len=Math.hypot(X-x,Z-z)||1,
      dx=(Z-z)*w/(2*len),dz=(x-X)*w/(2*len);
    const A=[x+dx,y,z+dz],B=[X+dx,Y,Z+dz],C=[X-dx,Y,Z-dz],D=[x-dx,y,z-dz],
          E=[A[0],y+h,A[2]],F=[B[0],Y+h,B[2]],G=[C[0],Y+h,C[2]],H=[D[0],y+h,D[2]];
    face(m,B,A,E,F,c,len,h);face(m,D,C,G,H,c,len,h);face(m,F,E,H,G,c,len,w);
    face(m,A,B,C,D,c*.52,len,w);face(m,A,D,H,E,c,w,h);face(m,C,B,F,G,c,w,h);
  }
  function panel(m,x,y,z,w,h,light=1,framed=false){
    if(litWindows.includes(m)){
      light*=.985+.051*Math.sin(ox*13.21+x*6.51+y*2.61);
      if(!framed){
        // Distant casements still have projecting wood, even in silhouette.
        box(ash,x,y,z+.014,.033,h,.041,.89);
        box(oak,x,y+h*.096,z+.016,w,.034,.038,.84);
        for(const d of [-1,1])box(ash,x,y+d*h*.5,z+.011,w+.041,.047,.052);
      }
    }
    face(m,[x-w/2,y-h/2,z],[x+w/2,y-h/2,z],[x+w/2,y+h/2,z],[x-w/2,y+h/2,z],light);
  }
  function sign(i,x,y,z,w,h){
    box(ash,x,y,z-.069,w+.13,h+.12,.13);
    for(let d of [-1,1])box(metal,x,y+d*(h/2+.022),z,w+.09,.026,.035,.84);
    const a=x-w/2,b=x+w/2,f=y-h/2,t=y+h/2;
    face(ink,[a,f,z],[b,f,z],[b,t,z],[a,t,z],1,.495,.246,i%2*.5+.0025,.752-Math.floor(i/2)*.25);
  }
  function transom(i,x,y,z,w,h){
    const l=x-w/2,r=x+w/2,b=y-h/2,t=y+h/2;
    face(carved,[l,b,z],[r,b,z],[r,t,z],[l,t,z],1.35,1,.161,0,(5-i)/6+.002);
    for(const d of [-1,1])box(ash,x,y+d*h/2,z-.008,w+.02,.047,.072);
  }
  // The pier's hexagonal oil lanterns, low silk globes, and gathered paper
  // lamps use the same ribbed paper. The cord height follows the fitting.
  function lantern(x,y,z,r=.2,long=1,full=true,shape=0){
    const p=point(x,y,z);
    if(Math.abs(p[0])<52&&p[2]>=-4.7&&p[2]<21.8)k.lamps.push(p);
    const intensity=(.76+.24*Math.sin(p[0]*2.58+p[2]+y))*(zone==='水门'?.79:1);
    const style=shape||(full&&Math.sin(p[2]*.71+p[0]*1.41)>.25?1:0);
    const n=!full?7:style===1?6:12;
    const levels=!full?[.48,1,1,.46]:style===1?[.62,.98,1,.98,.62]:
                 style===2?[.35,.816,1,1,.827,.35]:style===3?[.43,.95,.9,.98,.86,.43]:[.48,.86,1,.98,.84,.46];
    const step=1/(levels.length-1),height=r*2.23*long;
    const at=(i,j,off=0)=>[x+Math.sin(tau*i/n)*(levels[j]*r+off),y+(step*j-.5)*height,z+Math.cos(tau*i/n)*(levels[j]*r+off)];
    const tint=style===1?[.96,1.28,1.61]:style===2?[1.02,1.074,1.06]:[1,.86,.852];
    for(let i=0;i<n;i++)for(let j=0;j<levels.length-1;j++){
      const warm=intensity*(.93+.13*Math.sin(i*1.2));
      face(lampMat,at(i,j),at(i+1,j),at(i+1,j+1),at(i,j+1),tint.map(q=>q*warm),1/n,step,i/n,j*step);
      if(full&&style===1){
        // Brass uprights sit just proud of the parchment.
        face(ash,at(i-.042,j,.008),at(i+.042,j,.008),at(i+.042,j+1,.008),at(i-.042,j+1,.008),.85);
        if(j===1||j===2){
          const s=j===1?1:3,t=j===1?.046:-.046;
          const a=at(i,s,.005),b=at(i+1,s,.005),c=b.slice(),d=a.slice();
          c[1]+=t;d[1]+=t;
          if(t>0)face(metal,a,b,c,d,.79);else face(metal,d,c,b,a,.79)
        }
      }
    }
    if(full){
      for(const d of [-1,1]){
        const rad=r*levels[0],rim=y+d*height*.5;
        const cap=(j,t)=>[x+Math.sin(tau*j/n)*rad*(1.08-.21*t),rim+(t-.15)*.057*d,z+Math.cos(tau*j/n)*rad*(1.08-.21*t)];
        for(let i=0;i<n;i++){
          if(i%2===0)face(ash,cap(i,1),cap(i+d,1),cap(i+2*d,1),[x,rim+d*.048,z],.75);
          face(ash,cap(i,0),cap(i+d,0),cap(i+d,1),cap(i,1),1.2);
        }
        box(metal,x,rim+d*.048,z,rad*1.09,.023,rad*1.09);
      }
      box(metal,x,y-.5*height-.089,z,.022,.073,.022);
      if(style!==1)for(let i=-1;i<=1;i++){
        const h=.129+.022*Math.cos(i*6.83+x);
        box(post,x+.014*i,y-.5*height-.112-h*.5,z,.014,h,.017,1.19);
      }
      const g=glow(town,...p,r*(style===1?8.93:10.33),'#ff8931',.45);
      if(g)g.material.toneMapped=false;
      if(g)spill.push(g);
    }
  }
  // River wall and staggered coping. The top is flat at y=0 even at the joins.
  frame(14,0);
  box(slate,0,-.93,-4.02,40,1.75,7.94,.35);
  box(foot,0,-1,-20,40,1.965,24,.38);
  // Flaked coping is broad enough for a shoulder-width hold at every join.
  k.roadTiles=[];
  function slab(x,z,w,d,tint,deep){
    k.roadTiles.push([x+14,z,w,d]);
    const y=deep?-.215:-.096,f=z+d/2,t=z-d/2;
    const l=x-w/2,r=x+w/2;
    const c=.009+.004*Math.sin(x*28+z*82);
    const a=[l,-c,f],b=[r,-c,f],g=[r,-c,t],h=[l,-c,t],
          A=[l+c,0,f-c],B=[r-c,0,f-c],G=[r-c,0,t+c],H=[l+c,0,t+c];
    const u=x*.503+z,v=z*.732-x*.913;
    face(road,A,B,G,H,tint,w*.58,d*.58,u,v);
    // Only the worn top is polished. Broken edges show the rough stone body.
    face(foot,a,b,B,A,tint*.77,w*.58,.014,u,v);
    face(foot,b,g,G,B,tint*.74,d*.58,.014,u,v);
    face(foot,g,h,H,G,tint*.67,w*.58,.014,u,v);
    face(foot,h,a,A,H,tint*.86,d*.58,.014,u,v);
    if(deep)face(road,[l,y,f],[r,y,f],b,a,tint*.62,w*.65,-y*.65,u,v);
  }
  for(let j=0;j<16;j++){
    for(let x=-20;x<19.99;){
      let w=range(.89,1.54);if(x+w>19.51)w=20-x;
      const z=-.25-.5*j;
      const tint=range(.7,1.11)*(j>=9?.46:j===8?.72:j===7?.88:1)*(j===0?.84:1);
      slab(x+w/2,z,w-.009,.492,tint,j===0);
      x+=w;
    }
  }
  for(let row=0;row<4;row++)for(let x=-20;x<19.99;){
    let w=range(.8,1.43);if(x+w>19.5)w=20-x;
    box(foot,x+w/2,-.381-row*.35,-.144,w-.013,.34,range(.28,.33),range(.58,1.05)*(1-row*.16));x+=w;
  }
  flush('水门');
  // Paifang's local x runs north. 3 through bays, independent eaves, physical dougong.
  function roof(x,y,z,w,depth,rise,lift,grade=0,house=null){
    const half=w*.5,run=depth*.5,shrink=grade===2?.19:.08;
    const hero=grade===2, close=hero||zone==='北岸铺面';
    const at=(a,b)=>[x+half*a*(1-shrink*(1-b)),y+rise*(1-b)*(1-.56*b)+lift*(.12+.88*b*b)*Math.pow(Math.abs(a),5),z+run*b];
    const cols=[5,10,18][grade],rows=grade===0?2:4;
    for(const side of [1,-1]){
      function pos(a,b){const p=at(a,b);p[2]=z+side*(p[2]-z);return p}
      // Long views along the canal can see up into the eaves. Stitch all
      // four sides of the overhang back to this house's actual wall plates,
      // matching the same curved rows and corners as the fired-tile skin.
      if(house){
        const [width,length]=house;
        const sill=(a,b)=>[x+a*width*.5,y-.021,z+side*b*length*.5];
        for(const d of [-1,1])for(let j=0;j<rows;j++){
          const b=j/rows,f=(j+1)/rows;
          const A=pos(d,b),B=pos(d,f),C=sill(d,f),D=sill(d,b);
          if(d*side>0)face(ash,A,B,C,D,.71,run/rows,rise*.84);
          else face(ash,D,C,B,A,.71,run/rows,rise*.84);
          if(!grade)rail(slate,A,B,.075,.084,.89)
        }
        for(let i=0;i<cols;i++){
          const l=-1+2*i/cols,r=-1+2*(i+1)/cols;
          const A=pos(l,1),B=pos(r,1),C=sill(r,1),D=sill(l,1);
          if(side>0)face(oak,D,C,B,A,.59,w/cols,run-length*.5);
          else face(oak,A,B,C,D,.59,w/cols,run-length*.5)
        }
        box(post,x,y-.045,z+side*(length*.5+.018),width+.12,.124,.115,.82)
      }
      for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
        const l=-1+i*2/cols,r=l+2/cols,b=j/rows,f=(j+1)/rows;
        face(roofMat,pos(l,f),pos(r,f),pos(r,b),pos(l,b),1,w/cols/1.45,run/rows/1.37,i*w/cols/1.45,run*(1-f)/1.37);
      }
      for(let i=0;i<cols;i++){
        if(!grade&&zone==='远巷')continue;
        const a=pos(-1+i*2/cols,1),b=pos(-1+(i+1)*2/cols,1);
        a[1]-=.115;b[1]-=.115;
        rail(grade===2?slate:ash,a,b,.115,.13);
        if(close){
          const soffit=([X,Y,Z])=>[x+(X-x)*.93,Y-.142,z+(Z-z)*.59];
          const p=soffit(a),q=soffit(b);
          rail(post,p,q,.152,.155,.72);
          if(side===1)face(ash,a,p,q,b,.76);else face(ash,b,q,p,a,.76);
          if(hero)rail(metal,[a[0],a[1]+.019,a[2]+side*.06],[b[0],b[1]+.019,b[2]+side*.06],.031,.032,.9);
        }
      }
      if(grade){
        for(let i of [-1,1])for(let j=0;j<rows;j++){
          const a=pos(i,j/rows),b=pos(i,(j+1)/rows);
          rail(slate,a,b,.15,.115);
        }
        const count=Math.floor(w/(close?.235:.34));
        for(let j=1;j<count;j++){
          const u=-1+j*2/count,a=pos(u,.68),b=pos(u,1.02);
          a[1]-=.2;b[1]-=.17;
          rail(grade===2?foot:oak,a,b,.075,.085,.69);
          // Curved barrel courses follow the swept roof from ridge to drip.
          // The cap profile and the exposed cut end receive the same light.
          const shade=.96+.055*Math.sin((ox+x)*3.61+j*4.173+side);
          const segments=close?4:2;
          function barrel(q,i){
            const p=pos(u,q/rows),a=i*Math.PI/segments;
            return [p[0]-.078*Math.cos(a),p[1]-.012+.086*Math.sin(a),
              p[2]+(q===rows?side*.071:0)];
          }
          for(let q=0;q<rows;q++)for(let i=0;i<segments;i++){
            face(roofMat,barrel(q+1,i),barrel(q+1,i+1),barrel(q,i+1),barrel(q,i),
              shade,.24/segments,run/rows,j*.164+i*.24/segments,q*run/rows);
          }
          if(close)for(let i=0;i<segments;i++){
            const l=barrel(rows,i),r=barrel(rows,i+1);
            face(roofMat,[l[0],b[1]+.084,l[2]],[r[0],b[1]+.084,r[2]],r,l,shade,.062,.136);
          }
        }
        if(close)for(const d of [-1,1]){
          const a=pos(d,1),b=[a[0]+d*.235,a[1]+.189,a[2]+side*.116],c=[b[0]+d*.1,b[1]+.234,b[2]+side*.065];
          rail(slate,a,b,.167,.142);
          rail(slate,b,c,.114,.102);
          if(hero){
            rail(metal,[b[0],b[1]+.083,b[2]],c,.127,.056);
            box(metal,c[0],c[1]+.091,c[2],.098,.128,.098);
          }
          // Infill under the hip, terminating inside the front and back walls.
          if(!hero)for(let j=0;j<rows;j++){
            const p=pos(d,j/rows),q=pos(d,(j+1)/rows);
            const r=[p[0],y-.023,p[2]],s=[q[0],y-.023,q[2]];
            if(d*side>0)face(ash,p,q,s,r,.67);else face(ash,r,s,q,p,.67);
          }
        }
      }
    }
    const top=rise+y+lift*.08;
    box(slate,x,top+.062,z,w*(1-shrink)+.12,.19,.225);
    if(hero){
      box(foot,x,top+.17,z,w*(1-shrink)+.08,.052,.265,.84);
      for(let i=-3;i<=3;i++)box(slate,x+i*w*.093,top+.207,z,.091,.15,.287);
    }
    if(grade)for(const side of [-1,1]){
      const edge=x+side*half*(1-shrink);
      rail(slate,[edge-side*.25,top+.13,z],[edge+side*.18,top+.355,z],.205,.147);
      rail(slate,[edge-side*.12,top+.095,z],[edge+side*.24,top+.19,z],.255,.115);
      if(grade===2){
        box(foot,edge+side*.17,top+.56,z,.235,.37,.265,.7);
        box(slate,edge+side*.225,top+.782,z,.287,.175,.312);
        box(foot,edge+side*.383,top+.718,z,.095,.092,.212,.67);
        rail(slate,[edge-side*.54,top+.33,z],[edge+side*.12,top+.415,z],.15,.088);
      }
    }
  }
  function gate(){
    frame(-12,8.5,Math.PI/2);
    for(const side of [-1,1])for(const offset of [3.95,7.6]){
      const x=offset*side, h=offset===3.95?7.22:5.62;
      box(foot,x,(h-2)*.5,0,.855,h+2,.87);
      box(slate,x,-.62,0,1.285,2.55,1.385);
      for(let j=0;j<5;j++)box(foot,x,.53-j*.366,0,1.31+j*.061,.334,1.398+j*.079,.82-j*.13);
      box(ash,x,h*.51,.448,.423,h-1.92,.069,.72);
      for(const d of [-1,1]){
        box(foot,x+d*.25,h*.51,.467,.071,h-1.91,.091,.76);
        box(foot,x+d*.15,h*.51,.475,.032,h-2.07,.038,.76);
      }
      for(let j=0;j<6;j++){
        const y=.96+j*.53;
        for(const d of [-1,1]){
          rail(metal,[x,y-.188,.488],[x+.121*d,y,.488],.028,.051,.87);
          rail(metal,[x+.121*d,y,.488],[x,y+.188,.488],.028,.051,.87);
        }
      }
      for(let y of [.27,.57,h-2.56,h-.21])box(foot,x,y,0,1.11,.195,1.09);
      for(let d of [-1,1])box(slate,x+d*.34,(h-.7)*.5,.44,.072,h-2.03,.08);
    }
    for(let i=0;i<3;i++){
      const y=5.91+1.78*i,w=[18.4,12.14,7.88][i];
      const outside=[8.04,5.36,3.22][i];
      if(i===0){
        box(foot,0,5.275,0,7.372,.859,.698,.68);
        box(ash,0,5.272,.361,6.996,.553,.075,.61);
        for(let a=-1;a<=1;a++)transom(5,a*2.306,5.255,.412,2.256,.466);
        for(const side of [-1,1]){
          const x=side*5.8;
          for(const a of [-1,1])box(ash,x+a*1.36,3.61,.316,.114,2.177,.113);
          for(let j=0;j<7;j++)box(post,x-1.179+.393*j,4.531,.124,.071,.502,.19);
          box(oak,x,3.45,0,3.56,1.66,.45);
          for(let d of [-1,1])box(ash,x,3.45+d*.815,.23,3.56,.105,.13);
          face(ink,[x-1.39,2.73,.23],[x+1.39,2.73,.23],[x+1.39,4.17,.23],[x-1.39,4.17,.23],1,.5,.242,0,.003);
        }
        box(oak,0,3.73,0,7.12,1.64,.4);
        sign(5,0,3.73,.25,4.62,1.51);
        for(const d of [-1,1]){
          box(foot,0,3.73+d*.898,0,7.53,.152,.52,.71);
          box(ash,d*2.96,3.73,.23,1.098,1.561,.116);
          box(post,d*2.96,3.73,.3,.859,1.399,.036);
          for(const s of [-1,1]){
            const cx=d*2.96;
            box(metal,cx+s*.496,3.73,.307,.036,1.51,.031);
            rail(metal,[cx,3.133,.322],[cx+s*.337,3.707,.322],.036,.061);
            rail(metal,[cx+s*.337,3.707,.322],[cx,4.281,.322],.036,.061);
            rail(ash,[d*3.602,2.018+s*.121,.07],[d*2.637,2.733+s*.121,.07],.294,.174);
          }
          box(metal,d*2.96,3.73,.332,.163,.153,.051);
        }
      }else{
        // Recessed timber gallery carries the next eave on real posts.
        const span=i===1?4.84:2.847,n=i===1?9:5;
        box(ash,0,y-1.397,0,2*span,1.459,1.76,.7);
        for(let j=0;j<n;j++){
          const x=((j+.5)/n*2-1)*span;
          panel(litWindows[j===i?1:0],x,y-1.337,.897,2*span/n-.154,.786);
          for(const d of [-1,1])box(post,x+d*span/n,y-1.354,.931,.104,1.423,.217,.87);
        }
        box(oak,0,y-1.767,.937,2*span+.178,.145,.215);
        box(metal,0,y-1.683,1.025,2*span+.153,.027,.055);
      }
      const reach=outside-.121, n=i===0?14:i===1?10:6;
      box(post,0,y-.89,0,reach*2+.53,.278,1.287,.83);
      for(const side of [-1,1])box(metal,0,y-.89+side*.127,.652,reach*2+.51,.039,.046);
      for(let j=0;j<=n;j++){
        const x=reach*(2*j/n-1);
        for(let step=0;step<3;step++){
          box(step===1?post:ash,x,y-.68+.171*step,0,.222+.179*step,.179,1.388+.395*step);
          box(step===1?oak:foot,x,y-.68+.171*step,.719+.197*step,.146+.084*step,.118,.08,.86);
        }
        for(const d of [-1,1])rail(oak,[x,y-.645,.791],[x+d*.447,y-.311,.902],.19,.093,.93);
      }
      roof(0,y,0,w,3.05-i*.12,.825,.58,2);
    }
    for(const side of [-1,1]){
      box(ash,side*3.18,2.816,.488,.88,.091,.11);
      box(ash,side*2.925,2.583,.488,.03,.441,.03);
      lantern(side*2.925,2.127,.488,.176,1.24);
      const x=side*7.575;
      box(ash,x,4.814,1.011,.137,.141,1.427);
      box(ash,x,4.562,1.585,.029,.491,.029);
      rail(ash,[x,4.117,.493],[x,4.795,1.366],.086,.112);
      lantern(x,4.119,1.585,.19,1.18);
    }
  }
  gate();flush('北岸铺面');
  // Reed shades are drawn to different heights. The blind and its cords
  // share a single map, with the lit window visible between slats.
  const reeds=paper(128,128,(c,w,h)=>{
    for(let i=0;i<32;i++){
      c.fillStyle=['#706043','#87694a','#947452','#5c4b34','#967246'][i%5];
      c.fillRect(0,4*i,w,3);
      c.fillStyle='#baa27c89';c.fillRect(0,4*i,w,1);
    }
    c.fillStyle='#39291f';
    for(const x of [0,18,109,126])c.fillRect(x,0,2,h);
  });
  const blind=new T.MeshStandardMaterial({map:reeds,alphaTest:.59,vertexColors:true,roughness:.86});
  function shutter(x,y,z,w,h,state,near=false){
    const m=litWindows[state];
    box(ash,x,y,z,w+.103,h+.127,.085);
    panel(m,x,y,z+.046,w,h,1,true);
    const spec=.92+.045*Math.sin(x+ox+3.7*y);
    for(const d of [-1,1]){
      box(ash,x+d*w*.252,y,z+.058,.023,h,.031,spec);
      box(post,x,y+d*h*.146,z+.064,w,.022,.029,spec);
      if(near){
        box(ash,x+d*w*.391,y,z+.063,.017,h,.029,spec);
        box(post,x,y+d*h*.425,z+.066,w,.024,.036,spec);
      }
    }
    if(!near)box(oak,x,y,z+.068,.037,h,.048,.71);
    if(near){
      for(const d of [-1,1]){
        box(oak,x+d*(w/2+.013),y,z+.07,.047,h+.04,.075,.84);
        box(oak,x,y+d*(h/2+.027),z+.082,w+.195,.076,.108);
        box(ash,x,y+d*h*.29,z+.068,w,.031,.055);
      }
      box(post,x,y,z+.063,.045,h,.06);
    }
    const draw=Math.sin(ox*.81+x*2.419+y*9.36);
    if(y>3.4&&draw>.293){
      const top=y+h*.49,drop=h*(.224+.698*draw),front=z+(near?.158:.086);
      const l=x-w*.494,r=x+w*.494;
      face(blind,[l,top-drop,front+.018],[r,top-drop+.022,front+.021],[r,top,front],[l,top,front],
           .766+.15*draw,1,drop/h,0,.997-drop/h);
      rail(oak,[l,top-drop-.039,front+.015],[r,top-drop-.017,front+.015],.072,.062,.844);
    }
  }
  function balcony(w,y,z,detail=false){
    box(ash,0,y,z-.4,w,.192,.97);
    box(oak,0,y+.89,z,w,.075,.088);
    box(ash,0,y+.22,z,w,.088,.085);
    const n=Math.floor(w/(detail?.213:.364));
    for(let i=0;i<=n;i++){
      const u=i/n-.5,x=u*(w-.13),big=i===0||i===n||i===Math.floor(n/2);
      box(post,x,y+.5,z,big?.113:.05,big?.983:.64,big?.108:.057,big?1:.83);
      if(big){
        box(ash,x,y+.988,z,.144,.071,.16);
        if(Math.abs(x)>1)rail(oak,[x,y-.87,z-.9],[x,y-.23,z],.116,.137);
      }
    }
    for(const s of [-1,1])box(oak,s*(w-.13)/2,y+.89,z-.45,.099,.081,.91);
    if(Math.sin(ox*1.83)>.193||detail){
      // Dyed lengths on the balcony rail turn a short way over its top.
      const center=w*(Math.sin(.53*ox)>.3?.233:-.22);
      const tint=ox>15?[.281,.495,.579]:[.651,.254,.192];
      const fabric=(u,v)=>[center+(u-.5)*1.027+.029*v,
        y+.933-v*(.663+.049*Math.sin(8*u+ox)),z+.066+.038*v*(1.3+Math.cos(21*u+v))];
      for(let i=0;i<9;i++){
        const u=i/9,t=(i+1)/9;
        const a=fabric(u,0),b=fabric(t,0),c=[...a],d=[...b];
        c[2]=d[2]=z-.106;
        face(cloth,a,b,d,c,tint,.106,.171,u,0);
        face(cloth,fabric(u,1),fabric(t,1),b,a,tint.map(v=>v*(.874+.236*Math.sin(i*2.16))),.106,.726,u,.171);
      }
    }
  }
  function sunshade(x,y,z,w,d,n,braceDrop=1.61){
    // Faded bolt cloth, tied high at its back and sagging between two horns.
    const sections=10;
    const path=(u,t)=>[x+(u-.5)*w,y-.63*t-.12*Math.sin(Math.PI*t)-.16*Math.sin(u*Math.PI)+.018*Math.sin(13*u),z+t*d];
    cloth.side=T.DoubleSide;
    for(let i=0;i<sections;i++){
      const a=i/sections,b=(i+1)/sections;
      for(let j=0;j<3;j++)face(cloth,path(a,(j+1)/3),path(b,(j+1)/3),path(b,j/3),path(a,j/3),n,.18,.46,i*.18,j*.46);
      const p=path(a,1),q=path(b,1);
      face(cloth,[p[0],p[1]-.118,p[2]],[q[0],q[1]-.126,q[2]],q,p,.89*n,.18,.24,i*.18,0);
    }
    for(const s of [-1,1]){
      const X=x+s*w*.498;
      rail(oak,[X,y-.04,z],[X,y-.695,z+d+.07],.048,.073);
      rail(ash,[X,y-braceDrop,z],[X,y-.723,z+d*.96],.064,.073);
    }
  }
  // Small pieces of shop ephemera share one cellulose atlas. Grain is
  // isolated from the layout seed; repainting a sign cannot move a stair.
  const records=paper(768,512,(c,w,h)=>{
    let state=4828;
    const grit=()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296);
    for(let i=0;i<6;i++){
      c.save();c.translate(i%3*256,(i>2?256:0));
      const bg=c.createLinearGradient(13,0,48,256);
      bg.addColorStop(0,'#997e54');bg.addColorStop(.159,'#c5ac7e');
      bg.addColorStop(.814,'#dec79d');bg.addColorStop(1,'#a98c69');
      c.fillStyle=bg;c.fillRect(0,0,256,256);
      c.strokeStyle='#9a4931';c.lineWidth=2;c.strokeRect(14,14,228,228);
      c.lineWidth=1;c.strokeRect(19,19,218,218);
      c.fillStyle='#452e23';c.font='bold 23px "Noto Serif CJK SC","STKaiti","KaiTi",serif';c.textAlign='center';
      c.fillText(['渡口记','茶饭','炊烟','鱼市','存根簿','秤记'][i],128,47,163);
      if(i===2||i===3){
        c.save();c.lineWidth=3;c.strokeStyle='#3d3932';
        // A woodcut of the same water gate, or a pair of market fish.
        if(i===2){
          c.stroke(new Path2D('M26 167 Q54 129 102 134 Q143 154 219 119 M93 166 V103 M109 166 V103 M151 166 V103 M165 166 V103 M79 94 Q126 124 181 94 L160 104 L149 77 Q134 97 108 78 L99 101 Z M44 149 L57 118 L83 139 M181 130 L197 94 L226 119 M45 179 L177 179 M118 192 L211 192 M38 199 L77 199 M62 209 L144 209'));
          for(let j=0;j<12;j++)c.fillRect(36+grit()*176,166+grit()*47,grit()*31,2);
        }else for(let f=0;f<2;f++){
          c.save();c.translate(f?255:0,f?242:18);c.rotate(f?Math.PI:0);
          c.stroke(new Path2D('M35 75 Q103 31 182 76 Q208 79 227 53 L219 81 L229 111 Q203 89 182 84 Q93 138 35 75 M88 56 Q58 75 84 101 M153 66 L108 35 L96 55 M88 95 L110 117 L139 101 M54 70 L61 73'));
          for(let j=0;j<4;j++)for(let v=0;v<3;v++){c.beginPath();c.arc(96+j*16+v*3,68+v*10,6,-.9,.94);c.stroke()}
          c.restore()
        }
        c.restore();
      }else{
        for(let j=0;j<9;j++){
          const x=214-j*22;
          c.fillStyle='#9845337a';c.fillRect(x+9,58,1.1,164);
          for(let n=0;n<9;n++){
            if(grit()<.184)continue;
            const y=65+n*17;
            c.fillStyle=grit()<.19?'#923a29':'#493a2e';
            for(let k=0;k<4;k++)c.fillRect(x-7+grit()*7,y+grit()*13,2+grit()*10,1+grit());
            c.fillRect(x-1,y,1.5,13);
          }
        }
      }
      c.save();c.translate(i%2?40:213,211);c.rotate(-.099+.18*grit());
      c.strokeStyle='#9a2b15cb';c.lineWidth=3;c.strokeRect(-16,-16,32,32);
      c.fillStyle='#9c2e1ccc';c.font='bold 26px "Noto Serif CJK SC","KaiTi",serif';c.fillText('渡茶梦行当秤'[i],0,9,29);
      c.restore();
      for(let j=0;j<1024;j++){
        c.fillStyle=j%3?'#39271229':'#f5deb854';c.fillRect(grit()*253,grit()*254,grit()*4,.5+grit()*2);
      }
      for(let j=0;j<28;j++){
        c.fillStyle='#5032202b';c.fillRect(grit()*254,grit()*2,grit()*7,4+grit()*26);
        c.fillRect(grit()*252,255,grit()*5,-grit()*20);
      }
      c.restore();
    }
  });
  const slipMat=new T.MeshStandardMaterial({map:records,roughness:.94,vertexColors:true,side:T.DoubleSide});
  function notice(id,x,y,z,w,h,tilt,brite=1){
    const c=Math.cos(tilt),s=Math.sin(tilt);
    const at=(u,v)=>[x+(u-.5)*w*c-(v-.5)*h*s,y+(v-.5)*h*c+(u-.5)*w*s,z+.025*(1-v)**3*(.4+u)+.008*Math.sin(u*4+id*2)*v];
    for(let j=0;j<3;j++)for(let i=0;i<3;i++){
      const a=i/3,b=j/3;
      face(slipMat,at(a,b),at(a+1/3,b),at(a+1/3,b+1/3),at(a,b+1/3),
       brite*(i===0?.87:1),.108,.163,id%3/3+.005+.108*i,(id<3?.5:0)+.005+.163*j);
    }
    for(const d of [-1,1]){
      const [u,v,t]=at(.5+d*.37,.936);
      box(metal,u,v,t+.003,.014,.011,.009,.67);
    }
  }
  // A shallow wicker container wound over a stave frame. Kept in the
  // recessed jambs, beyond the surveyed walking strip.
  function hamper(x,z,r,h,tiers){
    const n=12;
    function rim(i,t,dr){
      const a=i*tau/n,rad=r*(.739+.407*t-.151*t*t)+dr;
      return [x+Math.sin(a)*rad,.008+t*h,z+Math.cos(a)*rad];
    }
    for(let j=0;j<n;j++){
      const a=j,b=j+1;
      face(cloth,rim(a,0,0),rim(b,0,0),rim(b,1,0),rim(a,1,0),.55+.15*Math.cos(j*6.9),.152,h,j*.152,0);
      if(j%2===0)face(ash,rim(a,1,0),rim(b,1,0),rim(b+1,1,0),[x,.03+h,z],.82);
      for(let t=0;t<=tiers;t++){
        const u=t/tiers,l=u-.015/h;
        face(post,rim(a,l,.011),rim(b,l,.011),rim(b,u,.011),rim(a,u,.011),.76);
      }
      if(j%3===2)face(oak,rim(a-.091,0,.003),rim(a+.091,0,.003),rim(a+.091,1,.003),rim(a-.091,1,.003),.565);
    }
  }
  // Sheets pinned to folded door leaves and to the old stall's suspension
  // board face into the shop. The sharpest angles occur on the return walk.
  function dressing(i){
    const base=i*7;
    for(const d of [-1,1]){
      frame(base+2.39*d,-5.318,-d*Math.PI*.5);
      box(ash,0,1.733,.007,.487,.755,.047,.84);
      for(let y of [1.375,2.09])box(oak,0,y,.031,.534,.051,.061,1.03);
      const page=d===-1?i:[0,4,2,5,4][i];
      notice(page,.008,1.747,.048,.395,.581,.041*d,1.16);
      if((i+d)%2!==0)notice(4,.174,1.394,.075,.142,.277,-.135*d,.874);
      if(i===3||i===4)notice(i===3?5:4,-d*.58,1.454,-.139,.282,.621,.028*d,.97);
      frame(base,0);
      // Wrapped pier timbers and the bracket's oxidised hasp.
      const px=d*2.642;
      for(let j=0;j<5;j++){
        const y=.617+j*.026;
        box(j===3?ash:cloth,px,y,-4.835,.252+.009*Math.sin(i+j),.021,.292,.421+.12*Math.sin(4*i+j));
      }
      for(let t=0;t<2;t++){
        const l=1.135+i*.064+.281*t+.191*d;
          box(metal,px-.048*d,l,-4.694,.057,.095,.066,.78);
        box(ash,px-.048*d,l-.008,-4.652,.026,.044,.042,.81);
      }
      if(i!==0||d>0)notice(i===3?5:i,px,1.86+.071*i+.156*d,-4.699,.161,.332,.078*d,.87);
      if(i===0||d===-1&&i!==1){
        const x=d*2.133;
        hamper(x,-4.85,.213,.437+.057*i,3);
      }
    }
    frame(base,0);
    if(i===1||i===2||i===3){
      // A hanging work label seen edge-on from the arcade, broadside
      // through the doorway. The suspension is fixed to the cross beam.
      const d=i===3?1:-1;
      const offset=i===3?2.27:1.947,drop=i===3?-4.749:-4.959;
      frame(base+d*offset,drop,-d*1.015);
      box(oak,0,1.839,0,.438,.277,.04,1.34);
      for(const s of [-1,1]){
        box(ash,0,1.839+s*.142,0,.462,.024,.055);
        box(ash,s*.216,1.839,0,.024,.294,.056);
        rail(cloth,[s*.162,1.966,0],[0,2.313,0],.011,.018,.81);
      }
      box(cloth,0,2.738,0,.011,.854,.012,.78);
      box(metal,0,3.142,0,.047,.063,.051,.78);
      notice(i===3?5:i,0,1.839,.025,.389,.228,.014,.939);
      frame(base,0);
      box(ash,d*offset,3.184,(drop-5.106)/2,.072,.064,5.165+drop);
      if(i===2)notice(2,0,1.678,-7.551,.679,1.112,-.023,1.37);
      if(i===3){
        box(post,.318,1.617,-7.514,.892,1.97,.162,.92);
        notice(3,.295,1.75,-7.421,.678,.939,.026,1.35);
        notice(5,.495,1.134,-7.403,.335,.362,-.076,1.06);
      }
    }
  }
  // A high, river-facing light well above the pawn drawers. Laths sit ahead
  // of the oiled paper. Folded indigo draught screens hang behind the jambs.
  const bluePaper=surface(0x526c73,.86,0,'cloth');
  bluePaper.emissive.set(0x599bbc);bluePaper.emissiveMap=bluePaper.map;
  const drape=surface(0x394447,.894,0,'cloth');
  drape.side=T.DoubleSide;
  function lightWell(){
    const z=-6.967;
    box(ash,0,3.052,z-.064,4.746,.526,.126);
    for(let j=-3;j<=3;j++){
      const x=j*.64,shade=.69+.27*Math.cos(j*1.38+.35);
      panel(bluePaper,x,3.051,z+.001,.598,.373,shade);
      box(post,x-.31,3.051,z+.032,.042,.444,.066);
      for(let n=-3;n<=3;n++)box(ash,x+n*.078,3.051,z+.019,.014,.386,.023,.78);
      for(let d of [-1,1]){
        box(oak,x,3.051+.116*d,z+.019,.61,.019,.037);
        box(ash,x+.197*d,3.051,z+.033,.018,.232,.023);
        box(ash,x+.225*d,3.051,z+.033,.071,.018,.023);
      }
    }
    for(let d of [-1,1]){
      box(oak,0,3.051+.218*d,z+.053,4.73,.083,.153);
      box(metal,0,3.051+.185*d,z+.135,4.59,.008,.009,.42);
      // The roll presses into the tie at waist height, then fans out again.
      const fold=(u,v)=>{
        const pinch=Math.exp(-((v-.643)**2)*73);
        const a=u*Math.PI*10+.33*Math.sin(v*7+u*5)+d*.21;
        const w=.395-.232*pinch+.116*Math.cos(v*5.42);
        return [d*(2.491-w*u),3.133-2.841*v+.051*Math.cos(a*.52)*v*v-.23*u*v*(1-v),
          -5.127+(.055*Math.cos(a)+.016*Math.cos(2*a))*(1-.51*pinch)+.159*v+.026*pinch]
      };
      for(let i=0;i<36;i++)for(let j=0;j<20;j++){
        const s=i/36,t=(i+1)/36,u=j/20,v=(j+1)/20;
        const hem=j===18||i===33||i===35;
        face(hem?cloth:drape,fold(s,v),fold(t,v),fold(t,u),fold(s,u),hem?.52:.94+.163*Math.sin(i*1.8),.037,.136,s*1.332,1-v*2.72);
      }
      for(let j=0;j<3;j++)box(j===1?metal:oak,d*2.435,1.298+j*.024,-4.917,.207,.021,.06,.69);
      for(let j=0;j<4;j++){
        const x=d*(2.377+.014*j);
        box(j%2?cloth:post,x,1.219,-4.906,.012,.177+.013*Math.cos(j),.014,.76);
      }
    }
  }
  function shop(i){
    frame(i*7,0);
    if(i===4)lightWell();
    const height=[4.13,6.89,4.52,6.69,7.77][i];
    const width=[6.1,6.58,6.11,6.69,6.56][i];
    // Counter access stays clear to |X| <= 2.4 from z=-4.42 to -7.5.
    box(i===4?oak:lime,0,1.859,-7.757,width,3.718,.19,.42);
    box(ash,0,3.736,-6.336,width,.231,3.511,.8);
    box(ash,0,3.399,-5.1,width,.414,.231,.76);
    box(oak,0,3.278,-5.1,width,.113,.253,.7);
    for(let j=-4;j<=4;j++)box(post,j*.633,3.479,-6.372,.123,.26,2.863,.7);
    for(let j=-2;j<=2;j++)box(oak,j*1.117,1.599,-7.622,.094,3.198,.116,.55);
    box(oak,0,3.53,-4.628,width,.552,.178,.63);
    box(ash,0,3.27,-4.623,width,.11,.249);
    sign(i,0,3.51,-4.441,i===3?1.45:2.137,.474);
    for(const d of [-1,1]){
      const edge=width/2-.06,px=d*2.642;
      const begin=i===3?.865:1.192;
      transom(i,(begin+2.633)*d/2,3.51,-4.526,2.633-begin,.383);
      box(lime,d*edge,1.77,-6.244,.136,3.54,3.016,.68);
      box(ash,d*edge,1.028,-6.25,.17,.194,3.065);
      box(ash,d*edge,.166,-6.25,.17,.312,3.065);
      // Replace the bare plaster behind the folded leaves with a recessed
      // window. The opening stays behind the front line of the columns.
      const inner=d*(edge-.112);
      for(let t=0;t<7;t++)
        box(i===4?ash:post,inner,.629,-4.965-t*.406,.081,.656,.395,.58+.176*Math.cos(i+t));
      const glass=(u,y)=>[inner,y,-6.78+d*u];
      face(litWindows[[1,2,1,1,0][i]],glass(-.655,1.267),glass(.655,1.267),glass(.655,2.754),glass(-.655,2.754));
      for(let j=-2;j<=2;j++){
        box(ash,inner-d*.015,2.01,-6.78+j*.219,.037,1.498,j?.029:.043);
        box(oak,inner-d*.026,2.01+j*.249,-6.78,.033,.029,1.314,.82);
      }
      for(let t of [-1,1]){
        box(oak,inner,2.013,-6.78+t*.701,.142,1.667,.084);
        box(post,inner,2.013+t*.793,-6.78,.167,.089,1.485);
      }
      box(post,px,1.87,-4.84,.23,3.74,.259);
      box(foot,px,.153,-4.84,.375,.307,.394);
      box(slate,px,.329,-4.84,.316,.089,.354);
      box(metal,px,.423,-4.84,.252,.039,.277);
      box(ash,px,.474,-4.84,.257,.053,.292);
      for(let t of [-1,1])box(oak,px+t*.101,1.691,-4.705,.019,2.369,.024,.98);
      box(oak,px,3.132,-4.84,.381,.166,.342);
      box(ash,px,3.263,-4.84,.517,.1,.385);
      for(let height of [.527,2.881]){
        box(metal,px,height,-4.84,.252,.022,.277);
        box(ash,px,height+.061,-4.84,.272,.094,.315);
        for(let t of [-1,1])box(metal,px+t*.081,height+.062,-4.68,.024,.022,.018);
      }
      rail(oak,[px,2.732,-4.771],[px-d*.574,3.184,-4.771],.153,.087);
      rail(ash,[px,2.614,-4.81],[px,3.362,-3.678],.131,.103);
      box(post,d*edge,1.8,-4.825,.126,3.6,.18);
      box(ash,d*edge,3.362,-5.312,.143,.135,4.686);
      rail(post,[d*edge,2.524,-4.81],[d*edge,3.327,-3.263],.118,.117);
      // Paired folded lattice shutters, visible in reverse angle.
      for(let j=0;j<2;j++){
        const x=d*(2.496+.111*j),z=-5.32-j*.64;
        box(post,x,1.514,z,.082,3.028,.594);
        for(let y of [.216,1.14,2.896])box(oak,x-.049*d,y,z,.041,.078,.605);
        for(let t=0;t<5;t++)box(ash,x-.05*d,1.99,z-.214+.107*t,.04,1.693,.031);
        for(let y of [1.33,2.697])box(metal,x-.07*d,y,z-.18,.022,.033,.232);
        box(ash,x-.05*d,.666,z,.036,.771,.458,.86);
        box(oak,x-.067*d,.666,z,.022,.684,.393,.68);
        for(let t of [-1,1]){
          box(metal,x-.082*d,.669+t*.305,z,.018,.016,.312,.83);
          box(metal,x-.082*d,.669,z+t*.155,.018,.625,.014,.8);
        }
      }
      for(let j=0;j<4;j++)box(ash,px,3.58,-4.758+j*.294,.243+.24*j,.12,.133);
    }
    if(i===1||i===3||i===4){
      const depth=i===4?5.12:4.35;
      box(i===3?oak:lime,0,(height+3.75)/2,-4.834-depth*.5,width,height-3.75,depth,i===4?.53:.8);
      for(let j=-2;j<=2;j++)shutter(j*1.087,5.315,-4.778,.938,1.572,pick([0,0,1,2,3]),true);
      for(const d of [-1,1])box(post,d*(width/2-.13),(height+3.75)/2,-4.84,.187,height-3.75,.216);
      if(i!==3)balcony(width-.23,3.89,-3.905,true);
      else {
        box(ash,0,4.3,-4.644,width,.16,.331);
        box(ash,0,6.292,-4.702,width,.12,.219);
      }
      // Arcade eave sloping away from the upper storey. The ridge is hidden in the wall.
      roof(0,3.846,-4.78,width+.28,4.32,.479,.247,1);
    }else{
      box(oak,0,3.868,-6.279,width,.527,3.245,.61);
    }
    roof(0,height,-6.81,width+.49,8.127,1.324,.524,1);
    for(const d of [-1,1]){
      const gapX=3.325*d;
      box(ash,gapX,1.799,-6.566,.564,3.598,.123,.57);
      for(let j=0;j<5;j++)box(post,gapX-.224+j*.112,1.422,-6.485,.102,2.844,.044,.54+.14*Math.sin(j*21.6));
    }
    if(i===2)sunshade(.11,3.313,-4.528,5.179,1.591,.84,1.124);
    for(const d of [-1,1]){
      const x=d*(i===2?2.96:2.209),z=i===2?-3.832:-3.615;
      // Clear the canopy edge and the tallest actor even at the tassel tip.
      const y=[2.869,2.791,2.689,2.825,2.758][i]+d*.035;
      const r=[.19,.213,.193,.191,.169][i],long=[1.11,.784,1.264,.859,1.419][i];
      box(ash,x,3.469,-4.058,.092,.119,1.437);
      rail(oak,[x,3.457,-3.759],[x,3.858,-4.348],.076,.072);
      box(ash,x,(y+3.48)*.5,z,.025,3.48-y,.025);
      lantern(x,y,z,r,long,true,[1,2,3,2,1][i]);
    }
    if(i===1||i===3||i===4){
      const x=i===1?2.623:-2.632;
      box(ash,x,height-.182,-4.007,.097,.11,1.801);
      box(ash,x,height-1.165,-3.233,.032,2.03,.032);
      for(let j=0;j<2;j++)lantern(x,height-.83-.712*j,-3.233,.168,1.37,false);
    }
  }
  for(let i=0;i<5;i++){shop(i);dressing(i)}
  // End stalls bracket the walkable strip, always behind the line of posts.
  function vendor(x){
    frame(x,0);
    box(oak,0,.404,-5.346,2.306,.808,1.32,.75);
    for(let j=-4;j<=4;j++)box(post,j*.238,.396,-4.68,.22,.703,.088,range(.56,1.56));
    box(ash,0,.831,-5.343,2.407,.104,1.39);
    for(let j=0;j<3;j++){
      const xx=(j-1)*.733;
      box(oak,xx,.937,-5.072,.659,.118,.666);
      for(let n=0;n<6;n++)box(j===1?metal:cloth,xx+range(-.208,.208),1.033,-4.89-rnd()*.336,.113,range(.092,.177),.139,range(.62,1.4));
    }
    for(let d of [-1,1]){
      box(post,d*1.09,1.387,-5.973,.088,2.774,.095);
      box(post,d*1.09,1.081,-4.693,.093,2.162,.092);
    }
    box(ash,0,2.729,-5.96,2.61,.092,.114);
    sunshade(0,2.738,-5.994,2.344,1.411,1.15);
    for(let d of [-1,1]){
      box(ash,d*.835,1.876,-4.862,.018,.55,.021);
      lantern(d*.835,1.641,-4.862,.144,1.17,false);
    }
    box(cloth,0,1.647,-5.927,2.154,1.738,.017,.68);
  }
  vendor(-4.468);vendor(32.619);
  flush('对岸');
  function facade(x,z,angle,w,layers,detail){
    // The dyer's tall drying loft and the smaller warehouse across from it
    // turn their gable ends to the arriving boat. Their upper floors project
    // over the service passage on posts, leaving the stall below in shadow.
    const loft=detail&&((angle&&x>-5&&x<0)||(!angle&&x>-15&&x< -11));
    const gallery=loft?(angle?2.606:1.856):0;
    frame(x,z,angle);
    const rise=loft?(angle?2.28:1.82):detail?.43*Math.sin(x*4.64):0;
    const h=layers*2.943+range(.41,.98)+rise,d=range(4.74,6.82),tone=range(.53,.96);
    box(pick([lime,ash,oak,post,foot]),0,h*.5,-d*.5,w,h,d,tone*.61);
    if(detail){
      box(slate,0,.29,0,w,.569,.32);
      box(ash,0,.685,.146,w+.07,.12,.197,.806);
      // Timber plinth and painted shop shutters give the alley its depth at eye level.
      for(const d of [-1,1]){
        const px=d*(w/2-.122);
        box(post,px,h/2,-.041,.16,h,.253);
        box(post,px,h/2,-3.74,.157,h,.246);
        for(let j=0;j<layers;j++)box(ash,px,3.013*j+.369,-2.126,.306,.185,4.296,.614);
      }
      if(Math.cos(x*3.8)>.04){
        const dir=Math.sin(x*3.8)<0?-1:1;
        box(ash,dir*.784,1.268,.172,2.388,2.522,.149,.38);
        for(let j=0;j<6;j++)box(post,dir*(1.757-j*.384),1.283,.258,.365,2.557,.071,.516+.23*Math.cos(j*3));
        for(let j of [.125,.93,2.402])box(ash,dir*.784,j,.307,2.409,.131,.137,.9);
        for(let j of [-1,1])box(metal,dir*.793+j*.122,1.113,.362,.064,.189,.082,.69);
      }
    }
    const n=detail?Math.floor(w/1.53):Math.floor(w/2.26);
    for(let level=0;level<layers;level++){
      const y=level*2.952+1.684;
      if(!detail&&level<layers-2)continue;
      if(detail){
        box(ash,0,y+1.198,.009,w+.24,.156,.291);
        box(ash,0,y-.875,.018,w,.092,.219,.81);
      }
      for(let j=0;j<n;j++){
        const xx=w*((j+.5)/n-.5);
        const state=pick([0,0,0,1,1,2,2,3]);
        if(loft&&level>0)continue;
        // Keep the seeded layout, but omit windows covered by the double door.
        if(detail&&level===0&&Math.cos(x*3.8)>.04&&
            Math.abs(xx-(Math.sin(x*3.8)<0?-.784:.784))<1.84)continue;
        if(detail)shutter(xx,y,.035,1.192,1.491,state,false);
        else panel(litWindows[state],xx,y,.052,1.167,1.363);
      }
      if(detail&&level===1&&rnd()>.346&&!loft)balcony(w-.256,y-1.478,.844);
    }
    if(detail){
      for(let d of [-1,1]){
        const px=d*(w/2-.322);
        box(post,px,h*.5,.074,.193,h,.194);
        box(post,px,1.524,1.691,.148,3.048,.153,.69);
        box(foot,px,.18,1.691,.289,.369,.277,.86);
        rail(ash,[px,2.132,1.691],[px,3.011,.131],.094,.092);
        box(ash,px,3.02,.887,.148,.177,1.972,.811);
        if(d===1&&Math.sin(x*.61)>-.15){
          box(ash,px-.51,.423,1.442,1.596,.815,.754,.82);
          box(oak,px-.51,.84,1.442,1.728,.091,.858,.968);
          for(let j=0;j<5;j++){
            const h=.11+.099*Math.sin(j*1.167+x);
            box(cloth,px-.078-j*.212,h+.894,1.52,.191,h*2,.294,.866);
          }
        }
        if(rnd()>.22){
          const length=range(.91,1.42);
          if(Math.sin(x*2.136+d*1.7)<-.13)continue;
          box(ash,px,3.158,.914,.122,.106,1.961);
          box(ash,px,2.871,1.926,.029,.591,.029);
          lantern(px,2.431,1.926,.192,length,Math.abs(x-12)<34);
        }
      }
      if(rnd()>.47)sunshade(0,3.059,.128,w-.76,1.423,range(.42,1.02));
      else roof(0,2.94,0,w+.223,3.569,.453,.3);
    }
    const pitch=range(.948,1.504),kick=range(.293,.59);
    if(!loft){
      roof(0,h,-d*.5,w+.62,d+2.68,pitch,kick,detail&&Math.abs(x)<35?1:0,[w,d]);
      if(!angle&&Math.abs(x-w/2-34.0735)<.01){
        // West return of the first warehouse at the east end of the street.
        // Street wall X=34.0735. All fittings below head height stay east
        // of X=33.90, beyond the swept 30 cm shoulder at the walk limit.
        frame(x-w/2,z-d*.5,-Math.PI/2);
        const bay=(d-.31)/4;
        box(slate,0,.213,.056,d,.426,.112,.84);
        for(const y of [.432,.931,2.626,2.944,3.791,5.474,5.852])
          box(ash,0,y,.054,d,.132,.131,.89);
        for(let i=-2;i<=2;i++){
          const X=bay*i;
          box(oak,X,h/2,.047,.157,h,.144,.874+.04*Math.sin(i*4));
          box(foot,X,.237,.078,.249,.474,.166);
          for(const y of [.517,2.881])box(metal,X,y,.126,.169,.049,.024,.67);
          if(i===2)continue;
          const mid=X+bay*.5;
          shutter(mid,1.777,.011,bay-.283,1.438,[0,1,2,3][i+2],true);
          shutter(mid,4.626,.011,bay-.283,1.382,[2,0,1,2][i+2],true);
          for(const y of [.688,3.36])for(let n=-3;n<=3;n++)
            box(post,mid+(bay-.166)*n/7,y,.04,(bay-.166)/7-.008,
              y<1?.365:.687,.082,.851+.049*Math.cos(i*18+n*13));
          for(let y of [2.786,5.678])transom(i+2,mid,y,.046,bay-.187,.171);
        }
        for(const X of [-bay,bay]){
          box(post,X,2.918,.347,.105,.115,.728);
          rail(ash,[X,2.525,.11],[X,2.871,.438],.076,.091);
          box(metal,X,2.837,.582,.026,.164,.026);
          lantern(X,2.521,.582,.164,1.12,true,1);
        }
        frame(x,z,angle);
      }
      return;
    }
    const bay=w-.224;
    box(post,0,(h+3.17)/2,gallery*.5,bay,h-3.17,gallery,.69);
    box(ash,0,3.179,gallery/2,bay+.13,.217,gallery+.248);
    for(let j=-2;j<=2;j++){
      const sx=j*(bay-.238)/4;
      box(ash,sx,1.672,gallery-.227,.157,3.344,.18);
      box(foot,sx,.221,gallery-.227,.29,.442,.308);
      rail(oak,[sx,2.023,gallery-.231],[sx,3.064,gallery+.753],.158,.132,.68);
      box(post,sx,(h+3.21)*.5,gallery,.136,h-3.21,.183,.64);
      if(j!==2){
        shutter(sx+(bay-.238)/8,4.71,gallery+.041,1.241,1.549,j===0?2:0);
        shutter(sx+(bay-.238)/8,h-1.129,gallery+.041,1.123,1.34,j===0?2:j===1?3:0);
      }
    }
    for(let a of [3.211,5.851,h-.14])box(ash,0,a,gallery,bay+.106,.181,.259);
    roof(0,3.163,gallery-.111,bay+.713,2.276,.439,.186);
    // The front wall of this frame faces east. The taller side lights sit
    // above the roofline of the neighbouring house.
    const mid=z-Math.cos(angle)*(d-gallery)/2,half=(d+gallery)*.5;
    frame(x+bay*.5,mid,Math.PI*.5);
    for(let j=-4;j<=4;j++)box(post,j*half*.241,(h+3.187)/2,.013,.134,h-3.187,.135,.56);
    for(let j of [3.3,5.972,h-.222])box(ash,0,j,.017,half*2,.158,.179);
    const a=(angle?1:-1)*(half-1.277);
    shutter(a,4.762,.069,1.786,1.286,2,true);
    shutter(a,h-1.427,.085,1.813,1.218,3,true);
    box(oak,a,5.638,.675,.111,.087,1.354);
    rail(ash,[a,4.867,.131],[a,5.566,1.147],.089,.092);
    box(ash,a,5.368,1.276,.021,.56,.021);
    lantern(a,4.847,1.276,.184,1.384);
    frame(x,mid,Math.PI*.5);
    roof(0,h,0,half*2+1.399,w+1.351,1.394,.257,1,[half*2,bay]);
  }
  // A float line and corks, with an open knotted mesh slung from the
  // moorings. Both ends use the same local frame as the stair and piles.
  const twine=paper(128,128,(c,w,h)=>{
    for(const sign of [-1,1])for(let i=-w;i<=2*w;i+=32){
      c.beginPath();c.moveTo(i,0);c.lineTo(i+sign*w,h);
      c.strokeStyle='#5d4936';c.lineWidth=4.3;c.stroke();
      c.strokeStyle='#b29972';c.lineWidth=2.6;c.stroke();
    }
    c.fillStyle='#ae865b';
    for(let j=0;j<=128;j+=16)for(let i=(j%32);i<=128;i+=32)c.fillRect(i-3,j-3,6,6);
  },true);
  const net=new T.MeshStandardMaterial({map:twine,alphaTest:.36,side:T.DoubleSide,vertexColors:true,roughness:.92});
  function fishingNet(a,b,height){
    const n=10;
    function at(u,v){
      const bow=Math.sin(u*Math.PI);
      const pull=v*(.115*bow+.056*Math.sin(u*18+v*.8));
      return [a[0]+u*(b[0]-a[0])+(b[2]-a[2])*pull,
        a[1]+u*(b[1]-a[1])-.15*bow-v*(height+.077*bow+.031*Math.sin(u*17)),
        a[2]+u*(b[2]-a[2])-(b[0]-a[0])*pull];
    }
    for(let i=0;i<n;i++){
      const u=i/n,t=(i+1)/n;
      rail(cloth,at(u,0),at(t,0),.026,.028,.583);
      if(i%2===1){
        const [x,y,z]=at(u,0);
        box(i===3?post:oak,x,y+.005,z,.059,.094,.063,1.18);
      }
      for(let j=0;j<4;j++){
        const f=j*.25;
        face(net,at(u,f+.25),at(t,f+.25),at(t,f),at(u,f),
              .787-.122*j,.336,.448,u*3.36,(.75-f)*1.792);
      }
    }
  }
  // Secondary embankment, descending washing steps, occasional mooring piles.
  function quay(a,b,z,side){
    frame((a+b)*.5,z,side);
    box(foot,0,-1.081,-6.073,b-a,2.125,12.15,.49);
    // Staggered stretchers with a water-darkened bottom course. Only the
    // near 80 m need individual returns behind the coping stones.
    for(let j=0;j<4;j++){
      const y=-.165-j*.348;
      const start=Math.max(a,-40),end=Math.min(b,40);
      for(let l=start;l<end;){
        const s=Math.sin(l*5.61+j*8.1);
        let span=1.198+.273*s;
        if(l+span>end-.46)span=end-l;
        const L=l-(a+b)*.5+.009,R=L+span-.018,F=.069+.019*Math.cos(l*4+j);
        const A=[L,y-.162,F],B=[R,y-.162,F],C=[R,y+.162,F],D=[L,y+.162,F];
        face(foot,A,B,C,D,(.75-.134*j)*(1+.217*s),span*.64,.29,l*.46,j*.21);
        face(slate,[L,y-.162,0],A,D,[L,y+.162,0],.48,.048,.297);
        face(slate,B,[R,y-.162,0],[R,y+.162,0],C,.48,.048,.297);
        face(foot,D,C,[R,y+.162,0],[L,y+.162,0],.56,.85,.052);
        l+=span;
      }
    }
    for(let x=a+1;x<b-1;x+=1.428)box(foot,x-(a+b)*.5,-.071,-.29,1.409,.162,.766,.61+.16*Math.sin(x*17));
    for(let x=a+3.813;x<b-1;x+=range(7.1,13)){
      frame(x,z,side);
      // The coping is at +10 mm and projects 93 mm. Eight 170 × 290 mm
      // courses descend below low water, each founded on the same bed.
      // Keep the old six random draws so changing a flight moves no houses.
      for(let j=0;j<8;j++){
        const top=.01-(j+1)*.17,bed=-1.82;
        const shade=j<6?range(.68,1.139):.72+.08*Math.sin(13*x+j);
        box(foot,0,(top+bed)/2,.093+(j+.5)*.29,2.893,top-bed,.29,shade);
      }
      if(side&&x>11&&x<14){
        // The lower flights descend into the river. The handline is tied
        // along the outer cheek, leaving the full tread open to the quay.
        const end=pile(1.676,1.948,.195,.096,.042,.078);
        end[1]-=.18;
        fishingNet([1.676,.471,.23],end,.582);
        fishingNet([1.71,.391,.23],[x-9.974,.448,.939],.744);
        for(let j=0;j<3;j++)box(cloth,1.676,.402+j*.036,.183,.204,.031,.225,.571);
      }
      for(let d of [-1,1]){
        box(ash,d*1.676,-.493,.183,.188,2.37,.209);
        box(oak,d*1.676,.351,.183,.239,.133,.24);
      }
    }
  }
  quay(-88,88,17,Math.PI);
  quay(-88,-6,0,0);quay(34,88,0,0);
  function row(a,b,z,angle,detail){
    for(let x=a;x<b-1.9;){
      let w=range(5.47,8.293);if(x+w>b-2.336)w=b-x;
      const h=detail?pick([1,2,2,2,3]):pick([2,3,3,4,4,5]);
      facade(x+w*.5,z-Math.cos(angle)*range(.2,1.455),angle,w-.147,h,detail&&Math.abs(x-11)<41);
      x+=w;
    }
  }
  row(-84,84,19.51,Math.PI,true);
  row(-84,-5.86,-2.01,0,true);row(34,84,-2.28,0,true);
  // A second, lower working waterfront sits opposite the playable shops.
  // The cables sag from timber arms, with a separate tie and bobbin for each shade.
  function shade(x,y,z,r,j){
    const height=2.21*r*(j%4===0?1.41:.91);
    const p=(u,h)=>[x+r*(h===1?1:.55)*Math.sin(u*tau/6),y+(h-1)*height/2,z+r*(h===1?1:.55)*Math.cos(u*tau/6)];
    for(let a=0;a<6;a++)for(let h=0;h<=1;h++)
      face(lampMat,p(a,h),p(a+1,h),p(a+1,h+1),p(a,h+1),.57+.24*Math.sin(x+y*3+j+z*.265),1/6,.5,a/6,h*.5);
    // A cord must attach to the frame. Close both hexagonal ends with
    // separate rolled collars and two halves of a ferrule plate.
    for(const d of [-1,1]){
      const h=1+d,cap=i=>{
        const a=p(i,h);
        a[1]+=d*.017;
        return a
      };
      for(let i=0;i<6;i++)face(ash,p(i,h),p(i+d,h),cap(i+d),cap(i),.68);
      for(const i of [0,3])face(metal,cap(i),cap(i+d),cap(i+2*d),cap(i+3*d),.72);
    }
    return height;
  }
  function catenary(a,b,dip,ties,lit=true){
    const at=t=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t-4*dip*t*(1-t),a[2]+(b[2]-a[2])*t];
    const across=Math.abs(a[2]-b[2])>15;
    for(let j=0;j<ties;j++){
      const l=at(j/ties),r=at((j+1)/ties);
      rail(ash,l,r,.026,.029);
      if(!lit||!j||Math.sin(a[0]*17.23+j*2.67+a[2]*.9)<(across?-.239:.34))continue;
      const [x,y,z]=l,h=.208+.096*Math.sin(j*.879);
      const radius=(across?.16:.121)+.031*Math.sin(j*1.799+a[0]);
      const size=shade(x,y-h-radius,z,radius,j);
      const lead=h+radius-size*.5;
      box(ash,x,y-lead*.5,z,.021,lead+.009,.021);
      if(j%2===0)box(post,x,y-h-radius-size*.5-.084,z,.036,.17,.039);
    }
  }
  function line(places,z,angle){
    let last;
    frame(0,z,angle);
    for(const [i,pos] of places.entries()){
      const x=pos*Math.cos(angle),y=4.353+.477*Math.sin(pos*8.9);
      box(post,x,y*.5,-.37,.122,y+.257,.141,.83);
      box(foot,x,.243,-.37,.284,.486,.318,.87);
      box(ash,x,y,-.219,.094,.096,1.69);
      rail(ash,[x,y-.822,-.357],[x,y-.073,.423],.079,.067);
      const top=[x,y,.497];
      if(last)catenary(last,top,.647+.19*Math.cos(i*1.434),Math.ceil(Math.abs(last[0]-x)*.84),i%3===0);
      last=top;
      if(i%3===1&&Math.abs(pos-9.67)>.2){
        box(ash,x,y-.438,.353,.026,.891,.026);
        lantern(x,y-.829,.357,.202,1.38);
      }
    }
  }
  line([-49,-38,-27,-18.1,-10.88,-3.41,1.39,9.67,16.85,25.81,32.14,41.57],17,Math.PI);
  line([-41,-32,-24,-17.55,-10.93,-6.311],0,0);
  line([34.71,40.975,48.933],0,0);
  frame(0,0);
  for(const x of [-25.89,-19.81,44.23]){
    for(const z of [-.32,17.288])box(ash,x,2.054,z,.122,4.108,.135);
    catenary([x,4.033,-.32],[x,4.033,17.288],.916,14);
  }
  // Projecting signs read in both directions along the towpath. Their reverse
  // faces use their own UVs, so the return walk never shows a mirrored glyph.
  const textile=paper(1280,384,(c,w,h)=>{
    for(let i=0;i<5;i++){
      c.save();c.translate(i*256,0);
      c.fillStyle=['#295053','#79442c','#255052','#4c3930','#6d2420'][i];
      c.fillRect(0,0,256,h);
      c.strokeStyle='#b6975f';c.lineWidth=5;c.strokeRect(14,18,228,h-36);
      c.lineWidth=2;c.strokeRect(22,25,212,h-50);
      for(let y of [64,320])for(let j=-3;j<=3;j++){
        c.beginPath();c.moveTo(128+j*24,y-10);c.lineTo(140+j*24,y);
        c.lineTo(128+j*24,y+10);c.lineTo(116+j*24,y);c.closePath();c.stroke();
      }
      c.fillStyle='#eed49c';c.textAlign='center';c.textBaseline='middle';
      c.font='bold 173px "Noto Serif CJK SC","STKaiti","KaiTi",serif';
      c.fillText('渡饭梦秤当'[i],128,196,198);
      c.fillStyle='#1c0d0f42';
      for(let j=0;j<256;j+=4)c.fillRect(j,0,1,h);
      for(let j=0;j<h;j+=3)c.fillRect(0,j,256,1);
      c.restore();
    }
  });
  const flag=new T.MeshStandardMaterial({map:textile,emissiveMap:textile,emissive:0xffbea2,roughness:.91,vertexColors:true});
  function streamer(i,x,z){
    box(ash,x,3.382,(z+.476-5.121)*.5,.081,.088,z+5.597);
    for(const d of [-1,1]){
      box(metal,x,3.375,z+.334*d,.106,.103,.045);
      box(cloth,x,3.31,z+.231*d,.046,.181,.073);
      // Short folds in the warped hem. Bottom corners clear y=2.17 m.
      const p=(u,t)=>{
        const f=d===1?u:1-u;
        return [x+d*.003+.036*Math.cos(f*15+i)*(.16+t)+.068*t*t,
          3.253-t*(.998+.052*Math.sin(f*5+i)),z+(.5-f)*.631+.04*t*t];
      };
      for(let j=0;j<12;j++)for(let n=0;n<3;n++){
        const u=j/12,v=u+1/12,a=n/3,b=(n+1)/3;
        face(flag,p(u,b),p(v,b),p(v,a),p(u,a),1+.26*Math.sin((d===1?u:1-u)*15+i),.198/12,.996/3,.001+.2*i+.198*u,.002+.996*(1-b));
      }
    }
  }
  // Shorter drops break the bay rhythm above the eaves of the five main shops.
  for(let i=0;i<5;i++){
    const x=i*7;
    frame(x,0);
    const side=i%2?1:-1,z=i===3?-2.61:i===4?-3.71:-3.241;
    if(i===0||i===3||i===4)streamer(i,side*2.93,z);
    else{
      box(ash,side*2.93,3.366,-4.36,.117,.116,2.471);
      const n=i===1?2:3;
      let high=3.366;
      for(let j=0;j<n;j++){
        const y=3.059-(i===1?.495:.43)*j;
        const h=shade(side*2.93,y,z,i===1?.142:.137,i===1?4:j+1);
        const crown=y+h*.5;
        box(ash,side*2.93,(high+crown)*.5,z,.021,high-crown,.025);
        high=y-h*.5
      }
    }
  }
  // Timber crates, loading racks, cloth banners and partially covered stalls.
  function baggage(x,z,w){
    box(oak,x,.247,z,w,.484,.579,.863);
    for(const d of [-1,1]){
      box(ash,x,.252+d*.185,z+.301,w+.051,.079,.043,.711);
      box(ash,x+d*(w/2-.11),.256,z+.305,.066,.511,.058);
    }
    rail(post,[x-w*.48,.06,z+.34],[x+w*.48,.385,z+.34],.045,.071);
  }
  function stand(x,z,angle,idx){
    frame(x,z,angle);
    const w=3.37+(idx%3)*.272,h=2.812+.166*Math.sin(idx*3.66);
    box(ash,0,.818,.06,w,.146,1.286);
    box(oak,0,.421,.02,w-.176,.773,.895,.53);
    for(const d of [-1,1]){
      const u=(w/2-.143)*d;
      box(post,u,h*.5,-.684,.087,h,.102);
      box(post,u,(h-.538)*.5,.61,.084,h-.538,.106);
      rail(post,[u,h-.963,-.67],[u,h-.602,.553],.069,.102);
      if(d===(idx%2?1:-1)&&idx%4!==0){
        box(ash,u-.228*d,h-.927,.867,.023,.548,.023);
        lantern(u-.228*d,h-1.151,.865,.158,.92+.11*(idx%5),false);
      }
    }
    box(ash,0,h,-.665,w+.372,.1,.145);
    box(ash,0,h-.619,.599,w+.259,.101,.117);
    sunshade(0,h,-.687,w+.366,1.585,.633+.341*Math.sin(idx+.3));
    for(let j=0;j<3;j++){
      const u=(j-1)*w*.294;
      box(oak,u,.937,.23,w*.259,.136,.684);
      for(let l=0;l<3;l++){
        const t=.091+.048*Math.sin((j+1)*(l+1));
        box(l===0?metal:cloth,u-.184+.192*l,1.007+t*.5,.248,.218,t,.337,.752+.238*l);
      }
    }
    const ad=idx%2===0?1:-1;
    box(ash,ad*(w/2-.136),h-.31,.193,.062,.065,1.995);
    box(cloth,ad*(w/2-.136),h-1.098,1.131,.564,1.511,.021,.697);
    for(let j=0;j<3;j++)box(post,ad*(w/2-.136),h-.785-j*.335,1.147,.244,.173,.009);
    baggage(-w*.197,.951,.687);
  }
  [-18.1,-14.1,-7.2,-1.43,6.23,11.96,21.19,29.63,37.06].forEach((x,i)=>stand(x,18.639,Math.PI,i));
  for(const [j,x] of [-19.42,-8.76,37.661,44.2].entries())stand(x,-1.648,0,j);
  // The working bank faces the players. Piles extend below the lowest tide,
  // and each lashing follows the lean and taper of its own trunk.
  frame(0,0);
  function pile(x,z,h,r,dx,dz){
    const footY=-2.19,n=10;
    function around(i,y,rise=0){
      const t=(y-footY)/(h-footY),a=i*tau/n;
      const radius=r*(1.08-.18*t+.056*Math.sin(3*a+x)+.034*Math.cos(4*a))+rise;
      return [x+t*dx+radius*Math.sin(a),y,z+t*dz+radius*Math.cos(a)];
    }
    const collar=(h>.95?.544:h-.165);
    const heights=[footY,-.85,-.44,collar-.144,collar,h-.051,h];
    for(let i=0;i<n;i++){
      for(let j=0;j<heights.length-1;j++){
        const a=heights[j],b=heights[j+1];
        face(post,around(i,a),around(i+1,a),around(i+1,b),around(i,b),
          [.18,.32,.49,.31,.56,.89][j]*(1+.18*Math.sin(i*7+x)),.087,b-a,.087*i,a);
      }
      if(i%2===0)face(oak,around(i,h),around(i+1,h),around(i+2,h),[x+dx,h,z+dz],.88);
      for(let j=0;j<4;j++){
        const y=collar-.147+.038*(i/n+j);
        face(cloth,around(i,y,.009),around(i+1,y+.0038,.009),around(i+1,y+.036,.009),around(i,y+.033,.009),.42+.08*Math.sin(j*8+.73*i),.134,.033);
      }
    }
    return [x+dx,h,z+dz];
  }
  for(const [x,z,h,r,dx,dz] of [
    [10.11,16.12,.658,.127,-.137,-.062],[9.73,16.21,.418,.087,.193,-.033],
    [8.32,16.17,.299,.086,-.087,.116],[7.36,16.48,.823,.117,.076,-.24],
    [.84,16.39,.611,.133,.093,-.134],[-.127,16.73,.387,.083,.166,-.191],
    [-4.212,16.24,.491,.107,-.07,.23],[-7.112,16.54,.589,.138,.158,.098],
    [-8.82,.43,.583,.122,.158,.098],[-10.158,.755,.277,.087,.034,-.144]
  ])pile(x,z,h,r,dx,dz);
  catenary([9.974,.443,16.061],[7.436,.587,16.24],.304,11,false);
  catenary([7.436,.587,16.24],[6.263,.92,17.882],.218,9,false);
  catenary([.933,.435,16.256],[.039,.141,16.539],.124,7,false);
  // Two drying racks above the quay. Worn fabric is held only at the
  // corners and lifted away from the wood by the river breeze.
  const sailcloth=surface(0x754234,.93,0,'cloth');
  sailcloth.side=T.DoubleSide;
  function dryingRack(x,z,height,span,fall,rake){
    const start=pile(x,z,height,.087,-.496,-.693);
    const end=[start[0]-span,start[1]+rake,start[2]-.87];
    const line=(t)=>start.map((a,i)=>a+(end[i]-a)*t);
    const lower=[x-.297,height-1.121,z-.4];
    rail(oak,line(-.324),line(1.081),.078,.089,.92);
    rail(post,lower,line(.391),.096,.121,.77);
    catenary(line(-.249),line(.963),.139,9,false);
    for(let u of [.154,.824]){
      const [X,Y,Z]=line(u);
      box(cloth,X,Y-.036,Z,.049,.239,.098,.59);
    }
    const warp=(u,t)=>{
      const [X,Y,Z]=line(.154+.67*u),bow=Math.sin(u*Math.PI);
      const fold=.61*Math.sin(u*13.34+1.42*t)+.36*Math.cos(u*24.3-.82*t);
      return [X-.164*t*t+.082*fold*t,Y-.139-.234*bow-t*(fall+.245*fold-.13*u),Z-.248*bow-.107*fold-.167*t*t];
    };
    for(let j=0;j<7;j++)for(let i=0;i<18;i++){
      const a=i/18,b=a+1/18,c=j/7,d=c+1/7;
      face(sailcloth,warp(a,d),warp(b,d),warp(b,c),warp(a,c),.61+.155*Math.sin(i*.763)-j*.027,.084,.21,i*.084,c);
      if(j===6||i===0||i===17)rail(ash,warp(a,d),warp(b,d),.019,.016,.8);
    }
    const [X,Y,Z]=line(-.25);
    box(ash,X,Y-.245,Z,.018,.532,.019);
    lantern(X,Y-.664,Z,.181,1.27);
  }
  dryingRack(8.83,16.914,4.463,2.25,1.12,-.218);
  dryingRack(.559,16.793,3.381,1.93,.61,.271);
  for(const angle of [0,Math.PI]){
    frame(0,angle?17:0,angle);
    let previous;
    for(let j=0;j<34;j++){
      const x=-26+j*2.303+.215*Math.sin(j*1.6);
      if(!angle&&x>-6.34&&x<34.47){previous=null;continue}
      const h=.471+.221*Math.sin(j*1.33),z=.115;
      box(ash,x,(h-1.77)*.5,z,.158,h+1.77,.147);
      for(let k=0;k<3;k++)box(k===1?cloth:oak,x,h-.095-k*.059,z,.177,.049,.178,.619);
      if(previous&&j%3)catenary(previous,[x,h-.189,z],.178,5,false);
      previous=[x,h-.189,z];
      if(j%4===2)baggage(x+.384,-.629,.748);
      if(j%5===2){
        box(post,x,.817,z-.312,.095,1.633,.093);
        box(ash,x,1.577,z-.062,.071,.08,.794);
        const at=1.106+.5*shade(x,1.106,z+.231,.146,4);
        box(ash,x,(1.577+at)*.5,z+.231,.021,1.577-at,.021);
      }
    }
  }
  flush('远巷');
  row(-69,74,28.83,Math.PI,false);
  row(-69,74,-12.47,0,false);
  // Beyond the gate the stone bridge is framed by two staggered landings.
  // All piles land in the bed, with >6 m of clear channel between the piers.
  function landing(x,side,length){
    frame(x,side?17:0,side?Math.PI:0);
    box(ash,0,-.28,length/2,3.414,.23,length);
    for(let j=-4;j<=4;j++)box(oak,j*.368,-.087,length*.5,.357,.164,length,.69);
    box(post,0,.415,length-1.586,2.852,1.195,2.37,.63);
    box(ash,0,1.731,length-2.693,2.895,1.878,.106);
    for(const d of [-1,1]){
      for(let a of [length-2.657,length-.34]){
        box(post,1.485*d,.217,a,.173,4.817,.178);
        box(metal,1.485*d,.15,a,.202,.067,.212,.87);
      }
      box(post,1.485*d,-.593,.411,.173,3.104,.178);
      box(oak,1.485*d,.891,(length-2.246)*.5,.102,.097,length-3.068);
      box(post,1.49*d,2.548,length-1.525,.192,.211,3.175);
      rail(ash,[1.485*d,1.825,length-.34],[.921*d,2.44,length-.34],.108,.145);
      for(let j=0;j<2;j++){
        const z=length-1.045-j*1.144;
        const pane=(u,v)=>[1.433*d,v,z-d*u];
        face(litWindows[2+j],pane(-.474,1.07),pane(.474,1.07),pane(.474,2.239),pane(-.474,2.239));
        box(ash,d*1.446,1.654,z,.052,1.17,.041);
        for(const q of [-1,1])box(oak,d*1.452,1.654+q*.211,z,.038,.041,.954);
        panel(litWindows[2+j],d*(.326+.663*j),1.673,length-2.624,.59,1.3);
      }
      box(ash,d*1.17,2.016,length-.221,.026,.889,.026);
      lantern(d*1.17,1.496,length-.221,.249,1.19,false);
    }
    box(post,0,2.453,length-.34,3.218,.183,.186);
    box(oak,0,1.028,length-.422,3.193,.088,.331);
    roof(0,2.639,length-1.47,4.371,3.892,.664,.251);
  }
  landing(-29.84,false,5.214);
  landing(-23.57,true,5.17);
  // Beyond the east bridge, break the uniform horizon into staggered
  // floating light and silhouettes, while preserving the central fairway.
  const previousSeed=seed;
  landing(54.53,false,4.34);
  landing(61.4,true,4.91);
  seed=previousSeed;
  // A raised, segmental stone bridge closes the vista without sealing the channel.
  for(const x of [-38.62,47.51]){
    frame(x,8.5,x<0?Math.PI*.5:-Math.PI*.5);
    const n=18,arc=t=>Math.PI*(t-.5),xx=t=>7.428*Math.sin(arc(t));
    for(let i=0;i<n;i++){
      const a=i/n,b=(i+1)/n,l=xx(a),r=xx(b);
      const hi=u=>3.12-.0187*xx(u)**2,lo=u=>-.361+2.725*Math.cos(arc(u));
      const A=[l,lo(a),1.441],B=[r,lo(b),1.441],C=[r,hi(b),1.441],D=[l,hi(a),1.441];
      face(foot,A,B,C,D,.593+.134*Math.cos(i*1.53));
      rail(slate,A,B,.196,.302);
      // The dress stone faces the boats. Centre the barrel and coping on
      // the axis of the two abutments, with deck edges at +/-1.44 m.
      const rear=([u,v])=>[u,v,-1.44];
      const centre=([u,v])=>[u,v,0];
      rail(foot,centre(D),centre(C),2.88,.173);
      face(foot,rear(B),rear(A),rear(D),rear(C),.55);
      face(foot,A,rear(A),rear(B),B,.43);
      rail(slate,rear(B),rear(A),.196,.302);
      const p=[l,hi(a)+.866,1.42],q=[r,hi(b)+.866,1.42];
      rail(slate,p,q,.116,.131);
      rail(slate,rear(q),rear(p),.116,.131);
      box(foot,l,hi(a)+.499,-1.42,.129,.917,.134,.71);
      box(foot,l,hi(a)+.499,1.421,.129,.917,.134,.71);
      if(i%2===0){
        const r=.149+.022*Math.cos(5.7*i+x),top=hi(a)-.063;
        const hang=.214+.073*Math.sin(2.85*i+x);
        // The bracket bears on the arched parapet, then the link drops
        // to the crown of the shade. Never rely on emissive paper to hide a gap.
        box(ash,l,top,1.583,.088,.09,.386);
        box(metal,l,top-hang*.5,1.696,.026,hang,.026);
        const y=top-hang-1.105*r*(i%4===0?1.41:.91);
        shade(l,y,1.696,r,i);
        if(x>0&&i>1)k.lamps.push(point(l,y,1.696));
      }
    }
    for(const s of [-1,1]){
      box(foot,s*8.092,.111,.01,1.509,4.013,2.88);
      box(ash,s*6.87,3.812,1.448,.129,2.937,.153);
    }
    catenary([-6.87,5.11,1.451],[6.87,5.11,1.451],.736,14);
  }
  // Stepped profile of a riverside inn, beyond the gate from the player's eye line.
  for(const [x,z,side] of [[-24.3,25.51,Math.PI],[-30.3,-8.2,0],[39.67,27.02,Math.PI]]){
    frame(x,z,side);
    for(let i=0;i<4;i++){
      const y=7.216+2.092*i,w=7.81-i*1.19;
      box(ash,0,y-1.018,0,w,2.036,w*.716);
      for(let j=-1;j<=1;j++){
        panel(litWindows[i%2===0?2:1],j*w*.218,y-.863,w*.358+.091,.819,.996);
        box(post,j*w*.271,y-1.111,w*.358+.109,.105,2.115,.143);
      }
      roof(0,y,0,w+1.144,w*.717+.916,.827,.7);
    }
  }
  flush('树影');
  const crown=paper(512,512,(c,w,h)=>{
    for(let i=0;i<145;i++){
      let a=rnd()*tau,r=Math.sqrt(rnd())*198;
      let x=w/2+Math.cos(a)*r,y=h/2+Math.sin(a)*r;
      c.fillStyle=pick(['#272f20','#233722','#5a663b','#394526','#445435']);
      for(let j=0;j<95;j++){
        c.beginPath();c.ellipse(x+(rnd()-.5)*89,y+(rnd()-.5)*75,range(3,9),range(2,6),rnd()*3,0,tau);c.fill();
      }
    }
  });
  const leaf=new T.MeshStandardMaterial({map:crown,side:T.DoubleSide,alphaTest:.34,vertexColors:true,roughness:.88});
  function tree(x,z,h){
    frame(x,z);
    box(ash,0,h*.394,0,.293,h*.788,.315,.72);
    rail(ash,[.023,.031,.026],[-.48,h*.567,.114],.229,.311,.81);
    rail(ash,[-.48,h*.568,.114],[1.023,h*.7,.137],.121,.417,.78);
    for(let j=0;j<6;j++){
      const a=j*2.4,l=h*range(.097,.229),dx=l*Math.cos(a),dz=l*Math.sin(a),dy=h*range(.746,.978);
      rail(ash,[0,h*.466,0],[dx,dy,dz],.104,.263);
      for(let d of [0,1,2,3]){
        const scale=h*(.168+.028*Math.sin(a+d));
        const u=Math.sin(a+1.386*d)*scale,v=Math.cos(a+1.386*d)*scale;
        const y=dy-h*(.11+.035*Math.cos(d+a)),t=dy+h*.153;
        const sinTilt=.73*Math.sin(d+2*a);
        face(leaf,[dx-u,y,dz-v],[dx+u,y,dz+v],[dx+u+sinTilt,t,dz+v+.47],[dx-u+sinTilt,t,dz-v+.47],range(.68,1.311));
      }
    }
  }
  for(let i=-49;i<62;i+=range(9,17)){
    tree(i,range(24,29),range(11.34,17));tree(i+6,-11.3,range(9.22,16));
  }
  for(const x of [-16,4,12,33])tree(x,18.24,range(6.81,9.95));
  for(const x of [-5.56,34.15])tree(x,-6.735,7.31);
  // Low lanterns on the water side of the two piers behind the gate.
  for(const [x,z] of [[-29.84,5.214],[-23.57,11.83],[54.53,4.34],[61.4,12.09]]){
    frame(x,z,x<0?Math.PI/2:-Math.PI/2);
    const side=z<8?(x<0?-1:1):(x<0?1:-1);
    box(post,.07*side,.286,1.55,.119,1.335,.132);
    box(ash,-.041*side,.933,1.73,.365,.072,.445);
    lantern(-.103*side,.625,1.861,.183,1.24,false);
  }
  flush();
  let last;
  return s=>{
    const stamp=Number(s.day)+2*Number(s.closed);
    if(last===stamp)return;
    last=stamp;
    const warmth=s.day?.017:s.closed?.25:1;
    bluePaper.emissiveIntensity=s.day?.36:s.closed?.087:.235;
    litWindows.forEach((m,i)=>m.emissiveIntensity=[.006,.055,.39,1.55][i]*warmth);
    lampMat.color.set(s.day?0xdfbb98:s.closed?0xc69e72:0xffca92).multiplyScalar(s.day?1:s.closed?.84:1.78);
    ink.emissiveIntensity=s.day?.019:s.closed?.054:.113;
    flag.emissiveIntensity=ink.emissiveIntensity*.56;
    spill.forEach(g=>{g.visible=!s.day;g.material.opacity=s.closed?.073:.318});
  };
}
