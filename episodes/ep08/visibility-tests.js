// Isolate visibility from the state machine, including dynamic props.
function testVisibility08(){
 const assert=(v,label)=>{if(!v)throw Error(label+' '+roomID+' '+story.act+' '+preview)};
 const stamp=()=>JSON.stringify({story,feet,shot,clock:elapsed,observe,marks08,goal:goalFoot(),
  previewPhase,obstacles,position:camera.position,rotation:camera.quaternion,path:path08Now});
 let views=0,removed=0,transitions=0;
 function prove(occupied=false){
  const state=stamp(),oldDraw=finish08,mirror=layout.reflect,records=[];
  const roots=layout.castLayer;
  showSet08(false);const visibility=roots.map(o=>o.visible);
  function record(){
   const shown=new Set();
   world.traverseVisible(o=>{if(o.isMesh||o.isLight)shown.add(o.uuid)});
   const people=new Set();
   for(const root of roots)root.traverse(o=>people.add(o.uuid));
   for(const c of layout.carried||[])if(c.entry.lifted)
    for(const o of [c.item,c.glow,c.base])o?.traverse(n=>people.add(n.uuid));
   const count=Array.from(shown).filter(id=>people.has(id)).length;
   if(empty08)assert(!count,'actor or held item leaked');
   records.push({count,total:shown.size})
  }
  // Intercept the two submissions independently. Keep scene generation, animation,
  // visibility routing and the real controller running without rasterising every frame.
  finish08=record;layout.reflect=record;
  try{
   for(const v of [false,true,false]){
    showSet08(v);draw();
    assert(stamp()===state,'controller changed on toggle');
    assert(roots.every((o,j)=>o.visible===(v?false:visibility[j])),'visibility was overwritten');
    assert($('people').getAttribute('aria-pressed')===String(v),'wrong UI state');
    transitions++
   }
  }finally{finish08=oldDraw;layout.reflect=mirror}
  assert(records.length===6,'missing render pass');
  if(occupied)assert(records[0].count>0,'missing actors');
  assert(records[0].count===records[0].total-records[2].total,'missing scenic mesh');
  assert(records[0].total===records[4].total,'cast not restored');
  removed+=records[0].count;views++;
 }
 preview=null;story=opening08();blocking=true;classCast=true;buildWorld();prove(true);
 for(let i=0;i<previewList.length;i++){
  showSet08(true);previewScene(i);
  assert(empty08,'forgot visibility between locations');
  prove([0,2,3,4,7,8,9,10,12].includes(i));
  if(i>=2&&i<=7){previewPhase=2;buildWorld();prove(i!==6)}
 }
 resume();startLesson08();prove(true);survey(true);prove(true);
 navigate();frameWalk(.056);prove(true);
 clearWalk();endLesson08();
 for(let i of [1,2,3]){
  story={...opening08(),act:'cut',phase:2,who:i};buildWorld();prove(true)
 }
 story={...opening08(),act:'key',landing:{...arrivalMarks08[0]}};blocking=true;buildWorld();
 assert(layout.heads.length===6,'duplicate station cast '+layout.heads.length);prove(true);
 blocking=false;story={...opening08(),act:'choice'};showSet08(true);buildWorld();
 assert(layout.currentStudent,'missing viewpoint');setCamera(0);survey(true);showSet08(false);
 assert(shot===-1&&!layout.currentStudent.visible,'body restored over first person');
 showSet08(true);setCamera(0);showSet08(false);
 assert(layout.currentStudent.visible,'owner missing from reverse shot');prove(true);
 story={...opening08(),act:'assemble',choices:Array(6).fill('leave'),returned:[0,1,2,3,4,5]};
 buildWorld();prove(true);
 story={...opening08(),act:'observation',takeTools:true,who:6,seventh:true,exited:7};
 observe=0;buildWorld();
 for(const t of [0,6,17,179.9]){
  observe=t;moves.forEach(f=>f(elapsed,.03));prove(true)
 }
 return {views,transitions,removed}
}
