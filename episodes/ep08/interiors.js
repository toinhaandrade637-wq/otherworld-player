// A line in the script can involve several physical stations. Keep the
// intermediate state on this take, so a camera tour or rehearsal can safely
// rebuild it. Only the final local interaction releases the next story beat.
function lifeBeat08(id,phase,labels){
  const state=story.lifeStep;
  const step=state?.id===id&&state.phase===phase?state.step:0;
  if(preview!==null||story.act!=='life'||story.who!==id||story.phase!==phase)return 0;
  const beat=layout.life={id,phase,step,label:labels[step],advance(){
    if(layout.life!==beat||story.act!=='life'||story.who!==id||story.phase!==phase)return false;
    if(step+1>=labels.length){delete story.lifeStep;return false}
    story.lifeStep={id,phase,step:step+1};
    buildWorld(true);return true
  }};
  return step
}
// Walk cameras use the owner's eyes. A fixed lens can see the same person
// at the actual controller position, holding the item until it is set down.
function lifeCarrier08(id,pose){
  const owner=actor(id,0,0,0,pose);
  layout.currentStudent=owner;
  motion(()=>{
    owner.position.set(feet.x,0,feet.z);
    owner.rotation.y=heading+Math.PI;
  },owner);
  return owner
}

// Three private interiors, authored in metres. props and goals share coordinates.
function interior(i,phase,resolvedDay=false,transition='') {
  const nightCut=transition==='nightCut'&&phase===3;
  const home=i===0, bed=i===3, night=phase>=2, studio=i===4;
  const X=home?3.25:bed?2.65:2.85,Z=home?3.65:bed?3.15:3.55,H=3.06;
  const PI=Math.PI,T=2*PI,p=PI/2,s=Math.sin,c=Math.cos;
  let seed=1678+i;
  const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  const accent=['#7c4733','#bd8962','#934732','#294348','#b09068','#4a5645','#97835b','#866764','#d3c5a9','#744936'];
  const tint=()=>accent[Math.floor(rand()*accent.length)];
  const frame=home?'walnut':bed?'#f1e6d0':'oak',trim=home?'#977350':bed?'#f2e5d3':'#c5a887';
  const rotate=(x,y,z,a=0,G)=>{const g=group(x,y,z,G);g.rotation.y=a;return g};
  const canvas=(w,h,draw,lit=false)=>{
    const sheet=document.createElement('canvas'); sheet.width=w;sheet.height=h;
    draw(sheet.getContext('2d'),w,h);
    const tex=new THREE.CanvasTexture(sheet);tex.colorSpace=THREE.SRGBColorSpace;
    tex.anisotropy=4;
    return lit?new THREE.MeshBasicMaterial({map:tex,side:THREE.DoubleSide}):
      new THREE.MeshStandardMaterial({map:tex,side:THREE.DoubleSide,roughness:.88});
  };
  function plane(x,y,z,w,h,m,G=world) {
    const f=new THREE.Mesh(new THREE.PlaneGeometry(w,h),m);
    f.position.set(x,y,z);G.add(f);f.receiveShadow=true;return f;
  }
  const flat=(x,y,z,w,d,m,G)=>{const a=plane(x,y,z,w,d,m,G);a.rotation.x=-p;return a};
  function finish(base,amp,streak=false){
    return canvas(256,256,q=>{
      q.fillStyle=base;q.fillRect(0,0,256,256);
      for(let a=0;a<5500;a++){
        q.fillStyle=rand()>.5?'white':'#3c281f';q.globalAlpha=rand()*amp;
        q.fillRect(rand()*256,rand()*256,streak?rand()*94:rand()*6,rand()*1.7);
      }
    });
  }
  const wall=finish(home?'#e1ccb1':bed?'#f4eade':'#ded3c3',.044);
  const boards=(home?['#a07554','#a57856','#a27553','#9b7253']:bed?['#c99d74','#c69870','#c89e7a','#d1a47c']:['#986240','#995f3d','#935c3e','#a46a43']).map(k=>finish(k,.085,true));
  // Stained oak preserves the four plank colours. The scan is used only for
  // linear channels so the floor does not pick up a second layer of colour.
  for(const m of boards){
    m.roughness=.71;m.userData.finish='wood';
    m.map.wrapS=m.map.wrapT=THREE.RepeatWrapping;
    if(textures.wood?.normalMap){
      m.normalMap=textures.wood.normalMap;
      m.roughnessMap=textures.wood.roughnessMap||null;
      m.normalScale.set(.12,.23);
    }
  }
  const textiles=['#c1a48d','#be7249','#647373','#e4ceac','#e9dfca'];
  function art(kind){
    return canvas(256,344,(q,w,h)=>{
      q.fillStyle=['#ebdcc6','#f1e7d6','#eedbbc','#dbc5ab','#eee7da','#f7eddb'][kind];q.fillRect(0,0,w,h);
      function stroke(x,y,u,v,line=1,col='#3f3830'){
        q.beginPath();q.moveTo(x,y);q.lineTo(u,v);q.strokeStyle=col;q.lineWidth=line;q.stroke();
      }
      function ellipse(x,y,rx,ry,r,col){
        q.beginPath();q.ellipse(x,y,rx,ry,r,0,T);q.fillStyle=col;q.fill();
      }
      if(kind===0){
        ellipse(83,82,36,36,0,'#bf6e47');
        for(let t=0;t<5;t++) {
          q.fillStyle=['#dec293','#b4ad8e','#78928c','#55757a','#183d46'][t];
          q.beginPath();q.moveTo(0,h);for(let u=0;u<=w;u+=2)q.lineTo(u,140+t*43+31*s(u*.018+t*2)+s(u*.063+t)*6+rand()*7);
          q.lineTo(w,h);q.closePath();q.fill();
        }
      }else if(kind===1||kind===2){
        ellipse(122,143,93,114,0,kind===1?'#c4ccab':'#cb8d73');
        for(let k=0;k<13;k++){
          let a=rand()*180+38,b=40+rand()*211;
          stroke(142,341,a,b,3,'#415c4e');
          for(let m=0;m<4;m++)ellipse(142+(a-142)*m*.23,331+(b-331)*m*.23,8,36,m%2===0?-1:1,['#466b5e','#385948','#7c894f','#a39661'][m]);
          for(let m=0;m<6;m++)ellipse(a+10*c(m),b+10*s(m),9,10,m,kind===1?'#b4522c':'#f2dcc0');
          ellipse(a,b,6,6,0,'#a4823c');
        }
      }else if(kind===3){
        ellipse(133,131,74,93,0,'#302629');
        ellipse(146,108,42,51,0,'#c08361');
        ellipse(111,79,57,21,-.7,'#33292b');
        ellipse(145,310,119,141,-.1,'#41696b');
        ellipse(147,168,19,32,-.08,'#d49669');
        stroke(137,105,146,106,3);stroke(169,102,177,101,3);stroke(148,134,163,131,4,'#834132');
      }else{
        for(let t=0;t<17;t++)stroke(10,24+t*18,241,24+t*18,.5,'#b0aca3');
        if(kind===4){
          const half=[[128,57],[103,29],[65,50],[12,171],[46,179],[80,104],[87,142],[68,252],[129,247]];
          for(const sign of [1,-1]){
            const x=v=>128+(v-128)*sign;
            q.beginPath();half.forEach(([a,b])=>q.lineTo(x(a),b));q.fillStyle='#3c3935';q.fill();q.stroke();
            stroke(x(103),29,128,119,7,'#a12e27');stroke(x(85),175,x(108),160,5,'#a12e27');stroke(x(103),29,x(92),59,2,'#ba6d54');
          }
          stroke(128,119,128,245,1,'#c38b5c');
        }else{
          for(let k=0;k<3;k++){
            const x=[100,176,113][k],y=[91,176,237][k],R=[62,40,26][k];
            for(let t=0;t<5;t++){
              q.beginPath();q.arc(x,y,R-t*5,0,T);q.lineWidth=t===3?1:2;q.strokeStyle='#496674';q.stroke();
            }
            for(let a=0;a<T;a+=PI/12)stroke(x+c(a)*R,y+s(a)*R,x+c(a)*(R+9),y+s(a)*(R+9),5,'#496674');
            stroke(x-R-15,y,x+R+15,y);stroke(x,y-R-15,x,y+R+15);
          }
        }
        for(let j=0;j<5;j++){
          const end=171+72*rand();
          if(kind===5)stroke(23,285+j*8,end,285+j*8,2,'#846c51');
        }
      }
      for(let n=0;n<2500;n++){q.fillStyle=n%2?'#fff7de28':'#6d513724';q.fillRect(rand()*w,rand()*h,rand()*4,2)}
    });
  }
  const papers=Array.from({length:6},(_,n)=>art(n));
  function picture(x,y,z,w,h,a,k,G,framed=true){
    const g=rotate(x,y,z,a,G);if(framed) {
      box(0,0,.014,w,h,.028,frame,.006,g);box(0,0,.029,w-.037,h-.037,.004,'paper',0,g);
      plane(0,0,.032,w-.09,h-.092,papers[k],g);
    }else{
      g.rotation.z=rand()*.17-.08;plane(0,0,.003,w,h,papers[k],g);
      box(0,h*.5,.007,.068,.022,.003,'#c6ac7d',0,g).rotation.z=.17;
    }
  }
  const views=home?[
    ['十二年前的光',-.03,1.47,3.31,-1.25,1.26,-.6],['三只碗',-.63,1.363,1.882,-.87,.898,.8],['窗边反打',-1.13,1.58,-2.96,-.36,1,1.16],['厨房水池',1.58,1.47,1.08,2.91,.91,.01],
    ['饭桌一角',-.92,1.142,1.441,-.85,.813,1.093],['水池滤网',2.666,1.274,.238,2.913,.701,.079]
  ]:bed?[
    ['回到自己的房间',1.16,1.51,2.54,-.38,1.15,-1.05],['床头的画',-.03,1.48,-.07,-1.44,1.27,-2.48],['门外',.14,1.53,.5,.35,1.26,3.25],['写给两家人',1.21,1.35,-1.92,.89,.81,-2.78],
    phase===6?['第二只箱子的位置',-.426,1.19,.623,-1.641,.011,.462]:['手机屏幕',.882,.946,-2.538,.894,.765,-2.619],['床脚与箱子',-.29,1.798,.785,-1.587,.051,.646]
  ]:[
    ['裁衣台',.65,1.5,3.25,-.17,1.28,-.9],['针脚和内衬',-.44,1.53,1.78,-.12,.86,.69],['图纸墙',-.9,1.6,-1.45,-2.8,1.45,-2.53],['门口的镜子',1.53,1.52,-1.92,-2.37,1.47,.53],
    ['衣领和内衬',-.054,1.19,.907,-.064,.918,.797],['设计图',.463,1.152,1.179,.463,.867,1.052]
  ];
  room({bounds:[-X,X,-Z,Z],start:[views[0][1],1.6,...views[0].slice(3)],shots:views,
    sky:night?'night':'day',sun:bed?[-8,4.9,-5.6]:home?[-1.79,2.68,-10]:[-2.7,3.8,-10],span:10.5,
    intensity:night?.34:bed?6.7:7.5,ambient:night?.43:bed?.61:home?.41:.38});
  const step=phase===5?lifeBeat08(i,phase,home?['把碗放进水池，打开水龙头','洗净碗，关水取出']:
    bed?['给两个家庭发消息，关掉手机','合上第二只箱子，带走空箱']:['卷起署名图纸','带上剪开内衬的外套']):
    bed&&phase===4?lifeBeat08(i,phase,['打开第四只箱子','打开第三只箱子','打开第二只箱子','打开第一只箱子，取出衣服']):0;
  scene.environmentIntensity=night?.155:bed?.19:.123;
  if(!night){
    sun.color.set(home?'#ffda98':studio?'#ffdda9':'#ffe7c1');
    scene.backgroundIntensity=bed?1.64:1.37;
  }
  // Splayed daylight enters the real openings. Darker skirtings and coves
  // represent near-field ambient occlusion which is absent in direct shadow maps.
  const corner=canvas(16,128,q=>{
    const f=q.createLinearGradient(0,0,0,128);
    [[0,.54],[.08,.325],[.25,.178],[.51,.079],[1,0]].forEach(([k,t])=>f.addColorStop(k,'rgba(36,23,20,'+t+')'));
    q.fillStyle=f;q.fillRect(0,0,16,128);
  },true);corner.transparent=true;corner.depthWrite=false;corner.toneMapped=false;
  const turf=canvas(512,512,(q,w,h)=>{
    q.fillStyle=home?'#ad7459':'#d7b38a';q.fillRect(0,0,w,h);
    for(let j=0;j<10;j++){
      q.lineWidth=1+j%3;q.strokeStyle=['#77513e','#dfbd8a','#7a6652'][j%3];
      q.strokeRect(4*j,4*j,w-8*j,h-8*j);
    }
    for(let y=0;y<7;y++)for(let x=0;x<5;x++){
      q.beginPath();const cx=91+x*82,cy=74+y*61;
      q.moveTo(cx-41,cy);q.lineTo(cx,cy-29);q.lineTo(cx+41,cy);q.lineTo(cx,cy+29);q.closePath();
      q.fillStyle=(x+y)%2?'#b49670':'#bf906c';q.fill();
      q.beginPath();q.ellipse(cx,cy,7,7,0,0,T);q.fillStyle='#805450';q.fill();
    }
    for(let j=0;j<512;j+=2){q.fillStyle='#fff8dc23';q.fillRect(0,j,512,1)}
  });
  function matRug(x,z,w,h){
    flat(x,.001,z,w,h,turf);
    for(let k=0;k<43;k++)for(const u of [-1,1]){
      box(x+(k/42-.5)*w,.001,z+u*(h*.5+.018),.015,.003,.041,'linen');
    }
  }
  // Planked oak with a dark continuous subfloor. No ghost shadows after props move.
  box(0,-.078,0,X*2,.12,Z*2,'#52382a');
  const slab=boards.map(()=>({coords:[],uv:[],index:[]}));
  for(let row=0;row<36;row++){
    const d=Z/18;let a=-X,b=a+.47+rand()*1.48;
    while(a<X){
      // Four draws for the whole floor. The expansion gaps expose the dark subfloor.
      const g=slab[Math.floor(rand()*boards.length)],v=g.coords.length/3;
      const l=a+.001,r=b-.001,n=row*d-Z+.001,f=n+d-.002;
      g.coords.push(l,0,n,l,0,f,r,0,f,r,0,n);
      const start=row*.137+(a+X)*.41,end=start+(r-l)*.73;
      const u0=(row*.241)%1,u1=u0+(f-n)*.76;
      g.uv.push(start,u0,start,u1,end,u1,end,u0);
      g.index.push(v,v+1,v+2,v+2,v+3,v);
      a=b;b=Math.min(X,a+1.64+rand()*.76);if(X-b<.28)b=X;
    }
  }
  slab.forEach(({coords,uv,index},j)=>{
    const g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute(coords,3));
    g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(index);g.computeVertexNormals();
    const surface=new THREE.Mesh(g,boards[j]);surface.receiveShadow=true;world.add(surface);
  });
  box(0,H+.08,0,2*X+.25,.16,2*Z+.25,'#f4e5cc');
  function edge(x,z,a,W){
    const g=rotate(x,0,z,a);
    plane(0,H-.221,.004,W,.442,corner,g);
    plane(0,.454,.004,W,.908,corner,g).rotation.z=PI;
    plane(0,.003,.263,W,.526,corner,g).rotation.x=-p;
    plane(0,H-.003,.287,W,.574,corner,g).rotation.x=-p;
    for(const j of [-1,1])plane(j*(W*.5-.169),H/2,.005,H,.338,corner,g).rotation.z=-p*j;
    box(0,.047,.013,W,.094,.026,trim,.003,g);box(0,.105,.01,W,.018,.021,trim,.004,g);
    box(0,H-.035,.021,W,.07,.042,trim,.006,g);box(0,H-.018,.044,W,.036,.034,trim,.005,g);
    return g;
  }
  // Layer of alpha-tested foliage beyond the windows. The mullions cast the sun shadows.
  const foliage=canvas(768,512,(q,w,h)=>{
    for(let n=0;n<56;n++){
      let center=rand()*w,top=rand()*h;
      if(Math.abs(center-w/2)<125&&top>80)continue;
      for(let j=0;j<140;j++){
        q.fillStyle=(night?['#243338','#102332','#293438','#0e1f2d']:['#7e8945','#e5b94b','#a4a958','#d7cd79','#b6ab53'])[j%5];
        q.beginPath();q.ellipse(center+(rand()-.5)*190,top+(rand()-.5)*157,rand()*8,rand()*4+3,rand()*T,0,T);q.fill();
      }
    }
  },true);foliage.alphaTest=.53;
  const voil=new THREE.MeshStandardMaterial({color:home?'#e2bb7c':'#f8e7cb',side:THREE.DoubleSide,transparent:true,opacity:.67,depthWrite:false,roughness:.91});
  const glow=new THREE.MeshBasicMaterial({color:night?'#ffd8a6':'#fff4cb'});
  function windowUnit(cx,w,g,low=.88){
    const a=rotate(cx,0,0,0,g),h=2.61-low,mid=low+h/2;
    box(0,low/2,-.08,w,low,.16,wall,0,a);box(0,2.835,-.08,w,.45,.16,wall,0,a);
    box(0,low,.032,w+.18,.055,.26,frame,.006,a);
    for(let j of [-1,0,1])box((w-.055)*j*.5,mid,-.025,.058,h,.111,frame,.004,a);
    for(let yy of [low,2.17,2.61])box(0,yy,-.027,w,.056,.097,frame,.003,a);
    for(let k of [-.25,.25])box(w*k,mid,-.06,.019,h,.037,frame,.001,a);
    box(0,mid,-.119,w,h,.007,'glass',0,a);
    const branches=plane(0,mid,-2.41,w*2.44,4.1,foliage,a);
    branches.castShadow=!night;
    // Soft reflected light on both plaster reveals, with a strip of shade under the sill.
    for(const side of [-1,1]){
      box(side*(w/2-.009),mid,-.052,.025,h,.144,trim,.004,a);
      box(side*(w/2-.052),1.495,.043,.019,.132,.031,'brass',.004,a);
    }
    plane(0,low-.097,.004,w+.12,.143,corner,a);
    for(let k=-1;k<=1;k++)box(k*(w*.5-.11),low-.076,.042,.044,.096,.124,trim,.004,a);
    rod([-w/2-.26,2.78,.172],[w/2+.26,2.78,.172],.015,'brass',a);
    for(let side of [-1,1]){
      oval(side*(w/2+.26),2.78,.172,.039,.032,.032,'brass',a);
      rod([side*w/2,2.78,.16],[side*w/2,2.78,.013],.018,'brass',a);
      const cw=Math.min(.48,w*.21),cx=side*(w/2-.04);
      for(let n=0;n<7;n++)box(cx+cw*(n/6-.5),2.748,.171,.021,.073,.029,trim,.003,a);
      const h0=2.727-(bed?.12:low-.16),geo=new THREE.PlaneGeometry(cw,h0,48,13),pos=geo.attributes.position;
      for(let t=0;t<pos.count;t++){
        const u=pos.getX(t)/cw+.5,v=.5-pos.getY(t)/h0,fold=6*T*u+.2*s(v*6+u);
        pos.setXYZ(t,(u-.5)*cw*(1+.34*v*v),pos.getY(t)+.015*c(fold)*v,.046*s(fold)+.024*s(v*4));
      }
      geo.computeVertexNormals();const drape=new THREE.Mesh(geo,voil);a.add(drape);drape.position.set(cx,2.727-h0/2,.166);
    }
  }
  function boundary(x,z,a,W,openings=[]){
    const g=edge(x,z,a,W);let l=-W/2;
    for(const [k,w,low] of openings){
      let r=k-w/2;box((l+r)/2,H/2,-.08,r-l,H,.16,wall,0,g);windowUnit(k,w,g,low);l=k+w/2;
    }
    box((l+W/2)/2,H/2,-.08,W/2-l,H,.16,wall,0,g);return g;
  }
  boundary(0,-Z,0,X*2,home?[[-1.28,1.94],[2.16,1.4]]:bed?[[.9,2.04]]:[[.44,2.11]]);
  boundary(-X,0,p,Z*2,bed?[[-.61,1.78,.66]]:[]);
  boundary(X,0,-p,Z*2);
  const doorX=bed?.35:home?-.7:0,door=rotate(doorX,0,Z,PI),width=bed?1.36:1.064;
  for(let j of [-1,1]){
    const span=X+j*doorX-width/2;
    box(j*(span+width)/2,H/2,-.08,span,H,.16,wall,0,door);
    box(j*(span+width)/2,.05,.013,span,.1,.026,trim,.003,door);
    box(j*width/2,1.084,-.041,.081,2.168,.172,frame,.005,door);
  }
  box(0,(H+2.18)/2,-.08,width,H-2.18,.16,wall,0,door);box(0,2.143,-.04,width+.16,.086,.17,frame,.006,door);
  box(0,H-.033,.019,2*X,.066,.038,trim,.005,door);
  box(0,H-.018,.043,2*X,.036,.022,trim,.005,door);
  plane(0,H-.222,.004,2*X,.444,corner,door);
  const opened=bed&&(resolvedDay||phase===2||phase===3||phase===6);
  {
    // Swing outward, away from the playable room. The name stays on the leaf.
    const leaf=rotate(-width/2+.043,0,-.04,opened?1.67:0,door);
    const width0=width-.085,slab=group(width0/2,0,.04,leaf);
    box(0,1.051,-.04,width0,2.088,.058,frame,.009,slab);
    for(let j of [.53,1.552]){
      box(0,j,-.008,width0-.13,.88,.018,trim,.009,slab);
      box(0,j,.005,width0-.18,.83,.017,frame,.007,slab);
    }
    box(width0/2-.077,1,.018,.058,.201,.032,'brass',.012,slab);
    rod([width0/2-.077,1,.03],[width0/2-.077,1,.106],.016,'brass',slab);
    rod([width0/2-.077,1,.106],[width0/2-.211,1,.106],.017,'brass',slab);
    for(const y of [.22,1.04,2.01])cyl(0,y,0,.009,.105,'brass',.009,leaf);
    if(bed){
      box(0,1.62,.025,.42,.132,.023,'oak',.009,slab);
      panel(0,1.62,.037,.394,.101,'周之之','#77422b','#fcebcf',slab);
    }
  }

  function plant(x,y,z,h,G){
    const g=group(x,y,z,G);shade(0,0,h*.6,h*.55,.002,g);cyl(0,h*.13,0,h*.118,h*.26,'#bb724e',h*.162,g);
    cyl(0,h*.244,0,h*.176,h*.065,'#cd8960',h*.176,g);cyl(0,h*.281,0,h*.147,.009,'#4f4133',h*.147,g);
    for(let j=0;j<13;j++){
      const u=j*2.4,r=h*(rand()*.22+.075),b=h*(.45+.49*rand());
      rod([0,h*.28,0],[r*s(u),b,r*c(u)],.003,'#647343',g);
      const leaf=rotate(r*s(u),b,r*c(u),u,g);
      oval(0,0,0,h*.072,h*.15,h*.019,['#617340','#384c36','#8d974d','#647043'][j%4],leaf).rotation.x=.55+rand();
    }
  }
  function table(x,z,w,d,h,a=0,m='oak'){
    const g=rotate(x,0,z,a);box(0,h-.027,0,w,.054,d,m,.008,g);
    for(let u of [-1,1]){
      box(0,h-.103,u*(d/2-.086),w-.147,.106,.029,m,.004,g);
      box(u*(w/2-.086),h-.103,0,.029,.106,d-.147,m,.004,g);
      for(let b of [-1,1]){
        box(u*(w/2-.09),h*.5-.027,b*(d/2-.09),.068,h-.054,.068,m,.006,g);
        shade(u*(w/2-.09),b*(d/2-.09),.24,.24,.007,g);
      }
    }
    shade(0,0,w*1.6,d*1.66,.005,g);block(x,z,a?d:w,a?w:d);return g;
  }
  function chair(x,z,yaw=0){
    const g=rotate(x,0,z,yaw);
    box(0,.437,0,.47,.046,.46,'walnut',.015,g);
    for(const u of [-1,1]){
      shade(.19*u,.19,.27,.27,.008,g);shade(.19*u,-.19,.27,.27,.008,g);
      box(.19*u,.217,.19,.042,.43,.042,'walnut',.004,g);
      box(.19*u,.46,-.19,.043,.92,.043,'walnut',.004,g);
      box(.19*u,.182,0,.027,.023,.39,'walnut',.004,g);
      box(0,.21,u*.19,.38,.03,.024,'walnut',.004,g);
    }
    for(let j=-2;j<3;j++)box(.063*j,.656,-.19,.028,.411,.024,'walnut',.004,g);
    box(0,.882,-.191,.458,.106,.039,'walnut',.013,g);
    shade(x,z,.92,.9);block(x,z,.47,.46);
  }
  function books(g,x,y,z,w,h=.27){
    let end=x+w;
    while(x<end-.049){
      const size=.019+rand()*.033,b=h*(.61+rand()*.37);
      box(x+size/2,y+b/2,z,size,b,.186,tint(),0,g);
      box(x+size/2,y+b*.76,z+.094,size*.73,.007,.003,'paper',0,g);
      x+=size+.001;
    }
  }
  function mug(x,y,z,G,colour='porcelain'){
    shade(x,z,.16,.157,y+.0015,G);
    const mug=group(x,y,z,G);
    const profile=[[.026,0],[.033,0],[.035,.003],[.037,.009],[.039,.014],
      [.046,.082],[.046,.093],[.045,.095],[.043,.095],[.042,.093],
      [.042,.084],[.035,.014],[.029,.009],[0,.009]];
    const clay=matOf(colour).clone();clay.roughness=.34;
    const cup=new THREE.Mesh(new THREE.LatheGeometry(profile.map(v=>new THREE.Vector2(...v)),36),clay);
    cup.castShadow=cup.receiveShadow=true;mug.add(cup);
    const loop=new THREE.Mesh(new THREE.TorusGeometry(.026,.0054,8,31,PI*1.22),clay);
    loop.rotation.z=-PI*.61;loop.position.set(.05,.051,0);mug.add(loop);
    cyl(0,.08,0,.0413,.003,paint('#311a10',.18),.0414,mug);
    for(let j=0;j<24;j++){
      const r=.035+.0045*s(11*j),a=2.399*j;
      oval(c(a)*r,.0815,s(a)*r,.0014+j%4*.0004,.00024,.0017,paint('#b7814f',.48),mug);
    }
  }
  function standingLamp(x,y,z,G){
    shade(x,z,.372,.369,y+.003,G);
    cyl(x,y+.014,z,.107,.028,'brass',.091,G);
    cyl(x,y+.185,z,.012,.31,'brass',.012,G);
    cyl(x,y+.33,z,.165,.215,night?glow:'linen',.102,G);
    cyl(x,y+.222,z,.167,.011,'brass',.167,G);
    cyl(x,y+.438,z,.105,.008,'brass',.105,G);
  }
  function cloth(x,y,z,w,d,h,k,G=world){
    const geo=new THREE.PlaneGeometry(w,d,42,45),pos=geo.attributes.position;
    for(let n=0;n<pos.count;n++){
      let a=pos.getX(n),b=pos.getY(n),u=a/w,v=b/d;
      const fold=.025*s(25*u+3*s(12*v))+.016*s(42*v+3*c(6*u));
      const dy=-h*(Math.pow(Math.abs(u*2),13)+Math.pow(Math.abs(v*2),12))+.013*s(12*u+6*v)+fold;
      pos.setXYZ(n,a+fold*.29,b+fold*.29,dy);
    }
    geo.computeVertexNormals();const material=matOf(k).clone();material.side=THREE.DoubleSide;
    const mesh=new THREE.Mesh(geo,material);mesh.rotation.x=-p;mesh.position.set(x,y,z);
    mesh.castShadow=mesh.receiveShadow=true;G.add(mesh);
  }
  function cabinet(x,z,w,h,d,a=0,m='oak',count=3){
    const g=rotate(x,0,z,a);
    block(x,z,a?d:w,a?w:d);
    box(0,.055,0,w-.09,.11,d-.08,m,.003,g);
    box(0,h/2+.035,0,w,h-.07,d-.045,'walnut',.008,g);
    for(let j=0;j<count;j++){
      const k=(j+.5)*w/count-w/2;
      box(k,h/2+.043,d/2,w/count-.007,h-.101,.052,m,.004,g);
      box(k,h/2+.043,d/2+.028,w/count-.08,h-.18,.013,m,.006,g);
      const v=k+(j%2?-.3:.3)*w/count;
      box(v,h-.179,d/2+.058,.019,.146,.018,'brass',.004,g);
      for(let q of [-1,1])rod([v,h-.179+q*.062,d/2+.025],[v,h-.179+q*.062,d/2+.059],.007,'brass',g);
    }
    shade(0,0,w*1.43,d*1.75,.005,g);
    return g;
  }
  // A translucent thread of vapour. The fish goes cold in the last visit,
  // while both soup bowls are still hot when the corridor repeats.
  function warmDish(g,dx=0,dz=0){
    const vapour=group(dx,.073,dz,g);
    const haze=canvas(64,128,q=>{
      for(let j=0;j<38;j++){
        const x=31+8*s(j*.22),y=128-j*3.43;
        const plume=q.createRadialGradient(x,y,0,x,y,9+j*.29);
        plume.addColorStop(0,'rgba(255,246,231,'+(.055*s(j*PI/38))+')');
        plume.addColorStop(1,'rgba(255,244,232,0)');
        q.fillStyle=plume;q.fillRect(0,0,64,128);
      }
    },true);
    haze.depthWrite=false;haze.transparent=true;haze.toneMapped=false;
    for(let n=0;n<2;n++){
      const plume=plane(.018*(n-.5),.088,0,.086,.18,haze,vapour);
      plume.rotation.y=n*1.43;
    }
    motion(t=>{
      vapour.scale.y=.961+.106*c(t*1.57);vapour.rotation.z=.111*s(t*1.74+dx);
      vapour.rotation.y=.565*s(t*.641+dz);haze.opacity=.51+.12*s(t*.96);
    },vapour);
  }
  function clock(x,y,z,yaw){
    const g=rotate(x,y,z,yaw);
    cyl(0,0,.031,.186,.056,'walnut',.186,g).rotation.x=p;
    cyl(0,0,.061,.165,.014,'paper',.165,g).rotation.x=p;
    for(let j=0;j<12;j++)box(.135*s(j*T/12),.135*c(j*T/12),.071,.009,.024,.004,'walnut',0,g).rotation.z=-j*T/12;
    rod([0,0,.075],[.065,.037,.075],.006,'black',g);
    rod([0,0,.081],[-.012,.125,.081],.004,'black',g);
  }
  function ceilingLamp(x,z,y){
    const g=group(x,y,z);
    cyl(0,(H-y)/2,0,.006,H-y,'black',.006,g);cyl(0,H-y-.023,0,.074,.047,'brass',.074,g);
    cyl(0,-.035,0,.055,.087,'brass',.031,g);
    cyl(0,-.164,0,.265,.203,night?glow:'#d6af71',.082,g);
    for(let j=0;j<27;j++){
      const a=j*T/27;rod([s(a)*.269,-.269,c(a)*.269],[s(a)*.079,-.058,c(a)*.079],.0045,'#966848',g);
    }
    cyl(0,-.269,0,.272,.016,'walnut',.272,g);cyl(0,-.278,0,.255,.005,glow,.255,g);
    oval(0,-.28,0,.067,.059,.067,glow,g);
    light(x,y-.377,z,night?'#ffb775':'#ffdb9e',night?6.4:1.7,5.8);
  }
  if(home){
    // A side opening with 2.24 m of headroom and two metres of clear passage.
    const divide=1.05;
    box(divide,H-.036,0,.207,.072,2*Z,trim,.004);
    box(divide,H-.015,0,.249,.03,2*Z,trim,.004);
    plane(.977,H-.236,0,2*Z,.472,corner).rotation.y=-p;
    for(const j of [-1,1]){
      const z=j*(Z+1)/2;
      box(divide,H/2,z,.138,H,Z-1,wall);block(divide,z,.14,Z-1);
      box(divide,.055,z,.183,.11,Z-1,trim,.005);
      box(divide,1.131,j*1.01,.183,2.262,.083,'oak',.005);
    }
    box(divide,2.66,0,.137,.8,2,wall);box(divide,2.247,0,.18,.068,2.1,'oak',.005);
    ceilingLamp(-.85,.82,2.49);
    light(-1.31,2.16,-2.84,night?'#f5b873':'#ffe0a9',night?2.25:3.6,5.2);
    light(2,2.28,-.58,night?'#ffce8d':'#fff4da',night?4.6:2.1,5.3);
    // Family place settings, two side dishes, shared fish and three rice bowls.
    const tx=-.85,tz=.82,top=.76;table(tx,tz,1.48,.98,top,0,'walnut');
    chair(tx,.075);actor(7,tx,.075,0,'dining');chair(-1.82,.82,p);
    box(tx,.763,tz,1.44,.005,.33,'#b38758',.002);
    for(let j of [-1,1])box(tx,.766,tz+j*.137,1.44,.002,.008,'linen');
    function rice(x,z,hasFish,angle){
      const g=rotate(x,top,z,angle);shade(0,0,.255,.231,.004,g);
      prop(0,0,0,0,g);
      oval(0,.061,0,.063,.018,.062,'#edddbd',g);
      // Short translucent grains follow the dome, never floating as a ring.
      for(let n=0;n<94;n++){
        const t=n*2.39996+.19*s(n*4.461),r=.059*Math.sqrt(n/94)*(.96+.06*c(n*13.41)),y=.061+.017*Math.sqrt(1-(r/.063)**2);
        oval(c(t)*r,y+.0016*s(t),s(t)*r,.0024,.0022,.0047,n%4?'#fff6dc':'#ecd4ac',g).rotation.y=t*3.12+3.5*s(n*4.17);
      }
      if(hasFish){
        oval(-.01,.086,0,.032,.012,.024,'#dfb77b',g);rod([-.031,.097,.004],[.013,.098,-.009],.0025,'#5b6833',g);
      }
      box(.136,.01,-.04,.047,.018,.029,'porcelain',.004,g);
      if(angle!==PI)for(let j of [-1,1]){
        const r=rotate(.143+j*.008,.018,.01,.056,g);
        cyl(0,0,0,.0022,.246,'#42291c',.0043,r).rotation.x=-p+.081;
        shade(0,0,.031,.31,-.017,r);
      }
    }
    rice(-.85,.482,false,PI);rice(-1.4,.827,false,-p);
    if(phase<5)rice(-.85,1.142,!resolvedDay&&[1,3,4].includes(phase),0);
    const fish=group(tx,.767,tz);
    shade(0,0,.61,.31,.003,fish);
    for(const j of [-1,1])shade(.321,j*.152,.355,.322,.003,fish);
    const platter=new THREE.Mesh(new THREE.LatheGeometry([[0,.002],[.076,.002],[.107,.018],[.115,.028],[.115,.031],[.109,.031],[.087,.017],[0,.009]].map(a=>new THREE.Vector2(...a)),48),matOf('porcelain'));
    platter.scale.x=2.096;platter.receiveShadow=true;fish.add(platter);
    oval(0,.023,0,.197,.005,.094,paint('#985028',.22),fish);
    for(let k=0;k<19;k++){
      const a=k*2.4;
      oval(.166*c(a),.028,.078*s(a),.009,.001,.005,paint('#c07b33',.16),fish);
    }
    oval(-.002,.051,0,.146,.031,.058,'#bd8550',fish);
    oval(.118,.055,0,.047,.031,.043,'#8e6039',fish);oval(.129,.083,.009,.009,.006,.009,'black',fish);
    for(const sign of [-1,1])oval(-.152,.051,sign*.017,.05,.009,.018,'#aa713c',fish).rotation.y=.45*sign;
    for(let k=0;k<12;k++){
      const a=k*.632;
      const b=s(a);
      oval(.129*b,.032,.063*c(a),.021,.006,.011,k%2?'#354833':'#9c4424',fish).rotation.y=a;
    }
    for(let n=0;n<5;n++){
      const u=-.091+n*.037;
      rod([u,.076,-.032],[u+.015,.077,.032],.004,'#f2c58a',fish);
      rod([u+.019,.081,-.024],[u,.081,.013],.002,'#415231',fish);
      for(let m=0;m<6;m++){
        const a=m*3.47+n*1.9,v=c(a)*.034;
        rod([u+.012*s(a),.079,v],[u+.027*c(a),.087,v+.022*s(a)],.0016,m%3?'#486334':'#dfb46c',fish);
      }
    }
    if(phase<4)warmDish(fish,.051,.014);
    if(phase===0||phase===2)oval(.021,.091,.022,.032,.012,.024,'#e9c492',fish);
    for(const j of [-1,1]){
      const g=group(tx+.32,.766,tz+j*.152);
      cyl(0,.021,0,.078,.04,'porcelain',.117,g);cyl(0,.042,0,.104,.004,'#9c6a3c',.104,g);
      shade(0,0,.34,.32,.001,g);
      for(let b=0;b<29;b++){
        const a=b*2.4,r=.082*Math.sqrt(b/29),u=r*c(a),v=r*s(a);
        const leaf=oval(u,.049+.028*(1-b/29),v,.032,.009,.015,
          j<0?['#6f862e','#425629','#95a049'][b%3]:['#bd4221','#edb149','#e45923'][b%3],g);
        leaf.rotation.set(.4*s(a),a,.61*c(a));
        if(j<0)rod([u,.054,v],[u*.7,.077,v*.7],.003,'#b1b269',g);
      }
    }
    mug(-.349,.761,.487);mug(-1.376,.761,1.145,world,'#527070');
    // Living room, sofa backing toward the window and period sideboard.
    matRug(-1.911,-1.66,1.567,2.179);
    const sofa=rotate(-2.81,0,-1.46,p);
    block(-2.81,-1.46,.86,2.26);shade(-2.81,-1.46,1.36,2.77);
    box(0,.236,0,2.22,.37,.84,'#917056',.047,sofa);
    for(let j of [-1,1]){
      box(1.015*j,.458,.005,.196,.439,.822,'#bba184',.063,sofa);
      box(j*.451,.433,.052,.905,.149,.685,'#ceae8c',.059,sofa);
      box(j*.45,.691,-.272,.91,.55,.21,'#c8ac8e',.078,sofa).rotation.x=-.127;
      const cushion=box(j*.681,.68,-.038,.39,.386,.145,j<0?'#84634d':'#777d6e',.065,sofa);
      cushion.rotation.set(-.29,.32*j,.12*j);
    }
    table(-1.71,-1.63,1.036,.58,.436,p,'walnut');plant(-1.718,.436,-1.919,.414);
    for(let k=0;k<3;k++)box(-1.709,.448+.022*k,-1.47,.26,.023,.183,tint(),.002).rotation.y=-.4+k*.184;
    mug(-1.676,.436,-1.244);
    for(const q of [-1,1]){
      const g=rotate(-X,1.41,2.11+q*.441,p);
      picture(0,0,0,.531,.684,0,3-(q+1),g);
    }
    const hanging=rotate(.54,1.21,Z,PI);
    box(0,.434,.063,.78,.071,.052,'walnut',.005,hanging);
    for(let k=0;k<5;k++)rod([.15*k-.3,.436,.064],[.15*k-.3,.469,.143],.014,'brass',hanging);
    for(let n=0;n<3;n++)picture(-X,1.71,-.56-n*.84,.606,.719,p,n);
    const side=cabinet(.713,-2.119,1.8,.87,.48,-p);
    box(0,.892,0,1.84,.044,.533,'oak',.008,side);standingLamp(-.607,.914,0,side);plant(.611,.914,0,.519,side);
    for(let u=0;u<4;u++)box(.074,.93+.032*u,.03,.308,.031,.197,tint(),.002,side).rotation.y=u*.07;
    for(let n=0;n<2;n++)picture(.981,1.721,-1.727-.832*n,.612,.678,-p,n+1);
    clock(.367,1.973,-Z,0);plant(-2.804,0,-3.08,1.26);block(-2.804,-3.08,.44,.44);
    plant(-2.59,0,2.847,1.23);block(-2.59,2.847,.43,.43);
    // Kitchen. Genuine basin recess, waste strainer, tap and separate splashback.
    for(let u=-12;u<=12;u++)for(let b=0;b<4;b++)
      box(3.237,.979+b*.22,u*.22,.021,.216,.216,['#a2ad9b','#b9bdac','#b2b7a7'][(u+12+b)%3],.003);
    cabinet(2.907,-1.931,2.81,.82,.603,-p,'oak',5);cabinet(2.907,1.749,2.43,.82,.603,-p,'oak',4);
    box(2.91,.845,-1.918,.671,.052,2.89,'#e0d9c8',.005);box(2.91,.845,1.729,.671,.052,2.51,'#e0d9c8',.005);
    cabinet(2.91,0,1.058,.648,.601,-p,'oak',2);
    box(2.599,.731,0,.046,.18,1.058,'oak',.004);
    box(2.574,.735,0,.018,.116,.631,'walnut',.005);
    for(let j=0;j<5;j++){
      const g=group(2.965,.88,1.644);
      cyl(0,j*.022,0,.083,.024,'porcelain',.122,g);
    }
    const board=box(3.103,1.128,1.957,.042,.533,.289,'oak',.022);board.rotation.z=-.144;
    box(2.969,1.699,1.429,.515,.782,1.051,'walnut',.007);
    for(let j of [-1,1]){
      box(2.701,1.699,1.429+j*.263,.036,.771,.513,'oak',.005);
      box(2.674,1.699,1.429+j*.263,.022,.669,.408,'walnut',.005);
      box(2.646,1.473,1.429+j*.066,.035,.146,.016,'brass',.006);
    }
    for(const k of [-1,1]){
      box(2.908+k*.273,.844,0,.118,.052,.954,'#e5d9c7',.003);
      box(2.908+k*.215,.777,0,.018,.193,.783,'steel',.003);
      box(2.908,.844,k*.429,.433,.052,.095,'#e5d9c7',.003);
      box(2.908,.777,k*.38,.439,.193,.018,'steel',.003);
    }
    box(2.908,.677,0,.433,.024,.768,'steel',.004);cyl(2.896,.69,.154,.052,.004,'black');
    for(let b=-2;b<3;b++)rod([2.854,.694,.154+.014*b],[2.937,.694,.154+.014*b],.0026,'steel');
    cyl(3.167,1.017,0,.023,.293,'chrome');
    cyl(3.167,.903,0,.042,.067,'chrome');
    rod([3.17,.942,0],[3.17,1.02,.07],.009,'chrome');
    for(let j=0;j<12;j++){
      const u=k=>[3.038+.129*c(k*PI/12),1.159+.129*s(k*PI/12),0];
      rod(u(j),u(j+1),.023,'chrome');
    }
    cyl(2.909,1.147,0,.03,.037,'chrome');
    // Perforated inset, brushed drain flange and a small aerator below the spout.
    for(const [r,y,z,thick] of [[.055,.693,.154,.004],[.049,.692,.154,.0015],[.027,1.129,0,.0018]]){
      const ring=new THREE.Mesh(new THREE.TorusGeometry(r,thick,6,38),matOf('chrome'));
      ring.position.set(z?2.896:2.909,y,z);ring.rotation.x=p;world.add(ring);
    }
    cyl(2.909,1.128,0,.02,.002,'rubber');
    const washing=phase===5&&step===1;
    if(phase===5&&!washing)lifeCarrier08(0,'return');
    if(washing||phase===6){
      // The bone stays in the strainer after the stream stops.
      rod([2.866,.698,.126],[2.925,.698,.176],.002,'paper');
      for(let j=0;j<5;j++)rod([2.872+.009*j,.698,.131+.008*j],[2.872+.009*j,.698,.151+.008*j],.0015,'paper');
    }
    if(washing){
      prop(0,2.91,.689,0);
      const wet=paint('#acc6c7',.12,.13).clone();
      wet.transparent=!renderer.cpu;wet.opacity=renderer.cpu?1:.63;wet.depthWrite=!!renderer.cpu;
      const stream=cyl(2.909,.937,0,.0065,.382,wet,.0105);
      stream.name='冲洗水流';stream.castShadow=false;
      cyl(2.91,.745,0,.065,.003,wet,.066);
      const flecks=group(),beads=Array.from({length:18},(_,j)=>oval(0,0,0,.0016,.0028,.0016,j%3?wet:'porcelain',flecks));
      motion(t=>beads.forEach((o,j)=>{
        const u=(t*(2.4+.14*(j%4))+j*.718)%1,a=2.4*j,r=.009+.044*u;
        o.position.set(2.91+r*c(a),.747+(.068+.033*(j%4))*u*(1-u),r*s(a));
      }),flecks);

      const bubbles=group(2.91,.747,0);
      for(let k=0;k<3;k++){
        const rim=new THREE.Mesh(new THREE.TorusGeometry(.056,.00072,5,38),paint('#b7ced1',.16,.11));
        rim.rotation.x=-p;bubbles.add(rim);
      }
      motion(t=>bubbles.children.forEach((o,k)=>{
        const y=(t*1.26+k/3)%1;
        o.scale.setScalar(.1+.94*y);o.position.y=.001+s(y*PI)*.004;
      }),bubbles);
      const foam=paint('#daecee',.22,.08);
      for(let j=0;j<46;j++){
        const radius=.0011+.00087*(1+c(j*2.06)),a=2.401*j,dist=.011+.006*s(18*a);
        oval(2.91+dist*c(a),.747,dist*s(a),radius,radius*.77,radius,j%3?foam:wet);
      }
    }
    if(washing||phase===6){
      // Fine wet glints on the basin, retained after the last rinse.
      const bead=paint('#8c9ea1',.112,.5);
      for(let j=0;j<42;j++){
        const r=.076+.079*(.5+.5*s(j*8.21)),a=2.41*j,k=.00085+.0019*(1+c(j*2.06));
        const x=2.91+r*c(a),z=r*s(a);
        if(Math.hypot(x-2.896,z-.154)>.062)oval(x,.689,z,k,k*.4,k*.86,bead);
      }

    }
    // A cupboard rail and a small drip tray at the sink.
    rod([3.121,1.483,-1.068],[3.121,1.483,.314],.012,'steel');
    for(let z of [-1.068,.314])rod([3.121,1.483,z],[3.223,1.483,z],.013,'steel');
    for(let j=0;j<4;j++){
      const z=-.96+j*.153;
      rod([3.122,1.476,z],[3.116,1.248,z],.009,'walnut');
      oval(3.108,1.191,z,.016,.072,.045,j%2?'steel':'oak');
    }
    const hot=rotate(2.895,.87,-1.602,-p);
    box(0,.022,0,.86,.044,.558,'black',.008,hot);
    for(const j of [-1,1]){
      cyl(j*.217,.052,0,.128,.023,'steel',.122,hot);cyl(j*.217,.07,0,.091,.023,'black',.091,hot);
      cyl(j*.217,.086,.209,.027,.041,'chrome',.025,hot);
    }
    cyl(.217,.145,0,.108,.134,'steel',.126,hot);
    cyl(.217,.216,0,.131,.015,'chrome',.122,hot);oval(.217,.24,0,.027,.021,.026,'black',hot);
    rod([.29,.183,0],[.49,.218,.023],.017,'black',hot);
    box(2.974,1.681,-1.602,.55,.14,.889,'steel',.021);box(3.091,2.373,-1.602,.291,1.25,.424,'steel',.012);
    for(let j=0;j<6;j++){
      const g=group(3.093,.87,.683+j*.095);cyl(0,.077,0,.04,.154,tint(),.037,g);
      cyl(0,.171,0,.036,.034,'brass',.017,g);cyl(0,.086,0,.042,.055,'paper',.042,g);
    }
    box(2.895,.854,3.276,.691,1.708,.665,'ivory',.038);block(2.895,3.276,.691,.665);
    for(const [y,h] of [[.59,1.108],[1.437,.54]]){
      box(2.52,y,3.276,.091,h,.645,'porcelain',.022);
      box(2.444,y,3.51,.036,h*.56,.034,'steel',.006);
    }
    if(phase<5)target(-.85,.838,phase===2?.82:1.142,-.85,1.706);
    else if(phase===5)target(2.91,.756,0,2.109,0);
    if(nightCut)nightCut08(i);
    return;
  }
  function shelving(x,z,w,h,n,tiers=5){
    const g=rotate(x,0,z,-p);
    const step=(h-.091)/tiers;
    for(let k=0;k<=n;k++)box(w*(k/n-.5),h/2,0,.036,h,.396,'oak',.003,g);
    box(0,h/2,-.196,w,h,.012,'walnut',0,g);
    block(x,z,.4,w);shade(0,0,w*1.43,.81,.007,g);
    for(let k=0;k<=tiers;k++){
      const ht=.092+step*k;
      box(0,ht-.018,0,w,.036,.39,'oak',.005,g);
      if(k===tiers)break;
      for(let j=0;j<n;j++){
        let v=(j+.5)*w/n-w/2;
        switch((k+j+2*j*k)%4){
          case 0:{
            const size=w/n-.083;
            box(v,ht+.116,0,size,.231,.324,'#b38c65',.004,g);
            box(v,ht+.222,0,size+.012,.043,.343,'#cca47d',.004,g);
            box(v,ht+.117,.165,.142,.072,.004,'brass',.001,g);
            box(v,ht+.117,.169,.122,.055,.003,'paper',0,g);
            break;
          }
          case 1:books(g,v-w/(2*n)+.03,ht,.051,w/n-.066,step-.045);break;
          case 2:for(let t=0;t<6;t++)box(v,ht+.017+t*.035,.011,.306,.035,.237,tint(),.012,g).rotation.y=rand()*.2-.1;
            books(g,v+.188,ht,.03,w/(2*n)-.23,.28);
            break;
          default:for(let u=0;u<6;u++){
            const xx=v+(u-2.5)*.096,r=.034,d=.127+rand()*.084;
            cyl(xx,ht+d*.5,.073,r,d,tint(),r,g);
            for(let side of [0,d])cyl(xx,ht+side,.073,.041,.014,'oak',.041,g);
          }
        }
      }
    }
    return g;
  }
  function pencilCup(x,y,z,G){
    cyl(x,y+.051,z,.047,.102,'#717665',.05,G);
    cyl(x,y+.104,z,.045,.005,'#4c3e30',.045,G);
    for(let k=0;k<13;k++){
      const a=k*2.41,L=.13+.124*rand();
      rod([x+.026*c(a),y+.09,z+.026*s(a)],[x+.058*c(a),y+L,z+.058*s(a)],.005,tint(),G);
      if(k%3===0)oval(x+.058*c(a),y+L,z+.058*s(a),.009,.017,.008,'walnut',G);
    }
  }
  function clothesRail(x,z,w,h,angle){
    const g=rotate(x,0,z,angle);
    rod([-w/2,h,0],[w/2,h,0],.017,'brass',g);
    for(const u of [-1,1]){
      box(u*w/2,h/2+.065,0,.037,h+.13,.55,frame,.004,g);
      box(0,u<0?.089:h+.142,0,w,.039,.553,frame,.004,g);
    }
    for(let j=0;j<8;j++){
      const coat=rotate(w*(j-3.5)/9,0,0,-1.42+(rand()-.5)*.11,g),L=.7+rand()*.45;
      const material=studio?['#2f2321','#464040','#311921','#882d30','#221e25','#272737','#282227','#3c2126'][j]:[...textiles,'#a5af9b','#dbc19e','#dca074'][j];
      rod([0,h,0],[0,h-.139,0],.007,'steel',coat);
      box(0,h-.21-L/2,0,.401,L,.078,material,.036,coat);
      for(let side of [-1,1]){
        rod([0,h-.121,0],[.179*side,h-.192,0],.017,'oak',coat);
        const sleeve=box(.184*side,h-.188-L*.39,0,.119,L*.791,.101,material,.042,coat);
        sleeve.rotation.z=side*.096;
        box(side*.067,h-.228,.041,.107,.137,.026,material,.009,coat).rotation.z=-.5*side;
      }
      for(let b=0;b<5;b++)oval(.022,h-.34-b*.091,.044,.006,.006,.004,'brass',coat);
    }
    block(x,z,.59,w);shade(0,0,w*1.25,.94,.007,g);
  }
  function scrawl(x,y,z,k,a=0,G){
    const g=rotate(x,y,z,a,G);shade(0,0,.33,.442,.0003,g);box(0,.001,0,.214,.002,.297,'paper',0,g);flat(0,.0024,0,.205,.286,papers[k],g);return g;
  }
  if(bed){
    light(-.29,1.16,-2.53,night?'#ffb270':'#ffe9bd',night?4.6:1.28,4.3);
    light(-1.9,2,.61,night?'#deb590':'#fff0c6',night?1.35:2.38,5.4);
    light(.44,2.35,opened?2.225:1.986,'#ffcd88',night?6.4:1,5);
    // Individual bed, linen and the small collection of personal artwork.
    const x=-1.493,z=-1.877,w=1.57,d=2.19;
    shade(x,z,2.42,2.68);block(x,z,w,d);
    box(x,.253,z,w,.285,d,'oak',.023);
    for(const a of [-1,1])for(const b of [-1,1])box(x+a*.69,.074,z+b*.98,.077,.147,.077,'oak',.009);
    box(x,.58,-2.988,w,.89,.093,'oak',.015);box(x,.697,-2.933,w-.06,.554,.094,'linen',.037);
    box(x,.479,z,w+.003,.224,d,'linen',.074);
    cloth(x,.639,z+.079,1.84,2.229,.305,'linen');
    for(const q of [-1,1]){
      box(x+.357*q,.714,-2.686,.692,.204,.463,'paper',.099).rotation.set(.14,q*.03,q*.05);
      box(x+.376*q,.841,-2.524,.515,.409,.166,q>0?'#eeb980':'#c8b0a1',.077).rotation.set(-.36,q*.157,-q*.066);
    }
    box(x,.795,-2.305,.385,.371,.129,'#739388',.057).rotation.set(-.424,-.17,.081);
    cloth(x,.689,-1.206,1.811,.622,.249,'#d8a881');
    for(const [dx,dy,ww,hh,k,frame] of [[-.41,1.75,.565,.778,1,true],[.148,1.638,.356,.464,3,false],[.585,1.608,.261,.332,0,true],[.424,2.112,.324,.464,2,true],[-.788,1.29,.158,.213,2,false],[.084,1.29,.171,.176,1,false]])picture(x+dx,dy,-Z,ww,hh,0,k,world,frame);
    matRug(-.872,-.611,1.638,1.082);
    // A pin rail of small studies beside the bed, supplies stored under the window.
    const rail=rotate(-X,1.57,-2.359,p);
    box(0,-.301,.082,1.26,.032,.172,frame,.005,rail);
    for(let k=0;k<3;k++)picture(-.413+.394*k,-.055+.013*k,.035,.327,.46+k*.026,0,[3,0,2][k],rail);
    const sill=rotate(-X,.6875,.61,p);
    plant(-.49,0,.071,.339,sill);plant(-.19,0,.078,.228,sill);
    for(let k=0;k<3;k++)box(.415,.016+k*.032,.06,.207,.032,.14,['#867460','linen','#b48267'][k],.004,sill).rotation.y=.116*k;
    for(const u of [-1,1])for(const v of [-1,1])shade(x+.69*u,z+.98*v,.34,.34,.004);
    const side=table(-.397,-2.63,.511,.617,.604);
    standingLamp(0,.604,-.067,side);
    // Writing desk and phone. The second choice alters both the screen and the door.
    const desk=table(.919,-2.771,1.899,.666,.749);
    plant(.677,.749,-.108,.49,desk);pencilCup(.44,.749,-.073,desk);
    for(let j=0;j<3;j++)scrawl(-.415,.749+j*.003,-.015,j,j*.281-.15,desk);
    books(desk,-.857,.749,-.172,.276,.235);
    mug(.681,.749,.163,desk,'#b88d6c');chair(.003,-1.903,PI-.23);
    const phone=rotate(.894,.749,-2.623,-.149);phone.name='周之之 · 私人手机';
    shade(0,0,.148,.241,.0007,phone);
    // One brushed rim, a black glass inset and a separate emissive display.
    box(0,.0051,0,.082,.0102,.161,'steel',.0049,phone);
    box(0,.0104,0,.079,.0024,.157,paint('#111923',.165,.15),.001,phone);
    for(const z of [-.045,-.024])box(-.041,.0052,z,.0011,.0031,.016,'steel',.0005,phone);
    const sent=phase===6||phase===5&&step===1;
    const screen=canvas(384,750,q=>{
      q.fillStyle='#f5f0e8';q.fillRect(0,0,384,750);
      q.fillStyle='#193b3e';q.fillRect(0,0,384,105);
      q.fillStyle='#f8efdb';q.font='bold 29px sans-serif';q.textAlign='center';
      q.fillText(phase>=4?'给两个家庭':'家人',192,70);
      q.fillStyle='#0f1417';q.fillRect(157,9,70,12);
      q.textAlign='left';
      if(sent){
        for(let a=0;a<2;a++){
          const yy=164+a*268;
          q.fillStyle='#5e635b';q.font='26px sans-serif';q.fillText(a?'爸爸那边':'妈妈那边',25,yy);
          q.fillStyle='#cee0ce';q.fillRect(49,yy+25,306,125);
          q.fillStyle='#1a3437';q.font='32px sans-serif';
          q.fillText('我这周不回去。',73,yy+76);
          q.fillText('下周也不一定。',73,yy+124);
          q.fillStyle='#42645e';q.font='22px sans-serif';q.fillText('已发送',286,yy+186);
        }
      }else{
        const msg=['妈妈','周末回来吃饭吗？','爸爸','你房间还留着。','家人','什么时候回家？'];
        for(let a=0;a<3;a++){
          const yy=152+a*187;
          q.fillStyle='#776859';q.font='25px sans-serif';q.fillText(msg[2*a],31,yy);
          q.fillStyle='#243f3d';q.font='30px sans-serif';q.fillText(msg[2*a+1],32,yy+48);
          if(phase>0&&phase<4){
            q.fillStyle='#d1e4d3';q.fillRect(159,yy+68,189,59);q.fillStyle='#2c4b3c';q.fillText(['都可以。','再看吧。','我没事。'][a],189,yy+109);
          }
        }
      }
      q.fillStyle='#647570';q.fillRect(144,729,96,6);
    },true);
    const display=flat(0,.0119,0,.074,.15,screen,phone);
    display.name=sent?'同一条消息 · 已发送两份':'家人来信';
    if(phase===6){
      display.visible=false; // Already dark after the walk back to the luggage.
    }else if(sent){
      screen.transparent=true;screen.depthWrite=false;
      motion(t=>{
        screen.opacity=1-clamp((t-2.5)/.46,0,1);
        display.visible=screen.opacity>0;
      },display);
    }
    // Easel, bookcase and narrow wardrobe.
    const easel=rotate(1.558,0,-.91,-.52);
    for(const u of [-1,1])rod([.31*u,.019,.14],[.046*u,1.64,-.085],.023,'oak',easel);
    rod([0,.014,-.349],[0,1.35,-.018],.023,'oak',easel);
    box(0,.599,.066,.688,.058,.14,'oak',.004,easel);
    const tilt=group(0,1.002,.027,easel);tilt.rotation.x=-.12;
    box(0,0,0,.528,.75,.026,'linen',.006,tilt);plane(0,0,.015,.522,.744,papers[3],tilt);
    for(let j of [-1,1])shade(.31*j,.14,.256,.202,.008,easel);
    shade(1.55,-.91,1.02,.792);block(1.55,-.91,.669,.611);
    const shelf=shelving(2.421,-.136,1.16,1.411,1,4);
    plant(.351,1.411,0,.479,shelf);
    picture(2.64,1.875,-.207,.539,.698,-p,1);
    clothesRail(2.316,1.705,1.761,1.769,-p);
    // Two families stand beyond the threshold. No forced return or character teleport here.
    if(opened){
      box(.35,-.067,4.064,3.7,.133,1.85,'oak');box(.35,1.529,4.911,3.72,3.07,.164,wall);
      box(.35,3.12,4.062,3.74,.12,1.869,'ivory');
      for(let j of [-1,1]){
        box(.35+j*1.83,1.532,4.059,.11,3.065,1.852,wall);
        // The door opens into the hall on the father's side. A symmetric
        // sidestep would send his shoulder and bowl through the open leaf.
        if(phase===6)continue; // Zhou opens the same door onto a quiet, empty landing.
        const steppedBack=nightCut;
        const parentX=steppedBack?(j<0?-.22:.678):.35+j*.302;
        const parentZ=steppedBack?4.088:3.624;
        const fig=actor(j<0?9:8,parentX,parentZ,PI+j*.09,'soup');
        if(fig?.userData.bowl){
          const b=fig.userData.bowl;warmDish(b);
          cyl(0,.055,0,.067,.004,'#c79046',.067,b);
          for(let a=0;a<4;a++)oval(.02*c(a),.059,.033*s(a),.007,.003,.008,'#54723d',b);
        }
        shade(parentX,parentZ,.82,.72).userData.performer=true;
      }
      picture(.36,1.618,4.818,.667,.711,PI,0);
    }
    if(phase>=4){
      for(let k=0;k<4;k++){
        // The action marker is on the second case. Once carried out it
        // no longer occupies the bedroom or blocks the gap on the floor.
        if(phase===6&&k===1)continue;
        const zz=-.135+k*.586,flat=phase===4&&k<4-step;
        // The near half stays in place when the second shell swings open.
        const bag=rotate(flat?-1.457:-1.735,0,zz,p);
        prop(3,0,0,0,bag,flat?2:1);
        // Keep the lid sweep free even before opening.
        block(-1.735,zz,1.234,.414);
      }
      if(phase>=5){
        const stack=rotate(-1.887,.68,-1.179,.199);
        const fabric=matOf('linen').clone();fabric.color.set('#c48879');
        box(0,.026,0,.329,.067,.278,fabric,.025,stack);
        for(const u of [-1,1])box(.106*u,.066,.024,.084,.03,.193,fabric,.014,stack).rotation.y=u*.18;
        box(0,.063,-.101,.13,.019,.056,'linen',.008,stack);
      }
    }
    if(phase===0||phase===5&&!step)target(.894,.761,-2.623,.886,-1.997);
    if(phase===1)target(-.197,1,3.072,-.198,2.508);
    if(phase===2)target(.048,1.121,3.33,.063,2.738);
    if(phase===3)target(.35,1.091,3.137,.35,2.783);
    if(phase===4){
      const z=-.135+(3-step)*.586;
      target(-1.457,.24,z,-.803,z)
    }
    if(phase===5&&step)target(-1.457,.047,.451,-.803,.451);
    if(nightCut)nightCut08(i);
    return;
  }

  // Cheng Xi. Sewing room, long cutting table, working full-length mirror.
  light(-1.653,1.435,-2.68,night?'#ffc27c':'#ffdbab',night?2.5:1.72,4.6);
  light(-.5,2.436,.32,night?'#ffbc75':'#ffeecc',night?7:1.86,5.72);
  light(1.45,2.035,-2.654,night?'#ffce83':'#fff3cd',night?2.4:2.97,4.37);
  const rear=table(-.27,-3.03,4.27,.795,.779,0,'walnut');
  for(let j of [-1,1]){
    const g=group(1.547*j,0,0,rear);
    box(0,.342,0,.726,.681,.651,'walnut',.014,g);
    for(let k=0;k<4;k++){
      box(0,.136+.161*k,.329,.694,.148,.046,'oak',.004,g);
      box(0,.136+.161*k,.379,.135,.019,.031,'brass',.006,g);
    }
  }
  pencilCup(.295,.779,-.093,rear);pencilCup(1.232,.779,-.131,rear);
  standingLamp(-1.428,.779,.069,rear);standingLamp(1.797,.779,.071,rear);
  for(let j=0;j<6;j++)scrawl(-.824,.779+j*.003,.012,4+j%2,rand()*1.61,rear);
  for(let j=0;j<3;j++)plant(.52+j*.217,.779,-.144,.241+rand()*.199,rear);
  books(rear,-.48,.779,-.121,.483,.266);
  const shelves=shelving(2.573,-.591,3.666,2.286,3,6);
  for(let j=-1;j<=1;j++)box(j*1.195,2.439,.003,.922,.299,.388,'#a7724d',.011,shelves);
  clothesRail(-2.522,1.979,1.791,1.829,p);
  // Two real pinboards with fabric chips and both garment and mechanism studies.
  for(let n=0;n<2;n++){
    const g=n?rotate(-1.68,1.764,-Z,0):rotate(-X,1.714,-1.631,p);
    box(0,0,.014,1.665,1.102,.034,'walnut',.01,g);box(0,0,.037,1.587,1.032,.013,'#bc8d63',.004,g);
    for(let a=0;a<5;a++)for(let b=0;b<2;b++){
      const dx=-.631+.315*a,dy=-.251+.477*b;
      if((a+b+n)%4===2){
        for(let q=0;q<3;q++)box(dx,dy-.092+q*.114,.053,.181,.093,.009,tint(),.002,g).rotation.z=.09*q;
      }else picture(dx,dy,.054,.238,.357,0,4+((a+b+n)%2),g,false);
    }
  }
  // A reflected camera projects exactly the mirror rectangle. The near plane is
  // the glass, so no wall behind it can enter the reflected view.
  const mx=-X+.071,my=1.154,mz=.091,mw=.855,mh=1.873;
  box(mx-.041,my,mz,.064,mh+.119,mw+.121,'walnut',.008);
  box(mx-.008,my,mz,.014,mh+.02,mw+.021,'brass',.004);
  const rt=new THREE.WebGLRenderTarget(224,480,{type:THREE.HalfFloatType}),mirrorCamera=new THREE.PerspectiveCamera();
  rt.texture.repeat.x=-1;rt.texture.offset.x=1;
  const reflection=new THREE.MeshBasicMaterial({map:rt.texture,color:0xe4e8e3});
  reflection.addEventListener('dispose',()=>rt.dispose());
  const mirror=plane(mx,my,mz,mw,mh,reflection);mirror.rotation.y=p;mirror.userData.live=true;
  mirror.onBeforeRender=(r,sc,cam)=>{
    if(cam===mirrorCamera||sc.overrideMaterial||cam.position.x<=mx+.037)return;
    const e=cam.position,d=e.x-mx;
    mirrorCamera.position.set(mx-d,e.y,e.z);mirrorCamera.rotation.y=-p;
    mirrorCamera.near=d;mirrorCamera.far=100;
    mirrorCamera.projectionMatrix.makePerspective(mz-mw/2-e.z,mz+mw/2-e.z,my+mh/2-e.y,my-mh/2-e.y,d,100);
    mirrorCamera.projectionMatrixInverse.copy(mirrorCamera.projectionMatrix).invert();
    const last=r.getRenderTarget();mirror.visible=false;
    try{r.setRenderTarget(rt);r.clear();r.render(sc,mirrorCamera)}
    finally{mirror.visible=true;r.setRenderTarget(last)}
  };
  // Bare muslin dress form, not a second copy of the black-and-red coat.
  const stand=rotate(2.046,0,2.132,-2.291);
  block(2.046,2.132,.582,.558);shade(2.046,2.132,1.18,1.08);
  cyl(0,.539,0,.022,1.054,'brass',.023,stand);cyl(0,.039,0,.236,.077,'walnut',.12,stand);
  const coat=matOf('linen').clone(),red='#8c2233';
  coat.color.set('#2d252f');coat.roughness=.87;
  const profile=[[.0,.743],[.183,.743],[.2,.76],[.203,.79],[.19,.91],[.168,.982],
    [.14,1.051],[.136,1.08],[.143,1.14],[.179,1.246],[.185,1.292],[.176,1.351],
    [.183,1.428],[.188,1.463],[.153,1.483],[.086,1.51],[.068,1.528],[.064,1.592],[.0,1.592]];
  const body=new THREE.Mesh(new THREE.LatheGeometry(profile.map(v=>new THREE.Vector2(...v)),44),matOf('linen'));
  body.scale.z=.72;body.castShadow=body.receiveShadow=true;stand.add(body);
  for(const a of [-.63,0,.63,PI]){
    const points=profile.slice(1,-1).map(([r,y])=>[s(a)*(r+.0007),y,c(a)*(r+.0007)*.72]);
    for(let n=1;n<points.length;n++)rod(points[n-1],points[n],.0014,'#8c7352',stand);
  }
  cyl(0,1.592,0,.074,.024,'walnut',.068,stand);
  cyl(0,1.625,0,.029,.047,'brass',.026,stand);
  oval(0,1.662,0,.051,.042,.051,'walnut',stand);
  cyl(0,.737,0,.189,.019,'walnut',.189,stand).scale.z=.72;
  cyl(0,1.081,0,.138,.019,'#794236',.138,stand).scale.z=.72;
  // Iron-legged machine, curved arm, flywheel, presser foot and belt.
  table(0,.138,1.675,2.47,.868,0,'walnut');
  const machine=rotate(-.36,.868,-.518,-.17);
  shade(0,0,.91,.531,.003,machine);
  const green=paint('#334543',.34,.36);
  box(0,.025,0,.567,.051,.281,green,.021,machine);
  box(.159,.195,0,.128,.335,.155,green,.032,machine);
  box(-.021,.33,0,.479,.112,.139,green,.034,machine);
  box(-.201,.278,0,.108,.174,.136,green,.03,machine);
  box(-.185,.054,0,.161,.006,.137,'steel',.003,machine);
  for(const end of [-1,1])cyl(.276+end*.018,.296,0,.106,.016,'brass',.106,machine).rotation.z=p;
  cyl(.25,.296,0,.026,.133,'steel',.026,machine).rotation.z=p;
  cyl(-.211,.135,0,.006,.158,'chrome',.006,machine);box(-.19,.062,0,.049,.007,.022,'chrome',.002,machine);
  box(-.029,.322,.072,.171,.029,.006,'brass',.002,machine);
  cyl(.075,.426,0,.006,.11,'steel',.006,machine);
  cyl(.075,.426,0,.025,.07,red,.025,machine);
  rod([.073,.455,0],[-.223,.373,.044],.001,red,machine);
  // Tension discs, take-up eye, needle eye and the continuous red thread.
  cyl(-.131,.33,.084,.024,.028,'steel',.024,machine).rotation.x=p;
  cyl(-.131,.33,.102,.014,.015,'brass',.014,machine).rotation.x=p;
  for(const x of [-.218,-.204])rod([x,.196,.063],[x,.189,.074],.003,'steel',machine);
  const path=[[-.223,.373,.044],[-.131,.306,.092],[-.207,.191,.074],[-.211,.085,.008],[-.211,.061,0]];
  for(let j=1;j<path.length;j++)rod(path[j-1],path[j],.0009,red,machine);
  for(let j=0;j<9;j++)rod([-.25,.058,.052-.006*j],[-.23,.058,.052-.006*j],.001,'black',machine);
  // Rolls, grainline, chalk, cutting shears and pattern sheet.
  // Fitting swatches and a curved cloth tape mark the working side.
  const swatches=rotate(.558,.868,.46,.16);
  for(let n=0;n<4;n++){
    const sample=matOf('linen').clone();sample.color.set(['#aca085','#9e3f35','#3d4c4b','#29222c'][n]);
    box(-n*.039,.002+n*.004,n*.016,.134,.004,.143,sample,.001,swatches).rotation.y=.06*n;
  }
  const ribbon=canvas(768,32,(q,w,h)=>{
    q.fillStyle='#d6a958';q.fillRect(0,0,w,h);q.fillStyle='#2a2123';
    for(let k=0;k<78;k++)q.fillRect(k*10,0,1,k%5?10:21);
  });
  const strip=new THREE.PlaneGeometry(.47,.022,54,1),verts=strip.attributes.position;
  for(let n=0;n<verts.count;n++){
    const u=verts.getX(n),v=verts.getY(n);
    verts.setXYZ(n,.256+u,.8697+.005*(1+c(36*u)),.297+v+.035*s(14*u));
  }
  strip.computeVertexNormals();const tape=new THREE.Mesh(strip,ribbon);tape.receiveShadow=true;world.add(tape);
  for(let j=0;j<4;j++){
    const roll=rotate(.29+j*.098,.913,-.624,.032);
    shade(0,0,.142,.987,-.044,roll);
    cyl(0,0,0,.045,.713,j%2?'#d5b58a':'paper',.045,roll).rotation.x=p;
    cyl(0,0,.357,.028,.003,'#7c6449',.028,roll).rotation.x=p;
  }
  for(let j=0;j<6;j++){
    const x=-.681+.105*j;shade(x,-.92,.167,.13,.871);const m=j%2?'walnut':'oak';
    cyl(x,.921,-.92,.037,.092,tint());
    for(const y of [.876,.968])cyl(x,y,-.92,.041,.014,m);
  }
  for(let k=0;k<4;k++)scrawl(-.489,.868+.003*k,-.012,4+k%2,rand()-.5);
  const shears=rotate(-.521,.876,.871,-.325);
  shade(0,0,.177,.45,-.007,shears);
  for(let sign of [-1,1]){
    const loop=new THREE.Mesh(new THREE.TorusGeometry(.033,.006,7,24),matOf('brass'));
    loop.rotation.x=p;loop.scale.set(.776,1.233,1);loop.position.set(sign*.033,0,.109);shears.add(loop);
    rod([sign*.032,0,.075],[0,0,.017],.006,'brass',shears);
    // Two forged blades converge on a common pivot and taper to the tip.
    const blade=group(0,.0025*sign,.013,shears);
    blade.rotation.y=.143*sign;
    const shape=new THREE.Shape();
    shape.moveTo(-.008,0);shape.lineTo(-.007,.083);shape.lineTo(.004,.166);shape.lineTo(.01,.027);
    shape.lineTo(.009,0);shape.closePath();
    const cut=new THREE.Mesh(new THREE.ExtrudeGeometry(shape,{depth:.0025,bevelSegments:2,bevelThickness:.0007,bevelSize:.0007}),matOf('steel'));
    cut.rotation.x=-p;cut.castShadow=cut.receiveShadow=true;blade.add(cut);
    rod([.009,.003,-.023],[.004,.003,-.158],.0005,'chrome',blade);
  }
  cyl(0,.004,.013,.011,.017,'brass',.011,shears);
  mug(.593,.868,-.067,world,'#7d4936');
  const rule=rotate(-.508,.874,.429,.09);
  box(0,0,0,.498,.009,.036,'#c09a5b',.002,rule);
  for(let j=0;j<49;j++)box(-.24+j*.01,.005,.004,.001,.001,j%5?.009:.024,'#34251d',0,rule);
  for(let j=0;j<3;j++){
    const u=j*2.06;
    rod([.271,.875,.481],[.26+.062*c(u),.88,.497+.056*s(u)],.0013,'steel');
    oval(.26+.062*c(u),.881,.497+.056*s(u),.006,.006,.006,red);
  }
  box(.531,.869,.183,.309,.002,.094,'paper',.0008).rotation.y=.151;
  const note=panel(.531,.871,.183,.302,.088,phase<2?'你可以自由决定。':'完全符合你的期待。','#462b23','#f8e7bc');
  note.rotation.set(-p,0,.151);
  if(phase<6){
    const jacket=rotate(-.061,.868,.784,-.092);
    prop(4,0,0,0,jacket,!resolvedDay&&!nightCut&&phase<4?1:0);
    if(phase===2){
      // The cut is visible when the loop resumes. The same intact inscription reappears.
      const rip=group(0,.06,.04,jacket);
      for(const sign of [-1,1]){
        const flap=box(sign*.015,0,0,.029,.006,.155,'#19151c',.002,rip);
        flap.rotation.y=-sign*.172;
        for(let n=0;n<8;n++){
          const z=.069-n*.018;
          rod([.018*sign,.002,z],[.034*sign,.005,z+.006],.001,'#c55347',rip);
        }
      }
      rip.traverse(o=>o.castShadow=false);
      motion(t=>{
        const u=Math.max(0,Math.min(1,(t-.62)/1.44));
        rip.scale.x=Math.max(.001,1-u*u*(3-2*u));rip.visible=u<1;
      },rip);
    }
    if(!phase){
      // Closed outside, before turning the jacket to reveal its lining.
      box(0,.064,.003,.195,.016,.257,coat,.007,jacket);
      for(let n=0;n<5;n++)cyl(0,.0745,.084-n*.037,.007,.005,'brass',.007,jacket);
    }
    if(!(phase===5&&step)){
      const sheet=scrawl(.463,.868,1.017,4,.143);
      if(phase===5){
        // Pigment lies on the drawing, aligned to the actual lower corner.
        const sign=canvas(512,193,q=>{
          q.fillStyle='#842623';q.font='italic 72px serif';q.fillText('程希。',22,76);
          q.font='italic 57px serif';q.fillText('不是给谁满意。',19,157);
        });
        sign.transparent=true;sign.depthWrite=false;
        flat(.019,.0029,.106,.157,.058,sign,sheet);
      }
    }
  }
  rod([.651,.875,.852],[.696,.875,1.051],.007,'black');
  rod([.696,.875,1.051],[.701,.875,1.075],.004,'brass');
  if(phase===0||phase===1||phase===3)target(-.061,.957,.784,-.061,1.717);
  if(phase===2)target(.531,.875,.183,1.237,.183);
  if(phase===4||phase===5&&!step)target(.463,.871,1.017,.491,1.757);
  if(phase===5&&step)target(-.061,.93,.784,-.061,1.717);
  if(nightCut)nightCut08(i);
}
