import {heroLandmarks,identityProfileDelta} from './landmarks.js'
// In head millimetres, +z is anterior. The side contour is sourced from the
// same identity landmark record used by the front and 45 degree fit. Keeping
// one source prevents the face mesh and side profile from drifting apart.
const profiles=heroLandmarks.map(({side})=>[
 side.radix[0],side.radix[1],side.pronasale[0],side.subnasale[0],
 side.upperLip[0],side.lowerLip[0],side.labiomental[0],side.pogonion[0]
])
const {abs,min,max,exp}=Math
const bell=q=>exp(-q*q)
const smooth=t=>t<=0?0:t>=1?1:t*t*(3-2*t)
// Shape-preserving tangents keep the nostril return and vermilion border
// distinct. Catmull-Rom overshoots the narrow interval under the columella.
function interpolator(knots){
 const slopes=knots.slice(1).map(([y,z],i)=>(z-knots[i][1])/(y-knots[i][0]))
 const d=knots.map((_,i)=>{
  const a=slopes[i-1],b=slopes[i]
  if(i===0)return b
  if(i===knots.length-1)return a
  return a*b<=0?0:2*a*b/(a+b)
 })
 return y=>{
  let i=0
  while(i+2<knots.length && y>knots[i+1][0]) i++
  const [x,z]=knots[i],len=knots[i+1][0]-x,t=min(1,max(0,(y-x)/len))
  return z+(knots[i+1][1]-z)*t*t*(3-2*t)+t*(1-t)*len*(d[i]*(1-t)-d[i+1]*t)
 }
}
// The distance from the orbital line to the mouth differs between
// performers. Move the tissue and its UVs with it, leaving eye rims fixed.
const jawDrop=[0,1.0,3.6,0,.15,.45,1.1,-.32]
export function bite(id){return jawDrop[id]}
export function palate(id,x,y,z,scale){
 const d=-y*scale
 return y-jawDrop[id]/scale*smooth((d-11)/21)*smooth((96-d)/28)*smooth((z-35)/29)
}
// Allocate extra loops at the underside of the chin without changing
// the topology, skin weights or the placement of eye landmarks.
export function facialRow(v){
 const t=v/.052
 if(t<1)v*=t*(2-t)
 return -115+247*(v*.72+.28*v*v)
}
export function sculptProfile(id,scale,my,sm,ex,mw,relief){
 const [root,h,tip,base,upper,lower,crease,chin]=profiles[id]
 const fold=crease+[1.6,1.22,1.35,1.43,1.05,1.25,1.45,.96][id]
 const mouth=-my*scale,end=115*scale
 // Lin Xu and Director Xu both carry a fine lower-face reference. The
 // generic chin knots left a short, flat shelf before the neck return. Keep
 // the endpoint shared with the skull, then inset only the mental arc and
 // widen its final fade so the chin rounds into the throat continuously.
 // The lower profile still held a nearly constant anterior value from the
 // mental point into the throat. That creates the square, mannequin-like
 // chin seen in a strict side view. Pull the return back progressively while
 // keeping the shared endpoint at the skull so the jaw becomes a continuous
 // oval arc instead of a flat shelf.
 const jawInset=[6.40,0,2.80,0,0,0,8.20,0][id]||0
 const jawFade=[4.6,3.8,4.0,3.8,4.0,4.0,5.6,4.0][id]||4
 const profile=interpolator([
  [-36,86.8],[-23,90],[-13,root+2.55],[-4,root+.34],[.5,root],
  [6.5,root+1.5],[.70*h,tip-5.25],[h-4.8,tip-.86],[h-1.4,tip],[h+1.55,tip-.18],[h+3.9,tip-1.56],
  [h+5.9,tip-3.85],[h+8.2,base+2.35],[h+10.9,base],
  [mouth-9,base+.05],[mouth-5.7,upper-.54],[mouth-3.44,upper],
  [mouth-.9,upper-2.23],[mouth+1.22,lower-.33],[mouth+6.96,lower],
  [mouth+9.22,lower-.93],[mouth+13.7,fold+2.25],[mouth+17.65,fold],
  [mouth+22.7,chin+.15-jawInset],[end-16,chin+.75-jawInset],[end-10,chin-.35-.72*jawInset],[end-6,chin-2.45-.55*jawInset],
  [end-3,chin-4.75-.38*jawInset],[end-1.25,chin-7.55-.20*jawInset],[end,58]
 ])
 const seam=id===1?1.32:1
 let lastY,delta=0
 return function surfaceDelta(x,y,front,cs){
  const a=abs(x),b=a-ex
  if(cs<=0||y>32||a>61)return 0
  const d=y<0?-y*scale:-y
  const t=d-mouth
  // Preserve a smooth connection at the pole of the chin and the forehead.
  const contour=smooth((d+32)/14)*smooth((end-d)/jawFade)
  // The side plate is read at grazing incidence in the 90° preview. The
  // generic relief pass was adding a second, stacked muzzle on top of the
  // measured contour. Keep the nose and vermilion readable while reducing
  // that cylindrical projection for the two hero profiles.
  const frontal=contour*smooth(cs/.76)*([.70,.68,.70,.69,.68,.70,.66,.68][id]||.69)
  const sideWeight=.68+.32*smooth(cs/.76)
  if(contour===0)return 0
  if(y!==lastY){lastY=y;delta=profile(d)-front-relief(0,y)+identityProfileDelta(id,d)}
  const alar=bell((d-h-3.7)/6)
  const point=bell((d-h)/8.2)
  const width=12.6+1.13*point+1.9*alar
  const perioral=bell(a/(22.3+4.1*smooth((t-8)/15)))
  const philtrum=bell((a-3.8)/2.65)*bell((t+10)/5.5)
  const threshold=smooth((d-mouth+13)/6)*smooth((mouth+14-d)/6)
  // Turn the lips into the corners rather than displacing a horizontal
  // strip of skin all the way out to the cheeks.
  const q=min(1,a/mw),k=q*q
  const arc=t+sm*k+.52*bell((q-.25)/.16)
  const lipPatch=threshold*(1-k)**2
  const labial=lipPatch*(.63*bell((arc+3.82)/2.68)+1.08*bell((arc-6.96)/3.91)-seam*.83*bell((arc-.15)/1.12))*(id===2?.56:1)
  const alae=1.13*alar*bell((a-12.8)/4.1)-.72*bell((a-17.3)/2.45)*bell((d-h-3.3)/5.8)
  const rim=bell((d-h-6.35-.12*(a-10))/1.64)
  const naris=-1.73*rim*bell((a-9.42)/3.21)+.96*point*bell((a-6.2)/4.75)
  const muscle=1.46*bell((a-13.3)/12.6)*bell((t-24)/10.1)
  const wing=bell((a-8.2)/3)*bell((d-h-1.6)/5.9)
  const upperCheek=1.22*bell((b-11.6)/15.1)*bell((d-17.6)/11.3)
  // Recess the canthi behind the corneal apex and tuck the globe under
  // the orbital rim. The eyelid and iris query the same deformed surface.
  const orbit=bell(b/18)*bell((d+1)/9.1)
  const eye=(1.6*bell(b/7.65)-1.19-.98*bell((b-9.4)/6.8))*orbit
  const brow=1.42*bell((b+3.6)/21)*bell((d+12.5)/6.6)
  // A nasal correction cannot span the full width of the lips.
  // Start the perioral envelope below the underside of the nose.
  const nasal=bell(a/(width-2.24*alar))
  const blend=smooth((d-h-6.8)/11)
  const weight=(1-blend)*nasal+blend*perioral
  // Orbicularis oris wraps laterally. A commissure tucked behind the
  // anterior teeth reads from a profile as well as from the front.
  const corner=bell((a-mw*.93)/6.85)*bell((arc+.47)/5.15)
  const groove=bell((a-mw*.98)/7.7)*bell((arc+.09)/1.25)
  const sideContour=contour*sideWeight*delta*weight
  const jawRetreat=([6.8,4.4,4.8,4.6,5.0,4.9,11.0,5.2][id]||0)*smooth((d-mouth-12)/18)*smooth((end-d)/8)
  return sideContour+frontal*(-1.68*corner-.52*groove+labial+.66*philtrum+alae+naris-.76*wing+muscle+upperCheek+eye+brow-jawRetreat)
 }
}

