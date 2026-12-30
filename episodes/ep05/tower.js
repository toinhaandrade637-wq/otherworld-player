// EP05 · 动力塔 / local metres, +Y up, approach from +Z.
// The drum is a circumscribed 16-gon. Building, rotor and unpowered lens
// stay separate so the final alignment can be inspected from either side.
function makeTower() {
  const T=THREE, PI=Math.PI, TAU=PI*2, sin=Math.sin,cos=Math.cos;
  const building=new T.Group(),shaft=new T.Group();
  building.name='动力塔 · 三路石坡与主轴厅'; shaft.name='主轴 · 旋转刻线';
  const geometries=new Map(), materials={};
  function geo(id,build){if(!geometries.has(id))geometries.set(id,build());return geometries.get(id)}
  function attach(g,o,x=0,y=0,z=0){g.add(o);o.position.set(x,y,z);return o}
  function group(g,x,y,z,a=0){const o=attach(g,new T.Group(),x,y,z);o.rotation.y=a;return o}
  function radial(g,a,r=0,y=0){return group(g,r*sin(a),y,r*cos(a),a)}
  function mesh(g,geometry,m,x,y,z){
    const o=new T.Mesh(geometry,typeof m==='string'?(materials[m]??=mat(m)):m);
    o.castShadow=m!=='glass';o.receiveShadow=true;
    return attach(g,o,x,y,z)
  }
  const cube=new T.BoxGeometry();
  function box(g,m,x,y,z,w,h,d){const o=mesh(g,cube,m,x,y,z);o.scale.set(w,h,d);return o}
  function cyl(g,m,x,y,z,r,h,n=12,top=1){
    const o=mesh(g,geo('c'+n+'/'+top,()=>new T.CylinderGeometry(top,1,1,n)),m,x,y,z);
    o.scale.set(r,h,r);return o
  }
  function disc(g,m,x,y,z,r,d,n=20){const o=cyl(g,m,x,y,z,r,d,n);o.rotation.x=PI/2;return o}
  function rod(g,m,a,b,r,n=8){
    const start=new T.Vector3(...a),d=new T.Vector3(...b).sub(start),p=start.addScaledVector(d,.5);
    const o=cyl(g,m,p.x,p.y,p.z,r,d.length(),n);
    o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());return o
  }
  function tor(g,m,x,y,z,r,t,n=32,k=6,arc=TAU){
    return mesh(g,geo(['t',r,t,n,k,arc].join('/'),()=>new T.TorusGeometry(r,t,k,n,arc)),m,x,y,z)
  }
  function band(g,m,y,r,w,n=96){
    const o=mesh(g,geo('r'+r+'/'+w+'/'+n,()=>new T.RingGeometry(r-w/2,r+w/2,n)),m,0,y,0);
    o.rotation.x=-PI/2;return o
  }
  function pipe(g,m,coords,r,segs=12,sides=8){
    return mesh(g,geo('p'+coords+r,()=>new T.TubeGeometry(new T.CatmullRomCurve3(coords.map(a=>new T.Vector3(...a))),segs,r,sides,false)),m,0,0,0)
  }
  // Solid arches. The soffit and the spandrel are open to views from both sides.
  function arch(g,m,x,y,z,r,w,d,top=0,n=14){
    const id=['arch',r,w,d,top,n].join('/');
    const geom=geo(id,()=>{
      const s=new T.Shape();
      s.moveTo(-r,0);
      for(let j=1;j<=n;j++){const a=j*PI/n;s.lineTo(-r*cos(a),r*sin(a))}
      if(top){s.lineTo(r,top);s.lineTo(-r,top)}
      else {for(let j=n;j>=0;j--){const a=j*PI/n;s.lineTo(-(r+w)*cos(a),(r+w)*sin(a))}}
      s.closePath();
      const b=new T.ExtrudeGeometry(s,{depth:d,bevelEnabled:false,steps:1}); b.translate(0,0,-d/2);return b
    });
    return mesh(g,geom,m,x,y,z)
  }
  function opening(g,center,base,spring,crown,w,r,d,trim,front=0,ext=0) {
    const side=w/2-r;
    for(const s of [-1,1]){
      box(g,'stone',center+s*(r+side/2),(base+crown)/2,0,side+.012,crown-base,d)
    }
    arch(g,'stone',center,spring,0,r,0,d,crown-spring);
    for(const face of [-1,1]){
      if(face===1&&!ext)continue;
      const z=face*(d/2+.032);
      arch(g,'light',center,spring,z,r,trim,.17);
      for(const s of [-1,1]){
        box(g,'light',center+s*(r+trim*.52),(base+spring)/2,z,trim,spring-base,.15);
        box(g,'light',center+s*(r+trim*.54),spring,z,trim*1.53,.23,.37)
      }
      if(front){
        for(let j=1;j<10;j++){
          const a=j*PI/10,r2=r+trim*.5;
          const cap=box(g,j===5?'light':'stone',center+cos(a)*r2,spring+sin(a)*r2,z+face*.09,j===5?.48:.036,j===5?trim*1.7:trim,j===5?.28:.025);
          cap.rotation.z=a-PI/2
        }
      }
    }
  }
  function bolts(g,m,x,y,z,r,count,size,half=false){
    for(let k=0;k<count;k++){const a=half?PI*k/(count-1):TAU*k/count;
      disc(g,m,x+cos(a)*r,y+sin(a)*r,z,size,size*.86,6)
    }
  }
  function wheel(g,r,n,x,y,z,rot=0){
    const o=attach(g,gear(r,n),x,y,z);o.rotation.z=rot;return o
  }

  // The only three bridge endpoints are level with the finished rotunda paving.
  function ramp(s){
    const startX=s*32,endX=s*14,endZ=s?14:20,dx=startX-endX,dz=44-endZ;
    const run=Math.hypot(dx,dz),length=Math.hypot(run,8),width=s?7:8;
    const root=group(building,endX,8,endZ,Math.atan2(dx,dz)), deck=group(root,0,0,0);
    deck.rotation.x=Math.atan2(8,run);
    box(deck,'tile',0,-.43,length/2,width,.86,length);
    box(deck,'dark',0,-1.29,length/2,width-.42,.88,length);
    for(const side of [-1,1]){
      for(const p of [.9,1.05,width/2-.49])box(deck,p===.9?'iron':'brass',side*p,.007,length/2,p===.9?.18:.059,.014,length);
      const edge=side*(width/2-.19);
      box(deck,'light',edge,.19,length/2,.38,.38,length);
      box(deck,'iron',edge,.33,length/2,.4,.085,length);
      box(deck,'brass',edge,.98,length/2,.105,.097,length);
      const count=Math.ceil(length/1.7);
      for(let j=0;j<=count;j++){
        const post=group(deck,edge,.29,j*length/count);post.rotation.x=-deck.rotation.x;
        const thick=j%4===0||j===count;
        box(post,thick?'stone':'iron',0,.34,0,thick?.37:.083,.82,thick?.37:.083);
        if(thick){
          box(post,'light',0,.76,0,.53,.15,.53);
          cyl(post,'brass',0,.92,0,.17,.18,8,.56)
        }
      }
    }
    for(let j=1;j<Math.floor(length);j++){
      const z=j*length/Math.floor(length);
      box(deck,'dark',0,.005,z,width-.8,.009,.028)
    }
    const bays=s?5:4,dxBay=run/bays;
    for(let j=0;j<=bays;j++){
      const z=j*dxBay,h=8*(1-j/bays)-.9;
      box(root,'stone',0,(h-34)*.5-8,z,width-.84,h+34,1.22);
      box(root,'light',0,h-12.8,z,width-.45,.38,1.58);
      box(root,'dark',0,-23,z,width-.63,.8,1.47);
      if(j<bays){
        const a=group(root,0,h-13.1,z+dxBay/2,PI/2);
        const r=dxBay*.5-.61;
        // Keystone rises into a sloped deck with no floating wall above it.
        arch(a,'stone',0,0,0,r,0,width-.85,3.62);
        for(const f of [-1,1])arch(a,'light',0,0,f*(width*.5-.43),r,.31,.31)
      }
    }
    return root
  }
  [-1,0,1].forEach(ramp);

  // Three radial approaches. Paving and the inlaid tracks sit on one plane.
  cyl(building,'stone',0,-13.18,0,19.88,41.64,64);
  const bayStep=TAU/16,rad=20.66,bay=2*rad*Math.tan(PI/16),depth=1.8;
  // Trim the stone floor to the *actual* oblique end cuts of the two
  // lateral bridges. A circular slab would leave a 20 cm step on the slope.
  const outline=[];
  for(let i=0;i<16;i++){
    const a=(i-.5)*bayStep;
    outline.push(new T.Vector2(20.49*sin(a),-20.49*cos(a)));
    if(i===0||i===2||i===14){
      const s=i===0?0:i===2?1:-1,angle=Math.atan2(s*18,s?30:24);
      for(const side of [-1,1]){
        const w=side*(s?3.5:4);
        outline.push(new T.Vector2(s*14+w*cos(angle),-(s?14:20)+w*sin(angle)))
      }
    }
  }
  const pavement=new T.ExtrudeGeometry(new T.Shape(outline),{depth:.43,bevelEnabled:false});
  mesh(building,pavement,'tile',0,7.57,0).rotation.x=-PI/2;
  for(let i=0;i<16;i++){
    const a=i*bayStep, wall=radial(building,a,rad);
    const gate=i===0||i===2||i===14;
    const dock=gate?(i?6.1:6.84):0;
    // Base wall is notched below each received ramp; this avoids a step at the crest.
    if(gate){
      const side=(bay-dock)/2;
      for(const f of [-1,1])box(wall,'stone',f*(dock+side)*.5,-13,0,side,42,depth);
      box(wall,'dark',0,-14,0,dock,40,depth)
    }else{
      box(wall,'stone',0,-13,.08,bay+.43,42,depth+.42);
      for(const y of [-13,1,7.4])box(wall,y===7.4?'light':'dark',0,y,.46,bay+.72,1,1.92)
    }
    if(i===1||i===15){
      disc(wall,'iron',0,3.52,1.22,3.53,.51,32);
      tor(wall,'copper',0,3.52,1.56,3.41,.14);
      wheel(wall,3.11,36,0,3.52,1.65)
    }
    if(gate){
      opening(wall,0,8,16.02,21.56,bay+.28,dock/2,depth,.5,true,true);
      for(const side of [-1,1]){
        box(wall,'light',side*(dock/2+.43),8.47,0,.87,.94,2.55);
        box(wall,'stone',side*(dock/2+.43),15.82,0,1.04,.54,2.57)
      }
      // Bronze runners continue from the crest to the inner inspection ring.
      for(const side of [-1,1]){
        box(wall,'dark',side*.99,8.011,-9.01,.29,.02,15.29);
        box(wall,'brass',side*.99,8.025,-9.01,.077,.011,15.29)
      }
    }else{
      opening(wall,0,8,10.1,12.76,bay+.25,1.79,depth,.28);
      opening(wall,0,12.76,17.56,21.56,bay+.25,2.59,depth,.4,true,true);
      box(wall,'light',0,12.73,0,bay+.49,.32,2.73);
      box(wall,'dark',0,12.97,-.82,5.54,.16,.85);
      if(i%3!==0&&i!==1){
        // A boiler and a pair of return pipes behind the arcade.
        const offset=i%2?-.62:.6;
        box(wall,'iron',0,13.77,.96,5.28,11.54,.32);
        for(let k=-4;k<=4;k++)box(wall,'copper',k*.56,15.55,1.24,.27,5.56,.34);
        for(const y of [13.19,17.84])box(wall,'brass',0,y,1.34,5.42,.18,.27);
        for(let k=-1;k<=1;k++)box(wall,'copper',k*.82,9.76,1.21,.49,3.51,.41);
        cyl(wall,'iron',offset,15.94,.25,1.09,5.99,16);
        for(const y of [13.31,14.1,16.7,17,18.48])cyl(wall,y===17?'brass':'copper',offset,y,.25,1.18,.13,16);
        for(const x of [-1.79,1.79]){
          cyl(wall,'copper',x,15.99,-.14,.36,6.08,10);
          for(const y of [13.6,16.68,18.5])cyl(wall,'brass',x,y,-.14,.42,.16,10)
        }
        if(i%2===1){
          const valve=group(wall,offset,16.04,-1.11,PI);
          disc(valve,'brass',0,0,0,.21,.94,8);
          tor(valve,'copper',0,0,.47,.73,.067,18,5);
          for(let j=0;j<3;j++)box(valve,'iron',0,0,.47,.081,1.45,.076).rotation.z=j*PI/3
        }
        for(let j=-1;j<=1;j++){
          cyl(wall,'copper',j*.73,9.98,-.02,.25,3.96,9);
          cyl(wall,'brass',j*.73,9.03,-.02,.31,.23,9)
        }
      }else{
        const gantry=group(wall,0,16.25,.18,PI);
        wheel(gantry,2.41,28,0,0,0,i);
        disc(gantry,'copper',0,0,.12,.45,2.44,12);
        // Steel trunnions support each flywheel in the window opening.
        for(const f of [-1,1]){
          box(wall,'iron',0,16.25,f*.83,5.49,.41,.32);
          disc(wall,'brass',0,16.25,f*1.01,.61,.23,16);
          rod(wall,'iron',[f*2.48,13.13,.83],[0,16.21,.83],.14);
          box(wall,'copper',f*.98,10.11,-.12,.4,4.19,.56)
        }
        box(wall,'iron',0,10.02,.47,1.18,4.04,.52);
        cyl(wall,'brass',0,9.67,-.02,.66,3.34,12)
      }
      // Low galleries, projecting service decks, valves and access ladders.
      box(wall,'iron',0,12.66,-1.52,5.52,.18,1.46);
      for(const x of [-2.38,0,2.38])rod(wall,'iron',[x,11.53,-.82],[x,12.59,-2.15],.084);
      for(let j=-4;j<=4;j++)box(wall,'iron',j*.65,13.16,-2.18,.042,.89,.042);
      for(const y of [13.21,13.59])box(wall,'brass',0,y,-2.18,5.35,.052,.052);
      if(i%2){
        for(const x of [-2.39,-1.92])box(wall,'iron',x,10.84,-1.2,.061,5.68,.06);
        for(let j=1;j<=15;j++)box(wall,'brass',-2.155,8+j*.31,-1.21,.54,.049,.067);
        for(const x of [1.37,2.18]){
          cyl(wall,'iron',x,8.54,-1.68,.39,1.08,12);
          for(const y of [8.12,8.93])cyl(wall,'copper',x,y,-1.68,.413,.098,12)
        }
        pipe(wall,'copper',[[1.34,8.96,-1.67],[1.34,9.35,-1.67],[1.55,9.52,-1.68],[1.99,9.52,-1.68],[2.2,9.35,-1.68],[2.2,8.96,-1.68]],.082)
      }
    }
    // Clerestory with two independent arched lights in every sector.
    for(const [y,h,d,m] of [[21.57,.37,2.65,'light'],[21.9,.27,2.86,'stone'],[22.31,.71,2.05,'stone'],[22.72,.21,2.32,'light'],[28.55,.34,2.41,'light'],[28.91,.44,2.81,'stone'],[29.27,.23,3.11,'light'],[29.48,.22,2.93,'copper']]){
      box(wall,m,0,y,0,bay+.56,h,d)
    }
    for(const sign of [-1,1]){
      const mid=sign*bay/4;
      opening(wall,mid,22.81,26.41,28.43,bay/2+.12,1.52,1.18,.16,false,true);
      for(let q=-2;q<=2;q++){
        const h=3.52+Math.sqrt(1.52**2-(q*.52)**2);
        box(wall,'iron',mid+q*.52,22.78+h/2,0,.045,h,.053)
      }
      for(let q=0;q<5;q++)box(wall,'iron',mid,23.55+q*.84,0,q===4?2.79:3.06,.042,.05)
    }
    for(let j=-5;j<=5;j++)box(wall,'light',j*.68,22.32,-1.19,.17,.76,.22);
    // Attached half-column with a stepped pedestal, shaft, neck and abacus.
    const pier=radial(building,a+bayStep/2,19.93);
    box(pier,'stone',0,14.95,.74,1.08,13.92,2.42);
    for(const [y,h,r,top,m] of [[8.64,1.28,.84,1,'stone'],[9.32,.19,.91,1,'light'],[9.56,.28,.79,.8,'light'],[11.14,2.88,.61,.9,'light'],[12.62,.29,.78,1,'stone'],[12.87,.26,.81,.8,'light'],[16.88,7.83,.615,.8,'light'],[20.7,.18,.61,1,'light'],[21,.57,.51,1.55,'stone'],[21.34,.23,.94,1,'light']]){
      cyl(pier,m,0,y,-.51,r,h,12,top)
    }
    for(let k=-2;k<=2;k++){
      const f=PI+k*.56;
      const rib=box(pier,'stone',sin(f)*.546,16.78,-.51+cos(f)*.546,.045,7.44,.068);
      rib.rotation.y=f;rib.rotation.x=-.015
    }
    // Exterior pilaster over every radial seam.
    box(pier,'stone',0,17.69,1.65,1.33,19.4,1.45);
    for(const y of [8.44,12.72,20.85,27.84])box(pier,'light',0,y,1.77,1.67,.75,1.61);
    const truss=radial(building,a+bayStep/2,0);
    rod(truss,'iron',[0,29.43,21.52],[0,31.48,15.26],.12,6);
    rod(truss,'copper',[0,28.62,19.63],[0,31.48,15.26],.083,6)
  }
  tor(building,'iron',0,31.48,0,15.26,.22,64,7).rotation.x=PI/2;
  tor(building,'brass',0,31.75,0,15.26,.068,64,5).rotation.x=PI/2;

  // Concentric inspection walk and three radial wheel tracks.
  for(const [r,w,m] of [[4.32,.35,'iron'],[5.3,.14,'dark'],[7.9,2.76,'dark'],[10.59,2.47,'iron'],[12.97,2.18,'dark'],[14.4,.36,'iron']])band(building,m,8.012,r,w);
  for(const r of [4.3,5.3,6.63,6.89,8,8.23,9.37,9.54,11.66,11.97,13.46,14.4])band(building,'brass',8.021,r,.068);
  for(let i=0;i<96;i++){
    const a=TAU*i/96,p=radial(building,a);
    box(p,i%4===0?'brass':'stone',0,8.021,13.77,.038,.014,i%4===0?.58:.29);
    if(i%2===0){
      box(p,'black',0,8.017,9.93,.031,.008,6.64);
      for(const r of [7.2,11.3])cyl(p,'brass',0,8.029,r,.075,.018,6)
    }
  }

  // Power plant above the clerestory. All roof loads bear on the far arc,
  // leaving a broad oculus over the inspection floor.
  for(const [a,radius,high] of [[PI+.46,3.27,54],[PI-.48,2.44,45.4],[PI+.87,1.83,39.3],[PI-1,1.45,35.2]]){
    const g=radial(building,a,20.98);
    cyl(g,'stone',0,29.82,0,radius*1.22,1,16);
    cyl(g,'iron',0,(29+high)*.5,0,radius,high-29,20,.81);
    for(let i=0;i<12;i++){
      const q=radial(g,i*PI/6);
      rod(q,i%4?'iron':'copper',[0,30,radius],[0,high,radius*.81],.147,8)
    }
    for(let i=0;i<4;i++){
      const y=30+(high-30)*i/3,r=radius*(1.06-.19*i/3);
      cyl(g,i%2?'brass':'dark',0,y,0,r,.32,20);
      cyl(g,'copper',0,y-.24,0,r*.996,.14,20)
    }
    cyl(g,'dark',0,high+.36,0,radius*.83,.76,16,.28);
    cyl(g,'brass',0,high+1.02,0,.38,1.48,10,.21);
    cyl(g,'black',0,high+2.55,0,.11,2.02,8,.1);
    for(const f of [-1,1]){
      const x=f*(radius+.58);
      pipe(g,'copper',[[x,24,.46],[x,24,1.86],[x,24.77,2.6],[x,28,2.6],[x,30,2.6],[x,high-4,2.6],[x*.93,high-3,2.2],[x*.49,high-3,.31]],.29,24);
      for(const y of [27,30,high-4])cyl(g,'brass',x,y,2.6,.37,.18,8)
    }
  }
  for(const s of [-1,1]){
    const b=radial(building,s*3*bayStep,22.77);
    box(b,'stone',0,1,0,4.11,70,4.08);
    for(const y of [7.5,12.63,28.72,32.18,35.81])box(b,'light',0,y,0,4.65,.64,4.65);
    for(let i=0;i<4;i++){
      const f=radial(b,i*PI/2,2.08);
      box(f,'dark',0,21.82,0,1.96,10.92,.18);
      arch(f,'light',0,26.66,.15,1.05,.24,.19);
      for(const k of [-1,0,1])box(f,'iron',k*.76,21.82,.12,.095,10.82,.19);
      for(const k of [-1,1])box(f,'iron',k*.79,33.89,.02,1.1,2,.17)
    }
    cyl(b,'roof',0,37.23,0,3.13,2.79,4,.16).rotation.y=PI/4;
    cyl(b,'brass',0,39.41,0,.142,2.24,7,.07)
  }
  // Raised fronton and gear train over the entry.
  const portal=group(building,0,0,22.7);
  box(portal,'stone',0,27.07,-.42,8.6,14.61,1.36);
  box(portal,'iron',0,25.79,.27,4.45,10.61,.42);
  disc(portal,'iron',0,31.02,.27,2.3,.48,32);
  for(const side of [-1,1]){
    const xx=side*4.03;
    box(portal,'stone',xx,20.86,-.49,1.21,26.64,2.22);
    box(portal,'light',xx,22.05,.61,.71,21.08,.39);
    for(const y of [8.32,12.37,16.07,20.56,29.47,34.09])box(portal,'light',xx,y,-.28,1.69,.55,2.65);
    box(portal,'light',side*2.64,25.73,.36,.48,10.68,.63);
    box(portal,'gold',side*2.31,25.73,.51,.13,10.68,.11)
  }
  box(portal,'light',0,34.46,0,9.89,.5,2.62);
  box(portal,'copper',0,34.88,0,9.26,.33,2.49);
  arch(portal,'light',0,31.03,.38,2.43,.48,.65);
  arch(portal,'brass',0,31.03,.51,2.24,.18,.32);
  wheel(portal,1.91,24,0,25.84,.85);
  wheel(portal,1.25,16,0,28.92,.85,PI/16);
  wheel(portal,1.25,16,0,22.76,.85,PI/16);
  for(const y of [22.76,25.84,28.92])disc(portal,'copper',0,y,.62,.32,1.16,12);
  disc(portal,'brass',0,31.36,.56,.89,.32,14);
  disc(portal,'iron',0,31.36,.78,.71,.23,14);

  // Great cog and its bearing frame. The large wheel is stationary in the
  // failure scene. Only the vertical spindle below the bearing can turn.
  const plant=group(building,0,0,0);
  wheel(plant,7.14,66,0,20.16,-1.78);
  for(const r of [5.98,6.68])tor(plant,'brass',0,20.16,-1.29,r,.115,64,7);
  bolts(plant,'gold',0,20.16,-1.13,6.31,48,.078);
  for(let j=0;j<12;j++){
    const a=TAU*j/12;
    const p=group(plant,0,20.16,-1.3);p.rotation.z=a;
    box(p,'iron',0,4.07,0,.47,5.23,.57);
    box(p,'copper',0,4.07,.33,.17,5.21,.091);
    for(const y of [4.81,5.98,6.55])box(p,'brass',0,y,.12,.69,.17,.58)
  }
  disc(plant,'dark',0,20.16,-.81,1.83,3.51,32);
  for(const s of [-1,1]){
    const g=group(plant,s*2.35,8,0);
    for(const z of [-1.72,2.16]){
      box(g,'iron',0,6.18,z,.79,12.36,.77);
      for(const q of [-1,1])box(g,'brass',q*.29,6.18,z+.4,.068,12.19,.087);
      box(g,'dark',0,1.06,z,1.16,2.13,1.17);
      for(const y of [.17,1.85,2.28,6.57,10.85,12.08])box(g,y===2.28?'brass':'copper',0,y,z,1.08,.25,1.12);
      for(let j=0;j<12;j++)disc(g,'gold',0,j+.28,z+.414,.055,.084,6)
    }
    // Two different-diameter return manifolds and their ruled coupling collars.
    for(let j=0;j<2;j++){
      const x=s*(.86+j*.6),z=1.02-j*1.51,y=13.22-j*2.41;
      pipe(g,'copper',[[x,0,z],[x,1,z],[x,6,z],[x,y-1.8,z],[x,y-.44,z],[x-s*.48,y,z],[x-s*1.56,y,z]],.27-j*.079,24,10);
      for(const yy of [.32,.69,2.8,6.2,6.44,9.82,y-.78])cyl(g,'brass',x,yy,z,.35-j*.08,.137,12);
      cyl(g,'iron',x,1.04,z,.57,2.07,12,.74)
    }
    // Mechanical handwheel at human reach.
    const vv=group(g,s*.83,1.4,2.5);
    disc(vv,'iron',0,0,-.56,.14,2.04,10);
    tor(vv,'copper',0,0,.43,.45,.048,20,7);
    for(let j=0;j<3;j++)box(vv,'brass',0,0,.43,.047,.91,.058).rotation.z=j*PI/3;
    disc(vv,'gold',0,0,.46,.084,.125,6);
    box(g,'iron',0,12.15,.08,.79,.83,4.64);
    rod(g,'dark',[0,2,-1.72],[0,9.91,2.16],.16)
  }
  for(const [y,z,r] of [[20.16,2.16,1.98],[16.5,2.16,1.98],[20.16,-1.72,1.98]]){
    arch(plant,'iron',0,y,z,r,.81,.83,0,32);
    arch(plant,'copper',0,y,z+.44,r,.18,.21,0,32);
    arch(plant,'brass',0,y,z+.41,r+.56,.13,.14,0,32);
    bolts(plant,'gold',0,y,z+.45,r+.36,19,.067,true);
    for(let j=0;j<=28;j++){
      const a=j*PI/28;
      box(plant,'brass',2.83*cos(a),y+2.83*sin(a),z+.06,.14,.33,.5).rotation.z=a-PI/2
    }
  }
  cyl(plant,'iron',0,22.01,0,2.26,2.16,32);
  cyl(plant,'copper',0,23.29,0,2.48,.48,32);
  const dome=mesh(plant,new T.SphereGeometry(2.32,32,11,0,TAU,0,PI/2),'iron',0,23.52,0);dome.scale.y=.84;
  for(let j=0;j<8;j++){
    const p=radial(plant,j*PI/8);
    tor(p,'brass',0,23.52,0,2.32,.056,16,5,PI).scale.y=.84
  }
  for(const [r,h,y] of [[.71,.3,25.5],[.48,.75,25.94],[.87,.16,26.26],[.28,.62,26.64],[.1,1.15,27.43]])cyl(plant,'brass',0,y,0,r,h,14);

  // Rotor, white witness marks and the fixed datum above them. The final
  // 0.09 rad shortfall is driven by the episode timeline, not by frame count.
  cyl(shaft,'iron',0,14.87,0,1.22,13.74,48);
  for(let j=0;j<32;j++){
    const rib=radial(shaft,TAU*j/32,1.242);
    box(rib,j%4?'copper':'brass',0,14.87,0,.088,13.63,.127)
  }
  for(const [y,r,h,m] of [[8.4,1.67,.8,'dark'],[9.41,1.46,.69,'copper'],[10.11,1.44,.53,'brass'],[10.96,1.43,1.16,'iron'],[12.26,1.51,.27,'brass'],[14.6,1.56,1.41,'dark'],[14.1,1.6,.19,'brass'],[15.2,1.6,.19,'brass'],[18.4,1.51,.52,'copper'],[20.17,1.51,.47,'brass']])cyl(shaft,m,0,y,0,r,h,48);
  const white=new T.MeshStandardMaterial({color:0xfff8de,emissive:0x665f45,roughness:.64,metalness:.09});
  box(shaft,white,0,11.05,1.443,.105,.95,.023);
  for(let i=-10;i<=10;i++){
    if(!i)continue;
    const marker=radial(shaft,.114*i,1.438);
    box(marker,'brass',0,11.35,0,.031,i%3?.17:.32,.035)
  }
  cyl(plant,'dark',0,11.83,0,1.48,.53,48);
  box(plant,white,0,11.83,1.489,.105,.53,.021);
  for(const s of [-1,1]){
    rod(plant,'iron',[s*1.38,11.83,0],[s*2.36,11.83,2.12],.16)
  }

  // Accessible pocket. The core moves centreline-first along -Z at y=8.65.
  box(plant,'iron',0,8.24,2.58,4.79,.48,2.44);
  box(plant,'copper',0,8.52,3.59,2.16,.2,2.04);
  box(plant,'black',0,8.625,3.86,1.11,.05,1.62);
  for(const s of [-1,1]){
    box(plant,'brass',s*.62,8.71,3.81,.14,.19,1.73);
    box(plant,'dark',s*.79,9.2,3.22,.36,1.52,.61);
    for(let j=0;j<5;j++)disc(plant,'brass',s*.79,8.65+j*.26,3.54,.068,.081,6);
    box(plant,'brass',s*.92,9.27,3.57,.081,1.44,.12);
    for(let j=0;j<5;j++)cyl(plant,'iron',s*.89,8.63,3.52+j*.235,.057,.062,6)
  }
  box(plant,'black',0,9.25,3.05,1.25,1.46,.21);
  box(plant,'brass',0,10.016,3.27,1.98,.19,.65);
  box(plant,'iron',0,10.16,3.27,2.11,.11,.68);
  for(let i=0;i<11;i++)box(plant,'dark',(i-5)*.164,10.016,3.612,.092,.127,.048).rotation.z=-.49;
  disc(plant,'copper',0,9.23,3.17,.52,.099,32);
  disc(plant,'black',0,9.23,3.24,.44,.081,32);

  // Unlit indicator: a porcelain rim, a deep socket and a separate dark lens.
  const g=group(plant,1.8,11.1,3.35);
  box(g,'iron',.33,0,-.82,.56,.83,1.78);
  box(g,'dark',0,0,-.32,1.22,1.35,.41);
  disc(g,'brass',0,0,-.096,.598,.25,40);
  disc(g,'iron',0,0,.015,.47,.14,40);
  tor(g,'gold',0,0,.103,.424,.049,38,7);
  bolts(g,'iron',0,0,.055,.521,12,.042);
  const lens=new T.MeshStandardMaterial({color:0x0a1415,roughness:.27,metalness:.19,emissive:0x000000});
  const lamp=new T.Mesh(new T.SphereGeometry(.382,32,14),lens);
  lamp.position.set(1.8,11.1,3.453);lamp.scale.z=.41;lamp.name='运行灯 · 未启动';
  return {building,shaft,lamp}
}
