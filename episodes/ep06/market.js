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
        foot=surface(0x746b5e,.75,0,'stone'),road=surface(0x776e64,.316,.09,'stone'),
        slate=surface(0x444849,.75,.03,'stone'),metal=surface(0xb38a4b,.47,.57,'bronze'),
        cloth=surface(0xb99974,.85,0,'cloth');
  const paper=(w,h,draw,repeat=false)=>{
    const c=document.createElement('canvas'); c.width=w;c.height=h;
    draw(c.getContext('2d'),w,h);
    const tex=new T.CanvasTexture(c);
    tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
    if(repeat)tex.wrapT=tex.wrapS=T.RepeatWrapping;
    return tex;
  };
  function weather(ctx,w,h,n,color){
    ctx.fillStyle=color;
    for(let i=0;i<n;i++)ctx.fillRect(rnd()*w,rnd()*h,.4+rnd()*w*.044,.8+rnd()*2);
  }
  // A common atlas for each family of hand-painted surfaces.
  const tiles=paper(384,384,(c,w,h)=>{
    for(let x=0;x<w;x+=48)for(let y=0;y<h;y+=32){
      const grad=c.createLinearGradient(x,0,x+48,0);
      for(const [t,v] of [[0,'#292724'],[.11,'#6d716c'],[.24,'#393d3e'],[.33,'#1e2424'],[.77,'#474b49'],[1,'#232629']])grad.addColorStop(t,v);
      c.fillStyle=grad;c.fillRect(x,y,48,32);
      c.fillStyle='rgba(0,0,0,'+rnd()*.23+')';c.fillRect(x,y,48,32);
      c.fillStyle='#080c10a0';c.fillRect(x,y,48,3);
      c.fillStyle='#ccd0c535';c.fillRect(x,y+30,48,1);
    }
    weather(c,w,h,11500,'rgba(247,241,217,.065)');
  },true);
  const roofMat=new T.MeshStandardMaterial({map:tiles,bumpMap:tiles,bumpScale:.024,roughness:.63,vertexColors:true,side:T.DoubleSide});
  const windowMap=paper(384,512,(c,w,h)=>{
    const g=c.createRadialGradient(94,388,18,185,341,340);
    g.addColorStop(0,'#fff4c4');g.addColorStop(.4,'#eda468');g.addColorStop(1,'#54312a');
    c.fillStyle=g;c.fillRect(0,0,w,h);
    weather(c,w,h,14000,'rgba(56,25,10,.08)');
    c.fillStyle='#291a14'; c.strokeStyle='#201917'; c.lineWidth=10;
    for(let x=0;x<=w;x+=96)for(let y=0;y<=h;y+=128){
      c.strokeRect(x,y,96,128);c.lineWidth=5;c.strokeRect(x+16,y+12,64,104);c.lineWidth=9;
      c.fillRect(x,y+60,16,8);c.fillRect(x+80,y+60,16,8);
    }
    c.lineWidth=16;c.strokeRect(0,0,w,h);
  });
  const litWindows=[.012,.18,.57,1.22].map(()=>new T.MeshStandardMaterial({
    color:0x473b35, roughness:.64,map:windowMap,emissiveMap:windowMap,emissive:0xffae61
  }));
  const silk=paper(256,256,(c,w,h)=>{
    const g=c.createLinearGradient(0,0,0,h);
    for(const [t,v] of [[0,'#ab3e13'],[.24,'#ff9e36'],[.52,'#fff4c2'],[.74,'#ffbf61'],[1,'#7e2012']])g.addColorStop(t,v);
    c.fillStyle=g;c.fillRect(0,0,w,h);
    c.fillStyle='#52160346';
    for(let i=0;i<256;i+=16)c.fillRect(i,0,2,256);
    for(let i=0;i<256;i+=8)c.fillRect(0,i,256,1);
    c.fillStyle='#41150c55';for(let i=0;i<256;i+=32)c.fillRect(i,0,4,256);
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
  const ink=new T.MeshStandardMaterial({map:badges,emissiveMap:badges,emissive:0xffd39b,roughness:.66,side:T.DoubleSide});
  // Cull by stretch of street. Faces in one stretch share their own indexed buffers.
  let ox=0,oz=0,cs=1,sn=0,zone='岸',bank=new Map();
  const frame=(x,z,angle=0)=>{ox=x;oz=z;cs=Math.cos(angle);sn=Math.sin(angle)};
  const point=(x,y,z)=>[ox+cs*x+sn*z,y,oz+cs*z-sn*x];
  function face(m,p0,p1,p2,p3,light=1,w=1,h=1,u=0,v=0){
    let b=bank.get(m);
    if(!b){b={v:[],uv:[],colors:[],ix:[]};bank.set(m,b)}
    const n=b.v.length/3;
    for(const p of [p0,p1,p2,p3]){
      b.v.push(...point(...p));
      b.colors.push(light,light,light);
    }
    b.uv.push(u,v,u+w,v,u+w,v+h,u,v+h);
    b.ix.push(n,n+1,n+2,n,n+2,n+3);
  }
  function flush(name){
    for(const [m,b] of bank){
      const g=new T.BufferGeometry();
      g.setAttribute('position',new T.Float32BufferAttribute(b.v,3));
      if(m.vertexColors)g.setAttribute('color',new T.Float32BufferAttribute(b.colors,3));
      g.setAttribute('uv',new T.Float32BufferAttribute(b.uv,2));
      g.setIndex(b.ix);g.computeVertexNormals();g.computeBoundingSphere();
      const mesh=new T.Mesh(g,m);mesh.name=zone;
      mesh.castShadow=zone!=='远巷'&&m!==road&&m!==lampMat;
      mesh.receiveShadow=zone!=='远巷'&&m!==lampMat;
      town.add(mesh);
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
  function panel(m,x,y,z,w,h,light=1){
    face(m,[x-w/2,y-h/2,z],[x+w/2,y-h/2,z],[x+w/2,y+h/2,z],[x-w/2,y+h/2,z],light);
  }
  function sign(i,x,y,z,w,h){
    box(ash,x,y,z-.069,w+.13,h+.12,.13);
    for(let d of [-1,1])box(metal,x,y+d*(h/2+.022),z,w+.09,.026,.035,.84);
    const a=x-w/2,b=x+w/2,f=y-h/2,t=y+h/2;
    face(ink,[a,f,z],[b,f,z],[b,t,z],[a,t,z],1,.495,.246,i%2*.5+.0025,.752-Math.floor(i/2)*.25);
  }
  function lantern(x,y,z,r=.2,long=1,full=true){
    const p=point(x,y,z);
    if(Math.abs(p[0])<52&&p[2]>=-4.7&&p[2]<21.8)k.lamps.push(p);
    const n=full?12:7,levels=full?[.48,.85,1,.98,.86,.46]:[.48,1,1,.46];
    const step=1/(levels.length-1),height=r*2.23*long;
    const at=(i,j)=>[x+Math.sin(tau*i/n)*levels[j]*r,y+(step*j-.5)*height,z+Math.cos(tau*i/n)*levels[j]*r];
    for(let i=0;i<n;i++)for(let j=0;j<levels.length-1;j++)
      face(lampMat,at(i,j),at(i+1,j),at(i+1,j+1),at(i,j+1),1,1/n,step,i/n,j*step);
    if(full){
      for(const d of [-1,1])box(ash,x,y+d*height/2,z,r,.065,r);
      box(metal,x,y-.53*height-.06,z,.026,.13,.026);
      box(post,x,y-.53*height-.175,z,.046,.15,.046);
      const g=glow(town,...p,r*10.8,'#ff8931',.45);
      if(g)g.material.toneMapped=false;
      if(g)spill.push(g);
    }
  }
  // River wall and staggered coping. The top is flat at y=0 even at the joins.
  frame(14,0);
  box(slate,0,-.93,-4.02,40,1.75,7.94,.35);
  box(foot,0,-1,-20,40,1.965,24,.38);
  // Flaked coping is broad enough for a shoulder-width hold at every join.
  function slab(x,z,w,d,tint,deep){
    const y=deep?-.215:-.096,f=z+d/2,t=z-d/2;
    const l=x-w/2,r=x+w/2;
    const c=.009+.004*Math.sin(x*28+z*82);
    const a=[l,-c,f],b=[r,-c,f],g=[r,-c,t],h=[l,-c,t],
          A=[l+c,0,f-c],B=[r-c,0,f-c],G=[r-c,0,t+c],H=[l+c,0,t+c];
    const u=x*.503+z,v=z*.732-x*.913;
    face(road,A,B,G,H,tint,w*.58,d*.58,u,v);
    face(road,a,b,B,A,tint*.77,w*.58,.014,u,v);
    face(road,b,g,G,B,tint*.74,d*.58,.014,u,v);
    face(road,g,h,H,G,tint*.67,w*.58,.014,u,v);
    face(road,h,a,A,H,tint*.86,d*.58,.014,u,v);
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
  function roof(x,y,z,w,depth,rise,lift,grade=0){
    const half=w*.5,run=depth*.5,shrink=grade===2?.19:.08;
    const at=(a,b)=>[x+half*a*(1-shrink*(1-b)),y+rise*(1-b)*(1-.56*b)+lift*(.12+.88*b*b)*Math.pow(Math.abs(a),5),z+run*b];
    const cols=[5,10,14][grade],rows=grade===0?2:4;
    for(const side of [1,-1]){
      function pos(a,b){const p=at(a,b);p[2]=z+side*(p[2]-z);return p}
      for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
        const l=-1+i*2/cols,r=l+2/cols,b=j/rows,f=(j+1)/rows;
        face(roofMat,pos(l,f),pos(r,f),pos(r,b),pos(l,b),1,w/cols/1.45,run/rows/1.37,i*w/cols/1.45,run*(1-f)/1.37);
      }
      for(let i=0;i<cols;i++){
        if(!grade&&zone==='远巷')continue;
        const a=pos(-1+i*2/cols,1),b=pos(-1+(i+1)*2/cols,1);
        a[1]-=.115;b[1]-=.115;
        rail(grade===2?slate:ash,a,b,.115,.13);
      }
      if(grade){
        for(let i of [-1,1])for(let j=0;j<rows;j++){
          const a=pos(i,j/rows),b=pos(i,(j+1)/rows);
          rail(slate,a,b,.15,.115);
        }
        const count=Math.floor(w/(grade===2?.23:.33));
        for(let j=1;j<count;j++){
          const u=-1+j*2/count,a=pos(u,.68),b=pos(u,1.02);
          a[1]-=.2;b[1]-=.17;
          rail(grade===2?foot:oak,a,b,.075,.085,.69);
        }
      }
    }
    const top=rise+y+lift*.08;
    box(slate,x,top+.062,z,w*(1-shrink)+.12,.19,.225);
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
      for(let j=0;j<6;j++)box(foot,x,.96+j*.53,.481,.063,.268,.038,.59);
      for(let y of [.27,.57,h-2.56,h-.21])box(foot,x,y,0,1.11,.195,1.09);
      for(let d of [-1,1])box(slate,x+d*.34,(h-.7)*.5,.44,.072,h-2.03,.08);
    }
    for(let i=0;i<3;i++){
      const y=5.91+1.64*i,w=[18.4,12.14,7.88][i];
      const inside=[4.37,2.47,0][i],outside=[8.04,5.36,3.22][i];
      if(i===0){
        box(foot,0,5.275,0,7.372,.859,.698,.68);
        box(ash,0,5.272,.361,6.996,.553,.075,.61);
        for(let a=-4;a<=4;a++)for(const d of [-1,1]){
          rail(foot,[a*.741+d*.332,5.099,.423],[a*.741,5.38,.423],.062,.076,.74);
          rail(foot,[a*.741+d*.21,5.127,.423],[a*.741,5.272,.423],.033,.043,.57);
        }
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
          box(ash,d*2.87,3.73,.23,.074,1.64,.125);
        }
      }else{
        box(foot,0,y-1.57,0,2*inside+.58,1.73,.85,.81);
        box(slate,0,y-1.47,.417,inside*1.74+.12,1.14,.086);
        for(const side of [-1,1]){
          box(foot,side*(inside+.078),y-1.375,0,.278,1.445,1.028,.72);
          box(foot,side*(inside+.138),y-1.089,0,.452,.121,1.115,.76);
        }
      }
      for(const side of [-1,1]){
        const len=outside-inside;
        box(foot,side*(inside+len*.5),y-.89,0,len+.36,.36,.87,.93);
        for(let j=0;j<Math.floor(len/.75);j++){
          const x=side*(inside+.39+j*.78);
          for(let n=0;n<3;n++)box(slate,x,y-.65+.167*n,0,.24+.166*n,.185,.65+.59*n);
        }
      }
      if(i>0)box(foot,0,y-.91,0,2*inside+.22,.37,.99);
      roof(0,y,0,w,3.05-i*.12,.68,.685,2);
    }
    for(const side of [-1,1]){
      box(ash,side*3.18,2.816,.488,.88,.091,.11);
      box(ash,side*2.925,2.583,.488,.03,.441,.03);
      lantern(side*2.925,2.02,.488,.237,1.31);
    }
  }
  gate();flush('北岸铺面');
  function shutter(x,y,z,w,h,state,near=false){
    const m=litWindows[state];
    box(ash,x,y,z,w+.103,h+.127,.085);
    panel(m,x,y,z+.046,w,h);
    if(near){
      for(const d of [-1,1]){
        box(oak,x+d*(w/2+.013),y,z+.07,.047,h+.04,.075,.84);
        box(oak,x,y+d*(h/2+.027),z+.082,w+.195,.076,.108);
        box(ash,x,y+d*h*.29,z+.068,w,.031,.055);
      }
      box(post,x,y,z+.063,.045,h,.06);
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
  }
  function sunshade(x,y,z,w,d,n){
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
      rail(ash,[X,y-1.61,z],[X,y-.723,z+d*.96],.064,.073);
    }
  }
  function shop(i){
    frame(i*7,0);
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
      box(lime,d*edge,1.77,-6.244,.136,3.54,3.016,.68);
      box(ash,d*edge,1.028,-6.25,.17,.194,3.065);
      box(ash,d*edge,.166,-6.25,.17,.312,3.065);
      box(post,px,1.87,-4.84,.23,3.74,.259);
      box(foot,px,.153,-4.84,.375,.307,.394);
      box(slate,px,.329,-4.84,.316,.089,.354);
      box(metal,px,.423,-4.84,.252,.039,.277);
      box(oak,px,3.132,-4.84,.381,.166,.342);
      box(ash,px,3.263,-4.84,.517,.1,.385);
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
    if(i===2)sunshade(.11,3.313,-4.528,5.179,1.591,.84);
    for(const d of [-1,1]){
      const x=d*(i===2?2.792:2.209),z=i===2?-3.772:-3.615;
      const y=[2.603,2.791,2.367,2.825,2.588][i]+d*.035;
      const r=i===4?.188:.226,long=i===0||i===4?1.49:.898;
      box(ash,x,3.469,-4.058,.092,.119,1.437);
      rail(oak,[x,3.457,-3.759],[x,3.858,-4.348],.076,.072);
      box(ash,x,(y+3.48)*.5,z,.025,3.48-y,.025);
      lantern(x,y,z,r,long);
    }
    if(i===1||i===3||i===4){
      const x=i===1?2.623:-2.632;
      box(ash,x,height-.182,-4.007,.097,.11,1.801);
      box(ash,x,height-1.165,-3.233,.032,2.03,.032);
      for(let j=0;j<3;j++)lantern(x,height-.526-.579*j,-3.233,.199,1.058,false);
    }
  }
  for(let i=0;i<5;i++)shop(i);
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
    frame(x,z,angle);
    const h=layers*2.943+range(.41,.98),d=range(4.74,6.82),tone=range(.53,.96);
    box(pick([lime,lime,oak,post,foot]),0,h*.5,-d*.5,w,h,d,tone);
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
        if(detail)shutter(xx,y,.035,1.192,1.491,state,false);
        else panel(litWindows[state],xx,y,.052,1.167,1.363);
      }
      if(detail&&level===1&&rnd()>.346)balcony(w-.256,y-1.478,.844);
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
          box(ash,px,3.158,.914,.122,.106,1.961);
          box(ash,px,2.871,1.926,.029,.591,.029);
          lantern(px,2.431,1.926,.221,range(.91,1.42),Math.abs(x-12)<34);
        }
      }
      if(rnd()>.47)sunshade(0,3.059,.128,w-.76,1.423,range(.42,1.02));
      else roof(0,2.94,0,w+.223,3.569,.453,.3);
    }
    roof(0,h,-d*.5,w+.62,d+2.68,range(.948,1.504),range(.293,.59),detail&&Math.abs(x)<35?1:0);
  }
  // Secondary embankment, descending washing steps, occasional mooring piles.
  function quay(a,b,z,side){
    frame((a+b)*.5,z,side);
    box(foot,0,-1.081,-6.073,b-a,2.125,12.15,.75);
    for(let j=0;j<4;j++)box(slate,0,-.088-j*.367,0,b-a,.141,.152,.72);
    for(let x=a+1;x<b-1;x+=1.428)box(foot,x-(a+b)*.5,-.071,-.29,1.409,.162,.766,.61+.16*Math.sin(x*17));
    for(let x=a+3.813;x<b-1;x+=range(7.1,13)){
      frame(x,z,side);
      for(let j=0;j<6;j++)box(foot,0,-.312-j*.209,.128+j*.352,2.893,.573,.41,range(.68,1.139));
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
      face(lampMat,p(a,h),p(a+1,h),p(a+1,h+1),p(a,h+1),1+(j%5)*.24,1/6,.5,a/6,h*.5);
    return height;
  }
  function catenary(a,b,dip,ties,lit=true){
    const at=t=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t-4*dip*t*(1-t),a[2]+(b[2]-a[2])*t];
    for(let j=0;j<ties;j++){
      const l=at(j/ties),r=at((j+1)/ties);
      rail(ash,l,r,.026,.029);
      if(!lit||!j)continue;
      const [x,y,z]=l,h=.208+.096*Math.sin(j*.879);
      const radius=.121+.031*Math.sin(j*1.799+a[0]);
      const size=shade(x,y-h-radius,z,radius,j);
      box(ash,x,y-h*.5,z,.021,h+.111,.021);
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
      if(last)catenary(last,top,.647+.19*Math.cos(i*1.434),Math.ceil(Math.abs(last[0]-x)*.84));
      last=top;
      if(i%2===0){
        box(ash,x,y-.956,.353,.026,1.93,.026);
        for(let j=0;j<3;j++)shade(x,y-.41-j*.676,.357,.211,2);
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
  // Shorter drops break the bay rhythm above the eaves of the five main shops.
  for(let i=0;i<5;i++){
    const x=i*7;
    frame(x,0);
    const side=i%2?1:-1,z=i===2?-3.75:-3.241;
    box(ash,side*2.93,3.366,-4.36,.117,.116,2.471);
    box(ash,side*2.93,2.823,z,.021,1.085,.025);
    for(let j=0;j<3;j++)shade(side*2.93,3.14-.45*j,z,.162,j+1);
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
      box(ash,u-.228*d,h-.927,.867,.023,.548,.023);
      shade(u-.228*d,h-1.153,.865,.184,idx);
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
        box(ash,x,1.437,z+.231,.021,.325,.021);
        shade(x,1.106,z+.231,.146,4);
      }
    }
  }
  flush('远巷');
  row(-69,74,28.83,Math.PI,false);
  row(-69,74,-12.47,0,false);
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
      rail(foot,D,C,2.88,.173);
      const p=[l,hi(a)+.866,1.42],q=[r,hi(b)+.866,1.42];
      rail(slate,p,q,.116,.131);
      box(foot,l,hi(a)+.499,1.421,.129,.917,.134,.71);
      if(i%2===0)shade(l,hi(a)-.524,1.621,.159,1);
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
        const u=Math.sin(a+1.386*d)*h*.219,v=Math.cos(a+1.386*d)*h*.219;
        const y=dy-h*.136,t=dy+h*.176;
        face(leaf,[dx-u,y,dz-v],[dx+u,y,dz+v],[dx+u+.52,t,dz+v+.311],[dx-u+.52,t,dz-v+.311],range(.68,1.311));
      }
    }
  }
  for(let i=-49;i<62;i+=range(9,17)){
    tree(i,range(24,29),range(11.34,17));tree(i+6,-11.3,range(9.22,16));
  }
  for(const x of [-16,4,12,33])tree(x,18.24,range(6.81,9.95));
  for(const x of [-5.56,34.15])tree(x,-6.735,7.31);
  flush();
  let last;
  return s=>{
    const stamp=Number(s.day)+2*Number(s.closed);
    if(last===stamp)return;
    last=stamp;
    const warmth=s.day?.017:s.closed?.25:1;
    litWindows.forEach((m,i)=>m.emissiveIntensity=[.014,.16,.89,1.84][i]*warmth);
    lampMat.color.set(s.day?0xb6a08d:s.closed?0xbe8050:0xffbb6e).multiplyScalar(s.day?1:s.closed?1.58:3.45);
    ink.emissiveIntensity=s.day?.019:s.closed?.166:.38;
    spill.forEach(g=>{g.visible=!s.day;g.material.opacity=s.closed?.186:.633});
  };
}
