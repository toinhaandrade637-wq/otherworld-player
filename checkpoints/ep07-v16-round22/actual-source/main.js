(async function(){'use strict';
const appStart=performance.now(),T=THREE,$=id=>document.getElementById(id),V=(x,y,z)=>new T.Vector3(x,y,z), names=['高脚木屋渔村','五栋白屋','晒网场长栈桥','巨轮齿轮机械港','双楼梯红牌石壁港','吊斗轨道高架港'],roles=[['陈默','阿野'],['周之之','程希'],['阿野','周之之'],['林序','陈默'],['程希','纪衡'],['纪衡','林序']],hints=['首轮不投；回泊看船底支架、干板、松铆钉与连续轨道。','正文：缺角玻璃和证词左右；图册另为潮湿扶手路线。','鱼冰、水痕、铜网结与实心圆的连续物证；正文本与图册桥位独立。','缺齿轮和拨舌真正换轨；首轮错误锁定90秒，回泊重新观察。','红牌背灰、反射挡片、红漆实际接触扶手；绝非凭颜色辨人。','L形装卸港、吊斗和潮旗；固定机位同时观察旗边和最后一梁。'];
const view=$('view'),scene=new T.Scene();
const bootStatus=window.EP07BootStatus={phase:'renderer',started:appStart,marks:{},error:null,device:'unknown',firstPresented:false,viewportRevision:0,resizePending:false};
function markBoot(name){bootStatus.marks[name]=performance.now()-appStart;}
let renderer;try{renderer=new T.WebGLRenderer({antialias:true,alpha:false,powerPreference:'high-performance'});const gl=renderer.getContext(),ext=gl.getExtension('WEBGL_debug_renderer_info'),name=ext?String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)||''):'';bootStatus.device=/SwiftShader|llvmpipe|softpipe|software rasterizer/i.test(name)?'software-confirmed':ext?'nonsoftware-reported':'unreported';markBoot('rendererCreated');}
catch(e){bootStatus.phase='error';bootStatus.error='设备未能建立 WebGL 图形环境。请检查浏览器硬件加速，或使用支持 WebGL 的浏览器。';$('loading').textContent=bootStatus.error;throw e;}
let viewportRevision=0,resizeRedrawPending=false,initialFrameWaiting=false;
function bootFrameWait(gl,initial=true){
 if(!gl.fenceSync||!gl.clientWaitSync){gl.finish();return Promise.resolve();}
 const f=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0);if(!f)return Promise.reject(Error('无法建立实际首帧 GPU 完成标记'));gl.flush();
 return new Promise((resolve,reject)=>{const started=performance.now();function poll(){if(gl.isContextLost()){gl.deleteSync(f);reject(Error('WebGL 上下文已丢失'));return;}let st=gl.clientWaitSync(f,0,0);if(st===gl.WAIT_FAILED){gl.deleteSync(f);reject(Error('GPU 首帧执行失败'));return;}if(st===gl.ALREADY_SIGNALED||st===gl.CONDITION_SATISFIED){gl.deleteSync(f);resolve();return;}if(performance.now()-started>120000){gl.deleteSync(f);reject(Error('GPU 首帧执行超过120秒，未报告已就绪'));return;}if(initial&&performance.now()-started>20000)bootStatus.phase='gpu-wait';setTimeout(poll,16);}poll()});
}
async function presentInitialFrame(){
 initialFrameWaiting=true;
 try{for(;;){let revision=viewportRevision;bootStatus.phase='rendering';const gl=renderer.getContext();if(gl.isContextLost())throw Error('WebGL 上下文已丢失');
 const t=performance.now();renderer.render(scene,cam);bootStatus.marks.firstRenderCPU=performance.now()-t;
 const stats={draws:renderer.info.render.calls,triangles:renderer.info.render.triangles,width:gl.drawingBufferWidth,height:gl.drawingBufferHeight};if(!stats.draws||!stats.triangles||stats.width<2||stats.height<2)throw Error('当前视口尚无有效三维首帧');bootStatus.frame=stats;await bootFrameWait(gl);await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));if(revision!==viewportRevision)continue;
 bootStatus.firstPresented=true;bootStatus.phase='interactive';bootStatus.viewportRevision=revision;bootStatus.presentedViewportRevision=revision;bootStatus.resizeFrame={revision,width:stats.width,height:stats.height};markBoot('firstPresented');break;}}
 catch(e){bootStatus.phase='error';bootStatus.error=e.message;$('loading').textContent='三维首帧未能显示：'+e.message;throw e;}
 finally{initialFrameWaiting=false;}
}
let photoFrameWaiting=false;
function markPhotoFrame(){const e=window.ep07;if(!e||e.photoState!=='prepared'||photoFrameWaiting)return;photoFrameWaiting=true;const revision=viewportRevision;bootFrameWait(renderer.getContext(),false).then(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))).then(()=>{if(e.photoState==='prepared'&&revision===viewportRevision){e.photoState='complete';markBoot('photoPresented');}else lastInput=performance.now()}).catch(err=>{e.photoState='fallback';e.photoResult={...e.photoResult,frameError:err.message};markBoot('photoFallback')}).finally(()=>{photoFrameWaiting=false});}
// A resized drawing buffer is not a presented frame until its actual GPU
// work completes and the browser has had two rendering opportunities.
// One in-flight fence owns its revision; newer sizes coalesce and retry.
let resizePresentFlight=null,resizeFailedRevision=-1;
function resizeGLCheck(gl){if(gl.isContextLost())throw Error('WebGL 上下文已丢失');const err=gl.getError();if(err!==gl.NO_ERROR)throw Error('WebGL resize render error: 0x'+err.toString(16));}
function resizePresentationFrames(){return new Promise((resolve,reject)=>{let a=0,b=0;const timeout=setTimeout(()=>{cancelAnimationFrame(a);cancelAnimationFrame(b);reject(Error('Resize compositor 未在120秒内完成呈现机会'));},120000);a=requestAnimationFrame(()=>{b=requestAnimationFrame(()=>{clearTimeout(timeout);resolve();});});});}
function resizeFailure(revision,err){if(revision!==viewportRevision)return;resizeFailedRevision=revision;bootStatus.resizeError=err.message;bootStatus.resizePending=true;}
function markResizeFrame(){
 if(!bootStatus.resizePending||resizePresentFlight||resizeFailedRevision===viewportRevision||initialFrameWaiting)return;
 const gl=renderer.getContext(),revision=viewportRevision,width=gl.drawingBufferWidth,height=gl.drawingBufferHeight;
 const flight={revision,width,height};resizePresentFlight=flight;
 (async()=>{try{
  resizeGLCheck(gl);if(width<2||height<2||!renderer.info.render.calls||!renderer.info.render.triangles)throw Error('Resize 缓冲区无有效三维帧');
  await bootFrameWait(gl,false);if(revision!==viewportRevision)return;resizeGLCheck(gl);
  await resizePresentationFrames();if(revision!==viewportRevision||width!==gl.drawingBufferWidth||height!==gl.drawingBufferHeight)return;resizeGLCheck(gl);
  bootStatus.resizePending=false;bootStatus.presentedViewportRevision=revision;bootStatus.resizeFrame={revision,width,height};delete bootStatus.resizeError;markBoot('lastResizeRendered');markBoot('lastResizePresented');
 }catch(e){resizeFailure(revision,e);}finally{
  if(resizePresentFlight===flight)resizePresentFlight=null;
  if(bootStatus.resizePending&&revision!==viewportRevision&&window.ep07?.pauseRender)redrawAfterResize();
 }})();
}
function redrawAfterResize(){
 if(resizeRedrawPending||resizePresentFlight||resizeFailedRevision===viewportRevision||!bootStatus.resizePending)return;
 resizeRedrawPending=true;requestAnimationFrame(()=>{resizeRedrawPending=false;if(!window.ep07?.ready||initialFrameWaiting||!bootStatus.resizePending||resizePresentFlight||resizeFailedRevision===viewportRevision)return;
  const gl=renderer.getContext();try{resizeGLCheck(gl);renderer.render(scene,cam);markResizeFrame();markPhotoFrame();}catch(e){resizeFailure(viewportRevision,e);}
 });
}
renderer.setClearColor(0x78919b);renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.00;renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=true;view.prepend(renderer.domElement);scene.fog=new T.FogExp2(0x9baaad,.00143);const cam=new T.PerspectiveCamera(52,1,.08,2600);let adaptiveScale=1,mode='upper', camKey='dock',selected=1,target=V(0,0,0),quality='auto',lastInput=performance.now(),drag=null,playing=false,automatic=true,routeOn=false,peopleOn=true,dive=null,viewFree=false;let mats=createMats(),helpers=sceneHelpers,ctx={THREE:T,renderer,scene,mats,helpers};
const hemi=new T.HemisphereLight(0xd8e1e2,0x77746a,.48);scene.add(hemi);const hemiB=new T.HemisphereLight(0xcdd8d8,0x686b63,.14);hemiB.position.set(0,-1,0);scene.add(hemiB);const sun=new T.DirectionalLight(0xfff4df,2.05);sun.position.set(90,170,-50);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-45,right:45,top:45,bottom:-45,near:2,far:350});sun.shadow.normalBias=.035;scene.add(sun,sun.target);const underside=new T.DirectionalLight(0xd3e0e5,1.35);underside.position.set(-20,-160,100);scene.add(underside);
const cloudMat=new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:{},vertexShader:'varying vec3 v; void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:`varying vec3 v; float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}float fb(vec2 p){float a=.5,t=0.;for(int i=0;i<5;i++){t+=a*n(p);p=p*2.08+3.17;a*=.52;}return t;}void main(){vec3 d=normalize(v);float yy=abs(d.y);vec2 p=d.xz/(.2+yy)*3.;float c=fb(p);vec3 hi=mix(vec3(.075,.13,.16),vec3(.45,.55,.59),smoothstep(.28,.72,c));vec3 lo=vec3(.31,.40,.44);vec3 rgb=mix(lo,hi,pow(yy,.48));gl_FragColor=vec4(rgb,1.); #include <tonemapping_fragment> #include <colorspace_fragment>}`.replaceAll(' #include','\n#include')});const sky=new T.Mesh(new T.SphereGeometry(1800,48,24),cloudMat);scene.add(sky);ctx.sky=sky;
// Procedural overcast lighting probe for painted steel, glass and worn metal.
const envCanvas=document.createElement('canvas');envCanvas.width=256;envCanvas.height=128;let ex=envCanvas.getContext('2d'),grad=ex.createLinearGradient(0,0,0,128);grad.addColorStop(0,'#a3b6c2');grad.addColorStop(.42,'#c9d2d3');grad.addColorStop(.50,'#9caeb0');grad.addColorStop(.58,'#5a7579');grad.addColorStop(1,'#8ea9b3');ex.fillStyle=grad;ex.fillRect(0,0,256,128);for(let i=0;i<40;i++){ex.fillStyle='rgba(235,240,238,.09)';ex.beginPath();ex.ellipse((i*73)%256,(i*29)%60,15+(i%6)*3,4+(i%5),0,0,Math.PI*2);ex.fill()}let envTex=new T.CanvasTexture(envCanvas);envTex.colorSpace=T.SRGBColorSpace;envTex.mapping=T.EquirectangularReflectionMapping;try{let pm=new T.PMREMGenerator(renderer);scene.environment=pm.fromEquirectangular(envTex).texture;pm.dispose()}catch(e){console.warn('IBL fallback',e.message)}
// Distant three-part coast; separate positive/negative gravity geometry.
const backdrop=window.buildEP07OuterCoast(T);scene.add(backdrop);
const upperGroup=new T.Group(),lowerGroup=new T.Group(),worksGroup=new T.Group();scene.add(upperGroup,lowerGroup,worksGroup);Object.assign(ctx,{upperGroup,lowerGroup,worksGroup});
const R=410,st=[];for(let i=0;i<6;i++){let a=Math.PI/2-i*Math.PI/3,px=Math.cos(a)*R,pz=Math.sin(a)*R,yaw=Math.atan2(Math.cos(a),Math.sin(a)),up=new T.Group(),dn=new T.Group(),mg=new T.Group();for(let g of [up,dn,mg]){g.position.set(px,0,pz);g.rotation.y=yaw}upperGroup.add(up);lowerGroup.add(dn);worksGroup.add(mg);st.push({id:i+1,a,yaw,up,dn,mg,loaded:false})}
// Keep geometry and physical nav identity resident. Serialize photograph
// application and catch faces created while the asynchronous boot pass awaits
// decoded textures; never dispose shared island cache or active anchors.
const photoFaceQueue=new Set();let photoDrainBusy=false;
function enqueuePhotoFace(g){photoFaceQueue.add(g);if(window.ep07?.photoReady)drainPhotoFaces();}
async function drainPhotoFaces(){if(photoDrainBusy||!window.ep07?.photoReady)return;photoDrainBusy=true;try{while(photoFaceQueue.size){const g=photoFaceQueue.values().next().value;photoFaceQueue.delete(g);if(!g.parent)continue;try{await window.EP07PhotoRock?.apply(g);await window.EP07PhotoPlanks?.apply(g,{THREE:T});lastInput=performance.now();}catch(e){console.warn("EP07 per-face photograph fallback",e.message);}}}finally{photoDrainBusy=false;}}
let overviewToken=0;
function invalidateOverview(){overviewToken++;}
async function gradualOverview(){if(sessionKind==='formal'){toast('正式试炼不开放全环勘景。');return false;}playing=false;if(mode!=='upper')changeMode('upper');const token=++overviewToken;try{for(let i=1;i<=6;i++){if(token!==overviewToken)return false;if(st[i-1].loaded)continue;toast('正在准备总览实体场景 '+i+'/6');await new Promise(resolve=>requestAnimationFrame(()=>setTimeout(resolve,0)));if(token!==overviewToken)return false;loadStation(i);}if(token!==overviewToken)return false;setCamera('overview',true);refresh();return true;}catch(e){toast('总览加载未完成：'+e.message);return false;}}
function freezeShadows(g){g.traverse(o=>{if(o.isMesh&&!o.material?.transparent){o.castShadow=true;o.receiveShadow=true}})}
function makeFace(parent,id,face){let obj=buildIsland(ctx,id,face),g=obj.group||obj; if(face==='A')g.position.y+=1.25;else{g.rotation.z+=Math.PI;g.position.y-=2.45}parent.add(g);window.applyMaterialPass?.(g);enqueuePhotoFace(g);freezeShadows(g);return obj}
function mergeStaticDirect(group){if(!group)return;let buckets=new Map();for(let o of group.children.slice()){if(!o.isMesh||o.isInstancedMesh||o.material?.transparent||o.name||!o.visible||Array.isArray(o.material)||!o.geometry.attributes.position||!o.geometry.attributes.normal)continue;let k=o.material.uuid,a=buckets.get(k)||[];a.push(o);buckets.set(k,a)}for(let bucket of buckets.values()){if(bucket.length<3)continue;let verts=[],norm=[],uv=[],inds=[],off=0;for(let o of bucket){o.updateMatrix();let g=o.geometry,pa=g.attributes.position,na=g.attributes.normal,ua=g.attributes.uv,m=o.matrix,nm=new T.Matrix3().getNormalMatrix(m);for(let j=0;j<pa.count;j++){let v=V(pa.getX(j),pa.getY(j),pa.getZ(j)).applyMatrix4(m),n=V(na.getX(j),na.getY(j),na.getZ(j)).applyMatrix3(nm).normalize();verts.push(v.x,v.y,v.z);norm.push(n.x,n.y,n.z);uv.push(ua?ua.getX(j):0,ua?ua.getY(j):0)}if(g.index)for(let i=0;i<g.index.count;i++)inds.push(g.index.getX(i)+off);else for(let i=0;i<pa.count;i++)inds.push(i+off);off+=pa.count;group.remove(o)}let ge=new T.BufferGeometry();ge.setAttribute('position',new T.Float32BufferAttribute(verts,3));ge.setAttribute('normal',new T.Float32BufferAttribute(norm,3));ge.setAttribute('uv',new T.Float32BufferAttribute(uv,2));ge.setIndex(inds);ge.computeBoundingSphere();let mm=new T.Mesh(ge,bucket[0].material);mm.castShadow=mm.receiveShadow=true;group.add(mm)}}
function batchRecursive(g){g.children.slice().forEach(o=>{if(o.isGroup)batchRecursive(o)});mergeStaticDirect(g)}
const inspectionCarrier=window.EP07InspectionCarrier?.create(T);let inspectionPlayback=null,inspectionDirector=null,paperDirector=null,paperFollow=false,paperShot='',paperCameraInternal=false,stage2Preview=false,stage2Face='A',stage2Follow=false,stage2Shot='mirror',stage2CameraInternal=false;
function loadStation(id){let s=st[id-1];if(s.loaded)return; s.A=makeFace(s.up,id,'A');s.B=makeFace(s.dn,id,'B');s.m=buildMechanisms(ctx,id);if(id===5||id===6)inspectionCarrier?.register(id,s.m);if(id===6&&s.m.paperReturn){const c=s.m.paperReturn.mountControl(ship,[-.915,2.28,6.52],null,.147);if(c)c.root.visible=false;}s.mooring=window.EP07Mooring?.build(T,shipObj,s.mg,id,R);let spine=new T.Group();spine.name='双重力共用岸台承重';for(let x of [-1.15,1.15])for(let z of [20.8,22.4])helpers.box(spine,.22,3.7,.24,x,-.60,z,mats.iron);for(let z of [20.8,22.4]){helpers.bar(spine,[-1.15,-2.20,z],[1.15,1.02,z],.065,mats.steel);helpers.bar(spine,[1.15,-2.20,z],[-1.15,1.02,z],.065,mats.steel)}s.mg.add(spine);for(let lane of [s.m.upper,s.m.lower]){mergeStaticDirect(lane?.bank);for(let p of lane?.pieces||[])mergeStaticDirect(p)}s.mg.add(s.m.group||s.m);window.applyMaterialPass?.(s.mg);s.passengerLocalBatch=window.EP07ExactLocalBatch?.passenger(T,s.m);let guides=new T.Group();guides.name='双方独立动线';for(let [y,sg] of [[1.25,1],[-2.45,-1]]){let pts=[V(0,y+sg*.09,23.8),V(0,y+sg*.09,20),V(0,y+sg*.09,7)];guides.add(new T.Line(new T.BufferGeometry().setFromPoints(pts),new T.LineBasicMaterial({color:0xe0c78e})));let senderpts=[V(-16.2,y+sg*.08,0),V(0,y+sg*.08,0),V(0,y+sg*.08,5.9)];guides.add(new T.Line(new T.BufferGeometry().setFromPoints(senderpts),new T.LineBasicMaterial({color:0x91cfbe})));}guides.visible=false;s.mg.add(guides);s.guides=guides;freezeShadows(s.mg);if(id===4&&window.installEP07MechanismStatic)s.farMechanism=installEP07MechanismStatic(T,s.m);s.loaded=true;return s}
markBoot('shipBuildStart');const shipObj=buildShip(ctx);markBoot('shipBuildDone');window.EP07Stage2Inscription?.attachShip(T,shipObj.group||shipObj);const keyHost=shipObj.group||shipObj;if(!keyHost.getObjectByName('ship.upper.aft_key_station')){let k=new T.Group();k.name='ship.upper.aft_key_station';k.position.set(-11.05,1.25,2.23);keyHost.add(k)}const heroObj=upgradeShipProps(ctx,shipObj);for(let name of ['hero.storage_cabinet','ship.cabinet_bird']){let o=heroObj?.group?.getObjectByName(name);if(o)o.position.x-=.5}heroObj?.fitDeckSupports?.();const ship=shipObj.group||shipObj;scene.add(ship);window.applyMaterialPass?.(ship);freezeShadows(ship);const hullFrame=ship.getObjectByName("ship.v6.physical_hull_center")||ship,shipOffset=shipObj.anchors.physicalCenterLocal?.[2]||0,shipLength=shipObj.anchors.shipLength,shipBeam=shipObj.anchors.shipBeam;
const tableKeys=[];ship.traverse(o=>{if(/^ship\.key_[1-6]$/.test(o.name))tableKeys.push(o)});const keyHomes=new Map(tableKeys.map(k=>[k,{parent:k.parent,position:k.position.clone(),quaternion:k.quaternion.clone(),scale:k.scale.clone()}]));let directorHeldK4=null,directorK2=null;
function restoreDirectorK2(){if(!directorK2)return;const {key,children}=directorK2,h=keyHomes.get(key);for(const [o,v] of children)o.visible=v;h.parent.add(key);key.position.copy(h.position);key.quaternion.copy(h.quaternion);key.scale.copy(h.scale);key.visible=false;directorK2=null;}
function stage2K2AtActualSlot(s,actor,pose){
 // Never display a duplicate transit key; only pre-submit native K2, never
 // in formal mode, recipient side, or after the 194s capture event.
 const k=s.keys?.find(k=>k.id==='K2');if(!(stage2Allowed()&&stage2Preview&&actor.name==='orig:zhou'&&pose.phase==='hold-private-desk'&&s.elapsed<194&&k?.holder==='zhou'&&k.status==='held'))return false;
 const key=tableKeys.find(k=>k.userData.keyIndex===2),ring=key?.getObjectByName('key.grip'),p=pose.handTargets?.L;if(!key||!ring||!p)return false;
 const w=ship.localToWorld(V(...p)),err=castFactory.contactError(actor,w,'L');if(err>.035)return false;
 if(!directorK2){let children=new Map();key.traverse(o=>{if(o.isMesh&&!o.name.startsWith('Key.')){children.set(o,o.visible);o.visible=false;}});directorK2={key,children};ship.add(key);}
 key.quaternion.setFromAxisAngle(V(0,0,1),Math.PI);key.position.copy(V(...p)).sub(ring.position.clone().applyQuaternion(key.quaternion));key.visible=true;return true;
}
function restoreDirectorK4(){if(!directorHeldK4)return;const k=directorHeldK4,h=keyHomes.get(k);h.parent.add(k);k.position.copy(h.position);k.quaternion.copy(h.quaternion);k.scale.copy(h.scale);directorHeldK4=null;}
function directorHoldK4(k,rig){const grip=k.getObjectByName('key.grip');if(!grip)return false;const palm=rig.handR,palmGroup=palm.parent;if(k.parent!==palmGroup)palmGroup.attach(k);k.quaternion.identity();
 // Keep original physical key scale in the actor's uniformly scaled rig.
 const physicalScale=keyHomes.get(k).scale,palmWorld=palmGroup.getWorldScale(V(1,1,1));k.scale.copy(physicalScale).divide(palmWorld);
 k.position.copy(palm.position).sub(grip.position.clone().multiply(k.scale));k.visible=true;directorHeldK4=k;return true;
}
const cabinLights=[];for(let sign of [1,-1])for(let [x,z,power] of [[-10.95,-.28,7.6],[-7.85,.28,6.5],[-4.75,-.28,7.4],[-1.65,.28,6.7],[1.05,-.28,7.3],[4.55,.28,6.8]]){let l=new T.PointLight(0xeee7d8,power,4.0,2);l.position.set(x,(sign===1?1.25:-2.45)+sign*2.13,shipOffset+z);l.visible=false;ship.add(l);cabinLights.push({light:l,sign})}
for(let sign of [1,-1])for(let [x,z,power] of [[-10.75,1.85,8],[-8.10,1.85,8],[-5.45,1.85,8],[-10.75,-1.85,8],[-8.10,-1.85,8],[-5.45,-1.85,8],[-1.35,2.35,12],[1.50,2.35,12],[-2.4,3.55,12]]){let l=new T.PointLight(0xece9d9,power*.86,3.8,2);l.position.set(x,(sign===1?1.25:-2.45)+sign*2.15,z+shipOffset);l.visible=false;ship.add(l);cabinLights.push({light:l,sign})}
const darkboxes=[];for(let sign of [1,-1]){let o=buildDarkBox({...ctx,darkboxBackWall:true});let g=o.group;g.position.set(-2.4,sign===1?1.25:-2.45,5.9);g.rotation.y=Math.PI;if(sign===-1)g.scale.y=-1;ship.add(g);window.applyMaterialPass?.(g);for(let child of g.children){if(child.isGroup&&child.name!=='continuous_steel_counter')batchRecursive(child)}freezeShadows(g);darkboxes.push(o)};const centralTransfer=window.EP07CentralTransfer?.build(ctx,shipObj,darkboxes);let phoneBatches=null,farStatic=null,fixedLocalBatch=null,lastLocalBatchCheck=0;const grounding=window.applyContacts?.(shipObj,{extraGroups:[...darkboxes.map((d,i)=>({group:d.group,face:i===0?'A':'B'})),{group:heroObj.group,face:'A'}],strength:.95});const shipFrame=new T.Group();scene.add(shipFrame);
ctx.waterOptions={maxReflection:960,reflectionScale:.65};const water=buildWater(ctx);water.sea?.material?.uniforms?.uHorizon?.value?.setRGB(.31,.40,.44);if(water.group)scene.add(water.group);
const whiteObj=buildReturnShip(ctx),whiteBoat=whiteObj.group||whiteObj;scene.add(whiteBoat);freezeShadows(whiteBoat);whiteBoat.visible=false;
const routeLayer=new T.Group();scene.add(routeLayer);const whiteDockZ=shipObj.anchors.returnGate[2]-(whiteObj.anchors.gangwayBase[2]+2.25);whiteObj.animation?.setGangwayLength?.(2.20);const boardRoute=new T.Line(new T.BufferGeometry().setFromPoints([V(0,1.37,shipOffset),V(0,1.37,shipObj.anchors.returnGateCabin[2]),V(0,1.37,shipObj.anchors.returnGate[2]),V(0,1.37,whiteDockZ)]),new T.LineBasicMaterial({color:0xe8b66b}));boardRoute.visible=false;ship.add(boardRoute);for(let i=0;i<6;i++){let pts=[];for(let j=0;j<=30;j++){let a=st[i].a-j*Math.PI/90;pts.push(V(R*Math.cos(a),.35,R*Math.sin(a)))}let line=new T.Line(new T.BufferGeometry().setFromPoints(pts),new T.LineBasicMaterial({color:0x9ed6cb}));routeLayer.add(line)}routeLayer.visible=false;
// Reuse the exact EP02 V18 character rig and costumes. One factory caches
// geometry; each original and mirror has independent physical transform/pose.
const castFactory=window.EP07Characters?.create(T);
if(!castFactory)throw new Error('未加载EP02原人物资产 characters.js');
const figureGroup=new T.Group();scene.add(figureGroup);
function person(k=0,identity=null){const who=identity||EP07Game.PLAYERS[k]?.id;if(!who)throw Error('未知角色');return castFactory.make(who);}
let ppl=[];for(let i=0;i<12;i++){let id=EP07Game.PLAYERS[i%6].id,p=person(i%6,(i<6?'orig:':'mirror:')+id);figureGroup.add(p);ppl.push(p)};figureGroup.visible=peopleOn;const inspectionLin=window.EP07InspectionLin?.create({THREE:T,carrier:inspectionCarrier,cast:castFactory,actor:ppl.find(g=>g.name==='orig:lin')});let lastLinFrame=0,inspectionLinState=null;const waistClips=ppl.filter(p=>p.userData?.characterId==='zhou').map(p=>window.EP07Stage2WaistClip?.attach(T,p)).filter(q=>q?.ok);for(const q of waistClips)q.group.visible=false;
const preflight=window.EP07PreflightStory?.install({THREE:T,shipObj,heroObj,castFactory,actors:ppl});let scanIndex=null,predictionPreview=false;
let held=false,game=new EP07Game({auto:true,variant:'text'});game.seek(8,{replay:true});let state=game.currentState(),lastTick=performance.now(),version='text';window.ep07={scene,renderer,cam,st,game,water,ship,whiteBoat,getState:()=>sessionKind==="director"?game.directorState():game.publicState(),loadStation,setCamera,refresh,shipObj,whiteObj,grounding,tests:()=>typeof EP07Game.tests==='function'?EP07Game.tests():null};
// Three independent local sessions; same engine instance preserves mounted nav
// references, but histories are deep-cloned and never merged across scopes.
let sessionKind='director';const sessionStore=new Map();
const sessionKey=(kind= sessionKind)=>version+'|'+kind;
let activePrivateReplay=null;function stopPrivateReplay(){const q=activePrivateReplay;activePrivateReplay=null;if(!q)return;try{q.src.onended=null;q.src.stop()}catch(_){}try{q.ac.close()}catch(_){}}
function formalSenderSeat(kind=sessionKind,walk=window.ep07?.walk){return kind!=='formal'||(walk?.active===true&&walk.playerSeat?.()==='sender');}
function enterScope(kind,opts={}){
 stopPrivateReplay();$('toast').classList.add('hide');
 if(walker?.active)walker.exit();if(window.ep07?.islandWalk?.active)window.ep07.islandWalk.exit();
 stopEquipment(true);stopCabinPhonePreview();stopStage3Preview();stopStage5Preview();inspectionPlayback=null;inspectionDirector?.reset();inspectionCarrier?.reset();paperDirector?.stop();stopStage2Preview();cancelMirrorTour();playing=false;
 sessionStore.set(sessionKey(),game.checkpoint());sessionKind=kind;automatic=kind==='director';
 const saved=!opts.fresh&&sessionStore.get(sessionKey());
 if(saved)game.restoreCheckpoint(saved);else{game.reset({auto:automatic,variant:version});if(opts.at!=null)game.seek(opts.at,{replay:opts.replay===true});}
 game.setAuto(automatic);state=readState();selected=getStation(state);
 if(kind==='formal'){walker?.resetSeatSide?.('original');$('actorSide').value='original';routeOn=false;routeLayer.visible=false;$('route').classList.remove('active');peopleOn=true;figureGroup.visible=true;$('figures').classList.add('active');drag=null;if(mode!=='upper')changeMode('upper',true);setCamera('dock',true);}
 $('manual').textContent=kind==='director'?'进入正式试炼':'返回导演勘景';
 $('play').textContent=automatic?'▶ 剧情演示':'▶ 推进时间';
 return state;
}
window.ep07.sessionKind=()=>sessionKind;
window.ep07.inspectionLinState=()=>sessionKind==='director'?inspectionLinState:null;
window.ep07.getPublicState=()=>game.publicState();
window.ep07.getActorState=()=>formalSenderSeat()?game.actorState(sessionKind==='formal'?'original':$('actorSide').value):null;
window.ep07.getDirectorState=()=>sessionKind==='director'?game.directorState():null;
// Internal QA/debug only; never used by recipient-facing HUD.
window.ep07.getFormalQAState=()=>new URLSearchParams(window.location.search).get('qa')==='1'?(sessionKind==='formal'?game.checkpoint():sessionStore.get(version+'|formal')??null):null;
const slots=$('slots');for(let i=0;i<6;i++){let el=document.createElement('span');el.textContent=String(i+1).padStart(2,'0');slots.append(el)}for(let i=0;i<6;i++){let b=document.createElement('button');b.className='station';b.dataset.station=i+1;b.innerHTML='<b>0'+(i+1)+'</b>'+names[i];b.onclick=()=>{if(window.ep07?.islandWalk?.active)window.ep07.walkToStation(i+1);else selectStation(i+1);};$('stations').append(b)}
// Independent, user-controlled demonstration of real environment machinery.
// It is never a third puzzle route; do not move cargo while a person is walking.
let equipmentRun=null;
function getEquipment(){const face=mode==='lower'?'B':'A',a=st[selected-1]?.[face];if(selected===4&&a?.factoryFlow)return{kind:4,item:a.factoryFlow};if(selected===6&&a?.cargoDemo)return{kind:6,item:a.cargoDemo};return null;}
function equipmentProgress(r,p){if(r.kind===4)r.item.setProgress(p);else if(r.item.setProgress)r.item.setProgress(p);else r.item.seek?.(p*r.duration);}
// Equipment framing is an interruptible director inspection, not a new rule/path.
function equipmentCamera(r){
 if(!r?.follow)return;const lower=mode==='lower',g=st[selected-1]?.[lower?'B':'A']?.group;if(!g)return;
 let p=r.elapsed/r.duration,v;
 if(r.kind===4){const x=lower?7:-3;
  // Physical lift, wheel, shaft and guarded rear chain occupy different rooms.
  // Deliberate director cuts disclose the real machinery rather than wall clipping.
  if(p<.68)v={eye:[80,16,70],target:[61,7.3,64.5],fov:52};
  else if(p<.78)v={eye:[x-14,8.5,27.5],target:[x+2,8.1,48.2],fov:52};
  else if(p<.86)v={eye:[x+5,13.5,51],target:[x,10.4,58],fov:54};
  else if(p<.96)v={eye:[x+6,16,67.8],target:[x,12.1,66.52],fov:52};
  else v={eye:[68,17,77],target:[52,13.5,64.5],fov:49};
 }else v=r.item.cameraAt?.();
 if(!v)return;g.updateWorldMatrix(true,false);cam.position.copy(g.localToWorld(V(...v.eye)));target.copy(g.localToWorld(V(...v.target)));cam.up.set(0,lower?-1:1,0);
 // Fit verified 1.6-aspect composition without squeezing on narrow mobile.
 cam.fov=Math.min(96,T.MathUtils.radToDeg(2*Math.atan(Math.tan(T.MathUtils.degToRad(v.fov/2))*Math.max(1,1.6/Math.max(.30,cam.aspect)))));cam.updateProjectionMatrix();cam.lookAt(target);viewFree=true;
}
function releaseEquipmentCamera(){if(equipmentRun)equipmentRun.follow=false;}
function stopEquipment(reset=false){if(!equipmentRun)return;equipmentRun.item.pause?.();if(reset)equipmentProgress(equipmentRun,0);equipmentRun=null;}
function updateEquipment(dt){const r=equipmentRun;if(!r)return;const now=getEquipment();if(!automatic||window.ep07?.walk?.active||window.ep07?.islandWalk?.active||now?.item!==r.item){stopEquipment(true);return;}if(r.paused)return;r.elapsed=Math.min(r.duration,r.elapsed+Math.max(0,Math.min(.10,dt)));equipmentProgress(r,r.elapsed/r.duration);equipmentCamera(r);lastInput=performance.now();if(r.elapsed>=r.duration){r.paused=true;r.ended=true;refresh();}}
function toggleEquipment(){const a=getEquipment();if(!a||!automatic||window.ep07?.walk?.active||window.ep07?.islandWalk?.active||paperDirector?.active||inspectionDirector?.active)return false;playing=false;
 if(equipmentRun?.item===a.item&&!equipmentRun.ended){equipmentRun.paused=!equipmentRun.paused;refresh();return true;}
 stopEquipment(true);equipmentRun={...a,duration:Number(a.item.duration)||22,elapsed:0,paused:false,ended:false,follow:true};equipmentProgress(equipmentRun,0);
 const work=document.querySelector('[data-cam=work]');if(work)work.click();equipmentRun.follow=true;equipmentCamera(equipmentRun);renderer.shadowMap.needsUpdate=true;
 lastInput=performance.now();refresh();return true;}
