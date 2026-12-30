(function(root,factory){const A=factory();if(typeof module==='object'&&module.exports)module.exports=A;if(root)root.EP07Walk=A;})(typeof window!=='undefined'?window:globalThis,function(){'use strict';
// Metres, explicit upward/downward gravity, rigid world frames. All positions are foot points.
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)), EPS=1e-6;
const vec=(x=0,y=0,z=0)=>({x,y,z});
function framePose(frame){let q=typeof frame.pose==='function'?frame.pose():frame.pose||{};return {x:q.x||0,y:q.y||0,z:q.z||0,yaw:q.yaw||0};}
function localToWorld(f,p){let q=framePose(f),c=Math.cos(q.yaw),s=Math.sin(q.yaw);return vec(q.x+c*p.x+s*p.z,q.y+p.y,q.z-s*p.x+c*p.z);}
function worldToLocal(f,p){let q=framePose(f),c=Math.cos(q.yaw),s=Math.sin(q.yaw),x=p.x-q.x,z=p.z-q.z;return vec(c*x-s*z,p.y-q.y,s*x+c*z);}
function inside(p,r,margin=0){return p.x>=r.x0-margin-EPS&&p.x<=r.x1+margin+EPS&&p.z>=r.z0-margin-EPS&&p.z<=r.z1+margin+EPS;}
const layers={upper:1,lower:-1};
class NavWorld{
 constructor(){this.frames=new Map();this.surfaces=[];this.obstacles=[];this.anchors=new Map();this.actors=new Map();this.radius=.25;this.height=1.72;this.eye=1.59;this.stepHeight=.085;this.supportMargin=.07;this.speed=1.65;this.providerRefresh=[];this.grid=null;}
 frame(id,pose){this.frames.set(id,{id,pose});return this;}
 surface(id,frame,layer,rect,opts={}){this.surfaces.push({id,frame,layer,rect,...opts});return this;}
 obstacle(id,frame,layer,rect,opts={}){this.obstacles.push({id,frame,layer,rect,...opts});this.grid=null;return this;}
 anchor(id,frame,layer,pos,opts={}){this.anchors.set(id,{id,frame,layer,pos,...opts});return this;}
 clearPrefix(prefix){this.surfaces=this.surfaces.filter(x=>!x.id.startsWith(prefix));this.obstacles=this.obstacles.filter(x=>!x.id.startsWith(prefix));for(let k of this.anchors.keys())if(k.startsWith(prefix))this.anchors.delete(k);this.grid=null;this.providerRefresh=this.providerRefresh.filter(x=>x.id!==prefix);}
 active(x){return typeof x.enabled==='function'?!!x.enabled():x.enabled!==false;}
 rect(x){return typeof x.rect==='function'?x.rect():x.rect;}
 pos(x){return typeof x.pos==='function'?x.pos():x.pos;}
 world(a){return localToWorld(this.frames.get(a.frame),a.foot);}
 actor(id,frame,layer,foot,opts={}){if(!this.frames.has(frame)||!layers[layer])throw Error('Missing frame/layer');let a={id,frame,layer,foot:{...foot},yaw:0,pitch:0,radius:this.radius,height:this.height,eye:this.eye,hold:null,...opts};this.actors.set(id,a);return a;}
 support(world,layer,prefer,rad=this.supportMargin){let candidates=[];for(let s of this.surfaces){if(s.layer!==layer||!this.active(s))continue;let f=this.frames.get(s.frame),r=this.rect(s);if(!f||!r)continue;let p=worldToLocal(f,world),h=typeof s.y==='function'?s.y(p):s.y??r.y??p.y;if(Math.abs(p.y-h)>this.stepHeight+EPS)continue;candidates.push({s,f,r,p:vec(p.x,h,p.z)});}let center=candidates.filter(x=>inside(x.p,x.r)).sort((a,b)=>(b.s.frame===prefer)-(a.s.frame===prefer))[0];if(!center)return null;for(let [x,z] of [[rad,0],[-rad,0],[0,rad],[0,-rad]]){let q=vec(world.x+x,world.y,world.z+z);if(!candidates.some(k=>inside(worldToLocal(k.f,q),k.r)))return null;}return center;}
  refreshGeometry(){let dirty=false;for(let p of this.providerRefresh)dirty=p.refresh()||dirty;if(dirty)this.grid=null;}
 _makeGrid(){let grid=new Map();for(let o of this.obstacles){if(!this.active(o))continue;let r=this.rect(o);if(!r)continue;let key=o.layer+'|'+o.frame,g=grid.get(key);if(!g){g={frame:o.frame,layer:o.layer,cells:new Map()};grid.set(key,g);}let ix0=Math.floor(r.x0),ix1=Math.floor(r.x1),iz0=Math.floor(r.z0),iz1=Math.floor(r.z1);if((ix1-ix0+1)*(iz1-iz0+1)>1000){(g.global??=[]).push({o,r});continue;}for(let x=ix0;x<=ix1;x++)for(let z=iz0;z<=iz1;z++){let k=x+'|'+z,a=g.cells.get(k);if(!a){a=[];g.cells.set(k,a);}a.push({o,r});}}return this.grid=grid;}
 obstructed(world,layer,radius=this.radius,height=this.height,ignore=null,frameFilter=null){let sign=layers[layer],grid=this.grid||this._makeGrid();for(let g of grid.values()){if(g.layer!==layer||frameFilter&&(frameFilter!==g.frame&&!frameFilter?.includes?.(g.frame)))continue;let f=this.frames.get(g.frame);if(!f)continue;let p=worldToLocal(f,world),low=Math.min(p.y,p.y+sign*height),high=Math.max(p.y,p.y+sign*height);let seen=new Set();const query=(list)=>{for(let {o,r} of list||[]){if(seen.has(o)||o.id===ignore)continue;seen.add(o);let lo=r.y0??-Infinity,hi=r.y1??Infinity;if(high<=lo+EPS||low>=hi-EPS)continue;let dx=p.x-clamp(p.x,r.x0,r.x1),dz=p.z-clamp(p.z,r.z0,r.z1);if(dx*dx+dz*dz<radius*radius-EPS)return o.id;}return null;};let hit=query(g.global);if(hit)return hit;for(let x=Math.floor(p.x-radius);x<=Math.floor(p.x+radius);x++)for(let z=Math.floor(p.z-radius);z<=Math.floor(p.z+radius);z++){hit=query(g.cells.get(x+'|'+z));if(hit)return hit;}}return null;}
 
