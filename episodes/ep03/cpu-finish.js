import {sheltered} from './layout.js?v=30'
// CPU view pass. Distances are positive, in camera-space metres. All lighting
// and aerial perspective are already in the input colour buffer.
let lightness=new Uint8Array(0),glint=new Float32Array(0),blur=new Float32Array(0)
const {min,max,abs,floor,sin,cos}=Math

// The neighbours of an unbroken plane have cancelling depth slopes. Count
// concave pairs only, fading to zero before a distant silhouette can contribute.
function contact(a,b,scale){
 const sum=(a+b)*scale
 if(sum<=.055)return 0
 const edge=max(abs(a),abs(b))*scale
 return edge<1?min(1,(sum-.055)*3)*(1-edge):0
}

function localLight(pix,z,W,H,s,cam,gray){
 const size=W*H,cols=((W+7)>>3)+4,rows=((H+7)>>3)+4,small=cols*rows
 if(lightness.length<size)lightness=new Uint8Array(size)
 if(glint.length<small){glint=new Float32Array(small);blur=new Float32Array(small)}
 glint.fill(0,0,small)
 const lum=lightness
 // Reduce to an eighth-size highlight buffer while reading the unmodified
 // input. No second full resolution colour buffer or intermediate image.
 for(let y=0,i=0;y<H;y++){
  const row=((y>>3)+2)*cols+2
  for(let x=0;x<W;x++,i++){
   const j=i<<2,L=(pix[j]*54+pix[j+1]*183+pix[j+2]*19)>>8
   lum[i]=L
   if(L>154&&!gray)glint[row+(x>>3)]+=(L-154)*(L-154)
  }
 }
 const e=cam.matrixWorldInverse.elements
 const sunX=(32*e[0]+62*e[4]-31*e[8])/76.35
 const sunY=(32*e[1]+62*e[5]-31*e[9])/76.35
 const forward=-(32*e[2]+62*e[6]-31*e[10])/76.35
 const focal=H*.5*cam.projectionMatrix.elements[5]
 const glare=[.138,.052,.119,.077][s]
 const warm=s===1||s===3?.83:1.05,cool=s===1||s===3?1.06:s===0?.75:.54
 if(!gray){
  const gain=glare/(256*64*101)
  for(let y=0;y<rows;y++){
   for(let x=2,i=y*cols+x;x<cols-2;x++,i++){
    blur[i]=glint[i-2]+4*glint[i-1]+6*glint[i]+4*glint[i+1]+glint[i+2]
   }
  }
  for(let y=2;y<rows-2;y++){
   const dy=(H*.5-(y-1.5)*8)/focal
   for(let x=2,i=y*cols+x;x<cols-2;x++,i++){
    const dx=((x-1.5)*8-W*.5)/focal
    const align=max(0,(forward+dx*sunX+dy*sunY)/Math.sqrt(1+dx*dx+dy*dy))
    const b=blur[i-2*cols]+4*blur[i-cols]+6*blur[i]+4*blur[i+cols]+blur[i+2*cols]
    glint[i]=b*gain*(.32+align*align*1.34)
   }
  }
 }
 const radius=max(2,min(7,Math.round(focal*.008)))
 const diagonal=radius*(W+1),other=radius*(W-1)
 const slope=min(46,max(18,focal*.055))
 for(let y=1;y<H-1;y++){
  const row=(((y+4)>>3)+1)*cols+1,fy=((y+4)&7)*.125
  const interior=y>=radius&&y<H-radius
  for(let x=1,i=y*W+1;x<W-1;x++,i++){
   const d=z[i]
   if(!(d>0&&d<100))continue
   const inv=slope/d
   const a=d-z[i-1],b=d-z[i+1],c=d-z[i-W],f=d-z[i+W]
   let ao=0
   if(d<54){
    ao=contact(a,b,inv*2)+contact(c,f,inv*2)
    if(interior&&x>=radius&&x<W-radius){
     ao+=contact(d-z[i-diagonal],d-z[i+diagonal],inv)
     ao+=contact(d-z[i-other],d-z[i+other],inv)
    }
    ao*=.078*min(1,(54-d)/19)
   }
   // A small, luminance-only unsharp mask never crosses a depth boundary.
   let edge=0
   if(max(abs(a),abs(b),abs(c),abs(f))*inv<.61){
    const detail=4*lum[i]-lum[i-1]-lum[i+1]-lum[i-W]-lum[i+W]
    edge=max(-2.2,min(2.6,detail*.036))
   }
   let halo=0
   if(!gray){
    const u=row+((x+4)>>3),fx=((x+4)&7)*.125
    const upper=glint[u]+(glint[u+1]-glint[u])*fx
    const lower=glint[u+cols]+(glint[u+cols+1]-glint[u+cols])*fx
    halo=(upper+(lower-upper)*fy)*min(1,lum[i]*.016)
   }
   const j=i<<2,light=1-ao
   pix[j]=pix[j]*light+edge+halo*warm
   pix[j+1]=pix[j+1]*light+edge+halo
   pix[j+2]=pix[j+2]*light+edge+halo*cool
  }
 }
}

