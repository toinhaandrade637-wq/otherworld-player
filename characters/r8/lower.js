// Volumes, tailoring and footwear. Units are metres, Y up, +Z forward.
// Vertex colours and woven swatches both survive the glTF round trip.
import * as T from './three.js'
const {sin,cos,PI,abs,sign,pow,max,min}=Math, tau=2*PI
export const V=(...xyz)=>new T.Vector3(...xyz)
export function group(p,name,...xyz){
 const g=new T.Group()
 if(xyz.length)g.position.set(...xyz)
 g.name=name;p.add(g);return g
}
export function paints(){
 const map=new Map()
 return (hex,rough=.73,metalness=0)=>{
  const key=[hex,rough,metalness].join('/')
  if(!map.has(key)){
   const m=new T.MeshStandardMaterial({color:hex,roughness:rough,metalness,vertexColors:true})
   m.name='surface '+m.color.getHexString()
   map.set(key,m)
  }
  return map.get(key)
 }
}
function add(p,mat,g){
 const m=new T.Mesh(g,mat)
 m.castShadow=m.receiveShadow=true;p.add(m);return m
}
function cubic(a,b,c,d,u){
 return b+.5*u*(c-a+u*((2*a-5*b+4*c-d)+u*(3*(b-c)+d-a)))
}
// Each horizontal contour [height, half width, half depth, z offset, x offset, shade].
// Interpolate width, depth and offsets, retain exact authored heights.
export function loft(p,mat,rows,n=24,opt={}){
 const indices=[],rgb=[],pos=[]
 const steps=opt.steps||2
 const shape=opt.power||1
 const spow=x=>sign(x)*pow(abs(x),shape)
 const h=steps*(rows.length-1)
 for(let k=0;k<=h;k++){
  const i=min(rows.length-2,Math.floor(k/steps)),u=k/steps-i
  const r=rows[i],s=rows[i+1]
  const g=j=>cubic(rows[max(0,i-1)][j]||0,r[j]||0,s[j]||0,rows[min(rows.length-1,i+2)][j]||0,u)
  const y=r[0]*(1-u)+s[0]*u,a=max(.0002,g(1)),b=max(.0002,g(2)),x0=g(4),z0=g(3)
  const shade=(r[5]??1)*(1-u)+(s[5]??1)*u
  for(let j=0;j<n;j++){
   const v=opt.angles?opt.angles[j]:tau*j/n,dx=spow(sin(v)),dz=spow(cos(v))
   const w=opt.fold||0,f=1+w*(sin(5*v+7*y)+.36*cos(9*v-27*y)+.48*sin(3*v+31*y))
   const point=[a*dx*f+x0,y,b*dz*f+z0,shade*(1+2.1*(f-1))]
   if(opt.warp)opt.warp(point,dx,dz,v)
   pos.push(point[0],point[1],point[2]);rgb.push(point[3],point[3],point[3])
   if(k){
    const x=k*n+j,z=k*n+(j+1)%n
    indices.push(x-n,z-n,x,z-n,z,x)
   }
  }
 }
 for(let j=1;j<n-1;j++)indices.push(0,j+1,j,h*n,h*n+j,h*n+j+1)
 const geo=new T.BufferGeometry()
 geo.setIndex(indices)
 geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
 geo.computeVertexNormals()
 const mesh=add(p,mat,geo)
 // Sample in authored row / turn coordinates. Piping is attached to the
 // folded surface, including lateral or instep offsets, before batching.
 mesh.at=(row,turn)=>{
  const a=geo.attributes.position,i=max(0,min(h-.00001,row*steps)),k=Math.floor(i)
  const theta=((turn%1)+1)%1*n,j=Math.floor(theta)
  const point=l=>V().fromBufferAttribute(a,l*n+j).lerp(V().fromBufferAttribute(a,l*n+(j+1)%n),theta-j)
  return point(k).lerp(point(k+1),i-k).toArray()
 }
 return mesh
}
export function pod(p,m,x,y,z,w,h,d,n=12){
 const g=new T.SphereGeometry(1,n,Math.max(6,n>>1))
 g.scale(w,h,d)
 const o=add(p,m,g);o.position.set(x,y,z);return o
}
export function box(p,m,x,y,z,w,h,d){
 const o=add(p,m,new T.BoxGeometry(w,h,d));o.position.set(x,y,z);return o
}
export function pipe(p,m,r,path,n=6,straight=false){
 if(path.length<2)return
 const a=path.map(point=>V(...point))
 const curve=a.length===2?new T.LineCurve3(...a):new T.CatmullRomCurve3(a,false,straight?'catmullrom':'centripetal',straight?0:.5)
 const g=new T.TubeGeometry(curve,a.length===2?1:(a.length-1)*(straight?1:3),r,n,false)
 return add(p,m,g)
}
// Batch only stationary surfaces belonging to the same rigid bone and material.
export function seal(p){
 const sets=new Map()
 for(const m of p.children){
  if(!m.isMesh||m.userData.separate)continue
  if(!sets.has(m.material))sets.set(m.material,[])
  sets.get(m.material).push(m)
 }
 for(const [mat,list] of sets){
  const pos=[],idx=[],col=[],normal=[]
  for(const m of list){
   m.updateMatrix()
   const geo=m.geometry
   geo.applyMatrix4(m.matrix)
   const offset=pos.length/3
   const a=geo.attributes,colour=a.color
   for(let j=0;j<a.position.count;j++){
    pos.push(a.position.getX(j),a.position.getY(j),a.position.getZ(j))
    normal.push(a.normal.getX(j),a.normal.getY(j),a.normal.getZ(j))
    if(colour)col.push(colour.getX(j),colour.getY(j),colour.getZ(j))
    else col.push(1,1,1)
   }
   for(let j=0;j<geo.index.count;j++)idx.push(geo.index.getX(j)+offset)
   p.remove(m);geo.dispose()
  }
  const g=new T.BufferGeometry()
  g.setIndex(idx)
  for(const [key,array] of [['position',pos],['normal',normal],['color',col]])g.setAttribute(key,new T.Float32BufferAttribute(array,3))
  const m=add(p,mat,g);m.name=p.name+' / '+mat.name
 }
}
const alternate=c=>c.alternate===true&&c.world===7&&c.id<6
const pantColor=c=>alternate(c)?[0xa6b7c9,0x9ca66b,0x422437,0x352722,0x2e3053,0xb4a6b1][c.id]:c.pants
export function skirt(c){return c.world===2&&c.female||c.id===6||c.id===1&&[1,4,6].includes(c.world)||c.id===2&&[0,4,6].includes(c.world)||alternate(c)&&c.female}
const bare=(c)=>c.id===4&&[3,7].includes(c.world)
const util=(c)=>c.world!==0&&(c.id===3||[3,5,7].includes(c.world))
export function hips(c,p,m){
 if(c.world===2&&c.id<6)return retroWaist(c,p,m)
 const w=c.female?.15:.169,b=c.female?.191:.179
 const cloth=m(pantColor(c)),dark=m(0x242223,.53)
 // Recess the pelvic lining behind both joined trouser fronts.
 loft(p,cloth,[[-.126,.082,.049,-.012,0,.71],[-.093,b*.69,.066,-.009],[-.068,b*.8,.082,-.008],[-.02,b*.85,.094,-.005],[.019,w,.101],[.057,w,.104]],32,{fold:.006})
 if(alternate(c)){
  if(c.id===5){
   const nickel=m(0xbfb6ad,.28,.72)
   loft(p,m(0x3d312f),[[.003,.183,.158],[.005,.19,.162],[.038,.188,.16],[.04,.187,.157]],54)
   for(let j=-21;j<=21;j++)for(let k=0;k<3;k++){
    const angle=(j+.45*(k%2))*.069
    pod(p,nickel,.19*sin(angle),.011+.011*k,.162*cos(angle),.005,.0048,.0045,7)
   }
   pipe(p,nickel,.0028,[[-.029,.04,.164],[.029,.04,.164],[.029,.003,.164],[-.029,.003,.164],[-.029,.04,.164]],7,true)
   // A small curb chain hangs off the wearer's left belt loop.
   const chain=u=>[.092+.146*u+.027*sin(PI*u),.006-.301*abs(sin(PI*u*.95))**.74,.174+.034*sin(PI*u)-.138*u**4]
   for(let j=0;j<74;j++){
    const u=j/74
    pipe(p,nickel,.00165,Array.from({length:9},(_,k)=>{
     const a=k*PI/4,q=chain(u+.0094*cos(a))
     q[j%2?2:0]+=.0044*sin(a);return q
    }),5,true)
   }
  }
  seal(p);return
 }
 const street=c.world===0&&c.id<6,white=street&&c.id===4,tailored=c.id===7
 const belt=white?m(0xeae3de,.52):street&&c.id!==3?cloth:dark
 const girth=white?.016:street&&c.id===3||tailored?.012:0
 loft(p,belt,[[.011,w+.018,.125+girth],[.017,w+.017,.126+girth],[.042,w+.008,.117+girth],[.047,w+.006,.112+girth]],44,{steps:1})
 const aged=m(c.world===5?0xa26e3c:0x978f80,.46,.67)
 if(white||tailored||street&&c.id===3){
  const alloy=m(0xc6c3c1,.31,.77)
  const z=.123+girth
  pipe(p,alloy,.0027,[[-.027,.044,z],[.031,.044,z+.002],[.031,.014,z+.003],[-.027,.014,z+.002],[-.027,.044,z]],8,true)
  box(p,alloy,-.004,.029,z+.003,.045,.0035,.005)
  for(let k=0;k<4;k++){
   const a=.235+k*.085
   pod(p,dark,-(w+.014)*sin(a),.029,z*cos(a),.002,.002,.0017)
  }
 }else if(!street){
  box(p,aged,0,.028,.125,.052,.028,.006)
  box(p,dark,.003,.028,.129,.034,.021,.004)
 }else if(c.id===0)pod(p,dark,0,.028,.125,.009,.009,.004)

 for(let s of [-1,1]){
  for(let j=0;j<3;j++){
   const a=.54+j*1.02
   box(p,cloth,s*(w+.013)*sin(a),.031,(.123+girth)*cos(a),.016,.049,.009).rotation.y=s*a
  }

 }
 seal(p)
}
// At the waist each upper leg changes from a cylinder to one half of an
// elliptical waist. The two panels meet at the fly, sharing a recessed lining.
function rise(v,x,z,side){
 const u=max(0,min(1,(v[1]+.138)/.176)),q=u*u*(3-2*u)
 if(!q)return
 const f=(1+side*x)*.5
 const lateral=-.101+.189*f
 const front=sign(z)*min(1,abs(z)*3.58)*Math.sqrt(max(0,1-f*f))*(z>0?.119:.129)
 v[0]+=(side*lateral-v[0])*q
 v[2]+=(front-v[2])*q
 v[3]*=1-.12*q*(1-min(1,abs(z)*1.5))
}
// Private clothes use the same skeleton, with distinct blocks, lengths and hems.
// Stripes live on contour vertices so they follow the drape through a knee bend.
function streetLeg(c,leg,m){
 const {upper:a,lower:b,side:s}=leg
 const i=c.id===7?0:c.id
 if(i===2){
  const black=m(0x19161e,.91),binding=m(0x111017,.87)
  const stocking=(p,rows,offset)=>{
   const yarn=m(0xa4677d,.84)
   const data=[]
   for(let j=0;j<rows.length-1;j++){
    const u=rows[j],v=rows[j+1]
    for(let y=u[0];y<v[0]-.00001;y+=.0027){
     const f=(y-u[0])/(v[0]-u[0]),sample=k=>u[k]*(1-f)+v[k]*f
     const h=y+offset
     const tint=h<-.347&&cos(tau*(h+.36)/.026)>.19?1:.024
     data.push([y,sample(1),sample(2),sample(3),0,tint])
    }
   }
   data.push([...rows.at(-1),0,.024])
   loft(p,yarn,data,24,{steps:1})
  }
  loft(a,m(c.skin,.65),[[-.35,.052,.064],[-.297,.064,.071],[-.234,.074,.081],[-.163,.082,.086,-.009],[-.068,.09,.096,-.011],[.027,.084,.087,-.014]],26)
  stocking(a,[[-.437,.045,.05,0],[-.424,.049,.061,0],[-.407,.052,.064,.004],[-.378,.055,.064,.002],[-.342,.058,.065,0],[-.314,.063,.071,0]],0)
  loft(a,binding,[[-.34,.059,.067],[-.334,.061,.068],[-.313,.066,.072],[-.306,.065,.072]],26)
  stocking(b,[[-.161,.051,.053,-.012],[-.108,.054,.059,-.01],[-.055,.05,.056,-.006],[-.01,.05,.061,.003],[.022,.046,.053,.002]],-.409)
  const folds=[[-.392,.04,.05]]
  for(let k=0;k<6;k++){
   const y=-.343+k*.032,w=.061-.001*k
   folds.push([y,w-.008,w-.007,0,0,.64],[y+.009,w+.004,w+.006],[y+.019,w+.006,w+.007],[y+.024,w,w+.002])
  }
  folds.push([-.151,.055,.062,-.006],[-.137,.059,.067,-.006],[-.118,.057,.063,-.009])
  loft(b,black,folds,34,{fold:.018,warp:(v,x,z,r)=>{v[1]+=.008*sin(3*r+27*v[1])+.005*x*s}})
  seal(a);seal(b)
  return
 }
 if(alternate(c))return houseTrousers(c,leg,m)
 // Tailored trousers need a broad cloth rolloff. The earlier .86 finish
 // let the key light form long white bands on the hero legs at portrait
 // distance, which read as painted panels instead of woven fabric.
 const material=m(pantColor(c),.90),denim=i===1||i===4,athletic=i===5
 const k=c.id===7?.09:[.096,.094,0,.088,.106,.082][i]
 const hem=c.world===2?(i===4?-.44:-.435):c.id===7?-.415:[-.431,-.438,0,-.323,-.416,-.42][i]
 const foot=c.world===2?(i===4?.091:.088):c.id===7?.081:[.09,.103,0,.07,.081,.069][i]
 const waist=i===1?.091:i===4?.106:.096
 const wash=c.world===2?m(i===4?0x47483d:0x15151a):denim?m(i===1?0xb9c4ca:0x524e4c,.77):m(new T.Color(pantColor(c)).multiplyScalar(.69).getHex())
 const angles=Array.from({length:i===3?132:44},(_,j)=>tau*j/(i===3?132:44))
 if(athletic)for(const a of [-.19,0,.19])for(const d of [-.072,-.057,.057,.072])angles.push(PI*(1-.5*s)+a+d)
 angles.sort((x,y)=>x-y)
 function contour(p,rows,offset){
  return loft(p,material,rows,angles.length,{angles,steps:i===3?1:2,fold:denim?.015:.012,warp:(v,x,z,r)=>{
   const y=v[1]+offset
   // Slack around the instep, and compression folds inside the knee.
   const stock=i===3?.16:Math.exp(-(((y+.781)/.071)**2))
   const knee=Math.exp(-(((y+.401)/.054)**2))
   const fold=(stock*.074+knee*.029)*sin(y*97+x*2+s*z*2)*cos(3*r-.58)
   const crease=i===0?.024*Math.exp(-((x/.135)**2)):0
   v[0]*=1+fold;v[2]*=1+fold+crease
   v[3]*=1+2.6*fold+1.4*crease
   if(i===3)v[3]*=cos(r*22)>.94?.46:1
   if(athletic&&s*x>.9&&[-.19,0,.19].some(v=>abs(r-PI*(1-.5*s)-v)<.066))v[3]*=.009
   if(c.world===2&&i===4)v[3]*=1+.04*sin(7*r-3*y)+.05*stock*cos(4*r+29*y)
   else if(denim)v[3]*=1+.075*sin(5*r+11*y)+.03*cos(14*r-3*y)+.24*max(0,z)*Math.exp(-(((y+.33)/.118)**2))
   if(i!==3)v[1]+=stock*(.014*max(z,0)+.009*sin(2*r+s*.5+y*6))
   v[1]+=knee*(.018*z+.012*x*s)
   if(i===1&&p===a)v[2]*=.88
   if(p===a)rise(v,x,z,s)
  }})
 }
 const top=contour(a,[[-.462,k*.59,k*.63],[-.439,k*.91,k*.89],[-.42,k*.98,k],[-.404,k,k+.005,.004],[-.388,k*.985,k-.001,.004],[-.369,k*.988,k+.002],[-.346,k,k+.006],[-.312,k+.001,k+.004],[-.247,k+.003,k+.008],[-.17,waist+.004,.108,-.002],[-.088,waist+.007,.119,-.01],[.005,waist,.11,-.01],[.043,waist,.116,-.004],[.076,waist-.007,.114,-.001]],0)
 const breakWidth=(k+foot)*.5
 const bottom=contour(b,[[hem-.005,foot-.003,foot+.006,.012,0,.58],[hem,foot,foot+.013,.011],[hem+.009,foot+.002,foot+.014,.011],[hem+.014,foot,foot+.01,.011,0,.87],[hem+.031,foot+.002,foot+.014,.008],[hem+.05,breakWidth+.004,breakWidth+.011,.008],[hem+.07,breakWidth,breakWidth+.008,.004],[-.246,k-.003,k+.007],[-.168,k+.003,k+.009,-.006],[-.101,k+.001,k+.004,-.006],[-.041,k,k+.001],[-.025,k-.001,k],[-.01,k,k+.002,.002],[.009,k-.001,k+.001,.005],[.031,k-.009,k-.007],[.053,k*.62,k*.61]],-.409)
 if(i===3)loft(b,m(0xdcb1ad),[[-.43,.035,.044],[-.403,.038,.046],[-.376,.036,.043],[-.355,.035,.041],[-.286,.038,.044]],24,{fold:.02})
 if(denim||i===0){
  for(const d of denim?[-.006,.006]:[0]){
   const u=s*.25+d
   pipe(a,wash,.00089,Array.from({length:22},(_,n)=>top.at(2+n*.5,u)))
   pipe(b,wash,.00089,Array.from({length:26},(_,n)=>bottom.at(1+n*.5,u)))
  }
  pipe(a,wash,.0013,[[11.5,.087],[10.8,.139],[10.4,.178],[10.2,.231]].map(([h,r])=>top.at(h,s*r)))
  if(denim){
   pipe(a,wash,.0012,[[10.95,.562],[10.95,.521],[10.95,.46],[10.95,.418],[9.8,.418],[8.91,.418],[8.58,.487],[8.91,.562],[9.83,.562],[10.95,.562]].map(([h,r])=>top.at(h,s*r)),6,true)
   pod(a,m(0xa37f5a,.45,.65),...top.at(10.4,s*.178),.003,.003,.003)
  }
 }
 seal(a);seal(b)
}
// A cylindrical swatch has a duplicated edge on the inner seam. Keep UVs
// independent of the creases so the weave moves with the cloth at the knee.
function woven(p,mat,rows,n,steps,warp,uv){
 const angles=Array.from({length:n+1},(_,j)=>tau*j/n),coords=[]
 const mesh=loft(p,mat,rows,n+1,{angles,steps,warp:(v,x,z,r)=>{
  coords.push(...uv(r,v[1],x,z))
  warp(v,x,z,r)
 }})
 const g=mesh.geometry,N=g.attributes.normal
 for(let j=0;j<N.count;j+=n+1){
  const q=V().fromBufferAttribute(N,j).add(V().fromBufferAttribute(N,j+n)).normalize()
  N.setXYZ(j,q.x,q.y,q.z);N.setXYZ(j+n,q.x,q.y,q.z)
 }
 g.setAttribute('uv',new T.Float32BufferAttribute(coords,2))
 mesh.userData.separate=true
 mesh.name=mat.name
 // The duplicate UV column does not count in authored turns.
 const sample=mesh.at
 mesh.at=(h,u)=>sample(h,((u%1+1)%1)*n/(n+1))
 return mesh
}
const gauss=(x,w)=>Math.exp(-((x/w)**2))
function fabric(m,key){
 const coat=m(0xffffff,.921+key*.001)
 if(coat.map)return coat
 const N=128,pixels=new Uint8Array(N*N*4)
 const pattern=key===3?[
  [0,.024,0xc8b298],[.024,.053,0x5e493e],[.053,.081,0x9e8872],
  [.081,.122,0x72593e],[.122,.16,0x543f30],[.16,.253,0x322724],
  [.253,.269,0x895d39],[.269,.453,0x352422],[.453,.475,0x201c20],[.475,.5,0x4c382f]
 ]:key===2?[
  [0,.15,0x902934],[.15,.18,0xe8d2af],[.18,.23,0x332327],[.23,.37,0x224138],
  [.37,.405,0xe5d5b7],[.405,.43,0x252435],[.43,.5,0xd7d1c3]
 ]:null
 function yarn(t){
  const k=min(t,1-t)
  return pattern?.find(line=>k>=line[0]&&k<line[1])?.[2]??0xffffff
 }
 let state=113
 for(let y=0,j=0;y<N;y++)for(let x=0;x<N;x++){
  const a=yarn((x+.5)/N),b=yarn((y+.5)/N),t=(x+y)%4<2?.68:.32
  state=(Math.imul(1664525,state)+1013904223)>>>0
  const fiber=(state/4294967296-.5)*29+sin((x+y)*PI*.5)*9+sin(1.86*x)*4
  for(let shift of [16,8,0]){
   const rgb=((a>>shift)&255)*t+((b>>shift)&255)*(1-t)
   pixels[j++]=min(255,max(0,rgb+fiber-(pattern?0:9)))
  }
  pixels[j++]=255
 }
 const tex=new T.DataTexture(pixels,N,N)
 tex.name=coat.name=['washed denim','','patchwork tartan','walnut windowpane','indigo canvas','lilac twill','sherpa pile'][key]
 tex.colorSpace=T.SRGBColorSpace;tex.wrapS=tex.wrapT=T.RepeatWrapping
 tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearMipmapLinearFilter
 tex.generateMipmaps=true;tex.anisotropy=4;tex.needsUpdate=true
 coat.map=tex
 return coat
}
function houseTrousers(c,{upper:a,lower:b,side:s},m){
 const id=c.id,denim=id===0,tartan=id===3,cargo=id===4
 const coat=fabric(m,id)
 if(!tartan)coat.color.setHex(pantColor(c))
 const hem=cargo?-.458:-.464
 const k=cargo?.115:tartan?.108:.097,f=cargo?.114:tartan?.109:.108
 const thread=m(denim?0x98958b:cargo?0x232542:0x342b28)
 const edge=m(denim?0xd9d1bc:cargo?0x434362:0x705141)
 const waist=cargo?.111:.105
 function section(p,rows,offset){
  const fold=(v,x,z,r)=>{
   const y=v[1]+offset,out=x*s
   const knee=gauss(y+.403+.019*s,.078),foot=gauss(y+.793,.075)
   const bias=sin(6*r+7*y+s*.53)*.027+cos(3*r-12*y)*.018
   const seam=gauss(z,.106)*.029
   const gusset=.09*gauss(y+.14,.098)*sin(8*r+8*y)*max(0,z)
   const fold=bias+gusset+foot*(.096*sin(117*y+3*x+3.4*z+s*1.37)+.043*cos(68*y-4*r))+
    knee*(.018*sin(104*y+2*x-2*r+s*1.4)+.031*sin(31*y+3*r+s*.62))-.018*cos(9*r+3.6*y)
   v[0]*=1+fold+seam;v[2]*=1+fold
   v[0]+=s*(.009+.004*knee)*min(1,max(0,(-y-.09)*7))
   v[3]*=1+1.95*fold-2.4*seam
   if(denim){
    // Abrasion follows the thighs and knees. Darker double-stitched edges.
    const wear=.52*gauss(y+.3,.146)+.32*gauss(y+.168,.078)+.17*gauss(y+.606,.118)
    v[3]*=1+wear*abs(z)**2+.056*cos(r*11+7*y)+.041*sin(72*y+4.7*x)-.11*gauss(z,.177)
   }
   if(p===a){
    rise(v,x,z,s)
    // Draw in towards the opening under the cuff then swell just below it.
    v[0]+=s*gauss(y+.083,.084)*max(0,out)*(.012+.009*gauss(z-.43,.33))
    v[2]+=gauss(y+.123,.052)*max(0,z)*.006
   }
   v[1]+=knee*(.016*z+.013*out+.011*sin(2*r+s))+
    foot*(.019*sin(3*r+.52*s+4*y)+.018*z-.012*out)
   if(p===b){
    const meet=max(0,1-(v[1]-hem)/.146)
    const instep=max(0,z)**2
    v[1]+=meet*(.064*instep+.022*max(0,-z)-.014)
    // Clearance for the forward pitched shin when the sole is planted.
    v[1]=max(-.472+.014*z*z,-.482+.47*v[2],v[1])
   }
  }
  return woven(p,coat,rows,64,3,fold,(r,y,x,z)=>[r/tau*(tartan?7:5)+.16*s+.065*sin(3*r+6*(y+offset)),(y+offset+.005*sin(2*r+s))/(tartan?.095:.145)])
 }
 const top=section(a,[[-.471,k*.57,k*.61],[-.449,k*.87,k*.9],[-.43,k*.978,k-.001],[-.409,k,k+.003],[-.384,k-.001,k+.002],[-.357,k,k+.002],[-.305,k+.003,k+.008],[-.245,k+.005,k+.011],[-.18,waist+.004,.123,-.002],[-.117,waist,.123,-.009],[-.08,waist,.114,-.008],[-.02,waist,.109,-.009],[.054,.09,.108]],0)
 const leg=section(b,[[hem-.004,f-.005,f+.011,.009,0,.65],[hem,f,f+.013,.012],[hem+.01,f+.002,f+.014,.012],[hem+.015,f,f+.012,.011,0,.88],[hem+.03,f+.004,f+.015,.012],[hem+.053,f+.008,f+.018,.013],[hem+.074,f+.013,f+.016,.009],[hem+.093,f+.01,f+.013],[hem+.117,f-.002,f+.002],[hem+.151,f+.002,f+.009],[-.245,k-.002,k+.004],[-.17,k+.001,k+.005,-.008],[-.116,k+.003,k+.007,-.006],[-.069,k+.002,k+.005],[-.043,k,k+.003],[-.021,k,k+.001],[0,k-.001,k+.002],[.016,k-.005,k-.003],[.046,k*.6,k*.61]],-.409)
 const curve=(mesh,g,mat,radius,steps,start,end,turn)=>pipe(g,mat,radius,Array.from({length:steps},(_,j)=>mesh.at(start+(end-start)*j/(steps-1),turn)))
 for(let d of [-.005,.005]){
  curve(top,a,d>0?edge:thread,.00096,30,2,11.5,s*.25+d)
  curve(leg,b,d>0?edge:thread,.00096,38,1,16.8,s*.25+d)
 }
 pipe(b,thread,.0011,Array.from({length:65},(_,j)=>leg.at(2,j/64)),6,true)
 for(let d of [-.003,.003]){
  pipe(a,d<0?thread:edge,.00125,[[11.4,.121],[10.7,.15],[10.1,.196],[9.62,.227],[9.22,.245]].map(([y,t])=>top.at(y,s*t+d)))
 }
 if(denim){
  for(let d of [0,.005]){
   pipe(a,d?thread:edge,.00095,[[10.73,.605],[10.8,.52],[10.71,.416],[9.5,.416],[8.2,.416],[7.72,.494],[8.05,.605],[9.48,.605],[10.73,.605]].map(([y,u])=>top.at(y+d*15,s*(u+d))),6,true)
  }
  pod(a,m(0xab7049,.42,.55),...top.at(10.1,s*.196),.003,.003,.003)
 }
 if(cargo){
  const canvas=m(0x313457,.89)
  for(const [g,y,x,h] of [[a,-.26,.117,.106],[b,-.117,.122,.067]]){
   const pouch=group(g,'bellows pocket',x*s,y,.009)
   pouch.rotation.y=s*.21;pouch.rotation.x=.048*s
   const gusset=loft(pouch,canvas,[[-h,.012,.063],[-h+.007,.023,.072],[-h+.021,.026,.074],[h-.044,.022,.074],[h-.012,.014,.071],[h,.008,.067]],26,{power:.41,fold:.037})
   const flap=loft(pouch,canvas,[[h-.055,.005,.063,0,s*.022],[h-.045,.008,.076,0,s*.019],[h-.022,.007,.075,0,s*.017],[h,.004,.071,0,s*.013]],28,{power:.4,warp:(v,x,z)=>{v[1]+=.008*z-.007*cos(z*3)}})
   const side=(mesh,row)=>Array.from({length:19},(_,j)=>mesh.at(row,s*(.04+.42*j/18)))
   pipe(pouch,thread,.00135,side(flap,.94))
   pipe(pouch,thread,.0011,side(gusset,1.34))
   for(const t of [.233,.257])curve(gusset,pouch,thread,.0016,11,1,3.1,s*t)
   seal(pouch)
  }
 }
 seal(a);seal(b)
}
function alternateHem(c,{upper:a,lower:b,side:s},m){
 const cloth=m(pantColor(c)),white=m(0xf2efea,.91)
 const seam=(mesh,y,n=48)=>Array.from({length:n+1},(_,j)=>mesh.at(y,j/n))
 if(c.id===5){
  const twill=fabric(m,5);twill.color.setHex(0xbcaeba)
  const short=woven(a,twill,[[-.418,.111,.109,0,0,.76],[-.412,.115,.114],[-.39,.114,.114],[-.384,.112,.111],[-.33,.111,.11],[-.264,.109,.117],[-.178,.109,.123],[-.118,.108,.131],[-.073,.103,.13],[-.026,.102,.128],[.055,.092,.117]],56,3,(v,x,z,r)=>{
   const drop=min(1,max(0,(-v[1]-.061)/.31))
   const roll=.025*sin(r*5+v[1]*8+s)+.013*sin(r*8-3*v[1])+.018*cos(r*4+7*v[1])
   v[1]+=drop*(.032*x*s+.007*sin(4*r+.3))
   v[0]=v[0]*(1+roll)+s*drop*.011;v[2]*=1+roll
   v[3]*=1+2.4*roll;rise(v,x,z,s)
  },(r,y)=>[5*r/tau,7*y])
  const steel=m(0xd0c6b9,.28,.78),bronze=m(0x62554b,.5,.33)
  for(let j=0;j<34;j++){
   const u=j/34
   const [x,y,z]=short.at(1.68,u)
   pod(a,bronze,x,y,z,.0044,.0044,.0044,7)
   pod(a,steel,x+.0022*sin(u*tau),y,z+.0022*cos(u*tau),.0039,.0039,.0039,8)
  }
  for(let j=1;j<=12;j++){
   const [x,y,z]=short.at(2.15+.42*j,s*.208)
   pod(a,steel,x+.002*s,y,z,.0044,.0044,.0044,8)
  }
  for(let h of [.85,2.56])pipe(a,m(0x938688),.00086,seam(short,h),5,true)
  for(let d of [-.005,.005])pipe(a,m(0xa1949d),.001,Array.from({length:26},(_,j)=>short.at(.96+j*.298,s*.25+d)))
  return
 }
 loft(a,cloth,[[-.12,.08,.085],[-.11,.084,.091],[.062,.087,.099]],24)
 if(c.id===1){
  const sock=loft(b,white,[[-.423,.037,.045],[-.37,.035,.042],[-.356,.036,.043],[-.346,.04,.044],[-.335,.034,.042],[-.327,.036,.042],[-.311,.041,.047],[-.302,.038,.046],[-.293,.041,.048],[-.279,.037,.044],[-.225,.045,.053,-.008],[-.185,.053,.06,-.011],[-.177,.054,.061,-.012],[-.169,.055,.062,-.012],[-.151,.058,.064,-.013],[-.148,.056,.062,-.013]],72,{steps:2,warp:(v,x,z,r)=>{
   const rib=cos(30*r),ankle=gauss(v[1]+.315,.065)
   v[1]+=.007*s*x+.012*ankle*sin(r*2+25*v[1])
   v[0]*=1+.008*rib;v[2]*=1+.008*rib
   v[3]*=.965+.045*rib+.076*ankle*sin(r*3+124*v[1])
  }})
  for(let h of [12,14.4])pipe(b,m(0xded8d1),.00106,seam(sock,h),6,true)
  return
 }
 // Soft jersey tapers above the knee. Stripe heights and the colour repeat
 // continue around the hinge, and the two stockings have unequal pull-up.
 const colors=[m(0xf6eee9),m(0x8b2943),m(0xefe6dc),m(0x2d4f78)]
 const striped=(p,start,offset,n)=>{
  for(let j=0;j<n;j++){
   const y=start+.009*j,h=y+offset
   const r=.053+.052*abs(h+.41)+(p===a?.003:0)
   const idx=(j+(p===a?0:2))%4
   loft(p,colors[idx],[[y,r,r+.015],[y+.009,r+.0003,r+.015]],32,{steps:1,warp:(v,x,z)=>{
    v[1]+=.0028*s*x+.0017*z+.0019*sin(2*x+32*h)
    if(p===b)v[2]-=.014*min(1,max(0,-y/.09))
   }})
  }
 }
 striped(a,-.433,0,s>0?12:7);striped(b,-.087,-.409,10)
 const plush=fabric(m,6);plush.color.setHex(0xebe0d1)
 const top=s<0?-.085:-.073,bottom=s<0?-.378:-.26
 const fleece=woven(b,plush,[[bottom,.071,.074],[bottom+.013,.085,.09],[bottom+.052,.091,.095],[bottom+.075,.073,.086],[-.16,.087,.094],[-.145,.084,.089],[top-.02,.076,.082],[top,.064,.073]],90,6,(v,x,z,r)=>{
  const crease=.105*gauss(v[1]+.214,.10)*sin(97*v[1]+2.7*x+3*z+.57*sin(r*6))
  const curl=sin(29*r+581*v[1])*cos(11*r-192*v[1])+.45*sin(5*r+153*v[1])
  const w=1+.046*sin(8*r+7*v[1])+.036*curl+crease
  v[0]*=w;v[2]*=w
  v[1]+=.007*sin(3*r+17*v[1])+.007*s*x+.002*curl
  v[3]*=.94+.12*curl+1.8*crease
 },(r,y)=>[r*2.6,24*y])
 // Loose pieces of tartan wrap the warmers diagonally down to the vamp.
 const tartan=fabric(m,2)
 const left=s>0
 const wrap=woven(b,tartan,[[-.433,.081,.093,.036],[-.416,.086,.1,.034],[-.39,.094,.104,.023],[-.361,.094,.104,.023],[-.326,.091,.098,.018],[-.294,.093,.102,.017],[-.261,.089,.102,.015],[-.213,.082,.094,.008],[-.19,.077,.088,.006]],56,3,(v,x,z,r)=>{
  const q=(v[1]+.433)/.243,roll=sin(6*r-27*v[1])+.54*cos(12*r+29*v[1])
  v[1]+=.013*roll+.026*s*x+.023*z+(left?0:-.16)*q
  v[1]=max(-.45,-.444+.375*v[2],v[1])
  v[0]*=1+roll*.05;v[2]*=1+roll*.044;v[3]*=1+roll*.12
 },(r,y,x,z)=>[r/tau*6+3.4*y,10*y+.29*x+.24*z])
 const cream=m(0xddd2bd,.87)
 for(let j=0;j<76;j++){
  const [x,y,z]=wrap.at(.36,j/76)
  pipe(b,cream,.00153,[[x,y,z],[x*1.049,y-.01,z*1.031],[x*1.06,y-.018+.005*sin(31*j),z*1.044]],4,true)
 }
 pipe(b,white,.0012,seam(fleece,6.8),5,true)
}
export function lower(c,leg,m){
 if(c.world===2&&c.id<6)return retroLeg(c,leg,m)
 const alt=alternate(c)
 if(c.world===0&&c.id!==6||alt&&[0,3,4].includes(c.id)){streetLeg(c,leg,m);shoes(c,leg,m);return}
 const {upper:a,lower:b,side:s}=leg
 const cloth=m(c.pants),seam=m(new T.Color(c.pants).multiplyScalar(.61).getHex()),edge=m(c.trim)
 const shade=m(0x212025),skin=m(c.skin,.65),brass=m(0x997853,.46,.59)
 const dress=skirt(c),short=alt?c.id===5:bare(c),cargo=util(c)&&!dress
 const knee=dress?.053:short?.063:cargo?.083:.074
 const w=c.female?.091:c.id===4?.105:.097
 const tuck=c.world===5||c.world===3||[2,3,7].includes(c.id)
 // Keep exposed female legs within a believable adult volume. The old .89
 // multiplier made the thigh and calf collapse into near-perfect cylinders
 // once the skirt or shorts hid the hip transition.
 const flesh=c.id===4?1.08:c.female?.99:1
 const calf=short||alt?skin:dress?c.id===2?m(0x242028):skin:cloth
 const pleat=(v,x,z,r)=>{
  const t=v[1],d=.04*sin(48*t+3.6*x+2.3*r)*sin(11*t+1)*z
  v[2]*=1+d;v[3]*=1+1.55*d
 }
 if(!short&&!dress){
  const top=loft(a,cloth,[[-.452,.051,.058,0,0,.61],[-.427,knee-.004,.077],[-.403,knee,.082,.003],[-.381,knee+.002,.08],[-.36,knee-.002,.078,-.004,0,.84],[-.333,knee+.001,.086],[-.276,knee+.004,.085],[-.214,w-.006,.092],[-.124,w,.101],[-.074,w+.001,.112],[.012,w-.006,.105,-.014],[.046,w,.113,-.008],[.076,w,.11]],28,{fold:.017,warp:(v,x,z,r)=>{pleat(v,x,z,r);rise(v,x,z,s)}})
  const cuff=tuck?-.35:-.383
  const bottom=loft(b,cloth,[[cuff-.02,.054,.056],[cuff,.06,.066],[cuff+.014,.067,.069],[cuff+.027,.062,.065,.003,0,.8],[-.286,.068,.069,-.001],[-.263,.062,.067,0,0,.81],[-.248,.067,.073],[-.176,.069,.081,-.012],[-.119,.071,.086,-.01],[-.067,knee-.006,.079],[-.056,knee,.08],[-.039,knee-.005,.079,-.002,0,.75],[-.021,knee,.083],[.022,knee-.005,.08],[.05,.047,.054]],26,{fold:.02,warp:pleat})
  if(tuck){
   loft(b,seam,[[cuff-.01,.057,.065],[cuff+.022,.067,.071],[cuff+.028,.065,.07]],26)
  }
  for(const q of [-.005,.003]){
   pipe(a,seam,.0014,Array.from({length:22},(_,j)=>top.at(2+j*.5,s*.25+q)))
   pipe(b,seam,.0012,Array.from({length:24},(_,j)=>bottom.at(1+j*.5,s*.25+q)))
  }
 }else{
   if(alt&&c.id===1){
   loft(a,calf,[[-.446,.025,.034],[-.428,.046,.054],[-.406,.053,.063],[-.39,.052,.064],[-.359,.056,.064],[-.303,.061,.069],[-.23,.071,.083],[-.182,.081,.088],[-.056,.091,.10]],56,{steps:3,warp:(v,x,z)=>{
    v[2]+=.005*gauss(v[1]+.398,.036)*max(0,z)**3
    v[0]+=.003*s*gauss(v[1]+.333,.058)
   }})
   loft(b,calf,[[-.415,.03,.036],[-.389,.036,.043],[-.328,.032,.037],[-.255,.039,.046,-.005],[-.154,.055,.06,-.011],[-.096,.058,.063,-.014],[-.064,.055,.061,-.011],[-.023,.052,.06,-.003],[.002,.052,.062],[.019,.048,.059],[.034,.035,.042]],56,{steps:3})
  }else{
  loft(a,calf,[[-.446,.037,.051],[-.415,.055*flesh,.065],[-.393,.055*flesh,.065],[-.361,.058*flesh,.064],[-.294,.063*flesh,.069],[-.191,.084,.082],[-.056,.087,.096]],44)
  loft(b,calf,[[-.415,.028,.034],[-.389,.036,.044],[-.364,.032,.038],[-.331,.029,.034],[-.254,.036,.044,-.005],[-.157,.057*flesh,.06*flesh,-.012],[-.097,.061*flesh,.065*flesh,-.015],[-.043,.054*flesh,.06,-.005],[0,.055*flesh,.06],[.037,.038,.046]],44)
  }
  if(alt)alternateHem(c,leg,m)
  else if(c.id===6)loft(a,cloth,[[-.195,.08,.083],[-.112,.086,.094],[.066,.087,.098]],24)
  else loft(a,cloth,[[-.313,w-.004,.088],[-.306,w,.093],[-.29,w-.004,.089],[-.178,w,.097],[-.101,w,.109],[.035,w,.108,-.01],[.076,w,.11]],24,{fold:.019,warp:(v,x,z,r)=>{pleat(v,x,z,r);rise(v,x,z,s)}})
  if(c.id!==6&&!alt)loft(a,seam,[[-.313,w,.092],[-.307,w+.001,.094]],26)
  if(short&&!alt){
   pipe(a,edge,.004,[[s*w,-.305,.012],[s*(w+.001),-.186,.012],[s*(w-.001),-.063,.011]])
   if(s>0){
    const old=m(0xb4795e)
    pipe(a,old,.0019,[[-.021,-.398,.061],[-.013,-.389,.064],[-.008,-.384,.065],[.008,-.377,.064]])
   }
  }
  if(c.world===4)loft(b,m(c.id===1?0xe5e0cd:0x26232b),[[-.4,.04,.045],[-.31,.035,.038],[-.215,.047,.054,-.008],[-.136,.059,.069,-.013],[-.129,.059,.069,-.013]],24,{fold:.014})
 }
 if(cargo&&!short){
  const x=(w-.008)*s
  const bag=group(a,'gusset',x,-.186,.008)
  bag.rotation.z=s*.077
  loft(bag,cloth,[[-.073,.009,.039],[-.067,.017,.059],[-.049,.02,.063],[.043,.019,.061],[.061,.014,.058]],20,{power:.48,fold:.014})
  box(bag,seam,s*.02,.039,0,.009,.041,.115).rotation.x=-.05
  pipe(bag,shade,.0016,[[s*.019,-.052,-.014],[s*.024,-.014,-.012],[s*.018,.02,-.009]])
  for(const d of [-1,1])pod(bag,brass,s*.025,.034,.036*d,.002,.005,.005)
  if(c.world===5||c.id===3)box(bag,edge,s*.022,-.019,.028,.003,.039,.015)
  seal(bag)
 }
 seal(a);seal(b)
 shoes(c,leg,m)
}
// Patent leather pump, cut across the last from heel counter to pointed toe.
// The rubber tip and the ball of the foot share the same support plane.
function pump(c,{foot:p,side:s},m){
 const patent=m(0x6c1028,.21,.09),sole=m(0x271c21,.66),skin=m(c.skin,.65)
 const shell=(mat,rows)=>{
  const sec=rows.map(([z,w,y0,y1,x=0])=>[z,w,(y1-y0)/2,-(y1+y0)/2,x*s])
  const mesh=loft(p,mat,sec,28,{power:.74,warp:v=>{v[2]=min(.095,v[2])}})
  mesh.rotation.x=PI/2
 }
 loft(p,skin,[[-.028,.026,.032,.01],[-.012,.035,.046,.009],[.016,.038,.046],[.043,.036,.042],[.081,.03,.036],[.112,.026,.032]],24)
 shell(skin,[[-.054,.012,.004,.029],[-.046,.03,-.006,.046],[-.025,.036,-.015,.057],[.006,.038,-.029,.052],[.038,.038,-.044,.023],[.075,.048,-.065,-.008],[.101,.049,-.08,-.035],[.135,.039,-.077,-.054],[.151,.026,-.076,-.063]])
 shell(sole,[[-.071,.018,-.009,.003],[-.063,.038,-.017,.002],[-.036,.043,-.02,-.004],[.001,.039,-.03,-.016],[.045,.039,-.06,-.047],[.093,.052,-.087,-.074],[.123,.054,-.095,-.084],[.153,.044,-.095,-.084],[.19,.022,-.09,-.079,-.003],[.211,.005,-.086,-.079,-.006]])
 shell(patent,[[-.071,.018,-.003,.035],[-.064,.036,-.006,.049],[-.046,.043,-.013,.046],[-.028,.043,-.014,.03],[.003,.042,-.024,.006],[.04,.045,-.048,-.024],[.079,.052,-.076,-.038],[.097,.057,-.085,-.039],[.119,.056,-.09,-.037],[.143,.049,-.09,-.042,-.001],[.167,.037,-.088,-.051,-.002],[.191,.022,-.086,-.063,-.004],[.211,.005,-.082,-.076,-.006]])
 loft(p,patent,[[-.092,.0045,.006,-.043],[-.078,.005,.006,-.043],[-.054,.006,.008,-.044],[-.033,.011,.014,-.045],[-.017,.022,.024,-.044],[-.009,.031,.032,-.039]],22)
 loft(p,sole,[[-.095,.005,.0065,-.043],[-.089,.005,.0065,-.043]],18)
 p.scale.set(.925,1,.93)
 seal(p)
}
// Upper, outsole, welt, lacing, quarters. The second street wardrobe is
// independent of the island outfit, including the actor usually in slides.
const casualShoes=[
 [0x8a9882,0x316a3d,0xece2c9,0xe0dac7,0xe8dfc8],
 [0xb95258,0x6a3933,0xa84a49,0xd2ae7c,0xb75054],
 [0xd1cfd3,0x222225,0x212124,0xe4decf,0x88777b],
 [0x402621,0x211d1b,0x271f20,0x2a1e1b,0x392624],
 [0xa86c3c,0x4f3624,0x86562a,0x714827,0xab703f],
 [0xe2e572,0xbebd4a,0xe1e46a,0xf8ef9a,0xe2e875]
]
const retroShoes=[
 [0x1c1a1a,0x161618,0x242225,0x3b3734,0x231f21],
 [0x222129,0x17171a,0x19171b,0x27262c,0x262528],
 [0x552329,0x2b1718,0x38171a,0xaf9187,0x44202a],
 [0x212124,0x161518,0x1a191c,0x302a28,0x252528],
 [0x502326,0x201b1b,0x33211e,0x351d17,0x462125],
 [0x242324,0x966136,0xc1905e,0xf0dfc5,0x212020]
]
function shoes(c,leg,m){
 if(c.id===6){pump(c,leg,m);return}
 const {foot:p,side:s}=leg
 const i=c.id,alt=alternate(c),privateLook=c.world===0&&i<6,platform=(privateLook||alt)&&i===2
 const retro=c.world===2&&i<6
 const slide=!retro&&i===4&&c.world!==8&&!privateLook&&!alt,formal=retro?[0,2,4].includes(i):alt?i===1||i===3:privateLook?i<2:c.id===7||[1,4,6].includes(c.world)
 const boot=retro?i===1||i===3:alt?i===4:privateLook?platform:[2,3].includes(c.id)||[3,5].includes(c.world)
 const sneaker=!formal&&!boot
 const colors=retro?retroShoes[i]:alt?casualShoes[i]:null
 const leather=m(colors?colors[0]:i===7?0x4b2b22:privateLook?[0x2b2930,0x62412d,0x211c23,0x1a3b30,0x961c26,0xa3c4db][i]:c.world===8?0xe8e7e1:c.world===5?0x583c2d:c.id===1?0xa08871:0x222023,formal?.34:privateLook&&i<3?.32:.48,alt&&i===2?.48:0)
 const rubber=m(colors?colors[1]:privateLook&&i===5?0xb2855c:c.world===8?0xcacabf:0x1d1c1e,.87),welt=m(colors?colors[2]:privateLook?[0x444149,0x4b3327,0x151418,0xe0d8c4,0xe8e2db,0xb68a5d][i]:formal||boot?0x473c33:0xb5ac99),stitch=m(colors?colors[3]:privateLook?[0x68626a,0xa08056,0x211b21,0xefe9dc,0xf0e9e1,0xf4eee7][i]:c.world===8?0xfffcf6:c.id===2||c.id===4?0x893a39:0xab9d83)
 const skin=m(c.skin,.65),canvas=m(colors?colors[4]:privateLook?[0x252222,0x6d4834,0x211c23,0x27463d,0xa72331,0x89b6d6][i]:c.world===8?0xf5f2ed:c.id===1?0xe3d2bb:c.id===5?0x8b4735:c.id===3?0x323947:0x36373b)
 // The foot and sole have an instep, narrow heel and broader medial toe.
 const shell=(mat,rows,uppers=false)=>loft(p,mat,rows,40,{power:.70,warp:(v,x,z)=>{
  v[0]*=1-.105*max(0,-z)-.148*Math.exp(-((z+.15)**2)/.042)
  v[0]-=s*.006*max(0,z)
  v[1]+=(uppers?.006:.009)*max(0,z-.47)**2*3.2
 }})
 if(alt&&i===1||retro&&i===2){
  // Low heel and a continuous almond-shaped last. Cross sections run from
  // the heel towards the toes. The sock is exposed only across the instep.
  const last=(mat,contours)=>{
   const sec=contours.map(([z,x,h0,h1])=>[z,x,(h1-h0)/2,-(h1+h0)/2])
   const q=loft(p,mat,sec,32,{power:.69,steps:3,warp:v=>{v[2]=min(.095,v[2])}})
   q.rotation.x=PI/2
  }
  const sock=retro?m(0x6d5350,.88):m(0xf2efea,.91)
  loft(p,sock,[[-.033,.033,.045,.012],[-.01,.038,.051,.009],[.031,.038,.044],[.057,.036,.042]],28)
  last(sock,[[-.06,.019,-.027,.018],[-.045,.037,-.04,.027],[.002,.04,-.049,.033],[.038,.044,-.058,.027],[.069,.047,-.066,.005],[.093,.05,-.073,-.021],[.115,.05,-.075,-.031],[.145,.039,-.073,-.042]])
  last(rubber,[[-.076,.022,-.049,-.036],[-.061,.046,-.057,-.043],[-.014,.047,-.059,-.045],[.026,.043,-.068,-.052],[.081,.055,-.092,-.077],[.127,.058,-.095,-.079],[.16,.049,-.092,-.079],[.178,.032,-.087,-.074],[.187,.009,-.08,-.074]])
  last(leather,[[-.078,.019,-.039,.025],[-.069,.043,-.046,.025],[-.042,.052,-.049,.011],[-.01,.051,-.056,-.005],[.026,.049,-.062,-.033],[.068,.054,-.078,-.049],[.091,.058,-.082,-.043],[.105,.06,-.083,-.019],[.129,.06,-.083,-.013],[.158,.052,-.081,-.019],[.177,.035,-.077,-.03],[.189,.014,-.072,-.044]])
  loft(p,leather,[[-.095,.046,.033,-.034],[-.09,.046,.033,-.034],[-.061,.048,.036,-.035],[-.052,.048,.037,-.035]],24,{power:.44})
  for(const z of [.046,.052,.058])pipe(p,leather,.0044,[[-.053,-.056,z],[-.045,.002,z],[0,.026,z],[.045,.002,z],[.053,-.056,z]])
  const brass=m(0xd3b992,.31,.68)
  pipe(p,brass,.00185,[[s*.051,.005,.041],[s*.051,.005,.063],[s*.056,-.012,.063],[s*.056,-.012,.041],[s*.051,.005,.041]],7,true)
  p.scale.set(.96,1,.91);seal(p);return
 }
 shell(rubber,[[-.095,.056,.129,.052],[-.09,.062,.139,.054],[-.081,.064,.141,.054]])
 const sole=shell(slide?rubber:welt,[[-.083,.064,.141,.054],[-.079,.065,.142,.054],[-.068,.065,.141,.054],[-.065,.061,.139,.054]])
 if(platform){
  shell(welt,[[-.069,.064,.141,.054],[-.042,.066,.142,.054],[-.039,.067,.143,.054],[-.035,.064,.141,.054]])
  for(let k=0;k<10;k++)for(const d of [-1,1]){
   const z=-.067+.026*k
   box(p,rubber,d*(.051-(k===0||k===9?.012:.003)),-.084,z,.025,.022,.018).rotation.y=d*.23
  }
 }
 for(let k=0;k<8;k++){
  const z=-.059+.029*k
  for(const side of [-1,1])box(p,rubber,side*.025,-.091,z,.046,.008,.017).rotation.y=side*.22
 }
 if(slide){
  shell(skin,[[-.066,.053,.111,.044],[-.051,.057,.113,.042],[-.031,.057,.109,.04],[-.006,.045,.074,.011],[.025,.038,.051,.001],[.044,.032,.039]],true)
  for(let i=0;i<5;i++){
   const x=s*(-.044+i*.021),z=.163-.00145*i*i,r=.0138-i*.00145
   pod(p,skin,x,-.045,z,r,r*.9,.024-i*.0013)
   pod(p,m(0xc28a72),x,-.045+.79*r,z+.01,r*.72,.002,.009,10)
  }
  shell(leather,[[-.065,.062,.041,.083],[-.038,.064,.04,.083],[-.007,.054,.037,.081],[.011,.026,.036,.078],[.014,.006,.034,.078]])
  for(let k=0;k<2;k++)pipe(p,stitch,.0028,[[-.059,-.028,.06+k*.009],[-.04,.001,.06+k*.009],[0,.014,.06+k*.009],[.044,0,.06+k*.009],[.061,-.032,.06+k*.009]])
 }else{
  const upper=shell(formal||platform?leather:canvas,[[-.067,.061,.138,.054],[-.042,.063,.134,.055],[-.023,.059,.132,.054],[-.008,.057,.115,.043],[.015,.053,.081,.01],[.044,.051,.065,-.005],[.062,.049,.061,-.006]],true)
  if(retro&&i===1){
   for(let j=0;j<11;j++){
    const z=-.068+.023*j
    box(p,rubber,0,-.086,z,.111,.018,.015)
   }
  }
  if(alt&&i===5){
   const dark=m(0x46343f,.52),soleColor=m(0xd6da60,.83)
   // Sculpted foam pods share one outsole. The openings are recessed,
   // staggered and angled with respect to each pair of ribs.
   for(const d of [-1,1]){
    for(let j=0;j<4;j++){
     const z=-.051+j*.061
     const o=pod(p,soleColor,.046*d,-.052,z,.028,.043,.051,20)
     o.rotation.x=-.16+.115*j
     const inset=pod(p,dark,.073*d,-.043+.004*sin(j*2),z,.0026,.007,.013,14)
     inset.rotation.x=.49-.22*j
    }
    pipe(p,leather,.008,[[d*.032,.055,-.043],[d*.052,.072,-.066],[d*.053,.018,-.052],[d*.054,-.018,.026],[d*.05,.015,.087]])
    pipe(p,m(0x846f7b),.0019,[[d*.052,.055,-.032],[d*.053,.019,-.014],[d*.054,-.006,.02],[d*.055,.012,.038]])
   }
   const tongue=loft(p,canvas,[[.006,.037,.016,.06],[.063,.043,.015,.044],[.085,.04,.015,.038],[.093,.036,.011,.035]],24,{power:.72})
   pipe(p,stitch,.0021,Array.from({length:17},(_,j)=>tongue.at(2.45,-.24+.48*j/16)))
   for(const d of [-1,1])pipe(p,stitch,.0027,[[0,.035,.069],[d*.034,.068,.066],[d*.041,.046,.078],[0,.034,.07],[d*.029,.012,.117]])
   p.scale.set(1.08,1,1.07)
  }
  if(alt&&i===2){
   shell(leather,[[-.038,.058,.042,.149],[-.006,.056,.046,.148],[.014,.048,.043,.144],[.023,.019,.029,.139]])
   for(const d of [-1,1])pipe(p,stitch,.004,[[d*.051,.011,.125],[0,.023,.11],[-d*.048,.032,.087],[0,.039,.066],[d*.046,.044,.056]])
  }
  if(alt&&i===4)for(let k=0;k<11;k++){
   const z=-.067+.023*k
   box(p,m(0x754828),0,-.088,z,.113,.014,.011).rotation.y=.083*sin(k)
  }
  if(boot&&!retro){
   loft(p,leather,[[.018,.051,.065,-.004],[.065,.058,.061,-.006],[.093,.06,.065,-.006],[.118,.057,.064,-.006],[.131,.06,.067,-.006]],26,{fold:.015})
   loft(p,rubber,[[.114,.061,.067,-.006],[.127,.062,.068,-.006],[.133,.061,.066,-.006]],26)
  }
  // The foxing and side panels are sewn onto actual shoe contours.
  const trim=privateLook&&i===3?rubber:welt
  pipe(p,trim,.00165,Array.from({length:41},(_,k)=>sole.at(1.48,k/40)))
  for(const side of [-1,1]){
   const trace=(mat,r,edge)=>pipe(p,mat,r,edge.map(([a,t])=>upper.at(a,t*side)))
   trace(leather,.00235,[[.72,.423],[1.9,.4],[3.1,.364],[4.42,.324],[4.91,.267],[4.5,.174],[4,.116],[3.61,.076]])
   if(retro&&i===5){
    for(let k=0;k<3;k++){
     const t=.31-k*.044
     trace(stitch,.0048,[[4.11,t],[3,t-.028],[2,t-.052],[1,t-.068],[.04,t-.082]])
    }
   }else if(privateLook&&i===3){
    for(const dy of [0,.24])trace(stitch,.00087,[[2.11+dy,.402],[3+dy,.321],[3.23+dy,.25],[2.8+dy,.19],[2.02+dy,.176],[.12,.189]])
   }else if(privateLook&&i===4){
    trace(stitch,.0055,[[4,.407],[3.2,.334],[2.75,.267],[2,.2],[1.9,.175],[2.35,.145]])
   }else if(privateLook&&i===5){
    for(let k=0;k<3;k++){
     const t=.29-k*.049
     trace(stitch,.0051,[[4.05,t],[3,t-.025],[2,t-.051],[1,t-.069],[.04,t-.084]])
    }
   }else if(sneaker)trace(stitch,.0038,[[1,.296],[2.45,.218],[1.59,.152]])
  }
  if(privateLook&&i===3){
   shell(welt,[[-.067,.049,.035,.158],[-.05,.054,.036,.158],[-.029,.047,.034,.154],[-.012,.033,.019,.146]])
  }
  if(privateLook&&i>=3){
   shell(canvas,[[-.045,.055,.031,-.048],[-.012,.054,.026,-.049],[.029,.05,.02,-.042]])
   if(i===4)pipe(p,stitch,.0048,[[-.05,.002,-.05],[0,.003,-.074],[.05,.002,-.05]])
  }
  if(formal&&!boot&&i!==7&&!(retro&&i===4)){
   box(p,leather,0,.012,.075,.081,.009,.022).rotation.x=.3
   box(p,stitch,0,.02,.076,.031,.005,.009).rotation.x=.3
  }else if(!(retro&&i===1))for(let j=0;j<(boot&&!retro?8:5);j++){
   const z=[.141,.123,.102,.085,.069,.057,.057,.057][j]
   const y=[-.005,.002,.009,.015,.022,.045,.067,.089][j]
   for(let d of [-1,1]){
    pod(p,platform?m(0x90857e,.4,.62):privateLook&&i>=4?canvas:welt,d*.026,y,z,.005,.005,.005,8)
    pipe(p,i===7?m(0x2d211f):stitch,.0027,[[d*.026,y,z],[0,y+.009,z+.004],[-d*.026,y+(j<4?.007:.02),z-(j<4?.016:0)]])
   }
  }
 }
 if(privateLook&&i===3){
  // Low-cut canvas collar leaves the rib sock visible at the ankle.
  for(const m of p.children)if(m.isMesh){
   m.updateMatrix();m.geometry.applyMatrix4(m.matrix)
   m.position.set(0,0,0);m.scale.set(1,1,1);m.rotation.set(0,0,0)
   const a=m.geometry.attributes.position
   for(let j=0;j<a.count;j++)if(a.getY(j)>.013&&a.getZ(j)<.065)a.setY(j,.013+(a.getY(j)-.013)*.25)
   m.geometry.computeVertexNormals()
  }
 }
 if(c.female){p.scale.x=.92;p.scale.z=.912}
 seal(p)
}

