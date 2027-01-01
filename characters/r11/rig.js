// Human rig in a 1.76 m bind frame. Local +Z is forward. Root motion belongs to the scene.
import * as T from '../r8/three.js'
import {bindArms} from './limbs.js'
import {wristAccessories} from './wrist.js'
const stanceFraction=.564
const span=[.184,.168,.158,.181,.20,.187,.164,.190]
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
// loaded shoulder.
const stance=[
 // foot spread, facing, weight shift, shoulder tilt
 [.103,-.097,.046,.044],
 [.091,.088,.034,.039],
 [.093,-.048,.027,.031],
 [.101,.081,.032,.045],
 [.139,-.073,.039,.043],
 [.108,.022,.018,.019],
 [.079,-.055,.026,.031],
 [.123,.042,.027,.032]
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
 const hip=walk?.049*cos(phase-.13):-.46*stance[i][1]
 const pelvis=q(0,hip,(walk?.014:.024)*load)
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
  const foot=V(s*(walk?.090:stance[i][0]),.087+(walk?lift*(.023+.245*step):0),-.014+(walk?travel*step:stagger*s*1.94))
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
  if(!walk){
   // A planted heel with an independently turned toe on each side.
   const toe=[[-.133,.016],[.046,-.022],[-.039,-.071],[.035,.114],[-.15,.085],[-.044,.148],[-.113,-.021],[-.127,.078]][i][k]
   leg.foot.quaternion.multiply(q(0,toe,0))
  }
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
 const idle=.014*sin(t*1.21+s*.47)+.02*cos(id*1.9+s*.92)
 // Relaxed palms retain the natural cascade from index to little finger.
 // A working grasp replaces these values, so wrist roll never causes a fist.
 const tension=[.31,.32,.51,.44,.33,.51,.39,.53][id]+.048*s*sin(id*1.46+1.12)
 for(let k=0;k<4;k++){
  const start=3+3*k
  // Relax the distal joints in succession, starting at the little finger.
  // Do not apply this bias to the grip socket or the visor contact.
  const free=(id!==0&&id!==4?.015*k+.022:0)
  const curl=grip?
   B.slice(3*k,3*k+3):
   point?k===0?[.013,.025,.014]:[.97+.055*k,1.48,.88]:
   [.064+.098*tension+.027*k+idle,.132+.125*tension+.074*k*tension+idle+free,.064+.075*tension+.046*k*tension+idle*.72+.46*free]
  // Leave a little space at the index web under a heavy curl.
  const spread=point||grip?
   (k-1.57)*.006-(k===0?(point?.121:.037):0):
   [-.062,-.012,.034,.072][k]*(1.16-.31*tension)+.009*sin(1.27*id+s+.93*k)
  joints[start].rotation.set(spread,0,-s*curl[0])
  joints[start+1].rotation.z=-s*curl[1]
  joints[start+2].rotation.z=-s*curl[2]
 }
 const thumb=joints[15],tip=joints[16]
 if(grip){
  thumb.rotation.set(B[12],-s*B[13],-s*B[14],'ZXY')
  tip.rotation.set(B[15],-s*B[16],-s*B[17])
 }else if(point){
  thumb.rotation.set(.165,s*.37,-s*.62,'ZXY')
  tip.rotation.set(.74,s*.12,s*.26)
 }else{
  thumb.rotation.set(.073+.095*tension+idle,s*.115,s*(.146-.069*tension),'ZXY')
  tip.rotation.set(.068+.123*tension,s*.047,s*.075)
 }
}