 move(id,dx,dz,dt,obstacleFrames=null){let a=this.actors.get(id);if(!a)return false;let length=Math.hypot(dx,dz);if(!Number.isFinite(length)||!Number.isFinite(dt)||length<=EPS||dt<=0)return false;let scale=Math.min(1,1/length)*this.speed*clamp(dt,0,.25);dx*=scale;dz*=scale;let n=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.035));let moved=false;for(let i=0;i<n;i++){let w=this.world(a);for(let d of [[dx/n,dz/n],[dx/n,0],[0,dz/n]]){if(Math.hypot(...d)<EPS)continue;let q=vec(w.x+d[0],w.y,w.z+d[1]),hit=this.support(q,a.layer,a.frame);if(!hit)continue;let p=localToWorld(this.frames.get(hit.s.frame),hit.p);if(this.obstructed(p,a.layer,a.radius,a.height,undefined,obstacleFrames))continue;if(this.actorCollision===true&&[...this.actors.values()].some(o=>{if(o===a||o.exited||o.layer!==a.layer)return false;const w=this.world(o),sg=layers[a.layer],lo=Math.min(p.y,p.y+sg*a.height),hi=Math.max(p.y,p.y+sg*a.height),ol=Math.min(w.y,w.y+sg*o.height),oh=Math.max(w.y,w.y+sg*o.height);return lo<oh-EPS&&hi>ol+EPS&&Math.hypot(p.x-w.x,p.z-w.z)<a.radius+o.radius-.005;}))continue;if(this.beforeMoveStep?.({actor:a,from:{frame:a.frame,layer:a.layer,foot:{...a.foot},world:w},to:{frame:hit.s.frame,layer:a.layer,foot:{...hit.p},world:p,surface:hit.s},step:i,total:n,dt:clamp(dt,0,.25)})===false)continue;if(a.frame!==hit.s.frame){a.yaw+=framePose(this.frames.get(a.frame)).yaw-framePose(this.frames.get(hit.s.frame)).yaw;}a.frame=hit.s.frame;a.foot=hit.p;moved=true;break;}}if(moved&&a.hold&&!this.inReach(id,a.hold))a.hold=null;return moved;}
 inReach(id,aid){let a=this.actors.get(id),b=this.anchors.get(aid);if(!a||!b||a.layer!==b.layer||!this.active(b))return false;let p=this.world(a),q=localToWorld(this.frames.get(b.frame),this.pos(b)),height=layers[a.layer]*(q.y-p.y);if(height<.30||height>1.90)return false;if(Math.hypot(p.x-q.x,p.z-q.z)>(b.radius??.78)+EPS)return false; // Ray between chest/hand and anchor must stay on its own side of glazing.
  let start=vec(p.x,p.y+layers[a.layer]*Math.min(1.24,height),p.z),dist=Math.hypot(start.x-q.x,start.y-q.y,start.z-q.z),n=Math.max(2,Math.ceil(dist/.045));for(let i=0;i<n;i++){let v=i/n,point=vec(start.x+(q.x-start.x)*v,start.y+(q.y-start.y)*v,start.z+(q.z-start.z)*v);if(this.obstructed(point,a.layer,.025,.025,b.ignoreObstacle))return false;}return true;}
 setHold(id,anchor,on){let a=this.actors.get(id);if(!a)return false;if(!on){a.hold=null;return true;}if(!this.inReach(id,anchor))return false;a.hold=anchor;return true;}
 clearHolds(){for(let a of this.actors.values())a.hold=null;}
 hasHold(id,anchor){let a=this.actors.get(id);if(!a||a.hold!==anchor)return false;if(!this.inReach(id,anchor)){a.hold=null;return false;}return true;}
}
class PhysicalAdapter{
 constructor(nav,api){this.nav=nav;this.api=api;this.windowSide='original';this.contexts={original:{selected:null,capture:null,pendingContact:null,token:''},mirror:{selected:null,capture:null,pendingContact:null,token:''}};
  for(const k of ['selected','capture','pendingContact','token'])Object.defineProperty(this,k,{get:()=>this.contexts[this.windowSide][k],set:v=>{this.contexts[this.windowSide][k]=v;}});
 }
 state(){return this.api.getState();}
 lock(st,w=this.windowSide){return this.api.game.windowLockRemaining?.(w,st)??(w==='original'?this.state().lockRemaining:0);}
 setSide(w){this.windowSide=w==='mirror'?'mirror':'original';}
 releaseContact(c){if(!c)return;for(const [id,handle] of [[c.sender,c.senderGrip],[c.receiver,c.receiverGrip]]){const a=this.nav.actors.get(id);if(a?.hold===handle)a.hold=null;}}
 resetAll(reason='mode_exit'){const formal=this.api.isFormal?.()===true;const before=this.windowSide;for(const w of ['original','mirror']){this.setSide(w);const p=this.pendingContact;if(p&&!formal)this.api.game.cancelPending?.(w,reason);this.releaseContact(p);this.releaseContact(this.capture);this.releaseContact(this.selected);this.pendingContact=this.capture=this.selected=null;this.token='';}this.setSide(before);this.nav.clearHolds();}
 valid(st,w=this.windowSide){let state=this.state();return !!state.docked&&!this.lock(st,w)&&!state.complete&&!state.failed&&!(w==='original'&&state.solved?.[st-1])&&!this.api.game.windowAttemptUsed?.(w,st,state.visit)&&Number(state.station)===Number(st);}
 sync(){let s=this.state(),w=this.windowSide,token=s.station+'|'+s.visit+'|'+!!s.docked+'|'+(this.lock(s.station,w)>0)+'|'+!!this.api.game.windowAttemptUsed?.(w,s.station,s.visit);if(token!==this.token){
  // Initial context creation must not drop another window's hold. Only release
  // the handles actually owned by this previous context on a rule boundary.
  if(this.token){this.releaseContact(this.selected);this.releaseContact(this.capture);this.releaseContact(this.pendingContact);if(this.pendingContact&&this.api.game.isPending?.(w,this.pendingContact.station))this.api.game.cancelPending?.(w,'window_boundary');this.selected=this.capture=this.pendingContact=null;}this.token=token;}
  if(this.capture&&!this.valid(this.capture.station,this.capture.side)){this.releaseContact(this.capture);this.capture=null;}
 }
 choose(cfg){if(this.api.isFormal?.()===true)return{ok:false,code:'formal_native_session_unconnected'};if(this.api.allowMirrorSeat?.()===false&&this.api.game?.variant==='v3'&&!globalThis.EP07V61CanonicalHost?.formalReady?.(cfg.station,this.state().visit))return{ok:false,code:'physical_evidence_unverified'};this.setSide(cfg.side);this.sync();if(!this.valid(cfg.station,cfg.side)||!this.nav.inReach(cfg.sender,cfg.selector))return{ok:false,code:'physical_selector'};let result=this.api.game.select(cfg.route,cfg.actor,cfg.side);if(result.ok)this.selected={...cfg};return result;}
 record(cfg){if(this.api.isFormal?.()===true)return{ok:false,code:'formal_native_session_unconnected'};this.setSide(cfg.side);this.sync();if(!this.valid(cfg.station,cfg.side)||!this.nav.inReach(cfg.sender,cfg.recorder))return{ok:false,code:'physical_recorder'};let sample=this.api.recordSample?.(cfg);if(!sample)return{ok:false,code:'no_recordable_event'};return this.api.game.record({...sample,side:cfg.side});}
 begin(cfg){if(this.api.isFormal?.()===true)return{ok:false,code:'formal_native_session_unconnected'};if(this.api.allowMirrorSeat?.()===false&&this.api.game?.variant==='v3'&&!globalThis.EP07V61CanonicalHost?.formalReady?.(cfg.station,this.state().visit))return{ok:false,code:'physical_evidence_unverified'};this.sync();let s=this.selected,a=this.nav.actors.get(cfg.sender);if(!a||!cfg.keyId||!(typeof this.api.keyHeld==='function'?this.api.keyHeld(a,cfg):a.keyId===cfg.keyId))return{ok:false,code:'physical_key_missing'};if(!s||!this.valid(cfg.station,cfg.side)||cfg.station!==s.station||cfg.sender!==s.sender||cfg.route!==s.route||cfg.side!==s.side)return{ok:false,code:'selection_required'};if(!this.nav.inReach(cfg.sender,cfg.slot)||!this.nav.hasHold(cfg.sender,cfg.senderGrip)||!this.nav.hasHold(cfg.receiver,cfg.receiverGrip))return{ok:false,code:'both_independent_grips'};this.capture={...cfg,progress:0};return{ok:true,code:'physical_capture_started'};}
 update(dt){if(this.api.isFormal?.()===true)return null;const before=this.windowSide;let result=null;for(const w of [before,before==='mirror'?'original':'mirror']){this.setSide(w);const r=this.updateWindow(dt);if(r&&!result)result=r;}this.setSide(before);return result;}
 updateWindow(dt){if(this.api.isFormal?.()===true)return null;this.sync();let p=this.pendingContact;if(p){if(!(this.api.game.isPending?.(p.side,p.station)??this.state().pending?.some(q=>q.side===p.side&&q.station===p.station))){this.pendingContact=null;}else if(!this.nav.hasHold(p.sender,p.senderGrip)||!this.nav.hasHold(p.receiver,p.receiverGrip)){this.pendingContact=null;this.api.onCapture?.(0,'returned',p.side);return this.api.game.cancelPending?.(p.side,'contact_lost');}}
 let c=this.capture;if(!c)return null;if(!this.nav.hasHold(c.sender,c.senderGrip)||!this.nav.hasHold(c.receiver,c.receiverGrip)||!this.nav.inReach(c.sender,c.slot)){this.capture=null;this.api.onCapture?.(0,'returned',c.side);return{ok:false,code:'returned_before_capture'};}c.progress+=Math.max(0,dt);let duration=c.mechanicalTravel??.48;this.api.onCapture?.(clamp(c.progress/duration,0,1),'travelling',c.side);if(c.progress<duration)return null;this.capture=null;
 const arr=v=>[v.x,v.y,v.z],a=this.nav.actors.get(c.sender),b=this.nav.actors.get(c.receiver),ag=this.nav.anchors.get(c.senderGrip),bg=this.nav.anchors.get(c.receiverGrip),A=arr(localToWorld(this.nav.frames.get(ag.frame),this.nav.pos(ag))),B=arr(localToWorld(this.nav.frames.get(bg.frame),this.nav.pos(bg)));
 let result=this.api.game.submit({senderId:a.id,receiverId:b.id,keyId:c.keyId,station:c.station,visit:this.state().visit,route:c.route,side:c.side,senderPosition:arr(this.nav.world(a)),receiverPosition:arr(this.nav.world(b)),senderGrip:A,receiverGrip:B,senderAnchor:A,receiverAnchor:B,senderHeld:true,receiverHeld:true,pushedFully:c.progress>=duration,keyHeld:typeof this.api.keyHeld==='function'?this.api.keyHeld(a,c):a.keyId===c.keyId,delay:c.delay??0});if(result.ok&&result.code==='processing')this.pendingContact=c;this.api.onCapture?.(result.ok?1:0,result.code,c.side);return result;}
 