// EP02 • same yarn repeat on the fitted bodice, skirt and shorts.
export function retroPlaid(id){
 const N=128,bytes=new Uint8Array(N*N*4)
 const colors=id===1?[0x786760,0x4c4141,0xad9880,0x773b3b,0xa7a09b]:
  id===2?[0x552327,0x312523,0xae925e,0x303333,0x804545]:
  id===3?[0x645a50,0x514a46,0x908377,0x493b39,0x726c63]:[0x242534,0x1b1c28,0xa8a19c,0x323444,0x2f2f41]
 const thread=t=>{
  const x=min(t,128-t)
  if(id===5)return colors[x<1?2:x<5?3:x>56?1:0]
  return colors[x<2?2:x<11?1:x<14?3:x<18?1:x<20?4:x<42?0:x<48?3:x<50?2:x<55?3:0]
 }
 for(let y=0,p=0;y<N;y++)for(let x=0;x<N;x++){
  const a=thread(x),b=id===5?colors[0]:thread(y)
  const f=id===5?.78:((x+y)%4<2?.67:.33)
  const fiber=sin((x-y)*PI*.5)*5+3*sin(7*x+23*y)
  for(let s of [16,8,0])bytes[p++]=((a>>s)&255)*f+((b>>s)&255)*(1-f)+fiber
  bytes[p++]=255
 }
 const tex=new T.DataTexture(bytes,N,N)
 tex.name=['','grey heather','claret check','oak plaid','','navy stripe'][id]
 tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.colorSpace=T.SRGBColorSpace
 tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearMipmapLinearFilter
 tex.generateMipmaps=true;tex.anisotropy=4;tex.needsUpdate=true
 return tex
}
function retroSuit(i,m){
 const mat=m(0xffffff,.893)
 if(!mat.map){mat.map=retroPlaid(i);mat.name=mat.map.name;mat.side=T.DoubleSide}
 return mat
}
function retroWaist(c,p,m){
 const i=c.id,steel=m(0xb4aca4,.28,.7),leather=m(0x251b1c,.37)
 if(i===1||i===2){
  const pleats=i===1,top=pleats?.115:.133,hem=pleats?-.238:-.236
  const shape=group(p,pleats?'EP02 百褶裙':'EP02 斜开衩裙')
  const topX=pleats?.162:.154,topZ=pleats?.118:.115
  const rows=[[hem,.242,.197],[hem+.014,.241,.196],[-.162,.229,.186],[-.079,.214,.168],[-.016,.202,.154],[.042,.188,.138],[top-.023,topX+.008,topZ+.007],[top,topX,topZ]]
  const n=176,h=5,waist=retroSuit(i,m)
  const cloth=woven(shape,waist,rows,n,h,(v,x,z,r)=>{
   const t=(top-v[1])/(top-hem)
   // The two panels meet at a slant over the left knee and part at the hem.
   const dx=pleats?0:.53+.2*t+.129*(1-2*r/tau)*max(0,(t-.656)/.344)
   const a=r+dx+.013*t*sin(3*r),rx=v[0]*cos(dx)+v[2]*sin(dx)*1.212,rz=v[2]*cos(dx)-v[0]*sin(dx)/1.212
   const f=pleats?.015*(sin(22*a)+.58*sin(44*a))*t:.0026*sin(9*a+3*t)*t
   v[0]=rx+f*sin(a);v[2]=rz+f*cos(a)
   v[1]+=.003*t*sin(6*a)
   v[3]*=1+f*16
  },(r,y)=>[r/tau*(pleats?19:25),y/(pleats?.071:.052)])
  const g=cloth.geometry
  // Leave the underside open and remove only the closure faces at the slit.
  const indices=[]
  for(let row=0;row<(rows.length-1)*h;row++)for(let j=0;j<n;j++){
   const k=row*(n+1)+j
   indices.push(k,k+1,k+n+1,k+1,k+n+2,k+n+1)
  }
  g.setIndex(indices);g.computeVertexNormals()
  const trim=pleats?m(0x413533):m(0x2a1d20)
  pipe(shape,trim,.0014,Array.from({length:n+1},(_,j)=>cloth.at(.47,j/n*.99999)),5,true)
  if(!pleats){
   for(const u of [.001,.999])pipe(shape,trim,.0012,Array.from({length:12},(_,j)=>cloth.at(3.2*j/11,u)),5,true)
  }else{
   loft(shape,m(0x51413c),[[top-.03,topX+.014,topZ+.012],[top-.001,topX+.004,topZ+.004]],52)
   pod(shape,steel,0,top-.015,topZ+.01,.007,.007,.003)
  }
  seal(shape);seal(p)
  return (phase,walk)=>{
   shape.scale.z=walk?1.13:1
   shape.rotation.x=walk?-.04*cos(phase):0
  }
 }
 const formal=i===0,work=i===4,top=formal?.083:work?.08:.048
 const width=work?.19:formal?.182:.185,depth=work?.132:formal?.128:.124
 const pants=m(work?0x5c594b:formal?0x1e1e23:i===5?0x262633:0x63564e)
 const front=loft(p,pants,[[-.132,.109,.073,-.009],[-.044,.166,.091,-.008],[.003,width-.006,depth-.011],[top-.028,width-.004,depth-.006],[top,width-.007,depth-.006]],42)
 loft(p,work?m(0x543429,.52):formal?m(0x151517,.44):pants,[[top-.039,width+.006,depth+.004],[top-.034,width+.006,depth+.005],[top,width,depth]],54)
 if(work||formal){
  const y=top-.018,z=depth+.005
  pipe(p,steel,.0026,[[-.025,y+.016,z],[.024,y+.016,z],[.024,y-.016,z+.002],[-.025,y-.016,z+.002],[-.025,y+.016,z]],7,true)
  box(p,steel,-.01,y,z+.002,.036,.003,.004)
  for(const d of [-1,1])for(const a of [.43,1.34,2.7]){
   box(p,pants,(width+.005)*sin(a)*d,y,(depth+.004)*cos(a),.014,.045,.006).rotation.y=a*d
  }
 }
 if(work||formal){
  const fly=m(work?0x4b473b:0x151518)
  pipe(p,fly,.00115,[[3,.015],[2.5,.015],[2,.015],[1.5,.015],[1.25,.014],[1.1,.012],[1,.008],[.96,0]].map(([r,t])=>front.at(r,t)),6,true)
 }
 if(work){
  const chain=[]
  for(let j=0;j<46;j++){
   const u=j/45,a=.4+1.43*u
   const x=-(width+.018+.022*sin(PI*u))*sin(a),y=top-.018-.162*sin(PI*u),z=(depth+.02+.034*sin(PI*u))*cos(a)
   pipe(p,steel,.00156,Array.from({length:9},(_,k)=>[x+.004*cos(PI*k/4),y+.007*sin(PI*k/4),z+.0035*cos(PI*k/4)*(j%2?1:-1)]),5,true)
   chain.push([x,y,z])
  }
  chain[0]=[-.078,top-.016,depth*.945]
  chain[45]=[-width,top-.017,-.03]
  pipe(p,steel,.0018,chain,6,true)
  for(const j of [0,45])pod(p,steel,...chain[j],.006,.006,.006)
 }
 seal(p)
}
function retroLeg(c,leg,m){
 const {upper:a,lower:b,side:s}=leg
 const i=c.id,female=i===1||i===2
 if(i===0||i===4){
  // Use the wool trouser block for Lin and the wider turn-up for A Ye.
  const work=i===4
  streetLeg({...c,id:work?4:0,pants:work?0x5c594b:0x1e1e23},leg,m)
  if(work){
   const bag=group(a,'flat utility pocket',s*.096,-.217,-.012),cloth=m(0x59564a,.89)
   loft(bag,cloth,[[-.079,.012,.046],[-.07,.018,.065],[.046,.016,.066],[.064,.009,.062]],24,{power:.49,fold:.013})
   box(bag,m(0x504e44),.017*s,.047,0,.009,.044,.134)
   pod(bag,m(0x403833),s*.022,.036,0,.004,.005,.005)
   seal(bag)
  }
  shoes(c,leg,m);return
 }
 const flesh=m(c.skin,.68),dark=m(0x19191e,.44)
 const w=female?.91:1
 loft(a,flesh,[[-.44,.039*w,.048],[-.417,.053*w,.06],[-.39,.054*w,.062],[-.367,.056*w,.063],[-.302,.064*w,.071],[-.232,.072*w,.079],[-.156,.081*w,.085],[-.061,.089*w,.096],[-.019,.085*w,.086]],44,{steps:3})
 const low=[[-.419,.033,.042],[-.356,.034,.039],[-.31,.033,.039],[-.262,.037,.044,-.004],[-.181,.049,.056,-.009],[-.116,.058,.063,-.013],[-.075,.057,.06,-.01],[-.036,.052,.059,-.003],[-.003,.052,.061],[.026,.04,.049]]
 loft(b,flesh,low,44,{warp:v=>{v[0]*=w;v[2]*=w}})
 if(!female){
  const mat=retroSuit(i,m),end=i===3?-.425:-.413
  const shorts=woven(a,mat,[[end,.113,.118],[end+.008,.114,.12],[end+.018,.112,.116],[-.354,.111,.118],[-.223,.109,.121],[-.133,.109,.126],[-.081,.107,.126],[-.031,.103,.125],[.038,.096,.114],[.072,.09,.108]],60,3,(v,x,z,r)=>{
   const slack=max(0,min(1,(-v[1]-.064)*5))
   const fold=.021*sin(7*r+4*v[1])+.022*cos(3*r-9*v[1])+.035*gauss(x,.088)
   v[0]=v[0]*(1+fold)+slack*s*.015
   v[2]*=1+fold;v[1]+=slack*.008*s*x;v[3]*=1+fold*1.9
   rise(v,x,z,s)
  },(r,y)=>[r/tau*(i===3?14:12),y/.044])
  const edge=m(i===3?0x484038:0x17171f)
  pipe(a,edge,.0012,Array.from({length:61},(_,j)=>shorts.at(1.8,j/60)),6,true)
  pipe(a,edge,.0012,Array.from({length:26},(_,j)=>shorts.at(1+.306*j,s*.25)))
 }
 const hosiery=i===2,top=i===1?-.074:hosiery?-.056:i===3?-.17:-.191
 const yarn=m(hosiery?0x715e59:0xf3ede5,.88)
 const rows=low.filter(v=>v[0]<top-.026).map(([y,x,z,o=0])=>[y,x*w+.003,z*w+.004,o])
 const edge=(female?.054:.053)-(i===5?.005:0)
 rows.push([top-.024,edge,edge+.009,-.009],[top-.017,edge+.002,edge+.011,-.009],[top,edge+.002,edge+.011,-.009])
 const sock=loft(b,yarn,rows,72,{steps:3,warp:(v,x,z,r)=>{
  const stretch=hosiery?.35:1,wrinkle=gauss(v[1]+.299,.058)*stretch
  const yarn=.009*cos(34*r)*stretch+.033*wrinkle*sin(v[1]*156+3*r)
  v[0]*=1+yarn;v[2]*=1+yarn;v[3]*=1+yarn*3
  if(hosiery)v[3]*=.72+.47*abs(z)
  v[1]+=.004*x*s+.004*wrinkle*sin(5*r)
 }})
 pipe(b,hosiery?dark:m(0xd5cebd),hosiery?.0024:.0012,Array.from({length:73},(_,j)=>sock.at(rows.length-1.2,j/72)),6,true)
 if(i===3){
  // A leather shaft follows the shin independently from the planted foot.
  const boot=m(0x232224,.43),metal=m(0x443f37,.35,.67)
  loft(b,boot,[[-.414,.045,.064],[-.384,.054,.066],[-.346,.054,.063,-.003],[-.302,.056,.066,-.006],[-.279,.059,.066,-.006],[-.268,.06,.067,-.006]],36,{fold:.018})
  loft(b,dark,[[-.282,.062,.068,-.006],[-.271,.063,.069,-.006],[-.263,.061,.068,-.006]],32)
  for(let j=0;j<5;j++){
   const y=-.369+.019*j
   for(let d of [-1,1]){
    pod(b,metal,d*.023,y,.055,.004,.004,.004)
    pipe(b,dark,.0026,[[d*.023,y,.056],[0,y+.009,.066],[-d*.023,y+.019,.055]])
   }
  }
 }
 if(i===1){
  const torso=m(0x212024,.42),metal=m(0xb7b2a9,.27,.74)
  loft(b,torso,[[-.422,.045,.059],[-.391,.054,.066],[-.361,.055,.068],[-.32,.052,.068,-.005],[-.244,.058,.073,-.007],[-.161,.067,.078,-.009],[-.145,.068,.079,-.009]],36,{fold:.012})
  for(let j=0;j<4;j++){
   const y=-.339+j*.056,r=.054+.004*j,z=-.006
   loft(b,dark,[[y-.011,r,r+.016,z],[y-.009,r+.004,r+.019,z],[y+.009,r+.004,r+.019,z],[y+.011,r,r+.016,z]],40)
   const x=(r+.004)*s
   pipe(b,metal,.002,[[x,y-.014,z-.015],[x,y+.014,z-.015],[x,y+.014,z+.015],[x,y-.014,z+.015],[x,y-.014,z-.015]],6,true)
   box(b,metal,x,y,z,.004,.003,.034)
   for(let u of [.92,.71])pod(b,metal,s*(r+.004)*sin(u),y,z+(r+.019)*cos(u),.0028,.0028,.0028)
  }
 }
 seal(a);seal(b);shoes(c,leg,m)
}
