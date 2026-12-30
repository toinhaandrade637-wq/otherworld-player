import {height,cast} from './rules.js';
import {seat,way} from './route.js';
import {mergeGeometries} from '../../assets/props/vendor/three-r170/utils/BufferGeometryUtils.js';
// Articulated blocking figures. The contact targets for the two grips and glass
// are in the same coordinates as the scale handles and window pane.
export function company(k){
 const {T,mat,group,root,box,ball,cyl,ring,rod}=k,pi=Math.PI;
 const dark=mat(0x221f29,.81),silver=mat(0xe6ddd4,.36,.65),gold=mat(0xda995a,.43,.5),wood=mat(0x93532b,.6,0,'wood');
 const active=g=>(g.userData.live=true,g),v=(...a)=>new T.Vector3(...a),up=v(0,1,0);
 const stool=active(group(root)),crate=active(group(root));
 for(let d of [-1,1]){
  for(let c of [-1,1])rod(stool,wood,[.172*d,0,.148*c],[.144*d,.43,.13*c],.025);
  rod(stool,wood,[.161*d,.19,-.141],[.161*d,.19,.141],.018);
  box(stool,wood,0,.435,d*.091,.428,.046,.18)
 }
 box(stool,wood,0,.194,0,.345,.04,.023);
 const reed=mat(0xd29954,.85,0,'cloth');
 for(let j=0;j<15;j++)ring(crate,j%3?wood:reed,0,.02+j*.023,0,.19+.005*j,.014).rotation.x=pi/2;
 for(let j=0;j<18;j++){
  let a=j*pi/9;rod(crate,reed,[.19*Math.cos(a),0,.19*Math.sin(a)],[.26*Math.cos(a),.36,.26*Math.sin(a)],.008)
 }
 const full=group(crate);for(let j=0;j<6;j++)ball(full,mat(j%2?0xc57729:0x988d46),.157*Math.cos(j*1.1),.333,.157*Math.sin(j*1.1),.089,.077,.075);
 const fabric=[0xf6dec1,0x3f2524,0x361e2b,0x1f3655,0x8395a1,0xc44624,0x545158,0x3b554f,0x53666a,0x6d4b30,0x343a4d];
 const lining=[0xc88863,0xcd382f,0x981f32,0x7186a6,0xd7dedd,0xec983d,0x98745a,0xc6b098,0xe6d0a2,0x815735,0x554e42];
 const shadowMap=new T.MeshBasicMaterial({color:0x150a0c,map:k.halo,transparent:true,opacity:.94,depthWrite:false});
 const common=new T.MeshStandardMaterial({vertexColors:true,roughness:.72});
 function merge(node){
  node.updateWorldMatrix(true,true);let inv=node.matrixWorld.clone().invert(),a=[];
  for(const o of node.children.slice())if(o.isMesh){
   const g=o.geometry.clone().applyMatrix4(new T.Matrix4().multiplyMatrices(inv,o.matrixWorld)),col=[];
   for(let i=0;i<g.attributes.position.count;i++)o.material.color.toArray(col,col.length);
   g.setAttribute('color',new T.Float32BufferAttribute(col,3));a.push(g.index?g:g.toNonIndexed());o.removeFromParent()
  }
  if(a.length)node.add(new T.Mesh(mergeGeometries(a.map(g=>g.index?g.toNonIndexed():g)),common))
 }
 merge(stool);merge(full);merge(crate);
 const counterSeat=stool.clone();root.add(counterSeat);
 const calendar=box(counterSeat,mat(0xe4c896,.8,0,'paper'),-.17,.006,.147,.094,.012,.105);
 const listeners=[];
 function player(i,x=0,z=0){
  const who=active(group(root,x,0,z));who.name=cast[i]||'摊主';
  const size=(height[i]||[1.68,1.7,1.54,1.78,1.73][i-6])/1.76,body=group(who);
  body.scale.setScalar(size);
  const skin=mat([0xe0b296,0xb78260,0xd8a287,0xc38c6c,0xe0ad87,0xd99a71][i]||0xbb8a6f);
  const hair=mat(i===5?0x923328:i===8?0xbcb0a0:i===0?0x482a20:0x221c20);
  const jacket=mat(fabric[i]),trim=mat(lining[i]),pants=mat(i===0?0xab9d90:0x252533);
  const torso=group(body);
  function coat(y,r,b,h,m){const o=cyl(torso,m,0,y,0,r,b,h,16);o.scale.z*=.64;return o}
  coat(1.16,.212,.168,.403,jacket);coat(.952,.172,.203,.158,jacket);coat(.89,.202,.206,.034,trim);
  coat(1.399,.133,.216,.112,jacket);coat(1.447,.09,.12,.062,trim);
  if([0,2,6,7,8,9,10].includes(i))coat(.779,.173,.243,.287,jacket);
  cyl(torso,skin,0,1.491,0,.076,.065,.105);
  const head=group(torso,0,1.609,.016);
  ball(head,skin,0,-.007,0,.106,.135,.103,16);
  ball(head,hair,0,.055,-.02,.122,.101,.12,16);
  for(let a=-1;a<=1;a+=2){
   ball(head,skin,.103*a,0,-.008,.016,.026,.016);
   ball(head,dark,.04*a,-.001,.094,.008,.006,.004,8);
   rod(head,hair,[a*.024,.019,.095],[a*.06,.019,.085],.004);
   if(i===4){ring(head,silver,a*.044,.001,.098,.033,.003,18);rod(head,silver,[a*.079,.01,.092],[a*.108,.013,-.007],.003)}
   if(i===3)ball(head,dark,a*.115,.002,0,.034,.064,.05);
   if(i===2||i===0)ball(head,hair,.105*a,-.018,-.025,.027,.101,.084);
   rod(torso,trim,[a*.125,1.415,.077],[a*.011,1.286,.139],.012)
  }
  for(let j=0;j<7;j++)ball(head,hair,-.079+.026*j,.084,.059-.002*(j-3)**2,.036,.054,.041,8).rotation.z=(i===5?.6:.3)+j*.06;
  if(i===0||i===3||i===8)ball(head,hair,0,i===8?.105:-.088,-.102,.093,i===8?.071:.159,.084);
  if(i===4)rod(head,silver,[-.012,.007,.1],[.012,.007,.1],.004);
  rod(head,skin,[0,.018,.095],[0,-.034,.109],.009);
  rod(head,mat(0x855141),[-.021,-.063,.085],[.019,-.063,.085],.004);
  rod(torso,trim,[0,1.29,.137],[0,.923,.119],.007);
  for(let j=0;j<4;j++)ball(torso,gold,.026,1.265-j*.085,.13-.004*j,.009,.009,.007,8);
  merge(torso);merge(head);
  const shade=new T.Mesh(new T.PlaneGeometry(1.1,.73),shadowMap);shade.rotation.x=-pi/2;shade.position.y=.009;who.add(shade);
  const limbs=[];
  function joint(m,r,l){
   const o=cyl(body,m,0,0,0,r,l,1,9),dir=v();
   return (a,b)=>{dir.subVectors(b,a);o.position.lerpVectors(a,b,.5);o.scale.y=dir.length()+.024;o.quaternion.setFromUnitVectors(up,dir.normalize())}
  }
  for(const d of [-1,1]){
   const upper=joint(jacket,.067,.057),fore=joint(jacket,.055,.046),thigh=joint(pants,.083,.068),leg=joint(pants,.071,.049);
   const shoe=group(body),hand=group(body),palm=group(hand);
   ball(shoe,i===1?skin:dark,0,.06,.029,.067,.054,.132);
   box(shoe,i===1?trim:dark,0,.025,.025,.123,.047,.221);
   box(shoe,trim,0,.096,.064,.126,.018,.052);
   ball(hand,skin,0,.0,0,.044,.047,.021);
   for(let j=0;j<4;j++)if(j!==(d<0?3:0))ball(hand,skin,(j-1.5)*.019,.061-.008*Math.abs(j-1),0,.0098,.047,.011,8);
   const pinky=group(hand,-d*.0285,.027,0);
   ball(pinky,skin,0,.024,0,.0098,.035,.011,8);
   ball(hand,skin,.044*d,.018,.005,.016,.039,.014).rotation.z=-d*.55;
   cyl(hand,dark,0,-.045,0,.043,.046,.044);cyl(hand,gold,0,-.033,0,.044,.044,.009);
   merge(shoe);merge(hand);
   const leds=[];
   if(i<6)for(let j=0;j<2;j++)leds.push(ball(hand,k.lit(0x65cfd7,2),d*.044,-.046,j*.019-.01,.004,.009,.006,6));
   limbs.push((s,step,wave,h,seatPose,pose)=>{
    const foot=v(d*.098,.09+Math.max(0,wave*d)*.113,step*d*.28+.036*d);
    if(seatPose)foot.set(d*.104,.1,.4);
    shoe.position.copy(foot);shoe.position.y-=.09;
    const hip=v(d*.1,.9+h,0),knee=v().lerpVectors(foot,hip,.51);knee.z+=seatPose?.227:.061+.106*Math.max(0,wave*d);
    thigh(hip,knee);leg(knee,foot);
    const shoulder=v(d*.193,1.389+h,0),wrist=v(.249*d,.853+h,.071-.24*step*d);
    const tap=(i===0&&s.touch&&d===-1)||(i===5&&s.hand&&d===-1);
    const weigh=i===4&&s.watching;
    const peel=s.peel||0;
    const hook=tap&&s.touch?T.MathUtils.smoothstep(s.clasp||0,i===5?.18:0,i===5?.56:.34)*(1-T.MathUtils.smoothstep(peel,0,.36)):0;
    pinky.rotation.set(-hook*.53,0,d*hook*.34);
    if(tap){
     const reach=i===5?1-T.MathUtils.smoothstep(peel,.32,.98):1-T.MathUtils.smoothstep(peel,.11,.82);
     const slide=i===5?.048*(1-T.MathUtils.smoothstep(s.palmTime||0,.01,.52)):-.11*Math.min(1,peel/.4);
     wrist.lerp(v(((i===5?.01:-.01)+slide)/size,1.378/size,(.59-.0065-.021*size)/size),reach);
    }
    else if(weigh)wrist.set((d<0?-.49:0)/size,(d<0?1.22:1.62)/size,.47/size);
    else if(i===1&&s.loan===2)wrist.set(d*.24,1.08,.355);
    else if(pose&&d<0)wrist.set(-.046,1.08,.522);
    else if(i>=6)wrist.set(d*.14,1.05,.299);
    let elbow=v().lerpVectors(shoulder,wrist,.48);elbow.x+=.043*d;elbow.z-=.077;elbow.y-=tap||weigh||pose?.16:.023;
    upper(shoulder,elbow);fore(elbow,wrist);hand.position.copy(wrist);hand.rotation.x=tap?2.65*T.MathUtils.smoothstep(peel,.37,1):weigh?1.45:pose?1.72:2.65;
    leds.forEach((o,j)=>o.visible=s.charges[i]>j)
   })
  }
  listeners.push((s,t)=>{
   if(i<6){who.visible=(s.started||s.figures)&&i!==s.hideActor;if(!who.visible)return;
    const [u,v]=s.people[i];who.position.set(u,0,v);who.rotation.y=s.yaw[i];
   }else{who.visible=s.started||s.figures;if(!who.visible)return}
   const phase=(s.stride[i]||0)*5.3,moving=s.moving===i,step=moving?Math.sin(phase):0,wave=moving?Math.cos(phase):0;
   const seatPose=i===5&&s.seated;
   const h=seatPose?-.383:moving?-.038*step*step:Math.sin(t*2+i)*.005;
   torso.position.y=h;head.rotation.y=.081*Math.sin(t+i);head.rotation.x=i>=6?.17:.072;
   limbs.forEach(fn=>fn(s,step,wave,h,seatPose,s.pose===i))
  })
 }
 for(let i=0;i<6;i++)player(i);
 for(let j=0;j<5;j++)player(j+6,j*7+.55,-5.94);
 return (s,t)=>{
  listeners.forEach(fn=>fn(s,t));
  let [x,z]=seat(s);stool.position.set(x,0,z);
  const shift=s.watching?Math.max(0,Math.min(1,(s.watch-54)/6)):0;
  counterSeat.position.set(22.18,0,-4.06+.69*shift);
  calendar.visible=s.watch>=67;
  const [bx,bz]=s.people[1],a=s.yaw[1];full.visible=s.loaded&&s.hoist===1&&s.loan===2;
  if(s.loan===2)crate.position.set(bx+Math.sin(a)*.43,.78,bz+Math.cos(a)*.43);
  else crate.position.set(3.62,.018,-.072);
 }
}
