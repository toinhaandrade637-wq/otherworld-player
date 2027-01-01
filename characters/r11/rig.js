// Human rig in a 1.76 m bind frame. Local +Z is forward. Root motion belongs to the scene.
import * as T from '../r8/three.js'
import {bindArms} from './limbs.js'
import {wristAccessories} from './wrist.js'
const stanceFraction=.564
const span=[.192,.174,.170,.19,.20,.193,.176,.202]
function bone(parent,name,x,y,z){
 const b=new T.Bone()
 b.name=name
 b.position.set(x,y,z)
 parent.add(b)
 return b
}
export function makeRig(c){
 const root=new T.Group()
 root.name=c.name
 const torso=bone(root,'Spine',0,.960,0),head=bone(torso,'Head',0,.665,.014)
 const arms=[], legs=[]
 for(const s of [-1,1]){
  const side=s<0?'Right':'Left'
  const upper=bone(torso,side+'Arm',s*span[c.id],.478,0)
  const fore=bone(upper,side+'ForeArm',s*.038,-.307,-.018)
  const hand=bone(fore,side+'Hand',s*.002,-.260,.028)
  arms.push({upper,fore,hand,s,side:s,lower:fore})
  const hip=bone(root,side+'UpLeg',s*.090,.910,0)
  const shin=bone(hip,side+'Leg',s*.012,-.426,.008)
  const foot=bone(shin,side+'Foot',s*.004,-.397,-.022)
  legs.push({upper:hip,shin,foot,s,side:s,lower:shin})
 }
 // To lock the stationary foot, advance the caller's root by this many
 // metres per second multiplied by its current height / 1.76.
 const [hz,step]=profiles[c.id]
 const rig={root,torso,head,arms,legs,walkSpeed:2*hz*step/stanceFraction}
 bindArms(c,rig,bone)
 wristAccessories(c,rig)
 root.updateMatrixWorld(true)
 return Object.assign(rig,{pose:(t=0,action='idle')=>pose(rig,c.id,t,action),deform(){}})
}

const {sin,cos,PI,min,max,sqrt}=Math
const V=(...a)=>new T.Vector3(...a),q=(...a)=>new T.Quaternion().setFromEuler(new T.Euler(...a))
const profiles=[
 // gait Hz, half-step, idle support, lean, palm turn, splay, foot lead
 [.93,.209,-.64,.021,.41,.022,.012],
 [.84,.135,.72,.012,.37,.072,-.026],
 [1.02,.183,-.38,.021,.49,.057,.015],
 [.87,.190,.42,.043,.36,.039,-.019],
 [.99,.219,.71,.038,.39,.046,.027],
 [.97,.210,-.73,.027,.34,.011,-.021],
 [.81,.108,.69,.006,.31,.017,.018],
 [.90,.205,-.56,.019,.38,.012,.016]
]
// Stance measured in the rest frame. Hands settle independently with the
// loaded shoulder. The last two columns are elbow flexion and forearm roll.
const stance=[
 // foot spread, facing, weight shift, shoulder tilt, right/left elbow, right/left pronation
 [.099,-.048,.027,.036,[.518,.316],[.91,.68]],
 [.096,.068,.029,.032,[.347,.412],[.74,.91]],
 [.102,-.042,.021,.023,[.297,.351],[.93,.72]],
 [.117,.074,.029,.044,[.463,.303],[.83,.65]],
 [.132,-.057,.037,.038,[.337,.57],[.66,1.07]],
 [.111,.024,.019,.025,[.323,.271],[.78,.85]],
 [.092,-.043,.03,.026,[.089,.442],[.028,.86]],
 [.123,.038,.022,.031,[.274,.39],[.81,.71]]
]
function limbPose(leg,foot){
 const a=leg.shin.position,b=leg.foot.position
 const d=foot.clone().sub(leg.upper.position),L=d.length()
 const proj=(a.lengthSq()-b.lengthSq()+L*L)/(2*L)
 const n=d.divideScalar(L)
 const pole=V(leg.s*.052,0,1)
 pole.addScaledVector(n,-pole.dot(n)).normalize()
 const knee=n.multiplyScalar(proj).addScaledVector(pole,sqrt(max(0,a.lengthSq()-proj*proj)))
 const qa=leg.upper.quaternion.setFromUnitVectors(a.clone().normalize(),knee.clone().normalize())
 const qb=new T.Quaternion().setFromUnitVectors(b.clone().normalize(),foot.clone().sub(leg.upper.position).sub(knee).normalize())
 leg.shin.quaternion.copy(qa).invert().multiply(qb)
 leg.foot.quaternion.copy(qb).invert()
}