// A fixed, repeating volume of seeds in world metres. Particles are projected
// through the current lens and depth-tested against the scene at each sample.
const seeds=new Float32Array(10800*4)
let random=14027
for(let i=0;i<seeds.length;i++)seeds[i]=((random=Math.imul(random,1664525)+1013904223)>>>0)/4294967296
function wrap(x){return x-32*floor((x+16)/32)}
function tint(pix,z,i,d,alpha,R,G,B){
 if(!(d<z[i]))return
 const j=i*4
 pix[j]+=(R-pix[j])*alpha
 pix[j+1]+=(G-pix[j+1])*alpha
 pix[j+2]+=(B-pix[j+2])*alpha
}
function weather(pix,z,W,H,s,t,cam){
 const origin=cam.position,m=cam.matrixWorldInverse.elements
 const heightFade=min(1,(41-origin.y)/16)
 if(heightFade<=0)return
 const rain=s===1,leaf=s===2
 const count=[580,10800,276,1770][s]
 const vx=[.18,3.25,1.68,.62][s],vy=[-.09,-18,-1.36,-1.03][s],vz=rain?.65:.2
 const fx=W*.5*cam.projectionMatrix.elements[0],fy=H*.5*cam.projectionMatrix.elements[5]
 const wx=(m[0]*vx+m[4]*vy+m[8]*vz)*.026
 const wy=(m[1]*vx+m[5]*vy+m[9]*vz)*.026
 const wz=-(m[2]*vx+m[6]*vy+m[10]*vz)*.026
 const red=[246,196,232,244][s],green=[239,224,153,248][s],blue=[172,240,58,255][s]
 for(let k=0;k<4*count;k+=4){
  const q=seeds[k+3],phase=q*56+t*(.9+q*.6)
  const dx=wrap(seeds[k]*32+vx*t-origin.x+(rain?0:.38*sin(phase)))
  const dy=wrap(seeds[k+1]*32+vy*t*(.81+.33*q)-origin.y)
  const dz=wrap(seeds[k+2]*32+vz*t-origin.z+(rain?0:.28*cos(phase)))
  const d=-(m[2]*dx+m[6]*dy+m[10]*dz)
  if(d<1.55||d>16)continue
  const a=(m[0]*dx+m[4]*dy+m[8]*dz)/d,b=(m[1]*dx+m[5]*dy+m[9]*dz)/d
  const x=W*.5+fx*a,y=H*.5-fy*b
  if(x<-18||y<-18||x>W+18||y>H+18)continue
  const fade=heightFade*min(1,(d-1.55)*.64,(16-d)*.32,(16-abs(dx))*.56,(16-abs(dy))*.56,(16-abs(dz))*.56)
  if(rain){
   if(sheltered(origin.x+dx,origin.y+dy,origin.z+dz))continue
   let sx=fx*(wx-a*wz)/d,sy=-fy*(wy-b*wz)/d
   const length=max(1,abs(sx),abs(sy)),steps=min(19,Math.ceil(length))
   sx/=length;sy/=length
   for(let j=0;j<steps;j++){
    const px=x+j*sx,py=y+j*sy
    if(px<0||py<0||px>=W-1||py>=H-1)continue
    const i=(py|0)*W+(px|0),weight=abs(sy)>abs(sx)?px-(px|0):py-(py|0)
    const alpha=fade*(.105+.19*q)*(1-abs(2*j/steps-1)*.73)
    tint(pix,z,i,d,alpha*(1-weight),red,green,blue)
    tint(pix,z,i+(abs(sy)>abs(sx)?1:W),d,alpha*weight,red,green,blue)
   }
  }else{
   const r=min(leaf?4:2.7,.61+fy*(leaf?.049:s===3?.026:.012)*(.46+q)/d)
   const alpha=fade*(s===0?.34+.22*sin(phase):.28+.4*q)
   const angle=leaf?sin(phase*1.7):0
   for(let v=max(0,floor(y-r));v<=min(H-1,y+r);v++)for(let u=max(0,floor(x-r));u<=min(W-1,x+r);u++){
    const xx=u-x,yy=v-y,side=xx*angle+yy
    const amount=1-(xx*xx+yy*yy+(leaf?2.9*side*side:0))/(r*r)
    if(amount>0)tint(pix,z,v*W+u,d,alpha*amount,red,green,blue)
   }
  }
 }
}

export function finish(pix,z,W,H,s,env,cam,gray){
 localLight(pix,z,W,H,s,cam,gray)
 if(!gray)weather(pix,z,W,H,s,env,cam)
}
