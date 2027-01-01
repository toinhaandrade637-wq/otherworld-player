// Anatomical control mesh in mm. The frame is the ear hinge, never the camera.
// Closed cheeks, underchin, occiput and crown share the same subdivision surface.
import * as T from '../r8/three.js'
import {subjects,rim,triangles} from './measurements.js'
import {groom} from './groom.js'
const {sin,cos,abs,min,max,exp,PI,sqrt}=Math
const V=(...p)=>new T.Vector3(...p),C=t=>max(0,min(1,t)),G=(x,w)=>exp(-x*x/w/w)
function mesh(g,name,geo,mat){
 const o=new T.Mesh(geo,mat);o.name=name;g.add(o);return o
}
function fit(c) {
 const pts=[],polys=triangles.slice(),data=subjects[c.id]
 for(let i=0;i<data.length;i+=5)pts.push(data.slice(i,i+5).map(j=>j*.01))
 // Crown / mastoid / lower jaw control sections. Pair both sides to each hinge.
 const breadth=pts[454][0]/71
 const meridian=[[0,119,1],[16,118,-1],[31,112,-5],[47,101,-11],[61,87,-15],[69,72,-21],[74,56,-26],[75,38,-30],[74,22,-32],[72,6,-35],[68,-10,-36],[61,-26,-33],[53,-38,-27],[44,-45,-17],[35,-53,-6],[26,-60,4],[18,-66,11],[9,-68,15],[0,-69,16]]
 let last=rim
 for(let n=1;n<=9;n++){
  const row=[]
  for(let j=0;j<36;j++){
   const k=(j-11+36)%36,s=k>18?-1:1,u=min(k,36-k)
   const [x,y,z,a,b]=pts[rim[j]],[X,Y,Z]=meridian[u]
   let p
   if(n<5){
    const t=n/4
    p=[T.MathUtils.lerp(x,s*X*breadth,t)+s*sin(t*PI)*G(u-4,3)*4,
       T.MathUtils.lerp(y,Y,t)+sin(PI*t)*(u<8?9:0)-G(u-18,3)*sin(PI*t)*5,
       T.MathUtils.lerp(z,Z,t)+G(u,4)*sin(PI*t)*11]
   }else{
    const t=(n-4)*PI/12
    p=[s*X*breadth*cos(t),26+(Y-26)*cos(t),Z*cos(t)-104*sin(t)]
   }
   row.push(pts.length)
   pts.push([...p,256+(a-256)*1.16,Math.min(511,225+(b-225)*1.16)])
  }
  for(let j=0;j<36;j++){
   const k=(j+1)%36
   polys.push(last[j],last[k],row[j],row[j],last[k],row[k])
  }
  last=row
 }
 for(let j=0;j<36;j++)polys.push(last[j],last[(j+1)%36],pts.length)
 pts.push([0,26,-104,0,0])
 // Atlas padding behind the ear and under jaw is uniform skin.
 let p=pts.map(([x,y,z,u,v],j)=>[x,y,z,u,v,j<468?0:1])
 let f=polys
 for(let i=0;i<(c.detail==='preview'?1:2);i++) [p,f]=loop(p,f)
 return [p,f]
}
function loop(p,f){
 const verts=p.slice(),edges=new Map(),rings=p.map(()=>new Set()),faces=[]
 function edge(a,b,c){
  rings[a].add(b);rings[b].add(a)
  const k=min(a,b)*65536+max(a,b)
  let i=edges.get(k)
  if(i===undefined){
   i=verts.length;edges.set(k,i)
   verts.push(p[a].map((x,j)=>.375*(x+p[b][j])+.125*p[c][j]))
  }else for(let j=0;j<6;j++)verts[i][j]+=.125*p[c][j]
  return i
 }
 for(let i=0;i<f.length;i+=3){
  const a=f[i],b=f[i+1],c=f[i+2],d=edge(a,b,c),e=edge(b,c,a),h=edge(c,a,b)
  faces.push(a,d,h,d,b,e,h,e,c,d,e,h)
 }
 for(let i=0;i<p.length;i++){
  const n=rings[i].size,weight=(n===3?.1875:.375/n)*.82
  const v=verts[i]=p[i].map(x=>x*(1-n*weight))
  for(const a of rings[i])for(let j=0;j<6;j++)v[j]+=p[a][j]*weight
 }
 return [verts,faces]
}
function detailMap(seed) {
 const n=256,b=new Uint8Array(n*n*4)
 function random(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
 for(let i=0;i<n*n;i++){
  const r=random()
  b.set([r<.063?26:r*83+113,215+random()*38,204,255],4*i)
 }
 const t=new T.DataTexture(b,n,n)
 t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(3,3)
 t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.needsUpdate=true
 return t
}
function faceSkin(c,parent,map){
 const [v,idx]=fit(c),positions=[],st=[],col=[],blink=[],smile=[]

 for(const [x,y,z,u,w,posterior] of v){
  // Separate the tarsal fold from the corneal bulge.
  const a=abs(x)-31.3,b=y-21.4-a*.065,lid=G(a,13)*C((z-52)/8)
  const sclera=G(a,10)*G(b,4.45)*C((z-52)/8)
  const orbit=1.23*sclera-.61*lid*G(b-5,.88)+.56*lid*G(b-6.6,1.42)
  positions.push(x,y,z+orbit)
  st.push((u+.5)/512,1-(w+.5)/512)
  const ao=1-.10*G(y+14,20)*G(abs(x)-62,14)-.16*G(y+63,26)*C((54-z)/26)-.08*G(y-22,10)*G(abs(x)-31,22)*C((z-38)/25)
  col.push(ao,ao,ao)
  // Orbital closure in lid space. The mouth and cheek target are independently driven.
  const dx=abs(x)-31,dy=y-21-.075*dx
  const eye=exp(-((dx/15)**6))*exp(-((dy/10)**4))*C((z-41)/16)
  blink.push(0,(-dy-1.4)*eye,-.82*eye)
  const corner=G(abs(x)-22,10)*G(y+49,12)*C((z-40)/15)
  smile.push(Math.sign(x)*3*corner,4.4*corner+.95*eye,-1.3*corner)
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(positions,3))
 geo.setAttribute('uv',new T.Float32BufferAttribute(st,2))
 geo.setAttribute('color',new T.Float32BufferAttribute(col,3))
 geo.setIndex(idx);geo.computeVertexNormals()
 geo.morphTargetsRelative=true
 geo.morphAttributes.position=[blink,smile].map((v,i)=>{const a=new T.Float32BufferAttribute(v,3);a.name=i?'smile':'blink';return a})
 const pores=detailMap(c.id+34)
 const m=new T.MeshPhysicalMaterial({map,roughness:.68,roughnessMap:pores,bumpMap:pores,bumpScale:.026,vertexColors:true,specularIntensity:.31})
 m.name='皮肤 · 局部粗糙度'
 return mesh(parent,'Face_'+c.id,geo,m)
}
function ears(parent,c){
 const mat=new T.MeshStandardMaterial({color:c.skin,roughness:.71,vertexColors:true,side:T.DoubleSide})
 const pos=[],rgb=[],ix=[]
 for(const s of [-1,1]){
  const base=pos.length/3,b=subjects[c.id][454*5]*.01
  for(let i=0;i<=18;i++){
   const f=i/18,r=sin(PI*f)
   for(let j=0;j<44;j++){
    const a=2*PI*j/44,y=r*cos(a),z=r*sin(a)
    const h=G(r-.88,.115)*4.3+G(r-.58,.11)*3+G(z-.33,.15)*G(y+.23,.23)*3.6
    const X=b-3.7+6.1*cos(PI*f)-z*7+y*2.8+(i<=9?h*1.33:0)
    pos.push(s*X,3+29*y,-7+16*z*(1+.19*y)-6*y)
    const t=.60+.21*r+.052*h-.19*G(z,.42)*G(y,.45)-.14*G(r-.736,.075)
    rgb.push(t,t*.9,t*.9)
    if(i){
     const k=base+i*44+j,n=base+i*44+(j+1)%44
     ix.push(...(s<0?[k-44,k,n,k-44,n,n-44]:[k-44,n,k,k-44,n-44,n]))
    }
   }
  }
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
 g.setIndex(ix);g.computeVertexNormals()
 mesh(parent,'Helix · antihelix',g,mat)
}
function glasses(parent) {
 const nickel=new T.MeshStandardMaterial({color:0xece2db,metalness:.68,roughness:.24})
 const lens=new T.MeshPhysicalMaterial({color:0xe4f6ff,transparent:true,opacity:.065,roughness:.12,depthWrite:false,side:T.DoubleSide})
 const rail=(p,r=.58,join=false)=>mesh(parent,'Titanium',new T.TubeGeometry(new T.CatmullRomCurve3(p,join),join?56:20,r,6,join),nickel)
 for(const s of [-1,1]){
  const p=[],shape=new T.Shape()
  for(let j=0;j<48;j++){
   const a=j*PI/24,F=x=>Math.sign(x)*abs(x)**.54
   const x=F(cos(a))*25,y=F(sin(a))*15.5
   p.push(V(s*(32+x),y+19+x*.07,88-.155*x));if(j)shape.lineTo(x,y);else shape.moveTo(x,y)
  }
  rail(p,.51,true)
  const o=mesh(parent,'Optical glass',new T.ShapeGeometry(shape),lens)
  o.position.set(s*32,19,88);o.rotation.y=s*.15;o.rotation.z=s*.07
  rail([V(s*56,26,84),V(s*65,27,80),V(s*72,29,48),V(s*72,30,2),V(s*72,19,-20)],.79)
 }
 rail([V(-7.5,25,91),V(0,27.5,92),V(7.5,25,91)],.73)
}
export function addHead(c,r){
 const parent=new T.Group();parent.scale.setScalar(.001);parent.name='Cranium';r.head.add(parent)
 const pending=[]
 function atlas(name){
  let ready,fail
  pending.push(new Promise((a,b)=>{ready=a;fail=b}))
  const tex=new T.TextureLoader().load(new URL(name,import.meta.url).href,ready,undefined,fail)
  tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4
  return tex
 }
 const face=faceSkin(c,parent,atlas('skin-'+c.id+'.webp'))
 ears(parent,c)
 groom(c,parent,atlas)
 if(c.id===6)glasses(parent)
 return {ready:Promise.all(pending),pose(time,{smile=0,blink}={}){
  const phase=(time+1.021+c.id*.36)%(3.6+.159*c.id)
  face.morphTargetInfluences[0]=C(blink??G(phase-2.6,.065))
  face.morphTargetInfluences[1]=C(smile)
 }}
}
