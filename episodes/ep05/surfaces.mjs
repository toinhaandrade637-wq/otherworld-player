// Build tileable material pairs ahead of time. The linear companion carries
// height / roughness / intact-metal coverage in R, G, B respectively.
import {createRequire} from 'node:module'
import {writeFileSync,mkdirSync} from 'node:fs'
const {createCanvas}=createRequire(import.meta.url)('@napi-rs/canvas')
const dir=new URL('surfaces/',import.meta.url)
mkdirSync(dir,{recursive:true})
let seed=350509
const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
const a=Float32Array.from({length:1024*1024},()=>random()-.5)
const sat=t=>Math.max(0,Math.min(1,t)),wrap=t=>t-Math.floor(t)
function n(x,y,w,h=w){
 x*=w;y*=h
 const i=Math.floor(x),j=Math.floor(y),p=i&(w-1),q=i+1&(w-1),u=(j&(h-1))*1024,v=(j+1&(h-1))*1024
 x-=i;y-=j;x=x*x*(3-2*x);y=y*y*(3-2*y)
 return (a[u+p]*(1-x)+a[u+q]*x)*(1-y)+(a[v+p]*(1-x)+a[v+q]*x)*y
}
const wave=x=>Math.sin(2*Math.PI*x)
for(const kind of ['mason','roller','sawn','slate','causeway','ferrous']){
 const N=kind==='slate'?512:1024
 const make=()=>createCanvas(N,N).getContext('2d')
 const col=make(),rel=make(),color=col.createImageData(N,N),relief=rel.createImageData(N,N)
 for(let j=0;j<N;j++)for(let i=0;i<N;i++){
   const u=i/N,v=j/N,k=(j*N+i)*4
   const fine=n(u,v,256)*.46+n(u,v,512)*.35+(random()-.5)*.42
   const grit=n(u,v,32)*.33+n(u,v,64)*.36+n(u,v,128)*.29+fine*.41
   const flood=n(u,v,4)*.46+n(u,v,8)*.24+n(u,v,16)*.21+grit*.38
   const runoff=n(u,v,64,4)*.47+n(u,v,128,8)*.36+n(u,v,256,32)*.21
   let R,G,B,h,rough,metal=1
   if(kind==='mason'||kind==='causeway'){
     const path=kind==='causeway',rows=path?12:10
     const x=u+.002*grit+.0025*fine,y=v+.004*grit+.003*fine
     const id=Math.floor(y*rows),row=(id+rows)%rows,cols=path?[8,7,9,7,8,9][row%6]:[5,4,6,5,4][row%5]
     const t=x*cols+row*.456+(path?.014:.009)*wave(v*6),X=wrap(t),Y=wrap(y*rows)
     const slab=a[row*100+(Math.floor(t)+cols)%cols]
     const d=Math.min(Math.min(X,1-X)/cols,Math.min(Y,1-Y)/rows)
     const pit=sat((grit+.42*fine-.23)*5.3),chip=sat((grit-.06)*6)*sat(1-d*86)
     const seam=sat((d-.0006-(chip*.0035+pit*.001))*410)
     const edge=sat((d-.001-chip*.004)*149)
     const salt=sat((grit-.15+flood*.43)*5.9)
     const bleed=path?0:sat(runoff*1.68+flood+.04)*Math.pow(1-Y,1.77)
     const mud=path?sat((flood+grit*.15-.05)*3.3):0
     const l=(211+slab*(path?66:43)+grit*63+flood*61+fine*58-pit*30-bleed*105-mud*42-chip*26)*(1-.26*(1-edge)-.42*(1-seam))
     R=l+4*slab;G=l*(.951+.046*salt)-slab*7;B=l*(.89+.094*salt+.08*mud)-slab*15+bleed*15
     h=.19*seam+.255*edge+.28+slab*.07+grit*.12+fine*.082-pit*.067-chip*.12+flood*.13
     rough=.85+grit*.19+.1*pit+.1*(1-seam)-mud*.39
   }else if(kind==='ferrous'){
     // Machined, oil-darkened steel. Ferric oxide collects in pitted areas;
     // polished streaks keep the metallic response and lower the roughness.
     const grain=n(u,v,8,512),rain=n(u,v,128,8)
     const oxide=sat((flood+grit*.53+rain*.17-.142)*7)
     const scuff=sat((-grit-flood*.64+.37*fine-.08)*4.5)*(1-oxide)
     const oil=sat((runoff*.72-grit+.02)*3)
     const level=201+grain*55+fine*40+flood*64+scuff*32-oil*33
     R=level*(.968-.13*oxide);G=level*(.992-.51*oxide);B=level*(1.02-.69*oxide)
     h=.48+grain*.05+grit*.23-fine*.063-oxide*.108+rain*.046
     rough=.77-.265*scuff+.23*oxide+.12*rain-.18*oil;metal=1-.94*oxide
   }else if(kind==='roller'){
     const patina=sat((flood+.46*runoff+.32*grit-.137)*6.3)
     const worn=sat((grit+.39*flood+.39*fine-.09)*4.6)
     const rust=sat((-flood+.55*grit+.36*fine-.158)*6)
     const stria=n(u,v,4,512)*.6+n(u,v,16,256)*.4
     const l=204+flood*51+grit*70+stria*43+fine*72+worn*56-rust*54
     R=l*(1-.77*patina)+31*rust;G=l*(1-.19*patina)-53*rust;B=l*(1-.04*patina)-76*rust
     h=.5+grit*.22+stria*.073+fine*.125+patina*.09-rust*.128
     rough=.71+.12*stria+.14*fine+.37*patina+.45*rust-worn*.28
     metal=1-.87*Math.max(patina,rust)
   }else if(kind==='sawn'){
     const line=wrap(v*12),board=(v*12)|0
     const w=n(u,v,4,8)*.32+n(u,v,8,32)*.13+n(u,v,4,64)*.09
     const g=wave(v*88+w*5+.16*wave(3*u))*9+wave(v*189+8*w)*10+wave(v*398+w*16)*6
     const pore=n(u,v,32,1024)*63+n(u,v,16,256)*34
     const sep=sat(Math.min(line,1-line)*53+.79*fine)
     const knotx=wrap(u+board*.59)-.5,knoty=line-.43-a[board]*.6
     const knot=Math.hypot(knotx*20,knoty*3.6)
     const l=(190+g+pore+71*flood+46*fine+74*a[board]-(knot<1?(1-knot)*(100+43*wave(knot*4)):0))*(.36+.64*sep)
     R=l;G=l*.96;B=l*(.92+.11*grit)
     h=.31+.27*sep+g*.0022+pore*.0023+fine*.09;rough=.72+grit*.31+.2*(1-sep)
   }else{
     const y=v*16,x=u*16+.38*(Math.floor(y)%2),s=wave(x)
     const l=(188+flood*73+grit*64+36*a[1000+Math.floor(y)*17+Math.floor(x)]+33*s+32*wrap(y))*sat(wrap(y)*16+.33)
     R=l;G=l*.95;B=l*.88;h=.42+s*.21+wrap(y)*.18+grit*.13;rough=.87+grit*.17
   }
   let d=color.data,b=relief.data;d[k]=R;d[k+1]=G;d[k+2]=B;d[k+3]=255;b[k]=255*h;b[k+1]=255*rough;b[k+2]=255*metal;b[k+3]=255
 }
 col.putImageData(color,0,0);rel.putImageData(relief,0,0)
 if(kind==='roller'||kind==='ferrous')for(let i=0;i<1700;i++){
  const x=random()*N,y=random()*N,l=3+random()**4*64,v=(random()-.5)*.63
  for(const ctx of [col,rel]){
   ctx.strokeStyle=ctx===rel?'#40388087':i%3?'#f8deb259':'#1d0e094a'
   ctx.lineWidth=i%4?.54:1.3;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+l,y+v*l);ctx.stroke()
  }
 }
 // Derive independent tangent normals from the finished tile, including
 // the fine scratches, with periodic edge samples. v increases upwards.
 const bytes=rel.getImageData(0,0,N,N).data
 const normal=make(),pix=normal.createImageData(N,N),buf=pix.data
 const H=(x,y)=>bytes[4*((x+N)%N+((y+N)%N)*N)]/255
 const gain=kind==='mason'?2.9:kind==='causeway'?2.25:kind==='sawn'?1.8:1.03
 for(let y=0;y<N;y++)for(let x=0;x<N;x++){
  const k=4*(y*N+x)
  const u=gain*(H(x-1,y)-H(x+1,y)),v=gain*(H(x,y+1)-H(x,y-1)),m=127/Math.sqrt(1+u*u+v*v)
  buf[k]=128+u*m;buf[k+1]=128+v*m;buf[k+2]=128+m;buf[k+3]=255
 }
 normal.putImageData(pix,0,0)
 for(const [ctx,name,quality] of [[col,kind,84],[rel,kind+'H',88],[normal,kind+'N',80]]){
   const bytes=ctx.canvas.toBuffer('image/webp',quality)
   writeFileSync(new URL(name+'.webp',dir),bytes)
   console.log(name,bytes.length)
 }
}
