// 地狱遗失博物馆 · local +Y up. Both flights use the very same polar grid
// for the stone treads, collision tests, camera rails and handrail profiles.
const pi=Math.PI, tau=2*pi, {sin,cos,abs,floor,hypot,min,max}=Math
const N=96, rise=.16, pitch=tau/N, D=(N-12)*rise, B=-D, C=-2*D, Z=-40
function stepY(i){return -D*floor(i/N)-rise*min(N-12,max(0,(i%N)-5))}
function pol(i,r,y){return [r*sin(i*pitch),y,Z+r*cos(i*pitch)]}

// A pool of local disturbances in the same metre coordinates as the paving.
// Camera cuts, dry floors and seeks are discontinuities, never footsteps.
const basinZ=-18.85, halfDepth=13, waterY=.235, slots=8, lifetime=1.65
export function basinWakes(ground){
 const marks=new Float32Array(4*slots)
 let index=0, stride=.09, sign=1, count=0
 function clear(){marks.fill(0);index=count=0;stride=.09;sign=1}
 function wet([x,y,z]){
  return abs(y-C)<.001 && abs(z-basinZ)<=halfDepth && ground(x,z,y)===C
 }
 function advance(a,b,dt){
  if(!wet(b)){clear();return}
  if(!(dt>0))return
  let [x,,z]=a
  const dx=b[0]-x,dz=b[2]-z,dist=hypot(dx,dz)
  if(dist>1.3){clear();return}
  for(let i=0;i<marks.length;i+=4){
   if(!marks[i+3])continue
   marks[i+2]+=dt
   if(marks[i+2]>=lifetime)marks[i+3]=0
  }
  if(dist<1e-6)return
  // Clip the entry stride to the wet part of the segment at the sill.
  let offset=0
  if(!wet(a)){
   clear()
   if(abs(a[1]-C)>.001||z>=basinZ-halfDepth||dz<=0)return
   offset=dist*(basinZ-halfDepth-z)/dz
  }
  const ux=dx/dist,uz=dz/dist
  for(stride+=offset;stride<=dist+1e-8;stride+=.62){
   const u=x+stride*ux, v=z+stride*uz
   let sx=u+sign*.098*uz,sz=v-sign*.098*ux
   if(!wet([sx,C,sz])){sx=u;sz=v}
   if(!wet([sx,C,sz]))continue
   marks[index]=sx;marks[index+1]=basinZ-sz
   marks[index+2]=dt*Math.max(0,1-stride/dist)
   marks[index+3]=Math.min(1.22,.64+.18*dist/dt)
   sign=-sign;count++;index=(index+4)%marks.length
  }
  stride-=dist
 }
 function report(){
  let live=0
  for(let i=3;i<marks.length;i+=4)if(marks[i]>0)live++
  return {live,count}
 }
 return {marks,advance,clear,report,wet}
}

export function layout(){
// One walk solver for both directions, including the overlap of the two
// spiral turns. Reject candidates more than one riser away.
function ground(x,z,y=0){
 const u=abs(x)
 if(z>.001)return null
 if(z<=-32){
  const dz=z-Z,r=hypot(x,dz)
  if(dz>5.603&&u<1.664){
   const h=-D*Math.round(-y/D);return abs(y-h)<.211&&h>=C&&h<=0?h:null
  }
  if(r<4.232||r>5.926)return null
  const angle=(Math.atan2(x,dz)+tau)%tau, j=floor(angle/pitch)
  for(const i of [j,j+N,j-N,j+2*N]){
   if(i< -5||i>2*N+4)continue
   // At the two dead ends the crossrail cuts across the radial path.
   // Measure perpendicular clearance, especially on the shorter inner arc.
   if((i<0||i>=2*N)&&dz*sin(6*pitch)-u*cos(6*pitch)<.368)continue
   const h=stepY(max(0,min(2*N,i)))
   if(abs(y-h)<.211)return h
  }
  return null
 }
 if(abs(y)<.21){
  if(z> -2.6)return u<=1.673?0:null
  if(z> -6.69)return u<3.77?0:null
  if(z< -31.55)return u<1.673?0:null
  if(z< -26.97)return u<1.78?0:null
  if(u>4.271 || (z< -16.37&&z> -22.86&&u>1.02&&u<4.31))return null
  return 0
 }
 if(abs(y-B)<.21){
  if(z< -30.54)return u<1.66?B:null
  if(z> -6.32||u>11.159||(u>8.03&&z> -6.462))return null
  if(z< -27.802||z> -9.243)return B
  if(u>8.784&&u<10.336)return B
  if(u>5.598)return null
  if(z< -22.535&&z> -27.398&&u<5.025)return null
  if(z< -21.15&&u<2.019)return null
  if(z< -10.18&&z> -19.03&&u>.973)return null
  if(hypot(x,z+19.4)<.731)return null
  return B
 }
 if(abs(y-C)<.21&&z< -9.895&&u<(z< -31.35?1.66:3.59))return C
 return null
}
function zone(x,z,y){
 if(z< -33.61)return '螺旋石阶'
 if(y<C+1)return '地下二层 · 沉没展厅'
 if(y<B+1)return abs(x)>7||z< -27?'地下一层 · 遗物走廊':'地下一层 · 无人剧场'
 return z> -6?'博物馆 · 抵达平台':'顶层 · 钟表大厅'
}
function descent(j){
 const rows=[]
 for(let i=0;i<=N;i++)rows.push(pol(i,5.086,stepY(j*N+i)))
 return rows
}
const start=[[0,0,0],[0,0,-6.6],[0,0,-15.3],[0,0,-26.7],[0,0,-32],...descent(0),[0,B,-29.351]]
function circuit(side){
 return [[side*9.56,-29.351],[side*9.56,-7.85],[0,-7.85],[0,-18.262],[side*1.559,-19.8],[side*3.62,-20.77],[side*5.221,-21.86],[side*5.221,-29.351],[0,-29.351]].map(([x,z])=>[x,B,z])
}
const paths=[{name:'馆内下行 · 钟厅至沉没展厅',points:[...start,...circuit(1),...descent(1),[0,C,-29.545],[0,C,-12.26]]},
 {name:'遗物西廊 · 剧场回环',points:[[0,B,-29.351],...circuit(-1)]}]
return {paths,ground,zone}
}

