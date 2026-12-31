import {portraitFit} from './portraitFit.js'
// Mandibular angle, chin and masseter widths, in millimetres.
// Keep the scalp measurements fixed so the fitted hairline does not move.
const {sin,cos,abs,exp,min,max,sqrt,PI}=Math
const g=x=>exp(-x*x)
const smooth=x=>{x=min(1,max(0,x));return x*x*(3-2*x)}
const widths=[[4.9,2.6,1.4],[3.1,1.2,1.9],[2.9,1.8,2.6],[3.8,2.8,1.2],[3.7,2.4,1.1],[2.8,2.7,2.2],[3.7,1.2,1.9],[6.1,4.2,2.5]]
export function jawWidth(id,y){
 const [angle,chin,cheek]=widths[id]
 return smooth((115+y)/9)*(angle*g((y+77)/22)+chin*g((y+101)/12)+cheek*g((y+50)/24))
}
// Lateral envelope at depths of 0 .. 110 mm below the eye line. Keep the
// zygoma high and carry a continuous convex arc into the gonial turn.
// The cubic B-spline is C2 between sections. Its end blends leave both
// the eye sockets and the mental tubercle on the original local rig.
const cheekProfile=[
 [72.6,72.4,71.6,70.3,68.8,67.1,64.7,61.4,56.2,47.9,36.5,23.2],
 [76,75.2,74.2,73,71.6,69.6,66.7,62.4,56.5,48,36.1,21.2],
 [76,74.4,73.9,72.9,71.5,69.5,66.7,62.4,56.6,48.2,36,20.2],
 [76,73.7,72.1,71,69.7,68.2,66,62.8,57.8,50,38.3,22.2],
 [76,74.5,73.5,72.4,71.3,70,68,65.3,61.3,55.5,46.4,32.2],
 [76,73.3,72.2,71.3,70.3,69.1,67.2,64.5,60.8,55.2,46.4,31.8],
 [76,74.2,73.1,71.8,70.3,68.3,65.4,61.6,56.6,49.8,41.6,29.6],
 [76,73.5,72.4,71.8,71.1,70.2,68.9,67,63.9,58.2,48.6,36.1]]
