/* One-click PNG of the active scene's WebGL drawing buffer, not the DOM.
   No persistent readbacks, no browser-screen permissions, no static poster substitution. */
(function(){'use strict';
const selector='[data-portal-action="capture"]';
let busy=false,serial=0,timer=null,probeBusy=false,lastReady=false,noteTimer=null,priorStatus=null,busyToken=0;
const pending=new Map();
const state=()=>window.OtherworldPortal?.getState?.()||{};
const activeFrame=()=>document.querySelector('iframe[data-portal-frame]');
const button=()=>document.querySelector(selector);
const targetOrigin=()=>location.protocol==='file:'?'*':location.origin;
function notify(text,kind='idle'){
 const s=document.getElementById('portal-status'),b=button();
 if(kind==='capturing')priorStatus={text:s?.textContent||'',scene:state().id};
 if(s){s.textContent=text;s.dataset.captureState=kind;}if(b){b.dataset.captureState=kind;b.title=text;}
 clearTimeout(noteTimer);
 if(kind!=='capturing')noteTimer=setTimeout(()=>{
   if(s?.dataset.captureState===kind){delete s.dataset.captureState;if(priorStatus?.scene===state().id&&s.textContent===text)s.textContent=priorStatus.text;}
   if(b?.dataset.captureState===kind){delete b.dataset.captureState;b.title='导出当前三维画面 PNG';}priorStatus=null;
 },kind==='error'?6500:3000);
}
function setReady(ready){lastReady=!!ready;const b=button();if(b){b.disabled=!ready||busy;b.setAttribute('aria-disabled',String(!ready||busy));b.setAttribute('aria-busy',String(busy));}}
function inspect(frame){
 let w=frame?.contentWindow;
 for(let depth=0;w&&depth<4;depth++){
   let doc;try{doc=w.document;}catch{return null;}
   try{
    if(w.__OWCapture){const a=w.__OWCapture;return {win:w,doc,kind:a.kind,ready:typeof a.ready==='function'?!!a.ready():!!a.ready,capture:()=>a.capture()};}
    if(w.ep07){const p=w.ep07;
      if(typeof p.capture==='function'||(typeof p.draw==='function'&&p.renderer?.domElement))return{win:w,doc,kind:'ep07',ready:!!p.ready,capture:()=>{if(typeof p.capture==='function')return p.capture();p.draw();return p.renderer.domElement.toDataURL('image/png');}};
    }
    // Nested archive iframe is a local view, not an arbitrary external embed.
    const next=doc.querySelector('iframe#view');if(!next)return null;w=next.contentWindow;
   }catch{return null;}
 }
 return null;
}
function backgroundOf(doc){
 try{const c=doc?.querySelector('canvas#view,canvas'),stage=c?.closest('.stage');if(!stage)return null;const css=doc.defaultView.getComputedStyle(stage);return {image:css.backgroundImage,color:css.backgroundColor};}
 catch{return null;}
}
window.addEventListener('message',event=>{
 const d=event.data;if(!d||typeof d.requestId!=='string')return;const p=pending.get(d.requestId);
 if(!p||p.frame.contentWindow!==event.source)return;
 if(targetOrigin()!=='*'&&event.origin!==location.origin)return;
 if(targetOrigin()==='*'&&event.origin!=='null'&&event.origin!==location.origin)return;
 if(d.type!==p.expect)return;pending.delete(d.requestId);clearTimeout(p.timer);p.resolve(d);
});
function request(frame,type,ms){return new Promise((resolve,reject)=>{
 const requestId='ow-'+Date.now().toString(36)+'-'+(++serial).toString(36);
 const expect=type==='ow:capture-probe'?'ow:capture-probe-result':'ow:capture-result';
 const timer=setTimeout(()=>{pending.delete(requestId);reject(Error(type==='ow:capture-probe'?'页面尚未就绪':'场景截图没有返回，请重试'));},ms);
 pending.set(requestId,{frame,expect,resolve,reject,timer});try{frame.contentWindow.postMessage({type,requestId},targetOrigin());}catch(e){clearTimeout(timer);pending.delete(requestId);reject(e);}
 });}
function current(frame,id){return frame?.isConnected&&activeFrame()===frame&&state().id===id;}
async function refresh(){
 if(probeBusy||busy)return;const f=activeFrame(),s=state();if(!f||!s.id){setReady(false);return;}
 let a=inspect(f);if(a){setReady(a.ready);return;}
 // file: sibling origins can be opaque, so use the verified wrapper's narrow bridge.
 probeBusy=true;try{const r=await request(f,'ow:capture-probe',700);if(current(f,s.id))setReady(!!r.ready);}catch{if(current(f,s.id))setReady(false);}finally{probeBusy=false;}
}
function monitor(){clearInterval(timer);clearTimeout(noteTimer);priorStatus=null;busy=false;busyToken++;const f=activeFrame();for(const [id,p] of pending){if(p.frame!==f){pending.delete(id);clearTimeout(p.timer);p.reject(Error('场景已切换，本次截图已取消'));}}const s=document.getElementById('portal-status'),b=button();if(s)delete s.dataset.captureState;if(b){delete b.dataset.captureState;b.title='导出当前三维画面 PNG';}setReady(false);void refresh();timer=setInterval(()=>{if(activeFrame())void refresh();else setReady(false);},600);}
function validColor(s){return typeof s==='string'&&s!=='transparent'&&!/^rgba\([^)]*,\s*0\s*\)$/.test(s);}
function paintBackground(ctx,w,h,meta){
 // Only the two asset stages use a CSS radial gradient behind an alpha WebGL buffer.
 // Reproduce that existing CSS background without compositing any HTML widgets.
 const image=meta?.image||'',m=image.match(/^radial-gradient\(ellipse at\s*([\d.]+)%\s+([\d.]+)%,(.*)\)$/i);
 if(m){
  const stops=Array.from(m[3].matchAll(/(rgba?\([^)]*\)|#[0-9a-f]{3,8})(?:\s+([\d.]+)%)?/gi)).map(x=>({color:x[1],at:x[2]===undefined?null:Number(x[2])/100}));
  if(stops.length>=2){
   if(stops[0].at==null)stops[0].at=0;if(stops.at(-1).at==null)stops.at(-1).at=1;
   for(let i=1;i<stops.length-1;i++)if(stops[i].at==null){let j=i;while(j<stops.length&&stops[j].at==null)j++;stops[i].at=stops[i-1].at+(stops[j].at-stops[i-1].at)/(j-i+1);}
   const cx=Number(m[1])/100*w,cy=Number(m[2])/100*h,rx=Math.max(cx,w-cx)*Math.SQRT2,ry=Math.max(cy,h-cy)*Math.SQRT2;
   ctx.save();ctx.translate(cx,cy);ctx.scale(rx,ry);let g=ctx.createRadialGradient(0,0,0,0,0,1);for(const x of stops)g.addColorStop(Math.max(0,Math.min(1,x.at)),x.color);ctx.fillStyle=g;ctx.fillRect(-cx/rx,-cy/ry,w/rx,h/ry);ctx.restore();return true;
  }
 }
 if(validColor(meta?.color)){ctx.fillStyle=meta.color;ctx.fillRect(0,0,w,h);return true;}return false;
}
function sampleContent(img){
 const c=document.createElement('canvas');c.width=c.height=48;const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(img,0,0,48,48);
 const p=x.getImageData(0,0,48,48).data;let active=0,alpha=0,min=255,max=0,low=0,high=0,sum=0,sq=0;
 for(let i=0;i<p.length;i+=4){const a=p[i+3];if(a<8)continue;active++;if(a<250)alpha++;let l=.2126*p[i]+.7152*p[i+1]+.0722*p[i+2];min=Math.min(min,p[i],p[i+1],p[i+2]);max=Math.max(max,p[i],p[i+1],p[i+2]);sum+=l;sq+=l*l;if(l<2)low++;if(l>253)high++;}
 const stdev=active?Math.sqrt(Math.max(0,sq/active-(sum/active)**2)):0,coverage=active/(48*48);
 if(!active||coverage<.001||(stdev<.45&&coverage>.98)||(coverage>.98&&(low===active||high===active)))throw Error('未得到有效三维画面。请等待场景加载后重试。');
 return {coverage,translucent:alpha>0||coverage<.999,stdev,range:max-min};
}
function asImage(blob){return new Promise((resolve,reject)=>{let u=URL.createObjectURL(blob),img=new Image();img.onload=()=>{URL.revokeObjectURL(u);resolve(img);};img.onerror=()=>{URL.revokeObjectURL(u);reject(Error('PNG 解码失败'));};img.src=u;});}
function pngFromCanvas(c){return new Promise((resolve,reject)=>c.toBlob(b=>b?resolve(b):reject(Error('PNG 写入失败')),'image/png'));}
async function pngResult(data,meta,opt={}){
 if(data?.dataURL)data=data.dataURL;
 let blob=data instanceof Blob?data:null;
 // Reject arbitrary URL strings, SVG or cross-origin payloads.
 if(!blob){if(typeof data!=='string'||!data.startsWith('data:image/png;base64,'))throw Error('场景未返回有效 PNG');blob=await (await fetch(data)).blob();}
 if(blob.type!=='image/png'||blob.size<100)throw Error('截图内容无效');
 const img=await asImage(blob),w=img.naturalWidth,h=img.naturalHeight;if(w<64||h<64)throw Error('画面分辨率异常');
 const evidence=sampleContent(img);let composited=false;
 if(evidence.translucent&&meta&&opt.background!==false){
  let c=document.createElement('canvas');c.width=w;c.height=h;let x=c.getContext('2d');
  if(paintBackground(x,w,h,meta)){x.drawImage(img,0,0);blob=await pngFromCanvas(c);composited=true;}
 }
 return {blob,width:w,height:h,evidence,composited};
}
function nameFor(id){const row=(Array.isArray(window.SCENE_CATALOG)?window.SCENE_CATALOG:window.SCENE_CATALOG?.scenes||[]).find(x=>x.id===id);const n=(row?.title||id||'三维场景').replace(/[\\/:*?"<>|\u0000-\u001f]/g,'_');const t=new Date(),p=v=>String(v).padStart(2,'0');return [String(id||'scene').toUpperCase(),n,t.getFullYear()+p(t.getMonth()+1)+p(t.getDate())+'_'+p(t.getHours())+p(t.getMinutes())+p(t.getSeconds())].join('_')+'.png';}
async function capture(opt={}){
 const frame=activeFrame(),id=state().id;if(!frame||!id)throw Error('请先打开一个三维场景');
 const a=inspect(frame);let data,meta,kind;
 if(a){if(!a.ready)throw Error('场景尚未完成实时渲染');data=await a.capture();meta=backgroundOf(a.doc);kind=a.kind;}
 else{let d=await request(frame,'ow:capture',180000);if(!d.ok)throw Error(d.error||'场景截图失败');data=d.data;meta=d.background;kind=d.kind;}
 if(!current(frame,id))throw Error('场景已切换，本次截图已取消');
 const p=await pngResult(data,meta,opt);if(!current(frame,id))throw Error('场景已切换，本次截图已取消');return {...p,scene:id,kind,filename:nameFor(id)};
}
async function download(){
 if(busy)return null;busy=true;const token=++busyToken,frame=activeFrame(),id=state().id,was=lastReady;setReady(was);notify('正在保存当前三维画面…','capturing');
 try{const p=await capture();if(token!==busyToken||!current(frame,id))throw Error('场景已切换，本次截图已取消');const u=URL.createObjectURL(p.blob),a=document.createElement('a');a.href=u;a.download=p.filename;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),30000);notify('PNG 已生成、下载已发起 · '+p.width+' × '+p.height,'done');return p;}
 catch(e){if(token===busyToken&&current(frame,id))notify(String(e?.message||e),'error');throw e;}
 finally{if(token===busyToken){busy=false;setReady(lastReady);void refresh();}}
}
window.OtherworldCapture={capture,download,ready:()=>lastReady,inspect:()=>{let a=inspect(activeFrame());return a?{ready:a.ready,kind:a.kind}:null;}};
document.addEventListener('click',e=>{const b=e.target.closest?.(selector);if(!b||b.disabled)return;e.preventDefault();void download().catch(()=>{});});
window.addEventListener('otherworld:scenechange',monitor);
window.addEventListener('pagehide',()=>{clearInterval(timer);for(const p of pending.values()){clearTimeout(p.timer);p.reject(Error('页面已关闭'));}pending.clear();},{once:true});
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',monitor,{once:true});else monitor();
})();