function stride(r,i,walk,phase,load){
 const {legs,torso}=r
 const [,step,,,,,stagger]=profiles[i]
 const duty=stanceFraction,air=1-duty
 const hip=walk?.049*cos(phase-.13):.15*stagger
 const pelvis=q(0,hip,(walk?.014:.003)*load)
 const targets=[]
 let y=walk?.906:.910
 for(const leg of legs){
  const s=leg.s
  const u=((phase/(2*PI)+(s>0?.5:0))%1+1)%1
  const f=max(0,(u-duty)/air)
  // Equal and opposite projected velocity during stance. The Hermite
  // return has the same velocity at heel-strike and toe-off.
  const travel=u<duty?1-2*u/duty:2*f*f*(3-2*f)-1-(2*air/duty)*f*(1-f)*(1-2*f)
  const lift=sin(PI*f)**2
  const foot=V(s*(walk?.090:stance[i][0]),.087+(walk?lift*(.023+.245*step):0),-.014+(walk?travel*step:stagger*s))
  const p=leg.upper.position.set(s*.09,0,0).applyQuaternion(pelvis)
  p.x+=torso.position.x
  const reach=leg.shin.position.length()+leg.foot.position.length()-.00016
  y=min(y,foot.y-p.y+sqrt(max(0,reach*reach-(foot.z-p.z)**2-(foot.x-p.x)**2)))
  targets.push(foot)
 }
 torso.position.y=y+.050
 legs.forEach((leg,k)=>{
  leg.upper.position.y+=y
  limbPose(leg,targets[k])
 })
}

// Rotation targets fitted to each hand's normalised elliptical socket.
// The first twelve values are flexion at MCP, PIP, DIP for each digit.
// The final six give the thumb opposition and distal joint orientations.
const wraps=[
 [0.501,1.5279,0.2725,0.6696,1.6423,0.19,0.5227,1.5711,0.2135,0.4499,0.9403,0.7586,0.2737,-0.3591,0.648,0.4897,-0.0642,-0.5913],
 [0.4883,1.6066,0.2968,0.6519,1.7363,0.19,0.5055,1.6538,0.24,0.4274,1.0059,0.8209,0.2206,-0.3902,0.6337,0.3728,0.0325,-0.5737],
 [0.4868,1.6162,0.2994,0.6499,1.7474,0.19,0.5033,1.6638,0.2425,0.4247,1.0136,0.8295,0.2187,-0.3936,0.632,0.3682,0.0243,-0.571],
 [0.4944,1.5688,0.2857,0.6603,1.6917,0.19,0.5143,1.6137,0.2295,0.438,0.9747,0.789,0.2415,-0.3655,0.6395,0.4668,-0.0467,-0.5955],
 [0.5179,1.4261,0.2341,0.6943,1.5118,0.19,0.5432,1.4611,0.19,0.4811,0.8502,0.7017,0.2874,-0.3519,0.6651,0.4834,0.0445,-0.574],
 [0.5111,1.4669,0.2509,0.6841,1.5654,0.19,0.5348,1.5069,0.19,0.4683,0.8871,0.7207,0.2682,-0.3507,0.661,0.4938,-0.0643,-0.5767],
 [0.4826,1.6427,0.3064,0.6441,1.7777,0.19,0.4973,1.6915,0.2489,0.4168,1.0372,0.8491,0.2128,-0.3952,0.6253,0.3659,0.0243,-0.5729],
 [0.512,1.4611,0.2486,0.6855,1.5579,0.19,0.536,1.5004,0.19,0.4701,0.8819,0.7177,0.2676,-0.3498,0.6622,0.4951,-0.0648,-0.5754]
]
function digits(a,t,grip,point,B,id){
 const {s,joints}=a
 const idle=.019*sin(t*1.28+s*.47)+.039*cos(id*1.9+s*.92)
 for(let k=0;k<4;k++){
  const start=3+3*k
  const curl=grip?
   B.slice(3*k,3*k+3):
   point?k===0?[.013,.025,.014]:[.97+.055*k,1.48,.88]:
   [.098+.045*k+idle,.199+.096*k+idle,.085+.066*k+idle*.72]
  const spread=point||grip?(k-1.57)*.006:[-.111,-.025,.049,.157][k]+.008*sin(1.27*id+s)
  joints[start].rotation.set(spread,0,-s*curl[0])
  joints[start+1].rotation.z=-s*curl[1]
  joints[start+2].rotation.z=-s*curl[2]
 }
 const thumb=joints[15],tip=joints[16]
 if(grip){
  thumb.rotation.set(B[12],-s*B[13],-s*B[14],'ZXY')
  tip.rotation.set(B[15],-s*B[16],-s*B[17])
 }else if(point){
  thumb.rotation.set(.28,s*.37,-s*.62,'ZXY')
  tip.rotation.set(.74,s*.12,s*.26)
 }else{
  thumb.rotation.set(.135+idle,s*.102,s*.112,'ZXY')
  tip.rotation.set(.079,s*.04,s*.092)
 }
}

