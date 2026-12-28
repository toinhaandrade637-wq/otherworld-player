/** Bagua_Red.glb original user-provided model, exact source bytes. No material edits,
 * no replacement meshes, no shape selection. A lookup-only, demand-rendered studio. */
import * as T from 'three';
import {createBaguaUnfold} from './bagua-unfold.js?v=unfold-20261228';
import { OrbitControls } from './vendor/three-r170/controls/OrbitControls.js';
import { GLTFLoader } from './vendor/three-r170/loaders/GLTFLoader.js';
import { RoomEnvironment } from './vendor/three-r170/environments/RoomEnvironment.js';
const SOURCE={size:19613764,sha256:'638318a17e89fc4508650bc0ce579d848cf9812b651a6c8aa8065c05363b7f2c'};
const canvas=document.getElementById('view'),status=document.getElementById('status'),embedded=window.top!==window;
if(!embedded)document.documentElement.classList.add('solo');
const msg=(s)=>{status.textContent=s;status.hidden=!s;};
const scene=new T.Scene(),camera=new T.PerspectiveCamera(36,1,.01,100);
const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'});
renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=.88;
renderer.setClearColor(0x8f8b82);scene.background=new T.Color(0x8f8b82);
const pmrem=new T.PMREMGenerator(renderer),room=new RoomEnvironment();
const env=pmrem.fromScene(room,.045);scene.environment=env.texture;scene.environmentIntensity=.75;room.dispose();pmrem.dispose();
const hemi=new T.HemisphereLight(0xfff6e7,0xc9cad3,.65);scene.add(hemi);
function light(c,i,p){const l=new T.DirectionalLight(c,i);l.position.set(...p);scene.add(l);return l;}
const studioLights=[light(0xfff4e5,1.15,[4,7,5]),light(0xe5edf8,.65,[-5,3,1]),light(0xffe6cf,1.05,[2,4,-6]),light(0xe2e5eb,.25,[0,-5,2])];
const foldedLights=studioLights.map(l=>({i:l.intensity,p:l.position.clone()})),netLights=[{i:1.28,p:new T.Vector3(4,2,-2)},{i:.58,p:new T.Vector3(-5,3,1)},{i:.64,p:new T.Vector3(-4,5,1)},{i:.15,p:new T.Vector3(0,-5,2)}];
// A grazing studio rig for the flat view avoids frontal specular washout. Original
// materials/texture/geometry remain byte-identical and folded lighting is restored.
function unfoldLighting(t){scene.environmentIntensity=T.MathUtils.lerp(.75,.29,t);hemi.intensity=T.MathUtils.lerp(.65,.76,t);renderer.toneMappingExposure=T.MathUtils.lerp(.88,.90,t);studioLights.forEach((l,i)=>{l.intensity=T.MathUtils.lerp(foldedLights[i].i,netLights[i].i,t);l.position.lerpVectors(foldedLights[i].p,netLights[i].p,t)});}

