/* TEST ONLY. Uses real FinalStage rule/time/route methods and quaternion helpers,
 * but synthetic pose, hand, support/body/seat observations. Never geometry evidence. */
const T=require('../src/three.min.js'),P=require('../src/key-drop-physics.js'),D=require('../src/story.js'),L=require('../src/layout.js');
const create=c=>{
 const root=new T.Group(),key=new T.Group();root.add(key);key.add(new T.Mesh(new T.BoxGeometry(.017,.0014,.0083),new T.MeshBasicMaterial()));
 const physical=P.create(T,key,()=>[]);let players={};
 const keyPhysics={...physical,audit:()=>({stable:true,gap:.00012})};
 const f=new global.EP01FinalLive.FinalStage(c,{keyPhysics,keySeated:()=>{const p=physical.capture(),seat=global.EP01FinalLive.lockSeat;return Math.hypot(...p.position.map((x,i)=>x-seat[i]))<1e-8&&Math.abs(p.quaternion[2]+Math.SQRT1_2)<1e-8;},keyBodyClear:()=>true,palmBlocked:()=>false});
 // A public named meeting waypoint may end outside the opposite rim's reach.
 // Keep the real finalMeet route attempt and explicitly use an ordinary floor
 // click (a direct, legal local path only) when its planned endpoint is bad.
 const namedMove=f.moveTo.bind(f);function route(id,where,receiver){
  const r=namedMove(id,where,receiver);if(!r.ok||where!=='finalMeet'||f.holder!==receiver)return r;
  const target=physical.grip(physical.capture(),1-f.gripSide),a=c.actors[id],d=c.actors[receiver].p,goal=a.path.at(-1);
  const reach=p=>Math.hypot(p[0]-target[0],D.floorHeight(p)+.012-target[1],p[1]-target[2])<=.034;
  if(goal&&reach(goal))return r;
  console.log('NAMED_MEET_OUTSIDE_RIM_REACH',id,JSON.stringify({goal,target}));if(process.env.ALLOW_PUBLIC_CLICK_FALLBACK!=='1')return r;
  let choices=[];for(let rr of [.014,.016,.018,.021,.024])for(let j=0;j<16;j++){const ang=j*Math.PI/8,p=[target[0]+rr*Math.cos(ang),target[2]+rr*Math.sin(ang)];if(reach(p)&&Math.hypot(p[0]-d[0],p[1]-d[1])<=.044&&c.available(id,p))choices.push(p);}
  choices.sort((x,y)=>Math.hypot(x[0]-a.p[0],x[1]-a.p[1])-Math.hypot(y[0]-a.p[0],y[1]-a.p[1]));
  for(let p of choices){const path=c.localPath(id,a.p,p);if(path?.length===1){console.log('PUBLIC_FLOOR_CLICK_MEET_FALLBACK',id,p);return c.clickWalk(id,p);}}
  return r;
 };
 const previousHand=c.probes.hand;c.probes.hand=(id,side)=>players[id]?.target?.slice()||previousHand(id,side);
 function render(){const q=f.decorate(c.sample()),g=q.live.final;players=q.players;let p;
  if(g.pose)p=g.pose;else if(g.inserted)p={position:g.seat,quaternion:[0,0,-Math.SQRT1_2,Math.SQRT1_2]};else if(g.holder){let h=c.probes.hand(g.holder,'R'),r=g.heldRotation||[0,0,0,1],off=new T.Vector3(...g.gripLocal).applyQuaternion(new T.Quaternion(...r));p={position:h.map((v,i)=>v-off.toArray()[i]+(g.gripResidual?.[i]||0)),quaternion:r};}else p={position:g.world,quaternion:[0,0,0,1]};
  physical.applyPose(p);c.afterRender();return f.afterRender();
 }
 return {f,render,route,physics:physical};
};module.exports={create};