export function build(K,batch=null){
const {T,group,mesh,box,cyl,ball,ring,rod,tube,mat,glow,shade,light,tex}=K
const root=group(), {paths,ground,zone}=layout()
const sides=[-1,1], top=group(root), well=group(root), mid=group(root,0,B,0), low=group(root,0,C,0)
const brass=mat('museum bronze',0xc59455,.36,.7,'metal'), rim=mat('gilt edge',0xffce84,.24,.84,'metal')
const iron=mat('wrought iron',0x21252b,.38,.56,'metal'), coal=mat('enamel',0x10161a,.2,.19), stem=mat('stained wood',0x482a1e,.39,.09,'wood',2)
const stone=mat('limestone',0x686f71,.79,.03,'stone',2), cap=mat('pale stone',0x969997,.75,.02,'stone'), dark=mat('slate',0x303837,.7,.05,'stone',3), brick=mat('mortared',0x5b524b,.76,0,'brick',5)
const basalt=mat('vault ribs',0x424447,.8,.04,'stone',2), tile=mat('gallery floor',0x484749,.38,.08,'tile',6), red=mat('theatre mohair',0x681d25,.75,0,'velvet'), rug=mat('oxblood runner',0x4b1719,.88,0,'velvet',3)
const leaf=mat('museum paper',0xcebfa2,.83,0,'paper'), jade=mat('astral',0x183033,.31,.2,'metal'), silver=mat('nickel',0x9ba4a5,.34,.7,'metal')
const glass=new T.MeshStandardMaterial({color:0x96c2bf,transparent:true,opacity:.095,depthWrite:false,metalness:.33,roughness:.14})
const lit=new T.MeshBasicMaterial({color:0xffe1a3}), day=new T.MeshBasicMaterial({color:0xdcf5ff}), hole=new T.MeshBasicMaterial({color:0x09141b})
const geos=new Map()
function stretched(m,u,v){
 const n=m.clone()
 for(let k of ['map','normalMap','roughnessMap']){
  n[k]=m[k].clone(); n[k].repeat.set(u,v)
 }
 return n
}
const shaftWall=stretched(brick,.82,8.54),floorTile=stretched(tile,5,6)
const grain=stretched(stem,1.34,1.18),runner=stretched(stem,2.22,15)
grain.color.multiplyScalar(.66);grain.roughness=.79
floorTile.roughness=.82
runner.roughness=.734;runner.color.set(0x826555);runner.normalScale.setScalar(.205)
// Pattern the staggered joints into the filtered albedo. Narrow metal strips
// here would sparkle and alias when moving down the aisle.
runner.map=tex(256,768,(c,w,h)=>{
 const step=w/7
 for(let i=0;i<7;i++){
   const x=step*i
   c.fillStyle=['#997665','#b49a82','#81695a','#957f72'][i%4];c.fillRect(x,0,step+1,h)
   for(let j=0;j<24;j++){
     c.beginPath();c.moveTo(x+step*j/24,0)
     for(let k=1;k<=36;k++)c.lineTo(x+step*j/24+.88*sin(k*.4+i+j*.142)+.83*sin(k*.82+j*.411),h*k/36)
     c.strokeStyle=j%3?'#230f0f32':'#ffe4b425';c.stroke()
   }
   c.fillStyle='#301f18';c.fillRect(x,0,1,h)
   for(let j=0;j<2;j++){
     const y=(j+(i*11%7+.5)/7)*h/2
     c.fillRect(x,y,step,1.24)
     for(const u of [x+4,x+step-4])for(const t of [-4,4])c.fillRect(u,y+t,1.78,1.78)
   }
 }
})
runner.map.wrapT=T.RepeatWrapping;runner.map.repeat.y=4
const brassLabel=mat('bronze label',0x937548,.46,.65,'metal')
function geom(key,make){if(!geos.has(key))geos.set(key,make());return geos.get(key)}
function arch(P,x,h,z,r,d,t=.21,M=stone){
 const geo=geom(['a',r,d,t].join(),()=>{
  const s=new T.Shape();s.absarc(0,0,r+t,0,pi,false);s.absarc(0,0,r,pi,0,true);s.closePath()
  return new T.ExtrudeGeometry(s,{depth:d,bevelEnabled:false,curveSegments:15}).translate(0,0,-d/2)
 })
 mesh(P,geo,M,x,h,z)
}
function pillar(P,x,y,z,h,r=.45){
 const p=group(P,x,y,z)
 cyl(p,stone,0,h/2,0,r*.86,r,h,14)
 for(const [v,w,t,M] of [[0,1.35,.19,basalt],[.19,1.21,.36,stone],[.55,1.31,.09,cap],[.64,1.08,.07,basalt],[h-.59,1.03,.12,cap],[h-.47,1.25,.29,basalt],[h-.18,1.48,.18,cap]]){
   box(p,M,0,v+t/2,0,2*r*w,t,2*r*w)
 }
 for(let i=0;i<10;i++)cyl(p,basalt,0,.71+(h-1.30)*i/10,0,r*(1.012-.012*i),r*(1.012-.012*i),.015,14)
 shade(P,x,y,z,4*r,4*r,.86)
}
function lamp(P,x,y,z,L=0){
 const p=group(P,x,y,z)
 cyl(p,brass,0,.19,0,.044,.207,.13,6)
 cyl(p,lit,0,0,0,.144,.092,.28,6)
 cyl(p,iron,0,-.185,0,.135,.03,.12,6)
 ball(p,brass,0,.28,0,.047)
 for(let k=0;k<6;k++){const a=tau*k/6;rod(p,iron,[.1*cos(a),-.14,.1*sin(a)],[.15*cos(a),.14,.15*sin(a)],.013)}
 glow(p,0,.03,.02,0xffae59,1.45,.47)
 if(L)light(P,x,y,z,0xffb36b,L,6)
}
function beam(P,x,y,z,length,w,color,opacity){
 const g=geom(['beam',length,w].join(),()=>new T.CylinderGeometry(.12,w,length,24,1,true))
 const M=new T.ShaderMaterial({uniforms:{tint:{value:new T.Color(color)},a:{value:opacity}},transparent:true,depthWrite:false,blending:T.AdditiveBlending,
 vertexShader:'varying vec2 v; varying vec3 n,eye; void main(){v=uv; vec4 p=modelViewMatrix*vec4(position,1.);eye=-p.xyz;n=normalMatrix*normal;gl_Position=projectionMatrix*p;}',
 fragmentShader:'varying vec2 v; varying vec3 n,eye; uniform vec3 tint;uniform float a;void main(){float d=abs(dot(normalize(n),normalize(eye))); gl_FragColor=vec4(tint,a*pow(clamp(v.y,0.,1.),.65)*smoothstep(.04,.65,d));}'})
 return mesh(P,g,M,x,y-length*.5,z)
}
function domeLight(P,x,y,z,intensity){
 const roof=abs(x)>8?4.662:y>7?7.774:11.981
 rod(P,iron,[x,y+.091,z],[x,roof,z],.024)
 cyl(P,brass,x,y+.19,z,.042,.09,.155,12)
 cyl(P,iron,x,y+.066,z,.052,.36,.16,24);cyl(P,day,x,y-.026,z,.27,.26,.035,24)
 glow(P,x,y-.1,z,0xbbe9ff,1.8,.36);light(P,x,y-.32,z,0xbae3ee,intensity,11)
}
const walnut=mat('seat walnut',0x512620,.71,.024,'wood',1.4)
function seat(P,x,z,flip=0){
 const p=group(P,x,0,z,flip)
 box(p,red,0,.465,0,.51,.115,.43);box(p,stem,0,.387,0,.55,.045,.47)
 const back=group(p,0,.737,.216);back.rotation.x=.097
 box(back,walnut,0,0,0,.54,.642,.082)
 box(back,red,0,-.017,.043,.472,.552,.019)
 box(back,walnut,0,.288,.045,.486,.02,.023)
 box(back,red,0,.015,-.045,.494,.59,.09)
 for(const s of sides){
   box(p,stem,s*.265,.66,.017,.05,.055,.47)
   box(p,brass,s*.265,.53,-.17,.03,.26,.03)
   for(const t of sides)cyl(p,stem,s*.225,.2,t*.176,.036,.023,.4,8)
 }
 shade(p,0,0,0,.95,.92,.79)
}
function dialMap(big){
 return tex(big?1024:384,big?1024:384,(c,w,h)=>{
 c.translate(w/2,h/2);c.scale(w/1024,w/1024)
 const patina=c.createRadialGradient(0,0,0,0,0,512)
 for(const [r,b,d] of [[0,'#16272c','#decfb2'],[.42,'#2e413c','#cdbfa3'],[.66,'#172927','#cdbfa3'],[.76,'#233738','#b9a984'],[.9,'#17292c','#d3c6ac'],[1,'#482e13','#6c5637']])patina.addColorStop(r,big?b:d)
 c.fillStyle=patina;c.fillRect(-512,-512,1024,1024)
 c.strokeStyle=big?'#caa975':'#493f35'
 for(const r of [484,477,461,385,370,357,268,247,174,78]){c.lineWidth=r===370?7:2;c.beginPath();c.arc(0,0,r,0,tau);c.stroke()}
 c.fillStyle=big?'#ebcc92':'#241b15';c.textAlign='center';c.textBaseline='middle'
 const letters=['XII','I','II','III','IV','V','VI','VII','VIII','IX','X','XI']
 for(let j=0;j<120;j++){
 c.fillRect(-1.1,-480,2.2,j%10===5?94:15)
 if(j%10===0){c.font='bold 62px serif';c.fillText(letters[j/10],0,-421)}
 if(big&&j%5===0){c.font='32px serif';c.fillText(String(j/5),0,-326);c.beginPath();c.moveTo(0,-266);c.lineTo(0,-81);c.stroke()}
 c.rotate(pi/60)
 }
 if(big)for(let a=0;a<4;a++){c.beginPath();c.arc(0,89,145,0,tau);c.stroke();c.rotate(pi/2)}
 c.save()
 for(let i=0;i<96;i++){
   c.rotate(tau/96);c.fillRect(-1.5,-364,3,i%4?7:12)
   if(i%8===0){
     c.beginPath();c.arc(0,-283,6,0,tau);c.stroke()
     c.beginPath();c.moveTo(-7,-272);c.lineTo(0,-264);c.lineTo(7,-272);c.stroke()
   }
 }
 c.restore()
 })
}
// Dust, beveled recesses and the filigree are separate from the hands.
const dials=[false,true].map(v=>new T.MeshStandardMaterial({map:dialMap(v),roughness:.51,metalness:.16,emissive:0x111512}))
function clock(P,x,y,z,r,big=false,n=0){
 const p=group(P,x,y,z);p.scale.setScalar(r)
 cyl(p,iron,0,0,0,1.082,1.07,.25,48).rotation.x=pi/2
 mesh(p,geom('dial',()=>new T.CircleGeometry(.99,64)),dials[+big],0,0,.13)
 for(const [a,b,M] of [[1,.035,rim],[1.06,.018,brass],[.956,.009,iron]])ring(p,M,0,0,.145,a,b,64)
 for(const [a,v] of [[(big?2.32:.78)+n,.56],[3.92+n*1.6,.846]]){
  const hand=group(p,0,0,.157);hand.rotation.z=a
  rod(hand,big?rim:coal,[0,-.162,0],[0,v,0],.033,.007)
  ring(hand,big?rim:coal,0,v*.68,0,.057,.013,16)
  if(big&&v===.56){
   const moon=geom('crescent',()=>{
     const shape=new T.Shape()
     shape.absarc(0,0,.084,pi*.238,pi*1.762,false)
     shape.absarc(.041,0,.061,-pi*.391,pi*.391,true);shape.closePath()
     return new T.ExtrudeGeometry(shape,{depth:.006,bevelEnabled:false,curveSegments:10})
   })
   mesh(hand,moon,rim,0,v*.68,.014)
  }
 }
 ball(p,brass,0,0,.19,.069,.069,.04)
 if(big){
  for(let j=0;j<36;j++)ball(p,rim,1.024*sin(tau*j/36),1.024*cos(tau*j/36),.161,.012,.012,.013,8)
  for(const r of [.737,.521,.267])ring(p,brass,0,0,.141,r,.008,56)
  for(let j=0;j<12;j++){
    const angle=(j+.5)*tau/12
    const g=group(p,.837*sin(angle),.837*cos(angle),.152)
    g.rotation.z=-angle
    box(g,brass,0,0,0,.022,.129,.014)
    ball(g,rim,0,-.074,0,.017,.017,.011,8)
  }
 }
}
const cog=group(top,0,8.62,-27.72);cog.userData.live=true
for(let k=0;k<18;k++){
 const a=tau*k/18
 box(cog,brass,.96*sin(a),.96*cos(a),0,.09,.127,.072).rotation.z=-a
 if(k%3===0)rod(cog,brass,[0,0,0],[.87*sin(a),.87*cos(a),0],.039)
}
ring(cog,rim,0,0,0,.9,.045)
const rotary=new T.MeshStandardMaterial({roughness:.42,metalness:.32,map:tex(256,256,c=>{
 c.translate(128,128)
 c.fillStyle='#544230';c.fillRect(-128,-128,256,256)
 c.strokeStyle='#edd8ad';c.fillStyle='#ffebd0';c.textAlign='center';c.textBaseline='middle'
 for(const r of [60,64,96,99,126]){c.beginPath();c.arc(0,0,r,0,tau);c.stroke()}
 c.font='bold 19px serif'
 for(let j=0;j<10;j++){
   c.fillText(String((10-j)%10),0,-112)
   c.beginPath();c.arc(0,-85,15.5,0,tau);c.stroke();c.rotate(tau/10)
 }
})})
function relic(P,x,y,z,a){
 const p=group(P,x,y,z,a)
 box(p,stem,0,-.003,0,.69,.009,.434)
 cyl(p,coal,0,.064,0,.242,.261,.096,8).scale.z*=.718
 cyl(p,iron,0,.013,0,.261,.265,.026,8).scale.z*=.715
 cyl(p,brass,0,.039,0,.257,.257,.003,8).scale.z*=.718
 cyl(p,coal,0,.19,-.015,.14,.22,.17,12).scale.z*=.73
 for(const s of sides){
   cyl(p,coal,s*.115,.293,-.022,.027,.039,.086,12)
   cyl(p,brass,s*.115,.273,-.022,.037,.037,.005,12)
 }
 const rot=group(p,0,.194,.154);rot.rotation.x=-.47
 cyl(rot,brass,0,0,0,.113,.113,.035,28).rotation.x=pi/2
 ring(rot,silver,0,0,.021,.091,.003,24);ball(rot,leaf,0,0,.026,.051,.051,.007)
 ring(rot,coal,0,0,.025,.053,.004,24)
 ring(rot,rim,0,0,.02,.112,.003,32)
 mesh(rot,geom('rotary',()=>new T.CircleGeometry(.112,32)),rotary,0,0,.02)
 box(rot,coal,0,0,.033,.054,.005,.002)
 for(let i=0;i<10;i++){
  const a=i*tau/10
  ball(rot,coal,.076*sin(a),.076*cos(a),.024,.014,.014,.006,8)

 }
 tube(p,coal,[[-.206,.3,-.02],[-.144,.345,-.025],[0,.351,-.028],[.144,.345,-.025],[.206,.3,-.02]],.036)
 for(const s of sides){
  cyl(p,coal,s*.21,.289,-.015,.046,.081,.094,14)
  cyl(p,brass,s*.21,.238,-.015,.083,.084,.014,14)
 }
 // One continuous cord, from the receiver to a coil resting on the plinth.
 const cord=geom('phone-cord',()=>{
   const line=[[-.21,.29,0],[-.283,.22,-.038],[-.326,.063,.036]]
   for(let j=0;j<=44;j++){
     const a=tau*j/11
     line.push([-.315-.014*j/11+.042*sin(a),.053-.041*cos(a),.064+.024*j/11])
   }
   line.push([-.293,.012,.193],[-.217,.016,.183],[-.16,.027,.094])
   return new T.TubeGeometry(new T.CatmullRomCurve3(line.map(q=>new T.Vector3(...q))),73,.0056,6)
 })
 mesh(p,cord,coal)
}
// Ink studies are exhibits, not photographic backgrounds.
const studies=Array.from({length:7},(_,j)=>{
 const map=tex(216,288,(c,w,h)=>{
  let seed=83+j*91
  const roll=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  c.fillStyle=['#decea9','#b49e7b','#97a496','#ddd0be'][j%4];c.fillRect(0,0,w,h)
  c.fillStyle='#302c27';c.font='bold 13px serif';c.fillText('Nº  0'+(96-j*3),14,20)
  c.fillRect(12,27,192,1)
  if(j%2===0){
   const sky=c.createLinearGradient(0,36,0,212);sky.addColorStop(0,'#5a635b');sky.addColorStop(.71,'#d3c3a9');sky.addColorStop(1,'#baa38c')
   c.fillStyle=sky;c.fillRect(11,35,194,184)
   c.fillStyle='#fbe9ba';c.beginPath();c.arc(34+roll()*140,72,10+roll()*16,0,tau);c.fill()
   for(let k=0;k<4;k++){
    c.fillStyle=['#858677','#6e6f60','#555746','#2d342d'][k]
    c.beginPath();c.moveTo(11,219)
    for(let x=11;x<206;x+=2)c.lineTo(x,124+21*k+sin(k+2*j+x*.036)*18+roll()*9)
    c.lineTo(205,219);c.fill()
   }
   c.fillStyle='#222824'
   for(let k=0;k<23;k++){
    const a=29+roll()*152,b=10+roll()*86
    c.fillRect(a,214-b,2,b)
    for(let l=0;l<10;l++){
     let d=214-b+l*b*.064
     c.beginPath();c.moveTo(a,d-3);c.lineTo(a-l*.96,d+8);c.lineTo(a+1,d+3);c.lineTo(a+1+l,d+8);c.fill()
    }
   }
  }else{
   c.strokeStyle='#302c26';c.lineWidth=2
   for(let k=0;k<3;k++){
    c.save();c.translate(57+roll()*99,79+roll()*94)
    const R=25+roll()*19
    for(const r of [R,R*.82,R*.22]){c.beginPath();c.arc(0,0,r,0,tau);c.stroke()}
    for(let n=0;n<24;n++){
     c.rotate(tau/24);c.beginPath();c.moveTo(R+2,0);c.lineTo(n%3?R-3:R*.22,0);c.stroke()
    }
    c.restore()
   }
  }
  c.fillStyle='#2a2925'
  for(let i=0;i<6;i++)for(let n=0;n<8;n++)if(roll()>.07)c.fillRect(13+22*n,227+i*8,roll()*12+7,2)
  for(let i=0;i<9200;i++){
   c.fillStyle=roll()<.4?'#1d211c38':'#fff2df21';c.fillRect(roll()*w,roll()*h,1.5,1.5)
  }
 })
 return new T.MeshStandardMaterial({map,roughness:.76})
})
// Crop the miniature ink studies to painted surfaces for the larger frames.
const canvases=studies.filter((_,i)=>i%2===0).map(m=>{
 const map=m.map.clone();map.offset.set(.198,.251);map.repeat.set(.604,.597)
 return new T.MeshStandardMaterial({color:0x706759,map,roughness:.78})
})
function vitrine(P,x,z,ry,idx){
 // 1.76 m wide. Glass, interior, drawer pulls, object and archive sheets are separate layers.
 const p=group(P,x,0,z,ry)
 box(p,stem,0,.434,0,1.77,.866,.76);box(p,grain,0,1.535,-.34,1.73,1.35,.1)
 for(const y of [.09,.84,2.22]){
 box(p,stem,0,y,0,1.838,.118,.838);box(p,brass,0,y+.049,.42,1.81,.012,.01)
 }
 for(const x of [-.61,0,.61])for(const y of [.27,.58]){
 box(p,iron,x,y,.381,.553,.257,.018);box(p,stem,x,y,.393,.528,.229,.015)
 box(p,brass,x,y,.424,.157,.04,.044)
 }
 for(const s of sides){
 box(p,glass,s*.842,1.54,0,.016,1.31,.737)
 for(const t of sides)box(p,brass,s*.845,1.55,t*.357,.024,1.36,.024)
 }
 box(p,glass,0,1.55,.363,1.69,1.31,.006)
 box(p,day,0,2.151,-.022,.57,.012,.052)
 for(let j=0;j<4;j++){
 const u=group(p,-.607+j*.393,1.65+.245*sin(idx*9.1+4.13*j),-.271)
 u.rotation.z=.135*sin(7*idx+12*j)
 const scale=.294+.041*sin(1.74*idx+j)
 box(u,studies[(j*5+idx)%7],0,0,0,scale,scale*1.361,.009)
 ball(u,brass,0,.632*scale,.013,.009,.009,.004,8)
 }
 box(p,brassLabel,.49,.934,.282,.295,.06,.011).rotation.x=-.22
 for(const x of [.357,.622])ball(p,rim,x,.935,.29,.006,.006,.004,6)
 for(let i=0;i<3;i++){
  const u=group(p,-.546,.907+.004*i,.081,.17*sin(idx+i*.64))
  box(u,studies[(idx*2+i)%7],0,0,0,.282,.394,.003).rotation.x=-pi/2
 }
 if(idx%4===0)relic(p,0,.903,.024,.048)
 else if(idx%3===0){
  cyl(p,coal,0,.962,0,.172,.178,.12,8);cyl(p,brass,0,1.17,0,.046,.095,.31)
  cyl(p,rim,0,1.467,0,.202,.062,.31)
  for(const s of sides)ring(p,brass,s*.169,1.482,0,.092,.016,16)
 }else if(idx%3===1){
  ball(p,brass,0,1.21,0,.17,.17,.17)
  ring(p,rim,0,1.21,0,.22,.016,20).rotation.y=.8
  cyl(p,iron,0,.98,0,.043,.149,.159)
 }else for(let j=-4;j<=4;j++){
  let h=.22+.2*abs(sin(j*13.2))
  box(p,[red,iron,stem][(j+4)%3],j*.089,.91+h/2,-.01,.084,h,.23)
  box(p,brass,j*.089,.95,.109,.077,.014,.013)
 }
 shade(p,0,0,0,2.42,1.4,.81)
}

// The clock is carried by twin buttresses, leaving the passage under its case clear.
function lintel(P,z,width,height,r,h,m=brick){
 for(const s of sides)box(P,m,s*(width/2+r)/2,height/2,z,width/2-r,height,.38)
 box(P,m,0,(height+h+r)/2,z,2*r,height-r-h,.38)
 // Fill spandrels to the spring line, leaving a circular arch cutout.
 for(const s of sides){
  const g=geom('lintel'+r,()=>{
   const a=new T.Shape();a.moveTo(r,0);a.lineTo(r,r);a.lineTo(0,r);a.absarc(0,0,r,pi/2,0,true);a.closePath()
   return new T.ExtrudeGeometry(a,{depth:.365,bevelEnabled:false,curveSegments:16}).translate(0,0,-.18)
  })
  mesh(P,g,m,0,h,z).scale.x=s
 }
 arch(P,0,h,z,r,.58,.28,basalt)
 for(const s of sides)pillar(P,s*(r+.19),0,z,h,.2)
}
box(top,tile,0,-.2,-3,11,.4,6)
box(top,tile,0,-.2,-19.1,21,.4,26.2)
for(const s of sides){
 box(top,brick,s*5.5,3.85,-3,.44,7.7,6);box(top,brick,s*3.71,3.85,-.14,3.2,7.7,.27)
 box(top,brick,s*10.4,8.3,-19.1,.48,16.6,26.2)
 for(let z=-2;z>=-5;z-=3){pillar(top,s*4.5,0,z,3.1,.26);lamp(top,s*4.06,2.32,z,5);rod(top,iron,[s*4.06,2.13,z],[s*4.39,2.016,z],.022)}
}
box(top,brick,0,6.29,-.14,4.23,2.58,.26)
box(top,basalt,0,7.74,-3,11,.24,6)
lintel(top,-6,21,16.6,4.36,3.15)
box(top,basalt,0,16.56,-19,21,.24,26)
for(const z of [-10,-16,-22,-28]){
 arch(top,0,8.95,z,6.48,1.32,.59,basalt);arch(top,0,8.95,z,6.51,1.39,.087,cap)
 for(const s of sides){
  pillar(top,s*6.96,0,z,8.95,.79)
  lamp(top,s*5.84,3.68,z,13);rod(top,iron,[s*5.84,3.47,z],[s*6.74,3.21,z],.044)
  clock(top,s*5.63,5.65,z+.46,1.019,false,z*s)
  clock(top,s*5.63,2.68,z+.45,.71,false,z*s+.1)
  for(const y of [6.975,3.6])ring(top,brass,s*5.63,y,z+.46,.169,.038,24)
  rod(top,iron,[s*5.63,6.67,z+.46],[s*5.63,9.34,z+.46],.021)
  rod(top,iron,[s*5.63,3.43,z+.46],[s*5.63,4.6,z+.46],.021)
  if(z!==-28)for(let j=0;j<2;j++)vitrine(top,s*5.78,z-1.74-j*2.2,pi/2*-s,(-z+j)/2|0)
 }
 if(z!==-28){
  const pane=group(top,0,16.32,z-3)
  box(pane,day,0,0,0,5.9,.036,4.13)
  for(let i=-3;i<=3;i++)box(pane,iron,i*.86,-.12,0,.046,.17,4.15)
  for(let i=-2;i<=2;i++)box(pane,iron,0,-.12,i*.89,5.99,.17,.068)
  beam(top,0,16.19,z-3,16.1,4.39,0xbfe2f1,.125).rotation.z=-.134
  light(top,0,8.57,z-3,0xc4e9ff,85,16)
 }
}
for(const s of sides)for(let i=0;i<6;i++)for(let j=0;j<4;j++)seat(top,s*(1.65+.665*j),-17-i*1.04)
lintel(top,-29,21,16.6,2.18,2.92)
for(const s of sides){
 box(top,stem,s*3.98,6.06,-28.66,2.39,12.12,.89)
 box(top,jade,s*3.98,6.12,-28.18,1.91,10.94,.14)
 for(const i of [2.88,4.96]){
  cyl(top,brass,s*i,6.03,-28.03,.192,.22,12.06)
  for(const y of [.42,1.9,5.15,11.6,12.02])cyl(top,rim,s*i,y,-28.03,.31,.31,.113)
 }
 for(let j=0;j<4;j++)ring(top,brass,s*3.97,2.57+j*2.1,-28.027,.655,.048)
 for(let j=0;j<3;j++)lamp(top,s*3.96,1.17+j*4.6,-27.67,12)
}
box(top,stem,0,9.03,-28.69,5.68,7.67,.48)
for(const y of [5.15,11.86])box(top,brass,0,y,-28.285,10.32,.18,.44)
arch(top,0,12.06,-28.52,2.81,.88,.29,brass)
clock(top,0,8.62,-28.32,2.871,true)
clock(top,0,13.062,-28.37,1.011,false,.15)
glow(top,0,13.1,-28,0xccefff,8,.09)
for(const s of sides){
 const q=group(top,3.94*s,0,-28.5)
 for(let j=0;j<3;j++){
   box(q,brass,0,12.09+.125*j,0,2.76-.223*j,.115,1.31-.16*j)
 }
 cyl(q,stem,0,12.988,0,.05,1.321,1.39,4).rotation.y=pi/4
 ball(q,rim,0,13.741,0,.153)
 for(let j=0;j<4;j++){
  const lever=group(q,0,2.57+j*2.1,.509)
  for(let k=0;k<6;k++){
   const a=k*pi/3
   rod(lever,brass,[.142*cos(a),.142*sin(a),0],[.58*cos(a),.58*sin(a),0],.022)
  }
  ball(lever,rim,0,0,0,.146,.146,.091,10)
 }
}
for(let k=0;k<24;k++){
 const a=pi*(k+.5)/24
 const trim=box(top,brass,2.56*cos(a),2.92+2.56*sin(a),-28.514,.193,.31,.221)
 trim.rotation.z=a-pi/2
}
for(const r of [2.22,2.36,2.757])arch(top,0,2.92,-28.45,r,.128,.046,rim)
glow(top,0,12.551,-26.384,0xafdeff,13.42,.104)
for(const s of sides){
  for(const z of [-12.65,-18.68,-24.312]){
    lamp(top,4.87*s,2.62,z,7)
    rod(top,brass,[4.87*s,2.42,z],[4.87*s,.084,z],.051)
    cyl(top,brass,4.87*s,.134,z,.104,.246,.23)
  }
}
light(top,0,11,-24,0xc7efff,132,17)
light(top,0,2.65,-27.2,0xffc188,18,8)
for(const s of sides)box(top,brick,s*2.49,3,-30.58,.45,6,3.14)
box(top,basalt,0,5.84,-30.58,5,.24,3.14)
// Helical gallery. Landings are level for six treads on either side of the door.
for(const h of [-3.432,-13.433,-23.86]){
 for(let i=2;i<=30;i++){
  const a=3*i
  if(i%2&&[stepY(a),stepY(a+N)].some(y=>h>y-.34&&h<y+5.19))continue
  const trim=group(well,...pol(a,7.764,h),pi+a*pitch)
  box(trim,basalt,0,0,.075,1.55,.42,.46)
  for(let t of [-1,1])box(trim,stone,0,t*.231,.178,1.539,.067,.427)
 }
}
const step=geom('tread',()=>{
 const s=new T.Shape()
 s.absarc(0,0,6.4,pi/2-pitch-.0004,pi/2,false)
 s.absarc(0,0,3.75,pi/2,pi/2-pitch-.0004,true);s.closePath()
 return new T.ExtrudeGeometry(s,{bevelEnabled:false,depth:.33,curveSegments:2}).rotateX(pi/2)
})
for(let i=0;i<2*N;i++){
 const y=stepY(i), tread=mesh(well,step,stone,0,y,Z);tread.rotation.y=pitch*i
 rod(well,cap,pol(i,3.765,y),pol(i,6.38,y),.019)
 for(const r of [3.85,6.31]){
  if(r>6&&((i%N)<6||i%N>=N-6))continue
  const point=pol(i,r,y+.992),next=pol(i+1,r,stepY(i+1)+.992)
  rod(well,iron,pol(i,r,y-.164),point,.024)
  rod(well,brass,point,next,.044)
  if(i%3===0)ball(well,iron,...point,.063)
 }
}
for(const level of [0,B,C]){
 box(well,stone,0,level-.194,-33.112,4.24,.38,2.244)
 for(const s of sides)box(well,basalt,s*2.11,level+.51,-32.924,.15,1.02,2.02)
}
for(const i of [0,2*N]){
 const j=i===0?-6:i+6
 for(let k=-6;k<6;k++){
  if((i===0&&k>=0)||(i>0&&k<0))continue
  const y=stepY(i)
  mesh(well,step,stone,0,y,Z).rotation.y=pitch*k
  rod(well,iron,pol(k,3.85,y),pol(k,3.85,y+1),.031)
  rod(well,brass,pol(k,3.85,y+1),pol(k+1,3.85,y+1),.047)
 }
 for(let q=0;q<=8;q++)rod(well,iron,pol(j,3.85+.3*q,stepY(i)),pol(j,3.85+.3*q,stepY(i)+1),.031)
 rod(well,brass,pol(j,3.85,stepY(i)+1),pol(j,6.26,stepY(i)+1),.047)
}
for(let i=0;i<32;i++){
 const p=group(well,...pol(3*i,7.99,0),pi+3*i*pitch)
 if(i<=1||i>=31){for(const y of [0,B,C])box(p,brick,0,y+9.18,0,1.66,8.52,.37);continue}
 box(p,shaftWall,0,-10.92,0,1.67,36.66,.37)
 for(let j=0;j<2;j++){
  const y=stepY(3*i+N*j)
  if(i%2===0){lamp(p,0,y+2.3,1.09,9);rod(p,iron,[0,y+2.1,.19],[0,y+2.1,1.09],.046)}
  else{
   box(p,stem,0,y+2.44,.28,1.47,4.82,.65)
   for(let h=0;h<6;h++){
    box(p,iron,0,y+.52+h*.74,.624,1.31,.66,.091)
    for(let k=0;k<5;k++)box(p,[dark,stem,leaf,basalt][(i+j+k*h)%4],-.49+.244*k,y+.5+h*.74,.7,.197,.54,.14)
   }
   for(let h=0;h<3;h++)box(p,brass,-.6+h*.6,y+2.47,.8,.024,4.5,.024)
  }
 }
}
// Tie the helical stone ledge back to the masonry, clear of the floor above.
for(let i=6;i<2*N;i+=4){
 const h=stepY(i)
 if(i%N<6||i%N>=N-6)continue
 rod(well,basalt,pol(i,5.723,h-.284),pol(i,7.906,h-.489),.108,.186,8)
 rod(well,iron,pol(i,6.27,h-.339),pol(i,7.919,h-1.606),.081,.126,8)
}
for(let i=0;i<2*N;i+=6){
 const y=stepY(i)
 for(let j=0;j<2;j++){
  const a=i+2*j+1
  if((a%N)<=4||(a%N)>=N-4)continue
  const p=group(well,...pol(a,7.765,y+6.511),pi+a*pitch)
  box(p,basalt,0,0,0,.168,8.447,.212)
  for(let u=0;u<3;u++)box(p,stone,0,-3.873+u*3.953,0,.276,.067,.248)
 }
}
for(let i=0;i<=2*N;i+=N){
 for(const s of sides){
  const y=stepY(i)
  rod(well,iron,[s*2.11,y+1.038,-33.882],[s*2.11,y+1.038,-32.206],.061)
  ball(well,brass,s*2.11,y+1.139,-33.823,.123)
 }
}
cyl(well,day,0,7.39,Z,8,8,.2,48)
for(let i=0;i<8;i++)rod(well,iron,pol(i*6,7.8,7.19),pol(i*6+48,7.8,7.19),.064)
light(well,0,2,Z,0xa5dfff,122,16)
light(well,0,B+2,Z,0xa5dfff,51,14)
light(well,0,C+1,Z,0x97bdcc,39,11)
cyl(well,jade,0,C-.4,Z,8,8,.44,48)


// B1 ring: both aisles reach the same rear cross-aisle. A side passage on
// either side of the stage keeps the central solitary seat free of traffic.
box(mid,floorTile,0,-.19,-18.9,23.6,.38,26.2)
box(mid,brick,0,6,-5.8,23.6,12,.31);box(mid,basalt,0,12.05,-18.9,23.6,.24,26.2)
lintel(mid,-32,23.6,12,2.08,2.48)
for(const s of sides){
 box(mid,brick,s*11.79,6,-18.9,.36,12,26.2)
 box(mid,brick,s*7.33,6,-18.5,.32,12,17.6)
 box(mid,basalt,s*9.56,4.75,-18.5,4.36,.25,17.6)
 box(mid,runner,s*9.56,.008,-18.87,1.86,.016,23.59)
 for(const x of [-.754,.754])box(mid,brass,s*9.56+x,.018,-18.87,.022,.005,23.55)
 for(let j=0;j<9;j++){
  const z=-10.52-j*2.001
  for(const t of sides)vitrine(mid,s*9.56+1.545*t,z,-t*pi/2,j+(s*t>0?0:1))
  if(j%2===0){
   domeLight(mid,s*9.56,4.128,z,8.3)
   arch(mid,s*9.56,2.51,z+.85,1.91,.29,.179,basalt)
  }
 }
 const wall=group(mid,s*9.56,0,-6.024,pi)
 box(wall,stem,0,1.949,0,2.393,2.88,.127)
 box(wall,brass,0,1.949,.065,2.229,2.731,.018)
 box(wall,studies[s<0?2:4],0,1.949,.088,2.13,2.653,.031)
 rod(wall,iron,[0,3.49,.023],[0,3.49,.329],.028)
 lamp(wall,0,3.69,.329,3)
 for(let j=0;j<4;j++){
  const z=-11.35-4.18*j
  pillar(mid,s*6.485,0,z,6.5,.422)
  const side=group(mid,s*6.583,0,z-2.09,-pi/2*s)
  arch(side,0,6.5,0,1.79,.66,.32,stone)
  lamp(side,-1.97,4.395,.608,4)
  for(let l=0;l<3;l++){
   let f=group(side,-1+l,2.28+.59*sin(l+j*17),-.351)
   box(f,stem,0,0,0,.89,1.11,.079);box(f,brass,0,0,.042,.77,1.01,.012)
   box(f,canvases[(j*2+l)%4],0,0,.059,.726,.972,.02)
  }
 }
 for(let j=0;j<8;j++)for(let k=0;k<5;k++)seat(mid,s*(1.654+k*.716),-10.86-1.072*j)
}
box(mid,rug,0,.009,-15.63,2.56,.018,15)
for(const s of sides)box(mid,brass,s*1.18,.02,-15.63,.024,.01,15)
seat(mid,0,-19.4)
// The isolated chair reads separately from both regular banks.
for(const s of sides){
 box(mid,brass,s*.262,.763,-19.121,.017,.633,.016)
 box(mid,brass,s*.266,.687,-19.372,.043,.034,.476)
}
box(mid,brass,0,1.078,-19.14,.544,.018,.04)
light(mid,0,2.471,-19.093,0xc7e4fe,7,4)
box(mid,stem,0,.424,-24.987,9.17,.851,4.069)
for(let j=0;j<5;j++)box(mid,stem,0,.085*(j+1),-21.631-j*.292,3.41,.1701*(j+1),.304)
box(mid,jade,0,4.9,-26.925,8.829,8.1,.096)
 for(const s of sides){
  box(mid,basalt,1.973*s,3.54,-26.847,.074,4.42,.059)
  box(mid,basalt,0,3.54+s*2.22,-26.847,4.021,.074,.059)
  box(mid,brass,1.32*s,3.54,-26.826,.024,2.791,.043)
  box(mid,brass,0,3.54+s*1.401,-26.826,2.654,.024,.043)
 }
for(const s of sides){
 pillar(mid,s*4.24,.85,-23.691,6.77,.33)
 for(let j=0;j<7;j++)cyl(mid,red,s*(3.151+j*.116),4.272,-23.823-.13*sin(j*3.9),.105,.149,6.795,13)
}
// The empty spot is framed by hinged curtains and a ribbon of recessed footlights.
for(const s of sides){
 for(let j=0;j<=9;j++){
   const dx=3.759-j*.041
   tube(mid,red,[[s*dx,7.668,-23.56],[s*(dx+.412),5.641,-23.407],[s*(dx+.261),3.872,-23.147],[s*(dx-.499),.92,-23.31]],.087,13,6)
 }
 rod(mid,brass,[s*3.45,.86,-22.918],[s*3.45,2.136,-22.918],.032)
 ball(mid,brass,s*3.45,2.204,-22.918,.096)
}
for(let i=-11;i<=11;i++){
 box(mid,brass,i*.294,.841,-22.93,.173,.096,.094)
 ball(mid,day,i*.294,.889,-22.926,.044,.027,.037,8)
}
for(const w of [3.93,4.04]){
 for(const s of sides)box(mid,brass,s*w,4.25,-23.228,.032,6.808,.034)
 box(mid,brass,0,7.638,-23.228,w*2,.032,.034)
}
box(mid,red,0,7.72,-23.693,8.45,.585,.42)
box(mid,brass,0,7.438,-23.453,8.45,.038,.028)
arch(mid,0,7.535,-23.688,4.17,.713,.389,stone)
domeLight(mid,0,7.138,-24.293,110)
beam(mid,0,7.11,-24.293,6.26,1.572,0xbceaff,.214)
beam(mid,0,7.11,-24.293,6.26,1.133,0xe0f6ff,.205)
beam(mid,0,7.11,-24.293,6.26,1.957,0xbeeaff,.071)
light(mid,0,2.911,-24.288,0xc4eafe,25,7)
light(mid,1,4.51,-17.2,0x9eceef,19,10)
const pool=tex(128,128,c=>{
 const g=c.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,'#dcf7ff');g.addColorStop(.7,'#bbefff83');g.addColorStop(1,'#93e6ff00')
 c.fillStyle=g;c.fillRect(0,0,128,128)
})
const spot=mesh(mid,new T.PlaneGeometry(3.53,3.53),new T.MeshBasicMaterial({map:pool,blending:T.AdditiveBlending,transparent:true,opacity:.49,depthWrite:false}),0,.858,-24.913)
spot.rotation.x=-pi/2
const motes=[]
for(let i=0;i<172;i++){
 const dy=5.716*(i*.617%1),r=.231+(.66+dy*.213)*abs(sin(576*i))
 motes.push(r*cos(83*i),6.81-dy,-24.349+r*sin(83*i))
}
const dust=new T.Points(new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(motes,3)),new T.PointsMaterial({size:.007,color:0x76aecc,blending:T.AdditiveBlending,opacity:.48,transparent:true,depthWrite:false}))
mid.add(dust)
for(const s of sides){
 domeLight(mid,s*5,4.15,-29.56,21)
 domeLight(mid,s*3.75,4.68,-7.75,16)

}
for(let j=0;j<4;j++)for(const s of sides)vitrine(mid,s*(2.92+1.843*j),-31.42,0,j)
// Low flooded basilica. The paving remains under the surface and the
// gallery is reached on foot through the second, continuous flight.
box(low,basalt,0,-.21,-18.85,23.6,.42,26.3)
box(low,brick,0,6.032,-5.7,23.6,12.064,.37)
box(low,basalt,0,12.041,-18.85,23.6,.28,26.3)
lintel(low,-32,23.6,12,2.08,2.48)
for(const s of sides)box(low,brick,s*11.71,6.06,-18.85,.38,12.12,26.3)
for(let j=0;j<5;j++){
 const z=-28.409+j*5.482
 arch(low,0,5.379,z,5.24,1.13,.54,basalt)
 arch(low,0,5.379,z,5.27,1.197,.086,cap)
 for(let k=0;k<23;k++){
  const a=pi*(k+.5)/23
  const o=box(low,k%2?stone:basalt,5.555*cos(a),5.379+5.555*sin(a),z,.717,.321,1.153)
  o.rotation.z=a-pi/2
 }
 for(const s of sides){
  pillar(low,s*5.727,0,z,5.379,.583)
  cyl(low,cap,s*5.727,.65,z,.627,.659,.3,14)
  lamp(low,s*4.892,2.72,z-.13,12)
  glow(low,s*4.892,2.716,z-.287,0xffab57,1.27,.48)
  for(const h of [.26,.337,.416,.57])cyl(low,stone,s*5.727,h,z,.814,.837,.038,12)
  rod(low,iron,[s*4.892,2.48,z-.13],[s*5.5,2.32,z-.13],.038)
  if(j<4){
   const p=group(low,s*5.714,0,z+2.741,s*pi/2)
   arch(p,0,5.379,0,2.285,.888,.38)
   box(p,basalt,0,7.934,0,5.482,.378,1.389)
   for(let k=0;k<=10;k++)cyl(p,stone,-2.44+.488*k,8.596,0,.069,.086,1.003,12)
   box(p,cap,0,9.124,0,5.48,.121,.312)
   lamp(low,s*9.129,3.499,z+2.741,5);rod(low,iron,[s*9.129,3.247,z+2.741],[s*11.607,3.399,z+2.741],.041)
   pillar(low,s*9.129,0,z,5.379,.48)
  }
 }
}
for(let j=-1;j<=1;j++){
 const x=4.1*j
 for(let t=0;t<2;t++){
  const p=group(low,x,5.173*t,-8.62,pi)
  box(p,j===0?hole:stem,0,2.741,-.45,3.9,5.48,.238)
  if(j){
    box(p,basalt,0,2.382,-.244,2.154,3.077,.176)
    box(p,brass,0,2.382,-.128,1.978,2.944,.061)
    box(p,canvases[t*2+(j>0?1:0)],0,2.382,-.076,1.887,2.85,.046)
  }
  arch(p,0,3.283,0,1.774,.797,.25,stone)
  if(j!==-1)pillar(p,2.05,0,0,3.283,.298)
  if(t===1){
   box(p,basalt,0,.115,.34,4.1,.227,.55)
   for(let i=0;i<9;i++)cyl(p,stone,-1.8+.43*i,.635,.343,.071,.087,.84)
   box(p,stone,0,1.086,.34,4.1,.117,.267)
  }
 }
}
for(const z of [-13,-23]){
 light(low,0,5.797,z,0x9dd6fa,66,14)
 glow(low,0,8.18,z,0xabdefb,8,.12)
 beam(low,0,10.25,z,10.2,4.55,0xbadef9,.085)
 rod(low,iron,[0,11.73,z],[0,7.66,z],.031)
 for(let i=0;i<2;i++)ring(low,iron,0,7.652+i*.643,z,.741-i*.21,.045).rotation.x=pi/2
}
light(low,0,6.65,-10.743,0xc4edff,112,12)
glow(low,0,7.68,-9.8,0x8ac9fe,9.05,.145)
for(const x of [-2.05,2.05]){
 for(const h of [1.82,7.08]){
  lamp(low,x,h,-9.341,7)
  rod(low,iron,[x,h-.212,-9.341],[x,h-.4,-8.529],.037)
 }
}
light(low,0,2.666,-29.655,0x80b4ca,6,9)
for(let j=0;j<7;j++)for(const s of sides)box(low,basalt,s*(4.412+.075*j),.073,-12-j*2.5,.68,.18,1.44,.493*j)


