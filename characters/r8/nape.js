// Head-local, millimetre controls. These do not depend on screen space,
// portrait camera yaw or lighting. Keep the cap, ornaments and swinging
// lengths on their own pivots. Do this once, before the optional silk LOD.
const napeDone=new WeakSet()
function napeEase(a,b,x){
 const t=Math.max(0,Math.min(1,(x-a)/(b-a)))
 return t*t*(3-2*t)
}
// Renew the actual centre tangent on each two-vertex shaft. Preserve the
// custom artist normals across UV cuts and the pre-existing pigment data.
function napeAxis(g){
 const d=g.attributes.shaftDir
 if(!d)return
 const p=g.attributes.position.array,ix=g.index.array
 for(let j=0;j<ix.length;){
  const first=ix[j];let last=first
  if(ix[j+1]!==first+2)return
  do{last+=2;j+=6}while(j<ix.length&&ix[j]===last)
  for(let k=first;k<=last;k+=2){
   const a=3*Math.max(first,k-2),b=3*Math.min(last,k+2)
   const x=p[b]+p[b+3]-p[a]-p[a+3],y=p[b+1]+p[b+4]-p[a+1]-p[a+4],z=p[b+2]+p[b+5]-p[a+2]-p[a+5]
   const inv=1/(Math.sqrt(x*x+y*y+z*z)||1)
   d.setXYZ(k,x*inv,y*inv,z*inv);d.setXYZ(k+1,x*inv,y*inv,z*inv)
  }
 }
 d.needsUpdate=true
}
// Break the silhouette along an entire shaft. The scalar offsets are
// identical on each pair of edge vertices, so the texture and the comb
// stay in register. Keep the guide anchored at its root and at low ties.
function relaxSilk(g,id,ep,tail,loose,fine){
 const p=g.attributes.position.array,rgb=g.attributes.color.array,ix=g.index.array
 const e=napeEase,s=Math.sin,abs=Math.abs
 for(let j=0;j<ix.length;){
  const root=ix[j];let k=root
  if(ix[j+1]!==root+2)break
  do{k+=2;j+=6}while(j<ix.length&&ix[j]===k)
  const phase=root*1.735+id*1.85
  const phase2=s(root*3.284+1.742)
  const cool=id===6&&rgb[root*3]>.045
  const fringe=id===2&&p[k*3+2]>.061&&p[k*3+1]>-.012
  const weight=fine?1:loose?.62:.25
  const strength=.55+.45*s(root*7.12)
  // Vary the entire fibre, not the individual vertices. Keep the grey
  // strands separated from the dark hair without glowing like wire.
  const sheen=(id===1||id===2)&&loose?1.25:1
  const shade=(cool?.61:sheen)*(1+(loose||fine?.53:.24)*phase2)
  for(let u=root;u<=k;u+=2){
   const i=u*3,t=(u-root)/(k-root)
   const x=p[i]*1000,y=p[i+1]*1000,z=p[i+2]*1000,h=abs(x)
   const arc=s(3.14159*t)
   const curl=s(phase+t*6.2+.83*s(t*7+phase2))
   let dx=0,dy=0,dz=0
   if(tail){
    const body=e(-4,-140,y)*e(-430,-330,y)
    const drift=(id===1?10.9:id===2?8.7:4)*body*weight
    dx+=drift*(.71*s(.033*y+phase)+.4*s(.055*y+phase2*6))
    dz+=drift*.89*s(.032*y+phase+1.6)
    if(id===1&&ep===0){
     const side=e(20,-45,y)*e(-152,-84,y)*e(53,76,h)
     dz+=side*(2.8+weight*7*s(phase+t*4))
     // The floating long lengths are outside the original cap fit.
     // Use the tilted sweatband ellipse instead of trimming at a plane.
     const a=Math.atan2(x,z+17),v=16+31*Math.cos(a)+5.8*s(a+.4)
     const r=Math.hypot(x/85,(z+17)/99)
     const inside=e(v-43,v-14,y)*Math.min(0,1/(r||1)-1)
     dx+=inside*x;dz+=inside*(z+17)
    }
   }else if(id===6){
    const lift=e(65,91,y)*e(31,6,h)*(1-e(.012,.15,t))
    dy-=lift*4.3;dz-=lift*.035*z
    // Sweep the exposed high tips into one smooth arc. At the parting
    // the short grey guides should come from inside the dark layer.
    const v=(y-20)/118.6,w=(z+9)/103
    const envelope=Math.hypot(x/96,v,w)
    const roll=e(51,90,y)*e(68,32,h)*Math.min(0,1/(envelope||1)-1)
    dy+=roll*(y-20)
    dz+=roll*(z+9)
    const baby=e(40,64,z)*e(26,43,y)*e(77,57,y)*e(10,36,h)
    dy+=baby*(2.7*phase2-1.9)
    dz+=baby*2.6
    const crown=e(50,88,y)*e(144,123,y)
    const lateral=(1.4+2.9*strength)*weight*arc
    dy+=crown*curl*lateral
    dz+=crown*lateral*phase2
    if(y<28&&z<0){
     const low=e(29,-29,y)*e(29,52,h)
     dy+=low*(9+6*phase2);dz-=low*(11+5*phase2)
     // Tuck the undercut ends into the low tie, following the mastoid
     // rather than terminating vertically on the exposed neck.
     if(p[3*k+2]<-.021&&abs(p[3*k])>.026){
      const taper=e(10,-28,y)*e(-12,-37,z)*e(-116,-76,z)*e(.13,.98,t)
      dz-=taper*(14+3*phase2)
      dy+=taper*(5+2*phase2)
      dx-=Math.sign(x)*taper*3.4
     }
    }
   }else if(id===5){
    const edge=e(0,18,y)*e(93,74,y)*e(43,62,h)*e(-58,-23,z)*e(66,40,z)
    dx+=Math.sign(x)*edge*(3.1+2.2*weight*phase2)
    dz+=edge*weight*curl*4.3
    dy+=edge*weight*phase2*3.8
    const side=e(-42,-19,y)*e(34,9,y)*e(48,64,h)*e(5,17,z)*e(55,31,z)
    dy+=side*(3.1+6.4*phase2)
    dz-=side*(.9+2.1*phase2)
   }else{
    if(id===2&&p[k*3+1]<-.026&&p[k*3+2]>.014){
     // Split the two face-framing locks at the jaw, without disturbing
     // either the fringe's lowest row or the long tied sections.
     const cheek=e(36,-3,y)*e(14,35,z)*e(43,60,h)
     dz+=cheek*(weight*4.5*phase2+1.5*curl)
     dy+=cheek*e(-16,-74,y)*(9.4+4.7*phase2)
     dx+=Math.sign(x)*cheek*weight*(1.8+2.8*phase2)
    }
    const cover=e(35,72,y)*e(144,118,y)
    const bulge=cover*weight*arc*(1.6+strength*4.7)
    dx+=bulge*curl;dy+=bulge*.62*phase2;dz+=bulge*.69*s(phase+5*t)
    if(fringe){
     const tip=e(57,13,y)
     dx+=tip*(1.95*curl+1.55*phase2)
     dy+=tip*(2.6+phase2*(fine?4.2:2.9))
    }
   }
   for(let q=i;q<=i+3;q+=3){
    p[q]+=dx*.001;p[q+1]+=dy*.001;p[q+2]+=dz*.001
    rgb[q]*=shade;rgb[q+1]*=shade;rgb[q+2]*=shade
   }
  }
 }
 g.attributes.color.needsUpdate=true
}
export function fitNape(hair,c){
 if(!hair||napeDone.has(hair))return
 const id=c.id,e=napeEase
 // The uniform/forest meshes have different cuts. Apply only the studio
 // calibration to the daily, house and retro versions of those guides.
 const ep=c.episode
 if(id!==0&&ep!==0&&ep!==1&&ep!==2)return
 if(id===4&&ep===2)return
 napeDone.add(hair)
 const layers=[...hair.children]
 if(id===1||id===2||id===6)hair.traverse(m=>{
  if(m.isMesh&&/^(Lengths|Flyaways|Edges)$/.test(m.name))layers.push(m)
 })
 for(const m of layers){
  if(!m.isMesh||!/^(枕骨与鬓角|底层发束|表层发束|碎发|Hairline|Lengths|Flyaways|Edges|Locks|Wisps|Filaments)$/.test(m.name))continue
  const g=m.geometry,p=g.attributes.position
  const scalp=m.name==='枕骨与鬓角'||m.name==='Hairline'
  const tail=/^(Lengths|Flyaways|Edges)$/.test(m.name)
  let stop=0,cheek=false,overShoulder=false,cursor=0
  for(let i=0;i<p.count;i++){
   if(id===2&&!scalp&&i>=stop){
    // Untangle entire guides. Centring a warp on a specific cheek
    // vertex would also pull the fringe forward in a close profile.
    const ix=g.index.array
    let j=cursor
    if(ix[j]!==i||ix[j+1]!==i+2)break
    let k=i
    do{k+=2;j+=6}while(j<ix.length&&ix[j]===k)
    stop=k+2
    cursor=j
    overShoulder=tail&&p.getZ(k)>0
    cheek=!tail&&p.getY(k)<-.034&&p.getZ(k)>.026
   }
   const x=p.getX(i)*1000,y=p.getY(i)*1000,z=p.getZ(i)*1000,u=Math.abs(x)
   if(y>95||y< -245)continue
   let dx=0,dy=0,dz=0
   if(id===0){
    // The occiput should curve into a short neck-hugging tail below the
    // ear, not finish in a straight diagonal. Avoid shrinking the skull.
    const arc=e(90,19,y)*e(-63,-26,y)*e(-56,-111,z)
    dz+=(scalp?1.2:3.6)*arc
    const lower=e(-9,-59,y)*e(-13,-57,z)
    const central=e(-112,-78,z)*e(-10,-61,z)
    dy-=lower*(5.2+central*13.7)*e(-104,-74,y)
    dz-=lower*e(-102,-70,z)*e(-26,-68,z)*(7+1.2*Math.sin(.18*x))
    // Flow down behind the helix. The upper border stays on the head,
    // tail tips follow the narrower neck instead of dangling outward.
    const edge=e(16,-28,y)*e(-93,-60,y)*e(-11,-34,z)*e(-96,-59,z)*e(18,53,u)
    dz+=edge*8
    dy-=edge*(9.7+2.4*Math.sin(.21*x+.11*z))
    dx-=edge*Math.sign(x)*e(-15,-55,y)*4.8
    if(!scalp){
     const temple=e(35,-5,y)*e(-52,-16,y)*e(42,69,u)*e(0,14,z)*e(54,31,z)
     const peak=e(20,6,Math.abs(z-18))
     // Leave a few uneven tips in the transition over the tragus, while
     // the denser sideburn stays short and close to the temple.
     const variation=e(21,-4,y)*e(-45,-17,y)*e(47,67,u)*e(-4,6,z)*e(54,33,z)
     const drift=Math.sin(.41*x+.22*z)+.52*Math.sin(.82*z-.12*x)
     dz+=variation*(1.8*drift-1.3)
     dy+=variation*(1.9*drift+2*peak+(m.name==='底层发束'?4:-1.4))
     dz-=temple*(3.5+e(25,43,z)*4.6)
     dy+=temple*(4.3-8.5*peak+1.5*Math.sin(.32*z+.22*x))
    }
   }else if(id===2){
    if(tail){
     // Preserve the attachment at the tie and the original resting
     // position on the shirt. Keep the broad front group behind the ear.
     if(overShoulder&&ep===2){
      // In the retro cut the braided sections end at the low ribbon.
      // Preserve this knot and the rest of the length below the shoulder.
      dz-=21*e(-50,-103,y)*e(-184,-116,y)
     }else if(overShoulder&&ep===0){
      const w=e(52,-57,y)*e(-227,-109,y)
      dz-=w*(50+10*e(-23,-95,y))
     }
    }else if(cheek){
     const cheek=e(54,-7,y)
     dz-=cheek*(34+3*e(-28,-76,y)+.24*(z-80))
     dx+=Math.sign(x)*cheek*.72*Math.max(0,77-u)*e(-130,-64,y)
     dy+=cheek*e(-13,-86,y)*10
     if(ep===1){
      // The headband tucks the denser face framing section back to
      // the temple. Keep only a narrow strand below the ear.
      dz+=cheek*(31-(z+dz))*.67
      dx+=Math.sign(x)*cheek*(72-(u+Math.sign(x)*dx))*.55
      dy+=cheek*e(8,-78,y)*19
     }
    }else{
     const ear=e(38,3,y)*e(-45,-13,y)*e(-35,-5,z)*e(23,1,z)
     dy+=ear*5
     if(scalp){
      const root=e(8,18,y)*e(56,30,y)*e(-52,-24,z)*e(32,12,z)
      dx+=Math.sign(x)*root*5.8
      const edge=e(17,22,Math.floor(i/149))
      dy-=root*edge*3.2
      // Follow the skull around the upper temple. The sparse side part
      // on the braided variant used to reveal a narrow wedge of skin.
      const temple=e(25,48,u)*e(80,63,u)*e(27,47,y)*e(90,74,y)*e(30,52,z)
      dx+=Math.sign(x)*temple*6.4
      dz+=temple*5.6
      dy-=temple*edge*6.2
     }
    }
   }else if(id===1||id===6){
    if(tail)continue
    if(scalp&&id===6){
     const seam=e(35,67,z)*e(40,10,u)*e(41,72,y)*e(96,83,y)
     dz+=seam*4.1
     dy-=seam*3
    }
    const w=e(52,1,y)*e(-184,-131,y)*e(36,74,z)*e(24,49,u)
    dz-=w*(id===6?21:9)
    dx+=Math.sign(x)*w*.71*Math.max(0,74-u)*e(-134,-80,y)
   }else if(id===4){
    // Keep the curled ends clear of the earlobe under the cap.
    const ear=e(20,-6,y)*e(-72,-37,y)*e(-40,-15,z)*e(27,9,z)
    dx-=Math.sign(x)*ear*19*e(11,-8,y)
    dy+=ear*12
    dz-=ear*3
    dz+=e(-70,-119,z)*e(-26,-92,y)*14
   }else{
    // Short layers at the helix. Do not touch the longer wolf cut ends.
    const under=e(33,11,y)*e(-65,-33,y)*e(-4,-28,z)*e(-82,-49,z)*e(34,64,u)
    dy-=under*(id===3?7:10)
    dz+=under*(id===3?2.7:4.1)
    const crown=e(95,32,y)*e(-60,-16,y)*e(-78,-117,z)
    if(!scalp)dz+=crown*(id===3?4.1:2.6)
    if(id===3){
     // Recess the temples, leave a sweep over the forehead but let the
     // eyelid open free of the fringe. Reduce the hook above the collar.
     const brow=e(30,85,z)*e(49,9,y)*e(-39,-8,y)
     dy+=brow*(10+5*e(12,44,u)+(ep===2?1.7:0))
     dz-=brow*2
     const small=e(2,28,z)*e(83,52,z)*e(35,3,y)*e(-48,-29,y)*e(43,65,u)
     dz-=small*6
     dy+=small*3
     dz+=e(-89,-141,z)*e(-35,-88,y)*30
     // Set the overextended ends closer to the neck. This also reduces
     // the angular kicks of the exterior curves on the lower hair LOD.
     const fall=e(-32,-77,y)*e(-34,-60,z)
     dx-=Math.sign(x)*fall*e(47,89,u)*9.5
     dy-=fall*e(65,90,u)*3.2
     if(scalp)dx+=Math.sign(x)*e(14,24,y)*e(54,37,y)*e(-61,-38,z)*e(25,-4,z)*4.6
    }
    if(id===5||id===7){
     // Let the root follow the lower curve into the neck, leaving
     // the irregular tips to finish over it. Neither alpha cards nor
     // the software approximation alone can fill this transition.
     if(scalp){
      if(id===5){
       const recede=e(12,26,y)*e(74,60,y)*e(40,64,u)*e(-58,-12,z)*e(65,40,z)
       dx-=Math.sign(x)*recede*4.7
      }
      const fade=e(17,22,Math.floor(i/149))
      const fill=fade*e(0,-36,z)*e(25,-11,y)
      dx+=Math.sign(x)*e(0,31,u)*fill*3.8
      dz-=fill*5
      dy-=fill*(id===5?9:7)
      // Roll the edge of the cropped underlayer into the neck. Let the
      // hairs below follow the curved profile instead of a blunt shelf.
      const roll=e(20,23,Math.floor(i/149))*e(-20,-46,z)*e(-5,-31,y)*(id===7?.18:.38)
      dz+=roll*5.1
      dx-=roll*Math.sign(x)*e(0,32,u)*3.7
      dy+=roll*(4.5+4.9*Math.sin(.51*x+.18*z))
      if(id===7){
       // Extend the undercut beneath the asymmetric temple sweep. Use
       // grid azimuth rather than world direction to keep it at the part.
       const col=74-Math.abs(i%149-74),side=x<0?1:.51*e(37,58,y)
       const seat=e(42,48,col)*e(64,56,col)*e(15,21,Math.floor(i/149))*side
       dx+=Math.sign(x)*seat*8.1
       dz+=seat*(9.7+3.7*e(47,52,col))
       dy-=seat*e(17,23,Math.floor(i/149))*(22.8-15*e(52,58,col))
      }
      dx+=Math.sign(x)*e(15,34,y)*e(65,49,y)*e(-22,7,z)*e(48,31,z)*e(44,64,u)*4.2
     }
     if(!scalp){
      const end=e(-8,-54,y)*e(-17,-47,z)*e(-106,-82,z)
      const irregular=1.9*Math.sin(.29*x+.21*z)+1.3*Math.cos(.37*x-.17*z)
      dy-=end*((m.name==='Locks'?6.2:8.3)+irregular)
      dz+=end*3.7
      dx-=Math.sign(x)*end*e(0,37,u)*3.8
     }
     const tip=e(25,-8,y)*e(-52,-26,y)*e(55,73,u)*e(6,18,z)*e(49,30,z)
     dy-=tip*(id===5?6.2:2.8)
     dz-=tip*3.2
    }
   }
   if(dx||dy||dz)p.setXYZ(i,.001*(x+dx),.001*(y+dy),.001*(z+dz))
  }
  if(!scalp&&(id===1||id===2||id===5||id===6)){
   relaxSilk(g,id,ep,tail,/^(Wisps|Edges)$/.test(m.name),/^(Filaments|Flyaways)$/.test(m.name))
  }
  if(!scalp&&(id===3||id===1&&tail&&ep===0)){
   // Relax the centreline only, so there is no loss of ribbon thickness.
   // Keep roots and ends anchored, with a separate bound for each shaft.
   const a=p.array,ix=g.index.array
   for(let j=0;j<ix.length;){
    const first=ix[j];let k=first
    if(ix[j+1]!==first+2)break
    do{k+=2;j+=6}while(j<ix.length&&ix[j]===k)
    if(a[3*k+1]>-.032||a[3*k+2]>-.020)continue
    for(let pass=0;pass<2;pass++)for(let q=3*first+6;q<3*k;q+=6){
     const t=id===1?.093*e(11,-32,a[q+1]*1000)*e(-158,-96,a[q+1]*1000):.14*e(-29,-67,a[q+1]*1000)
     for(let d=q;d<q+3;d++){
      const delta=t*(a[d-6]+a[d-3]+a[d+6]+a[d+9]-2*(a[d]+a[d+3]))
      a[d]+=delta;a[d+3]+=delta
     }
    }
   }
  }
  p.needsUpdate=true;g.boundingSphere=null;g.boundingBox=null
  napeAxis(g)
 }
}
