import {K} from './kit.js';
import { RoomEnvironment } from '../../assets/props/vendor/three-r170/environments/RoomEnvironment.js';
const {T}=K;
export function stage(canvas){
 const context=canvas.getContext('webgl2',{alpha:false,antialias:false,powerPreference:'high-performance',preserveDrawingBuffer:true});
 if(!context)throw Error('无法创建 WebGL 2 画布');
 const renderer=new T.WebGLRenderer({canvas,context,antialias:false,alpha:false,powerPreference:'high-performance',preserveDrawingBuffer:true});
 renderer.toneMapping=T.ACESFilmicToneMapping;
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.shadowMap.autoUpdate=false;
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(50,1,.083,204);
 let env;
 function environment(){
  if(!env){
   const neutral=new RoomEnvironment(),gen=new T.PMREMGenerator(renderer);
   env=gen.fromScene(neutral,.035);neutral.dispose();gen.dispose();
  }
  return env.texture;
 }
 let warm;
 function roomLight(){
 if(warm)return warm;
 const room=new RoomEnvironment(),pm=new T.PMREMGenerator(renderer);
 // Warm bounce for the velvet rooms, avoiding the white studio softbox on the polished floor.
 for(const m of room.children)if(m.material?.isMeshBasicMaterial){
  m.material.color.multiply(new T.Color(1,.55,.32));
  if(m.position.z>13)m.material.color.multiplyScalar(.038);
 }
 const amber=pm.fromScene(room,.036);
 room.dispose();pm.dispose();return warm=amber.texture;
 }
 const hemi=new T.HemisphereLight(0xffffff,0x836852,.36),sun=new T.DirectionalLight(0xffefce,2),rim=new T.DirectionalLight(0xffdfbf,.54);
 scene.add(hemi,sun,sun.target,rim);
 const crown=new T.PointLight(0xffe8cc,0,19);
 const rakes=[-1,1].map(k=>{const o=new T.PointLight(0xffad62,0,9);o.position.set(k*7.42,3.78,-5.5);return o});
 scene.add(crown,...rakes);
 const bulbs=Array.from({length:5},()=>new T.PointLight(0xffdea7,0,6));scene.add(...bulbs);
 sun.castShadow=true;sun.shadow.mapSize.set(1536,1536);sun.shadow.normalBias=.025;sun.shadow.bias=-.00022;sun.shadow.radius=2;
 let last='',mode=1;
 const V=(...a)=>new T.Vector3(...a);
 const tint=(a,b,t)=>new T.Color(a).lerp(new T.Color(b),t);
 function light(area,zone,reset=false,blend=0,gate,rooms,aperture=0,serpent=0){
  const {root,lamps}=area,g=zone==='garden',m=zone==='museum',p=root.worldToLocal(camera.position.clone()),hall=!m&&!g;
  const cross=aperture>0&&blend>0&&blend<1;
  const key=(cross?gate+'Transit':'')+zone+(hall&&p.z>20?'rest':'')+(m?Math.round(p.y/13.44):'')+K.eco+'-'+K.fast;
  if(last!==key||reset){
   crown.intensity=hall&&p.z<20?69:0;crown.position.set(0,6.8,0);
   for(const r of rakes)r.intensity=hall&&p.z<20?18:0;
   scene.environment=K.fast?null:hall?roomLight():environment();
   // Neutral softboxes on the metal only. The velvet and floor retain
   // the room's warmer reflections in every view.
   if(hall&&!K.fast&&area.pendant&&!area.pendant.userData.lit){
    const env=environment();
    area.pendant.traverse(o=>{
     if(o.isMesh){o.material.envMap=env;o.material.envMapIntensity=.51;o.material.needsUpdate=true}
    });
    area.pendant.userData.lit=true;
   }
   scene.background=new T.Color(g?0xd3dbc9:m?0x152329:0x220f12);
   scene.fog=new T.FogExp2(g?0xb9c6b0:m?0x3f575c:0x542225,g?.017:m?.021:.012);
   scene.environmentIntensity=g?.33:m?.228:.365;
   renderer.toneMappingExposure=(g?1.05:m?1.04:1.12)*mode;
   hemi.color.set(g?0xeaf6ff:m?0xcee2f6:0xffe3cd);hemi.groundColor.set(g?0x66754b:m?0x5b5153:0xa06057);
   hemi.intensity=g?.57:m?.48:.575;
   sun.color.set(g?0xffe1b3:m?0xc3eaff:0xffddb4);sun.intensity=g?3.9:m?1.28:.56;
   const anchor=g?V(0,0,-20):m?V(0,13.44*Math.round(p.y/13.44),-24):V(0,0,p.z>20?35:0);
   const from=g?V(-18,26,-12):m?V(7,18,-5):V(2,6,9);
   sun.position.copy(root.localToWorld(from.add(anchor)));sun.target.position.copy(root.localToWorld(anchor));
   rim.position.copy(V(g?7:-4,4,-9).applyQuaternion(root.quaternion));rim.color.set(g?0xfff1d6:m?0xe2f1ff:0xffab6b);rim.intensity=g?.44:m?.46:.19;
   const r=g?25:m?25:16;
   Object.assign(sun.shadow.camera,{left:-r,right:r,top:r,bottom:-r,near:.05,far:90});sun.shadow.camera.updateProjectionMatrix();
   renderer.shadowMap.enabled=sun.castShadow=!K.fast&&!K.eco;renderer.shadowMap.needsUpdate=true;
   last=key;
  }
  if(hall&&!cross&&p.z<20){
   crown.intensity=69-51*serpent;
   renderer.toneMappingExposure=(1.12-.32*serpent)*mode;
  }
  // The cased clock and flooded arcade need local pools of light even from their far end.
  if(m){
   const deep=p.y< -19,high=p.y> -6;
   const distance=p.distanceTo(V(0,8.62,-28));
   crown.intensity=deep?86:high?Math.min(101,Math.max(0,(distance-7)*11)):0;
   crown.color.set(deep?0x94bede:0xffedbe);
   crown.position.copy(root.localToWorld(deep?V(2,-20.1,-12):V(1.45,10,-23.6)));
   for(const [j,r] of rakes.entries()){
    const k=j*2-1;
    r.position.copy(root.localToWorld(deep?V(k*4.44,-24,-17):high?V(k*4,11.58,-17.59):V(k*8.6,-10.13,-17.73)));
    r.intensity=deep?26:high?92:29;
    r.color.set(deep?0xffac61:high?0xb1eaff:0xc1e5f0)
   }
  }else if(hall){crown.color.set(0xffe8cc);for(const [j,r] of rakes.entries()){r.position.set((j*2-1)*7.42,3.78,-5.5);r.color.set(0xffad62)}}
  if(cross){
   const day=gate==='garden',k=blend,f=1-k;
   scene.fog.color.copy(tint(0x542225,day?0xb9c6b0:0x3f575c,k));
   scene.fog.density=.012*f+(day?.017:.021)*k;
   scene.background.copy(tint(0x220f12,day?0xd3dbc9:0x152329,k));
   scene.environmentIntensity=.365*f+(day?.33:.228)*k;
   renderer.toneMappingExposure=(1.12*f+(day?1.05:1.04)*k)*mode;
   hemi.color.copy(tint(0xffe3cd,day?0xeaf6ff:0xcee2f6,k));
   hemi.groundColor.copy(tint(0xa06057,day?0x66754b:0x5b5153,k));
   hemi.intensity=.575*f+(day?.57:.48)*k;
   sun.color.copy(tint(0xffddb4,day?0xffe1b3:0xc3eaff,k));
   sun.intensity=.56*f+(day?3.9:1.28)*k;
   // Stay in world coordinates on both sides of the seam. Blend the light
   // direction before projecting highlights onto the bronze door leaves.
   const wing=rooms[gate].root;
   if(wing){
    const to=wing.localToWorld(V(0,0,day?-20:-24));
    const source=V(2,6,9).lerp((day?V(-18,26,-12):V(7,18,-5)).applyQuaternion(wing.quaternion),k);
    sun.target.position.copy(to).multiplyScalar(k);
    sun.position.copy(sun.target.position).add(source);
    rim.position.set(-4,4,-9).lerp(V(day?7:-4,4,-9).applyQuaternion(wing.quaternion),k);
   }
   rim.color.copy(tint(0xffab6b,day?0xfff1d6:0xe2f1ff,k));
   rim.intensity=.19*f+(day?.44:.46)*k;
   crown.position.copy(V(0,6.8,0));crown.color.set(0xffe8cc);crown.intensity=69*f;
   for(const [j,r] of rakes.entries()){
    r.position.set((day?-1:1)*(10.2+1.45*j),2.9-j*.65,(j*2-1)*1.36);
    r.color.set(day?0xffedc5:0x9cdcff);
    r.intensity=(day?13:7)*4*f*k*aperture
   }
  }
  const nearby=cross&&rooms[gate].root?rooms.court.lamps.concat(rooms[gate].lamps):lamps;
  const sources=nearby.map(a=>{
   const w=a.userData.worldPoint??=a.getWorldPosition(V()),data=a.userData.pilot;
   return {w,data,cost:(5+w.distanceToSquared(camera.position))/Math.sqrt(data.intensity+.01)}
  }).sort((a,b)=>a.cost-b.cost);
  bulbs.forEach((b,i)=>{const s=sources[i];if(s){b.position.copy(s.w);b.color.set(s.data.color);b.distance=s.data.distance;b.intensity=s.data.intensity*(m&&s.data.intensity>74&&p.y>3?.18:1)}else b.intensity=0});
 }
 function resize(w=innerWidth,h=innerHeight){
  const dpr=K.fast?Math.min(devicePixelRatio,Math.sqrt(720000/(w*h))):Math.min(devicePixelRatio,K.eco?1:1.75,Math.sqrt((K.eco?910000:3400000)/(w*h)));
  renderer.setDrawingBufferSize(w,h,dpr);K.pixelRatio=dpr;camera.aspect=w/h;camera.updateProjectionMatrix()
 }
 function exposure(n){mode=n;last=''}
 return {scene,camera,renderer,light,resize,exposure,lights:{hemi,sun,crown,rakes,bulbs}};
}
