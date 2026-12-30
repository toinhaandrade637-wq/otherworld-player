// All stations in metres. Triples here are x,z,finished floor. North = -Z.
export const paths = {
  camp:[[-88,101,4],[-88,88,4],[-91,79,4.56],[-98,69,5.6],[-100,61,6.16],[-97,53,5.94],[-91,45,5.34],[-90,37,4.74],[-92,30,4],[-92,24,4]],
  gate:[[-92,24,4],[-90,14,4.55],[-83,7,5.3],[-77,4,5.92],[-68,3,6.12],[-60,-3,6.4],[-57,-12,6.85],[-55,-23,7.7],[-55,-32,8],[-51.9,-33,8]],
  bypass:[[-92,24,4],[-101,16,4.7],[-108,1,6.28],[-107,-13,7.72],[-98,-25,8.7],[-84,-30,8.2],[-73,-32,8.04],[-64,-35,8],[-55,-32,8]],
  shore:[[-92,24,4],[-87,26,4],[-77,32,4.6],[-60,33,5.41],[-45,37,5.2],[-34,44,4.45],[-25,47,3.64],[-17,47,3.22],[-8,48,2.9],[8,51,2.45],[14,51,2.45]],
  pontoon:[[14,51,2.45],[32,51,2.45]],
  ford:[[14,51,2.45],[12,59,1.4],[16,65,.45],[23,66,.25],[30,64,.45],[36,58,1.3],[38,54,1.35]],
  bank:[[32,51,2.45],[38,54,1.35],[41,55,1]],
  climb:[[41,55,1],[48,50,1.75],[59,49,2.65],[65,45,3.45],[68,38,4.1],[65,32,4],[59,29,3.6],[54,28,3.18],[50,24,3],[50,21,3]],
  log:[[50,21,3],[50,-1,3]],
  ledge:[[50,-1,3],[50,-7,3.25],[56,-15,4.0],[54,-25,5],[54,-30,5]],
  tower:[[54,-30,5],[49,-38,5.4],[43,-46,6],[44,-55,7],[44,-60,7],[44,-65,7]],
  ridge:[[-51.9,-33,8],[-52,-25,7.8],[-46,-18,7.2],[-36,-12,6.2],[-31,-2,5.2],[-21,10,4.2],[-11,24,3.7],[0,37,3],[8,51,2.45]]
}
export const routes = [
 ['camp','gate'],['camp','shore','pontoon','bank'],
 ['camp','shore','ford','bank','climb','log','ledge'],
 ['camp','shore','ford','bank','climb','log','ledge','tower']
]
export const ids=['01','02','04','05','06','07','08','09','10']
export const names=['森林全貌','巨树营地','疯长花谷','水闸与春祭坛','瀑布河谷','河岸与夏祭坛','巨树峡谷','峡谷高地','中央钟塔']
export const stations=[[0,0],[-88,101],[-92,24],[-55,-32],[-15,-8],[44,56],[50,10],[54,-30],[44,-66]]
export function trace(keys){
 const out=[]
 for(const k of keys){
   const v=paths[k], p=out.at(-1), j=p?v.findIndex(a=>a[0]===p[0]&&a[1]===p[1]):-1
   out.push(...v.slice(j+1))
 }
 return out
}
export const clamp=(n,a=0,b=1)=>Math.max(a,Math.min(b,n))
export const mix=(a,b,f)=>a+(b-a)*f
export function smooth(a,b,n){const u=clamp((n-a)/(b-a));return u*u*(3-2*u)}
export function dist(a,b){return Math.hypot(...a.map((x,i)=>x-b[i]))}
export function length(line){return line.slice(1).reduce((s,b,i)=>s+dist(line[i],b),0)}
export function sample(line,d){
 d=Math.max(0,d)
 for(let i=1;i<line.length;i++){
  const a=line[i-1],b=line[i],l=dist(a,b)
  if(d<=l || i===line.length-1) return [...a.map((v,k)=>mix(v,b[k],clamp(d/l))),Math.atan2(b[0]-a[0],b[1]-a[1])]
  d-=l
 }
}
export function nearest(line,x,z){
 let best=1e9,y=0,at=0,along=0
 for(let i=1;i<line.length;i++){
  const [ax,az,ay]=line[i-1],[bx,bz,by]=line[i],dx=bx-ax,dz=bz-az
  const k=clamp(((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz)),l=Math.sqrt(dx*dx+dz*dz+(by-ay)**2)
  const ds=(x-ax-k*dx)**2+(z-az-k*dz)**2
  if(ds<best){best=ds;y=mix(ay,by,k);at=along+k*l}
  along+=l
 }
 return [Math.sqrt(best),y,at]
}
const river=[[-90,-40],[-45,-43],[-35,-43],[-29,-39],[-19,-28],[-11,-18],[-7,-14],[8,-4],[27,7],[44,21],[51,23],[58,22],[66,23],[80,31],[135,40]]
export function rx(z){
 for(let i=1;i<river.length;i++)if(z<river[i][0])return mix(river[i-1][1],river[i][1],clamp((z-river[i-1][0])/(river[i][0]-river[i-1][0])))
 return 40
}
export function waterBase(z){return 6.45*(1-smooth(-12,-9,z))+.5*(1-smooth(-38,-12,z))}
export function cut(x,z){return Math.min(x-14,z+1,21-z)}
const pads=[[-88,101,4,13.7],[-92,24,4,6],[-55,-32,8,6],[44,56,1,6],[50,23,3,3],[50,-3,3,3],[55,-30,5,5.5],[44,-66,7,13]]
const sections=Object.entries(paths).filter(([k])=>k!=='log'&&k!=='pontoon')
// Packed segment data is shared by all 160801 terrain samples and ground cover.
const grades=sections.flatMap(([k,line])=>line.slice(1).map(([x,z,y],i)=>{
 const [a,b,h]=line[i],dx=x-a,dz=z-b
 return {a,b,h,dx,dz,dy:y-h,inv:1/(dx*dx+dz*dz),radius:k==='ridge'||k==='bypass'?1.3:2.35}
}))
function road(x,z){
 let best=500,y=2
 for(let i=0;i<grades.length;i++){
   const q=grades[i],a=x-q.a,b=z-q.b,t=clamp((a*q.dx+b*q.dz)*q.inv)
   const r=Math.sqrt((a-t*q.dx)**2+(b-t*q.dz)**2)-q.radius
   if(r<best){best=r;y=q.h+t*q.dy}
 }
 for(let i=0;i<pads.length;i++){
  const p=pads[i],d=Math.sqrt((p[0]-x)**2+(p[1]-z)**2)-p[3]
  if(d<best){y=p[2];best=d}
 }
 return [best,y]
}
export const clear=(x,z)=>road(x,z)[0]
export const wet=(x,z)=>Math.abs(x-rx(z))<10||cut(x,z)>-1
export function height(x,z,c=road(x,z)){
 const dis=Math.abs(x-rx(z)),f=Math.sin(x*.19+z*.08)*Math.sin(.16*z)+.27*Math.cos(.55*x-.16*z)+.09*Math.sin(x*1.22+z*.35)
 const rim=smooth(96,158,Math.max(Math.abs(x),Math.abs(z)))
 let h=4.8+f*1.6+2.6*Math.sin(.08*x-.02*z)*Math.sin(.097*z)+rim*(22+10*Math.sin(.085*x)*Math.sin(.062*z))
 // A saddle above the bend blocks the straight sightline to the floodplain.
 // Keep the floor constraints below last so contours meet the route rather than cut through it.
 h+=smooth(26,5,Math.hypot(x+71,z-57))*12+smooth(20,6,Math.hypot(x+90,z+10))*8
 h+=smooth(30,54,x)*smooth(-10,-70,z)*2.7
 h+=smooth(12,20,dis)*(1-smooth(20,32,dis))*(1-smooth(0,23,Math.abs(z+12)))*10
 const riverbed=waterBase(z)-1.8+smooth(3.8,10.6,dis)*3.2+.36*f
 h=mix(riverbed,h,smooth(9.8,17,dis))
 if(x>31&&x<53&&z>47&&z<68)h=mix(h,1.12+.2*f,smooth(31,35,x)*smooth(53,48,x)*smooth(47,54,z)*smooth(68,60,z))
 h=mix(h,c[1]+.025*f,smooth(4.8,0,c[0]))
 if(c[0]<-.1)h=c[1]
 // F05 wheel race runs east to the downstream channel. Cut it after the
 // level apron, keeping the operator's dry plinth and the ridge route intact.
 if(x>-50.4&&x<-44&&z>-34.4&&z<-31.2){
  const bed=6.29+.04*f-.064*(x+48.8)
  const cutout=smooth(-50.4,-49.6,x)*smooth(-44,-45.6,x)*smooth(-34.4,-33.6,z)*smooth(-31.2,-32,z)
  h=mix(h,Math.min(h,bed),cutout)
 }
 const ch=Math.min(cut(x,z),118-x+7*Math.sin(z*.53))
 if(ch>-.05)h=mix(h,-24+f*2.65,smooth(-.05,1.65+.46*f,ch))
 if((x-50)**2<12 && (Math.abs(z-21)<.02||Math.abs(z+1)<.02))h=3
 return h
}
export const floorInfo=(x,z)=>{const r=road(x,z);return [height(x,z,r),r[0]]}

// World transform of the cedar shelter. Both renderers test rainfall against
// the pitched roof footprint before drawing streaks below the rafters.
export const shelterFrame={x:-79.32,y:4,z:97.79,heading:-.85}
const roofSin=Math.sin(shelterFrame.heading),roofCos=Math.cos(shelterFrame.heading)
export function sheltered(x,y,z){
 const a=x-shelterFrame.x,b=z-shelterFrame.z
 if(Math.abs(a)>4.4||Math.abs(b)>4.4||y>shelterFrame.y+3.7)return false
 const u=roofCos*a-roofSin*b,v=roofSin*a+roofCos*b
 return Math.abs(u)<3.41&&v> -2.27&&v<2.37&&y<shelterFrame.y+2.991-.261*v
}
