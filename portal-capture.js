/* One-click PNG of the active scene's WebGL drawing buffer, not the DOM.
   No persistent readbacks, no browser-screen permissions, no static poster substitution. */
(function(){'use strict';
const selector='[data-portal-action="capture"]';
let busy=false,serial=0,timer=null,probeBusy=false,lastReady=false,noteTimer=null,priorStatus=null,busyToken=0,captureMode=null;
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
   if(b?.dataset.captureState===kind){delete b.dataset.captureState;b.title=defaultTitle();}priorStatus=null;
 },kind==='error'?6500:3000);
}
function staticPoster(){
 const box=document.getElementById('stage-poster'),img=document.getElementById('stage-preview'),id=state().id;
 if(!box||box.hidden||!img||img.dataset.staticCapture!=='true'||img.dataset.scene!==id||!img.complete||img.naturalWidth<1000||img.naturalHeight<500)return null;
 const css=getComputedStyle(box);if(css.display==='none'||css.visibility==='hidden'||Number(css.opacity)===0)return null;
 return {img,id,src:img.currentSrc||img.src,version:img.dataset.version||''};
}
function defaultTitle(){return captureMode==='static-preview'?'保存当前真实静态预览 PNG':captureMode==='material-fallback'?'导出实时三维材质回退预览 PNG':captureMode==='material-pending'?'导出当前真实三维预览 PNG（摄影材质尚未就绪）':'导出当前三维画面 PNG';}
function setReady(ready,mode=ready?'live':null){lastReady=!!ready;captureMode=ready?mode:null;const b=button();if(b){b.disabled=!ready||busy;b.setAttribute('aria-disabled',String(!ready||busy));b.setAttribute('aria-busy',String(busy));if(!b.dataset.captureState){b.title=ready?defaultTitle():'等待真实三维场景或完整静态预览加载';b.setAttribute('aria-label',b.title);}}}
function inspect(frame){
 let w=frame?.contentWindow;
 for(let depth=0;w&&depth<4;depth++){
   let doc;try{doc=w.document;}catch{return null;}
   try{
    if(w.__OWCapture){const a=w.__OWCapture;return {win:w,doc,kind:a.kind,ready:typeof a.ready==='function'?!!a.ready():!!a.ready,capture:()=>a.capture()};}
    if(w.ep07){const p=w.ep07;
      if(typeof p.capture==='function'||(typeof p.draw==='function'&&p.renderer?.domElement))return{win:w,doc,kind:'ep07',ready:!!p.ready&&(!w.EP07BootStatus||w.EP07BootStatus.firstPresented===true),photoState:p.photoState||null,capture:()=>{if(typeof p.capture==='function')return p.capture(!p.photoState||p.photoState==='complete');p.draw();return p.renderer.domElement.toDataURL('image/png');}};
    }
    // Nested archive iframe is a local view, not an arbitrary external embed.
    const next=doc.querySelector('iframe#view');if(!next)return null;w=next.contentWindow;
   }catch{return null;}
 }
 return null;
}
function backgroundOf(doc){
 try{
  const c=doc?.querySelector('canvas#view')||doc?.querySelector('canvas'),w=doc?.defaultView;if(!c||!w)return null;
  let image=null,color=null;
  for(let el=c;el&&el.nodeType===1;el=el.parentElement){const css=w.getComputedStyle(el);if(!image&&css.backgroundImage!=='none')image=css.backgroundImage;if(!color&&validColor(css.backgroundColor))color=css.backgroundColor;if(image&&color)break;}
  return image||color?{image,color}:null;
 }catch{return null;}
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
 if(busy)return;const poster=staticPoster();if(poster){setReady(true,'static-preview');return;}if(probeBusy)return;const f=activeFrame(),s=state();if(!f||!s.id){setReady(false);return;}
 let a=inspect(f);if(a){setReady(a.ready,a.photoState==='fallback'?'material-fallback':a.photoState&&a.photoState!=='complete'?'material-pending':a.ready?'live':null);return;}
 // file: sibling origins can be opaque, so use the verified wrapper's narrow bridge.
 probeBusy=true;try{const r=await request(f,'ow:capture-probe',700);if(current(f,s.id))setReady(!!r.ready);}catch{if(current(f,s.id))setReady(false);}finally{probeBusy=false;}
}
function monitor(){clearInterval(timer);clearTimeout(noteTimer);priorStatus=null;busy=false;busyToken++;const f=activeFrame();for(const [id,p] of pending){if(p.frame!==f){pending.delete(id);clearTimeout(p.timer);p.reject(Error('场景已切换，本次截图已取消'));}}const s=document.getElementById('portal-status'),b=button();if(s)delete s.dataset.captureState;if(b){delete b.dataset.captureState;b.title='导出当前三维画面 PNG';}setReady(false);void refresh();timer=setInterval(()=>{if(activeFrame())void refresh();else setReady(false);},600);}
function validColor(s){return typeof s==='string'&&s!==''&&s!=='transparent'&&!/^rgba\([^)]*,\s*0(?:\.0+)?\s*\)$/.test(s);}
function splitCSS(s){let parts=[],nest=0,start=0;for(let i=0;i<s.length;i++){if(s[i]==='(')nest++;else if(s[i]===')')nest--;else if(s[i]===','&&nest===0){parts.push(s.slice(start,i).trim());start=i+1;}}parts.push(s.slice(start).trim());return parts;}
function lengthCSS(v,total,fallback){if(!v)return fallback;if(v==='center')return total*.5;if(v==='left'||v==='top')return 0;if(v==='right'||v==='bottom')return total;if(/^[-+]?[\d.]+%$/.test(v))return parseFloat(v)/100*total;if(/^[-+]?[\d.]+(?:px)?$/.test(v))return parseFloat(v);return fallback;}
function positionCSS(raw,w,h){let p=raw.trim().split(/\s+/),x=w*.5,y=h*.5;
 if(p.length===1){if(/^(top|bottom)$/.test(p[0]))y=lengthCSS(p[0],h,y);else x=lengthCSS(p[0],w,x);}
 else if((/^(top|bottom)$/.test(p[0])||/^(left|right)$/.test(p[1]))){y=lengthCSS(p[0],h,y);x=lengthCSS(p[1],w,x);}
 else{x=lengthCSS(p[0],w,x);y=lengthCSS(p[1],h,y);}
 return [x,y];}
