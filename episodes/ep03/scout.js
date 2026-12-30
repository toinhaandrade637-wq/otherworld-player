import {walkStart,walkFloor} from './walk.js?v=30'
import {bootPositions} from './grounding.js?v=30'
import {raster} from './raster.js?v=30'
import {crew} from './costume.js?v=30'
import {makeLens} from './lens.js?v=30'
import {atmosphere} from './atmosphere.js?v=30'
import * as T from '../../assets/props/vendor/three-r170/three.module.min.js'
import {clear,height,wet,paths,nearest,sample,clamp,length,mix,smooth} from './layout.js?v=30'
import {state,allowed,actor,teams,footing} from './score.js?v=30'
import {grove} from './grove.js?v=30'
import {structures} from './structures.js?v=30'
import {valley} from './valley.js?v=30'
const V=(...a)=>new T.Vector3(...a)
export const cameras=[
 [[66,97,108],[16,35,-39],44],
 [[-88.5,5.62,115.1],[-88,6.48,96],42],
 [[-92,4.76,31],[-92,6.1,22],48],
 [[-44.46,10.32,-20.65],[-45.51,12.96,-36],62],
 [[-5.5,2.34,7.3],[-18,5.65,-10],44],
 [[29.4,2.67,64.3],[32.7,2.38,54],49],
 [[28,7.6,16],[52,2.1,9.2],48],
 [[55.5,5.68,-15],[56,6.7,-30],44],
 [[54,46,7],[44,38,-66],52]
]
const details=[
 [[-4,137,4],[-4,0,3.8],46],
 [[-84,5.55,101],[-79,5.2,99],58],
 [[-96,5.45,25],[-86,5.3,26],47],
 [[-53,9.55,-30],[-51,9.06,-34],40],
 [[-9,3.9,1],[-18,4.66,-11],49],
 [[22,8,60],[23,1.65,51],63],
 [[53.91,6.37,17.37],[50,3.19,20.34],46],
 [[53,6.75,-25],[57,6,-30],44],
 [[44,8.8,-48],[44,9.05,-60],53]
]
function dispose(scene){
 const done=new Set(),free=o=>{if(o&&!done.has(o)){done.add(o);o.dispose?.()}}
 scene?.traverse(o=>{
  if(o.isInstancedMesh||o.isLight)free(o)
  free(o.geometry);free(o.userData.grayLeaf)
  for(const m of [o.material].flat())if(m&&!done.has(m)){
   Object.values(m).filter(t=>t?.isTexture).forEach(free);free(m)
  }
 })
}
export function makeScout(canvas,notify){
 const options={antialias:true,powerPreference:'high-performance',preserveDrawingBuffer:true,alpha:false,depth:true}
 // Probe before creating any Three renderer so that a denied GPU allocation
 // still leaves the canvas available for the CPU rasterizer.
 const context=canvas.getContext('webgl2',options)
 const renderer=context?new T.WebGLRenderer({canvas,context,...options}):raster(canvas)
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.shadowMap.autoUpdate=false
 renderer.toneMapping=T.ACESFilmicToneMapping
 const gl=context,info=gl?.getExtension('WEBGL_debug_renderer_info')
 const software=!context||/SwiftShader|llvmpipe|software/i.test(info?gl.getParameter(info.UNMASKED_RENDERER_WEBGL):'')
 const cam=new T.PerspectiveCamera(50,1,.075,1800),aim=V(),offset=new T.Spherical()
 const stats={frames:0,calls:0,triangles:0,software,cpu:!context,quality:true};renderer.info.autoReset=false
 const lens=context?makeLens(renderer,cam,software):null
 const gray=new T.MeshStandardMaterial({color:0xa5a8a0,side:T.DoubleSide,roughness:.92})
 let scene,update,climate,haze,actors,fill,season=-1,sunDirty=true,moving=null,walking=false,fly=false,quality=true
 let rail=null,distanceOnRail=0,baseFov=43
 let last=0,st,lastId=1,detail=false,az=0,elev=0,x=-88,z=101,y=4,held={},drag,shadowPos=V(0,-100,0)
 function build(s){
  if(scene?.userData.gray)scene.traverse(o=>{if(o.userData.nativeMat)o.material=o.userData.nativeMat})
  dispose(scene);scene=new T.Scene()
  const ctx={height,clear,wet,season:s}
  climate=valley(scene,s);grove(scene,ctx);update=structures(scene,ctx);actors=crew(scene);haze=atmosphere(scene,s)
  if(software)scene.traverse(o=>{if(o.isDirectionalLight)o.shadow.mapSize.set(896,896)})
  fill=new T.PointLight([0xfff1d2,0xc1e4ff,0xffdbb5,0xe2f2ff][s],0,7,1.7);scene.add(fill)
  // Warm sky bounce at the open door of the shelter. There is no lit
  // hearth in the rain and no self-emitting roof boards.
  const bounce=new T.PointLight([0xffdaa4,0x97c9db,0xffd291,0xd9e7fe][s],[4.7,2.1,3.52,2.7][s],6,1.9)
  bounce.position.set(-81.1,6.06,99.18);scene.add(bounce)
  renderer.toneMappingExposure=[1.04,1.17,.99,1][s]
  season=s;sunDirty=true
 }
 function fieldOfView(fov=baseFov){
  baseFov=fov
  const portrait=Math.min(1.68,Math.max(1,(lastId===1&&!walking&&!rail&&fly===false&&!detail?1.91:1.36)/cam.aspect))
  cam.fov=360/Math.PI*Math.atan(Math.tan(fov*Math.PI/360)*portrait)
  cam.updateProjectionMatrix()
 }
 function resize(){
  const w=canvas.clientWidth||1,h=canvas.clientHeight||1,fac=Math.min(quality?1.6:1,devicePixelRatio,Math.sqrt((quality?(software?505000:2100000):(software?240000:760000))/(w*h)))
  renderer.setSize(Math.floor(w*fac),Math.floor(h*fac),false);cam.aspect=w/h;fieldOfView()
 }
 function preset(id,close=false){
  rail=null;lastId=id;detail=close;walking=false;fly=false;held={}
  const [from,at,fov]=(close?details:cameras)[id]
  aim.set(...at);offset.setFromVector3(V(...from).sub(aim));fieldOfView(fov);sunDirty=true
 }
 // Work positions are selected from the actual pose, independently of the editorial clock.
 function insert(id,t,poses){
  function shot(from,to,angle){
   aim.set(...to);offset.setFromVector3(V(...from).sub(aim))
   fieldOfView(angle);sunDirty=true;return true
  }
  if(id===2)return shot([-96.7,6.8,24.8],[-92,5.11,26.85],54)
  if(id===8&&t>=1430.9)return shot([44.96,12.2,-59.4],[44,7.85,-62.33],62)
  if(id===8&&t>=1426)return shot([39,9.67,-44.8],[44,8.13,-53.4],51)
  if(id===6&&t>=1410.48&&t<1411.13)return shot([47.93,4.63,-1.88],[50,3.79,-1.38],51)
  if(id===6&&t>=1392.45&&t<1394)return shot([52.35,4.52,-1.55],[50,4,-1.55],48)
  if(id===3&&t===147&&!poses)return shot([-56.32,10.4,-30.05],[-54.33,8.99,-34.88],48)
  if(id===3&&t>=504&&t<=510&&!poses){
   aim.set(-47.62,8.34,-32.92)
   offset.setFromVector3(V(-42.7,10.25,-27.84).sub(aim))
   fieldOfView(46);sunDirty=true
   return true
  }
  const a=poses||teams.map((_,i)=>actor(t,i))
  // During the summer split the upstream pedal and downstream wedge overlap.
  const action=id===5&&a[2].pose==="crouch"&&a[2].target?a[2]:a.find(p=>{
   const goal=p.footTarget||p.target
   return goal&&(id===3?goal[0]<-40:id===5?goal[0]>5&&goal[2]>39:id===6?goal[0]>45&&goal[2]>-6&&goal[2]<30:id===7&&goal[2]<-25)
  })
  if(!action)return false
  const target=action.footTarget||action.target
  let [x,y,z]=target,dx=-2.1,dz=1.51,lift=1.08,rise=.16
  if(id===3){if(x< -53){dx=-2.05;dz=1.65}else {dx=action.footTarget?-1.30:-1.87;dz=action.footTarget?.25:1.36;rise=action.footTarget?.25:.02;lift=action.footTarget?.60:1.08}}
  else if(id===5){
   if(x<20){dx=.47;dz=2.45;lift=1.38;rise=.23}
   else {dx=2.31;dz=1.76}
  }else if(id===6){
   dx=x>=50?1.72:-1.72;dz=z<3?.78:-1.25;lift=1.69;rise=.29
   if(action.pose==='pass'){dx=-2.04;dz=-.83;lift=.79;rise=.17}
  }else if(id===7){dx=2.22;dz=1.42}
  else return false
  aim.set(x,y+rise,z);offset.setFromVector3(V(dx,lift,dz));fieldOfView(43)
  walking=false;fly=false;held={};sunDirty=true;return true
 }
 function walk(start=true){
  if(!start){preset(lastId);return}
  walking=true;fly=false
  const point=walkStart(lastId,st||state(0))
  ;({x,z,y,az}=point);elev=-.04;fieldOfView(61)
  if(point.index!==lastId)notify('已从可到达的'+({1:'营地',5:'浮桥东端',6:'峡谷南岸',7:'峡谷高地'})[point.index]+'开始步行')
  canvas.focus()
 }
 function move(dx,dz){
  const nx=x+dx,nz=z+dz,py=walkFloor(nx,nz,y,st)
  if(py===undefined)return false
  x=nx;z=nz;y=py;return true
 }
 function step(dt){
  const speed=held.ShiftLeft?4.2:2.05
  const a=(held.KeyW||held.ArrowUp?1:0)-(held.KeyS||held.ArrowDown?1:0)
  const b=(held.KeyD?1:0)-(held.KeyA?1:0)
  az+=((held.ArrowRight?1:0)-(held.ArrowLeft?1:0))*1.5*dt
  const stride=speed*dt/Math.max(1,Math.hypot(a,b)),dx=stride*(Math.sin(az)*a+Math.cos(az)*b),dz=stride*(-Math.cos(az)*a+Math.sin(az)*b)
  if((a||b)&&!move(dx,dz)&&!move(dx,0))move(0,dz)
  cam.position.set(x,footing(x,z,season,allowed("pontoon",st),st.fallen,st.sag)+1.62,z)
  aim.set(x+Math.sin(az)*Math.cos(elev),cam.position.y+Math.sin(elev),z-Math.cos(az)*Math.cos(elev))
 }
 function along(path,d){
  if(path!==rail){az=0;elev=0;held={};walking=false;fly=false;fieldOfView(58);sunDirty=true}
  rail=path;distanceOnRail=d
 }
 function follow(i){rail=null;fly=i;walking=false;fieldOfView(52)}
 function render(t,env,crewOn,snap){
  st=snap?.state||state(t)
  if(st.season!==season){build(st.season);if(walking)walk(false)}
  if(rail){
   const view=rail.at(distanceOnRail,az,elev)
   cam.position.set(...view.eye);aim.set(...view.target)
  }else if(walking){
   let dt=clamp(env-last,0,.45)
   do{step(Math.min(dt,.045));dt-=.045}while(dt>0)
  }
  else if(fly!==false){
   const a=snap?.actors[fly]||actor(t,fly),hd=V(Math.sin(a.theta),0,Math.cos(a.theta))
   aim.set(a.x,a.y+1.29,a.z).addScaledVector(hd,1.3)
   cam.position.set(a.x,a.y+1.78,a.z).addScaledVector(hd,-3.26).add(V(-hd.z*.64,0,hd.x*.64))
   cam.position.y=Math.max(cam.position.y,height(cam.position.x,cam.position.z)+1.4)
  }else cam.position.setFromSpherical(offset).add(aim)
  // A small soft fill for silver bands and damp timber in shaded inserts.
  const distance=cam.position.distanceTo(aim)
  fill.position.copy(cam.position);fill.position.y+=.58
  fill.intensity=walking?0:(1-smooth(3.2,7.5,distance))*[2.5,6.1,2.8,1.9][season]
  cam.lookAt(aim);last=env
  scene.userData.sunDirty=sunDirty
  const far=cam.position.y>20||distance>50?1800:season===1?92:132
  if(cam.far!==far){cam.far=far;cam.updateProjectionMatrix()}
  // The five-second premonition is a visible possibility only. Never pass
  // its gate, shortcut or water level into the clock, routing or scoring.
  const vision=crewOn&&st.preview
  const imageState=vision?{...st,lift:1,gate:true,roots:true}:st
  haze(env,cam,imageState,snap?.actors);climate(env,imageState,cam,aim);update(env,imageState);actors(t,crewOn,snap?.actors,st)
  scene.userData.contacts=bootPositions(scene,cam,crewOn)
  canvas.classList.toggle('premonition',!!vision)
  const key=[vision,st.gate,st.roots,st.fallen,st.open,st.tied,st.low,st.floating,st.wedge,st.lift,st.fallT,st.drop,st.sag,st.impact,crewOn,crewOn?Math.floor(t*(software?3:15)):0,st.swept].join()
  if(sunDirty||shadowPos.distanceTo(aim)>3||moving!==key){
   renderer.shadowMap.needsUpdate=true;sunDirty=false;shadowPos.copy(aim);moving=key
  }
  renderer.info.reset()
  if(quality&&lens)lens.draw(scene,season);else if(renderer.cpu)renderer.render(scene,cam,season,env);else renderer.render(scene,cam)
  Object.assign(stats,{frames:stats.frames+1,season,quality,calls:renderer.info.render.calls,triangles:renderer.info.render.triangles,
   eye:cam.position.toArray(),aim:aim.toArray(),width:canvas.width,height:canvas.height,post:!!(quality&&lens)})
 }
 canvas.onpointerdown=e=>{canvas.focus();canvas.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY];if(fly!==false){fly=false;offset.setFromVector3(cam.position.clone().sub(aim))}}
 canvas.onpointermove=e=>{
  if(!drag)return
  const dx=(e.clientX-drag[0])*.006,dy=(e.clientY-drag[1])*.006
  drag=[e.clientX,e.clientY]
  if(walking||rail){az+=rail?-dx:dx;elev=clamp(elev-dy,-1.39,1.39)}
  else{offset.theta-=dx;offset.phi=clamp(offset.phi-dy,.02,1.91)}
 }
 canvas.onlostpointercapture=canvas.onpointercancel=()=>drag=null
 canvas.onwheel=e=>{e.preventDefault();if(fly===false&&!walking&&!rail)offset.radius=clamp(offset.radius*Math.exp(e.deltaY*.001),1.12,231)}
 canvas.onkeydown=e=>{if(walking&&/^(Arrow|Key[WASD]|Shift)/.test(e.code)){e.preventDefault();e.stopPropagation();held[e.code]=1}}
 canvas.onkeyup=e=>held[e.code]=0;canvas.onblur=()=>held={}
 resize();preset(1)
 return {stats,software,cpu:!context,resize,preset,insert,along,walk,follow,render,get walking(){return walking},get flying(){return fly!==false},
  setGray(b){
    if(!scene)return
    scene.userData.gray=b
    scene.traverse(o=>{
     if(!o.isMesh||o.material?.isShaderMaterial||o.material?.transparent)return
     if(!b&&o.userData.nativeMat){o.material=o.userData.nativeMat;delete o.userData.nativeMat}
     if(b&&!o.userData.nativeMat){
      o.userData.nativeMat=o.material
      if(o.material.alphaTest>0){
       if(!o.userData.grayLeaf){
        const m=gray.clone();m.map=o.material.map;m.alphaTest=o.material.alphaTest
        m.onBeforeCompile=sh=>{sh.fragmentShader=sh.fragmentShader.replace('#include <map_fragment>','diffuseColor.a *= texture2D(map,vMapUv).a;')}
        o.userData.grayLeaf=m
       }
       o.material=o.userData.grayLeaf
      }else o.material=gray
     }
    })
   },get gray(){return !!scene?.userData.gray},
  setQuality(b){quality=b;renderer.shadowMap.enabled=b;resize();sunDirty=true},
  close(){lens?.dispose();dispose(scene);renderer.dispose();renderer.forceContextLoss()}}
}
