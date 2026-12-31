import {batch} from './kit.js';

// A13 / A39 / A14. Local origin at table centre. Y is up, -Z points at the departure gate.
export function build(K) {
  const {T,group,mesh,box,cyl,ball,ring,rod,tube,mat,glow,shade,light,tex}=K;
  const root=group(),pi=Math.PI,tau=2*pi,{sin,cos,sqrt,abs,hypot}=Math;
  const M=(name,c,r,m,p='',scale=1)=>mat('court_'+name,c,r,m,p,scale);
  const gold=M('gild',0xeaae6e,.25,.83,'metal'),bronze=M('bronze',0xb37147,.31,.72,'metal'),
    copper=M('copper',0xc07247,.31,.77,'metal'),dark=M('patina',0x472921,.378,.58,'metal'),
    trim=M('brass',0xd89c68,.29,.7),wood=M('rosewood',0x51211b,.32,.16,'wood',2),
    col=M('column',0x362021,.25,.35,'marble',2),wall=M('wall',0x6c211c,.61,.06,'marble',2),
    stone=M('panel',0x501818,.397,.14,'marble',2),ivory=M('ivory',0xd7b899,.33,.08,'marble',2),
    floor=M('polished',0x682124,.328,.30,'marble',8),shadow=M('grooves',0x200d0c,.44,.2),
    velvet=M('velour',0x8a1424,.73,.016,'velvet',2),red=M('seats',0x770d1b,.76,0,'velvet'),
    wine=M('cloth',0x751022,.8,0,'velvet',2),sand=M('pillow',0xae6935,.73,0,'velvet'),
    paper=M('paper',0xf4dbab,.73,0,'paper'),bone=M('bone',0xffe2a3,.59,0),
    ember=new T.MeshBasicMaterial({color:new T.Color(3.1,1.53,.45)}),
    warm=new T.MeshBasicMaterial({color:new T.Color(1.55,.51,.12)}),
    lens=new T.MeshPhysicalMaterial({color:0xe7c69d,transparent:true,opacity:.19,roughness:.085,metalness:.16,side:T.DoubleSide});
  for(const m of [wood,velvet,red,wine,paper,bronze,copper,col,stone,dark,gold])m.side=T.DoubleSide;
  // Short-pile highlight across the folds at grazing view angles.
  for (const cloth of [velvet,wine,red]){
    cloth.onBeforeCompile=shader=>{shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>', [
      'float fuzz=pow(max(0.,1.-abs(dot(normal,normalize(vViewPosition)))),2.6);',
      'outgoingLight+=diffuseColor.rgb*vec3(.65,.5,.55)*fuzz + vec3(.023,.005,.004)*fuzz;',
      '#include <opaque_fragment>'
    ].join('\n'))};
  }
  function patch(n,m,f) {
    const pts=[],uv=[],ix=[];
    for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){
      pts.push(...f(i/n,j/m));uv.push(i/n,j/m);
      const a=j*(n+1)+i,b=a+n+1;
      if(i<n&&j<m)ix.push(a,a+1,b,b,a+1,b+1);
    }
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(pts,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    g.setIndex(ix);g.computeVertexNormals();return g;
  }
  const profile=(pairs,n=K.compact?9:K.eco?14:22)=>new T.LatheGeometry(pairs.map(([x,y])=>new T.Vector2(x,y)),n);
  function flat(p,m,x,y,z,r,w,n=96){let obj=ring(p,m,x,y,z,r,w,n);obj.rotation.x=-pi/2;return obj}
  function copy(p,o,x=0,y=0,z=0,ry=0){const q=o.clone();q.position.set(x,y,z);q.rotation.y=ry;p.add(q);return q}
  function polar(p,a,r,y=0,z=0){return group(p,r*sin(a),y,z+r*cos(a),a+pi)}
  function arc(p,m,r0,r1,y,a,b,n=40) {
    const g=new T.RingGeometry(r0,r1,n,1,a,b-a);let o=mesh(p,g,m,0,y,0);o.rotation.x=-pi/2;return o;
  }
  // Broad, soft candle bounce on the red wall panels, also visible outside the live-light radius.
  const wallPoolMap=tex(96,96,g=>{
    const ramp=g.createRadialGradient(48,48,0,48,48,48);
    for(let [at,c] of [[0,'#fffcd6'],[.16,'#db8941'],[.38,'#813d22'],[.72,'#2d1309'],[1,'#000000']])ramp.addColorStop(at,c);
    g.fillStyle=ramp;g.fillRect(0,0,96,96);
  });
  const wallPoolM=new T.MeshBasicMaterial({map:wallPoolMap,transparent:true,opacity:.19,blending:T.AdditiveBlending,depthWrite:false});
  const washM=new T.MeshBasicMaterial({map:tex(128,128,g=>{
    const ramp=g.createLinearGradient(0,0,0,128);
    for(let [at,c] of [[0,'#60270900'],[.06,'#d48242cc'],[.44,'#ac4b27af'],[1,'#44150600']])ramp.addColorStop(at,c);
    g.fillStyle=ramp;g.beginPath();g.moveTo(56,0);g.lineTo(72,0);g.lineTo(128,128);g.lineTo(0,128);g.closePath();g.fill();
    g.globalCompositeOperation='destination-in';
    const decay=g.createLinearGradient(0,0,128,0);
    for(let [at,c] of [[0,'#fff0'],[.47,'#ffff'],[.53,'#ffff'],[1,'#fff0']])decay.addColorStop(at,c);
    g.fillStyle=decay;g.fillRect(0,0,128,128);
  }),transparent:true,opacity:.124,blending:T.AdditiveBlending,depthWrite:false});
  const wallPoolG=new T.PlaneGeometry(1,1);
  function bounce(p,x,y,z,w,h,angle=0) {
    const o=mesh(p,wallPoolG,wallPoolM,x,y,z);
    o.scale.set(w,h,1);o.rotation.y=angle;o.userData.contact=true;return o;
  }
  const edgeBand=new T.CylinderGeometry(1,1,1,K.compact?12:K.eco?16:24,1,true);
  // A cast base, neck, capital and lip are turned from individual profiles, all heights in m.
  const base=profile([[.48,0],[.48,.045],[.46,.065],[.45,.145],[.43,.15],[.43,.18],[.397,.2],[.395,.62],[.42,.63],[.41,.68],[.36,.7],[.34,.76]]);
  const cap=profile([[.34,0],[.375,.04],[.36,.09],[.38,.14],[.39,.28],[.46,.39],[.47,.44],[.5,.47],[.5,.52]]);
  function column(p,x,z,h=7.5,scale=1){
    let q=group(p,x,0,z);q.scale.x=q.scale.z=scale;
    shade(q,0,0,0,2,2);
    mesh(q,base,dark);cyl(q,col,0,h/2,0,.325,.35,h-1,28);
    mesh(q,cap,bronze,0,h-.52,0);
    for(const [y,r] of [[.06,.47],[.19,.42],[.655,.407],[.755,.357],[h-.78,.347],[h-.46,.37],[h-.1,.48]])mesh(q,edgeBand,bronze,0,y,0).scale.set(r,.038,r);
    for(const y of [.17,.72,h-.72,h-.1]){
      const r=y===.17?.44:y===h-.1?.49:.363;
      mesh(q,edgeBand,trim,0,y,0).scale.set(r,.026,r);
    }
  }
  const stem=profile([[.22,0],[.22,.03],[.17,.065],[.108,.08],[.059,.16],[.035,.18],[.032,.27],[.065,.3],[.063,.345],[.034,.38],[.022,1.08],[.05,1.11],[.069,1.17],[.039,1.21],[.039,1.35],[.08,1.36],[.08,1.39]],16);
  const chandelier=group();
  mesh(chandelier,stem,bronze);
  for(let i=-2;i<=2;i++){
    let x=.145*i,y=1.52-.13*abs(i);
    if(i)tube(chandelier,bronze,[[0,1.07,0],[x*.4,1.03,0],[x,1.12,0],[x,y-.01,0]],.017,12,6);
    else cyl(chandelier,bronze,0,1.45,0,.016,.02,.17,10);
    cyl(chandelier,gold,x,y,0,.063,.024,.055,12);
    cyl(chandelier,bone,x,y+.11,0,.029,.03,.19,10);
    ball(chandelier,ember,x,y+.25,0,.021,.066,.021,8);
  }
  function candles(p,x,z,s=1,y=0,ry=0) {
    const q=copy(p,chandelier,x,y,z,ry);q.scale.setScalar(s);
    glow(q,0,1.57,0,0xff8734,1.29,.48);light(q,0,1.69,.21,0xff9a4b,5.6*s*s,4.8*s);shade(p,x,y,z,.8*s,.75*s);
  }
  const drape=patch(K.compact?24:K.eco?36:52,K.compact?5:K.eco?7:9,(u,v)=>{
    const t=2*u-1,w=.66+4*(v-.36)**2;
    return [t*w*.52,v*7.39,.12+(1.1-v*.05)*(.12*sin(u*16*pi)+.024*sin(u*32*pi))+.17*sin(pi*v)+.09*abs(t)];
  });
  const loop=patch(K.compact?9:K.eco?12:18,K.compact?11:K.eco?15:20,(u,v)=>[u-.5,7.52-(.28+1.02*v)*sin(u*pi)**.68,.14+.11*sin(9*pi*v)+.08*sin(pi*u)]);
  function curtain(p,x,z,s=1){
    let a=group(p,x,0,z);a.scale.x=s;
    mesh(a,drape,velvet);
    for(let n=0;n<2;n++)tube(a,bronze,[[-.36,2.51+n*.055,.31],[-.14,2.34+n*.055,.55],[.24,2.42+n*.055,.5],[.38,2.54+n*.055,.27]],.021,10,6);
    cyl(a,gold,.29,2.16,.5,.033,.075,.35,10);
  }
  function swag(p,w){let a=mesh(p,loop,wine,0,0,.17);a.scale.x=w;}
  const H=7.5;
  // The four openings are chords in a single rotunda. The gate sits at
  // the back of a short vestibule, outside the circular spring line.
  const R=11.5,north=4.5,south=2.25,gateZ=-15.5;
  const N=Math.asin(north/R),E=Math.asin(11/R),S=Math.asin(south/R);
  const zn=-sqrt(R*R-north*north),zs=sqrt(R*R-south*south),side=sqrt(R*R-121);
  const arcs=[[N,E],[pi-E,pi-S],[pi+S,pi+E],[tau-E,tau-N]];
  const at=(a,r=R)=>[r*sin(a),-r*cos(a)];
  const pts=[[-north,gateZ],[north,gateZ]];
  let throat;
  for(const [i,[a,b]] of arcs.entries()){
    for(let j=0;j<=32;j++)pts.push(at(a+(b-a)*j/32));
    if(i===1){
      throat=pts.length;
      pts.push([south,R],[-south,R]);
    }
  }
  const polished=[...pts.slice(0,throat),[south,R],[2.18,R],[2.18,24],[-2.18,24],[-2.18,R],[-south,R],...pts.slice(throat+2)];
  const court=group(root);
  // Form curved strips in a local tangent frame. Rotate each vertex normal
  // with its section, including on the rolled metal edges.
  const radial=(a,r=R)=>group(court,r*sin(a),0,-r*cos(a),-a);
  function bend(g,offset=0){
    const p=g.attributes.position,n=g.attributes.normal;
    for(let i=0;i<p.count;i++){
      const t=(p.getX(i)+offset)/R,r=R-p.getZ(i),x=n.getX(i),z=n.getZ(i);
      p.setXYZ(i,r*sin(t),p.getY(i),R-r*cos(t));
      n.setXYZ(i,x*cos(t)-z*sin(t),n.getY(i),x*sin(t)+z*cos(t))
    }
    return g
  }
  function band(q,m,w,y,z,h,d,x=0) {
    const g=new T.BoxGeometry(w,h,d,Math.max(4,Math.ceil(w/.32)),1,1);
    g.translate(0,0,z);mesh(q,bend(g,x),m,0,y,0);
  }
  // The arc abuts the flat side frames exactly at x = ±11.
  for(const [a,b] of arcs){
    const q=radial((a+b)/2),w=R*(b-a);
    band(q,wall,w+.012,H/2,-.16,H,.32);
    band(q,stone,w,.78,.03,1.56,.16);
    for(const y of [.09,.2,1.34,1.58,1.66,H-.29])band(q,y===1.58?gold:bronze,w,y,.122,.042,.155);
    const n=8,dx=w/n;
    for(let j=0;j<n;j++){
      const x=(j+.5-n/2)*dx;
      band(q,wood,dx-.073,.77,.122,1.07,.052,x);
      band(q,stone,dx-.156,.77,.153,.97,.035,x);
      for(const k of [-1,1])band(q,bronze,.021,.77,.168,1.055,.02,x+k*(dx-.117)/2);
    }
    for(const d of [-1,1]){
      const x=w*d/4;
      band(q,warm,w/2-.49,1.47,.145,.143,.032,x);
      const sw=loop.clone();sw.scale(w/2,1,1);sw.translate(0,0,.18);
      mesh(q,bend(sw,x),wine);
      const pool=radial((a+b)/2+d*(b-a)/4);
      bounce(pool,0,1.52,.255,w*.62,3.1);
      light(pool,0,1.6,.58,0xff8636,5,3.2);
      curtain(q,d*.51,.074,d*.69);
    }
    column(q,0,.21,H,.71);
  }
  function framed(x,z,rot,w,open,top,height=H) {
    const q=group(court,x,0,z,rot),panel=w/2-open;
    for(const d of [-1,1]){
      if(panel>0)box(q,wall,d*(open+panel/2),height/2,-.16,panel+.018,height,.32);
    }
    box(q,wall,0,(top+height)*.5,-.16,open*2+.04,height-top,.32);
    box(q,col,0,height-.12,0,w+.09,.24,.44);
    for(const y of [height-.233,height-.055])box(q,bronze,0,y,.18,w+.15,.042,.17);
    return q;
  }
  const northGate=framed(0,gateZ,0,2*north,2.4,5.6,9.18);
  for(const d of [-1,1]){
    const q=framed(11*d,0,-d*pi/2,side*2,2.1,5);
    for(const s of [-1,1]){
      column(q,s*3.28,.45,H,.93);
      candles(q,s*3.19,1.13,1.09);
      bounce(q,s*3.09,1.93,.431,2.95,4.5);
      swag(group(q,2.95*s,0,.11),2.04);
      curtain(radial(d*pi/2+s*.371),0,.13,s*.72);
    }
    column(northGate,d*3.7,.35,9.08);
    curtain(northGate,d*4.12,.055,d*.75);
    candles(northGate,d*3.49,1.12,1.12);
    bounce(northGate,d*3.396,1.962,.485,3.12,4.5);
    swag(group(northGate,d*3.44,0,.11),2.21);
    // A high coffer clears the rising seven-slot mechanism at 8.60 m.
    const depth=zn-gateZ;
    const aisle=group(court,north*d,0,(zn+gateZ)/2,-d*pi/2);
    box(aisle,wall,0,4.59,-.16,depth+.03,9.18,.32);
    box(aisle,stone,0,.695,.07,depth,1.39,.14);
    for(const y of [.12,1.28,1.45,6.27,7.42])box(aisle,bronze,0,y,.14,depth,.055,.12);
    box(aisle,warm,0,1.37,.147,depth-.3,.079,.034);
    for(const x of [-1.94,0,1.94])column(aisle,x,.13,7.5,.65);
    column(court,d*(north-.3),zn+.055,H,.94);
    curtain(court,d*(north-.92),zn-.142,d*.75);
    candles(court,d*3.65,zn+.59,.99);
    box(court,bronze,d*2.66,.002,(zn+gateZ)/2,.023,.004,depth);
    box(court,wall,d*(south+.14),H/2,(R+zs)/2,.28,H,R-zs+.05);
    const port=radial(pi+d*.302);
    column(port,0,.34);
    curtain(port,d*.63,.18,d*.85);
    candles(port,0,1.1,1.06);
    bounce(port,0,1.89,.445,2.78,4.1);
  }
  framed(0,R,pi,2*south,south,5.8);
  box(court,dark,0,9.24,(gateZ+zn)/2,north*2,.18,zn-gateZ+.24);
  // Transition above the gate from the cylindrical spring to the raised soffit.
  const lintel=radial(0);
  band(lintel,wall,2*R*N,7.99,-.14,2.42,.32);
  for(const y of [6.87,7.04,7.34])band(lintel,bronze,2*R*N,y,.068,.064,.19);
  for(const z of [zn-.88,gateZ+1.0])box(court,wood,0,9.05,z,north*2,.16,.16);
  for(const d of [-1,1]){
    const q=radial(d*pi/2);
    // Seal the narrow crescent between the straight lintel and the dome.
    box(q,dark,0,7.474,.21,side*2,.093,.79);
  }
  box(court,dark,0,7.477,R-.12,4.62,.09,.4);
  // The three-dimensional flooring only fills the wall polygon, avoiding overlap with adjacent rooms.
  function slab(parent,outline,material,y,d) {
    const s=new T.Shape(outline.map(([x,z])=>new T.Vector2(x,-z)));
    const g=new T.ExtrudeGeometry(s,{depth:d,bevelEnabled:false});
    let o=mesh(parent,g,material,0,y-d,0);o.rotation.x=-pi/2;
    const uv=g.getAttribute('uv');
    for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)/24,uv.getY(i)/24);
  }
  slab(court,pts,floor,0,.37);
  for(let i=-4;i<=4;i++) {
    box(court,dark,i*2.35,-.88,-1.6,.21,1.06,16);
    for(let s of [-1,1])rod(court,dark,[i*2.35,-1.37,-1.6+s*6],[(i+.48)*2.35,-.37,-1.6+s*8.5],.08,.08,6);
  }
  // Subpixel coverage on the actual stone surface keeps fine brass work continuous as the eye moves.
  function engrave(m){
    m.onBeforeCompile=shader=>{
      shader.vertexShader='varying vec3 slabPt;\n'+shader.vertexShader.replace('#include <project_vertex>',[
        '#include <project_vertex>',
        'vec4 pt=vec4(transformed,1.);',
        '#ifdef USE_INSTANCING',
        ' pt=instanceMatrix*pt;',
        '#endif',
        'slabPt=(modelMatrix*pt).xyz;'
      ].join('\n'));
      shader.fragmentShader=[
        'varying vec3 slabPt;',
        'float strip(float d,float w,float px){return clamp(min(2.*w,w+.5*px-abs(d))/px,0.,1.);}',
        shader.fragmentShader
      ].join('\n').replace('#include <metalnessmap_fragment>',[
        '#include <metalnessmap_fragment>',
        'bool lounge=slabPt.z>=24.24;',
        'vec2 p=slabPt.xz-vec2(0.,lounge?36.:0.);',
        'float radius=length(p), a=atan(p.y,p.x)/6.28318531;',
        'float dr=max(.0001,fwidth(radius)), px=max(.0001,length(fwidth(p))*.62);',
        'float d1=lounge?6.022:3.505, d2=lounge?9.112:9.695;',
        'float rim=max(strip(abs(radius-d1)-.024,.008,dr),strip(abs(radius-d2)-.03,.011,dr));',
        'rim=max(rim,strip(radius-(lounge?11.571:10.4),.012,dr));',
        'float rays=lounge?48.:32.;',
        'float cuts=(fract(a*rays+.5)-.5)*radius*6.28318531/rays;',
        'float recess=strip(cuts,.006,px)*step(d1,radius)*step(radius,lounge?11.571:10.4);',
        'if(!lounge){',
        ' float star=abs(fract(a*8.+.5)-.5)*radius*.78539816;',
        ' float knot=min(abs(star-(radius-5.76)*.079),abs(star-(9.66-radius)*.079));',
        ' rim=max(rim,max(strip(knot,.009,px)*step(5.76,radius)*step(radius,9.66),strip(radius-5.76,.009,dr)));',
        '}',
        'rim*=1.-smoothstep(.001,.01,abs(slabPt.y));',
        'diffuseColor.rgb=mix(diffuseColor.rgb*(1.-.56*recess),vec3(.56,.258,.098),rim);',
        'roughnessFactor=mix(roughnessFactor,.27,rim);',
        'metalnessFactor=mix(metalnessFactor,.75,rim);'
      ].join('\n'));
    };
  }
  engrave(floor);
  // One circular spring line and a concentric oculus at the crown.
  function crown(a,v){
    const r=1.27+(R+.17-1.27)*(1-v)**1.53;
    return [r*sin(a),H+3.8*(1-(1-v)**2.2),-r*cos(a)];
  }
  mesh(court,patch(160,18,(u,v)=>crown(u*tau,v)),dark);
  for(let i=0;i<80;i++){
    const path=Array.from({length:13},(_,j)=>crown(i*tau/80,j/12));
    tube(court,i%4===0?bronze:wood,path,i%4===0?.087:.052,16,6);
  }
  for(const [r,y,w] of [[R-.14,7.22,.082],[R-.08,7.38,.105],[R,7.49,.104]])flat(court,bronze,0,y,0,r,w,160);
  cyl(court,new T.MeshBasicMaterial({color:0xfff2da}),0,11.28,0,1.3,1.3,.04,64);
  for(let r of [1.25,1.4,1.6])flat(court,bronze,0,11.2,0,r,.07);
  glow(court,0,11.17,0,0xffe1aa,4,.27);
  light(court,0,9,0,0xffe7c9,41,15);
  // Skylight, lit from the crown, fading into the brass ring.
  const shaft=new T.ShaderMaterial({transparent:true,blending:T.AdditiveBlending,depthWrite:false,
    vertexShader:'varying vec2 st;varying vec3 v,n;void main(){vec4 p=modelViewMatrix*vec4(position,1.);v=-p.xyz;n=normalMatrix*normal;st=uv;gl_Position=projectionMatrix*p;}',
    fragmentShader:'varying vec2 st;varying vec3 v,n;void main(){float d=abs(dot(normalize(n),normalize(v)));float k=smoothstep(.1,.95,d)*pow(clamp(st.y,0.,1.),1.28);gl_FragColor=vec4(1.,.79,.55,.083*k);}'});
  mesh(court,new T.CylinderGeometry(1.2,2.48,10.21,64,1,true),shaft,0,6.1,0);
  // All six chairs share fabrication and are separately transformed, even during the pull test.
  function panel(p,w,h,r,d,m,x,y,z) {
    const s=new T.Shape();s.moveTo(-w/2+r,-h/2);s.lineTo(w/2-r,-h/2);
    s.quadraticCurveTo(w/2,-h/2,w/2,-h/2+r);s.lineTo(w/2,h/2-r);s.quadraticCurveTo(w/2,h/2,w/2-r,h/2);
    s.lineTo(-w/2+r,h/2);s.quadraticCurveTo(-w/2,h/2,-w/2,h/2-r);s.lineTo(-w/2,-h/2+r);s.quadraticCurveTo(-w/2,-h/2,-w/2+r,-h/2);
    const o=mesh(p,new T.ExtrudeGeometry(s,{depth:d,bevelThickness:r*.32,bevelSize:r*.3,bevelSegments:3,curveSegments:6}),m,x,y,z-d/2);
    return o;
  }
  const leg=profile([[.031,.003],[.032,.022],[.02,.038],[.028,.07],[.02,.1],[.02,.2],[.034,.23],[.032,.27],[.025,.285],[.043,.315],[.043,.346],[.032,.37]],12);
  const finial=profile([[.025,0],[.027,.03],[.019,.041],[.022,.06],[.014,.072],[.022,.095],[.025,.107],[.018,.126],[.005,.155],[.002,.163]],12);
  const seat=group();
  panel(seat,.4618,.44,.047,.068,red,0,.40096,0).rotation.x=pi/2;
  box(seat,wood,0,.353,0,.49,.072,.467);
  box(seat,bronze,0,.384,0,.49,.013,.472);
  for(let d of [-1,1]){
    for(let e of [-1,1]){
      mesh(seat,leg,wood,.209*d,0,.197*e);
      cyl(seat,gold,.209*d,.028,.197*e,.024,.035,.047,12);
      cyl(seat,bronze,.209*d,.273,.197*e,.033,.033,.015,12);
    }
    cyl(seat,wood,d*.239,.79,-.22,.025,.033,.835,14).rotation.x=-.051;
    mesh(seat,finial,bronze,d*.239,1.205,-.241);
    rod(seat,bronze,[d*.238,.4,.131],[d*.238,.62,.177],.018,.021);
    tube(seat,wood,[[.238*d,.684,-.23],[.238*d,.634,-.12],[.238*d,.631,.134],[.238*d,.648,.222]],.029,12);
    ball(seat,bronze,d*.238,.644,.213,.033,.034,.045);
    ball(seat,red,d*.238,.651,.008,.034,.023,.151);
  }
  const back=group(seat,0,.82,-.218);back.rotation.x=-.052;
  panel(back,.44,.61,.076,.044,wood,0,0,0);panel(back,.4,.557,.083,.05,wine,0,.005,.018);
  const crest=[[-.234,.203,0],[-.185,.31,0],[-.125,.367,0],[0,.435,0],[.125,.367,0],[.185,.31,0],[.234,.203,0]];
  tube(back,wood,crest,.032,26);
  for(let s of [-1,1]) {
    let p=group(back,0,0,s*.031);
    tube(p,bronze,crest,.009,26,6);
    for(let k=0;k<6;k++){
      ball(p,trim,s*.177,-.18+k*.073,.013*s,.005,.005,.008,6);
      ball(p,trim,s*(k-2.5)*.048,.26,.013*s,.005,.005,.008,6);
    }
  }
  ball(back,gold,0,.37,0,.043,.046,.027);
  for(let x of [-.08,.08])for(let y of [-.087,.087])ball(back,red,x,y,.049,.012,.012,.009,8);
  shade(seat,0,.001,0,1.05,.86,.86);
  seat.updateMatrixWorld(true);
  const chairSets=new Map(),moving=[];
  seat.traverse(o=>{
    if(!o.isMesh)return;
    const key=o.geometry.uuid+o.material.uuid;
    if(!chairSets.has(key))chairSets.set(key,{g:o.geometry,m:o.material,poses:[]});
    chairSets.get(key).poses.push(o.matrixWorld.clone());
  });
  for(let {g,m,poses} of chairSets.values()){
    let o=new T.InstancedMesh(g,m,6*poses.length);o.userData.live=true;
    o.castShadow=!m.transparent;o.receiveShadow=true;court.add(o);
    moving.push({o,poses});
  }
  let pull=0;
  const chairs=[];
  for(let s of [-1,1])for(let z of [1.7,0,-1.7])chairs.push({s,z});
  function seats(t) {
    pull=.65*Math.max(0,Math.min(t,1));
    const temp=new T.Matrix4(),transform=new T.Matrix4();
    for(let {o,poses} of moving){
      let i=0;
      for(let {s,z} of chairs){
        transform.makeRotationY(-s*pi/2);transform.setPosition(s*(1.2+pull),0,z);
        for(let pose of poses)o.setMatrixAt(i++,temp.multiplyMatrices(transform,pose));
      }
      // All six poses, including the complete pull, fit this conservative local envelope.
      o.instanceMatrix.needsUpdate=true;
      o.boundingSphere??=new T.Sphere(new T.Vector3(0,.68,0),3.08);
    }
  }
  seats(0);
  // Dining table, 4 mm folded shim in contact with the near right foot.
  shade(court,0,.001,0,3.4,7.3,.81);
  const tableLeg=profile([[.075,0],[.078,.029],[.067,.04],[.054,.09],[.037,.2],[.046,.29],[.072,.36],[.054,.44],[.075,.52],[.075,.69]],18);
  for(let s of [-1,1])for(let e of [-1,1]){
    let x=.615*s,z=2.495*e,h=s===1&&e===1?.004:0;
    const foot=mesh(court,tableLeg,wood,x,h,z);foot.scale.y=(.69-h)/.69;
    cyl(court,gold,x,.026+h,z,.079,.08,.014,18);shade(court,x,.001,z,.43,.46);
  }
  for(let i=0;i<4;i++)box(court,paper,.637,i*.001+.0005,2.504,.185,.001,.142,-.31);
  box(court,wood,0,.678,0,1.476,.125,5.372);
  panel(court,1.484,5.383,.021,.013,red,0,.74678,0).rotation.x=pi/2;
  for(let s of [-1,1]){
    box(court,gold,.744*s,.738,0,.014,.019,5.398);
    box(court,gold,0,.738,2.69*s,1.5,.019,.016);
    const apron=group(court,0,0,s*2.68,s>0?0:pi);
    mesh(apron,patch(108,8,(u,v)=>[1.476*(u-.5),.742-(.63+.013*sin(tau*u*12))*v,.015+.027*sin(u*tau*12)*v+.009*sin(u*tau*24)]),wine);
    tube(apron,bronze,Array.from({length:73},(_,k)=>[1.476*(k/72-.5),.112-.013*sin(tau*k/6),.02+.027*sin(tau*k/6)+.009*sin(tau*k/3)]),.005,96,5);
    box(court,wine,s*.74,.585,0,.025,.294,5.37);box(court,bronze,s*.745,.44,0,.023,.01,5.37);
  }
  const ink=tex(512,640,(g,w,h)=>{
    g.fillStyle='#eed6aa';g.fillRect(0,0,w,h);
    g.strokeStyle='#b97a60';g.lineWidth=1.6;g.strokeRect(29,34,w-61,h-70);g.strokeRect(36,40,w-75,h-83);
    g.fillStyle='#643322';g.textAlign='center';g.font='bold 34px serif';g.fillText('第 二 批 玩 家',w/2,95);
    for(let n=0;n<7;n++){
      const y=133+60*n;g.fillStyle='#27130e';
      g.fillText(['林序','阿野','陈默','周之之','程希','纪衡',''][n],160,y+38);
      g.fillStyle='#b78f72';g.fillRect(73,y+52,364,2);
    }
  });
  const pageMat=new T.MeshStandardMaterial({color:0xdcc9af,map:ink,roughness:.82,side:T.DoubleSide});
  function ledger(p,x,y,z) {
    let a=group(p,x,y,z);shade(a,0,.001,0,.82,.61);
    box(a,wood,0,.007,0,.555,.014,.367);
    for(let s of [-1,1]) {
      let page=group(a,.131*s,0,0);
      box(page,paper,0,.023,0,.256,.018,.355);
      for(let k=0;k<4;k++)box(page,bronze,0,.017+k*.004,0,.257,.0007,.356);
      mesh(page,patch(32,8,(u,v)=>[.259*(u-.5),.036+.043*sin(u*pi)**.71+.007*(v-.5),.353*(.5-v)]),s>0?pageMat:paper);
    }
    box(a,red,-.017,.033,.116,.013,.004,.248);
    rod(a,red,[.166,.095,-.096],[.312,.246,-.18],.006,.008);
    rod(a,gold,[.145,.076,-.085],[.166,.095,-.096],.001,.006);
    rod(a,bronze,[.305,.239,-.176],[.314,.248,-.18],.009,.01);
  }
  ledger(court,0,.76,1.43);
  lens.forceSinglePass=true;lens.depthWrite=false;
  lens.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',[
      'float edge=pow(max(0.,1.-abs(dot(normal,normalize(vViewPosition)))),3.);',
      'diffuseColor.a=.065+.42*edge;',
      'outgoingLight+=vec3(.18,.143,.11)*edge;',
      '#include <opaque_fragment>'
    ].join('\n'));
  };
  const glass=profile([[0,0],[.039,0],[.047,.135],[.044,.135],[.036,.009],[0,.009]],28);
  function cup(p,x,y,z) {
    mesh(p,glass,lens,x,y,z);flat(p,gold,x,y+.135,z,.045,.0018,32);flat(p,bronze,x,y+.006,z,.039,.003,24);
    cyl(p,lens,x,y+.033,z,.04,.037,.054);shade(p,x,y,z,.2,.17);
  }
  cup(court,-.482,.76,-2.195);
  // Roll-call desk and the observation frame share an adjustable side axis.
  const deskX=6.4,deskZ=-5.54,deskAngle=1.16;
  const registry=group(court,deskX,0,deskZ,-deskAngle);
  box(registry,wood,0,.836,0,1.92,.1,.74);
  box(registry,bronze,0,.787,0,1.927,.021,.75);
  for(let x of [-.818,.818])for(let z of [-.288,.288])mesh(registry,tableLeg,wood,x,0,z).scale.y=1.15;
  shade(registry,0,0,0,3,1.7);
  for(let i=0;i<16;i++){
    let x=.044*i-.33;box(registry,i%2?bone:paper,x,.898,0,.042,.022,.452);
  }
  for(let z of [-.18,.18])rod(registry,bronze,[-.36,.911,z],[.36,.911,z],.004);
  rod(registry,red,[-.28,.924,.14],[.073,.948,-.144],.014,.011);
  const mirror=group(registry,0,.36,-1.33);
  // The glazing has a fixed, selective reflection plate designed for the observation angle.
  const reflection=tex(1152,896,(g,w,h)=>{
    const field=g.createLinearGradient(0,0,w*1.12,h); 
    ['#46231f','#8a6150','#4a2724','#35191b','#877a70','#513934'].forEach((c,i)=>field.addColorStop(i/5,c));
    g.fillStyle=field;g.fillRect(0,0,w,h);
    for(let x=-200;x<=1300;x+=244){
      let curtain=g.createLinearGradient(x,0,x+145,0);
      for(let i=0;i<9;i++)curtain.addColorStop(i/8,i%2?'#8d332c77':'#2a0d1088');
      g.fillStyle=curtain;g.fillRect(x,0,145,h);
      g.fillStyle='#c99c6140';g.fillRect(x+144,0,3,h);
    }
    const haze=g.createRadialGradient(487,460,0,487,460,691);
    haze.addColorStop(0,'#cfc8b25c');haze.addColorStop(1,'#2f2e30a6');
    g.fillStyle=haze;g.fillRect(0,0,w,h);
    g.save();g.translate(w/2+7,550);g.transform(1,-.06,.32,.52,0,0);
    g.shadowColor='#24131190';g.shadowBlur=13;g.shadowOffsetY=19;
    const grad=g.createLinearGradient(-170,0,180,0);
    ['#714628','#dbaa6d','#ecd191','#c5a17b','#edc89a','#7c5529'].forEach((c,i)=>grad.addColorStop(i/5,c));
    g.fillStyle=grad;g.beginPath();g.moveTo(-170,-141);g.quadraticCurveTo(-107,-232,-20,-173);
    g.bezierCurveTo(60,-119,72,-196,156,-133);g.lineTo(164,112);g.lineTo(-162,112);g.closePath();g.fill();
    g.shadowColor='transparent';g.fillStyle='#67442c88';
    for(let j=-7;j<=7;j++)g.fillRect(j*18,-126,1.8,209);
    for(let j=-3;j<=2;j++)g.fillRect(-139,j*32,250,1.5);
    g.fillStyle='#805135';g.fillRect(-173,90,349,27);g.fillStyle='#ffda91';g.fillRect(-173,97,349,4);
    g.rotate(.92);g.fillStyle='#8f1726';g.fillRect(-163,-21,292,12);
    g.fillStyle='#ec6660';g.fillRect(-163,-18,292,3);
    g.fillStyle='#c19448';g.fillRect(-166,-22,14,14);g.fillRect(116,-22,16,14);
    g.beginPath();g.moveTo(132,-22);g.lineTo(156,-14);g.lineTo(132,-8);g.closePath();g.fill();g.restore();
    g.transform(1,0,-.62,1,0,0);for(let x of [266,394,1172,1252]){
      const beam=g.createLinearGradient(x,0,x+108,0);
      beam.addColorStop(0,'#ffede610');beam.addColorStop(1,'#ffede62c');
      g.fillStyle=beam;g.fillRect(x,0,x===266||x===1172?108:11,h);
    }
  });
  const silver=new T.MeshStandardMaterial({map:reflection,emissiveMap:reflection,emissive:0x716969,roughness:.185,metalness:.42});
  box(mirror,wood,0,1.4,0,3.6,2.8,.146);
  mesh(mirror,new T.PlaneGeometry(3.42,2.603),silver,0,1.4,.075);
  for(let d of [-1,1]){
    for(let m of [1,-1]) {
      box(mirror,bronze,1.747*d,1.4,.081*m,.092,2.792,.081);
      box(mirror,gold,0,1.4+1.357*d,.082*m,3.544,.042,.09);
      box(mirror,gold,1.691*d,1.4,.104*m,.018,2.654,.036);
      box(mirror,bronze,0,1.4+1.291*d,.1*m,3.39,.03,.041);
      let y=1.4+1.252*m;
      tube(mirror,gold,[[1.675*d,y-.357*m,.112],[1.59*d,y-.159*m,.112],[1.486*d,y-.043*m,.112],[1.24*d,y,.112]],.013,16,6);
      ring(mirror,trim,1.608*d,y-.072*m,.103,.044,.012,14);
    }
    const post=group(mirror,1.916*d,-.36,0);
    mesh(post,base,bronze).scale.setScalar(.421);
    cyl(post,col,0,1.824,0,.076,.107,3.127,18);
    for(let y of [.333,.551,1.661,1.866,3.177,3.334])cyl(post,trim,0,y,0,y<2?.116:.1,y<2?.116:.1,.042,16);
    mesh(post,finial,bronze,0,3.35,0).scale.setScalar(3.23);
    cyl(post,bronze,0,1.769,0,.124,.124,.351,16).rotation.z=pi/2;
    ball(post,gold,0,1.766,.113,.092,.098,.045,12);
    shade(post,0,0,0,.83,.7);
    tube(mirror,bronze,[[1.75*d,2.8,0],[.879*d,2.846,0],[.448*d,2.945,0],[0,3.139,0]],.041,22,8);
    tube(mirror,trim,[[1.75*d,2.8,0],[.871*d,2.801,0],[.409*d,2.89,0],[0,3.063,0]],.015,22,6);
  }
  ring(mirror,gold,0,2.944,.036,.149,.021);
  ball(mirror,bronze,0,2.949,.018,.073,.117,.049);light(registry,0,2.543,.681,0xffba7b,5.7,3.8);
  // Two intertwined repoussé snakes form the suspended loop. Individually modelled eyes, scales, jaw hoops, links.
  const sn=group(court,0,3.96,0);
  const scales=tex(1024,128,(g,w,h)=>{
    g.fillStyle='#593320';g.fillRect(0,0,w,h);
    for(let i=-1;i<33;i++)for(let j=-1;j<9;j++){
      const x=32*i+16*(j&1),y=16*j;
      const grad=g.createLinearGradient(x-6,y-8,x+6,y+8);
      grad.addColorStop(0,'#62382e');grad.addColorStop(.45,'#fce0b4');grad.addColorStop(.73,'#d39252');grad.addColorStop(1,'#764229');
      g.fillStyle=grad;g.beginPath();g.moveTo(x,y-14);g.lineTo(x+15,y);g.lineTo(x,y+14);g.lineTo(x-15,y);g.closePath();g.fill();
    }
  });
  const snakeSkin=new T.MeshStandardMaterial({map:scales,bumpMap:scales,bumpScale:.004,metalness:.74,roughness:.32});
  scales.repeat.set(3,1);scales.wrapS=T.RepeatWrapping;
  for(let d of [-1,1]){
    let body=group(sn,0,0,0,d===1?0:pi);
    // Both animals turn through a common horizontal figure eight. Their
    // spines separate vertically at the crossing by more than two radii.
    const path=Array.from({length:49},(_,i)=>{
      const a=pi*i/48;
      return [.754*cos(a),.04*cos(a)**2-d*.095*sin(a),-d*.315*sin(2*a)];
    });
    tube(body,snakeSkin,path,.065,128,12);
    let head=group(body,.757,.081,d*.037,-1.47*d);
    head.scale.setScalar(.54);
    ball(head,bronze,-.043,.024,0,.245,.113,.153,22);
    ball(head,trim,.11,.023,.002,.203,.072,.137,18);
    ball(head,dark,.126,-.032,.003,.201,.032,.125,16);
    ball(head,bronze,.109,-.061,.001,.187,.041,.119,18);
    for(let s of [-1,1]){
      tube(head,trim,[[-.135,.053,s*.13],[-.018,.093,s*.135],[.112,.091,s*.109],[.212,.054,s*.082]],.016,13);
      ball(head,dark,.039,.047,s*.132,.063,.038,.02,12);
      ball(head,red,.047,.048,s*.147,.042,.028,.019,12);
      ball(head,shadow,.053,.046,s*.162,.013,.023,.009,10);
      ball(head,bone,.063,.059,s*.169,.008,.008,.005,8);
      ball(head,dark,.224,.068,s*.076,.026,.012,.017,10);
      cyl(head,bone,.212,-.069,s*.094,.016,.002,.088,8);
    }
    ring(head,gold,.284,-.163,.003,.161,.016,36).scale.x*=.768;
    const x=d*.533,y=d===1?-.047:.087;
    // The back pair carry the two lobes. The front hanger forks below
    // its coupling, clear of the crossover and of both readers.
    rod(sn,bronze,[x,y,-.315],[x,7.32,-.315],.011);
    cyl(sn,gold,x,y+.136,-.315,.023,.043,.16,10);
    ring(sn,trim,x,y+.019,-.315,.089,.012,24).rotation.y=-d*.29;
    rod(sn,bronze,[0,.598,.315],[x,.069-y,.315],.009);
    ring(sn,bronze,x,.041-y,.315,.086,.011,22);
  }
  cyl(sn,bronze,0,3.96,.315,.011,.011,6.72,10);
  cyl(sn,gold,0,.665,.315,.032,.052,.15,12);
  ring(sn,trim,0,.603,.315,.063,.012,18);
  light(sn,.42,.86,1.01,0xffd9a1,3.1,3.4);
  light(court,0,3,1.3,0xffe2c9,7.5,7.8);
  // Axial return gallery, 4.5 m wide. Repeated pointed ribs stay clear of the walking envelope.
  const passage=group(root,0,0,11.5),length=12.74;
  box(passage,floor,0,-.16,length/2,4.51,.32,length);
  for(let d of [-1,1]) {
    box(passage,wall,d*2.4,2.1,length/2,.3,4.2,length);
    box(passage,wood,d*2.227,.638,length/2,.11,1.28,length);
    for(let y of [.11,1.12,1.28,3.87])box(passage,bronze,d*2.16,y,length/2,.12,.055,length);
    box(passage,bronze,d*1.4,.003,length/2,.016,.003,length);
    for(let i=0;i<30;i++)box(passage,col,d*2.165,.612,length*(i+.5)/30,.04,.904,length/30-.039);
  }
  const pointed=u=>{
    const x=sin((u-.5)*pi);
    return [2.25*x,3.86+1.905*sqrt((1-abs(x))*(1+.25*abs(x)))];
  };
  const coffer=M('vault',0x4f211a,.63,.024,'wood',2);
  mesh(passage,patch(40,2,(u,v)=>[...pointed(u),v*length]),coffer);
  for(let i=-5;i<=5;i++){
    const [x,y]=pointed(.5+i*.07);
    box(passage,i%2===0?dark:wood,x*.997,y-.012,length*.5,.044,.045,length);
  }
  for(let i=0;i<=6;i++) {
    const z=length*i/6;
    for(let d of [-1,1]){
      column(passage,d*2.155,z,3.92,.473);
      if(i>0&&i<6) {
        rod(passage,bronze,[2.15*d,2.34,z],[1.831*d,2.575,z],.029);
        cyl(passage,bronze,1.818*d,2.584,z,.096,.134,.078,8);
        cyl(passage,ember,1.818*d,2.73,z,.059,.088,.224,8);
        cyl(passage,bronze,1.818*d,2.89,z,.041,.095,.086,8);
        glow(passage,1.789*d,2.731,z,0xffa252,.91,.6);
        bounce(passage,2.217*d,2.64,z,2.74,3.36,-d*pi/2);
        if(i%2===0)candles(passage,1.857*d,z+.639,.788,0,-d*pi/2);
        light(passage,1.613*d,2.694,z,0xff9245,7.6,5);
      }
    }
    const row=Array.from({length:25},(_,j)=>[...pointed(j/24),z]);
    tube(passage,dark,row,i===0||i===6?.17:.079,40);
    for(let s of [-1,1])tube(passage,bronze,row.map(([x,y,k])=>[x*.967,y-.02,k+s*.075]),.018,40,6);
    if(i!==0&&i!==6)box(passage,shadow,0,.002,z,4.48,.003,.012);
    if(i===0||i===6) {
      mesh(passage,patch(40,1,(u,v)=>{
        const [x,y]=pointed(u);return [x,y+(5.85-y)*v,z];
      }),wood);
    }
  }
  // Allocate the exact mounting points now, even if the lounge is behind
  // the initial lens. Its collision circles and rendered furniture share them.
  const hall=group(root,0,0,36),loungeObstacles=[];
  const aperture=Math.asin(2.25/12),count=18,inc=(tau-2*aperture)/count;
  const withSofa=new Set([1,3,6,8,10,16]);
  const bays=Array.from({length:count},(_,i)=>polar(null,pi+aperture+(i+.5)*inc,12*cos(inc/2)));
  const listeners=[-.88,-.439,.005,.465,.9,2.33,-2.33,-1.605].map(a=>polar(null,a,7.332));
  function keepClear(p,x,z,r){
    const pt=new T.Vector3(x,0,z).applyQuaternion(p.quaternion).add(p.position);
    loungeObstacles.push([pt.x,pt.z+36,(r+.315)**2]);
  }
  for(const i of withSofa){
    const p=bays[i];
    keepClear(p,-.298,1.71,.372);
    keepClear(p,1.465,1.652,.158);keepClear(p,1.124,1.652,.182);
  }
  for(const p of listeners)keepClear(p,0,0,.935);
  function furnish(){
    if(hall.children.length)return null;
    // Annular stone tiers: two real risers and a level, obstruction-free central circuit.
    const loungeFloor=M('loungeFloor',0x692220,.356,.22,'marble',7);
    const paving=arc(hall,loungeFloor,5.8,12.1,0,0,tau,112).geometry.getAttribute('position');
    for(let i=0;i<paving.count;i++)if(paving.getY(i)>11.76)paving.setY(i,11.76);
    for(let [r,y] of [[5.8,-.145],[5.39,-.29]]){
      cyl(hall,stone,0,y-.056,0,r,r,.112,112);
      mesh(hall,new T.CylinderGeometry(r,r,.145,112,1,true),wood,0,y+.0725,0);
      flat(hall,bronze,0,y+.137,0,r,.015,112);
      flat(hall,trim,0,y+.003,0,r-.077,.007,112);
    }
    engrave(loungeFloor);
    for(let i=0;i<48;i++){
      let q=group(hall,0,0,0,tau*i/48);
      if(i%4===0){
        ball(q,warm,0,-.058,5.775,.057,.021,.018,8);glow(q,0,-.041,5.73,0xff8e37,.28,.45);
      }
    }
    // Eight independently faced segments. The central medallion is engraved into the podium, not the die itself.
    cyl(hall,wood,0,-.09,0,2.1,2.14,.4,96);
    for(let y of [-.249,.059,.097])flat(hall,y>.09?gold:bronze,0,y,0,2.11,.018);
    for(let i=0;i<8;i++){
      const a=i*pi/4,b=a+pi/4;
      arc(hall,i%2?copper:bronze,.39,2.015,.112,a+.017,b-.017,16);
      for(let r of [.52,1.915])arc(hall,gold,r,r+.014,.114,a+.038,b-.038,16);
      const p=group(hall,0,.116,0,a+pi/8);
      for(let j=0;j<3;j++){
        const r=.92+.241*j;
        if(i&(1<<j))box(p,dark,0,0,r,.57,.007,.074);
        else for(let s of [-1,1])box(p,dark,.183*s,0,r,.21,.007,.074);
      }
    }
    flat(hall,gold,0,.115,0,.342,.023,56);
    cyl(hall,dark,0,.113,0,.31,.31,.017,48);
    light(hall,0,3.27,0,0xffbc72,17,7);
    // Maroon velvet canopy, ribbed ceiling and oculus.
    cyl(hall,col,0,7.61,0,12.36,12.36,.32,80);
    const canopy=patch(224,16,(u,v)=>{
      const a=u*tau,r=2.41+2.4*v+.055*sin(84*a);
      return [r*sin(a),5.94+1.65*v**1.75,r*cos(a)];
    });
    mesh(hall,canopy,wine);
    for(let [r,y] of [[2.43,5.92],[2.5,6.04],[4.72,7.43],[9.91,7.36],[10.54,7.35],[11.58,7.27]])flat(hall,bronze,0,y,0,r,.065);
    cyl(hall,dark,0,5.96,0,2.45,2.4,.148,84);
    cyl(hall,warm,0,5.88,0,1.994,1.994,.03,72);
    // The wall gap is exactly one 4.5 m chord. Tables are radial; lamps, glasses and cushions do not float.
    const lampProfile=profile([[.15,0],[.158,.018],[.144,.045],[.09,.058],[.025,.116],[.017,.137],[.014,1.63],[.034,1.65],[.018,1.7]],16);
    const sofaFabric=M('sofa',0x7d2921,.78,.015,'velvet',2);
    sofaFabric.side=sand.side=T.DoubleSide;
    sofaFabric.onBeforeCompile=sand.onBeforeCompile=velvet.onBeforeCompile;
    const cushion=patch(K.compact?12:K.eco?18:28,K.compact?9:K.eco?12:18,(u,v)=>{
      const a=tau*u,b=pi*(v-.5),round=t=>Math.sign(t)*Math.pow(abs(t),.46);
      const x=round(cos(a))*round(cos(b)),y=round(sin(a))*round(cos(b)),z=round(sin(b));
      const seam=.021*Math.exp(-abs(z)*8);
      return [(.242+seam)*x,(.214+seam)*y,.118*z*(1+.16*x*y-.085*cos(9*pi*x)*abs(y)**8)];
    });
    function couch(p) {
      // Curved upholstery on a shaped, brass-capped base, 2.96 m chord.
      shade(p,0,0,.85,3.93,2.38);
      for(let d of [-1,1])for(let v of [.52,1.18]) {
        cyl(p,bronze,1.22*d,.12,v,.042,.024,.24,12);
        ball(p,bronze,1.22*d,.034,v,.043,.037,.045,8);
      }
      for(let [y,r,dy,dr,m] of [[.223,10.96,.062,.455,wood],[.282,10.96,.02,.453,bronze],[.38,10.96,.108,.45,sofaFabric],[.646,11.27,.265,.16,wine]]){
        // Close both ends in the same section as the upholstery. Ease the last 3 cm at the piping.
        const surface=patch(28,20,(u,v)=>{
          const i=Math.min(14,Math.round(28*abs(u-.5))), edge=i>11;
          const a=edge?Math.sign(u-.5)*(i===12?.132:.135):(u-.5)*.302;
          const taper=i===14?0:i===13?.91:1,l=tau*v;
          const rv=r+Math.sign(cos(l))*abs(cos(l))**.39*dr*taper;
          return [rv*sin(a),y+Math.sign(sin(l))*abs(sin(l))**.43*dy*taper,11.795-rv*cos(a)];
        });
        mesh(p,surface,m);
      }
      for(let d of [-1,1]){
        const pillow=mesh(p,cushion,d<0?wine:sand,d*.986,.67,.859);
        pillow.scale.x=d<0?1.117:.993;
        pillow.rotation.set(-.38,-d*.35,d*.22);
      }
      // The seam follows both the curvature of the timber and the lower hem of the seat.
      const welt=Array.from({length:13},(_,i)=>{const a=(i-6)*.0225;return [10.512*sin(a),.385,11.795-10.512*cos(a)]});
      tube(p,wine,welt,.007,16,5);
      cyl(p,dark,-.298,.434,1.71,.347,.347,.035,36);flat(p,bronze,-.298,.452,1.71,.344,.014,36);
      cyl(p,bronze,-.298,.214,1.71,.037,.051,.421,12);cyl(p,wood,-.298,.021,1.71,.195,.21,.039);
      cup(p,-.384,.452,1.635);cup(p,-.166,.452,1.796);shade(p,-.3,.001,1.71,.79,.84);
      let a=group(p,1.465,0,1.652);mesh(a,lampProfile,bronze);
      tube(a,bronze,[[0,1.69,0],[-.092,1.747,0],[-.315,1.752,0],[-.341,1.63,0]],.013,12,6);
      cyl(a,ember,-.341,1.568,0,.105,.182,.173,22);
      flat(a,gold,-.341,1.479,0,.181,.007,24);
      glow(a,-.341,1.481,0,0xffbc76,.62,.43);light(a,-.341,1.405,0,0xffa859,5.1,4.24);
    }
    const sofa=group();
    couch(sofa);
    for(const [i,p] of bays.entries()){
      hall.add(p);
      const w=24*sin(inc/2);
      box(p,wall,0,3.785,-.16,w+.035,7.57,.32);
      for(let y of [.086,.19,1.06,5.811,6.036,7.24])box(p,bronze,0,y,.036,w+.04,.047,.106);
      box(p,wood,0,.568,.027,w-.15,.856,.088);
      box(p,stone,0,3.36,.011,w-.41,4.289,.06);
      for(let s of [-1,1])box(p,bronze,s*(w/2-.211),3.36,.05,.025,4.289,.035);
      for(let j of [-1,0,1])box(p,wood,w/2-.04+j*.109,3.752,.17,.104,7.5,.32);
      if(i%3===0)column(p,-w/2,.222,H,.77);
      if(i===0||i===17)curtain(p,i===0?w/2-.3:-w/2+.3,.112);
      bounce(p,0,4.298,.21,w*.944,5.61).material=washM;
      if(withSofa.has(i))bounce(p,1.047,1.49,.234,w*.83,3.31);
      else if(i<12||i>15)bounce(p,0,1.851,.217,w*.936,3.75);
      if(withSofa.has(i)){
        copy(p,sofa);
      }
      else if(i<12||i>15)candles(p,0,.983,1.18);
      if(i>=12&&i<=15)curtain(p,0,.037,2.485);
      cyl(p,bronze,0,7.192,1.533,.119,.113,.207,12);cyl(p,warm,0,7.082,1.533,.099,.099,.019,12);
      if(i%2===0)light(p,0,5.946,1.54,0xffb887,15,7.1);
    }
    box(hall,wall,0,6.733,-11.882,4.55,1.884,.259);
    // Free-standing listening chairs with footrests and a short foot lamp, each on its own inset.
    const throne=group();
    cyl(throne,dark,0,.007,0,1.145,1.15,.017,48);
    cyl(throne,ivory,0,.018,0,1.046,1.046,.011,48);
    arc(throne,bronze,1.044,1.15,.024,0,tau,64);
    arc(throne,gold,1.125,1.149,.026,0,tau,64);
    for(let d of [-1,1]){
      for(let e of [-1,1]){
        mesh(throne,leg,bronze,d*.356,.02,e*.292).scale.y=.86;
        cyl(throne,gold,d*.356,.054,e*.292,.035,.048,.06,12);
      }
      const curve=[[.382*d,.343,.344],[.392*d,.515,.36],[.402*d,.585,.074],[.415*d,.881,-.286],[.445*d,1.93,-.504],[.449*d,2.305,-.601]];
      tube(throne,bronze,curve,.025,24);
      mesh(throne,patch(14,6,(u,v)=>{
        const pt=new T.CatmullRomCurve3(curve.map(p=>new T.Vector3(...p))).getPoint(u);
        return [pt.x,pt.y,pt.z*(1-v)+(-.324-.128*(pt.y-.343))*v];
      }),wood);
      cyl(throne,bronze,d*.138,.171,.698,.021,.034,.282,10);
    }
    box(throne,wood,0,.33,0,.819,.063,.719);
    box(throne,bronze,0,.37,0,.824,.023,.728);
    panel(throne,.745,.658,.068,.072,wine,0,.431,0).rotation.x=pi/2;
    let face=group(throne,0,1.355,-.438);face.rotation.x=-.124;
    panel(face,.882,1.978,.057,.044,wood,0,0,-.019);
    panel(face,.804,1.861,.048,.048,velvet,0,0,.039);
    for(let s of [-1,1])for(let j of [0,1,2]) {
      const x=.171*s,y=.661-.354*j;
      cyl(face,gold,x,y,.077,.062,.062,.021,16).rotation.x=pi/2;
      for(let n=0;n<3;n++)ball(face,dark,x+.029*sin(n*tau/3),y+.029*cos(n*tau/3),.089,.008,.008,.004,6);
    }
    ring(face,gold,0,.97,0,.066,.01,24);
    ball(throne,wine,0,.313,.699,.234,.08,.114);shade(throne,0,.027,0,1.94,1.31,.79);
    for(const p of listeners){hall.add(p);copy(p,throne)}
    // Large brass flaring horn, circular sections along its acoustic axis. Faces toward the dais.
    const phonograph=polar(hall,1.571,9.51);
    for(let j=0;j<4;j++){
      const r=3.116-.289*j,y=j*.144;
      cyl(phonograph,stone,0,y+.066,0,r,r,.132,72);
      cyl(phonograph,j===3?ivory:bronze,0,y+.138,0,r-.029,r-.011,.012,72);
    }
    for(let d of [-1,1]){
      cyl(phonograph,dark,d*.913,.9,0,.086,.195,.652);
      candles(phonograph,d*1.888,.407,.93,.577);
    }
    const bell=group(phonograph,0,2.534,.502);bell.rotation.x=pi/2;
    const horn=profile([[.119,-2.437],[.151,-2.216],[.195,-1.99],[.237,-1.645],[.33,-1.289],[.508,-.811],[.773,-.454],[1.045,-.28],[1.398,-.122],[1.654,-.042],[1.804,-.03],[1.857,-.014],[1.885,.026],[1.833,.059],[1.647,.046],[1.403,-.04],[1.16,-.119],[.876,-.247],[.689,-.408],[.474,-.73],[.249,-1.25],[.169,-1.654],[.091,-2.382],[0,-2.38]],88);
    const patina=copper.clone(),bands=[];
    patina.vertexColors=true;patina.roughness=.391;
    for(let i=0;i<horn.attributes.position.count;i++){
      const h=horn.attributes.position.getY(i);
      const c=.005+.995*Math.pow(Math.max(0,1+Math.min(0,h-.04)/1.46),3.28);
      bands.push(c,.77*c+.18*c*c,.74*c+.13*c*c);
    }
    horn.setAttribute('color',new T.Float32BufferAttribute(bands,3));
    patina.emissive.setHex(0xffffff);
    patina.emissiveMap=tex(32,256,g=>{
      const ramp=g.createLinearGradient(0,256,0,0);
      for(let [at,c] of [[0,'#000000'],[.3,'#120705'],[.53,'#662e15'],[.59,'#441706'],[.68,'#512110'],[.824,'#1e0b02'],[1,'#000000']])ramp.addColorStop(at,c);
      g.fillStyle=ramp;g.fillRect(0,0,32,256);
    });
    mesh(bell,horn,patina);
    for(let [r,y] of [[1.86,.03],[1.695,.07],[1.36,-.035],[1.215,-.086],[.99,-.166],[.737,-.358]])flat(bell,gold,0,y,0,r,.013,80);
    cyl(bell,shadow,0,-1.561,0,.202,.202,.039,44);
    tube(phonograph,bronze,[[0,2.534,-1.824],[0,2.387,-2.153],[0,1.805,-1.991],[0,1.06,-1.36],[0,.602,-1.234]],.155,18,14);
    light(phonograph,-.576,1.027,1.425,0xffb679,10,5.6);
    const lamps=batch(hall);
    hall.userData.live=true;
    return {hall,lamps};
  }
  // Branch doors are mounted at y=0. Obstruction and animated leaf checks are shared with both adjoining worlds.
  const doors=K.portals(root);
  // Keep the axial rooms and each portal separate for frustum culling.
  // The outer batch pass scans pilots inside live groups without baking their existing transforms again.
  // Batch *within* a moving door leaf. Its parent hinge and all slot materials stay independent.
  batch(passage);passage.userData.live=true;
  for(const portal of root.children.filter(o=>o.name.startsWith('portal-'))){
    for(const hinge of portal.children)if(hinge.userData.live&&hinge.children[0]?.isGroup){
      batch(hinge.children[0]);
    }
    batch(portal);portal.userData.live=true;
  }
  const deskCos=cos(deskAngle),deskSin=sin(deskAngle);
  // Floor height is measured at the feet. Leave 30 cm body radius plus a small step tolerance.
  const candleX=(R-1.1)*sin(.302),candleZ=(R-1.1)*cos(.302);
  function ground(x,z) {
    const ax=abs(x),az=abs(z);
    if(z<11.5){
      if(z>11.04&&ax>=1.585)return null;
      if(z< -14.8||ax>11.00001)return null;
      // Union the disc with four clear thresholds. A convex half-plane
      // test across the entire outline would amputate the vestibule.
      const radius=hypot(x,z);
      const sideDoor=az<1.77&&ax<=11.00001;
      const northDoor=z<zn+1.12&&ax<3.68;
      const corridor=z>zs-1.08&&ax<1.585;
      if(!sideDoor&&!northDoor&&!corridor&&radius>R-.88)return null;
      if(ax>9.38&&az>=1.77&&az<4.35)return null;
      if(z>9.46&&ax>=1.585&&ax<4.41)return null;
      if(z<zn+1.22&&ax>=2.94)return null;
      if(z< -13.88&&ax>=2.07)return null;
      if(hypot(ax-candleX,z-candleZ)<.61||hypot(ax-3.65,z-zn-.59)<.61)return null;
      if(ax<1.077&&az<3.055)return null;
      if(abs(ax-1.2-pull)<.59&&Math.min(az,abs(az-1.7))<.59)return null;
      const a=(x-deskX)*deskCos+(z-deskZ)*deskSin,b=-(x-deskX)*deskSin+(z-deskZ)*deskCos;
      if(abs(a)<1.28&&abs(b)<.71||abs(a)<2.445&&abs(b+1.33)<.677)return null;
      return 0;
    }
    if(z<24.24){
      if(ax>=(z>23.85?1.48:1.585))return null;
      for(let i of [2,4])if(hypot(ax-1.857,z-11.5-length*i/6-.639)<.548)return null;
      return 0;
    }
    const r=hypot(x,z-36);
    // Allow the outer aisle up to the actual sofas, keeping the curtain return clear at the arch.
    if(r>10.155&&!(z<26.28&&ax<1.48+Math.max(0,z-25.22)))return null;
    if((x-9.51)**2+(z-36)**2<3.435**2||r<2.462)return null;
    if(r>6)for(const [a,b,sq] of loungeObstacles)if((x-a)**2+(z-b)**2<sq)return null;
    return r<5.39?-.29:r<5.8?-.145:0;
  }
  function zone(x,z) {
    if(z>=24.24){
      if(x>4.4&&abs(z-36)<4.3)return '留声机前';
      return hypot(x,z-36)<5.82?'中央八面骰台':'休息区';
    }
    if(z>11.49)return '入口走廊';
    if(z< -8.5)return '七槽门厅';
    if(x>3.79&&z< -3.5)return '观察玻璃';
    if(x< -7&&abs(z)<3)return '左门 · 万象花园';
    if(x>7&&abs(z)<3)return '右门 · 遗失博物馆';
    return abs(x)<3.51&&abs(z)<3.71?'点名长桌':'三门庭';
  }
  const shots=[
    ['court','三门庭',[0,1.83,10.93],[0,2.28,-3.5],71.5],
    ['cHigh','长桌俯视',[0,7.05,10.56],[0,1.53,-1],63],
    ['cBack','长桌回望',[0,1.92,-4.67],[0,1.808,8],48],
    ['cTable','名册与红笔',[.344,1.236,2.131],[.002,.789,1.453],31],
    ['cPaper','桌脚折纸',[1.016,.102,2.804],[.606,.056,2.497],29],
    ['cSnake','双头蛇环',[0,4.89,1.93],[0,3.99,0],34],
    ['cRegistry','观察侧',[2.272,1.886,-3.38],[6.651,1.519,-5.644],46],
    ['cMain','七槽出发门',[0,2.62,-6.1],[0,3.345,-15.51],48],
    ['cGarden','左门 · 万象花园',[-4.07,2.172,0],[-11,2.743,0],51],
    ['cMuseum','右门 · 地狱遗失博物馆',[4.26,2.23,0],[11,2.743,0],51],
    ['cGallery','入口走廊',[0,1.571,11.957],[0,1.712,28.42],54],
    ['cLounge','环形休息区',[-.453,2.176,24.449],[.856,1.63,36.515],54],
    ['cHorn','留声机',[.71,2.176,36],[9.483,2.236,36],39],
    ['cChair','高背椅与脚踏',[2.748,1.36,39.419],[.077,1.07,43.142],41],
    ['cSofa','弧形沙发',[-8.268,1.151,35.862],[-10.676,.721,33.241],37],
    ['cDais','八面骰台',[-2.42,2.58,31.682],[0,.27,36],37],
  ];
  const anchor=[0,0,4],entrance=[0,0,27];
  const paths=[
    {name:'休息区至七槽门',points:[[0,-.29,32.8],[0,-.29,30.67],[0,-.145,30.43],[0,0,30],entrance,[0,0,23.85],[0,0,11.5],anchor,[-2.745,0,3.644],[-2.745,0,-3.529],[0,0,-4],[0,0,-9.312],[0,0,-14.43]]},
    {name:'长桌至花园左门',points:[anchor,[-2.86,0,3.498],[-4.453,0,0],[-8,0,0],[-11,0,0]]},
    {name:'长桌至博物馆右门',points:[anchor,[2.86,0,3.498],[4.453,0,0],[8,0,0],[11,0,0]]},
    {name:'骰台环行至留声机',points:[entrance,[0,0,29.988],[0,-.145,30.48],...Array.from({length:31},(_,i)=>[-4.52*sin(tau*i/40),-.29,36-4.52*cos(tau*i/40)]),[5.52,-.145,36],[5.99,0,36]]},
  ];
  return {root,shots,paths,ground,zone,doors,seats,furnish,outline:pts,polished,rotunda:{R,zn,zs,north,south,side,gateZ,arcs}};
}
