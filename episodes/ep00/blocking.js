// Meter-based blocking marks. Each pair files out in its own lane.
// Standing proxies show occupied space, not actor animation.
import * as T from 'three';
import {travel} from './walk.js';

function track(points) {
 const d=[0];
 for(let i=1;i<points.length;i++){
  const [x,z]=points[i-1],[u,v]=points[i];
  d.push(d[i-1]+Math.hypot(u-x,v-z))
 }
 const length=d.at(-1);
 function at(q){
  const s=Math.min(1,Math.max(0,q))*length;
  let j=1;while(s>d[j]&&j<d.length-1)j++;
  const a=points[j-1],b=points[j],t=(s-d[j-1])/(d[j]-d[j-1]);
  return [a[0]+(b[0]-a[0])*t,0,a[1]+(b[1]-a[1])*t]
 }
 return {at,points,length}
}
export const lines=[];
for(const side of [-1,1])for(let i=0;i<3;i++){
 const s=side,z=1.7*(1-i),u=s*(2.73+i*1.1),mark=[s*2.71,z];
 const arrive=track([[s*(2+3*i),7.5],[u,4.42],[u,z+1.05],mark]);
 const stepIn=track([mark,[mark[0],z+.84],[s*1.17,z+.84],[s*1.17,z]]);
 const depart=track([mark,[s*2.71,z-2.9],[s*2.71,-6.1+z],[s*.95,-9+z],[s*.95,-12.17+z]]);
 lines.push({arrive,stepIn,depart});
}
export const duration=24;
export function phase(t){
 const pull=Math.min(1,Math.max(0,(t-7)/.85));
 const positions=lines.map(({arrive,stepIn,depart})=>{
  if(t<7)return arrive.at(1-(6.85-t)*1.76/arrive.length);
  if(t<12)return stepIn.at((t-8)/2.8);
  if(t<15)return stepIn.at((14.8-t)/2.8);
  return depart.at((t-15)/8.6)
 });
 return {pull,positions,label:t<7?'六路到桌':t<8?'拉椅':t<11?'绕至座前':t<12?'座前站位':t<15?'退回侧道':'两列前往出发门'};
}

// Dolly around the suspended ring, keeping the two columns in frame.
export function blockLens(camera,t){
 const clamp=(v,a,b)=>Math.min(Math.max(v,a),b);
 const ease=u=>{u=clamp(u,0,1);return u*u*(3-2*u)};
 const sweep=ease((t-14.8)/8.8),gather=1-ease(t/5.6);
 const slide=ease((t-13)/4.9)*(1-ease((t-19.7)/3.9));
 const narrow=clamp((1.55-camera.aspect)/.65,0,1)*gather;
 camera.position.set(7.2*slide,7.4+1.18*narrow-2.4*slide,10.81-14.8*sweep-3.8*narrow-3.19*slide);
 camera.lookAt(0,.88,.12-13*sweep+3.9*gather+1.5*narrow);
 const lens=clamp(360/Math.PI*Math.atan((.64+.76*gather)/camera.aspect),66,153);
 if(camera.fov!==lens){camera.fov=lens;camera.updateProjectionMatrix()}
}

export function checkBlocking(rooms){
 // Check the ray to each head against a padded envelope around the ring
 // and its three hangers. This is independent of actor-to-actor spacing.
 const box=(x,y,z,w,h,d)=>new T.Box3(new T.Vector3(x-w,y,z-d),new T.Vector3(x+w,y+h,z+d));
 const hardware=[box(0,3.54,-.74,1.98,.85,.87),box(0,3.94,-.15,.12,7.3,.12),
  ...[-1.028,1.028].map(x=>box(x,3.94,-.74,.12,7.3,.12))];
 const ray=new T.Ray(),v=new T.Vector3();
 const views=[21/9,16/9,4/3,9/16].map(a=>new T.PerspectiveCamera(51,a,.083,204));
 let min=Infinity,previous;
 try{
  for(let i=0;i<=duration*60;i++){
   const t=i/60,{pull,positions}=phase(t);
   for(const view of views){
    blockLens(view,t);view.updateMatrixWorld();ray.origin.copy(view.position);
    for(const [x,,z] of positions){
     ray.direction.set(x,1.64,z).sub(ray.origin).normalize();
     if(hardware.some(b=>ray.intersectsBox(b)))throw Error('吊饰挡住头部 · '+t);
     for(const h of [0,1.78]){
      v.set(x,h,z).project(view);
      if(Math.max(Math.abs(v.x),Math.abs(v.y),Math.abs(v.z))>=1)throw Error('排演出画 · '+t+' / '+view.aspect)
     }
    }
   }
   rooms.court.seats(pull);
   for(let k=0;k<6;k++){
    const p=positions[k],a=previous?.[k]||p;
    if(!travel(rooms,a,p[0]-a[0],p[2]-a[2],{garden:0,museum:0},false))throw Error('走位受阻 · '+[k+1,t,...p].join('/'));
    for(const b of positions.slice(0,k)){
     const d=Math.hypot(p[0]-b[0],p[2]-b[2]);min=Math.min(min,d);
     if(d<.64)throw Error('站位重叠 · '+t);
    }
   }
   previous=positions;
  }
  return {samples:6*(duration*60+1),spacing:+min.toFixed(3),aspects:views.length}
 }finally{rooms.court.seats(0)}
}

