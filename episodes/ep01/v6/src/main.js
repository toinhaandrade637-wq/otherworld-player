/* EP01 巨人住宅 · V3 按母图重构版入口逻辑（渲染、机位、交互、规则演示）
 * 入口：episodes/ep01/index.html
 * 标准：otherworld-player docs/production-standard.md（结构/规则基线 + look-dev 观感，不宣称影视级）
 */
(async function () {
  'use strict';
  const T = window.THREE, L = window.EP01Layout, Game = window.EP01Game, Space=window.EP01Space, Story=window.EP01Story;
  const $ = id => document.getElementById(id);
  const CAMERAS = L.CAMERAS;
  let activeCamId = CAMERAS[0].id, activeReviewId=null, playWhole=false, walkView=null, liveFocus=false, livePaths=false, livePathGroup=null, lastPathDraw=-Infinity;

  /* ---------- 观感贴图（概念图裁切 /assets/tex，look-dev 临时材质） ---------- */
  const TEX_FILES = ['concrete_panel', 'rattan_clean', 'slats', 'rug2', 'tapestry', 'greenmat',
    'painting_tiger', 'painting_chair', 'painting_kite', 'painting_rabbit', 'painting_kids', 'painting_red', 'painting_redround',
    'under_sofa_tiger', 'painting_photo', 'painting_kid', 'art_checker', 'art_cat'];
  const MORE_TEX={oakNormal:'assets/pbr/oak-normalMap.webp',woodColor:'assets/pbr/oak-map.jpg',oldPlank:'assets/pbr/planks-map.jpg',oldNormal:'assets/pbr/planks-normalMap.webp',oldRough:'assets/pbr/planks-roughnessMap.webp'};
  for(const [label,key] of Object.entries({floor:'board',oak:'oak_wood_planks',linen:'rough_linen',carpet:'dirty_carpet',concrete:'brushed_concrete',hessian:'hessian_380'})){
    for(const [type,suffix] of Object.entries({Color:'diff',Normal:'nor_gl',Rough:'rough'})) MORE_TEX['v6'+label+type]='assets/pbr-v6/'+key+'_'+suffix+'.jpg';
  }
  // Two cotton maps are used on the upholstered items added in R15.
  MORE_TEX.v6jerseyNormal='assets/pbr-v6/cotton_jersey_nor_gl.jpg';
  MORE_TEX.v6jerseyRough='assets/pbr-v6/cotton_jersey_rough.jpg';
  TEX_FILES.push(...Object.keys(MORE_TEX));
  function texUrl(name) {
    if(MORE_TEX[name])return MORE_TEX[name];
    // index.html 里有隐藏的 <img data-tex="…"> 预载标签：本地相对路径可用，发布后由平台改写的 URL 也能读到
    const el = document.querySelector('img[data-tex="' + name + '"]');
    return (el && el.src) ? el.src : ('assets/tex/' + name + '.jpg');
  }
  function loadTextures() {
    const loader = new T.TextureLoader();
    return Promise.all(TEX_FILES.map(name => new Promise(res => {
      loader.load(texUrl(name), t => {
        t.colorSpace = /Normal|Rough/.test(name)?T.NoColorSpace:T.SRGBColorSpace;
        t.wrapS = t.wrapT = T.RepeatWrapping;
        t.anisotropy = 4;
        res([name, t]);
      }, undefined, () => { console.warn('EP01 tex missing: ' + name); res([name, null]); });
    }))).then(pairs => Object.fromEntries(pairs));
  }
  function makeEnvTexture() {
    const c = document.createElement('canvas'); c.width = 512; c.height = 256;
    const g = c.getContext('2d');
    const grd = g.createLinearGradient(0, 0, 0, 256);
    grd.addColorStop(0, '#fff4e0'); grd.addColorStop(0.32, '#f3e4c9'); grd.addColorStop(0.55, '#d6c1a2');
    grd.addColorStop(0.76, '#96795c'); grd.addColorStop(1, '#6a543f');
    g.fillStyle = grd; g.fillRect(0, 0, 512, 256);
    g.fillStyle = 'rgba(255,250,236,0.92)'; g.fillRect(30, 70, 120, 96);       // 窗侧亮区
    g.fillStyle = 'rgba(255,238,205,0.75)'; g.fillRect(0, 0, 512, 34);          // 顶部天花光
    const t = new T.CanvasTexture(c); t.mapping = T.EquirectangularReflectionMapping; t.colorSpace = T.SRGBColorSpace;
    return t;
  }

  /* ---------- 嵌入门户时不叠两层界面 ---------- */
  try { if (window.self !== window.top) document.body.classList.add('embedded'); } catch (_) { document.body.classList.add('embedded'); }

  /* ---------- 渲染器 ---------- */
  let renderer;
  try {
    renderer = new T.WebGLRenderer({ antialias: new URLSearchParams(location.search).get("quality")==="lite", alpha: false, powerPreference: 'high-performance' });
  } catch (e) {
    const el = $('loadText'); if (el) el.textContent = '设备未能建立 WebGL 图形环境。';
    throw e;
  }
  const renderProbeTrace=window.EP01RenderDiagnostic.telemetry({renderer,enabled:new URLSearchParams(location.search).get('renderProbe')==='1'});
  const rendererWatch=window.EP01RenderWatch.create({renderer,T,mode:window.EP01RenderWatch.select(location.search,renderProbeTrace.enabled)});
  const renderTrace=window.EP01RenderWatch.combine(renderProbeTrace,rendererWatch);
  renderTrace.mark?.('renderer-created');
  const bootOverlap=new URLSearchParams(location.search).get("bootOverlap")==="1";
  const catQuery=new URLSearchParams(location.search);
  // The verified static source uses renderer-owned resources by default.
  // Keep the exact original authored loader as a reversible legacy diagnostic.
  // Unknown or duplicate explicit values use that legacy path.
  const catNamespaceParams=new URLSearchParams(location.search).getAll('catNamespace');
  const catGlobalNamespace=catNamespaceParams.length===0||(catNamespaceParams.length===1&&catNamespaceParams[0]==='global160');
  const catMaterialParams=new URLSearchParams(location.search).getAll('catMaterial');
  const catDielectric0=catGlobalNamespace&&catMaterialParams.length===1&&catMaterialParams[0]==='dielectric0';
  const catNormalParams=new URLSearchParams(location.search).getAll('catNormal');
  const catSourceNormal1k=catGlobalNamespace&&catNormalParams.length===1&&catNormalParams[0]==='source1k';
  const catEyeParams=new URLSearchParams(location.search).getAll('catEye');
  const catEyeWet140=catGlobalNamespace&&catMaterialParams.length===0&&catNormalParams.length===0&&catEyeParams.length===1&&catEyeParams[0]==='wet140';
  const loadRiggedCat=async()=>await (await import(catEyeWet140?"./vendor/shortcoat-cat-eye-brdf-review.js?v=source-eye-wet140-review-r65":catSourceNormal1k?"./vendor/shortcoat-cat-source-normal-review.js?v=source-normal-vector1k-review-r60":catGlobalNamespace?"./vendor/shortcoat-cat-global-static.js?v=static-global160-owned-buffer-r56-dielectric-review":"./vendor/shortcoat-cat.js?v=A31-fixed-source-maps")).loadCat(...(catDielectric0?[{dielectric0:true}]:[]));
  // Opt-in network scheduling test only: both exact payloads are still
  // required before world construction. Observe early rejections immediately.
  const earlyTextureLoad=bootOverlap?loadTextures():null;
  const earlyCatLoad=bootOverlap?loadRiggedCat():null;
  earlyTextureLoad?.catch(()=>{});
  earlyCatLoad?.catch(()=>{});
  let renderMs=0,qualityStorage=null;
  try{qualityStorage=window.localStorage;}catch(_){}
  const graphicsQuality=window.EP01GraphicsQuality.create({renderer,viewport:()=>({width:window.innerWidth,height:window.innerHeight}),devicePixelRatio:()=>window.devicePixelRatio,storage:qualityStorage,deterministic:new URLSearchParams(location.search).get('qa')==='1'});
  renderer.outputColorSpace = T.SRGBColorSpace;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = .88;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  $('view').appendChild(renderer.domElement);
  renderer.domElement.tabIndex = 0;

  const restoreQuery=new URLSearchParams(location.search),restoreValues=restoreQuery.getAll('contextRestore');
  const restoreOptIn=restoreValues.length===1&&restoreValues[0]==='regen'&&!restoreQuery.has('qa');
  const forceValues=restoreQuery.getAll('contextRestoreTest'),forceRestoreTest=restoreOptIn&&forceValues.length===1&&forceValues[0]==='1';
  let originalEnvironmentTarget=null,rendererRecovery=null;
  // Explicit direct-page experiment only. No default/static/QA renderer path.
  const liveLossQueryValues=restoreQuery.getAll('liveLoss'),liveLossMaybe=window.self===window.top&&liveLossQueryValues.length===1&&liveLossQueryValues[0]==='hold'&&!restoreQuery.has('qa')&&!restoreQuery.has('contextRestore');
  if(liveLossMaybe)await import('./live-loss-hold.js?v=ep01-r68-live-loss-hold');
  const liveLossOptIn=liveLossMaybe&&window.EP01LiveLossHold.selected(location.search,window.self===window.top);
  const liveLossForceOptIn=liveLossOptIn&&window.EP01LiveLossHold.forceSelected(location.search,true);
  let liveLossLatch=null,liveLossClockWall=null,liveLossDrawSerial=0,liveLossPreStartLost=false,liveLossOverlay=null,liveLossText=null,liveLossForceButton=null,liveLossRestoreButton=null,liveLossForceExtension=null,liveLossForceRequested=false,liveLossRestoreRequested=false,liveLossEmergency=null;
  if(restoreOptIn)await import('./context-recovery.js?v=ep01-r63-context-restore');
  if(forceRestoreTest)await import('./context-force-test.js?v=ep01-r64-context-force');
  const scene = new T.Scene();
  scene.background = new T.Color(0x1c1612);
  const lightEnv=new T.Scene();lightEnv.background=new T.Color(0x6a6258);
  const envBox=(color,intensity,x,y,z,w,h,ry,rx=0)=>{let m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({color:new T.Color(color).multiplyScalar(intensity),side:T.DoubleSide}));m.position.set(x,y,z);m.rotation.set(rx,ry,0);lightEnv.add(m);};
  envBox(0xd7e4ed,4.5,-5,1.8,0,7,3,Math.PI/2);
  envBox(0xfff3db,1.3,0,3,0,12,8,0,Math.PI/2);
  envBox(0xc7bba7,.8,0,1.5,-5,12,3,0);
  {
    const pmrem=new T.PMREMGenerator(renderer),envTarget=pmrem.fromScene(lightEnv,.065);
    scene.environment=envTarget.texture;pmrem.dispose();if(restoreOptIn)originalEnvironmentTarget=envTarget;
    // Six face centres of the real PMREM LOD0 cubeUV atlas. Other atlas
    // regions can be unused; do not mistake their black texels for failure.
    if(renderTrace.enabled)renderTrace.sampleTarget('pmrem-initial',envTarget,[.125,.375].flatMap(y=>[1/6,.5,5/6].map(x=>[x,y])));
  }
  const camera = new T.PerspectiveCamera(60, 1, 0.012, 80);

  /* ---------- 光照（V2：暖阳光 + 环境反射 + 灯具点光） ---------- */
  const hemi = new T.HemisphereLight(0xfffbf4, 0x695c50, 0.30); scene.add(hemi);
  const sun = new T.DirectionalLight(0xfff5e8, 1.40);
  sun.position.set(-13, 6.4, 1.2); sun.target.position.set(1.8, 0.3, -0.6); scene.add(sun.target);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -11, right: 11, top: 8, bottom: -8, near: 0.5, far: 46 });
  sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.0012; sun.shadow.radius = 3; scene.add(sun);
  const localSun=new T.DirectionalLight(0xfff1db,.70);localSun.castShadow=true;localSun.shadow.mapSize.set(512,512);Object.assign(localSun.shadow.camera,{left:-.32,right:.32,top:.32,bottom:-.32,near:.03,far:8});localSun.shadow.bias=-.00012;localSun.shadow.normalBias=.00025;localSun.visible=false;scene.add(localSun,localSun.target);
  const fill = new T.DirectionalLight(0xbdd0e0, 0.12); fill.position.set(6, 6, 5); scene.add(fill);
  const pChand = new T.PointLight(0xffd7a2, 10, 10, 1.8); pChand.position.set(-0.3, 2.0, 0.35); scene.add(pChand);
  const pFloor = new T.PointLight(0xffcf94, 3.4, 5, 1.8); pFloor.position.set(6.95, 1.7, -3.5); scene.add(pFloor);
  const pDesk = new T.PointLight(0xffd39a, 2.4, 4, 1.8); pDesk.name='EP01DeskLanternBulbLight';pDesk.position.set(5.35, 1.08, 0.45); scene.add(pDesk);

  /* ---------- 世界（先载入观感贴图，载完再 ready） ---------- */
  // Keep loader milestones visible between the expensive synchronous stages.
  // This yields the browser task queue without reordering asset construction,
  // changing any geometry/material, or starting the actual game or its clock.
  function setBootLabel(id,label){
    const loading=$('loading'),status=$('loadText');
    if(loading)loading.dataset.bootStage=id;
    if(status)status.textContent=label;
    // The shared portal's real static poster obscures this child label.
    // Same-project, same-origin text-only status; never signals readiness.
    if(window.parent&&window.parent!==window&&location.origin!=='null'){
      try{window.parent.postMessage({type:'ep01:boot-progress',stage:id,text:label},location.origin);}catch(_){}
    }
  }
  async function bootStage(id,label){
    setBootLabel(id,label);
    renderTrace.mark?.('boot:'+id);
    if(new URLSearchParams(location.search).get('bootStageYield')!=='0')
      await new Promise(resolve=>setTimeout(resolve,0));
  }
  await bootStage('room-textures','正在载入客厅与道具材质…');
  const TX = await (earlyTextureLoad||loadTextures());
  await bootStage('cat-assets','正在载入固定短毛狸花猫模型…');
  try{window.EP01RiggedCat=await (earlyCatLoad||loadRiggedCat());}
  catch(e){setBootLabel('cat-assets-failed','狸花猫模型未能载入，请刷新或打开实拍对照。');throw Error("fixed short-coat tabby asset failed: "+e.message);}
  await bootStage('room-geometry','正在搭建房间实体与家具…');
  const world = window.buildEP01World(T, L, TX);
  scene.add(world.root);
  const hooks = world.hooks;
  if(hooks.deskLamp?.source)pDesk.position.copy(hooks.deskLamp.source);
  await bootStage('actor-models','正在配置六位人物及实体机关…');
  const stageView=window.EP01StageView.create(T,L,Story,world,TX);
  stageView.thirdView?.bind?.(stageView,world);
  window.EP01VisualGrade?.apply(T,world,scene,renderer,{textures:TX,stage:stageView.stage});
  await bootStage('cat-coat','正在配置狸花猫表面与毛发…');