 board(cfg){if(this.api.isFormal?.()===true)return{ok:false,code:'formal_native_session_unconnected'};let a=this.nav.actors.get(cfg.actorId);if(!a||!a.original||!this.api.isBoardedPhysical?.(a,cfg))return{ok:false,code:'physical_board_required'};return this.api.game.board({id:a.id,...cfg.contact,present:true,side:'original',mirror:false});}
}
// A controller is independent of the free camera. No DOM hookup runs until enter().
function install(api){let nav=api.nav||new NavWorld(),physical=new PhysicalAdapter(nav,api),camera=api.camera||api.cam,T=api.T||globalThis.THREE,canvas=api.renderer?.domElement,active=false,actor=null,keys=new Set(),drag=null,lastTouch=null;
 const focusWalkCanvas=()=>{if(!canvas)return;canvas.tabIndex=0;try{canvas.focus({preventScroll:true});}catch(_){canvas.focus?.();}};const msg=x=>api.toast?.(typeof x==='string'?x:x?.message||x?.code||'');let controller={nav,physical,active:false,get actor(){return actor;},enter(id){if(!nav.actors.has(id))return false;active=controller.active=true;actor=nav.actors.get(id);keys.clear();drag=null;api.onEnter?.(actor);focusWalkCanvas();controller.update(0);return true;},switchActor(id){if(!active||!nav.actors.has(id))return false;actor=nav.actors.get(id);keys.clear();focusWalkCanvas();controller.update(0);return true;},exit(){active=controller.active=false;keys.clear();drag=null;physical.resetAll('mode_exit');api.onExit?.();},look(dx,dy){if(!active||!actor)return;actor.yaw-=dx*.004*layers[actor.layer];actor.pitch=clamp(actor.pitch-dy*.004,-1.42,1.42);},setInput(k,on){if(on)keys.add(k);else keys.delete(k);},update(dt){if(!active||!actor||api.allowAction?.()===false)return;nav.refreshGeometry();let n=keys.has('KeyW')||keys.has('ArrowUp')?1:0;n-=keys.has('KeyS')||keys.has('ArrowDown')?1:0;let e=keys.has('KeyD')||keys.has('ArrowRight')?1:0;e-=keys.has('KeyA')||keys.has('ArrowLeft')?1:0;let s=layers[actor.layer],yaw=actor.yaw,worldYaw=yaw+framePose(nav.frames.get(actor.frame)).yaw,fx=Math.sin(worldYaw),fz=Math.cos(worldYaw),rx=-fz*s,rz=fx*s;nav.move(actor.id,fx*n+rx*e,fz*n+rz*e,dt);let p=nav.world(actor),pitch=actor.pitch,h=Math.cos(pitch);camera.position.set(p.x,p.y+s*actor.eye,p.z);camera.up.set(0,s,0);camera.lookAt(p.x+fx*h,p.y+s*actor.eye+s*Math.sin(pitch),p.z+fz*h);let res=physical.update(Math.min(.25,Math.max(0,dt)));if(res&&(!api.allowPrivateFeedback||api.allowPrivateFeedback()))msg(res);api.onActorPose?.(actor,p);},interact(){if(!active||!actor||api.allowAction?.()===false)return false;return api.onInteract?.(controller,actor)||false;},dispose(){controller.exit();for(let [target,type,fn,options] of listeners)target.removeEventListener(type,fn,options);}};
 let listeners=[];function listen(target,type,fn,options=true){if(!target)return;target.addEventListener(type,fn,options);listeners.push([target,type,fn,options]);}
 controller.followActorCamera=()=>{if(!controller.active||!actor)return false;const f=nav.frames.get(actor.frame);if(!f)return false;let p=nav.world(actor),s=layers[actor.layer],yaw=actor.yaw+framePose(f).yaw,pitch=actor.pitch,h=Math.cos(pitch);camera.position.set(p.x,p.y+s*actor.eye,p.z);camera.up.set(0,s,0);camera.lookAt(p.x+Math.sin(yaw)*h,p.y+s*actor.eye+s*Math.sin(pitch),p.z+Math.cos(yaw)*h);return true;};
 function consume(e){e.preventDefault();e.stopImmediatePropagation();}
 if(typeof document!=='undefined'){
 listen(document,'keydown',e=>{if(!active||e.target?.matches?.('input,select,textarea,[contenteditable=true]'))return;if(/^(Key[WASD]|Arrow(Up|Down|Left|Right))$/.test(e.code)){consume(e);keys.add(e.code);}else if(e.code==='KeyE'&&!e.repeat){consume(e);controller.interact();}else if(e.code==='Escape'){consume(e);controller.exit();}});listen(document,'click',e=>{if(!active)return;let b=e.target.closest?.('#walk,#walkInteract,#walkStep,#walkUp,#walkDown,#walkSubmit,#walkRecord,[data-move]');if(b)queueMicrotask(()=>{if(active)focusWalkCanvas();});},false);listen(document,'change',e=>{if(active&&e.target?.id==='walkRole')queueMicrotask(()=>{if(active)focusWalkCanvas();});},false);listen(document,'keyup',e=>{if(active&&keys.has(e.code)){consume(e);keys.delete(e.code);}});listen(globalThis,'blur',()=>{keys.clear();drag=null;api.onBlur?.();});listen(document,'visibilitychange',()=>{if(document.hidden){keys.clear();drag=null;api.onBlur?.();}});
 listen(canvas,'pointerdown',e=>{if(!active)return;consume(e);focusWalkCanvas();drag={id:e.pointerId,x:e.clientX,y:e.clientY};canvas.setPointerCapture?.(e.pointerId);});listen(canvas,'pointermove',e=>{if(!active||drag?.id!==e.pointerId)return;consume(e);controller.look(e.clientX-drag.x,e.clientY-drag.y);drag.x=e.clientX;drag.y=e.clientY;api.onInput?.();});listen(canvas,'pointerup',e=>{if(!active)return;consume(e);drag=null;});listen(canvas,'pointercancel',()=>{drag=null;keys.clear();});listen(canvas,'wheel',e=>{if(active)consume(e);},{capture:true,passive:false});listen(canvas,'dblclick',e=>{if(active)consume(e);});
 }return controller;
}
// Direct scene adapters. Geometry providers remain authoritative; no inferred walkable floor
// over the ocean and no broad AABB of a whole building. IDs are stable across redraws.
function threePose(o){return ()=>({x:o.position.x,y:o.position.y,z:o.position.z,yaw:o.rotation.y});}
function surfaceRect(d){const r=d?.rect||d||{};return {x0:r.x0??r.xMin,x1:r.x1??r.xMax,z0:r.z0??r.zMin,z1:r.z1??r.zMax,y0:r.y0??r.yMin,y1:r.y1??r.yMax,y:r.y??d?.y};}
function bindGeometry(nav,{id,object,provider}){nav.frame(id,threePose(object));let prefix=id+':';nav.clearPrefix(prefix);
 let getterS=provider.getWalkSurfaces?.bind(provider),getterO=provider.getWalkObstacles?.bind(provider),data={Surface:getterS?.()||[],Obstacle:getterO?.()||[]};
 for(let kind of ['Surface','Obstacle'])for(let i=0;i<data[kind].length;i++){let d=data[kind][i],key=d.id+'-'+(d.face||d.layer||'upper')+'-'+i,face=(d.layer||d.face)==='B'||(d.layer||d.face)==='lower'?'lower':'upper',get=()=>data[kind][i];let opts={enabled:()=>!!get()&&get().active!==false};if(kind==='Surface')opts.y=()=>{const q=get();return q?.y??q?.rect?.y;};nav[kind.toLowerCase()](prefix+key,id,face,()=>{let q=get();return q?surfaceRect(q):null;},opts);}
 // Provider must preserve array order/count. Static registrations' identity does not depend on duplicate visual names.
 let lastGate=provider.anchors?.returnGateOpen,lastGeom=provider.anchors?.geometryRevision;nav.providerRefresh.push({id:prefix,refresh(){if(getterS)data.Surface=getterS();if(getterO&&(!provider.anchors||provider.anchors.returnGateOpen!==lastGate||provider.anchors.geometryRevision!==lastGeom)){data.Obstacle=getterO();lastGate=provider.anchors?.returnGateOpen;lastGeom=provider.anchors?.geometryRevision;return true;}return false;}});
 return nav;
}
 function bindObjectAnchor(nav,id,frameId,layer,obj,frameObject,opts={}){if(!obj)return nav;return nav.anchor(id,frameId,layer,()=>{if(Array.isArray(obj))return vec(...obj);let p=obj.getWorldPosition(obj.position.clone());if(frameObject){frameObject.worldToLocal(p);return vec(p.x,p.y,p.z);}return vec(p.x,p.y,p.z);},opts);}