window.ep07.equipmentDemo=toggleEquipment;
function selectStation(id,force=false){if(sessionKind==='formal'&&Number(id)!==getStation(readState())){toast('正式试炼只能观察当前实际船位；完整场景请返回导演。');return false;}invalidateOverview();if(!force&&(window.ep07?.walk?.active||window.ep07?.islandWalk?.active)){toast('实走中不能切站；退出实走后再勘景');return}if(id!==selected||automatic){stopEquipment(true);clearEvidencePlayback(permitExplicitCarrierCut(selected,id));}playing=false;selected=id;loadStation(id);if(automatic){let t=(id-1)*180+8;game.seek(t,{replay:true});state=game.currentState()}else toast('勘景切站不改变手动游戏时钟；当前真实船位仍由环线规则决定。');setCamera('dock',force);refresh()}
function local(s,v){return v.clone().applyAxisAngle(V(0,1,0),s.yaw).add(s.up.position)}
// One ship exterior entry: exact real geometry inspection poses, not image backplates.
const SHIP_EXTERIOR_VIEWS={side:{A:{eye:[0,2.60,-58],target:[0,2.15,2.25],fov:28,up:1},B:{eye:[0,-3.80,-58],target:[0,-2.65,2.25],fov:28,up:-1}},angle:{A:{eye:[33,6.50,-30],target:[0,2.10,2.25],fov:32,up:1},B:{eye:[33,-7.70,-30],target:[0,-2.65,2.25],fov:32,up:-1}},pad:{A:{eye:[-6.10,1.62,7.50],target:[-8.80,.79,6.691],fov:32,up:1},B:{eye:[-6.10,-2.73,7.50],target:[-8.80,-1.90,6.695],fov:32,up:-1}},passenger:{A:{eye:[7,3.28,10.8],target:[3.85,1.95,7.35],fov:51,up:1},B:{eye:[7,-4.48,10.8],target:[3.85,-3.15,7.35],fov:51,up:-1}}};
let shipExteriorKind='side',passengerView='towardShore';
function currentPassengerPose(){const s=readState();if(!automatic||!s.docked||getStation(s)!==selected||mode==='section')return null;const q=window.EP07PassengerCamera?.create(T,{shipObj,mechanism:st[selected-1]?.m,face:mode==='lower'?'B':'A',view:passengerView});return q?.ok?q:null;}
function fitShipFov(vfov,kind){const h=Math.tan(T.MathUtils.degToRad(vfov/2))*1.6,fit=T.MathUtils.radToDeg(2*Math.atan(h/Math.max(.30,cam.aspect)));cam.fov=(kind==='passenger'||kind==='pad')?Math.min(70,fit):fit;cam.updateProjectionMatrix();}
function dockPadReadable(){const x=readState(),t=(x.elapsed??0)%180;return x.docked&&getStation(x)===selected&&t>=.20&&t<=29.82;}
function shipInspectionPose(kind){let k=kind==='pad'&&!dockPadReadable()?'side':kind,face=mode==='lower'?'B':'A';return SHIP_EXTERIOR_VIEWS[k][face];}
function applyShipInspection(kind){const st0=readState(),pos=shipPos(st0);ship.position.set(pos.x,0,pos.z);ship.rotation.y=pos.yaw;ship.updateWorldMatrix(true,false);const p=kind==='passenger'?currentPassengerPose():null;if(p){cam.position.copy(V(...p.eye));target.copy(V(...p.target));cam.up.set(0,p.up,0);fitShipFov(p.fov,kind);viewFree=false;return;}let v=shipInspectionPose(kind);cam.position.copy(ship.localToWorld(V(...v.eye)));target.copy(ship.localToWorld(V(...v.target)));cam.up.set(0,v.up,0);fitShipFov(v.fov,kind);viewFree=false;}
window.ep07.setShipExteriorView=kind=>{if(!['side','angle','pad'].includes(kind)||window.ep07?.walk?.active||window.ep07?.islandWalk?.active)return false;if(kind==='pad'&&!dockPadReadable()){toast('尚未实际压舷靠泊；当前可查看船体外观。');return false;}shipExteriorKind=kind;if(automatic)playing=false;setCamera('vessel');refresh();return true;};
window.ep07.getShipExteriorView=()=>shipExteriorKind==='pad'&&!dockPadReadable()?'side':shipExteriorKind;
// Reuse the existing passenger shot. It is a director camera choice, not an extra walk mode.
window.ep07.getPassengerView=()=>currentPassengerPose()?.view||'external';
window.ep07.setPassengerView=(v)=>{if(!['towardShore','towardShip'].includes(v)||!automatic||window.ep07?.walk?.active||window.ep07?.islandWalk?.active)return false;const s=readState();if(!s.docked||getStation(s)!==selected||mode==='section')return false;syncWorld(s,performance.now()/1000);if(!currentPassengerPose())return false;passengerView=v;playing=false;setCamera('passenger');refresh();return true;};
// Actual hull-relative terminal cinematography, never a station-local fake view.
let terminalFraming='wide';
const TERMINAL_FRAMES={wide:{eye:[16,11,7],target:[12.8,1.9,2],fov:46},slots:{eye:[9.3,2.58,-.60],target:[9.3,2.08,-1.22],fov:73}};
function fitTerminalFov(){const f=TERMINAL_FRAMES[terminalFraming].fov;cam.fov=T.MathUtils.radToDeg(2*Math.atan(Math.tan(T.MathUtils.degToRad(f/2))*Math.max(1,1.6/Math.max(.3,cam.aspect))));cam.updateProjectionMatrix();}
function applyTerminalCamera(fit=false){ship.updateWorldMatrix(true,false);const v=TERMINAL_FRAMES[terminalFraming];cam.position.copy(ship.localToWorld(V(...v.eye)));target.copy(ship.localToWorld(V(...v.target)));cam.up.set(0,1,0);if(fit)fitTerminalFov();cam.lookAt(target);}
window.ep07.getTerminalFraming=()=>terminalFraming;
window.ep07.setTerminalFraming=(framing='wide')=>{if(version!=='text'||camKey!=='terminal'||!TERMINAL_FRAMES[framing]||window.ep07?.walk?.active||window.ep07?.islandWalk?.active)return false;terminalFraming=framing;viewFree=false;applyTerminalCamera(true);lastInput=performance.now();return true;};
function setCamera(key,force=false){releaseEquipmentCamera();if(key!=="cabin")stopCabinPhonePreview();if(sessionKind==='formal'){if(walker?.active)return false;if(!['dock','horizon','vessel'].includes(key)){key='dock';}selected=getStation(readState());}if(key==='terminal'&&camKey!=='terminal')terminalFraming='wide';if(paperDirector?.active&&!paperCameraInternal)paperFollow=false;if(stage2Preview&&!stage2CameraInternal)stage2Follow=false;if(key!=='overview')invalidateOverview();if(!force&&(window.ep07?.walk?.active||window.ep07?.islandWalk?.active))return;cancelMirrorTour();if(key!=='wristscan'&&scanIndex!==null){scanIndex=null;preflight?.clearScan();}cam.fov=52;cam.updateProjectionMatrix();camKey=key;viewFree=false;let s=st[selected-1];loadStation(selected);let lower=mode==='lower',sign=lower?-1:1,base=lower?-2.45:1.25, flip=v=>V(v.x,base+sign*v.y,v.z);
if(key==='overview'){target.set(0,-35,0);cam.position.set(640,1100,760);cam.up.set(0,1,0);viewFree=true}
else if(key==='horizon'&&mode!=='section'&&window.EP07VoyageView){
 const h=EP07VoyageView.horizon(selected,mode,R);loadStation(h.next);
 cam.position.set(...h.eye);target.set(...h.target);cam.up.set(...h.up);cam.fov=h.fov;cam.updateProjectionMatrix();viewFree=true;
}
else if(key==='waterline'){
 // Real low sea-level lateral establishing shot: no source picture, no silhouette overlays.
 const d=[146,164,178,172,158,180][selected-1],z=[31,33,40,40,41,42][selected-1],e=mode==='section'?0:lower?-1.55:1.55,t=mode==='section'?-.60:lower?-6.0:5.0;
 cam.position.copy(local(s,V(d*.80,e,-d*.66)));target.copy(local(s,V(0,t,z)));cam.up.set(0,mode==='section'?1:sign,0);cam.fov=40;cam.updateProjectionMatrix();
 // Fit visible actual triangle envelopes, not hidden helper/cutaway
 // boxes or a world-axis AABB inflated by the station rotation.
 const sp=shipPos(readState());ship.position.set(sp.x,0,sp.z);ship.rotation.y=sp.yaw;ship.updateWorldMatrix(true,true);const pts=[];
 function worldCorners(root){root.updateWorldMatrix(true,true);root.traverseVisible(o=>{if(!o.isMesh||!o.geometry||o.userData?.visualOnly)return;let bx;if(o.isInstancedMesh){if(!o.boundingBox)o.computeBoundingBox();bx=o.boundingBox;}else{if(!o.geometry.boundingBox)o.geometry.computeBoundingBox();bx=o.geometry.boundingBox;}if(!bx)return;for(const x of [bx.min.x,bx.max.x])for(const y of [bx.min.y,bx.max.y])for(const z0 of [bx.min.z,bx.max.z]){const w=V(x,y,z0).applyMatrix4(o.matrixWorld);if(mode==='section'||w.y*sign>=-.30){pts.push(w);if(mode!=='section'&&w.y*sign>.03)pts.push(V(w.x,-w.y,w.z));}}});}
 worldCorners(lower?s.B.group:s.A.group);if(mode==='section')worldCorners(s.B.group);worldCorners(ship);
 function frameBounds(){cam.lookAt(target);cam.updateMatrixWorld(true);let x0=Infinity,x1=-Infinity,y0=Infinity,y1=-Infinity;for(const v of pts){let q=v.clone().project(cam);x0=Math.min(x0,q.x);x1=Math.max(x1,q.x);y0=Math.min(y0,q.y);y1=Math.max(y1,q.y);}return{x0,x1,y0,y1};}
 let b=frameBounds(),mid=(b.x0+b.x1)/2,depth=cam.position.distanceTo(target),r=V(1,0,0).applyQuaternion(cam.quaternion);
 if(Number.isFinite(mid))target.addScaledVector(r,(mid+.08)*depth*Math.tan(cam.fov*Math.PI/360)*cam.aspect);
 b=frameBounds();const ratio=Math.max(Math.abs(b.x0),Math.abs(b.x1),Math.abs(b.y0),Math.abs(b.y1))/.89;
 if(Number.isFinite(ratio)&&ratio>0){cam.fov=Math.max(25,Math.min(55,2*Math.atan(Math.tan(cam.fov*Math.PI/360)*ratio)*180/Math.PI));cam.updateProjectionMatrix();}
 viewFree=true;
}
else if(key==='vessel'){applyShipInspection(shipExteriorKind);}
else if(key==='routechart'||key==='wristscan'){
 syncMirrorSide(key==='wristscan'&&scanIndex>=6?'lower':'upper');const pos=shipPos(readState());ship.position.set(pos.x,0,pos.z);ship.rotation.y=pos.yaw;ship.updateWorldMatrix(true,false);let v=key==='wristscan'&&scanIndex!==null?preflight?.scanTarget(scanIndex):{eye:[5.50,2.77,3.98],target:[6.69,2.75,4.12]};
 if(!v)v={eye:[5.50,2.77,3.98],target:[6.69,2.75,4.12]};
 cam.position.copy(ship.localToWorld(V(...v.eye)));target.copy(ship.localToWorld(V(...v.target)));cam.up.set(0,key==='wristscan'&&scanIndex>=6?-1:1,0);cam.fov=58;cam.updateProjectionMatrix();
}
else if(key==='passenger'){applyShipInspection('passenger');}
else if(key==='corridor'||key==='keys'||key==='darkbox'||key==='cabin'||key==='handoff'){
 const preset=shipObj.anchors.previewCameras?.[key];let q=preset?V(...preset.eye):key==='handoff'?V(1.6,2.84,3.58):V(-2.4,2.84,3.38),p=preset?V(...preset.target):key==='handoff'?V(0,2.45,6.78):V(-2.4,2.33,5.9);
 if(key==='cabin'){q=V(-7.2,2.4,-.75);p=V(-7.3,2.45,.25);cam.fov=72;cam.updateProjectionMatrix();}
 if(key==='corridor'){cam.fov=Math.min(68,T.MathUtils.radToDeg(2*Math.atan(Math.tan(T.MathUtils.degToRad((preset.horizontalFov||98)/2))/cam.aspect)));cam.updateProjectionMatrix();}
 if(lower){q.y=-2.45-(q.y-1.25);p.y=-2.45-(p.y-1.25);}cam.position.copy(local(s,q));target.copy(local(s,p));cam.up.set(0,sign,0);
}
// Station 4's common gear straddles the membrane at y=-.53. Keep each
// physical gravity inspection above its own walking deck and outside the
// bridge railing; only the explicit cutaway shows the complete coupled shaft.
else if(key==='detail'&&selected===4){let pose=mode==='section'?[V(5.4,.75,13.8),V(2.4,-.53,19.8)]:lower?[V(4.8,-4.03,15.1),V(2.65,-1.72,19.62)]:[V(4.8,2.83,15.1),V(2.65,.76,19.62)];cam.position.copy(local(s,pose[0]));target.copy(local(s,pose[1]));cam.up.set(0,sign,0)}
else if(key==='detail'&&selected===5&&lower&&sessionKind==='director'&&version==='text'&&s.m?.stationSign&&stage5Preview?.beat!=='film'){
 // A real human-eye inspection on the lower bank, not a floating
 // overhead sign shot. Same place for both sides of the turning board,
 // preserving physical red/grey orientation and the existing work view.
 const g=s.B.group;g.updateWorldMatrix(true,false);
 cam.position.copy(g.localToWorld(V(6.5,1.65,23.9)));target.copy(g.localToWorld(V(4.2,1.925,21.6)));
 cam.up.set(0,-1,0);cam.fov=51;cam.updateProjectionMatrix();
}
else if(key==='detail'&&selected===5&&lower&&sessionKind==='director'&&stage5Preview&&s.m?.stationSign){
 const panel=s.m.stationSign.panel,beat=stage5Preview.beat,p=beat==='red'?-1:1,eye=beat==='stamp'?V(-1.2,.75,3.2):V(-2.4,.75,p*2.6);panel.updateWorldMatrix(true,false);cam.position.copy(panel.localToWorld(eye));target.copy(panel.localToWorld(V(0,-.12,p*.051)));cam.up.set(0,-1,0);cam.fov=50;cam.updateProjectionMatrix();
}
else if(key==='detail'&&s.m?.anchors){let names=['dryBoard','wetRail','iceTrail','gear','redPalm','lastBeam'],a=s.m.anchors[names[selected-1]];if(a){a.updateWorldMatrix(true,false);target.copy(a.getWorldPosition(V(0,0,0)));let off=V(-1.8,sign*.58,-1.35).applyAxisAngle(V(0,1,0),s.yaw);cam.position.copy(target).add(off);cam.up.set(0,sign,0)}else{cam.position.copy(local(s,V(-2,base+sign*.6,7.8)));target.copy(local(s,V(0,base+sign*.25,9.4)));cam.up.set(0,sign,0)}}
else if(key==='terminal'){if(version==='text'){const sp=shipPos(readState());ship.position.set(sp.x,0,sp.z);ship.rotation.y=sp.yaw;applyTerminalCamera(true);}else{cam.position.copy(local(s,V(-28,11,-25)));target.copy(local(s,V(-2,1.6,whiteDockZ)));cam.up.set(0,1,0)}}
else if(key==='work'&&mode!=='section'){
  const views=[[[11,4.75,17],[0,3.45,40]],[[0,3.4,24],[0,2.8,43]],[[-23,8,-14],[-45,3.4,40]],[[-17,5,33],[-3,9,50]],[[-8,2.75,36],[-24,4.85,54]],[[68,9,20],[33,6.5,40]]];
  let v=views[selected-1].map(a=>a.slice());if(selected<=4)for(let a of v)a[1]-=1.25;if(lower&&[3,4,6].includes(selected))for(let a of v)a[0]*=-1;if(lower&&selected===5)v[1][0]=-21;
  if(selected===2)v=lower?[[38,4.6,23],[7,3.1,43]]:[[-38,4.6,23],[-7,3.1,43]];
  // 5A stairs and courts; 5B from a real rear/side angle, one original red sign in foreground and stairs behind.
  // Not derived from route, solved state, or clue color: the physical panel may turn away.
  if(selected===4)v=lower?[[-7,8.5,27.5],[9,8.1,48.2]]:[[-17,8.5,27.5],[-1,8.1,48.2]];
  if(selected===5)v=lower?[[16,6.5,25],[-3.189,1.387,27.379]]:[[-22,8,24.5],[-24,4,46]];
  // The original close source shot hid the actual connected loading
  // chain. A real oblique overview exposes source, high rail, transfer
  // yard and receiving door; equipment follow still provides close-ups.
  if(selected===6)v=lower?[[0,12,16],[-29,6.5,44]]:[[0,12,22],[25,6.8,43]];
  const g=(lower?s.B:s.A).group;g.updateWorldMatrix(true,false);cam.position.copy(g.localToWorld(V(...v[0])));target.copy(g.localToWorld(V(...v[1])));cam.up.set(0,sign,0);cam.fov=selected===6?58:selected===5&&lower?48:selected===2?54:52;cam.updateProjectionMatrix();
}
else {let shots=[[V(-39,10,-44),V(4,7,42)],[V(-34,7,-44),V(0,5,42)],[V(36,9,-41),V(-4,5,43)],[V(-45,12,-46),V(1,10,48)],[V(12,8,-44),V(0,9,43)],[V(43,10,-44),V(0,10,48)]];let heroPreset=window.EP07HeroCamera?.get(selected);let pose={hero:heroPreset?[V(...heroPreset.eye),V(...heroPreset.target)]:[V(-49,4.0,-92),V(0,9,47)],shore:[V(14,2.5,27.5),V(0,1.5,6.8)],aerial:[V(-52,48,-54),V(0,0,47)],dock:shots[selected-1],horizon:[V(-56,3.2,-120),V(0,.1,37)],human:[V(-3.5,1.65,8.8),V(0,1.07,19.8)],detail:[V(-2.0,.6,16),V(0,.25,18)]}[key]||[V(-26,7.7,-35),V(2,6,36)];if(mode==='section'){pose=[V(-52,.03,-85),V(1,0,43)];cam.up.set(0,1,0)}else{pose=pose.map(flip);cam.up.set(0,sign,0)}cam.position.copy(local(s,pose[0]));target.copy(local(s,pose[1]))}
if(key==='hero'){cam.fov=mode==='section'?48:(window.EP07HeroCamera?.get(selected)?.fov||48);cam.updateProjectionMatrix()}if(key==='keys'){cam.fov=59;cam.updateProjectionMatrix()}cam.lookAt(target);renderer.toneMappingExposure=.97;sun.target.position.copy(st[selected-1].up.position);sun.position.copy(sun.target.position).add(V(-65,125,-55));lastInput=performance.now();renderer.shadowMap.needsUpdate=true;sky.position.copy(cam.position)}
function changeMode(m,force=false){if(sessionKind==='formal'&&(!force||m==='section')){toast('正式试炼由实际角色决定重力面；剖视和任意换层仅供导演勘景。');return false;}if(!force&&(window.ep07?.walk?.active||window.ep07?.islandWalk?.active)){toast('实走人物所属重力面不能由摄影机切换');return}cancelMirrorTour();mode=m;for(let b of document.querySelectorAll('[data-mode]'))b.classList.toggle('active',b.dataset.mode===m);water.setMode?.(mode);shipObj.animation?.setCutaway?.(m==='section'?'both':'none');setCamera(camKey==='overview'?'dock':camKey,force);refresh()}
function resize(){let w=Math.max(1,view.clientWidth),h=Math.max(1,view.clientHeight);cam.aspect=w/h;if(camKey==='terminal'&&version==='text'&&!viewFree&&!window.ep07?.walk?.active&&!window.ep07?.islandWalk?.active)fitTerminalFov();if(camKey==='corridor'&&!viewFree&&!window.ep07?.walk?.active){const hf=shipObj.anchors.previewCameras?.corridor?.horizontalFov||98;cam.fov=Math.min(68,T.MathUtils.radToDeg(2*Math.atan(Math.tan(T.MathUtils.degToRad(hf/2))/cam.aspect)));}if((camKey==='vessel'||camKey==='passenger')&&!viewFree&&!window.ep07?.walk?.active&&!window.ep07?.islandWalk?.active)fitShipFov((camKey==='passenger'?currentPassengerPose()?.fov:null)??shipInspectionPose(camKey==='vessel'?shipExteriorKind:'passenger').fov,camKey==='passenger'?'passenger':shipExteriorKind);cam.updateProjectionMatrix();let dpr=quality==='high'?Math.min(devicePixelRatio,1.7):quality==='fast'?.65:Math.min(devicePixelRatio,1.05)*adaptiveScale;const size=renderer.getSize(new T.Vector2()),ratioChanged=Math.abs(renderer.getPixelRatio()-dpr)>1e-6;if(!ratioChanged&&size.x===w&&size.y===h)return;if(ratioChanged)renderer.setPixelRatio(dpr);if(size.x!==w||size.y!==h)renderer.setSize(w,h,false);viewportRevision++;bootStatus.viewportRevision=viewportRevision;bootStatus.resizePending=true;delete bootStatus.resizeError;lastInput=performance.now();if(window.ep07?.ready&&window.ep07.pauseRender)redrawAfterResize()}window.addEventListener('resize',resize);resize();
renderer.domElement.addEventListener('contextmenu',e=>e.preventDefault());renderer.domElement.addEventListener('pointerdown',e=>{renderer.domElement.setPointerCapture(e.pointerId);if(sessionKind==='formal'||window.ep07?.walk?.active||window.ep07?.islandWalk?.active||fingers?.size>=2)return;cancelMirrorTour();if(paperDirector?.active)paperFollow=false;if(stage2Preview)stage2Follow=false;drag={x:e.clientX,y:e.clientY,b:e.button};lastInput=performance.now()});renderer.domElement.addEventListener('pointerup',()=>{drag=null});renderer.domElement.addEventListener('pointercancel',()=>{drag=null});renderer.domElement.addEventListener('pointermove',e=>{if(sessionKind==='formal'||window.ep07?.walk?.active||window.ep07?.islandWalk?.active||!drag)return;releaseEquipmentCamera();let dx=e.clientX-drag.x,dy=e.clientY-drag.y;drag.x=e.clientX;drag.y=e.clientY;let delta=cam.position.clone().sub(target),len=delta.length(),up=cam.up.clone().normalize(),right=new T.Vector3().crossVectors(delta,up).normalize();if(drag.b===0){delta.applyAxisAngle(up,-dx*.005);let d2=delta.clone().applyAxisAngle(right,dy*.005);if(Math.abs(d2.clone().normalize().dot(up))<.985)delta=d2;cam.position.copy(target).add(delta)}else{let d=right.multiplyScalar(dx*len*.0015).add(up.multiplyScalar(dy*len*.0015));cam.position.add(d);target.add(d)}cam.lookAt(target);viewFree=true;lastInput=performance.now()});
// Two-finger scale and pan without forcing a collision or changing game state.
const fingers=new Map();let pinchPrev=null;
renderer.domElement.addEventListener('pointerdown',e=>{if(sessionKind==='formal'||e.pointerType!=='touch'||window.ep07?.walk?.active||window.ep07?.islandWalk?.active)return;fingers.set(e.pointerId,{x:e.clientX,y:e.clientY});if(fingers.size===2){drag=null;let a=[...fingers.values()];pinchPrev={d:Math.hypot(a[0].x-a[1].x,a[0].y-a[1].y),x:(a[0].x+a[1].x)/2,y:(a[0].y+a[1].y)/2}}},true);
renderer.domElement.addEventListener('pointermove',e=>{if(sessionKind==='formal'||e.pointerType!=='touch'||!fingers.has(e.pointerId)||window.ep07?.walk?.active||window.ep07?.islandWalk?.active)return;fingers.set(e.pointerId,{x:e.clientX,y:e.clientY});if(fingers.size!==2||!pinchPrev)return;cancelMirrorTour();e.preventDefault();e.stopImmediatePropagation();releaseEquipmentCamera();drag=null;let a=[...fingers.values()],prev=pinchPrev,d=Math.max(1,Math.hypot(a[0].x-a[1].x,a[0].y-a[1].y)),x=(a[0].x+a[1].x)/2,y=(a[0].y+a[1].y)/2,off=cam.position.clone().sub(target),len=off.length(),up=cam.up.clone().normalize(),right=off.clone().cross(up).normalize(),pan=right.multiplyScalar((x-prev.x)*len*.0015).add(up.multiplyScalar((y-prev.y)*len*.0015));target.add(pan);cam.position.copy(target).add(off.setLength(Math.max(.6,Math.min(1300,len*prev.d/d))));cam.lookAt(target);pinchPrev={d,x,y};viewFree=true;lastInput=performance.now()},true);
for(let ev of ['pointerup','pointercancel'])renderer.domElement.addEventListener(ev,e=>{fingers.delete(e.pointerId);if(fingers.size<2)pinchPrev=null;drag=null},true);
renderer.domElement.addEventListener('wheel',e=>{if(sessionKind==='formal'||window.ep07?.walk?.active||window.ep07?.islandWalk?.active)return;e.preventDefault();releaseEquipmentCamera();cancelMirrorTour();if(paperDirector?.active)paperFollow=false;if(stage2Preview)stage2Follow=false;let d=cam.position.clone().sub(target),f=Math.exp(e.deltaY*.001);d.multiplyScalar(f);let l=Math.max(.6,Math.min(1300,d.length()));cam.position.copy(target).add(d.setLength(l));cam.lookAt(target);viewFree=true;lastInput=performance.now()},{passive:false});renderer.domElement.addEventListener('dblclick',()=>setCamera(camKey));document.addEventListener('keydown',e=>{if(sessionKind==='formal'||window.ep07?.walk?.active||window.ep07?.islandWalk?.active)return;if(e.target.tagName==='INPUT'||e.target.tagName==='SELECT')return;let keys={w:[0,1],ArrowUp:[0,1],s:[0,-1],ArrowDown:[0,-1],a:[-1,0],ArrowLeft:[-1,0],d:[1,0],ArrowRight:[1,0]};let k=keys[e.key];if(k){e.preventDefault();releaseEquipmentCamera();cancelMirrorTour();if(stage2Preview)stage2Follow=false;let f=target.clone().sub(cam.position).normalize(),r=new T.Vector3().crossVectors(f,cam.up).normalize(),v=r.multiplyScalar(k[0]*1.25).add(f.multiplyScalar(k[1]*1.25));cam.position.add(v);target.add(v);viewFree=true;lastInput=performance.now()}if(e.key==='r')setCamera(camKey)});
function toast(m){$('toast').textContent=m;$('toast').classList.remove('hide');clearTimeout(window._toast);window._toast=setTimeout(()=>$('toast').classList.add('hide'),4200)}const fmt=t=>{t=Math.floor(t);return String(Math.floor(t/60)).padStart(2,'0')+':'+String(t%60).padStart(2,'0')};
function getStation(s){return Math.max(1,Math.min(6,Number(s.station?.id||s.station||s.stationId||1)))}
function readState(){state=game.currentState();return state}
function refresh(){if($('evidence')){$('evidence').textContent=selected===3&&version==='text'?(stage3Preview?.beat==='shoes'?'三岛·水滴撞袖':'三岛·双鞋湿台'):'物证勘验';$('evidence').hidden=sessionKind!=='director'||!automatic;$('evidence').disabled=!!(window.ep07?.walk?.active||window.ep07?.islandWalk?.active);}let s=readState(),c=getStation(s),t=s.elapsed??s.time??0,sol=s.solved||[],count=Array.isArray(sol)?sol.filter(Boolean).length:(s.solvedCount??0),boarded=s.variant==='text'?(s.crossedCount||0):(s.boardedCount||0); $('clock').textContent=fmt(t);$('timeline').value=t;$('timeinfo').textContent=fmt(t)+' / 30:00';let phases={complete:'挑战成功',failed:'挑战未完成',locked:'错交 · 锁止 '+fmt(s.lockRemaining||0),processing:'交接核验中',sealed:'本站已验 · 封窗',boarding:'白船登船',await_departure:'待白船离港',ready_departure:'六人已登船 · 待离港',await_gate:'待归途舷门',crossing:'原六人越界',docked:'靠泊 · '+names[c-1],sailing:'航行 · '+names[c-1]};$('phase').textContent=(window.ep07?.islandWalk?.active?(window.ep07.islandWalk.getState().kind==='ship'?'船内／甲板实走 · 规则暂停':'独立岛岸实走 · 规则暂停'):(window.ep07?.walk?.active?'实走核验 · ':'')+(sessionKind==='formal'?(phases[game.publicState().phase]||game.publicState().phase):(phases[s.phase]||s.phase)));[...slots.children].forEach((el,i)=>el.classList.toggle('ok',sessionKind==='formal'?i<count:(Array.isArray(sol)?!!sol[i]:i<count)));$('boarded').textContent='钥匙 '+count+'/6 · '+(s.variant==='text'?'越界 ':'登船 ')+boarded+'/6';for(let b of $('stations').children){let id=Number(b.dataset.station);b.classList.toggle('current',id===selected);b.classList.toggle('done',sessionKind!=='formal'&&!!sol[id-1])}
$('caption').textContent=String(selected).padStart(2,'0')+' · '+names[selected-1];$('capdesc').textContent=(mode==='section'?'双重力剖视 · ':mode==='lower'?'水下真实倒面 · ':'水上正立 · ')+(camKey==='islandwalk'?'独立岛岸步行 · 不参与计分':camKey==='keys'?'开赛前船尾发放钥匙台（实际桌台与候验入口）':camKey==='darkbox'?'实际观察缝 · 录音、拨柄与机械传送；另一重力面请用剖面观察':(automatic?hints[selected-1]:"独立观察当前场景及证据"));$("stationNote").textContent='勘景：'+roles[selected-1].join(' → ')+'。'+(automatic?hints[selected-1]:'现场独立观察，不显示答案。')+(selected!==c?' ｜ 实际船位 '+c+'岛 '+roles[c-1].join(' → '):'');
if($('inspectCarrier'))$('inspectCarrier').hidden=!(automatic&&version==='text'&&[5,6].includes(selected));if($('predictionPreview'))$('predictionPreview').hidden=!(automatic&&s.variant==='text'&&s.complete);if($('scanWrist'))$('scanWrist').disabled=!automatic||!!window.ep07?.walk?.active||!!window.ep07?.islandWalk?.active;const eq=$('equipmentDemo');if(eq){let e=getEquipment();eq.hidden=!e;eq.disabled=!automatic||!!window.ep07?.walk?.active||!!window.ep07?.islandWalk?.active;eq.textContent=equipmentRun&&equipmentRun.item===e?.item&&!equipmentRun.ended?(equipmentRun.paused?'继续设备演示':'暂停设备演示'):(e?.kind===4?'演示厂轮与输送':'演示装卸吊斗');}
 drawMap(c);const formal=sessionKind==='formal',privateSeat=formalSenderSeat(),actorSide=formal?'original':$('actorSide').value;
 // Shared native controls carry no sender-private text or audio on receiver seats.
 const own=privateSeat?game.actorState(actorSide):null,actorLocked=!!own&&game.windowLockRemaining(actorSide,c)>0,
 actorPending=!!own&&game.isPending(actorSide,c),actorAttempted=!!own&&game.windowAttemptUsed?.(actorSide,c,s.visit)===true;
 $('actorSide').hidden=formal;$('actorSide').disabled=formal;
 const pausedFormal=formal&&!playing;
 const cannotSend=pausedFormal||!privateSeat||selected!==c||!s.docked||automatic||actorLocked||(actorSide==='original'&&!!sol[c-1])||actorPending||actorAttempted;
 for(const id of ['submit','up','down','walkSubmit','walkUp','walkDown']){const q=$(id);if(q){q.hidden=formal&&!privateSeat;q.disabled=cannotSend;}}
 const cannotRecord=pausedFormal||!privateSeat||automatic||!s.docked||(actorSide==='original'&&!!sol[c-1])||actorLocked||actorAttempted;
 for(const id of ['record','walkRecord']){const q=$(id);if(q){q.hidden=formal&&!privateSeat;q.disabled=cannotRecord;}}
 $('listen').hidden=formal&&!privateSeat;$('listen').disabled=pausedFormal||!privateSeat;
 for(const id of ['islandWalk','overview','dive','route','walkStep']){const q=$(id);if(q){q.hidden=formal;q.disabled=formal;}}
 for(const q of document.querySelectorAll('[data-mode]')){q.disabled=formal;}
 for(const q of document.querySelectorAll('[data-cam]')){q.disabled=formal&&!['dock','horizon','vessel'].includes(q.dataset.cam);}
 for(const q of $('stations').children)q.disabled=formal&&Number(q.dataset.station)!==c;
 $('walkInteract').disabled=pausedFormal;
 for(const id of ['timeline','figures','revisit','hdr'])if($(id))$(id).disabled=formal;
 $('speed').disabled=formal;
 if(!privateSeat){stopPrivateReplay();$('eventLog').textContent='当前角色独立观察：仅公开班次及现场可见物，不能复听发件人录音或查看该窗状态。';}
 else{const rec=!!own.recordings?.[0]?.sample;let feedback=own.lockRemaining>0?' · 本窗锁定 '+fmt(own.lockRemaining)+'，错交退钥；本班录音删除。':actorPending?' · 双端已受理，待核验。':'';$('eventLog').textContent='一岛录音 '+(rec?'已保留':'未保留')+feedback+(automatic&&s.events?.length?' · '+(s.events.at(-1)?.label||s.events.at(-1)?.type||''):'');}
 $('board').textContent=s.variant==='text'?'正文归途实走':'白船正式登船（独立验证待完成）';$('board').disabled=automatic||s.complete||s.failed||count<6||boarded>=6||s.variant!=='text';

}
function drawMap(cur){let m=$('map'),x=m.getContext('2d');x.clearRect(0,0,m.width,m.height);x.fillStyle='#10252a';x.fillRect(0,0,m.width,m.height);let cx=m.width/2,cy=m.height/2,rx=83,ry=55;x.strokeStyle='#56787a';x.lineWidth=1.3;x.beginPath();x.ellipse(cx,cy,rx,ry,0,0,Math.PI*2);x.stroke();for(let i=0;i<6;i++){let a=st[i].a,px=cx+Math.cos(a)*rx,py=cy-Math.sin(a)*ry;x.fillStyle=i+1===cur?'#d2ad72':'#5b9893';x.beginPath();x.arc(px,py,10,0,Math.PI*2);x.fill();x.fillStyle='#09191a';x.font='bold 11px monospace';x.textAlign='center';x.textBaseline='middle';x.fillText(i+1,px,py)}x.fillStyle='#8faba9';x.font='11px sans-serif';x.fillText('18分钟环回',cx,cy)}
function shipPos(s){let t=s.elapsed??0,idx=Math.min(9,Math.floor(t/180)),i=idx%6,frac=t-idx*180;let p=Math.max(0,Math.min(1,(frac-30)/150));let e=p*p*(3-2*p),a=st[i].a-e*Math.PI/3; if(t>=1650){a=s.variant==='v3'?st[3].a:st[3].a-(t-1650)/150*.28}return{a,x:R*Math.cos(a),z:R*Math.sin(a),yaw:Math.atan2(Math.cos(a),Math.sin(a))}}
// Independent director evidence inspection, never a continuous game playback.
let stage5Preview=null,stage5Film=null;
function stopStage5Preview(){if(stage5Film)stage5Film.visible=false;if(stage5Preview){const ss=st[4]?.m?.stationSign;ss?.hideFilmProjection();ss?.reset();stage5Preview=null;}}
function drawStage5Preview(s,current,t){
 if(!stage5Preview)return;
 const b=stage5Preview,sign=st[4]?.m?.stationSign,cur=st[4],local=s.elapsed%180;
 if(!automatic||playing||selected!==5||current!==5||s.variant!=='text'||!s.docked||Math.abs(s.elapsed-b.at)>.001||window.ep07?.walk?.active||window.ep07?.islandWalk?.active){stopStage5Preview();return;}
 if(!sign)return;const cast=ppl[b.beat==='film'?2:3],native=castFactory.native(cast);if(!native)return;
 let foot,target,hand=native.handR,lower=b.beat!=='film';
 if(b.beat==='film'){
  sign.previewFlip(0);foot=ship.localToWorld(V(-.5,1.25,5.85));target=ship.localToWorld(V(-.5,2.72,6.31));
 }else{
  sign.previewFlip(b.beat==='red'?0:1);const contact=b.beat==='red'?sign.redGrip:sign.imprintPoint;
  target=contact.getWorldPosition(V(0,0,0));const loc=b.beat==='red'?V(-5.14,-2.45,22.202):V(-5.02,-2.45,22.208);foot=cur.m.group.localToWorld(loc);
 }
 castFactory.update(cast,{position:foot,layer:lower?'lower':'upper',yaw:0,hand:'R',handTargetWorld:target,faceTarget:true,kind:'hold',force:true,time:t,visible:true});
 const error=castFactory.contactError(cast,target,'R');b.result={ok:false,handError:error,beat:b.beat,isolated:true};
 if(error>.035)return;
 if(b.beat==='film'){
  stage5Film??=sign.createFilm(hand);if(!stage5Film)return;stage5Film.visible=true;
  b.result={...b.result,...sign.showFilmProjection(stage5Film,[ship,cur.m.group,cur.A?.group,cur.B?.group].filter(Boolean))};
 }else if(b.beat==='red'){b.result.ok=sign.touchPaintedPalm(hand);}
 else{b.result.ok=sign.stampPaintedPalm(hand);}
}
window.ep07.previewStage5Evidence=(beat='film')=>{
 if(!automatic||version!=='text'||selected!==5||window.ep07?.walk?.active||window.ep07?.islandWalk?.active||inspectionDirector?.active||!['film','red','stamp'].includes(beat))return false;
 const sign=st[4]?.m?.stationSign;if(!sign)return false;
 if(beat==='stamp'&&!sign.state.realPigment){toast('先完成独立红漆实际接触，才能查看同手盖印。');return false;}
 if(stage5Film)stage5Film.visible=false;sign.hideFilmProjection();
 if(beat!=='stamp')sign.reset();playing=false;peopleOn=true;
 const at=beat==='film'?725:beat==='red'?726:748;stage5Preview={beat,at,result:null};game.seek(at,{replay:true});state=readState();syncWorld(state,performance.now()/1000);
 changeMode('lower');setCamera('detail');refresh();toast('独立导演触点检查 · 非连续剧情，不计分');return stage5Preview?.result??false;
};
function clearEvidencePlayback(keepInspection=false){
 stopCabinPhonePreview();stopStage3Preview();stopStage5Preview();paperDirector?.stop();paperFollow=false;paperShot='';if(!keepInspection){inspectionDirector?.reset();inspectionCarrier?.reset();}stopStage2Preview();
}
function permitExplicitCarrierCut(from,to){return from===5&&to===6&&inspectionDirector?.inspect().phase==='await_explicit_cut'&&inspectionCarrier?.inspect().pigment===true;}
window.ep07.stopStage5Evidence=stopStage5Preview;
window.ep07.stage5EvidenceState=()=>stage5Preview?{...stage5Preview}:null;
// Independent director cut to the true lower face. The original upper 9cm
// observation aperture cannot transmit these rays through opaque sea. Do not
// present this editorial view as the formal player's window/evidence.
let s6EvidenceFraming='wide';
function s6DirectorEvidenceView(kind='wide'){
 const q=inspectionDirector?.inspect(),st6=st[5];if(sessionKind!=='director'||!automatic||version!=='text'||selected!==6||getStation(readState())!==6||!readState().docked||q?.phase!=='finished'||q.carrier.owner!==6||!q.carrier.pigment||window.ep07?.walk?.active||window.ep07?.islandWalk?.active)return false;
 if(!['wide','red'].includes(kind)||!inspectionCarrier.red?.visible)return false;
 syncMirrorSide('lower');st6.mg.updateWorldMatrix(true,true);inspectionCarrier.red.updateWorldMatrix(true,false);
 const eye=kind==='wide'?[-3.2,-3.25,7.45]:[-2.5,-4.40,20.60];
 const aim=kind==='wide'?st6.mg.localToWorld(V(-3.005514110279483,-4.195187304669177,17.403330909690073)):inspectionCarrier.red.getWorldPosition(V(0,0,0));
 cam.position.copy(st6.mg.localToWorld(V(...eye)));target.copy(aim);cam.up.set(0,-1,0);cam.fov=kind==='wide'?46:40;camKey='detail';cam.updateProjectionMatrix();cam.lookAt(target);viewFree=true;s6EvidenceFraming=kind;lastInput=performance.now();renderer.shadowMap.needsUpdate=true;refresh();
 toast(kind==='wide'?'导演剪切到实际倒面：圆标、轨与同斗，非正式窗口直视。再次点检修斗观看同一实物近景。':'导演同一检修斗漆痕实物近景；未增加正式观察权限。');return true;
}
window.ep07.previewInspection=function(){
 if(!automatic||version!=='text'||playing||getStation(readState())!==selected||!readState().docked||window.ep07?.walk?.active||window.ep07?.islandWalk?.active||inspectionDirector?.active||paperDirector?.active)return false;
 if(!inspectionDirector)inspectionDirector=EP07InspectionDirector.create({carrier:inspectionCarrier,allowed:()=>automatic&&version==='text'&&!playing&&getStation(readState())===selected&&readState().docked&&!window.ep07?.walk?.active&&!window.ep07?.islandWalk?.active,getStation:()=>selected,onAwaitCut:()=>toast('检修斗已真实回到源端。切至六岛并点检修斗证据，继续该实体的另一段轨迹。'),onFinish:()=>s6DirectorEvidenceView('wide')});
 if(selected===5&&st[4]?.m?.stationSign?.state?.stamped){loadStation(6);return inspectionDirector.startFive();}
 if(selected===6){if(inspectionDirector.inspect().phase==='finished')return s6DirectorEvidenceView(s6EvidenceFraming==='wide'?'red':'wide');return inspectionDirector.enterSix();}
 toast('请先在五岛完成同手盖印证据，再观察检修斗。');return false;
};
window.ep07.previewPaper=function(){
 if(!automatic||version!=='text'||selected!==6||getStation(readState())!==6||!readState().docked||window.ep07?.walk?.active||window.ep07?.islandWalk?.active||inspectionDirector?.active)return false;
 if(paperDirector?.active){paperDirector.stop();return true;}playing=false;peopleOn=true;figureGroup.visible=true;loadStation(6);syncWorld(readState(),performance.now()/1000);
 const q=st[5],paper=q.m.paperReturn;
 paperDirector=EP07PaperDirector.create({THREE:T,shipObj,paper,castFactory,ji:ppl.find(g=>g.name==='orig:ji'),lin:ppl.find(g=>g.name==='mirror:lin'),islandGroup:q.A.group,
 allowed:()=>automatic&&version==='text'&&selected===6&&getStation(readState())===6&&readState().docked&&!playing&&!window.ep07?.walk?.active&&!window.ep07?.islandWalk?.active,
 makeShipNav:()=>EP07FreeShipNav.create(T,shipObj,'A',{darkboxes}),makeIslandNav:()=>EP07IslandNav.create(T,q.A.group,{extraGroups:[q.m.upper.bank,paper.group],bounds:[-6,2,19,25]}),onRestore:()=>{lastInput=performance.now();}});
 changeMode('upper');setCamera('handoff');const ok=paperDirector.start();if(ok){paperFollow=true;paperShot='';paperCamera('table');}lastInput=performance.now();return !!ok;
};
function paperCamera(shot){if(!paperDirector?.active||!paperFollow||paperShot===shot)return;paperShot=shot;paperCameraInternal=true;try{
 if(shot==='corridor'){setCamera('corridor',true);return;}
 const b=shot==='table'?st[5].mg:ship;b.updateWorldMatrix(true,false);
 const q=shot==='table'?{eye:[-1.248,3.47,23.327],target:[-3.6,2.27,22.85],fov:40}:{eye:[.85,2.85,5.65],target:[-.88,2.53,6.02],fov:52};
 cam.position.copy(b.localToWorld(V(...q.eye)));target.copy(b.localToWorld(V(...q.target)));cam.up.set(0,1,0);cam.fov=q.fov;camKey='detail';cam.updateProjectionMatrix();cam.lookAt(target);viewFree=true;lastInput=performance.now();
 }finally{paperCameraInternal=false;}}
