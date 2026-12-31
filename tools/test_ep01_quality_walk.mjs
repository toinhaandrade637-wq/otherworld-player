/* EP01 quality acceptance at the ordinary portal entry. This is an actual
 * browser test, not a mocked clock/renderer or an actor-contact certification.
 * Route setup uses the existing public studio commands and true swept walk;
 * the actual header menu is clicked for every quality change.
 */
const check=(ok,reason)=>{if(!ok)throw Error(reason)};
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const finite=a=>Array.isArray(a)&&a.every(Number.isFinite);
const near=(a,b,tol=1e-8)=>finite(a)&&finite(b)&&a.length===b.length&&a.every((x,i)=>Math.abs(x-b[i])<=tol);
const distance=(a,b)=>Math.hypot(...a.map((x,i)=>x-b[i]));
const ruleWithoutClock=({elapsed,remaining,clock,...rule})=>rule;
function orientationSame(a,b){return near(a,b)||near(a,b.map(v=>-v))}
function expectClock(before,after,live,label){
  check(before.rule.phase===after.rule.phase,label+'：规则阶段改变');
  if(!live){
    check(same(before.rule,after.rule),label+'：静止导演规则状态改变');
    return;
  }
  check(before.rule.phase==='running'&&after.rule.phase==='running',label+'：实体游戏未正常开钟');
  check(same(ruleWithoutClock(before.rule),ruleWithoutClock(after.rule)),label+'：主钟外游戏规则改变');
  const advanced=after.rule.elapsed-before.rule.elapsed,wall=(after.frameTimestamp-before.frameTimestamp)/1000;
  // The production live loop uses the rAF timestamp and actual elapsed time.
  // No time is injected by the test. Compare *that* clock, not formatted seconds.
  check(wall>0&&advanced>0&&Math.abs(advanced-wall)<.035,label+'：实体主钟与真实帧时间不符');
  check(Math.abs(after.rule.remaining-Math.max(0,after.rule.limit-after.rule.elapsed))<1e-7,label+'：剩余时间不符');
  check(same(before.liveWitness,after.liveWitness),label+'：实体人物/道具/资源状态改变');
}
export function assertQualityTransition(before,after,{mode,live=false,walk=null,label='画质切换'}){
  check(before.instance===after.instance,label+'：场景实例改变');
  check(before.quality.mode!==mode&&after.quality.mode===mode,label+'：场景画质没有真正改变');
  check(after.frameNumber>before.frameNumber,label+'：画质切换后未实际绘制');
  check(after.quality.drawingBuffer.width>0&&after.quality.drawingBuffer.height>0,label+'：绘制缓冲无效');
  check(!same(before.quality.drawingBuffer,after.quality.drawingBuffer),label+'：实测绘制缓冲没有改变');
  check(before.activeCamera===after.activeCamera,label+'：机位编号改变');
  check(before.live===after.live&&after.live===live,label+'：导演/实体模式改变');
  check(before.running===after.running,label+'：播放/游戏运行状态改变');
  check(near(before.camera.position,after.camera.position),label+'：实际相机位置改变');
  check(orientationSame(before.camera.quaternion,after.camera.quaternion),label+'：实际相机方向改变');
  check(near(before.camera.lens,after.camera.lens),label+'：相机视角/近平面改变');
  check(before.walk.active===after.walk.active&&after.walk.active===!!walk,label+'：步行启用状态改变');
  if(walk){
    check(before.walk.mode===walk&&after.walk.mode===walk,label+'：步行人高/微观模式改变');
    check(!before.walk.moving&&!after.walk.moving&&!before.walk.locked&&!after.walk.locked,label+'：测试期间出现未停止的输入或鼠标锁定');
    check(near(before.walk.p,after.walk.p),label+'：实际脚点改变');
    check(near([before.walk.yaw,before.walk.pitch],[after.walk.yaw,after.walk.pitch]),label+'：实际步行朝向改变');
    check(near([before.walk.height,before.walk.radius,before.walk.speed],[after.walk.height,after.walk.radius,after.walk.speed]),label+'：步行参数改变');
    check(same(before.walk.observerRelocation,after.walk.observerRelocation),label+'：观察者被重新定位');
    check(near(after.walk.p,[after.camera.position[0],after.camera.position[2]]),label+'：实际相机与脚点脱节');
  }
  expectClock(before,after,live,label);
  return {label,mode,walk,live,from:before.quality,to:after.quality,
    p:after.walk.active?after.walk.p:null,heading:after.walk.active?[after.walk.yaw,after.walk.pitch]:null,
    camera:after.camera,activeCamera:after.activeCamera,phase:after.rule.phase,
    elapsedDelta:after.rule.elapsed-before.rule.elapsed,frameDelta:(after.frameTimestamp-before.frameTimestamp)/1000};
}
function clone(x){return JSON.parse(JSON.stringify(x))}
function witnessLive(ep){
  const q=ep.firstLive.state();
  // At the untouched local trial there are no queued commands or sustained
  // contacts. These live entities, identities and resources cannot just reset
  // to the same formatted clock/camera id.
  return clone({
    mode:q.mode,resource:q.resource,players:q.players,spool:q.spool,cat:q.cat,
    first:q.first,second:q.second,third:q.third,pod:q.pod,cloth:q.cloth,
    pending:q.pending,transfer:q.transfer,depositing:q.depositing,events:q.events,
    final:q.final,skill:q.skill,pawPressed:q.pawPressed,pawContactNow:q.pawContactNow
  });
}
export async function runEp01QualityWalk({w,f,d,scene,button,menu,choices,current,until}){
  const ep=f.EP01,frameNode=w.document.querySelector('[data-portal-frame]');
  check(ep?.ready&&f.EP01Boot?.firstFrameRendered&&!f.EP01Boot.firstDrawFailed,'EP01 尚无真实首帧');
  check(ep.walkView&&ep.camera&&ep.renderer?.domElement&&ep.graphicsQuality,'EP01 缺少实测接口');
  const renderer=ep.renderer,canvas=renderer.domElement,context=renderer.getContext(),timeOrigin=f.performance.timeOrigin,boot=f.EP01Boot,href=f.location.href;
  let lost=false,loaded=false;
  const markLoss=()=>{lost=true},markLoad=()=>{loaded=true};
  canvas.addEventListener('webglcontextlost',markLoss);frameNode.addEventListener('load',markLoad);
  const sameInstance=()=>{
    check(!loaded&&scene()===f&&w.document.querySelector('[data-portal-frame]')===frameNode&&
      f.document===d&&f.performance.timeOrigin===timeOrigin&&f.location.href===href&&
      f.EP01===ep&&f.EP01Boot===boot&&ep.renderer===renderer&&renderer.domElement===canvas&&
      renderer.getContext()===context&&!lost&&!context.isContextLost(),'EP01 页面、渲染实例或图形上下文更换');
    check(w.document.querySelectorAll('[data-portal-frame]').length===1,'EP01 存在多个活动场景');
    return true;
  };
  const proof={scope:'真实浏览器 · 同一制作台与EP01实例；仅验画质切换保持观察/主钟，不验材质品质、FPS、道具接触或整屋猫碰撞',transitions:[],routes:[]};
  function snap(frameTimestamp,live=false){
    sameInstance();
    const state=w.OWStudio.getState(),q=ep.graphicsQuality.state(),a=ep.walkView.state(),cam=ep.camera,rule=ep.getState();
    check(!!rule&&typeof rule.elapsed==='number'&&state.ready&&state.scene==='ep01','EP01 状态不可用');
    check(q.mode===state.graphicsQuality?.mode,'制作台与场景画质状态不同步');
    check(q.drawingBuffer?.width===canvas.width&&q.drawingBuffer?.height===canvas.height,'画质缓冲与真实画布不符');
    if(a.active){
      check(near(a.p,[cam.position.x,cam.position.z]),'实际脚点与相机不符');
      check(Math.abs(cam.position.y-f.EP01Story.floorHeight(a.p)-a.height)<1e-8,'实际眼高不符');
    }
    return {instance:1,frameTimestamp,frameNumber:renderer.info.render.frame,
      activeCamera:state.activeCamera,running:state.readout.running,
      quality:clone(q),walk:clone(a),live:!d.getElementById('liveBody').hidden,rule:clone(rule),
      liveWitness:live?witnessLive(ep):null,camera:{position:cam.position.toArray(),quaternion:cam.quaternion.toArray(),lens:[cam.fov,cam.near,cam.far,cam.aspect]}};
  }
  function onFrame(live=false){
    return new Promise((resolve,reject)=>{
      let request;const watchdog=setTimeout(()=>{f.cancelAnimationFrame(request);reject(Error('EP01 未返回真实动画帧'))},100000);
      request=f.requestAnimationFrame(ts=>{clearTimeout(watchdog);try{check(!d.hidden,'EP01 测试页不可见');resolve(snap(ts,live))}catch(e){reject(e)}});
    });
  }
  const old=current();
  check(/^ep01:quality:(auto|low|standard|high)$/.test(old||''),'EP01 缺少当前真实画质标记');
  const invoke=async(cmd)=>check(await w.OWStudio.invoke('ep01:'+cmd),'EP01 已公开操作失败：'+cmd);
  async function switchQuality(mode,{live=false,walk=null,label}){
    if(menu.hidden)button.click();
    await until(()=>{sameInstance();return !menu.hidden&&choices().some(x=>!x.disabled&&x.dataset.value==='ep01:quality:'+mode)},'EP01 目标画质菜单不可用');
    const before=await onFrame(live),item=choices().find(x=>x.dataset.value==='ep01:quality:'+mode&&!x.disabled);
    check(item&&before.quality.mode!==mode,'EP01 目标真实档位与起始档相同');
    item.click();await until(()=>{sameInstance();return menu.hidden&&current()==='ep01:quality:'+mode&&ep.graphicsQuality.state().mode===mode},'EP01 实际画质切换未完成');
    const after=await onFrame(live);
    proof.transitions.push(assertQualityTransition(before,after,{mode,live,walk,label}));
  }
  // Set a fixed low/standard starting pair for the walk checks. Switching to
  // Auto is not used for the strict size difference: its real adaptive ratio
  // can legitimately vary as the observer moves.
  async function selectInitialLow(){
    if(ep.graphicsQuality.state().mode==='low')return;
    if(menu.hidden)button.click();
    await until(()=>choices().some(x=>x.dataset.value==='ep01:quality:low'&&!x.disabled),'EP01 无流畅档位');
    choices().find(x=>x.dataset.value==='ep01:quality:low').click();
    await until(()=>menu.hidden&&current()==='ep01:quality:low'&&ep.graphicsQuality.state().mode==='low','EP01 初始流畅档未设置');
    await onFrame(false);
  }
  async function forward(label){
    const old=ep.walkView.state();
    check(old.active&&!old.moving, label+'：步行尚未开始或有按键活动');
    await invoke('walk:forward');
    const next=ep.walkView.state(),delta=[next.p[0]-old.p[0],next.p[1]-old.p[1]];
    check(distance(next.p,old.p)>1e-4&&delta[0]*Math.sin(old.yaw)-delta[1]*Math.cos(old.yaw)>1e-4,label+'：实际步行未沿当前朝向前进');
    return {from:old.p,to:next.p,yaw:old.yaw,metres:distance(next.p,old.p)};
  }
  async function walkPair(mode,live=false){
    const label=(live?'实体游戏':'导演')+(mode==='micro'?' · 3cm':' · 人高');
    check(await w.OWStudio.setCamera(mode==='human'?'hero':'desk'),label+'：原生机位不可用');
    await invoke(mode==='micro'?'walk:micro':'walk:start');
    const init=ep.walkView.state();
    check(init.active&&init.mode===mode,label+'：实际步行模式未进入');
    // Public look() drives the real camera; a non-zero heading/pitch change
    // means merely resetting to the original preset cannot accidentally pass.
    check(ep.walkView.look(.12,.06),label+'：实际转向失败');
    const turned=ep.walkView.state();
    check(Math.abs(turned.yaw-init.yaw)>.10&&Math.abs(turned.pitch-init.pitch)>.04,label+'：实际朝向未改变');
    const moved=await forward(label+' 前进');
    await switchQuality('standard',{walk:mode,live,label:label+' 流畅→标准'});
    await switchQuality('low',{walk:mode,live,label:label+' 标准→流畅'});
    const resumed=await forward(label+' 切档后继续走');
    proof.routes.push({label,initial:init.p,turn:[turned.yaw,turned.pitch],moved,resumed});
    await invoke('walk:stop');
    check(!ep.walkView.state().active,label+'：退出步行失败');
  }
  async function restore(){
    // Do not act on a replacement scene.
    sameInstance();
    if(ep.walkView.state().active)await w.OWStudio.invoke('ep01:walk:stop');
    if(!d.getElementById('liveBody').hidden)await w.OWStudio.invoke('ep01:live:exit');
    if(current()!==old){
      if(menu.hidden)button.click();
      await until(()=>choices().some(x=>x.dataset.value===old&&!x.disabled),'EP01 原画质不可恢复');
      choices().find(x=>x.dataset.value===old).click();
      await until(()=>menu.hidden&&current()===old&&ep.graphicsQuality.state().mode===old.split(':').at(-1),'EP01 原画质未恢复');
    }
  }
  let failure;
  try{
    await selectInitialLow();
    await walkPair('human');
    await walkPair('micro');
    // Ordinary live micro walking deliberately requires a separate opt-in.
    // Test the normal real-clock trial with the supported human walk instead.
    await invoke('live:startLocal');
    await until(()=>{sameInstance();return ep.getState().phase==='running'},'EP01 实体游戏未开钟');
    await walkPair('human',true);
    proof.passed=true;
  }catch(e){failure=e;throw e}finally{
    // The test owns only its fresh iframe. Do not touch a replacement page.
    try{await restore()}catch(e){if(!failure)throw e;console.error("EP01 测试清理失败",e)}finally{canvas.removeEventListener('webglcontextlost',markLoss);frameNode.removeEventListener('load',markLoad)}
  }
  sameInstance();
  return proof;
}
