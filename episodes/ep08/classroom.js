// Desk positions are independent of the portal clearance strip. The seventh place has no doorway.
const doorX=[-5.75,-3.45,-1.15,1.15,3.45,5.75];
function classroom(state,preview=false,blocking=false){
 const {who=0,act='choice',marks=[],doors=[],choices=[],passed=[]}=state,closing=['teacher','withdraw','closing','observation','end'].includes(act),day=preview&&state.day;
 const showDoors=!preview&&choices.filter(Boolean).length===6;
 const seats=[[-3.55,-.21],[0,-.21],[3.55,-.21],[-3.55,2.21],[0,2.21],[3.55,2.21]];
 room({bounds:[-7.05,7.05,-5.18,5.66],start:[-1.8,1.6,4.99,0,1.85,-4.9],shots:[
  ['教室全景',-2.04,1.84,5.35,.1,1.32,-3.53],['六个座位',6.34,2.36,3.89,-1.58,.62,-.75],
  ['讲台反打',.7,1.65,-4.32,.18,1.13,1.39],['红笔与点名册',.04,1.481,-2.23,0,1,-2.67],
  ['第七个位置',-2.07,1.44,.144,1.03,1.82,-3.335],who===6?['第七行',.1,1.47,-2.27,.1,1,-2.56]:['个人门位',doorX[who]-.34,1.48,-3.14,doorX[who],1.13,-5.2]
 ],sky:day?'day':'night',sun:[-13,5,3],span:19,ambient:day?1.19:.93,intensity:day?3.33:1.42});
 scene.backgroundIntensity=day?.85:.93;
 if(day)scene.fog=new THREE.FogExp2('#ccdae4',.045);
 // A continuous lined ceiling with rolled transitions, nested coves and service joints.
 const pearl=paint('#eeeae0',.27,.24),seal=paint('#686a6d',.44,.49);
 for(const side of [-1,1]){
  surface08(16,26,(u,v)=>{
   const ang=u*PI/2;
   return [side*(5.35+1.58*Math.sin(ang)),3.621+.768*Math.cos(ang),v*11.08-5.31]
  },pearl);
  for(let x of [1.67,4.44,5.385]){
   box(x*side,4.37,.16,.26,.11,10.81,seal,.038);
   box(x*side,4.31,.16,.145,.057,10.58,'glow',.026)
  }
  for(let j=-2;j<=2;j++){
   box(side*3.01,4.419,.14+j*1.801,5.91,.068,.014,'steel');
   box(side*6.489,.163,.17+j*1.781,.124,.072,1.74,'steel',.019)
  }
  for(let k=0;k<5;k++){
   const z=1.83*k-4.34;
   box(side*7.094,1.996,z,.059,3.395,.066,seal,.027);
   box(side*7.071,.981,z,.024,.037,1.815,'steel')
  }
 }
 glazedFloor08(0,.2,13.7,10.825,.21);
 const white='ivory',alloy='steel',pale=paint('#cfd4d6',.4,.35),blue=paint('#152732',.73);
 if(!day){light(-3.7,3.22,.29,'#cfdefc',22,10);light(3.6,3.22,.29,'#abcdee',21,11);light(.31,3.22,-2.84,'#ffd6a4',22,8)}
 box(0,-.172,.2,15,.31,11.93,pale,.14);
 for(let i=-4;i<=4;i++)for(let j=-3;j<=3;j++)box(i*1.61,-.021,.22+j*1.60,1.605,.042,1.596,paint('#cecdcb',.24,.22),.006);
 box(0,4.7,.24,15.2,.5,12.31,white,.22);
 for(let side of [-1,1]){
  for(let k=0;k<=6;k++){
   let z=-5.23+1.82*k;
   let rail=[0,.18,.47,1,2,3.3,3.73,4.07,4.335,4.47].map(y=>[side*(7.23-.87*Math.pow(Math.abs(y-2.21)/2.26,5)),y,z]);
   path08(rail,k===0||k===6?.19:.049,alloy);
   if(k<6)surface08(1,26,(s,t)=>[side*(7.23-.87*Math.pow(Math.abs(t*4.46-2.21)/2.26,5)),4.46*t,z+1.82*s],'glass');
  }
  block(side*6.98,.22,.92,11.46);
  box(side*6.72,.113,.22,.64,.22,10.99,white,.1);
  for(let x of [2.55]){
   box(x*side,4.402,.24,.242,.119,9.33,alloy,.058);
   box(x*side,4.334,.24,.132,.025,9.19,'glow',.012)
  }
  for(let j=0;j<7;j++){
   let x=side*(17+j*5.5),z=-18+6*j;
   cyl(x,-5,z,2.64,13.8,blue,2.56);
   for(let k=0;k<6;k++)cyl(x,2.01-k*1.376,z,2.75,.037,k%2?'glow':'steel');
   cyl(x,1.935,z,2.69,.267,'ivory',2.69)
  }
 }
 box(0,2.22,5.785,13.06,4.44,.1,'glass');
 for(let x=-6;x<=6;x+=2)box(x,2.21,5.73,.06,4.42,.08,alloy);
 for(let [j,[x,z]] of seats.entries()){
  const a=group(x,0,z);block(x,z+.28,1.24,1.42);shade(x,z+.19,1.99,1.65);
  for(let k of [-1,1]){
   rod([k*.49,.722,-.115],[k*.54,.048,.05],.035,alloy,a);
   box(k*.54,.035,0,.083,.055,.623,alloy,.026,a)
  }
  box(0,.733,0,1.224,.071,.641,pearl,.034,a);
  box(0,.69,0,1.148,.042,.591,alloy,.02,a);
  box(0,.644,.053,.867,.043,.392,pearl,.018,a);
  box(0,.759,-.23,.737,.023,.079,seal,.011,a);
  for(const sign of [-1,1]){
   rod([sign*.23,.449,.603],[sign*.218,.72,.92],.026,pearl,a);
   box(sign*.492,.046,.046,.109,.053,.058,'rubber',.019,a)
  }
  box(0,.462,.68,.531,.071,.459,'linen',.034,a);
  box(0,.402,.68,.508,.046,.429,seal,.021,a);
  for(let k of [-1,1])rod([k*.501,.125,.07],[k*.41,.633,-.106],.035,pearl,a);
  shade(0,.7,.93,.711,.011,a);
  box(0,.579,-.184,1.01,.205,.038,pale,.018,a);
  box(0,.682,.183,1.1,.018,.043,alloy,.009,a);
  cyl(0,.228,.68,.076,.444,alloy,.041,a);cyl(0,.032,.68,.275,.057,alloy,.133,a);
  box(0,.427,.68,.57,.084,.493,white,.041,a);
  surface08(18,11,(s,t)=>[(s-.5)*.56,.44+.39*t,.896+.086*t-.089*(s*2-1)**2],white,a);
  surface08(18,11,(s,t)=>[(s-.5)*.554,.436+.382*t,.915+.09*t-.087*(s*2-1)**2],pearl,a);
  path08(Array.from({length:13},(_,k)=>[(k/12-.5)*.556,.83,.989-.089*(k/6-1)**2]),.014,pearl,a);
  if(!closing&&choices[j]==='leave'&&!passed.includes(j)){
   if(j===3){prop(j,x+.9,0,z+.39);block(x+.9,z+.39,.44,.27)}else prop(j,x,.769,z)
  }
  if(!closing&&blocking&&j!==who&&!passed.includes(j)){
   if(doors[j]&&choices[j]==='leave'){
    const foot=marks08.class[j]||{x:doorX[j]+.32,z:-4.49};
    actor(j,foot.x,foot.z,PI-.42);block(foot.x,foot.z,.43,.37)
   }else if(!choices[j]||choices[j]!=='stay'||['invite','yieldPen'].includes(act))actor(j,x,z+.68,PI,'sit')
  }
 }
 // The rear gallery is outside the control area. The teacher has no return door.
 if(act==='withdraw'){
  layout.departure=true;
  for(const z of [4.332,4.45])box(0,.004,z,13.06,.009,.048,'brass');
  for(const side of [-1,1]){
   box(3.79*side,.008,4.39,5.52,.013,.038,'glow');
   for(let i=0;i<3;i++)rod([.18*side,.012,4.09+.27*i],[0,.012,4.21+.27*i],.013,'brass');
  }
  for(const x of [-1.09,1.09]){
   cyl(x,.4,4.39,.036,.8,alloy);cyl(x,.035,4.39,.135,.07,'brass');
   cyl(x,.813,4.39,.039,.077,'glow');block(x,4.39,.26,.26)
  }
  layout.start=[0,1.6,-1.917,0,.56,4.46]
 }
 // Centre lectern, pen and keyring.
 box(0,.944,-2.66,1.643,.095,.71,'oak',.04);block(0,-2.66,1.67,.74);
 for(let s of [-1,1]){
  box(s*.641,.459,-2.66,.089,.9,.53,alloy,.038);box(s*.641,.024,-2.66,.174,.048,.68,'chrome',.024)
 }
 box(0,.627,-2.401,1.251,.523,.045,white,.019);shade(0,-2.66,2.2,1.03);
 if(showDoors){prop(6,0,.992,-2.66,world,marks.filter(x=>x===true).length);prop(7,.55,.992,-2.68)}
 if(act==='teacher')layout.start=[1.38,1.6,-3.253,0,1.01,-2.68];
 if(!['teacher','withdraw','observation'].includes(act)&&!state.seventh){actor(6,1.38,-3.253,-.36);block(1.38,-3.253,.46,.39);shade(1.38,-3.253,.99,.72)}
 const words=closing?(state.seventh?'到':state.invited&&!state.refused?'第七位玩家，是否入场？':''):'留下，或者离开。';
 const by=showDoors?3.39:2.47,bh=showDoors?1.15:1.88;
 box(0,by,-5.12,5.96,bh+.14,.16,alloy,.046);
 box(0,by,-5.02,5.84,bh,.07,blue,.028);
 for(let j of [-1,1]){
  box(j*2.954,by,-4.963,.031,bh+.07,.071,'chrome',.012);
  box(0,by+j*(bh/2+.018),-4.97,5.89,.035,.083,'steel',.016)
 }
 box(0,by-bh*.5,-4.903,4.43,.033,.101,alloy,.011);
 for(let k=0;k<3;k++)rod([.85+k*.096,by-bh*.5+.027,-4.886],[.921+k*.096,by-bh*.5+.027,-4.886],.008,k===1?'#e1aa87':'paper');
 if(!preview&&words)panel(0,by,-4.971,4.82,.532,words,'#f4eee0',null);
 for(let i=0;i<6;i++){
  let x=doorX[i];
  if(!showDoors){
   box(x,2.245,-5.303,2.301,4.49,.166,white);
   box(x,2.22,-5.204,2.286,4.433,.036,pearl,.016);
   box(x,.08,-5.153,2.29,.158,.06,'steel',.014);
   continue
  }
  const g=group(x,0,-5.29);
  for(let sign of [-1,1]){
   box(sign*.906,1.344,0,.492,2.69,.26,white,.046,g);
   box(sign*.639,1.328,.038,.075,2.656,.25,'steel',.025,g)
  }
  box(0,3.586,0,2.32,1.898,.26,white,.048,g);
  box(0,2.63,.038,1.309,.089,.25,alloy,.022,g);
  // Each portal opens away from the visitor into its own illuminated alcove.
  box(0,2.21,-3.37,2.31,4.42,.173,paint(['#894936','#93b7c8','#a68c6a','#93afa8','#c99a69','#71322e'][i],.73),0,g);
  box(0,2.78,-1.74,2.27,.077,3.37,'ivory',.018,g);
  box(0,2.723,-1.96,1.46,.026,.148,'glow',0,g);
  for(let sign of [-1,1]){
   box(sign*1.08,.085,-1.71,.048,.17,3.15,'walnut',.015,g);
   box(sign*1.059,1.35,-1.66,.026,2.54,.159,'brass',.012,g)
  }
  box(0,-.064,-1.732,2.31,.128,3.48,'oak',0,g);
  for(let j of [-1,1])box(j*1.14,1.4,-1.63,.075,2.8,3.3,white,.025,g);
  const c=colors08[i];
  if(i===1){
   box(0,.005,-1.811,2.22,.01,3.25,'#b94b32',0,g);
   for(let j of [-1,1])box(j*.54,.014,-1.81,.04,.01,3.25,white,0,g);
   for(let j=0;j<4;j++){
    box(0,.2+j*.17,-2.94-.079*j,2.16,.16,.084,j%2?'#486f84':'#95a6a0',.01,g);
    box(0,.293+.17*j,-2.94-.079*j,2.16,.026,.102,'ivory',0,g)
   }
   for(let j=0;j<9;j++)cyl(-.905+j*.221,1.2,-3.185,.019,.953,'chrome',.019,g);
   box(0,1.67,-3.185,2.104,.034,.052,'chrome',0,g)
  }else if(i===3){
   for(let y of [.39,1.59]){
    box(-.165,y,-2.42,1.81,.13,.8,'oak',.036,g);
    box(-.165,y+.105,-2.42,1.8,.1,.8,'linen',.045,g);
    box(-.79,y+.218,-2.41,.43,.159,.665,'paper',.076,g);
    box(.21,y+.199,-2.42,1.076,.115,.804,'#648a92',.046,g)
   }
   for(let x of [-1.02,.779])cyl(x,1,-2.042,.031,2,alloy,.031,g)
  }else if(i===4){
   box(0,.796,-2.51,1.91,.086,.83,'oak',.025,g);
   for(let x of [-.87,.87])box(x,.39,-2.48,.1,.78,.58,'steel',0,g);
   for(let j=0;j<4;j++)cyl(.44,.875+j*.07,-2.61,.04,.602,'paper',.04,g).rotation.z=PI/2;
   cyl(-.25,1.21,-2.4,.023,.74,'brass',.023,g);oval(-.25,1.454,-2.406,.19,.297,.14,'linen',g);
   cyl(-.25,1.255,-2.41,.263,.366,'#762734',.142,g)
  }else if(i===5){
   box(.43,1.3,-2.62,1.2,2.6,.14,'walnut',.016,g).rotation.y=-.78;
   box(-.604,1.4,-2.88,.064,2.81,.13,'steel',0,g);
   box(0,2.82,-2.97,2.1,.31,.36,'#9d4536',.04,g);
   panel(0,2.23,-2.5,.86,.26,'礼 堂','#fff7e5','#8d4436',g);
  }else if(i===0){
   for(let j=0;j<12;j++)cyl((j-5.5)*.187,1.72,-2.81+Math.sin(j)*.066,.122,3.44,'#832530',.12,g)
  }else{
   for(let j=0;j<4;j++)box(0,.56+j*.42,-2.59,1.84,.039,.42,'oak',0,g);
   for(let side of [-1,1])box(.92*side,1.216,-2.59,.058,1.96,.437,'walnut',.012,g);
   for(let shelf=0;shelf<4;shelf++)for(let j=0;j<13;j++){
    const h=.227+.098*Math.abs(Math.cos(j*17.2+shelf)),x=(j-6)*.129;
    box(x,.58+.42*shelf+h/2,-2.57,.109,h,.214,colors08[(j+3*shelf)%6],.004,g);
    box(x,.645+.42*shelf,-2.46,.105,.015,.008,'paper',0,g)
   }
  }
  const pivot=group(-.594,0,0,g),leaf=group(.59,0,0,pivot);
  box(0,1.297,0,1.18,2.58,.083,pale,.022,leaf);
  box(0,1.296,.044,1.135,2.522,.019,paint('#9b958d',.29,.45),.008,leaf);
  rod([-.376,.052,.056],[.39,2.555,.056],.007,alloy,leaf);
  for(let h of [.24,1.28,2.36])cyl(-.592,h,.026,.019,.131,alloy,.019,leaf);
  cyl(.483,1.02,.083,.057,.053,alloy,.057,leaf).rotation.x=PI/2;
  let lever=group(.483,1.02,.107,leaf);
  box(-.081,0,.019,.188,.031,.049,'chrome',.014,lever);
  if(doors[i]&&!passed.includes(i)){
   let moving=state.fresh===i;
   motion(t=>{pivot.rotation.y=(moving?clamp((t-.25)/.84,0,1):1)*1.57;lever.rotation.z=moving?.39*Math.sin(PI*clamp(t/.56,0,1)):0},pivot)
  }
 }
 if(['invite','teacher','closing'].includes(act))target(0,1.018,-2.596,0,-1.917);
 if(act==='pass'){
  // Only the current owner's doorway becomes a walkable extension.
  layout.bounds[2]=-6.67;layout.exitDelay=state.fresh===who?1.12:0;
  for(let s of [-1,1])block(doorX[who]+s*8.6,-5.86,16,2);
 }
 if(act==='open'||act==='pass')target(doorX[who]+(act==='open'?.41:0),1.02,-5.179,doorX[who]+(act==='open'?.32:0),-4.49);
 if(act==='choice'||act==='yieldPen')target(seats[who][0],.769,seats[who][1]-.19,seats[who][0],seats[who][1]-1.127)
}