function updatePaperDirector(dt){if(!paperDirector?.active)return;if(!automatic||playing||selected!==6||getStation(readState())!==6||!readState().docked||version!=='text'||window.ep07?.walk?.active||window.ep07?.islandWalk?.active){paperDirector.stop();return;}paperDirector.update(dt);if(paperFollow){const t=paperDirector.inspect().elapsed;paperCamera(t<3.2||t>=12.13?'table':t<10.85?'corridor':'rod');}lastInput=performance.now();}
window.ep07.paperDirectorState=()=>sessionKind==='director'?paperDirector?.inspect()||null:null;window.ep07.inspectionDirectorState=()=>sessionKind==='director'?inspectionDirector?.inspect()||null:null;
// Local director sequence only. The exact physical evidence POV is retained
// unless the viewer explicitly moves the camera; playback cuts after the
// observation to the actual receiving chamber, then the original sender.
function stopStage2Preview(){restoreDirectorK2();stage2Preview=false;stage2Follow=false;stage2Shot='mirror';for(const q of waistClips){q.setLoose(false);q.group.visible=false;}}
const stage2Allowed=()=>sessionKind==='director'&&automatic&&version==='text'&&selected===2&&!window.ep07?.walk?.active&&!window.ep07?.islandWalk?.active;
window.ep07.previewStage2=function(face='A',framing='clip'){
 if(!stage2Allowed()||!['A','B'].includes(face)||!window.EP07Stage2Blocking)return false;
 const q=EP07Stage2Blocking.camera(face,{director:true,variant:'text',station:2,visit:1,elapsed:190.5,framing});if(!q)return false;
 playing=false;stopEquipment(true);clearEvidencePlayback();peopleOn=true;figureGroup.visible=true;$('figures').classList.add('active');
 game.seek(190.5,{replay:true});state=readState();stage2Preview=true;stage2Face=face;stage2CameraInternal=true;
 try{changeMode(face==='B'?'lower':'upper');syncWorld(state,performance.now()/1000);const basis=st[1].mg;basis.updateWorldMatrix(true,false);cam.position.copy(basis.localToWorld(V(...q.eye)));target.copy(basis.localToWorld(V(...q.target)));cam.up.copy(V(...q.up));cam.fov=q.fov||35;camKey='detail';cam.updateProjectionMatrix();cam.lookAt(target);viewFree=true;renderer.shadowMap.needsUpdate=true;}
 finally{stage2CameraInternal=false;}
 stage2Follow=true;stage2Shot=face==='B'&&framing==='context'?'mirror-context':'mirror';lastInput=performance.now();$('play').textContent='▶ 剧情演示';refresh();return true;
};
function stage2CameraPose(face,shot){
 const q=EP07Stage2Blocking.handoffCamera(face,shot);if(!q)return false;
 stage2CameraInternal=true;try{const basis=st[1].mg;basis.updateWorldMatrix(true,false);if(mode!==(face==='B'?'lower':'upper'))changeMode(face==='B'?'lower':'upper',true);
 cam.position.copy(basis.localToWorld(V(...q.eye)));target.copy(basis.localToWorld(V(...q.target)));cam.up.copy(V(...q.up));camKey='handoff';cam.fov=q.fov;cam.updateProjectionMatrix();cam.lookAt(target);viewFree=true;lastInput=performance.now();renderer.shadowMap.needsUpdate=true;return true;}finally{stage2CameraInternal=false;}
}
window.ep07.previewStage2Contact=function(shot='receiver',face='B'){
 if(!stage2Allowed()||!['receiver','sender','sender-context','approach'].includes(shot)||!['A','B'].includes(face)||!EP07Stage2Blocking.handoffCamera(face,shot))return false;
 playing=false;stopEquipment(true);clearEvidencePlayback();peopleOn=true;figureGroup.visible=true;$('figures').classList.add('active');
 // Director stills only: the actual authored pre-capture key and both
 // actual grip poses happen before 194s. Recipient close can continue hold.
 game.seek(shot==='receiver'?196.5:shot==='approach'?192:193.4,{replay:true});state=readState();stage2Preview=true;stage2Face=face;stage2Follow=false;stage2Shot='contact-'+shot;syncWorld(state,performance.now()/1000);const ok=stage2CameraPose(face,shot);refresh();
 toast(shot==='approach'?'导演真实缓坡路线：程希下观察垫绕至实际接收握柄，不计分。':shot==='receiver'?'导演实际接收面握柄：钥匙在封闭传送装置，不伪造同窗共握。':shot==='sender-context'?'导演原周发送台脸部反应；同一实物随后插槽。':'导演发件台真实双手与插槽：原钥仅在受理前可见，不计分。');return ok;
};
function stage2DirectorBeat(s){if(!stage2Preview||!stage2Follow||!stage2Allowed())return;let t=s.elapsed??0;if(t<(stage2Face==='B'?190.65:192.35))return;
 const next=t>=200.2?'clip':t>=194?'receipt':t>=193.25?'sender':stage2Face==='B'?'approach':'receiver';if(next===stage2Shot)return;
 if(next!=='clip'){const face=next==='receiver'?stage2Face:'B';stage2CameraPose(face,next==='sender'?'sender':next==='approach'?'approach':'receiver');stage2Shot=next;return;}
 stage2CameraInternal=true;try{const basis=st[1].mg;basis.updateWorldMatrix(true,false);if(mode!=='lower')changeMode('lower',true);camKey='darkbox';const e=V(-1.70,-3.60,4.30),q=V(-2.511632,-3.276840,5.089742);
 cam.position.copy(basis.localToWorld(e));target.copy(basis.localToWorld(q));cam.up.set(0,-1,0);cam.fov=36;cam.updateProjectionMatrix();cam.lookAt(target);viewFree=true;stage2Shot='clip';lastInput=performance.now();renderer.shadowMap.needsUpdate=true;}finally{stage2CameraInternal=false;}
}
window.ep07.stage2DirectorState=()=>sessionKind==='director'?{active:stage2Preview,face:stage2Face,follow:stage2Follow,shot:stage2Shot}:null;

