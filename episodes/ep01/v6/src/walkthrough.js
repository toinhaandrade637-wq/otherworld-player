/* Camera-only residential walkthrough. It shares the metric room and static
 * occupancy contract but never calls any game or timeline command. */
(function(root){
'use strict';
const buttons=[['start','进入房间步行（人高）'],['micro','3cm 视高步行浏览'],['stop','退出步行 / 返回机位'],['forward','前进一步'],['back','后退一步'],['left','左移一步'],['right','右移一步'],['speedSlow','慢速探景'],['speedNormal','正常步速'],['speedFast','快速穿行'],['mouse','鼠标自由转向（Esc退出）']];
class Walkthrough{
 constructor(T,camera,canvas,space,layout,onChange,geometryLegal,entryLegal,observerLegal,microFurnitureExceptions){
  this.T=T;this.cam=camera;this.canvas=canvas;this.space=space;this.layout=layout;this.onChange=onChange;this.geometryLegal=geometryLegal;this.entryLegal=entryLegal;this.observerLegal=observerLegal;this.microFurnitureExceptions=microFurnitureExceptions;this.observerRelocation=null;this.active=false;this.keys=new Set();this.drag=null;this.height=1.55;this.radius=.19;this.speed=1.35;this.yaw=0;this.pitch=0;this.lastStop='';this.speedScale=1;this.ramp=0;this.lastInteraction=0;this.locked=false;
  const eventTime=e=>{let t=e.timeStamp,n=performance.now();return Number.isFinite(t)&&Math.abs(t-n)<60000?t:n};
  const key=e=>{let code=e.code||e.key;if(!this.active||!['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowLeft','ArrowDown','ArrowRight'].includes(code))return;
   if(e.type==='keyup'){this.advanceInput(eventTime(e));this.keys.delete(code);if(!this.keys.size)this.ramp=0;this.lastInteraction=performance.now();return;}
   if(e.target&&/INPUT|SELECT|TEXTAREA/.test(e.target.tagName))return;e.preventDefault();this.advanceInput(eventTime(e));const first=!this.keys.has(code),wasIdle=!this.keys.size;this.keys.add(code);if(wasIdle)this.ramp=.52;this.lastInteraction=performance.now();
   // A short tap responds at once even if a software GPU is rendering a slow frame.
   // Continuous movement begins on subsequent frame/event timestamps.
   if(first&&!e.repeat){const f=['KeyW','ArrowUp'].includes(code)?1:['KeyS','ArrowDown'].includes(code)?-1:0,s=['KeyD','ArrowRight'].includes(code)?1:['KeyA','ArrowLeft'].includes(code)?-1:0;this.translate(f,s,this.mode==='micro'?.003:.060*this.speedScale);}
  };
  window.addEventListener('keydown',key);window.addEventListener('keyup',key);
  const resetInput=()=>{this.keys.clear();this.ramp=0;this.lastInputAt=performance.now()};
  window.addEventListener('blur',resetInput);document.addEventListener('visibilitychange',()=>{if(document.hidden)resetInput()});
  canvas.addEventListener('pointerdown',e=>{if(!this.active)return;this.drag=[e.clientX,e.clientY];canvas.setPointerCapture(e.pointerId);canvas.focus({preventScroll:true});});
  canvas.addEventListener('pointermove',e=>{if(!this.active||this.locked||!this.drag)return;let dx=e.clientX-this.drag[0],dy=e.clientY-this.drag[1];this.drag=[e.clientX,e.clientY];this.advanceInput(eventTime(e));this.lastInteraction=performance.now();this.look(dx*.0032,-dy*.0032)});
  document.addEventListener('pointerlockchange',()=>{this.locked=document.pointerLockElement===canvas;this.drag=null;this.lastInteraction=performance.now();if(this.active)this.onChange?.(this.state());});
  document.addEventListener('mousemove',e=>{if(!this.active||!this.locked)return;this.advanceInput(eventTime(e));this.lastInteraction=performance.now();this.look(e.movementX*.0028,-e.movementY*.0028)});
  const up=e=>{if(!this.active)return;this.drag=null;try{canvas.releasePointerCapture(e.pointerId)}catch(_){}};
  canvas.addEventListener('pointerup',up);canvas.addEventListener('pointercancel',up);
 }
 staticLegal(p){
  // The desk's projection is deliberately open in miniature survey mode;
  // actual physical triangles of slab/supports decide usable headspace.
  const micro=this.mode==='micro';
  // Human observer only may inspect the built, physically walled foyer;
  // gameplay/micro bounds are unchanged. All actual door triangles still apply.
  if(!micro&&this.entryLegal?.(p,this.radius))return this.geometryLegal?.(p,this.radius,this.height,this.mode)!==false;
  const ignore=micro?['desk',...(this.microFurnitureExceptions?.(p)||[])]:[];
  const base=this.space.obstacleClearance(p,ignore)>=this.radius+1e-6;
  if(!base)return false;
  const measured=this.geometryLegal?.(p,this.radius,this.height,this.mode);
  if(measured!==undefined)return measured;
  return this.space.obstacleClearance(p)>=this.radius+1e-6;
 }
 observerClear(p){return this.mode!=='micro'||this.observerLegal?.(p,this.radius,this.height,this.mode)!==false}
 legal(p){return this.staticLegal(p)&&this.observerClear(p)}
 // Escape an enclosed micro camera only along a real static-swept path.
 // Radial directions are marched in the existing 2.5mm micro step; any
 // furniture/room boundary rejects the entire direction at its first hit.
 observerExterior(p){
  const dirs=Array.from({length:32},(_,i)=>({dx:Math.cos(i*Math.PI/16),dz:Math.sin(i*Math.PI/16),ok:true}));
  const floor=this.supports(p),lower=this.observerLegal?.lowerBound?.(p,this.radius,this.height)||0;
  for(let k=1;k<=160;k++){const r=k*.0025;for(const d of dirs){if(!d.ok)continue;const q=[p[0]+r*d.dx,p[1]+r*d.dz];if(r<lower&&this.supports(q)===floor)continue;if(!this.observerClear(q))continue;let legal=true;for(let j=1;j<=k;j++){let u=j*.0025;if(!this.staticLegal([p[0]+u*d.dx,p[1]+u*d.dz])){legal=false;d.ok=false;break;}}if(legal)return q;}}
  return null;
 }
 recoverObserver(){
  if(!this.active||this.mode!=='micro'||!this.observerLegal||!this.staticLegal(this.p)||this.observerClear(this.p))return false;
  const from=this.p.slice(),to=this.observerExterior(from);
  if(!to){this.lastStop='猫挡住观察机位，请退出步行或换机位';this.lastInputAt=performance.now();this.onChange?.(this.state());return true;}
  this.p=to;this.observerRelocation={from,to:to.slice(),distance:Math.hypot(to[0]-from[0],to[1]-from[1]),reason:'native-cat-observer-recovery'};
  this.lastStop='猫经过，观察机位退到安全外侧（不影响游戏）';this.lastInputAt=performance.now();this.sync();return true;
 }
 supports(p){const D=root.EP01Story;return D?.floorHeight?D.floorHeight(p):0}
 nearest(p){
  if(this.legal(p))return p;
  if(this.mode==='micro'&&this.observerLegal&&this.staticLegal(p)){const q=this.observerExterior(p);if(q)this.observerRelocation={from:p.slice(),to:q.slice(),distance:Math.hypot(q[0]-p[0],q[1]-p[1]),reason:'native-cat-observer-start'};return q;}
  for(let k=1;k<=60;k++){const r=.05*k;for(let j=0;j<32;j++){let a=2*Math.PI*j/32,q=[p[0]+r*Math.cos(a),p[1]+r*Math.sin(a)];if(this.legal(q))return q}}
  return [-.75,3.45];
 }
 begin(mode='human'){
  const micro=mode==='micro';this.observerRelocation=null;this.mode=micro?'micro':'human';this.height=micro?.027:1.55;this.radius=micro?.012:.19;this.speed=micro?.095:1.35;
  const d=this.cam.getWorldDirection(new this.T.Vector3());this.yaw=Math.atan2(d.x,-d.z);if(Math.hypot(d.x,d.z)<.05)this.yaw=0;
  this.pitch=Math.max(-.46,Math.min(.46,Math.asin(Math.max(-1,Math.min(1,d.y)))));
  const R=this.layout.ROOM,current=[this.cam.position.x,this.cam.position.z];let p=!micro&&this.entryLegal?.(current,this.radius)?current:[Math.max(R.x0+.30,Math.min(R.x1-.30,this.cam.position.x)),Math.max(R.z0+.30,Math.min(R.z1-.30,this.cam.position.z))];this.p=this.nearest(p);
  if(!this.p||!this.legal(this.p))return false;
  this.active=true;this.keys.clear();this.ramp=0;this.speedScale=1;this.lastInputAt=performance.now();this.lastInteraction=this.lastInputAt;this.lastStop=this.observerRelocation?'观察机位位于猫的安全外侧':'';this.cam.fov=micro?66:62;this.cam.near=micro?.0005:.025;this.cam.updateProjectionMatrix();this.sync();
  this.canvas.focus({preventScroll:true});return true;
 }
 stop(){if(!this.active)return false;this.active=false;this.keys.clear();this.ramp=0;this.drag=null;if(document.pointerLockElement===this.canvas)document.exitPointerLock?.();this.locked=false;return true}
 sync(){if(!this.active)return;const [x,z]=this.p,y=this.supports(this.p)+this.height,cp=Math.cos(this.pitch);
  this.cam.position.set(x,y,z);this.cam.lookAt(x+Math.sin(this.yaw)*cp,y+Math.sin(this.pitch),z-Math.cos(this.yaw)*cp);this.onChange?.(this.state());
 }
 look(dyaw,dpitch){if(!this.active)return false;this.yaw+=dyaw;this.pitch=Math.max(-1.2,Math.min(1.2,this.pitch+dpitch));this.sync();return true}
 translate(forward,side,metres){
  if(!this.active||!Number.isFinite(metres)||metres<0)return false;
  if(this.recoverObserver())return false;
  const len=Math.hypot(forward,side);if(!len)return false;let dx=(Math.sin(this.yaw)*forward+Math.cos(this.yaw)*side)/len*metres,dz=(-Math.cos(this.yaw)*forward+Math.sin(this.yaw)*side)/len*metres;
  // Sweep 15mm human or 2.5mm miniature segments, never teleport through a
  // cabinet corner. Axis sliding keeps movement around furniture natural.
  const n=Math.max(1,Math.ceil(metres/(this.mode==='micro'?.0025:.015)));dx/=n;dz/=n;
  const old=this.p.slice(),oldStop=this.lastStop;this.lastStop='';
  for(let i=0;i<n;i++){let x=this.p[0],z=this.p[1],q=[x+dx,z+dz];if(this.legal(q)){this.p=q;continue}
   let qx=[x+dx,z],qz=[x,z+dz],cx=Math.abs(dx)>1e-8&&this.legal(qx),cz=Math.abs(dz)>1e-8&&this.legal(qz);if(cx&&(!cz||Math.abs(dx)>=Math.abs(dz)))this.p=qx;else if(cz)this.p=qz;else{this.lastStop=this.mode==='micro'&&this.staticLegal(q)&&!this.observerClear(q)?'猫的实体皮肤碰撞包络':'家具/墙体碰撞包络';break}
  }
  const moved=Math.hypot(this.p[0]-old[0],this.p[1]-old[1])>1e-7;if(moved||oldStop!==this.lastStop)this.sync();return moved;
 }
 advanceInput(at){
  if(!this.active)return false;if(!Number.isFinite(at))at=performance.now();
  const prev=this.lastInputAt??at;this.lastInputAt=Math.max(prev,at);
  const dt=Math.max(0,Math.min(.12,(at-prev)/1000));
  const has=(a,b)=>this.keys.has(a)||this.keys.has(b),f=(has('KeyW','ArrowUp')?1:0)-(has('KeyS','ArrowDown')?1:0),s=(has('KeyD','ArrowRight')?1:0)-(has('KeyA','ArrowLeft')?1:0);
  // Keyboard events and render frames share the same monotonic input clock.
  // Bounded catch-up avoids metre-scale jumps when a software GPU stalls.
  // Every distance is swept in small collision-tested increments; quick taps
  // are still visible through the immediate key-down displacement.
  if((f||s)&&dt>0){const before=this.ramp||.52;this.ramp=1-(1-before)*Math.exp(-dt/.10);return this.translate(f,s,this.speed*this.speedScale*dt*(before+this.ramp)*.5);}if(!this.keys.size)this.ramp=0;return false;
 }
 update(){if(this.recoverObserver())return true;return this.advanceInput(performance.now())}
 setSpeed(v){if(!this.active||![.55,1,1.65].includes(v))return false;this.speedScale=v;this.onChange?.(this.state());return true}
 requestMouse(){if(!this.active)return false;if(document.pointerLockElement===this.canvas){document.exitPointerLock?.();return true;}if(!this.canvas.requestPointerLock)return false;try{const p=this.canvas.requestPointerLock();if(p?.catch)p.catch(()=>{this.locked=false;this.onChange?.(this.state());});return true;}catch(_){return false;}}
 interacting(now=performance.now()){return this.active&&(this.keys.size>0||!!this.drag||now-this.lastInteraction<320);}
 step(dir){let pair={forward:[1,0],back:[-1,0],left:[0,-1],right:[0,1]}[dir];return pair?this.translate(...pair,this.mode==='micro'?.020:.26):false}
 state(){
  const p=this.p,plan=p?this.space.obstacleClearance(p,this.mode==='micro'?['desk',...(this.microFurnitureExceptions?.(p)||[])]:[]):null;
  // The original 16x9 gameplay plan has no L-foyer. Its signed distance
  // naturally becomes negative there; it is not the observer collision
  // result. Keep that numeric diagnostic explicitly scoped, and never
  // invent a metric distance from the entry's actual swept boolean test.
  const entry=!!(p&&this.mode==='human'&&this.entryLegal?.(p,this.radius));
  const surveyRegion=entry?(p[0]>this.layout.ROOM.x1?'foyer':'entry-throat'):'room';
  return{active:this.active,mode:this.mode,p:p?.slice(),height:this.height,radius:this.radius,speed:this.speed*this.speedScale,locked:this.locked,moving:this.keys.size>0,yaw:this.yaw,pitch:this.pitch,clearance:entry?null:plan,clearanceScope:entry?'entry-mesh-boolean-only':'room-plan',roomPlanClearance:plan,surveyRegion,lastStop:this.lastStop,observerRelocation:this.observerRelocation?{...this.observerRelocation,from:this.observerRelocation.from.slice(),to:this.observerRelocation.to.slice()}:null};
 }
}
root.EP01Walkthrough={Walkthrough,buttons};
})(window);
