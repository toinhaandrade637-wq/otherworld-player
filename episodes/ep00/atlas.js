// A vertical section of the live set. World metres, Y up, the start gate is north.
import * as T from 'three';
const vertexShader=`
 varying vec3 p,n,tint;
 varying vec2 st;
 uniform vec4 tile;
 void main(){
  vec4 v=vec4(position,1.);
  vec3 m=normal;
  tint=vec3(1.);
  #ifdef USE_INSTANCING
   v=instanceMatrix*v;
   mat3 a=mat3(instanceMatrix);
   m=a*(m/max(vec3(1.e-9),vec3(dot(a[0],a[0]),dot(a[1],a[1]),dot(a[2],a[2]))));
  #endif
  #ifdef USE_INSTANCING_COLOR
   tint*=instanceColor;
  #endif
  #ifdef USE_COLOR
   tint*=color;
  #endif
  st=uv*tile.xy+tile.zw;
  n=normalize(normalMatrix*m)*mat3(viewMatrix);
  p=(modelMatrix*v).xyz;
  gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
 }`;
const noise=`
 float hash(vec2 p){
  vec3 v=fract(vec3(p.xyx)*vec3(.1031,.103,.0973));v+=dot(v,v.yzx+33.33);
  return fract((v.x+v.y)*v.z);
 }
 float field(vec2 p){
  vec2 i=floor(p),u=fract(p);u=u*u*(3.-2.*u);
  return mix(mix(hash(i),hash(i+vec2(1,0)),u.x),mix(hash(i+vec2(0,1)),hash(i+1.),u.x),u.y);
 }
 float sq(vec2 x){return dot(x,x);}
`;
const fragmentShader=`
 varying vec3 p,n,tint;
 varying vec2 st;
 uniform sampler2D image;
 uniform vec3 ink,emit;
 uniform vec4 surface;
 uniform float grey;
 ${noise}
 float stroke(float x,float w,float px){
  return clamp(min(w*2.,w+.5*px-abs(x))/px,0.,1.);
 }
 void main(){
  vec2 q=p.xz;
  float h=p.y;
  bool park=p.x< -11.6&&p.z<27., vault=p.x>11.68&&p.z<17.;
  float cut=park?(p.x> -20.6?4.62:14.):vault?4.64:p.z>11.55&&p.z<24.2?3.95:6.51;
  if(length(q-vec2(0.,36.))<5.&&h>5.45)discard;
  if((surface.w<2.5&&h>cut)||park&&length(q+vec2(32.,0.))>26.2)discard;
  vec4 t=texture2D(image,st);
  if(t.a<surface.z)discard;
  vec3 a=ink*tint*t.rgb;
  vec3 N=normalize(n)*(gl_FrontFacing?1.:-1.);
  vec3 view=normalize(cameraPosition-p);
  vec3 L=normalize(vec3(-.48,.78,-.46));
  // Keep the section cuts and alpha silhouettes, replacing pigment and specular response.
  if(grey>1.5){
   gl_FragColor=vec4(vec3(.165+.51*max(0.,dot(L,N))+.08*max(0.,N.y)),1.);
   return;
  }
  vec3 R=reflect(-view,N);
  float spec=max(dot(R,L),0.),gloss=surface.x;
  vec3 c;
  if(park){
   float shaft=.5+.5*sin(1.1*q.x-.78*q.y);
   float sun=.44+1.4*smoothstep(.21,.8,.6*field(.31*q)+.2*field(q)+.2*shaft);
   float pool=length(q+vec2(32.,0.));
   c=a*(vec3(.27,.4,.36)+vec3(1.,.89,.61)*sun*max(dot(L,N),0.)*1.65);
   c+=vec3(1.,.87,.6)*sun*pow(spec,27.)*(.055+gloss*.48);
   if(surface.w==2.){
    float rip=field(q*.38)+.48*field(q*1.4)+.08*field(q*9.);
    float caustic=pow(abs(sin(15.*rip+q.y)*cos(2.*q.x+q.y+6.*rip)),10.);
    float glow=.5+.5*cos(pool*.79);
    c=mix(vec3(.003,.04,.042),vec3(.081,.32,.239),smoothstep(.32,1.32,rip+.15*glow));
    c+=vec3(.095,.19,.14)*caustic+.07*pow(field(q*1.9),9.);
    c*=.72+sun*.49;
   }
  }else if(vault){
   float shaft=length(q-vec2(51.,0.));
   float light=.64+1.46*exp(-.045*p.z*p.z)*(.64+.39*cos(p.x*1.05));
   float torch=exp(-.42*sq(vec2(mod(p.x,6.)-3.,abs(p.z)-5.84)));
   float lamp=exp(-1.6*sq(vec2(mod(p.x,6.),abs(p.z)-4.87)));
   float grit=field(q*1.17)*.42+field(q*3.)*.2+field(q*.44)*.38;
   a*=.54+grit*.89;
   if(abs(h)<.012){
    float f=abs(sin(p.x*3.14159)*sin(p.z*3.14159));
    a*=.84+.31*smoothstep(.02,.057,f);
   }
   if(shaft<8.3){
    light=(.57+1.35*max(0.,dot(normalize(q-vec2(51.,0.)),vec2(.7,.714))))*exp(.049*min(0.,h));
    torch=pow(.5+.5*cos(16.*atan(q.y,p.x-51.)),6.)*exp(-.48*pow(abs(shaft-6.35),2.));
   }
   c=a*((.37+max(dot(L,N),0.))*vec3(.73,.99,1.12)*light+vec3(2.,1.,.49)*torch);
   c+=vec3(.059,.027,.009)*torch;
   if(shaft<3.75&&h< -26.9){
    float ripple=field(q*2.05+.24*field(q*7.));
    float wave=pow(.5+.5*cos(shaft*28.+ripple*5.),5.);
    c+=vec3(.028,.089,.109)*(.22+ripple*.57+wave*.54)*exp(-.47*shaft*shaft);
   }
   if(shaft>8.3&&p.x>20.&&p.x<37.)c+=vec3(.089,.054,.026)*lamp;
   if(h>2.4&&abs(abs(p.z)-4.87)<.24&&p.x>20.&&p.x<37.)c+=vec3(1.6,.71,.19);
   c+=vec3(.45,.83,1.)*(.08+.8*gloss)*pow(spec,24.)*light;
  }else{
   float r=length(q);
   vec2 delta=abs(q)-vec2(9.7,3.2);
   float torch=exp(-.3*sq(delta)) +exp(-.27*sq(vec2(abs(p.x)-3.4,p.z+14.3)));
   float key=exp(-.062*sq(q));
   torch+=.78*exp(-.36*sq(vec2(abs(p.x)-3.65,p.z+10.)));
   torch+=.63*exp(-.61*sq(vec2(abs(p.x)-2.99,p.z-9.67)));
   float ca=exp(-1.36*sq(abs(q)-vec2(9.98,3.19)))+exp(-1.35*sq(vec2(abs(p.x)-3.49,p.z+14.33)));
   if(p.z>11.5)torch+=.68*exp(-.83*sq(vec2(abs(p.x)-2.,mod(p.z+1.2,3.17)-1.58)));
   if(p.z>24.)torch+=.42*exp(-.52*pow(abs(length(q-vec2(0.,36.))-10.),2.));
   c=a*(vec3(.58,.36,.32)+vec3(.96,.8,.69)*max(dot(L,N),0.)*(.38+key*1.18)
    +vec3(1.82,.87,.34)*torch);
   c+=vec3(1.,.66,.32)*(.12+.63*gloss)*pow(spec,22.);
   if(h>1.43&&h<2.61&&ca>.87)c+=vec3(1.71,.76,.19)*ca;
   if(r<2.9&&h<1.6)c*=1.25;
   if(h>3.3&&r<2.8)c*=.28+.31*max(0.,dot(N,L));
   if(gloss>.55)c+=a*(.5+.76*abs(R.z));
   if(surface.w==1.&&abs(h)<.024&&p.z<11.5){
    float angle=atan(p.z,p.x+.00001),px=max(.00001,length(fwidth(q))*.68);
    float rim=stroke(abs(r-3.505)-.027,.012,px)+stroke(abs(r-9.695)-.033,.014,px);
    rim+=stroke(r-5.76,.012,px)+stroke(r-10.4,.013,px);
    float star=abs(fract(angle*1.27324+.5)-.5)*r*.785398;
    float knot=min(abs(star-(r-5.76)*.079),abs(star-(9.66-r)*.079));
    rim+=stroke(knot,.009,px)*step(5.76,r)*step(r,9.66);
    rim+=stroke(sin(angle*16.)*r/16.,.007,px)*step(3.5,r)*step(r,10.4);
    float shine=.13*exp(-.21*sq(q))+.067*torch+.19*ca;
    float stress=field(q*2.+field(q*6.))*.51+.49*field(q*.75);
    c*=.64+.64*stress;
    c+=vec3(.038,.018,.012)*pow(1.-abs(stress-.47),48.);
    // Inlaid compass. Four narrow spokes meet each division in
    // the second ring. The angular width is constant in metres.
    float spokes=sin(12.*angle)*r/12.;
    float tick=stroke(spokes,.011,px)*smoothstep(2.8,3.1,r)*(1.-smoothstep(9.7,10.5,r));
    float dots=length(vec2(spokes,min(abs(r-5.75),abs(r-9.68))));
    tick+=stroke(dots,.049,px);
    float vein=field(2.7*q+.48*field(q*1.3));
    float fleck=smoothstep(.74,.845,field(q*30.))*.115;
    c*=vec3(.71,.8,.9)*(.84+.32*vein);
    c+=vec3(.8,.57,.35)*(rim*.37+.35*tick+fleck);
    c+=vec3(.83,.69,.63)*shine*(.61+field(q*.85)*.49);
    c+=vec3(.048,.042,.046)*exp(-.62*sq(vec2(abs(q.x)-1.34,q.y*.49)));
   }
  }
  if(h>3.2&&h<4.6&&length(q)<2.1&&surface.x>.48)c*=vec3(.76,.61,.51);
  c+=emit*mix(vec3(1.),t.rgb,surface.y);
  if(surface.w==3.)c*=.88+.35*field(q*3.5);
  if(surface.w==2.)c*=vec3(.66,.61,.56);
  
  if(grey>.5)c=vec3(.24)*(.33+max(0.,dot(L,N)));
  gl_FragColor=vec4(max(vec3(.0),c),1.);
 }`;

