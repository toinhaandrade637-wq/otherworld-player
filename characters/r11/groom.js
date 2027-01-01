// Directional fibre bundles laid over fitted scalp sections. Coordinates in mm.
import * as T from '../r8/three.js'
const {PI,sin,cos,max,min,abs,sqrt,pow}=Math
const V=(...a)=>new T.Vector3(...a),tau=PI*2,cl=t=>min(1,max(0,t)),mix=(a,b,t)=>a+(b-a)*t
const fronts=[
 [14,16,21,25,28,28,26,37,46,57,62,56,48,39,31,20,14],
 [21,39,56,65,73,79,83,86,88,86,83,77,71,63,51,34,22],
 [5,12,22,33,34,36,33,37,30,35,38,36,33,27,23,13,4],
 [1,7,10,17,26,35,56,50,43,56,62,58,48,32,25,15,8],
 [9,14,35,56,63,71,77,78,76,76,70,54,42,34,29,21,4],
 [9,39,62,70,72,74,73,70,73,73,75,74,71,66,58,32,15],
 [24,39,52,59,65,69,72,75,77,74,70,68,64,57,49,36,23],
 [14,28,35,42,57,67,69,70,72,71,70,69,67,61,52,41,23]]
function surface(group,name,mat,n,m,fn,flip=false){
 const p=[],uv=[],ix=[]
 for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){
  const u=i/n,v=j/m,[x,y,z,a=u,b=v]=fn(u,v)
  p.push(x,y,z);uv.push(a,b)
  if(i*j){
   const d=j*(n+1)+i,c=d-1,b=d-n-1,a=b-1
   ix.push(...(flip?[a,d,b,a,c,d]:[a,b,d,a,d,c]))
  }
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 g.setIndex(ix);g.computeVertexNormals()
 const o=new T.Mesh(g,mat);o.name=name;group.add(o)
 return o
}
function fibreBatch(parent,roughness){
 const p=[],rgb=[],ix=[]
 function strand(path,r,color,f=.42){
  const curve=new T.CatmullRomCurve3(path.map(a=>V(...a)))
  const col=new T.Color(color)
  let prev=V(1,0,0)
  const n=path.length*2
  for(let j=0;j<=n;j++){
   const t=j/n,q=curve.getPoint(t),tan=curve.getTangent(t)
   const side=tan.clone().cross(prev)
   if(side.length()<.0001)side.crossVectors(tan,V(0,0,1))
   side.normalize();prev=side.clone().cross(tan).normalize()
   const w=r*(.034+.966*pow(sin(PI*(t*.89+.11)),.68))
   for(let k=0;k<4;k++){
    const a=tau*k/4,pt=q.clone().addScaledVector(prev,w*cos(a)).addScaledVector(side,w*f*sin(a))
    let b=p.length/3,l=b-k+(k+1)%4
    p.push(pt.x,pt.y,pt.z);rgb.push(...col.toArray())
    if(j)ix.push(b-4,l-4,l,b-4,l,b)
   }
  }
 }
 function finish(name){
  if(!ix.length)return
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
  g.setIndex(ix);g.computeVertexNormals()
  const mat=new T.MeshPhysicalMaterial({vertexColors:true,roughness,specularIntensity:.26,side:T.DoubleSide})
  const o=new T.Mesh(g,mat);o.name=name;parent.add(o)
 }
 return {strand,finish}
}
export function groom(c,g,atlas){
 const i=c.id,low=c.detail==='preview',front=fronts[i],radius=[90,78,79,94,86,80,79,86][i],top=[148,132,138,149,134,139,134,150][i],rear=[-38,-75,-41,-63,-55,-42,-42,-33][i]
 let seed=i+935
 function rnd(){seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296}
 const base=atlas('hair-'+i+'.webp')
 const mat=new T.MeshPhysicalMaterial({map:base,bumpMap:base,bumpScale:.65,side:T.DoubleSide,roughness:.67,specularIntensity:.21})
 mat.name='发束 · 漫反射与各向纹路'
 const fibres=fibreBatch(g,.64),lock=fibres.strand
 function color(t=1){
  const rgb=i===5?[65,22,27]:i===1?[38,26,24]:[25,22,23]
  const v=t*(.68+.73*rnd())
  return new T.Color().setRGB(...rgb.map(x=>x*v/255),T.SRGBColorSpace)
 }
 function edge(a){
  const u=cl(a/2.14+.5)*15.999,k=Math.floor(u)
  let y=mix(front[k],front[k+1],u-k)
  if(abs(a)>1.07){
   const d=abs(a)-1.07
   y=mix(y,i===3?2:31,cl(d/.4))
   const drop=cl((d-.39)/1.02)
   y=mix(y,rear,drop*drop*(3-2*drop))+drop*(cos(7*a+i)*3.3+4*sin(3*a+i))
  }
  return y+sin(14*a+i)*2.3+sin(31*a)*1.6+sin(99*a)*1.17
 }
 function scalp(a,f,swell=0){
  const e=edge(a),p=max(0,f)
  const q=1-(1-p)**1.5,y=mix(e,top,q)
  const down=cl((20-y)/86),t=cl((y-38)/(top-38))
  const lobe=(sin(a*7+p*4)+sin(13*a-2*p)*.5+sin(31*a+p*8)*.32)*[4.6,.5,1.4,4.7,3.7,1.7,.6,4.4][i]
  const nape=cl(-cos(a)*1.31)*cl((24-y)/70)
  const k=sqrt(1-t*t)*(1-.17*down*down-.255*nape*nape)
  const curl=i===3||i===4?sin(15*a+p*14)*3.5:0
  const h=(lobe+swell+curl-(f<0?13:0))*(1-t)-nape*cl(1-11*f)*8
  const x=sin(a)*(radius*k+h)
  const z=-8+cos(a)*((cos(a)<0?116:i===6?96:102)*k+h-(cos(a)>.1?13*cl(1-f*7):0))
  return [x,y+(f<0?4:0),z,(a/PI+1)*.5,1-(top-y)/(top-22)/1.56]
 }
 surface(g,'Crown_'+i,mat,low?92:184,low?28:55,(u,v)=>scalp((u-.5)*tau,v===0?-.02:(v-.02)/.98))
 // Hair originates on the skull surface. Bundles have a curved cross-section, not cards.
 const N=low?208:620
 for(let j=0;j<N;j++){
  const a=(rnd()*2-1)*PI,len=rnd(),p=.25+rnd()*.71
  const path=[],delta=([-.48,.18,0,-.46,.28,.09,.05,-.13][i]+.33*(rnd()-.5))*max(0,cos(a))
  for(let k=0;k<=5;k++){
   const u=k/5,t=(1-u)*p
   const A=a-delta*t+.025*sin(4*u+a*4)
   const [x,y,z]=scalp(A,t,.18+len*1.75)
   const d=sin(6*a+3)*u+sin(9*a)*len*2.1
   path.push([x+d,y-u**4*(i===5?7:15)*len,z+d])
  }
  lock(path,(j%7? .13:.42)*(.56+rnd()),color(j%21?1.28:2.28))
 }
 // Split the hairline into underlapping clusters. The first point is embedded.
 for(let j=0;j<(low?102:235);j++){
  const angle=(rnd()-.5)*2.66
  const phase=rnd(),p=[],wave=i===7||i===0||i===3,red=i===5
  const shift=wave?(i===7?-.17:.19)*Math.sign(.28-angle):i===6?Math.sign(-angle)*.34:.05
  for(let k=0;k<=6;k++){
   const t=k/6
   let [x,y,z]=scalp(angle+shift*(1-t),.35*(1-t),-7*(1-t)**5+sin(PI*t)*3)
   const end=t**4
   const reach=red?8:i===6?4:i===2?12:16
   p.push([x+(phase-.5)*6*t,y-end*(.05+1.23*phase)*reach,z+1.3*t])
  }
  lock(p,(j%4?.30:1.05)*(.63+rnd()*.75),color(1.14))
 }
 // Vary the silhouette along the parting. Tangent motion is shared by each group.
 if([0,3,5,7].includes(i))for(let j=0;j<(low?82:215);j++){
  const a=rnd()*tau-PI,vol=.015+.19*rnd(),p=[],shift=(i===5?.72:.74)*(rnd()-.33)
  const f=.56+(.37*rnd())
  for(let k=0;k<=7;k++){
   const u=k/7,t=f*(1-u)+vol*u
   const [x,y,z]=scalp(a+u*shift,t)
   const h=sin(PI*u)*(i===5?4:6)-6*(1-u)**5-3*u**5
   p.push([x+sin(a)*h,y+h*(.65+t),z+cos(a)*h])
  }
  lock(p,(j%3?.69:2.1)*(.56+.76*rnd()),color(1.12))
 }
 const sweep=(path,n,size,r,shade=null)=>{
  for(let j=0;j<n;j++){
   const vx=rnd()-.5,vy=rnd()-.5,vz=rnd()-.5
   const points=path.map(([x,y,z],k)=>{
    const w=size*(.38+.67*sin((k+.2)*PI/path.length))
    return [x+vx*w+(rnd()-.5)*w*.12,y+vy*w,z+vz*w*.5]
   })
   lock(points,r*(.27+.83*rnd()),shade||color(1.18))
  }
 }
 if(i===0||i===3||i===7){
  const path=i===0?[[25,126,49],[0,112,84],[-16,78,98],[-39,51,94],[-66,42,66]]:i===3?[[9,125,53],[-3,96,85],[-16,41,98],[-34,15,92],[-61,-1,76]]:[[-29,112,65],[-50,93,83],[-46,62,87],[-29,51,87]]
  sweep(path,low?12:45,12,1.13)
  const far=i===7?[[4,123,26],[24,116,62],[41,97,73],[66,62,58],[74,33,31]]:[[20,108,47],[31,105,75],[45,76,84],[60,56,72],[69,24,53]]
  sweep(far,27,12,1.2)
  if(i===3)sweep([[-35,117,51],[-60,88,73],[-78,26,49],[-68,-17,37]],28,15,1.3)
 }
 // Uneven, swept parting and broken nape silhouette.
 if([0,3,4,5,7].includes(i)){
  const red=i===5
  for(let k=0;k<(low?95:246);k++){
   const a=(rnd()*2-1)*PI,seed=rnd()
   const p=[]
   const ends=red?.30+.65*seed:.50+.37*seed
   for(let j=0;j<=7;j++){
    const t=j/7
    const A=a+(red?-.27:.41)*t*(seed-.21)
    const [x,y,z]=scalp(A,ends*(1-t))
    const h=(sin(PI*t)*(.5+seed)*8-6*(1-t)**5)*(.44+cl(-cos(A))*.54)
    p.push([x+sin(a)*h,y+h*(1-t)-t**4*seed*(red?6:14),z+cos(a)*h])
   }
   lock(p,.22+rnd()*.64,color(red?1.3:1))
  }
 }
 if(i===5){
  for(let j=0;j<(low?55:162);j++){
   const a=rnd()*tau-PI,t=.14+.73*rnd(),[x,y,z]=scalp(a,t)
   const d=4+11*rnd()
   lock([[x*.92,y-4,z*.92],[x,y,z],[x+d*.38,y+d*.48,z+5],[x+d*.84,y+d*.55,z+7]],.76*rnd()+.19,color(1.25))
  }
 }
 if(i===2){
  for(let j=0;j<85;j++){
   const a=rnd()*1.33-.665
   const [x,y,z]=scalp(a,0)
   lock([[x*.54,95,62],[x*.74,79,75],[x,52,z+2],[x+3,30+rnd()*9,z+1]],.13+rnd()*.74,color(1.06))
  }
 }
 if(i===1||i===2||i===6){
  const pony=(path,rx,rz,phase)=>{
   const curve=new T.CatmullRomCurve3(path.map(a=>V(...a)))
   const M=(a,t)=>{
    const f=curve.getPoint(t),w=(i===6?.63+.4*sin(PI*t):1)*pow(1-t**6,.75)
    const u=1+.11*sin(9*a+phase+t*9)+.065*cos(24*a-9*t)+.07*sin(t*16+phase)
    return [f.x+rx*w*sin(a)*u,f.y-10*t**5*sin(7*a+phase),f.z+rz*w*cos(a)*u,.78+.2*cos(a),.1+t*.65]
   }
   surface(g,'发尾',mat,52,37,(u,t)=>M(tau*u,t),true)
   for(let j=0;j<(low?38:144);j++){
    const a=tau*rnd(),end=.79+rnd()*.21,p=[]
    for(let k=0;k<9;k++){
     const [x,y,z]=M(a+.028*sin(k*.8),end*k/8)
     p.push([x+sin(a)*rnd()*5,y+6*(rnd()-.5),z+cos(a)*rnd()*6])
    }
    lock(p,.22+rnd()*.78,color(1.35))
   }
  }
  if(i===1){
   for(const s of [-1,1])pony([[s*36,76,-51],[s*49,6,-71],[s*63,-91,-85],[s*78,-192,-133],[s*84,-271,-151],[s*104,-338,-145]],49,35,s)
  }else if(i===2){
   for(const s of [-1,1]){
    pony([[s*62,77,-19],[s*97,50,-33],[s*103,-28,-65],[s*99,-105,-110],[s*106,-215,-158],[s*114,-331,-163],[s*123,-419,-155]],27,29,s)
    sweep([[s*53,108,41],[s*65,52,55],[s*62,-27,58],[s*71,-97,62],[s*93,-142,79]],36,10,1.5)
    for(let k=0;k<2;k++){
     const velvet=new T.MeshStandardMaterial({color:k?0x38121e:0x171318,side:T.DoubleSide,roughness:.78})
     surface(g,'丝绒发结',velvet,24,7,(u,v)=>[s*(78+sin(PI*u)*38),60+sin(PI*u)*(k?30:-15)+(v-.5)*17,4+sin(u*tau)*13+4*v])
    }
   }
  }else{
   pony([[0,-4,-82],[0,-48,-98],[4,-102,-119],[-5,-195,-131],[1,-287,-113]],37,27,1)
   for(const s of [-1,1]){
    const line=[[s*7,119,47],[s*30,87,79],[s*54,33,72],[s*58,-23,66],[s*40,-84,73]]
    sweep(line,27,8,1.3)
    sweep(line,7,4,.39,new T.Color(0x8b8681))
    sweep([[s*4,126,16],[s*26,117,42],[s*68,78,33],[s*72,48,-12],[s*49,21,-77]],14,8,.46,new T.Color(0x827d7a))
   }
  }
 }
 if(i===1||i===4)hat(g,i,fibres)
 fibres.finish('Fibre_'+i)
}
function hat(g,i,threads){
 const navy=i===4
 const cloth=new T.MeshStandardMaterial({color:navy?0x171e32:0xdbcab6,roughness:.89,side:T.DoubleSide})
 const crown=(a,t)=>{
  const p=t*PI*.5,r=cos(p)*(navy?1:1+.205*sin(3.1*p))*(1+.015*cos(a*(navy?6:8)))
  return [r*sin(a)*(navy?91:94),59-10*cos(a)*cos(p)**2+sin(p)*(navy?98:90),-10+r*cos(a)*119]
 }
 surface(g,'冠片',cloth,100,32,(u,v)=>crown(tau*u,v))
 surface(g,'檐口',cloth,100,7,(u,v)=>{
  const a=tau*u;return [sin(a)*93,54-10*cos(a)+21*v,-10+cos(a)*121]
 })
 surface(g,'帽檐',cloth,68,15,(u,v)=>{
  const t=(u-.5)*2,a=1.28*t
  return [sin(a)*(87+v*7),62-16*t*t-15*v,-8+102*cos(a)+v*(navy?76:51)*sqrt(1-t*t)]
 })
 for(let k=0;k<(navy?6:150);k++){
  const a=tau*k/(navy?6:150),path=[]
  for(let j=0;j<=10;j++){
   const [x,y,z]=crown(a,j/10);path.push([x*1.008,y+.81,z*1.008])
  }
  threads.strand(path,navy?.66:.52,navy?0x333848:0xc1b09d)
 }
 if(navy){
  // Project-specific eight-point mark.
  const star=new T.Shape()
  for(let j=0;j<16;j++){
   const a=PI*j/8,r=j%2?6:j%4?10:17
   star[j?'lineTo':'moveTo'](r*sin(a),r*cos(a))
  }
  const badge=new T.Mesh(new T.ExtrudeGeometry(star,{depth:1,bevelEnabled:false}),new T.MeshStandardMaterial({color:0xf5efde}))
  badge.rotation.x=-.33;badge.position.set(0,86,103);badge.name='八角绣章';g.add(badge)
 }
}