const controls=new OrbitControls(camera,canvas);controls.enableDamping=false;controls.enablePan=true;controls.rotateSpeed=.75;controls.zoomSpeed=.8;controls.minPolarAngle=.015;controls.maxPolarAngle=Math.PI-.015;
let model=null,bounds=null,center=new T.Vector3(),radius=1,active='hero',ready=false,shaVerified=false,error='',frame=0,free=false,drawCount=0;
let unfoldRig=null,unfolded=false,animating=false;
const faceData=[['qian','乾','Qian'],['dui','兑','Dui'],['li','离','Li'],['zhen','震','Zhen'],['xun','巽','Xun'],['kan','坎','Kan'],['gen','艮','Gen'],['kun','坤','Kun']];
const faces=[];
const presets=[{id:'hero',label:'整体 · 三分之四',group:'总体'},{id:'top',label:'顶视 · 棱角',group:'总体'},{id:'detail',label:'乾面 · 纹样近景',group:'细节'}];
function queue(){if(frame||document.hidden)return;frame=requestAnimationFrame(()=>{frame=0;draw();});}
function draw(){if(!renderer)return;renderer.render(scene,camera);drawCount++;}
function fitDistance(rad=radius){const v=T.MathUtils.degToRad(camera.fov)*.5,h=Math.atan(Math.tan(v)*camera.aspect);return rad/Math.sin(Math.min(v,h));}
function resize(){const w=Math.max(1,canvas.clientWidth),h=Math.max(1,canvas.clientHeight);const dpr=Math.max(1,Math.min(devicePixelRatio||1,1.5,Math.sqrt(2000000/(w*h))));
 renderer.setPixelRatio(dpr);renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();
 if(ready&&!free)setCamera(active,false);else queue();
}
function netView(){const g=unfoldRig.getView(),v=T.MathUtils.degToRad(camera.fov)*.5,h=Math.atan(Math.tan(v)*camera.aspect);const distance=Math.max(g.halfHeight/Math.tan(v),g.halfWidth/Math.tan(h))*1.25+.20;return {target:g.center,position:g.center.clone().addScaledVector(g.normal,distance),distance};}
function setNetCamera(notify=true){if(!unfoldRig)return false;const g=netView();camera.up.set(0,1,0);controls.target.copy(g.target);controls.minDistance=.5;controls.maxDistance=g.distance*3;camera.position.copy(g.position);camera.far=Math.max(100,g.distance*5);camera.updateProjectionMatrix();controls.update();active='unfold';free=false;queue();if(notify)changed();return true;}
function toggleUnfold(){if(!ready||!unfoldRig||animating)return false;const opening=!unfolded,start=performance.now(),duration=matchMedia('(prefers-reduced-motion: reduce)').matches?1:950,oldPos=camera.position.clone(),oldTarget=controls.target.clone(),dest=opening?netView():{target:center.clone(),position:center.clone().addScaledVector(new T.Vector3(.9,.58,1.3).normalize(),fitDistance()*.80)};animating=true;controls.enabled=false;controls.maxDistance=Math.max(controls.maxDistance,50);camera.far=100;camera.updateProjectionMatrix();changed();const tick=now=>{const t=Math.min(1,(now-start)/duration),e=t*t*(3-2*t);unfoldRig.setProgress(opening?e:1-e);unfoldLighting(opening?e:1-e);camera.position.lerpVectors(oldPos,dest.position,e);controls.target.lerpVectors(oldTarget,dest.target,e);camera.up.set(0,1,0);camera.lookAt(controls.target);queue();if(t<1){requestAnimationFrame(tick);return;}unfolded=opening;animating=false;controls.enabled=true;unfoldRig.setProgress(opening?1:0);unfoldLighting(opening?1:0);if(opening)setNetCamera(false);else setCamera('hero',false);const b=document.getElementById('solo-unfold');if(b)b.textContent=unfolded?'折叠':'展开';changed();};requestAnimationFrame(tick);return true;}
function setCamera(id,notify=true){
 if(animating)return false;if(unfolded)return id==='unfold'||id==='hero'?setNetCamera(notify):false;
 if(!model||!presets.some(p=>p.id===id))return false;let d=new T.Vector3(.9,.58,1.3).normalize(),distance=fitDistance()*.80,target=center.clone();
 if(id==='top'){d.set(.06,1,.08).normalize();}
 else if(id.startsWith('face-')){d.copy(faces.find(f=>f.id===id)?.normal||d);}
 else if(id==='detail'){const f=faces.find(f=>f.id==='face-qian');if(f){d.copy(f.normal);target.copy(f.origin);distance=fitDistance(radius*.56)*1.03;}}
 camera.position.copy(target).addScaledVector(d,distance);camera.up.set(0,1,0);controls.target.copy(target);
 controls.minDistance=radius*.32;controls.maxDistance=radius*12;camera.near=radius*.005;camera.far=radius*50;camera.updateProjectionMatrix();controls.update();
 active=id;free=false;queue();if(notify)changed();return true;
}
function changed(){window.dispatchEvent(new CustomEvent('otherworld:baguachange',{detail:api.getState()}));}
controls.addEventListener('change',queue);controls.addEventListener('end',()=>{if(ready&&!animating){free=true;active='';changed();}});
// A click on the actual visible dice also toggles the net. Dragging, panning and
// multi-touch are not mistaken for a click.
const hitRay=new T.Raycaster(),pointers=new Set();let clickStart=null;
canvas.addEventListener('pointerdown',e=>{pointers.add(e.pointerId);if(pointers.size!==1||e.button!==0){clickStart=null;return;}clickStart={id:e.pointerId,x:e.clientX,y:e.clientY,moved:false};});
canvas.addEventListener('pointermove',e=>{if(clickStart?.id===e.pointerId&&Math.hypot(e.clientX-clickStart.x,e.clientY-clickStart.y)>5)clickStart.moved=true;});
canvas.addEventListener('pointercancel',e=>{pointers.delete(e.pointerId);clickStart=null;});
canvas.addEventListener('pointerup',e=>{const a=clickStart;pointers.delete(e.pointerId);clickStart=null;if(!ready||animating||!a||a.id!==e.pointerId||a.moved||pointers.size||Math.hypot(e.clientX-a.x,e.clientY-a.y)>5)return;const q=canvas.getBoundingClientRect();hitRay.setFromCamera(new T.Vector2(2*(e.clientX-q.left)/q.width-1,1-2*(e.clientY-q.top)/q.height),camera);if(hitRay.intersectObject(model,true).some(hit=>hit.object.visible))toggleUnfold();});