// Six articulated height gauges with a shared mesh. Legs bend at the
// intersection of two fixed-length limb segments above the moving ankle.
export function createFigures(K,root){
 const group=K.group(root),up=new T.Vector3(0,1,0);
 const mat=new T.MeshStandardMaterial({roughness:.51,metalness:.24,emissive:0x412511,emissiveIntensity:.36});
 const bodies=new T.InstancedMesh(new T.SphereGeometry(1,12,9),mat,6*17);
 bodies.frustumCulled=false;group.add(bodies);
 const gauges=[],dummy=new T.Object3D();
 const colors=[0xffce84,0xff9962,0xffe5b4,0x78ccdf,0x8de3b1,0xb8c1ff];
 for(const c of colors){
  const disc=K.ring(group,new T.MeshBasicMaterial({color:c}),0,.024,0,.30,.012,40);
  disc.rotation.x=-Math.PI/2;gauges.push(disc)
 }
 function frame(t){
  const {positions,pull,label}=phase(t);
  const next=phase(t+.15).positions,prev=phase(t-.15).positions;
  let count=0;
  positions.forEach(([x,y,z],k)=>{
   const [u,,v]=next[k],[a,,b]=prev[k],speed=Math.hypot(u-a,v-b)/.30;
   const inward=k<3?1:-1;
   const yaw=speed>.01?Math.atan2(u-a,v-b):(t>6&&t<15?inward*Math.PI/2:Math.PI);
   const C=Math.cos(yaw),S=Math.sin(yaw);
   const P=(r,h,f=0)=>new T.Vector3(x+C*r+S*f,y+h,z-S*r+C*f);
   const color=new T.Color(colors[k]);gauges[k].position.set(x,.024,z);
   function oval(A,B,w,d=w,pad=0,tint=1){
    const axis=B.clone().sub(A),l=axis.length();
    dummy.position.lerpVectors(A,B,.5);
    dummy.quaternion.setFromUnitVectors(up,axis.normalize());
    dummy.scale.set(w,l*.5+pad,d);dummy.updateMatrix();
    bodies.setMatrixAt(count,dummy.matrix);bodies.setColorAt(count++,color.clone().multiplyScalar(tint));
   }
   const cycle=t*Math.PI*2.5+k*.75,weight=Math.min(1,speed/1.36);
   const pelvis=.902-.021*weight*Math.cos(2*cycle);
   oval(P(0,pelvis-.086),P(0,pelvis+.228),.158,.148);
   oval(P(0,pelvis+.034),P(0,pelvis+.582),.207,.15);
   oval(P(0,pelvis+.46),P(0,pelvis+.669),.071);
   oval(P(0,pelvis+.599,.014),P(0,pelvis+.863,.014),.106,.105);
   for(const side of [-1,1]){
    const r=.095*side,theta=cycle+(side>0?0:Math.PI);
    const swing=Math.sin(theta)*weight,step=Math.max(0,Math.cos(theta))*weight;
    const hip=P(r,pelvis),ankle=P(r,.084+.082*step,.249*swing);
    const length=hip.distanceTo(ankle);
    const knee=hip.clone().lerp(ankle,.5);
    const bend=ankle.clone().sub(hip).normalize().cross(new T.Vector3(C,0,-S));
    knee.addScaledVector(bend,Math.sqrt(Math.max(0,.438**2-(length*.5)**2)));
    oval(hip,knee,.088,.088,.058,.65);oval(knee,ankle,.066,.066,.044,.65);
    oval(ankle.clone().add(new T.Vector3(-.034*S,-.030,-.034*C)),P(r,.054+.082*step,.249*swing+.142),.053,.053,.042,.43);
    const arm=.21*side,shoulder=P(arm,pelvis+.486),elbow=P(arm,pelvis+.203,-.143*swing),hand=P(arm,pelvis-.08,.054-.228*swing);
    oval(shoulder,elbow,.06,.06,.053);oval(elbow,hand,.048,.048,.045);
    oval(hand,P(arm,pelvis-.168,.054-.228*swing),.039,.039,.019,.8)
   }
  });
  bodies.count=count;bodies.instanceMatrix.needsUpdate=true;bodies.instanceColor.needsUpdate=true;
  return {pull,label}
 }
 return {group,frame}
}
