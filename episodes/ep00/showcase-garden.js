// Compact exhibition model. The origin is the peach island, +X faces the gate.
export function garden(K,root){
 const {T,mat,mesh,group,box,cyl,rod,ball,ring}=K;
 const {PI,sin:S,cos:C,hypot:H,abs:A}=Math, tau=2*PI, step=tau/36, axis=22*step, pavilion=7.86;
 let seed=80711;
 const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const range=(a,b)=>a+(b-a)*random();
 const xyz=(u,r,y)=>[r*C(u),y,r*S(u)];
 const along=(g,m,a,b,w,h)=>{
  const [x,y,z]=a,[u,v,t]=b;
  return box(g,m,(x+u)/2,(y+v)/2,(z+t)/2,H(u-x,t-z),h,w,-Math.atan2(t-z,u-x))
 };
 const jade=mat('白玉栏',0xfff5d9,.44,.04,'marble',1.4),pale=mat('桥砖',0xf8e7ca,.59,0,'tile',1),
 stone=mat('廊柱',0xbeb198,.67,0,'stone',2),gold=mat('桃枝金',0xe7af51,.32,.7,'metal'),
 timber=mat('朱栏',0x882e1c,.48,.09,'wood'),eave=mat('飞檐',0x14483e,.52,.12,'tile',3),
 green=mat('滴水',0x37866f,.48,.21,'metal'),lead=mat('温室铜',0xac966a,.43,.58,'metal'),
 bark=mat('蟠桃树皮',0x755037,.82,0,'bark',2),rock=mat('山石',0x777665,.79,0,'stone',2),
 moss=mat('青苔',0x637330,.91,0,'leaf'),ink=mat('深木',0x412016,.59,.06,'wood');
 const band=(g,m,a,b,y,n=96)=>{
  const o=mesh(g,new T.RingGeometry(a,b,n),m,0,y,0);o.rotation.x=-PI/2;return o
 };
 // Walking surface and scenery share an island, three bridge mouths and a radial spur.
 function ground(x,z){
  const r=H(x,z),q=A(z);
  if(r<1.48)return null;
  if(r<=2.87||(x>=2.5&&x<=13.55&&q<=1.37)||(A(x)<=1.37&&q>=2.5&&q<=11.35))return 0;
  if(r>=10.95&&r<=12.31)return 0;
  const u=x*C(axis)+z*S(axis)-pavilion,v=A(z*C(axis)-x*S(axis));
  if(u>=1.04&&u<=3.62&&v<=(u<1.96?.61:.76))return 0;
  return Math.max(A(u),A(u)*.5+v*.866)<1.16&&H(u+.83,v)>.69?0:null
 }
 cyl(root,jade,0,-.48,0,3.26,3.05,.95,64);
 band(root,pale,1.04,3.22,0);band(root,gold,2.99,3.027,.008);
 cyl(root,stone,0,.10,0,1.17,1.26,.2,24);band(root,gold,1.08,1.15,.21,24);
 cyl(root,moss,0,.15,0,1.08,1.13,.16,24);
 band(root,pale,10.42,12.88,0);band(root,gold,11.01,11.04,.007);band(root,gold,12.26,12.29,.007);
 const roof=group(root);roof.visible=false;roof.userData.live=true;
 for(let i=0;i<36;i++){
  const a=i*step,b=a+step;
  along(root,stone,xyz(a,10.49,-.48),xyz(b,10.49,-.48),.24,.95);
  const cornice=i===0||i===35?roof:root;
  along(cornice,ink,xyz(a,10.47,3.49),xyz(b,10.47,3.49),.32,.32);
  along(cornice,gold,xyz(a,10.45,3.52),xyz(b,10.45,3.52),.36,.044);
  along(cornice,lead,xyz(a,12.8,3.67),xyz(b,12.8,3.67),.25,.26);
  if(![0,8,9,21,22,26,27,35].includes(i)){
   along(root,stone,xyz(a,10.52,.19),xyz(b,10.52,.19),.17,.39);
   along(root,timber,xyz(a,10.52,.82),xyz(b,10.52,.82),.13,.098);
   for(let j=1;j<=5;j++)cyl(root,timber,...xyz(a+j*step/6,10.52,.58),.034,.034,.41,5);
  }
  if(i!==0&&i!==35){
   along(root,timber,xyz(a,12.73,.4),xyz(b,12.73,.4),.2,.8);
   for(const h of [1,2.88,3.16])along(root,lead,xyz(a,12.74,h),xyz(b,12.74,h),.07,.07)
  }
  if(![0,9,22,27].includes(i)){
   const post=group(root,...xyz(a,10.54,0),-a);
   cyl(post,stone,0,1.72,0,.106,.135,3.44,10);
   for(const y of [.19,3.23]){
    box(post,stone,0,y,0,.32,.32,.32);
    box(post,gold,0,y+.09,0,.36,.045,.36)
   }
   for(const d of [-1,1])rod(post,timber,[0,2.7,0],[0,3.4,d*.71],.1,.08,6);
  }
  if(i){
   cyl(root,timber,...xyz(a,12.72,1.75),.095,.12,3.6,8);
   for(let j=0;j<4;j++){
    const r=t=>12.84-2.59*t*t,h=t=>3.77+3.15*t-1.01*t*t;
    const x=j/4,y=(j+1)/4;
    rod(i===1||i===35?roof:root,lead,xyz(a,r(x),h(x)),xyz(a,r(y),h(y)),.04,.04,6)
   }
  }
 }
 // Curved glass surface and copper ribs stay outside the central view cone.
 const glass=new T.MeshStandardMaterial({color:0xc8f7ee,metalness:.22,roughness:.16,opacity:.17,transparent:true,depthWrite:false,side:T.DoubleSide});
 const profile=[[12.82,0],[12.82,3.77],[12.68,4.49],[12.19,5.09],[11.38,5.56],[10.25,5.91]];
 const skin=(parent,points,offset,sweep,m=glass)=>mesh(parent,new T.LatheGeometry(points.map(v=>new T.Vector2(...v)),Math.round(72*sweep/tau),PI/2+offset,sweep),m);
 skin(root,profile,2*step,tau-step*4);
 for(const offset of [-2*step,step])skin(roof,profile,offset,step);
 skin(roof,profile.slice(1),-step,step*2);
 for(const [r,y] of profile.slice(2))for(let i=0;i<36;i++)
  along(i<2||i>33?roof:root,lead,xyz(step*i,r,y),xyz(step*(i+1),r,y),.055,.064);
 const cap=[[10.25,5.91],[8.65,6.63],[6.9,7.21],[5,7.68],[3,7.97],[1.1,8.09],[0,8.1]];
 skin(roof,cap,0,tau);
 for(let i=0;i<36;i++){
  const a=i*step;
  for(let k=0;k<cap.length-2;k++){
   const [r,y]=cap[k],[r2,y2]=cap[k+1];
   rod(roof,lead,xyz(a,r,y),xyz(a,r2,y2),.032,.032,5);
   along(roof,lead,xyz(a,r2,y2),xyz(a+step,r2,y2),.045,.05)
  }
 }
 ring(roof,gold,0,8.09,0,1.1,.069,36).rotation.x=PI/2;
 function bridge(a,from,to,width,count){
  const g=group(root,0,0,0,-a),len=to-from;
  box(g,stone,(from+to)*.5,-.22,0,len,.35,width);
  for(let i=0;i<count;i++){
   const x=from+(i+.5)*len/count;
   box(g,pale,x,-.062,0,len/count-.009,.112,width);
   for(const d of [-1,1]){
    const z=d*(width/2-.106);
    box(g,jade,x,.11,z,len/count,.22,.18);
    box(g,jade,x,.84,z,len/count,.108,.14);
    box(g,stone,x,.27,z,len/count,.11,.09);
    for(const k of [-.29,0,.29])box(g,jade,x+k*len/count,.54,z,.078,.49,.096);
    box(g,gold,x,.015,z*.88,len/count,.018,.034)
   }
  }
  for(let i=0;i<=count;i++){
   const x=from+i*len/count;
   for(const d of [-1,1]){
    const z=d*(width/2-.106);
    box(g,jade,x,.48,z,.183,1,.183);
    box(g,stone,x,.92,z,.232,.075,.232);
    cyl(g,jade,x,1.04,z,.061,.122,.16,6)
   }
   if(i%3===0)box(g,stone,x,-.65,0,.42,.81,width*.95)
  }
 }
 for(const a of [0,PI/2,-PI/2])bridge(a,2.8,10.43,3.6,7);
 // Keep the surface flush where the walks intersect the round platforms.
 box(root,pale,13.12,-.069,0,.86,.126,3.6);
 bridge(axis,9.63,10.44,2.42,1);
 const tea=group(root,...xyz(axis,pavilion,0),-axis);
 cyl(tea,jade,0,-.49,0,2.21,2.1,.98,6);cyl(tea,stone,0,-.24,0,2.23,2.23,.1,6);
 cyl(tea,ink,-.83,.4,0,.14,.25,.8,10);cyl(tea,timber,-.83,.81,0,.45,.42,.08,18);
 for(let i=0;i<10;i++)ball(tea,gold,-.83+range(-.2,.2),.907,range(-.19,.19),.06,.063,.06,6);
 for(let i=0;i<6;i++){
  const a=(i-.5)*PI/3,b=a+PI/3;
  cyl(tea,timber,...xyz(a,1.76,1.43),.087,.1,2.86,10);
  for(const y of [.15,2.63])cyl(tea,gold,...xyz(a,1.76,y),.131,.141,.1,8);
  along(tea,ink,xyz(a,1.76,2.79),xyz(b,1.76,2.79),.24,.27);
  if(i)for(const h of [.45,.94])along(tea,timber,xyz(a,1.76,h),xyz(b,1.76,h),h<.5?.33:.1,.097);
  const roof=(j,k)=>{
   const f=j/10,r=.03+2.61*k,d=A(f*2-1);
   return [r*(C(a)*(1-f)+C(b)*f),2.95+1.28*(1-k)**2+.32*d*d*k*k,r*(S(a)*(1-f)+S(b)*f)]
  };
  for(let j=0;j<10;j++)for(let k=0;k<5;k++){
   const p=roof(j,k/5),q=roof(j,(k+1)/5);
   rod(tea,green,p,q,j?.034:.075,j?.034:.075,5);
   patch(p,q,roof(j+1,(k+1)/5),roof(j+1,k/5))
  }
  rod(tea,green,roof(0,1),xyz(a,2.78,3.51),.078,.045,6)
 }
 cyl(tea,ink,0,4.31,0,.089,.18,.38,10);ball(tea,gold,0,4.56,0,.112);
 function surface(points,m,g=root,colors=null){
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(points,3));
  if(colors)geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  if(m.map){
   const uv=[];
   for(let i=0;i<points.length;i+=3)uv.push(points[i]*.30,points[i+2]*.30);
   geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  }
  geo.computeVertexNormals();m.side=T.DoubleSide;
  return mesh(g,geo,m)
 }
 function patch(a,b,c,d){(patch.verts??=[]).push(...a,...b,...c,...a,...c,...d)}
 surface(patch.verts,eave,tea);
 // A tapered, twisted bough network carries individual folded leaf blades.
 function limb(path,r,t,n=7,s=6){
  const curve=new T.CatmullRomCurve3(path.map(v=>new T.Vector3(...v)));
  const geo=new T.TubeGeometry(curve,n,1,s,false),pos=geo.attributes.position;
  for(let i=0;i<=n;i++){
   const p=curve.getPointAt(i/n);
   for(let j=0;j<=s;j++){
    const k=i*(s+1)+j,th=t+(r-t)*(1-i/n),f=th*(1+.12*S(6*PI*j/s+i*.61));
    pos.setXYZ(k,p.x+f*(pos.getX(k)-p.x),p.y+f*(pos.getY(k)-p.y),p.z+f*(pos.getZ(k)-p.z))
   }
  }
  geo.computeVertexNormals();mesh(root,geo,bark)
 }
 limb([[0,.08,0],[.17,.96,.09],[-.17,2.02,-.1],[.17,3.04,-.18],[-.48,4.63,.27]],.52,.115,17,12);
 for(let i=0;i<11;i++){
  const a=i*tau/11;
  limb([xyz(a,1.1,.185),xyz(a+.17,.57,.4),xyz(a+.3,.28,1.15),[-.12,.01*i+1.67,0]],.14,.085)
 }
 const leaves=[],colors=[],leafMat=new T.MeshStandardMaterial({vertexColors:true,roughness:.78});
 const palette=[0x2e571f,0x5b8119,0x86a829,0x486629,0xb3ae3a,0xd3c64e].map(c=>new T.Color(c));
 function blade(x,y,z,a,l,h,w,color){
  const u=C(a)*l,v=S(a)*l,dx=S(a)*w,dz=-C(a)*w;
  const p=[x,y,z],q=[x+u*.48,y+h*.6+w*.51,z+v*.48],t=[x+u,y+h,z+v],
   left=[x+u*.47+dx,y+h*.5,z+v*.47+dz],right=[x+u*.47-dx,y+h*.5,z+v*.47-dz];
  leaves.push(...p,...left,...q,...q,...left,...t,...p,...q,...right,...q,...t,...right);
  const light=range(.72,1.22);
  for(const k of [.55,.94,.86,.86,.94,1,.55,.86,.9,.86,1,.9])colors.push(color.r*k*light,color.g*k*light,color.b*k*light)
 }
 const orbMat=new T.MeshStandardMaterial({color:0xd6fff1,metalness:.38,roughness:.07,transparent:true,opacity:.53,envMapIntensity:2.9});
 const orbs=new T.InstancedMesh(new T.SphereGeometry(1,14,9),orbMat,24);
 root.add(orbs);
 const glint=new T.MeshBasicMaterial({color:new T.Color(3.1,2.13,1.29)});
 let nOrb=0;
 for(let i=0;i<14;i++){
  const a=i*2.39996,r=i<8?range(2.28,3.15):i<12?range(.81,1.74):.19,y=i<8?range(3.58,4.19):range(4.65,5.26);
  const tip=xyz(a,r,y);
  limb([[.04,1.81+.117*i,-.08],xyz(a-.33,r*.39,y-.62),xyz(a+.15,r*.77,y-.36),tip],.21-.009*i,.053,10,7);
  for(let j=-1;j<=1;j++){
   const angle=a+j*.32,rr=r+(i<12?range(.11,.94):range(.03,.28)),yy=y+range(-.14,.56),end=xyz(angle,rr,yy);
   limb([tip,xyz(angle,rr-.22,yy-.12),end],.059,.026,5,5);
   if(i<8){
    const [x,h,z]=end,L=range(.61,1.32),rad=range(.102,.183),cy=Math.max(2.31,h-L);
    rod(root,gold,end,[x,cy,z],.007,.007,4);
    cyl(root,gold,x,cy+rad,z,.028,.059,.059,8);
    orbs.setMatrixAt(nOrb++,new T.Matrix4().makeScale(rad,rad,rad).setPosition(x,cy,z));
    ball(root,glint,x+rad*.54,cy+rad*.77,z+rad*.30,.02,.018,.02,6);
    ball(root,glint,x,cy,z,rad*.19,rad*.26,rad*.19,7);
    ring(root,gold,x,cy-rad*.69,z,rad*.725,.006,12).rotation.x=PI/2
   }
   for(let j=0;j<3;j++){
    const u=angle+range(-.21,.21),w=rr+range(-.34,.53),h=yy+range(.08,.71),p=xyz(u,w,h);
    limb([end,[.5*(end[0]+p[0]),h-.17,.5*(end[2]+p[2])],p],.026,.011,4,4);
    for(let k=0;k<10;k++){
     const rad=range(.45,.92),b=k*2.4+a,dx=rad*C(b),dz=rad*S(b);
     const rise=range(-.29,.46)-rad*rad*.16;
     rod(root,bark,p,[p[0]+dx,h+rise,p[2]+dz],.011,.003,3);
     for(let l=1;l<=8;l++){
      const f=.19+l*.10;
      blade(p[0]+dx*f,h+rise*f,p[2]+dz*f,b+range(.26,1.37)*(l%2?1:-1),range(.14,.34),range(-.11,.19),range(.045,.086),palette[Math.min(5,Math.floor(random()*4+(rise>.13?1.94:0)))])
     }
    }
   }
  }
 }
 // Small shoreline outcrops, sword ferns and lily pads.
 const cobble=new T.IcosahedronGeometry(1,1),pos=cobble.attributes.position;
 for(let i=0;i<pos.count;i++){
  const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i),v=.96+.19*C(x*6+S(y*5)+4*z);
  pos.setXYZ(i,x*v,y*v,z*v)
 }
 cobble.computeVertexNormals();
 for(let i=0;i<54;i++){
  const a=i*2.4,r=i<38?range(9.1,9.97):range(5.78,8.4),x=C(a)*r,z=S(a)*r;
  if(A(x)<2.57||x>0&&A(z)<2.57||H(x-pavilion*C(axis),z-pavilion*S(axis))<2.95)continue;
  for(let j=0;j<4;j++){
   const h=range(.13,i<38?.86:.41),o=mesh(root,cobble,j===2?moss:rock,x+range(-.43,.43),-.44,z+range(-.44,.44));
   const d=H(o.position.x,o.position.z);
   if(d>9.46){o.position.x*=9.46/d;o.position.z*=9.46/d}
   o.scale.set(h*1.19,h,h*.87);o.rotation.y=a+j;
   for(let k=0;k<10;k++)blade(o.position.x,-.46+h*.78,o.position.z,random()*tau,range(.11,.46),range(.16,.58),.052,palette[k%4])
  }
  for(let j=0;j<4;j++){
   const d=range(.082,.19);
   cyl(root,moss,x+range(-1.16,1.16),-.462+random()*.015,z+range(-1.1,1.1),d,d,.012,8)
  }
 }
 // Hanging vines break up the repetitive bays without occupying the walkway.
 for(const bay of [3,7,13,16,17,19,26,30,32]){
  for(let i=0;i<3;i++){
   const angle=step*bay+range(-.055,.055),len=range(.53,1.55);
   const start=xyz(angle,10.39,3.47),end=xyz(angle+.013,10.34,3.47-len);
   rod(root,bark,start,end,.011,.004,3);
   for(let k=0;k<15;k++){
    const p=xyz(angle+.013*k/15,10.36,3.45-len*k/15);
    blade(...p,angle+PI+(k%2?-1:1),range(.10,.23),range(-.15,-.046),.052,palette[k%4])
   }
  }
 }
 surface(leaves,leafMat,root,colors);
 // Two advected, seamless fields perturb the pool's reflection and refracted caustics.
 const N=128,field=new Uint8Array(N*N*4),sites=Array.from({length:64},()=>[random(),random()]);
 for(let i=0;i<N*N;i++){
  const x=(i%N)/16,y=Math.floor(i/N)/16,u=Math.floor(x),v=Math.floor(y);
  let first=9,second=9;
  for(let a=u-1;a<=u+1;a++)for(let b=v-1;b<=v+1;b++){
   const s=sites[(a&7)*8+(b&7)],d=(a+s[0]-x)**2+(b+s[1]-y)**2;
   if(d<first){second=first;first=d}else second=Math.min(second,d)
  }
  field.set([255*Math.exp(-12*(second-first)),255*Math.min(1,first),random()*255,255],i*4)
 }
 const flow=new T.DataTexture(field,N,N);
 flow.wrapS=flow.wrapT=T.RepeatWrapping;flow.magFilter=T.LinearFilter;
 flow.minFilter=T.LinearMipmapLinearFilter;flow.generateMipmaps=flow.needsUpdate=true;
 const time={value:0};
 // A painted landscape in the outer glazing, only seen from inside the garden.
 const mountains=new T.ShaderMaterial({
  uniforms:{noiseMap:{value:flow}},side:T.BackSide,transparent:true,depthWrite:false,
  vertexShader:`varying vec3 point;
   void main(){point=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`uniform sampler2D noiseMap;varying vec3 point;
  void main(){
   float x=atan(point.x,point.z)*12.86,y=point.y;
   vec2 p=vec2(x,y);
   float ridge=sin(x*.85+sin(.73*x))*.27+.12*sin(x*1.9);
   vec3 color=vec3(.48,.67,.63);
   for(int i=0;i<3;i++){
    float j=float(i);
    vec2 q=vec2(x*.009,.23+j*.33);
    float grain=texture2D(noiseMap,q).g*.66+texture2D(noiseMap,q*3.).g*.23+texture2D(noiseMap,q*8.).g*.1;
    float edge=3.48-j*.88+.5*sin(x*.31+4.4*j)+ridge+.61*grain;
    float clumps=texture2D(noiseMap,p*.082).b;
    float notch=texture2D(noiseMap,p*vec2(.022,.003)+grain*.006).g;
    vec3 c=mix(vec3(.13,.23,.212),vec3(.019,.066,.045),j*.45);
    c*=.74+clumps*.28+notch*.79;
    c+=vec3(.12,.22,.19)*smoothstep(.0,1.57,edge-y);
    color=mix(color,c,smoothstep(-.05,.025,edge-y+.157*clumps));
   }
   gl_FragColor=vec4(color,1.-smoothstep(3.7,5.04,y));
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
  }`
 });
 skin(roof,[[12.86,.55],[12.86,5.06]],step,tau-2*step,mountains).renderOrder=-1;
 const pool=new T.ShaderMaterial({
  uniforms:{clock:time,noiseMap:{value:flow}},
  vertexShader:`varying vec2 p; varying vec3 eye;
  void main(){p=position.xy*vec2(1.,-1.);vec4 w=modelMatrix*vec4(position,1.);
  eye=cameraPosition-w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
  fragmentShader:`uniform sampler2D noiseMap;uniform float clock;
  varying vec2 p; varying vec3 eye;
  void main(){
   vec2 t=clock*vec2(.009,-.012);
   vec3 a=texture2D(noiseMap,p*.073+t).rgb;
   vec3 b=texture2D(noiseMap,p*.154-t*1.7+a.g*.04).rgb;
   vec2 uv=p*.25+.036*vec2(a.g,b.g);
   vec3 n1=texture2D(noiseMap,uv+t).rgb,n2=texture2D(noiseMap,uv*1.31-t).rgb;
   float d=length(p);
   float edge=min(min(d-3.17,10.49-d),min(abs(p.x)-1.8,abs(p.y)-1.8+step(p.x,0.)*16.));
   float soft=smoothstep(-.32,1.36,edge);
   float wave=sin(d*15.-clock*2.+n1.g*1.2);
   vec3 n=normalize(vec3(.18*(n1.g-.3)+.018*wave,1.,.18*(n2.g-.29)));
   vec3 r=reflect(-normalize(eye),n);
   float f=pow(1.-max(0.,dot(n,normalize(eye))),3.);
   vec3 c=mix(vec3(.004,.047,.042),vec3(.087,.357,.179),clamp(.19+a.g*.67+b.g*.33,0.,1.));
   c+=(n1.r*n2.r+.12*(n1.r+n2.r))*.22*vec3(1.,1.,.53);
   c+=vec3(.31,.54,.51)*f+vec3(.13,.24,.21)*pow(max(0.,r.y),18.)*(.17+.4*b.g);
   c*=.39+.61*soft;
   c+=vec3(1.,.83,.50)*pow(max(0.,dot(r,normalize(vec3(.17,1.,-.13)))),248.)*(.16+.49*b.r);
   gl_FragColor=vec4(c,1.);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
  }`
 });
 mesh(root,new T.CircleGeometry(10.66,96),pool,0,-.47,0).rotation.x=-PI/2;
 const veil=new T.ShaderMaterial({
  uniforms:{clock:time,noiseMap:{value:flow}},transparent:true,depthWrite:false,side:T.DoubleSide,
  vertexShader:`varying vec2 v;
   void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}`,
  fragmentShader:`uniform sampler2D noiseMap;uniform float clock;varying vec2 v;
   void main(){float wisps=texture2D(noiseMap,v*.48+clock*.018).g;
   float m=1.-smoothstep(.08,.49,length(v-.5));
   gl_FragColor=vec4(.78,.92,.84,m*(.068+.23*wisps));
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
   }`
 });
 const mist=new T.InstancedMesh(new T.PlaneGeometry(4,1.32),veil,18);
 for(let i=0;i<18;i++){
  const a=[.68,2.83,4.02,5.45][i%4]+range(-.22,.22);
  const m=new T.Matrix4().makeRotationFromEuler(new T.Euler(-1.05,-a,0,'YXZ'));
  mist.setMatrixAt(i,m.setPosition(...xyz(a,range(5.27,8.94),range(-.22,.19))))
 }
 root.add(mist);
 return {roof,ground,update(t){time.value=t}}
}