export function cheekRadius(id,y,raw){
 if(y>=-4||y<=-111)return raw
 const profile=cheekProfile[id],v=-y*.1,j=min(10,Math.floor(v)),t=min(1,v-j),b=1-t
 const radius=(b*b*b*profile[max(0,j-1)]+(4-6*t*t+3*t*t*t)*profile[j]+
  (1+3*t+3*t*t-3*t*t*t)*profile[j+1]+t*t*t*profile[min(11,j+2)])/6
 const k=smooth((-y-4)/13)*smooth((y+109)/36)
 // Lin and Xu both narrow continuously from the masseter into a rounded
 // mental pad. The shared cheek envelope held too much lower-jaw width and
 // produced a straight, square ear-to-chin line in side view. Keep the upper
 // cheek unchanged and taper only the lower third by a measured, sub-8%
 // amount so the neck join stays registered.
 const jawTaper=id===0?1-.075*smooth((-y-58)/45):id===6?1-.06*smooth((-y-58)/45):1
 return raw+(radius*jawTaper-raw)*k+portraitFit(id,y)
}
// Soft tissue in depth. The cheek pad is strongest below the orbital rim
// and anterior to the masseter. The latter broadens toward the lower ramus,
// then tapers smoothly into the chin. Both lobes are measured in mm.
const cheekDepth=[[3.25,1.78],[3.52,1.36],[3.87,1.62],[3.28,1.87],[3.41,2.06],[2.78,2.22],[2.65,1.48],[2.51,2.04]]
export function cheekPad(id,x,y){
 const a=abs(x)
 if(a<16||y>-6||y<-107)return 0
 const [fat,muscle]=cheekDepth[id]
 const mid=fat*g((a-42-.072*(y+38))/21)*g((y+42)/24)
 const jaw=muscle*g((a-52-.21*(y+63))/16)*g((y+62)/25)
 const chin=.94*g((a-27)/14)*g((y+85)/16)
 return smooth((a-16)/15)*smooth((-y-6)/12)*smooth((y+107)/14)*(mid+jaw+chin)
}
// Avoid a kink at the transition from a flattened anterior ellipse to the
// rounded rear cranium; this also smooths the grazing specular response.
export function anterior(cs){
 return cs*smooth((cs+.40)/.69)
}
// Rotate the jaw margin down under the ear; keep the anterior teeth and
// the throat clear. The lower contour should not trace a ruler-straight
// line from nape to chin.
export function mandible(x,y,z,female,id,pigment){
 if(y>-15)return y
 const side=smooth((abs(x)-12)/36)
 const ramus=(female?3.55:4.35)*side*g((y+71)/26)*g((z+11)/41)
 // The throat axis is posterior to the eye rig. Turn the underside of
 // the jaw into it over the last 20 mm, keeping lip and chin registered.
 const width=female?46:id===4?54.5:51
 const dist=Math.hypot(x*(56/width),z+28)-56
 const submental=smooth((-y-52)/37)*smooth((50-z)/24)
 const returnCurve=submental*smooth((18-dist)/31)
 const shade=1-(id===0?.197:.115)*returnCurve
 pigment.multiplyScalar(shade)
 // Roll the underside up toward the throat. Pull the lateral underside
 // off the chin plane so there is no flat platform in a profile view.
 const tuck=smooth((-y-63)/43)
 const slope=8.38*smooth((72-z)/64)+2.3*smooth((abs(x)-4)/29)
 // A continuous submental curve. The widest part at the transition
 // between the mental pad and throat used to collapse onto one pole.
 const underside=smooth((-y-92)/20)*(1.54-1.54*g((z-60)/16))
 return y-ramus-(2.73+1.42*side)*returnCurve+tuck*slope+underside
}
// Distribute the last 20 mm of the chart over the temporal surface.
// A clamped one-pixel column would extrude horizontal streaks at yaw.
export function templeUV(a,width,id){
 const t=abs(a),c=id===0?112:80,side=a<0?-1:1
 const join=.924
 const extension=id===0?max(0,t-.595)*19:0
 if(t<=join)return side*(width*sin(t)+extension)
 const start=width*sin(join)+(id===0?(join-.595)*19:0)
 const u=min(1,(t-join)/1.56),extent=c-.84-start
 const slope=min(2.32,(width*cos(join)+(id===0?19:0))*1.56/extent)
 return side*(start+extent*(u*u*(3-2*u)+slope*u*(1-u)*(1-u)))
}
// Fit the root to the local skull ellipse. Evaluate its lateral coordinate
// at each helix vertex; a fixed x on different skulls slices off the tragus.
// The rear return is hidden *inside* the skull. The anterior attachment
// tapers into skin independently of the standing helix.
export function pinna(u,r,sign,id,female,envelope,Color){
 const a=u*2*PI,dy=sin(a)*r,dx=cos(a)*r*(1+dy*.15)
 const y=-8.1+dy*(female?27.85:id===0?28.65:29.42)-.65*dx+1.2*g((dy+.93)/.24)
 const z=-8.5-dx*(female?15.5:16.3)-dy*4.88+2.7*g((dx+.81)/.39)
 const [w,front,back]=envelope(y)
 const norm=(2*z-front-back)/(front-back)
 const t=norm>0?norm/(1.31-.31*norm*norm):norm
 const base=w*sqrt(max(0,1-t*t))
 const anterior=smooth((dx+.875)/.693)
 const helix=g((r-.844)/.113)*(.75+.25*dy)
 const anti=g((r-.504)/.122)*smooth((dy+.39)/.62)
 const concha=g((dx+.058)/.265)*g((dy+.14)/.362)
 const tragus=g((dx+.45)/.155)*g((dy+.18)/.217)
 const lobe=g((dx+.22)/.43)*g((dy+.68)/.224)
 // The superior and inferior crura separate around the triangular fossa.
 const fork=g((dx-.12+dy*.89)/.094)*g((dy-.45)/.29)
 const floor=g((dy-.16+.06*dx)/.094)*g((dx+.225)/.36)
 const canal=g((dx+.289)/.169)*g((dy+.168)/.14)
 const notch=g((dx+.24)/.18)*g((dy+.425)/.119)
 const ridge=3*helix+2.07*anti-2.01*concha+2.18*tragus+1.35*lobe+1.25*fork+.99*floor-1.07*canal-1.04*notch
 const flare=(female?4.86:5.16)*(1+.82*dx)*(1-.48*dy*dy)+ridge
 // The earlobe feathers into the cheek on the front edge. The rolled
 // return belongs to the free helix only, not the attached preauricle.
 const rolled=smooth((dx+.51)/.72)*smooth((dy+1.09)/.43)
 const lift=.13+anterior*flare
 const roll=smooth((r-.71-.174*rolled)/(.29-.174*rolled))
 const x=sign*(base+lift*(1-roll)-roll*(.31+2.29*rolled))
 const tone=[1.05,1.26,1.14,1.04,.97,1,1.17,1.075][id]
 const shade=tone*(1+.089*helix+.032*dy-.21*concha+.06*lobe-.043*roll-.31*canal+.062*floor+.075*fork-.14*notch)
 return [x,y,z,new Color(1.09,1.033,1.025).multiplyScalar(shade),.5+.433*dx,.5+.439*dy]
}

// The skin at the anterior root is continuous with the temple. A short
// vertex-alpha falloff keeps the independent ear sample from making a
// hard cut here, without flattening the standing helix behind that root.
export function rootBlend(mesh,Attribute,envelope,chin){
 const geo=mesh.geometry,rgb=geo.attributes.color,uv=geo.attributes.uv
 const rgba=new Float32Array(rgb.count*4)
 for(let k=0;k<rgb.count;k++){
  const dx=(uv.getX(k)-.5)/.433,dy=(uv.getY(k)-.5)/.439
  const inner=smooth((dx+.91-.22*dy*dy)/.76)
  const rim=smooth((.982-Math.hypot(dx/(1+dy*.15),dy))/.18)
  const p=geo.attributes.position,y=p.getY(k),outer=abs(p.getX(k))-envelope(y<0?y/chin:y)[0]
  const silhouette=smooth((outer+1.88)/1.28)
  const opacity=max(silhouette,inner*(rim+(1-rim)*smooth((dx+.36)/.61)))
  rgba[4*k]=rgb.getX(k);rgba[4*k+1]=rgb.getY(k)
  rgba[4*k+2]=rgb.getZ(k);rgba[4*k+3]=opacity
 }
 geo.setAttribute('color',new Attribute(rgba,4))
 mesh.material.transparent=true
 mesh.material.alphaTest=.028
 mesh.renderOrder=-1
}