// Removable section fittings. Match the actual chords, do not substitute
// circles for the measured footprint or create walkable balconies.
function sectionKit(K,batch,hall){
 const {group,mat,box,rod,cyl,ring,ball}=K;
 const root=group(),tau=Math.PI*2;
 const bronze=mat('etched brass',0xb98653,.38,.61,'metal'),rim=mat('edge light',0xe4c088,.37,.76,'metal');
 const ashlar=mat('cut limestone',0x877567,.74,.12,'stone',2),wood=mat('cap',0x462229,.38,.24,'wood');
 const slate=mat('schist',0x42505a,.74,.24,'stone',2),iron=mat('ironwork',0x25313a,.63,.41,'metal'),jade=mat('verdigris',0x42837a,.62,.41,'metal');
 const glow=new T.MeshBasicMaterial({color:new T.Color(4.6,1.85,.48)});
 const trim=(o,m,x,y,z,r,d)=>{ring(o,m,x,y,z,r,d,128).rotation.x=-Math.PI/2};
 const wall=(x,z,u,v,y,d,m,edge)=>{
  const w=Math.hypot(u-x,v-z),o=group(root,(x+u)/2,0,(z+v)/2,-Math.atan2(v-z,u-x));
  box(o,edge,0,y-.34,0,w+.09,.27,d+.14);
  const n=Math.ceil(w/1.36);
  for(let j=0;j<n;j++)box(o,m,((j+.5)/n-.5)*w,y-.122,0,w/n-.027,.24,d);
  for(const k of [-1,1])box(o,edge,0,y+.006,k*(d*.5-.063),w+.035,.028,.044);
  return o
 };
 // Section plane through the continuous ring beam, independently of the
 // depth of the vestibule or the flat chord required for a swinging leaf.
 const {R,zn,zs,north,south,gateZ,arcs}=hall.rotunda;
 const radius=R+.1;
 const beam=(r,w,y,h,m)=>{
  const o=K.mesh(root,new T.CylinderGeometry(r,r,h,192,1,true),m,0,y,0);
  const lip=K.mesh(root,new T.RingGeometry(r-w,r,192),m,0,y+h*.5,0);
  lip.rotation.x=-Math.PI/2;
  K.mesh(root,new T.CylinderGeometry(r-w,r-w,h,192,1,true,0,-tau),m,0,y,0);
 };
 beam(radius+.326,.652,6.255,.384,wood);
 beam(radius+.354,.708,6.413,.064,bronze);
 // Individual radial voussoirs with open joints and a narrow brass filet.
 const blocks=96;
 for(let i=0;i<blocks;i++){
  const a=i*tau/blocks;
  const g=new T.RingGeometry(radius-.309,radius+.309,4,1,.00115,tau/blocks-.0023);
  const tile=K.mesh(root,g,i%12===0?rim:ashlar,0,6.454,0);
  tile.rotation.order='YXZ';tile.rotation.y=a;tile.rotation.x=-Math.PI/2;
 }
 for(const r of [radius-.316,radius+.316])trim(root,rim,0,6.46,0,r,.025);
 function top(x,z,s=1){
   const o=group(root,x,0,z);
   for(const [r,h,m] of [[.517,6.19,wood],[.5,6.31,bronze],[.451,6.4,ashlar],[.298,6.47,wood]])
    cyl(o,m,0,h,0,r*s,r*s,.084,24);
   trim(o,rim,0,6.493,0,.339*s,.023);
 }
 for(const [a,b] of arcs){
   top((R-.21)*Math.sin((a+b)/2),-(R-.21)*Math.cos((a+b)/2),.71);
 }
 for(const s of [-1,1]){
   for(const k of [-1,1])top(k*10.55,s*3.28,.93);
   top(s*3.7,gateZ+.35);top(s*(north-.3),zn+.055,.94);
   top(s*(R-.34)*Math.sin(.302),(R-.34)*Math.cos(.302));
   wall(s*north,gateZ,s*north,zn,6.409,.49,ashlar,bronze);
 }
 wall(-north,gateZ,north,gateZ,6.405,.61,ashlar,bronze);
 for(const k of [-1,1]){
  wall(k*(south+.15),zs,k*2.4,24.24,3.88,.48,ashlar,bronze);
  wall(11.25,k*5.5,17,k*5.5,4.48,.59,slate,iron);
  wall(11.25,k*3.88,11.25,k*5.5,4.48,.56,slate,iron);
  wall(17,k*5.5,17,k*10.4,4.48,.58,slate,iron);
  wall(17,k*10.4,43,k*10.4,4.48,.85,slate,iron);
  wall(43,k*10.4,43,k*2.5,4.48,.79,slate,iron);
  for(let j=0;j<=4;j++){
   const x=17+j*6;
   box(root,iron,x,1.74,k*11.38,1.54,5.2,2.8);
   box(root,slate,x,4.41,k*11.19,1.31,.34,2.65);
   for(const d of [-1,1])box(root,bronze,x+.45*d,4.598,k*11.2,.038,.034,2.63);
   if(!j)continue;
   for(const [r,h,m] of [[1.19,4.18,iron],[1.13,4.32,slate],[.93,4.47,iron],[.78,4.55,slate]])
    cyl(root,m,x-2,h,k*6.96,r,r,.14,12);
   trim(root,bronze,x-2,4.56,k*6.96,.83,.039);
   ball(root,glow,x-2,3.68,k*5.84,.157);
  }
 }
 const opening=Math.asin(2.25/12);
 for(let i=0;i<18;i++){
  const pt=j=>{const a=Math.PI+opening+j*(tau-2*opening)/18;return [12*Math.sin(a),36+12*Math.cos(a)]};
  wall(...pt(i),...pt(i+1),6.32,.61,ashlar,bronze)
 }
 for(let i=2;i<=30;i++){
  const a=i*tau/32;
  const o=group(root,51-8.02*Math.cos(a),0,8.02*Math.sin(a),a-Math.PI/2);
  box(o,slate,0,4.29,0,1.589,.49,.69);
  box(o,iron,0,4.33,-.3,1.62,.34,.076);
  if(i%4===0){
   box(o,iron,0,1.68,.73,1.18,5.65,2.29);box(o,slate,0,4.515,.71,.997,.127,2.14);
  }
 }
 // Cap the flanking walls, retaining the gap at the door and the view of the stair.
 for(const sign of [-1,1]){
  for(let j=0;j<=6;j++){
   const e=group(root,-19.39,0,sign*(3.31+2.95*j));
   box(e,jade,0,4.55,0,1.28,.089,2.92);
   for(let t=0;t<8;t++)box(e,bronze,0,4.614,t*.36-1.26,1.21,.041,.045);
  }
  for(const z of [3.1,8.2]){
   const e=group(root,-11.48,0,sign*z);
   if(z<4)box(e,wood,-2.92,2.22,-sign*.48,5.34,4.42,.33);
   else box(e,ashlar,-7.84,2.14,0,.42,4.4,11.);
  }
 }
 // Exposed portions of the greenhouse lie on the existing radius of 26 m.
 const end=Math.acos(12.6/26);
 for(let j=0;j<27;j++){
  const a=end+(tau-2*end)*j/26;
  const pt=b=>[-32+26*Math.cos(b)*Math.cos(a),2+26*Math.sin(b),26*Math.cos(b)*Math.sin(a)];
  for(let i=0;i<5;i++)rod(root,j%3?ashlar:rim,pt(.09*i),pt(.09*(i+1)),j%3?.073:.115);
 }
 for(let i=1;i<6;i++){
  const b=i*.09,r=26*Math.cos(b),end=Math.acos(12.6/r);
  const pt=j=>{const a=end+(tau-2*end)*j/104;return [-32+r*Math.cos(a),2+26*Math.sin(b),r*Math.sin(a)]};
  for(let j=0;j<104;j++)rod(root,i%2?ashlar:jade,pt(j),pt(j+1),.069);
 }
 batch(root);
 return root;
}
// Six seated scale figures only for the survey camera. The head and
// foot of the registry are kept free. Shoulder breadth ~0.46 m.
function company(K,batch){
 const {group,mat,cyl,ball,rod}=K;
 const skin=mat('warm light',0xb68261),hair=mat('hair',0x241916),boots=mat('boots',0x201914);
 const ironCloth=mat('trousers',0x252333);const coats=[0x49616e,0xc1822c,0x8b9f76,0x804849,0x314865,0x81707a];
 return [-1,1].map(s=>{
  const row=group();
  for(let j=0;j<3;j++){
   const o=group(row,0,0,(j-1)*1.70,-s*Math.PI/2);
   const coat=mat('wool',coats[j+(s===1?3:0)]),shirt=mat('linen',0xc6b79b);
   ball(o,coat,0,.755,.005,.186,.285,.137);
   ball(o,coat,0,.96,.049,.228,.109,.125);
   cyl(o,shirt,0,1.025,.064,.09,.12,.084);
   ball(o,skin,0,1.155,.089,.089,.131,.106);
   ball(o,hair,0,1.211,.072,.101,.094,.114);
   if(j===2)ball(o,hair,0,1.16,-.01,.071,.071,.078);
   for(const k of [-1,1]){
    const elbow=[k*.201,.771,.16],wrist=[k*.158,.815,.416];
    rod(o,coat,[k*.19,.948,.036],elbow,.076,.058);
    rod(o,coat,elbow,wrist,.06,.042);
    ball(o,skin,k*.158,.81,.466,.04,.031,.077);
    rod(o,ironCloth,[k*.089,.54,.016],[k*.09,.516,.349],.091,.065);
    rod(o,ironCloth,[k*.09,.516,.349],[k*.112,.081,.316],.068,.048);
    ball(o,boots,k*.112,.052,.398,.053,.051,.125);
   }
  }
  batch(row);return row;
 });
}
const resolve=`
 varying vec2 uv0;
 uniform sampler2D frame,depth;
 uniform float grey;
 uniform vec2 px;
 uniform mat4 inv;uniform vec3 eye;
 ${noise}
 float stroke(float x,float w,float px){
  return clamp(min(w*2.,w+.5*px-abs(x))/px,0.,1.);
 }
 // The non-playable backing is a recessed, engraved surface under the set.
 // Draw no routes or floors outside the real mesh.
 vec3 backing(vec2 p){
  float x=p.x,z=p.y;
  bool garden=x< -19.5;
  vec2 q=x>15.?p-vec2(51.,0.):garden?p+vec2(32.,0.):p-vec2(0.,z>22.?36.:0.);
  float angle=atan(q.y,q.x+.0001),r=length(q);
  float px=max(.001,fwidth(r)),t=angle*57.2958;
  float fade=(garden?1.-smoothstep(-26.,-19.5,x):x>15.?smoothstep(15.,24.,x):smoothstep(-19.5,-13.,x)*(1.-smoothstep(9.,15.,x)))*smoothstep(.0,6.,abs(z-22.)+abs(x)*.09);
  float sun=clamp(.55+.42*sin(angle*2.+.3),.0,1.);
  vec3 b=garden?vec3(.044,.074,.067):x>15.?vec3(.036,.051,.068):vec3(.071,.026,.025);
  float vein=field(p*.32+.74*field(p*.57))*.52+.26*field(p*1.37)+.22*field(p*6.);
  float u=r-(garden?26.:x>15.?9.4:12.);
  float groove=sin(r*12.);
  float s=x>15.?12.:18.;
  float zone=smoothstep(-.2,1.3,u)*(1.-smoothstep(9.,29.,u));
  float a=abs(fract(t/s+.5)-.5)*r*radians(s);
  float rad=max(0.,1.-abs(u-3.4)/.66);
  float tick=abs(fract(t/2.+.5)-.5)*r*.034907;
  float inlay=stroke(u-4.18,.034,px)+stroke(u-2.55,.043,px)+stroke(u-4.42,.021,px);
  inlay+=rad*stroke(tick,.04,px)*.52+stroke(a,.058,px)*.19;
  inlay+=stroke(abs(u-9.63)-.17,.026,px)*.48;
  vec3 gold=vec3(.35,.18,.076);
  b*=.14+zone*(.52+.31*cos(u*.86)+.06*groove);
  b*=.23+vein*vein*2.1;
  b+=gold*zone*inlay*.34;
  vec3 lower=mix(vec3(.005,.007,.009),vec3(.017,.010,.008),1.-smoothstep(1.,19.,abs(x)));
  return lower*(.22+vein*.78)+fade*b*(.24+sun*.63)*(.41+.59*smoothstep(-.1,3.1,u));
 }
 vec3 at(vec2 t){
  vec4 q=inv*vec4(t*2.-1.,texture2D(depth,t).x*2.-1.,1.);
  return q.xyz/q.w;
 }
 void main(){
  vec2 u=uv0;
  vec3 p=at(u),c=texture2D(frame,u).rgb;
  vec2 q=eye.xz+vec2(p.x,-p.y)*eye.y/max(-p.z,.01);
  if(texture2D(depth,u).r>.99999)c=grey>1.5?vec3(.029):backing(q);
  float grain=hash(gl_FragCoord.xy);
  vec2 d=vec2(cos(grain*6.283),sin(grain*6.283));
  float scale=max(.0001,-2.*p.z*inv[1][1]*px.y);
  float occ=0.,shadow=0.;
  vec2 ray=vec2(-.63,.77);

  for(int i=0;i<16;i++){
   d=mat2(-.737,-.676,.676,-.737)*d;
   vec3 diff=at(u+d*px*(1.6+float(i)*.087/scale))-p;
   float travel=(float(i)+grain)*.164;
   vec3 blocker=at(u+px*ray*(travel/scale));
   shadow=max(shadow,smoothstep(.08,.39,blocker.z-p.z-travel*1.35)*(1.-travel*.29));
   occ+=smoothstep(.025,.64,diff.z/(length(diff)+.001))*max(0.,1.-length(diff)*.22);
  }
  c*=exp(-.172*occ)*(1.-shadow*(q.x< -11.?.56:.47));
  if(grey<1.5&&q.x>11.&&p.z> -190.)c+=vec3(.003,.005,.006);
  if(q.x< -18.&&p.z> -190.){
   vec2 g=q+vec2(32,0);
   float r=length(g);
   float a=atan(g.y,g.x+.00001);
   float rib=abs(fract((a+.018)*9.54)-.5)*r*.1048;
   float rail=abs(fract((r-20.1)*1.15)-.5)*.8695;
   float dome=smoothstep(20.3,20.6,r)*(1.-smoothstep(26.8,27.2,r))*(1.-smoothstep(-20.,-18.,q.x));
   float glint=(stroke(rib,.061,scale)+stroke(rail,.042,scale));
   c+=(grey>1.5?vec3(.25):vec3(.21,.27,.265))*(.15+glint)*dome*(.74+.36*sin(3.*a));
  }
  if(abs(q.x)<11.1&&abs(q.y)<16.&&p.z> -190.)c*=.77;
  vec3 low=textureLod(frame,u,3.3).rgb;
  c+=.32*max(vec3(0.),low-.15)+.13*max(vec3(0.),textureLod(frame,u,4.2).rgb-.11);
  c*=1.-.53*smoothstep(.05,.48,sq(u-.5));
  gl_FragColor=vec4(c,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  gl_FragColor.rgb=clamp(gl_FragColor.rgb+(grain-.5)*.017,0.,1.);
 }`;

