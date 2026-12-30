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
 ['塔坡','四人拉，阿野用肩顶住横梁，周之之每过一格用膝盖压一次低刹。','逐格上坡','slope',10,1794],
 ['核心入槽','左轮倾斜。压住低刹，把核心推进槽口，等待卡榫合拢。','推入卡槽','socket',4,1798],
 ['主轴判定','观察白漆线和运行灯。卡榫咬合只代表核心就位。','观察主轴','final',2,1800],
 ['尾声','木偶师傅把低刹弯托装回另一辆车，矮小的居民也能自己刹车。','查看尾声','after',4,1800]
];
const shots05=[
 ['hero','机械主城',[40.13,3.59,47.36],[26.52,4.77,37.54],52,8,0.871],
 ['forge','蒸汽之城',[26,17.75,86],[18,12.88,-36],47,8,0.856],
 ['canal','横跨运河',[21.7,7.8,104],[16,3.67,16],48,8,.53],
 ['valve','侧喷阀口',[22.85,2.23,36.15],[30.07,2.84,38.87],54,8,.9],
 ['gate','工场闸口',[-82.6,5.3,-48.2],[-74.5,9.75,-14],55,0,0.3],
 ['team','六人集合',[-72.6,2.22,-24.75],[-75,1.13,-30.9],35,0,.33],
 ['stock','公共料架',[-74.94,1.5,-8.92],[-75.2,3.99,7.7],57,2,0.03],
 ['shop','三联造车间',[-74.6,1.51,18.92],[-75,3.37,39],55,3,1],
 ['tub','浴缸车',[-81.45,1.22,35.9],[-84,.476,33.2],44,3,1],
 ['chair','轮椅车',[-72.6,1.1,35.4],[-75,.548,33.2],47,3,1],
 ['doors','柜门车',[-63.65,1.55,36.15],[-66,.394,33.2],46,3,1],
 ['test','三道试车',[-72,5.1,70.7],[-75,2.95,44],46,6,.56],
 ['brake','低刹与配重',[-77.07,1.1,45.4],[-75,.77,44.4],47,5,.9],
 ['track','齿轮高架',[-58.37,2.06,79.9],[-43.48,4.15,82.81],49,8,0.178],
 ['steam','蒸汽管廊',[52.3,6.88,59.2],[27,5.6,30],55,8,.82],
 ['jump','悬空断桥',[43,5.03,9.8],[20,1,8.5],44,9,.55],
 ['repair','备用轮挡',[17.39,1.26,1.65],[19.8,1.2,.18],44,10,.55],
 ['handoff','第一交接区',[18.33,1.81,-15.05],[20,1.17,-11.43],36,12,.52],
 ['gear','巨齿门',[21.5,2.68,-17.45],[20,2.89,-28],53,13,.56],
 ['pass','第二交接区',[21.69,2.13,-32.45],[20,1.33,-36.5],42,14,.5],
 ['third','柜门车冲刺',[16.72,2.06,-55],[20,1.07,-51.6],47,15,.67],
 ['push','最后三米',[22.97,1.42,-57],[20,1.05,-59.5],45,16,.65],
 ['merge','三车合体区',[26,5.65,-56.84],[20,1,-66],43,17,1],
 ['load','动力核心',[23.4,3.65,-71.9],[20,1.1,-66.75],43,19,.54],
 ['detail','核心、弯托与共有图纸',[22.04,1.87,-64.77],[20.24,1.084,-66.32],44,19,1],
 ['tower','动力塔全景',[24,21,-27],[20,18,-120],44,19,1],
 ['slope','三道塔坡',[13.2,10.5,-82],[20,5.4,-88],44,20,.48],
 ['hall','主轴大厅',[20,9.2,-101.1],[20,17,-120],63,19,1],
 ['top','穹顶俯视',[21,35,-106],[20,14,-120],70,21,0],
 ['socket','核心入槽',[22.72,10.12,-112.42],[20.21,9.78,-115.6],55,21,.65],
 ['final','运行灯与白漆线',[20.85,9.32,-112.14],[20.82,9.15,-115.8],74,22,1],
 ['mark','主轴刻度',[20.7,11.21,-113.65],[20.6,11.17,-118],36,22,1],
 ['after','留下的低刹',[28.24,1.56,-67.07],[26.17,.61,-66.77],44,23,.84],
 ['quay','水闸回廊',[37,-14.8,68],[0,-10.7,34],48,8,.58],
 ['plan','全域俯瞰',[-15,312,-18],[-15,0,-24],52,17,1]
];
function stage05(scene){
 const T=THREE,PI=Math.PI,lerp=(a,b,t)=>a+(b-a)*t,smooth=u=>(u=clamp05(u),u*u*(3-2*u));
 let workshop=put05(scene,finishStatic(makeWorkshop()),-75,0,0);
 let tower=makeTower(),th=put05(scene,new T.Group(),20,0,-120);
 th.add(finishStatic(tower.building),finishStatic(tower.shaft),tower.lamp);
 const road=makeRoad(scene,[workshop,tower.building]),city=makeCity(scene,road),vehicles=makeVehicles(),{cars,combo,core}=vehicles,actors=makeActors();
 const {start,air,exchanges:X}=road,repairD=air+12;
 const baton=new T.Group();block(baton,'red',0,0,0,.295,.164,.049);block(baton,'gold',0,0,0,.254,.126,.055);
 for(let x of [-.091,.091])cyl05(baton,'iron',x,0,0,.017,.071,'z');
 tor05(baton,'brass',0,.113,0,.06,.011,16);finishStatic(baton);
 const clip=new T.Group();for(let x of [-1,1])block(clip,'iron',x*.565,0,0,.15,.22,.31);
 const stops=new T.Group();for(let x of [-1,1])block(stops,'brass',x*.67,0,0,.29,.21,.29);
 const guard=new T.Group();block(guard,'brass',0,0,0,.09,.26,.47);block(guard,'iron',.047,-.09,0,.15,.057,.48);
 const press=new T.Group(),pressBars=[],pressGrips=[];
 for(let s of [-1,1]){
   pressBars.push(cyl05(press,'brass',0,0,0,.024,1));
   pressGrips.push(cyl05(press,'wood',0,0,0,.033,.276,'x'))
 }
 scene.add(press);
 const hitch=new T.Group(),bars=[],rods=[];
 // Two articulated drawbars follow the change of grade at the toe and crest.
 for(let j=0;j<2;j++){
   bars.push(block(hitch,'wood',0,0,0,2.62,.076,.078));
   for(let side of [-1,1])rods.push(cyl05(hitch,'brass',0,0,0,.034,1))
 }
 const shoulderBar=new T.Group();
 for(let side of [-1,1])beam05(shoulderBar,'iron',V(side*.54,.819,1.753),V(side*.42,1.173,1.82),.031);
 cyl05(shoulderBar,'wood',0,1.173,1.82,.055,.91,'x');
 // Shoulder bolster is fastened around the transverse bar. Its long face
 // leaves room to slide vertically over the grade breaks without losing contact.
 block(shoulderBar,'iron',-.21,1.148,1.874,.214,.702,.027);
 block(shoulderBar,'paint',-.21,1.148,1.911,.209,.684,.055);
 for(let y of [.826,1.466]){
   block(shoulderBar,'brass',-.21,y,1.902,.228,.019,.065);
   beam05(shoulderBar,'iron',V(-.405,1.173,1.82),V(-.21,y,1.863),.019)
 }
 shoulderBar.userData.contact=()=>{
   const local=shoulderBar.worldToLocal(actors[0].userData.shoulder(-1));
   return shoulderBar.localToWorld(V(clamp05(local.x,-.313,-.107),clamp05(local.y,.806,1.49),1.9385))
 };
 // Linked rigid extension on the brake's moving arm. The padded face is
 // offset to the outside so the operator can keep a hand on the low lever.
 const kneePad=new T.Group();
 beam05(kneePad,'brass',V(.057,.212,-.096),V(.178,.053,-.218),.024);
 beam05(kneePad,'iron',V(.178,.053,-.218),V(.272,-.107,-.232),.021);
 block(kneePad,'brass',.272,-.112,-.232,.159,.024,.137);
 block(kneePad,'paint',.272,-.09,-.232,.151,.026,.132);
 cyl05(kneePad,'gold',.178,.053,-.218,.029,.058,'x');
 finishStatic(kneePad);scene.add(kneePad);
 kneePad.userData.contact=()=>kneePad.localToWorld(V(.272,-.077,-.232));
 const carry=new T.Group();
 for(let side of [-1,1]){
   cyl05(carry,'wood',side*1.08,.295,0,.033,2.36,'z');
   for(let j=-1;j<=1;j++)cyl05(carry,'iron',side*1.08,.295,j*.85,.037,.43,'z');
   for(let j of [-1,1])beam05(carry,'brass',V(side*.36,.295,j*.19),V(side*1.08,.295,j*.46),.029);
 }
 finishStatic(carry);finishStatic(shoulderBar);scene.add(carry,shoulderBar);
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
 function pose(i,p,a=0,mode='stand',phase=0,slope=0){let o=actors[i];place(o,p,a);o.visible=figures;o.userData.pose(mode,phase,slope)}
 function sit(i,car,mode,phase=0){
   let s=i%2,seat=V(...(i===7?seats[1][0]:seats[i>>1][s]));pose(i,seat.applyQuaternion(car.quaternion).add(car.position),car.rotation.y,mode,phase);actors[i].quaternion.copy(car.quaternion)
   if(i===4||i===5){const side=i===4?-1:1;grasp(i,side,car.userData.grip?.(side))}
   if((i===2||i===7)&&mode==='sitBrake')grasp(i,1,car.userData.brakePad?.(1))
 }
 const grasp=(id,side,p,a)=>actors[id].userData.grasp(side,p,a);
 const stagingZ=[-62.36,-63.14,-62.66,-63.42,-61.58,-64.13];
 const left=[0,1,4],carrySide=id=>left.includes(id)?-1:1,carryRow=id=>[1,0,1,0,-1,-1][id];
 function carrying(id,z){return V(20+carrySide(id)*1.414,.031,z+.85*carryRow(id))}
 function stepOut(id,car,to,a,reach,mode,phase){
   const o=actors[id];sit(id,car,'sit',phase);
   const start=o.position.clone(),via=start.clone();via.x=car.position.x+(id%2?1:-1)*1.14;via.y=.036;via.z+=.12;
   const first=smooth(reach/.51),second=smooth((reach-.51)/.49);
   o.position.lerp(via,first);
   if(mode==='walk'){
    o.position.z=lerp(o.position.z,to.z,smooth(second/.53));
    o.position.x=lerp(o.position.x,to.x,smooth((second-.49)/.51))
   }else o.position.lerp(to,second);
   o.position.y+=.19*Math.sin(Math.PI*first);
   o.rotation.y=lerp(car.rotation.y,a,reach);
   o.userData.transition(mode,first,phase)
 }
 function grade(z){return clamp05((-z-76)/24)*8}
 function rollRoad(car,d,off,jump=true){
   let p=road.at(d,off,.035),a=road.along(d);
   let front=road.point(d+.737,jump).y,back=road.point(d-.806,jump).y;
   let tilt=Math.atan2(front-back,1.543);p.y=back+(front-back)*.806/1.543+.029;
   place(car,p,a,tilt);car.userData.spin(32.8+d);return p
 }
 function set(k,u,t=0,win=false,parts=7){
  const f=clamp05(u),w=smooth(f),s=k+f,anim=Math.sin(f*Math.PI),opening=k<8?0:k===8?smooth((f-.84)*7):1;
  let now=k?lerp(acts05[k-1][5],acts05[k][5],f):0;
  road.update(t,opening);city(t);
  tower.shaft.rotation.y=k<22?.52:win?.52-Math.max(0,f-.2)*Math.PI*2:.52-.43*smooth(f);
  tower.lamp.material.emissive.setHex(win&&k===22&&f>=1?0x64ff86:0);tower.lamp.material.emissiveIntensity=2.5;
  for(let o of [baton,combo,...cars,...actors,...materials,guard,hitch,carry,shoulderBar,kneePad,press])o.visible=false;
  pose(6,k<17?V(-72.31,.026,-28.7):V(25.69,.045,-67.31),k<17?.89:1.31);
  let routeD=[],handDistance=null,holder=null;
  cars[1].userData.fit(k<5?0:k===5?smooth(f*2.4):1);
  cars[2].userData.fit?.(k<5?0:k===5?smooth((f-.36)*2.1):1);
  for(let chalk of cars[0].userData.chalk)chalk.rotation.x=-(k<6?0:k===6?smooth(f*3)*.85:.85);
  for(let chalk of combo.userData.chalk)chalk.rotation.x=k<20?0:-.85;
  
  for(let i=0;i<3;i++){
   let car=cars[i],x=rest[i],testZ=k===4?33.2+32.8*smooth(Math.min(f*1.54,1))-21.58*smooth((f-.65)/.35):k===5?44.42:k===6?44.42+21.58*w:33.2;
   car.userData.load.visible=k===6||k===5&&i===1;
   car.userData.brake?.(k===5?w:k===6?1-smooth(f/.13)+smooth((f-.65)*4):k===7?1-smooth(f/.14):k===13?smooth((f-.69)*4):k===14?1-smooth(f/.25):0);
   if(k<=3){
    let part=materials[i],has=(parts&(1<<i))!==0;
    let base=V(-75+(i-1)*1.5,.026,-31.5);
    // Different teams cross the arch a fraction apart. The first part
    // of the shop beat belongs to lifting, before the walk to the benches.
    const queue=[.21,-.34,.51][i]
    const travel=k===1?smooth((f-.025*i)/.945):k===2?smooth((f-.15)/.85):0;
    if(k===1)base.z+=(29+queue)*travel;
    if(k===2||k===3){let q=k===2?travel:1;base.z=lerp(-2.5+queue,30.93,q);base.x=lerp(base.x,x,smooth((q-.39)/.29))}
    for(let j=0;j<2;j++){
      let p=base.clone();p.x+=(j-.5)*.72;p.z+=j*.71;
      // Both partners turn in to lift the same part before leaving the racks.
      const grip=k===2&&has?smooth(f/.053):k===3&&has?1-smooth((f-.16)/.17):0;
      const open=smooth((f-.164)/.305)
      p.z+=.71*(1-j)*grip;
      if(k===3){p.x=lerp(p.x,x+(j-.5)*3.64,open);p.z=lerp(p.z,33.2-seats[i][j][2],open)}
      const id=2*i+j;
      // Split the pairs in the circular gate, without stepping off their
      // preparation marks. Blend to the aisle axes before the arch.
      const stagger=k===0?1:k===1?1-smooth(f/.29):0
      p.x+=(j?.069:-.069)*stagger;
      p.z+=[.043,-.063,-.052,.063,-.051,.042][id]*stagger;
      const opening=[.51,.65,.38,.27,.31,-.044][id];
      const looking=[-.58,-.36,.19,-.13,.53,.36][id];
      const rack=k===1?smooth((f-.81)/.19):k===2?1-grip:0;
      let angle=k===3?PI+(j?-1:1)*(PI-1.31)*open:PI+(k===0?opening:k===1?opening*(1-smooth(f/.13)):0)+looking*rack;
      const phase=(k===1?29+queue:33.43)*travel*PI/.602+id*1.63;
      if(k===2){
        // Turn into the lane fan with the object instead of side-skating.
        const a=clamp05((travel-.39)/.29);
        angle+=Math.atan2((x-(-75+(i-1)*1.5))*6*a*(1-a),33.43*.29)
      }
      pose(id,p,angle,k===1||k===2?'walk':'stand',phase);
      if(k===1||k===2)actors[id].userData.transition('stand',1-smooth(Math.min(k===1?f-.025*i:f-.138,1-f)/.082))
      // Reach the part at rest. Lift it with the knees before the trip to
      // the benches, then set it down on the work lane before stepping out.
      if((k===2||k===3)&&has){
        const low=k===2?smooth(f/.052)*(1-smooth((f-.058)/.084)):smooth(f/.12)*(1-smooth((f-.143)/.10))
        actors[id].userData.transition('collect',low)
      }
    }
    if(k===1||k===2||k===3&&f<=.48){
     const raised=k===2&&has?smooth((f-.058)/.084):k===3&&has?1-smooth(f/.12):0;
     const p=V(base.x,[.293,.132,.418][i],base.z+1.07).lerp(base.clone().add(V(0,1.118,1.07)),raised);
     place(part,p,0);
     const reach=k===2&&has?smooth((f-.026)/.026):k===3&&has?1-smooth((f-.12)/.025):0;
     for(let j=0;j<2;j++){
      const side=j?1:-1,id=2*i+j;
      const pt=p.clone().add(V(side*[.234,.258,.344][i],i===2?.015:0,0));
      grasp(id,side,pt,reach)
     }
    }
    car.userData.spin(0);
    if(k===3&&f>.48){
      place(car,V(x,.03,33.2),PI);road.seat(car,k);
      for(let j=0;j<2;j++){
       let id=2*i+j,o=actors[id],start=o.position.clone(),q=smooth((f-.64)*2.78);
       sit(id,car,'sit',t);o.position.lerp(start,1-q);o.position.y+=.22*Math.sin(q*PI);
       o.rotation.y=PI+(j?-1:1)*(PI-1.31)*(1-q);o.userData.transition('stand',1-q)
      }
    }
   } else if(k<=6){
    let skew=k===4&&i===2?.52*Math.sin(f*TAU):0;
    place(car,V(x+skew,k===6?.03+.005*w:.03,testZ),PI+skew*.2);car.userData.spin(testZ-33.2);road.seat(car,k);
    for(let j=0;j<2;j++){
      const id=2*i+j,braking=id===2&&(k===5&&f>.33||k===6&&(f<.15||f>.53));
      sit(id,car,braking?'sitBrake':j===0&&i!==2&&car.userData.load.visible?'sitLoad':'sit',t)
      if(id===2&&k===5){
       if(f<.18)actors[id].userData.transition('sit',1-smooth(f/.18));
       if(braking)actors[id].userData.transition('sitLoad',1-smooth((f-.33)/.16))
      }
      if(id===2&&k===6&&braking)actors[id].userData.transition('sitLoad',f<.15?smooth(f/.15):1-smooth((f-.53)/.12))
      if(id===2&&car.userData.load.visible){
        const handle=side=>car.userData.load.userData.handle?.(side)??car.localToWorld(V(side*.293,1.072,-.573));
        const support=k===5?smooth(f/.18):1-smooth((f-.89)/.11)
        const free=k===5?1-smooth((f-.256)/.074):smooth(f/.16)*(1-smooth((f-.49)/.055))
        grasp(id,-1,handle(-1),support)
        grasp(id,1,handle(1),support*free)
      }
    }
   } else if(k<=17||k===18&&f<.55){
    let d=0,off=0;
    if(k===7&&i===0){place(car,V(x,.035,66),PI);car.userData.spin(32.8)}
    else if(k===7){
      let v=smooth((f-(i===1?.22:0))/(i===1?.78:.93));
      d=v*(lines[i-1]-(i===2?.66:0));off=(i===2?-.9:meet[i])*smooth((v-.8)*5);
      if(d<24){
       let q=d/24,p=road.at(d,0,.035);p.x=lerp(x,p.x,smooth(q));p.z=lerp(66+q*13,p.z,smooth(q));
       place(car,p,PI+(road.along(d)<0?road.along(d)+PI:road.along(d)-PI)*q);car.userData.spin(32.8+d)
      }else rollRoad(car,d,off,false)
    }else{
      if(i===0){
        d=k===8?lerp(0,air-7,f):k===9?lerp(air-7,repairD,f):k===10?repairD:k===11?lerp(repairD,lines[0],w):lines[0];
        off=lerp(-9,0,smooth((d+1)/23))+.92*smooth((d-repairD)/13);
        if(d<23){let q=clamp05(d/23),p=road.at(Math.max(0,d),0,.035);p.x=lerp(x,p.x,smooth(q));p.z=lerp(66+q*13,p.z,smooth(q));place(car,p,PI+(road.along(Math.max(d,0))<0?road.along(Math.max(d,0))+PI:road.along(Math.max(d,0))-PI)*q);car.userData.spin(32.8+d)}
        else rollRoad(car,d,off)
      } else if(i===1){
        d=k<13?lines[0]:k===13?lerp(lines[0],lines[1],w):lines[1];off=k<13?-.87:k===13?lerp(-.87,.56,w):.56;rollRoad(car,d,off)
      } else{
        d=k<15?lines[1]-.66:k===15?lerp(lines[1]-.66,X[2]-3,w):k===16?lerp(X[2]-3,lines[2],smooth((f-.28)/.72)):lines[2];
        off=k<15?-.9:k===15?lerp(-.9,0,w):0;rollRoad(car,d,off)
      }
      if(k>=17){
       const q=k>17?1:smooth((f-[.16,.08,0][i])/[.84,.79,.68][i]);
       const distance=car.position.z+66,orig=car.position.x-20;
       const lane=q=>i===2?2.91*smooth(q):i===1?lerp(orig,0,smooth(q*2)):
         lerp(lerp(orig,-1.42,smooth(q*2)), -2.91,smooth((q-.74)/.26));
       const yaw=q===0||q===1?0:-Math.atan2(lane(q+.001)-lane(q-.001),distance*.002);
       place(car,V(20+lane(q),lerp(.029,.035,q),-66+distance*(1-q)),yaw);
       d+=distance*q;car.userData.spin(32.8+d)
      }
    }
    routeD.push(d);let flying=k===9&&d>=air&&d<=air+7;
    if(i===0){
     if(k===9||k===10){let skew=k===9?smooth((d-air-7)/3):1-w;car.rotation.z=skew*.105;car.position.x-=skew*.72}
    }
    road.seat(car,k,d);
    if(i===0){
     if(k>=10){place(guard,car.localToWorld(V(-.57,.28,-.62)),car.rotation.y);guard.rotation.x=k===10?1.2*(1-w):0}
    }
    for(let j=0;j<2;j++){
     let id=i*2+j,mode='sit';
     if(k===12&&id===0||k===14&&id===3)mode='sitGive';
     if(k===12&&id===2||k===14&&id===4)mode='sitReceive';
     if(id===2&&(k===13&&f>.56||k===7&&f<.15||k===14&&f<.27))mode='sitBrake';
     if(k===10&&id===1){
       // Step down on the failed wheel's side. Seat and stance share one root.
       const reach=smooth(f/.36)*(1-smooth((f-.71)/.29));
       sit(id,car,'sit',t);
       const o=actors[id],q=smooth(reach/.56),v=smooth((reach-.48)/.52);
       const at=car.localToWorld(V(-.981,0,-.41));
       at.y=road.point(d+.41).y+.035;
       const side=car.localToWorld(V(-1.174,0,.38));side.y=road.point(d-.38).y+.035;
       o.position.lerp(side,q).lerp(at,v);o.position.y+=.29*Math.sin(PI*q);
       o.quaternion.slerp(new T.Quaternion().setFromAxisAngle(V(0,1,0),-1.07*v),q);
       o.userData.transition('stand',q);o.userData.transition('repair',v);
       for(let h of [-1,1])grasp(id,h,guard.localToWorld(V(-.055,.063,h*.145)),v)
     }else if(k===18){
       let target=V(20+carrySide(id)*(1.42+(1-carryRow(id))*.68),.031,stagingZ[id]);
       if(i===2){const p=car.localToWorld(V(j?.39:-.39,0,1.69));pose(id,p,0,'push',0);actors[id].position.z=lerp(p.z,target.z,smooth(f/.22));actors[id].position.x=lerp(p.x,target.x,smooth((f-.25)/.29));actors[id].userData.transition('walk',smooth(f/.54),f*18);
        for(const s of [-1,1])grasp(id,s,car.localToWorld(V((j?.39:-.39)+s*.177,.902,1.14)),1-smooth(f/.12))}
       else stepOut(id,car,target,0,smooth(f/.54),'walk',f*18)
     }else if(k>=16&&i===2){
       const side=j?1:-1,reach=k===16?smooth(f/.28):1;
       const p=car.localToWorld(V(side*.39,0,1.69));
       stepOut(id,car,p,car.rotation.y,reach,'push',(-car.position.z-58)*4.7);
       for(let s of [-1,1])grasp(id,s,car.localToWorld(V(side*.39+s*.177,.902,1.14)),smooth((reach-.66)/.34))
     }else{
      sit(id,car,mode,t);
      if(id===2&&mode==='sitBrake')actors[id].userData.transition('sit',k===13?1-smooth((f-.56)/.11):smooth(f/(k===7?.15:.27)))
     }
    }
   }
  }
  if(k>=8&&k<18){
   let passing=k===12||k===14,from=k<=12?0:k<=14?3:4,to=k===12?2:4;
   if(passing){
     const reach=smooth(f/.38);
     // Ease into the hand-off from the actual driving pose.
     for(let i of [from,to])actors[i].userData.transition('sit',1-reach,t);
   }
   if(k===13||k===15){
     const end=k===13?[0,2]:[3,4];
     for(let j=0;j<2;j++)actors[end[j]].userData.transition(j?'sitReceive':'sitGive',1-smooth(f/.17),t)
   }
   if(k===14||k===15)grasp(4,-1,cars[2].userData.grip?.(-1));
   let p=actors[from].userData.hand(from===4?1:-1);holder=from;
   if(k===13){
     const q=smooth((f-.25)/.16),reach=smooth((f-.12)/.11)*(1-smooth((f-.45)/.15));
     const center=cars[1].localToWorld(V(.367,1.176,.095));
     grasp(2,1,center.clone().add(V(0,0,-.069)),reach);grasp(3,1,center.clone().add(V(0,0,.069)),reach);
     p=actors[2].userData.hand(1).lerp(actors[3].userData.hand(1),q);if(q<.5)holder=2;
     if(f>.60){const swap=smooth((f-.74)/.13),w=smooth((f-.6)/.12)*(1-smooth((f-.88)/.12));
      for(let s of [-1,1])grasp(3,s,cars[1].localToWorld(V(s*.066,1.172,.146)),w);
      p=actors[3].userData.hand(1).lerp(actors[3].userData.hand(-1),swap)
     }
   }
   if(passing){let b=actors[to].userData.hand(1);handDistance=p.distanceTo(b);p.lerp(b,smooth((f-.4)/.20));if(f>.5)holder=to}
   place(baton,p,0)
  }
  let z=-66,y=.035;
  const stride=f*10,cycle=stride%1;
  if(k===20){
   const step=(Math.floor(stride)+smooth(cycle/.86))/10;
   z=lerp(-66,-113.37,step)
  }else if(k>=21)z=-113.37;
  const hf=grade(z-1.206),hb=grade(z+1.081);
  if(k>=20)y=hb+(hf-hb)*1.081/2.287+.035;
  let pitch=k===20?Math.atan2(hf-hb,2.287):0;
  const brake=k===20?(f===1?1:Math.max(smooth((cycle-.67)/.19),stride>=1?1-smooth(cycle/.12):0)):k>=21?1:0;
  const p=V(20,.685,-68.55),mount=k===19?smooth((f-.23)/.36):0;
  const insert=k===21?smooth((f-.36)/.55):k>=22?1:0;
  pedestal.position.y=.084-.69*(k<19?0:k===19?smooth((f-.29)/.25):1);
  if(k===19){
   p.z+=mount*2.55;
   p.y+=.545*(smooth((f-.10)/.13)-smooth((f-.59)/.13));
   if(f<.79)place(carry,p)
  }
  if(k>=19||k===18&&f>=.55){
   place(combo,V(20,y,z),0,pitch);combo.userData.spin(-z-66+Math.hypot(24,8)*grade(z)/8-grade(z)*3);combo.userData.brake(brake);
   combo.userData.wheels[0][0].rotation.z=k>=21?.39*smooth(f*3+3*(k-21)):0;
   road.seat(combo,k);y=combo.position.y;pitch=combo.rotation.x;
   if(k===19){p.y+=(y-.035)*smooth((f-.59)/.13);if(f<.79)place(carry,p)}
   if(k===20)p.copy(combo.localToWorld(V(0,.65,0)));
   if(k>=21){p.copy(combo.localToWorld(V(0,.65,0))).lerp(V(20,8.65,-116),insert);p.y+=.568*Math.sin(insert*PI)}
  }
  place(core,p,0,k>=20?pitch*(1-insert):0);
  if(k>=19||k===18&&f>=.55){
   // Pivot each yoke independently on the long grade changes. Release and
   // move outboard before the front pair reach the receiving machinery.
   const release=smooth((-z-108.2)/2.2);
   // A pair of nested handles bridges the span from the core to its pushers.
   if(k===21&&f>=.25&&insert<.925){
     press.visible=true;
     for(let i=0;i<2;i++){
       const sign=i===0?1:-1,root=pressBars[i],grip=pressGrips[i];
       const foot=p.clone().add(V(sign*.286,.399,.297));
       grip.position.copy(p).add(V(sign*lerp(1,.272,insert),.399,lerp(-.19,.328,insert)));
       const d=grip.position.clone().sub(foot);
       root.position.lerpVectors(foot,grip.position,.5);root.scale.y=d.length();
       root.quaternion.setFromUnitVectors(V(0,1,0),d.normalize())
     }
   }
   const rowZ=[z-2.45,z-4.11];
   const roadY=z=>grade(z)+.031;
   if(k===20&&release<1){
     hitch.visible=true;
     for(let j=0;j<2;j++){
      const front=bars[j],zz=rowZ[j];front.position.set(20,roadY(zz)+.991,zz);
      for(let r=0;r<2;r++){
        const side=r?1:-1,rod=rods[j*2+r],a=j?bars[0].position.clone().add(V(side*.49,0,0)):combo.localToWorld(V(side*.56,.70,-1.04));
        const b=front.position.clone().add(V(side*.49,0,0)),d=b.clone().sub(a);
        rod.position.lerpVectors(a,b,.5);rod.scale.y=d.length();rod.quaternion.setFromUnitVectors(V(0,1,0),d.normalize())
      }
     }
   }
   if(k>=20){
    place(shoulderBar,combo.position,0,pitch);
    const link=combo.userData.brakes.find(b=>b.side===1).arm;
    kneePad.visible=true;link.getWorldPosition(kneePad.position);link.getWorldQuaternion(kneePad.quaternion)
   }
   for(let i=0;i<6;i++){
    const side=carrySide(i),row=carryRow(i),j=row===-1?1:0;
    if(k===18){
     const q=smooth((f-.55)/.45),x=1.42+(1-row)*.68;
     const to=carrying(i,-68.55);
     const a=V(20+side*x,.031,stagingZ[i]);
     a.z=lerp(a.z,to.z,q);a.x=lerp(a.x,to.x,smooth((q-.86)/.14));
     pose(i,a,side*PI*.5*q,'walk',q*19);actors[i].userData.transition('carry',smooth((q-.78)/.22));
     continue
    }
    const back=combo.localToWorld(V(0,1.173,1.82));
    const pad=combo.userData.brakePad?.(1)||combo.localToWorld(V(1.071,.73,.154));
    let xx=i===0?20:i===2?21.319:20+side*(.867+release*(j?1.25:.70));
    let zz=i===0?back.z+(k>=21?.437:.439):i===2?pad.z+.223:rowZ[j]-.219;
    let position=V(xx,roadY(zz),zz);
    if(k===19){
     const q=smooth((f-.754)/.246),start=carrying(i,p.z);
     if(i===0){start.z=lerp(start.z,zz,smooth(q/.56));start.x=lerp(start.x,xx,smooth((q-.48)/.52))}
     else {start.z=lerp(start.z,zz,q);start.x=lerp(start.x,xx,smooth((q-.4)/.6))}
     pose(i,start,side*PI*.5*(1-q),'carry',mount*11+q*12);
     actors[i].userData.transition(i===0?'push':i===2?'brace':'pull',q);
     const touch=smooth(f/.09)*(1-smooth((f-.73)/.055));
     for(let s of [-1,1])grasp(i,s,carry.localToWorld(V(side*1.08,.295,row*.85-side*s*.17)),touch);
     if(q<1)continue
    }
    if(k<=20||i===2){
     const angle=-(grade(zz+.25)-grade(zz-.25))*2;
     pose(i,position,0,i===0?'push':i===2?'brace':release===1?'walk':'pull',(-z-66+grade(z)*.162)*4.71,angle);
     if(i===0&&k===20){
      const settle=clamp05(shoulderBar.worldToLocal(actors[0].userData.shoulder(-1)).y-1.285,0,.22);
      if(settle>0)actors[i].userData.pose('push',(-z-66+grade(z)*.162)*4.71,angle,settle);
      // Adjust the stance along the ground, not the length of the arm.
      for(let n=0;n<4;n++){
       const local=shoulderBar.worldToLocal(actors[0].userData.shoulder(-1));
       const root=actors[0].position;root.z+=2.0145-local.z;root.y=roadY(root.z)
      }
     }
     if(i===2){
       if(k>=20)actors[i].userData.kneel(kneePad.localToWorld(V(.272,-.006,-.232)),roadY,smooth(brake/.63));
       grasp(i,-1,pad);
     }else for(let s of [-1,1]){
      if(i===0)grasp(i,s,combo.localToWorld(V(s*.315,.819,1.753)));
      else if(release<1)grasp(i,s,V(xx+s*.171,roadY(rowZ[j])+.991,rowZ[j]),1-release)
     }
    }else if(i<2){
     const q=k===21?smooth(f/.36):1,sign=i===0?1:-1;
     const aim=V(20+sign*lerp(1.26,.768,insert),8.031,p.z+lerp(-.345,.663,insert));
     if(i===0){
       position.x=lerp(position.x,21.98,smooth(q/.35));position.z=lerp(position.z,aim.z,smooth((q-.33)/.57));position.x=lerp(position.x,aim.x,smooth((q-.90)/.10))
     }else position.lerp(aim,q);
     const yaw=sign*lerp(1.94,.94,insert)*q;
     pose(i,position,yaw,'walk',(-z-66+grade(z)*.162)*4.71+q*12+insert*11);
     if(i===0){
      actors[i].userData.transition('push',1-smooth(q/.2));
      for(let s of [-1,1])grasp(i,s,combo.localToWorld(V(s*.315,.819,1.753)),1-smooth(q/.12))
     }
     actors[i].userData.transition('brace',q);
     for(let s of [-1,1]){
      const onDrum=smooth((insert-.75)/.175);
      const r=sign*lerp(lerp(1,.272,insert),.272,onDrum)+s*.088;
      const offset=lerp(lerp(-.19,.328,insert),Math.sqrt(Math.max(0,.426**2-r**2)),onDrum);
      const target=p.clone().add(V(r,.399,offset));
      grasp(i,s,target,q)
     }
    }else{
      const q=k===21?smooth(f/.37):1;
      const x=[0,0,0,2.91,-2.13,3.61][i],tz=[0,0,0,-113.68,-114.75,-114.61][i];
      position.lerp(V(20+x,8.031,tz),q);
      pose(i,position,side*1.13*q,'walk',(-z-66+grade(z)*.162)*4.71+q*13);actors[i].userData.transition('stand',q);
      if(i===5)grasp(i,-1,position.clone().add(V(-.49,1.766,.038)),k===21?smooth((f-.87)/.11):k===22?1-w:0)
    }
   }
  }
  let lock=k===21?smooth((f-.83)*6):k>21?1:0;
  place(clip,V(20,9.26,-115.95));clip.scale.x=1.48-.48*lock;place(stops,V(20,9.87,-115.99));stops.scale.x=1.59-.59*lock;
  if(k===23){
   for(let i=0;i<6;i++)actors[i].visible=false;
   let car=cars[1];place(car,V(26,.038,-65.41-w*1.61));car.userData.load.visible=false;car.userData.brake(smooth((f-.6)*3));car.userData.spin(w*1.61);
   road.seat(car,k);
   sit(7,car,'sitBrake');
   actors[7].position.add(V(.131,0,-.092));grasp(7,1,car.userData.brakePad(1));
   pose(6,V(26.96,.03,-67.85),.64,'hold')
  }
  
  // Apply eye lines only after the body and any world-space contact solve.
  if(k===0){
   for(let i=0;i<6;i++){
     const gaze=[.29,.42,.16,.32,-.19,.21][i],check=Math.sin(f*PI+i*.78);
     actors[i].userData.look(gaze+.079*check,-.121+.062*check,1-smooth((f-.79)/.21))
   }
   actors[6].userData.look(-.12,.025)
   // The instructor gestures to his wooden knee; he never touches the cart.
   const cue=smooth((f-.035)/.29)*(1-smooth((f-.47)/.33))
   const near=actors[6].userData.knee(1).add(V(.01,.076,0))
   grasp(6,1,near,cue)
  }
  if(k===1||k===2){
   const attention=k===1?smooth((f-.76)/.24):1-smooth((f-.11)/.19)
   for(let i=0;i<6;i++)actors[i].userData.look(i%2?.22:-.24,-.52,attention)
  }
  if(k===5){
   actors[2].userData.look(-.46,-.58,anim)
   actors[3].userData.look(-.48,-.64,anim)
  }
  if(k===10){
   actors[0].userData.look(.46,-.55,anim)
   actors[1].userData.look(.06,-.65,anim)
  }
  if(k===19)for(let i=0;i<6;i++)actors[i].userData.look(0,-.24,anim)
  if(k===22){
   actors[1].userData.look(-.53,.29,w)
   actors[3].userData.look(-.27,.23,w)
  }
  let dist=core.position.distanceTo(V(20,8.65,-116));
  staged={k,f,now,routeD,handDistance,holder,opening,brake,brakeTest:k===6&&f>.93,lock,socket:dist<.025&&lock>.99,lamp:!!tower.lamp.material.emissive.getHex(),shaft:tower.shaft.rotation.y};
  return staged
 }
 return {set,road,tower,vehicles,actors,workshop,materials,stops,press,pressGrips,clip,city,baton,carry,guard,bars,shoulderBar,kneePad,hitch,get state(){return staged},get figures(){return figures},set figures(v){figures=v}}
}
