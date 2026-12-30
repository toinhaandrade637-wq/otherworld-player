import {fishSale} from './route.js';
import {mergeGeometries} from '../../assets/props/vendor/three-r170/utils/BufferGeometryUtils.js';

// EP06 / A21. Shop interiors. All horizontal document graphics face a visitor on +Z.
// Surface and anchor coordinates are metres. No camera action changes these props.
export function props(k) {
  const {T,root,group,box:B,cyl:C,ball:F,rod:R,ring,mat,lit,label,glow}=k;
  const PI=Math.PI,TAU=PI*2, sides=[-1,1], oak=mat('#805035',.53,0,'wood'),
    chestnut=mat('#583021',.46,0,'wood'), blackwood=mat('#372222',.57,0,'wood'),
    leg=mat('#563624',.53,0,'vertical'), plank=mat('#733927',.5,0,'vertical'),
    brass=mat('#d59954',.33,.66,'bronze'), bronze=mat('#8e633e',.49,.53,'bronze'),
    steel=mat('#352e2a',.46,.45), flax=mat('#c9a677',.94,0,'cloth'),
    cloth=mat('#415e5e',.9,0,'cloth'), paper=mat('#e8cc94',.88,0,'paper'),
    crimson=mat('#772f24',.48), glaze=mat('#849a86',.19),
    ink=mat('#273033',.27), cobalt=mat('#344652',.32), china=mat('#c1b597',.23),
    flame=lit('#ffbf68',2), milk=lit('#ffde9f',2.7);
  const animate=o=>{o.userData.live=true;return o};
  const live=(g,x,y,z)=>animate(group(g,x,y,z));
  const add=(g,m,geo,x,y,z)=>{
    const o=new T.Mesh(geo,m);o.position.set(x,y,z);o.receiveShadow=true;
    o.castShadow=!m.transparent;g.add(o);return o;
  };
  const horizontal=(g,m,x,y,z,r,w,n=18)=>{
    const o=ring(g,m,x,y,z,r,w,n);o.rotation.x=-PI/2;return o;
  };
  const print=(w,h,paint)=>{
    const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
    const c=canvas.getContext('2d'),map=new T.CanvasTexture(canvas);
    map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
    const material=new T.MeshStandardMaterial({map,roughness:.87,side:T.DoubleSide});
    const update=(...args)=>{paint(c,...args);map.needsUpdate=true};
    return {update,material};
  };
  const flat=(g,m,x,y,z,w,h)=>{
    const page=add(g,m,new T.PlaneGeometry(w,h),x,y,z);page.rotation.x=-PI/2;
    page.castShadow=false;return page;
  };
  // Narrow grounding contact only. The directional shadow and reflected light
  // stay live. A chair's darkening moves with its legs, never with the floor.
  const contact=new T.MeshBasicMaterial({color:0x100909,map:k.halo,transparent:true,
    opacity:.91,depthWrite:false,toneMapped:false,polygonOffset:true,polygonOffsetFactor:-1});
  function ao(g,x,y,z,w,d=w){
    return flat(g,contact,x,y+.00065,z,w,d);
  }
  const lettering=(c,size,color='#402a1c')=>{
    c.font='bold '+size+'px "STKaiti","KaiTi","Noto Serif CJK SC",serif';
    c.fillStyle=color;c.textAlign='center';c.textBaseline='middle';
  };
  function seal(c,x,y,word,r=28){
    c.save();c.translate(x,y);c.rotate(-.07);c.strokeStyle='#a62c21';
    c.lineWidth=4;c.strokeRect(-r,-r,r*2,r*2);
    lettering(c,r*1.36,'#a22f26');c.fillText(word,0,0);c.restore();
  }
  function fibre(c,w,h){
    const ground=c.createRadialGradient(w*.48,h*.54,0,w*.48,h*.54,.61*Math.hypot(w,h));
    ground.addColorStop(0,'#efdaaf');ground.addColorStop(.72,'#ddbd87');ground.addColorStop(.91,'#b68751');
    ground.addColorStop(1,'#956133');c.fillStyle=ground;c.fillRect(0,0,w,h);
    // Damp tidelines collect at the folded edges. Keep type and seals legible.
    for(let i=0;i<190;i++){
      const x=(1+Math.sin(i*17.19))*w*.5,v=(1+Math.sin(i*6.808))*h*.5;
      const r=1+4*(1+Math.cos(i*.67));
      c.fillStyle=i%3?'#6c392411':'#fff9d729';
      c.beginPath();c.ellipse(x,v,r,r*.7,i,0,TAU);c.fill()
    }
    for(let i=0;i<650;i++){
      c.fillStyle=i%2?'#6c392411':'#fdfbe530';
      c.fillRect((i*183.239)%w,(i*i*421.146)%h,i%8+1,1.7);
    }
  }
  // A water-damaged leaf lifted from a stitched ledger. Grid UVs remain
  // continuous along the fold, independent of the shaped outside edges.
  function leaf(nx,ny,point){
    const geo=new T.PlaneGeometry(1,1,nx,ny),{uv,position}=geo.attributes;
    for(let i=0;i<position.count;i++)position.setXYZ(i,...point(uv.getX(i),1-uv.getY(i)));
    geo.computeVertexNormals();return geo
  }
  // Shared footed bowls, lipped jars, bamboo holders, claw-foot writing tables.
  // Lathed hollows, undercut lips and a flared unglazed foot keep the
  // silhouettes of used pottery distinct from the liquid inside.
  const tea=mat('#5d3018',.092,.12),umber=mat('#523726',.29,0,'bronze'),
    rush=mat('#9e7547',.88,0,'cloth'),celadon=mat('#536c64',.18,.06);
  const shapes=new Map(),ceramicGlaze=new Map();
  function thrown(g,m,x,y,z,r,h,kind,profile,n=20){
    if(!shapes.has(kind)){
      const geo=new T.LatheGeometry(profile.map(p=>new T.Vector2(...p)),n);
      const p=geo.attributes.position;
      for(let i=0;i<p.count;i++){
        const a=Math.atan2(p.getX(i),p.getZ(i)),v=p.getY(i);
        const d=1+.008*Math.sin(a*3+v)+.006*Math.sin(a*5+v*3);
        p.setXYZ(i,p.getX(i)*d,v*(1+.006*Math.cos(a*3)),p.getZ(i)*d)
      }
      // Oxide thins on the rim and pools down the foot. Include the inside
      // wall in this pass so a bowl reads as hollow at grazing angles.
      const color=new T.BufferAttribute(new Float32Array(p.count*3),3);
      for(let i=0;i<p.count;i++){
        const u=i%profile.length,inner=u>=(kind==='bowl'?10:13);
        const a=Math.atan2(p.getX(i),p.getZ(i)),height=p.getY(i);
        const thickness=.64+.23*Math.cos(a-1.08)+.063*Math.sin(a*4+height*13);
        const band=kind==='bowl'&&u===7||kind==='pot'&&u===11;
        const l=band?1.21:thickness*(inner?.57:.94)*(.47+.6*height);
        color.setXYZ(i,l,l*(.89+.16*height),l*(.81+.24*height))
      }
      geo.setAttribute('color',color);
      geo.computeVertexNormals();shapes.set(kind,geo)
    }
    if(!ceramicGlaze.has(m)){
      const toned=m.clone();toned.vertexColors=true;ceramicGlaze.set(m,toned)
    }
    const o=add(g,ceramicGlaze.get(m),shapes.get(kind),x,y,z);o.scale.set(r,h,r);return o
  }
  function bowl(g,x,y,z,r=.105,m=china){
    ao(g,x,y,z,r*2.81);
    thrown(g,m,x,y,z,r,r,'bowl',[[0,0],[.44,0],[.44,.13],[.53,.16],[.76,.34],
      [.9,.56],[1,.81],[.989,.845],[.946,.84],[.86,.58],[.68,.35],[.48,.23],[.33,.2],[0,.2]],28);
    horizontal(g,cobalt,x,y+r*.70,z,r*.957,r*.013,28);
    horizontal(g,cobalt,x,y+r*.824,z,r*.978,r*.011,28);
    horizontal(g,cobalt,x,y+r*.235,z,r*.48,r*.015,22);
  }
  function pot(g,x,y,z,r,h,m){
    ao(g,x,y,z,r*2.4);
    thrown(g,m,x,y,z,r,h,'pot',[[0,0],[.65,0],[.7,.065],[.84,.17],[.98,.43],
      [1,.61],[.936,.738],[.756,.816],[.55,.866],[.55,.929],[.631,.953],[.611,1],
      [.483,1],[.478,.797],[.17,.637],[0,.62]],16);
    horizontal(g,umber,x,y+h*.93,z,r*.553,r*.035,16);
    C(g,blackwood,x,y+.846*h,z,r*.464,r*.464,.003);
  }
  // Brush marks, tea rings and old knife cuts are thin deposits on the wood.
  const worn=print(768,384,c=>{
    for(let j=0;j<7;j++){
      const x=148+478*(.5+.5*Math.sin(j*1.853)),y=173+88*Math.cos(j*1.21);
      const r=31+11*Math.sin(j*3.54);
      c.strokeStyle=j%2?'#2b130db2':'#a172386e';c.lineWidth=1+j%4;
      c.beginPath();c.ellipse(x,y,r,r*.96,j,.2,j%2?5.4:6.17);c.stroke();
      for(let i=0;i<5;i++){
        c.fillStyle='#33170d66';c.beginPath();c.arc(x+r*1.42*Math.cos(i*7.9),y+Math.sin(i*5)*r,1+i*.63,0,TAU);c.fill()
      }
    }
    for(let i=0;i<188;i++){
      c.fillStyle=i%3?'#f7c78342':'#190e0b8e';
      c.fillRect(37+i*57.12%673,29+i*i*4.3%326,3+i%44,.7+i%2)
    }
  });
  worn.update();Object.assign(worn.material,{transparent:true,depthWrite:false,roughness:.21,opacity:.76});
  function stains(g,x,y,z,size,angle){
    const q=flat(g,worn.material,x,y+.0014,z,size,size*.5);q.rotation.z=angle;
  }
  function bundle(g,x,y,z,angle,m=cloth){
    const a=group(g,x,y,z);a.rotation.y=angle;
    ao(a,0,0,0,.447,.351);
    for(let i=0;i<3;i++){
      const d=group(a,.009*Math.cos(i*6),.011+i*.021,0);d.rotation.y=Math.sin(i*4)*.063;
      B(d,i===1?flax:m,0,0,0,.274,.021,.187);
      R(d,i===1?flax:m,[-.137,0,.094],[.137,0,.094],.0105);
    }
    for(let i=0;i<3;i++){
      B(a,rush,.044+.006*i,.065,0,.005,.005,.204);
      B(a,rush,.044+.006*i,.033,.103,.005,.067,.005)
    }
    B(a,flax,-.054,.065,0,.121,.002,.154).rotation.y=.095;
    // A small upturned corner catches light above the top layer.
    const corner=new T.BufferGeometry(),points=[-.116,.066,-.063,-.105,.066,-.006,-.067,.066,-.071,-.084,.078,-.041];
    corner.setAttribute('position',new T.Float32BufferAttribute(points,3));
    corner.setAttribute('uv',new T.Float32BufferAttribute([0,0,0,1,1,0,1,1],2));
    corner.setIndex([0,1,3,0,3,2]);corner.computeVertexNormals();add(a,paper,corner,0,0,0);
    B(a,crimson,-.025,.067,.046,.029,.002,.032).rotation.y=.095;
    for(let i=0;i<4;i++)B(a,ink,-.087+.018*i,.0667,-.016,.004,.001,.051-.008*i)
  }
  function spool(g,x,y,z){
    ao(g,x,y,z,.266);
    C(g,leg,x,y+.062,z,.026,.027,.124);
    for(const d of [.009,.113])C(g,oak,x,y+d,z,.066,.067,.018,18);
    for(let i=0;i<9;i++)horizontal(g,rush,x,y+.022+.0105*i,z,.055+.003*Math.sin(i),.006,18);
    R(g,rush,[x-.055,y+.028,z],[x-.078,y+.003,z+.059],.003);
    R(g,rush,[x-.078,y+.003,z+.059],[x-.161,y+.003,z+.107],.003)
  }
  function teaCup(g,x,y,z,r,m=glaze){
    bowl(g,x,y,z,r,m);
    C(g,tea,x,y+.559*r,z,.844*r,.8*r,.018*r,24);
    horizontal(g,umber,x,y+.567*r,z,.843*r,.012*r,24)
  }
  function brushes(g,x,z,y=.9){
    ao(g,x,y,z,.335);
    C(g,leg,x,y+.096,z,.077,.068,.192);
    horizontal(g,bronze,x,y+.18,z,.077,.006);
    for(let n=0;n<6;n++){
      const u=n-2.5;
      R(g,n%2?blackwood:oak,[x+u*.011,y+.12,z],[x+u*.05,y+.435-.05*Math.cos(n*2),z+Math.sin(n*3)*.075],.008);
    }
  }
  function candle(g,x,z,h=.1){
    ao(g,x,.9,z,.291);
    C(g,bronze,x,.918,z,.059,.079,.036);
    C(g,crimson,x,.936+h/2,z,.029,.034,h);
    for(let i=0;i<4;i++){
      const a=i*1.846,L=h*(.08+.23*Math.abs(Math.cos(a)));
      F(g,crimson,x+.029*Math.sin(a),.935+h-L,z+.029*Math.cos(a),.004,L,.004,7)
    }
    C(g,steel,x,.943+h,z,.003,.003,.017,6);
    F(g,milk,x,.982+h,z,.014,.043,.014,8);
    glow(g,x,.981+h,z,.46,'#ff9939',.54);
  }
  // Tight endgrain and polish belong to the counter tops only. The broad
  // facade planks keep the rougher relief used by the surrounding buildings.
  const topBoards=[oak,chestnut].map((m,i)=>{
    const q=m.clone();q.roughness=i?.681:.628;q.normalScale.setScalar(.38);
    q.bumpScale=.0009;return q
  });
  function counter(g,dining=false){
    const y=dining?.777:.9;
    for(const a of sides)for(const b of sides){
      const x=a*1.643,z=-4.95+b*.371;
      ao(g,x,0,z,.5);
      B(g,leg,x,(y-.071)/2,z,.102,y-.071,.102);
      B(g,bronze,x,.041,z,.105,.079,.105);
      B(g,oak,x,y-.145,z,.124,.065,.124);
    }
    if(!dining) {
      B(g,blackwood,0,.412,-4.96,3.35,.78,.792);
      for(let j=-2;j<=2;j++){
        const x=.64*j;
        B(g,j%2?plank:leg,x,.408,-4.551,.602,.501,.036);
        for(const a of sides){
          B(g,chestnut,x+.302*a,.406,-4.528,.032,.543,.054);
          B(g,oak,x,.408+.253*a,-4.528,.58,.021,.054);
          C(g,bronze,x+.302*a,.407+.223*a,-4.495,.009,.009,.013,8).rotation.x=PI/2;
        }
      }
      B(g,chestnut,0,.111,-4.535,3.29,.09,.085);
    }else for(const s of sides){
      B(g,chestnut,0,.191,-4.95+s*.371,3.24,.054,.059);
      B(g,oak,s*1.643,.224,-4.95,.052,.062,.74);
    }
    for(const s of sides){
      B(g,chestnut,0,y-.141,-4.95+s*.37,3.26,.143,.085);
      B(g,oak,0,y-.192,-4.95+s*.41,3.23,.014,.018);
      B(g,leg,s*1.642,y-.141,-4.95,.088,.143,.75);
    }
    // Six-millimetre roundover. Split the box along each tangent before
    // projecting the corners. Use continuous plank-scale grain on the top.
    for(let j=-1;j<=1;j++){
      const geo=new T.BoxGeometry(3.59,.074,.301,3,3,3);
      const {position:p,normal:n,uv}=geo.attributes;
      const half=[1.795,.037,.1505],radius=.006;
      for(let i=0;i<p.count;i++){
        const q=[p.getX(i),p.getY(i),p.getZ(i)],d=q.map((v,a)=>Math.abs(v)>half[a]*.8?Math.sign(v):0);
        const length=Math.hypot(...d),u=q.map((v,a)=>Math.sign(v)*(half[a]-radius)+d[a]*radius/length);
        const faceY=n.getY(i),end=n.getX(i);
        p.setXYZ(i,...u);n.setXYZ(i,...d.map(v=>v/length));
        uv.setXY(i,(end?u[2]:u[0])*.61+j*.163,(faceY?-u[2]:u[1])*.96+.49+j*.317);
      }
      add(g,topBoards[j===0?1:0],geo,0,y-.037,-4.95+j*.303);
    }
    for(const s of sides)B(g,chestnut,0,y-.045,-4.95+s*.464,3.6,.059,.019);
    B(g,bronze,0,y-.043,-4.475,3.5,.009,.005);
  }
  // Wall of individually framed pigeonholes. Recessed handle plates and label slips.
  function cabinet(g,x,cols,rows,step){
    const w=step*cols,h=.224*rows;
    B(g,blackwood,x,.508+h*.5,-7.235,w+.082,h+.068,.432);
    B(g,chestnut,x,.25,-7.23,w+.08,.5,.46);
    for(let i=0;i<cols;i++)for(let j=0;j<rows;j++){
      const u=x+(i-(cols-1)/2)*step,v=.62+j*.224,serial=i+cols*j;
      const seed=Math.floor(9731*Math.abs(Math.sin(serial*17.391+x*5.736+.19)))%203;
      const drawer=group(g,u,v,seed===20?.043:seed%15===1?.008:0);
      B(drawer,seed%5===0?leg:chestnut,0,0,-6.986,step-.017,.208,.073);
      B(drawer,bronze,0,-.023,-6.939,.052,.036,.022);
      if(seed%5!==1){
        const pull=ring(drawer,bronze,0,-.047,-6.922,.021,.003,10);
        pull.rotation.x=-.14-(seed%6)*.029;
      }
      if(seed%13!==0&&seed%4!==3)B(drawer,ink,-.008,.028,-6.941,.017+seed%7*.006,.006,.003);
      if(seed%13!==0)B(drawer,serial%7?paper:flax,0,.029,-6.947,.087,.033,.008);
      if(seed%14===1)B(drawer,paper,.051,-.067,-6.921,.051,.084,.006).rotation.z=.21;
    }
    B(g,oak,x,.535+h,-7.215,w+.124,.064,.504);
  }
  function shelf(g,x,count,width=1){
    B(g,blackwood,x,1.39,-7.412,width,2.78,.075);
    for(const s of sides)B(g,leg,x+s*(width-.046)*.5,1.39,-7.22,.046,2.78,.424);
    for(let i=0;i<=count;i++){
      const y=.295+2.4*i/count;
      B(g,oak,x,y-.022,-7.22,width,.044,.42);
      if(i===count)break;
      const num=Math.floor(width/.282);
      for(let j=0;j<num;j++){
        const seed=i*13+j*7+Math.abs(Math.round(x*237))+Math.floor(g.position.x*1.2);
        const u=x+(j-(num-1)/2)*width/num+.018*Math.sin(seed);
        if(seed%5===2){
          if(seed%3===0||width/num<.314)continue;
          bundle(g,u,y,-7.195,Math.sin(seed)*.134,seed%2?cloth:umber);continue;
        }
        if(seed%3===1&&i%2===0){
          B(g,chestnut,u,y+.107,-7.19,.218,.214,.197);
          B(g,bronze,u,y+.149,-7.088,.045,.05,.01);
          B(g,oak,u,y+.197,-7.185,.229,.045,.21);
        }else if(seed%4===1){
          for(let l=0;l<2+seed%3;l++)C(g,glaze,u,y+l*.027+.031,-7.182,.096,.055,.062,10);
        }else pot(g,u,y,-7.165,.071+(seed%5)*.01,.132+seed%6*.037,[ink,glaze,cobalt,blackwood][seed%4]);
      }
    }
  }
  function pendant(g,kind){
    const z=-5.1;
    R(g,steel,[0,3.2,z],[0,2.386,z],.011);
    C(g,bronze,0,2.377,z,.039,.058,.09);
    if(kind==='fan'){
      C(g,bronze,0,2.277,z,.05,.231,.124,22);
      C(g,flame,0,2.214,z,.223,.223,.009,22);
    }else{
      F(g,flame,0,2.247,z,.211,.131,.211,16);
      for(let i=0;i<3;i++)horizontal(g,bronze,0,2.245+.086*(i-1),z,i===1?.211:.159,.005);
      for(let i=0;i<4;i++){
        const rib=ring(g,bronze,0,2.247,z,.214,.004,20);
        rib.scale.y*=.618;rib.rotation.y=i*PI/4;
      }
      horizontal(g,brass,0,2.145,z,.127,.013);
    }
    F(g,milk,0,2.193,z,.067,.075,.067,12);
    glow(g,0,2.158,z,.93,'#ffad55',.32);
  }
  function stand(g,x,z,title,w=.42,h=.22){
    ao(g,x,.9,z,.44,.233);
    B(g,blackwood,x,.933,z,.25,.066,.165);
    B(g,leg,x,1.22,z,.036,.58,.035);
    B(g,chestnut,x,1.393,z+.03,w+.038,h+.048,.047);
    B(g,flax,x,1.393,z+.056,w,h,.009);
    for(const a of sides)for(const b of sides)F(g,bronze,x+a*w*.47,1.393+b*h*.433,z+.061,.005,.005,.003,6);
    label(g,title,x,1.393,z+.062,w*.86,h*.76,'#3a2518');
  }
  const shops=[0,7,14,21,28].map((x,i)=>{
    const g=group(root,x,0,0);g.name=['渡口票亭','旧饭桌','卖梦婆婆','秤铺','记忆当铺'][i];
    counter(g,i===1);pendant(g,i===4||i===0?'fan':'silk');
    return g;
  });
  const [dock,food,dream,scale,pawn]=shops;
  // 06-02, 06-06, 06-07. Same six rows persist through the shutter sequence.
  function tickets(g){
    cabinet(g,-.97,6,8,.339);shelf(g,1.13,5,1.59);
    stand(g,-1.165,-5.185,'十币一票',.586,.226);
    brushes(g,.81,-5.028);candle(g,-.695,-5.071,.197);
    const d=group(g,0,.9,-4.794);
    ao(d,0,0,0,1.23,.604);ao(d,.516,0,.012,.354);ao(d,-.899,0,.176,.15);
    B(d,cloth,0,.015,0,.738,.029,.456);
    for(const s of sides){
      B(d,paper,s*.174,.036,0,.339,.032,.428);
      for(let i=0;i<3;i++)B(d,flax,s*.174,.025+i*.008,.213,.338,.0011,.003);
    }
    const register=print(1280,768,(c,s,inkStep)=>{
      fibre(c,1280,768);
      const names=s.names||[];
      for(let i=0;i<2;i++){
        const x=i*640;
        c.strokeStyle='#9f503e';c.lineWidth=4;c.strokeRect(x+22,25,595,708);
        c.lineWidth=2;c.strokeRect(x+31,34,577,690);
        lettering(c,56);c.fillText(i?'渡 口 票 簿':'双 印 清 账',x+320,98);
        c.fillRect(x+48,160,544,3);
      }
      for(let j=0;j<6;j++){
        c.fillStyle='#a34e37';c.fillRect(691,247+j*87,536,1.6);
        lettering(c,31);c.fillText('壹贰叁肆伍陆'[j],728,208+j*87);
        if(names[j]){
          const fresh=j===names.length-1&&inkStep<10;
          c.save();
          if(fresh){
            c.beginPath();c.rect(790,166+j*87,35+30*inkStep,82);c.clip()
          }
          c.translate(948,204+j*87);c.rotate(.034*Math.sin(j*3.8+.5));
          lettering(c,55,'#174a71');c.fillText(names[j].split('').join(' '),0,0);c.restore();
          if(!fresh)seal(c,1153,205+j*87,'登',23);
          if(!fresh&&j===5){
            c.fillStyle='#143c67';c.beginPath();c.ellipse(1054,635,6,4,.37,0,TAU);c.fill();
            c.fillStyle='#dce9f5';c.fillRect(1051,633,2,1)
          }
        }else if(s.closed){
          c.fillStyle='#8f3a2b';c.fillRect(792,202+j*87,344,5);
        }
      }
      ['借物','承诺'].forEach((name,i)=>{
        const x=193+i*251,val=[s.loan,s.promise][i]||0;
        lettering(c,44);c.fillText(name,x,233);
        for(let j=0;j<2;j++){
          c.strokeStyle='#8c663c';c.lineWidth=1.4;
          c.strokeRect(x-43,316+j*140,86,86);
          if(val>j)seal(c,x,359+j*140,j?'乙':'甲',37);
        }
        if(val===3)seal(c,x,627,'清',40);
        else{lettering(c,30);c.fillText(['未立','待印','未清'][val],x,627)}
      });
      const shade=c.createLinearGradient(600,0,680,0);
      shade.addColorStop(0,'#53321a00');shade.addColorStop(.5,'#462514ad');shade.addColorStop(1,'#53321a00');
      c.fillStyle=shade;c.fillRect(600,0,80,768);
    });
    register.update({},10);
    const leaves=leaf(36,16,(u,v)=>{
      const x=u-.5,edge=Math.abs(x)*2,y=v-.5;
      const curl=.006*Math.pow(edge,9)*(.4+.6*Math.cos(y*4+x*2));
      const dent=.006*Math.exp(-Math.abs(x)*76);
      const wave=.0004*Math.sin(u*24+v*5)+.00037*Math.cos(31*v-u);
      return [.69*x+edge**6*.0018*Math.sin(26*v),-.424*y+.0013*Math.cos(34*u)*y*2,curl+wave-dent]
    });
    add(d,register.material,leaves,0,.0537,0).rotation.x=-PI/2;
    // Waxed thread returns through pairs of holes. Raised endpaper and a
    // fraying place ribbon run out of the book towards its owner.
    for(let j=-2;j<=2;j++)for(let i=0;i<2;i++){
      const z=j*.072+(i?-.009:.009);
      R(d,rush,[-.008,.053,z-.007],[.008,.053,z+.007],.0015,5);
      for(const side of sides)F(d,ink,.008*side,.053,z+.007*side,.0024,.001,.0026,6)
    }
    for(const side of sides){
      for(let j=0;j<5;j++){
        const x=side*(.344+.0005*Math.sin(j)),y=.028+.005*j;
        B(d,j%3===1?flax:paper,x,y,0,.002,.0025,.427-.002*j)
      }
      B(d,bronze,.352*side,.031,.202,.022,.002,.03)
    }
    const ribbon=mat('#813932',.89,0,'cloth');
    R(d,ribbon,[-.235,.034,.214],[-.235,.003,.263],.007,5);
    B(d,ribbon,-.235,.002,.298,.015,.002,.072);
    for(let j=0;j<5;j++)R(d,ribbon,[-.241+j*.003,.002,.331],[-.2415+j*.003,.002,.343+.003*Math.sin(j)],.001,4);
    // Thinned blue ink reflects a lantern differently from the stone.
    C(d,mat('#102840',.09,.07),.516,.056,.012,.064,.064,.002,28);
    horizontal(d,cobalt,.516,.057,.012,.063,.0014);
    for(let j=0;j<6;j++)F(d,cobalt,.374+j*.011,.0016,.048+.051*Math.sin(j*2.5),.002+j*.0008,.0015,.003+j*.00055,7);
    // Separate blue inkstone, capped seal and tipped brush.
    C(d,ink,.516,.026,.012,.087,.08,.052,20);
    horizontal(d,bronze,.516,.049,.012,.085,.005);
    C(d,cobalt,.516,.053,.012,.066,.066,.002,20);
    const resting=live(d,0,0,0);
    R(resting,oak,[.662,.065,-.084],[.416,.065,.144],.012);
    R(resting,brass,[.433,.065,.128],[.416,.065,.144],.0128);
    R(resting,cobalt,[.416,.065,.144],[.399,.065,.158],.008);
    R(resting,ink,[.399,.065,.158],[.388,.064,.166],.0045);
    R(resting,bronze,[.659,.065,-.081],[.666,.065,-.088],.013);
    B(d,crimson,-.899,.02,.176,.061,.04,.061);
    F(d,bronze,-.899,.057,.176,.027,.033,.027);
    for(let i=0;i<3;i++){
      const u=1.04+i*.215;
      B(g,cloth,u,.937,-4.79,.19,.074,.286);
      B(g,paper,u,.979,-4.79,.178,.011,.261);
      B(g,crimson,u,.986,-4.79,.016,.006,.264);
    }
    let prior;
    return s=>{
      resting.visible=s.hidePeople||(s.greeting==null||s.greeting>=2.97)&&!(s.pose>=0&&s.actionTime<1.2&&['joint','sign'].includes(s.action));
      const stroke=(s.action==='joint'||s.action==='sign')&&!s.hidePeople&&s.pose>=0?
        Math.min(10,Math.floor(s.actionTime*9.1)):10;
      const state=[s.names?.join(),s.loan,s.promise,s.closed,stroke].join('/');
      if(prior!==state){register.update(s,stroke);prior=state}
    };
  }
  const book=tickets(dock);
  // 06-03. Legs and back rails stay within a 48 cm square in both positions.
  function oldChair(x){
    const g=live(food,x-7,0,-3.48);
    for(const a of sides){
      for(const b of sides){
        B(g,leg,a*.192,b===1?.415:.21,b*.19,.038,b===1?.83:.42,.038);
        ao(g,a*.192,0,b*.19,.225);
      }
      B(g,chestnut,0,.123,.19*a,.385,.03,.03);
      B(g,chestnut,.192*a,.166,0,.03,.028,.376);
      B(g,oak,0,.431,.085*a,.462,.048,.167);
      B(g,blackwood,0,.778+.049*a,.19,.433,.045,.046);
    }
    B(g,chestnut,0,.592,.19,.092,.281,.025);
    ao(g,0,0,0,.78,.78);
    return g;
  }
  const chairs=[5.22,5.96,8.18].map(oldChair);
  shelf(food,-1.072,5,1.92);shelf(food,1.12,4,1.83);
  stains(food,-.62,.777,-4.84,1.13,.082);
  stains(food,1.15,.777,-4.949,1.04,-.32);
  // One place still laid, the other two being cleared. Cups remain on
  // their saucers instead of repeating the same settings along the table.
  for(let i=0;i<3;i++){
    const x=[-1.20,-.16,.91][i],z=[-4.84,-4.905,-4.788][i];
    const place=group(food,x,.777,z);place.rotation.y=[-.067,.102,-.18][i];
    if(i!==1){
      B(place,i?cloth:flax,0,.002,0,.653,.004,.38);
      for(const a of sides)B(place,rush,a*.292,.004,0,.009,.001,.38)
    }
    const floor=i===1?0:.004;
    bowl(place,0,floor,0,.111,i===2?glaze:china);
    if(i===1)bowl(place,.008,.052,0,.103,glaze);
    if(i!==1){
      B(place,celadon,.186,.013,.059,.059,.018,.016);
      for(const d of sides)B(place,chestnut,.186+.01*d,.018,-.009,.008,.008,.258).rotation.x=-.12
    }
    if(i!==2)teaCup(place,-.207,floor,-.098,.067,i?celadon:china)
  }
  // A folded and often re-opened inventory from the former dining hall.
  // Each loose sheet is lifted slightly at its handled corners.
  const scraps=group(food,.289,.777,-4.793);
  const inventory=print(420,270,c=>{
    fibre(c,420,270);
    lettering(c,22,'#4e3422');c.fillText('旧 物 单',210,39);
    c.strokeStyle='#925634';c.lineWidth=2;c.strokeRect(18,14,380,237);
    const lines=['饭 桌     壹 张','木 椅     叁 张','茶 壶     壹 把'];
    for(let j=0;j<3;j++){
      lettering(c,20,'#543d2c');c.fillText(lines[j],162,93+j*52);
      c.fillStyle='#8b5f38';c.fillRect(42,114+j*52,325,1)
    }
    seal(c,315,190,'旧',28)
  });
  inventory.update();ao(scraps,0,0,0,.548,.315);
  for(let j=0;j<4;j++){
    const geo=leaf(14,9,(u,v)=>{
      const fold=.0044*Math.exp(-Math.abs(u-.5)*38);
      const edge=(2*u-1)**8*(.0056+.0049*Math.sin(v*8+u*4));
      return [(.418+.002*Math.cos(v*57))*(u-.5),.25*(.5-v),edge+fold+.0023*Math.cos(8*v)]
    });
    const page=add(scraps,j===3?inventory.material:j===2?flax:paper,geo,.009*(j-1),.0032+.002*j,.005*j);
    page.rotation.set(-PI/2,0,[.05,-.12,.09,-.066][j])
  }
  bundle(food,-.809,.777,-5.211,-.105,flax);
  spool(food,-1.566,.777,-5.216);
  pot(food,-.511,.777,-5.243,.075,.142,umber);
  teaCup(food,1.462,.777,-4.749,.066);
  B(food,oak,.511,.81,-5.17,.43,.066,.215);
  for(let j=0;j<3;j++)pot(food,.37+j*.141,.843,-5.166,.057,.125+j*.039,[ink,crimson,cobalt][j]);
  pot(food,1.465,.777,-5.059,.139,.302,ink);
  F(food,ink,1.465,1.081,-5.059,.088,.036,.088);F(food,bronze,1.465,1.124,-5.059,.019,.022,.019);
  // Bent wicker bail and a poured spout on the table's tea urn.
  const bail=add(food,rush,new T.TorusGeometry(.129,.008,6,22,PI),1.465,1.037,-5.059);
  bail.scale.y=1.44;
  for(const d of sides)F(food,bronze,1.465+d*.126,1.038,-5.059,.019,.022,.019,8);
  R(food,ink,[1.465,.936,-4.96],[1.456,1.047,-4.857],.022);
  horizontal(food,bronze,1.456,1.047,-4.857,.023,.003);
  // Glass has a thick rolled lip and a second, offset liquid meniscus. Do not
  // use a second scene render or a fixed camera-facing plate for the memory.
  const glass=new T.MeshStandardMaterial({
    color:'#577772',roughness:.117,metalness:.35,transparent:true,opacity:.057,
    depthWrite:false,side:T.DoubleSide
  });
  glass.forceSinglePass=true;
  glass.onBeforeCompile=shader=>{
    // Keep the centre clear. Edge reflectance tracks the viewer even in the
    // motion pass where screen-space refraction would need a second render.
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      float grazing=pow(1.-abs(dot(normal,normalize(vViewPosition))),2.);
      diffuseColor.a+=.245*grazing;
      outgoingLight+=vec3(.026,.061,.068)*grazing;
      diffuseColor.a+=min(.43,dot(outgoingLight,vec3(.13,.17,.09)));
      #include <opaque_fragment>
    `);
  };
  const rim=new T.MeshStandardMaterial({color:'#547270',roughness:.123,metalness:.57});
  const liquids=['#396a66','#74401c','#294c51'].map(color=>new T.MeshStandardMaterial({
    color,roughness:.14,metalness:.18,transparent:true,opacity:.235,depthWrite:false
  }));
  const reflected=['#efc187','#adddeb','#f2e2b8'].map((color,i)=>new T.MeshBasicMaterial({
    color,transparent:true,opacity:[.58,.45,.22][i],depthWrite:false,side:T.DoubleSide
  }));
  // Narrow broken strips follow the curved shoulder and heel of each vessel.
  // They suggest the river and hanging lanterns in the software renderer too.
  function glints(jar,r,h,a){
    for(const [i,angle,spread,start,stop] of [
      [1,-1.26+a,.052,.07,.721],[0,.78+a,.031,.364,.796],
      [2,1.42+a,.079,.082,.737],[2,.13+a,.074,.71,.806],
      [0,-.69+a,.061,.697,.792],[1,-1.066+a,.383,.068,.091],
      [2,.89+a,.083,.107,.632],[1,-.93+a,.012,.102,.454]
    ]){
      const geo=new T.PlaneGeometry(1,1,1,16),p=geo.attributes.position;
      for(let t=0;t<p.count;t++){
        const v=.5+p.getY(t),y=start+(stop-start)*v;
        const d=r*(y<.684?1.008:y<.716?1.008-(y-.684)*.9375:
          y<.75?.978-(y-.716)*1.765:.918-(y-.750)*4.5375);
        const b=angle+.032*Math.sin(y*7)+spread*p.getX(t)*Math.sin(PI*v)**.47;
        p.setXYZ(t,d*Math.sin(b),y*h,d*Math.cos(b))
      }
      const q=add(jar,reflected[i],geo,0,0,0);q.renderOrder=3;
    }
  }
  // The two fragments are cast in smoked amber and moonlit jade. Tinted
  // knuckles and a grazing highlight remain readable through the jar.
  function trace(color,light){
    const m=new T.MeshStandardMaterial({color,roughness:.33,metalness:.18,vertexColors:true,
      emissive:light,emissiveIntensity:.32});
    m.onBeforeCompile=g=>{
      g.fragmentShader=g.fragmentShader.replace('#include <opaque_fragment>',`
        float rim=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),2.8);
        outgoingLight+=rim*(.53*diffuseColor.rgb+.095);
        #include <opaque_fragment>
      `);
    };
    return m
  }
  const mint=trace(0x789995,0x2e6973),amber=trace(0xd39369,0xad5032);
  function glassJar(g,x,y,z,r,h,hero=false,serial=0){
    const jar=group(g,x,y,z);
    ao(jar,0,0,0,r*3);
    const points=[[.02,0],[.74,0],[.91,.018],[.995,.075],[1,.684],[.97,.716],
      [.91,.75],[.547,.83],[.543,.884],[.613,.897],[.61,.929],[.571,.946],
      [.514,.94],[.493,.911],[.492,.825],[.883,.722],[.939,.68],[.943,.07],[.86,.051]];
    const shape=new T.LatheGeometry(points.map(([a,b])=>new T.Vector2(a*r,b*h)),hero?42:26);
    const skin=add(jar,glass,shape,0,0,0);skin.renderOrder=1;
    glints(jar,r,h,.12*Math.sin(serial*2.1));
    horizontal(jar,rim,0,h*.913,0,r*.594,.003);
    horizontal(jar,rim,0,h*.032,0,r*.895,.0025,28);
    // Partial highlights on the rolled rim. Filtered glass colour stays on
    // the remaining circumference instead of outlining the whole jar.
    for(const [i,v,radius,start,span] of [
      [0,.938,.567,-.89,1.12],[1,.072,.988,1.145,1.41],[1,.718,.976,.046,.813]
    ]){
      const arc=add(jar,reflected[i],new T.TorusGeometry(r*radius,r*.012,4,16,span),0,v*h,0);
      arc.rotation.set(PI/2,0,start);arc.renderOrder=3
    }
    horizontal(jar,bronze,0,h*.868,0,r*.561,.004);
    if(!hero){
      const fill=[.24,.41,.32,.16,.48,.285][serial];
      const fluid=C(jar,liquids[serial%3],0,h*(.055+fill*.5),0,r*.94,r*.925,h*fill,24);
      fluid.renderOrder=2;
      horizontal(jar,rim,0,h*(.055+fill),0,r*.941,.00145,28);
      const cap=serial%2?rush:umber;
      C(jar,cap,0,h*.966,0,r*.567,r*.642,.084*h);
      C(jar,cap,0,h*.916,0,r*.702,r*.761,.099*h,11);
      for(let n=0;n<3;n++)horizontal(jar,rush,0,.896*h+n*.006,0,r*.744,.0035,16);
      R(jar,rush,[r*.22,.908*h,r*.712],[r*.36,.709*h,r*.991],.0026);
      R(jar,rush,[r*.36,.709*h,r*.991],[r*.397,.59*h,r*.985],.0025);
      if(serial===2||serial===3)glow(jar,0,h*.176,0,r*1.58,'#8dcfbe',.17);
    }
    return jar;
  }
  function drape(g,x,y,z,w,h,m){
    const geo=new T.PlaneGeometry(w,h,68,8);
    const p=geo.attributes.position;
    for(let i=0;i<p.count;i++){
      const a=p.getX(i),v=(.5-p.getY(i)/h);
      p.setZ(i,(.006+.009*v)*Math.cos(24*a)+.006*Math.sin(8*a+v*1.4));
      p.setY(i,p.getY(i)-v*(.049*Math.sin(3.65*a)+.017*Math.cos(15*a)+.006*Math.sin(23.7*a)));
    }
    geo.computeVertexNormals();return add(g,m,geo,x,y,z);
  }
  shelf(dream,-1.264,5,1.63);shelf(dream,1.264,5,1.63);
  B(dream,cloth,0,.904,-4.93,3.512,.008,.986);
  drape(dream,0,.591,-4.45,3.512,.633,cloth);
  drape(dream,0,2.914,-5.657,4.512,.556,flax);
  stand(dream,.893,-5.176,'补 梦');
  for(const [i,x,z,r,h] of [
    [0,-1.368,-4.931,.145,.395],[1,-1.046,-4.773,.116,.249],
    [2,-.75,-4.731,.108,.265],[3,-.534,-5.026,.128,.444],
    [4,.657,-4.723,.078,.197],[5,1.041,-4.829,.129,.328]
  ]){
    const j=glassJar(dream,x,.908,z,r,h,false,i);
    if(i%3===0){
      B(j,flax,r*.4,h*.71,r*.925,.062,.087,.004).rotation.set(-.3,.29,.245);
      B(j,crimson,r*.4,h*.69,r*.976,.021,.022,.004).rotation.set(-.3,.29,.245);
    }
  }
  brushes(dream,1.49,-5.151,.908);
  bundle(dream,1.456,.908,-4.741,-.147);
  spool(dream,1.279,.908,-4.963);
  pot(dream,-1.556,.908,-5.206,.086,.175,umber);
  pot(dream,-.885,.908,-5.154,.101,.171,celadon);
  teaCup(dream,.504,.908,-5.154,.076,ink);
  // Hand-stitched hem and short, uneven tassels along the visitor side.
  for(let i=0;i<70;i++){
    const x=(i-34.5)*.0494;
    const z=-4.45+.015*Math.cos(24*x)+.006*Math.sin(8*x+1.4);
    const y=.2745-.049*Math.sin(3.65*x)-.017*Math.cos(15*x)-.006*Math.sin(23.7*x);
    R(dream,rush,[x,y+.015,z+.004],[x+.022,y+.015,z+.004],.0018,5);
    if(i%5===2)R(dream,cloth,[x,y+.004,z],[x+.008,y-.027-.011*Math.sin(i),z+.008],.003,5)
  }
  const meal=group(dream,0,.908,-4.824);
  ao(meal,0,0,0,.71,.606);
  C(meal,oak,0,.009,0,.285,.267,.018,22);horizontal(meal,bronze,0,.022,0,.277,.006);
  bowl(meal,0,.018,0,.146);
  F(meal,china,0,.122,0,.131,.056,.131,16);
  for(let i=0;i<32;i++){
    const a=2.39996*i,r=.111*Math.sqrt(i/32);
    F(meal,paper,r*Math.cos(a),.177-r*r*2,Math.sin(a)*r,.011,.005,.005,6).rotation.y=-a;
  }
  for(const s of sides)R(meal,blackwood,[.167,0.029,-.153+.014*s],[.237,.029,.13+.014*s],.0055);
  const steam=live(meal,0,.17,0), vapor=[];
  const bite=live(meal,0,.18,0);k.bite=bite;
  for(const d of sides)R(bite,oak,[d*.012,0,0],[d*.029,.133,-.293],.005);
  for(let j=0;j<15;j++)F(bite,paper,.017*Math.cos(2.1*j),.004*(j-7),.012*Math.sin(5.7*j),.011,.006,.006,6);
  const fineSteam=live(meal,0,.188,0);
  for(let layer=0;layer<3;layer++){
    const sheet=new T.PlaneGeometry(.12,.395,6,16),points=sheet.attributes.position;
    const clothMist=print(144,272,c=>{
      for(let j=0;j<272;j++){
       const u=1-j/272,alpha=Math.sin(PI*u)*.24;
       const a=72+18*Math.sin(u*7+layer*3),l=9+36*u;
       const gr=c.createLinearGradient(a-l,0,a+l,0);
       gr.addColorStop(0,'#fff9ef00');gr.addColorStop(.48,'rgba(255,249,239,'+alpha+')');gr.addColorStop(1,'#fff9ef00');
       c.fillStyle=gr;c.fillRect(0,j,144,1)
      }
    });clothMist.update();
    const mt=new T.MeshBasicMaterial({map:clothMist.material.map,transparent:true,opacity:.61,side:T.DoubleSide,depthWrite:false});
    const o=add(fineSteam,mt,sheet,(layer-1)*.044,.192,.019*layer);
    o.userData.pointData=points.array.slice()
  }
  for(let i=0;i<9;i++){
    const w=glow(steam,0,0,0,.2,'#ffe9cd',.22);
    w.material.blending=T.NormalBlending;
    vapor.push(w);
  }
  // 06-08..10. Pivot centre is 1.62 m above the walk plane. Pan and
  // sliding poise hang in world gravity as the live beam pitches.
  cabinet(scale,-1.133,5,9,.352);shelf(scale,1.396,5,1.084);
  stand(scale,1.451,-5.184,'招工 · 看秤',.569,.203);
  candle(scale,-1.397,-4.962,.215);
  brushes(scale,-1.621,-5.136);
  // Work at the scale stays between the fish tray, grip, timer and drawer.
  // String and spare packing cloth sit behind the envelope swept by the pan.
  stains(scale,-1.061,.9,-4.878,1.125,.18);
  stains(scale,.904,.9,-4.903,1.174,-.154);
  bundle(scale,-1.037,.9,-5.178,-.059,flax);
  spool(scale,-.76,.9,-5.17);
  pot(scale,-1.097,.9,-4.821,.087,.158,celadon);
  teaCup(scale,-1.532,.9,-4.684,.074,ink);
  pot(scale,1.477,.9,-4.835,.117,.236,umber);
  pot(scale,1.288,.9,-4.649,.058,.086,glaze);
  for(let i=0;i<4;i++){
    const x=-.605+i*.098,r=.039-.0036*i,h=.072-.008*i;
    C(scale,bronze,x,.9+h/2,-5.214,r*.54,r,h,10);
    F(scale,brass,x,.904+h,-5.214,r*.29,r*.34,r*.28,8)
  }
  const metal=mat('#a28858',.3,.59,'bronze');
  const frame=group(scale,0,.9,-4.69);
  ao(frame,0,0,-.184,.64,.592);
  C(frame,bronze,0,.021,-.184,.137,.182,.042,20);
  C(frame,brass,0,.064,-.184,.054,.091,.061,20);
  C(frame,bronze,0,.539,-.184,.019,.039,.926);
  F(frame,brass,0,1.026,-.184,.043,.066,.043);
  R(frame,bronze,[0,.72,-.214],[0,.72,.053],.019);
  R(frame,bronze,[0,1.001,-.182],[0,1.001,0],.01);
  ring(frame,brass,0,.965,0,.034,.008);
  R(frame,steel,[0,.941,0],[0,.742,0],.008);
  const beam=live(frame,0,.72,0);
  R(beam,blackwood,[-.674,0,0],[.847,0,0],.021,12);
  ring(beam,brass,0,0,.027,.039,.0095);
  F(beam,brass,0,0,.039,.025,.025,.016);
  function grip(g,y,base){
    R(g,brass,[0,y,base],[0,y,.163],.013);
    R(g,chestnut,[0,y,.147],[0,y,.257],.021,12);
    for(const z of [.149,.252])R(g,brass,[0,y,z],[0,y,z+.008],.024,12);
  }
  grip(beam,0,.03);k.beamGrip=beam;
  for(const x of [-.658,-.586,.818]){
    R(beam,metal,[x-.02,0,0],[x+.02,0,0],.027,12);
  }
  for(let i=0;i<28;i++){
    const x=.094+i*.0252;B(beam,brass,x,0,.0208,.004,i%5===0?.034:.018,.003);
  }
  const basket=live(beam,-.562,-.021,0),weight=live(beam,.51,-.021,0);
  ring(basket,brass,0,0,0,.034,.007);
  // Side hangers leave a front opening wide enough for the 37 cm insert.
  R(basket,bronze,[-.235,-.033,0],[.235,-.033,0],.009);
  for(const a of [-1,1]){
    R(basket,bronze,[a*.231,-.033,0],[a*.231,-.288,0],.006);
    for(const b of [-1,1])R(basket,bronze,[a*.231,-.288,0],[a*.212,-.486,b*.119],.005);
    F(basket,brass,a*.231,-.033,0,.016,.016,.016);
  }
  basket.name='秤铺 · 铜盘';
  C(basket,bronze,0,-.529,0,.247,.156,.087,24);
  horizontal(basket,brass,0,-.485,0,.248,.009,24);
  // Wet wicker carrier nests inside the pan. The fish are individual
  // bodies with scales, a dark lateral line, a lighter belly and forked fins.
  const fish=live(basket,0,-.486,0);fish.name='秤铺 · 藤篮';
  C(fish,chestnut,0,.009,0,.158,.151,.018,22);
  for(let i=0;i<7;i++)horizontal(fish,i%3===1?rush:umber,0,.012+.009*i,0,.153+i*.0044,.005,26);
  horizontal(fish,rush,0,.072,0,.183,.008,28);
  for(let j=0;j<29;j++){
    const t=TAU*j/29,sn=Math.sin(t),cs=Math.cos(t);
    R(fish,oak,[sn*.155,.007,cs*.155],[sn*.187,.073,cs*.187],.0032,5)
  }
  const scales=print(384,256,c=>{
    c.fillStyle='#eceee6';c.fillRect(0,0,384,256);
    for(let r=0;r<20;r++)for(let j=0;j<32;j++){
      const a=12*j+(r%2)*6,b=13*r;
      c.strokeStyle='#14333655';c.lineWidth=1.7;
      c.beginPath();c.arc(a,b,7,-1.17,1.17);c.stroke();
      c.strokeStyle='#ffffffc3';c.lineWidth=2;
      c.beginPath();c.arc(a,b,5,-1.1,.12);c.stroke()
    }
  });scales.update();
  Object.assign(scales.material,{vertexColors:true,roughness:.158,metalness:.31});
  const fin=mat('#58605a',.24,.31),spine=mat('#81897c',.31,.27);
  fin.side=T.DoubleSide;
  function carveFish(){
    const geo=new T.BufferGeometry(),points=[],uv=[],pigment=[],tri=[];
    const rows=[[-.141,.001,.001,-.005],[-.134,.011,.009,-.003],[-.115,.022,.019,0],
      [-.083,.033,.026,.002],[-.071,.034,.028,.003],[-.064,.032,.026,.003],
      [-.061,.035,.027,.004],[-.028,.039,.031,.002],[.013,.035,.029,0],
      [.043,.027,.02,.001],[.068,.017,.012,.003],[.086,.009,.006,.003],[.107,.007,.002,.006]];
    for(const [i,[x,h,w,y]] of rows.entries())for(let j=0;j<=16;j++){
      const t=j*TAU/16,up=Math.cos(t),q=points.length/3;
      const curve=.008*Math.sin(x*23+1),l=(i===5?.54:1)*(.92+.08*Math.cos(i*8+2*j))*(j===4||j===12?.58:1);
      points.push(x,y+up*h,curve+Math.sin(t)*w);uv.push((x+.141)/.248,j/16);
      const c=new T.Color('#cbb991').lerp(new T.Color('#8caaae'),Math.max(0,1+up)*.5);
      c.lerp(new T.Color('#1b3938'),Math.max(0,up)*.94);
      pigment.push(c.r*l,c.g*l,c.b*l);
      if(i&&j)tri.push(q-18,q-17,q-1,q-1,q-17,q)
    }
    geo.setAttribute('position',new T.Float32BufferAttribute(points,3));
    geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    geo.setAttribute('color',new T.Float32BufferAttribute(pigment,3));
    geo.setIndex(tri);geo.computeVertexNormals();return geo
  }
  const carved=carveFish(),catchOfDay=[];
  for(let i=-1;i<=1;i++){
    const trout=live(fish,i*.006,.064+(i===0?.036:0),i*.076);
    trout.rotation.y=i*.158+(i===1?PI:0);trout.rotation.x=.67+i*.33;
    trout.name='湿鱼 '+(i+2);catchOfDay.push(trout);
    add(trout,scales.material,carved,0,0,0);
    for(const a of sides){
      F(trout,brass,-.11,.005,-.008+a*.017,.0068,.0068,.0035,7);
      F(trout,ink,-.11,.005,-.008+a*.02,.0049,.005,.0027,7);
      F(trout,china,-.111,.007,-.008+a*.022,.0016,.0016,.0015,6);
      F(trout,fin,-.034,-.012,a*.027,.028,.007,.0035,7).rotation.z=-.48;
      const lobe=leaf(4,1,(u,v)=>[.091+u*(.064-.028*v),.005+a*(.006*(1-v)+(.031-.036*v)*u),.005-.012*u]);
      add(trout,fin,lobe,0,0,0);
      for(let j=0;j<3;j++)R(trout,spine,[.09,.005+.004*a,.005],
        [.154-j*.012,.005+a*(.033-j*.015),-.007],.00095,4)
    }
    F(trout,fin,.004,.037,.006,.034,.012,.003,8).rotation.z=.21;
    weld(trout)
  }
  const wet=mat('#547579',.065,.23);
  const slosh=live(basket,0,0,0);
  for(let i=0;i<15;i++){
    const jitter=.016*Math.sin(86.21*i);
    F(slosh,wet,.19+.023*i,-.385-.006*i,.165+i*.031+jitter,.0027,.007,.003,6)
  }
  weld(slosh);
  ring(weight,brass,0,0,0,.033,.006);
  R(weight,bronze,[0,-.029,0],[0,-.256,0],.006);
  ring(weight,steel,0,-.272,0,.027,.008);
  C(weight,steel,0,-.371,0,.059,.096,.159,12);
  C(weight,brass,0,-.433,0,.095,.095,.014);
  C(weight,brass,0,-.307,0,.067,.067,.013);
  grip(weight,-.379,.052);k.weightGrip=weight;
  // Separate bulbs, neck and stream. The stream exists only after handoff.
  const timer=group(scale,1.092,.9,-4.771);
  ao(timer,0,0,0,.468);
  for(const y of [.017,.405]){
    C(timer,chestnut,0,y,0,.134,.134,.034,22);
    horizontal(timer,brass,0,y,0,.134,.005,22);
  }
  // Journal bearings are outside the envelope swept by the hourglass.
  // The bulb can flip about X without its lips passing through a post.
  for(const a of sides){
    const x=a*.121;
    C(timer,bronze,x,.211,0,.008,.008,.362,10);
    for(const y of [.046,.376,.211]){
      C(timer,brass,x,y,0,.012,.012,.016,10);
      F(timer,brass,x,y,0,.014,.015,.014,8)
    }
    R(timer,brass,[a*.006,.211,0],[a*.135,.211,0],.005,8)
  }
  const grains=mat('#edb560',.77,0,'paper'),bulb=live(timer,0,.211,0);
  bulb.name='翻转沙漏';
  // A common cross section controls both the blown glass and the sand
  // volume. Integrate radius squared, then invert the cumulative table.
  const heights=64,cap=.153;
  const radius=h=>.0028+.073*T.MathUtils.smoothstep(h,.001,.102)+.003*Math.sin(h*21);
  const area=[0],outline=[];
  for(let i=0;i<=heights;i++){
    const h=i*cap/heights;
    if(i)area.push(area[i-1]+.5*(radius(h)**2+radius(h-cap/heights)**2));
    if(i%4===0)outline.push([radius(h)+.003,h])
  }
  function heightFor(amount){
    const target=area[heights]*amount;
    let i=0;
    while(i<heights-1&&area[i+1]<target)i++;
    return cap*(i+(target-area[i])/(area[i+1]-area[i]))/heights
  }
  const bulbGeo=new T.LatheGeometry(outline.map(v=>new T.Vector2(...v)),24);
  for(const a of sides){
    const vessel=add(bulb,glass,bulbGeo,0,0,0);
    if(a<0)vessel.rotation.x=PI;
    vessel.renderOrder=1;
    C(bulb,oak,0,.158*a,0,.082,.082,.011,24);
    horizontal(bulb,brass,0,.152*a,0,.081,.004,24);
    horizontal(bulb,bronze,0,.164*a,0,.078,.0025,24);
    for(const side of sides){
      const highlight=leaf(1,16,(u,v)=>{
        const h=.005+.144*v,r=radius(h)+.0036;
        const t=side*(.73+.14*v)+(u-.5)*.076*Math.sin(PI*v);
        return [r*Math.sin(t),a*h,r*Math.cos(t)]
      });
      const o=add(bulb,reflected[side>0?0:1],highlight,0,0,0);o.renderOrder=2
    }
  }
  horizontal(bulb,brass,0,0,0,.0067,.0025);
  // The top surface of each fill is horizontal. Moving the level only
  // deforms these two dedicated meshes, never a shared cylinder.
  function volume(a){
    const geo=new T.CylinderGeometry(1,1,1,22,10),p=geo.attributes.position,src=p.array.slice();
    const mesh=animate(add(bulb,grains,geo,0,0,0));mesh.frustumCulled=false;
    geo.boundingSphere=new T.Sphere(new T.Vector3(),.192);
    return h=>{
      const bottom=a>0?0:-cap,top=a>0?h:-h;
      mesh.visible=top-bottom>.0005;
      if(!mesh.visible)return;
      for(let i=0;i<p.count;i++){
        const y=bottom+(top-bottom)*(.5+src[i*3+1]),r=radius(Math.abs(y));
        p.setXYZ(i,r*src[i*3],y,r*src[i*3+2])
      }
      geo.computeVertexNormals();p.needsUpdate=true
    }
  }
  const upper=volume(1),lower=volume(-1);
  const trickle=animate(C(bulb,grains,0,-.075,0,.0016,.0024,.152,7));
  let turning=false,turnStart=0,turnAngle=PI,turnFill=0,level=0,shown=-1;
  bulb.rotation.x=PI;
  function timerPose(on,n,t){
    if(turning!==on){
      turning=on;turnStart=t;turnAngle=bulb.rotation.x;turnFill=level
    }
    const amount=on?T.MathUtils.smoothstep(n,0,.51):T.MathUtils.smoothstep(t-turnStart,0,.58);
    bulb.rotation.x=T.MathUtils.lerp(turnAngle,on?0:PI,amount);
    level=T.MathUtils.lerp(turnFill,on?n/180:0,amount);
    const h=heightFor(1-level);
    if(level!==shown){upper(h);lower(h);shown=level}
    trickle.visible=on&&amount>.94&&n<180;
    trickle.position.y=-h*.5;trickle.scale.y=h
  }
  weld(bulb);
  const drawer=live(scale,.494,.747,-4.659);
  B(drawer,blackwood,0,0,0,.506,.135,.292);
  B(drawer,oak,0,0,.147,.533,.144,.034);
  ring(drawer,brass,0,-.022,.18,.032,.006);
  C(drawer,bronze,0,.011,.174,.013,.013,.032,8).rotation.x=PI/2;
  // Receipt halves share one irregular cut. Reverse the owner's half before
  // aligning it. Red seal on a paired stub is independent of the blue ledger.
  const cut=Array.from({length:81},(_,i)=>.0048*Math.sin(i*.278)+.003*Math.cos(i*1.115)+.0022*Math.sin(5.29*i)+.0009*Math.cos(i*2.39));
  function halves(which){
    const w=.146, sign=which?1:-1;
    const doc=print(384,704,(c,revoked,expired)=>{
      fibre(c,384,704); c.strokeStyle='#af6541';c.lineWidth=3;
      c.strokeRect(36,31,312,637);
      lettering(c,36);c.fillText('记 忆 当 铺',192,94);
      lettering(c,64);c.fillText(which?'存 根':'押 条',192,200);
      lettering(c,47,'#335654');c.fillText('纪  衡',192,322);
      if(which){
        lettering(c,33);c.fillText('隔 窗 击 掌',192,404);c.fillText('值  拾  币',192,464);
      }else{
        c.save();c.strokeStyle='#804737';c.lineWidth=3;
        c.beginPath();c.moveTo(192,356);c.lineTo(192,488);c.stroke();
        for(const side of sides){
          c.save();c.translate(192+side*50,423);c.scale(-side,1);
          c.fillStyle=side<0?'#234d53':'#8c4332';
          c.beginPath();c.ellipse(0,12,25,31,0,0,Math.PI*2);c.fill();
          c.beginPath();c.ellipse(25,7,6,21,.45,0,Math.PI*2);c.fill();
          for(let j=0;j<4;j++){
            c.beginPath();c.ellipse(-19+12*j,-21,5,[18,25,29,24][j],(j-1.5)*.1,0,Math.PI*2);c.fill();
          }
          c.fillRect(-17,30,34,17);c.restore();
        }
        c.restore();
      }
      // A single vermilion countermark was struck *before* the halves
      // were torn. Each side reveals a different part of the same seal.
      c.save();
      c.translate(which?40:344,141);
      c.strokeStyle='#9a351dbb';c.lineWidth=4;c.beginPath();c.arc(0,0,47,0,TAU);c.stroke();
      c.lineWidth=1.6;c.beginPath();c.arc(0,0,40,0,TAU);c.stroke();
      lettering(c,53,'#9a351dbb');c.fillText('合',0,4);c.restore();
      seal(c,192,570,expired?'废':revoked?'销':which?'秤':'当',52);
      for(const v of [259,499]){
        c.fillStyle='#5b493146';c.fillRect(0,v,384,4);
        c.fillStyle='#fffcd576';c.fillRect(0,v+4,384,4);
      }
    });
    doc.update(false,false);
    const geo=leaf(10,80,(u,v)=>{
      const edge=which?1-u:u,j=Math.round(v*80),curl=1-edge;
      const x=sign*w*curl+edge*cut[j]+sign*curl**5*.0008*Math.sin(15*v);
      const z=.30*(.5-v)+.00072*Math.cos(61*x+v*13)*Math.abs(.5-v);
      const fold=off=>Math.exp(-Math.abs(v-off)*79);
      const h=.00245*fold(259/704)-.00175*fold(499/704)+
        curl**5*.0024*(.6+.4*Math.sin(v*8.7))+.00058*Math.sin(x*55+v*9);
      return [x,z,h]
    });
    const {position:pos,uv}=geo.attributes;
    for(let i=0;i<pos.count;i++)uv.setX(i,(pos.getX(i)+(which?.017:w))/(w+.017));
    const holder=live(root,0,.904,-4.81),sheet=add(holder,doc.material,geo,0,0,0);
    holder.name=which?'纪衡 · 存根':'纪衡 · 私人押条';
    sheet.rotation.x=-PI/2;
    if(!which){
      const reverse=print(384,704,c=>{
        fibre(c,384,704);c.strokeStyle='#a4563d';c.lineWidth=3;
        c.strokeRect(35,38,314,628);lettering(c,49);c.fillText('看  秤',192,121);
        seal(c,192,303,'秤',78);
        lettering(c,40);c.fillText('一百八十秒',192,472);
        lettering(c,33);c.fillText('闭市作废',192,581);
      });
      reverse.update();
      const back=geo.clone(),uv2=back.attributes.uv;
      for(let i=0;i<uv2.count;i++)uv2.setY(i,1-uv2.getY(i));
      doc.material.side=T.FrontSide;reverse.material.side=T.BackSide;
      add(holder,reverse.material,back,0,0,0).rotation.x=-PI/2;
    }
    let last=0;
    return {holder,status:(s)=>{
      const q=s.redeemed?1:s.closed?2:0;
      if(q!==last){doc.update(q===1,q===2);last=q}
    }};
  }
  const slip=halves(false),stub=halves(true);
  cabinet(pawn,0,11,10,.272);
  for(const a of sides){
    shelf(pawn,a*1.954,4,.682);
    B(pawn,blackwood,a*1.207,.925,-5.276,1.109,.05,.067);
    B(pawn,oak,a*1.207,1.184,-5.276,1.109,.045,.059);
    for(let i=0;i<11;i++){
      const x=a*(.693+i*.102);
      C(pawn,leg,x,1.054,-5.276,.011,.017,.234,8);
      C(pawn,bronze,x,1.127,-5.276,.022,.019,.027,8);
    }
    C(pawn,leg,a*.664,1.075,-5.276,.036,.043,.346);
    F(pawn,brass,a*.664,1.27,-5.276,.048,.049,.048);
    B(pawn,leg,a*1.653,2.963,-5.752,.052,.451,.055);
    F(pawn,bronze,a*1.653,2.736,-5.752,.075,.094,.075,8);
  }
  B(pawn,blackwood,0,2.745,-5.75,3.268,.079,.083);
  C(pawn,blackwood,0,.921,-4.82,.244,.26,.042,28);
  ao(pawn,0,.9,-4.82,.79,.619);ao(pawn,-.69,.9,-4.797,.703,.424);
  horizontal(pawn,metal,0,.927,-4.82,.254,.007,28);
  const jar=glassJar(pawn,0,.942,-4.82,.193,.572,true);
  candle(pawn,-1.23,-4.885,.16);
  brushes(pawn,1.511,-5.041);
  B(pawn,cloth,1.097,.929,-4.785,.271,.058,.328);
  B(pawn,paper,1.097,.966,-4.785,.25,.016,.31);
  B(pawn,crimson,1.097,.977,-4.785,.018,.006,.312);
  stains(pawn,-.781,.9,-4.927,1.43,.006);
  stains(pawn,.968,.9,-4.939,1.315,.13);
  bundle(pawn,-1.532,.9,-4.752,-.053);
  bundle(pawn,-1.511,.966,-4.766,.123,flax);
  pot(pawn,-1.542,.9,-5.066,.095,.195,celadon);
  teaCup(pawn,1.563,.9,-4.698,.071,ink);
  spool(pawn,1.079,.9,-5.102);
  teaCup(pawn,-.852,.9,-5.077,.074,celadon);
  // A small reckoning frame tucked back against the brass grille.
  const tally=group(pawn,-.335,.9,-5.179);tally.rotation.y=-.054;
  ao(tally,0,0,0,.558,.266);
  for(const d of sides){
    B(tally,chestnut,d*.179,.015,0,.015,.03,.161);
    B(tally,chestnut,0,.015,d*.073,.358,.03,.015)
  }
  B(tally,leg,0,.015,-.017,.354,.026,.008);
  for(let i=0;i<11;i++){
    const x=(i-5)*.031;
    R(tally,bronze,[x,.014,-.073],[x,.014,.073],.0024,6);
    for(let j=0;j<5;j++)F(tally,(i+j)%4?blackwood:oak,x,.014,
      j===0?-.055+.011*(i%3):.059-(j-1)*.014-(j<=(i*3)%5?.016:0),.012,.011,.0065,6)
  }
  const stopper=live(jar,0,.536,0);
  C(stopper,bronze,0,.015,0,.114,.114,.029,24);
  C(stopper,glaze,0,-.031,0,.087,.074,.064,20);
  C(stopper,bronze,0,.053,0,.071,.092,.059,22);
  F(stopper,brass,0,.103,0,.038,.047,.038);
  // A polished palm has an asymmetric heel, a cupped centre, four
  // different finger lengths and three narrowing joints per finger.
  // The thumb adducts outward so it cannot cross the opposite palm.
  const memory=live(jar,0,.228,0);
  memory.name='隔窗 · 两份回忆';
  function palm(a){
    const p=group(memory,a*.064,0,0),m=a>0?amber:mint;
    p.scale.setScalar(a>0?.97:1.038);
    const nails=mat(a>0?'#d6aa88':'#87a8a7',.21,.16);
    const crease=mat(a>0?'#78422b':'#365052',.52);
    function contours(rows,n=14,cupped=false){
      const coords=[],uv=[],triangles=[],tones=[];
      for(let i=0;i<rows.length;i++){
        const [x,y,z,w,d,b]=rows[i];
        for(let j=0;j<n;j++){
          const t=j*TAU/n,sin=Math.sin(t),cos=Math.cos(t);
          const hollow=cupped&&cos>0?.004*Math.exp(-((y+.019)**2/.00059))*cos**5:0;
          const tone=b*(.86+.125*cos+.053*Math.cos(4*t));
          coords.push(a*x+sin*w,y,z+cos*d-hollow);
          tones.push(tone,tone*(.93+.09*cos),tone*(.855+.081*cos));
          uv.push(j/n,i/(rows.length-1));
          if(i){
            const h=i*n+j,l=i*n+(j+1)%n;
            triangles.push(h-n,l-n,h, h,l-n,l)
          }
        }
      }
      const geo=new T.BufferGeometry();
      geo.setAttribute('position',new T.Float32BufferAttribute(coords,3));
      geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
      geo.setAttribute('color',new T.Float32BufferAttribute(tones,3));
      geo.setIndex(triangles);geo.computeVertexNormals();
      add(p,m,geo,0,0,0)
    }
    contours([
      [.008,-.143,-.012,.0004,.0004,.25],[.008,-.134,-.011,.019,.009,.31],
      [.006,-.105,-.008,.029,.013,.54],[.006,-.076,-.004,.031,.014,.66],
      [.006,-.068,-.003,.031,.014,.52],[.006,-.064,-.002,.032,.015,.68],
      [.005,-.054,-.001,.041,.016,.93],[.003,-.034,-.001,.045,.017,.99],
      [.002,-.016,0,.047,.016,1.06],[.001,.006,0,.047,.014,.86],
      [0,.02,0,.045,.013,1],[0,.032,0,.039,.009,.91],
      [0,.035,0,.027,.006,.67],[0,.036,0,.0004,.0004,.51]
    ],20,true);
    contours([
      [.026,-.054,0,.004,.007,.92],[.032,-.044,.002,.014,.013,.92],
      [.039,-.033,.002,.017,.014,1.13],[.045,-.024,.003,.016,.013,.98],
      [.054,-.011,.002,.013,.012,.82],[.06,-.004,.002,.013,.012,.94],
      [.065,.005,.003,.011,.01,.75],[.067,.009,.003,.011,.01,1.12],
      [.069,.019,.004,.009,.009,1.21],[.07,.023,.004,.005,.006,1.17],
      [.07,.024,.004,.0004,.0004,.78]
    ]);
    const positions=[-.032,-.011,.01,.031];
    for(let i=0;i<4;i++){
      const x=positions[i],slope=[-.013,-.005,.004,.009][i],base=[.017,.022,.024,.019][i];
      const length=[.069,.088,.098,.092][i],r=[.0084,.0101,.0104,.01][i];
      const d=.0032+i*.00064;
      function joint(f,radius,light){
        const k=x+slope*f+i*.0003*Math.sin(PI*f);
        return [k,base+length*f,-.001+d*Math.sin(PI*f)+f*f*.002,r*radius,r*radius*.89,light]
      }
      contours([[x*.95,.006,0,.009,.011,.92],joint(.06,1.1,1.05),joint(.17,1,.88),
        joint(.38,.94,1.05),joint(.443,1.01,1.08),joint(.472,.947,.7),joint(.505,.978,.95),
        joint(.685,.841,.95),joint(.724,.857,.83),joint(.747,.83,.67),joint(.779,.865,.95),
        joint(.89,.851,1.16),joint(.954,.681,1.22),joint(.99,.403,1.02),joint(1,.034,.93)
      ],10);
      const tip=joint(.873,1,1);
      F(p,nails,a*tip[0],tip[1],tip[2]-r*.722,r*.684,length*.085,.0018,8).rotation.z=-a*slope/length;
    }
    // Fine creases recessed into the heel. The two hands carry the same
    // motif as the stamps, but retain separate silhouettes in every view.
    for(const [l,r] of [[[-.035,.007,.009],[-.015,.003,.011]],[[-.015,.003,.011],[.023,.006,.011]],
      [[.034,-.012,.012],[.016,-.024,.013]],[[.016,-.024,.013],[.009,-.045,.014]]]){
      R(p,crease,[a*l[0],l[1],l[2]],[a*r[0],r[1],r[2]],.00058,5)
    }
    return p
  }
  const fingers=[palm(-1),palm(1)];
  const pulse=glow(memory,0,0,0,.49,'#a9daca',.245);
  // A spiral of very small suspended inclusions puts the two hands at
  // different depths without placing a flat drawing on the glass.
  const flecks=live(jar,0,.207,0);
  for(let n=0;n<45;n++){
    const a=2.399963*n,r=.098+.059*Math.sin(n*8.71)**2,l=.00066+.0011*Math.sin(n*.93)**2;
    F(flecks,n%3===0?lit('#cfac82',.83):lit('#a6ccc7',.59),r*Math.sin(a),
      -.158+.327*((n*.339265)%1),r*Math.cos(a),l,l*1.51,l,5)
  }
  weld(flecks);
  for(const v of [.11,.132,.231])horizontal(pawn,bronze,0,.941,-4.82,v,.002,42);
  for(let j=0;j<12;j++){
    const a=j*TAU/12,r=j%3===0?.208:.218;
    R(pawn,brass,[r*Math.sin(a),.942,-4.82+r*Math.cos(a)],
      [.23*Math.sin(a),.942,-4.82+.23*Math.cos(a)],.0017,5)
  }
  B(pawn,chestnut,-.69,.923,-4.797,.563,.046,.305);
  const coinMat=mat('#efb551',.24,.68,'bronze');
  const hole=new T.Path();
  hole.moveTo(-.009,.009);hole.lineTo(.009,.009);hole.lineTo(.009,-.009);hole.lineTo(-.009,-.009);hole.closePath();
  const coin=new T.Shape();coin.absarc(0,0,.035,0,TAU,false);coin.holes.push(hole);
  const blanks=new T.ExtrudeGeometry(coin,{depth:.004,bevelThickness:.0008,bevelSize:.0007,bevelSegments:1,curveSegments:10});
  const money=live(pawn,-.69,.948,-4.797);
  const ticket=live(dock,-.612,.912,-4.756);
  B(ticket,paper,0,.002,0,.139,.004,.192);
  const ticketArt=print(320,456,c=>{
    fibre(c,320,456);c.strokeStyle='#75492f';c.lineWidth=3;c.strokeRect(18,18,284,418);
    lettering(c,74);c.fillText('渡 票',160,119);
    lettering(c,35,'#274155');c.fillText('本人亲登',160,224);
    seal(c,160,337,'渡',47);
  });
  ticketArt.update();flat(ticket,ticketArt.material,0,.0046,0,.137,.189);ticket.rotation.y=-.18;
  // Hole, raised rim, patinated inner ring and short cast strokes.
  const coins=Array.from({length:10},(_,i)=>{
    const c=live(money,(i%5-2)*.104,0,(Math.floor(i/5)-.5)*.105);
    add(c,coinMat,blanks,0,0,0).rotation.set(-PI/2,0,i*.643);
    horizontal(c,brass,0,.005,0,.031,.0018,20);
    horizontal(c,bronze,0,.0047,0,.014,.00085,12);
    for(let j=0;j<4;j++){
      const mount=group(c);mount.rotation.y=j*PI/2+i*.643;
      B(mount,brass,.021,.005,0,.002,.0017,.011);
      B(mount,brass,.022,.005,0,.009,.0017,.0018)
    }
    return c
  });
  const second=ticket.clone();dock.add(second);
  second.position.set(-.448,.915,-4.866);second.rotation.y=.21;
  // Rigid parts share a submission within their own pivot. A falling pan, a
  // gravity-aligned weight and both hands must keep independent transforms.
  function weld(pivot,filter=()=>true){
    const jobs=new Map();
    function visit(node){
      if(node!==pivot&&node.userData.live)return;
      if(node.isMesh&&filter(node)){
        if(!jobs.has(node.material))jobs.set(node.material,[]);
        jobs.get(node.material).push(node);
      }
      for(const c of node.children)visit(c);
    }
    visit(pivot);pivot.updateWorldMatrix(true,true);
    const inv=pivot.matrixWorld.clone().invert();
    for(const [m,parts] of jobs){
      if(parts.length<2)continue;
      const buffers=parts.map(o=>o.geometry.clone().applyMatrix4(new T.Matrix4().multiplyMatrices(inv,o.matrixWorld)));
      const merged=mergeGeometries(buffers);
      if(merged){parts.forEach(o=>o.removeFromParent());add(pivot,m,merged,0,0,0)}
      buffers.forEach(b=>b.dispose());
    }
  }
  for(const g of [...chairs,beam,basket,weight,fish,drawer,stopper,...fingers,money])weld(g);
  for(const g of shops)weld(g,o=>o.material===contact);
  return (s,t=0)=>{
    // Only the ink layer sees this three-second demonstration. No actor receives a real ticket.
    const demo=s.prep>10,age=s.actionTime||0,progress=(id,len,delay=0)=>s.action===id?T.MathUtils.smoothstep(age,delay,delay+len):1;
    const push=progress('chair',.85);
    
    book(demo?{...s,names:s.prep<12.1?['示例']:[],closed:s.prep<10.74}:s);
    chairs.forEach((g,i)=>g.position.z=-3.48-.64*(i===s.chairs-1?push:i<s.chairs?1:0));
    steam.visible=fineSteam.visible=bite.visible=!!s.steam;
    if(s.steam){
      const lift=progress('steam',1.9,.14);
      bite.position.set(-.031,.173+.377*lift,-.004-.557*lift);bite.rotation.y=1.55*lift;bite.visible=lift<1&&!s.hidePeople;
      for(const [layer,o] of fineSteam.children.entries()){
        const p=o.geometry.attributes.position;
        for(let i=0;i<p.count;i++){
          const y=p.getY(i)+.20,phase=y*15-t*2.2+layer*1.7;
          p.setX(i,o.userData.pointData[i*3]+.093*y*Math.sin(phase)+.041*y*Math.sin(phase*2.25));
          p.setZ(i,.082*y*Math.cos(phase))
        }
        p.needsUpdate=true
      }
    }
    if(steam.visible)vapor.forEach((w,i)=>{
      const f=(t*.67+i/9)%1;
      w.position.set(.039*Math.cos(t*2.73+f*5+i)+.043*Math.sin(4.9*f),f*.402,.027*Math.sin(i*2.08));
      w.scale.set(.094+.186*f,.12+f*.217,1);
      w.material.opacity=.48*Math.sin(PI*f);
    });
    const n=Math.min(180,Math.max(0,s.watch||0));
    const active=s.watching&&n<180;
    const pitch=active?.013*Math.sin(n*1.47)+.021*Math.cos(n*.684)+.018*Math.exp(-n*3):.058;
    beam.rotation.z=pitch;basket.rotation.z=weight.rotation.z=-pitch;
    weight.position.x=.49;
    // A single moving anchor drives both sides of each transfer. Lift
    // vertically first so the insert clears the lip before moving forwards.
    const buyer=fishSale(s);
    k.purchase=null;
    fish.position.set(0,-.486,0);fish.rotation.y=0;
    fish.visible=n<125.76||!!buyer?.last;
    catchOfDay[2].visible=n<61.91||buyer?.item===2;
    catchOfDay[0].visible=n<92.16||buyer?.item===0;
    for(const j of [0,2]){
      const trout=catchOfDay[j];
      trout.position.set((j-1)*.006,.064,(j-1)*.076);
      trout.rotation.y=(j-1)*.158+(j===2?PI:0);
    }
    if(buyer){
      const {item,last,position:[x,z],lift,carry,angle}=buyer;
      const target=last?fish:catchOfDay[item],off=last?0:-.188;
      const hand=new T.Vector3(x+Math.sin(angle)*.351+Math.cos(angle)*off,last?1.122:1.151,
        z+Math.cos(angle)*.351-Math.sin(angle)*off);
      target.position.y+=lift*(last?.113:.162);
      target.position.lerp(target.parent.worldToLocal(hand),carry);
      target.rotation.y+=carry*(angle-PI);
      k.purchase=target;
    }
    const splash=T.MathUtils.clamp(n/.49,0,1);
    slosh.visible=!!active&&n>0&&splash<1&&!s.hidePeople;
    slosh.position.set(.07+.15*splash,-.91*splash*splash,-.157+.552*splash);
    timerPose(active||n>=180,n,t);
    drawer.position.z=-4.659+(n>=180&&!s.stub?.048:0);
    const x=s.people?.[5]?.[0]??28,z=s.people?.[5]?.[1]??-3.96;
    const atPawn=Math.hypot(x-28,z+3.96)<.27;
    const inspecting=!!s.showSlip&&!s.closed&&!s.hidePeople;
    const receiving=s.action==='take'&&age<.62&&!s.hidePeople&&s.moving!==5;
    stub.holder.visible=n>=180&&(!s.stub||atPawn||s.redeemed||receiving);
    stub.holder.position.x=s.stub?28.62:21.51;
    stub.holder.position.z=s.stub?-4.81:-4.601;
    stub.holder.position.y=s.stub?.905:.908;
    if(receiving){
      const q=progress('take',.62);
      stub.holder.position.set(21.51-.041*q,.908+.127*q,-4.601+.224*q);
    }
    slip.holder.visible=!!s.pawn&&(atPawn||inspecting||s.redeemed);
    // Both sides turn about the same torn edge. The back shares the same
    // physical paper with reversed winding, including on the CPU renderer.
    const back=s.sealBack?progress('support',.96):0,turn=s.flipped?progress('flip',.89):0;
    const backward=s.stub?1-(s.hidePeople?Number(!!s.flipped):turn):0;
    slip.holder.position.set(inspecting?22.54:28.62-.081*backward,
      inspecting?1.19:.905+(s.hidePeople?0:Math.sin(turn*PI)*.154),inspecting?-3.938:-4.81);
    slip.holder.rotation.x=PI*(inspecting?back:backward);
    slip.holder.rotation.y=backward*(s.mismatch?.19:.47);
    slip.holder.scale.z=inspecting?.28+.72*progress('show',.65):1;
    stub.status(s);slip.status(s);
    const locked=s.pawn&&!s.redeemed;
    const lid=s.hidePeople?Number(!!locked):locked?progress('pawn',.73):s.redeemed?1-progress('redeem',1.08):0;
    stopper.position.set(.427*(1-lid),.021+.519*lid+.31*Math.sin(PI*lid),-.307*(1-lid));
    // Cash moves off the pawn counter before the transaction at the quay.
    // The three commission holders bypass the coin tray entirely.
    const atBook=i=>s.people&&Math.hypot(s.people[i][0],s.people[i][1]+3.97)<.19;
    const paying=[3,4,5].some(i=>atBook(i)&&(s.coins?.[i]===10||(s.action==='buy'&&age<1.18)));
    const transferring=paying&&s.action==='buy'&&age<1.18;
    const showCoin=i=>transferring?(i===9?1:1-progress('buy',.29,i*.091)):
      atPawn&&s.action==='pawn'&&!s.hidePeople?progress('pawn',.22,.18+i*.077):1;
    coins.forEach((c,i)=>{
      const t=showCoin(i);
      const turn=transferring&&i===9?1-progress('buy',.28,.735):0;
      c.rotation.x=Math.sin(age*18)*.25*turn;
      c.rotation.y=turn*age*5.6;
      c.visible=t>.001;
      c.position.y=transferring?.001+.036*Math.abs(Math.sin(c.rotation.x)):.087*(1-t);
      c.position.z=(Math.floor(i/5)-.5)*.105-(transferring?.354*(1-t):0);
    });
    money.visible=paying||atPawn&&!!s.pawn&&!s.bought;
    if(paying)money.position.set(-28.804,.902,-4.807);
    else money.position.set(-.69,.948,-4.797);
    ticket.visible=!!s.tickets?.some((held,i)=>atBook(i)&&held)&&(!transferring||age>.91);
    ticket.position.x=-.61;ticket.position.z=-4.75;ticket.position.y=transferring?.912:.901;
    if(transferring)ticket.position.z=-4.99+.24*progress('buy',.255,.91);
    second.visible=demo?s.prep>11.22:atBook(0)&&s.tickets[1]&&!!(s.tickets[0]||s.action==='joint');
    second.position.set(-.449,.901,-4.866+(demo?.234*T.MathUtils.smoothstep(13-s.prep,1.03,1.78):0));
    if(demo){ticket.visible=true;ticket.position.z=-4.75-.199*T.MathUtils.smoothstep(13-s.prep,.27,1.2)}
    if(s.action==='joint'&&atBook(0)){
      // The unregistered ticket stays in view until its actual owner
      // receives it. Only one ledger row is ever written here.
      ticket.visible=age<1.08;
      ticket.position.z=-4.75-.29*progress('joint',.83,.15);
      second.visible=age<1.24;
      second.position.z=-4.823+.211*progress('joint',.55,.56)
    }
    memory.visible=!s.started||s.pawn||atPawn;
    const merge=s.redeemed?progress('redeem',.7,.88):0;
    const drift=s.pawn?0:1;
    memory.rotation.y=.883*merge;
    flecks.visible=memory.visible;flecks.rotation.y=t*.13;flecks.position.y=.207+.008*Math.sin(t*.61);
    pulse.material.opacity=(s.pawn?.185:.127)+.031*Math.sin(t*2.3)+.26*Math.sin(merge*PI);
    fingers.forEach((p,i)=>{
      const a=i===0?-1:1;
      const sep=.073+.007*drift*Math.sin(t*1.31);
      p.position.x=a*T.MathUtils.lerp(sep,.0168,merge);
      p.position.z=a*.014*(1-merge);
      p.rotation.y=-a*T.MathUtils.lerp(i?.61:.86,PI*.5,merge);
      p.rotation.z=a*(1-merge)*(.129+.041*Math.cos(t*1.9+i));
      p.position.y=(1-merge)*(a*.008+.005*Math.sin(t*1.72+i))+a*.007*merge;
    });
  };
}