export function createSection(K,renderer,scene,camera,batch,hall){
 const shell=sectionKit(K,batch,hall),actors=company(K,batch);
 const flat=new T.DataTexture(new Uint8Array([255,255,255,255]),1,1);
 flat.needsUpdate=true;
 const grey={value:0},cache=new Map();
 function material(m){
  if(cache.has(m))return cache.get(m);
  const map=m.map,kind=['edge light','etched brass','cut limestone','cap','schist','ironwork','verdigris'].includes(m.name)?3:m.name==='court_polished'?1:m.uniforms?.nozzle?2:0;
  const shader=new T.ShaderMaterial({vertexShader,fragmentShader,vertexColors:!!m.vertexColors,
   side:m.side,uniforms:{image:{value:map||flat},ink:{value:m.color||new T.Color()},
    surface:{value:new T.Vector4(m.metalness||0,m.emissiveMap?1:0,m.alphaTest||0,kind)},
    tile:{value:map?new T.Vector4(map.repeat.x,map.repeat.y,map.offset.x,map.offset.y):new T.Vector4(1,1,0,0)},
    emit:{value:m.emissive?.clone().multiplyScalar(m.emissiveIntensity)||new T.Color(0)},grey}});
  cache.set(m,shader);return shader;
 }
 const rt=new T.WebGLRenderTarget(32,32,{type:renderer.extensions.has('EXT_color_buffer_float')?T.HalfFloatType:T.UnsignedByteType,
  depthTexture:new T.DepthTexture(32,32),generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter});
 const output=new T.Scene(),ortho=new T.OrthographicCamera(-1,1,1,-1,0,1),pixel=new T.Vector2();
 const post=new T.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:{
  grey,eye:{value:camera.position},frame:{value:rt.texture},depth:{value:rt.depthTexture},inv:{value:camera.projectionMatrixInverse},px:{value:pixel}},
  vertexShader:'varying vec2 uv0;void main(){uv0=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:resolve});
 const quad=new T.PlaneGeometry(2,2);output.add(new T.Mesh(quad,post));
 function draw(grade,chair,white=false){
  scene.add(shell,...actors);
  actors.forEach((o,i)=>{o.position.x=(2*i-1)*(1.2+.65*chair)});

  const {background,overrideMaterial}=scene;
  const exposure=renderer.toneMappingExposure,shadows=renderer.shadowMap.enabled;
  const changed=[],hidden=[];
  try{
   grey.value=white?2:overrideMaterial?1:0;
   scene.overrideMaterial=null;scene.background=new T.Color(0x0c0e12);
   renderer.shadowMap.enabled=false;renderer.toneMappingExposure=grade*1.11;
   scene.traverseVisible(o=>{
    if(o.isPoints||o.isSprite||o.isMesh&&o.material.transparent){
     hidden.push(o);o.visible=false;
    }else if(o.isMesh){
     changed.push([o,o.material]);o.material=material(o.material);
    }
   });
   renderer.getDrawingBufferSize(pixel);
   const scale=K.fast||K.eco?1:K.motionScale<1?K.motionScale:Math.min(1.6,Math.sqrt(3700000/(pixel.x*pixel.y)));
   pixel.multiplyScalar(scale).round();rt.setSize(pixel.x,pixel.y);pixel.set(1/pixel.x,1/pixel.y);
   renderer.setRenderTarget(rt);renderer.render(scene,camera);renderer.setRenderTarget(null);
   renderer.render(output,ortho);
  }finally{
   renderer.setRenderTarget(null);
   for(const [o,m] of changed)o.material=m;
   for(const o of hidden)o.visible=true;
   renderer.shadowMap.enabled=shadows;renderer.toneMappingExposure=exposure;
   scene.remove(shell,...actors);scene.background=background;scene.overrideMaterial=overrideMaterial;
  }
 }
 // Heights of the frame at floor level, in metres. Each pose can be
 // evaluated independently, including when reversing or seeking.
 const keys=[
  [0,0,0,8.1,6.2,'点名长桌'],
  [5,0,0,40,31,'三门庭'],
  [11,-32,0,34,40,'蟠桃仙树'],
  [16,-10,0,48,74,'白玉阶与三门庭'],
  [22,28,0,29,39,'钟表大厅'],
  [27,51,0,23,23,'螺旋石阶'],
  [34,0,10.5,81.5,127,'三域俯瞰']
 ];
 function frame(t,master){
  let i=1;while(i<keys.length-1&&keys[i][0]<t)i++;
  const a=keys[i-1],b=keys[i],u=T.MathUtils.smoothstep(t,a[0],b[0]);
  const lerp=j=>a[j]+(b[j]-a[j])*u;
  // Approach the well vertically so the inner edges of both turns
  // separate in perspective. Keep the framing at floor level unchanged.
  const altitude=k=>k[0]===27?25:k[0]===5?40:k[0]===0?30:master.pos[1];
  const y=altitude(a)*Math.pow(altitude(b)/altitude(a),u);
  camera.position.set(lerp(1),y,lerp(2));
  camera.rotation.set(-Math.PI/2,0,0);
  const height=k=>Math.max(k[3],k[4]/camera.aspect);
  const h=height(a)*Math.pow(height(b)/height(a),u);
  camera.fov=Math.atan(.5*h/y)*360/Math.PI;
  camera.updateProjectionMatrix();
  return u<.5?a[5]:b[5]
 }
 return {draw,frame,release:()=>rt.setSize(32,32),length:keys.at(-1)[0],dispose(){
  for(const m of cache.values())m.dispose();
  rt.dispose();flat.dispose();post.dispose();quad.dispose();
 }};
}
