// Zhou Zhizhi. Procedural complexion over the GNM rest chart.
// Anatomical regions come from the mesh. No portrait pixels or fitted
// dermis image are sampled when synthesising the epidermal pigment.
const fs=require('node:fs'), path=require('node:path'), zlib=require('node:zlib')
const sharp=require('sharp')
const source=process.argv[2]||'repo/characters/r11'
const target=process.argv[3]||'lin17/studio/textures'
const W=2048, N=W*W
const {min,max,abs,exp,sin,cos,atan2,floor,sqrt}=Math
const byte=t=>max(0,min(255,Math.round(t))),sat=x=>max(0,min(1,x)),soft=x=>sat(x)**2*(3-2*sat(x))
const spot=(x,y)=>max(0,1-x*x-y*y)**2
let seed=8440957
const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
const lattice=Float32Array.from({length:256*256},()=>random()*2-1)
function noise(x,y){
 const X=floor(x),Y=floor(y),a=soft(x-X),b=soft(y-Y)
 const l=X&255,r=(X+1)&255,t=Y<<8&65280,u=(Y+1)<<8&65280
 return (lattice[t|l]*(1-a)+lattice[t|r]*a)*(1-b)+(lattice[u|l]*(1-a)+lattice[u|r]*a)*b
}
function materialGeometry(){
 const read=f=>zlib.inflateSync(fs.readFileSync(path.join(source,f)))
 const atlas=read('anatomy.bin'),profile=read('profile-1.bin')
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
 const B=[83,80,72,57,47,40,36,33,29,21,-2,-15,-25,-32,-28]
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
    // The subdivided ear already carries the crests. Keep the small concave
    // folds here and leave broad shadows to the actual cartilage.
    cartilage[k]=screen*(.51*crest-.64*helix-1.16*canal-.66*notch-.48*fold-.38*valley)
    recess[k]=screen*min(1.,.84*canal+.21*bowl+.21*helix+.22*fold+.16*valley+.26*notch)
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
 for(const [axis,data,q] of [['x',h,95],['y',v,95],['z',rough,92],['w',cavity,94]])await write(name+'-'+axis,data,size,q)
}
async function bake(){
 fs.mkdirSync(target,{recursive:true})
 const {roots,ears,wet,cartilage,recess}=materialGeometry()
 const dots=new Float32Array(N)
 // Melanin and haemoglobin vary over different distances. Group the
 // minor pigment marks sparsely, away from sclera, lip and tear film.
 function macule(x,y,r,amount,aspect){
  const reach=Math.ceil(r*2)
  for(let j=-reach;j<=reach;j++)for(let i=-reach;i<=reach;i++){
   const X=floor(x)+i,Y=floor(y)+j
   const d=((X-x+.23*(Y-y))**2+((Y-y)*aspect)**2)/(r*r)
   if(d<4)dots[Y*W+X]+=amount*exp(-d)*(1+.25*noise(.46*X,.45*Y))
  }
 }
 for(let i=0;i<441;i++){
  const x=1024+(random()-.5)*820,y=655+random()*610
  const cheek=spot((abs(x-1024)-207)/220,(y-882)/169)
  const sparse=spot((abs(x-1024)-281)/143,(y-980)/231)
  const dose=(.13+.56*cheek+.49*sparse)*(6+random()**3*29)
  const r=1.15+random()**2*3.5
  macule(x,y,r,dose,.81+.49*random())
  if(random()<.32)macule(x+8*random(),y+13*random(),r*.59,dose*.57,1.1)
 }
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
  const root=soft((roots[k]+2.3+2*m+o+2.1*fine)/21)*(1-ear)*(1-.63*soft((a-.134)/.093)*(1-soft((a-.26)/.05)))
  const freckle=soft((noise(x*.31,y*.36)+.31*m-.71)*3.8)*(.21+.52*cheek+.3*nose)
  const stubble=0
  const sub=noise(.011*x+.35*m,.015*y-.27*o)
  const plexus=noise(x*.033+.08*s+sub*.28,y*.043+.26*m)
  const redness=(4.6*o+3.2*plexus+1.3*m+1.2*s+2.7*sub)*(.55+.43*cheek+.17*nose+.23*ear)*(1-.83*neck)
  const patch=(2.93*o+1.64*plexus+1.61*m+1.04*s+.76*fine)*(1-.63*neck)
  const rootLight=37+3.4*m+7*fine
  const freck=(freckle*(1.6+2.1*random())+dots[k]*.89)*(1-lip)*(1-margin)
  const slope=spot((a-.071)/.039,(v-.392-.005*p*.14)/.012)
  const lipStria=lip*noise(x*.303+sin(y*.19)*.34+u*edge*1240,y*.054)
  const tear=spot((a-.066)/.049,(v-.389+.004*((a-.07)/.036)**2)/.017)
  const furrow=tear*max(0,noise(.043*x,.236*y+((a-.074)*31)**2+o*.38)-.14)
  const local=spot(a/.218,(v-.427)/.202)*(1-.62*lip-.7*margin)
  const irregular=local*(.54*m+.33*s+.43*fine)
  // Feathered pigment and sparse capillaries below the malar pad.
  const vessel=cheek*soft((.13-abs(noise(.022*x+.3*s,.034*y+.12*m)))*7)
      *soft((noise(x*.031,y*.027)+.24)*1.82)
  const pigment=.72*patch+.44*irregular-.81*freck-6*seal+4.3*lipStria-4.2*stubble-4.6*furrow
  const hollow=recess[k],deep=max(0,hollow)
  const warmth=cheek*.72+.75*nose+.56*chin+.54*tear
  const corner=spot((a-.048)/.012,(v-.532)/.009)
  const detail=local*(.79*o+.48*fine+.37*noise(x*.216,y*.318))
  const bridge=spot(a/.034,(v-.404)/.072)
  const wing=spot((a-.029)/.027,(v-.468)/.025)
  const transition=(1-root)*(1-margin)*(1-lip)
  // Ruddier outer cheekbones and upper lid. Curved gradients allow the
  // mesh and the key light to shape the socket, wings and corners.
  const blush=spot((a-.097)/.104,(v-.437+.22*(a-.097))/.068)
  const orbitShade=spot((a-.070)/.067,(v-.364)/.043)
  const lidTinge=spot((a-.071)/.050,(v-.354+.022*(a-.072)-5.4*(a-.07)**2)/.016)
  const canthus=spot((a-.051)/.012,(v-.378)/.009)
  const crease=spot((a-.056)/.013,(v-.526)/.017)
  const phi=spot(a/.016,(v-.492)/.020)
  const lower=soft((v-.523)/.010)
  const mole=exp(-(((x-1069+.18*m)/2.66)**2+((y-1147+.21*fine)/2.96)**2))
  const jaw=spot((a-.145)/.102,(v-.536)/.112)
  const temple=spot((a-.171)/.093,(v-.353)/.119)
  const blood=transition*(.81*cheek+.42*wing+.72*ear-.33*jaw-.36*temple)
  const tint=transition*(.54*noise(x*.011+o*.43,y*.013)+.46*noise(.027*x,.019*y+m*.16))
  // The convex part of the smiling cheek flushes, but the lower
  // cheek stays comparatively pale. Avoid a symmetric rouge patch.
  // Mesoscale pigment and perfusion. The flattened cheek chart has
  // about 4–5 texels/mm. Stagger the octaves and bend them gently
  // together to break up the space between the tile and broad blush.
  const skinZone=transition*(1-.74*neck)*(.26+.24*local+.17*jaw+.24*cheek+.22*ear)*(1-.47*nose-.23*chin)
  const X=x+1.38*o+.62*s+.21*fine,Y=y+.81*plexus+.55*m+.32*s
  const grain1=noise(.162*X+.104*Y,.141*Y-.115*X)
  const grain2=noise(.091*X-.037*Y,.083*Y+.051*X)
  const grain3=noise(.035*X+.068*Y,.057*X-.028*Y)
  const islands=noise(.103*X+.27*grain2,.115*Y+.15*grain1)
  const velum=skinZone*(4.7*grain1+3.02*grain2+2.6*grain3+1.67*islands)
  const mottling=skinZone*(1.34*grain3+1.57*m+2.38*sub+1.68*plexus)
  const spots=skinZone*(.32+.47*cheek+.26*nose+.12*jaw)
             *soft((islands+.42*grain3+.29*grain2-.432)*2.63)
  // Low contrast, incomplete capillary loops under the thinner edges.
  const bed=skinZone*(.38*ear+.63*cheek+.54*wing+.76*tear+.22*temple)
  const loop=soft((.112-abs(noise(X*.099+.31*grain3,Y*.082-.14*o)))*8.1)
  const plex=bed*loop*soft((grain2+.58*o+.15)*1.67)
  const flush=blush*(.52+.31*sub+.23*o+.12*plexus+.12*sin(u*24))
  // Split the broad change of pigment along the jaw from the small
  // scale relief. The same temperature field modulates the sebum map.
  // Both coordinates are in the rest chart, never in the view plane.
  const sideSkin=transition*spot((a-.159)/.116,(v-.461+.16*(a-.137))/.151)
  const warmthField=noise(.0137*X+.19*grain2-.22*o,.0154*Y+.21*sub)
  const feather=noise(.072*X+sin(.027*Y),.125*Y-.052*X+.22*plexus)
  const warmPatch=soft(.39+.58*warmthField+.24*grain2+.11*grain1)
  const dermalBed=transition*(.51*cheek+.78*sideSkin+.23*chin+.39*temple+.54*ear+.38*wing)
  const vasculature=dermalBed*(warmPatch-.42)
  const sideHue=sideSkin*(.37*grain3+.32*islands+.42*fine+.41*feather)
  const capillary=dermalBed*soft((.089-abs(noise(.076*X-.14*m,.066*Y+.28*grain2)))*9.1)*warmPatch
  const shadowTint=spot((a-.066)/.060,(v-.393+.12*(a-.069))/.023)
  const peach=spot((a-.091)/.091,(v-.492)/.081)
  const softBow=lip*soft((.529-v)/.013)*(.73+.22*o+.12*plexus)
  const redRoll=lip*soft((v-.525)/.012)
  // The lifted cheek has a broad, slightly pink capillary bed with a
  // thin, cooler boundary below the lid. Roll the colour round to the
  // side of the cheek, leaving the lower buccal plane less saturated.
  const cheekCrown=transition*spot((a-.103)/.063,(v-.44+.11*(a-.104)+.004*sub)/.044)
  const underLid=transition*spot((a-.071)/.059,(v-.401+.12*(a-.077))/.014)
  const coolEdge=underLid*(.87+.2*warmthField+.08*plexus)
  const veil=cheekCrown*(.93+.27*warmthField+.14*grain3)
  const lipEdge=lip*(1-soft((.529-v)/.012))*soft((v-.532+.003*o)/.01)
  const filmBreak=soft(.56+.47*sub+.41*plexus+.16*m+.2*grain1)
  for(let c=0;c<3;c++){
   const h=[208,171,154][c]+pigment+detail+
     veil*[4,-1,2][c]+coolEdge*[-1,1.5,3][c]+lipEdge*[2,6,4][c]+
     velum*[.63,.76,.8][c]+mottling*[.51,-.86,-.72][c]+
     vasculature*[6.9,-5.4,-4.2][c]+capillary*[2.6,-4.8,-3.9][c]+
     sideHue*[4.8,5.6,5.1][c]+sideSkin*[3.1,1.2,.3][c]+
     plex*[3.7,-6.1,-4.6][c]-spots*[3.7,5.4,6.3][c]+
     peach*[1,3,3][c]+softBow*[6,4,3][c]+redRoll*[2,-2,0][c]+
     flush*[2.9,-2.5,.65][c]+shadowTint*[-1,-2.7,.3][c]+
     cheek*[2,1,1][c]+blush*[1,-1,-1][c]+forehead*[2,2,1][c]+chin*[3,1,1][c]+
     nose*[0,-1,0][c]+tip*[1,0,1][c]+wing*[-1,-5,-3][c]+bridge*[1,1,1][c]+
     orbitShade*[-10,-13,-12][c]+lidTinge*[-9,-17,-14][c]+canthus*[-3,-11,-8][c]+
     warmth*[.7,-.6,-.1][c]+vessel*[1.8,-3,-2][c]+tear*[-2,-4,-3][c]+ear*[2,-3,-3][c]+
     blood*[1.78,-1.1,-1.32][c]+tint*[2.55,-1.23,-1.75][c]-
     hollow*[27,32,29][c]-corner*[3,6,5][c]-crease*[4,8,5][c]-phi*[1,4,3][c]+
     redness*[.55,-.61,-.41][c]+margin*[-16,-46,-38][c]-
     freck*[0,.15,.22][c]-slope*[1.2,2,1.9][c]-mole*[115,104,90][c]+
     lip*([-10,-34,-25][c]+lower*[7,3,6][c])
   const skin=h+([199,159,139][c]+patch-h)*neck
   albedo[3*k+c]=byte(skin+(rootLight-c*1.45-skin)*root)
  }
  // Couple irregular pores to the roughness/normal/cavity channels of the
  // surface, never to a screen-space speckle pass.
  const cut=soft((noise(x*.498+.21*m,y*.493+.31*o)-.13)*1.55)
  const embossed=soft((noise(x*.289+.3*s,y*.361-.23*m)-.08)*1.39)
  const clarity=(1-.85*lip)*(1-.8*margin)*(1-.64*neck)*(1-.66*orbit)*(1-.72*root)
  const pit=(.31*cut+.21*embossed)*clarity*(.74+.19*cheek+.17*nose)*(.96+.19*o)
  // The cheeks have a discontinuous film. Reserve the narrow lobe
  // for the T-zone and leave the side of the face comparatively dry.
  const oil=.022*nose+.024*tip+.014*forehead+.004*chin+.012*bridge
       +(.041*cheekCrown+.022*bridge+.013*tip)*(filmBreak-.19)
       +.006*sideSkin+.016*vasculature+.009*sideHue
  const face=.438+.022*grain3+.016*islands+.009*grain2-oil+.004*cheek+.016*chin+.014*o+.008*m+.008*s+.006*fine+.036*jaw+.029*ear+.042*orbit-.025*tear+.042*deep+.058*pit
  const moist=.414-.064*film+.015*lipStria+.025*m
  const alpha=face+lip*(moist-face)
  rough[k]=byte(255*(alpha+(.625-alpha)*neck+.189*root))
  const folds=orbit*max(0,noise(.048*x,.28*y-(a-.071)**2*419+.31*m)-.28)
  const stria=max(0,lipStria)
  // Follicles come from the analytic field. The atlas supplies the
  // shallower, directionally stretched skin lines between follicles.
  const grain=noise(.15*x+.21*m,.31*y+.053*x+.3*o)
  const grainWeight=(1-lip)*(1-margin)*(.58+.26*cheek+.17*jaw)
  // Fine tension lines rotate into the lateral cheek and become
  // shallower as they approach the vermilion or the orbital rim.
  const furrows=dermalBed*max(0,feather+.22*grain2-.13)**2
  height[k]=cartilage[k]-.086*furrows+sideSkin*(.047*feather+.034*grain2)+skinZone*(.052*grain1+.052*grain2+.041*grain3-.021*spots)+(.037*m+.04*s+.018*fine+.066*grain*grainWeight-.36*folds**2-.36*furrow-.22*stria*stria+.003*detail-.26*pit)*(1-.8*root)*(1-.48*neck)
  cavity[k]=byte(255-59*pit-17*furrows-39*folds-16*furrow-25*stria**2-17*seal-17*stubble-25*root-53*deep)
 }
 const body=Buffer.alloc(512*512*3)
 for(let k=0;k<body.length;k+=3){
  const x=(k/3)%512,y=floor(k/(512*3))
  const red=3.6*noise(x/15,y/15)+1.8*noise(x/3,y/3)
  const d=1.63*noise(x/8,y/8)+3*noise(.493*x,.487*y)+(random()-.5)*5
  body[k]=byte(192+d+.53*red);body[k+1]=byte(151+d-.62*red);body[k+2]=byte(134+d-.58*red)
 }
 await write('body',body,512,75)
 await write('skin-albedo',albedo,W,96)
 await exportMap('skin-detail',W,height,rough,cavity,59)
 // Independent, non-portrait relief tile. Verify the four linear planes
 // against the pinned studio checkout. Keep all face maps above local.
 const lock=require('../lin17/upstream/lock.json')
 for(const axis of 'xyzw'){
  const name='skin-micro-'+axis+'.avif'
  const item=lock.dependencies['studio/textures/'+name]
  const tile=fs.readFileSync(path.resolve(__dirname,'..',item.path))
  if(require('node:crypto').createHash('sha256').update(tile).digest('hex')!==item.sha256)throw Error(name)
  fs.writeFileSync(path.join(target,name),tile)
 }
}
bake().catch(err=>{console.error(err);process.exitCode=1})
