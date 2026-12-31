/* EP01 only: mutually exclusive, reversible, in-place render probes.
 * Explicit debug opt-in. Default production scene is unchanged. */
(function(root,factory){
  const api=factory();
  if(typeof module==='object'&&module.exports)module.exports=api;
  else root.EP01RenderDiagnostic=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(){
  'use strict';
  const modes=Object.freeze({baseline:'原画面对照',direct:'只关闭 HDR 后处理',environment:'只关闭环境反射',area:'只关闭矩形面积光'});
  const names=new Set(['EP01Grade3_westSkyAperture','EP01Grade3_ceilingArea']);
  function create({scene,photo,enabled=false,onChange=()=>{}}={}){
    const active=enabled===true;
    let mode='baseline',undo=null;
    function areas(){return scene.children.filter(l=>l.isRectAreaLight&&names.has(l.name));}
    function available(next){
      if(next==='baseline')return true;
      if(next==='direct')return !!photo.depth&&typeof photo.setDiagnosticDirect==='function';
      if(next==='environment')return mode==='environment'||!!scene.environment;
      if(next==='area')return areas().length===2;
      return false;
    }
    function set(next){
      if(!active||typeof next!=='string'||!Object.prototype.hasOwnProperty.call(modes,next))return false;
      if(next===mode)return true;
      if(!available(next))return false;
      if(undo){undo();undo=null;}
      if(next==='direct'){
        if(photo.setDiagnosticDirect(true)!==true)return false;
        undo=()=>photo.setDiagnosticDirect(false);
      }else if(next==='environment'){
        const old=scene.environment;
        scene.environment=null;
        undo=()=>{scene.environment=old;};
      }else if(next==='area'){
        const snapshot=areas().map(l=>[l,l.visible]);
        for(const [l] of snapshot)l.visible=false;
        undo=()=>{for(const [l,v] of snapshot)l.visible=v;};
      }
      mode=next;onChange();
      return true;
    }
    return Object.freeze({enabled:active,set,group:()=>({id:'render-probe',label:'渲染排查 · 单因素测试（非正式画质）',items:Object.entries(modes).map(([k,label])=>({id:'ep01:renderProbe:'+k,label,type:'button',active:mode===k,disabled:!available(k)}))}),state:()=>({enabled:active,mode})});
  }
  // Opt-in telemetry only. No pixel reads, GL queries, listeners or DOM
  // are installed in ordinary production. The first watched draw and
  // explicitly requested draws read the bound framebuffer *before* it
  // is presented/discarded; not a fabricated screenshot or benchmark.
  function telemetry({renderer,enabled=false,now=()=>performance.now()}={}){
    if(enabled!==true)return Object.freeze({enabled:false});
    const gl=renderer.getContext(),rows=[],frames=[],events=[];
    let requested='first-draw',active=null,serial=0,listener=()=>{};
    const errors=()=>{
      const out=[];
      if(!gl||gl.isContextLost())return out;
      // getError consumes driver flags; only the explicit diagnostic mode
      // does this. Bounded to avoid looping on a failing/lost context.
      for(let i=0;i<16;i++){const x=gl.getError();if(x===gl.NO_ERROR)break;out.push(x);}
      return out;
    };
    function info(){
      const r=renderer.info||{},p=r.programs||[],bad=p.filter(x=>x.diagnostics?.runnable===false);
      return {memory:{...(r.memory||{})},render:{...(r.render||{})},programs:p.length,badPrograms:bad.map(x=>({id:x.id,name:x.name,runnable:false}))};
    }
    function bound(){
      if(!gl||gl.isContextLost())return {lost:true};
      const fb=gl.getParameter(gl.FRAMEBUFFER_BINDING);
      return {lost:false,defaultFramebuffer:fb===null,framebufferStatus:gl.checkFramebufferStatus(gl.FRAMEBUFFER),
        readFormat:gl.getParameter(gl.IMPLEMENTATION_COLOR_READ_FORMAT),readType:gl.getParameter(gl.IMPLEMENTATION_COLOR_READ_TYPE)};
    }
    function event(type){events.push({type,at:now()});if(events.length>32)events.shift();}
    renderer.domElement?.addEventListener?.('webglcontextlost',()=>event('contextlost'));
    renderer.domElement?.addEventListener?.('webglcontextrestored',()=>event('contextrestored'));
    function mark(stage,extra={}){
      let gpu;
      try{gpu={...bound(),errors:errors(),info:info()};}
      catch(e){gpu={diagnosticError:String(e?.message||e)};}
      const row={stage,at:now(),...gpu,...extra};
      rows.push(row);if(rows.length>80)rows.shift();
      return row;
    }
    function half(x){const sign=x&32768?-1:1,exp=(x>>10)&31,m=x&1023;return exp===31?(m?NaN:sign*Infinity):sign*(exp===0?Math.pow(2,-14)*m/1024:Math.pow(2,exp-15)*(1+m/1024));}
    const grid=Object.freeze([.1,.3,.5,.7,.9].flatMap(y=>[.1,.3,.5,.7,.9].map(x=>[x,y])));
    function readBound(stage,width,height,points=grid){
      const row=mark(stage,{width,height});
      if(row.lost)return {...row,readback:'context-lost'};
      if(!Number.isInteger(width)||!Number.isInteger(height)||width<1||height<1)return {...row,readback:'invalid-size'};
      if(row.framebufferStatus!==gl.FRAMEBUFFER_COMPLETE)return {...row,readback:'incomplete-framebuffer'};
      const format=row.readFormat,type=row.readType;
      const channels=format===gl.RGBA?4:format===gl.RGB?3:0;
      const kind=type===gl.UNSIGNED_BYTE?'uint8':type===gl.FLOAT?'float32':type===gl.HALF_FLOAT||type===0x8d61?'float16':null;
      if(!channels||!kind)return {...row,readback:'unsupported-implementation-read-format/type'};
      const xy=points.map(([x,y])=>[Math.max(0,Math.min(width-1,Math.floor(x*width))),Math.max(0,Math.min(height-1,Math.floor(y*height)))]);
      const values=[];
      // One read per sample row, not a full image or extra render. Use
      // implementation-reported type; decode HALF_FLOAT as linear values.
      for(const y of [...new Set(xy.map(v=>v[1]))]){
        const xs=xy.filter(v=>v[1]===y).map(v=>v[0]),min=Math.min(...xs),max=Math.max(...xs),n=(max-min+1)*channels;
        const data=kind==='uint8'?new Uint8Array(n):kind==='float32'?new Float32Array(n).fill(NaN):new Uint16Array(n).fill(0x7e00);
        gl.readPixels(min,y,max-min+1,1,format,type,data);
        for(const x of xs){const rgb=[0,1,2].map(k=>{const v=data[(x-min)*channels+k];return kind==='uint8'?v/255:kind==='float16'?half(v):v;});
          values.push({xy:[x,y],rgb:rgb.map(v=>Number.isFinite(v)?v:null)});
        }
      }
      const after=errors(),valid=values.filter(v=>v.rgb.every(Number.isFinite)),lum=valid.map(v=>v.rgb[0]*.2126+v.rgb[1]*.7152+v.rgb[2]*.0722).sort((a,b)=>a-b);
      return {...row,readback:after.length?'read-error':valid.length!==values.length?'nonfinite':'ok',kind,afterErrors:after,
        // Never infer a failed material from natural darkness. These are
        // sparse actual samples and must be compared at the same camera.
        samples:values,finitePixels:valid.length,luminance:lum.length?{min:lum[0],median:lum[Math.floor(lum.length/2)],max:lum.at(-1)}:null};
    }
    function sampleTarget(stage,target,points){
      if(gl.isContextLost()||!target)return mark(stage,{readback:'target-unavailable'});
      const old=renderer.getRenderTarget(),face=renderer.getActiveCubeFace?.()??0,mip=renderer.getActiveMipmapLevel?.()??0;
      try{renderer.setRenderTarget(target);const row=readBound(stage,target.width,target.height,points);
        rows[rows.length-1]=row;return row;
      }catch(e){return mark(stage,{readback:'exception',error:String(e?.message||e)});}
      finally{renderer.setRenderTarget(old,face,mip);}
    }
    function env(t){return t?{name:t.name,mapping:t.mapping,type:t.type,colorSpace:t.colorSpace,width:t.image?.width??null,height:t.image?.height??null,isRenderTargetTexture:!!t.isRenderTargetTexture}:null;}
    function materialState(scene){
      const selected=new Set(['floor12cmBoards','rearConcretePanel','consoleTop','sofaUpholsteryBase','orangeTablePaintedSolidTop','glazedCeilingPanel']);
      const examples={},masks={withMask:0,missingAttribute:0,wrongCount:0};
      scene.traverse(o=>{
        if(!o.isMesh)return;
        const materials=Array.isArray(o.material)?o.material:[o.material],a=o.geometry?.attributes?.ep01LightVis,pos=o.geometry?.attributes?.position;
        if(materials.some(m=>m?.userData?.ep01Grade3Mask)){
          masks.withMask++;if(!a)masks.missingAttribute++;else if(a.count!==pos?.count)masks.wrongCount++;
        }
        if(!selected.has(o.name)||Object.hasOwn(examples,o.name))return;
        const vals=a?.array,ranges=vals?[[Infinity,-Infinity],[Infinity,-Infinity],[Infinity,-Infinity]]:null;let nonfinite=0;
        if(vals)for(let i=0;i<vals.length;i++){const x=vals[i],r=ranges[i%3];if(Number.isFinite(x)){r[0]=Math.min(r[0],x);r[1]=Math.max(r[1],x);}else nonfinite++;}
        const maps=m=>Object.fromEntries(['map','normalMap','roughnessMap','aoMap','envMap'].map(k=>{const t=m?.[k];return[k,t?{name:t.name,width:t.image?.width??null,height:t.image?.height??null,colorSpace:t.colorSpace}:null];}));
        examples[o.name]={visible:o.visible,vertices:pos?.count??null,lightVis:vals?{count:a.count,ranges,nonfinite}:null,materials:materials.map(m=>({name:m?.name,type:m?.type,color:m?.color?.toArray(),roughness:m?.roughness,metalness:m?.metalness,envMapIntensity:m?.envMapIntensity,normalScale:m?.normalScale?.toArray(),grade3Mask:!!m?.userData?.ep01Grade3Mask,maps:maps(m)}))};
      });
      return {masks,examples};
    }
    function sceneState(scene,camera,photo){
      const lights=scene.children.filter(x=>x.isLight).map(l=>({name:l.name,type:l.type,visible:l.visible,intensity:l.intensity,color:l.color?.toArray(),position:l.position?.toArray(),
        shadow:l.castShadow?{size:l.shadow?.mapSize?.toArray(),allocated:l.shadow?.map?{width:l.shadow.map.width,height:l.shadow.map.height}:null}:null}));
      return {env:env(scene.environment),lights,exposure:renderer.toneMappingExposure,toneMapping:renderer.toneMapping,outputColorSpace:renderer.outputColorSpace,
        shadows:{enabled:renderer.shadowMap?.enabled,autoUpdate:renderer.shadowMap?.autoUpdate},photoDepth:!!photo?.depth,
        materials:materialState(scene),camera:{position:camera.position.toArray(),fov:camera.fov,near:camera.near,far:camera.far,aspect:camera.aspect,cutaway:!!camera.userData.cutaway}};
    }
    function request(reason){requested=String(reason).slice(0,96);}
    function begin(scene,camera,photo,mode){
      if(requested===null)return false;
      let state;try{state=sceneState(scene,camera,photo);}catch(e){state={diagnosticError:String(e?.message||e)};}
      active={id:++serial,reason:requested,mode,at:now(),scene:state,passes:[]};requested=null;return true;
    }
    function pixels(stage,width,height){
      if(!active)return;
      try{active.passes.push(readBound(stage,width,height));}
      catch(e){active.passes.push({stage,width,height,readback:'exception',error:String(e?.message||e)});}
    }
    function finish(error=null){
      if(!active)return;
      active.error=error?String(error?.message||error):null;frames.push(active);if(frames.length>12)frames.shift();active=null;try{listener();}catch(e){events.push({type:"diagnostic-ui-error",at:now(),message:String(e?.message||e)});}
    }
    function report(){return {scope:'opt-in actual GL observations; no frame validity, image, performance or acceptance claim',gl:{webgl2:renderer.capabilities?.isWebGL2,
      maxTextures:renderer.capabilities?.maxTextures,maxVertexTextures:renderer.capabilities?.maxVertexTextures,maxTextureSize:renderer.capabilities?.maxTextureSize},
      marks:rows.slice(),frames:frames.slice(),contextEvents:events.slice()};}
    return Object.freeze({enabled:true,mark,sampleTarget,request,begin,pixels,finish,report,onUpdate:fn=>{listener=fn;}});
  }
  // Native page controls, only in ?renderProbe=1. No portal/global controls
  // or normal-page changes. The panel can be collapsed for visual checks.
  function mount({document,controls,trace,requestDraw}){
    if(!controls.enabled||!trace.enabled)return null;
    const panel=document.getElementById('panel');if(!panel)return null;
    const section=document.createElement('details'),title=document.createElement('summary'),result=document.createElement('pre');
    section.id='renderProbeControls';section.open=true;title.textContent='渲染排查（非正式画质）';section.append(title);
    const buttons=new Map(),update=()=>{const group=controls.group();for(const item of group.items){const b=buttons.get(item.id);b.disabled=item.disabled;b.setAttribute('aria-pressed',String(item.active));}
      const r=trace.report(),f=r.frames.at(-1);result.textContent=JSON.stringify({mode:controls.state().mode,latestFrame:f||null,contextEvents:r.contextEvents,pmrem:r.marks.find(x=>x.stage==='pmrem-initial'),boot:r.marks.filter(x=>x.stage.startsWith('boot:')).map(x=>({stage:x.stage,errors:x.errors,framebufferStatus:x.framebufferStatus,diagnosticError:x.diagnosticError,info:x.info}))},null,2);};
    for(const item of controls.group().items){const b=document.createElement('button');b.className='act-btn';b.type='button';b.textContent=item.label;
      b.addEventListener('click',()=>{if(controls.set(item.id.slice('ep01:renderProbe:'.length)))update();});section.append(b);buttons.set(item.id,b);}
    const read=document.createElement('button');read.className='act-btn';read.type='button';read.textContent='读取本机位实际绘制统计';read.addEventListener('click',requestDraw);
    section.append(read);result.style.whiteSpace='pre-wrap';result.style.fontSize='10px';result.style.maxHeight='22vh';result.style.overflow='auto';result.setAttribute('aria-label','真实绘制统计');section.append(result);
    panel.prepend(section);trace.onUpdate(update);update();return section;
  }
  return Object.freeze({create,telemetry,mount});
});

/* EP01 explicit first-frame / ongoing renderer watcher. State mode never
 * queries GL or reads pixels. Async mode queues bounded WebGL2 pixel-pack
 * copies after the actual HDR/display draw, never gl.finish or waits.
 * No render, target, texture, shader, camera, light or gameplay change. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=Object.freeze({...module.exports,watch:api});else root.EP01RenderWatch=api;})(globalThis,function(){
'use strict';
function select(query,probeEnabled=false){const q=new URLSearchParams(query),v=q.getAll('renderWatch');return !probeEnabled&&v.length===1&&['state','async'].includes(v[0])?v[0]:null;}
const half=x=>{const sign=x&32768?-1:1,exp=(x>>10)&31,m=x&1023;return exp===31?(m?NaN:sign*Infinity):sign*(exp===0?2**-14*m/1024:2**(exp-15)*(1+m/1024));};
const grid=Object.freeze([.1,.3,.5,.7,.9].flatMap(y=>[.1,.3,.5,.7,.9].map(x=>[x,y]))),names=['floor12cmBoards','rearConcretePanel','consoleTop','sofaUpholsteryBase','orangeTablePaintedSolidTop','eastDoorLeafWood','glazedCeilingPanel','linenCurtainVolume'];
function create({renderer,T,mode=null,now=()=>performance.now(),host=globalThis}={}){
 if(!['state','async'].includes(mode))return Object.freeze({enabled:false});
 const asyncMode=mode==='async';let gl=null;try{if(asyncMode&&renderer.capabilities?.isWebGL2)gl=renderer.getContext?.();}catch(_){}
 const canAsync=!!gl&&['createBuffer','bindBuffer','bufferData','readPixels','fenceSync','clientWaitSync','getBufferSubData','deleteBuffer','deleteSync','getParameter','checkFramebufferStatus','isContextLost'].every(k=>typeof gl[k]==='function')&&typeof gl.PIXEL_PACK_BUFFER==='number'&&typeof gl.SYNC_GPU_COMMANDS_COMPLETE==='number';
 const first=[],recent=[],events=[],pending=[],textureCache=new WeakMap(),maskCache=new WeakMap();
 let selected=null,active=null,serial=0,generation=0,lost=false,disposed=false,context=()=>null,dropped=0;
 const event=(type,extra={})=>{events.push({type,at:now(),generation,...extra});if(events.length>32)events.shift();};
 function release(p,contextLost=false){if(!contextLost&&canAsync){try{if(p.sync)gl.deleteSync(p.sync);}catch(_){}try{if(p.buffer)gl.deleteBuffer(p.buffer);}catch(_){}}}
 function lostContext(){if(lost)return;lost=true;generation++;event('contextlost');for(const p of pending){p.pass.status='context-lost';release(p,true);}pending.length=0;}
 function restoredContext(){lost=false;selected=null;event('contextrestored');}
 function dispose(){if(disposed)return;disposed=true;for(const p of pending){p.pass.status='disposed';release(p,lost||!!(gl&&gl.isContextLost()));}pending.length=0;renderer.domElement?.removeEventListener?.('webglcontextlost',lostContext);renderer.domElement?.removeEventListener?.('webglcontextrestored',restoredContext);host.removeEventListener?.('pagehide',dispose);}
 renderer.domElement?.addEventListener?.('webglcontextlost',lostContext);renderer.domElement?.addEventListener?.('webglcontextrestored',restoredContext);host.addEventListener?.('pagehide',dispose);
 function numeric(x){return Number.isFinite(x)?x:null;}
 function info(){const r=renderer.info||{},p=r.programs||[];return{memory:{...(r.memory||{})},render:{...(r.render||{})},programs:p.map(x=>({id:x.id,name:x.name,usedTimes:x.usedTimes,runnable:x.diagnostics?.runnable??null})),badPrograms:p.filter(x=>x.diagnostics?.runnable===false).map(x=>({id:x.id,name:x.name,programLog:String(x.diagnostics?.programLog||'').slice(0,400)}))};}
 function texture(t,scan=false){
  if(!t)return null;const im=t.image,s=t.source,row={uuid:t.uuid,id:t.id,name:t.name,type:t.type,mapping:t.mapping,colorSpace:t.colorSpace,version:t.version,sourceVersion:s?.version,renderTarget:!!t.isRenderTargetTexture,dataTexture:!!t.isDataTexture,width:im?.width??null,height:im?.height??null};
  if(scan&&im?.data){const a=im.data,old=textureCache.get(t),key=[a,s?.version,t.version];if(old&&old.key.every((v,i)=>v===key[i]))row.cpu=old.data;else{
   let finite=0,min=Infinity,max=-Infinity,hash=2166136261;const isHalf=t.type===T?.HalfFloatType;
   for(let i=0;i<a.length;i++){const x=isHalf?half(a[i]):a[i];if(Number.isFinite(x)){finite++;min=Math.min(min,x);max=Math.max(max,x);}}
   const bytes=new Uint8Array(a.buffer,a.byteOffset,a.byteLength);for(let i=0;i<bytes.length;i++)hash=Math.imul(hash^bytes[i],16777619);
   row.cpu={length:a.length,finite,min:numeric(min),max:numeric(max),byteFNV:(hash>>>0).toString(16)};textureCache.set(t,{key,data:row.cpu});
  }}return row;
 }
 function mask(o){const a=o.geometry?.attributes?.ep01LightVis,pos=o.geometry?.attributes?.position;if(!a)return{present:false};const old=maskCache.get(a);if(old&&old.version===a.version)return old.row;
  let nonfinite=0,ranges=[[Infinity,-Infinity],[Infinity,-Infinity],[Infinity,-Infinity]];for(let i=0;i<a.array.length;i++){const x=a.array[i];if(!Number.isFinite(x)){nonfinite++;continue;}let r=ranges[i%3];r[0]=Math.min(r[0],x);r[1]=Math.max(r[1],x);}
  const row={present:true,version:a.version,count:a.count,positionCount:pos?.count,nonfinite,ranges:ranges.map(r=>r.map(numeric))};maskCache.set(a,{version:a.version,row});return row;
 }
 function sceneState(scene){if(!selected){selected={};for(const n of names){const o=scene.getObjectByName(n);if(o?.isMesh)selected[n]=o;}}
  const materials={};for(const [n,o] of Object.entries(selected)){const m=Array.isArray(o.material)?o.material:[o.material];materials[n]={mesh:o.name,uuid:o.uuid,geometry:o.geometry?.uuid,visible:o.visible,mask:mask(o),values:m.filter(Boolean).map(x=>({name:x.name,uuid:x.uuid,version:x.version,type:x.type,grade3Mask:!!x.userData?.ep01Grade3Mask,color:x.color?.toArray(),roughness:numeric(x.roughness),metalness:numeric(x.metalness),envMapIntensity:numeric(x.envMapIntensity),normalScale:x.normalScale?.toArray(),maps:Object.fromEntries(['map','normalMap','roughnessMap','metalnessMap','aoMap','envMap'].map(k=>[k,texture(x[k])]))}))};}
  const ltc={};for(const k of ['LTC_FLOAT_1','LTC_FLOAT_2','LTC_HALF_1','LTC_HALF_2'])ltc[k]=texture(T?.UniformsLib?.[k],true);
  return {environment:texture(scene.environment),background:scene.background?.isColor?scene.background.toArray():texture(scene.background),ltc,
   lights:scene.children.filter(o=>o.isLight).map(o=>({name:o.name,uuid:o.uuid,type:o.type,visible:o.visible,intensity:numeric(o.intensity),color:o.color?.toArray(),position:o.position?.toArray(),quaternion:o.quaternion?.toArray(),width:numeric(o.width),height:numeric(o.height),shadow:o.castShadow?{autoUpdate:o.shadow?.autoUpdate,needsUpdate:o.shadow?.needsUpdate,size:o.shadow?.mapSize?.toArray(),allocated:!!o.shadow?.map}:null})),
   exposure:numeric(renderer.toneMappingExposure),toneMapping:renderer.toneMapping,outputColorSpace:renderer.outputColorSpace,shadow:{enabled:renderer.shadowMap?.enabled,autoUpdate:renderer.shadowMap?.autoUpdate,needsUpdate:renderer.shadowMap?.needsUpdate},materials};
 }
 function begin(scene,camera,photo,probeMode){
  if(disposed)return false;
  // No GL call, heavy scene scan, render or framebuffer read before the
  // first actual renderer draw. Context/source snapshot is only metadata.
  active={id:++serial,at:now(),generation,mode:probeMode,source:context(),camera:{position:camera.position.toArray(),quaternion:camera.quaternion.toArray(),fov:camera.fov,near:camera.near,far:camera.far,aspect:camera.aspect,cutaway:!!camera.userData.cutaway},photoDepth:!!photo?.depth,passes:[],sceneRef:scene};
  return true;
 }
 function poll(){
  if(!canAsync||disposed||lost)return;
  if(gl.isContextLost()){lostContext();return;}
  for(let i=pending.length-1;i>=0;i--){const p=pending[i];let prior=null,bound=false;
   try{const status=gl.clientWaitSync(p.sync,0,0);if(status===gl.TIMEOUT_EXPIRED)continue;if(status!==gl.ALREADY_SIGNALED&&status!==gl.CONDITION_SATISFIED)throw Error('fence wait failed '+status);
    prior=gl.getParameter(gl.PIXEL_PACK_BUFFER_BINDING);gl.bindBuffer(gl.PIXEL_PACK_BUFFER,p.buffer);bound=true;
    const data=new p.Array(p.points.length*p.channels);gl.getBufferSubData(gl.PIXEL_PACK_BUFFER,0,data);
    const values=p.points.map((xy,i)=>{const k=i*p.channels,raw=[0,1,2].map(j=>data[k+j]),rgb=raw.map(v=>p.kind==='float16'?half(v):p.kind==='uint8'?v/255:v),untouched=Array.from(data.slice(k,k+p.channels)).every(v=>p.kind==='float32'?Number.isNaN(v):v===p.sentinel);return{xy,rgb:rgb.map(numeric),untouched};});
    const valid=values.filter(v=>!v.untouched&&v.rgb.every(Number.isFinite)),lum=valid.map(v=>v.rgb[0]*.2126+v.rgb[1]*.7152+v.rgb[2]*.0722).sort((a,b)=>a-b);
    p.pass.status=valid.length===values.length?'ok':'nonfinite-or-unwritten';p.pass.samples=values;p.pass.finitePixels=valid.length;p.pass.luminance=lum.length?{min:lum[0],median:lum[Math.floor(lum.length/2)],max:lum.at(-1)}:null;p.pass.receivedAt=now();
   }catch(e){p.pass.status='readback-failed';p.pass.error=String(e?.message||e);}
   finally{if(bound)try{gl.bindBuffer(gl.PIXEL_PACK_BUFFER,prior);}catch(_){}if(p.pass.status!=='pending'){pending.splice(i,1);release(p);}}
  }
 }
 function queue(pass,width,height){
  if(!canAsync){pass.status='async-unsupported';return;}
  if(lost||gl.isContextLost()){pass.status='context-lost';return;}
  // Never stall or evict an in-flight first observed frame. Bounded
  // pending copies; later busy-frame samples may be explicitly dropped.
  if(pending.length>=8){pass.status='queue-full';dropped++;return;}
  if(!Number.isInteger(width)||!Number.isInteger(height)||width<1||height<1){pass.status='invalid-size';return;}
  let buffer=null,sync=null,prior=null,bound=false;
  try{
   const format=gl.getParameter(gl.IMPLEMENTATION_COLOR_READ_FORMAT),type=gl.getParameter(gl.IMPLEMENTATION_COLOR_READ_TYPE),channels=format===gl.RGBA?4:format===gl.RGB?3:0;
   const kind=type===gl.UNSIGNED_BYTE?'uint8':type===gl.FLOAT?'float32':type===gl.HALF_FLOAT||type===0x8d61?'float16':null;
   pass.readFormat=format;pass.readType=type;pass.defaultFramebuffer=gl.getParameter(gl.READ_FRAMEBUFFER_BINDING)===null;pass.framebufferStatus=gl.checkFramebufferStatus(gl.READ_FRAMEBUFFER);if(pass.framebufferStatus!==gl.FRAMEBUFFER_COMPLETE){pass.status='incomplete-framebuffer';return;}
   if(!channels||!kind){pass.status='read-format-unsupported';return;}
   // Avoid any pack-state changes. Reject an unexpected non-default
   // caller pack layout rather than resetting renderer state.
   const align=gl.getParameter(gl.PACK_ALIGNMENT);
   if(![1,2,4,8].includes(align)||gl.getParameter(gl.PACK_ROW_LENGTH)!==0||gl.getParameter(gl.PACK_SKIP_ROWS)!==0||gl.getParameter(gl.PACK_SKIP_PIXELS)!==0){pass.status='nondefault-pack-layout';return;}
   const ArrayType=kind==='uint8'?Uint8Array:kind==='float32'?Float32Array:Uint16Array,bytes=ArrayType.BYTES_PER_ELEMENT,stride=channels*bytes;if(stride%align!==0){pass.status='unsupported-pack-alignment';return;}
   // 1x1 individual reads need no row padding, but each byte offset
   // must be a multiple of the selected component size.
   const points=grid.map(([x,y])=>[Math.min(width-1,Math.floor(x*width)),Math.min(height-1,Math.floor(y*height))]);
   const sentinel=kind==='uint8'?0xa5:kind==='float16'?0x7e00:NaN,initial=new ArrayType(points.length*channels).fill(sentinel);
   prior=gl.getParameter(gl.PIXEL_PACK_BUFFER_BINDING);buffer=gl.createBuffer();if(!buffer)throw Error('pixel pack buffer unavailable');
   gl.bindBuffer(gl.PIXEL_PACK_BUFFER,buffer);bound=true;gl.bufferData(gl.PIXEL_PACK_BUFFER,initial,gl.STREAM_READ);
   for(let i=0;i<points.length;i++)gl.readPixels(points[i][0],points[i][1],1,1,format,type,i*stride);
   sync=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0);if(!sync)throw Error('pixel fence unavailable');
   pass.status='pending';pass.kind=kind;pass.points=points.length;pending.push({pass,buffer,sync,points,channels,kind,Array:ArrayType,sentinel});buffer=sync=null;
  }catch(e){pass.status='queue-failed';pass.error=String(e?.message||e);}
  finally{if(bound)try{gl.bindBuffer(gl.PIXEL_PACK_BUFFER,prior);}catch(_){}if(buffer||sync)release({buffer,sync});}
 }
 function pixels(stage,width,height){if(!active||disposed)return;const scene=active.sceneRef,pass={stage,width,height,at:now(),info:info(),status:asyncMode?'not-queued':'state-only'};
  // HDR callback runs before Photography restores temporary local light
  // visibility; report the actual pass state separate from final scene.
  if(stage==='linear-hdr'||stage==='direct-display'){pass.actualLights=scene.children.filter(o=>o.isLight).map(o=>({name:o.name,uuid:o.uuid,visible:o.visible,intensity:numeric(o.intensity),shadowAllocated:!!o.shadow?.map}));pass.environment=texture(scene.environment);}
active.passes.push(pass);if(asyncMode)queue(pass,width,height);}
 function finish(error=null){
  if(!active)return;const f=active;active=null;
  // Capture actual current CPU scene/texture/lighting state only after
  // the draw. This includes first bad render or draw exception.
  f.error=error?String(error?.message||error):null;f.finishedAt=now();try{f.scene=sceneState(f.sceneRef);}catch(e){f.scene={error:String(e?.message||e)};}delete f.sceneRef;
  if(first.length<8)first.push(f);else{recent.push(f);if(recent.length>24)recent.shift();}
  // Fence polling is nonblocking and only performed after a real draw,
  // or when the operator explicitly reads the existing receipt.
  if(asyncMode)poll();
 }
 function report(){if(asyncMode)poll();return{scope:'opt-in post-draw state and sparse actual pass receipt; no auto failure, realtime/FPS or full-image assertion',mode,asyncSupported:canAsync,contextGeneration:generation,contextLost:lost,contextEvents:events.slice(),pending:pending.length,dropped,first:first.slice(),recent:recent.slice()};}
 return Object.freeze({enabled:true,mode,begin,pixels,finish,report,setContext:fn=>{context=fn;},dispose,noteError:(where,e)=>event('watch-error',{where,message:String(e?.message||e)})});
}
function combine(probe,watch){
 if(!watch.enabled)return probe;
 const call=(where,args)=>{try{watch[where](...args);}catch(e){watch.noteError(where,e);}};return Object.freeze({...probe,begin(...args){probe.begin?.(...args);call('begin',args);},pixels(...args){probe.pixels?.(...args);call('pixels',args);},finish(...args){probe.finish?.(...args);call('finish',args);}});
}
function mount({document,watch,controls,requestDraw}){
 if(!watch.enabled)return null;const panel=document.getElementById('panel');if(!panel)return null;
 const section=document.createElement('details'),title=document.createElement('summary'),result=document.createElement('pre'),read=document.createElement('button');
 section.id='renderWatchControls';title.textContent='渲染监视（只读观察／单因素排查）';section.append(title);read.className='act-btn';read.type='button';read.textContent='读取已发生帧（不重绘）';
 const refresh=()=>{result.textContent=JSON.stringify(watch.report(),null,2);};read.addEventListener('click',refresh);section.append(read);
 // Explicit single-factor changes use the already reversible diagnostic
 // mode controller. Initial state is baseline; no hidden extra draw.
 const buttons=new Map(),update=()=>{for(const item of controls.group().items){const b=buttons.get(item.id);b.disabled=item.disabled;b.setAttribute('aria-pressed',String(item.active));}};
 for(const item of controls.group().items){const b=document.createElement('button');b.className='act-btn';b.type='button';b.textContent=item.label;b.addEventListener('click',()=>{if(controls.set(item.id.slice('ep01:renderProbe:'.length)))update();});section.append(b);buttons.set(item.id,b);}
 const redraw=document.createElement('button');redraw.className='act-btn';redraw.type='button';redraw.textContent='明确重绘同机位';redraw.addEventListener('click',requestDraw);section.append(redraw);
 result.style.whiteSpace='pre-wrap';result.style.fontSize='10px';result.style.maxHeight='28vh';result.style.overflow='auto';result.setAttribute('aria-label','已发生真实渲染帧观察');section.append(result);panel.prepend(section);update();return section;
}
return Object.freeze({select,create,combine,mount});
});
