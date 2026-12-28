/** Bagua_Red.glb original user-provided model, exact source bytes. No material edits,
 * no replacement meshes, no shape selection. A lookup-only, demand-rendered studio. */
import * as T from 'three';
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
light(0xfff4e5,1.15,[4,7,5]);light(0xe5edf8,.65,[-5,3,1]);light(0xffe6cf,1.05,[2,4,-6]);light(0xe2e5eb,.25,[0,-5,2]);
const controls=new OrbitControls(camera,canvas);controls.enableDamping=false;controls.enablePan=true;controls.rotateSpeed=.75;controls.zoomSpeed=.8;controls.minPolarAngle=.015;controls.maxPolarAngle=Math.PI-.015;
let model=null,bounds=null,center=new T.Vector3(),radius=1,active='hero',ready=false,shaVerified=false,error='',frame=0,free=false,drawCount=0;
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
function setCamera(id,notify=true){
 if(!model||!presets.some(p=>p.id===id))return false;let d=new T.Vector3(.9,.58,1.3).normalize(),distance=fitDistance()*.80,target=center.clone();
 if(id==='top'){d.set(.06,1,.08).normalize();}
 else if(id.startsWith('face-')){d.copy(faces.find(f=>f.id===id)?.normal||d);}
 else if(id==='detail'){const f=faces.find(f=>f.id==='face-qian');if(f){d.copy(f.normal);target.copy(f.origin);distance=fitDistance(radius*.56)*1.03;}}
 camera.position.copy(target).addScaledVector(d,distance);camera.up.set(0,1,0);controls.target.copy(target);
 controls.minDistance=radius*.32;controls.maxDistance=radius*12;camera.near=radius*.005;camera.far=radius*50;camera.updateProjectionMatrix();controls.update();
 active=id;free=false;queue();if(notify)changed();return true;
}
function changed(){window.dispatchEvent(new CustomEvent('otherworld:baguachange',{detail:api.getState()}));}
controls.addEventListener('change',queue);controls.addEventListener('end',()=>{if(ready){free=true;active='';changed();}});
window.addEventListener('resize',resize,{passive:true});new ResizeObserver(resize).observe(canvas);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)queue();});
const api={get ready(){return ready;},getState(){return {ready,activeCamera:active,cameras:presets.map(p=>({...p,active:p.id===active,disabled:!ready})),groups:[{id:'settings',label:'浏览',items:[{id:'reset',label:'重置视角',type:'button',disabled:!ready}]}],nativePanel:{available:false,open:false},readout:ready?'原始八卦骰 · 自由浏览':error||'原模型加载中',error};},
 setCamera,invoke(id){return id==='reset'?setCamera('hero'):false;},
 inspect(){return {source:SOURCE,shaVerified,drawCount,meshCount:model?countMeshes(model):0,bounds:bounds?{min:bounds.min.toArray(),max:bounds.max.toArray()}:null,faces:faces.map(f=>({id:f.id,normal:f.normal.toArray()})),camera:camera.position.toArray(),target:controls.target.toArray(),render:renderer.info.render};},
 capture(){if(!ready)throw Error('原始模型尚未准备好');draw();return canvas.toDataURL('image/png');}};
function countMeshes(o){let n=0;o.traverse(x=>{if(x.isMesh)n++;});return n;}
window.OWBagua=api;window.__OWCapture={kind:'props',ready:()=>ready,capture:()=>api.capture()};
window.addEventListener('message',ev=>{if(ev.source!==parent||ev.origin!==location.origin)return;const d=ev.data;if(!d?.requestId)return;if(d.type==='ow:capture-probe')ev.source.postMessage({type:'ow:capture-probe-result',requestId:d.requestId,ready},ev.origin);if(d.type==='ow:capture-request'||d.type==='ow:capture'){let result={type:'ow:capture-result',requestId:d.requestId};try{result.dataURL=api.capture();}catch(e){result.error=e.message;}ev.source.postMessage(result,ev.origin);}});
for(const b of document.querySelectorAll('#solo button'))b.addEventListener('click',()=>setCamera(b.dataset.view));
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
 if(!Number.isFinite(radius)||radius<=0||countMeshes(model)!==173)throw Error('模型未完整解析');
 // Derive faces from named panel transforms in the original file, not invented orientation.
 for(const [id,_,prefix] of faceData){const n=model.getObjectByName(prefix+'_Panel');if(!n)throw Error('原始卦面缺失：'+prefix);const origin=n.getWorldPosition(new T.Vector3());const normal=origin.clone().sub(center).normalize();faces.push({id:'face-'+id,origin,normal});}
 setCamera('hero',false);draw();ready=true;msg('');for(const b of document.querySelectorAll('#solo button'))b.disabled=false;changed();
 }catch(e){error=e.message||String(e);msg('原版道具无法打开：'+error);console.error(e);changed();}}
start();
