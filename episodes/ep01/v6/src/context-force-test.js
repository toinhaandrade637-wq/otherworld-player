/* Explicit single forced WebGL context-loss experiment; no normal route hook. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.EP01ContextForceTest=api;})(globalThis,function(){
'use strict';
function selected(query){let q=new URLSearchParams(query),r=q.getAll('contextRestore'),t=q.getAll('contextRestoreTest');return r.length===1&&r[0]==='regen'&&t.length===1&&t[0]==='1'&&!q.has('qa');}
function create({renderer,recovery,snapshot,eligible,visible=()=>true,now=()=>performance.now(),changed=()=>{},limitMs=300000}){
 const canvas=renderer.domElement,gl=renderer.getContext();let state='ready',extension=null,start=null,restoreStart=null,before=null,events=[],failure=null;
 const plain=x=>JSON.parse(JSON.stringify(x));
 const report=()=>({scope:'单次实际 WebGL 上下文丢失/恢复实验；仅静态观察，不代表画质恢复或实体玩法验收',state,failure,before,events:plain(events),recovery:plain(recovery.report())});
 const lost=()=>gl?.isContextLost()===true;
 function receipt(type,extra={}){
  const current=recovery.report(),snap=plain(snapshot());
  const row={type,at:now(),contextLost:lost(),visible:visible()===true,drawingBuffer:[gl?.drawingBufferWidth??null,gl?.drawingBufferHeight??null],recoveryState:current.state,generation:current.generation,attempts:current.attempts,snapshot:snap,sameInspection:before!==null&&JSON.stringify(snap)===JSON.stringify(before),...extra};events.push(row);return row;
 }
 function update(next){state=next;changed(report());}
 function fail(reason){if(state!=='failed'){failure=reason;receipt('failed',{reason});update('failed');}return false;}
 function requestLose(){
  if(state!=='ready')return false;
  const why=eligible(),r=recovery.report();
  if(why||lost()||r.state!=='idle'||r.generation!==0||r.attempts!==0||!(renderer.info?.render?.calls>0))return fail(why||'原始真实观察帧不可用');
  extension=gl.getExtension?.('WEBGL_lose_context');if(!extension||typeof extension.loseContext!=='function'||typeof extension.restoreContext!=='function')return fail('WEBGL_lose_context 不受支持；未触发任何模拟状态');
  before=plain(snapshot());start=now();receipt('before',{extension:'WEBGL_lose_context'});update('waiting-lost');
  try{extension.loseContext();return true;}catch(e){return fail('真实 loseContext 调用失败：'+String(e?.message||e));}
 }
 function onLost(ev){
  if(state==='failed')return;
  const row=receipt('contextlost',{trusted:ev.isTrusted===true,defaultPrevented:ev.defaultPrevented===true});
  if(state!=='waiting-lost'||!row.trusted||!row.visible||!row.defaultPrevented||!row.contextLost||row.generation!==1||row.recoveryState!=='lost'||!row.sameInspection)return fail('真实 contextlost 事件、恢复资格或当前观察状态不符');
  update('lost');
 }
 function requestRestore(){
  if(state!=='lost')return false;
  const r=recovery.report();if(!extension||!lost()||r.state!=='lost'||r.generation!==1||r.attempts!==0)return fail('未观察到合法的一次丢失事件');
  restoreStart=now();receipt('restore-request');update('waiting-restored');
  try{extension.restoreContext();return true;}catch(e){return fail('真实 restoreContext 调用失败：'+String(e?.message||e));}
 }
 function onRestored(ev){
  if(state==='failed')return;
  const row=receipt('contextrestored',{trusted:ev.isTrusted===true});
  if(state!=='waiting-restored'||!row.trusted||!row.visible||row.contextLost||row.generation!==1||row.recoveryState!=='pending'||!row.sameInspection)return fail('真实 contextrestored 事件或当前观察状态不符');
  update('waiting-draw');
 }
 function sync(){
  if(state==='ready'||state==='failed'||state==='redrawn')return report();
  const r=recovery.report();
  if(visible()!==true)return fail('页面不再可见；独立观察停止'),report();
  if(r.state==='failed')return fail('实际恢复模块停止：'+(r.receipt?.error||'无有效恢复帧')),report();
  if(state==='waiting-draw'&&r.state==='redrawn'){
   const row=receipt('redrawn',{rendererReturned:r.receipt?.rendererReturned===true,drawReturnedAt:r.receipt?.drawReturnedAt??null,drawCalls:r.receipt?.drawInfo?.calls??null});
   if(row.contextLost||!row.visible||row.generation!==1||row.attempts!==1||!row.sameInspection||!row.rendererReturned||!(row.drawCalls>0)||!row.drawingBuffer.every(x=>x>0))fail('恢复后返回的真实帧或观察状态不合格');else update('redrawn');
  }else if(state==='waiting-lost'&&now()-start>limitMs||['waiting-restored','waiting-draw'].includes(state)&&now()-restoreStart>limitMs)fail('等待真实事件或真实绘制超过限时；未自动重试');
  return report();
 }
 canvas.addEventListener('webglcontextlost',onLost);canvas.addEventListener('webglcontextrestored',onRestored);
 return {requestLose,requestRestore,sync,report,dispose:()=>{canvas.removeEventListener('webglcontextlost',onLost);canvas.removeEventListener('webglcontextrestored',onRestored);}};
}
function mount(opts){
 const {document}=opts,box=document.createElement('section');box.id='ep01ContextForceTest';
 Object.assign(box.style,{position:'fixed',right:'12px',top:'52px',zIndex:'100',width:'min(360px,calc(100vw - 24px))',background:'#15211f',color:'#e8ddd0',padding:'12px',border:'1px solid #a99c7d',borderRadius:'8px',font:'13px/1.45 system-ui,sans-serif',boxShadow:'0 3px 16px #0009'});
 const add=(tag,value)=>{const el=document.createElement(tag);if(value)el.textContent=value;box.appendChild(el);return el;};
 add('strong','独立图形恢复实验 · 单次');
 add('p','仅在静止实际场景触发真实 WebGL 丢失。恢复按钮须等待真实事件。不会自动重试，不进入游戏。');
 const lose=add('button','1. 触发真实上下文丢失'),restore=add('button','2. 请求真实上下文恢复'),refresh=add('button','更新实际回执'),exportBtn=add('button','导出 JSON 回执');
 const label=add('p','等待手动触发'),summary=add('pre','');summary.style.whiteSpace='pre-wrap';summary.style.margin='0';
 let timer=null,api;
 const stateLabel={ready:'待手动触发', 'waiting-lost':'等待真实丢失事件',lost:'已观察到真实丢失；等待手动恢复','waiting-restored':'等待真实恢复事件','waiting-draw':'已恢复上下文；等待资源重建及真实绘制',redrawn:'真实绘制已返回；画质仍须独立检查',failed:'实验停止；不自动重试'};
 function show(r){
  label.textContent=stateLabel[r.state]+(r.failure?' · '+r.failure:'');label.setAttribute('role','status');
  const why=r.state==='ready'?opts.eligible():null;lose.disabled=r.state!=='ready'||!!why;restore.disabled=r.state!=='lost';if(why)label.textContent+=' · '+why;
  summary.textContent='实际事件 '+r.events.map(e=>e.type).join(' → ')+'\n资源状态 '+r.recovery.state+' / 代次 '+r.recovery.generation+' / 尝试 '+r.recovery.attempts;
  if(timer!==null&&(['failed','redrawn','lost'].includes(r.state)||r.state==='ready'&&!why)){clearInterval(timer);timer=null;}
 }
 api=create({...opts,changed:show});show(api.report());if(opts.eligible())timer=setInterval(()=>show(api.report()),500);
 function follow(){show(api.sync());if(timer===null&&!['ready','lost','redrawn','failed'].includes(api.report().state))timer=setInterval(()=>show(api.sync()),500);}
 lose.onclick=()=>{api.requestLose();follow();};restore.onclick=()=>{api.requestRestore();follow();};refresh.onclick=follow;document.addEventListener('visibilitychange',follow);
 exportBtn.onclick=()=>{const blob=new Blob([JSON.stringify(api.sync(),null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.download='ep01-context-restore-actual.json';a.href=url;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);};
 document.body.appendChild(box);return api;
}
return Object.freeze({selected,create,mount});
});
