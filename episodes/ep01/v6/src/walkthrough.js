/* Camera-only residential walkthrough. It shares the metric room and static
 * occupancy contract but never calls any game or timeline command. */
(function(root){
'use strict';
const buttons=[['start','进入房间步行（人高）'],['micro','3cm 视高步行浏览'],['stop','退出步行 / 返回机位'],['forward','前进一步'],['back','后退一步'],['left','左移一步'],['right','右移一步']];
class Walkthrough{
 constructor(T,camera,canvas,space,layout,onChange,geometryLegal){
  this.T=T;this.cam=camera;this.canvas=canvas;this.space=space;this.layout=layout;this.onChange=onChange;this.geometryLegal=geometryLegal;this.active=false;this.keys=new Set();this.drag=null;this.height=1.55;this.radius=.19;this.speed=1.35;this.yaw=0;this.pitch=0;this.lastStop='';
  const key=e=>{let code=e.code||e.key;if(!this.active||!['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowLeft','ArrowDown','ArrowRight'].includes(code))return;if(e.type==='keyup'){this.keys.delete(code);return;}if(e.target&&/INPUT|SELECT|TEXTAREA/.test(e.target.tagName))return;e.preventDefault();this.keys.add(code);};
  window.addEventListener('keydown',key);window.addEventListener('keyup',key);
  window.addEventListener('blur',()=>this.keys.clear());document.addEventListener('visibilitychange',()=>{if(document.hidden)this.keys.clear()});
  canvas.addEventListener('pointerdown',e=>{if(!this.active)return;this.drag=[e.clientX,e.clientY];canvas.setPointerCapture(e.pointerId);canvas.focus({preventScroll:true});});
  canvas.addEventListener('pointermove',e=>{if(!this.active||!this.drag)return;let dx=e.clientX-this.drag[0],dy=e.clientY-this.drag[1];this.drag=[e.clientX,e.clientY];this.look(dx*.004,-dy*.004)});
  const up=e=>{if(!this.active)return;this.drag=null;try{canvas.releasePointerCapture(e.pointerId)}catch(_){}};
  canvas.addEventListener('pointerup',up);canvas.addEventListener('pointercancel',up);
 }
 legal(p){
  if(this.mode==='micro'&&this.space.obstacleClearance(p,['desk'])>=this.radius+1e-6){
   // A flat rectangle represents the entire large writing desk in gameplay,
   // but a 3cm camera can really go below the slab between its supports.
   let clearance=this.geometryLegal?.(p,this.radius,this.height);
   if(clearance!==undefined)return clearance;
  }
  return this.space.obstacleClearance(p)>=this.radius+1e-6;
 }
 supports(p){const D=root.EP01Story;return D?.floorHeight?D.floorHeight(p):0}
 nearest(p){
  if(this.legal(p))return p;
  for(let k=1;k<=60;k++){const r=.05*k;for(let j=0;j<32;j++){let a=2*Math.PI*j/32,q=[p[0]+r*Math.cos(a),p[1]+r*Math.sin(a)];if(this.legal(q))return q}}
  return [-.75,3.45];
 }
 begin(mode='human'){
  const micro=mode==='micro';this.mode=micro?'micro':'human';this.height=micro?.027:1.55;this.radius=micro?.012:.19;this.speed=micro?.095:1.35;
  const d=this.cam.getWorldDirection(new this.T.Vector3());this.yaw=Math.atan2(d.x,-d.z);if(Math.hypot(d.x,d.z)<.05)this.yaw=0;
  this.pitch=Math.max(-.46,Math.min(.46,Math.asin(Math.max(-1,Math.min(1,d.y)))));
  const R=this.layout.ROOM;let p=[Math.max(R.x0+.30,Math.min(R.x1-.30,this.cam.position.x)),Math.max(R.z0+.30,Math.min(R.z1-.30,this.cam.position.z))];this.p=this.nearest(p);
  if(!this.legal(this.p))return false;
  this.active=true;this.keys.clear();this.lastStop='';this.cam.fov=micro?66:62;this.cam.near=micro?.0005:.025;this.cam.updateProjectionMatrix();this.sync();
  this.canvas.focus({preventScroll:true});return true;
 }
 stop(){if(!this.active)return false;this.active=false;this.keys.clear();this.drag=null;return true}
 sync(){if(!this.active)return;const [x,z]=this.p,y=this.supports(this.p)+this.height,cp=Math.cos(this.pitch);
  this.cam.position.set(x,y,z);this.cam.lookAt(x+Math.sin(this.yaw)*cp,y+Math.sin(this.pitch),z-Math.cos(this.yaw)*cp);this.onChange?.(this.state());
 }
 look(dyaw,dpitch){if(!this.active)return false;this.yaw+=dyaw;this.pitch=Math.max(-1.2,Math.min(1.2,this.pitch+dpitch));this.sync();return true}
 translate(forward,side,metres){
  if(!this.active||!Number.isFinite(metres)||metres<0)return false;
  const len=Math.hypot(forward,side);if(!len)return false;let dx=(Math.sin(this.yaw)*forward+Math.cos(this.yaw)*side)/len*metres,dz=(-Math.cos(this.yaw)*forward+Math.sin(this.yaw)*side)/len*metres;
  // Sweep 15mm human or 2.5mm miniature segments, never teleport through a
  // cabinet corner. Axis sliding keeps movement around furniture natural.
  const n=Math.max(1,Math.ceil(metres/(this.mode==='micro'?.0025:.015)));dx/=n;dz/=n;
  const old=this.p.slice();this.lastStop='';
  for(let i=0;i<n;i++){let x=this.p[0],z=this.p[1],q=[x+dx,z+dz];if(this.legal(q)){this.p=q;continue}
   let qx=[x+dx,z],qz=[x,z+dz];if(Math.abs(dx)>1e-8&&this.legal(qx))this.p=qx;else if(Math.abs(dz)>1e-8&&this.legal(qz))this.p=qz;else{this.lastStop='家具/墙体碰撞包络';break}
  }
  this.sync();return Math.hypot(this.p[0]-old[0],this.p[1]-old[1])>1e-7;
 }
 update(dt){if(!this.active)return false;const has=(a,b)=>this.keys.has(a)||this.keys.has(b),f=(has('KeyW','ArrowUp')?1:0)-(has('KeyS','ArrowDown')?1:0),s=(has('KeyD','ArrowRight')?1:0)-(has('KeyA','ArrowLeft')?1:0);
  if(f||s)return this.translate(f,s,this.speed*Math.max(0,Math.min(.075,dt)));return false;
 }
 step(dir){let pair={forward:[1,0],back:[-1,0],left:[0,-1],right:[0,1]}[dir];return pair?this.translate(...pair,this.mode==='micro'?.020:.26):false}
 state(){return{active:this.active,mode:this.mode,p:this.p?.slice(),height:this.height,radius:this.radius,yaw:this.yaw,pitch:this.pitch,clearance:this.p?this.space.obstacleClearance(this.p,this.mode==='micro'?['desk']:[]):null,lastStop:this.lastStop};}
}
root.EP01Walkthrough={Walkthrough,buttons};
})(window);
