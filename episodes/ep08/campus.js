// EP08. Shared graduation lawn. One metre per world unit, gate towards -Z.
// The return is a staging cue. A fallen mortarboard stays down for the rest of the shot.
function campus(showQuestion=true){
  const {PI:pi,sin,cos}=Math;
  const finalShot=()=>typeof story!=='undefined'&&preview===null&&story.act==='end';
  const outside={x:0,z:-16.6};
  room({bounds:[-8.3,8.3,-17.16,10.1],campusExit:outside,start:finalShot()?[0,1.60,outside.z,0,1.15,-20.1]:[0,1.60,5.64,0,1.48,-.35],
    shots:[
      ['毕业合影',-.07,1.35,4.94,0,1.30,-.06],
      ['林序的视线',-2.8,1.46,1.6,6.5,3.02,.06],
      ['檐上白乌鸦',6.86,4.17,-.22,7.56,4.077,.15],
      ['窗内最后一行',6.49,1.59,.03,10.13,1.71,.03],
      ['箱子与帽穗',2.14,.99,1.62,1.412,.58,-.05],
      ['校门回望',1.66,1.66,-12.71,0,1.44,1],
      ['草坪全景',.92,8.53,8.8,0,.31,-2.1]
    ],sky:'day',sun:[-9.7,10.65,8.45],intensity:3.87,ambient:.671,span:32});
  scene.fog=new THREE.FogExp2('#b3c7db',.015);
  scene.environmentIntensity=.38;
  const cream='#e4d6b7', pale='#f4ead6',iron=paint('#32413b',.49,.54), tile='#566264', ember='#9d4937';
  let seed=62380;
  function rnd(){seed=(1664525*seed+1013904223)>>>0;return seed/4294967296}
  const tex=(n,fn,k=1)=>{
    const t=paintCanvas(n,n,fn);t.wrapT=t.wrapS=THREE.RepeatWrapping;t.repeat.set(k,k);
    return new THREE.MeshStandardMaterial({map:t,roughness:.94,bumpMap:t,bumpScale:.009});
  };
  const turf=tex(512,(g,n)=>{
    g.fillStyle='#708543';g.fillRect(0,0,n,n);
    // Seamless broad patches under fine, crossed, clipped blades.
    const grain=rng08(578);
    for(let j=0;j<280;j++){
      const x=grain()*n,y=grain()*n,r=12+grain()*76,shade=grain()<.5?'#29421f32':'#d9c57426';
      for(const dx of [0,x<256?n:-n])for(const dy of [0,y<256?n:-n]){
        const a=g.createRadialGradient(x+dx,y+dy,0,x+dx,y+dy,r);
        a.addColorStop(0,shade);a.addColorStop(1,'#78914300');
        g.fillStyle=a;g.fillRect(x+dx-r,y+dy-r,r*2,r*2);
      }
    }
    for(let j=0;j<46000;j++){
      const x=grain()*n,y=grain()*n,a=grain()*pi*2,l=2+grain()*5;
      g.strokeStyle=grain()<.53?'#25462270':'#cbd87762';g.lineWidth=.45+grain();
      g.beginPath();g.moveTo(x,y);g.lineTo(x+sin(a)*l,y+cos(a)*l);g.stroke();
    }
    for(let j=0;j<17000;j++){
      const x=rnd()*n,z=rnd()*n;
      g.strokeStyle=rnd()<.5?'#2d531d56':'#dae1763d';g.lineWidth=rnd()*1.1+.39;
      g.beginPath();g.moveTo(x,z);g.lineTo(x+rnd()*6-2,z-rnd()*9);g.stroke();
    }
  },14);
  const brick=paint('#9d5c47',.78);
  // Inset masonry behind the trims. Each facing has a rolled edge and
  // stands 12 mm clear of the continuous mortar bed. No painted joint.
  const faces08=[],clay=rng08(88076);
  function coursing(parent){
    if(renderer.cpu)return;
    parent.updateWorldMatrix(true,false);
    const at=new THREE.Matrix4(),w=.388,h=.126;
    for(let j=0;j<6;j++)for(let k=-6;k<6;k++){
      const x=(k+(j%2)*.5)*w,l=Math.max(-1.985,x),r=Math.min(1.985,x+w);
      if(r-l<.03)continue;
      at.makeScale(r-l-.007,h-.007,.011+clay()*.002);
      at.setPosition((l+r)*.5,2.636+(j+.5)*h,.125);
      faces08.push([at.clone().premultiply(parent.matrixWorld),.951+clay()*.098]);
    }
  }
  // The walking plane remains level through the paved crossing.
  box(0,-.14,0,180,.24,180,'#607c38');
  box(0,-.092,1.05,17.2,.184,23.5,turf);
  for(const s of [-1,1]){
    for(let k=-5;k<=6;k++)box(s*7,-.047,k*1.92,2.79,.098,1.905,'#c9c1ac');
    box(s*5.56,-.014,0,.12,.045,22.3,cream);
  }
  for(let j=0;j<21;j++){
    for(let k=0;k<5;k++)box((k-2)*1.15,-.054,-3.69-j*1.37,1.141,.115,1.36,['#bcae98','#c0b29e','#b9aa94'][(j+k)%3]);
    for(const s of [-1,1])box(s*2.92,-.023,-3.69-j*1.37,.091,.056,1.36,'#92725b');
  }
  for(let s of [-1,1]){
    for(let j=0;j<6;j++)for(let k=0;k<3;k++)box(s*(3.365+.97*j),-.042,-8.2-k*.97,.962,.095,.961,'#bcaf9a');
  }

  // Long classroom wings, with piers at a 4.4m interval. Near field window is open to a real board.
  for(const side of [-1,1]){
    const wing=group(8.58*side,0,0);wing.rotation.y=-side*pi/2;
    box(0,4.99,-5.1,31,10,4.3,brick,0,wing);
    box(0,.412,-1.44,31,.82,3,cream,0,wing);
    box(0,.818,.049,31,.095,.32,pale,0,wing);
    for(let j=-3;j<=3;j++){
      const bay=group(j*4.4,0,0,wing);
      const blackboard=side===1&&j===0;
      for(let f=0;f<3;f++){
        const floor=group(0,f*3.2,0,bay);
        const open=blackboard&&!f;
        box(0,2.964,-1.41,4.4,.884,3.07,renderer.cpu?brick:'#b0947d',0,floor);
        coursing(floor);
        box(0,.787,.057,4.4,.126,.29,pale,0,floor);
        box(0,2.571,.066,4.3,.127,.31,pale,0,floor);
        box(0,3.033,.087,4.4,.087,.21,cream,0,floor);
        for(const h of [-1,1])box(h*1.96,1.714,-1.329,.48,1.88,2.75,cream,0,floor);
        if(open){
          box(0,2.462,-.86,3.57,.088,1.83,cream,0,floor);
          box(0,1.6,-1.889,3.63,1.89,.147,cream,0,floor);
          box(0,1.73,-1.786,3.42,1.39,.104,'walnut',0,floor);
          box(0,1.73,-1.721,3.31,1.28,.035,'#193e36',0,floor);
          if(showQuestion)panel(0,1.71,-1.695,2.89,.321,'第七位玩家，是否入场？','#fff3c1','transparent',floor);
          box(0,1.05,-1.66,3.47,.053,.213,'oak',.006,floor);
          box(.79,1.102,-1.654,.159,.053,.071,'#906340',.005,floor);
          for(let k=0;k<3;k++)rod([-.95+.12*k,1.086,-1.632],[-.865+.12*k,1.086,-1.65],.01,'paper',floor);
          for(const h of [-1,1]){
            const pane=group(h*1.69,1.684,-.04,floor);
            pane.rotation.y=.87*h;
            box(-h*.62,0,0,1.23,1.55,.019,'glass',0,pane);
            for(let j=0;j<=2;j++)box(-h*.627*j,0,0,.043,1.59,.056,'#637468',0,pane);
            for(const j of [-1,1])box(-h*.627,j*.775,0,1.27,.046,.054,'#637468',0,pane);
          }
        }else{
          box(0,1.689,-.14,3.47,1.77,.081,f===2?'#78929c':'#4a6265',0,floor);
          box(0,1.692,-.092,3.47,1.69,.011,'glass',0,floor);
          for(let k=-2;k<=2;k++)box(.85*k,1.69,-.04,.058,1.76,.119,'#c2bb9e',0,floor);
          box(0,2.123,-.04,3.47,.051,.125,'#c2bb9e',0,floor);
        }
      }
      box(2.191,4.86,.103,.401,9.74,.31,pale,0,bay);
      box(0,3.804,.46,4.4,.157,1.32,tile,0,bay);
      box(0,3.704,1.035,4.405,.091,.162,cream,0,bay);
      for(const q of [-1,1]){
        rod([1.62*q,2.86,.1],[1.62*q,3.68,.952],.049,'walnut',bay);
        box(1.62*q,3.644,.538,.115,.121,1.043,'walnut',0,bay);
      }
    }
    box(0,9.883,.1,31.78,.346,1.4,cream,0,wing);
    for(const d of [-1,1]){
      const roof=box(0,10.774,-3.179+d*2.212,32.2,.262,4.774,tile,0,wing);
      roof.rotation.x=d*.314;
    }
    box(0,11.511,-3.179,32.47,.22,.26,'#374442',0,wing);
  }
  if(faces08.length){
    // Outer edge, bevel shoulder and front cap in local panel coordinates.
    const pos=[],idx=[];
    for(const [u,v,z] of [[.5,.5,0],[.5,.5,.76],[.491,.476,1]]){
      pos.push(-u,-v,z,u,-v,z,u,v,z,-u,v,z)
    }
    for(let j=0;j<8;j++){
      const k=j%4===3?j-3:j+1;idx.push(j,k,k+4,j,k+4,j+4)
    }
    const g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
    g.setIndex(idx.concat([8,9,10,8,10,11]));g.computeVertexNormals();
    const wall=new THREE.InstancedMesh(g,brick,faces08.length);
    faces08.forEach(([transform,tint],i)=>{
      wall.setMatrixAt(i,transform);
      wall.setColorAt(i,new THREE.Color(tint,tint*tint,tint));
    });
    wall.computeBoundingSphere();wall.receiveShadow=true;world.add(wall)
  }
  // School gate. Open leaves fold outwards and leave an unobstructed central passage.
  for(const s of [-1,1]){
    const a=2.49*s;
    block(a,-14,.93,1.12);
    box(a,2.61,-14,.81,5.22,1.0,cream,.026);
    box(a,.42,-14,.93,.84,1.12,'#897e6a',.036);
    for(const h of [.853,4.61,5.21])box(a,h,-14,1.03,.142,1.21,pale,.023);
    const fenceX=s*5.926;
    box(fenceX,.378,-14,6.05,.754,.5,'#a89880');
    box(fenceX,.791,-14,6.07,.088,.595,'#cdc1aa');
    block(fenceX,-14,6.05,.60);
    for(let j=0;j<32;j++)box(s*(3.038+j*.183),1.44,-14,.033,1.27,.035,iron);
    for(const y of [.854,1.85])box(fenceX,y,-14,6.11,.048,.061,iron);
    const leaf=group(s*2.056,0,-13.84);
    for(let j=0;j<13;j++)box(0,1.25,-.17*j,.046,2.29,.041,iron,0,leaf);
    for(const y of [.22,.356,1.044,2.18,2.32])box(0,y,-1.02,.06,.061,2.1,iron,0,leaf);
    block(s*2.056,-14.86,.085,2.09);
    box(s*2.10,1.04,-13.52,.26,.418,.056,iron,.015);
    box(s*2.026,1.04,-13.473,.057,.266,.072,'brass',.011);
    rod([s*2.025,.945,-13.406],[s*2.025,1.148,-13.406],.022,'brass');
    for(const h of [.95,1.147])rod([s*2.025,h,-13.406],[s*2.025,h,-13.487],.018,'brass');
  }
  target(0,1.10,-13.42,0,-12.65);
  box(0,4.919,-14,6.79,.684,1.051,cream,.034);
  box(0,5.303,-14,7.285,.153,1.294,pale,.026);
  for(const d of [-1,1])box(0,5.515,-14+d*.433,7.44,.134,1.061,tile,.015).rotation.x=d*.34;
  box(0,5.712,-14,7.59,.139,.199,tile,.017);
  // Square clock tower over the rear library. Hands read as physical spindles.
  box(0,5.56,17,35,11.12,5.4,brick);
  box(0,7.25,14.18,6.05,14.51,3.78,cream);
  box(0,14.45,14.2,6.8,.441,4.51,pale);
  for(let n=-6;n<=6;n++)for(let j=0;j<3;j++){
    const px=n*2.53,py=2.35+3.28*j;
    if(Math.abs(n)<2)continue;
    box(px,py,14.224,1.61,2.04,.174,'#456275');
    box(px,py,14.113,.067,2.15,.165,pale);
    box(px,py-.997,14.055,1.886,.167,.37,pale);
  }
  for(const dx of [-2.7,-1.87,1.87,2.7])box(dx,5.06,12.28,.29,10.07,.511,pale);
  box(0,2.35,12.27,3.49,4.7,.3,'walnut');
  for(const s of [-1,1])box(s*.832,2.94,12.097,1.475,2.9,.08,'#30474d');
  for(const [r,z,c] of [[1.47,12.227,iron],[1.36,12.148,'#f6eed8']])cyl(0,11.94,z,r,.16,c).rotation.x=pi/2;
  for(let j=0;j<12;j++)box(sin(j*pi/6)*1.16,11.94+cos(j*pi/6)*1.16,12.029,.062,.205,.061,iron).rotation.z=-j*pi/6;
  rod([0,11.94,12.019],[.53,12.36,12.019],.043,iron);rod([0,11.94,12.001],[-.82,12.46,12.001],.032,iron);

  // Fine louvers protect the stairwell window, with a sheltered approach to the library.
  box(0,7.23,12.215,2.8,4.53,.21,'#4c636b');
  for(let j=-6;j<=6;j++)box(.217*j,7.23,12.025,.067,4.52,.26,'#98714e');
  for(let j=-1;j<=1;j++)box(0,7.23+j*2.17,11.935,2.96,.129,.264,cream);
  box(0,4.738,11.637,5.24,.21,1.6,tile);
  for(const sign of [-1,1]){
    box(2.363*sign,2.349,11.151,.221,4.698,.22,cream);
    for(let j=0;j<2;j++) {
      const k=sign*(1.1+j*.568);
      box(k,4.92,-13.431,.017,.34,.032,'brass');
      box(k,4.92,-13.431,.32,.017,.032,'brass');
    }
    for(let j=0;j<4;j++) {
      const h=1.18+j*.38;
      box(sign*2.494,h,-13.488,.343,.014,.022,'#b3986a');
    }
  }
  for(let j=0;j<2;j++){
    const emblem=new THREE.Mesh(new THREE.TorusGeometry(.203-.04*j,.013,6,32),matOf('brass'));
    emblem.position.set(0,4.926,-13.43);world.add(emblem);
  }
  // A forked skeleton for each crown. All sprigs root on a real branch.
  const sprays=[],anchors=[],verts=[],colors=[],normals=[];
  const wood=[],uv=[],faces=[];
  const bark=tex(512,(g,n)=>{
    g.fillStyle='#72624d';g.fillRect(0,0,n,n);
    for(let j=0;j<3800;j++){
      const x=rnd()*n,y=rnd()*n,l=4+rnd()*107;
      g.strokeStyle=rnd()<.46?'#231f1958':'#c4bb992e';g.lineWidth=.6+4*rnd();
      g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+6*rnd()-3,y+l*.7,x+3*rnd(),y+l);g.stroke();
    }
  });
  bark.bumpScale=.003;
  function limb(points,radii,n=6){
    const axis=points.at(-1).clone().sub(points[0]).normalize();
    const u=v3(0,0,1).cross(axis).normalize(),v=axis.clone().cross(u);
    for(let i=0;i<points.length;i++){
      const base=wood.length/3;
      for(let j=0;j<=n;j++){
        const a=pi*2*j/n,r=radii[i]*(1+.08*sin(5*a+i*.34)+.036*sin(a*3));
        const p=points[i].clone().addScaledVector(u,r*cos(a)).addScaledVector(v,r*sin(a));
        wood.push(p.x,p.y,p.z);uv.push(j/n,points[0].distanceTo(points[i])*.59);
        if(i&&j){
          const k=base+j,t=k-n-1;faces.push(t-1,t,k,t-1,k,k-1);
        }
      }
    }
  }
  function tri(a,b,c,color,normal=[0,1,0]){
    verts.push(...a,...b,...c);
    for(let j=0;j<3;j++){colors.push(color.r,color.g,color.b);normals.push(...normal)}
  }
  const fallbackCanopy=renderer.cpu?new THREE.SphereGeometry(1,10,7):null;
  function canopy(root,r,h,count,base=root){
    const {x,y,z}=root;
    sprays.push([x,y,z,r,h,count]);anchors.push([root,base]);
    // Compatibility rendering has no alpha-tested twig instances.
    if(renderer.cpu){
      const lobe=mesh(fallbackCanopy,rnd()<.5?'#537332':'#4b642c',x,y,z);
      lobe.scale.set(r*.82,h*.78,r*.84);lobe.rotation.z=rnd()-.5;
    }
  }
  function tree(x,z,s,active){
    const base=v3(x,-.029,z),fork=v3(x+.072*s,1.93*s,z-.046*s);
    const leader=v3(x-.22*s,3.37*s,z+.118*s),top=v3(x+.17*s,4.86*s,z-.054*s);
    limb([base,v3(x,.22,z),v3(x-.036*s,1.07*s,z),fork,leader,top],
      [.197,.144,.124,.109,.075,.021].map(r=>r*s),14);
    for(let j=0;j<5;j++){
      const a=j*pi*.4+rnd()*.44;
      const start=fork.clone().lerp(leader,j*.116);
      const reach=s*(1.16+rnd()*.42);
      const tip=v3(x+sin(a)*reach,s*(3.59+rnd()*.82),z+cos(a)*reach);
      const bend=start.clone().lerp(tip,.5).add(v3(s*.19*cos(a),-.21*s,-s*.19*sin(a)));
      limb([start,bend,tip],[.08*s,.062*s,.015*s],8);
      const spur=bend.clone().add(v3(-cos(a)*s*.61,s*.86,sin(a)*s*.61));
      limb([bend,spur],[.037*s,.009*s]);
      canopy(tip,s*(1.12+.18*rnd()),s*1.18,active?55:30,bend);
      canopy(spur,s*.72,s*.81,active?22:13,bend);
    }
    canopy(top,1.54*s,s*1.39,active?64:38,leader);
    if(active){block(x,z,.405*s,.405*s);shade(x,z,s*2.33,s*2.4,.01)}
  }
  for(const s of [-1,1]){
    // Keep the collision radii independent of changes to foliage density.
    const sizes=s<0?[1.051537501225248,1.1052587971184402,1.0763061046693474,1.0886491504404694]:
      [.9912784933764487,.8431733742076903,.9763438516575843,.9039002772886305];
    const cpuWidths=s<0?[.4258726879962254,.35175916411676444,.42724092562613075,.4129965080334339]:
      [.4163292953575496,.3718678455260117,.43487420119629244,.37393501479034313];
    [-11.63,-6.23,5.11,9.09].forEach((z,i)=>tree(s*4.92,z,renderer.cpu?cpuWidths[i]/.405:sizes[i],true));
    for(let j=0;j<5;j++)tree(s*(3.52+rnd()*4.4),-18.82-4.02*j,1.23+rnd()*.41,false);
    tree(s*5.5,12.53,1.4,false);
    // Park benches face the lawn.
    const X=4.983*s;
    for(let k=0;k<4;k++)box(X+s*(k-1.5)*.129,.45,2.25,.114,.052,1.829,'walnut',.009);
    for(let k=0;k<3;k++)box(X+s*.251,.611+k*.134,2.25,.052,.117,1.829,'walnut',.008);
    for(const h of [-1,1]){
      const z=2.25+h*.73;
      box(X,.395,z,.53,.055,.055,iron);
      box(X+s*.26,.463,z,.044,.92,.045,iron);
      box(X-s*.21,.211,z,.049,.423,.059,iron);
    }
    shade(X,2.25,1.14,2.53);block(X,2.25,.628,1.89);
    for(const z of [-4.29,7.54]){
      const X=s*5.3;
      cyl(X,1.55,z,.054,3.1,iron,.036);cyl(X,.237,z,.117,.472,iron,.094);
      cyl(X,3.113,z,.164,.14,iron,.20);oval(X,3.379,z,.215,.26,.215,'porcelain');
      block(X,z,.23,.23);
    }
  }
  // Planting beds make a distinct edge between the lawn and the paths.
  for(const s of [-1,1]){
    for(const z of [-11.85,-5.53,7.28]){
      const X=4.21*s;
      box(X,.126,z,1.96,.25,1.14,cream,.021);
      box(X,.253,z,1.78,.025,.968,'#604830');
      block(X,z,1.96,1.14);shade(X,z,2.78,1.71,.018);
      for(let j=-2;j<=2;j++) {
        const root=v3(X+.33*j,.262,z),tip=root.clone().add(v3(.026,.185,0));
        limb([root,tip],[.022,.011]);
        canopy(tip,.385,.322,26,root);
        for(let k=0;k<7;k++){
          const x=root.x+rnd()*.294-.147,y=.62+rnd()*.193,a=z+rnd()*.54-.27;
          const flower=v3(x,y,a),elbow=tip.clone().lerp(flower,.56);
          limb([tip,elbow,flower],[.005,.0035,.002],4);
          const col=new THREE.Color(['#ecab74','#f4e7b9','#bd533d','#f2dac4'][k%4]);
          const width=.025+rnd()*.017,tilt=rnd()*.81+.19,spin=rnd()*2*pi;
          const tiltAxis=[sin(spin)*sin(tilt),cos(tilt),cos(spin)*sin(tilt)];
          function point(angle,d,e){
            const p=d*cos(angle),q=d*sin(angle)*cos(tilt)+e*sin(tilt);
            return [x+p*cos(spin)+q*sin(spin),y-d*sin(angle)*sin(tilt)+e*cos(tilt),a-p*sin(spin)+q*cos(spin)];
          }
          const center=new THREE.Color('#bc8128');
          for(let l=0;l<7;l++){
            const theta=l*2*pi/7,w=width*(.86+.25*rnd());
            const A=point(theta-.47,w*.69,.007),B=point(theta,w,w*.39);
            const C=point(theta+.47,w*.69,.007),O=[x,y,a];
            tri(O,A,B,col,tiltAxis);tri(O,B,C,col,tiltAxis);
            tri(point(theta-.46,w*.31,.005),point(theta+.46,w*.31,.005),point(theta,0,.011),center,tiltAxis);
          }
        }
      }
    }
  }
  // Vertical grass only at the edges. Thin curved ribbons merge with the
  // mown centre texture, without bright detached triangular flecks.
  for(let j=0;j<3150;j++){
    const x=(j%2?1:-1)*(3.16+2.32*rnd()),z=20.7*rnd()-10.28;
    if(z<-7.59&&z>-10.72)continue;
    const a=rnd()*pi*2,h=.012+rnd()*.021;
    const dx=.0022*sin(a),dz=.0022*cos(a),lx=.017*cos(a),lz=-.017*sin(a);
    const c=new THREE.Color().setHSL(.198+rnd()*.045,.39,.195+rnd()*.105);
    const left=[x-dx,-.001,z-dz],right=[x+dx,-.001,z+dz];
    const mid=[x+lx*.3,h*.64,z+lz*.3],b=[mid[0]-dx,mid[1],mid[2]-dz];
    tri(left,right,mid,c);tri(left,mid,b,c);tri(b,mid,[x+lx,h,z+lz],c);
  }
  const trunkGeo=new THREE.BufferGeometry();
  trunkGeo.setAttribute('position',new THREE.Float32BufferAttribute(wood,3));
  trunkGeo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  trunkGeo.setIndex(faces);trunkGeo.computeVertexNormals();
  mesh(trunkGeo,bark,0,0,0);
  const geo=new THREE.BufferGeometry();
  for(const [k,array] of [['position',verts],['normal',normals],['color',colors]])geo.setAttribute(k,new THREE.Float32BufferAttribute(array,3));
  const leaves=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({side:THREE.DoubleSide,vertexColors:true,roughness:1}));
  leaves.receiveShadow=true;world.add(leaves);
  if(!renderer.cpu){
    // Reuse the shared twig atlas and its translucency shader. Place the
    // lower midpoint of each bent card on the fork, never in open air.
    boughs08(sprays,639318);
    const crown=world.children.at(-1),pos=crown.geometry.attributes.position;
    // A twig contains many leaves, each facing a different direction. Mix
    // their two-sided response with the local canopy normal so that the
    // whole spray cannot catch the sun like one large flat mirror.
    const twigShader=crown.material.onBeforeCompile;
    crown.material.customProgramCacheKey=()=>'ep08-canopy-2';
    crown.material.onBeforeCompile=function(shader,renderer){
      twigShader.call(this,shader,renderer);
      shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_begin>',`
        #include <normal_fragment_begin>
        vec3 direction=normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz);
        float fold=clamp((diffuseColor.g-diffuseColor.r)*8.,.0,1.);
        normal=normalize(direction*.65+normal*(.19+fold*.23));
      `).replace('float backlit=',`
        outgoingLight=outgoingLight/(1.+max(outgoingLight.g-.087,0.)*1.28);
        float backlit=`);
    };
    const heel=v3().fromBufferAttribute(pos,7);
    const obj=new THREE.Object3D(),north=v3(0,1,0);
    const growth=rng08(703503);
    let idx=0;
    sprays.forEach(([x,y,z,r,h,count],i)=>{
      const phase=rnd()*2*pi;
      const [tip,base]=anchors[i],span=tip.distanceTo(base);
      const spread=Math.min(.55,.27/span);
      const breadth=.78+growth()*.39,vertical=.75+growth()*.36;
      const hue=new THREE.Color(.702+.39*growth(),.87+.11*growth(),.68+.29*growth());
      for(let j=0;j<count;j++){
        const angle=j*2.399963+phase+.69*growth();
        const elevation=(j+growth())/count*1.84-.84,extent=Math.sqrt(1-elevation*elevation);
        const axis=v3(sin(angle)*extent*r*breadth,elevation*h*vertical,cos(angle)*extent*r);
        const length=axis.length()*(.67+.7*rnd());
        obj.quaternion.setFromUnitVectors(north,axis.normalize());
        obj.rotateY(rnd()*pi*2);
        obj.scale.set(length*(.51+.31*growth()),length,length*.66);
        obj.position.lerpVectors(tip,base,spread*growth()).sub(heel.clone().multiply(obj.scale).applyQuaternion(obj.quaternion));
        obj.updateMatrix();crown.setMatrixAt(idx,obj.matrix);
        const tint=.63+.19*elevation+.35*rnd();
        crown.setColorAt(idx++,hue.clone().multiplyScalar(tint));
      }
    });
    crown.computeBoundingSphere();
  }
  // Rear facades must stay behind the shop backs at Z = -35.195.
  // Use their own seed so that planting edits cannot move the street.
  const skyline=rng08(8814);
  for(let j=0;j<17;j++){
    const x=(j-8)*6,z=-45-skyline()*22,w=4.1+skyline()*1.67;
    const levels=3+Math.floor(skyline()*4),height=levels*2.89+.47;
    box(x,height*.5,z,w,height,7,['#acaba0','#b4a996','#9e998b'][j%3]);
    box(x,height,z,w+.19,.206,7.24,pale);
    for(let level=2;level<levels;level++){
      const y=level*2.89+1.51;
      box(x,y-.846,z+3.571,w-.22,.094,.192,cream);
      for(const k of [-1,0,1]){
        box(x+w*.308*k,y,z+3.533,w*.233,1.52,.064,'#445a5d');
        box(x+w*.308*k,y,z+3.597,.068,1.59,.073,pale);
      }
    }
  }
  for(let j=-4;j<=4;j++){
    const px=3.85*j;
    box(px,3.46,-34.61,3.9,6.92,1.17,'#b8afa2');
    for(let a=0;a<3;a++)for(const t of [-1,1])box(px+.86*t,1.14+2.16*a,-33.97,1.29,1.4,.14,'#5c7274');
    box(px,6.92,-34.12,3.89,.16,.56,'#797969');
  }
  // Beyond the school gate the pavement meets a cross street.
  // Return the shopfront glazing into masonry reveals, visible between the actors.
  box(0,-.014,-28.84,55,.046,5.58,'#656669');
  for(const h of [-1,1])box(0,.021,-28.84+h*2.76,55,.038,.12,cream);
  for(let j=-7;j<=7;j++)box(j*.53,.012,-28.84,.304,.005,3.16,'#d4d0be');
  for(let j=-4;j<=4;j++){
    const px=3.85*j;
    box(px,0,-32.78,3.85,.085,2.19,'#b7aea1');
    box(px,3.32,-33.865,3.59,6.54,.111,brick);
    for(const t of [-1,1]){
      for(const y of [3.3,5.46]){
        const cx=px+.86*t;
        box(cx,y,-33.753,1.29,1.4,.14,'#5c7274');
        box(cx,y-.703,-33.65,1.43,.09,.26,cream);
        box(cx,y,-33.657,.045,1.4,.052,cream);
        box(cx,y+.317,-33.657,1.29,.045,.052,cream);
      }
      box(px+.746*t,1.092,-33.69,1.47,2.18,.098,'#3e5555');
      box(px+.746*t,1.092,-33.605,.049,2.18,.079,iron);
      box(px+1.64*t,1.092,-33.576,.18,2.18,.35,cream);
    }
    box(px,2.26,-33.116,3.57,.088,1.49,j%2?'#74453b':'#315152').rotation.x=.146;
    box(px,2.14,-32.383,3.56,.175,.05,j%2?'#884739':'#42685a');
    box(px,6.74,-33.67,3.88,.132,.49,cream);
  }
  for(const s of [-1,1]){
    box(5.71*s,.22,-20.4,4.18,.44,.77,cream);
    for(let j=0;j<8;j++)oval(s*(3.93+j*.493),.61,-20.4,.442,.37+.14*sin(j),.441,j%2?'#53713c':'#456435');
    for(const z of [-18.61,-23.8]){
      const x=3.36*s;
      cyl(x,1.68,z,.058,3.36,iron,.043);cyl(x,.21,z,.128,.42,iron,.084);
      cyl(x,3.36,z,.182,.097,iron,.18);oval(x,3.61,z,.186,.234,.186,'porcelain');
    }
  }
  // White crow. Black eyes, folded primaries, feet gripping the classroom eave.
  const bird=group(7.556,3.884,.15);bird.rotation.y=-.752;
  const pearl='#f0ede1', wing='#dfdfd9',talon='#655950';
  oval(0,.161,-.021,.09,.109,.166,pearl,bird).rotation.x=-.43;
  oval(0,.239,.075,.069,.093,.079,pearl,bird).rotation.x=-.35;
  // The corvid's head turns around its neck. Bill and eyes share that pivot.
  const neck=group(0,.268,.087,bird);
  const skull=group(0,-.268,-.087,neck);
  const dome=new THREE.Mesh(new THREE.SphereGeometry(1,28,18),matOf(pearl));
  dome.scale.set(.069,.069,.078);dome.position.set(0,.311,.109);skull.add(dome);
  motion(t=>{
    const glance=clamp((t-1.78)/.59,0,1);
    neck.rotation.y=-.54*glance+.068*sin(t*1.65);
    neck.rotation.x=.07+.09*glance+.04*sin(2.71*t);
    neck.rotation.z=-.075*glance;
  },neck);
  // A curved upper ridge and short lower mandible, with a small overhang.
  const billMat=paint('#36333a',.4,.09);
  const billPts=[],billFaces=[];
  const sections=[[.158,.304,.028,.024],[.19,.305,.021,.019],[.221,.302,.014,.013],[.245,.298,.006,.007],[.252,.292,.001,.002]];
  sections.forEach(([z,y,w,h],j)=>{
    for(let k=0;k<16;k++){
      const u=pi*k/8;
      billPts.push(cos(u)*w,y+sin(u)*h,z);
      if(j){const a=j*16+k,b=j*16+(k+1)%16;billFaces.push(a-16,b-16,a,a,b-16,b)}
    }
  });
  const bill=new THREE.BufferGeometry();
  bill.setAttribute('position',new THREE.Float32BufferAttribute(billPts,3));bill.setIndex(billFaces);bill.computeVertexNormals();
  skull.add(new THREE.Mesh(bill,billMat));
  const mandible=cyl(0,.29,.20,.016,.081,'#1f1c26',.0015,skull);
  mandible.rotation.x=pi/2-.035;
  for(const s of [-1,1]){
    oval(.057*s,.321,.144,.014,.014,.015,'#cec4b8',skull);
    oval(.059*s,.321,.145,.0125,.0125,.0132,paint('#241a19',.15),skull);
    oval(.066*s,.326,.151,.003,.003,.003,'ivory',skull);
    oval(.02*s,.313,.188,.003,.0025,.006,'black',skull);
    for(let k=0;k<6;k++){
      const feather=oval(.047*s,.273-k*.009,.111-k*.008,.016,.034,.014,k%2?pearl:'#e9e4d9',skull);
      feather.rotation.x=.71;
    }
    oval(.065*s,.164,-.04,.042,.068,.149,wing,bird).rotation.x=-.362;
    for(let k=0;k<7;k++){
      const f=oval((.063+k*.005)*s,.115+k*.014,-.09+k*.007,.017,.016,.121,k%2?pearl:wing,bird);
      f.rotation.x=-.29-k*.023;
    }
    for(let k=0;k<4;k++){
      const f=oval(.097*s,.146+k*.014,-.021+k*.014,.012,.017,.062,k%2?'#f1ede5':'#e8e7e3',bird);
      f.rotation.x=-.49;
    }
    rod([s*.042,.126,-.023],[s*.039,.068,.007],.01,talon,bird);
    rod([s*.039,.068,.007],[s*.041,.011,0],.008,talon,bird);
    for(let n=-1;n<=1;n++){
      const toe=[s*.041+.024*n,.004,.046-.008*Math.abs(n)];
      rod([s*.041,.011,0],toe,.004,talon,bird);
      rod(toe,[toe[0]+n*.002,.001,toe[2]+.011],.002,'black',bird);
    }
    rod([s*.041,.011,0],[s*.041,.003,-.025],.003,talon,bird);
  }
  for(let k=-2;k<=2;k++){
    const f=oval(k*.019,.082,-.22,.02,.014,.132,k%2?wing:pearl,bird);
    f.rotation.set(-.181,-.071*k,0);
  }
  shade(7.607,.075,.34,.45,3.884);
  // The camera has its own unobstructed lane. Walking forward cues the six
  // graduates once, then they file through both sides of the same gate.
  const cast=[[-.735,-.53,1.01],[-1.64,.022,1.06],[-2.54,.29,.66],[1.72,-.06,-.28],[.724,-.531,-.49],[2.67,.333,-1.05]];
  const ramp=(v,a,b)=>{let f=clamp((v-a)/(b-a),0,1);return f*f*(3-2*f)};
  let progress=0,lastAdvance=-2;
  layout.procession=(saved)=>{
    if(saved){progress=saved.progress;lastAdvance=saved.lastAdvance}
    return {progress,lastAdvance}
  };
  layout.graduates=[];
  const cueAt=t=>finalShot()?Math.max(3,t):t;
  motion(t=>{
    // Do not run a reverse procession when the operator looks back.
    const next=finalShot()?1:clamp((4.45-feet.z)/(4.45-outside.z),0,1);
    if(next>progress){progress=next;lastAdvance=t;renderer.shadowMap.needsUpdate=true}
  });
  cast.forEach(([x,z,a],i)=>{
    const student=actor(i,x,z,a,'graduate'),side=Math.sign(x);
    const lane=[0,1,2,1,0,2][i];
    block(x,z,.55,.42);
    const body=obstacles.at(-1);
    const suitcase=i===3?prop(3,0,0,0,world,3):null;
    let caseBlock;
    if(suitcase){
      suitcase.userData.performer=true;suitcase.userData.live=true;packGraduation08([suitcase]);
      block(0,0,.445,.331);caseBlock=obstacles.at(-1);
    }
    layout.graduates.push({student,suitcase});
    motion(t=>{
      const time=cueAt(t),turn=ramp(progress,.004+.005*lane,.07+.005*lane);
      const d=clamp((progress-.049)/.951,0,1);
      const merge=ramp(d,.12,.535);
      const zTravel=19.77*d+(2-lane)*1.29*ramp(d,0,.23);
      const posX=x*(1-merge)+side*(.86+.129*lane)*merge;
      const posZ=z-zTravel;
      const walk=ramp(d,0,.023)*(1-ramp(d,.97,1))*(1-ramp(t-lastAdvance,.12,.43));
      const rot=a*(1-turn)-side*pi*turn+side*.138*sin(pi*clamp((d-.12)/.415,0,1))*lane;
      const glance=ramp(time,.8,1.76)*(1-turn);
      const gaze=i===0?.49*glance:i===1?.41*glance:i===3?-.39*glance:-side*.26*glance;
      const pitch=i===0?-.29*glance:i===1?.49*(1-glance)*(1-turn):i===3?.13*glance:.02;
      student.position.set(posX,0,posZ);student.rotation.y=rot;
      student.userData.walk(zTravel,walk,gaze+side*turn*(.12+.12*sin(1.81*t+i)),pitch);
      body.x=posX;body.z=posZ;
      if(suitcase){
        const hand=student.userData.grip.getWorldPosition(v3());
        suitcase.rotation.y=rot;
        suitcase.position.set(hand.x+.064*sin(rot),0,hand.z+.064*cos(rot));
        caseBlock.x=suitcase.position.x;caseBlock.z=suitcase.position.z;
      }
    },student);
    const H=2.47+.104*i+.39*sin(i),dx=.19*sin(2.15*i),Z=z+.885+.165*cos(1.85*i);
    const hat=group(x,H,Z),cloth=paint('#25233a',.94);
    hat.name='学士帽';hat.userData.performer=true;
    cyl(0,.052,0,.096,.103,cloth,.098,hat);
    box(0,.117,0,.277,.022,.277,cloth,.005,hat);
    cyl(0,.135,0,.015,.014,'brass',.014,hat);
    const cord=group(.141,.13,.088,hat);
    rod([0,.14,0],[.141,.13,.088],.0026,'#dcb04b',hat);
    rod([0,0,0],[.014,-.067,.003],.0025,'#dcb04b',cord);
    cyl(.014,-.075,.003,.008,.015,'brass',.007,cord);
    for(let j=0;j<7;j++){
      const angle=j*2*pi/7;
      rod([.014+.005*cos(angle),-.081,.003+.005*sin(angle)],[.017+.011*cos(angle),-.122,.003+.011*sin(angle)],.0025,j%2?'#d6a442':'#f2c170',cord);
    }
    const fallTime=Math.sqrt(2*H/9.81),rest=-.38+i*.71;
    const contact=shade(x,Z,.48,.44,.004);
    contact.material=contact.material.clone();contact.visible=false;contact.userData.performer=true;
    packGraduation08([hat,cord]);
    hat.traverse(o=>{if(o.isMesh)o.castShadow=false;});
    motion(t=>{
      const elapsed=Math.max(0,cueAt(t)-.26-i*.067),f=Math.min(elapsed/fallTime,1);
      const bounce=Math.max(0,elapsed-fallTime);
      hat.position.set(x+dx*f,H*(1-f*f)+Math.max(0,.83*bounce-4.905*bounce*bounce)+.002,Z+.131*f);
      hat.rotation.set((1-f)*(.55+i*.087),rest+2.6*f,(1-f)*(.31*i-.88));
      cord.rotation.z=(.69*sin(f*7+i)+.2)*Math.exp(-bounce*6);
      contact.visible=hat.position.y<.67;
      contact.position.set(hat.position.x,.0039,hat.position.z);
      contact.material.opacity=.96*Math.max(0,1-hat.position.y/.67);
    },hat);
  });
}