// A narrow, anatomically bounded fairing pass on the nasal sill. A change
// to the centreline should not emboss a shelf across both maxillae.
// The cheek envelope is treated independently from the skin depth.
export function fairSkin(geometry,id,cols,rows,scale,my){
 const p=geometry.attributes.position,xyz=p.array.slice(),pitch=(cols+1)*3
 const drop=jawDrop[id],h=profiles[id][1]+drop
 for(let j=13;j<rows*.48;j++){
  for(let i=0;i<=cols;i++){
   const n=j*(cols+1)+i,o=n*3,x=xyz[o],d=-xyz[o+1],z=xyz[o+2],a=abs(x)
   // Ease the turn from the angle of the jaw to the anterior pad.
   // Use actual lateral vertex distance rather than a flat jaw plane.
   if(d>34&&a>16&&d<114){
    const t=d/scale
    // Keep the cheek fairing continuous where it returns into the ear and
    // submental plane. The previous d<102 clamp ended on one vertex row and
    // left a visible normal ring in a strict side plate.
    const fairFade=smooth((114-d)/12)
    const under=smooth((54-z)/44)*smooth((t-43)/22)
    const ang=bell((t-76.5)/14.7)
    const support=bell((t-90)/16.5)
    const narrow=[.87,2.41,2.39,1.87,1.45,1.01,1.25,1.36][id]
    const volume=(under*ang*narrow+ang*smooth((a-18)/36)*.45)*fairFade
    const lift=under*ang*1.65*fairFade
    p.setX(n,x-Math.sign(x)*volume*smooth((a-12)/22))
    p.setY(n,-d+lift-.60*support*fairFade*smooth((a-19)/22)*bell((z-32)/24))
   }
   if(z<51||a>41||d<24||d>-my*scale+drop+10)continue
   const mask=smooth((a-4)/11)*smooth((42-a)/14)
   const arc=bell((d-h-9.9-.014*(a-16)**2)/6.2)
   // Lin's side fairing meets the ear-tail on a short diagonal. Fade its
   // influence in and out instead of ending one lateral row as a triangle.
   const fairingTail=id===0?smooth((d-68)/10)*smooth((108-d)/12):1
   const ml=mask*arc*(id===0?.38:1)*fairingTail
   if(ml<.004)continue
   let zsum=0,weight=0
   const width=3.1+2.94*smooth((a-10)/9)
   for(let k=-13;k<=13;k++){
    const ix=o+k*pitch,w=bell((xyz[ix+1]+d)/width)
    zsum+=w*xyz[ix+2];weight+=w
   }
   p.setZ(n,z+(zsum/weight-z)*ml)
  }
 }
 geometry.computeVertexNormals()
}
