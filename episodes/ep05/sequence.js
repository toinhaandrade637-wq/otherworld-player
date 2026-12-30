// An event is entered with the preceding state satisfied. All transforms are
// resampled from the phase and its normalized time, including on a backward cut.
const acts05=[
 ['闸口集合','六人留在原位，观察木偶师傅的示范。','开始准备','gate',4,0],
 ['公共料架','通过钟楼下的拱门，进入公共零件仓。','进入仓库','stock',5,72],
 ['三组取件','分领浴缸托架、轮椅低刹与柜门铰销，各件只能领一次。','领取零件','stock',3.8,165],
 ['并排造车','三组在独立工位装配，各自校正轴距。','三组装车','shop',4,526],
 ['空载试车','三车依次通过两根枕木，检查转向与直线偏差。','空载试车','test',5.8,669],
 ['低刹弯托','将刹把移到小腿外侧，柜门车两侧连杆对孔。','移低刹杆','brake',3,784],
 ['带载测试','装配重再过枕木，轮椅车压低刹，浴缸轮芯与轮缘错拍。','带载刹停','test',5.2,912],
 ['就位','断桥闭合时，柜门车与轮椅车先行到各自的交接区等候。','前往接力位','track',8,1028],
 ['第一棒','阿野、程希驾驶浴缸车越过齿轮门，穿出蒸汽管廊。','发车','steam',12,1092],
 ['断桥飞跃','桥面已打开。助跑后跨过 7 米缺口，在对岸落轮。','蹬踏飞跃','jump',3.6,1104],
 ['临时轮挡','落地偏轨。程希把备用金属片压成轮挡。','修复左轮','repair',2.5,1180],
 ['第一标线','浴缸车回到轨面，越过第一标线后停车。','驶入交接区','handoff',3,1200],
 ['交棒给周之之','阿野递出接力牌，周之之在标线内接住后才能开车。','接住第一棒','handoff',2.4,1205],
 ['第二棒','周之之与陈默穿过齿轮缝，预压低刹，停进第二标线。','低刹过齿门','gear',5,1281],
 ['交棒给林序','陈默将接力牌交到林序手中，柜门车才能启动。','接住第二棒','pass',2.4,1287],
 ['第三棒','林序与纪衡遇上蒸汽侧喷，车辆在终点前三米停下。','驶向终点','third',4,1351],
 ['推车过线','两人下车，从后方把柜门车推过终点。','人工推车','push',3,1390],
 ['三车汇合','两支先行队沿原赛道跟进，三车并排停上中央装载台。','汇合','merge',5.4,1480],
 ['拆车合体','用柜门铰销、低刹和浴缸托架合成一车，装上双侧铜弯托。','安装弯托','merge',3.5,1640],
 ['装载核心','师傅退在黄线外。六人把核心抬上组合车。','六人抬装','load',3.6,1696],
 ['塔坡','四人拉，阿野从后面顶住横梁，周之之每过一格压一次低刹。','逐格上坡','slope',10,1794],
 ['核心入槽','左轮倾斜。压住低刹，把核心推进槽口，等待卡榫合拢。','推入卡槽','socket',4,1798],
 ['主轴判定','观察白漆线和运行灯。卡榫咬合只代表核心就位。','观察主轴','final',2,1800],
 ['尾声','木偶师傅把低刹弯托装回另一辆车，矮小的居民也能自己刹车。','查看尾声','after',4,1800]
];
const shots05=[
 ['hero','机械主城', [33,19,109],[13,12,21],52,8,.53],
 ['gate','工场闸口',[-74.6,6.7,-49],[-75,9.22,-14],54,0,.3],
 ['team','六人集合',[-72.6,2.22,-24.75],[-75,1.13,-30.9],35,0,.33],
 ['stock','公共料架',[-74.8,1.8,-9.5],[-75,3.4,7],58,2,.04],
 ['shop','三联造车间',[-73,3.1,15],[-75,4,40],53,3,1],
 ['tub','浴缸车',[-81.45,1.22,35.9],[-84,.76,33.2],34,3,1],
 ['chair','轮椅车',[-72.6,1.1,35.4],[-75,.8,33.2],38,3,1],
 ['doors','柜门车',[-63.65,1.55,36.15],[-66,.75,33.2],36,3,1],
 ['test','三道试车',[-72,5.1,70.7],[-75,2.95,44],46,6,.56],
 ['brake','低刹与配重',[-77.07,1.1,45.4],[-75,.77,44.4],47,5,.9],
 ['track','齿轮高架',[-44,3.5,85.5],[-15,5.62,88.4],57,8,.25],
 ['steam','蒸汽管廊',[52.3,6.88,59.2],[27,5.6,30],55,8,.82],
 ['jump','悬空断桥',[43,5.03,9.8],[20,1,8.5],44,9,.55],
 ['repair','备用轮挡',[17.39,1.26,1.65],[19.8,1.2,.18],44,10,.55],
 ['handoff','第一交接区',[18.33,1.81,-15.05],[20,1.17,-11.43],36,12,.52],
 ['gear','巨齿门',[21.5,2.68,-17.45],[20,2.89,-28],53,13,.56],
 ['pass','第二交接区',[21.69,2.13,-32.45],[20,1.33,-36.5],42,14,.5],
 ['third','柜门车冲刺',[16.72,2.06,-55],[20,1.07,-51.6],47,15,.67],
 ['push','最后三米',[22.97,1.42,-57],[20,1.05,-59.5],45,16,.52],
 ['merge','三车合体区',[26,5.65,-56.84],[20,1,-66],43,17,1],
 ['load','动力核心',[22.86,2.02,-62.85],[20,1.11,-66],40,19,.77],
 ['detail','弯托与共有图纸',[21.86,1.42,-65.15],[20.76,.744,-66.1],33,19,1],
 ['tower','动力塔全景',[24,21,-27],[20,18,-120],44,19,1],
 ['slope','三道塔坡',[13.2,10.5,-82],[20,5.4,-88],44,20,.48],
 ['hall','主轴大厅',[20,9.2,-101.1],[20,17,-120],63,19,1],
 ['top','穹顶俯视',[21,35,-106],[20,14,-120],70,21,0],
 ['socket','核心入槽',[22.72,10.12,-112.42],[20.21,9.78,-115.6],55,21,.65],
 ['final','运行灯与白漆线',[20.876,8.978,-112.56],[20.83,9.53,-115.15],74,22,.68],
 ['mark','主轴刻度',[20.7,11.21,-113.65],[20.6,11.17,-118],36,22,1],
 ['after','留下的低刹',[23.68,1.38,-66.5],[26,.93,-67.77],44,23,.82],
 ['plan','全域俯瞰',[-15,312,-18],[-15,0,-24],52,17,1]
];
function stage05(scene){
 const T=THREE,PI=Math.PI,lerp=(a,b,t)=>a+(b-a)*t,smooth=u=>(u=clamp05(u),u*u*(3-2*u));
 let workshop=put05(scene,finishStatic(makeWorkshop()),-75,0,0);
 let tower=makeTower(),th=put05(scene,new T.Group(),20,0,-120);
 th.add(finishStatic(tower.building),finishStatic(tower.shaft),tower.lamp);
 const road=makeRoad(scene),city=makeCity(scene,road),vehicles=makeVehicles(),{cars,combo,core}=vehicles,actors=makeActors();
 const {start,air,exchanges:X}=road,repairD=air+12;
 const baton=new T.Group();block(baton,'red',0,0,0,.295,.164,.049);block(baton,'gold',0,0,0,.254,.126,.055);
 for(let x of [-.091,.091])cyl05(baton,'iron',x,0,0,.017,.071,'z');
 tor05(baton,'brass',0,.113,0,.06,.011,16);finishStatic(baton);
 const clip=new T.Group();for(let x of [-1,1])block(clip,'iron',x*.565,0,0,.15,.22,.31);
 const stops=new T.Group();for(let x of [-1,1])block(stops,'brass',x*.67,0,0,.29,.21,.29);
 const guard=new T.Group();block(guard,'brass',0,0,0,.09,.26,.47);block(guard,'iron',.047,-.09,0,.15,.057,.48);
 const hitch=new T.Group();for(let s of [-1,1]){beam05(hitch,'wood',V(s*.56,.7,-1),V(s*.92,.92,-4.38),.056);for(let z of [-2.45,-4.11])block(hitch,'wood',0,.93,z,2.7,.079,.086)}
 const pedestal=new T.Group();cyl05(pedestal,'iron',0,.285,0,.61,.57);cyl05(pedestal,'gold',0,.571,0,.64,.057);put05(scene,pedestal,20,.084,-68.55);
 const materials=[gear(.27,16),new T.Group(),new T.Group()];
 cyl05(materials[1],'copper',0,0,0,.054,.66,'x');for(let i of [-1,1])cyl05(materials[1],'brass',.3*i,0,0,.112,.062,'x');
 block(materials[2],'wood',0,0,0,.72,.77,.061);block(materials[2],'brass',0,0,0,.082,.79,.077);
 materials.forEach(finishStatic);scene.add(...materials,...actors,...cars,combo,core,baton,clip,stops,guard,hitch);
 const seats=[[[0,.67,-.27],[0,.67,.38]],[[0,.56,-.32],[0,.83,.42]],[[-.34,.81,-.24],[.34,.81,.34]]];
 const meet=[.92,-.87,-.88],lines=[X[0]+.36,X[1]+.92,X[2]+.42];
 let figures=true,spinAt=0,staged={};
 const a0=V(-75,0,-30),rest=[-84,-75,-66];
 function place(o,p,angle=0,tilt=0,roll=0){o.position.copy(p);o.rotation.set(tilt,angle,roll,'YXZ');o.visible=true}
 function pose(i,p,a=0,mode='stand',phase=0){let o=actors[i];place(o,p,a);o.visible=figures;o.userData.pose(mode,phase)}
 function sit(i,car,mode,phase=0){
   let s=i%2,seat=V(...seats[i>>1][s]);pose(i,seat.applyQuaternion(car.quaternion).add(car.position),car.rotation.y,mode,phase);actors[i].quaternion.copy(car.quaternion)
 }
 function grade(z){return clamp05((-z-76)/24)*8}
 function rollRoad(car,d,off,jump=true){
   let p=road.at(d,off,.035),a=road.along(d);
   let front=road.point(d+.737,jump).y,back=road.point(d-.806,jump).y;
   let tilt=Math.atan2(front-back,1.543);p.y=back+(front-back)*.806/1.543+.029;
   place(car,p,a,tilt);car.userData.spin(d);return p
 }
 function set(k,u,t=0,win=false,parts=7){
  const f=clamp05(u),w=smooth(f),s=k+f,anim=Math.sin(f*Math.PI),opening=k<8?0:k===8?smooth((f-.84)*7):1;
  let now=k?lerp(acts05[k-1][5],acts05[k][5],f):0;
  road.update(t,opening);city(t);
  tower.shaft.rotation.y=k<22?.52:win?-Math.max(0,f-.2)*Math.PI*2:.52-.43*smooth(f);
  tower.lamp.material.emissive.setHex(win&&k===22&&f>=1?0x64ff86:0);tower.lamp.material.emissiveIntensity=2.5;
  for(let o of [baton,combo,...cars,...actors,...materials,guard,hitch])o.visible=false;
  pose(6,k<17?V(-72.7,.026,-28.7):V(25.69,.045,-67.31),k<17?.89:1.31);
  let routeD=[],handDistance=null,holder=null;
  cars[1].userData.fit(k<5?0:k===5?smooth(f*2.4):1);
  for(let chalk of cars[0].userData.chalk)chalk.rotation.x=k<6?0:k===6?smooth(f*3)*.85:.85;
  for(let chalk of combo.userData.chalk)chalk.rotation.x=k<20?0:.85;
  
  for(let i=0;i<3;i++){
   let car=cars[i],x=rest[i],testZ=k===4?33.2+32.8*smooth(Math.min(f*1.54,1))-21.58*smooth((f-.65)/.35):k===5?44.42:k===6?44.42+21.58*w:33.2;
   car.userData.load.visible=k===6||k===5&&i===1;
   car.userData.brake?.(k===5?w:k===6?smooth((f-.65)*4):k===13?smooth((f-.69)*4):0);
   if(k<=3){
    let part=materials[i],has=(parts&(1<<i))!==0;
    let base=V(-75+(i-1)*1.5,.026,-31.5);
    if(k===1)base.z+=29*w;
    if(k===2||k===3){let q=k===2?w:1;base.z=lerp(-2.5,30.93,q);base.x=lerp(base.x,x,smooth((q-.39)/.29))}
    for(let j=0;j<2;j++){
      let p=base.clone();p.x+=(j-.5)*.72;p.z+=j*.71;
      if(k===3){p.x=x+(j-.5)*3.64;p.z=31.7-j*.51}
      pose(i*2+j,p,k===3?(j?1:-1)*1.31:PI,k===1||k===2?'walk':'stand',f*98+j*2)
    }
    if(k===1||k===2||k===3&&f<.55){let p=k===1||!has?V(-77.25+i*2.25,.41,-.63):base.clone().add(V(0,.95,1.09));place(part,p,0)}
    if(k===3&&f>.48)place(car,V(x,.028,33.2),PI)
   } else if(k<=6){
    let skew=k===4&&i===2?.52*Math.sin(f*TAU):0;
    place(car,V(x+skew,.03,testZ),PI+skew*.2);car.userData.spin(testZ-33.2);
    if(k===4){for(let j=0;j<2;j++)pose(2*i+j,V(x+(j-.5)*2.8,.025,32),PI)}
    else{for(let j=0;j<2;j++)sit(i*2+j,car,i===1&&j===0&&k===5&&f>.45?'sitBrake':j===0&&i!==2&&car.userData.load.visible?'sitLoad':'sit',t)}
   } else if(k<=17||k===18&&f<.55){
    let d=0,off=0;
    if(k===7&&i===0){place(car,V(x,.033,66),PI);car.userData.spin(33)}
    else if(k===7){
      let v=smooth((f-(i===1?.22:0))/(i===1?.78:.93));
      d=v*(lines[i-1]-(i===2?.66:0));off=(i===2?-.9:meet[i])*smooth((v-.8)*5);
      if(d<24){
       let q=d/24,p=road.at(d,0,.035);p.x=lerp(x,p.x,smooth(q));p.z=lerp(66+q*13,p.z,smooth(q));
       place(car,p,PI+(road.along(d)<0?road.along(d)+PI:road.along(d)-PI)*q);car.userData.spin(d)
      }else rollRoad(car,d,off,false)
    }else{
      if(i===0){
        d=k===8?lerp(-.4,air-7,f):k===9?lerp(air-7,repairD,f):k===10?repairD:k===11?lerp(repairD,lines[0],w):lines[0];
        off=lerp(-9,0,smooth((d+1)/23))+.92*smooth((d-repairD)/13);
        if(d<23){let q=clamp05((d+.4)/23.4),p=road.at(Math.max(0,d),0,.035);p.x=lerp(x,p.x,smooth(q));p.z=lerp(66+q*13,p.z,smooth(q));place(car,p,PI+(road.along(Math.max(d,0))<0?road.along(Math.max(d,0))+PI:road.along(Math.max(d,0))-PI)*q);car.userData.spin(d)}
        else rollRoad(car,d,off)
      } else if(i===1){
        d=k<13?lines[0]:k===13?lerp(lines[0],lines[1],w):lines[1];off=k<13?-.87:k===13?lerp(-.87,.56,w):.56;rollRoad(car,d,off)
      } else{
        d=k<15?lines[1]-.66:k===15?lerp(lines[1]-.66,X[2]-3,w):k===16?lerp(X[2]-3,lines[2],w):lines[2];
        off=k<15?-.9:k===15?lerp(-.9,0,w):0;rollRoad(car,d,off)
      }
      if(k>=17){
       let q=k>17?1:smooth((f-[.16,.08,0][i])/[.84,.79,.56][i]);let target=[-2.91,0,2.91][i];
       let z=lerp(car.position.z,-66,q);let lane=lerp(off,[-1.75,0,2.91][i],smooth(q*3));if(i===0)lane=lerp(lane,target,smooth((-z-57)/8));
       place(car,V(20+lane,.035,z));car.userData.spin(-z)
      }
    }
    routeD.push(d);let flying=k===9&&d>=air&&d<=air+7;
    if(i===0){
     if(k===9||k===10){let skew=k===9?smooth((d-air-7)/3):1-w;car.rotation.z=skew*.105;car.position.x-=skew*.72}
     if(k>=10){place(guard,car.localToWorld(V(-.57,.28,-.62)),car.rotation.y);guard.rotation.x=k===10?1.2*(1-w):0}
    }
    for(let j=0;j<2;j++){
     let id=i*2+j,mode='sit';
     if(k===12&&id===0||k===14&&id===3)mode='sitGive';
     if(k===12&&id===2||k===14&&id===4)mode='sitReceive';
     if(k===13&&id===2&&f>.67)mode='sitBrake';
     if(k===16&&i===2)pose(id,car.position.clone().add(V(j?.43:-.43,0,1.86)),0,'push',w*15);
     else if(k===18)pose(id,V(20+(j?.95:-.95)+3*(i-1),.082,-64.44),0,'hold');
     else sit(id,car,mode,t)
    }
   }
  }
  if(k>=8&&k<17){
   let passing=k===12||k===14,from=k<=12?0:k<=14?3:4,to=k===12?2:4;
   let p=actors[from].userData.hand(-1);holder=from;
   if(k===13){const v=smooth((f-.16)/.35);p=actors[2].userData.hand(1).lerp(actors[3].userData.hand(1),v);if(v<.5)holder=2}
   if(passing){let b=actors[to].userData.hand(1);handDistance=p.distanceTo(b);p.lerp(b,w);if(f>.5)holder=to}
   place(baton,p,0)
  }
  let z=-66,y=.035;
  if(k===20){
   let q=clamp05(f),step=(Math.floor(q*10)+smooth(Math.min(q*10%1*1.36,1)))/10;
   z=lerp(-66,-113.37,step)
  }else if(k>=21)z=-113.37;
  const hf=grade(z-1.206),hb=grade(z+1.081);if(k>=20)y=hb+(hf-hb)*1.081/2.287+.032;
  const pitch=k===20?Math.atan2(hf-hb,2.287):0;
  let brake=k===20?smooth((f*10%1-.59)*5):k>=21?1:0;
  if(k>=19||k===18&&f>=.55){
   place(combo,V(20,y,z),0,pitch);combo.userData.spin((-z-66)*1.04);combo.userData.brake(brake);
   if(k>=21)combo.userData.wheels[0][0].rotation.z=.39*smooth(f*3+3*(k-21));else combo.userData.wheels[0][0].rotation.z=0;
   if(k===20){place(hitch,combo.position,0,pitch)}
   for(let i=0;i<6;i++){
    if(k===20){
     const offsets=[[0,2.55],[-.76,-2.86],[1.4,.56],[.76,-2.86],[-.76,-4.51],[.76,-4.51]];
     let [x0,z0]=offsets[i];
     pose(i,V(20+x0,grade(z+z0)+.032,z+z0),0,i===0?'push':i===2?(brake>.3?'brake':'walk'):'pull',(-z-66)*4.7)
    }else if(k>=21){
     const anchors=[[19.45,-115.21],[20.51,-115.32],[21.4,-113.03],[18.42,-113.65],[17.81,-112.68],[22.26,-114.21]];
     const [x0,z0]=anchors[i];pose(i,V(x0,8.021,z0),0,i<2?'push':i===2?'brake':'stand')
    }else{
     let a=(i+.5)*TAU/6,r=k===19?1.26+.4*w:1.41;pose(i,V(20+r*Math.sin(a),.039,-68.55+2.55*w+1.25*r*Math.cos(a)),a,'hold')
    }
   }
  }
  let p=V(20,.686,-68.55);
  if(k===19){p.z+=w*2.55;p.y+=anim*.72-.001*w}
  if(k===20)p=combo.localToWorld(V(0,.65,0));
  if(k>=21){let q=k===21?smooth(f*1.19):1;p.set(20,8.682+.87*Math.sin(q*Math.PI)-.032*q,lerp(-113.37,-116,q))}
  place(core,p,0,k===20?pitch:0);
  let lock=k===21?smooth((f-.83)*6):k>21?1:0;
  place(clip,V(20,9.26,-115.95));clip.scale.x=1.48-.48*lock;place(stops,V(20,9.87,-115.99));stops.scale.x=1.59-.59*lock;
  if(k===23){
   for(let i=0;i<6;i++)actors[i].visible=false;
   let car=cars[1];place(car,V(26,.038,-65.41-w*1.61));car.userData.load.visible=false;car.userData.brake(smooth((f-.6)*3));car.userData.spin(w*1.61);
   pose(7,car.position.clone().add(V(0,.56,-.32)),0,'sitBrake');pose(6,V(24.86,.03,-67.45),-1.6,'hold')
  }
  
  let dist=core.position.distanceTo(V(20,8.65,-116));
  staged={k,f,now,routeD,handDistance,holder,opening,brake,brakeTest:k===6&&f>.93,lock,socket:dist<.025&&lock>.99,lamp:!!tower.lamp.material.emissive.getHex(),shaft:tower.shaft.rotation.y};
  return staged
 }
 return {set,road,tower,vehicles,actors,workshop,clip,city,baton,get state(){return staged},get figures(){return figures},set figures(v){figures=v}}
}