// Explicit independent evidence shots. No score, identity adjudication or
// fabricated removal/retrieval: the collection cut starts with the actual
// original Aye's two slippers already placed, then the lower native Zhou cuff.
let stage3Preview=null;
const stage3Allowed=()=>sessionKind==='director'&&automatic&&version==='text'&&selected===3&&!window.ep07?.walk?.active&&!window.ep07?.islandWalk?.active;
function stopStage3Preview(){const q=st[2]?.m?.stage3Evidence;if(stage3Preview){q?.restorePair({resetShot:true});q?.clearCuff();}stage3Preview=null;}
function drawStage3Preview(s,current,t){
 const b=stage3Preview,q=st[2]?.m?.stage3Evidence;
 if(!b)return;if(!stage3Allowed()||playing||!s.docked||current!==3||s.visit!==1||Math.abs(s.elapsed-b.at)>.001){stopStage3Preview();return;}
 if(!q?.stage?.ready)return;
 const prev=b.clock;b.clock=Math.min(4,b.clock+Math.max(0,Math.min(.09,t-b.last)));b.last=t;
 if(b.beat==='shoes'){
   // Hinge fall obeys its actual local gravity duration after the release.
   const tau=b.clock,fall=Math.max(.1,q.collectionFallSeconds),end=1.35+fall,p=tau<.55?0:tau<1.35?.42*(tau-.55)/.80:tau<end?.42+.48*(tau-1.35)/fall:Math.min(1,.9+.1*(tau-end)/.22);
   b.result=q.setCollection(p);
 }else{
   // Receiving rule selects the real layer; no fixed truth==lower convention.
   const zhou=ppl.find(g=>g.name===b.zhou),basis=st[2].mg;
   if(!zhou)return;basis.updateWorldMatrix(true,false);
   const foot=basis.localToWorld(V(.70,-2.432,8.776666666666667)),grip=basis.localToWorld(V(1.35,-3.6,9.026666666666667));
   const qYaw=basis.getWorldQuaternion(new T.Quaternion()),dir=V(1,0,0).applyQuaternion(qYaw);
   castFactory.update(zhou,{position:foot,layer:'lower',yaw:Math.atan2(dir.x,dir.z),kind:'hold',hand:'L',handTargetWorld:grip,force:true,time:b.at+b.clock,visible:peopleOn});
   q.previewDrips({director:true,elapsed:b.at+b.clock});
   b.result=q.wetSleeve(zhou,{director:true,elapsed:b.at+b.clock,previousElapsed:b.at+prev,obstacles:[ship]});
 }
 if(b.clock<4){lastInput=performance.now();renderer.shadowMap.needsUpdate=true;}
}
window.ep07.previewStage3Evidence=function(beat='shoes'){
 if(!stage3Allowed()||!['shoes','sleeve'].includes(beat))return false;
 playing=false;stopEquipment(true);clearEvidencePlayback();loadStation(3);peopleOn=true;figureGroup.visible=true;$('figures').classList.add('active');
 game.seek(370,{replay:true});state=readState();changeMode('lower',true);syncWorld(state,performance.now()/1000);
 const q=st[2].m.stage3Evidence,aye=ppl.find(g=>g.name==='orig:aye');if(!q?.stage?.ready||!aye||state.recipient!=='zhou')return false;
 const zhou=(state.correctRoute==='down'?'orig:':'mirror:')+'zhou';
 if(beat==='shoes'){const bind=q.bindPair([{actor:aye,side:'L'},{actor:aye,side:'R'}]);if(!bind.ok)return false;const placed=q.setPlacedShot({director:true,initialShot:true});if(!placed.ok)return false;}
 stage3Preview={beat,at:state.elapsed,zhou,clock:0,last:performance.now()/1000,result:null};
 const basis=st[2].mg,e=beat==='shoes'?V(-3.6,-4.9,20):V(2.8,-4.2,8.8),aim=beat==='shoes'?V(-1.7,-2.94,21.5):V(1.0,-3.4,8.95);basis.updateWorldMatrix(true,false);
 cam.position.copy(basis.localToWorld(e));target.copy(basis.localToWorld(aim));cam.up.set(0,-1,0);cam.fov=beat==='shoes'?42:48;camKey='detail';cam.updateProjectionMatrix();cam.lookAt(target);viewFree=true;lastInput=performance.now();renderer.shadowMap.needsUpdate=true;
 $('play').textContent='▶ 剧情演示';refresh();toast(beat==='shoes'?'导演独立物证：同一原阿野双鞋已放湿台，翻落入两筐；不模拟脱鞋人或计分':'导演独立物证：依据本班接收层确定下层周，实际水滴撞袖；不计分');return true;
};
window.ep07.stage3EvidenceState=()=>sessionKind==='director'&&stage3Preview?{...stage3Preview}:null;
// Independent cabin contact check: original phone and actual resident Zhou
// only when she occupies this candidate cabin in the present berth. No
// conversation, clues, calls, score, identity inference, or invented ear shot.
let cabinPhonePreview=null;
function cabinPhoneAllowed(s=readState()){return sessionKind==='director'&&automatic&&!playing&&s?.docked&&selected===getStation(s)&&mode!=='section'&&s.sender!=='zhou'&&s.recipient!=='zhou'&&!window.ep07?.walk?.active&&!window.ep07?.islandWalk?.active;}
function stopCabinPhonePreview(){const b=cabinPhonePreview;if(!b)return;shipObj.animation.phonePose(b.face,1,0,0);cabinPhonePreview=null;lastInput=performance.now();}
function drawCabinPhonePreview(s,current,t){
 const b=cabinPhonePreview;if(!b)return;
 if(!cabinPhoneAllowed(s)||camKey!=='cabin'||mode!==b.mode||current!==b.station||Math.abs(s.elapsed-b.at)>.001){stopCabinPhonePreview();return;}
 b.clock=Math.min(5.3,b.clock+Math.min(.085,Math.max(0,t-b.last)));b.last=t;const u=b.clock,ease=v=>{v=Math.max(0,Math.min(1,v));return v*v*(3-2*v);},yaw=ship.rotation.y+Math.PI*.5-.4;
 const foot=ship.localToWorld(b.spawn.clone().lerp(b.stance,u<1?ease(u):u>4.3?1-ease((u-4.3)/1):1)),lo=b.mode==='lower',actor=b.actor;
 if(u<1||u>4.3){
   const dir=b.stance.clone().sub(b.spawn);if(u>4.3)dir.negate();const walkingYaw=ship.rotation.y+Math.atan2(dir.x,dir.z),blend=u<1?ease((u-.65)/.35):1-ease((u-4.3)/.28),yy=walkingYaw+Math.atan2(Math.sin(yaw-walkingYaw),Math.cos(yaw-walkingYaw))*blend;
   castFactory.update(actor,{position:foot,layer:lo?'lower':'upper',yaw:yy,kind:'walk',time:u,moving:true,force:true,visible:peopleOn});
 }else{
   const p=u<1.5?0:u<2.35?ease((u-1.5)/.85):u<2.9?1:u<3.75?1-ease((u-2.9)/.85):0,amount=u<1.5?ease((u-1)/.5):u>3.75?1-ease((u-3.75)/.55):1;
   if(b.progress!==p){shipObj.animation.phonePose(b.face,1,p,0);b.progress=p;}
   b.phone.updateWorldMatrix(true,true);const grip=b.phone.getObjectByName('phone.handset_grip').getWorldPosition(V());
   castFactory.update(actor,{position:foot,layer:lo?'lower':'upper',yaw,kind:'hold',hand:b.hand,handTargetWorld:grip,amount,force:true,time:u,visible:peopleOn});
   b.handError=castFactory.contactError(actor,grip,b.hand);
 }
 b.phase=u<1?'approach':u<1.5?'reach':u<2.35?'pull':u<2.9?'held':u<3.75?'replace':u<4.3?'release':'walk-back';
 if(u>=5.3){stopCabinPhonePreview();return;}lastInput=performance.now();renderer.shadowMap.needsUpdate=true;
}
window.ep07.previewCabinPhone=()=>{
 if(!cabinPhoneAllowed()){toast('本班周之之正在交付/接收或当前非静止导演勘景，不能调离真实站位。');return false;}
 stopEquipment(true);clearEvidencePlayback();const s=readState(),lo=mode==='lower',face=lo?'B':'A',phone=shipObj.animation.candidatePhones[face]?.[1],actor=ppl.find(a=>a.name===(lo?'mirror:zhou':'orig:zhou'));if(!phone||!actor||!window.EP07FreeShipNav)return false;
 peopleOn=true;figureGroup.visible=true;$('figures').classList.add('active');ship.updateMatrixWorld(true);
 const spawn=V(...shipObj.anchors[lo?'candidateLower':'candidateUpper'][1]),stance=ship.worldToLocal(phone.getObjectByName('phone.operator_stand').getWorldPosition(V())).add(V(-.12,0,.16));
 const nav=EP07FreeShipNav.create(T,shipObj,face,{darkboxes});if(!nav.spawn(spawn.x,spawn.z).ok)return false;
 for(let k=1;k<=40;k++){const q=spawn.clone().lerp(stance,k/40),r=V(...nav.position);if(!nav.move(q.x-r.x,q.z-r.z).ok){toast('当前实际候验室有遮挡，停止导演接触检查。');return false;}}
 cabinPhonePreview={face,mode,station:selected,at:s.elapsed,actor,phone,spawn,stance,hand:lo?'R':'L',clock:0,last:performance.now()/1000,progress:-1,phase:'approach',handError:null};
 setCamera('cabin');lastInput=performance.now();refresh();toast('导演检查：周之之沿本候验室真实动线握取同一听筒、拉出并归位。不演未通过碰撞检查的贴耳动作，不计分。');return true;
};
window.ep07.cabinPhoneState=()=>sessionKind==='director'&&cabinPhonePreview?{phase:cabinPhonePreview.phase,clock:cabinPhonePreview.clock,face:cabinPhonePreview.face,identity:cabinPhonePreview.actor.name,handError:cabinPhonePreview.handError,progress:cabinPhonePreview.progress}:null;
function stepInspection(dt){if(inspectionDirector?.active){inspectionDirector.update(dt);lastInput=performance.now();}}

