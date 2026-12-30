// G2 · run on a fresh, paused page. The input, walking and story functions
// below are the live ones. No actor or prop is repositioned by the test.
function testLife08(){
 const result={interactions:0,moves:0,footsteps:0,replays:0,returns:[],contacts:[],sprints:[]};
 const check=(ok,reason)=>{if(!ok)throw Error('EP08/life '+reason+' '+JSON.stringify([story.who,story.phase,story.lifeStep,feet,focusPoint]))};
 const point=o=>o.getWorldPosition(v3()),loc=(o,x,y,z)=>point(o).distanceTo(v3(x,y,z))<.001;
 function named(label){
  const items=[];
  world.traverse(o=>{if(o.name===label)items.push(o)});
  return items
 }
 function frame(t){
  elapsed=t;moves.forEach(m=>m(t,.05));world.updateMatrixWorld(true)
 }
 // Test the world-space base of the actual prop mesh against the support
 // surface directly beneath it, keeping the original pre-batch transforms.
 function grounded(o){
  const p=point(o),bb=new THREE.Box3().setFromObject(o,true);
  check(Math.abs(bb.min.y-p.y)<.002,'base '+o.name+' '+bb.min.y);
  const ray=new THREE.Raycaster(v3(p.x,p.y-.00003,p.z),v3(0,-1,0),0,.02);
  const mesh=[];
  world.traverseVisible(q=>{
   if(!q.isMesh||q.material.transparent||q.material.isShaderMaterial||q.isInstancedMesh)return;
   if(!q.geometry.boundingBox)q.geometry.computeBoundingBox();
   const b=q.geometry.boundingBox.clone().applyMatrix4(q.matrixWorld);
   if(p.x>=b.min.x&&p.x<=b.max.x&&p.z>=b.min.z&&p.z<=b.max.z&&b.min.y<=p.y+.001&&b.max.y>=p.y-.01)mesh.push(q)
  });
  // Start just above the base, ignoring only the object's own bottom faces.
  // A second spot under a footprint avoids hiding a missed support behind
  // a zero-thickness marker or a fastener at its centre.
  for(const d of [-.018,.019]){
   ray.ray.origin.set(p.x+d,p.y+.003,p.z);
   const contacts=ray.intersectObjects(mesh,false).filter(h=>h.distance>=.00285);
   check(contacts.length&&Math.abs(contacts[0].distance-.003)<.002,'support '+o.name+' '+contacts[0]?.distance)
  }
  result.contacts.push([o.name,...p.toArray().map(x=>+x.toFixed(4))])
 }
 const names=['瓷碗','水瓶','作品页','行李箱','黑红外套','日历'];
 function stage(id,phase,step){
  const items=named(names[id]),held=layout.currentStudent;
  if(id===0){
   check(items.length===3,'bowl count');
   if(phase===5){
    const inSink=items.find(o=>loc(o,2.91,.689,0));
    check(step?inSink&&named('冲洗水流').length===1:!!held?.userData.keepsake&&!inSink&&!named('冲洗水流').length,'washing');
    if(step)grounded(inSink)
   }else if(phase===4)grounded(items.find(o=>loc(o,-.85,.76,1.142)))
  }else if(id===1){
   check(items.length===1,'bottle count');
   if(phase===3&&step)check(held?.userData.bottle===items[0],'runner missed handoff');
   else if(phase===5)grounded(items[0]);
   else check(named('父亲')[0].userData.bottle===items[0],'father missing bottle')
  }else if(id===2){
   check(items.length===1&&named('陈默 · 话筒').length===1,'page or microphone count');
   if(phase===5){
    const m=named('陈默 · 话筒')[0];
    check(step?loc(m,-1.968,.99995,-.895):m.parent===held?.userData.grip,'microphone owner');
    if(step)grounded(items[0])
   }
  }else if(id===3){
   check(items.length===(phase>=4?4:0),'case count');
   if(phase===2)check(named('瓷碗').length===2,'parents missing soup');
   if(phase===4){
    check(items.filter(o=>Math.abs(point(o).x+1.735)<.001).length===step,'cases order');
    grounded(items[3-step])
   }
   if(phase===5&&step){
    check(named('同一条消息 · 已发送两份').length===1,'unsent message');
    check(Math.abs(focusPoint.z-.451)<.001&&Math.abs(goalFoot().z-.451)<.001,'wrong case');
    grounded(items[1])
   }
  }else{
   if(id===5&&phase===0&&!step){
    const vases=named('海台 · 插花瓶'),feet=named('海台 · 脚垫');
    check(vases.length===3&&feet.length===32,'dinner set');
    vases.forEach(grounded);
    const gaps=feet.map(foot=>new THREE.Box3().setFromObject(foot,true).min.y);
    result.chairFeet={count:gaps.length,maxGapMM:+(Math.max(...gaps.map(Math.abs))*1000).toFixed(5)};
    check(result.chairFeet.maxGapMM<.1,'chair off floor');
   }
   check(items.length===1,'coat or diary count');
   if(phase===5&&step)grounded(items[0])
  }
  if(phase===5&&id!==1&&step===1||phase===5&&id===1){
   const item=items[id===3?1:id===0?2:0];
   const b=new THREE.Box3().setFromObject(item,true).expandByScalar(.012);
   check(b.containsPoint(v3(focusPoint.x,focusPoint.y,focusPoint.z)),'pickup target off mesh '+item.name)
  }
  if(held){
   setCamera(0);frame(3);
   check(held.visible&&distance(feet,point(held))<.001,'owner left their feet');
   survey(true);check(!held.visible,'owner in first-person view')
  }
 }
 preview=null;blocking=false;crossing=null;classCast=true;
 for(let id=0;id<6;id++)for(const start of [0,2,4]){
  story={...opening08(),act:'life',who:id,phase:start,choices:Array(6).fill('leave')};
  buildWorld();
  for(let j=0;j<7&&story.act==='life';j++){
   frame(3);
   const phase=story.phase,step=story.lifeStep?.step||0,a={...feet};
   check(stands(a.x,a.z)&&stands(goalFoot().x,goalFoot().z),'illegal foot');
   if(!nearby())check(!issue('use'),'remote activation');
   navigate();let count=0;
   while(path08Now&&count++<1400){
    const prev={...feet};frameWalk(.05);
    check(stands(feet.x,feet.z)&&segment(prev,feet),'invalid swept foot');
    result.footsteps++
   }
   check(nearby()&&facing()&&!path08Now,'approach');
   if(count)result.moves++;
   if(id===1&&[1,3].includes(phase)&&!step){
    check(a.z>30&&feet.z< -30&&Math.abs(feet.x)<.1,'short sprint');
    result.sprints.push(+(a.z-feet.z).toFixed(3))
   }
   const at={...feet};
   stage(id,phase,step);
   if(step===1){
    const label=commandLabel(),before=JSON.stringify(focusPoint);
    previewScene(id+2);check(!issue('use'),'scout advanced');
    resume();frame(3);
    check(JSON.stringify(focusPoint)===before&&commandLabel()===label&&distance(at,feet)<.0001&&story.lifeStep.step===step,'lost substep');
    result.replays++
   }
   check(issue('use'),'local activation');result.interactions++;
   check(distance(at,feet)<.001,'player jumped between actions');
   if(story.phase!==phase)check(!story.lifeStep,'step leaked')
  }
  frame(3);check(story.act==='cut'&&story.phase===start+2,'cut skipped');
  if(start===0&&id===1)check(named('阿野')[0].userData.bottle===named('水瓶')[0],'day handoff');
  if(start===2)check(shot===layout.nightShot&&!focusPoint,'missing fracture');
  if(start!==4)continue;
  const left=named(names[id]);
  check(left.length===(id===0?2:id===3?3:0),'duplicate after pickup');
  if(id===3)check(!left.some(o=>Math.abs(point(o).z-.451)<.001),'wrong case removed');
  check(issue('next')&&story.act==='record','no record');
  const recipient=layout.players.find(p=>p.j===id);
  check(recipient?.object.userData.keepsake?.name===names[id]&&story.returned.length===1,'wrong recipient');
  result.returns.push(names[id])
 }
 return result
}