const catGrade=(()=>{const meshes=[];hooks.catRig?.group?.traverse(o=>{if(!o.isMesh)return;let visible=true;for(let p=o;p;p=p.parent)visible=visible&&p.visible;const materials=(Array.isArray(o.material)?o.material:[o.material]).map(m=>({name:m.name,map:!!m.map,normalMap:!!m.normalMap,roughness:m.roughness,metalness:m.metalness,globalMaterial:m instanceof T.Material,textureOwnership:Object.fromEntries(Object.entries(m).filter(([,v])=>v?.isTexture).map(([k,v])=>[k,{texture:v instanceof T.Texture,source:v.source instanceof T.Source}]))}));meshes.push({name:o.name,visible,globalObject:o instanceof T.Object3D,globalGeometry:o.geometry instanceof T.BufferGeometry,vertices:o.geometry.attributes.position?.count??0,triangles:o.geometry.index?.count?o.geometry.index.count/3:0,materials});});return{ok:meshes.length===1&&meshes[0].visible,mode:"fixed Grab3D domestic short-haired tabby CC0 source mesh",namespaceMode:catGlobalNamespace?"global160":"legacy159",sourceAsset:"grab3d-cat-light.glb",faceFrozen:true,eyeSocketsFrozen:true,proceduralFace:false,skins:meshes,...(catSourceNormal1k?{sourceNormalReview:hooks.catRig?.group?.userData?.sourceNormalReview??null}:{}),...(catEyeWet140?{sourceEyeReview:hooks.catRig?.group?.userData?.sourceEyeReview??null}:{})};})();
  // Current WIP: physically sampled architectural area light; retain
  // grade=2 as the stable comparison/fallback in demanding environments.
  const useAreaLighting=new URLSearchParams(location.search).get('grade')!=='2';
  await bootStage('lights','正在校准实际灯光与房间细节…');
  const areaGrade=useAreaLighting?window.EP01VisualGrade3?.apply(T,world,scene,renderer,{stage:stageView.stage}):null;
  // Bind to the final calibrated point source after both lighting grades.
  hooks.deskLamp?.bindLight(pDesk);
  const detailGrade=new URLSearchParams(location.search).get("details")!=="0"?window.EP01ResidentialDetailGrade?.apply(T,world,scene,renderer):null;
  const doorQuery=new URLSearchParams(location.search);
  // V4 passed real same-camera shape, reflectance and open/close review;
  // keep the previous versions for explicit diagnostic comparison.
  const doorRevision=doorQuery.get('door')||'4';
  const doorProfile=doorRevision==='2'?window.EP01DoorEmblem:doorRevision==='3'?window.EP01DoorEmblemV3:window.EP01DoorEmblemV4;
  const recessedPull=doorRevision!=='2'&&doorQuery.get('pull')!=='0';
  const doorEmblem=doorProfile?.apply(T,world,{clearancePulls:!recessedPull});
  const doorPull=recessedPull?window.EP01DoorRecessedPull?.apply(T,world):null;
  const concealedPivot=doorRevision==='4'&&recessedPull&&doorQuery.get('hinge')==='1'?window.EP01ConcealedPivotDoor?.apply(T,world,{finishes:doorQuery.get('doorFinish')==='1'}):null;
  const doorSeal=doorRevision==='4'&&doorQuery.get('seal')==='1'?window.EP01DoorMeetingSeal?.apply(T,world):null;
  const doorUVFlags=doorQuery.getAll('doorWoodUV');
  const doorWoodUV=(doorUVFlags.length===0||(doorUVFlags.length===1&&doorUVFlags[0]==='metric'))?window.EP01DoorRecessedPull?.fitWoodUV(T,world):null;

  const finishQuery=new URLSearchParams(location.search);
  await bootStage('materials','正在生成木纹、织物与墙面材质…');
  const finishEnabled=finishQuery.get('finish')!=='0';
  // Yield a real rendering opportunity between byte-identical texture rows.
  const finishYield=()=>typeof globalThis.scheduler?.yield==='function'?globalThis.scheduler.yield():new Promise(resolve=>setTimeout(resolve,0));
  async function requireFinish(provider,opt,stage,label){
    if(!finishEnabled)return null;
    try{
      if(typeof provider?.applyAsync!=='function')throw Error('Required async material module unavailable: '+stage);
      const report=await provider.applyAsync(T,world,scene,renderer,opt,finishYield);
      if(!report?.ok)throw Error('Required material stage did not complete: '+stage);
      return report;
    }catch(e){setBootLabel(stage+'-failed',label);throw e;}
  }
  const referenceFinish=await requireFinish(window.EP01ReferenceFinish5,{},'materials','木纹与墙面材质未能载入，请刷新后重试。');
  await bootStage('textiles','正在生成沙发披毯与真实织物材质…');
  const referenceTextiles=await requireFinish(window.EP01ReferenceTextiles6,{cabinet:finishQuery.get('cabinet')==='1'},'textiles','沙发与织物材质未能载入，请刷新后重试。');
  const envelopeProvider=finishQuery.get('woven')==='1'?window.EP01Envelope7b:window.EP01Envelope7;
  await bootStage('envelope','正在整理墙面、庭院与装饰…');
  const referenceEnvelope=finishQuery.get('envelope')!=='0'?envelopeProvider?.apply(T,world,scene,renderer,{woven:finishQuery.get('woven')==='1',concrete:finishQuery.get('concrete')!=='0',floor:finishQuery.get('floor')!=='0'}):null;
  const architectureLight=finishQuery.get('architecture')==='1'?window.EP01ArchitectureLight8?.apply(T,world,scene,renderer,{ceiling:finishQuery.get('ceiling')!=='0',glazing:finishQuery.get('glazing')!=='0',water:finishQuery.get('water')!=='0',coupledCeilingTint:finishQuery.get('ceilingTint')==='1',windowProbe:false,waterProbe:false}):null;
  // Physically scaled distant city; original near-room meshes, light and interaction unchanged.
  const distantCity=finishQuery.get('distantCity')!=='0'?window.EP01DistantCityScale?.apply(T,world,scene,camera):null;
  // Restore the existing authorized rug artwork; physical pile and geometry stay.
  const rugArtwork=finishQuery.get('rugArtwork')!=='0'?window.EP01RugArtwork9?.apply(T,world,scene,renderer,{source:TX.rug2}):null;
  // Real wine-red cloth and physical yarn sheen; no extra light or reflection probe.
  const sofaCloth=finishQuery.get('sofaCloth')!=='0'?window.EP01SofaCloth10?.apply(T,world,scene,renderer,{probe:false,stage:stageView.stage,localSun}):null;
  await bootStage('contact','正在配置人物与道具接触…');
  const microAO=window.EP01MicroContact?.create(T,scene,world,stageView,Story,L).attach();
  const nativeContact=new URLSearchParams(location.search).get('nativeContact')==='1'?window.EP01NativeContactLight?.create(T,scene,world,stageView,Story,{renderer}):null;
  function updateNativeContact(){const p=nativeContact?.update(renderer,camera,stageView.last());microAO?.setSuppressedActors?.(p?.active?p.actorIds:[]);}
  let microLook=window.EP01MicroLook?.apply(T,stageView);
  const propConstruction=window.EP01PropConstruction?.apply(T,world,stageView,Story);
  const physicalOptics=new URLSearchParams(location.search).get("optics")==="1"?window.EP01PhysicalOptics?.apply(T,scene,world,stageView,Story):null;

  // A 4K albedo upload may be 85 MiB with mipmaps. Share each resized
  // source across its UV variants. Keep original artwork for the closeups.
  await bootStage('texture-budget','正在整理最终纹理内存预算…');
  const lite=finishQuery.get('quality')==='lite';
  const resized=new Map();
  scene.traverse(o=>{
    if(!o.material)return;
    for(const m of [].concat(o.material))for(const k of ['map','roughnessMap','normalMap','bumpMap','aoMap','emissiveMap']){
      const t=m[k],im=t?.image;
      if(!im||im.data||!im.width||!im.height||t.isVideoTexture)continue;
      const size=Math.max(im.width,im.height),cap=lite?640:1280;
      if(size<=cap)continue;
      if(!resized.has(im)){
        const c=document.createElement('canvas');c.width=Math.round(im.width*cap/size);c.height=Math.round(im.height*cap/size);
        c.getContext('2d').drawImage(im,0,0,c.width,c.height);resized.set(im,c);
      }
      t.image=resized.get(im);t.needsUpdate=true;
    }
  });
  resized.clear();
  await bootStage('render-setup','正在配置步行场景与相机…');
  const Residence=window.EP01Residence;
  const firstGlass=window.EP01SofaGlass.mount(T,world,stageView.foil);
  const interior=Residence.fitOut(T,world,stageView,TX);
  const photo=window.EP01Photography.create(T,scene,renderer,camera,world,renderTrace);
  if(rendererWatch.enabled)rendererWatch.setContext(()=>{const q=stageView.last();return {sourceTime:q?.t??null,live:!!q?.live,isolatedDemo:q?.ruleDemo?.phase??null};});
  const renderDiagnostic=window.EP01RenderDiagnostic.create({scene,photo,enabled:finishQuery.get('renderProbe')==='1'||rendererWatch.enabled,onChange:()=>{renderTrace.request?.('mode:'+renderDiagnostic.state().mode);dirty=true;}});
  // Photography calibrates the actual existing point intensity/range. Sync
  // its numeric shade transmission uniforms to the final source, not the
  // old pre-Photography values; no extra lamp or illumination.
  hooks.deskLamp?.bindLight(pDesk);
  /* ---------- 机位 / 轨道控制 ---------- */
  const target = new T.Vector3();
  let orbitR = 8, orbitTheta = 0, orbitPhi = 1.2;
  let dirty = true;

  function applyCameraPreset(id, keepOrbit) {
    if(liveLossGuard())return false;
    liveFocus=false;
    if(walkView?.active){walkView.stop();renderer.shadowMap.autoUpdate=true;renderer.shadowMap.needsUpdate=true;}
    const c = CAMERAS.find(x => x.id === id) || CAMERAS[0];
    activeCamId = c.id;
    camera.userData.cutaway=c.id==='salon';
    camera.fov = c.fov || 55; camera.near = c.near ?? (c.group==='贴地'?.0003: .045); camera.updateProjectionMatrix();
    const pos = c.pos, tg = c.target;
    camera.position.set(pos[0], pos[1], pos[2]); target.set(tg[0], tg[1], tg[2]);
    localSun.visible=c.group==='贴地';if(localSun.visible){localSun.target.position.set(...tg);localSun.position.set(tg[0]-.75,tg[1]+1.2,tg[2]+.75);}
    
    if (!keepOrbit) {
      const off = camera.position.clone().sub(target);
      orbitR = Math.max(0.05, off.length());
      orbitTheta = Math.atan2(off.x, off.z);
      orbitPhi = Math.acos(Math.max(-1, Math.min(1, off.y / orbitR)));
    }
    camera.lookAt(target);
    world.ceiling.visible = !c.hideCeiling;
    document.querySelectorAll('[data-cam]').forEach(b => b.classList.toggle('active', b.dataset.cam === c.id));
    dirty = true;if(walkView)refreshWalk();
  }
  function updateOrbit() {
    if(liveLossGuard())return false;
    if(activeCamId==='salon'){
      camera.near=Math.max(.045,orbitR-2.73);camera.updateProjectionMatrix();
    }
    camera.position.set(
      target.x + orbitR * Math.sin(orbitPhi) * Math.sin(orbitTheta),
      target.y + orbitR * Math.cos(orbitPhi),
      target.z + orbitR * Math.sin(orbitPhi) * Math.cos(orbitTheta));
    camera.lookAt(target); dirty = true;
  }
  let deskBoxes=null;
  function microDeskClearance(p,r,h){
    const d=L.OBSTACLES.find(x=>x.id==='desk');if(p[0]<d.x0-r||p[0]>d.x1+r||p[1]<d.z0-r||p[1]>d.z1+r)return undefined;
    const group=world.root.getObjectByName('writingDeskStructure');if(!group)return undefined;
    if(!deskBoxes){deskBoxes=[];group.updateWorldMatrix(true,true);group.traverse(o=>{if(o.isMesh&&o.visible)deskBoxes.push(new T.Box3().setFromObject(o,true));});}
    const ground=Story.floorHeight(p);
    return !deskBoxes.some(b=>{if(b.max.y<=ground+.001||b.min.y>=ground+h+.004)return false;let dx=Math.max(b.min.x-p[0],0,p[0]-b.max.x),dz=Math.max(b.min.z-p[1],0,p[1]-b.max.z);return Math.hypot(dx,dz)<r;});
  }
  // Room inspection checks actual tagged furniture triangles in addition
  // to the conservative layout contract. This is separate from game hazard.
  const roomOccupancy=new window.EP01PhysicalSpace.SceneOccupancy(T,world);
  // When explicitly inspecting the new rug-contact blanket, use its real
  // low-height mesh for both player planning/steps and transport clearance.
  const throwMesh=world.root.getObjectByName('sofaBlueGrayDrapedWovenThrow');
  const clothCollider=throwMesh?.userData.physicalDrape?.rugContact===true?window.EP01PhysicalSpace.staticClothClearance(T,throwMesh.parent.children.filter(o=>o===throwMesh||o.name==='sofaWovenThrowBoundHem')):null;
  // Miniature observation can travel under the real upholstery adjacent
  // to the drape, rather than get trapped in a tiny gap between its new
  // real hem and an abstract sofa circle. Never relax the game route or
  // the protected first-chip cavity/other furniture: true triangle tests
  // still decide collisions in this local actual furniture zone.
  const throwZone=clothCollider?new T.Box3().setFromObject(throwMesh,true).expandByScalar(.16):null;
  const sofaPlanIds=L.OBSTACLES.filter(o=>o.id.startsWith('sofa_')).map(o=>o.id);
  function throwSurveyExceptions(p){return throwZone&&p[0]>=throwZone.min.x&&p[0]<=throwZone.max.x&&p[1]>=throwZone.min.z&&p[1]<=throwZone.max.z&&Math.hypot(p[0]-Story.anchors.chip1[0],p[1]-Story.anchors.chip1[1])>.22?sofaPlanIds:[];}


  let observerCat=null;
  const observerCatLiveOptIn=new URLSearchParams(location.search).get('observerCatLive')==='1';
  function observerCatClear(p,r,h,mode){if(mode!=='micro')return true;if(!observerCat)observerCat=new window.EP01ObserverCatSpace.ObserverCatSpace(T,hooks.catRig,Story,window.EP01PhysicalSpace);return observerCat.test(p,r,h,stageView.last());}
  observerCatClear.lowerBound=(p,r,h)=>observerCat?.clearanceLowerBound(p,r,h,stageView.last())||0;
  const entryDoorView=new window.EP01EntryDoor.EntryDoor(T,hooks.entryDoor,L.ENTRY,()=>roomOccupancy.rescan());
  const actorCamera=new window.EP01ActorCamera.ActorCamera(T,roomOccupancy.meshes,stageView.stage,hooks.cat);
  function surveyClear(p,r,h,mode){if(!roomOccupancy.test(p,r,mode))return false;if(mode==='micro'){let desk=microDeskClearance(p,r,h);if(desk===false)return false;}return true}
  function entrySurvey(p,r){
    const e=L.ENTRY;if(!e)return false;const [x,z]=p,wall=L.ROOM.x1,north=e.centerZ-e.clearWidth/2-e.frameWidth-.065,south=e.centerZ+e.clearWidth/2+e.frameWidth+.065;
    // Only a true door opening can cross the original core boundary. The
    // short L-shaped physical foyer has actual walls and continuous floor.
    if(x>=wall-r-.03&&x<=wall+.03&&Math.abs(z-e.centerZ)<=e.clearWidth/2-r)return true;
    if(x<wall)return false;
    const straight=x<=e.hallEndX-r&&z>=north+r&&z<=south-r;
    const turn=x>=e.hallEndX-.90+r&&x<=e.hallEndX-r&&z>=1.42+r&&z<=north+r;
    return straight||turn;
  }
  walkView=new window.EP01Walkthrough.Walkthrough(T,camera,renderer.domElement,Space,L,()=>{dirty=true;refreshWalk()},surveyClear,entrySurvey,observerCatClear,clothCollider?throwSurveyExceptions:null);
  function refreshWalk(){
    const w=walkView.state();const el=$('walkReadout');if(el)el.textContent=w.active?('步行浏览 · '+(w.mode==='micro'?'3cm':'1.55m')+' 眼高 · X '+w.p[0].toFixed(2)+'m Z '+w.p[1].toFixed(2)+'m'+(w.lastStop?' · '+w.lastStop:'')+' · '+w.speed.toFixed(2)+'m/s · '+(w.locked?'鼠标自由转向，Esc退出':'WASD/方向键，拖动看向')) :'固定机位 · 可进入实景步行';if(el&&w.active&&w.mode==='micro'&&liveMode&&observerCatLiveOptIn)el.textContent+=' · 实验动态观察，近猫可能有延迟';
    const quick=$('walkQuick'),pad=$('walkQuickPad');
    if(quick){const on=String(w.active);if(quick.getAttribute('aria-pressed')!==on){quick.setAttribute('aria-pressed',on);quick.textContent=w.active?'退出':'步行';quick.setAttribute('aria-label',w.active?'退出步行探景':'进入人高步行探景');}}
    if(pad)pad.hidden=!w.active;
  }
  function doorCommand(cmd){
    if(liveLossGuard())return false;
    if(liveMode)return false;
    const isOpen=cmd==='open';if(!isOpen&&cmd!=='close')return false;
    const ok=entryDoorView.change(isOpen,walkView.state());
    renderer.shadowMap.needsUpdate=true;dirty=true;refreshWalk();
    if(!ok&&$('walkReadout'))$('walkReadout').textContent='门扇会碰到观察者，请先退开再开合';
    return ok;
  }
  function walkCommand(cmd){
    if(liveLossGuard())return false;
    // Ordinary miniature exploration pauses the director, so native
    // cat geometry is cached at one actual pose. Moving live micro
    // observation remains an explicit performance experiment; no
    // game pause/score/actor state changes are used to make it cheap.
    if(cmd==='micro'&&liveMode&&!observerCatLiveOptIn){if($('walkReadout'))$('walkReadout').textContent='实体游戏进行中，3cm移动探景暂未默认开放；人高探景可用，主钟不受影响。';return false;}
    if(cmd==='micro'&&!liveMode&&preview)clearScout();
    if(cmd==='start'||cmd==='micro'){liveFocus=false;storyPlaying=false;playWhole=false;storyActor='';$('storyActor').value='';localSun.visible=false;world.ceiling.visible=true;renderer.shadowMap.autoUpdate=liveMode;renderer.shadowMap.needsUpdate=true;let ok=walkView.begin(cmd==='micro'?'micro':'human');refreshWalk();return ok;}
    if(cmd==='stop'){if(!walkView.active)return false;walkView.stop();renderer.shadowMap.autoUpdate=true;renderer.shadowMap.needsUpdate=true;applyCameraPreset(activeCamId);refreshWalk();return true;}
    if(cmd==='speedSlow')return walkView.setSpeed(.55);if(cmd==='speedNormal')return walkView.setSpeed(1);if(cmd==='speedFast')return walkView.setSpeed(1.65);if(cmd==='mouse')return walkView.requestMouse();
    return walkView.step(cmd);
  }
  (function controls() {
    const el = renderer.domElement; let drag = null;
    el.addEventListener('pointerdown', e => { if(walkView?.active)return;drag = { x: e.clientX, y: e.clientY }; el.setPointerCapture(e.pointerId); });
    el.addEventListener('pointermove', e => {
      if(walkView?.active||!drag) return;
      liveFocus=false;
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.x = e.clientX; drag.y = e.clientY;
      orbitTheta -= dx * 0.006;
      orbitPhi = Math.max(0.06, Math.min(Math.PI - 0.06, orbitPhi - dy * 0.006));
      updateOrbit();
    });
    const up = e => { if(walkView?.active)return;drag = null; try { el.releasePointerCapture(e.pointerId); } catch (_) {} };
    el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
    el.addEventListener('wheel', e => {
      e.preventDefault();if(walkView?.active)return;liveFocus=false;
      orbitR = Math.max(0.05, Math.min(60, orbitR * Math.exp(e.deltaY * 0.0012)));
      updateOrbit();
    }, { passive: false });
  })();

  /* ---------- 规则引擎 ---------- */
  const game = new Game();
  let clockOn = false;            // 真实时间驱动主钟（可暂停）
  let lastNow = performance.now(),hiddenAt=null;
  let preview=null, scoutLine=null;
  let stagePaths=null;
  const qaManual=new URLSearchParams(location.search).get('qa')==='1';
  // Standalone observed demo only. Never selected by normal scene entry,
  // standalone ordinary QA, or an untrusted cross-origin parent.
  let qaRuleDraw=false;
  try{qaRuleDraw=qaManual&&finishQuery.getAll('qa').length===1&&finishQuery.getAll('ruleDemoDraw').length===1&&finishQuery.get('ruleDemoDraw')==='observed'&&window.self!==window.top&&window.parent.location.pathname.endsWith('/qa-rule-demo.html');}catch(_){}

  // A separate terminal-key QA may acknowledge exact rendered live frames.
  // Exact same-origin sibling pathname and single query values are required
  // in both documents. Ordinary QA and production keep their normal RAF.
  let qaKeyDraw=false;
  try{
    const one=(params,name,value)=>{const v=params.getAll(name);return v.length===1&&v[0]===value;},parentURL=new URL(window.parent.location.href),expected=new URL('qa-terminal-key.html',location.href);
    qaKeyDraw=qaManual&&window.self!==window.top&&parentURL.origin===location.origin&&parentURL.pathname===expected.pathname&&
      one(finishQuery,'qa','1')&&one(finishQuery,'keyTerminalDraw','observed')&&one(finishQuery,'livePalmSurfaceFit','1')&&one(finishQuery,'keySupportRay','bounded')&&one(finishQuery,'keyMeetClear','1')&&
      !finishQuery.has('stills')&&!finishQuery.has('ruleDemoDraw')&&one(parentURL.searchParams,'keySupportRay','bounded')&&one(parentURL.searchParams,'keyMeetClear','1');
  }catch(_){}

  // Separate noindex observed physical-lace review. Exact same-origin
  // sibling and explicit single query values; never an ordinary game path.
  let qaSnagDraw=false,qaSnagExterior=false;
  try{
    const one=(params,name,value)=>{const v=params.getAll(name);return v.length===1&&v[0]===value;},parentURL=new URL(window.parent.location.href),expected=new URL('qa-chen-snag.html',location.href);
    qaSnagDraw=qaManual&&window.self!==window.top&&parentURL.origin===location.origin&&parentURL.pathname===expected.pathname&&
      one(finishQuery,'qa','1')&&one(finishQuery,'physicalSnagDiagnostic','1')&&one(finishQuery,'snagDiagnosticDraw','observed')&&one(parentURL.searchParams,'physicalSnagDiagnostic','1')&&
      !finishQuery.has('stills')&&!finishQuery.has('ruleDemoDraw')&&!finishQuery.has('keyTerminalDraw');
    qaSnagExterior=qaSnagDraw&&one(finishQuery,'snagInsert','exterior')&&one(parentURL.searchParams,'snagInsert','exterior');
  }catch(_){}
  let liveMode=false,liveActor='aye',liveReceiver='zhou',liveEnabled=true;
  let storyMode=true,storyT=-11,storyEnd=1800,storyPlaying=false,storyActor="",coldOpen=false;
  function clearScout(){preview=null;if(scoutLine){scene.remove(scoutLine);scoutLine.geometry.dispose();scoutLine.material.dispose();scoutLine=null;}}

  /* ---------- First chip: real interactive rehearsal ---------- */
  const liveRay=new T.Raycaster(),worldV=p=>new T.Vector3(...p);
  // Viewport clicks need an unbounded floor ray; actualVisible changes its
  // own ray near/far to centimetre-scale line-of-sight probes.
  const floorRay=new T.Raycaster();
  function opaqueHit(o){
    if(o.userData.nonSolidDecal)return false; // a painted floor mark cannot obstruct vision
    for(let p=o;p;p=p.parent)if(!p.visible)return false;
    const mats=Array.isArray(o.material)?o.material:[o.material];
    return mats.some(m=>m&&(!m.transparent||m.opacity>.45));
  }
  function belongs(o,g){for(let p=o;p;p=p.parent)if(p===g)return true;return false}
  // Native raycasters emit hits owned by the traversed object. Skip only
  // meshes whose results the existing ordinary LOS predicate would reject.
  // The scene's authored custom decal/whisker raycasts are literal empty
  // arrow functions. Any other custom method retains the original whole
  // query (custom code could inspect accumulated hits). Guard Three version.
  // No cached scene geometry or transforms.
  const ordinaryLOSValues=new URLSearchParams(location.search).getAll('ordinaryLOS');
  const ordinaryLOSBounded=ordinaryLOSValues.length===0||(ordinaryLOSValues.length===1&&ordinaryLOSValues[0]==='bounded');
  const ordinaryLOSRaycasts=new Set([T.Mesh.prototype.raycast,T.SkinnedMesh.prototype.raycast,T.InstancedMesh.prototype.raycast,T.Line.prototype.raycast,T.Points.prototype.raycast,T.Sprite.prototype.raycast]);
  function ordinaryLOSIntersections(ray,root,accept,review=null){
    if(String(T.REVISION)!=='160'){if(review)review.path='revision-full-tree';return ray.intersectObject(root,true).filter(h=>accept(h.object));}
    const list=[];let fallback=false;
    // The actual 51,584-triangle woven rug has no native local bbox by
    // default, so its tall bounding sphere can trigger a full triangle
    // scan even for a ray wholly above it. Read the current vertices (no
    // cached bounds, no geometry mutation) and reject only a finite ray
    // segment provably disjoint from the transformed current geometry.
    const segment=new T.Box3().setFromPoints([ray.ray.at(ray.near,new T.Vector3()),ray.ray.at(ray.far,new T.Vector3())]).expandByScalar(1e-9);
    const rugMiss=o=>{
      const g=o.geometry,p=g?.attributes?.position;
      if(o.name!=='rug'||g?.type!=='PlaneGeometry'||!p||o.isSkinnedMesh||o.isInstancedMesh||g.morphAttributes?.position?.length||o.raycast!==T.Mesh.prototype.raycast||o.getVertexPosition!==T.Mesh.prototype.getVertexPosition||!o.matrixWorld.elements.every(Number.isFinite))return false;
      const box=new T.Box3().setFromBufferAttribute(p).applyMatrix4(o.matrixWorld);
      if(!box.min.toArray().every(Number.isFinite)||!box.max.toArray().every(Number.isFinite))return false;
      return !box.intersectsBox(segment);
    };
    // Pre-scan before firing any raycast: unknown methods may read/mutate
    // earlier intersections. The only non-native method omitted is the
    // exact authored empty arrow used on decorative non-solid meshes.
    root.traverse(o=>{const method=o.raycast;if(method===T.Object3D.prototype.raycast)return;
      if(!ordinaryLOSRaycasts.has(method)){
       if(typeof method==='function'&&Function.prototype.toString.call(method).replace(/\s/g,'')==='()=>{}')return;
       fallback=true;return;
      }
      if(accept(o)&&!rugMiss(o))list.push(o);
    });
    if(review)review.path=fallback?'unknown-custom-full-tree':'bounded-native';
    return (fallback?ray.intersectObject(root,true):ray.intersectObjects(list,false)).filter(h=>accept(h.object));
  }
  function actualVisible(id,point,tag,review=null){
    const start=review?performance.now():0;
    const a=stageView.actors[id];if(!a)return false;
    scene.updateMatrixWorld(true);const origin=new T.Vector3(a.position.x,a.position.y+.027,a.position.z),end=worldV(point),v=end.clone().sub(origin),len=v.length();
    if(len<1e-6)return true;liveRay.set(origin,v.normalize());liveRay.near=.0005;liveRay.far=Math.max(.0005,len-.003);
    // Preserve the exact original opaque/native blocker predicate. Special
    // optics include actual cat/characters and keep the original recursive query.
    const special=['notch','cupSight','loopAbility'].includes(tag);
    const accept=o=>opaqueHit(o)&&!belongs(o,a)&&(special||!belongs(o,hooks.cat)&&!belongs(o,hooks.people))
      &&!(['takeChip','passChip','deposit'].includes(tag)&&belongs(o,stageView.chipGroups[0]))&&!(['takeSecond','passSecond','depositSecond'].includes(tag)&&belongs(o,stageView.chipGroups[1]))&&!(['takeThird','passThird','depositThird'].includes(tag)&&belongs(o,stageView.chipGroups[2]))
      &&!(tag==='cupSight'&&belongs(o,world.root.getObjectByName('A15.06_Cup')))
      &&!(tag==='loopAbility'&&belongs(o,stageView.thirdView?.ring))
      &&!(['takePhysicalKey','handoffPhysicalKey','insertPhysicalKey'].includes(tag)&&belongs(o,stageView.key));
    const bounded=review?review.bounded:ordinaryLOSBounded;
    if(review)review.path=special?'special-full-tree':'original-full-tree';
    const hits=!bounded||special?liveRay.intersectObject(world.root,true).filter(h=>accept(h.object)):ordinaryLOSIntersections(liveRay,world.root,accept,review);
    if(review){review.ms=performance.now()-start;review.hits=hits;}
    if(hits.length)live.lastBlock={tag,object:hits[0].object.name||hits[0].object.parent?.name||'mesh',distance:hits[0].distance,total:len};
    return !hits.length;
  }
  // Explicit same-origin, standalone read-only ordinary LOS benchmark.
  // No live or score commands, no scene additions, no per-frame hooks.
  let qaOrdinaryLOS=false;
  try{
    const parentURL=new URL(window.parent.location.href),expected=new URL('qa-ordinary-los.html',location.href);
    const one=(p,k,v)=>p.getAll(k).length===1&&p.get(k)===v;
    qaOrdinaryLOS=qaManual&&window.self!==window.top&&parentURL.origin===location.origin&&parentURL.pathname===expected.pathname&&
      one(finishQuery,'qa','1')&&one(finishQuery,'ordinaryLosQA','1')&&one(parentURL.searchParams,'ordinaryLosQA','1')&&
      !finishQuery.has('ordinaryLOS')&&!finishQuery.has('stills')&&!finishQuery.has('ruleDemoDraw')&&!finishQuery.has('keyTerminalDraw')&&!finishQuery.has('snagDiagnosticDraw')&&!finishQuery.has('renderProbe')&&!finishQuery.has('renderWatch');
  }catch(_){}
  let losQAContextEpoch=0,losQAVisibilityEpoch=0;
  if(qaOrdinaryLOS){
    renderer.domElement.addEventListener('webglcontextlost',()=>{losQAContextEpoch++;});
    renderer.domElement.addEventListener('webglcontextrestored',()=>{losQAContextEpoch++;});
    document.addEventListener('visibilitychange',()=>{losQAVisibilityEpoch++;});
  }
  const losQATags=['takeChip','passChip','deposit','pressRescue','takeSecond','passSecond','depositSecond','takeThird','passThird','depositThird','takePhysicalKey','handoffPhysicalKey','insertPhysicalKey','pressOwnPalm','notch','cupSight','loopAbility'];
  const losQASpecial=['notch','cupSight','loopAbility'];
  function losQAState(){
    const gl=renderer.getContext(),size=renderer.getDrawingBufferSize(new T.Vector2()),rect=renderer.domElement.getBoundingClientRect(),q=stageView.last();
    return {contextOK:!!gl&&!gl.isContextLost(),contextEpoch:losQAContextEpoch,visibilityEpoch:losQAVisibilityEpoch,visible:!document.hidden&&document.visibilityState==='visible',bootReady:!!window.EP01Boot?.firstFrameRendered,bootAt:window.EP01Boot?.at,
      buffer:[size.x,size.y],canvas:[rect.width,rect.height],quality:graphicsQuality.state().mode,pixelRatio:renderer.getPixelRatio(),renderCalls:renderer.info.render.calls,renderFrame:renderer.info.render.frame,storyT,storyMode,storyPlaying,liveMode,clockOn,walking:!!walkView?.active,preview:!!preview,dirty,game:game.getState(),liveRule:live.game.getState(),
      key:{uuid:stageView.key.uuid,visible:stageView.key.visible,position:stageView.key.position.toArray(),quaternion:stageView.key.quaternion.toArray()},directorT:q?.t,actors:Story.ids.map(id=>{const a=stageView.actors[id];return{id,uuid:a.uuid,position:a.position.toArray(),quaternion:a.quaternion.toArray()};}),camera:{position:camera.position.toArray(),quaternion:camera.quaternion.toArray(),fov:camera.fov,near:camera.near,far:camera.far},lastBlock:live.lastBlock??null};
  }
  function losQARequire(){
    const s=losQAState();
    if(!qaOrdinaryLOS||!s.bootReady||!s.contextOK||!s.visible||s.dirty||s.liveMode||!s.storyMode||s.storyPlaying||s.clockOn||s.walking||s.preview||!s.buffer.every(x=>x>0)||!s.canvas.every(x=>x>0)||rendererRecovery?.blocking())throw Error('独立静止真实场景不可用');
    return s;
  }
  function losQAInventory(){
    losQARequire();const noop=[],unknown=[];world.root.traverse(o=>{const m=o.raycast;if(m===T.Object3D.prototype.raycast||ordinaryLOSRaycasts.has(m))return;const row={uuid:o.uuid,name:o.name,type:o.type};(typeof m==='function'&&Function.prototype.toString.call(m).replace(/\s/g,'')==='()=>{}'?noop:unknown).push(row);});
    return {threeRevision:T.REVISION,authoredNoop:noop,unknown,cat:hooks.cat?.uuid||null,people:hooks.people?.uuid||null,root:world.root.uuid};
  }
  function losQAQuery(id,point,tag,mode){
    const before=losQARequire();if(!Story.ids.includes(id)||!losQATags.includes(tag)||!Array.isArray(point)||point.length!==3||!point.every(Number.isFinite)||!['original','bounded'].includes(mode))throw Error('无效只读射线请求');
    const a=stageView.actors[id],origin=[a.position.x,a.position.y+.027,a.position.z];
    if(Math.hypot(...point.map((x,i)=>x-origin[i]))<1e-6)throw Error('射线长度不足');
    const was=live.lastBlock,ray=liveRay.ray.clone(),near=liveRay.near,far=liveRay.far,review={bounded:mode==='bounded'};
    let result;
    try{live.lastBlock=null;const ok=actualVisible(id,point,tag,review);
      result={ok,block:live.lastBlock?{...live.lastBlock}:null,path:review.path,ms:review.ms,origin,point:point.slice(),hits:review.hits.map(h=>({uuid:h.object.uuid,name:h.object.name,parent:h.object.parent?.name??null,distance:h.distance,point:h.point.toArray(),faceIndex:h.faceIndex??null,instanceId:h.instanceId??null,uv:h.uv?.toArray()??null,uv1:h.uv1?.toArray()??null,normal:h.normal?.toArray()??null,face:h.face?{a:h.face.a,b:h.face.b,c:h.face.c,normal:h.face.normal.toArray(),materialIndex:h.face.materialIndex}:null}))};
    }finally{live.lastBlock=was;liveRay.ray.copy(ray);liveRay.near=near;liveRay.far=far;}
    const after=losQARequire();if(JSON.stringify(before)!==JSON.stringify(after))throw Error('射线诊断改变场景/规则/绘制状态');
    if(!Number.isFinite(result.ms)||result.ms<0||!result.hits.every(h=>Number.isFinite(h.distance)&&h.point.every(Number.isFinite)))throw Error('实际射线结果无效');
    return result;
  }
  // First mechanism geometric local optics: a reachable reflective tab
  // outside the sofa shadow; the curved glass solver lives in third-view.js.
  function actualReflection(){
   scene.updateMatrixWorld(true);
   const mirror=stageView.foil.getWorldPosition(new T.Vector3());
   // Survey the curved cloth after tension, instead of aiming above it.
   const contact=new T.Raycaster(new T.Vector3(-3.79,.052,.385),new T.Vector3(0,-1,0),0,.055).intersectObject(stageView.liveRamp,false)[0];
   if(!contact)return null;
   const desired=contact.point;
   function clear(a,b,skip=[]){let delta=b.clone().sub(a),len=delta.length();const r=new T.Raycaster(a,delta.normalize(),.001,Math.max(.001,len-.004));return !r.intersectObject(world.root,true).some(h=>opaqueHit(h.object)&&!skip.some(g=>belongs(h.object,g)))}
   const ignore=[stageView.foil,hooks.people,hooks.cat,stageView.liveRamp];
   const light=firstGlass.incidence(clear,ignore);
   if(!light)return null;
   const {source}=light;
   let d=desired.clone().sub(mirror).normalize(),rr=new T.Raycaster(mirror,d,.002,.32),hit=rr.intersectObject(stageView.liveRamp,false)[0];
   if(!hit||Math.hypot(hit.point.x+.0+3.79,hit.point.z-.386)>.018||!clear(mirror,hit.point,ignore))return null;
   let incoming=mirror.clone().sub(source).normalize(),out=hit.point.clone().sub(mirror).normalize(),normal=incoming.clone().sub(out).normalize();
   if(normal.y<0)normal.multiplyScalar(-1);
   let reflected=incoming.clone().reflect(normal);
   if(reflected.dot(out)<.99999)return null;
   return{ceiling:light.ceiling,bevelCosine:light.bevelCosine,source:source.toArray(),mirror:mirror.toArray(),hit:hit.point.toArray(),incoming:incoming.toArray(),out:reflected.toArray(),normal:normal.toArray(),cosine:reflected.dot(out)};
  }
  hooks.directorFirstReflection=actualReflection;
  let pawMesh=null,pawIndices=null;
  function actualPawContact(){
    const c=hooks.catRig,proof=c?.firstPressProof?.();if(!c?.toe||!c.group||!proof)return {contact:false,reason:'no actual first paw/cloth proof'};c.group.updateMatrixWorld(true);
    // Exact projection by the native calibrated paw and current rendered
    // cloth. A toe bone height or proximity alone never grants pressing.
    const current=proof.amount===live.pawPressAmount&&proof.rootShift<1e-9&&proof.contact===true&&proof.penetrationArea<=1e-12;
    const toe=c.toe.getWorldPosition(new T.Vector3());
    if(!pawMesh){c.group.traverse(o=>{if(o.isSkinnedMesh)pawMesh=o});if(!pawMesh)return {contact:false,reason:'native skin absent'};
      const ids=new Set(pawMesh.skeleton.bones.map((b,i)=>/frontToeL|frontFootL/.test(b.name)?i:-1).filter(i=>i>=0)),ix=pawMesh.geometry.attributes.skinIndex,w=pawMesh.geometry.attributes.skinWeight;pawIndices=[];
      for(let i=0;i<ix.count;i++){let a=[ix.getX(i),ix.getY(i),ix.getZ(i),ix.getW(i)],b=[w.getX(i),w.getY(i),w.getZ(i),w.getW(i)];if(a.reduce((n,k,j)=>n+(ids.has(k)?b[j]:0),0)>.5)pawIndices.push(i)}
    }
    pawMesh.skeleton.update();let min=Infinity,v=new T.Vector3(),patch=new T.Box3();const floor=Story.floorHeight([-3.79,.386]);
    for(let i of pawIndices){pawMesh.getVertexPosition(i,v);v.applyMatrix4(pawMesh.matrixWorld);if(v.distanceTo(toe)<.07){min=Math.min(min,v.y);if(v.y<floor+.033)patch.expandByPoint(v);}}
    // Preserve actual skin-based obstruction protection for all six actors.
    let obstruction=null;if(!patch.isEmpty())for(const id of Story.ids){if(live.game.out[id])continue;let a=live.actors[id].p,dx=Math.max(patch.min.x-a[0],0,a[0]-patch.max.x),dz=Math.max(patch.min.z-a[1],0,a[1]-patch.max.z);if(Math.hypot(dx,dz)<L.SCALE.walkRadius){obstruction=id;break;}}
    live.pawAudit={...proof,min,box:[patch.min.toArray(),patch.max.toArray()],obstruction,contact:current&&!obstruction};return live.pawAudit;
  }
  // Evaluate the native shoe sole meshes, not only the centre radius.
  // Use the actual vertex positions on the rendered planted foot.
  // The visual brown line and this test share Space.beltClearance.
  function actualFootCrossing(id,next,yaw){
    const a=stageView.actors[id],rig=stageView.cast.native(a),delta=yaw===undefined?0:yaw-a.rotation.y,co=Math.cos(delta),si=Math.sin(delta),v=new T.Vector3();
    let best=null;
    for(const side of ['L','R']){
      const foot=rig['foot'+side];if(!foot)continue;
      foot.updateWorldMatrix(true,true);let sole=Infinity,points=[];
      // The actual support may be the outer sandal or the exposed bare foot.
      // A detached shoe survives in the rig but is hidden: never sample it.
      foot.traverseVisible(mesh=>{
       if(!mesh.isMesh||!mesh.geometry?.attributes?.position)return;
       const pos=mesh.geometry.attributes.position;
       for(let i=0;i<pos.count;i++){v.fromBufferAttribute(pos,i).applyMatrix4(mesh.matrixWorld);points.push(v.toArray());sole=Math.min(sole,v.y);}
      });
      if(!points.length)continue;
      // A foot that is lifted clear of the floor is not yet a planted heel.
      if(sole-Story.floorHeight([a.position.x,a.position.z])>.003)continue;
      for(let p of points)if(p[1]<=sole+.0015){let x=p[0]-a.position.x,z=p[2]-a.position.z,q=[next[0]+co*x+si*z,next[1]-si*x+co*z],clear=Space.beltClearance(q);if(!best||clear<best.clearance)best={side,point:q,clearance:clear,soleY:sole};}
    }
    return best&&best.clearance<0?best:null;
  }
  function actualPalmBlock(id,target){
    const t=new T.Vector3(...target),b=new T.Box3();
    for(const who of Story.ids){if(who===id||live.game.out[who])continue;let rig=stageView.cast.native(stageView.actors[who]);for(const side of ['L','R']){
      const foot=rig['foot'+side];if(!foot)continue;foot.updateWorldMatrix(true,true);b.setFromObject(foot,true);
      if(t.x>=b.min.x-.0018&&t.x<=b.max.x+.0018&&t.z>=b.min.z-.0018&&t.z<=b.max.z+.0018&&b.min.y<=t.y+.003)return {by:who,side};
    }}return null;
  }
  const chipSafetyValues=new URLSearchParams(location.search).getAll('chipSafety');
  // Verified normal default; explicit legacy, unknown or duplicate values remain legacy.
  const chipSafetyNearest=chipSafetyValues.length===0||(chipSafetyValues.length===1&&chipSafetyValues[0]==='nearest');
  const live=new window.EP01FirstLive.FirstLive({
    ...(clothCollider?{clothClear:(p,r,from)=>clothCollider.clear(p,r,from)}:{}),
    contact:(id,target,hand)=>stageView.auditContact(id,target,hand),
    visible:actualVisible,reflection:actualReflection,
    handoffSolid:(from,to,target,tag)=>{const M=window.EP01MechanicalContact;if(!M)return false;for(let id of [from,to]){let r=M.check(T,stageView.stage,stageView.cast,stageView.actors[id],target,'R');if(!r.ok){live.lastBlock={tag,id,...r};return false;}}return true;},
    pawContact:actualPawContact,footCrossing:actualFootCrossing,
    ...(chipSafetyNearest?{chipSafetyPlan:(...args)=>stageView.chipSafetyPlan(...args),chipSafetyContact:(...args)=>stageView.chipSafetyContact(...args),chipSafetySignature:(...args)=>stageView.chipSafetySignature(...args),
    chipNativePosition:i=>stageView.chipGroups[i-1].getWorldPosition(new T.Vector3()).toArray()}:{}),
    returnFitEnabled:()=>!!stageView.returnFit,
    returnFitPlan:()=>stageView.returnFit?.plan(),
    returnFitApproach:(ori)=>stageView.returnFit?.approach(ori),
    returnFitMeasure:()=>stageView.returnFit?.measure(),
    returnFitDrop:()=>stageView.returnFit?.drop(),
    returnFitLanded:()=>stageView.returnFit?.landed(),
    ...Object.fromEntries(['cupReflection','shoeEye','shoeLight','shoeLightActual','thirdPaw','loopSeated','laceCatch','laceAlign','hookLace','physicalSnagEnabled','physicalSnagBegin','physicalSnagPlan','physicalSnagAfterRender','physicalSnagCancel','physicalSnagReset','footLandingPlan','groundShoePlan','groundShoeContact','footCatch','padLandingPlan','padSupport','padCurrent'].map(name=>[name,(...args)=>stageView.thirdView?.[name]?.(...args)])),
    hand:(id,hand)=>stageView.cast.handWorld(stageView.actors[id],hand)?.toArray()
  });

  function physicalKeySeated(){
    const k=stageView.key;if(!k.visible)return false;k.updateWorldMatrix(true,false);
    const tip=k.localToWorld(new T.Vector3(.0095,.001,0)),target=new T.Vector3(Story.anchors.lock[0],L.GREEN_MAT.h+.003,Story.anchors.lock[1]);
    return tip.distanceTo(target)<.0008&&Math.abs(k.rotation.z+Math.PI/2)<.01;
  }
  const keyPhysics=window.EP01KeyDropPhysics.create(T,stageView.key,()=>[stageView.keyPad,world.hooks.greenMat,world.root.getObjectByName("rug"),world.root.getObjectByName("floor12cmBoards"),world.root.getObjectByName("floorSupport")]);
  const livePalmSurfaceParams=new URLSearchParams(location.search).getAll('livePalmSurfaceFit');
  const livePalmSurfaceFit=livePalmSurfaceParams.length===1&&livePalmSurfaceParams[0]==='1';
  const palmSurfaceVerifier=livePalmSurfaceFit?window.EP01PalmSurfaceContact?.create(T,world,stageView,Story):null;
  const keyMeetValues=new URLSearchParams(location.search).getAll('keyMeetClear');
  const keyMeetClear=keyMeetValues.length===1&&keyMeetValues[0]==='1';
  const finalLive=new window.EP01FinalLive.FinalStage(live,{palmBlocked:actualPalmBlock,keySeated:physicalKeySeated,keyPhysics,keyBodyClear:ids=>keyPhysics.bodyCrossings(stageView.actors,ids).count===0,...(keyMeetClear?{keyMeetBounds:()=>{const hatch=stageView.keyPad.getObjectByName('keySlidingHatch');if(!hatch)return null;const b=new T.Box3().setFromObject(stageView.key,true),h=new T.Box3().setFromObject(hatch,true);return{min:b.min.toArray(),max:b.max.toArray(),hatch:{min:h.min.toArray(),max:h.max.toArray()}};}}:{}),...(livePalmSurfaceFit?{palmSurface:(id,target)=>palmSurfaceVerifier?.check(id,target)||{ok:false,reason:'actual-palm-verifier-missing'}}:{})});
  // Live-loss candidate freezes the raw source permanently; accepted rule
  // ledger is a separate actual Game clone. Never call physical release,
  // cancel, pose application, native feedback, render or new game on loss.
  function liveLossReadout(){
    if(!liveLossOptIn)return null;
    if(liveLossEmergency){if(liveLossOverlay){liveLossOverlay.hidden=false;liveLossText.textContent='图形观察永久中断；可信规则时钟回执不可用。不可继续本局，请重新加载。';}return {phase:'failed-held',blocked:true,canResume:false,error:liveLossEmergency,acceptedRule:null};}
    if(!liveLossLatch?.blocked())return null;
    liveLossLatch.advance(performance.now());const receipt=liveLossLatch.state(),r=receipt.acceptedRule;
    const text='图形上下文丢失：本局实体观察已永久中断，不再接受操作。最后经真实渲染返回确认的规则记录：芯 '+r.chipsIn+'/3 · 钥 '+(r.keyInserted?'已插':r.keyTakenBy?Story.names[r.keyTakenBy]+'持有':'未插')+' · 掌 '+r.palmCount+'/6。连续救援及进行中的全部接触失效，主钟照常走。'+(r.phase==='failed'?' 规则时限已到。':r.phase==='success'?' 中断前规则记录已完成；本次图形观察仍中断。':'');
    if(liveLossOverlay){liveLossOverlay.hidden=false;const msg=text+' 规则主钟 '+r.clock+(r.phase==='prep'?' · 准备剩 '+r.prepLeft.toFixed(1)+'s':'');if(liveLossText.textContent!==msg)liveLossText.textContent=msg;if(liveLossRestoreButton)liveLossRestoreButton.disabled=liveLossRestoreRequested||!liveLossForceExtension||receipt.phase!=='lost-held';}
    if($('phase'))$('phase').textContent='实体观察中断';if($('clock'))$('clock').textContent=r.clock;if($('summary'))$('summary').textContent=text;if($('liveReadout'))$('liveReadout').textContent=text;
    return receipt;
  }
  function liveLossTrip(reason='context-lost'){
    if(!liveLossOptIn||!liveLossLatch||!liveMode)return false;
    if(!liveLossLatch.blocked()){
      try{if(!liveLossLatch.lose(performance.now(),reason))throw Error('accepted ledger interruption rejected');}catch(e){liveLossEmergency=String(e?.message||e);}
      // Stop camera-only input without altering any native mesh/controller.
      // Incoming pointerlockchange can update observer UI, not camera pose.
      if(walkView?.active)walkView.stop();if(window.EP01)window.EP01.ready=false;
      if(liveLossForceButton)liveLossForceButton.disabled=true;
    }
    liveLossReadout();return true;
  }
  function liveLossGuard(){
    if(!liveLossOptIn)return false;if(liveLossEmergency)return true;if(!liveLossLatch)return false;
    if(liveLossLatch.blocked())return true;
    if(liveMode){const gl=renderer.getContext();if(!gl||gl.isContextLost())return liveLossTrip(gl?'actual-context-lost-poll':'actual-context-unavailable');}
    return false;
  }
  function liveLossAcceptDraw(beforeFrame){
    if(!liveLossOptIn||!liveLossLatch||!liveMode||liveLossGuard())return false;
    const gl=renderer.getContext(),size=renderer.getDrawingBufferSize(new T.Vector2()),rect=renderer.domElement.getBoundingClientRect();
    if(!gl||gl.isContextLost()||document.hidden||document.visibilityState!=='visible'||renderer.info.render.frame<=beforeFrame||!(renderer.info.render.calls>0)||!(gl.drawingBufferWidth>0&&gl.drawingBufferHeight>0&&size.x>0&&size.y>0&&rect.width>0&&rect.height>0))return false;
    return liveLossLatch.noteDraw(liveLossClockWall,{visible:true,contextOK:true,rendererReturned:true,serial:++liveLossDrawSerial,sourceRule:stageView.last()?.rule});
  }
  function liveLossForceReady(){
    return liveLossForceOptIn&&!!liveLossLatch&&liveMode&&!liveLossGuard()&&!liveLossForceRequested&&!!window.EP01Boot?.firstFrameRendered&&liveLossDrawSerial>0&&liveLossLatch.state().checkpoint?.serial===liveLossDrawSerial&&!dirty&&!document.hidden&&document.visibilityState==='visible'&&!renderer.getContext()?.isContextLost()&&JSON.stringify(stageView.last()?.rule)===JSON.stringify(live.game.getState());
  }
  function liveLossForce(){
    if(!liveLossForceReady())return false;
    const ext=renderer.getContext()?.getExtension('WEBGL_lose_context');
    if(!ext){if(liveLossForceButton)liveLossForceButton.textContent='设备无真实上下文丢失扩展';return false;}
    liveLossForceExtension=ext;liveLossForceRequested=true;if(liveLossForceButton){liveLossForceButton.disabled=true;liveLossForceButton.textContent='真实丢失请求已发出，等待事件／GL确认';}
    ext.loseContext();return true;
  }
  function liveLossForceRestore(){
    if(!liveLossForceOptIn||liveLossRestoreRequested||!liveLossForceExtension||!liveLossLatch?.blocked()||liveLossLatch.state().phase!=='lost-held')return false;
    liveLossRestoreRequested=true;liveLossRestoreButton.disabled=true;liveLossForceExtension.restoreContext();return true;
  }
  function mountLiveLoss(){
    if(!liveLossOptIn)return;
    const overlay=document.createElement('section');overlay.id='live-loss-interruption';overlay.hidden=true;overlay.style.cssText='position:fixed;inset:0;z-index:1000;background:#13201d;color:#f1eee5;padding:clamp(22px,6vw,80px);font:16px/1.65 system-ui;overflow:auto';
    const heading=document.createElement('h1');heading.textContent='实体游戏 · 图形观察永久中断';const text=document.createElement('p');text.setAttribute('role','status');text.setAttribute('aria-live','polite');const help=document.createElement('p');help.textContent='没有可信的新图形帧。人物、道具和真实接触记录冻结，不展示为当前有效画面；不会自动恢复或继续本局。重新加载仅开始独立新会话。';
    const reload=document.createElement('button');reload.type='button';reload.textContent='重新加载（新会话，非续局）';reload.addEventListener('click',()=>location.reload());
    const save=document.createElement('button');save.type='button';save.textContent='导出中断回执';save.addEventListener('click',()=>{const receipt=liveLossReadout();if(!receipt)return;const url=URL.createObjectURL(new Blob([JSON.stringify(receipt,null,2)],{type:'application/json'})),a=document.createElement('a');a.href=url;a.download='ep01-live-loss-interruption.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);});
    overlay.append(heading,text,help,reload,save);document.body.appendChild(overlay);liveLossOverlay=overlay;liveLossText=text;
    if(liveLossForceOptIn){
      const force=document.createElement('button');force.type='button';force.disabled=true;force.textContent='独立诊断：实际图形上下文丢失（不可续局）';force.style.cssText='position:fixed;z-index:29;left:12px;bottom:56px;max-width:80vw;padding:8px;background:#382d23;color:#fff5df;border:1px solid #c7a26a';force.addEventListener('click',liveLossForce);document.body.appendChild(force);liveLossForceButton=force;
      const restore=document.createElement('button');restore.type='button';restore.disabled=true;restore.textContent='仅测试真实图形恢复事件（仍不续局）';restore.addEventListener('click',liveLossForceRestore);overlay.appendChild(restore);liveLossRestoreButton=restore;
    }
    renderer.domElement.addEventListener('webglcontextlost',()=>{if(liveMode&&liveLossLatch)liveLossTrip('actual-webglcontextlost-event');else liveLossPreStartLost=true;});
    renderer.domElement.addEventListener('webglcontextrestored',()=>{if(liveLossLatch?.blocked()){liveLossLatch.restored(performance.now());liveLossReadout();}});
    // Window capture runs before canvas, native keyboard/pointerlock input,
    // direct story/route buttons, select handlers and other bubble listeners.
    for(const type of ['click','dblclick','pointerdown','pointermove','pointerup','pointercancel','mousedown','mousemove','mouseup','wheel','keydown','keyup','input','change','touchstart','touchmove','touchend']){
      window.addEventListener(type,e=>{if(!liveLossGuard()||liveLossOverlay?.contains(e.target))return;e.preventDefault();e.stopImmediatePropagation();},{capture:true,passive:false});
    }
    // RAF may be throttled when hidden; readout recalculates from absolute
    // accepted wall timestamp on any wake, not an intermediate simulation.
    window.setInterval(()=>{if(liveLossEmergency||liveLossLatch?.blocked())liveLossReadout();},250);
  }
  function liveSample(){return finalLive.decorate(live.sample())}
  function liveState(){return {...live.snapshot(),final:finalLive.snapshot()}}
  function liveStep(dt,observed=true,accountedTo=null){
    if(liveLossGuard())return liveLossReadout();
    if((typeof rendererRecovery!=='undefined'&&rendererRecovery?.blocking()))return liveState();
    // Every observed ≤75ms interval actually updates the actor/prop mesh,
    // then measures hands/soles/optical contacts before the next substep.
    window.EP01ObservedStep.advance(dt,observed,
      h=>{if(liveLossGuard())return;finalLive.beforeTick(h);if(liveLossGuard())return;live.tick(h);if(liveLossOptIn&&liveLossLatch)liveLossClockWall+=h*1000;if(liveLossGuard())return;liveRender(false)},
      ()=>{const o=finalLive.op;return o?.verified?Math.max(0,o.duration-o.elapsed):Infinity},
      ()=>!liveLossGuard()&&['prep','gap','running'].includes(live.game.phase));
    if(liveLossGuard())return liveLossReadout();if(liveLossOptIn&&liveLossLatch&&Number.isFinite(accountedTo))liveLossClockWall=accountedTo;if(liveFocus)followLiveActor(liveSample());refreshLive();return liveState();
  }
  function followLiveActor(q){
    if(!liveMode||!liveFocus||walkView?.active)return false;
    let path=actorCamera.frame(stageView.actors[liveActor],q.players[liveActor]);
    if(!path)return false;
    camera.position.copy(path.pos);target.copy(path.at);camera.lookAt(target);
    camera.fov=58;camera.near=.00035;camera.updateProjectionMatrix();
    let off=path.pos.clone().sub(target);orbitR=off.length();orbitTheta=Math.atan2(off.x,off.z);orbitPhi=Math.acos(Math.max(-1,Math.min(1,off.y/orbitR)));
    world.ceiling.visible=true;localSun.visible=true;localSun.target.position.copy(target);localSun.position.copy(target).add(new T.Vector3(-.75,1.2,.75));dirty=true;return true;
  }
  function syncVacuum(t){
    if(!hooks.robot)return;
    const p=Space.robotPosition(t), motion=Space.robotPose?.(t);
    hooks.robot.position.set(p[0],Story.floorHeight(p),p[1]);
    hooks.robot.rotation.y=motion?.yaw||0;
    if(hooks.robotBrush)hooks.robotBrush.rotation.y=t*9;
  }
  function liveRender(visual=true){if(liveLossGuard())return null;let q=liveSample();if(liveLossGuard())return null;if(chipSafetyNearest)syncVacuum(q.t);if(liveLossGuard())return null;if(live.mode==='third'&&stageView.thirdView?.physicalSnagEnabled?.())stageView.render(q,{physicalSnagAvailable:p=>live.available('chen',p)});else stageView.render(q);if(liveLossGuard())return null;if(!chipSafetyNearest)syncVacuum(q.t);scene.updateMatrixWorld(true);if(liveLossGuard())return null;let r=live.afterRender();if(liveLossGuard())return null;let f=finalLive.afterRender();if(liveLossGuard())return null;if(visual)followLiveActor(q);dirty=true;return r||f}
  function clearLivePaths(){
   if(livePathGroup){scene.remove(livePathGroup);livePathGroup.traverse(o=>{o.geometry?.dispose();o.material?.dispose()});livePathGroup=null;}
  }
  function drawLivePaths(force=false){
    if(liveLossGuard())return false;
   if(!liveMode||!livePaths){clearLivePaths();return;}
   const now=performance.now();if(!force&&now-lastPathDraw<180)return;lastPathDraw=now;clearLivePaths();
   livePathGroup=new T.Group();livePathGroup.name='EP01ActualQueuedRoutes';
   const colors=[0xd25835,0xd8ba71,0x976bb3,0xc93636,0x4284b5,0x9da8b1];
   Story.ids.forEach((id,i)=>{const a=live.actors[id],points=[];if(!a?.path?.length)return;const p=[a.p,...a.path];for(let j=1;j<p.length;j++){const v=p[j-1],w=p[j];points.push(new T.Vector3(v[0],Story.floorHeight(v)+.012,v[1]),new T.Vector3(w[0],Story.floorHeight(w)+.012,w[1]));}
    const line=new T.LineSegments(new T.BufferGeometry().setFromPoints(points),new T.LineBasicMaterial({color:colors[i],transparent:true,opacity:id===liveActor?1:.65,depthTest:true,depthWrite:false}));livePathGroup.add(line);});
   scene.add(livePathGroup);dirty=true;
  }
  function refreshLive(){
    if(liveLossGuard())return false;
   const q=live.snapshot(),s=q.rule;
   $('liveBody').hidden=!liveMode;
   if(!liveMode)return;
   if($('liveFocus'))$('liveFocus').textContent=liveFocus?'退出人物跟随':'近身跟随当前人物';
   if($('livePathToggle'))$('livePathToggle').textContent=livePaths?'隐藏实际待走路线':'显示六人实际待走路线';drawLivePaths();
   const currentRoute=q.players[liveActor].routeOutcome||{},routeText={arrived:'已到达',blocked:'实体阻挡',waiting:'等待队友',pending:'行进中'}[currentRoute.status]||(q.players[liveActor].moving?'行进中':'停留'),heldFixture={sofa:'沙发',desk:'书桌',cat:'猫爪'}[q.spool.binding]||'未绑定',carrier=Story.names[q.spool.holder]||'地面／支架',cargo=q.spool.cargo??([q.first,q.second,q.third].findIndex(c=>c?.state==='onAxle')+1||null);
   $('liveReadout').textContent=(liveInputNotice?liveInputNotice+'\n':'')+q.message+'\n'+'当前人物 '+Story.names[liveActor]+' · '+routeText+' · 余 '+q.players[liveActor].queued+' 路点'+(currentRoute.reason?' · '+currentRoute.reason:'')+'\n'+'运输轴 '+carrier+' · '+heldFixture+' · '+(cargo?'载第 '+cargo+' 芯':'无载芯')+'\n'+'芯片 '+s.chipsIn+'/3 · '+Story.names[liveActor]+' 能力 '+q.players[liveActor].charges+'/2 · '+(q.skill?'剩 '+Math.max(0,q.skill.until-s.elapsed).toFixed(1)+'s':'未释放')+'\n'+'翻板 '+Math.round(q.flip/.95*100)+'% · 布端 '+Object.keys(q.cloth).length+'/3 · 爪 '+(q.pawPressed?'压实':'未压')+' · 空轴 '+(q.probeDone?'往返完成':q.probeIn?'进入':'未探')+' · 首芯 '+q.first.state+' · 第二芯 '+q.second.stage+'／倒卷 '+q.second.turns.toFixed(2)+'圈'+(q.third?' · 第三芯 '+q.third.stage:'')+'\n出局 '+s.outCount+' · 救援 '+s.rescue.progress.toFixed(2)+'/45s · 挡板 '+Math.round((q.pod.door-.005)*1000)+'mm'+(q.pod.green?' · 绿灯':'')+'\n钥 '+(s.keyInserted?'已插':s.keyTakenBy?'持有人 '+Story.names[s.keyTakenBy]:s.keyReady?'已解锁':'未解锁')+' · 本人掌印 '+Object.values(s.palms).filter(v=>v!=null).length+'/6';
   $('phase').textContent=s.phase==='prep'?'实体互动 · 准备 '+Math.ceil(s.prepLeft)+'s':s.phase==='gap'?'实体互动 · 空一秒':'实体互动 · '+(s.phase==='running'?'进行中':s.phase);
   $('clock').textContent=s.clock;$('summary').textContent=q.message+' · 芯片 '+s.chipsIn+'/3';
  }
  function startLive(mode){
    if(liveLossGuard()||liveLossOptIn&&(!window.EP01Boot?.firstFrameRendered||document.hidden||document.visibilityState!=='visible'||liveLossPreStartLost||!renderer.getContext()||renderer.getContext().isContextLost()))return false;
    if((typeof restoreOptIn!=='undefined'&&restoreOptIn)||(typeof rendererRecovery!=='undefined'&&rendererRecovery?.blocking()))return false;
    liveInputTrace=[];liveInputNotice='';
    liveMode=true;storyMode=false;storyPlaying=false;clockOn=false;clearScout();coldOpen=false;storyActor='';
    livePaths=false;clearLivePaths();entryDoorView.change(false);live.reset(mode);finalLive.reset();if(liveLossOptIn){liveLossLatch=window.EP01LiveLossHold.create(Game,live,finalLive,Story.ids);liveLossClockWall=lastNow=performance.now();hiddenAt=null;liveLossDrawSerial=0;if(!liveLossLatch.start(liveLossClockWall))throw Error('live loss empty session checkpoint rejected');}applyCameraPreset(mode==='third'?'cup_floor':mode==='desk'?'pod':mode==='local'?'under_sofa':'green');liveRender();refreshLive();
    return true;
  }
  function leaveLive(){if(liveLossGuard())return false;if(liveLossOptIn)liveLossLatch=null;liveFocus=false;liveMode=false;livePaths=false;clearLivePaths();$('liveBody').hidden=true;return true}
  function liveCommand(cmd,val){
    if(typeof liveLossGuard==='function'&&liveLossGuard())return false;
    if((typeof rendererRecovery!=='undefined'&&rendererRecovery?.blocking()))return false;
   if(cmd==='startThird'&&window.EP01ThirdLive)return startLive('third');if(cmd==='startDesk')return startLive('desk');if(cmd==='startLocal')return startLive('local');if(cmd==='startFull')return startLive('full');
   if(cmd==='exit'){leaveLive();selectBeat('07');return true}
   if(!liveMode)return false;
   liveInputNotice='';
   if(cmd==='paths'){livePaths=!livePaths;drawLivePaths(true);refreshLive();return true;}
   if(cmd==='focus'||cmd==='focusOff'){
     if(cmd==='focusOff'||liveFocus){liveFocus=false;applyCameraPreset(activeCamId);refreshLive();return true;}
     if(walkView.active){walkView.stop();renderer.shadowMap.autoUpdate=true;renderer.shadowMap.needsUpdate=true;}
     liveFocus=true;const ok=followLiveActor(liveSample());if(!ok)liveFocus=false;refreshLive();return ok;
   }
   if(cmd==='actor'||cmd==='receiver'){if(!Story.ids.includes(val))return false;if(cmd==='actor'){liveActor=val;$('liveActor').value=val;if(liveFocus)followLiveActor(liveSample());}else{liveReceiver=val;$('liveReceiver').value=val;}refreshLive();return true}
   let r;const finalMoves=window.EP01FinalLive.moves.map(x=>x[0]),finalActions=window.EP01FinalLive.actions.map(x=>x[0]),thirdMoves=(window.EP01ThirdLive?.moves||[]).map(x=>x[0]),firstMoves=(window.EP01FirstLive.moves||[]).map(x=>x[0]);
   if(cmd==='release'){const owned=finalLive.holder===liveActor&&!live.game.keyInserted,done=finalLive.release(liveActor);if(owned&&!done){refreshLive();return false;}}
   if(finalLive.op&&cmd!=='release'&&!finalActions.includes(cmd))return false;
   if(finalLive.holder===liveActor&&!live.game.keyInserted&&!finalActions.includes(cmd)&&!finalMoves.includes(cmd)&&!thirdMoves.includes(cmd)&&!firstMoves.includes(cmd)&&!['release','skillStop','sight','sofa','green','slot','chip','reflector','desk','lever','safeToe','dangerToe','axle','deskTail','deskDrive','deskBuckle','secondChip','secondSlot','catSafe'].includes(cmd))return false;
   if(finalMoves.includes(cmd))r=finalLive.moveTo(liveActor,cmd,liveReceiver);
   else if(finalActions.includes(cmd))r=finalLive.request(liveActor,cmd,liveReceiver);
   else if(firstMoves.includes(cmd)||thirdMoves.includes(cmd)||['sofa','green','slot','chip','reflector','desk','lever','safeToe','dangerToe','axle','deskTail','deskDrive','deskBuckle','secondChip','secondSlot','catSafe'].includes(cmd))r=live.moveTo(liveActor,cmd);
   else r=live.request(liveActor,cmd,{to:liveReceiver,target:val});
   if(typeof liveLossGuard==='function'&&liveLossGuard())return false;if(r.ok){const done=liveRender();if(typeof liveLossGuard==='function'&&liveLossGuard())return false;if(done)r=done;if(r.ok)liveRender();}if(typeof liveLossGuard==='function'&&liveLossGuard())return false;refreshLive();return !!r.ok;
  }
  function liveActionRows(){return [...new Map([...window.EP01FirstLive.actions,...(window.EP01FirstLive.moves||[]),...window.EP01FinalLive.moves,...window.EP01FinalLive.actions].map(x=>[x[0],x])).values()] }
  // Read-only input trace for actual UI verification. It never changes a rule,
  // actor position, collision threshold, or destination.
  let liveInputTrace=[],liveInputNotice='';
  function noteLiveInput(event,extra={}){liveInputTrace.push({type:event.type,x:event.clientX,y:event.clientY,pointerId:event.pointerId,actor:liveActor,...extra});if(liveInputTrace.length>24)liveInputTrace.shift();}
  function initLive(){
   for(let id of Story.ids){for(let dst of [$('liveActor'),$('liveReceiver')]){let o=document.createElement('option');o.value=id;o.textContent=Story.names[id];dst.appendChild(o)}}
   $('liveReceiver').value=liveReceiver;$('liveActor').onchange=e=>liveCommand('actor',e.target.value);$('liveReceiver').onchange=e=>liveCommand('receiver',e.target.value);
   for(let [id,label] of liveActionRows()){let b=document.createElement('button');b.className='act-btn';b.dataset.live=id;b.textContent=label;$('liveActions').appendChild(b)}
   $('livePathToggle')?.addEventListener('click',()=>liveCommand('paths'));
   $('liveFocus')?.addEventListener('click',()=>liveCommand('focus'));
   $('liveStart').onclick=()=>liveCommand('startLocal');$('liveFull').onclick=()=>liveCommand('startFull');$('liveDesk').onclick=()=>liveCommand('startDesk');if($('liveThird'))$('liveThird').onclick=()=>liveCommand('startThird');
   $('liveBody').addEventListener('click',e=>{let c=e.target.closest('[data-live]')?.dataset.live;if(c)liveCommand(c)});
   let down=null;const c=renderer.domElement;
   document.addEventListener('pointerdown',e=>{if(liveMode&&!walkView?.active)noteLiveInput(e,{surface:e.target===c?'canvas':e.target?.id||e.target?.tagName||'other'});},{capture:true});
   document.addEventListener('pointerup',e=>{if(liveMode&&!walkView?.active&&e.target!==c)noteLiveInput(e,{surface:e.target?.id||e.target?.tagName||'other',result:'outside-canvas-event'});},{capture:true});
   c.addEventListener('pointerdown',e=>{if(!liveMode||walkView?.active||!e.isPrimary||e.button!==0){down=null;return;}down={x:e.clientX,y:e.clientY,id:e.pointerId};});
   c.addEventListener('pointercancel',e=>{if(down?.id===e.pointerId){noteLiveInput(e,{result:'cancelled'});down=null;}});
   c.addEventListener('pointerup',e=>{
     const start=down;down=null;
     if(liveLossGuard()||!liveMode||walkView?.active)return;
     if(!start||start.id!==e.pointerId||Math.hypot(e.clientX-start.x,e.clientY-start.y)>4){noteLiveInput(e,{result:'not-a-click'});return;}
     const box=c.getBoundingClientRect();if(box.width<=0||box.height<=0||e.clientX<box.left||e.clientX>box.right||e.clientY<box.top||e.clientY>box.bottom){noteLiveInput(e,{result:'outside-canvas'});return;}
     const v=new T.Vector2((e.clientX-box.left)/box.width*2-1,-(e.clientY-box.top)/box.height*2+1);
     // Raycast current actual camera, not a stale matrix from a previous
     // rendered frame (particularly immediately after a view selection).
     camera.updateMatrixWorld(true);world.root.updateWorldMatrix(true,true);floorRay.near=0;floorRay.far=Infinity;floorRay.setFromCamera(v,camera);
     const floorObjects=['floorSupport','floor12cmBoards','rug','greenMat'].map(n=>world.root.getObjectByName(n)).filter(Boolean),hit=floorRay.intersectObjects(floorObjects,true)[0];
     if(!hit){liveInputNotice='未命中可步行地面；请从正面或俯视机位重新点选。';noteLiveInput(e,{result:'no-floor'});refreshLive();return;}
     if(liveLossGuard())return;const goal=[hit.point.x,hit.point.z],r=live.clickWalk(liveActor,goal);liveInputNotice=r.ok?'':'未能开始步行：'+(r.reason||'当前动作不可移动');noteLiveInput(e,{result:r.ok?'route-requested':'route-refused',floor:hit.object.name,goal,reason:r.reason||null});refreshLive();
   });
  }

  /* ---------- UI ---------- */
  const camList = $('camList'), actList = $('actList'), hud = $('hud');
  function buildCams() {
    camList.innerHTML = '';
    let lastGroup = null;
    for (const c of CAMERAS) {
      if (c.group !== lastGroup) { lastGroup = c.group; const h = document.createElement('h4'); h.textContent = c.group; camList.appendChild(h); }
      const b = document.createElement('button'); b.className = 'cam-btn'; b.dataset.cam = c.id; b.textContent = c.label;
      b.addEventListener('click', () => {storyActor='';$('storyActor').value='';applyCameraPreset(c.id);});
      camList.appendChild(b);
    }
    applyCameraPreset(CAMERAS[0].id);
  }

  const ACTIONS = [
    { id: 'reset', label: '重置', run() { game.reset(); clockOn = false; clearScout(); } },
    { id: 'prep', label: '开始准备 10s', run() { if (game.phase === 'idle') { game.startPrep(); clockOn = true; } } },
    { id: 'skip', label: '跳过准备 → 开钟', run() { if (game.phase === 'idle') { game.startPrep(); game.tick(10); clockOn = true; } } },
    { id: 'pause', label: '暂停/继续主钟', run() { if (game.phase === 'prep' || game.phase === 'gap' || game.phase === 'running') clockOn = !clockOn; } },
    { id: 'chip1', label: '送第 1 枚芯片', run() { game.deliverChip(1, 'aye'); } },
    { id: 'chip2', label: '送第 2 枚芯片', run() { game.deliverChip(2, 'cheng'); } },
    { id: 'chip3', label: '送第 3 枚芯片', run() { game.deliverChip(3, 'ji'); } },
    { id: 'takeKey', label: '周之之取钥', run() { game.takeKey('zhou'); } },
    { id: 'insertKey', label: '林序插钥', run() { if(game.keyTakenBy==='zhou')game.transferKey('zhou','lin');game.insertKey('lin'); } },
    { id: 'outAye', label: '阿野越棕线（出局）', run() { game.crossLine('aye'); } },
    { id: 'rescueDown', label: '陈默按住救援杆', run() { game.pressRescue('chen'); } },
    { id: 'rescueUp', label: '松手（进度归零）', run() { game.releaseRescue(); } },
    ...['first','second','third','rescue'].map((key,i)=>({id:'route_'+key,label:['勘景·第一趟 沙发底','勘景·第二趟 书桌下','勘景·第三趟 猫爪','勘景·救援安全侧'][i],run(){previewRoute(key)}})),
    { id: 'demo', label: '抽象规则全部事件试排', run() { demoTrial(); } }
  ];
  const PALM_ORDER = [
    ['zhou', '周之之'], ['lin', '林序'], ['cheng', '程希'], ['ji', '纪衡'], ['aye', '阿野'], ['chen', '陈默']
  ];
  const actButtons = {};
  function buildActions() {
    actList.innerHTML = '';
    for (const a of ACTIONS) {
      const b = document.createElement('button'); b.className = 'act-btn'; b.dataset.act = a.id; b.textContent = a.label;
      b.addEventListener('click', () => { if(liveMode||rendererRecovery?.blocking()||restoreOptIn&&!a.id.startsWith('route_'))return;storyMode=false;storyPlaying=false;if(!a.id.startsWith('route_'))clearScout(); a.run(); if(!preview)refreshUI(); });
      actList.appendChild(b); actButtons[a.id] = b;
    }
    const h = document.createElement('h4'); h.textContent = '掌印（本人，插钥后）'; actList.appendChild(h);
    for (const [id, name] of PALM_ORDER) {
      const b = document.createElement('button'); b.className = 'act-btn palm-btn'; b.dataset.palm = id; b.textContent = name;
      b.addEventListener('click', () => { if(liveMode||restoreOptIn||rendererRecovery?.blocking())return;storyMode=false;storyPlaying=false;game.pressPalm(id); refreshUI(); });
      actList.appendChild(b); actButtons['palm_' + id] = b;
    }
  }

  function demoTrial() {
    game.reset(); game.startPrep(); game.tick(10);
    const adv=t=>{let delta=t-game.elapsed;if(delta>0)game.tick(delta)};
    // Undated beats below are staging estimates; hard anchors derive from V7.4.2.
    adv(480); game.deliverChip(1,'aye');
    adv(690); game.crossLine('aye');
    adv(710); game.pressRescue('zhou'); adv(712); game.releaseRescue();
    adv(720); game.pressRescue('chen'); adv(765);
    adv(938); game.deliverChip(2,'cheng');
    adv(1755); game.deliverChip(3,'cheng');
    adv(1760); game.takeKey('zhou'); adv(1763); game.transferKey('zhou','lin');adv(1767);game.insertKey('lin');
    const times = {zhou:1780,lin:1784,cheng:1788,ji:1792,aye:1795,chen:1800};
    for(const id of ['zhou','lin','cheng','ji','aye','chen']){adv(times[id]);game.pressPalm(id);}
    clockOn=false; clearScout();
  }

  // These previews inspect the actual timed six-person rehearsal. They
  // neither move the old placeholder nor advance an interactive attempt.
  const trips={first:[0,480,'aye','第一趟 · 沙发底'],second:[495,938,'cheng','第二趟 · 书桌下'],
    third:[1005,1755,'ji','第三趟 · 猫爪'],rescue:[675,765,'chen','陈默 · 安全侧救援']};
  function previewRoute(key){
    if(liveLossGuard())return false;
    if((typeof rendererRecovery!=='undefined'&&rendererRecovery?.blocking()))return false;
    if(liveMode||!Object.hasOwn(trips,key))return false;
    clockOn=false;storyMode=storyPlaying=playWhole=false;clearScout();
    const [start,end,actor,label]=trips[key];
    preview={key,start,end,actor,label,elapsed:0,duration:(end-start)/16};
    if(stagePaths){$('storyPaths').checked=false;drawActorPaths();}
    const points=[];
    for(let t=start;t<=end;t+=.25){
      const p=Story.at(actor,t).p;
      points.push(new T.Vector3(p[0],Story.floorHeight(p)+.007,p[1]));
    }
    scoutLine=new T.Line(new T.BufferGeometry().setFromPoints(points),new T.LineBasicMaterial({color:0xf29451,depthTest:true}));
    scene.add(scoutLine);applyCameraPreset('top');updateRoute(0);return true;
  }
  function updateRoute(dt){
    if(!preview||preview.elapsed===preview.duration)return;
    preview.elapsed=Math.min(preview.duration,preview.elapsed+dt);
    const t=preview.start+16*preview.elapsed;
    stageView.render(Story.sample(t));syncVacuum(t);
    $('phase').textContent='勘景 ×16';$('clock').textContent=Game.fmt(t);
    $('summary').textContent=preview.label+' · '+Story.names[preview.actor]+' · '+Math.round(100*preview.elapsed/preview.duration)+'%';
    dirty=true;
  }

  function refreshUI() {
    const s = game.getState();
    // HUD
    const phaseName = { idle: '未开始', prep: '准备期', gap: '空一秒', running: '主钟走', success: '挑战成功', failed: '挑战失败' }[s.phase] || s.phase;
    $('phase').textContent = phaseName + (s.phase === 'prep' ? ' · ' + Math.ceil(s.prepLeft) + 's' : '');
    $('clock').textContent = s.phase === 'success' ? EP01Game.fmt(s.successAt) : EP01Game.fmt(s.elapsed);
    $('clock').className = 'clock ' + s.phase;
    $('summary').textContent = game.getSummaryText();
    // chips / key / palms
    document.querySelectorAll('[data-act^="chip"]').forEach(b => {
      const i = Number(b.dataset.act.slice(4)) - 1;
      b.classList.toggle('done', !!s.chips[i]);
    });
    actButtons.takeKey.classList.toggle('done', s.keyTakenBy === 'zhou');
    actButtons.insertKey.classList.toggle('done', s.keyInserted);
    for (const [id] of PALM_ORDER) {
      const b = actButtons['palm_' + id];
      b.classList.toggle('done', s.palms[id] != null);
      b.classList.toggle('out', !!s.out[id]);
    }
    actButtons.outAye.classList.toggle('out', !!s.out.aye);
    actButtons.rescueDown.classList.toggle('done', s.rescue.active);
    if(storyMode){dirty=true;return;}
    // 世界可视化
    for (let i = 0; i < 3; i++) { const r = hooks['slotRing' + (i + 1)]; if (r) r.material.color.set(s.chips[i] ? 0x6fe0a8 : 0x55605c); }
    PALM_ORDER.forEach(([id], i) => { const r = hooks['palmRing' + i]; if (r) r.material.color.set(s.palms[id] != null ? 0x6fe0a8 : 0xd8d8d8); });
    if (hooks.key) hooks.key.visible = s.keyReady&&!s.keyInserted;
    for(let i=1;i<=3;i++){const c=hooks['chip'+i],origin=L.CHIPS[i-1],slot=hooks['slot'+i];if(c)c.position.set(s.chips[i-1]?slot.position.x:origin.x,s.chips[i-1]?.021:.012,s.chips[i-1]?slot.position.z:origin.z);}
    syncVacuum(s.elapsed);

    if (hooks.pod) hooks.pod.material.color.set(s.outCount > 0 ? 0xffd9cf : 0xd9f2f4);
    if (hooks.leverRing) hooks.leverRing.material.color.set(s.rescue.active ? 0xffc35a : 0x6fe0a8);
    // 人物标记：出局者移到避险点旁（可视化）
    const people = hooks.people;
    if (people&&!preview&&!storyMode) for (const [pi,p] of people.children.entries()) {
      const id = p.name.replace('person_', '');
      const out = !!s.out[id];
      p.visible = true;
      p.position.y=out?.012:L.GREEN_MAT.h;
      p.position.x = out ? (L.POD.x + (pi%2-.5)*.026) : (p.userData.bx != null ? p.userData.bx : (p.userData.bx = p.position.x));
      p.position.z = out ? (L.POD.z + (Math.floor(pi/2)-1)*.025) : (p.userData.bz != null ? p.userData.bz : (p.userData.bz = p.position.z));
    }
    // buttons disabled states
    actButtons.prep.disabled = !(s.phase === 'idle' || s.phase === 'prep');
    actButtons.skip.disabled = s.phase !== 'idle';
    actButtons.chip1.disabled = s.phase !== 'running' || s.chips[0];
    actButtons.chip2.disabled = s.phase !== 'running' || s.chips[1];
    actButtons.chip3.disabled = s.phase !== 'running' || s.chips[2];
    actButtons.takeKey.disabled = s.phase !== 'running' || !s.keyReady || !!s.keyTakenBy;
    actButtons.insertKey.disabled = s.phase !== 'running' || !s.keyTakenBy || s.keyInserted;
    actButtons.outAye.disabled = s.phase !== 'running' || !!s.out.aye;
    actButtons.rescueDown.disabled = s.phase !== 'running' || s.outCount === 0 || !!s.out.chen || (s.rescue.active && s.rescue.holder === 'chen');
    actButtons.rescueUp.disabled = !s.rescue.active;
    for (const [id] of PALM_ORDER) {
      const b = actButtons['palm_' + id];
      b.disabled = s.phase !== 'running' || !s.keyInserted || !!s.out[id] || s.palms[id] != null;
    }
    dirty = true;
  }

  /* ---------- 主循环 ---------- */
  function fmtTime(t){return t<0?'准备 '+Math.ceil(-t)+'s':Game.fmt(t)}
  function sampleStory(t){
    return t< -11?Residence.opening(Story,Math.max(0,t+21)):Story.sample(t);
  }
  function storyLens(q){
    const t=q.t;
    if(t< -11)return 'dust';
    if(t< -10)return 'salon';
    if(t<0)return 'green';
    if(t>=9.1 && t<=15.2)return 'crossing';
    // Director cut only: keep cat and chip framing before/after the real shoe handoff.
    if((t>=1288&&t<=1290)||(t>=1368&&t<=1372))return 'shoe_handoff';
    if(t>=480.25&&t<=484)return 'cat_listen';
    if(t>=1608&&t<1611)return 'cat_glint';
    if(t>=1611&&t<=1631)return 'release';
    if(t>1755.3 && t<1758.8)return 'relief';
    if(t>1767.4&&t<1774)return 'enamel';
    if(t>=1774)return 'seal';
    if(q.cameraId==='overview')return 'procession';
    return q.cameraId||q.beat.camera;
  }
  function applyStoryCamera(q){
    if(!storyActor && activeCamId==='procession'){
      // A fixed side of the action axis per trip prevents shot reversals at
      // corners. The ray test shortens the dolly before it can enter a leg.
      const id=q.t<403?'aye':q.t<495?'zhou':q.t<1005?'cheng':q.t<1565?'chen':'ji';
      const person=q.players[id],yaw=q.t<52?-.82:q.t<495?-1.06:q.t<630?-.68:Math.PI+.38;
      const path=actorCamera.frame(stageView.actors[id],{...person,yaw},.164,.028);
      if(path){
        camera.position.copy(path.pos);target.copy(path.at);target.y+=.012;camera.lookAt(target);
        const d=camera.position.clone().sub(target);
        orbitR=d.length();orbitTheta=Math.atan2(d.x,d.z);orbitPhi=Math.acos(d.y/orbitR);
        localSun.target.position.copy(target);localSun.position.copy(target).add(new T.Vector3(-.75,1.2,.75));
      }
      return;
    }
    if(!storyActor&&activeCamId==='carrier_watch'&&q.directorCamera&&!coldOpen){const c=q.directorCamera;camera.position.set(...c.pos);target.set(...c.target);camera.near=.0003;camera.fov=c.fov;camera.lookAt(target);camera.updateProjectionMatrix();localSun.visible=true;localSun.target.position.copy(target);localSun.position.copy(target).add(new T.Vector3(-.75,1.2,.75));world.ceiling.visible=true;const off=camera.position.clone().sub(target);orbitR=off.length();orbitTheta=Math.atan2(off.x,off.z);orbitPhi=Math.acos(Math.max(-1,Math.min(1,off.y/orbitR)));return;}
    if(!storyActor)return;
    const p=q.players[storyActor];if(!p)return;
    const y=p.y+.027,gaze=p.target||p.focus,lookYaw=gaze?Math.atan2(gaze[0]-p.p[0],gaze[gaze.length===3?2:1]-p.p[1]):p.yaw;
    camera.near=.0005;camera.fov=66;localSun.visible=true;localSun.target.position.set(p.p[0],p.y,p.p[1]);localSun.position.set(p.p[0]-.75,p.y+1.2,p.p[1]+.75);camera.position.set(p.p[0],y,p.p[1]);camera.lookAt(p.p[0]+Math.sin(lookYaw)*.20,y-.006,p.p[1]+Math.cos(lookYaw)*.20);camera.updateProjectionMatrix();world.ceiling.visible=true;
  }
  function seekStory(t,keepCamera=true){
    if(liveLossGuard())return false;
    if((typeof rendererRecovery!=='undefined'&&rendererRecovery?.blocking()))return false;
    if(liveMode)leaveLive();
    if(!Number.isFinite(t))return false;storyMode=true;clearScout();clockOn=false;
    storyT=Math.max(-21,Math.min(1800,t));coldOpen=storyT< -11;
    const q=sampleStory(storyT);stageView.render(q);
    syncVacuum(Math.max(0,storyT));
    if(!keepCamera)applyCameraPreset(storyLens(q));if(coldOpen&&!storyActor&&activeCamId==='dust'){
      const shot=Residence.cameraAt(storyT+21);
      camera.position.set(...shot.pos);camera.near=.0004;camera.fov=shot.fov;target.set(...shot.at);camera.lookAt(target);
      const off=camera.position.clone().sub(target);orbitR=off.length();orbitTheta=Math.atan2(off.x,off.z);orbitPhi=Math.acos(off.y/orbitR);
      localSun.visible=true;localSun.target.position.set(-4.01,.09,3.39);localSun.position.set(-4.41,.56,3.96);
      camera.updateProjectionMatrix();
    }applyStoryCamera(q);
    $('storyTime').value=storyT;$('storyBeat').value=coldOpen?'01':q.beat.id;
    $('storyReadout').textContent='EP01-'+q.beat.id+' · '+fmtTime(storyT)+' · 芯 '+q.chips.filter(Boolean).length+'/3 · 掌 '+q.palms.filter(Boolean).length+'/6'+(q.rescueActive?' · 救援剩 '+q.rescue.toFixed(1)+'s':'')+(storyActor&&q.players[storyActor]?.task?' · '+Story.names[storyActor]+'：'+q.players[storyActor].task+(q.players[storyActor].skill?' · '+q.players[storyActor].skill:''):'');
    $('phase').textContent=q.phase==='success'?'挑战成功':storyT<0?'准备':'分场预演';$('clock').textContent=storyT<0?'00:00':Game.fmt(storyT);
    $('summary').textContent=q.beat.label+' · '+$('storyReadout').textContent;if(coldOpen){$('phase').textContent='冷开 · 剪辑视图';$('clock').textContent='未计时';$('storyReadout').textContent='EP01-01 · 地板冷开 · 贴着棋垫仰看 · 主钟未启动';}dirty=true;
    return true;
  }
  function drawActorPaths(){
    if(liveLossGuard())return false;
    if(stagePaths){scene.remove(stagePaths);stagePaths.traverse(o=>{o.geometry?.dispose();o.material?.dispose()});stagePaths=null;}
    if(!$('storyPaths').checked)return;
    if(coldOpen)return;const q=Story.sample(storyT),b=q.beat;stagePaths=new T.Group();stagePaths.name='sixActorPaths';
    const colors=[0xd25835,0xd8ba71,0x976bb3,0xc93636,0x4284b5,0x9da8b1];
    Story.ids.forEach((id,i)=>{const pts=[];let prev=Story.at(id,b.start).p;for(let k of Story.tracks[id]){if(k.t<=b.start||k.t>=b.end)continue;if(k.cut){prev=k.p;continue;}pts.push(new T.Vector3(prev[0],Story.floorHeight(prev)+.014,prev[1]),new T.Vector3(k.p[0],Story.floorHeight(k.p)+.014,k.p[1]));prev=k.p;}const end=Story.at(id,b.end).p;pts.push(new T.Vector3(prev[0],Story.floorHeight(prev)+.014,prev[1]),new T.Vector3(end[0],Story.floorHeight(end)+.014,end[1]));if(pts.length)stagePaths.add(new T.LineSegments(new T.BufferGeometry().setFromPoints(pts),new T.LineBasicMaterial({color:colors[i],transparent:true,opacity:storyActor&&storyActor!==id?.25:1})));});scene.add(stagePaths);dirty=true;
  }
  function reviewStation(id){
    if(liveLossGuard())return false;
    if((typeof rendererRecovery!=='undefined'&&rendererRecovery?.blocking()))return false;
    const r=L.REVIEW_STATIONS.find(x=>x.id===id);if(!r)return false;
    activeReviewId=id;storyActor='';$('storyActor').value='';
    // While playing the real game this is only a camera switch: no resets or
    // time jumps. A director review may seek the corresponding timeline.
    if(!liveMode){playWhole=false;storyPlaying=false;coldOpen=false;storyEnd=1800;seekStory(r.time);}
    applyCameraPreset(r.camera);
    if(!liveMode && (coldOpen||r.camera==='procession'))seekStory(r.time);
    $('reviewStation').value=id;
    $('storyPlay').textContent=storyPlaying?'⏸ 暂停':'▶ 播放场次';
    return true;
  }
  // A studio thumbnail can describe a specific physical story beat, not only
  // a camera. Direct camera callers still retain the current scene time.
  function selectStudioCamera(id){
    if(liveLossGuard())return false;
    if(!CAMERAS.some(c=>c.id===id))return false;
    const review=L.REVIEW_STATIONS.find(r=>r.studioReview===true&&r.camera===id);
    // Never seek, reset or mutate the stage while switching a live or walking
    // observer, or while inspecting a non-director trial/route.
    if(review&&storyMode&&!liveMode&&!walkView.active)return reviewStation(review.id);
    applyCameraPreset(id);
    return true;
  }
  function startWholePlayback(){
    if(liveLossGuard())return false;
    if(liveMode)return false;if(walkView.active){walkView.stop();renderer.shadowMap.autoUpdate=true;renderer.shadowMap.needsUpdate=true;}
    entryDoorView.change(false);playWhole=true;activeReviewId=null;coldOpen=false;storyActor='';$('storyActor').value='';storyEnd=1800;
    seekStory(-11,false);storyPlaying=true;$('storyPlay').textContent='⏸ 暂停整场';return true;
  }
  function selectBeat(id){if(liveLossGuard()||liveMode)return false;playWhole=false;activeReviewId=null;$('storyPlay').textContent='▶ 播放场次';if(id==='01'){coldOpen=true;storyPlaying=false;storyEnd=-11.001;seekStory(-21,false);drawActorPaths();return true;}coldOpen=false;const b=Story.beats.find(b=>b.id===id);if(!b)return false;storyPlaying=false;storyEnd=b.end;seekStory(b.start,false);drawActorPaths();return true;}
  function initStory(){
    const beat=$('storyBeat'),actor=$('storyActor');const cold=document.createElement('option');cold.value='01';cold.textContent='01-01 地板冷开 · 尚未计时';beat.appendChild(cold);
    for(const b of Story.beats){const x=document.createElement('option');x.value=b.id;x.textContent='01-'+b.id+' '+b.label;beat.appendChild(x)}
    for(const id of Story.ids){const x=document.createElement('option');x.value=id;x.textContent=Story.names[id]+' · 3cm 眼高';actor.appendChild(x)}
    beat.addEventListener('change',()=>selectBeat(beat.value));
    $('storyTime').addEventListener('input',e=>{if(liveMode)return;coldOpen=false;storyPlaying=false;storyEnd=1800;seekStory(Number(e.target.value),false)});
    $('storyPlay').addEventListener('click',()=>{if(liveMode)return;if(walkView.active&&walkView.mode==='micro')walkCommand('stop');storyMode=true;if(storyT>=storyEnd-.001&&coldOpen){seekStory(-21);}else if(storyT>=storyEnd-.001){const b=Story.beats.find(b=>b.id===beat.value)||Story.beats[0];storyEnd=b.end;seekStory(b.start)}storyPlaying=!storyPlaying;$('storyPlay').textContent=storyPlaying?'⏸ 暂停':'▶ 播放场次'});
    actor.addEventListener('change',()=>{if(liveMode)return;storyActor=actor.value;seekStory(storyT,!!storyActor);drawActorPaths()});$('storyPaths').addEventListener('change',()=>{drawActorPaths();if($('storyPaths').checked){storyActor='';actor.value='';applyCameraPreset('top');}});
    $('doorOpen')?.addEventListener('click',()=>doorCommand('open'));$('doorClose')?.addEventListener('click',()=>doorCommand('close'));
    $('walkQuick')?.addEventListener('click',()=>{if(walkView.active)walkCommand('stop');else if(walkCommand('start'))document.body.classList.add('collapsed');});
    document.querySelectorAll('[data-walk-quick]').forEach(button=>button.addEventListener('click',()=>walkCommand(button.dataset.walkQuick)));
    for(const [id,label] of window.EP01Walkthrough.buttons){let x=document.createElement('button');x.className='act-btn';x.textContent=label;x.onclick=()=>walkCommand(id);$('walkButtons').appendChild(x)}
    refreshWalk();
    const review=$('reviewStation');for(const r of L.REVIEW_STATIONS){let o=document.createElement('option');o.value=r.id;o.textContent=r.label;review.appendChild(o);}
    review.addEventListener('change',()=>{if(review.value)reviewStation(review.value)});
    $('storyWhole').addEventListener('click',()=>startWholePlayback());
    selectBeat('01');
  }
  function setGraphicsQuality(mode){
    if(liveLossGuard())return false;
    if((typeof rendererRecovery!=='undefined'&&rendererRecovery?.blocking()))return false;
    if(!graphicsQuality.set(mode))return false;
    const select=$('graphicsQualitySelect');if(select)select.value=graphicsQuality.state().mode;
    dirty=true;
    // Changing resolution allocates a new drawing buffer; respect the current
    // shadow-cache policy (including frozen walk shadows) and redraw once.
    return true;
  }
  function initGraphicsQuality(){
    const select=$('graphicsQualitySelect');if(!select)return;
    select.value=graphicsQuality.state().mode;
    select.addEventListener('change',()=>setGraphicsQuality(select.value));
  }
  function resize() {
    if(liveLossGuard())return false;
    const w = window.innerWidth, h = window.innerHeight;
    graphicsQuality.resize();
    renderer.setSize(w, h, false);
    renderer.domElement.style.width = '100%'; renderer.domElement.style.height = '100%';
    camera.aspect = w / Math.max(1, h); camera.updateProjectionMatrix(); dirty = true;
  }
  window.addEventListener('resize', resize);
  document.addEventListener('visibilitychange',()=>{
    const now=performance.now();
    if(liveLossGuard()){liveLossReadout();return;}
    if(rendererRecovery?.blocking()){lastNow=now;return;}
    if(document.hidden){
      hiddenAt=now;storyPlaying=false;$('storyPlay').textContent='▶ 播放场次';
      if(liveMode&&!qaManual){
        // Finish the last observed interval, then interrupt sustained
        // physical contact. The 30-minute master clock never pauses merely
        // because the tab is hidden.
        liveStep(Math.max(0,(now-lastNow)/1000),true,liveLossOptIn?now:null);
        if(liveLossGuard())return;const rescue=!!live.rescueContact;
        for(const id of Story.ids){if(liveLossGuard())return;if(live.hands[id]||live.spool.holder===id||live.rescueContact?.id===id)live.release(id);}
        if(liveLossGuard())return;if(finalLive.op)finalLive.cancel('页面离开可见状态，实体动作中断');
        if(liveLossGuard())return;live.message=rescue?'页面离开可见状态，连续按压中断，救援归零':'页面离开可见状态，持续接触中断；主钟照常走';
        liveRender();refreshLive();
      }
    }else if(hiddenAt!==null){
      if(liveMode&&!qaManual)liveStep(Math.max(0,(now-hiddenAt)/1000),false,liveLossOptIn?now:null);
      hiddenAt=null;
    }
    lastNow=now;
  });

  // Keep the static loading cover until the first actual renderer draw
  // returns with a live context. API initialization alone is not a frame.
  function failInitialDraw(boot,reason,label,err=null){
    if(!boot||boot.firstFrameRendered||boot.firstDrawFailed)return false;
    boot.firstDrawFailed=true;boot.firstDrawFailure=reason;
    if(window.EP01)window.EP01.ready=false;
    setBootLabel('first-draw-failed',label);
    if(err)console.error('EP01 initial draw failed',err);
    return false;
  }
  function finishInitialDraw(boot,elapsed){
    if(!boot||boot.firstFrameRendered||boot.firstDrawFailed)return false;
    const gl=renderer.getContext?.();
    if(!gl||typeof gl.isContextLost!=='function')return failInitialDraw(boot,'context-unavailable','图形上下文不可用，可刷新后重试。');
    if(gl.isContextLost())return failInitialDraw(boot,'context-lost','图形上下文已丢失，可刷新后重试。');
    boot.firstRenderedAt=performance.now();boot.firstRenderMs=elapsed;boot.firstFrameRendered=true;
    if(window.EP01)window.EP01.ready=true;
    const loading=$('loading');if(loading){loading.dataset.bootStage='draw-returned';loading.style.display='none';}
    return true;
  }
  function frame(now) {
    // One failed startup draw remains covered; the already queued frame
    // exits without drawing or starting any game clock. Post-ready behavior
    // stays on the original continuous render/update route.
    if(window.EP01Boot?.firstDrawFailed&&!window.EP01Boot?.firstFrameRendered)return;
    if(liveLossGuard()){liveLossReadout();return;}
    if(!qaRuleDraw&&!qaKeyDraw&&!qaSnagDraw)requestAnimationFrame(frame);
    let restoreFrame=false;
    if(rendererRecovery?.blocking()){
      const decision=rendererRecovery.beforeFrame();lastNow=now;
      if(decision!=='draw')return;
      restoreFrame=true;dirty=true;
    }
    if(liveLossOptIn&&liveMode&&liveLossLatch)now=Math.max(now,lastNow);
    const rawDt=Math.max(0,(now-lastNow)/1000),dt=Math.min(.1,rawDt);lastNow=now;
    if(!restoreFrame){
    if(liveMode&&!qaManual&&!document.hidden)liveStep(rawDt,true,liveLossOptIn?now:null);
    if(liveLossGuard()){liveLossReadout();return;}
    if(!liveMode&&storyMode&&storyPlaying){const speed=Number($('storySpeed').value)||1,next=Math.min(storyEnd,storyT+rawDt*speed),boundary=!$('storyPaths').checked && storyLens(stageView.last())!==storyLens(sampleStory(next));seekStory(next,!boundary);if(storyT>=storyEnd){storyPlaying=false;playWhole=false;$('storyPlay').textContent='▶ 播放场次';}}
    if(!liveMode&&!storyMode&&preview)updateRoute(dt);
    if (!liveMode && !storyMode && !preview && clockOn && (game.phase === 'prep' || game.phase === 'gap' || game.phase === 'running')) {
      game.tick(dt); refreshUI();
    }
    if(walkView?.active){camera.userData.cutaway=false;walkView.update(dt);}
    const movingWalk=walkView?.interacting(now);
    if(graphicsQuality.beforeFrame(movingWalk,rawDt*1000,renderMs))dirty=true;
    }
    if(liveLossGuard()){liveLossReadout();return;}
    if (dirty) {
      const t=performance.now(),boot=window.EP01Boot,beforeLossDraw=liveLossOptIn?renderer.info.render.frame:0;
      try{renderTrace.begin?.(scene,camera,photo,renderDiagnostic.state().mode);updateNativeContact();if(liveLossGuard())return;photo.draw();if(liveLossGuard())return;renderTrace.finish?.();renderMs=performance.now()-t;if(restoreFrame){rendererRecovery.finishDraw();lastNow=performance.now();}else finishInitialDraw(boot,renderMs);if(liveLossOptIn)liveLossAcceptDraw(beforeLossDraw);}
      catch(err){if(liveLossGuard())return;renderTrace.finish?.(err);if(restoreFrame){rendererRecovery.finishDraw(err);dirty=false;return;}if(!boot||boot.firstFrameRendered)throw err;failInitialDraw(boot,'draw-exception','首个真实三维画面未能完成，可刷新后重试。',err);}
      if(boot?.firstDrawFailed&&!boot.firstFrameRendered){dirty=false;return;}
      graphicsQuality.recordFrame(Math.max(renderMs,rawDt*1000));dirty = false;
    }
    if(liveLossForceButton&&!liveLossForceRequested)liveLossForceButton.disabled=!liveLossForceReady();
  }

  // Exact production photo/contact renderer; a dedicated QA observer
  // acknowledges completed WebGL work, not a merely queued dirty flag.
  // It does not step any game, director or walk clock.
  let qaRuleFrameSerial=0;
  function drawObservedRuleFrame(){
    const boot=window.EP01Boot,gl=renderer.getContext?.();
    if(!qaRuleDraw||!boot?.firstFrameRendered||document.hidden||liveMode||storyPlaying||clockOn||preview||walkView?.active||!gl||gl.isContextLost())throw Error('isolated observed draw unavailable');
    const started=performance.now(),size=renderer.getDrawingBufferSize(new T.Vector2());
    if(size.x<=0||size.y<=0)throw Error('isolated draw has empty drawing buffer');
    try{renderTrace.begin?.(scene,camera,photo,renderDiagnostic.state().mode);updateNativeContact();photo.draw();gl.finish();renderTrace.finish?.();}
    catch(err){renderTrace.finish?.(err);throw err;}
    if(gl.isContextLost())throw Error('isolated draw context lost');
    dirty=false;renderMs=performance.now()-started;graphicsQuality.recordFrame(renderMs);
    return {serial:++qaRuleFrameSerial,drawMs:renderMs,width:size.x,height:size.y,pixelRatio:renderer.getPixelRatio(),contextOK:true};
  }

  let qaKeyFrameSerial=0;
  let qaKeyAttemptSerial=0,qaKeyLastReceipt=null;
  function drawObservedKeyFrame(){
    const boot=window.EP01Boot,canvas=renderer.domElement,attempt=++qaKeyAttemptSerial,started=performance.now();let gl=null;
    const stamp=()=>({elapsed:live.game.elapsed,prepLeft:live.game.prepLeft,gapLeft:live.game.gapLeft,phase:live.game.phase,keyUUID:stageView.key.uuid});
    const observation=()=>({at:performance.now(),hidden:document.hidden,visibilityState:document.visibilityState??null,contextLost:gl?gl.isContextLost():null,buffer:[gl?.drawingBufferWidth??null,gl?.drawingBufferHeight??null],canvas:[canvas?.width??null,canvas?.height??null],lastAcceptedSerial:qaKeyFrameSerial});
    const receipt={attempt,rendererAcknowledged:false,stage:'context-acquire',checks:{qaKeyDraw,firstFrameRendered:!!boot?.firstFrameRendered,liveMode,storyPlaying,clockOn,preview:!!preview,walking:!!walkView?.active},timing:{started}};
    qaKeyLastReceipt=receipt;
    try{
      gl=renderer.getContext?.();receipt.pre=observation();receipt.stage='preconditions';
      if(!qaKeyDraw||!boot?.firstFrameRendered||receipt.pre.hidden||!liveMode||storyPlaying||clockOn||preview||walkView?.active||!gl||receipt.pre.contextLost)throw Error('isolated terminal live draw unavailable');
      receipt.stage='visible-canvas';
      const size=renderer.getDrawingBufferSize(new T.Vector2()),rect=canvas.getBoundingClientRect();
      receipt.preCanvas={drawingBuffer:[size.x,size.y],rect:{width:rect.width,height:rect.height,left:rect.left??null,top:rect.top??null}};
      if(size.x<=0||size.y<=0||rect.width<=0||rect.height<=0)throw Error('isolated terminal draw has empty visible canvas');
      const before=stamp(),drawStarted=performance.now();receipt.before=before;receipt.timing.drawStarted=drawStarted;
      try{
        receipt.stage='trace-begin';renderTrace.begin?.(scene,camera,photo,renderDiagnostic.state().mode);receipt.timing.traceBeginEnd=performance.now();
        receipt.stage='native-contact';updateNativeContact();receipt.timing.contactEnd=performance.now();
        receipt.stage='photo-draw';photo.draw();receipt.timing.photoEnd=performance.now();
        receipt.stage='webgl-finish';gl.finish();receipt.timing.glFinishEnd=performance.now();
        receipt.stage='trace-finish';renderTrace.finish?.();receipt.timing.traceFinishEnd=performance.now();
      }
      catch(err){renderTrace.finish?.(err);throw err;}
      receipt.stage='post-context-visibility';receipt.post=observation();
      if(receipt.post.contextLost||receipt.post.hidden)throw Error('isolated terminal draw lost context or visibility');
      receipt.stage='post-clock-identity';const after=stamp();receipt.after=after;
      if(Object.keys(before).some(k=>before[k]!==after[k]))throw Error('isolated terminal draw changed live clock or identity');
      dirty=false;renderMs=performance.now()-drawStarted;graphicsQuality.recordFrame(renderMs);
      receipt.stage='child-draw-complete';receipt.rendererAcknowledged=true;receipt.serial=++qaKeyFrameSerial;receipt.drawMs=renderMs;
      return {serial:receipt.serial,drawMs:renderMs,width:size.x,height:size.y,pixelRatio:renderer.getPixelRatio(),contextOK:true,visibleCanvas:true,...after};
    }catch(e){receipt.error=String(e?.message||e);throw e;}
    finally{receipt.timing.finished=performance.now();receipt.timing.totalMs=receipt.timing.finished-started;if(!receipt.post)try{receipt.post=observation();}catch(e){receipt.post={error:String(e?.message||e)};}}
  }


  let qaSnagFrameSerial=0,qaSnagHalted=false,qaSnagCheckpointSet=false,qaSnagContextEpoch=0,qaSnagVisibilityEpoch=0,qaSnagIncident=null;
  function snagIncident(reason){if(!qaSnagIncident)qaSnagIncident={reason,at:performance.now(),drawSerial:qaSnagFrameSerial};qaSnagHalted=true;return qaSnagIncident;}
  if(qaSnagDraw){
    renderer.domElement.addEventListener('webglcontextlost',()=>{qaSnagContextEpoch++;snagIncident('context-lost');});
    renderer.domElement.addEventListener('webglcontextrestored',()=>{qaSnagContextEpoch++;snagIncident('context-restored');});
    document.addEventListener('visibilitychange',()=>{qaSnagVisibilityEpoch++;if(document.hidden||document.visibilityState!=='visible')snagIncident('hidden');});
  }
  function snagKeyState(){const k=stageView.key;k.updateWorldMatrix(true,false);return{inserted:!!live.game.keyInserted,holder:finalLive.holder??null,uuid:k.uuid,visible:k.visible,position:k.getWorldPosition(new T.Vector3()).toArray(),orientation:k.getWorldQuaternion(new T.Quaternion()).toArray()};}
  function snagObservedState(){
    const boot=window.EP01Boot,gl=renderer.getContext?.(),visible=!document.hidden&&document.visibilityState==='visible',contextOK=!!gl&&!gl.isContextLost();
    if(qaSnagDraw&&!visible)snagIncident('hidden');
    if(qaSnagDraw&&!contextOK)snagIncident('context-lost');
    const h=live.third.physicalSnagDiagnostic,proof=stageView.thirdView?.physicalSnagObservedProof?.()||null,hook={...live.third.hook},chips=live.game.getState().chips.slice(),key=snagKeyState();
    const chen=live.actors.chen,source={elapsed:live.game.elapsed,phase:live.game.phase,mode:live.mode,hook,chips,key,chenPosition:chen.p.slice(),chenYaw:chen.yaw,diagnosticStatus:h?.status||null,diagnosticReason:h?.reason||null,verified:h?.verified||0,index:h?.index??null,requested:h?.requested||null,lastVerified:h?.lastVerified||null,token:h?.token||null,proofIndex:proof?.index??null,proofMeshUuid:proof?.actualMeshUuid||null,proofIdentity:proof?.identity||null};
    return{sourceId:location.href+'#'+(boot?.at??'unbooted')+'#'+key.uuid,sourceStamp:JSON.stringify(source),drawSerial:qaSnagFrameSerial,contextEpoch:qaSnagContextEpoch,visibilityEpoch:qaSnagVisibilityEpoch,contextOK,visible,bootReady:!!boot?.firstFrameRendered,halted:qaSnagHalted,incident:qaSnagIncident,latestSimulation:{...source,proof}};
  }
  function requireSnagReview(){
    const state=snagObservedState(),gl=renderer.getContext?.();
    if(!qaSnagDraw||state.halted||!state.bootReady||!state.visible||storyPlaying||clockOn||preview||walkView?.active||!state.contextOK)throw Error(state.incident?.reason||'独立鞋带观察绘制不可用');
    return gl;
  }
  function snagReviewCheckpoint(){
    requireSnagReview();if(qaSnagCheckpointSet)throw Error('请刷新独立检查点后重试');
    if(!startLive('third')||!live.thirdMechanism.physicalSnagEnabled())throw Error('实体鞋带独立诊断模块未加载');
    const a=live.actors.chen,g=live.thirdMechanism.physicalSnagStation(),p=[g[0]-.009,g[1]-.005*Math.sqrt(3)-.004];
    if(!live.available('chen',p))throw Error('邻近独立检查点不合法');
    // An explicit QA checkpoint, not movement from the room start or an
    // actual reflection/cat event. No chips, hook, skill or score is granted.
    live.third.lightEver=true;a.p=p.slice();a.yaw=Math.PI/6;a.path=[];a.moving=false;a.walkDistance=0;a.lastSafe=p.slice();a.routeOutcome={status:'arrived',target:p.slice(),error:0,reason:null};
    liveCommand('actor','chen');liveRender();if(!liveFocus)liveCommand('focus');
    qaSnagCheckpointSet=true;
    return {checkpoint:true,assumedPrerequisite:'already-observed-reflection; not an upstream optical proof',checkpointPosition:p,station:g,hook:{...live.third.hook},chips:live.game.getState().chips.slice(),key:snagKeyState()};
  }
  function snagReviewApproach(){
    requireSnagReview();if(!qaSnagCheckpointSet||live.mode!=='third'||live.third.physicalSnagDiagnostic)throw Error('独立检查点尚未准备或诊断已开始');
    if(!liveCommand('thirdHook'))throw Error(live.message||'合法近距步行被拒绝');
    return liveState();
  }
  function snagReviewStart(){
    requireSnagReview();if(!qaSnagCheckpointSet||live.mode!=='third'||live.actors.chen.path.length||live.actors.chen.moving)throw Error('实际步行尚未停稳');
    if(!liveCommand('testSnag'))throw Error(live.message||'原鞋带实体诊断被拒绝');
    return liveState();
  }
  function drawObservedSnagFrame(){
    const gl=requireSnagReview();
    if(!qaSnagCheckpointSet||!liveMode||live.mode!=='third')throw Error('非独立第三芯检查点');
    const size=renderer.getDrawingBufferSize(new T.Vector2()),rect=renderer.domElement.getBoundingClientRect();
    if(size.x<=0||size.y<=0||rect.width<=0||rect.height<=0)throw Error('实际可见画布为空');
    const before=snagObservedState(),started=performance.now();
    // Distinct exterior-only diagnostic angle, after the actual source state
    // and native contact setup. No camera change during normal play or route setup.
    const exterior=qaSnagExterior&&before.latestSimulation.verified>0;
    try{if(gl.getError()!==gl.NO_ERROR)throw Error('绘制前已有 WebGL 错误');
      if(exterior){updateNativeContact();camera.position.set(4.4068,.018,1.6209);camera.lookAt(4.264,.005,1.618);camera.fov=8;camera.near=.00035;camera.userData.cutaway=false;camera.updateProjectionMatrix();camera.updateMatrixWorld(true);renderTrace.begin?.(scene,camera,photo,renderDiagnostic.state().mode);}
      else{renderTrace.begin?.(scene,camera,photo,renderDiagnostic.state().mode);updateNativeContact();}
      photo.draw();gl.finish();renderTrace.finish?.();if(gl.getError()!==gl.NO_ERROR)throw Error('实体诊断绘制 WebGL 错误');}
    catch(err){renderTrace.finish?.(err);snagIncident('draw-failed:'+String(err));throw err;}
    const after=snagObservedState();if(after.halted||!after.contextOK||!after.visible||after.contextEpoch!==before.contextEpoch||after.visibilityEpoch!==before.visibilityEpoch||after.sourceStamp!==before.sourceStamp){snagIncident('draw-continuity-lost');throw Error('观察绘制失去上下文、可见性或改变规则状态');}
    dirty=false;renderMs=performance.now()-started;graphicsQuality.recordFrame(renderMs);
    const h=live.third.physicalSnagDiagnostic,proof=stageView.thirdView?.physicalSnagObservedProof?.()||null;
    let actualVisibleMesh=false,actualMeshInFrustum=false;
    if(h?.verified){const mesh=stageView.thirdView?.physicalSnagObservedMesh?.();actualVisibleMesh=!!mesh&&mesh.uuid===proof?.actualMeshUuid;for(let o=mesh;o;o=o.parent)if(!o.visible)actualVisibleMesh=false;camera.updateMatrixWorld(true);mesh?.updateWorldMatrix(true,false);if(mesh){const frustum=new T.Frustum().setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));actualMeshInFrustum=frustum.intersectsObject(mesh);}
     if(!proof||proof.token!==h.token||proof.index!==h.lastVerified?.index||!actualVisibleMesh||!actualMeshInFrustum){snagIncident('draw-source-or-frustum-mismatch');throw Error('实际绘制证据、原鞋带可见网格或摄像机视锥不一致');}}
    qaSnagFrameSerial++;const observed=snagObservedState();return {actualVisibleMesh,actualMeshInFrustum,...(exterior?{reviewView:'fixed-low-exterior; internal keeper partly occluded'}:{}),serial:qaSnagFrameSerial,drawMs:renderMs,width:size.x,height:size.y,contextOK:true,visibleCanvas:true,proof,verified:h?.verified||0,status:h?.status||'approach',hook:{...live.third.hook},chips:live.game.getState().chips.slice(),key:snagKeyState(),sourceId:observed.sourceId,sourceStamp:observed.sourceStamp,contextEpoch:observed.contextEpoch,childVisibilityEpoch:observed.visibilityEpoch};
  }
  function snagReviewStepAndDraw(){
    requireSnagReview();if(!qaSnagCheckpointSet||live.mode!=='third')throw Error('无独立检查点');
    const n=live.third.physicalSnagDiagnostic?.verified||0;liveStep(.01);
    const h=live.third.physicalSnagDiagnostic;if(h?.verified>n+1){snagIncident('multiple-source-frames');throw Error('一个观察绘制跨越了多个诊断证据帧');}
    return {state:liveState(),draw:drawObservedSnagFrame()};
  }

  /* ---------- 对外 API（portal studio-bridge ep01 适配） ---------- */
  function studioState() {
    if(liveLossGuard()){const r=liveLossReadout().acceptedRule;return {cameras:[],activeCamera:null,groups:[{id:'interrupt',label:'实体图形观察永久中断',items:[{type:'info',label:'本局不再接受任何操作；主钟照常走，重新加载仅新会话。'}]}],nativePanel:{available:false,open:false},readout:{canFreeWalk:false,freeWalking:false,walking:false,phase:'interrupted',clock:r?.clock??'不可确认',summary:'实体观察永久中断，未自动恢复。',running:false}};}
    const s = liveMode?live.game.getState():storyMode?Story.ruleAt(Math.max(-11,storyT)):game.getState();
    const items = [
      { id: 'ep01:prep', label: '开始准备 10s', type: 'button', disabled: !(s.phase === 'idle' || s.phase === 'prep') },
      { id: 'ep01:skip', label: '跳过准备 → 开钟', type: 'button', disabled: s.phase !== 'idle' },
      { id: 'ep01:pause', label: '暂停/继续主钟', type: 'button', disabled: !(s.phase === 'prep' || s.phase === 'gap' || s.phase === 'running') },
      { id: 'ep01:chip:1', label: '送第 1 枚芯片', type: 'button', active: !!s.chips[0], disabled: s.phase !== 'running' || s.chips[0] },
      { id: 'ep01:chip:2', label: '送第 2 枚芯片', type: 'button', active: !!s.chips[1], disabled: s.phase !== 'running' || s.chips[1] },
      { id: 'ep01:chip:3', label: '送第 3 枚芯片', type: 'button', active: !!s.chips[2], disabled: s.phase !== 'running' || s.chips[2] },
      { id: 'ep01:takeKey', label: '周之之取钥', type: 'button', active: s.keyTakenBy === 'zhou', disabled: s.phase !== 'running' || !s.keyReady || !!s.keyTakenBy },
      { id: 'ep01:insertKey', label: '林序插钥', type: 'button', active: s.keyInserted, disabled: s.phase !== 'running' || !s.keyTakenBy || s.keyInserted },
      { id: 'ep01:out:aye', label: '阿野越棕线（出局）', type: 'button', active: !!s.out.aye, disabled: s.phase !== 'running' || !!s.out.aye },
      { id: 'ep01:rescueDown:chen', label: '陈默按住救援杆', type: 'button', active: s.rescue.active && s.rescue.holder === 'chen', disabled: s.phase !== 'running' || s.outCount === 0 || s.out.chen },
      { id: 'ep01:rescueUp', label: '松手（进度归零）', type: 'button', disabled: !s.rescue.active },
      { id: 'ep01:demo', label: '抽象规则全部事件试排', type: 'button' }
    ];
    for (const [id, name] of PALM_ORDER) items.push({ id: 'ep01:palm:' + id, label: '掌印 ' + name, type: 'button', active: s.palms[id] != null, disabled: s.phase !== 'running' || !s.keyInserted || !!s.out[id] || s.palms[id] != null });
    return {
      cameras: CAMERAS.map(c => ({ id: c.id, label: c.label, group: c.group, active: c.id === activeCamId })),
      activeCamera: activeCamId,
      graphicsQuality:graphicsQuality.state(),
      groups: [graphicsQuality.group(),...(renderDiagnostic.enabled?[renderDiagnostic.group()]:[]),{id:'route',label:'真实住宅 · 步行漫游',items:[...window.EP01Walkthrough.buttons.map(([k,label])=>({id:'ep01:walk:'+k,label,type:'button',disabled:(k==='micro'&&liveMode&&!observerCatLiveOptIn)||(k!=='start'&&k!=='micro'&&!walkView.active)})),{type:'info',label:walkView.active?(liveMode&&walkView.mode==='micro'&&observerCatLiveOptIn?'实验动态3cm观察：近猫可能有延迟；只改变观察机位，主钟照常走':'点击画布，用 WASD／方向键走动，鼠标拖动看向；只改变观察机位，不写入判分；游戏进行时主钟照常走'):liveMode&&!observerCatLiveOptIn?'本局可人高探景；3cm移动探景待实机性能验证，暂停导演可用，主钟不受影响':'可从当前机位进入人高或3cm视高漫游；不穿越家具包络，3cm探景避开猫的实体皮肤'}]},{id:'route',label:'实体门扇查看（默认关闭）',items:[{id:'ep01:door:open',label:'实际开门核对',type:'button',disabled:liveMode||entryDoorView.state().open},{id:'ep01:door:close',label:'关闭实体门',type:'button',disabled:liveMode||!entryDoorView.state().open},{type:'info',label:'仅观察：真门扇与真实墙洞，不影响游戏状态；站在开合范围内会拒绝。'}]},{id:'route',label:'整屋统一审查（同一真实场景）',items:[{id:'ep01:review:whole',label:'房间总览',type:'button',active:activeReviewId==='whole'},...L.REVIEW_STATIONS.filter(r=>r.id!=='whole').map(r=>({id:'ep01:review:'+r.id,label:r.label,type:'button',active:activeReviewId===r.id})),{type:'info',label:liveMode?'仅换机位，不改变本局游戏状态':'审查机位进入对应导演时点，不作为自由玩法成功'}]},{id:'route',label:'实体游戏 · 三芯／书桌救援／终端（在制）',items:[{id:'ep01:live:startLocal',label:'沙发口试演（首芯未取得）',type:'button'},{id:'ep01:live:startFull',label:'从绿垫真实起跑',type:'button'},{id:'ep01:live:startDesk',label:'书桌避险仓独立试演（不赠芯）',type:'button'},...(window.EP01ThirdLive?[{id:'ep01:live:startThird',label:'杯影/猫爪独立试演（不赠芯）',type:'button'}]:[]),...(liveMode?[{id:'ep01:live:actor',label:'当前人物',type:'select',value:liveActor,options:Story.ids.map(id=>({value:id,label:Story.names[id]}))},{id:'ep01:live:focus',label:liveFocus?'退出人物跟随':'近身跟随当前人物',type:'button',active:liveFocus},{id:'ep01:live:paths',label:livePaths?'隐藏实际待走路线':'显示六人实际待走路线',type:'button',active:livePaths},{id:'ep01:live:receiver',label:'交接对象',type:'select',value:liveReceiver,options:Story.ids.map(id=>({value:id,label:Story.names[id]}))},...['sofa','reflector','green','chip','slot','desk','lever','safeToe','dangerToe','axle','deskTail','deskDrive','deskBuckle','secondChip','secondSlot','catSafe'].map((k,i)=>({id:'ep01:live:'+k,label:['走向沙发口','走向杯影','返回绿垫','走近芯片','第一槽边','走向书桌','走向救援杆','走到棕线安全侧','从安全点继续越线','走近运输轴','走近导带','走近轴端','走近带扣','走近第二芯','第二槽边','避开猫前爪'][i],type:'button'})),...liveActionRows().map(([k,label])=>({id:'ep01:live:'+k,label,type:'button'})),{type:'info',label:$('liveReadout').textContent},{id:'ep01:live:exit',label:'退出实体互动',type:'button'}]:[])]},{id:'route',label:'分场预演',items:[{id:'ep01:story:01',label:'01-01 地板冷开 · 未计时',type:'button',disabled:liveMode,active:storyMode&&coldOpen},...Story.beats.map(b=>({id:'ep01:story:'+b.id,label:'01-'+b.id+' '+b.label,type:'button',disabled:liveMode,active:storyMode&&!coldOpen&&Story.sample(storyT).beat.id===b.id})),{id:'ep01:story:whole',label:'从冷开连续预演住宅段（导演）',type:'button',disabled:liveMode,active:playWhole&&storyPlaying},{type:'info',label:'住宅预演已接入 01-01、01-04 至 01-19；跨场 01-02、01-03、01-20 与混合尾声 01-21 待衔接。此入口不代表完整实体游戏验收。'},{id:'ep01:story:speed',label:'导演预演速度',type:'select',disabled:liveMode,value:$('storySpeed').value,options:[{value:'1',label:'1× 实时'},{value:'4',label:'4×'},{value:'16',label:'16× 审查'},{value:'64',label:'64× 速览'}]},{id:'ep01:story:play',label:'播放/暂停',type:'button',disabled:liveMode,active:storyPlaying}]},{id:'route',label:'三趟空间勘景',items:['first','second','third','rescue'].map((k,i)=>({id:'ep01:route:'+k,label:['沙发底往返','书桌下往返','猫爪往返','救援安全侧'][i],type:'button',active:preview?.key===k}))},{ id: 'rule', label: '导演规则试排（与实体互动分开）', items:liveMode?[{type:'info',label:'请退出第一芯实体互动后使用导演试排；不能凭按钮归芯。'}]:items }],
      nativePanel: { available: false, open: false },
      readout: { canFreeWalk:true,freeWalking:walkView.active,walking:walkView.active,walkMode:walkView.active?walkView.mode:null,walkLocation:walkView.active?$('walkReadout').textContent:'',phase: s.phase, clock: (preview||storyMode&&coldOpen)?$('clock').textContent:s.clock, summary: liveMode?live.message:storyMode?$('storyReadout').textContent:preview?$('summary').textContent:game.getSummaryText(), running: liveMode?s.phase==='running':storyMode?storyPlaying:s.phase === 'running' }
    };
  }
  function invoke(id, value) {
    if(liveLossGuard())return false;
    if(typeof rendererRecovery!=='undefined'&&rendererRecovery?.blocking())return false;
    if (typeof id !== 'string' || !id.startsWith('ep01:')) return false;
    const cmd = id.slice(5);
    // Presentation-only actions must precede all route/story/live mutations.
    if(cmd==='quality')return setGraphicsQuality(value);
    if(cmd.startsWith('quality:'))return setGraphicsQuality(cmd.slice(8));
    if(cmd.startsWith('renderProbe:'))return renderDiagnostic.set(cmd.slice(12));
    if(cmd.startsWith('walk:'))return walkCommand(cmd.slice(5));
    if(cmd.startsWith('door:'))return doorCommand(cmd.slice(5));
    if(cmd.startsWith('review:'))return reviewStation(cmd.slice(7));
    if(cmd.startsWith('live:'))return liveCommand(cmd.slice(5),value);
    if(cmd.startsWith('story:')){if(liveMode)return false;const id=cmd.slice(6);if(walkView.active){walkView.stop();renderer.shadowMap.autoUpdate=true;renderer.shadowMap.needsUpdate=true;}if(id==='whole')return startWholePlayback();if(id==='speed'){if(liveMode||!['1','4','16','64'].includes(String(value)))return false;$('storySpeed').value=String(value);return true;}if(liveMode)leaveLive();if(id==='play'){$('storyPlay').click();return true;}if(id==='seek'){storyEnd=1800;seekStory(Number(value),false);return true;}return selectBeat(id);}
    if(liveMode)return false;
    if(cmd.startsWith('route:')){storyMode=false;storyPlaying=false;return previewRoute(cmd.slice(6));}
    if(typeof restoreOptIn!=='undefined'&&restoreOptIn)return false;
    storyMode=false;storyPlaying=false;
    clearScout();
    if (cmd === 'reset') { game.reset(); clockOn = false; }
    else if (cmd === 'prep') { if (game.phase === 'idle') { game.startPrep(); clockOn = true; } else if (game.phase === 'prep') clockOn = !clockOn; }
    else if (cmd === 'skip') { if (game.phase === 'idle') { game.startPrep(); game.tick(10); clockOn = true; } }
    else if (cmd === 'pause') { if (['prep', 'gap', 'running'].includes(game.phase)) clockOn = !clockOn; }
    else if (cmd.startsWith('chip:')) { const r = game.deliverChip(Number(cmd.slice(5)),['aye','cheng','ji'][Number(cmd.slice(5))-1]); if (!r.ok) return false; }
    else if (cmd === 'takeKey') { if (!game.takeKey('zhou').ok) return false; }
    else if (cmd === 'insertKey') { if(game.keyTakenBy==='zhou')game.transferKey('zhou','lin');if (!game.insertKey('lin').ok) return false; }
    else if (cmd.startsWith('palm:')) { if (!game.pressPalm(cmd.slice(5)).ok) return false; }
    else if (cmd.startsWith('out:')) { if (!game.crossLine(cmd.slice(4)).ok) return false; }
    else if (cmd.startsWith('rescueDown:')) { if (!game.pressRescue(cmd.slice(11)).ok) return false; }
    else if (cmd === 'rescueUp') { if (!game.releaseRescue().ok) return false; }
    else if (cmd === 'demo') { demoTrial(); }
    else return false;
    refreshUI();
    return true;
  }

  function captureFullQuality(){
    if(liveLossOptIn)throw Error('live loss candidate has no out-of-band capture');
    if((typeof rendererRecovery!=='undefined'&&rendererRecovery?.blocking()))throw Error('graphics context recovery is not an observed frame');
    const r=renderer.getPixelRatio(),full=graphicsQuality.captureRatio();
    try{
      if(r!==full)renderer.setPixelRatio(full);
      updateNativeContact();photo.draw();
      return renderer.domElement.toDataURL('image/png');
    }finally{
      if(r!==full){renderer.setPixelRatio(r);dirty=true;}
    }
  }
  await bootStage('controls','正在初始化机位与游戏控制…');
  if(!liveLossOptIn)window.EP01 = {
    interior,photo,firstGlass,ready: false, version: 'V6', scene: 'ep01',catPaperProof:()=>hooks.catRig?.paperPressProof?.(),catWalkProof:()=>hooks.catRig?.walkProof?.(),catGrade,
    game,
    getState: () => liveMode?live.game.getState():storyMode?Story.ruleAt(Math.max(-11,storyT)):game.getState(),
    firstLive:{start:startLive,invoke:liveCommand,state:liveState,sample:liveSample,step:dt=>liveMode?liveStep(dt):false,controller:live,final:finalLive},
    ...(qaRuleDraw?{ruleDemoDraw:drawObservedRuleFrame}:{}),
    ...(qaOrdinaryLOS?{ordinaryLosQA:{state:losQAState,inventory:losQAInventory,query:losQAQuery}}:{}),
    ...(qaKeyDraw?{keyTerminalDraw:drawObservedKeyFrame}:{}),
    ...(qaKeyDraw?{keyTerminalDrawReceipt:()=>qaKeyLastReceipt?JSON.parse(JSON.stringify(qaKeyLastReceipt)):null}:{}),
    ...(qaSnagDraw?{snagDiagnosticQA:{checkpoint:snagReviewCheckpoint,approach:snagReviewApproach,start:snagReviewStart,stepAndDraw:snagReviewStepAndDraw,draw:drawObservedSnagFrame,observedState:snagObservedState}}:{}),
    story: {seek:seekStory,select:selectBeat,sample:sampleStory,actors:stageView.actors,view:stageView,beats:Story.beats},
    walkView:{invoke:walkCommand,state:()=>walkView.state(),look:(yaw,pitch)=>walkView.look(yaw,pitch),step:(f,s,m)=>walkView.translate(f,s,m),canStand:p=>walkView.legal(p),actualOccupancy:()=>roomOccupancy.info(),catObserver:()=>observerCat?.info()??null,entryAllowed:p=>entrySurvey(p,walkView.radius)},
    entryDoor:{invoke:doorCommand,state:()=>entryDoorView.state()},
    auditSpace:()=>Space.audit(),reviewStations:L.REVIEW_STATIONS,reviewStation,
    previewRoute,
    getSummary: () => game.getSummaryText(),
    getStudioState: studioState,
    graphicsQuality:{set:setGraphicsQuality,state:()=>graphicsQuality.state()},
    ...(rendererWatch.enabled?{renderWatch:{state:renderDiagnostic.state,report:rendererWatch.report}}:{}),
    ...(renderTrace.enabled?{renderDiagnostic:{state:renderDiagnostic.state,report:renderTrace.report,request:()=>{renderTrace.request('requested');dirty=true;}}}:{}),
    selectStudioCamera,
    setCamera: id => { if(rendererRecovery?.blocking())return false; if (!CAMERAS.some(c => c.id === id)) return false; applyCameraPreset(id); return true; },
    invoke,
    capture: captureFullQuality,
    micro:{ao:microAO,look:()=>microLook,setLook:enabled=>{if(enabled){microLook=window.EP01MicroLook?.apply(T,stageView);}else{microLook?.rollback();microLook=null;}return !!microLook;},probe:(station,res)=>window.EP01MicroLook?.captureProbe(T,renderer,scene,world,stageView,station,res)},
    liveInputTrace:()=>liveInputTrace.map(x=>({...x,goal:x.goal?.slice()})),propConstruction,physicalOptics,nativeContact,catMaterial:catGrade,catMorph:hooks.catRig?.group?.userData.shortcoatMorph??null,lightingQuality:{grade:useAreaLighting?3:2,report:areaGrade},residentialDetails:detailGrade,doorEmblem,doorPull,concealedPivot,doorSeal,referenceFinish,referenceTextiles,referenceEnvelope,architectureLight,distantCity,rugArtwork,sofaCloth,...(doorWoodUV?{doorWoodUV}:{}),renderer, camera, scene, world, localSun, actorCamera:{active:()=>liveFocus,state:()=>actorCamera.last,paths:()=>livePaths}
  };
  else window.EP01 = {
    ready:false,version:'V6',scene:'ep01',invoke,getStudioState:studioState,
    getState:()=>liveLossGuard()?{phase:'interrupted',observationInterrupted:true,acceptedRule:liveLossReadout().acceptedRule}:liveMode?live.game.getState():storyMode?Story.ruleAt(Math.max(-11,storyT)):game.getState(),
    firstLive:{start:startLive,invoke:liveCommand,state:()=>liveLossGuard()?liveLossReadout():structuredClone(liveState())},
    liveLoss:{state:()=>liveLossGuard()?liveLossReadout():{phase:liveLossLatch?'armed':'idle',eligible:liveLossForceReady(),sourceDrawSerial:liveLossDrawSerial,actualLive:liveMode,preStartLost:liveLossPreStartLost}},
    // No raw controller, Game, scene, renderer, stage/view, manual step,
    // photo, geometry tools, arbitrary capture or physical mutation exposed.
    ...(liveLossForceOptIn?{liveLossForce:liveLossForce,liveLossForceRestore:liveLossForceRestore}:{}),
    selectStudioCamera,setCamera:id=>!liveLossGuard()&&CAMERAS.some(c=>c.id===id)?(applyCameraPreset(id),true):false,
    graphicsQuality:{set:setGraphicsQuality,state:()=>graphicsQuality.state()},
    walkView:{invoke:walkCommand,state:()=>liveLossGuard()?{active:false,interrupted:true}:walkView.state()},
    getSummary:()=>liveLossGuard()?'实体图形观察永久中断':liveMode?live.message:game.getSummaryText()
  };
  if(liveLossOptIn)mountLiveLoss();
  window.__OWCapture = { kind: 'ep01', ready:()=>!liveLossOptIn&&!!window.EP01?.ready, capture: captureFullQuality };

  /* ---------- 启动 ---------- */
  buildCams(); buildActions(); initGraphicsQuality(); resize(); refreshUI(); initStory(); initLive();
  if(renderTrace.enabled)window.EP01RenderDiagnostic.mount({document,controls:renderDiagnostic,trace:renderTrace,requestDraw:()=>{renderTrace.request('requested');dirty=true;}});
  if(rendererWatch.enabled)window.EP01RenderWatch.mount({document,watch:rendererWatch,controls:renderDiagnostic,requestDraw:()=>{dirty=true;}});
  const requested=finishQuery.get('shot');
  if(requested)reviewStation(requested);
  if((requested||innerWidth<1060) && window.self===window.top)document.body.classList.add('collapsed');
  document.querySelectorAll('[data-take]').forEach(b=>b.addEventListener('click',()=>reviewStation(b.dataset.take)));
  $('collapse').addEventListener('click', () => document.body.classList.toggle('collapsed'));
  window.EP01Boot = { ready: true, at: performance.now(), firstFrameRendered:false, firstRenderedAt:null, firstRenderMs:null, firstDrawFailed:false, firstDrawFailure:null };
  if(restoreOptIn){
    rendererRecovery=window.EP01ContextRecovery.create({T,renderer,scene,lightEnv,initialTarget:originalEnvironmentTarget,photo,cat:hooks.catRig?.group,
      ltcInit:(...args)=>window.EP01RectAreaLTC?.init(...args),
      eligible:()=>!window.EP01Boot.firstFrameRendered?'first actual draw not complete':liveMode||clockOn||['prep','gap','running'].includes(game.phase)?'active game/master clock is outside recovery scope':nativeContact?'optional native-contact GPU target is outside recovery scope':null,
      interrupt:()=>{storyPlaying=false;$('storyPlay').textContent='▶ 播放场次';if(walkView?.active){walkView.stop();refreshWalk();}lastNow=performance.now();},
      status:(state,reason)=>{
        const cover=$('loading'),text=$('loadText');if(!cover||!text)return;
        if(state==='redrawn'){cover.style.display='none';return;}
        cover.style.display='grid';cover.dataset.bootStage='context-restore-'+state;
        text.textContent=state==='failed'?'图形观察已中断，未自动重试。'+(reason||''):'真实图形上下文正在恢复；已暂停当前观察，画面尚未确认。';
      }
    });
    originalEnvironmentTarget=null;
    window.EP01.contextRecovery={report:rendererRecovery.report};
    if(forceRestoreTest&&window.EP01ContextForceTest.selected(location.search)){
      window.EP01ContextForceTest.mount({document,renderer,recovery:rendererRecovery,
        eligible:()=>!window.EP01Boot.firstFrameRendered||dirty?'请先等待当前真实静止画面完成':document.hidden?'需保持页面可见':liveMode||storyPlaying||clockOn||preview||walkView?.active||['prep','gap','running'].includes(game.phase)||nativeContact?'仅支持静止住宅观察；游戏、活动路线、原生接触实验均不适用':renderDiagnostic.state().mode!=='baseline'?'先使用原始照明模式':null,
        visible:()=>!document.hidden,
        snapshot:()=>{const q=stageView.last();return {storyMode,storyT,storyPlaying,clockOn,liveMode,coldOpen,activeCamId,game:game.getState(),director:{t:q?.t??null,players:Object.fromEntries(Object.entries(q?.players||{}).map(([id,p])=>[id,{p:p.p?.slice(),kind:p.kind,target:p.target?.slice()??null}])),props:q?.props??null,cat:q?.cat??null},camera:{position:camera.position.toArray(),quaternion:camera.quaternion.toArray(),target:target.toArray(),fov:camera.fov,near:camera.near,far:camera.far}};}
      });
    } 

  }

  if(qaManual&&finishQuery.get("stills")==="1"){
    // Explicit manual stills mode does not request animation frames.
    window.EP01.ready=true;
    if($('loading'))$('loading').style.display='none';
  }else{
    await bootStage('first-draw','正在准备首个真实三维画面…');
    requestAnimationFrame(frame);
  }
})();