let eventIdentity='',visualStart=0,departureVisualStart=null;function syncWorld(s,t){let p=shipPos(s);ship.position.set(p.x,0,p.z);ship.rotation.y=p.yaw;shipFrame.position.copy(ship.position);shipFrame.rotation.copy(ship.rotation);if(camKey==='terminal'&&version==='text'&&!viewFree&&!window.ep07?.walk?.active&&!window.ep07?.islandWalk?.active)applyTerminalCamera();const current=getStation(s),elapsed=s.elapsed??0;inspectionCarrier?.setVariant(s.variant==='text');if(stage2Preview&&(!stage2Allowed()||current!==2||s.visit!==1||elapsed<180||elapsed>200.8+.001))stopStage2Preview();for(const q of waistClips)q.group.visible=stage2Preview&&stage2Allowed()&&current===2&&s.variant==='text';const localT=elapsed-Math.floor(elapsed/180)*180;const solved=s.solved||[],end=Array.isArray(solved)&&solved.filter(Boolean).length>=6;whiteBoat.visible=s.variant==='v3'&&elapsed>=1620&&(!s.failed||s.whiteShipDeparted);shipObj.animation?.setReturnGate?.(s.variant==='v3'&&!!s.whiteShipReady&&elapsed<1800);shipObj.animation?.setTerminalState?.(s);
boardRoute.visible=routeOn&&!!s.whiteShipReady&&elapsed<1800;if(whiteBoat.visible){let approach=Math.max(0,Math.min(1,(elapsed-1620)/24));if(s.whiteShipDeparted&&departureVisualStart===null)departureVisualStart=t;if(!s.whiteShipDeparted)departureVisualStart=null;let d=departureVisualStart===null?0:Math.min(1,(t-departureVisualStart)/12),depart=28*d*d*(3-2*d);whiteBoat.position.copy(V(-35*(1-approach)+depart,0,whiteDockZ-7*(1-approach)-depart*.15).applyAxisAngle(V(0,1,0),p.yaw).add(ship.position));whiteBoat.rotation.y=p.yaw;whiteObj.animation?.setGangwayVisible?.(!!s.whiteShipReady&&elapsed<1800);whiteObj.animation?.setBoardingDoor?.(!!s.whiteShipReady&&elapsed<1800)}
for(let j=0;j<6;j++){let a=st[j];if(!a.loaded)continue;a.mg.visible=(j+1===current||j+1===selected)&&camKey!=='overview';if(a.guides)a.guides.visible=routeOn&&j+1===selected&&j+1===current&&!!s.docked;let active=j+1===current&&!!s.docked;a.mooring?.update(active,localT);a.m.passenger?.setAuthorized?.(automatic&&active&&!window.ep07?.walk?.active); if(!active&&a.mInactive&&!a.m.mirrorEgress?.needsUpdate?.(s)){continue}a.mInactive=!active;let rt=s.correctRoute||'down',route=rt==='up'?'upper':'lower',selectedRoute=s.selectedRoute==='up'?'upper':s.selectedRoute==='down'?'lower':null;let activeLock=(s.locks||[])[j]||0;let originalEvents=(s.events||[]).filter(e=>(e.side||'original')==='original'),event=originalEvents.at(-1),eventT=event?.time??event?.t??-100,eventName=String(event?.type||event?.kind||''),identity=String(eventT)+'|'+eventName+'|'+String(event?.station??'')+'|'+originalEvents.length;if(active&&identity!==eventIdentity){eventIdentity=identity;visualStart=t}let keyP=window.ep07?.walk?.active?(window.ep07.captureVisual||0):0,pending=s.pending?.find(q=>(q.side||'original')==='original');if(active&&pending)keyP=Math.max(.15,Math.min(1,1-(pending.confirmAt-elapsed)/Math.max(1,pending.confirmAt-(pending.acceptedAt??pending.startedAt??pending.time??elapsed))));else if(active&&eventT>=elapsed-2&&eventName.match(/submit|correct|accept|reject|success|wrong|pending|pass|key_/i)){let v=Math.max(0,Math.min(1,(t-visualStart)/1.5));keyP=eventName.match(/wrong|reject/i)?(v<.45?v/.45:(1-v)/.55):v;}a.m.update?.({...s,directorCutaway:automatic&&mode==="section"&&!window.ep07?.walk?.active,activeStation:current,station:current,dockProgress:active?Math.min(1,localT/1.4,(30-localT)/1.3):0,route,selected:selectedRoute,locked:activeLock>elapsed,solved:Array.isArray(s.solved)?s.solved[j]:false,keyProgress:keyP,evidence:active&&(j!==0||s.visit===2)?Math.min(1,Math.max(0,(localT-5)/8)):0,active},t)}
let cur=st[current-1];shipObj.animation?.setPassengerGate?.(!!cur?.m?.passenger?.active?.()&&automatic&&!window.ep07?.walk?.active);if(cur.loaded){
 // Director staging only. Runtime true contact is handled by walkActors below.
 // The original/mirror use identical costume/face meshes, never color-coded by truth.
 const activeVisible=peopleOn&&!window.ep07?.walk?.active;
 const k4=s.keys?.find(k=>k.id==='K4'),releaseBeat=automatic&&activeVisible&&s.variant==='text'&&current===4&&s.visit===2&&elapsed>=1620&&elapsed<=1624&&k4?.holder==='lin'&&k4.status==='held';
 if(!releaseBeat)restoreDirectorK4();
 const pendingSide=side=>game.isPending(side,current);
 const event=(s.events||[]).at(-1),recent=(kind,side)=>event?.type===kind&&(event.side||'original')===side&&event.station===current&&elapsed-(event.time??-999)<1.5;
 const contactSide=side=>s.docked&&(pendingSide(side)||recent('submit',side));
 for(let i=0;i<ppl.length;i++){
  let mirror=i>=6,g=ppl[i],k=i%6,role=EP07Game.PLAYERS[k]?.id,side=mirror?'mirror':'original',receiving=s.docked&&role===s.recipient,sending=s.docked&&role===s.sender;
  let lo=receiving?(mirror?s.correctRoute==='up':s.correctRoute==='down'):sending?(game.senderWindowLayer(side,current,s.visit)==='lower'):mirror,y=lo?-2.45:1.25,room=(lo?shipObj.anchors?.candidateLower:shipObj.anchors?.candidateUpper)?.[k];
  if(stage2Allowed()&&stage2Preview&&current===2&&s.variant==='text'&&window.EP07Stage2Blocking){
    let clip=waistClips.find(q=>{let o=q.group;while(o&&o!==g)o=o.parent;return o===g;});
    const pose=EP07Stage2Blocking.apply(T,castFactory,g,cur.mg,clip||null,{director:true,variant:'text',station:2,visit:s.visit,elapsed,visible:activeVisible,shipBasis:ship});if(pose){if(g.name==='orig:zhou'&&!stage2K2AtActualSlot(s,g,pose))restoreDirectorK2();continue;}
  }
  let x=room?.[0]??(-6+k*1.4),z=room?.[2]??(k<3?-1.4:1.4),yaw=p.yaw+(z>shipOffset?Math.PI:0),target=null;
  let localFoot=V(x,y,z),w=localFoot.clone().applyAxisAngle(V(0,1,0),p.yaw).add(ship.position);
  if(receiving){
   const layer=lo?'lower':'upper',route=lo?'down':'up';
   // Actual selected physical circuit, not whether this recipient is real or
   // mirror. In particular a wrong original submission contacts mirror Chen.
   const taking=['original','mirror'].find(w=>contactSide(w)&&(s.selections?.[w]?.route||(w==='original'?s.selectedRoute:null))===route);
   const physical=game.physicalWindowCircuit(taking||side,current,s.visit)==='mirror'?'Mirror':'Original';
   const anchor=cur.m?.anchors?.[layer+physical+'Grip'];
   if(anchor){const q=anchor.getWorldPosition(V(0,0,0)),qLocal=ship.worldToLocal(q.clone());localFoot.set(taking?qLocal.x:0,y,qLocal.z+.44);w=ship.localToWorld(localFoot.clone());}
   else{localFoot.set(0,y,7.55);w=ship.localToWorld(localFoot.clone());}
   yaw=p.yaw+Math.PI;
   if(anchor&&taking)target=anchor.getWorldPosition(V(0,0,0));
  }else if(sending){
   // Stand on the original darkbox operator side, using its actual transform
   // and near independent handle, not the old unrelated handoff-wall coordinate.
   const d=darkboxes[lo?1:0];
   if(d?.group){w=d.group.localToWorld(V(0,0,.67));localFoot=ship.worldToLocal(w.clone());const q=d.group.localToWorld(V(0,0,0));yaw=Math.atan2(q.x-w.x,q.z-w.z);if(contactSide(side)){const hand=d.parts?.handles?.[1]?.getObjectByName('grip_1');if(hand)target=hand.getWorldPosition(V(0,0,0));}}
  }
  let dual=null;
  if(releaseBeat&&!mirror&&role==='lin'){
   const d=darkboxes[0];d.parts.setLadderRelease?.((elapsed-1620)/4);d.group.updateWorldMatrix(true,true);
   lo=false;w=d.parts.releaseStance.getWorldPosition(V(0,0,0));localFoot=ship.worldToLocal(w.clone());
   const face=d.group.getWorldQuaternion(new T.Quaternion());
   const gaz=V(Math.sin(2.92),0,Math.cos(2.92)).applyQuaternion(face);yaw=Math.atan2(gaz.x,gaz.z);
   dual={L:d.parts.ladderRelease.getWorldPosition(V(0,0,0)),R:d.parts.releaseKeyHold.getWorldPosition(V(0,0,0))};target=null;
  }
  let boarded=!mirror&&s.boarded?.includes(role),crossed=!mirror&&s.variant==='text'&&s.crossed?.includes(role);
  if(boarded&&whiteBoat.visible){localFoot=V(-4+k*1.38,1.25,0);w=whiteBoat.localToWorld(localFoot.clone());lo=false;yaw=whiteBoat.rotation.y;target=null;}
  castFactory.update(g,{position:w,yaw,layer:lo?'lower':'upper',motionPosition:localFoot,motionFrame:boarded?'return':'ship',kind:dual||target?'hold':'idle',hand:'R',handTargetWorld:target,handTargetsWorld:dual,faceTarget:!!target,time:dual?elapsed:t,force:!!dual,visible:activeVisible&&!crossed});
  if(dual){const key=tableKeys.find(k=>k.userData.keyIndex===4);if(key)directorHoldK4(key,castFactory.native(g));}
 }
}
drawCabinPhonePreview(s,current,t);drawStage3Preview(s,current,t);drawStage5Preview(s,current,t);if(paperDirector?.active)paperDirector.applyPose();if(inspectionLin){inspectionLinState=inspectionLin.apply({allowed:sessionKind==='director'&&automatic&&version==='text'&&selected===6&&current===6&&s.docked&&!playing&&!walker?.active&&!window.ep07?.islandWalk?.active,phase:inspectionDirector?.inspect().phase,dt:Math.min(.1,Math.max(0,t-lastLinFrame)),visible:peopleOn});lastLinFrame=t;if(inspectionLinState?.active&&inspectionLinState.stand<1){lastInput=performance.now();renderer.shadowMap.needsUpdate=true;}}
 const scanAuthorized=automatic&&elapsed===0&&!window.ep07?.walk?.active&&!window.ep07?.islandWalk?.active;
 if(!scanAuthorized)scanIndex=null;
 preflight?.update({station:current,pregame:elapsed===0,director:automatic&&!window.ep07?.walk?.active&&!window.ep07?.islandWalk?.active,complete:!!s.complete&&s.variant==='text',showPrediction:predictionPreview,activeScan:scanIndex!==null&&scanAuthorized});
 if(scanIndex!==null&&scanAuthorized)preflight?.scan(scanIndex,{authorized:true,playerActive:false,time:t});
 for(let k of tableKeys)k.visible=k===directorHeldK4||k===directorK2?.key||(camKey==='keys'&&automatic)||(s.elapsed??0)===0;figureGroup.visible=peopleOn&&!window.ep07?.walk?.active&&!window.ep07?.islandWalk?.active;// Cap active local practicals at six on the relevant face. Their fixtures remain visible; selection depends on physical distance, not the shot name.
const localEye=ship.worldToLocal(cam.position.clone()),faceSign=mode==='lower'?-1:1,nearLights=cabinLights.filter(l=>l.sign===faceSign||mode==='section').sort((a,b)=>a.light.position.distanceToSquared(localEye)-b.light.position.distanceToSquared(localEye)).slice(0,6);const lightSet=new Set(nearLights);for(let l of cabinLights)l.light.visible=lightSet.has(l);for(let i=0;i<darkboxes.length;i++){let ob=darkboxes[i],physicalLayer=i===0?'upper':'lower',side=game.senderWindowLayer('original',current,s.visit)===physicalLayer?'original':'mirror',sel=s.selections?.[side]?.route??null,lock=game.windowLockRemaining(side,current)>0,pending=game.isPending(side,current),recorded=(s.events||[]).findLast(e=>e.type==='record'&&e.station===current&&(e.side||'original')===side),recordActive=!!recorded&&s.docked&&elapsed-recorded.time>=0&&elapsed-recorded.time<=.7;
  // The lower mirrored sender desk is private. Render its own retained record, selection and locking.
  let phase=lock?'locked':pending?'processing':side==='original'&&s.solved?.[current-1]?'sealed':s.docked?'docked':'sailing';
  ob.group.visible=true;ob.update?.({...s,phase,windowSide:side,selectedRoute:sel,locked:lock,recordActive},t);
 }let transferRows=(game.pending||[]).filter(q=>q.station===current).map(q=>({side:game.physicalWindowCircuit(q.side||'original',current,s.visit),logicalSide:q.side||'original',route:q.route,progress:Math.max(.02,Math.min(.98,1-(q.confirmAt-elapsed)/Math.max(1,q.confirmAt-(q.acceptedAt??q.startedAt??q.time??elapsed))))}));
 centralTransfer?.update({inspection:automatic&&mode==='section'&&!window.ep07?.walk?.active&&!window.ep07?.islandWalk?.active,playerActive:!!window.ep07?.walk?.active||!!window.ep07?.islandWalk?.active,docked:!!s.docked,station:current,transfers:transferRows});
 phoneBatches?.update(cam,!!window.ep07?.walk?.active||!!window.ep07?.islandWalk?.active);if(performance.now()-lastLocalBatchCheck>750){lastLocalBatchCheck=performance.now();fixedLocalBatch?.update();for(const q of st)q.passengerLocalBatch?.update();}if(!farStatic&&window.ep07?.photoReady&&window.installEP07FarStatic)farStatic=installEP07FarStatic(T,shipObj);farStatic?.update(cam,!!window.ep07?.walk?.active||!!window.ep07?.islandWalk?.active);for(let a of st)if(a.loaded)a.farMechanism?.update(cam,!!window.ep07?.walk?.active||!!window.ep07?.islandWalk?.active);
 backdrop.userData.setViewerSide?.(cam.position.y,mode==='section'||dive?.phase==='cross');ctx.reflectionMotion=!!(playing||dive);water.setWake?.(hullFrame.getWorldPosition(V(0,0,0)),V(1,0,0).applyAxisAngle(V(0,1,0),p.yaw),EP07VoyageView.speed(elapsed,s.variant,R),shipLength,shipBeam);water.update?.(t,cam,dive?.phase==='cross'?'transit':mode);
}
$('tabLook').onclick=()=>{$('lookPanel').classList.remove('hide');$('gamePanel').classList.add('hide');$('tabLook').classList.add('active');$('tabRule').classList.remove('active')};$('tabRule').onclick=()=>{$('lookPanel').classList.add('hide');$('gamePanel').classList.remove('hide');$('tabRule').classList.add('active');$('tabLook').classList.remove('active')};$('overview').onclick=()=>{if(window.ep07?.walk?.active||window.ep07?.islandWalk?.active){toast('退出实走后查看总览');return}gradualOverview()};$('reset').onclick=()=>setCamera(camKey);$('interior').onclick=()=>setCamera('corridor');for(let b of document.querySelectorAll('[data-cam]'))b.onclick=()=>{if(window.ep07?.islandWalk?.active){window.ep07.walkToCamera(b.dataset.cam);return}if(window.ep07?.walk?.active){toast('退出规则实走后切换摄影机');return}if(b.dataset.cam==='cabin'&&camKey==='cabin'&&!cabinPhonePreview&&cabinPhoneAllowed()){window.ep07.previewCabinPhone();return;}if(b.dataset.cam==='terminal'&&version==='text'&&camKey==='terminal'&&!viewFree){window.ep07.setTerminalFraming(terminalFraming==='wide'?'slots':'wide');return;}if(b.dataset.cam==='terminal'&&automatic){game.seek(1668,{replay:true});selected=4;loadStation(4);state=readState();if(mode!=='upper')changeMode('upper');refresh()}if(b.dataset.cam==='passenger'&&camKey!=='passenger')passengerView='towardShore';if(b.dataset.cam==='overview')gradualOverview();else {setCamera(b.dataset.cam);if(b.dataset.cam==='cabin'&&cabinPhoneAllowed())toast('再次点击独立候验室，可检查原电话握取与归位。')}};for(let b of document.querySelectorAll('[data-mode]'))b.onclick=()=>window.ep07?.islandWalk?.active?window.ep07.walkToFace(b.dataset.mode):changeMode(b.dataset.mode);
function syncMirrorSide(side){mode=side;for(let b of document.querySelectorAll('[data-mode]'))b.classList.toggle('active',b.dataset.mode===mode);shipObj.animation?.setCutaway?.('none');water.setMode?.(mode);}
function resetMirrorButton(){const b=$('dive');if(b){b.textContent='连续穿水';b.classList.remove('active');b.removeAttribute('aria-pressed');}}
function cancelMirrorTour(){if(!dive)return false;dive=null;syncMirrorSide(cam.position.y<0?'lower':'upper');resetMirrorButton();lastInput=performance.now();return true;}
function startMirrorTour(){
 if(sessionKind==='formal'){toast('正式试炼无摄影机换层；仅按角色实际路线行动。');return false;}
 if(dive){cancelMirrorTour();toast('穿水演示已停在当前实体空间；可自由勘景。');return false;}
 if(walker?.active||window.ep07?.islandWalk?.active){toast('退出实走后可进行穿水勘景');return false;}
 const s=readState();if(!s.docked||selected!==getStation(s)){toast('连续穿水需要当前真实靠泊船位；请先选择对应靠泊机位。');return false;}
 if(!window.EP07MirrorTour){toast('穿水摄影路径未加载。');return false;}
 // The selected station state may change before the next RAF; synchronize the physical ship at the unchanged clock before calculating the camera path.
 state=s;syncWorld(state,performance.now()/1000);ship.updateMatrixWorld(true);
 // Freeze only game evolution, never replace or reset the current game state.
 const plan=EP07MirrorTour.create(T,{camera:cam,ship:hullFrame,mode,target,waterCamPath:window.waterCamPath,length:shipLength,beam:shipBeam,shoreZ:20-shipOffset,aimZ:7-shipOffset});
 if(!plan.ok){toast(plan.reason);return false;}
 playing=false;$('play').textContent=automatic?'▶ 剧情演示':'▶ 推进时间';
 dive={plan,time:0,lastNow:null,phase:plan.approach>0?'approach':'cross',station:getStation(s),elapsed:s.elapsed??s.time??0};viewFree=true;
 $('dive').textContent='停止穿水';$('dive').setAttribute('aria-pressed','true');$('dive').classList.add('active');
 toast((plan.reverse?'倒面回到水上':'水上进入倒面')+' · 连续摄影 · 游戏时钟暂停');
 return true;
}
function applyMirrorFrame(now){if(!dive)return;const s=readState();if(getStation(s)!==dive.station||(s.elapsed??s.time??0)!==dive.elapsed){cancelMirrorTour();return;}
 const p=EP07MirrorTour.advance(dive,now);dive.phase=p.phase;cam.position.copy(p.position);cam.quaternion.copy(p.quaternion);cam.up.copy(p.up);target.copy(p.target);if(Math.abs(cam.fov-p.fov)>1e-4){cam.fov=p.fov;cam.updateProjectionMatrix();}
 const side=cam.position.y<0?'lower':'upper';if(mode!==side)syncMirrorSide(side);
 if(p.phase==='complete'){dive=null;syncMirrorSide(p.mode);resetMirrorButton();lastInput=now;toast('已抵达真实'+(mode==='lower'?'倒面':'水上')+'；再次触发可连续返程。');}
}
$('dive').onclick=startMirrorTour;
window.ep07.startMirrorTour=startMirrorTour;window.ep07.cancelMirrorTour=cancelMirrorTour;window.ep07.mirrorTourState=()=>dive?{active:true,time:dive.time,duration:dive.plan.total,phase:dive.phase,from:dive.plan.reverse?'lower':'upper',physicalSide:cam.position.y<0?'lower':'upper'}:{active:false,physicalSide:mode};
$('play').onclick=()=>{if(window.ep07?.islandWalk?.active){toast('退出普通步行后再播放剧情');return;}cancelMirrorTour();if(automatic&&!playing){if(stage2Preview&&(readState().elapsed??0)<200.8-.001){stopStage5Preview();paperDirector?.stop();inspectionDirector?.reset();inspectionCarrier?.reset();}else clearEvidencePlayback();}game.setAuto?.(automatic);if(sessionKind==='formal'&&playing)formalActionAllowed();playing=!playing;if(sessionKind==='formal')last=Math.max(last,performance.now());$('play').textContent=playing?'Ⅱ 暂停':automatic?'▶ 剧情演示':'▶ 推进时间';refresh()};$('manual').onclick=()=>{enterScope(sessionKind==='director'?'formal':'director');loadStation(selected);setCamera('dock');toast(automatic?'回到独立导演历史':'恢复独立正式规则历史；继续原有钥匙与录音');refresh()};$('timeline').oninput=e=>{let tv=+e.target.value,old=state.elapsed??0;if(window.ep07?.islandWalk?.active){$('timeline').value=old;toast('退出普通步行后再拖动时间轴');return;}cancelMirrorTour();playing=false;if(!automatic){toast('实走试炼不使用时间轴跳转；请进入试玩。');$('timeline').value=old;return}if(stage2Preview&&tv>=180&&tv<=200.8){stage2Follow=false;}else clearEvidencePlayback();game.seek(tv,{replay:true});state=readState();let id=getStation(state);if(id!==selected){selected=id;loadStation(id);setCamera('dock')}refresh()};$('revisit').onclick=()=>{if(window.ep07?.walk?.active||window.ep07?.islandWalk?.active){toast('退出实走后使用导演回泊演示');return}if(!automatic){toast('回泊对照仅在自动剧情模式，手动需要实际推进时间。');return}if(selected>4){toast('在30分钟规则内五岛、六岛不再次靠泊。');return}clearEvidencePlayback();game.seek((selected-1)*180+1088,{replay:true});state=readState();setCamera('dock');refresh()};$('next').onclick=()=>{if(window.ep07?.islandWalk?.active){toast('退出普通步行后再推进靠泊班次');return;}clearEvidencePlayback();let t=state.elapsed??0;let nextT=Math.min(1800,180*(Math.floor(t/180)+1));if(automatic)game.seek(nextT,{replay:true});else{if(walker?.active){toast('先退出实走再推进靠泊班次');return}game.advance(Math.min(1800,nextT+8)-t)}selected=getStation(readState());loadStation(selected);setCamera('dock');refresh()};
function select(r){let s=readState(),id=getStation(s);try{let out=game.select(r,roles[id-1][0],$('actorSide').value);toast('选择 '+(r==='upper'?'上窗':'下窗')+(out?.ok===false?' · '+(out.message||out.reason||'未受理'):''))}catch(e){toast(e.message)}refresh()}
$('up').onclick=()=>window.ep07.walk?.select?.('up')??toast('需进入实走并到达交付台');$('down').onclick=()=>window.ep07.walk?.select?.('down')??toast('需进入实走并到达交付台');$('submit').onclick=()=>window.ep07.walk?.submit?.()??toast('请在实际交付窗完成双端操作');$('grip').onclick=()=>toast('双端各自握持，不能用单个按钮替代');$('actorSide').onchange=e=>{stopPrivateReplay();$('toast').classList.add('hide');if(sessionKind==='formal')return;if(window.ep07.walk?.active&&!window.ep07.walk.isTerminal?.()){window.ep07.walk.setSide(e.target.value);window.ep07.walk.enter('sender')}refresh()};$('record').onclick=()=>window.ep07.walk?.record?.()??toast('请到实际录音器前操作');
$('evidence').onclick=()=>{if(!automatic){toast('手动游戏不直接揭示正确路径；可用普通机位观察。');return}if(selected===2&&version==='text'){
 if(!stage2Preview){window.ep07.previewStage2('A');return;}
 if(stage2Face==='A'&&stage2Shot==='mirror'){window.ep07.previewStage2('B','context');return;}
 if(stage2Shot==='mirror-context'){window.ep07.previewStage2('B','clip');return;}
 if(stage2Shot==='mirror'&&stage2Face==='B'){window.ep07.previewStage2Contact('sender-context','B');return;}
 if(stage2Shot==='contact-sender-context'){window.ep07.previewStage2Contact('sender','B');return;}
 if(stage2Shot==='contact-sender'){window.ep07.previewStage2Contact('receiver','B');return;}
 window.ep07.previewStage2('A');return;}if(selected===3&&version==='text'){window.ep07.previewStage3Evidence(stage3Preview?.beat==='shoes'?'sleeve':'shoes');return;}if(selected===6&&version==='text'){window.ep07.previewPaper();return;}if(selected===5&&version==='text'){const beat=stage5Preview?.beat==='film'?'red':stage5Preview?.beat==='red'?'stamp':'film';window.ep07.previewStage5Evidence(beat);return;}changeMode(selected===2||selected===4?'upper':'lower');setCamera('detail');toast(hints[selected-1])};$('board').onclick=()=>{if(!$('board').disabled&&version==='text')$('walkTerminal').click();};$('listen').onclick=()=>{if(!formalSenderSeat()||sessionKind==='formal'&&!playing)return;stopPrivateReplay();let data=readState().recordings?.[0]?.[$('actorSide').value];if(!data?.waveform?.length){toast('暂无一岛留存样本。');return}try{let ac=new (window.AudioContext||window.webkitAudioContext)(),rate=ac.sampleRate,dur=1.2,n=Math.floor(rate*dur),buf=ac.createBuffer(1,n,rate),out=buf.getChannelData(0),w=data.waveform;for(let i=0;i<n;i++){let t=i/n*(w.length-1),j=Math.floor(t),f=t-j;out[i]=.38*(w[j]*(1-f)+(w[Math.min(w.length-1,j+1)]||0)*f)}let src=ac.createBufferSource();src.buffer=buf;src.connect(ac.destination);activePrivateReplay={src,ac};src.start();src.onended=()=>{if(activePrivateReplay?.src===src)activePrivateReplay=null;ac.close();};toast('回放留存机关拟音（不是演员对白）。')}catch(e){toast('音频播放不可用：'+e.message)}};
