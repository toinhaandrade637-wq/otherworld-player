// Local albedo seam correction in fitted head coordinates (millimetres).
// Work on the per-performer DataTexture only. Never modify the source.
const {abs,min,max,sin,exp}=Math
const clamp=(v,m=0,M=1)=>min(M,max(m,v))
const ease=(a,b,v)=>{const u=clamp((v-a)/(b-a));return u*u*(3-2*u)}
// The source strip ends part way through Lin's brows. Blend only across
// the crop edge, retaining the fine texture elsewhere, including the iris.
function blendBrowEdges(tex){
 const {width:w,height:h,data}=tex.image,source=data.slice()
 for(let j=0;j<h;j++){
  const y=(j+.5)/h*218-122
  if(y<-24||y>28)continue
  for(let i=0;i<w;i++){
   const u=abs((i+.5)/w*224-112),dst=4*(i+w*j)
   const outer=ease(42,52,u)*ease(59,52,u)*ease(9,14,y)*ease(28,23,y)
   const temple=ease(71,79,u)*ease(92,82,u)*ease(24,10,abs(y+4))
   const nose=ease(16,9,u)*ease(4,2,abs(y-4.65))
   if(!outer&&!nose&&!temple)continue
   const l=4*(Math.round((112+(i*2<w?-1:1)*(nose?16:outer?42:69))*w/224)+w*j)
   const r=4*(Math.round((112+(i*2<w?-1:1)*(outer?59:92))*w/224)+w*j)
   const blend=outer?ease(42,56,u):ease(70,92,u)
   for(let k=0;k<3;k++){
    const n=nose?(source[dst-4*w*14+k]+source[dst+4*w*14+k])*.5:
     source[l+k]+(source[r+k]-source[l+k])*blend
    data[dst+k]=Math.round(source[dst+k]+(n-source[dst+k])*max(outer,temple,nose*.94))
   }
  }
 }
 tex.needsUpdate=true
}
// The fitted face samples include a few strands touching the forehead.
// Replace just those samples with the wearer's own temple pigment. The
// brows under the bangs are reconstructed from a tapered follicle field.
function clearFringe(tex,id){
 const {width:w,height:h,data}=tex.image,source=data.slice()
 const gauss=(x,y)=>exp(-x*x-y*y),blend=(a,b,t)=>a+(b-a)*t
 for(let j=0;j<h;j++)for(let i=0;i<w;i++){
  const x=(i+.5)/w*160-80,y=(j+.5)/h*190-120,u=abs(x)
  const at=4*(i+j*w),d=x<0?-1:1
  let m=0,edge=1
  if(id===1){
   m=ease(17,29,y)*ease(69,50,u)
  }else{
   const brow=ease(3.6,7.3,y)*ease(66,50,u)
   const nose=ease(16,10,u)*ease(id===2?-5:-12,2,y)
   const temple=ease(42,47,u)*ease(22,-7,abs(y-5))
   const cheek=id===2?ease(13,5,abs(x+54+y*.26))*ease(3,-7,y)*ease(-64,-27,y):
     ease(16,7,abs(x+49))*ease(-41,-24,y)*ease(0,-16,y)
   m=max(brow,nose,temple,cheek)
   if(id===3)m=max(m,ease(13,7,abs(x+1-y*.65))*ease(-14,-7,y)*ease(17,8,y))
   const f=clamp((u-11)/43)
   const yb=(id===2?13.4:12)+1.2*sin(d*1.4+f*2)+4.45*sin(2.82*f)-3.1*f*f
   const browFall=ease(10,19,u)*ease(56,40,u)
   const width=(id===2?2.45:3.21)*(.85+.26*sin(4*f))
   const stroke=(y-yb)/width
   const strand=sin(x*3.16-d*y*1.1+4.6*f*f)+sin(x*1.35-d*y*.84)
   edge=1-(id===2?.49:.57)*browFall*gauss(stroke,0)*(.98+.048*strand)
   edge-=.12*gauss((u-34)/19,(y-7)/7)+.086*gauss((u-10)/5,(y+2)/10)
   if(id===3)edge-=.07*gauss((u-33)/30,(y+17)/13)
  }
  if(m<.0001)continue
  const sx=(i%47)+2,sy=(j+29)%h
  const src=4*(sy*w+(x<0?sx:w-1-sx))
  for(let k=0;k<3;k++){
   const pigment=source[src+k]*edge
   data[at+k]=clamp(Math.round(blend(source[at+k],pigment,m)),0,255)
  }
 }
 tex.needsUpdate=true
}
// Director Xu's chart contains the upper bridge and two hinges of her
// original glasses. In 3D the matching wire frame is a separate object.
// Follow the contours of the temples and interpolate only over those edges.
function clearGlasses(tex){
 const {width:w,height:h,data}=tex.image,source=data.slice()
 for(let j=0;j<h;j++){
  const y=(j+.5)/h*190-120
  if(y<-19||y>31)continue
  for(let i=0;i<w;i++){
   const x=(i+.5)/w*160-80,u=abs(x),at=4*(i+j*w)
   const bridge=ease(18,11,u)*ease(4,1.5,abs(y-1))
   const hinge=ease(39,44,u)*ease(57,50,u)*ease(6,2,abs(y))
   const edge=ease(37,44,u)*ease(59,50,u)*ease(5,12,y)*ease(31,23,y)
   if(!bridge&&!hinge&&!edge)continue
   const lift=hinge?16:11
   for(let k=0;k<3;k++){
    const a=source[at+k]
    const z=.5*(source[at+k+4*w*lift]+source[at+k-4*w*lift])
    const b=source[at+k+(x<0?-1:1)*4*32]
    data[at+k]=Math.round(a+(z-a)*max(bridge,hinge)+(b-a)*edge)
   }
  }
 }
 tex.needsUpdate=true
}
// Recover the same cheek tone below the lower lip. The far corner of
// the reference was in shadow. Its dark band must not read as a second
// mouth crease on the chin when the key light changes direction.
function clearLowerShadow(tex){
 const {width:w,height:h,data}=tex.image
 for(let j=0;j<h;j++){
  const y=(j+.5)*190/h-120
  if(y<-91||y>-65)continue
  for(let i=0;i<w;i++){
   const x=((i+.5)/w-.5)*160
   if(abs(x)>27)continue
   const t=x/20,lipEdge=-78+9*t*t
   const fade=ease(27,17,abs(x))*ease(-91,-82,y)
   const amount=(x<0?.63:.47)*fade*ease(lipEdge+2.5,lipEdge-4,y)*ease(-65,-70,y)
   if(amount<=0)continue
   const a=4*(j*w+i),b=4*((Math.floor((29-.39*(y+91))*h/190))*w+i)
   for(let c=0;c<3;c++)data[a+c]=Math.round(data[a+c]+(data[b+c]-data[a+c])*amount)
  }
 }
 tex.needsUpdate=true
}
export function fitSamples(tex,id){
 // Atlas fitting is optional for hero surfaces that intentionally use vertex pigment and procedural pore maps.
 if(!tex?.image)return
 if(id===0)blendBrowEdges(tex)
 if(id>=1&&id<=3)clearFringe(tex,id)
 if(id===2)clearLowerShadow(tex)
 if(id===6)clearGlasses(tex)
}