window.addEventListener('resize',resize,{passive:true});new ResizeObserver(resize).observe(canvas);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)queue();});
const api={get ready(){return ready;},getState(){return {ready,unfolded,animating,unfoldAvailable:!!unfoldRig,hasUnfold:!!unfoldRig,activeCamera:active,cameras:(unfolded?[{id:'unfold',label:'八面外壳展开 · 正视',group:'展开'}]:presets).map(p=>({...p,active:p.id===active,disabled:!ready||animating})),groups:[{id:'settings',label:'浏览',items:[{id:'reset',label:'重置视角',type:'button',disabled:!ready}]}],nativePanel:{available:false,open:false},readout:ready?(unfolded?'八面外壳展开 · 内核暂隐藏':'原始八卦骰 · 自由浏览'):error||'原模型加载中',error};},
 setCamera,toggleUnfold,invoke(id){return id==='unfold'?toggleUnfold():id==='reset'?setCamera(unfolded?'unfold':'hero'):false;},
 inspect(){return {source:SOURCE,shaVerified,drawCount,unfold:unfoldRig?.inspect()||null,meshCount:model?countMeshes(model):0,bounds:bounds?{min:bounds.min.toArray(),max:bounds.max.toArray()}:null,faces:faces.map(f=>({id:f.id,normal:f.normal.toArray()})),camera:camera.position.toArray(),target:controls.target.toArray(),render:renderer.info.render};},
 capture(){if(!ready)throw Error('原始模型尚未准备好');draw();return canvas.toDataURL('image/png');}};
function countMeshes(o){let n=0;o.traverse(x=>{if(x.isMesh)n++;});return n;}
window.OWBagua=api;window.__OWCapture={kind:'props',ready:()=>ready,capture:()=>api.capture()};
window.addEventListener('message',ev=>{if(ev.source!==parent||ev.origin!==location.origin)return;const d=ev.data;if(!d?.requestId)return;if(d.type==='ow:capture-probe')ev.source.postMessage({type:'ow:capture-probe-result',requestId:d.requestId,ready},ev.origin);if(d.type==='ow:capture-request'||d.type==='ow:capture'){let result={type:'ow:capture-result',requestId:d.requestId};try{result.dataURL=api.capture();}catch(e){result.error=e.message;}ev.source.postMessage(result,ev.origin);}});
for(const b of document.querySelectorAll('#solo button[data-view]'))b.addEventListener('click',()=>setCamera(b.dataset.view));document.getElementById('solo-unfold')?.addEventListener('click',toggleUnfold);
document.addEventListener('keydown',e=>{if(e.target!==canvas&&/INPUT|TEXTAREA|SELECT/.test(e.target?.tagName))return;if(e.key.toLowerCase()==='r')setCamera('hero');if(e.key.toLowerCase()==='h'&&embedded){try{parent.dispatchEvent(new CustomEvent('otherworld:toggleclean'));}catch{}}});
async function bytes(){
 const url='./bagua-red/manifest.json',res=await fetch(url,{cache:'force-cache'});if(!res.ok)throw Error('原始模型清单不可用');const manifest=await res.json();
 if(manifest.size!==SOURCE.size||String(manifest.sha256).toLowerCase()!==SOURCE.sha256)throw Error('原始模型版本不一致');
 const parts=Array.from({length:4},(_,i)=>'./bagua-red/part-'+String(i).padStart(3,'0')+'.bin');
 msg('正在读取原版道具（19.6 MB）…');
 const chunks=await Promise.all(parts.map(async p=>{const r=await fetch(p,{cache:'force-cache'});if(!r.ok)throw Error('模型文件读取失败');return new Uint8Array(await r.arrayBuffer());}));
 const size=chunks.reduce((s,c)=>s+c.length,0);if(size!==SOURCE.size)throw Error('原始模型字节不完整');
 const buf=new Uint8Array(size);let offset=0;for(const c of chunks){buf.set(c,offset);offset+=c.length;}
 if(crypto.subtle){const digest=new Uint8Array(await crypto.subtle.digest('SHA-256',buf.buffer));const hash=Array.from(digest,x=>x.toString(16).padStart(2,'0')).join('');if(hash!==SOURCE.sha256)throw Error('原始模型校验失败');shaVerified=true;}
 return buf.buffer;
}
async function start(){try{
 resize();const glb=await bytes();msg('正在读取原始网格和纹理…');const gltf=await new GLTFLoader().parseAsync(glb,location.href);
 model=gltf.scene;scene.add(model);model.updateMatrixWorld(true);bounds=new T.Box3().setFromObject(model,true);bounds.getCenter(center);radius=bounds.getBoundingSphere(new T.Sphere()).radius;
 if(!Number.isFinite(radius)||radius<=0||countMeshes(model)!==173)throw Error('模型未完整解析');try{unfoldRig=createBaguaUnfold(T,model)}catch(e){console.warn('展开功能校验未通过',e)}
 // Derive faces from named panel transforms in the original file, not invented orientation.
 for(const [id,_,prefix] of faceData){const n=model.getObjectByName(prefix+'_Panel');if(!n)throw Error('原始卦面缺失：'+prefix);const origin=n.getWorldPosition(new T.Vector3());const normal=origin.clone().sub(center).normalize();faces.push({id:'face-'+id,origin,normal});}
 setCamera('hero',false);draw();ready=true;msg('');for(const b of document.querySelectorAll('#solo button'))b.disabled=b.id==='solo-unfold'&&!unfoldRig;changed();
 }catch(e){error=e.message||String(e);msg('原版道具无法打开：'+error);console.error(e);changed();}}
start();
