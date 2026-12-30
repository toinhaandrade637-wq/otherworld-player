// Conservative lateral radius corrections (mm), in the unscaled head rig.
// Fit from anterior silhouettes, not ear-to-ear widths. Eye landmarks,
// chin tip, hairline and the entire upper temple remain on the same rig.
// Values were reduced where strands, near-profile photos or pixels limit
// precision. The first face was already inside a one-pixel tolerance.
const radial = [
 // malar, mandibular
 [0,0],[-.86,-1.07],[-2.15,-2.58],[-1.92,-2.46],
 [-2.58,-3.86],[-.38,-1.19],[-.24,-.38],[-1.53,-2.65]
]
function fade(t){
 t=Math.min(1,Math.max(0,t))
 return t*t*t*(t*(6*t-15)+10)
}
export function portraitFit(id,y){
 const v=-y
 if(v<=18||v>=109||id===0)return 0
 const [malar,angle]=radial[id]
 const gain=malar+(angle-malar)*fade((v-45)/36)
 return gain*fade((v-18)/39)*fade((109-v)/28)
}
