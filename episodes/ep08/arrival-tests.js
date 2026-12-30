// Standalone choreography probes. These use the production actor matrices,
// foot collision world, camera selector and both draw submissions.
function measureArrival08(a,station){
 const near=(a,b)=>Math.abs(a-b)<1e-5,round=x=>+x.toFixed(5);
 const check=(v,label)=>{if(!v)throw Error(label+' @ '+elapsed.toFixed(4)+'s')};
 const shots=new Set(),rates=[8,30,60],exits=[],doors=layout.train.centres;
 const passage=[],atSign=[],lost=new Set();
 let minimum=100,walkSpeed=0,arm=0,handGap=0,lens=100,frames=0,taps=0,touch=false,views=0;
 let shift=0,previousKey,release,atDriver=0;
 function show(t,delta=0){
  elapsed=t;moves.forEach(f=>f(t+(station?0:1.16),delta));a.at(t);
  const name=a.camera(t);
  check(name&&camera.position.toArray().every(Number.isFinite)&&camera.quaternion.toArray().every(Number.isFinite),'camera');
  shots.add(name)
 }
 check(a.actors.length===7&&a.marks.length===7,'seven marks');
 for(const hz of rates){
  let prev=null;previousKey=null;
  for(let f=0;f<=Math.ceil(a.duration*hz);f++){
   const t=Math.min(f/hz,a.duration);show(t,1/hz);frames++;
   const current=a.actors.map(o=>o.root.position.clone());
   for(const [i,p] of current.entries()){
    check(p.y===0&&stands(p.x,p.z),'invalid footprint '+i);
    if(prev){
     const q=prev[i];
     check(segment(q,p),'wall '+i+' '+[q.x,q.z,p.x,p.z]);
     walkSpeed=Math.max(walkSpeed,hz*distance(q,p));
     if(hz===60&&station){
      if(q.z<a.threshold&&p.z>=a.threshold){
       const x=doors[[0,0,1,0,1,2,0][i]];
       check(Math.abs(p.x-x)<.25&&t>(i===6?1.02:a.dropAt),'wrong exit '+i);
       exits.push([i,x,round(t)])
      }
      if(i===3)for(const x of layout.train.gangways)if(q.x>x&&p.x<=x)passage.push(round(x));
      if(i===3&&near(p.x,layout.train.driver))atDriver++
     }
     if(hz===60&&!station&&q.z<8.6&&p.z>=8.6){
      check(Math.abs(p.x)<2.03,'missed entrance '+i);atSign.push([i,round(p.x),round(t)])
     }
    }
    lens=Math.min(lens,distance(p,camera.position));
    for(let j=0;j<i;j++){
     const d=distance(p,current[j]);minimum=Math.min(minimum,d);
     check(d>.62,'actors touching '+i+' '+j+' '+d)
    }
    const shoes=a.actors[i].root.userData.arrivalRig.legs.map(l=>l.shoe.getWorldPosition(v3()).y);
    check(near(Math.min(...shoes),0),'unsupported step '+i)
   }
   if(station){
    arm=Math.max(arm,a.armError);
    check(a.entry.lifted===(t<a.dropAt)&&a.shadow.visible===!a.entry.lifted,'wrong owner');
    if(a.entry.lifted){
     const hook=a.key.localToWorld(a.hook.clone());
     handGap=Math.max(handGap,hook.distanceTo(a.finger.getWorldPosition(v3())));
     check(a.key.position.y>=a.ringSeat.y-1e-6,'keys through seat')
    }else check(a.ringSeat.distanceTo(a.key.position)<1e-7,'keys moved off bench');
    if(previousKey)shift=Math.max(shift,hz*a.key.position.distanceTo(previousKey));
    previousKey=a.key.position.clone();
    if(hz===60){
     if(t>.8&&t<2.20){
      const down=a.pad.getWorldPosition(v3()).distanceTo(a.indexTip.getWorldPosition(v3()))<.001;
      if(down&&!touch)taps++;touch=down
     }
     a.sigils.forEach(({ring},j)=>{if(!ring.visible)lost.add(j)})
    }
   }else if(layout.screenGroup){
    check(layout.screenGroup.visible===(t>=a.lightAt),'screen timing')
   }
   prev=current
  }
  for(const [i,o] of a.actors.entries()){
   const m=a.marks[i];
   check(distance(o.root.position,m)<1e-6&&near(Math.cos(o.root.rotation.y-m.yaw),1),'missing mark '+i)
  }
 }
 check(walkSpeed<1.771&&lens>.36,'step or camera '+[walkSpeed,lens]);
 if(station){
  check(exits.length===7&&exits[0][0]===6&&new Set(exits.map(([id])=>id)).size===7,'missing exit');
  check(passage.length===2&&near(passage[0],12.63)&&near(passage[1],4.21)&&atDriver>60,'missed driver '+passage);
  check([...lost].join()==='0,1,2,3,4,5'&&taps===2,'wrist seals '+taps);
  show(a.dropAt-1e-5);
  release=a.key.position.distanceTo(a.ringSeat);
  check(release<.00001&&arm<1e-6&&handGap<1e-6&&shift<4,'inconsistent key path '+[arm,handGap,shift,release])
 }else check(atSign.length===7,'missing city crossing');
 const gazes=[];
 if(station){
  show(21.9);
  const teacher=a.actors[6].root.position;
  for(const {root} of a.actors.slice(0,6)){
   const head=root.userData.arrivalRig.head;
   const aim=head.getWorldDirection(v3()).setY(0).normalize();
   const to=teacher.clone().sub(root.position).setY(0).normalize();
   const degrees=180*Math.acos(clamp(aim.dot(to),-1,1))/Math.PI;
   check(degrees<1,'wrong eyeline '+root.name+' '+degrees);
   gazes.push(round(degrees))
  }
 }
 // Intercept draw before rasterisation. Test both the planar mirror and colour pass.
 const old=finish08,mirror=layout.reflect;
 try{
  const was=mono;mono=false;
  try{
   for(const t of (station?[1.14,6.4,14.8,17,20,21.1,25,27.5,a.dropAt-.001,a.dropAt,33,40]:[.5,3,6,9,11,a.duration])){
    show(t);
    const before=camera.position.clone(),angle=camera.quaternion.clone();
    const capture=()=>{
     check(a.actors.every(o=>o.root.visible===!empty08),'cast layer');
     const keyVisible=!station||t>=a.dropAt||!empty08;
     check(layout.keyRing.visible===keyVisible,'key layer');
     check(camera.position.equals(before)&&camera.quaternion.equals(angle),'camera changed');
     views++
    };
    finish08=layout.reflect=capture;
    for(const empty of [false,true,false]){showSet08(empty);draw()}
   }
  }finally{mono=was}
 }finally{finish08=old;layout.reflect=mirror;showSet08(false)}
 check(views===(station?72:36),'missed pass '+views);
 show(a.duration);
 const stats={rates,frames,views,duration:a.duration,shots:[...shots],walkSpeed:round(walkSpeed),closest:round(minimum),lens:round(lens),
  metres:a.actors.map(o=>round(o.p.d))};
 return station?{...stats,exits,passage,gazes,taps,arm,handGap,release,keySpeed:round(shift)}:{...stats,atSign}
}
function testArrival08(){
 preview=null;crossing=null;blocking=false;
 story={...opening08(),rolling:true};showSet08(false);buildWorld();
 return measureArrival08(layout.arrival,true)
}
function testCityWalk08(start={x:3.4,z:.19}){
 preview=null;crossing=null;blocking=false;
 story={...opening08(),act:'city',walkOrigin:start,procession:true};showSet08(false);buildWorld();
 return measureArrival08(layout.arrival,false)
}
