// R7 · 周之之定妆。按原图坐标逆向采样，调用一次完成一组调节。
;(()=>{
 const faces = [
   // 300 × 300 chart. Eyes, nose, lips, chin, mouth width and cheek limits.
   [126,114,175,120,148,153,145,169,146,201,42,94,205],
   [96,124,134,121,110,162,117,184,129,220,30,91,196],
   [115,133,171,133,143,174,142,196,144,230,41,83,204]
 ]
 const bodies = [
   // 250 × 500 full. Eye centre, pupil span, chin, shoulder, torso x, waist.
   // 300 × 300 half. Eye centre, chin and waist on the cropped portrait.
   [125,49,21,80,100,125,160,149,57,91,172],
   [131,58,23,87,112,130,214,158,64,96,253],
   [127,60,21,91,121,127,210,153,70,105,244]
 ]
 const limit=x=>Math.max(-1,Math.min(1,Number(x)||0))
 function controls(world,view,values,width,height){
   const nodes=[],body=bodies[world],portrait=view==='face',half=view==='half'
   const v=k=>limit(values[k])
   let sx=width/300,sy=height/300
   // Compact-support C1 radial fields. No straight-line seams at the influence boundary.
   function add(x,y,rx,ry,tx=0,ty=0,ax=0,ay=0){
     if(tx||ty||ax||ay)nodes.push([x*sx,y*sy,rx*sx,ry*sy,tx*sx,ty*sy,ax,ay])
   }
   let face=faces[world]
   if(!portrait){
     const [x,y,e,c,s,mid,t,xh,yh,ch,th]=body
     const mx=half?xh:x,my=half?yh:y,mw=half?e*1.19:e,mc=half?ch:c
     const f=mc-my
     face=[mx-.5*mw,my,mx+.5*mw,my,mx,my+f*.41,mx,my+f*.65,mx,mc,mw*.74,mx-mw*1.03,mx+mw*1.03]
     sx=width/(half?300:250);sy=height/(half?300:500)
     const waist=half?th:t,tors=half?xh+1.19*(mid-x):mid
     const shoulder=half?yh+(th-yh)*(s-y)/(t-y):s
     const a=half?1.19:1
     for(const side of [-1,1]){
       add(tors+side*60*a,shoulder+11*a,55*a,50*a,-side*5.6*a*v('shoulder'))
       add(tors+side*47*a,waist,54*a,76*a,-side*4.8*a*v('waist'))
     }
     const span=waist-shoulder,centre=shoulder+.50*span
     for(const side of [-1,1]){
       add(tors+side*67*a,centre,30*a,span*.70,0,0,-.145*v('arm'))
       if(!half)add(tors+side*29,waist+(394-waist)*.54,40,85,0,0,-.12*v('thigh'))
     }
     add(tors,waist,220*a,Math.min(105,waist-shoulder+28)*a,0,9*a*v('rise'))
     if(!half){
       // Fixed shoe soles and backdrop. Height is absorbed by the ribcage and legs,
       // never by stretching the face. The extra border at the crown is preserved.
       add(tors,264,300,192,0,11*v('leg'))
       add(tors,72,620,378,0,8.3*v('height'))
     }
   }
   const [lx,ly,rx,ry,nx,ny,mx,my,cx,cy,mw,L,R]=face
   const d=rx-lx,h=cy-(ly+ry)/2,b=R-L
   add(cx,cy,b*.48,h*.39,0,-h*.053*v('chin'))
   add(cx,cy-.11*h,b*.91,h*.94,0,h*.063*v('shortFace'))
   add((lx+rx)*.5,ly-.38*h,b*.56,h*.34,0,-h*.041*v('hairline'))
   add(mx,my,mw*1.1,h*.245,0,h*.026*v('philtrum'),0,-.165*v('lip'))
   add(nx,ny,d*.60,h*.25,0,h*.028*v('noseLength'))
   for(const side of [-1,1]){
     const right=side>0,ex=right?rx:lx,ey=right?ry:ly
     const edge=right?R:L
     add(edge,ny,b*.34,h*.88,-side*b*.040*v('faceWidth'))
     add(edge*.75+cx*.25,cy-.23*h,b*.32,h*.42,-side*b*.034*v('jaw'))
     add(ex,ey,d*.51,h*.204,-side*d*.029*v('eyeSpace'),0,-.125*v('eyeSize'),-.155*v('eyeSize'))
     add(ex,ey-h*.177,d*.5,h*.14,0,h*.031*v('brow'))
     add(ex+side*d*.20,ey-h*.155,d*.29,h*.155,0,h*.022*v('browTilt'))
     add(ex+side*d*.20,ey,d*.245,h*.14,0,h*.014*v('eyeTilt'))
     add(mx+side*mw*.6,my,mw*.7,h*.23,0,h*.034*v('smile'))
   }
   add(nx,ny,d*.59,h*.24,0,0,-.235*v('nose'))
   add(mx,my,mw*1.06,h*.26,0,0,-.155*v('mouth'))
   return nodes
 }
 // Evaluate fields on a dense 2 px lattice and interpolate backwards. This avoids
 // WebGL dependency, forward-splat holes, repeated JPEG encoding and CSS scaling.
 const cache=new WeakMap()
 function retouch(img,canvas,id,world,view,values={}){
   if(!(id===0||id==='0')||!['face','half','full'].includes(view))return false
   if(![0,1,2,'0','1','2'].includes(world))return false
   const w=img.naturalWidth||img.width,h=img.naturalHeight||img.height
   if(!(w&&h))return false
   if(canvas.width!==w)canvas.width=w
   if(canvas.height!==h)canvas.height=h
   const ctx=canvas.getContext('2d',{willReadFrequently:true})
   const nodes=controls(world,view,values,w,h),src=img.currentSrc||img.src
   const stamp=[world,view,img.dataset?.revision].join(':')
   let state=cache.get(canvas)
   const stride=Math.ceil(w/2)+1,length=stride*(Math.ceil(h/2)+1)
   if(!state||state.stamp!==stamp||state.img!==img||state.src!==src||state.w!==w||state.h!==h){
     ctx.clearRect(0,0,w,h);ctx.drawImage(img,0,0)
     // Premultiply the matte once. Transparent hair boundaries must not pick up
     // colour from the empty pixels on either side of a cutout.
     const original=ctx.getImageData(0,0,w,h)
     const rgba=original.data.slice()
     for(let k=0;k<rgba.length;k+=4)if(rgba[k+3]!==255){
       const alpha=rgba[k+3]/255
       rgba[k]*=alpha;rgba[k+1]*=alpha;rgba[k+2]*=alpha
     }
     state={img,src,w,h,stamp,original,premultiplied:new Uint32Array(rgba.buffer),output:ctx.createImageData(w,h),
       X:new Float32Array(length),Y:new Float32Array(length)}
     cache.set(canvas,state)
   }
   const {original,output,X,Y}=state
   if(!nodes.length){state.previous=null;ctx.putImageData(original,0,0);return false}
   // Recompute pixels only inside changed controls. The output is never sampled
   // as input. Overlapping controls and undo use the same inverse map as export.
   const active=new Map(nodes.map(n=>[n.join(':'),n]))
   const prev=state.previous||new Map()
   const changed=[...prev].filter(([k])=>!active.has(k))
     .concat([...active].filter(([k])=>!prev.has(k))).map(entry=>entry[1])
   if(!state.previous)output.data.set(original.data)
   state.previous=active
   if(!changed.length){ctx.putImageData(output,0,0);return true}
   X.fill(0);Y.fill(0)
   let x0=w,y0=h,x1=0,y1=0
   for(const [x,y,rx,ry] of changed){
     x0=Math.min(x0,Math.max(0,Math.floor((x-rx)/2)*2));x1=Math.max(x1,Math.ceil((x+rx)/2)*2)
     y0=Math.min(y0,Math.max(0,Math.floor((y-ry)/2)*2));y1=Math.max(y1,Math.ceil((y+ry)/2)*2)
   }
   for(const [x,y,rx,ry,tx,ty,ax,ay] of nodes){
     const l=Math.max(0,Math.floor((x-rx)/2)),r=Math.min(stride-1,Math.ceil((x+rx)/2))
     const a=Math.max(0,Math.floor((y-ry)/2)),b=Math.min(Math.ceil(h/2),Math.ceil((y+ry)/2))
     for(let j=a;j<=b;j++){
       const dy=j*2-y,k=1-dy*dy/(ry*ry)
       if(k<=0)continue
       for(let i=l,t=j*stride+l;i<=r;i++,t++){
         const dx=i*2-x,p=k-dx*dx/(rx*rx)
         if(p>0){X[t]+=(tx+dx*ax)*p*p;Y[t]+=(ty+dy*ay)*p*p}
       }
     }
   }
   const input=state.premultiplied,dest=output.data
   const pixels=new Uint32Array(dest.buffer)
   const sourcePixels=new Uint32Array(original.data.buffer)
   x1=Math.min(x1,w);y1=Math.min(y1,h)
   for(let y=y0;y<y1;y++){
     const start=(y>>1)*stride,next=start+(y&1)*stride
     for(let x=x0,t=y*w+x0;x<x1;x++,t++){
       const u=start+(x>>1),z=next+(x>>1),p=x&1
       const dx=(X[u]+X[z]+X[u+p]+X[z+p])*.25,dy=(Y[u]+Y[z]+Y[u+p]+Y[z+p])*.25
       if(dx===0&&dy===0){pixels[t]=sourcePixels[t];continue}
       const xx=Math.max(0,Math.min(w-1.00001,x+dx)),yy=Math.max(0,Math.min(h-1.00001,y+dy))
       // Fixed-point bilinear weights total exactly 256. Pack alternate
       // channels into one operation; the upper byte stores the carry.
       const i=xx|0,j=yy|0,ix=((xx-i)*256+.5)|0,iy=((yy-j)*256+.5)|0,o=j*w+i
       const d=(ix*iy+128)>>8,b=ix-d,c=iy-d,a=256-b-c-d
       const A=input[o],B=input[o+1],C=input[o+w],D=input[o+w+1],M=0x00ff00ff,H=0x00800080
       const lo=(((A&M)*a+(B&M)*b+(C&M)*c+(D&M)*d+H)>>>8)&M
       const hi=(((A>>>8)&M)*a+((B>>>8)&M)*b+((C>>>8)&M)*c+((D>>>8)&M)*d+H)&0xff00ff00
       pixels[t]=lo|hi
       const k=t*4,alpha=dest[k+3]
       if(alpha!==255&&alpha!==0){
         const gain=255/alpha
         dest[k]*=gain;dest[k+1]*=gain;dest[k+2]*=gain
       }
     }
   }
   ctx.putImageData(output,0,0)
   return true
 }
 window.editPhoto=retouch
})();
