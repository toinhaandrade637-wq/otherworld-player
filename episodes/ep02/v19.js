// EP02 • 山城水厂 V19. Only apply to the verified b483a89cca3033 source.
// Physical survey and camera bank are retained. Coordinates below refer to
// original source lines, so unrelated portal updates cannot disturb the edits.
(function(root){
'use strict';
const body=f=>f.toString().slice(f.toString().indexOf('{')+1,-1);
function gravity(){
// Gravity sweeps are in metres. Gate sensors require voluntary cart motion.
// An untethered shift ends at a wall, in the net or at the harness stop.
// The rope stop never earns delivery or rescue credit.
function resolveSlide(m,end){
 for(const side of ['W','E']){
  const f=m.falling[side]; if(!f)continue;
  const p=m.pawns[side],v=S.AXES[f.axis],t=Math.max(0,end-f.at),reach=v[1]?1.18:2.35;
  if(f.id!==p.id||m.outList.includes(p.id)){delete m.falling[side];p.lift=0;continue}
  const stop=Math.sqrt(2*reach/S.G0),d=Math.min(reach,.5*S.G0*t*t);
  if(v[1]){
   const retract=S.S(t,stop,stop+.73);
   p.lift=(f.height+v[1]*d)*(1-retract);
   if(t>=stop+.73){p.lift=0;delete m.falling[side]}
   continue
  }
  const state=frame(m);
  let turn=0;
  while(f.traveled<d-1e-8&&turn++<70){
   const ds=Math.min(.04,d-f.traveled);
   if(v[2]<0&&p.x> -14.46&&p.x< -8.36&&p.z>10.37&&p.z-ds<=10.37){
    const hit=f.at+Math.sqrt(2*(f.traveled+p.z-10.37)/S.G0);
    p.z=10.371;delete m.falling[side];dropPlayer(m,p.id,hit,false);break
   }
   const n=step(p,v[0]*ds,v[2]*ds,state);
   f.traveled+=ds;
   if(n<ds*.7||atTower(p.x,p.z)){delete m.falling[side];break}
  }
  if(d===reach)delete m.falling[side];
 }
}
function turn(m,prev,end){
 for(let at=90*(Math.floor(prev/90)+1);at<=end;at+=90){
  resolveSlide(m,at);
  const axis=S.field(at).index;
  if(has(m,'westInside')&&m.tag.westInside<at&&!m.outList.length&&!m.route&&Object.values(m.pawns).every(p=>atTower(p.x,p.z)))stamp(m,'fold',at);
  for(const side of ['W','E']){
   const p=m.pawns[side];
   if(m.tethers[side]||m.outList.includes(p.id)||m.rescueBy===p.id||atTower(p.x,p.z)||!axis)continue;
   if(m.side===side){m.route=null;p.stride=false;say(m,people[p.id]+'未扣绳，沿重力方向滑移。','gravity')}
   m.falling[side]={axis,id:p.id,at,traveled:0,height:0};
  }
 }
}
// Only commissioned anchors on this team's reachable stretch of track qualify.
function closest(m,d,s){
 const a=anchorCore(d),c=s['car'+d],loc=s['core'+d],at=loc?[loc[0],loc[2]]:[c[0],c[1]];
 const sign=d==='W'?-1:1,chain=[a];
 if(has(m,'returnBand'))chain.push([sign*16.7,.439,1.08,'outer']);
 const rated=chain.map(x=>({x,distance:length(at,[x[0],x[2]]),q:recoveryPoint(m,d,{...s,['car'+d]:[x[0],x[2],0]},null)}))
 .filter(r=>r.q&&S.route(xy(m.pawns[d]),r.q,s)).sort((a,b)=>a.distance-b.distance);
 return rated[0]?.x||a;
}
}
function shotSet(){
// V19. World-space geometry. K uses the original scanned materials and batching.
// Physical x is mapped back only at the actor/IK boundary, exactly once.
const ss=g(L.scene,0,0,0,'双塔 / 十层临街天井'), court19=g(C,0,0,0,'隔音升窗'), fixed=g(ss);
const face=(p,x,y,z,w,h,label,bg,ink,angle=0)=>{const a=K.sign(p,x,y,z,w,h,label,bg,ink);a.rotation.y=angle;return a};
const chalk=mat(0xe1d8bc,.61,.03),patina=mat(0x214b48,.43,.54),cream=mat(0xc5ae7b,.54,.5),
 enamel=mat(0x123239,.25,.46),coal=mat(0x180f0e,.31,.12),red=mat(0x932f21,.6,.06),rope=mat(0xd77f36,.91,.02);
const actor=(id,x,y,z,yaw,kind='idle')=>{const a=place(id,U.unlayoutX(x,z),z,yaw,kind,y,'fixed');return a};
const hand=(a,side,x,y,z)=>touch(a,side,[U.unlayoutX(x,z),y,z]);
const line=(p,r,m)=>{const o=cyl(p,0,0,0,r,r,1,m,9);return (a,b)=>{const d=V(...b).sub(V(...a));o.position.set(...a).addScaledVector(d,.5);o.scale.y=Math.max(.001,d.length());o.quaternion.setFromUnitVectors(Y,d.normalize())}};
function string(p,r,m,n=8){const parts=Array.from({length:n},()=>line(p,r,m));return (a,b,slack=0)=>{let last=a;for(let j=0;j<n;j++){const f=(j+1)/n,q=a.map((x,i)=>mix(x,b[i],f));q[1]-=4*f*(1-f)*slack;parts[j](last,q);last=q}}}
const lamp=[];
for(const d of [-1,1]){
 const side=d===1?'东':'西',isE=d>0,color=isE?0x46adf5:0xffb339,bg=isE?'#123d5d':'#67401c',accent=isE?M.blue:M.gold;
 const enamelLight=mat(color,.27,.31,{emissive:color,emissiveIntensity:.28});
 const q=g(fixed,8.38*d,5.41,.18,side+'塔 · 进水竖井');
 for(const [y,r,h,m] of [[.16,2.25,.32,M.steel],[.46,2.08,.27,M.ivory],[3.5,1.97,5.9,M.ivory],[6.35,2.08,.31,M.dark],[6.69,2.24,.44,accent],[7.08,2.06,.37,M.brass],[8.16,1.87,2.05,M.window],[9.27,2.16,.23,M.steel],[9.53,2.24,.24,accent],[9.74,2.34,.14,M.dark]]){
  cyl(q,0,y,0,r,r,h,m,16).rotation.y=pi/16;
 }
 for(let j=0;j<12;j++){
  const u=g(q);u.rotation.y=j*pi/6;
  box(u,0,3.38,1.923,.166,5.67,.206,M.steel);
  box(u,.48,3.54,1.905,.54,4.64,.083,patina).rotation.y=pi/12;
  for(let i=0;i<5;i++)box(u,.48,1.7+i*.902,1.946,.379,.64,.063,M.window).rotation.y=pi/12;
  box(u,0,8.14,1.868,.12,2.027,.125,M.brass);
  for(const a of [-1,1])rod(u,[0,6.05,1.99],[a*.25,6.47,2.13],.057,M.steel);
  for(let m of [7.25,8.93])box(u,0,m,1.86,1.03,.098,.115,enamelLight);
  rod(u,[0,9.76,2.137],[0,10.51,2.137],.027,M.dark);
 }
 for(const y of [9.94,10.49])tor(q,0,y,0,2.137,.034,M.steel,48).rotation.x=H;
 cyl(q,0,10.13,0,.92,1.92,.68,patina,16);cyl(q,0,10.54,0,.84,.84,.19,M.brass);
 cyl(q,0,11.32,0,.044,.12,1.42,M.steel);ball(q,0,12.08,0,.137,.137,.137,M.strip);
 for(let j=0;j<4;j++){const u=g(q);u.rotation.y=H*j;
  cyl(u,0,4.16,2.061,1.19,1.19,.24,M.dark,48).rotation.x=H;
  tor(u,0,4.16,2.19,1.117,.079,M.brass,48);tor(u,0,4.16,2.20,.958,.058,enamelLight,48);
  for(let i=0;i<12;i++)ball(u,1.108*sin(i*pi/6),4.16+1.108*cos(i*pi/6),2.265,.039,.039,.045,M.steel);
  const h=g(u,0,4.16,2.2);h.rotation.z=d*.46;
  cyl(h,0,0,0,.791,.791,.025,accent,40).rotation.x=H;
  for(const sign of [-1,1]){ball(h,0,.381*sign,.035,.376,.381,.032,sign===1?M.dark:accent);ball(h,0,.381*sign,.071,.101,.101,.044,sign===1?accent:M.dark)}
  face(u,0,2.21,2.14,2.27,.64,side+(isE?' 塔 · 蓝':' 塔 · 黄'),bg,'#fff1cc');
 }
 const lit=mat(color,.27,.1,{emissive:color,emissiveIntensity:.05});lamp.push(lit);
 tor(ss,d*8.38,16.11,.18,.718,.14,lit).rotation.x=H;
 const dock=g(fixed,30.10*d,0,1.08,'桥头备用锚');
 cyl(dock,0,.036,0,.275,.305,.072,M.dark);tor(dock,0,.082,0,.222,.022,accent).rotation.x=H;
 for(let i=0;i<4;i++)cyl(dock,.17*sin(i*H),.087,.17*cos(i*H),.024,.026,.049,M.brass,6);
}
freeze(fixed);
const shaft=g(ss,0,6.2,19.4,'东街天井 · 十层'),house=g(shaft);
const stageY=6.2,stageZ=19.4;
function rail(p,a,b,y,z){
 for(let i=0;i<=6;i++)cyl(p,mix(a,b,i/6),y+.53,z,.031,.044,1.06,M.dark);
 for(let h of [.38,1.073])rod(p,[a,y+h,z],[b,y+h,z],.037,M.green);
}
function deck(p,x,y,z,w,d){
 box(p,x,y-.14,z,w,.28,d,M.paving);box(p,x,y-.37,z,w,.23,d-.1,M.dark);
 for(let i of [-1,1]){
  box(p,x,y-.167,z+i*d*.5,w,.14,.084,M.gold);
  box(p,x,y-.25,z+i*d*.5,w,.026,.10,M.brass);
 }
}
deck(house,-3.5,30,-2.56,8.3,3.3);rail(house,-7.55,-.08,30,-3.63);
deck(house,0,0,1.23,14.3,4.4);rail(house,-7,7,0,-.82);
for(const x of [-6.8,6.8]){
 for(const z of [-.73,3.17]){
  box(house,x,-3.25,z,.26,6,.25,M.steel);rod(house,[x,-.53,z],[x*.61,-4.38,z],.09,M.dark);
 }
 rod(house,[x,-.3,3.23],[x,-5.2,-.73],.11,M.steel);
}
for(let n=0;n<11;n++){
 const y=n*3,shade=n%3===1?M.green:M.steel;
 box(house,-.7,y+1.46,-5.072,14.5,2.96,1.043,M.ivory);
 box(house,-.7,y,-4.43,14.5,.165,.581,shade);
 for(let i=-3;i<=2;i++){
  let x=i*2.38+.62;
  box(house,x,y+1.53,-4.52,1.94,1.99,.09,patina);
  box(house,x,y+1.56,-4.456,1.806,1.802,.049,M.window);
  for(let a of [-.57,0,.57])box(house,x+a,y+1.56,-4.403,.064,1.837,.055,M.dark);
  box(house,x,y+1.91,-4.4,1.86,.05,.056,shade);
  box(house,x,y+.57,-4.41,2.03,.123,.24,M.ivory);
  if((i+n)%3===0){box(house,x,y+2.66,-4.125,2.17,.092,.84,shade).rotation.x=.15;box(house,x,y+2.582,-3.72,2.17,.107,.044,cream);}
 }
 face(house,-.578,y+1.156,-4.349,.63,.48,String(n+1).padStart(2,'0'),'#1c393c','#f1deae');
}
for(let x of [-7.42,-.13,6.31]){
 cyl(house,x,16,-4.062,.117,.117,34,M.steel);
 for(let j=0;j<11;j++)cyl(house,x,j*3+1.05,-4.062,.15,.15,.16,M.brass);
}
for(let d of [-1,1])rod(house,[-5.85,33.51,-.78+d*.081],[5.91,3.067,-.78+d*.081],.025,M.dark);
freeze(house);
const cables=g(shaft);const railCar=g(shaft);box(railCar,0,0,0,.25,.177,.16,M.brass);for(let d of [-1,1])tor(railCar,d*.086,.06,.02,.105,.033,M.dark);
const fallLine=string(cables,.021,rope),lifelines=[string(cables,.016,rope),string(cables,.016,rope)];
const wagon=g(shaft,4.91,0,1.65,'导绳车');
for(let x of [-.62,.62])for(let z of [-.382,.382]){
 cyl(wagon,x,.167,z,.157,.157,.085,M.rubber).rotation.x=H;
 cyl(wagon,x,.167,z*1.14,.097,.097,.031,M.brass).rotation.x=H;
}
box(wagon,0,.346,0,1.748,.142,.88,M.oak);for(let z of [-.39,.39])box(wagon,0,.465,z,1.802,.12,.09,M.gold);
for(let z of [-.327,.327])rod(wagon,[-.5,.43,z],[-1.04,1.076,z],.032,M.steel);
rod(wagon,[-1.04,1.076,.327],[-1.04,1.076,-.327],.04,M.dark);
const drum=g(shaft);for(const [y,r,h,m] of [[0,.28,.12,M.dark],[.32,.266,.58,M.gold],[.638,.3,.093,M.brass],[.691,.252,.015,M.dark]])cyl(drum,0,y,0,r,r,h,m,40);
for(let n=0;n<8;n++)cyl(drum,.237*cos(n*pi/4),.32,.237*sin(n*pi/4),.023,.023,.55,M.brass);
tor(drum,0,.702,0,.162,.022,M.gold).rotation.x=H;
const lead=string(cables,.018,rope);
const paper=g(ss),pamphlet=g(paper);
for(let i of [-1,1]){
 const f=g(pamphlet);f.rotation.y=i*.267;box(f,.17*i,0,0,.34,.393,.009,chalk);
 for(let j=0;j<6;j++)box(f,i*.163,-.15+.049*j,.007,.29,.002,.002,cream);
 for(let j=0;j<8;j++)box(f,i*(.024+.039*j),.071*sin(j*.81*i),.011,.028,.011,.005,red).rotation.z=.63*cos(j*.81);
 for(let j of [1,5])box(f,i*.052*j,.101,.01,.06,.043,.006,M.blue);
}
const pendant=g(shaft,-5,32.8,-2.1);cyl(pendant,0,-.87,0,.016,.016,1.74,M.dark);cyl(pendant,0,-1.84,0,.092,.053,.221,M.brass);
const piano=g(shaft),wood=M.oak;
round(piano,0,.797,0,1.65,1.156,.54,.053,wood);
for(const x of [-.745,.745]){
 box(piano,x,.546,.35,.103,.657,.465,coal);
 for(let z of [-.151,.477]){
  box(piano,x,.188,z-.047,.077,.108,.071,M.brass);
  cyl(piano,x,.109,z,.108,.108,.066,M.dark,24).rotation.x=H;
  tor(piano,x,.109,z+.031,.088,.018,M.brass);
  cyl(piano,x,.109,z+.048,.033,.033,.072,M.gold,18).rotation.x=H;
  for(let a=0;a<6;a++)rod(piano,[x,.109,z+.036],[x+.083*cos(a*pi/3),.109+.083*sin(a*pi/3),z+.036],.008,M.brass);
 }
 box(piano,x,.863,.48,.119,.095,.35,M.oak);
}
for(let x of [-.386,.386]){box(piano,x,1.10,.275,.679,.388,.062,coal);box(piano,x,1.10,.316,.62,.33,.031,M.oak)}
round(piano,0,1.39,.004,1.76,.084,.68,.02,coal);box(piano,0,.77,.37,1.586,.088,.51,M.dark);
for(let k=0;k<52;k++){
 box(piano,-.674+k*.0265,.827,.48,.0255,.039,.227,chalk);
 if(![2,6].includes(k%7)&&k<51)box(piano,-.661+k*.0265,.862,.41,.016,.043,.136,coal)
}
face(piano,0,.894,.327,.383,.058,'雾  都  琴  厂','#352018','#dfc089');
for(const d of [-1,0,1])round(piano,d*.066,.13,.36,.047,.027,.21,.01,M.brass);
freeze(piano);
const pail=g(shaft);cyl(pail,0,.176,0,.126,.181,.352,M.blue);cyl(pail,0,.023,0,.19,.19,.046,M.steel);tor(pail,0,.35,0,.128,.012,chalk).rotation.x=H;
const umbrella=g(shaft),canopy=g(umbrella),handle=g(umbrella);
pipe(handle,[[0,.92,0],[0,.35,0],[0,.116,0],[-.041,.031,0],[-.126,.034,0],[-.16,.137,0]],.018,M.brass,38);
cyl(canopy,0,.94,0,.09,.624,.195,red,12,true);
for(let i=0;i<12;i++)rod(canopy,[0,1.05,0],[.621*sin(i*pi/6),.848,.621*cos(i*pi/6)],.007,M.dark);
const rib=line(umbrella,.009,M.dark);
const rain=g(shaft);for(let i=0;i<220;i++){
 const x=sin(672*i)*6.7,y=3+sin(i*32.67)*3.7,z=sin(i*67.1)*2.35;
 rod(rain,[x,y,z],[x+.034,y-.215,z+.028],.0027,M.glass,4)
}
freeze(rain);
const pane=g(court19);box(pane,0,1.22,0,.049,2.44,3.24,M.glass);
for(let z of [-1.62,1.62])box(pane,0,1.22,z,.11,2.44,.073,M.brass);
for(let y of [0,2.44])box(pane,0,y,0,.106,.079,3.34,M.brass);
const anchor=g(ss,-29.63,0,-1.102),sling=g(ss),strap=string(sling,.028,rope,12),shortRope=string(sling,.016,M.red),hook=g(sling);
box(anchor,0,.246,0,.4,.49,.358,M.steel);tor(anchor,0,.527,0,.151,.043,M.brass);face(anchor,0,.206,.189,.38,.131,'安 全 锚','#303938','#ffe7c2');
tor(hook,0,0,0,.105,.024,M.gold);box(hook,.081,0,0,.035,.199,.043,M.red);
const rescueBelt=g(ss),webbing=string(rescueBelt,.027,cream);
const water19=g(ss),jet=mat(0x8fd6dd,.12,.23,{transparent:true,opacity:.48,depthWrite:false}),flowDrops=[];
for(let i=0;i<46;i++){const drop=ball(water19,0,0,0,.31,.018+i%4*.008,.028,jet,8);flowDrops.push(drop)}
const cup=g(ss);cyl(cup,0,0,0,.101,.083,.206,M.ivory);tor(cup,0,.103,0,.098,.009,M.blue).rotation.x=H;tor(cup,.10,0,0,.052,.01,M.ivory);cyl(cup,0,.088,0,.091,.091,.006,jet);
const air=g(shaft),empty=g(air);
box(empty,0,0,0,1.45,.136,.79,M.oak);for(let x of [-.59,.59])for(let z of [-.34,.34])tor(empty,x,-.19,z,.117,.036,M.dark);
const catwalk=g(shaft);deck(catwalk,-3,30,-.77,6.8,1.01);
const shadowSet=g(shaft),shadows=Array.from({length:6},()=>shadow(shadowSet,0,0,0,.73,.44,.53));
const gamePail=pail.clone(),gamePiano=piano.clone(),gameHandle=umbrella.clone();ss.add(gamePail,gamePiano,gameHandle);
const stage=(s)=>{
 const t=s.t,a=s.after||0,scene=s.scene19,key=s.key19,entry=s.entry,cinema=!!scene;
 const jump=[1,4].includes(scene),music=scene===5,high=jump&&t<87,spare=scene===12;
 const seeWheel=!!s.play&&s.haulE&&!s.bandBack&&!s.out&&!s.saved;
 gamePail.visible=gamePiano.visible=seeWheel;gameHandle.visible=seeWheel&&s.lightened;
 if(seeWheel){
  const px=U.layoutX(6.48,12.04),hit=px-6;
  gamePail.position.set(s.swap?px:hit,.018,12.04);
  gamePiano.position.set(hit-1.05,0,10.935);
  gameHandle.position.set(hit-.184,.082,11.342);gameHandle.rotation.z=-.297;
  gameHandle.children[0].scale.set(.135,1,.135);
 }
 shaft.visible=jump||music;court19.visible=scene===2&&entry<8.2;
 anchor.visible=s.ratchet||s.secured;sling.visible=s.secured||scene===10&&t>=1261;
 rescueBelt.visible=scene===7&&t<423;paper.visible=false;water19.visible=false;cup.visible=false;
 for(let i of [0,1])lamp[i].emissiveIntensity=(i?s.blueIn:s.yellowIn)?1.9:.22;
 if(court19.visible){
  const x=1.2+1.66*S(entry,1,3.53),lift=S(entry,3.56,4.62)*(1-S(entry,6.89,8.2));
  const ch=courtSet.seats.find(q=>q.u.id==='ji');
  ch.o.position.x=ch.shade.position.x=x;
  const j=place('ji',x-.18,.021,-H,'crouch',.07,'dice');
  const z=place('zhou',1.456,.642,H,'reach',0,'dice');
  place('chen',1.91,-1.97,.4,'point',0,'dice');
  pane.position.set(2.03,2.64*(lift-1),-.214);pane.visible=lift>.005;
  if(entry>4.6){
   touch(j,'L',[2.08,1.08,.36]);touch(z,'R',[1.994-.13*Math.pow(sin(6*Math.min(1,entry-4.6)),2),1.12,.36]);
  }
 }
 if(shaft.visible){
  const player=(id,x,y,z,yaw,kind)=>actor(id,x,stageY+y,stageZ+z,yaw,kind);
  const reach=(c,d,x,y,z)=>hand(c,d,x,y+stageY,z+stageZ);
  for(const id in actors){actors[id].base.visible=actors[id].root.visible=false}
  const shade=(i,x,y,z)=>{const h=shadows[i];h.visible=true;h.position.set(x,y+.013,z);h.rotation.x=-H};
  for(let h of shadows)h.visible=false;
  cables.visible=jump;air.visible=jump&&t>=90;railCar.visible=jump;pendant.visible=jump;
  rain.visible=music;pail.visible=piano.visible=music;umbrella.visible=music||air.visible;
  railCar.position.set(-4.92,32.35,-1.18);
  const sweep=S(t,89.4,90.68),drop=S(t,87,90);
  for(const p of shaft.children)if(p.geometry&&p.geometry.type==='CylinderGeometry')p.visible=jump;
  wagon.position.set(4.91,0,1.65);wagon.rotation.y=0;drum.position.set(4.91,.56,1.65);
  pendant.rotation.z=H*S(t,79.98,80.64);
  if(jump){
   const first=t<81,transit=S(t,87,88.1);
   const l=player('lin',-1.38,0,1.06,pi-S(t,90.23,90.54)*1.15,'hold'),j=player('ji',1.38,0,1.06,pi-S(t,90.25,90.56)*1.15,'listen');
   shade(0,-1.38,0,1.06);shade(1,1.38,0,1.06);
   if(t>=80&&t<86){
    paper.visible=true;paper.position.set(-1.37,stageY+1.1,stageZ+.714);paper.rotation.set(-.49,0,0);
    paper.scale.x=1-.79*S(t,83.36,84.53);
    for(let i of [-1,1])reach(l,i>0?'R':'L',-1.37+i*.302*paper.scale.x,1.15,.73);
   }
   for(let i of [0,1])lifelines[i]([(2*i-1)*1.38,.88,1.06],[(2*i-1)*1.41,1.07,-.82],.461*(1-S(t,89.83,90.15))+.04);
   const x=-4.27+2.11*S(t,87,89.6)+5.05*sweep,
     y=t<=87?30:Math.max(.76,30-3.25*(t-87)**2)+.212*transit,
     z=-1.32+.97*S(t,87,89.55);
   const fly=t>=87&&t<90.87;
   const b=player('aye',x,t<87?y:fly?y:Math.max(0,.972*(1-S(t,90.87,91.23))),z,H,fly?'fall':(t>=77.87&&t<80.63||t>90.87&&t<93)?'crouch':first?'reach':'carry');
   if(fly)tilt(b,-1.23*sin(pi*.57*transit)*(1-S(t,90.33,90.87)));
   if(!fly)shade(2,x,t<87?30:0,z);
   const w=player('chen',-2.32,30,-1.34,-H,'reach');shade(3,-2.32,30,-1.34);
   const zhou=player('zhou',3.34,0,.923,pi-.31,'reach');shade(4,3.34,0,.923);
   player('cheng',2.12,0,2.61,pi,'reach');shade(5,2.12,0,2.61);
   if(t<81.52){
    const f=S(t,75,76.18),r=S(t,76.18,77.49);
    drum.position.set(-3.83+1.006*f-.998*r,31.03+sin(pi*f)*.435+.252*f-1.188*r,-1.05+.249*r);
    drum.rotation.z=-.69*f+.69*r;
    const back=S(t,80.37,81.52);
    drum.position.y+=.879*back;drum.position.z-=.35*back;
    reach(w,'R',-2.715,31.35,-1.053);
    if(t<75.66||t>=80)reach(b,'R',drum.position.x,drum.position.y+.166,drum.position.z);
    }else{
    drum.rotation.z=0;drum.position.set(-3.81,30.97,-1.15);
   }
   if(t>=77.65&&t<80){const ids=['lin','ji','zhou','aye','chen','cheng'];for(let i=0;i<6;i++){
     const a=actors[ids[i]],v=U.AXES[i];touch(a,'R',a.root.position.clone().add(V(.48*v[0],1.287+.464*v[1],.48*v[2])));
   }}
   const dist=drop*.813+.124*sweep;
   railCar.position.set(-5.85+11.76*dist,33.51-30.443*dist,-.78);
   const belt=b.root.localToWorld(V(0,.84,-.145));fallLine(railCar.position.toArray(),[belt.x,belt.y-stageY,belt.z-stageZ],.045+.39*(1-transit));
   const arm=S(t,91,92.54);
   lead([3.87,1.07,1.65],[3.304-.422*arm,1.081-.135*arm,.641],.22);
   reach(zhou,'R',3.304-.422*arm,1.081-.135*arm,.641);
   if(t>91.81)reach(b,'L',2.882,.946,.641);
   if(air.visible){const d=Math.min(12,4.905*(t-90)**2);empty.position.set(-4.2+d,3,-2.64);empty.rotation.z=.335*d;umbrella.position.set(-2.77+d,3.73,-2.3);umbrella.rotation.z=.62*d;canopy.scale.setScalar(1);rib([0,1,0],[.58,.85,0]);}
  }
  if(music){
   const exchange=t>=265,catchU=S(t,265.04,266.12),go=S(t,266.53,269.73),release=S(t,269.89,271.03);
   const jx=exchange?-.251+.01*catchU:5.749,px=-2.61+1.32*S(t,261.76,266.14),ux=px+.817;
   pail.position.set(exchange?5.749:-.251,.018,1.387);
   const j=player('ji',jx,0,1.387,-H,exchange&&release<.95?'crouch':'hold');
   shade(0,jx,0,1.387);
   piano.position.set(px,0,.4);wagon.position.set(1.991+3.58*go,0,1.816);drum.position.set(wagon.position.x,.54,1.816);drum.rotation.z=0;
   const zx=mix(.94,wagon.position.x-1.15,go)-4.134*release;
   const z=player('zhou',zx,0,1.91,H+pi*release,release>.3?'reach':'push');shade(1,zx,0,1.91);
   player('cheng',5.74,0,-.32,-H,'idle');shade(2,5.74,0,-.32);
   umbrella.rotation.set(.27*catchU,0,.08-.377*catchU);
   umbrella.position.set(mix(jx-.16,ux,catchU),mix(.877,.031,catchU)+.4*release,1.12-.185*catchU);
   canopy.scale.set(1-.862*catchU,1,1-.862*catchU);rib([0,1,0],[.48*release+.06,.77,.28*release]);
   const grip=umbrella.localToWorld(V(0,.566,0));hand(j,'R',grip.x,grip.y,grip.z);
   if(release>.71)hand(z,'L',grip.x+.05,grip.y+.026,grip.z+.05);
   else if(release<.05)for(const d of [-1,1])reach(z,d>0?'R':'L',wagon.position.x-1.04,1.08,1.816+d*.276);
   rain.position.y=-(t*6%2.5);
  }
 }
 if(scene===6){
  bolt.visible=false;
  if(t<360){
    const aye=actor('aye',-16.87,0,11.848,pi,'carry');for(const d of [-1,1])hand(aye,d>0?'R':'L',-16.87+d*.204,1.02,11.39);
    actor('chen',-17.76,0,11.30,1.6,'crouch');actor('zhou',-15.68,0,11.49,-H,'reach');
  }else if(t<363.4){
   const f=S(t,360,360.75),d=actors.aye;
   d.root.position.z=mix(10.738,7.75,f);d.root.position.y+=.19*sin(f*pi);
   d.root.rotateX(-1.12*S(t,360.06,360.68));d.base.visible=false;
  }
 }
 if(rescueBelt.visible){
  const u=S(t,391,397),v=S(t,398,420.42),bx=-19.55-17.38*v,bz=4.587-2.618*v;
  const c=actor('chen',bx,0,bz,-H,u<.74?'crouch':'walk');
  const tip=[bx-.36,.065+.689*u,bz+.18-.39*u];
  webbing(tip,[bx+.947,.047,bz+.14],.03+.224*u);
  if(u>.68)hand(c,'R',...tip);
  if(u<=.68)c.footR.rotation.y+=.42*sin(pi*u);
 }
 if(scene===8||scene===9||scene===10){
   // actors gather at the last blue loading mark. The blue cradle stays
   // outside the north socket until Lin actually comes back, not at entry.
   if(t>=839.4&&t<1374.2){
    const p=actor('cheng',4.542,0,-2.752,-H,'carry');
    hand(p,'R',4.168,1.225,-2.73);hand(p,'L',4.197,1.146,-2.562);
    if(t<1250){
     const j=actor('ji',3.22,0,-2.728,H,'carry');
     hand(j,'L',3.652,1.117,-2.7);
    }
   }
   if(scene===8&&t>839&&t<960){
    const u=S(t,839.25,841),f=S(t,843.8,848.6);
    const x=mix(2.718,4.53,f),z=mix(-1.19,2.553,f);
    const p=actor('lin',x,0,z,f>0?.52:-.35,f>0?'walk':'hold');
    paper.visible=true;paper.position.set(x-.092,1.194,z+.401);paper.rotation.set(-.652,.056,0);paper.scale.x=.29+.71*u;
    for(const d of [-1,1])hand(p,d===1?'L':'R',x-.092+d*.297*paper.scale.x,1.175,z+.405);
    if(f>.02)paper.visible=false;
   }
   if(scene===9){
    const align=S(t,976,978.19),r=4.7*(t-972);
    const l=actor('lin',U.layoutX(-7.475,-2.314),0,-2.314,H,'reach'),h=machine.gripE();
    touch(l,'R',h);const x=U.layoutX(-5.83,-2.41);
    const z=actor('zhou',x,0,-2.394,-H+pi*align,'point');
    hand(z,'R',x+.356*(2*align-1),1.344+.233*sin(r),-2.343+.208*cos(r));
    actor('cheng',x+.809,0,-1.989,-H,'point');
   }
   if(scene===10&&t>=1250&&t<1326){
    const u=S(t,1260.3,1263.5);
    const z=actor('zhou',-.854,0,.768,H,t>=1260?'point':'wave'),j=actor('ji',.816,0,.706,-H,'reach');
    hand(z,'R',-.076,1.462,.716);
    cup.visible=true;cup.position.set(.395+.258*u,1.066+.368*u,.785);cup.rotation.z=-.26*u;
    hand(j,'L',cup.position.x+.114,cup.position.y,cup.position.z);
    water19.visible=true;
    for(const [i,d] of flowDrops.entries()){
      const w=S(t,1259.95,1260.74),a=((t*2.94+i*.307)%1)*4;
      d.position.set(-3.12+(a-2)*w+.11*sin(i*1.43),mix(3.64-a,2.069,w)+.19*cos(i*5.77),5.475+.096*sin(i*2.18));
      d.rotation.z=H*(1-w)+.12*sin(i*52);
    }
   }
   if(scene===10&&t>=1372&&t<1375.47){
    const p=actor('lin',3.174,0,-2.873,2.02,'carry'),c=s.coreE;
    if(c)hand(p,'L',c[0]-.259,c[1]+.334,c[2]);
   }
 }
 if(sling.visible){
  const u=scene===10?S(t,1266.09,1266.65):s.secured?1:S(t,1261,1262.8);
  const end=[-29.63-.394*(1-u),.527+.478*(1-u),-1.103+.594*(1-u)];
  hook.position.set(...end);hook.rotation.set(.21,1.32,-.222);
  const car=s.carW,start=[U.layoutX(car[0],car[1])-1.024,.917,car[1]-.226];
  strap(start,end,u===1?.076:.54);
  const inside=s.westInside||s.yellowIn;
  if(inside){strap([-30.22,.17,-1.24],end,.09);shortRope([-30.22,.17,-1.24],[-29.83,.15,-1.08],.04)}
  else if(scene===10&&t<1284){
    const tight=S(t,1266.65,1267.18)*(1-S(t,1267.72,1268.25));
    const c=actor('chen',-29.984,0,-.571,pi-.38,'crouch');
    hand(c,'R',end[0]-.04,end[1]+.028,end[2]+.035);
    hand(c,'L',-29.681-.126*tight,.83+.171*tight+.344*(1-u),-.418);
    const d=S(t,1269.41,1269.78);
    const ax=Math.min(-30.884,start[0]+.24),az=-.725;
    // The hand stays at the launch mark as the bridle pulls away.
    const peel=S(t,1269.85,1270.67);
    const b=actor('aye',ax,0,az,-.51,'carry');
    const knot=[ax-.12,1.118-.953*d,az+.417];
    shortRope(start,knot.map((n,i)=>mix(n,start[i]+[-.167,-.52,-.138][i],peel)),.039+.14*d);
    hand(b,'R',knot[0]-.256*d,1.118-.241*d,knot[2]-.14*d);
    hand(b,'L',knot[0]+.23*d,1.073-.171*d,knot[2]-.17*d);
  }else shortRope(start,[start[0]-.28,.36,start[2]-.151],.039);
 }
 if(scene===11&&t>=1413&&t<1420||spare&&a<7.39){
  const u=spare?a:t-1413,leave=spare?S(u,1.31,2.24)*(1-S(u,2.68,3.61)):0;
  for(const [id,d] of [['ji',1],['zhou',-1]]){
   const reach=spare?(d===1?S(u,1.64,2.36)*(1-S(u,2.48,3.15))+S(u,3.44,4.07):S(u,.19,.89)*(1-S(u,1.3,1.91))+S(u,3.13,4)):S(u,d===1?1.46:.61,d===1?2.39:1.542);
   const down=spare?0:S(u,5.77,7),step=1-down;
   // The high-five rig lifts the right arm. Align both shoulders to the
   // same point on the pane, then draw the palms clear of its centre post.
   const z=1.214+d*.145+(id==='zhou'?.38*leave:0);
   const p=actor(id,d*(1.142-.611*reach*step),0,mix(z,d===1?.097:-.089,down),-d*H,down>.55?'press':'highfive');
   const x=.09+.468*(1-reach)+.496*down+.086*sin(pi*down);
   hand(p,'R',d*x,mix(1.41,1.067,down),mix(1.214,.045,down));
   if(spare&&u>4&&d===-1)p.handR.parent.rotation.z+=.119*sin((u-4)*3.08);
  }
 }
 if(spare&&a>=7.39){
  paper.visible=true;paper.position.set(1.213,1.12,1.364);paper.rotation.set(-.858,-.133,0);paper.scale.x=.25+.75*S(a,13.8,16.63);
  const l=actor('lin',1.3,0,1.807,pi,'hold');
  for(const d of [-1,1])hand(l,d===1?'R':'L',1.213+d*.298*paper.scale.x,1.13,1.386);
  actor('aye',-1.277,0,1.298,H,'point');actor('zhou',-.812,0,.701,H,'idle');actor('ji',.875,0,.562,-H,'idle')
 }

}
stage.destroy=()=>{ss.removeFromParent();court19.removeFromParent()};
return stage;

}
function shotList(){
// Each cue has its own cinematic length and an absolute challenge time.
// You can seek in either direction without replaying any previous shot.
const cast19=[];
function mark(k,n,p,q,f,t,scene,opt={}){
 const v=add(k,n,phys(...p),phys(...q),f,t,opt.dice?'dice':'world',{...opt,scene19:scene});
 cast19.push(k);return v
}
mark('rvCore','过棱 · 黄芯折返',[-3.6,37.85,21.03],[-3.317,37.28,18.219],46,76.01,1);
mark('rvKnee','抵住背架',[-5.866,36.998,19.29],[-4.001,36.93,18.386],55,79.94,1);
mark('rvGlass','两面隔音窗',[2.914,1.538,1.978],[2.031,1.194,.419],65,0,2,{dice:true,entry:5.12});
mark('rvTowers','黄西塔 · 蓝东塔',[-3,11.5,-37],[0,4.18,0],58,840,3);
mark('rvPaper','折回背面虚线',[-.45,7.79,19.654],[-1.4,7.36,20.098],51,82.44,4);
mark('rvDepth','十层天井 · 30 米',[1.63,37.71,24.752],[-3.42,28.22,18.46],79,87.7,4);
mark('rvCross','双肩之间 · 固定机位',[0,8,22.36],[0,7.79,18.67],58,90.026,4);
mark('rvCatch','索尽 · 递绳',[4.295,7.419,22.325],[3.102,7.226,19.981],53,92.36,4);
mark('rvPiano','共用窗台 · 六米置换',[1.653,8.19,25.62],[1.423,7.13,20.616],52,265.028,5);
mark('rvLoop','弯柄与琴轮',[-.758,6.647,21.374],[-.57,6.572,20.32],52,266.46,5);
mark('rvPass','先送黄车，再解手',[-1.9,7.32,23.2],[.06,6.97,20.67],49,270.866,5);
mark('rvWarning','网边抢把',[-14.617,1.81,12.86],[-16.95,1.083,11.258],53,359.45,6);
mark('rvKneel','最后一秒 · 屈膝压杆',[-19.27,1.19,6.163],[-18.76,.932,4.708],45,422.23,7);
mark('rvDock','先别压实',[2.18,1.776,-.415],[3.67,1.15,-2.856],54,842.5,8);
mark('rvWheel','隔窗 · 同向转轮',[-13.57,1.837,-.764],[-11.748,1.136,-2.787],53,978.15,9);
mark('rvDrink','喝水？',[.123,1.537,1.91],[.135,1.22,.562],59,1263.4,10);
mark('rvSecure','副索承重 · 陈默接手',[-31.04,1.021,.77],[-29.924,.864,-.726],54,1267.45,10);
mark('rvLetGo','先扣紧，后松指',[-31.711,1.32,-1.661],[-30.77,1.069,-.256],53,1269.45,10);
mark('rvSeat','蓝芯归位',[4.77,1.797,-1.466],[3.87,1.096,-3.3],53,1374.05,10);
mark('rvAlign','相对的掌根',[.462,1.625,2.086],[0,1.353,1.169],72,1417.74,11);
mark('rvFive','双舱 · 同步五秒',[.127,1.79,2.108],[0,1.221,.052],64,1424.8,11);
mark('rvTap','迟到的一掌',[.462,1.625,2.086],[0,1.353,1.169],72,1425,12,{after:4.122});
mark('rvMap','把地图翻平',[.574,1.572,.573],[1.231,1.22,1.511],57,1425,12,{after:16.2});
const scenes=[
 ['六个下面','天井上层','抛出、折返、空接。以膝盖抵架作剪辑点。',[
 [2.73,'rvCore',74.91,77.64,'阿野','我叫你往下接！'],[2.22,'rvKnee',77.64,80,'周之之','谁的下边？']]],
 ['骰庭','万界骰庭','纪衡随椅滑向蓝边，玻璃隔开两人的话。周之之敲两下。',[
 [1.74,'court',0,0,'','',0,.96],[2.82,'rvGlass',0,0,'纪衡','咱俩这回……',.96,3.7],[3.4,'rvGlass',0,0,'','',3.7,7.56],
 [2.5,'lift',0,0,'','',7.56,21.47],[3.8,'passage',0,0,'','',21.47,27.8]]],
 ['双塔','城市入口','先入槽得预览权。只计双方真正重叠的五秒。',[
 [3.81,'rvTowers',0,0,'播报','两队各三人，二十四分钟内分送双核入对应塔槽。',27.8,38.11],
 [2.15,'twin',0,0,'','',38.11,46.73],
 [3.74,'splitCores',0,0,'播报','双槽就位，两侧共同按足五秒。先入槽队可看下一局局部地图。',46.73,53.2],
 [2.95,'freightE',0,0,'播报','九十秒换向，短绳提前十秒示向。',53.2,62.33],
 [3.34,'freightW',0,0,'播报','落网出局，脱手退锚。单人按杆四十五秒可救援。',62.33,67.43],
 [3,'repeater',0,0,'播报','只重叠四秒半。提前松手，两侧重新计时。',67.43,70.43],
 [2.59,'namesEast',0,0,'林序','先入槽的有下场的图。别回头，跟我走。',70.43,73],
 [5,'startWest',0,0,'播报','十、九、八、七、六。',73,78],[5,'namesWest',0,0,'播报','五、四、三、二、一。',78,83],[1.41,'startWest',0,1.41,'','']]],
 ['六向街','两层露台','回到抵膝。01:27 楼沿蹬出，01:30 换向，滑索兜平。',[
 [1.61,'rvKnee',80,81.61,'',''],[3.88,'rvPaper',81.61,85.49,'周之之','背后有路吗？'],[1.51,'rvPaper',85.49,87,'林序','你们沿车道。'],
 [2.79,'rvDepth',87,89.49,'阿野','我去把那头接上！'],[.77,'rvCross',89.49,89.87,'纪衡','人呢？'],[1.41,'rvCross',89.87,90.64,'阿野','啊——！'],
 [1.35,'rvCross',90.64,91.23,'纪衡','他怎么横着掉啊？'],[2.76,'rvCatch',91.23,93.99,'','']]],
 ['琴脚','东街窗台','六米内交换，桶留在纪衡原处。收伞卡轮，车过再松手。',[
 [3.42,'rvPiano',261.61,265.03,'',''],[2.07,'rvLoop',265.03,266.62,'纪衡','过！别谢，过！'],[3.21,'rvPiano',266.62,269.83,'',''],[2.3,'rvPass',269.83,272.13,'周之之','你还挺会弹。']]],
 ['红网','西侧避险点','垂绳过耳，换向脱手。黄芯沿索退锚，人进入透明避险点。',[
 [1.86,'lightpre',350,351.86,'',''],[2.42,'rvWarning',357.58,360,'',''],[1.59,'redSideFall',360,360.97,'',''],[1.57,'net',360.97,362.54,'阿野','别抬头。'],
 [2.77,'wire',362.54,365.31,'',''],[1.88,'shoe',365.31,367.19,'',''],[3.06,'kiosk',375,378,'阿野','那个结，别照我刚才那样系。']]],
 ['西塔基','救援杆与黄锚','06:18 起单人连续按杆，比赛钟照走。07:03 放行，先拆死结。',[
 [2.8,'rvKneel',378,380.8,'周之之','陈默，我这只手不能走。'],[3.56,'rail',380.8,394,'',''],[2.97,'rvKneel',394,400,'',''],[3.78,'dial',400,422,'',''],[1.6,'rvKneel',422,423.6,'',''],[2.97,'wire',424,428.45,'阿野','这回你系。我看着。'],[2.32,'westHome',428.45,431.43,'',''],[2.24,'strap',436.48,438.72,'','']]],
 ['蓝桥','东塔槽口','过线时不结算。林序公开折图，放下蓝架去反向支援。',[
 [2.63,'bridge',821.8,825.18,'',''],[4.54,'transport',828,832.54,'',''],[1.53,'first',832.54,834.07,'',''],[2.21,'rvDock',838.54,840.75,'',''],
 [2.2,'rvDock',840.75,842.95,'林序','这儿其实能过。'],[2.48,'rvDock',842.95,845.43,'程希','你刚才就看到了？'],[2.08,'stepOut',845.43,847.51,'','']]],
 ['外轮','两街共用外轮','镜面手势相反。周之之转身同向，车先退，再前移一尺。',[
 [2.94,'east',972,974.94,'',''],[2.63,'rvWheel',974.94,977.57,'程希','他看你是反的！'],[2.61,'rvWheel',977.57,980.18,'',''],[2.53,'west',980.18,982.71,'','']]],
 ['隔窗','塔窗与车尾','21:00 塔外水贴墙，塔内杯不动。副索受力，才松开黄车。',[
 [2.4,'east',1250,1252.4,'周之之','停！绳！'],[2.71,'cupBridge',1259.01,1261.72,'',''],[2.53,'rvDrink',1261.72,1264.25,'纪衡','她说喝水？'],
 [2.18,'rvSecure',1264.25,1265.07,'陈默','松绳！'],[2.34,'rvLetGo',1265.07,1266.09,'阿野','我松了，谁接？'],[2.12,'rvSecure',1266.09,1268.42,'陈默','我接。'],
 [2.75,'rvLetGo',1268.42,1271.32,'',''],[2.8,'landing',1328.7,1340.11,'',''],[2.23,'cupSill',1358.12,1360.35,'','黄芯入槽。'],[2.78,'returnJog',1360.35,1365.65,'',''],[2.74,'rvSeat',1372,1374.74,'','蓝芯归位。']]],
 ['双舱','隔音控制室','先后差半秒。公共窗清零后对掌，同时向下滑，五秒不松。',[
 [1.49,'timing',1405.61,1407.1,'纪衡','别按……'],[3.9,'rvFive',1407.1,1411,'',''],[2.14,'repeater',1411,1413.14,'周之之','我明明……'],
 [4.36,'rvAlign',1413.14,1418.12,'',''],[1.88,'rvAlign',1418.12,1420,'',''],[4.12,'rvFive',1420,1424.12,'',''],[.88,'repeater',1424.12,1425,'','']]],
 ['只给看一次','黄队窗','先错掌，后折返。只有黄队能看见泉边当前布局。林序把折过的图重新摊平。',[
 [1.15,'rvFive',1425,1425,'播报','挑战成功。',0,1.15],[2.86,'rvTap',1425,1425,'','',1.15,4.01],[3.38,'rvTap',1425,1425,'纪衡','这下算吧？',4.01,7.39],
 [5.04,'rvFive',1425,1425,'','',7.39,13.84],[3.16,'rvMap',1425,1425,'','',13.84,17]]]
];

}
function compile(html){
 const L=html.split('\n');L.unshift('');
 const sub=(n,a,b)=>{if(!L[n].includes(a))throw Error('V18 基线不符 '+n+' '+a);L[n]=L[n].replaceAll(a,()=>b)};
 const block=(a,b,text)=>{L[a]=text;for(let i=a+1;i<=b;i++)L[i]=''};
 const pre=(i,s)=>L[i]=s+'\n'+L[i],post=(i,s)=>L[i]+='\n'+s;
 sub(2,'异界玩家','人间乐园');sub(2,'V18 · 隔音双舱与流畅勘景','V19 · 倒悬');
 sub(169,'本场原文','本场动作与对白');
 sub(189,'东队先抵达','黄队先入槽');sub(189,'仅显示当前布局','仅当前布局');
 sub(160,'<button id="gameSpeed"','<button id="clip19" hidden>系绳 C</button><button id="gameSpeed"');
 sub(165,'<button id="skipWait"','<button id="early19" hidden>蓝芯先入 B</button><button id="skipWait"');
 sub(888,'[0,4,0,4,0,2,3,5,1,0,5,1]','[0,4,0,4,0,2,3,5,1,0,5,1,2,0,4,0]');
 sub(1029,'[1.15,2.7],[1.39,1.62]','[1.15,2.7],[1.65,3.04],[1.39,1.62]');
 sub(1034,'[-18.91,2.05]','[-19.43,2.54]');
 for(const n of [23157,23158,23173,23174])sub(n,'e[0]+.36','actualStepX(e[0],.36,e[1],'+(n===23157||n===23174?'-.79':'.79')+')');
 sub(5322,'先入塔的队伍，结算时预览下一界三十秒','先入槽队可预览下一界局部地图');
 sub(5322,'先到队','先入槽队');
 for(const i of [5338,5339])sub(i,'先抵达','先入槽');
 L[6370]="      const first=s.firstSlot==='E'?1:s.firstSlot==='W'?-1:0;";
 L[6384]="        const ownName=isFirst?'先入槽':title;";
 // The retained eastFirst event is a door sensor only. Reward is an independent latch.
 sub(23316,'blueIn:865','dockE:865,blueIn:1374');
 sub(23316,'loss:364','loss:360');
 sub(23316,'ring:80','ring:80,burst:87,swap:265');
 sub(23319,'t>=1439','t>=1425');sub(23319,'t>=1432.66&&t<1434','t>=1414.66&&t<1420');
 sub(23320,'t<1426','t<1420');
 L[23321]=" for(const [w,e,wu,eu] of [[1406,1406.5,1411,1411],[1420,1420,1425,1425]]){";
 L[23327]=" const s=evaluate(m,Math.max(0,opt.after||0));return s;";
 sub(23363,"ji:2,zhou:2,cheng:fired('lightened')?1:2,chen:fired('lock')?1:2,aye:fired('pad')?1:2","ji:fired('swap')?1:2,zhou:2,cheng:2,chen:2,aye:fired('burst')?1:2");
 post(23363,` s.firstSlot=m.firstSlot||(s.yellowIn&&(!s.blueIn||d.yellowIn<=d.blueIn)?'W':s.blueIn?'E':null);
 s.dockE=fired('dockE');s.swap=fired('swap');s.power=s.padPower=0;s.lockCharge=m.charge?.chen??2;
 s.heldCable=fired('lock')&&fired('catch');s.secured=fired('lock');s.burst=fired('burst');`);
 const blue=L.findIndex(x=>x.startsWith(" else if(!m.play&&t>stamps.blueIn"));
 L[blue]=` else if(s.dockE||!m.play&&t>stamps.dockE-1.46){
  const raised=m.play?S(age('dockE'),0,.84):S(t,stamps.dockE-1.46,stamps.dockE),seat=m.play?0:S(t,stamps.blueIn-1.4,stamps.blueIn);
  s.coreE=[3.9,.448+.46*raised-.128*seat,mix(-1.82,-2.78,raised)-.62*seat,'fixed'];
 }`;
 sub(22870,'t>=1434','t>=1420');
 for(let n=23232;n<=23235;n++)L[n]=L[n].replace(/1431.99/g,'1412.00').replace(/1434.61/g,'1420.61').replace(/1432.96/g,'1415.00').replace(/1433.19/g,'1418.40').replace(/1434/g,'1420');
 L[23527]="const powers={};";
 L[23535]=" lightened:['E','ji',[6.48,12.04],pad.socket,'置换空桶，用伞柄卡轮','直视六米外的倒扣空桶。置换后先卡琴轮，等周之之推车。',1.28],";
 L[23536]=" meet:['E','ji',[.86,12.43],[-.54,12.32],'收回折伞，示意黄车通过','让周之之先过窗台，再把纪衡的手从轮旁拉出来。',1.26],";
 sub(23534,'稳住斜轨车尾','接回前导绳，稳住黄车');
 sub(23533,'试扣第一枚铜环','阿野扣紧腰索');sub(23533,'扣入即消耗；第二枚留着。','等垂绳提前指向新方向。');
 sub(23539,'抽开车头快脱绳','拆掉车头死结');
 L[23541]=" pad:['W','aye',[-17.39,-1.64],pad.winchW,'插好缺齿铁垫','手扶铁垫，等陈默压下棘爪。',1.19],";
 sub(23542,'趁铁垫尚未脱落。机械锁接住后再松手。','看见止回片落下后再松手。');
 L[23544]=` dockE:['E','lin',[3.9,-2.155],pad.blue,'蓝芯到槽口 · 选择先后','E 放低背架先去支援，B 立即压实。过白线不计首达。',1.076],
 blueIn:['E','lin',[3.9,-2.155],pad.blue,'回到东槽压实蓝芯','手掌抵住蓝芯，确认锁舌落下。',1.076],`;
 L[23545]=" paint:['E','lin',[-5.64,-2.56],pad.paint,'展开藏起的导览图','把路线给周之之看。卸下肩带，从检修门去转外轮。',1.40],";
 L[23548]=" lock:['W','chen',[-16.32,-.86],[-15.928,-1.23],'陈默将副索扣入安全锚','拉给阿野看。先让车尾受力，再请他松手。',.44],";
 sub(23549,'短锁未消失前，伸手重新卡住东轮。','两人同向比手势，稳住轮缘。');
 sub(23550,'抽掉回锚绳活扣','确认副索受力，阿野松手');sub(23551,'从槽底扑上桥板','上桥确认止回爪');sub(23551,'伸出腕带接阿野','让黄车沿坡滑入西舱');
 sub(23557,'先抵达','先入槽');sub(23558,'领取东队预览','领取首入槽队预览');
 sub(23561,"phase:'foyer'","phase:'foyer',firstSlot:null,tethers:{W:false,E:false},falling:{}");
 // Only up-to-date, legal input can spend a charge. The other four wrist
 // profiles are for blocking and inspection; this episode stages two casts.
 block(23774,23824,`
const abilities={lin:'预见',cheng:'重塑',ji:'置换',aye:'爆发',zhou:'共感',chen:'复刻'};
function castBeat(m,id){
 if(m.phase!=='run'||m.failed||m.win||m.outList.includes(id)||m.rescueBy===id||!m.charge[id])return false;
 if(id==='aye'&&!has(m,'burst')&&has(m,'ring')&&m.t>=m.tag.ring){
   m.charge.aye--;stamp(m,'burst');m.effects.aye={id,from:m.t,until:seconds(m.t+3)};m.weakUntil=seconds(m.t+6);return true;
 }
 if(id==='ji'&&!has(m,'swap')&&!m.needCore.E){
   const p=m.pawns.E,z=p.z,dest=[S.unlayoutX(S.layoutX(p.x,z)-6,z),z],state=frame(m);
   if(!clear(...dest,state)||!S.visibleLine(xy(p),dest,state))return say(m,'窗台前受阻。靠近引路落点后重试。');
   m.swapFrom=xy(p);m.swapTo=dest;[p.x,p.z]=dest;
   m.charge.ji--;stamp(m,'swap');return true;
 }
 return false;
}
function skill(m,id){
 if(!abilities[id]||m.phase!=='run'||m.failed||m.win||m.outList.includes(id)||m.rescueBy===id||m.route)return false;
 const o=goal(m);
 if((id==='aye'&&o.id==='burst'||id==='ji'&&o.id==='lightened')&&at(m,o))return act(m,o.id);
 return say(m,people[id]+' · '+abilities[id]+(['ji','aye'].includes(id)?'，请在本人的动作点发动。':'，本次排演保留两格。'));
}
function endAbility(m,id){return false;}
function expirePowers(m){
 for(const [id,e] of Object.entries(m.effects))if(e.until<=m.t||m.outList.includes(id))delete m.effects[id];
}
function clip(m){
 if(m.phase!=='run'||m.win||m.rescuing||m.route||m.outList.length)return false;
 const key=m.side,p=m.pawns[key];if(atTower(p.x,p.z)||m.falling[key])return false;
 m.tethers[key]=!m.tethers[key];say(m,m.tethers[key]?'扣好跟随索，换向有保护。':'已解除跟随索，下一次换向会失去支撑。','clip');return true;
}
function early(m){
 const o=goal(m);if(o.id!=='dockE'||!at(m,o)||m.needCore.E||m.route)return false;
 return act(m,'dockE',true);
}
`);
 post(23533," burst:['W','aye',[-23.61,-1.83],pad.ring,'蹬墙借力 · 爆发','从楼沿起步，三秒后腿软。保持滑索扣合。',1.11],");
 sub(23707,"def.id==='blueIn'","['blueIn','dockE'].includes(def.id)");
 sub(23852,"return obj('preview')","return obj('preview',{team:m.firstSlot,actor:m.firstSlot==='W'?'aye':'lin',title:(m.firstSlot==='W'?'黄':'蓝')+'队查看泉边地图'})");
 sub(23853,'先到资格没有因越线支援而失效。','先入槽的队伍可查看下一局地图。');
 sub(23854,'两种选择都保留东队预览。','地图归先入槽队。');
 post(23868,` if(!o('burst'))return t<Math.max(a.ring,87)?w(Math.max(a.ring,87),'等到 01:27 · 看铜坠预偏','扣好后腰滑索，朝向下层露台。'):obj('burst');`);
 sub(23875,'可用周之之的延绳预先系紧，再稳住车尾。','先接前导绳，再稳住车尾。');
 sub(23877,"powerGoal(m,'lightened')","obj('lightened',{radius:.13})");
 L[23879]="  if(timeAt(m,'lightened')<3.86)return w(a.lightened+3.86,'伞柄卡住琴轮 · 黄车先行','等车轮离开窗沿，再抽出折伞。',false);";
 sub(23882,'两侧交会 · 螺帽落进碗','垂绳预偏 · 抓紧车把');
 sub(23889,'阿野先吸附','阿野先放铁垫');sub(23890,"powerGoal(m,'pad')","obj('pad')");
 sub(23891,"o('blueIn')","o('dockE')");sub(23893,"obj('blueIn')","obj('dockE')");
 sub(23897,'蓝槽已接通。','隔窗确认方向。');sub(23898,"powerGoal(m,'lock')","obj('lock')");
 post(23902," if(!o('blueIn'))return obj('blueIn');");
 block(23919,23922,` if(m.win||!(d?m.hold[d]:m.hold.W||m.hold.E))return;
 if(m.both>0){m.last=m.both;say(m,'共同按压 '+m.last.toFixed(2)+' 秒。两侧归零，请同时重按。','reset5');}
 m.hold={E:false,W:false};m.both=m.hW=m.hE=0;m.clapped=false;`);
 sub(23951,"o.id==='blueIn'","o.id==='dockE'");
 sub(24028,'东队先抵达。折返不取消资格。','蓝队越过白线。只有压实入槽才计首达。');
 sub(24049,'act(m,intent)','act(m,intent,insertNow=false)');
 L[24054]=` if(k==='burst'&&!castBeat(m,'aye')||k==='lightened'&&!castBeat(m,'ji'))return false;
 if(k==='ring')m.tethers.W=true;if(k==='loadE')m.tethers.E=true;`;
 sub(24061,"k==='blueIn'","(k==='blueIn'||k==='dockE')");
 L[24069]='';
 sub(24094,'窗里只有蓝漆。右转，出检修门找窗外真轮。','虚线已展开，出检修门找外轮。');
 sub(24094,'活扣已解。棘爪扣紧后，林序从槽底直接上桥接人。','副索已受力。等滑舌落稳，黄车再过桥。');
 sub(24094,'滑轮已锁。立即切回东队卡齿。','副索已扣到安全锚。切东队卡齿。');
 post(24094,` if(k==='dockE'&&insertNow)stamp(m,'blueIn');
 if(k==='yellowIn'||k==='blueIn'||k==='dockE'&&insertNow){
  m.firstSlot??=k==='yellowIn'?'W':'E';
  ack[k]=(k==='yellowIn'?'黄':'蓝')+'芯入槽。'+(m.firstSlot==='W'?'黄':'蓝')+'队获得地图预览权。';
 }
 if(k==='home'&&m.firstSlot==='W'){m.side='W';m.pawns.W=stand(0,-10.93,'aye',0,.11);}
 if(k==='preview'&&m.side!==m.firstSlot)throw Error('地图归属与入槽记录不符');`);
 sub(24139,'先到队','先入槽队');sub(24171,'西岸锁滑轮','西岸扣副索');
 sub(24190,'G.EPGame={','G.EPGame={early,clip,');
 sub(24154,"has(m,'ring')","has(m,'burst')");
 sub(23571,'m.tag.ring+.54','(m.tag.burst??m.tag.ring)+.54');
 // Independent clocks do not survive a release, even when a key is still physically depressed.
 sub(25820,"if(a>0){","if(a>0){$('reward').querySelector('span').textContent=(s.firstSlot==='W'?'黄':'蓝')+'队先入槽 · 下一界预览';");
 sub(25834,"s.passE?'蓝桥已平'","s.dockE?'蓝芯待压':s.passE?'蓝桥已平'");
 sub(25836,'东队的地图已经卷回。','地图已经卷回。');
 pre(25846,` hide('early19',o.id!=='dockE'||!valid||!!m.route);
 hide('clip19',m.phase!=='run'||m.rescuing||!!m.outList.length||U.atTower(p.x,p.z));
 el('clip19',m.tethers?.[m.side]?'已系绳 · C':'系绳 · C');
 if(s.firstSlot)el('ledger',(s.firstSlot==='W'?'黄':'蓝')+'队先入槽  ·  '+(s.blueIn&&s.yellowIn?'双槽已亮':'等待另一队'));`);
 post(25767," btn('early19',()=>{if(!paused&&!open){R.early(m);invalidate()}});btn('clip19',()=>{if(!paused&&!open){R.clip(m);invalidate()}});");
 sub(25784,"if(k==='z')","if(k==='b')R.early(m);if(k==='c')R.clip(m);if(k==='z')");
 sub(25729,"R.endAbility(m,id);note('已收回能力，已用次数不返还。');","note('爆发中，三秒结束后有三秒腿软。');");
 sub(25838,"'   ·   能力 '","'   ·   '+R.abilities[o.actor]+' '");
 sub(24307,'减重交接','窗沿交接');sub(24323,'吸附铁垫','铁垫');
 sub(25141,"add('蓝队首达 · 三人和后轴越线',","add('越线不记首达 · 三人和后轴过线',!arrival.firstSlot&&");
 post(25141,`  const poised=seek(865),firstHome=seek(1360),secondHome=seek(1374);
  add('槽口暂缓 · 黄先蓝后',poised.dockE&&!poised.blueIn&&!poised.firstSlot&&firstHome.firstSlot==='W'&&!firstHome.blueIn&&secondHome.firstSlot==='W'&&secondHome.blueIn,'22:40 / 22:54','socket');
  const off=seek(1411),final=seek(1425);add('双侧重置及第二次同步',off.last===4.5&&!off.hW&&!off.hE&&!off.both&&final.win&&final.both===5,'23:31 / 23:45','repeater');`);
 block(24107,24122,body(gravity));
 sub(24005,'if(!guide)m.route=null;','if(!guide)m.route=null;if(m.falling[m.side])return 0;');
 sub(22882,"U.ground(p.x,p.z,s),null","U.ground(p.x,p.z,s)+(p.lift||0),null");
 sub(23267,'1.62+','1.62+(p.lift||0)+');
 sub(23701,'if(!def.point)','if(m.falling[m.side]||!def.point)');
 sub(23939,'if(!o.point||','if(!o.point||m.falling[o.team]||');
 sub(23595,'recoveryPath(m,d,s)','recoveryPath(m,d,s,anchor=anchorCore(d))');sub(23595,'paths=S.paths,anchor=anchorCore(d),','paths=S.paths,');
 sub(23596,"dest=sites['load'+d][2]","dest=[anchor[0],anchor[2]]");
 sub(23602,'return [from,','if(Math.abs(anchor[0])<20){const spur=d==="W"?paths.Wreturn:paths.Ereturn;const end=spur.at(-1);return [from,...(Math.abs(from[0])<15?[[d==="W"?-6.4:6.4,0]]:[]),end,[anchor[0],anchor[2]]]}return [from,');
 sub(23675,'anchor=anchorCore(side)','anchor=r?.anchor||anchorCore(side)');
 sub(23977,'returnPath=recoveryPath(m,side,fs),anchor=anchorCore(side)','anchor=closest(m,side,fs),returnPath=recoveryPath(m,side,fs,anchor)');
 sub(23981,"phase:'fetch'","anchor,phase:'fetch'");
 sub(23617,"point:r?.pickupApproach","aim:r?.anchor?[r.anchor[0],r.anchor[2]]:base.aim,point:r?.pickupApproach");
 sub(23617,'上一锚座','最近安全锚');
 sub(24163,'start+14','start+10');sub(24164,'start+14','start+10');sub(24165,'start+14','start+10');
 sub(23882,'start+14','start+10');
 sub(22800,"s.rescuing?'press'","s.rescuing?'kneelPress'");
 sub(24041,'3.28*dt',"(m.pawns[m.side].id==='aye'&&m.weakUntil>m.t?(m.effects.aye?5.4:1.45):3.28)*dt");
 sub(224,'limit=Math.min(cap,1024)','limit=Math.min(cap,soft?512:1024)');
 sub(225,'soft||small?1024:1536','soft?512:small?1024:1536');
 pre(23239," const stage19=("+shotSet.toString()+")();");post(23258,"  stage19(s);");
 block(24522,24576,body(shotList));pre(24592,"shelf.unshift(['V19 · 十二场动作',cast19]);");
 L[24608]="window.EPText=window.EPTape.scenes.map(sc=>[sc[2],...sc[3].filter(c=>c[5]).map(c=>(c[4]?c[4]+'　':'')+c[5])].join('\\n'));";
 sub(24601,"return {s,v,u,k,at,after};", "s.scene19=k.scene+1;s.key19=k.key;if(k.scene===2&&k.key==='repeater'){s.hE=s.hW=u<.7?5:0;s.both=u<.7?4.5:0;s.last=u<.7?0:4.5;s.blueIn=s.yellowIn=true;}return {s,v,u,k,at,after};");
 sub(24639,"return D.arrival(s,v.entry);","D.arrival(s,v.entry);s.scene19=v.scene19||0;s.key19=key;return s;");
 sub(26112,"cast=characters;","cast=characters||!!v.scene19;");
 sub(24598,'after>=24.05&&after<54.05?54.05-after:0','after>=7.39&&after<13.84?13.84-after:0');
 pre(26124," if(mode==='play'&&Number.isFinite(s.entry)){const q=book.atEntry(s.entry);s.scene19=q.scene+1;s.key19=q.key;}");
 sub(24234,'[0,2.0,0]','[0,4.18,0]');
 sub(23316,"trial:840,pad:843,ratchet:846,blueLift:847,enterE:853,eastFirst:857.48,dockE:865","trial:815,pad:818,ratchet:821,blueLift:822,enterE:828,eastFirst:832.48,dockE:840");
 L[23060]="  const {carE:e,carW:w}=s,t=(s.t>=813&&s.t<900?s.t+25:s.t);";
 sub(22808,"if(blueIn){","if(blueIn||s.dockE&&t>=845){");
 sub(25254,"physical(840)","physical(814)");
 sub(24317,'366.75','362.75');
 L[23421]='';
 block(25142,25144,`  const ride=t=>{const s=seek(t);W.layout.project(s);W.L.scene.updateMatrixWorld(true);return [actors.cheng,actors.ji].map(a=>at(a.root))};
  const a19=ride(829.19),b19=ride(829.21),gap19=Math.max(...a19.map((p,i)=>p.distanceTo(b19[i])));
  add('蓝桥跟车 · 跨物理分区 20 毫秒位移',gap19>.025&&gap19<.12,delta(gap19),'transport');`);
 L[25208]="  for(const t of [1420,1420.1,1422,1423.94,1424,1424.25,1424.58,1424.93,1425]){";
 sub(25210,'t>=1438','t>=1424');
 sub(310,"q===1?1536:1024","q===1?1536:S.software?512:1024");
 sub(25954,"if(safePush(v)","if(!v.scene19&&safePush(v)");
 sub(23589,'nextDown(contact+10,4)','nextDown(Math.max(360,contact+10))');
 sub(23881,'start+14','start+10');
 sub(25850,"(keys.has('shift')?5.3:2.92)","(game&&p.id==='aye'&&m.weakUntil>m.t?(m.effects.aye?5.4:1.45):keys.has('shift')?5.3:2.92)");
 L[23537]=" throwBand:['W','chen',[-14.22,4.46],[-14.1,4.13],'陈默勾回车旁空带','周之之守住杆，陈默将空带拖回锚座。',.86],";
 sub(23540,"扣回锚绳，送还蓝带","把黄芯装回背架");sub(23540,'看见黄芯已落上车，再把蓝带顺索送回。','拆完死结，等同伴重系回锚绳。');
 L[23861]='';
 sub(23862,'收紧蓝带','拖走空带');
 sub(23885,'陈默绕轴 · 拉正黄车','陈默将空带拖到锚座');
 sub(23994,"story&&!m.delegated&&m.rescue>=26&&!m.outList.includes('cheng')","story&&m.rescue>=26&&!m.outList.includes('chen')&&m.rescueBy!=='chen'");
 sub(23994,'程希借出蓝带，陈默接住。东车停在窗下。','陈默勾住车边的空带，拖往安全锚座。');
 sub(24094,'蓝带离开蓝车，陈默在网边接应。','陈默将空带拖回锚座。');sub(24094,'铜环缩回，已使用。','腰索已经扣好。');
 sub(23899,'回锚绳绷紧，阿野要跟车去松活扣。','副索绷紧，等阿野确认后松开车把。');
 sub(23900,'活扣松开','阿野松手');
 sub(24623,'松活扣入塔','副索承重入塔');
 sub(24624,'腕带到东舱','从西门回东舱');sub(24624,'从腕带交接处','从黄车止回爪旁');
 sub(24627,'接人：槽底扑上黄桥','复核：槽底走上黄桥');
 post(23455,` if(!m.play&&t>=972&&t<984){
  const drive=S(t,972,974.5)-S(t,978.2,980.4),[x,z]=s.carW;
  s.turnE+=.16*drive;s.carW[0]=U.unlayoutX(U.layoutX(x,z)-.305*drive,z);
 }`);
 // Rehearsal hardware and the input challenge both use the same six metre transfer.
 sub(25685,'const a=saves.at(-1)','const a=saves.pop()');
 sub(25688,"'blueLift'","'blueLift','dockE','burst','lightened'");
 pre(25688,"function tryEarly(){if(mode!=='play'||paused||open||m.route)return;const o=R.goal(m);if(o.id==='dockE'&&R.at(m,o)){checkpoint('dockE');R.early(m);invalidate()}}");
 sub(25767,"()=>{if(!paused&&!open){R.early(m);invalidate()}}","tryEarly");
 sub(25784,"if(k==='b')R.early(m);","if(k==='b')tryEarly();");
 sub(23535,'pad.socket','[S.unlayoutX(S.layoutX(6.48,12.04)-6,12.04),12.04]');
 sub(23535,'1.28],','.18],');
 sub(23774,'z=p.z,dest=[S.unlayoutX(S.layoutX(p.x,z)-6,z),z]','dest=sites.lightened[3]');
 sub(23774,"if(!clear(...dest,state)||!S.visibleLine(xy(p),dest,state))","direction(m,obj('lightened'));m.charge.ji--;if(!clear(...dest,state)||!S.visibleLine(xy(p),dest,state))");
 sub(23774,"m.charge.ji--;stamp(m,'swap')","stamp(m,'swap')");
 sub(23877,"obj('lightened',{radius:.13})","obj('lightened',{radius:.13,...(!m.charge.ji?{retry:true,note:'置换次数已用尽。重试本段，保持桶在视线内。'}:{})})");
 L[181]=' <h3>双队接力 · 本地单人</h3><p>Q 切队，E 在目标点操作，空格沿路前往，M 查看路线，P 暂停。C 扣上或解开跟随索。塔外换向时，没有固定的队员会滑动。落网后由同一人连续按杆 45 秒，松手、换人或离开都会归零。</p><p>阿野在楼沿发动爆发，持续三秒，随后腿软三秒。纪衡在窗沿置换空桶。每次各用一格，另四人本轮保留能力。</p><p>到东塔槽口后，E 放下蓝架先去支援，B 直接压实蓝芯。首次入槽的队伍获得预览权。两人就位后按住 F 和 G 或「双手共压」。任意一边松手，两侧清零。可回退检查点重新选择。</p>';
 sub(191,'异 界 玩 家','人 间 乐 园');sub(191,'<h1>重力倒置城市','<h1>重力倒置城市 · V19');
 sub(25818,'k.m===49.59','k.m===27.8');
 sub(25818,'if(filmPlaying){','if(filmPlaying){if(k.key==="rvCross"&&k.a===89.87)clickSound("back");if(k.key==="rvSecure"&&k.a>1266)clickSound("lock");if(k.scene===11&&k.m===0)clickSound("win");');
 sub(25817,"hide('caption',!k.text);el('speaker',k.who);el('line',k.text);",`const test=k.scene===2&&k.key==='repeater',timer=k.scene===10&&!k.text;
 hide('caption',!(k.text||timer));el('speaker',test?'同步示范':timer?'双舱':k.who);
 el('line',test||timer?'黄 '+s.hW.toFixed(1)+'　共同 '+s.both.toFixed(1)+'　蓝 '+s.hE.toFixed(1)+' 秒'+(s.last&&!s.both?'　两侧归零':''):k.text);`);
 sub(25471,"['overview','总城']","['overview','总城'],['rvCross','滑索'],['rvLoop','琴轮'],['rvSecure','副索'],['rvAlign','对掌']");
 sub(25473,'new Set([','new Set([...book.shelf[0][1],');
 sub(25472,'同一座水厂 · 两岸轴距58m','西塔黄芯，东塔蓝芯。两岸桥铰轴距 58 米');
 sub(24055,'direction(m,o);',"if(k==='lightened'){p.yaw=.36;p.pitch=-.82;}else direction(m,o);");
 // The host unconditionally removes the historical horizon before building the
 // active canyon (22252). Avoid allocating an entire second, invisible district.
 L[9671]='';block(9891,9899,'');block(9940,9944,'');block(9947,9951,'');block(9983,10020,'');block(12612,12783,'');
 post(371,' const lowRaster=!!global.EPAssetStatus?.software;');
 post(776,'  if(lowRaster)n=Math.min(n,Math.max(rt,rb)<.06?8:Math.max(rt,rb)<.24?16:40);');
 sub(800,'const o=mesh','if(lowRaster)n=Math.min(n,Math.max(rx,ry,rz)<.09?8:16);const o=mesh');
 sub(801,'return mesh','if(lowRaster)n=Math.min(n,r<.09?14:r<.3?22:38);return mesh');
 sub(806,'w*420),256,1600','w*(lowRaster?264:420)),lowRaster?144:256,lowRaster?768:1600');
 sub(806,'58,768','58,lowRaster?384:768');
 sub(300,'length:3','length:S.software?1:3');
 sub(23316,'lock:1262.8','lock:1266.65');
 sub(24311,'366.66','362.66');sub(24314,'366.66','362.66');
 sub(24323,'845.4','820.4');
 // Once the net takes the fall the physical return cable owns the yellow
 // core. Never reattach the legacy shoulder strap over the landing column.
 sub(22861,'t<364','!s.out&&t<360&&s.scene19!==6');
 sub(370,"c.getContext('2d')","c.getContext('2d',global.EPAssetStatus?.software?{willReadFrequently:true}:undefined)");


 return L.slice(1).join('\n');
}
root.EP02V19=compile;
})(globalThis);
