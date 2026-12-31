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
