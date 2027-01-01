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
 const cartilage=new Float32Array(N), recess=new Float32Array(N)
 const ears=new Uint8Array(N),wet=new Uint8Array(N)
 const A=[0,.41,.72,.98,1.12,1.21,1.33,1.5,1.70,1.84,2.03,2.28,2.62,2.88,Math.PI]
 const B=[82,79,69,47,28,15,28,34,35,23,-2,-15,-25,-32,-28]
 const vert=Array.from(ids,(k,i)=>{
  let a=abs(atan2(pos[k*3],pos[k*3+2])),m=1
  while(A[m]<a)m++
  const h=B[m-1]+(B[m]-B[m-1])*(a-A[m-1])/(A[m]-A[m-1])
  return [W*uv[2*i]/65535,W*(1-uv[2*i+1]/65535),pos[3*k+1]*.01-h,colors[k*3]===238?1:0,colors[k*3]===162?1:0,21-pos[3*k+1]*.01,68-pos[3*k+2]*.01]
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
   // Fit millimetre-scale creases to the bind-pose ear, fading out before the
   // posterior skin turns back onto the skull. Heights and occlusion share a
   // profile so that the lit side of each ridge follows the moving key light.
   if(ears[k]){
    const Y=p[5]*a+q[5]*b+r[5]*c, Z=p[6]*a+q[6]*b+r[6]*c
    const screen=soft((682-abs(x-1024))/22)*soft((y-655)/23)*soft((893-y)/26)*ears[k]/255
    const pad=(cy,cz,h,w,t=0)=>exp(-(((Y-cy)/h)**2+((Z-cz-t*(Y-cy))/w)**2))
    const bridge=pad(15.5,69.2,2.2,6.4,1.24)
    const crus=pad(11.6,68.7,1.45,5.2,1.25)+.84*pad(12.3,73.5,6.1,1.52,.14)
    const ridge=pad(21,74.5,8.3,1.6,-.06)+.67*pad(29.5,71,2.6,4.2,-.87)
    const helix=pad(17,77,10,1.22,.015)+.75*pad(6,71.7,1.42,5.7,1.06)
    const canal=pad(23.7,66.3,3.44,2.76,.32),bowl=pad(22,69.2,5.7,4.7,.04)
    const tragus=pad(23.7,62.4,4.5,1.92,.12)+.75*pad(30.5,67.8,2.2,2.8,.05)
    const notch=pad(27.7,65.9,1.82,2.46,-.35)
    const fold=pad(17.7,68.9,1.36,5.15,1.43)+.8*pad(13.5,68,1.18,3.6,1.6)
    const valley=pad(9,70.6,2.46,2.27,.55)+.46*pad(30,74.2,4.5,1.25,-.86)
    const crest=.84*ridge+.78*crus+.89*tragus+.53*bridge
    cartilage[k]=screen*(2.21*crest-2.28*helix-2.75*canal-1.65*notch-2.17*fold-1.6*valley)
    recess[k]=screen*max(-.65,min(1.46,1.04*canal+.28*bowl+.52*helix+.57*fold+.37*valley+.4*notch-.43*crest))
   }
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
 return {roots,ears,wet,cartilage,recess}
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
 const {roots,ears,wet,cartilage,recess}=materialGeometry()
 // Recover attenuated mid frequencies in the multi-view, de-lit atlas.
 // Isolated pigment clusters are elliptical, irregular and non-periodic.
 const scaled=async sigma=>sharp(base,{raw:{width:W,height:W,channels:3}}).blur(sigma).raw().toBuffer()
 const [mid,low]=await Promise.all([scaled(1.28),scaled(6.35)])
 const dots=new Float32Array(N)
 function macule(x,y,r,amount,aspect){
  const reach=Math.ceil(r*2)
  for(let j=-reach;j<=reach;j++)for(let i=-reach;i<=reach;i++){
   const X=floor(x)+i,Y=floor(y)+j
   const d=((X-x+.23*(Y-y))**2+((Y-y)*aspect)**2)/(r*r)
   if(d<4)dots[Y*W+X]+=amount*exp(-d)*(1+.25*noise(.46*X,.45*Y))
  }
 }
 for(let i=0;i<1650;i++){
  const x=1024+(random()-.5)*820,y=655+random()*610
  const cheek=spot((abs(x-1024)-207)/220,(y-882)/169)
  const sparse=spot((abs(x-1024)-281)/143,(y-980)/231)
  const dose=(.19+.82*cheek+.41*sparse)*(6+random()**3*34)
  const r=.81+random()**2*2.48
  macule(x,y,r,dose,.81+.49*random())
  if(random()<.32)macule(x+8*random(),y+13*random(),r*.59,dose*.57,1.1)
 }
 for(const pt of [[875,873,2.75,44],[1216,906,2.12,38],[1243,897,1.74,29],[769,914,1.9,24],[1310,816,2.2,31],[850,870,1.28,20]])macule(...pt,1.17)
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
  const lip=soft(.5+min(v-(.512-.002*p2+.014*p2*p2),.5425-.003*p2-.01*p2*p2-v,.05-a)/.006)
  const edge=v-(.5277-.002*p2+.003*p2*p2)
  const seal=lip*spot(p,edge/.0026),film=lip*spot(p,(edge-.008)/.008)
  const o=noise(x*.019,y*.019),m=noise(x*.079+y*.041,y*.06-x*.057)
  const s=noise(.199*x,.257*y),fine=noise(x*.53,y*.473)
  const root=soft((roots[k]+3.5+2*m+o+1.7*fine)/16)*(1-ear)
  const freckle=soft((noise(x*.31,y*.36)+.31*m-.71)*3.8)*(.21+.52*cheek+.3*nose)
  const stubble=soft((noise(x*.77,y*.57)+.13*s-.62)*2.87)*(chin+.54*spot((a-.045)/.038,(v-.555)/.059))
  const redness=(3.1*o+3.8*m+2.9*s)*(.48+.36*cheek+.18*nose+.26*ear)*(1-.8*neck)
  const patch=(1.17*o+2.34*m+2.06*s+1.6*fine)*(1-.6*neck)
  const rootLight=26+2.7*m+5*fine
  const freck=freckle*(20+12*random())+dots[k]*(1-lip)
  const slope=spot((a-.071)/.039,(v-.392-.005*p*.14)/.012)
  const lipStria=lip*noise(x*.303+sin(y*.19)*.34+u*edge*1240,y*.054)
  const tear=spot((a-.066)/.049,(v-.389+.004*((a-.07)/.036)**2)/.017)
  const furrow=tear*max(0,noise(.043*x,.236*y+((a-.074)*31)**2+o*.38)-.14)
  const local=spot(a/.218,(v-.427)/.202)*(1-.62*lip-.7*margin)
  const irregular=local*(.54*m+.33*s+.43*fine)
  const pigment=patch+3.15*irregular-.83*freck-6*seal+10*lipStria-9*stubble-8*furrow
  const hollow=recess[k],deep=max(0,hollow)
  const warmth=cheek*.72+.75*nose+.56*chin+.54*tear
  const corner=spot((a-.048)/.012,(v-.532)/.009)
  const delta=(mid[3*k+1]-low[3*k+1])*.68+(base[3*k+1]-mid[3*k+1])*.58
  const detail=local*max(-10,min(10,delta))
  for(let c=0;c<3;c++){
   const h=base[3*k+c]*[.937,.927,.902][c]+pigment+detail+
     warmth*[2.4,-1.3,-2.1][c]+tear*[-3,-7,-6][c]+ear*[7,4,3][c]-
     hollow*[27,32,29][c]+corner*[12,7,5][c]+
     redness*[.81,-.94,-.63][c]+margin*[4,-3,-4][c]+ear*[6,-.3,-.6][c]-
     freck*[0,.26,.32][c]-slope*[1.2,2,1.9][c]+lip*[3,-2.8,-4.2][c]
   const skin=h+([192,150,133][c]+patch-h)*neck
   albedo[3*k+c]=byte(skin+(rootLight-c*1.45-skin)*root)
  }
  const oil=.112*nose+.027*tip+.077*forehead+.082*chin+.035*cheek
  const face=.541-oil+.029*o+.043*m+.063*s+.034*fine-.027*ear-.021*orbit-.041*tear+.053*deep
  const moist=.434-.092*film+.081*lipStria+.034*m
  const alpha=face+lip*(moist-face)
  rough[k]=byte(255*(alpha+(.625-alpha)*neck+.189*root))
  const folds=orbit*max(0,noise(.048*x,.28*y-(a-.071)**2*419+.31*m)-.28)
  const stria=max(0,lipStria)
  const pit=soft((random()-.965)*28)*(.64*cheek+.93*nose+.39*chin+.11)
  height[k]=cartilage[k]+(.059*m+.091*s+.077*fine-.43*folds**2-.38*furrow-.48*stria*stria-.32*pit+.004*detail)*(1-.8*root)*(1-.18*neck)
  cavity[k]=byte(253-55*pit-39*folds-25*furrow-37*stria**2-23*seal-23*stubble-25*root-81*deep)
 }
 const body=Buffer.alloc(512*512*3)
 for(let k=0;k<body.length;k+=3){
  const x=(k/3)%512,y=floor(k/(512*3))
  const red=3.6*noise(x/15,y/15)+1.8*noise(x/3,y/3)
  const d=1.63*noise(x/8,y/8)+3*noise(.493*x,.487*y)+(random()-.5)*5
  body[k]=byte(192+d+.53*red);body[k+1]=byte(150+d-.62*red);body[k+2]=byte(133+d-.58*red)
 }
 await write('body',body,512,75)
 await write('skin-albedo',albedo,W,90)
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