/* The actual private cell is constructed after the ship provider. Register
 * each native structural panel independently, including the existing moving
 * entry leaf. Rectangles are measured from axis-aligned physical box meshes,
 * in the same rigid ship datum; no fictitious enclosure or gate state.
 * Visual face culling is not permission for a player to enter solid steel. */
function bindDarkboxCell(T,nav,ship,darkbox,layer){
 const cell=darkbox?.parts?.cell,room=cell?.room,leaf=cell?.entryLeaf;
 if(!T||!nav||!ship||!room||!leaf||!layers[layer])return null;
 const prefix='darkbox-cell-live:'+layer+':';nav.clearPrefix(prefix);
 const actual=[],names=/^window_cell_(?:opaque_shoulder_partition|opaque_ceiling|entry_return_baffle|entry_header|slider_header|door_panel)$/;
 const inLeaf=o=>{for(let q=o;q&&q!==room;q=q.parent)if(q===leaf)return true;return false;};
 room.traverse(o=>{if(!o.isMesh||!o.geometry?.attributes?.position||!names.test(o.name)&&!inLeaf(o))return;if(!o.geometry.boundingBox)o.geometry.computeBoundingBox();actual.push({o,rect:null});});
 const inv=new T.Matrix4(),mat=new T.Matrix4(),b=new T.Box3();
 function recalc(){
  ship.updateWorldMatrix(true,false);room.updateWorldMatrix(true,true);inv.copy(ship.matrixWorld).invert();let changed=false;
  for(const r of actual){const o=r.o;mat.multiplyMatrices(inv,o.matrixWorld);b.copy(o.geometry.boundingBox).applyMatrix4(mat);
   const next={x0:b.min.x,x1:b.max.x,z0:b.min.z,z1:b.max.z,y0:b.min.y,y1:b.max.y};
   if(!r.rect||Object.keys(next).some(k=>Math.abs(next[k]-r.rect[k])>1e-6)){r.rect=next;changed=true;}
  }
  return changed;
 }
 recalc();for(let i=0;i<actual.length;i++){const r=actual[i];nav.obstacle(prefix+i+':'+r.o.name,'ship',layer,()=>r.rect);}
 nav.providerRefresh.push({id:prefix,refresh:recalc});
 return {actual,recalc};
}
function bindStation(nav,station,recipientGrips=null,ship=null){if(!station?.m||!station.mg)return nav;let p='station'+station.id;bindGeometry(nav,{id:p,object:station.mg,provider:station.m});let a=station.m.anchors;for(let layer of ['upper','lower'])for(let side of ['Original','Mirror'])for(let type of ['Grip','Sender']){let k=layer+side+type,actual=type==='Grip'?recipientGrips?.get(layer,side.toLowerCase())?.anchor:null;if(actual&&ship)bindObjectAnchor(nav,p+':'+k,'ship',layer,actual,ship,{radius:.78});else bindObjectAnchor(nav,p+':'+k,p,layer,a[k],station.mg,{radius:.78});}return nav;}
function bindIslandProvider(nav,entry){const provider=entry?.provider||entry?.walkProvider,object=entry?.object||entry?.group;if(!provider||!object)return nav;const id=entry.id||('island'+provider.station+provider.face);bindGeometry(nav,{id,object,provider});return nav;}
// EP07 V2 project adapter. This is a local station playable interaction, not a full
// six-character navigated campaign. Mount once, then explicitly enter each new visit.
function mountProject(api){
 const ship=api.ship,shipObj=api.shipObj,st=api.st,darkboxes=api.darkboxes||[],T=api.T||globalThis.THREE;if(!ship||!shipObj||!st||!T)throw Error('walk: missing project geometry');
 const nav=new NavWorld();bindGeometry(nav,{id:'ship',object:ship,provider:shipObj});let stationBindings=new Set(),scenarioToken='',roles={},chosen=null,side='original',terminal=false,whiteTerminal=false,whiteBoarding=null,whiteLab=false,rosterEpoch=null;
 const notify=m=>api.toast?.(typeof m==='string'?m:m?.message||m?.code||'');
 const get=()=>api.getState(),pack=v=>vec(v.x,v.y,v.z);
 function darkBind(layer,obj){if(!obj)return;let prefix='dark:'+layer+':';for(let [name,a] of Object.entries(obj.anchors||{}))bindObjectAnchor(nav,prefix+name,'ship',layer,a,ship,{radius:.82});let hand=obj.parts?.handles?.[1]?.getObjectByName('grip_1');bindObjectAnchor(nav,prefix+'senderGrip','ship',layer,hand,ship,{radius:.80});
  // Actual top surface only; controls and table legs aren't blanket solid boxes.
  let desk=obj.group.getObjectByName('continuous_steel_counter'),top=desk?.children.find(o=>o.isMesh&&o.geometry.type==='ExtrudeGeometry');if(top){ship.updateMatrixWorld(true);let bb=new T.Box3().setFromObject(top),inv=new T.Matrix4().copy(ship.matrixWorld).invert(); // transform each local mesh bbox, not a rotated world AABB
    top.geometry.computeBoundingBox();bb.copy(top.geometry.boundingBox).applyMatrix4(new T.Matrix4().multiplyMatrices(inv,top.matrixWorld));nav.obstacle(prefix+'desk','ship',layer,{x0:bb.min.x,x1:bb.max.x,z0:bb.min.z,z1:bb.max.z,y0:bb.min.y,y1:bb.max.y});}
 }
 darkBind('upper',darkboxes[0]);darkBind('lower',darkboxes[1]);
 bindDarkboxCell(T,nav,ship,darkboxes[0],'upper');bindDarkboxCell(T,nav,ship,darkboxes[1],'lower');
 // Production A22.08 rod: reserve a measured upper collision envelope for all
 // hinge angles, install lazily with station6, invalidate grid on visibility.
 const paperRodOn=()=>!!ship.getObjectByName('A22.08 independent window paper return rod')?.visible;
 let paperRodWas=paperRodOn();
 nav.obstacle('independent-paper-return-rod','ship','upper',{x0:-1.05,x1:-.78,y0:2.13,y1:2.70,z0:6.16,z1:6.674},{enabled:paperRodOn});
 nav.providerRefresh.push({id:'paper-return-visible',refresh(){let p=paperRodOn();if(p===paperRodWas)return false;paperRodWas=p;return true;}});

 const pids=['aye','zhou','cheng','ji','chen','lin'],pairs=[['chen','aye'],['zhou','cheng'],['aye','zhou'],['lin','chen'],['cheng','ji'],['ji','lin']];
 const resolve=(who,win)=> (win==='mirror'?'mirror:':'orig:')+who;
 const actorEye=id=>{const e=api.actorProfile?.(id)?.eye;return Number.isFinite(e)&&e>1.2&&e<1.8?e:nav.eye;};
 const actorHeight=id=>{const h=api.actorProfile?.(id)?.height;return Number.isFinite(h)&&h>1.4&&h<2?h:nav.height;};
 const senderLayer=w=>formal()?nav.actors.get(roles[w])?.layer:api.game.senderWindowLayer?.(w,get().station,get().visit)??(w==='mirror'?'lower':'upper');
 const circuit=w=>senderLayer(w)==='lower'?'Mirror':'Original';
 const formal=()=>api.isFormal?.()===true;let roster=null,preparation=0;
 function seedRoster(){if(!formal()||get().elapsed!==0||roster)return false;let actors=new Map(),rigs=new Map(),old=nav.actors;nav.actors=actors;
  try{const opening=api.consumeFormalOpening?.();if(!opening||opening.physicallyCertified!==true||opening.prepared!==true||!(opening.actors instanceof Map)||opening.actors.size!==12)throw Error('verified native opening roster required');
   // Take ownership of the SAME actor records and rigs from the committed
   // opening, not twelve new actors at answer-dependent positions.
   actors=opening.actors;nav.actors=actors;nav.refreshGeometry();
   for(let name of pids)for(let side of ['original','mirror']){const id=resolve(name,side),a=actors.get(id),rig=api.formalRigFor?.(id);if(!a||a.id!==id||a.frame!=='ship'||!layers[a.layer]||a.original!==(side==='original')||!rig||rig.name!==id||opening.rigs?.get(id)!==rig)throw Error('native actor/rig mismatch '+id);const p=nav.world(a),q=rig.getWorldPosition(new T.Vector3());if(Math.hypot(p.x-q.x,p.y-q.y,p.z-q.z)>.02||!nav.support(p,a.layer,a.frame)||nav.obstructed(p,a.layer,a.radius,a.height)||api.formalBodyCertificate?.(a,rig)?.collisionFree!==true)throw Error('unproven initial actor pose '+id);rigs.set(id,rig);}
   if(new Set(actors.values()).size!==12||new Set([...rigs.values()].map(r=>r.uuid)).size!==12)throw Error('duplicate native actor or rig');
   for(const id of pids)if(actors.get('orig:'+id).layer===actors.get('mirror:'+id).layer)throw Error('both counterparts on same face');
   roster={actors,rigs};nav.actorCollision=true;rosterEpoch=api.getEpoch?.()??null;preparation=0;return true;
  }catch(e){nav.actors=old;notify(e.message);return false;}
 }
 function formalAssign(n,visit){const [sender,receiver]=pairs[n-1];roles.original=resolve(sender,'original');roles.mirror=resolve(sender,'mirror');roles.sender=roles[side];delete roles.upper;delete roles.lower;
  for(const w of ['original','mirror']){const id=resolve(receiver,w),a=nav.actors.get(id);if(!a||!layers[a.layer]||roles[a.layer]){delete roles.upper;delete roles.lower;return false;}roles[a.layer]=id;}return true;}
 function ensureStation(){let s=get(),n=+s.station,station=st[n-1];if(!station?.m){api.loadStation?.(n);station=st[n-1];}if(!station?.m)return false;if(!stationBindings.has(n)){bindStation(nav,station,api.recipientGrips,ship);stationBindings.add(n);}let token=n+'|'+s.visit;if(token===scenarioToken)return true;
  if(formal()){if(!roster&&!seedRoster())return false;nav.actors=roster.actors;rosterEpoch=api.getEpoch?.()??null;scenarioToken=token;chosen=null;roles={};if(!formalAssign(n,s.visit))return false;nav.refreshGeometry();api.onRoles?.(getRoles().map(({key,label})=>({key,label})));return true;}
  if(controller.active)controller.exit();scenarioToken=token;chosen=null;roles={};nav.actors=new Map();rosterEpoch=api.getEpoch?.()??null;let [sender,receiver]=pairs[n-1],correct=s.correctRoute==='up'?'upper':'lower';
  for(const w of ['original','mirror']){let sideLayer=senderLayer(w),room=shipObj.anchors?.[sideLayer==='upper'?'candidateUpper':'candidateLower']?.[pids.indexOf(sender)];if(!room)throw Error('missing candidate room');
   let id=resolve(sender,w),a=nav.actor(id,'ship',sideLayer,vec(...room),{original:w==='original',keyId:(w==='mirror'?'MK':'K')+n,eye:actorEye(id)});a.yaw=Math.PI/2;roles[w]=id;}
  roles.sender=roles[side];
  // Two distinct receivers shared across the two actual grips; each person can
  // hold only one anchor at once. Changing control does not clone or move them.
  for(let layer of ['upper','lower']){let who=resolve(receiver,layer===correct?'original':'mirror'),y=layer==='upper'?1.25:-2.45,x=circuit(side)==='Mirror'?.45:-.45;let b=nav.actor(who,'station'+n,layer,vec(x,y,20.6),{original:layer===correct,eye:actorEye(who)});b.yaw=Math.PI;roles[layer]=who;}
  nav.refreshGeometry();api.onRoles?.(getRoles().map(({key,label})=>({key,label})));return true;
 }
 function getRoles(){if(formal()&&!terminal){const map=[{key:'sender',label:'当前发件人',id:roles.sender},{key:'upper',label:'实际正面收件人',id:roles.upper},{key:'lower',label:'实际倒面收件人',id:roles.lower}].filter(r=>r.id);for(const id of pids)for(const w of ['original','mirror']){const k=resolve(id,w),a=nav.actors.get(k);if(a&&!map.some(r=>r.id===k))map.push({key:k,label:({aye:'阿野',zhou:'周之之',cheng:'程希',ji:'纪衡',chen:'陈默',lin:'林序'})[id]+' · '+(w==='original'?'原身':'镜像')+' · '+(a.layer==='upper'?'正面':'倒面'),id:k});}return map;}if(terminal)return pids.map((key,i)=>({key,label:['阿野','周之之','程希','纪衡','陈默','林序'][i]+(whiteTerminal?(get().boarded?.includes(key)?(nav.actors.get('orig:'+key)?.frame==='white'?' · 已登白船':' · 已验收，当前未在白船'):''):(nav.actors.get('orig:'+key)?.exited?' · 已越界':'')),id:'orig:'+key}));return [{key:'sender',label:'发件人·船内候验房',id:roles.sender},{key:'upper',label:formal()&&nav.actors.get(roles.upper)?.layer!=='upper'?'候验人 A':'上桥候验人',id:roles.upper},{key:'lower',label:formal()&&nav.actors.get(roles.lower)?.layer!=='lower'?'候验人 B':'下桥候验人',id:roles.lower}].filter(x=>x.id);}
 const stationPrefix=()=> 'station'+get().station+':';
 function config(route=chosen){let s=get(),layer=route==='up'?'upper':'lower',a=nav.actors.get(roles.sender);if(!a||!route||formal()&&(preparation>0||a.layer!==senderLayer(side)||a.frame!=="ship"))return null;let prefix='dark:'+a.layer+':',caseSide=circuit(side);return {station:s.station,sender:a.id,receiver:roles[layer],actor:a.id.split(':')[1],side,route,keyId:formal()?(side==="mirror"?"MK":"K")+s.station:a.keyId,selector:prefix+'selector',slot:prefix+'keySlot',recorder:prefix+'recorder',senderGrip:prefix+'senderGrip',receiverGrip:stationPrefix()+layer+caseSide+'Grip',mechanicalTravel:.48,delay:1};}
 const controller=install({...api,keyHeld:(a,cfg)=>formal()?api.formalKeyHeld?.(a,cfg)===true:(typeof api.keyHeld==="function"?api.keyHeld(a,cfg):a.keyId===cfg.keyId),allowAction:()=>!(formal()&&preparation>0)&&(formal()?api.allowFormalMovement?.()===true:api.allowAction?.()!==false),camera:api.camera||api.cam,nav,onInteract(c,a){
  if(terminal)return notify(whiteTerminal?'沿实际蓝侧门、跳板、白船舷门步行。踏实白甲板才由规则验收。':'沿真实回程门向船尾侧越过边界，不需要交互键。'),false;let stn=get();if(formal()&&api.allowAction?.()!==true)return false;if(!stn.docked)return notify('需在靠泊班次完成交付。'),false;
  if(a.id===roles.sender){let q=config(chosen||'up');if(!q)return false;if(nav.inReach(a.id,q.senderGrip)){let holds=nav.hasHold(a.id,q.senderGrip);nav.setHold(a.id,q.senderGrip,!holds);notify(holds?'发件人松柄':'发件人保持握柄，可切换另一角色到实际握柄。');return true;}return notify('请走到实际控制台握柄旁。'),false;}
  if(formal()&&a.id!==roles.upper&&a.id!==roles.lower)return false;let layer=a.id===roles.upper?'upper':'lower',grip=stationPrefix()+layer +circuit(side)+'Grip';if(!nav.inReach(a.id,grip))return notify('请走到实际交接窗对应握柄，不可远程握持。'),false;let hold=nav.hasHold(a.id,grip);nav.setHold(a.id,grip,!hold);notify(hold?'收件人松柄':'该角色保持握柄，可切回发件人。');return true;
 }});
 const origUpdate=controller.update,origEnter=controller.enter,origExit=controller.exit;
 controller.startFormalRoster=()=>{if(!formal()||get().elapsed!==0||roster)return false;if(controller.active)origExit();roster=null;scenarioToken='';nav.actors=new Map();return seedRoster();};
 controller.consumePreparation=(dt)=>{if(!formal()||preparation<=0)return dt;let consumed=Math.min(preparation,Math.max(0,dt));preparation=Math.max(0,Math.round((preparation-consumed)*1e6)/1e6);return Math.max(0,dt-consumed);};
 controller.preparationRemaining=()=>preparation;
 controller.refreshPhysicalRoles=()=>{if(!formal()||!roster)return false;const s=get(),r=formalAssign(s.station,s.visit);api.onRoles?.(controller.getRoles());return r;};
 controller.formalRosterSnapshot=()=>roster?{count:roster.actors.size,allSame:[...roster.actors].every(([id,a])=>nav.actors.get(id)===a&&roster.rigs.get(id)?.name===id&&api.formalRigFor?.(id)===roster.rigs.get(id)),rigUUIDs:[...roster.rigs.values()].map(r=>r.uuid)}:null;
 controller.playerSeat=()=>!controller.active?'inactive':terminal?'terminal':controller.actor?.id===roles.sender?'sender':'receiver';
 controller.resetSeatSide=(next='original')=>{if(controller.active)return false;side=next==='mirror'?'mirror':'original';controller.physical.setSide(side);chosen=null;scenarioToken='';return true;};
 controller.getRoles=()=>getRoles().map(({key,label})=>({key,label}));controller.getScenario=()=>({station:get().station,visit:get().visit,roles:controller.getRoles(),selected:chosen,scope:terminal?(whiteTerminal?(whiteLab?'白船·非计分正式历史的独立实走样板':'V6.1白船·实际原人连续登船'): '正文终局·六原人真实越界（不连续承接前段角色动线）'):'单站真实交互验证，不含完整六人跑图'});
 controller.enter=(role='sender')=>{if(whiteTerminal){notify('白船终局原身位置保留，请从终局入口继续。');return false;}if(api.allowMirrorSeat?.()===false&&!['sender','upper','lower'].includes(role)&&!(formal()&&api.allowFormalActorControl?.(role)===true))return false;if(terminal){origExit();terminal=false;whiteTerminal=false;}if(!controller.active)scenarioToken='';if(!ensureStation())return false;let id=roles[role]||role;if(!nav.actors.has(id))return false;return origEnter(id);};
 controller.switchRole=(role)=>{if(terminal)return controller.switchTerminalRole(role);if(api.allowMirrorSeat?.()===false&&!['sender','upper','lower'].includes(role)&&!(formal()&&api.allowFormalActorControl?.(role)===true))return false;if(!ensureStation())return false;let id=roles[role]||role;return controller.active?controller.switchActor(id):controller.enter(id);};
 controller.setSide=(next)=>{if(terminal||(next==='mirror'&&api.allowMirrorSeat?.()===false))return false;side=next==='mirror'?'mirror':'original';controller.physical.setSide(side);if(!ensureStation())return false;roles.sender=roles[side];chosen=controller.physical.selected?.route??null;api.onRoles?.(controller.getRoles());return controller.active?controller.switchActor(roles.sender):true;};
 controller.select=(route)=>{if(terminal||formal()&&preparation>0)return false;if(api.allowAction?.()===false)return false;if(api.allowMirrorSeat?.()===false&&api.game?.variant==='v3'&&!globalThis.EP07V61CanonicalHost?.formalReady?.(get().station,get().visit)){notify('此站真实暗箱物证链未验，正式不计分。');return false;}if(!controller.active||controller.actor?.id!==roles.sender){notify('先让船内发件人走到真实拨杆。');return false;}let cfg=config(route),r=cfg&&controller.physical.choose(cfg);if(r?.ok)chosen=route;notify(r?.ok?'已拨选路线；请分别到位握住两端。':r||'未到达拨杆');return !!r?.ok;};
 controller.record=()=>{if(terminal||formal()&&preparation>0)return false;if(api.allowAction?.()===false)return false;if(!controller.active||controller.actor?.id!==roles.sender){notify('先让发件人走到录音台。');return false;}let cfg=config(chosen||'up'),r=controller.physical.record(cfg);notify(r);return r?.ok;};
 controller.submit=()=>{if(terminal||formal()&&preparation>0)return false;if(api.allowAction?.()===false)return false;if(api.allowMirrorSeat?.()===false&&api.game?.variant==='v3'&&!globalThis.EP07V61CanonicalHost?.formalReady?.(get().station,get().visit)){notify('此站真实暗箱物证链未验，正式不计分。');return false;}if(!controller.active||controller.actor?.id!==roles.sender){notify('需由发件人亲自送钥。');return false;}let cfg=config(),r=cfg&&controller.physical.begin(cfg);notify(r?.ok?'双端真实接触，钥匙开始进入滑座':r||'请先拨选路线。');return !!r?.ok;};
 // White ship terminal adapter delegates physical motion to actual triangles.
 // Existing formal actor objects are never created/reset/repositioned here.
 const originalMove=nav.move.bind(nav);
 nav.move=(id,dx,dz,dt)=>whiteTerminal?!!whiteBoarding?.move(id,dx,dz,dt)?.ok:originalMove(id,dx,dz,dt);
 controller.attachWhiteBoarding=adapter=>{if(!adapter?.move||!adapter?.validateActor)throw Error('actual white boarding adapter required');whiteBoarding=adapter;return true;};
 controller.resetWorldScope=()=>{if(controller.active)origExit();terminal=whiteTerminal=whiteLab=false;scenarioToken='';chosen=null;roles={};nav.actorCollision=false;nav.actors=new Map();rosterEpoch=null;roster=null;preparation=0;};
 controller.whiteStatus=()=>{
  const s=get(),scope=api.getScope?.()??'formal',keys=!!s.solved?.every(Boolean),connected=whiteBoarding?.connected===true;
  if(s.variant!=='v3'||!keys||s.complete||s.failed||!connected)return {ready:false,keys,connected,reason:'requires_six_keys_and_connected_true_white'};
  if(rosterEpoch!== (api.getEpoch?.()??null)||formal()&&(!roster||nav.actors!==roster.actors||!controller.formalRosterSnapshot()?.allSame))return{ready:false,keys,connected,reason:'no_current_scope_roster'};
  const unavailable=[];
  // Cheap eligibility first: don't construct a 270k-triangle navigation
  // grid on every HUD update while prior roles are still stranded.
  for(const k of pids){let a=nav.actors.get('orig:'+k);if(!a?.original||a.layer!=='upper'||!['ship','blue','gangway','white'].includes(a.frame)||!nav.frames.has(a.frame))unavailable.push({id:k,reason:'missing_physical_upper_body'});else if(a.frame==='white'&&!s.boarded?.includes(k))unavailable.push({id:k,reason:'board_state_frame_mismatch'});}
  if(!unavailable.length)for(const k of pids){let p=whiteBoarding.validateActor(nav.actors.get('orig:'+k));if(!p.ok)unavailable.push({id:k,reason:p.reason});}
  return{ready:!unavailable.length,keys,connected,unavailable,reason:unavailable.length?'physical_roster_incomplete':null,scope};
 };
 controller.prepareWhiteLab=()=>{
  // Independent explicit lab only. Never uses director state to score formal
  // or to skip physical steps. A formal call cannot initialize these bodies.
  if(api.getScope?.()!=='lab')return false;
  const s=get();if(s.variant!=='v3'||!s.solved?.every(Boolean)||s.boarded?.length||!whiteBoarding?.connected)return false;
  if(controller.active)origExit();nav.actors.clear();rosterEpoch=api.getEpoch?.()??null;
  for(const [i,k] of pids.entries()){let room=shipObj.anchors.candidateUpper[i];let a=nav.actor('orig:'+k,'ship','upper',vec(...room),{original:true,eye:actorEye(k),height:actorHeight(k)});a.yaw=Math.PI/2;}
  const status=controller.whiteStatus();if(!status.ready){nav.actors.clear();rosterEpoch=null;return false;}whiteLab=true;return true;
 };
 controller.enterWhiteTerminal=(role=null)=>{
  const status=controller.whiteStatus();if(!status.ready){notify(status.keys&&status.connected?'六钥和白船已就绪，但六原身当前真实位置/连续前史不足；未允许传送或正式计分。':'须六钥齐且实际跳板支撑连通。');return false;}
  if(controller.active)origExit();terminal=whiteTerminal=true;whiteLab=api.getScope?.()==='lab';chosen=null;roles={};
  for(const k of pids){let a=nav.actors.get('orig:'+k);a.height=actorHeight(k);a.eye=actorEye(k);}nav.clearHolds();controller.physical.resetAll('white_terminal');
  api.onRoles?.(controller.getRoles());let first=role||pids.find(k=>!get().boarded?.includes(k));
  return !!first&&controller.switchTerminalRole(first);
 };
 controller.isWhiteTerminal=()=>whiteTerminal;
 controller.hasWhiteRoster=()=>whiteTerminal&&nav.actors.size>=6;
 controller.whiteAboardCount=()=>pids.filter(k=>nav.actors.get('orig:'+k)?.frame==='white'&&get().boarded?.includes(k)).length;
 // Terminal crossing uses the physical return deck inside the earlier written variant.
 // V3's different white boat must never be approximated by this doorway.
 controller.enterTerminal=(role=null)=>{let s=get();if(s.variant!=='text'){notify('此实走终局只用于飞书正文归途舷门；V3白船不使用此通道。');return false;}if(!s.solved?.every(Boolean)||s.failed){notify('六钥齐且正文任务未失败，才能进入归途实走验收。');return false;}
  origExit();terminal=true;whiteTerminal=false;scenarioToken='';chosen=null;roles={};nav.actors.clear();for(let [i,key] of pids.entries()){let room=shipObj.anchors?.candidateUpper?.[i];if(!room)throw Error('missing terminal room');let a=nav.actor('orig:'+key,'ship','upper',vec(...room),{original:true,exited:s.crossed?.includes(key)===true});a.yaw=Math.PI/2;}
  nav.refreshGeometry();api.onRoles?.(controller.getRoles());let first=role||pids.find(k=>!nav.actors.get('orig:'+k)?.exited);if(!first){notify('六名原玩家已越界。');return false;}if(!controller.switchTerminalRole(first)){let next=pids.find(k=>!nav.actors.get('orig:'+k)?.exited);if(next)return controller.switchTerminalRole(next);return false;}return true;
 };
 controller.switchTerminalRole=(role)=>{if(!terminal)return false;let id=role?.startsWith('orig:')?role:'orig:'+role,a=nav.actors.get(id);if(!a||!a.original||a.exited){notify('该原玩家已越界或不可操控。');return false;}return controller.active?controller.switchActor(id):origEnter(id);};
 controller.isTerminal=()=>terminal;
 function detectTerminal(a,prev){let s=get();if(!prev||!a||a.exited||a.frame!=='ship'||a.layer!=='upper'||!a.original||s.variant!=='text'||!s.gateOpen||!s.solved?.every(Boolean))return false;
  const anchors=shipObj.anchors;if(!anchors?.terminalGateOpen||anchors.terminalDepartureOpen===false||!anchors.terminalLaneAnchors)return false;let p=a.foot,lane=null;
  for(let [i,b] of anchors.terminalLaneAnchors.entries()){const half=.425-a.radius;if(prev.x<b[0]&&p.x>=b[0]&&Math.abs(prev.z-b[2])<=half&&Math.abs(p.z-b[2])<=half&&Math.abs(p.y-b[1])<=.10){lane={i,at:vec(...b)};break;}}
  if(!lane||!nav.support(nav.world(a),'upper','ship')||nav.obstructed(nav.world(a),'upper',a.radius,a.height))return false;
  let f=nav.frames.get('ship'),to=v=>{let w=localToWorld(f,v);return [w.x,w.y,w.z];},anchor=to(lane.at),ahead=to(vec(lane.at.x+1,lane.at.y,lane.at.z)),normal=ahead.map((v,i)=>v-anchor[i]);let r=api.game.cross({id:a.id,position:to(p),previousPosition:to(prev),boardingAnchor:anchor,crossingNormal:normal,side:'original',present:true,lane:lane.i});if(!r.ok){notify(r);return false;}a.exited=true;nav.clearHolds();shipObj.animation?.setTerminalState?.(get());notify(r);api.onRoles?.(controller.getRoles());api.onTerminalCross?.(a,r);return true;
 }
 controller.update=(dt)=>{if(!controller.active)return;if(terminal){let a=controller.actor;if(!a||a.exited)return;if(whiteTerminal){let before=get().boardedCount;origUpdate(dt);if(get().boardedCount!==before){api.onRoles?.(controller.getRoles());notify(get().complete?'六名原身实际登船，规则停止。':'该原身已踏上白船，请移开入口再切换角色。');}return;}let prev={...a.foot};origUpdate(dt);detectTerminal(a,prev);return;}let s=get(),token=s.station+'|'+s.visit;if(token!==scenarioToken){if(!formal()){origExit();notify('下一班靠泊：本单站验证结束，重新进入该班。');return;}if(!ensureStation())return;controller.physical.resetAll('station_boundary');if(!nav.actors.has(controller.actor?.id))return;}if(formal()&&preparation>0){controller.followActorCamera?.();return;}origUpdate(dt);};
 
 controller.enterSingleStation=controller.enter;controller.exit=()=>{origExit();if(!whiteTerminal)terminal=false;};
 return controller;
}
return {NavWorld,PhysicalAdapter,install,localToWorld,worldToLocal,vec,bindGeometry,bindIslandProvider,bindObjectAnchor,bindDarkboxCell,bindStation,mountProject};});