$('retry').onclick=()=>{if(walker?.active)walker.exit();if(window.ep07?.islandWalk?.active)window.ep07.islandWalk.exit();stopEquipment(true);clearEvidencePlayback();game.reset({auto:automatic,variant:version});state=readState();selected=1;loadStation(1);setCamera('dock');refresh()};$('route').onclick=()=>{if(sessionKind==='formal'){toast('正式试炼不显示内部路径标记');return;}routeOn=!routeOn;routeLayer.visible=routeOn;$('route').classList.toggle('active',routeOn)};$('figures').onclick=()=>{peopleOn=!peopleOn;figureGroup.visible=peopleOn;$('figures').classList.toggle('active',peopleOn)};$('quality').onchange=e=>{quality=e.target.value;adaptiveScale=1;resize();renderer.shadowMap.enabled=quality!=='fast';renderer.shadowMap.needsUpdate=true;ctx.waterOptions.reflectionScale=quality==='fast'?.43:quality==='high'?.90:.65;ctx.waterOptions.maxReflection=quality==='fast'?480:quality==='high'?1280:960;water.setReflection?.(true)};$('collapse').onclick=()=>{document.body.classList.remove('panelOpen');document.body.classList.add('collapsed');resize()};$('unfold').onclick=()=>{if(innerWidth<=720){document.body.classList.toggle('panelOpen');document.body.classList.remove('collapsed')}else document.body.classList.remove('collapsed');resize()};$('clean').onclick=()=>{document.body.classList.toggle('clean');$('clean').classList.toggle('active',document.body.classList.contains('clean'));lastInput=performance.now()};let hdrHandle=null;$('hdr').onclick=()=>{if(window.ep07?.walk?.active){toast('退出实走后切换光照对照');return}try{if(hdrHandle){hdrHandle.restore();hdrHandle=null;$('hdr').classList.remove('active');toast('恢复原本的阴天导演光组')}else{hdrHandle=window.EP07HDR.apply({T,renderer,scene,sky,lightingGain:.50,skyGain:.72,directionalScale:.60,hemisphereScale:.35});$('hdr').classList.add('active');toast('已启用真实摄影HDR环境光 · 与原导演光组独立对照')}lastInput=performance.now();renderer.shadowMap.needsUpdate=true;water.setReflection?.(true)}catch(e){toast('实拍HDR不可用，保留原光组：'+e.message)}};
$('variant').onchange=e=>{stopPrivateReplay();if(walker?.active)walker.exit();if(window.ep07?.islandWalk?.active)window.ep07.islandWalk.exit();stopEquipment(true);clearEvidencePlayback();sessionStore.set(sessionKey(),game.checkpoint());version=e.target.value;let saved=sessionStore.get(sessionKey());if(saved)game.restoreCheckpoint(saved);else game.setVariant(version);game.setAuto(automatic);playing=false;state=readState();selected=getStation(state);loadStation(selected);$('board').textContent=version==='text'?'越界':'登白船';$('rules').textContent=version==='text'?'原舱本人交钥，双端握稳并推到底。每三分钟一站，靠泊30秒；离港同刻不收钥。六把钥匙齐后，归途门开放时由原六人亲自越过离场线。':'图册独立模式：双方真实握持后交钥，遵守靠泊窗口；原六人须实际抵达白船。';setCamera('dock');refresh()};// Local playable hand-off laboratory. Time may be paused explicitly while one person controls three actors.
const walkActors=new T.Group();scene.add(walkActors);let walker;
const povArms=new WeakMap();
function restorePOVArms(model){let prev=povArms.get(model);if(prev){for(const [o,v] of prev)o.visible=v;povArms.delete(model);}}
function showActualPOVArm(model){let prev=new Map();model.traverse(o=>{if(!o.isMesh)return;prev.set(o,o.visible);let own=o.userData?.jointShell===true&&o.name.endsWith('/R articulated sleeve');for(let p=o;p;p=p.parent)if(['upper arm.R','forearm.R','hand.R'].includes(p.name)){own=true;break;}if(!own)o.visible=false;});povArms.set(model,prev);}
function poses(){
 if(!walker?.active){walkActors.visible=false;return}walkActors.visible=peopleOn;let ids=new Set();
 for(let [id,a] of walker.nav.actors){ids.add(id);let model=walkActors.getObjectByName(id);if(!model){model=person(0,id);model.name=id;walkActors.add(model)}
  restorePOVArms(model);const own=walker.actor?.id===id,held=!!(own&&a.hold&&walker.nav.inReach(id,a.hold)),visible=peopleOn&&!a.exited;
  castFactory.updateFromNav(model,walker.nav,a,{time:performance.now()/1000,visible:visible&&(!own||held)});
  if(held&&visible){const grip=castFactory.navAnchorWorld(walker.nav,a.hold);if(grip&&castFactory.contactError(model,grip,'R')<.035)showActualPOVArm(model);else model.visible=false;}
 }
 for(let o of walkActors.children)if(!ids.has(o.name))o.visible=false;
}
if(window.EP07Walk?.mountProject){walker=EP07Walk.mountProject({T,shipObj,ship,st,darkboxes,game,actorProfile:id=>castFactory.profile(id),getState:readState,camera:cam,renderer,toast,loadStation,allowPrivateFeedback:()=>formalSenderSeat(),allowMirrorSeat:()=>sessionKind!=='formal',allowAction:()=>sessionKind!=='formal'||formalActionAllowed(),onRoles(list){$('walkRole').replaceChildren(...list.map(r=>{let o=document.createElement('option');o.value=r.key;o.textContent=r.label;return o}));},onEnter(a){cancelMirrorTour();playing=sessionKind==='formal';if(playing){last=performance.now();$('play').textContent='⏸ 暂停规则时钟';}lastInput=performance.now();$('walkControls').classList.remove('hide');$('walk').textContent='退出实走';$('walkNote').textContent=sessionKind==='formal'?'正式实走：1×时钟随行动，暂停时不能移动或操作。':'独立核验：可暂停定位，握持状态独立。';if(!walker?.isTerminal?.())document.querySelector('#walkRole').value='sender';},onExit(){stopPrivateReplay();playing=false;if(sessionKind==='formal')$('play').textContent='▶ 推进时间';$('walkControls').classList.add('hide');$('walk').textContent='进入实走';$('walkNote').textContent='自由勘景可穿实体；实走按门、地面、机关碰撞约束。';walkActors.visible=false;if(sessionKind==='formal')setCamera('dock',true);},onActorPose(a){const next=a.layer==='lower'?'lower':'upper';if(next!==mode)syncMirrorSide(next);else water.setMode?.(mode);poses();lastInput=performance.now();},onInput(){lastInput=performance.now()},onCapture(p,event,side='original'){(window.ep07.captureVisualBySide??={})[side]=p;if(side==='original')window.ep07.captureVisual=p;lastInput=performance.now();},onBlur(){playing=false;if(sessionKind==='formal')$('play').textContent='▶ 推进时间';},recordSample(cfg){let stn=st[cfg.station-1],a=walker.nav.actors.get(cfg.sender),src=stn?.m?.anchors?.[cfg.station===1?'looseRivet':'centralSlot'];if(!a||!src)return null;let q=src.getWorldPosition(V(0,0,0)),p=walker.nav.world(a),d=Math.hypot(q.x-p.x,q.y-p.y,q.z-p.z),gain=Math.min(1,3/Math.max(3,d)),waveform=[];for(let k=0;k<384;k++){let t=k/384*1.2,signal=0;for(let tap of [.16,.47]){let z=t-tap-d/343;if(z>=0)signal+=Math.sin(z*2*Math.PI*21)*Math.exp(-z*31)*gain}let u=t-.78-d/343;if(u>=0&&u<.19)signal+=Math.sin(u*2*Math.PI*73+Math.sin(u*39))*Math.sin(u/.19*Math.PI)*gain*.48;waveform.push(Math.round(signal*10000)/10000)}return {tag:'机关拟音样本 · 非人物录音',waveform,description:'基于本站物理声源距离的可回放拟音，仅用于记录状态和声音证据机制验证，不代替剧本演员录音。'};}});window.ep07.walk=walker;
$('walk').onclick=()=>{cancelMirrorTour();if(walker.active){walker.exit();setCamera('human');refresh();return}playing=false;if(automatic){const at=(selected-1)*180+8;enterScope('lab',{fresh:true,at,replay:false});toast('独立分站核验样板，不写入正式试炼')}else{stopEquipment(true);selected=getStation(readState());loadStation(selected)}state=readState();if(!state.docked){toast('请推进到下一靠泊班次再进入实走');return}syncWorld(state,performance.now()/1000);walker.enter('sender');$('walkRole').value='sender';$('walkNote').textContent=sessionKind==='formal'?'正式实走：发件人/候验人各自到实际握柄，可交替角色但1×时钟继续。':'独立分站实走验证：可暂停时间定位。';refresh();};
$('campaign').onclick=()=>{cancelMirrorTour();if(walker.active)walker.exit();playing=false;enterScope('formal',{fresh:true,at:0,replay:false});state=readState();selected=1;loadStation(1);syncWorld(state,performance.now()/1000);walker.enter('sender');toast('新的连续规则试炼：每站实际交付，记录、锁止及真钥状态持续保留；单人按场次切换角色。');refresh()};
$('walkTerminal').onclick=()=>{cancelMirrorTour();if(version!=='text'){toast('图册白船终局是独立版本，本版尚无实体白船实走');return}if(walker.active)walker.exit();playing=false;if(automatic){enterScope('lab',{fresh:true,at:1650,replay:true});toast('独立导演置入前史；正文归途舷门终局样板不写入正式试炼')}state=readState();selected=4;loadStation(4);syncWorld(state,performance.now()/1000);if(walker.enterTerminal?.()){let roles=walker.getRoles();if(roles.length)$('walkRole').value=roles[0].key;$('walkNote').textContent='正文归途：六名原玩家分别实走离船舷门，实际跨边界才计分；闭门不可越界。';}refresh()};
$('walkRole').onchange=e=>{stopPrivateReplay();$('toast').classList.add('hide');walker.switchRole(e.target.value);e.target.blur();refresh()};$('walkInteract').onclick=()=>walker.interact();$('walkStep').onclick=()=>{if(!walker.active||sessionKind==='formal')return;walker.update(.016);game.advance(1);state=readState();if(!state.docked&&!walker.isTerminal?.()){walker.exit();toast('30秒靠泊结束；未完成的接触不计分。')}syncWorld(state,performance.now()/1000);lastInput=performance.now();refresh()};$('walkUp').onclick=()=>walker.select('up');$('walkDown').onclick=()=>walker.select('down');$('walkSubmit').onclick=()=>walker.submit();$('walkRecord').onclick=()=>walker.record();for(let b of document.querySelectorAll('[data-move]')){b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);walker.setInput(b.dataset.move,true)};b.onpointerup=b.onpointercancel=()=>walker.setInput(b.dataset.move,false);}
}else{$('walk').disabled=true;$('walkNote').textContent='实走模块未加载。';}
// Independent island inspection; selected island may differ from the actual
// ship station. Never reset, seek or advance EP07Game from this adapter.
// Unified director walking: current native preset is the sole entry. Explicit
// scene selection may relocate to a validated foothold; WASD never teleports.
let walkOrdinaryKey='dock',walkMoving=false;
const shipViewKeys=new Set(['corridor','cabin','keys','darkbox','handoff','terminal','passenger','routechart','wristscan','vessel']);
function captureWalkView(){return {selected,mode,camKey,viewFree,playing,position:cam.position.clone(),quaternion:cam.quaternion.clone(),up:cam.up.clone(),fov:cam.fov,target:target.clone(),exposure:renderer.toneMappingExposure};}
function restoreWalkView(s){selected=s.selected;mode=s.mode;camKey=s.camKey;viewFree=s.viewFree;playing=s.playing;drag=null;fingers.clear();pinchPrev=null;cam.position.copy(s.position);cam.quaternion.copy(s.quaternion);cam.up.copy(s.up);cam.fov=s.fov;cam.updateProjectionMatrix();target.copy(s.target);renderer.toneMappingExposure=s.exposure;water.setMode?.(mode);shipObj.animation?.setCutaway?.(mode==='section'?'both':'none');for(let b of document.querySelectorAll('[data-mode]'))b.classList.toggle('active',b.dataset.mode===mode);$('play').textContent=playing?'Ⅱ 暂停':automatic?'▶ 剧情演示':'▶ 推进时间';lastInput=performance.now();renderer.shadowMap.needsUpdate=true;refresh();}
function getWalkSpec(key=camKey){
  const face=mode==='lower'?'B':'A',current=key==='islandwalk'?walkOrdinaryKey:key;let kind=shipViewKeys.has(current)?'ship':'island';
  if(viewFree&&current==='islandwalk')kind=window.ep07.islandWalkState()?.kind||kind;
  if(viewFree&&!shipViewKeys.has(current)){let q=ship.worldToLocal(cam.position.clone());if(Math.abs(q.x)<18.8&&q.z>-3&&q.z<8&&Math.abs(q.y)<6)kind='ship';}
  const p=current==='passenger'&&!viewFree?currentPassengerPose():null;if(p)kind=p.kind;
  const qEye=p?V(...p.eye):current==='passenger'&&!viewFree?ship.localToWorld(V(3.85,face==='B'?-4.11:2.91,5.38)):cam.position.clone();const qTarget=p?V(...p.target):current==='passenger'&&!viewFree?ship.localToWorld(V(3.85,face==='B'?-3.81:2.61,15.6)):target.clone();
  return {kind,station:selected,face,cameraKey:current,eye:qEye.toArray(),target:qTarget.toArray(),lookDirection:qTarget.clone().sub(qEye).normalize().toArray(),freeView:viewFree,ordinaryView:captureWalkView()};
}
function walkSpawnIsland(nav,group,spec){
 const localEye=group.worldToLocal(V(...spec.eye)),localTarget=group.worldToLocal(V(...spec.target)),p=V(localEye.x,localEye.y-1.66,localEye.z),anchors=group.userData.anchors||{},a=[];
 const push=q=>{if(Array.isArray(q)&&q.length===3&&q.every(Number.isFinite))a.push(q);else if(Array.isArray(q))q.forEach(push);else if(q&&typeof q==='object')Object.values(q).forEach(push);};
 const nominated=window.EP07WalkSpawnMap?.[spec.station]?.[spec.face]?.[spec.cameraKey],special=nominated?.position||nominated;
 // At a manually positioned camera, preserve the actual feet if the ground is
 // immediately below. Otherwise use the verified location associated with shot.
 if(nav.legal(p.x,p.y,p.z,true).ok){const hit=nav.legal(p.x,p.y,p.z,true).position;if(Math.abs(hit[1]-p.y)<.23&&Math.hypot(hit[0]-p.x,hit[2]-p.z)<.01)return nav.findSpawn(p.toArray(),[hit]);}
 if(spec.freeView&&spec.station<=2&&window.EP07ConnectedSpawn12){const r=EP07ConnectedSpawn12.nearest(spec.station,spec.face,nav,p.toArray(),{limit:96,maxDistance:14});if(r?.ok)return r;}
 if(special){push(special);const r=nav.findSpawn(special,a);if(r.ok)return r;}
 const fallback=[anchors.servicePaths,anchors.upperWalkRoutes,anchors.walkSpawns,anchors.walkDoorSpawns,anchors.buildingDoors,anchors.dock,anchors.landing,anchors.pierV8?.routeEnd,anchors.factoryStairV8?.start,anchors.factoryStairV8?.end,anchors.compactRail?.stairStart,anchors.compactRail?.stairEnd,[[0,0,20.6],[0,0,24.5],[0,.10,29]]];fallback.forEach(push);return nav.findSpawn(localTarget.toArray(),a);
}
async function relocateWalk(key,station=null,face=null){
 const iw=window.ep07?.islandWalk;if(!iw?.active||walkMoving||!iw.relocate)return false;walkMoving=true;const old=captureWalkView(),oldElapsed=readState().elapsed,oldKey=walkOrdinaryKey;
 try{
   if(station!==null&&station!==selected)selectStation(station,true);
   if(key==='terminal'&&automatic){game.seek(1668,{replay:true});state=readState();selected=4;loadStation(4);face='upper';}
   if(key==='dock-lower'){face='lower';key='dock';}else if(key==='dock'&&face===null)face='upper';
   if(face&&face!=='section'&&face!==mode){mode=face;syncMirrorSide(face);}
   if(mode==='section'){mode='upper';syncMirrorSide('upper');}
   walkOrdinaryKey=key||oldKey;setCamera(walkOrdinaryKey,true);if(station!==null)loadStation(selected);syncWorld(readState(),performance.now()/1000);
   const spec=getWalkSpec(walkOrdinaryKey),ok=await iw.relocate(spec);
   if(!ok)throw Error('目的机位暂无经过验证的真实落脚点');return true;
 }catch(e){walkOrdinaryKey=oldKey;if(automatic&&readState().elapsed!==oldElapsed){game.seek(oldElapsed,{replay:true});state=readState();}restoreWalkView(old);toast(e.message);return false;}finally{walkMoving=false;}
}
if(window.EP07IslandWalkUI&&window.EP07IslandNav){
 window.ep07.islandWalk=EP07IslandWalkUI.mount({
  T,camera:cam,canvas:renderer.domElement,Nav:EP07IslandNav,getStation:()=>selected,getMode:()=>mode,getWalkSpec,findIslandSpawn:walkSpawnIsland,
  getShipGroup(face){return (face==='B'?shipObj.lower:shipObj.upper).layer;},
  createShipNav(face,spec){const n=spec?.station||selected,a=st[n-1],passenger=automatic&&getStation(readState())===n&&a?.m?.passenger?.active?.()?a.m.passenger:null;return window.EP07FreeShipNav?.create(T,shipObj,face,{darkboxes,whiteObj,passenger,passengerFrame:a?.mg,passengerLane:passenger?.[face==='B'?'lower':'upper']});},
  getPassengerLink(selection){const n=selection?.station||selected,a=st[n-1],p=a?.m?.passenger;if(!automatic||window.ep07?.walk?.active||getStation(readState())!==n||!p?.active?.()||!shipObj.anchors.passengerGateOpen)return null;return {station:n,face:selection?.face,frame:a.mg,provider:p,lane:p[selection?.face==='B'?'lower':'upper'],open:()=>p.active()&&shipObj.anchors.passengerGateOpen};},
  onContinuousCross(){walkOrdinaryKey='passenger';camKey='islandwalk';lastInput=performance.now();refresh();},
  getIsland(id,face){loadStation(id);return st[id-1][face]?.group||null;},
  getExtraGroups(id,face){
  let m=st[id-1]?.m,lane=m?.[face==='B'?'lower':'upper'],groups=lane?.bank?[lane.bank]:[];
  // Actual docking geometry only. No invisible bridge, no pass-through window.
  const fullyDocked=!!lane?.moving?.visible&&lane.pieces?.length===3&&lane.pieces.every((p,i)=>Math.abs(p.position.y)<.01&&Math.abs(p.position.z+(13/3)*(i+.5))<.025);
  if(fullyDocked){groups.push(...lane.pieces);if(m.shipHardware)groups.push(m.shipHardware);}
  const passenger=m?.passenger;if(automatic&&getStation(readState())===id&&passenger?.active?.()&&shipObj.anchors.passengerGateOpen){const q=passenger[face==='B'?'lower':'upper'];if(q?.group)groups.push(q.group);const plate=shipObj.passengerPlates?.[face==='B'?1:0];if(plate)groups.push(plate);for(const g of shipObj.passengerGates||[])if(g.face===face&&g.g)groups.push(g.g);}
  // Other real solid mechanism groups at the shore: static gear/ladder,
  // real ice cart (only when docked), and the unique B-side sign.
  const separate=new Set(['bank_upper','bank_lower','bridge_upper','bridge_lower','dock_side_ship_hardware']);
  for(const o of m?.group?.children||[]){if(!o.isGroup||!o.visible||separate.has(o.name)||o===m.passenger?.group)continue;
   if(o===m.stationSign?.group&&face!=='B')continue;if(o===m.paperReturn?.group&&face!=='A')continue;if(/^A22.08_inspection_rail_B_/.test(o.name)&&face!=='B')continue;
   if(!fullyDocked&&/ice_cart|moving_route_tongue|telescoping mechanical linkage/.test(o.name))continue;
   if(!groups.includes(o))groups.push(o);
  }
  return groups;
 },
  shipActive:()=>!!walker?.active,tourActive:()=>!!dive,toast,
  captureView:captureWalkView,
  pauseView(){playing=false;$('play').textContent=automatic?'▶ 剧情演示':'▶ 推进时间';lastInput=performance.now();},
  beginView(face,kind,spec){playing=false;drag=null;fingers.clear();pinchPrev=null;walkOrdinaryKey=spec?.cameraKey||walkOrdinaryKey;camKey='islandwalk';viewFree=true;syncMirrorSide(face==='B'?'lower':'upper');lastInput=performance.now();refresh();},
  leaveWalkView(){playing=false;camKey=walkOrdinaryKey;viewFree=true;drag=null;fingers.clear();pinchPrev=null;lastInput=performance.now();refresh();},
  restoreView:restoreWalkView,
  setTarget(p){target.copy(p);},invalidate(){lastInput=performance.now();}
 });
 window.ep07.openWalkAtCamera=()=>{if(sessionKind==='formal'){toast('正式试炼使用规则交付实走；普通勘景不计分且不可绕过。');return false;}stopEquipment(true);clearEvidencePlayback();const spec=getWalkSpec();walkOrdinaryKey=spec.cameraKey;return window.ep07.islandWalk.enterAtCamera(spec);};
 window.ep07.closeWalk=()=>window.ep07.islandWalk.exit();
 window.ep07.walkToCamera=key=>relocateWalk(key);
 window.ep07.walkToStation=id=>relocateWalk(mode==='lower'?'dock-lower':'dock',Number(id),mode==='lower'?'lower':'upper');
 window.ep07.walkToFace=face=>{if(face==='section'){toast('剖视机位没有可站立的重力面，请选正面或倒面');return false;}return relocateWalk(walkOrdinaryKey,null,face);};
 window.ep07.openIslandWalk=()=>window.ep07.openWalkAtCamera();
 window.ep07.openShipWalk=()=>window.ep07.openWalkAtCamera();
 window.ep07.closeShipWalk=()=>window.ep07.islandWalk.exit();
 window.ep07.closeIslandWalk=()=>window.ep07.islandWalk.exit();
 window.ep07.islandWalkState=()=>window.ep07.islandWalk.getState();
}else if($('islandWalk'))$('islandWalk').disabled=true;
fixedLocalBatch=window.EP07ExactLocalBatch?.fixed(T,centralTransfer);window.ep07.fixedLocalBatchStats=()=>fixedLocalBatch?.stats()||null;const boot=performance.now();bootStatus.phase='geometry';markBoot('stationBuildStart');loadStation(1);markBoot('stationBuildDone');setCamera('dock');water.setReflection?.(false);syncWorld(state,0);refresh();window.ep07.photoReady=false;window.ep07.photoState='loading';await presentInitialFrame();bootStatus.resizePending=false;setTimeout(()=>{water.setReflection?.(true);lastInput=performance.now()},500);$('loading').classList.add('hide');window.ep07.ready=true;window.ep07.firstReady=performance.now()-appStart;window.ep07.photoReady=false;window.ep07.getBootStatus=()=>({...bootStatus,marks:{...bootStatus.marks},photo:window.ep07.photoState});setTimeout(async()=>{try{await window.EP07DeferredPhoto?.load?.();if(window.EP07PhotoPBR){let r=await EP07PhotoPBR.apply(ship,{kinds:['wood','metal'],select(m,o,k){if(k==='wood')return 'wood';if(m.name==='EP07 hull paint'||m.name==='EP07 exterior deck paint'||m.name==='EP07 hero painted steel')return 'metal';return null}});window.ep07.photoResult=r;let rock=window.EP07PhotoRock?await EP07PhotoRock.apply(upperGroup):null;let rockB=window.EP07PhotoRock?await EP07PhotoRock.apply(lowerGroup):null;window.ep07.rockResult=[rock,rockB];let planks=window.EP07PhotoPlanks?await EP07PhotoPlanks.apply(upperGroup,{THREE:T}):null;let planksB=window.EP07PhotoPlanks?await EP07PhotoPlanks.apply(lowerGroup,{THREE:T}):null;window.ep07.plankResult=[planks,planksB];window.ep07.cabinMaterialResult=await shipObj.cabinReady;if(window.installEP07PhoneInstances&&!phoneBatches){phoneBatches=installEP07PhoneInstances(T,shipObj);window.ep07.phoneBatches=phoneBatches;}window.ep07.photoReady=true;window.ep07.photoState='prepared';markBoot('photoSetupComplete');drainPhotoFaces();$('materialStatus').textContent='实拍PBR · '+r.materials+' 个船体材质 / 一岛扫描岩壁 / 栈道木纹；其余程序材质';lastInput=performance.now()}}catch(e){window.ep07.cabinMaterialResult=await shipObj.cabinReady;if(window.installEP07PhoneInstances&&!phoneBatches){phoneBatches=installEP07PhoneInstances(T,shipObj);window.ep07.phoneBatches=phoneBatches;}window.ep07.photoReady=true;window.ep07.photoState='fallback';markBoot('photoFallback');drainPhotoFaces();window.ep07.photoResult={ok:false,error:e.message};$('materialStatus').textContent='摄影材质未能加载，已保留程序材质';console.warn('EP07 photo material fallback',e.message)}},900);window.ep07.pauseRender=false;window.ep07.lifecycleStats=()=>({loaded:st.filter(s=>s.loaded).map(s=>s.id),geometry:renderer.info.memory.geometries,textures:renderer.info.memory.textures,programs:renderer.info.programs?.length??null,draws:renderer.info.render.calls,triangles:renderer.info.render.triangles,heap:performance.memory?.usedJSHeapSize??null,reflection:water.stats?.(),queuedPhoto:photoFaceQueue.size,photoDrainBusy});
renderer.domElement.addEventListener('webglcontextlost',e=>{e.preventDefault();bootStatus.phase='context-lost';bootStatus.error='WebGL 图形上下文丢失，等待恢复';playing=false;window.ep07.pauseRender=true;toast('图形上下文丢失，场景资料保留，等待恢复');});
renderer.domElement.addEventListener('webglcontextrestored',()=>{bootStatus.phase='interactive';bootStatus.error=null;resizeFailedRevision=-1;viewportRevision++;bootStatus.viewportRevision=viewportRevision;bootStatus.resizePending=true;window.ep07.pauseRender=false;renderer.shadowMap.needsUpdate=true;water.setReflection?.(true);lastInput=performance.now();toast('图形上下文恢复，继续当前机位');});
window.ep07.draw=()=>{state=readState();sky.position.copy(cam.position);syncWorld(state,performance.now()/1000);renderer.shadowMap.needsUpdate=true;renderer.render(scene,cam);markResizeFrame();markPhotoFrame();refresh();return {calls:renderer.info.render.calls,triangles:renderer.info.render.triangles}};
// Capture the rendered scene synchronously, before the default framebuffer is discarded.
window.ep07.capture=(sharp=true)=>{water.setCaptureMode?.(sharp===true);try{window.ep07.draw();return renderer.domElement.toDataURL('image/png')}finally{water.setCaptureMode?.(false)}};
if($('scanWrist'))$('scanWrist').onclick=()=>{if(!automatic||window.ep07?.walk?.active||window.ep07?.islandWalk?.active)return;stopEquipment(true);clearEvidencePlayback();playing=false;selected=1;loadStation(1);game.seek(0,{replay:true});state=readState();scanIndex=scanIndex===null?0:(scanIndex+1)%12;syncWorld(state,performance.now()/1000);setCamera('wristscan');toast('导演腕环触点检查 '+(scanIndex+1)+'/12 · 不参与身份判定');refresh();};
if($('predictionPreview'))$('predictionPreview').onclick=()=>{if(!automatic||!readState().complete||window.ep07?.walk?.active||window.ep07?.islandWalk?.active)return;predictionPreview=!predictionPreview;setCamera('routechart');refresh();};
if($('equipmentDemo'))$('equipmentDemo').onclick=toggleEquipment;if($('inspectCarrier'))$('inspectCarrier').onclick=()=>window.ep07.previewInspection();
if($('capture'))$('capture').onclick=()=>{try{const a=document.createElement('a');a.href=window.ep07.capture();const stage=window.ep07?.photoState;const tag=stage==='complete'?'':stage==='fallback'?'_材质回退预览':'_摄影材质未完成快速预览';a.download='EP07_镜像群岛'+tag+'_'+Date.now()+'.png';a.click();if(tag)toast('已保存'+tag.slice(1)+' · 非完整摄影材质验收图')}catch(e){toast('截图失败：'+e.message)}};
// No background geometry builds during interaction; stations generated on demand.
let formalStepping=false;
function formalActionAllowed(){
 if(!playing)return false;
 // Discrete UI/keyboard actions between frames get their actual wall time.
 // No movement is inferred from a mouse click or a delayed/stalled frame.
 if(!formalStepping){let now=performance.now(),dt=Math.max(0,(now-last)/1000);last=now;
  formalStepping=true;try{EP07Game.stepFormalFrame(game,dt,{beforeTick:()=>walker?.physical?.update(0)});state=readState();}finally{formalStepping=false;}}
 return !state.complete&&!state.failed&&(walker?.isTerminal?.()?state.gateOpen:state.docked);
}
// Resolution adaptation uses actual motion, not the deliberately throttled
// idle presentation rate. A separate settle clock runs on every RAF, before
// render throttling, and never changes the formal rule clock.
const ADAPTIVE_SETTLE_MS=280;
let slowSamples=0,fastSamples=0;let fps=0,frames=0,lastFPS=performance.now(),nextHUD=0,last=performance.now(),renderEvery=0,lastRender=0;
let adaptivePose=null,adaptiveMoving=false,adaptiveLastMotion=performance.now(),adaptiveWindowStart=adaptiveLastMotion,adaptiveWindowFrames=0,adaptiveMovingFPS=null,adaptiveRestoreCount=0,adaptiveQuality=quality;
function resetAdaptiveWindow(now){adaptiveWindowStart=now;adaptiveWindowFrames=0;slowSamples=fastSamples=0;adaptiveMovingFPS=null;}
function adaptiveMotion(now){
 const p=cam.position,q=cam.quaternion,a=adaptivePose;
 const changed=!a||(p.x-a[0])**2+(p.y-a[1])**2+(p.z-a[2])**2>1e-8||1-Math.abs(q.x*a[3]+q.y*a[4]+q.z*a[5]+q.w*a[6])>1e-8||Math.abs(cam.fov-a[7])>1e-4;
 if(changed){if(!a)adaptivePose=[p.x,p.y,p.z,q.x,q.y,q.z,q.w,cam.fov];else{a[0]=p.x;a[1]=p.y;a[2]=p.z;a[3]=q.x;a[4]=q.y;a[5]=q.z;a[6]=q.w;a[7]=cam.fov;}}
 // A stationary formal clock on a moored ship is not camera motion. The
 // existing rule step still runs independently above this render policy.
 // Actual sailing or director play, physical inspection motion and active
 // drag/pinch require the moving budget. A stationary walker is not moving.
 const moving=!!(changed||drag||pinchPrev||dive||playing&&(sessionKind!=='formal'||!state?.docked)||equipmentRun&&!equipmentRun.paused||inspectionDirector?.active||paperDirector?.active&&!paperDirector.finished||cabinPhonePreview||stage3Preview&&stage3Preview.clock<4||window.ep07?.islandWalk?.pending);
 if(moving)adaptiveLastMotion=now;
 if(moving!==adaptiveMoving||quality!==adaptiveQuality){
  adaptiveMoving=moving;adaptiveQuality=quality;resetAdaptiveWindow(now);
  // This is an explicit idle cadence, never an inference from idle FPS.
  // Existing long-idle render skipping remains below.
  renderEvery=moving?16:50;
 }
 return moving;
}
function adaptiveCanResize(){return !!(quality==='auto'&&window.ep07?.ready&&bootStatus.phase==='interactive'&&!initialFrameWaiting&&!bootStatus.resizePending);}
function recoverStoppedResolution(now,moving){
 if(moving||adaptiveScale===1||now-adaptiveLastMotion<ADAPTIVE_SETTLE_MS||!adaptiveCanResize())return false;
 // resize() owns the real drawing buffer revision and paused-redraw path.
 // Do not start another revision while a resize presentation fence is pending.
 const oldRevision=viewportRevision;adaptiveScale=1;resetAdaptiveWindow(now);resize();
 if(viewportRevision===oldRevision)return false;
 adaptiveRestoreCount++;markBoot('adaptiveRestored');return true;
}
function sampleAdaptiveMovingFrame(now,moving){
 if(!moving)return;
 adaptiveWindowFrames++;const elapsed=now-adaptiveWindowStart;if(elapsed<=1500)return;
 const movingFPS=Math.round(adaptiveWindowFrames*1000/elapsed);adaptiveMovingFPS=movingFPS;
 renderEvery=movingFPS<12?78:movingFPS<22?40:16;
 if(quality==='auto'){
  slowSamples=movingFPS<16?slowSamples+1:0;fastSamples=movingFPS>24?fastSamples+1:0;
  let desired=adaptiveScale;if(slowSamples>=2)desired=.72;if(fastSamples>=4)desired=1;
  if(desired!==adaptiveScale&&adaptiveCanResize()){
   adaptiveScale=desired;resize();slowSamples=fastSamples=0;
   // Let the next clean moving window measure the changed real buffer,
   // rather than remaining trapped in the previous slow cadence.
   renderEvery=16;
  }
 }
 adaptiveWindowFrames=0;adaptiveWindowStart=now;
}
window.ep07.getAdaptiveResolutionState=()=>({quality,scale:adaptiveScale,moving:adaptiveMoving,quietMs:Math.max(0,performance.now()-adaptiveLastMotion),restoreCount:adaptiveRestoreCount,movingFPS:adaptiveMovingFPS,dpr:renderer.getPixelRatio(),resizePending:bootStatus.resizePending});
function frame(now){requestAnimationFrame(frame);// RAF timestamp may lag an input handler's performance.now(); use one monotonic wall-clock sample for both.
let clockNow=Math.max(last,performance.now()),rawDt=(clockNow-last)/1000,dt=Math.min(.25,rawDt);last=clockNow;
if(cabinPhonePreview||stage3Preview&&stage3Preview.clock<4)lastInput=now;updateEquipment(dt);stepInspection(dt);updatePaperDirector(dt);if(window.ep07?.islandWalk?.active){playing=false;window.ep07.islandWalk.update(dt)}if(sessionKind==='formal'){
 if(playing){try{
  formalStepping=true;
  const active=!!walker?.active;
  const result=EP07Game.stepFormalFrame(game,rawDt,{
   beforeTick:()=>{if(walker?.active)walker.physical?.update(0)},
   move:active?((h,next)=>{state=next;if(walker?.active&&(walker.isTerminal?.()?next.gateOpen:next.docked))walker.update(h)}):undefined
  });
  state=result.state;if(walker?.active)poses();
  if(walker?.active&&!state.docked&&!walker.isTerminal?.()){walker.exit();playing=true;$('play').textContent='Ⅱ 暂停';toast('离泊后局部实走结束；未完成的操作不计分。')}
 }catch(e){console.error(e);playing=false}finally{formalStepping=false}
 state=readState();let cur=getStation(state);if(cur!==selected){selected=cur;loadStation(cur);setCamera('dock')}
 if(state.complete||state.failed){playing=false;$('play').textContent='▶ 推进时间'}
 }
}else{if(walker?.active){if(!state.docked&&!walker.isTerminal?.()){walker.exit();toast('离泊后局部实走结束；未完成的操作不计分。')}else{walker.update(dt);poses()}}if(playing){try{let step=dt*(walker?.active||sessionKind==='formal'&&state.docked||stage2Preview&&stage2Allowed()?1:Number($('speed').value));if(stage2Preview&&stage2Allowed())step=Math.min(step,Math.max(0,200.8-(state.elapsed??0)));game.advance(step)}catch(e){console.error(e);playing=false}state=readState();if(stage2Preview&&stage2Allowed()){stage2DirectorBeat(state);if((state.elapsed??0)>=200.8-.001){playing=false;$('play').textContent='▶ 剧情演示';}}let cur=getStation(state);if(cur!==selected){selected=cur;loadStation(cur);setCamera('dock')}if(state.complete||state.failed){playing=false;$('play').textContent='▶ 剧情演示'} }}

const adaptiveNow=performance.now(),moving=adaptiveMotion(adaptiveNow),restoredResolution=recoverStoppedResolution(adaptiveNow,moving);
if(window.ep07.pauseRender){resetAdaptiveWindow(adaptiveNow);return;}if(!restoredResolution&&renderEvery>0&&now-lastRender<renderEvery)return;if(!playing&&!equipmentRun?.paused&&equipmentRun){lastInput=now;}if(!restoredResolution&&!playing&&!dive&&!drag&&!window.ep07?.walk?.active&&!window.ep07?.islandWalk?.active&&now-lastInput>1500&&now-lastRender<1800)return;lastRender=now;applyMirrorFrame(now);sky.position.copy(cam.position);syncWorld(state,now/1000);try{if(playing&&now-lastInput>200&&Math.floor(now/500)!==Math.floor((now-dt*1000)/500))renderer.shadowMap.needsUpdate=true;renderer.render(scene,cam);markResizeFrame();markPhotoFrame();}catch(e){if(bootStatus.resizePending)resizeFailure(viewportRevision,e);console.error(e);return}frames++;sampleAdaptiveMovingFrame(performance.now(),moving);if(now-lastFPS>1500){fps=Math.round(frames*1000/(now-lastFPS));frames=0;lastFPS=now;$('perf').textContent='当前 '+fps+' FPS（设备实测） · '+st.filter(v=>v.loaded).length+'/6 站 · '+ renderer.info.render.calls+' draws';}
if(now>nextHUD){refresh();nextHUD=now+250}}
requestAnimationFrame(frame);
})().catch(e=>{console.error(e);let el=document.getElementById('loading');if(el)el.textContent='场景启动失败：'+e.message});