// Resolve the elbow in the torso frame. The palm has its own frame: a
// contact is tied to the hat or garment instead of driven by a screen angle.
function reach(arm,target,pole,orientation){
 const {upper,fore,hand,twist}=arm
 const a=fore.position,b=hand.position
 const aim=target.clone().sub(upper.position),length=aim.length()
 const along=(length*length+a.lengthSq()-b.lengthSq())/(2*length)
 aim.normalize()
 pole.addScaledVector(aim,-pole.dot(aim)).normalize()
 const elbow=aim.multiplyScalar(along).addScaledVector(pole,sqrt(max(0,a.lengthSq()-along*along)))
 const second=target.clone().sub(upper.position).sub(elbow).normalize()
 upper.quaternion.setFromUnitVectors(a.clone().normalize(),elbow.normalize())
 const axis=b.clone().normalize()
 fore.quaternion.setFromUnitVectors(axis,second.applyQuaternion(upper.quaternion.clone().invert()))
 hand.quaternion.multiplyQuaternions(upper.quaternion,fore.quaternion).invert().multiply(orientation)
 // Axial rotation belongs to the radius, with the residual bend in the wrist.
 const h=hand.quaternion,projection=h.x*axis.x+h.y*axis.y+h.z*axis.z
 twist.quaternion.set(axis.x*projection,axis.y*projection,axis.z*projection,h.w).normalize()
}
function brim(arm,head){
 // Pin the thumb pad below and the index above the right return of A Ye's
 // visor. The other fingers curl away from his brow. Head tilt moves all targets.
 const pivot=V(-.068,.041,.117),roll=q(0,-.207,.041,'YXZ')
 const wrist=V(-.147416,-.012877,.133498).sub(pivot).applyQuaternion(roll).add(pivot).applyQuaternion(head.quaternion).add(head.position)
 const orientation=head.quaternion.clone().multiply(roll).multiply(new T.Quaternion(.950881,-.140135,.248615,.119909).normalize())
 reach(arm,wrist,V(-1,-1.29,.29),orientation)
 const {joints}=arm
 const bend=[[.599,1.64,.784],[1.06,1.33,.54],[1.02,1.32,.61],[1,1.27,.72]]
 for(let k=0;k<4;k++){
  const j=k*3+3
  joints[j].rotation.set([-.088,.005,.038,.088][k],0,bend[k][0])
  joints[j+1].rotation.z=bend[k][1]
  joints[j+2].rotation.z=bend[k][2]
 }
 joints[15].rotation.set(.316,-.144,.505,'ZXY')
 joints[16].rotation.set(-.198,-.108,-.194)
}
// Wrist and elbow targets in the local torso frame, fitted to the
// opening of each trouser pocket. Pin the fingers below the turned welt.
function pocket(arm,i,t){
 const {s,joints}=arm
 const [x,y,z,pole,pitch,turn,adduct]=i===4?
   [.186,-.029,.068,.54,-.082,.24,-.165]:
   s<0?[.173,-.036,.056,.38,-.104,.24,-.16]:[.173,-.035,.056,.41,-.107,.27,-.154]
 const wrist=V(s*x,y+.00045*sin(t*1.13+s),z)
 reach(arm,wrist,V(s*pole,-.08,-1),q(pitch,-s*turn,s*adduct,'ZXY'))
 for(let k=0;k<4;k++){
  const j=3+3*k
  joints[j].rotation.set([-.068,-.01,.024,.046][k],0,-s*(.044+.012*k))
  joints[j+1].rotation.z=-s*(.065+.017*k)
  joints[j+2].rotation.z=-s*(.042+.005*k)
 }
 joints[15].rotation.set(.202,-s*.14,s*.155,'ZXY')
 joints[16].rotation.set(.14,s*.068,s*.09)
}
// Bind-space wrist targets in mm. The elbow follows the two-link solution;
// the fingers relax toward the hip instead of twisting through the wrist.
const rests=[
 null,
 [[225,-64,88,.204,-.144,.576,-.033],[227,-79,57,.102,-.083,.354,.027]],
 [[225,-79,46,.21,-.070,.362,-.012],[225,-68,67,.139,-.129,.565,.008]],
 [[234,-76,65,.39,-.069,.437,-.056],[238,-79,56,.397,-.087,.448,-.046]],
 null,
 [[220,-72,69,.337,-.124,.538,-.026],[217,-82,33,.35,-.064,.347,.019]],
 [null,[181,32,108,.47,-.152,.548,-.266]], // Bag on right, left hand at the jacket hem.
 [[225,-77,49,.364,-.054,.503,.005],[222,-64,85,.312,-.151,.618,-.032]]
]
// At rest the long fingers fold towards the palm in succession. The
// watch, bracelets and bag retain their own sockets and axial rotation.
const easeAtRest=[null,[.59,.45],[.71,.82],null,null,[1.02,.84],null,[.88,.74]]
function settleAtSide(arm,i,t){
 const {s}=arm
 const [x,y,z,pole,pitch,turn,dev]=rests[i][s<0?0:1]
 const phase=(i===6?.15:1)*sin(t*1.13+s*.75+i*.37)
 reach(arm,V(s*(x+.61*phase),y+1.49*phase,z+1.8*phase).multiplyScalar(.001),
   V(s*(pole+.013*phase),-.1,-1),q(pitch+.009*phase,-s*(turn+.017*phase),s*dev,'ZXY'))
 digits(arm,t,false,false,wraps[i],i)
 if(easeAtRest[i]){
  const bend=easeAtRest[i][s<0?0:1],{joints}=arm
  for(let k=0;k<4;k++){
   const j=3+3*k,f=sin(t*.97+i+s*.85+k*.55)
   const arc=bend*(.76+.19*k+.056*f)
   joints[j].rotation.x+=[-.048,-.006,.016,.056][k]+.007*f
   joints[j].rotation.z-=s*.056*arc
   joints[j+1].rotation.z-=s*.215*arc
   joints[j+2].rotation.z-=s*.094*arc
  }
  joints[15].rotation.x-=.072*bend
  joints[16].rotation.x+=.136*bend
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
 const lean=bias+.004*breath+(walk?.018:rest?[.005,.003,.001,.012,.022,-.007,-.009,-.003][i]:0)
 const yaw=walk?-.067*cos(phase-.08):.013*shift+(rest?style[1]:0)+(point?.071:grip?.059:watch?-.058:0)
 const bank=(walk?-.028:rest?-style[3]:-.012)*load
 torso.position.x=(walk?.021:rest?style[2]:.011)*load
 torso.rotation.set(lean,yaw,bank,'YXZ')
 head.rotation.set(-.82*lean+(watch?.4:grip?.16:.01*shift),-.72*yaw+(point?.138:watch?-.05:.022*shift),-.72*bank+.009*sin(i*3+t*.48),'YXZ')
 if(rest){
  head.rotation.x+=[.035,-.014,.036,.046,.018,.001,-.01,.018][i]
  head.rotation.y+=[.008,-.033,-.019,.044,-.057,.017,.013,-.025][i]+.015*sin(.49*t+i)
  head.rotation.z+=[-.027,.042,-.031,.047,-.028,.016,-.006,.013][i]
 }
 stride(r,i,walk,phase,load)
 for(const arm of arms){
  const {upper,fore,hand,s}=arm
  const carrying=i===6&&s<0,active=i===6?s>0:s<0
  const swing=walk?s*cos(phase-.19)*[.94,.78,1.04,.92,1.04,1.08,.81,.89][i]:0
  const lift=walk?sin(phase+.29)*s:0
  const settle=.012*shift+.007*breath+.024*s*load
  // Chest expansion and the loaded shoulder move the cloth with the arm.
  const asym=rest&&i!==0&&i!==4?[0,.0029,.0018,.0042,0,.0015,.0024,.0022][i]*s*load:0
  upper.position.y=.478+.0019*breath-asym
  upper.position.z=.002*swing
  let twist=-s*(turn+.042*swing+.014*shift)
  let wrist=.158+.033*swing+.019*lift+.026*settle
  let dev=s*[-.021,-.054,.002,-.015,-.025,-.022,-.046,-.054][i]+.012*settle
  if(rest&&i===4&&s<0){
   brim(arm,head)
   continue
  }
  if(rest&&(i===0||(i===4&&s>0))){
   pocket(arm,i,t)
   continue
  }
  if(rest&&!carrying){
   settleAtSide(arm,i,t)
   continue
  }
  if(carrying){
   upper.position.y-=.008
   upper.rotation.set(.044-.112*swing,0,-.103)
   fore.rotation.set(-.089-.036*swing,0,-.018)
   twist=.206;wrist=.048;dev=.115
   r.bag.rotation.x=walk?.082*cos(phase-.43):-.006*breath
  }else if(active&&point){
   upper.rotation.set(-1.226+.011*breath+.067*sin(i*1.8),0,-s*.01)
   fore.rotation.set(-.468+.011*shift-.044*sin(i*1.8),0,-s*(.071+.047*cos(i*2.4)))
   twist=-s*.45;wrist=.082;dev=.017*s
  }else if(active&&watch){
   upper.rotation.set(-.74,0,-s*.091)
   fore.rotation.set(-1.72,-s*.063,-s*1.102)
   twist=-s*1.10;wrist=.045;dev=s*.042
  }else if(active&&grip){
   upper.rotation.set(-.555+.009*breath+.071*sin(i*2.7),0,s*.072)
   fore.rotation.set(-1.107-.025*shift,0,-s*.248)
   twist=-s*.128;wrist=.096;dev=.067*s
  }else{
   upper.rotation.set(.069+settle-.303*swing,0,s*(splay+.008*s*load))
   fore.rotation.set(-.219-.062*max(0,swing)-settle-.027*lift,0,s*(splay*.32-.015))
  }
  arm.twist.quaternion.setFromAxisAngle(hand.position.clone().normalize(),-twist)
  hand.quaternion.copy(arm.twist.quaternion).multiply(q(wrist,0,dev))
  digits(arm,t,carrying||(active&&grip),active&&point,wraps[i],i)
 }
}