// A fixed-height mirror camera reflects only geometry in the positive half
// space of the real waterline. Ripple displacement lives in local metres.
const wakes=basinWakes(ground)
const sea=waterY, mirror=new T.PerspectiveCamera(), matrix=new T.Matrix4()
let reflection=null
const waterMat=new T.ShaderMaterial({
 uniforms:{steps:{value:wakes.marks},t:{value:0},ref:{value:null},warp:{value:matrix},show:{value:0}},
 vertexShader:`
 varying vec2 st;
 varying vec3 eye;varying vec4 q;
 uniform mat4 warp;
 void main(){
 st=position.xy; vec4 w=modelMatrix*vec4(position,1.);
 eye=(inverse(modelMatrix)*vec4(cameraPosition,1.)).xyz;
 q=warp*w;gl_Position=projectionMatrix*viewMatrix*w;
 }`,
 fragmentShader:`
 varying vec2 st;varying vec3 eye;varying vec4 q;
 uniform sampler2D ref;uniform float t,show;
 uniform vec4 steps[${slots}];
 void main(){
 vec2 k=st*vec2(6.,11.);
 float a=sin(k.x+k.y*.62+t)+cos(k.y*1.7+k.x*.18-1.33*t);
 float b=sin(k.y+.42*k.x+1.54*t+cos(k.y*2.+t))+.43*cos(k.x*1.52-k.y*3.+1.6*t);
 vec2 v=vec2(a,b);
 float wake=0.,pixel=length(fwidth(st));
 for(int i=0;i<${slots};i++){
   vec4 p=steps[i];
   if(p.w<=0.)continue;
   vec2 d=st-p.xy;
   float r2=dot(d,d);
   if(r2>6.25)continue;
   float r=sqrt(max(.00001,r2)),age=p.z;
   float front=r-(.058+1.46*age)+.011*a;
   float band=front/(.123+.16*age);
   float envelope=(1.-smoothstep(.03,${lifetime},age))*p.w*exp(-band*band*1.55);
   float slope=envelope*sin(front*37.)*(1.-smoothstep(.045,.14,pixel));
   v+=d/r*(3.6*slope);
   wake+=max(0.,slope)*(.52+.24*b)+.13*envelope;
 }
 vec2 uv=q.xy/max(.01,q.w)*.5+.5+vec2(.004,.009)*v;
 vec3 base=vec3(.003,.009,.012)+.0008*(a+b);
 vec3 refl=texture2D(ref,clamp(uv,.003,.997)).rgb;
 // No mirror pass in the light tier. Project the view ray to the virtual
 // lamp height, then evaluate only the nearest pair of the five arch bays.
 if(show<.5){
   vec2 d=st+(st-eye.xy)*(2.485/max(.08,eye.z))+vec2(.52,.95)*v;
   float row=clamp(floor((9.689-d.y)/5.482+.5),0.,4.);
   vec2 delta=vec2(abs(d.x)-4.892,d.y-(9.689-row*5.482));
   float strip=exp(-dot(delta,delta*vec2(3.9,.50)));
   float fleck=smoothstep(-.35,1.68,v.y+.4*v.x);
   base+=vec3(.01,.024,.036)*(.92+.22*a+.16*b)+vec3(1.36,.65,.245)*strip*(.11+.89*fleck);
 }
 vec3 sheen=vec3(.077,.117,.135)*min(1.,wake);
 gl_FragColor=vec4(base+show*refl*vec3(.66,.73,.74)+sheen+pow(clamp(.32*v.y+.28*v.x-.13,0.,1.),8.)*.15,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`
})
const water=mesh(low,new T.PlaneGeometry(23.4,halfDepth*2),waterMat,0,sea,basinZ);water.rotation.x=-pi/2;water.userData.live=true
water.onBeforeRender=(renderer,scene,camera)=>{
 const previousTarget=renderer.getRenderTarget()
 if(K.fast||K.eco||scene.overrideMaterial||(previousTarget&&!previousTarget.isBeauty)||!camera.isPerspectiveCamera){waterMat.uniforms.show.value=0;return}
 const p=water.getWorldPosition(new T.Vector3()),eye=camera.getWorldPosition(new T.Vector3())
 if(eye.y>p.y+9||eye.y<=p.y+.02||eye.distanceTo(p)>32){waterMat.uniforms.show.value=0;return}
 if(!reflection)reflection=new T.WebGLRenderTarget(576,320,{type:renderer.extensions.has('EXT_color_buffer_float')?T.HalfFloatType:T.UnsignedByteType})
 const f=camera.getWorldDirection(new T.Vector3());f.y=-f.y
 mirror.position.copy(eye);mirror.position.y=2*p.y-eye.y
 mirror.up.set(0,1,0).transformDirection(camera.matrixWorld);mirror.up.y=-mirror.up.y
 mirror.lookAt(mirror.position.clone().add(f));mirror.updateMatrixWorld(true);mirror.projectionMatrix.copy(camera.projectionMatrix)
 const clip=new T.Plane(new T.Vector3(0,1,0),-p.y).applyMatrix4(mirror.matrixWorldInverse)
 const s=new T.Vector4(...clip.normal,clip.constant),proj=mirror.projectionMatrix
 const farCorner=new T.Vector4(Math.sign(s.x),Math.sign(s.y),1,1).applyMatrix4(proj.clone().invert())
 s.multiplyScalar(2/s.dot(farCorner))
 const a=proj.elements;a[2]=s.x;a[6]=s.y;a[10]=s.z+1;a[14]=s.w
 matrix.multiplyMatrices(proj,mirror.matrixWorldInverse)
 water.visible=false
 const shadows=renderer.shadowMap.autoUpdate
 try{
  renderer.shadowMap.autoUpdate=false;renderer.setRenderTarget(reflection);renderer.clear()
  renderer.render(scene,mirror)
 }finally{renderer.setRenderTarget(previousTarget);renderer.shadowMap.autoUpdate=shadows;water.visible=true}
 waterMat.uniforms.ref.value=reflection.texture;waterMat.uniforms.show.value=1
}
const shots=[
 ['mClock','钟表大厅',[0,1.345,-7.026],[0,6.568,-28.1],46],
 ['mDial','天文钟芯',[1.451,8.842,-21.647],[0,8.624,-28.01],55],
 ['mShaft','螺旋石阶',[-1.168,4.754,-37.121],[.383,-9.253,-40.21],83],
 ['mRail','石阶扶手',[5.196,-1.335,-39.784],[2.67,-3.024,-45.04],64],
 ['mGallery','遗物走廊',[9.54,B+1.47,-29.263],[9.53,B+1.52,-9],48],
 ['mPhone','旧电话',[9.926,B+1.412,-11.431],[11.041,B+1.093,-10.62],34],
 ['mTheatre','无人剧场',[0,B+1.61,-8.39],[0,B+3.18,-23.76],39],
 ['mBasin','沉没展厅',[0,C+.746,-29.658],[0,C+2.681,-10.932],48]
]
// Split the opaque batches at the slabs. A camera on the stairs can see
// several portals simultaneously, so always keep the full well there.
// Standalone geometric tests can still request the unbatched object tree.
function groupFloor(deck){
 const lamps=batch(deck),panes=[]
 deck.traverse(o=>{if(o.material===glass)panes.push(o)})
 // All panes have identical tint and no depth writes. The opaque cabinet
 // backs limit overlap to the sides and front of the same case.
 if(panes.length){
   const windows=new T.InstancedMesh(panes[0].geometry,glass,panes.length)
   const inv=deck.matrixWorld.clone().invert()
   for(const [i,pane] of panes.entries()){
     windows.setMatrixAt(i,new T.Matrix4().multiplyMatrices(inv,pane.matrixWorld))
     pane.removeFromParent()
   }
   deck.add(windows)
 }
 return lamps
}
if(batch){
 cog.userData.live=false
 batch(cog)
 cog.userData.live=true
}
const lamps=batch?[top,well,mid,low].flatMap(groupFloor):undefined
function tick(t,dt,v){
 if(batch&&v){
   const inside=v.z> -31.92
   const deck=inside?(v.y>-.2?top:v.y>B-.2?mid:low):null
   top.visible=!deck||deck===top
   mid.visible=!deck||deck===mid
   low.visible=!deck||deck===low
 }
 cog.rotation.z=-t*.047;waterMat.uniforms.t.value=t;dust.position.set(.083*sin(.319*t),.209*sin(.143*t),0)
}
return {root,shots,paths,ground,zone,tick,lamps,wakes}
}