function pose(r,i,t,action){
 const {torso,head,arms}=r
 const [hz,,support,bias,turn,splay]=profiles[i]
 const walk=action==='walk',watch=action==='watch',grip=action==='grip',point=action==='point'
 const rest=action==='idle',style=stance[i]
 const phase=t*2*PI*hz,breath=sin((1.42+.065*i)*t+.84*i)
 const shift=sin(.78*t+2.03*i)
 const load=walk?-sin(phase-.17):support+.078*shift
 const lean=bias+.004*breath+(walk?.018:0)
 const yaw=walk?-.067*cos(phase-.08):.013*shift+(rest?style[1]:0)+(point?.071:grip?.059:watch?-.058:0)
 const bank=(walk?-.028:rest?-style[3]:-.012)*load
 torso.position.x=(walk?.021:rest?style[2]:.011)*load
 torso.rotation.set(lean,yaw,bank,'YXZ')
 head.rotation.set(-.82*lean+(watch?.4:grip?.16:.01*shift),-.72*yaw+(point?.138:watch?-.05:.022*shift),-.72*bank+.009*sin(i*3+t*.48),'YXZ')
 stride(r,i,walk,phase,load)
 for(const arm of arms){
  const {upper,fore,hand,s}=arm
  const carrying=i===6&&s<0,active=i===6?s>0:s<0
  const swing=walk?s*cos(phase-.19):0
  const lift=walk?sin(phase+.29)*s:0
  const settle=.012*shift+.007*breath+.024*s*load
  upper.position.y=.478+.0019*breath
  upper.position.z=.002*swing
  let twist=-s*(turn+.042*swing+.014*shift)
  let wrist=.158+.033*swing+.019*lift+.026*settle
  let dev=s*[-.021,-.054,.002,-.015,-.025,-.022,-.046,-.054][i]+.012*settle
  if(carrying){
   upper.rotation.set(.026-.112*swing,0,-.118)
   fore.rotation.set(-.089-.036*swing,0,-.018)
   twist=.028;wrist=.034;dev=.128
   r.bag.rotation.x=walk?.082*cos(phase-.43):-.006*breath
  }else if(active&&point){
   upper.rotation.set(-1.226+.011*breath,0,-s*.01)
   fore.rotation.set(-.468+.011*shift,0,-s*.071)
   twist=-s*.45;wrist=.082;dev=.017*s
  }else if(active&&watch){
   upper.rotation.set(-.74,0,-s*.091)
   fore.rotation.set(-1.72,-s*.063,-s*1.102)
   twist=-s*1.10;wrist=.045;dev=s*.042
  }else if(active&&grip){
   upper.rotation.set(-.555+.009*breath,0,s*.072)
   fore.rotation.set(-1.107-.025*shift,0,-s*.248)
   twist=-s*.128;wrist=.096;dev=.067*s
  }else if(rest){
   const side=s<0?0:1,bend=style[4][side]
   // Let the elbow fall back, never command the wrist directly through a cuff.
   const restZ=splay-(.019+.044*(bend-.28))+[-.002,.002,.007,-.004,.003,.005,-.009,-.006][i]
   upper.rotation.set(.035+.104*(bend-.28)+settle*.63,0,s*restZ-.21*bank)
   const pocket=(i===0&&s<0)||(i===4&&s>0)
   fore.rotation.set(-bend-.015*breath-.008*shift-(pocket?.14:0),0,s*(.32*splay-.008-(pocket?.124:0))-.48*bank)
   twist=-s*(style[5][side]+.192+.027*shift)
   wrist=(pocket?.29:.027)+.026*(bend-.28)+.014*breath
   dev=s*(-.086+.032*cos(2*i+s)-(pocket?.24:0))
  }else{
   upper.rotation.set(.069+settle-.303*swing,0,s*(splay+.008*s*load))
   fore.rotation.set(-.219-.062*max(0,swing)-settle-.027*lift,0,s*(splay*.32-.015))
  }
  arm.twist.quaternion.setFromAxisAngle(hand.position.clone().normalize(),-twist)
  hand.quaternion.copy(arm.twist.quaternion).multiply(q(wrist,0,dev))
  digits(arm,t,carrying||(active&&grip),active&&point,wraps[i],i)
 }
}
