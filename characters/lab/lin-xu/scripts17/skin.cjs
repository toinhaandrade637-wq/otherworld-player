// Lin Xu, portrait pigment and material baker. Inputs are the fitted face and
// view-weighted diffuse atlas. No individual photograph or third-party map.
const fs=require('node:fs'), path=require('node:path'), zlib=require('node:zlib')
const sharp=require('sharp')
const source=process.argv[2]||'repo/characters/r11'
const target=process.argv[3]||'lin17/studio/textures'
const W=2048, N=W*W
const {min,max,abs,exp,sin,cos,atan2,floor,sqrt}=Math
const byte=t=>max(0,min(255,Math.round(t))),sat=x=>max(0,min(1,x)),soft=x=>sat(x)**2*(3-2*sat(x))
const spot=(x,y)=>max(0,1-x*x-y*y)**2
let seed=7730513
const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
const lattice=Float32Array.from({length:256*256},()=>random()*2-1)
function noise(x,y){
 const X=floor(x),Y=floor(y),a=soft(x-X),b=soft(y-Y)
 const l=X&255,r=(X+1)&255,t=Y<<8&65280,u=(Y+1)<<8&65280
 return (lattice[t|l]*(1-a)+lattice[t|r]*a)*(1-b)+(lattice[u|l]*(1-a)+lattice[u|r]*a)*b
}
function materialGeometry(){
 const read=f=>zlib.inflateSync(fs.readFileSync(path.join(source,f)))
 const atlas=read('anatomy.bin'),profile=read('profile-0.bin')
 const n=atlas.readUInt32LE(0),nix=atlas.readUInt32LE(4),unique=atlas.readUInt32LE(8)
 if(unique!==12466||nix!==74460||atlas.readUInt32LE(12)!==13)throw Error('Incompatible GNM surface')
 const ids=new Uint16Array(atlas.buffer,atlas.byteOffset+16,n)
 const uv=new Uint16Array(atlas.buffer,atlas.byteOffset+16+n*2,2*n)
 const idx=new Uint16Array(atlas.buffer,atlas.byteOffset+16+n*6,nix)
 const pos=new Int16Array(profile.buffer,profile.byteOffset+32,unique*3)
 const colors=new Uint8Array(profile.buffer,profile.byteOffset+32+unique*18,3*unique)
 const roots=new Float32Array(N).fill(-1000)
 const ears=new Uint8Array(N),wet=new Uint8Array(N)
 const A=[0,.41,.72,.98,1.12,1.21,1.33,1.5,1.70,1.84,2.03,2.28,2.62,2.88,Math.PI]
 const B=[82,79,69,47,28,15,28,34,35,23,-2,-15,-25,-32,-28]
 const vert=Array.from(ids,(k,i)=>{
  let a=abs(atan2(pos[k*3],pos[k*3+2])),m=1
  while(A[m]<a)m++
  const h=B[m-1]+(B[m]-B[m-1])*(a-A[m-1])/(A[m]-A[m-1])
  return [W*uv[2*i]/65535,W*(1-uv[2*i+1]/65535),pos[3*k+1]*.01-h,colors[k*3]===238?1:0,colors[k*3]===162?1:0]
 })
 for(let j=0;j<idx.length;j+=3){
  const p=vert[idx[j]],q=vert[idx[j+1]],r=vert[idx[j+2]]
  const x1=q[0]-p[0],x2=r[0]-p[0],y1=q[1]-p[1],y2=r[1]-p[1]
  const inv=1/(x1*y2-x2*y1)
  if(!isFinite(inv))continue
  const x0=floor(min(p[0],q[0],r[0])),x3=max(p[0],q[0],r[0]),y3=max(p[1],q[1],r[1])
  for(let y=floor(min(p[1],q[1],r[1]));y<=y3;y++)for(let x=x0;x<=x3;x++){
   const X=x+.5-p[0],Y=y+.5-p[1],b=(X*y2-Y*x2)*inv,c=(Y*x1-X*y1)*inv,a=1-b-c
   if(min(a,b,c)<-.01)continue
   let k=y*W+x
   roots[k]=p[2]*a+q[2]*b+r[2]*c
   ears[k]=byte(255*(p[3]*a+q[3]*b+r[3]*c))
   wet[k]=byte(255*(p[4]*a+q[4]*b+r[4]*c))
  }
 }
 // Pad the UV islands. Keep the occipital split hidden at oblique angles.
 for(let d=0;d<7;d++){
  const layer=roots.slice()
  for(let j=W;j<N-W;j++)if(roots[j]<-900){
   let k=j+W
   if(layer[j-W]>-900)k=j-W
   else if(layer[j-1]>-900)k=j-1
   else if(layer[j+1]>-900)k=j+1
   if(layer[k]>-900){roots[j]=layer[k];ears[j]=ears[k];wet[j]=wet[k]}
  }
 }
 return {roots,ears,wet}
}
async function write(name,buf,width,quality){
 const channels=buf.length/(width*width)
 let data=sharp(buf,{raw:{width,height:width,channels}})
 if(channels===1)data=data.toColourspace('b-w')
 const result=await data.avif({effort:1,quality,chromaSubsampling:'4:4:4'}).toBuffer()
 fs.writeFileSync(path.join(target,name+'.avif'),result)
 console.log(name,result.length)
}
function map(plane,width){return Float32Array.from({length:width*width},(_,k)=>plane(k%width,floor(k/width)))}
async function exportMap(name,size,height,rough,cavity,scale){
 const n=size*size,h=Buffer.alloc(n),v=Buffer.alloc(n)
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const k=y*size+x
  // Atlas +v is downward, bump() expects the tangent-plane component in -v.
  h[k]=byte(128+scale*(height[y*size+((x-1)&(size-1))]-height[y*size+((x+1)&(size-1))]))
  v[k]=byte(128+scale*(height[((y+1)&(size-1))*size+x]-height[((y-1)&(size-1))*size+x]))
 }
 for(const [axis,data,q] of [['x',h,79],['y',v,79],['z',rough,72],['w',cavity,76]])await write(name+'-'+axis,data,size,q)
}
async function bake(){
 fs.mkdirSync(target,{recursive:true})
 const base=await sharp(path.join(source,'dermis-0.webp')).removeAlpha().raw().toBuffer()
 if(base.length!==3*N)throw Error('Expected a 2048 square diffuse map')
 const {roots,ears,wet}=materialGeometry()
 const albedo=Buffer.alloc(3*N),rough=Buffer.alloc(N),cavity=Buffer.alloc(N),height=new Float32Array(N)
 for(let y=0;y<W;y++)for(let x=0;x<W;x++){
  const k=y*W+x,u=x/W-.5,v=y/W,a=abs(u)
  const neck=soft((v-.795)/.134)
  const ear=ears[k]/255,margin=wet[k]/255
  const cheek=spot((a-.087)/.078,(v-.443)/.086)
  const forehead=spot(a/.143,(v-.282)/.074)
  const nose=spot(a/.046,(v-.45)/.061),tip=spot(a/.023,(v-.444)/.033)
  const chin=spot(a/.076,(v-.582)/.05)
  const orbit=spot((a-.07)/.058,(v-.369)/.034)
  const p=a/.052,p2=p*p
  const lip=soft(.5+min(v-(.51-.004*p2+.008*p2*p2),.543-.002*p2-.011*p2*p2-v,.05-a)/.004)
  const edge=v-(.5277-.002*p2+.003*p2*p2)
  const seal=lip*spot(p,edge/.004),film=lip*spot(p,(edge-.006)/.01)
  const o=noise(x*.019,y*.019),m=noise(x*.079+y*.041,y*.06-x*.057)
  const s=noise(.199*x,.257*y),fine=noise(x*.53,y*.473)
  const root=soft((roots[k]+3.5+2*m+o+1.7*fine)/16)*(1-ear)
  const freckle=soft((noise(x*.31,y*.36)+.31*m-.71)*3.8)*(.21+.52*cheek+.3*nose)
  const stubble=soft((noise(x*.77,y*.57)+.13*s-.62)*2.87)*(chin+.54*spot((a-.045)/.038,(v-.555)/.059))
  const redness=(3.1*o+3.8*m+2.9*s)*(.48+.36*cheek+.18*nose+.26*ear)*(1-.8*neck)
  const patch=(1.17*o+2.34*m+2.06*s+1.6*fine)*(1-.6*neck)
  const rootLight=26+2.7*m+5*fine
  const freck=freckle*(15+8*random())
  const slope=spot((a-.071)/.039,(v-.392-.005*p*.14)/.012)
  const lipStria=lip*noise(x*.49+sin(y*.23)*.64+p*edge*44,y*.092)
  const pigment=patch-.77*freck-9*seal+6*lipStria-4*stubble
  for(let c=0;c<3;c++){
   const h=base[3*k+c]*[.914,.917,.916][c]+pigment+
     redness*[.46,-.67,-.52][c]+margin*[4,-3,-4][c]+ear*[6,-.3,-.6][c]-
     freck*[0,.26,.32][c]-slope*[1.2,2,1.9][c]+lip*[1,-1.7,-1.8][c]
   const skin=h+([192,150,133][c]+patch-h)*neck
   albedo[3*k+c]=byte(skin+(rootLight-c*1.45-skin)*root)
  }
  const oil=.112*nose+.027*tip+.077*forehead+.082*chin+.035*cheek
  const face=.563-oil+.021*o+.033*m+.047*s+.025*fine+.036*ear+.014*orbit
  const moist=.435-.072*film+.057*lipStria+.013*m
  const alpha=face+lip*(moist-face)
  rough[k]=byte(255*(alpha+(.625-alpha)*neck+.189*root))
  const folds=orbit*max(0,noise(.048*x,.28*y-(a-.071)**2*419+.31*m)-.28)
  const stria=max(0,lipStria)
  const pit=soft((random()-.965)*28)*(.64*cheek+.93*nose+.39*chin+.11)
  height[k]=(.051*m+.083*s+.07*fine-.36*folds**2-.31*stria*stria-.26*pit)*(1-.8*root)*(1-.18*neck)
  cavity[k]=byte(253-47*pit-37*folds-31*stria**2-43*seal-14*stubble-25*root)
 }
 const body=Buffer.alloc(512*512*3)
 for(let k=0;k<body.length;k+=3){
  const x=(k/3)%512,y=floor(k/(512*3))
  const red=3.6*noise(x/15,y/15)+1.8*noise(x/3,y/3)
  const d=1.63*noise(x/8,y/8)+3*noise(.493*x,.487*y)+(random()-.5)*5
  body[k]=byte(192+d+.53*red);body[k+1]=byte(150+d-.62*red);body[k+2]=byte(133+d-.58*red)
 }
 await write('body',body,512,75)
 await write('skin-albedo',albedo,W,83)
 await exportMap('skin-detail',W,height,rough,cavity,59)
 // Periodic, multi-scale height swatch with bowls, raised rims and displaced
 // fissures. Cavity and ridge channels are fitted to the same surface.
 const M=512,relief=map((x,y)=>.125*noise(x/2,y/2)+.058*noise(x,y),M)
 for(let i=0;i<4712;i++){
  const px=random()*M,py=random()*M,r=1.08+random()*1.61
  const depth=.28+.39*random(),skew=random()*.83-.45
  for(let y=floor(py)-4;y<=py+4;y++)for(let x=floor(px)-4;x<=px+4;x++){
   const a=x-px,b=y-py
   const f=((a+skew*b)**2+.73*b*b)/(r*r)
   if(f<2)relief[(y&(M-1))*M+(x&(M-1))]+=depth*(.16*max(0,1-1.8*abs(f-1))**2-max(0,1-f)**2)
  }
 }
 const pore=Buffer.alloc(M*M),ridge=Buffer.alloc(M*M)
 for(let i=0;i<M*M;i++){pore[i]=byte(37-221*relief[i]);ridge[i]=byte(33+200*relief[i])}
 await exportMap('skin-micro',M,relief,pore,ridge,69)
}
bake().catch(err=>{console.error(err);process.exitCode=1})
