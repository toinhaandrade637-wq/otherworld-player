// A trial owns its history. Camera cuts and the rehearsal timeline never award
// a checkpoint. Slow renderers resample the same scene before calling inspect.
function Trial05(){
 let k=0,elapsed=0,mask=0,completed=-1,running=false,result='',owner=0,pass=0,empty=0,loaded=0,load=false,peak=[0,0,0],proof=[],socket=false,started=false,repair=false,reason='';
 let seen,previous;
 const near=(a,b,e)=>Math.abs(a-b)<=e;
 function status(){return {k,elapsed,mask,completed,running,result,owner,pass,empty,loaded,load,peak:[...peak],proof:proof.map(p=>p.slice()),socket,started,repair,reason}}
 function take(i){if(k!==2||running||result||![0,1,2].includes(i)||mask&(1<<i))return false;mask|=1<<i;return true}
 function start(){
  if(result||running||k>22||k===2&&mask!==7||k===6&&empty!==7||k===8&&(empty!==7||loaded!==7)||k===11&&!repair||k===13&&owner!==2||k===15&&owner!==4||k===18&&pass!==2||k===20&&!load||k===22&&!socket)return false;
  seen={depart:0,mid:0,cross:0,free:0,stop:0};previous=0;reason='';
  if(k===4||k===6)peak.fill(0);
  running=true;return true
 }
 function tick(dt){
  if(!Number.isFinite(dt)||dt<0||result||!started)return;
  elapsed=Math.min(1800,elapsed+dt);
  if(elapsed>=1800){result='超时 · 运行灯未亮';running=false}
 }
 function inspect(stage){
  const s=stage.state,f=s.f;
  if(result||!running||s.k!==k||!(f>=0&&f<=1))return false;
  const {cars,combo,core}=stage.vehicles,[tub,chair,doors]=cars;
  const {air,exchanges:X,point}=stage.road;
  const {baton,guard,carry,actors}=stage;
  const hand=(i,side)=>actors[i].userData.hand(side);
  const held=(i,side,p,e=.1)=>hand(i,side).distanceTo(p)<e;
  const wheelsSeated=car=>car.userData.wheels.every(([w])=>w.visible&&w.parent===car&&w.position.distanceTo(w.userData.seat)<.003);
  const braked=car=>car.userData.brakes.every(b=>{
    const [w,r]=car.userData.wheels.find(([w])=>w.position.z>0&&Math.sign(w.position.x)===b.side)||[];
    return w&&b.shoe.visible&&b.journal.visible&&b.arm.visible&&b.arm.rotation.x<-.58&&
      b.shoe.localToWorld(V(0,0,.02)).distanceTo(car.localToWorld(w.position.clone().add(V(0,0,-r))))<.002
  });
  const aligned=()=>{
    const [a,b]=doors.userData.links;
    return near(a.arm.rotation.x,b.arm.rotation.x,.001)&&near(a.crank.rotation.x,b.crank.rotation.x,.001)&&
      [a,b].every(l=>l.bar.visible&&l.arm.visible&&l.crank.visible&&
        l.bar.localToWorld(V()).distanceTo(l.arm.localToWorld(V(l.s*.044,.142,0)))<.003&&
        l.bar.localToWorld(V(0,0,l.length)).distanceTo(l.crank.localToWorld(V(l.s*.044,.038,0)))<.003)
  };
  const mounted=()=>combo.visible&&core.visible&&core.position.distanceTo(combo.localToWorld(V(0,.65,0)))<.035;
  const onTrack=(i,d=s.routeD[i])=>{
    if(!Number.isFinite(d)||!cars[i].visible)return false;
    const p=point(d),c=cars[i].position;
    return near(p.z,c.z,.09)&&near(p.x,c.x,1.65)&&near(p.y,c.y,.35)
  };
  const parked=(i,line)=>onTrack(i)&&Math.abs(s.routeD[i]-X[line])<=2;
  const forming=()=>cars.every((c,i)=>c.visible&&near(c.position.x,20+(i-1)*2.91,.27)&&near(c.position.y,.035,.07)&&near(c.position.z,-66,.24));
  const coreHome=()=>core.visible&&core.position.distanceTo(V(20,.685,-68.55))<.04;
  const locked=()=>s.socket&&s.lock>=.999&&core.visible&&core.position.distanceTo(V(20,8.65,-116))<.025&&
    [stage.clip,stage.stops].every((group,j)=>group.visible&&[-1,1].every(side=>{
      const x=side*(j?.67:.565);
      return group.localToWorld(V(x,0,0)).distanceTo(V(20+x,j?9.87:9.26,j?-115.99:-115.95))<.008
    }));
  const bridge=open=>stage.road.gates.every((g,i)=>g.visible&&near(g.rotation.x,-Math.atan(.95/7)+(i?-1:1)*open*1.36,.004))&&
    stage.road.trunnions.every(([pin,side])=>near(pin.rotation.z,-side*open*1.36,.004));
  function require(ok,message){if(!ok&&!reason)reason=message+'，请重试本步。'}
  if(k>=4)require(f>=previous&&f-previous<=.251,'动作记录不连续');
  previous=Math.max(previous,f);
  if(k<=18)require(coreHome(),'核心必须留在装载台');
  if(k===0)require(actors.slice(0,6).every((a,i)=>near(a.position.z,-31.5+i%2*.71,.08)&&near(a.position.x,-75+(Math.floor(i/2)-1)*1.5+(i%2-.5)*.72,.08)),'准备时请留在原位');
  if(k===1)require(actors.slice(0,6).every(a=>a.position.distanceTo(actors[6].position)>.58),'请从师傅身旁通行')
  if(k===1&&f===1)require(actors.slice(0,6).every(a=>near(a.position.z,-2,1)&&near(a.position.x,-75,3)),'六人须抵达公共仓');
  if(k===2&&f>=.15){
    require(stage.materials.every((o,i)=>o.visible&&[-1,1].every(side=>{
      const grip=o.position.clone().add(V(side*[.234,.258,.344][i],i===2?.015:0,0));
      return held(2*i+(side===1?1:0),side,grip,.05)
    })),'请由两名组员共同搬运零件');
    if(f===1)require(stage.materials.every((o,i)=>near(o.position.x,-84+9*i,1)&&near(o.position.z,32,1.35)),'请把各组零件带到相应工位')
  }
  if(k===3&&f===1)require(cars.every((c,i)=>c.visible&&near(c.position.x,-84+9*i,.2)&&near(c.position.z,33.2,.2)&&wheelsSeated(c)),'三车须在工位装好轮轴');
  // Hiding a person for a clean plate does not remove a driver, but the
  // live seat and pelvis transforms still have to coincide. Disable only
  // the dismounts, wheel repair and the separate assembly choreography.
  if(k>=4&&k<=15&&k!==10){
    const seats=[[[0,.67,-.27],[0,.67,.38]],[[0,.56,-.32],[0,.83,.42]],[[-.34,.81,-.24],[.34,.81,.34]]]
    require(cars.every((c,i)=>c.visible&&seats[i].every((pt,j)=>actors[2*i+j].position.distanceTo(c.localToWorld(V(...pt)))<.045)),'驾驶员或同伴未坐在本组车内')
  }
  if(k===5&&f>.2||k===6&&f<.88){
    const l=chair.userData.load,p=l.userData.handle?.(-1)??chair.localToWorld(V(-.293,1.072,-.573))
    require(l.visible&&l.parent===chair&&l.position.distanceTo(l.userData.anchor)<.018&&held(2,-1,p,.035),'周之之须扶住配重箱侧把')
  }
  if(k>=4&&k<=17)require(cars.every(wheelsSeated),'车轮已脱离轴座');
  if(k>=19&&k<=21)require(wheelsSeated(combo),'合体车车轮已脱离轴座');
  if(k===4||k===6||k===15)require(held(4,-1,doors.userData.grip(-1),.055)&&held(5,1,doors.userData.grip(1),.055),'两侧驾驶员须握住划杆');
  if(k===4||k===6){
   // Both sleeper positions (54.2, 57.8) lie between the entry and exit
   // posts. Check the axle's unwrapped rotation against its lane travel.
   cars.forEach((c,i)=>{
    const b=1<<i,z=c.position.z,l=c.userData.load;
    const rolling=c.userData.wheels.every(([w,r])=>near(-(w.rotation.x+(w.userData.hub?.rotation.x||0))*r,z-33.2,.04));
    const ballast=l.visible===(k===6)&&l.parent===c&&(!l.visible||l.position.distanceTo(l.userData.anchor)<.02);
    require(c.visible&&near(c.position.x,-84+i*9,1.65)&&near(c.position.y,.03,.09)&&rolling&&ballast,'请检查试车道、车轮与配重');
    if(z<46&&f<.15)seen.depart|=b;
    if((seen.depart&b)&&z>47.36&&z<63.42&&f<.63)seen.mid|=b;
    if((seen.mid&b)&&z>=63.42)seen.cross|=b;
    peak[i]=Math.max(peak[i],z)
   });
   if(k===6){
    require(aligned(),'柜门车连杆未对孔');
    if(f<.6&&!braked(chair))seen.released=true;
    if(f>.9&&f<1&&braked(chair)&&held(2,1,chair.userData.brakePad()))seen.stop=chair.position.z
   }
   if(f===1){
    require(seen.cross===7&&cars.every(c=>near(c.position.z,k===4?44.42:66,.1)),'三车须通过试车检查点并停稳');
    if(k===6)require(seen.released&&seen.stop>65&&s.brakeTest&&braked(chair)&&held(2,1,chair.userData.brakePad()),'轮椅车须带载压低刹')
   }
  }
  if(k===5){
   const b=chair.userData.brakes[0];
   if(b.journal.position.y>.7&&chair.userData.load.visible)seen.high=true;
   if(f===1)require(seen.high&&near(b.journal.position.y,.419,.01)&&braked(chair)&&held(2,1,b.pad())&&aligned(),'低刹或两侧连杆尚未就位')
  }
  if(k===7){
   require(s.opening===0&&bridge(0),'候场车过桥前须完全合桥');
   if(f===1)require(parked(1,0)&&parked(2,1),'请在合桥时抵达交接区')
  }
  // Prove that the baton stayed with the designated team, including the
  // in-car pass and the final dismount. Hiding a figure only affects filming.
  if(k>=8&&k<=16){
   const eligible=k<12?[0]:k===12?[0,2]:k===13?[2,3]:k===14?[3,4]:[4];
   require(baton.visible&&eligible.includes(s.holder)&&[-1,1].some(h=>held(s.holder,h,baton.position,.15)),'接力牌须由当棒队员握持')
  }
  if(k>=8&&k<=14){
   if(k<=12)require(parked(1,0),'第二棒提前离开交接区');
   require(parked(2,1),'第三棒提前离开交接区')
  }
  // Validate the middle of the run, not only the arrival photograph.
  // Before d=24 the three lanes fan in. After it d measures the curved
  // centreline, so compare horizontal distance instead of a world Z range.
  if(k>=7&&k<=16){
    const active=k===7?[1,2]:[k<=12?0:k<=14?1:2]
    for(let i of active){
      const d=s.routeD[i],car=cars[i],key='progress'+i;
      require(Number.isFinite(d)&&car.visible&&d>=(seen[key]??0)-.001,'本棒车辆须沿赛道前进')
      if(!Number.isFinite(d))continue;
      seen[key]=d;
      if(d>=24){
        const p=point(d,k!==7),c=car.position
        require(Math.hypot(c.x-p.x,c.z-p.z)<1.56&&Math.abs(p.y-c.y)<.39,'车辆已偏离本棒赛道')
      }
    }
  }
  if(k===8){
   if(s.routeD[0]>40&&s.routeD[0]<air-25&&tub.position.distanceTo(point(s.routeD[0]))<.5)seen.race=true;
   if(f===1)require(seen.race&&onTrack(0)&&near(s.routeD[0],air-7,.1),'浴缸车须沿第一棒驶向桥口')
  }
  if(k===9){
   const d=s.routeD[0];
   require(s.opening>=.99&&bridge(1)&&onTrack(0),'断桥未开或车辆偏离轨道');
   if(d<air-1)seen.approach=true;
   if(seen.approach&&d>air+1&&d<air+6&&tub.position.y>point(d,false).y+.72)seen.flight=true;
   if(f===1)require(seen.flight&&d>air+7&&tub.position.z<5,'请从桥口起跳并落上对岸')
  }
  if(k===10){
   if(Math.abs(tub.rotation.z)>.07&&guard.visible&&guard.rotation.x>.7)seen.tilt=true;
   if(seen.tilt&&guard.visible&&[-1,1].every(h=>held(1,h,guard.localToWorld(V(-.055,.063,h*.145)))))seen.fastened=true;
   if(f===1)require(seen.fastened&&onTrack(0)&&Math.abs(tub.rotation.z)<.01&&guard.visible&&Math.abs(guard.rotation.x)<.02&&guard.position.distanceTo(tub.localToWorld(V(-.57,.28,-.62)))<.04,'轮挡未固定')
  }
  if(k===11||k===13){
   const i=k===11?0:1;
   if(onTrack(i)&&s.routeD[i]<X[i]-.5)seen.before=true;
   if(k===13&&held(2,1,hand(3,1),.23)&&held(2,1,baton.position,.18)&&held(3,1,baton.position,.18))seen.swap=true;
   if(f===1){
    require(seen.before&&parked(i,i)&&s.routeD[i]>X[i],'来车须越线并停在交接区内');
    if(i)require(seen.swap&&braked(chair)&&held(2,1,chair.userData.brakePad()),'请在车内传牌后压低刹')
   }
  }
  if(k===12||k===14){
   const i=k===12?0:1,from=i?3:0,to=i?4:2;
   const transfer=hand(from,-1).distanceTo(hand(to,1))<.295;
   const line=point(X[i]),inside=p=>near(p.z,line.z,2)&&near(p.x,line.x,3.75)&&p.y>line.y&&p.y<line.y+2.2;
   require(parked(i,i)&&s.routeD[i]>X[i]&&parked(i+1,i)&&[baton.position,hand(from,-1),hand(to,1)].every(inside),'交接必须在标线区完成');
   require(Math.abs(cars[i].position.x-cars[i+1].position.x)>1.36,'两车须各占一侧，留出交接空间');
   if(!seen.waitingCar)seen.waitingCar=cars[i+1].position.clone();
   require(cars[i+1].position.distanceTo(seen.waitingCar)<.04,'接棒前请停稳待发车辆');
   if(s.holder===from&&held(from,-1,baton.position)&&f<.3)seen.offered=true;
   if(seen.offered&&transfer&&held(from,-1,baton.position,.16)&&held(to,1,baton.position,.16))seen.touch=true;
   if(f===1)require(seen.touch&&transfer&&s.handDistance!=null&&s.handDistance<.295&&s.holder===to&&held(to,1,baton.position),'接棒人尚未握住接力牌')
  }
  if(k===15&&f===1)require(onTrack(2)&&near(s.routeD[2],X[2]-3,.1)&&s.holder===4,'第三棒须到达人工推车段');
  if(k===16){
   if(onTrack(2)&&s.routeD[2]<=X[2]-2.9)seen.before=true;
   if(f>=.35)require([4,5].every(i=>[-1,1].every(side=>held(i,side,doors.localToWorld(V((i===4?-.39:.39)+side*.177,.902,1.14))))),'两人须握住车尾横梁');
   if(f===1)require(seen.before&&onTrack(2)&&s.routeD[2]>X[2]&&pass===2,'柜门车尚未推过终点')
  }
  if(k===17&&f===1)require(forming(),'三车须分别停入合体区');
  if(k===18){
   if(forming()&&!combo.visible)seen.parts=true;
   if(f===1)require(actors[6].position.x>25,'师傅不得代替队员装车')
   if(f===1)require(seen.parts&&combo.visible&&cars.every(c=>!c.visible)&&mask===7,'合体车尚未完成装配')
  }
  if(k===19){
   if(coreHome()&&f<.1)seen.waiting=true;
   if(core.position.y>1.05){
    const grips=actors.slice(0,6).every((_,i)=>{
     const side=[0,1,4].includes(i)?-1:1,row=[1,0,1,0,-1,-1][i];
     return [-1,1].every(h=>held(i,h,carry.localToWorld(V(side*1.08,.295,row*.85-side*h*.17)),.14))
    });
    require(carry.visible&&carry.position.distanceTo(core.position)<.04&&grips&&actors[6].position.x>25,'六人须握住抬杆，师傅留在黄线外');
    if(seen.waiting&&core.position.z<-68)seen.lifted=true;
    if(seen.lifted&&core.position.z>-67)seen.carried=true
   }
   if(f===1)require(seen.carried&&mounted()&&near(combo.position.z,-66,.1),'须抬起核心并放入车托')
  }
  if(k===20){
   require(mounted(),'核心脱离车托');
   const z=combo.position.z,grade=Math.max(0,Math.min(8,(-z-76)/3))
   require(Math.abs(combo.position.x-20)<.28&&Math.abs(combo.position.y-grade)<.26&&z<=(seen.gradeZ??-66)+.012,'合体车须沿中央坡道逐格上行')
   seen.gradeZ=z;
   if(combo.position.z>-108.2){
    const pulling=[1,3,4,5].every(i=>{
      const bar=stage.bars[i>=4?1:0];
      return bar.visible&&[-1,1].every(h=>held(i,h,bar.getWorldPosition(V()).add(V(([1,4].includes(i)?-.867:.867)+h*.171,0,0)),.055))
    });
    require(stage.hitch.visible&&pulling,'四人须共同握住两道牵引横梁')
   }
   // Each of the ten advances needs its own release and subsequent stop.
   const segment=Math.min(9,Math.floor(f*10)),bit=1<<segment,cycle=f*10-segment;
   const shoulder=actors[0].userData.shoulder(-1).distanceTo(stage.shoulderBar.userData.contact());
   require(stage.shoulderBar.visible&&near(shoulder,.076,.023),'请顶住横梁');
   if(cycle>.21&&cycle<.63&&combo.userData.brakes.every(b=>b.arm.rotation.x>-.025))seen.free|=bit;
   if(cycle>.86&&braked(combo)&&(seen.free&bit)){
     const knee=actors[2].userData.knee(-1).distanceTo(stage.kneePad.userData.contact());
     if(stage.kneePad.visible&&near(knee,.071,.024)&&held(2,-1,combo.userData.brakePad()))seen.stop|=bit
   }
   if(f===1)require(seen.stop===1023&&near(combo.position.y,8.035,.1)&&near(combo.position.z,-113.37,.1),'须压刹通过塔坡')
  }
  if(k===21){
   if(mounted()&&s.lock===0)seen.atGate=true;
   if(seen.atGate&&core.position.z<-113.6&&core.position.z>-115.8&&braked(combo))seen.insert=true;
   if(f>.38&&f<.73){
    require(stage.press.visible&&[0,1].every(i=>[-1,1].every(h=>held(i,h,stage.pressGrips[i].getWorldPosition(V()).add(V(h*.088,0,0)),.04))),'两人须握住伸缩推把');
    seen.grips=true
   }
   if(f===1){
    const pushing=[0,1].every(i=>[-1,1].every(h=>{
      const p=hand(i,h).sub(core.position);
      return near(Math.hypot(p.x,p.z),.426,.025)&&near(p.y,.399,.025)&&p.z>0
    }));
    require(seen.grips&&pushing&&braked(combo),'两人须肩并肩推入核心并压住低刹');
    require(seen.insert&&locked(),'核心或卡榫尚未就位')
   }
  }
  if(k===22){
   require(socket&&locked(),'请保持卡榫咬合');
   const {shaft,lamp}=stage.tower,angle=shaft.rotation.y,light=lamp.material.emissive;
   if(seen.angle==null)seen.angle=angle;
   const step=seen.angle-angle;
   require(shaft.visible&&near(angle,s.shaft,.001)&&step>=-.001&&step<1.61,'主轴出现反转或跳转');
   if(seen.angle>0&&angle<=0)seen.mark=true;
   if(step>.0001&&f<1)seen.rotation=(seen.rotation||0)+step;
   seen.angle=angle;
   if(f===1)require(seen.mark&&seen.rotation>2.5&&s.lamp&&lamp.visible&&lamp.material.emissiveIntensity>0&&light.g>.5&&light.g>light.r&&light.g>light.b&&elapsed<1800,'主轴未连续越线或绿色运行灯未亮')
  }
  if(f<1)return !reason;
  running=false;
  if(reason)return false;
  if(k===4){empty=seen.cross;peak.fill(0)}
  if(k===6)loaded=seen.cross;
  if(k===10)repair=true;
  if(k===12||k===14){owner=s.holder;pass++}
  if(k===19)load=true;
  if(k===21)socket=true;
  if(k===22)result='主轴运转 · 挑战成功';
  proof.push([k,+elapsed.toFixed(2)]);completed=k;if(k===0)started=true;
  if(k<22)k++;return true
 }
 return {start,inspect,take,status,tick}
}