function radialCSS(image,w,h){
 // Chromium serializes the default shape/size as 'radial-gradient(at 50% 67%, ...)'.
 // Preserve that default ellipse, explicit circle/ellipse, and CSS named or explicit radii.
 const match=image?.trim().match(/^radial-gradient\(([\s\S]*)\)$/i);if(!match)return null;
 let tokens=splitCSS(match[1]),head='';
 let first=tokens[0]||'';if(/\bat\b|\b(?:ellipse|circle|closest-side|closest-corner|farthest-side|farthest-corner)\b|^[-+]?[\d.]+(?:%|px)/i.test(first)){head=tokens.shift();}
 if(tokens.length<2)return null;
 const [sizePart,posPart='50% 50%']=head.split(/\s*\bat\b\s*/i),[cx,cy]=positionCSS(posPart,w,h),circle=/\bcircle\b/i.test(sizePart),size=sizePart.replace(/\b(?:circle|ellipse)\b/gi,'').trim()||'farthest-corner';
 const X=[Math.abs(cx),Math.abs(w-cx)],Y=[Math.abs(cy),Math.abs(h-cy)],corner=[...X.flatMap(x=>Y.map(y=>[x,y]))],close=size.startsWith('closest');
 let rx,ry;
 if(/^(?:closest|farthest)-(?:side|corner)$/.test(size)){
  if(circle){let ds=size.endsWith('corner')?corner.map(([x,y])=>Math.hypot(x,y)):[...X,...Y];rx=ry=(close?Math.min:Math.max)(...ds);}
  else{rx=(close?Math.min:Math.max)(...X);ry=(close?Math.min:Math.max)(...Y);if(size.endsWith('corner')){let f=(close?Math.min:Math.max)(...corner.map(([x,y])=>Math.hypot(x/Math.max(.001,rx),y/Math.max(.001,ry))));rx*=f;ry*=f;}}
 }else{let p=size.split(/\s+/);rx=lengthCSS(p[0],w,Math.max(...X)*Math.SQRT2);ry=circle?rx:lengthCSS(p[1],h,Math.max(...Y)*Math.SQRT2);}
 rx=Math.max(.001,rx);ry=Math.max(.001,ry);
 let stops=[];
 for(const t of tokens){const m=t.match(/^((?:rgba?|hsla?|hwb|lab|lch|oklab|oklch|color)\([^)]*\)|#[\da-f]{3,8}|[a-z]+)(.*)$/i);if(!m)return null;const c=m[1],positions=m[2].trim().split(/\s+/).filter(Boolean);if(!positions.length)stops.push({color:c,at:null});else for(let p of positions){let v=lengthCSS(p,1,NaN);if(/px$/.test(p))v=parseFloat(p)/rx;if(!Number.isFinite(v))return null;stops.push({color:c,at:v});}}
 if(stops.length<2)return null;
 if(stops[0].at==null)stops[0].at=0;if(stops.at(-1).at==null)stops.at(-1).at=1;
 for(let i=1;i<stops.length-1;i++)if(stops[i].at==null){let j=i;while(j<stops.length&&stops[j].at==null)j++;const a=stops[i-1].at,b=stops[j].at,n=j-i+1;for(let k=i;k<j;k++)stops[k].at=a+(b-a)*(k-i+1)/n;i=j-1;}
 for(let i=1;i<stops.length;i++)stops[i].at=Math.max(stops[i-1].at,stops[i].at);
 return {cx,cy,rx,ry,stops};
}
function paintBackground(ctx,w,h,meta){
 const css=radialCSS(meta?.image,w,h);let painted=false;
 if(validColor(meta?.color)){ctx.fillStyle=meta.color;ctx.fillRect(0,0,w,h);painted=true;}
 if(css){const {cx,cy,rx,ry,stops}=css;
  // Canvas gradient in normalized ellipse space; only the active canvas's real stage CSS is reproduced.
  ctx.save();ctx.translate(cx,cy);ctx.scale(rx,ry);let g=ctx.createRadialGradient(0,0,0,0,0,1);
  try{for(const s of stops)g.addColorStop(Math.max(0,Math.min(1,s.at)),s.color);ctx.fillStyle=g;ctx.fillRect(-cx/rx,-cy/ry,w/rx,h/ry);painted=true;}finally{ctx.restore();}
 }
 return painted;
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
function nameFor(id,staticInfo=null){const row=(Array.isArray(window.SCENE_CATALOG)?window.SCENE_CATALOG:window.SCENE_CATALOG?.scenes||[]).find(x=>x.id===id);const n=(row?.title||id||'三维场景').replace(/[\\/:*?"<>|\u0000-\u001f]/g,'_');const t=new Date(),p=v=>String(v).padStart(2,'0');return [String(id||'scene').toUpperCase(),n,...(staticInfo?['静态预览',...(staticInfo.version?[staticInfo.version.replace(/[\\/:*?"<>|]/g,'_')]:[])]:[]),t.getFullYear()+p(t.getMonth()+1)+p(t.getDate())+'_'+p(t.getHours())+p(t.getMinutes())+p(t.getSeconds())].join('_')+'.png';}
async function capture(opt={}){
 const frame=activeFrame(),id=state().id;if(!id)throw Error('请先打开一个三维场景');
 const poster=staticPoster();
 if(poster){
   const c=document.createElement('canvas');c.width=poster.img.naturalWidth;c.height=poster.img.naturalHeight;const ctx=c.getContext('2d');ctx.drawImage(poster.img,0,0);
   const p=await pngResult(await pngFromCanvas(c),null,opt);if(state().id!==id||((poster.img.currentSrc||poster.img.src)!==poster.src))throw Error('场景预览已切换，本次截图已取消');
   return {...p,scene:id,kind:'static-preview',static:true,filename:nameFor(id,poster)};
 }
 if(!frame)throw Error('请先打开一个三维场景');
 const a=inspect(frame);let data,meta,kind;
 if(a){if(!a.ready)throw Error('场景尚未完成实时渲染');data=await a.capture();meta=backgroundOf(a.doc);kind=a.kind;}
 else{let d=await request(frame,'ow:capture',180000);if(!d.ok)throw Error(d.error||'场景截图失败');data=d.data;meta=d.background;kind=d.kind;}
 if(!current(frame,id))throw Error('场景已切换，本次截图已取消');
 const p=await pngResult(data,meta,opt);if(!current(frame,id))throw Error('场景已切换，本次截图已取消');return {...p,scene:id,kind,materialFallback:a?.photoState==='fallback',materialPending:!!a?.photoState&&!['complete','fallback'].includes(a.photoState),filename:a?.photoState==='fallback'?nameFor(id).replace('.png','_材质回退预览.png'):a?.photoState&&a.photoState!=='complete'?nameFor(id).replace('.png','_摄影材质未完成真实预览.png'):nameFor(id)};
}
async function download(){
 if(busy)return null;busy=true;const token=++busyToken,frame=activeFrame(),id=state().id,was=lastReady,mode=captureMode;setReady(was,mode);notify(mode==='static-preview'?'正在保存当前真实静态预览…':'正在保存当前三维画面…','capturing');
 try{const p=await capture();if(token!==busyToken||(p.static?state().id!==id:!current(frame,id)))throw Error('场景已切换，本次截图已取消');const u=URL.createObjectURL(p.blob),a=document.createElement('a');a.href=u;a.download=p.filename;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),30000);notify((p.static?'静态预览 PNG':p.materialFallback?'实时三维材质回退预览 PNG':p.materialPending?'实时三维预览 PNG（摄影材质未完成）':'实时三维 PNG')+' 已生成、下载已发起 · '+p.width+' × '+p.height,'done');return p;}
 catch(e){if(token===busyToken&&state().id===id&&(!frame||current(frame,id)))notify(String(e?.message||e),'error');throw e;}
 finally{if(token===busyToken){busy=false;setReady(lastReady,captureMode);void refresh();}}
}
window.OtherworldCapture={capture,download,ready:()=>lastReady,mode:()=>captureMode,inspect:()=>{let a=inspect(activeFrame());return a?{ready:a.ready,kind:a.kind}:null;}};
document.addEventListener('click',e=>{const b=e.target.closest?.(selector);if(!b||b.disabled)return;e.preventDefault();void download().catch(()=>{});});
window.addEventListener('otherworld:scenechange',monitor);
window.addEventListener('pagehide',()=>{clearInterval(timer);for(const p of pending.values()){clearTimeout(p.timer);p.reject(Error('页面已关闭'));}pending.clear();},{once:true});
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',monitor,{once:true});else monitor();
})();
