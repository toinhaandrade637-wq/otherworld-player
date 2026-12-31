// Per-cast identity targets. Coordinates are head-space millimetres.
// x is lateral, y is vertical in the neutral bind pose, and z is anterior.
// These authored targets are separate from render code so measured reference
// plates can replace them without rewriting the sculpt or camera.
const sideRows = [
  // Lin Xu side plate. Keep the nasal tip rounded and bring the vermilion
  // into the same facial plane as the reference instead of leaving a long
  // generic muzzle between nose and chin.
  // The side plate is deliberately restrained at the oral plane. The wider
  // authored muzzle made the lower third read square in the turntable and
  // forced an abrupt chin-to-neck return. Keep the nose tip rounded while
  // bringing the vermilion and pogonion back onto the measured facial arc.
  {radix:[88.1,36.3],pronasale:[102.0,39],subnasale:[94.2,31.8],upperLip:[93.0,28.7],lowerLip:[92.0,25.4],labiomental:[85.5,20.2],pogonion:[88.5,18]},
  {radix:[89.6,34.1],pronasale:[98.9,37],subnasale:[94.1,30.9],upperLip:[92.4,28.3],lowerLip:[91.2,25.5],labiomental:[84.8,20.5],pogonion:[87.2,18.4]},
  {radix:[89.1,32.85],pronasale:[101.2,37],subnasale:[93.0,30.2],upperLip:[91.8,27.4],lowerLip:[90.4,24.7],labiomental:[84.2,19.5],pogonion:[85.0,17.8]},
  {radix:[89,36],pronasale:[105.8,39],subnasale:[94.7,32],upperLip:[94.1,29],lowerLip:[92,26],labiomental:[83.4,20.7],pogonion:[85,18.5]},
  {radix:[90.1,36.35],pronasale:[108,40],subnasale:[96,33],upperLip:[95,29.8],lowerLip:[93,26.2],labiomental:[84,20.8],pogonion:[86,18.5]},
  {radix:[90.5,36.65],pronasale:[106.3,39.6],subnasale:[95,32.2],upperLip:[94.8,29],lowerLip:[92.4,25.8],labiomental:[83.6,20.4],pogonion:[85.5,18.2]},
  // Director Xu side plate. Keep the nose-to-vermilion interval short and let the chin return forward before the neck, matching the supplied profile instead of the generic recessed jaw.
  // Xu's supplied side plate is a narrow adult oval. Reduce the shared
  // muzzle and mental pad here so the profile does not widen into a square
  // lower face before it meets the neck.
  {radix:[89.7,35],pronasale:[98.6,37.2],subnasale:[93.0,31.0],upperLip:[92.8,27.9],lowerLip:[91.8,25.0],labiomental:[83.5,20],pogonion:[85.2,17.9]},
  {radix:[90.8,38.7],pronasale:[108.6,41.3],subnasale:[96,33.6],upperLip:[95.2,30.6],lowerLip:[93,27],labiomental:[84.6,21.3],pogonion:[86.2,19]}
]
const frontRows = [
  {eyeOuter:[-30.6,3],eyeInner:[-9.7,2],browPeak:[-19,18],noseWing:[-12.8,-31],mouthCorner:[-22.6,-35],chin:[0,-95],earTop:[-52,7],earBottom:[-48,-40],hairline:[0,67]},
  {eyeOuter:[-30.8,3],eyeInner:[-9.7,2],browPeak:[-19,18.5],noseWing:[-13.1,-31],mouthCorner:[-23.8,-32.5],chin:[0,-95],earTop:[-51,7],earBottom:[-48,-40],hairline:[0,67]},
  {eyeOuter:[-31.3,4],eyeInner:[-9.8,3],browPeak:[-19.2,18],noseWing:[-13.4,-31],mouthCorner:[-21.2,-31],chin:[0,-95],earTop:[-52,7],earBottom:[-48,-40],hairline:[0,68]},
  {eyeOuter:[-30.6,2],eyeInner:[-9.7,1],browPeak:[-19,16],noseWing:[-12.8,-34],mouthCorner:[-21.5,-34],chin:[0,-95],earTop:[-52,6],earBottom:[-48,-40],hairline:[0,67]},
  {eyeOuter:[-31.5,4],eyeInner:[-9.9,3],browPeak:[-19.4,17],noseWing:[-13.6,-34],mouthCorner:[-23.5,-34],chin:[0,-96],earTop:[-53,7],earBottom:[-49,-40],hairline:[0,69]},
  {eyeOuter:[-31.5,4],eyeInner:[-9.9,3],browPeak:[-19.3,18],noseWing:[-13.4,-36],mouthCorner:[-22.5,-36],chin:[0,-96],earTop:[-53,8],earBottom:[-49,-40],hairline:[0,68]},
  {eyeOuter:[-30.6,3],eyeInner:[-9.7,2],browPeak:[-19,19],noseWing:[-13,-34],mouthCorner:[-21,-34],chin:[0,-95],earTop:[-52,7],earBottom:[-48,-40],hairline:[0,67]},
  {eyeOuter:[-30.95,3],eyeInner:[-9.8,2],browPeak:[-19,16],noseWing:[-13.2,-37],mouthCorner:[-22.5,-37],chin:[0,-97],earTop:[-53,8],earBottom:[-49,-41],hairline:[0,69]}
]
const camera = {sensorWidth:36,sensorHeight:24,front:{focalLength:85,azimuth:0,scale:1},threeQuarter:{focalLength:85,azimuth:45,scale:1},side:{focalLength:100,azimuth:90,scale:1}}
export const heroLandmarks = sideRows.map((side,id)=>({
 id, schema:'identity-landmarks-v1', units:'mm', camera, side, front:frontRows[id],
 threeQuarter:{...frontRows[id],eyeOuter:[frontRows[id].eyeOuter[0]*.72,frontRows[id].eyeOuter[1]],eyeInner:[frontRows[id].eyeInner[0]*.72,frontRows[id].eyeInner[1]],noseWing:[frontRows[id].noseWing[0]*.72,frontRows[id].noseWing[1]],mouthCorner:[frontRows[id].mouthCorner[0]*.72,frontRows[id].mouthCorner[1]]},
 source:'authored fit targets pending measured scan/photogrammetry replacement',measured:false,referenceIds:[]
}))
export function landmarksFor(id){return heroLandmarks[id]||heroLandmarks[0]}
// Convert the authored front plate into dimensions that the facial builder
// actually consumes. Keeping this adapter here means a later calibrated scan
// can replace frontRows without changing face.js or the animation topology.
export function frontFitFor(id){
 const f=frontRows[id]||frontRows[0]
 const abs=Math.abs
 return {
  eyeOuter:abs(f.eyeOuter[0]),
  eyeInner:abs(f.eyeInner[0]),
  eyeRise:f.eyeOuter[1]-f.eyeInner[1],
  browRise:f.browPeak[1],
  noseWing:abs(f.noseWing[0]),
  noseY:f.noseWing[1],
  mouthHalf:abs(f.mouthCorner[0]),
  mouthY:f.mouthCorner[1],
  chinLength:abs(f.chin[1]),
  earTop:abs(f.earTop[0]),
  earBottom:abs(f.earBottom[0])
 }
}
// Identity deformation field. This is the geometry layer between landmarks
// and the shared topology. Each cast gets a different cranial, cheek, jaw,
// nasal and chin response while keeping the same animation-friendly mesh.
// Values are millimetres in neutral head space and are intentionally smooth
// so the front, 45 degree and side projections remain one continuous surface.
const fieldRows=[
 {temple:1.15,cheek:.35,jaw:-.55,nose:.35,lip:.12,chin:.25,brow:.30},
 {temple:.45,cheek:1.28,jaw:-.85,nose:-.48,lip:-.12,chin:-.55,brow:-.16},
 {temple:-.35,cheek:.58,jaw:-1.25,nose:.22,lip:.35,chin:-.20,brow:.42},
 {temple:.30,cheek:-.22,jaw:.25,nose:.55,lip:.18,chin:.48,brow:-.30},
 {temple:1.40,cheek:.95,jaw:1.10,nose:1.15,lip:.40,chin:1.05,brow:.52},
 {temple:.72,cheek:.12,jaw:.78,nose:.82,lip:.24,chin:.65,brow:.70},
 {temple:.18,cheek:.12,jaw:-1.02,nose:-.18,lip:-.08,chin:-.28,brow:.12},
 {temple:1.02,cheek:.72,jaw:1.55,nose:.76,lip:.26,chin:1.22,brow:.58}
]
export const identityFeatures=[
 {eyeSpacing:0,eyeTilt:0,eyeOpen:1,lipWidth:1,noseWing:1,mandible:1},
 {eyeSpacing:-.55,eyeTilt:-.16,eyeOpen:.96,lipWidth:.94,noseWing:.93,mandible:.96},
 {eyeSpacing:.28,eyeTilt:.54,eyeOpen:1.04,lipWidth:.91,noseWing:1.06,mandible:.92},
 {eyeSpacing:.18,eyeTilt:-.24,eyeOpen:.97,lipWidth:.98,noseWing:1.01,mandible:1.02},
 {eyeSpacing:.72,eyeTilt:.16,eyeOpen:.94,lipWidth:1.05,noseWing:1.11,mandible:1.08},
 {eyeSpacing:.42,eyeTilt:.32,eyeOpen:.91,lipWidth:1.01,noseWing:1.04,mandible:1.02},
 {eyeSpacing:-.18,eyeTilt:.08,eyeOpen:.99,lipWidth:.93,noseWing:.90,mandible:.91},
 {eyeSpacing:.56,eyeTilt:-.06,eyeOpen:.95,lipWidth:1.04,noseWing:1.08,mandible:1.12}
]
export function featuresFor(id){return identityFeatures[id]||identityFeatures[0]}
export function identityDeformation(id,x,y){
 const p=fieldRows[id]||fieldRows[0],a=Math.abs(x),sg=Math.sign(x)||1
 const g=v=>Math.exp(-(v*v))
 const lower=g((y+79)/27),mid=g((y+42)/24),upper=g((y-11)/26)
 const temple=p.temple*g((a-42)/18)*g((y-8)/44)
 const cheek=p.cheek*g((a-24)/18)*mid
 const jaw=p.jaw*g((a-34)/17)*lower
 const nose=p.nose*g(x/12)*g((y+31)/24)
 const lip=p.lip*g(x/19)*g((y+69)/12)
 const chin=p.chin*g(x/19)*g((y+94)/16)
 const brow=p.brow*g((a-18)/18)*upper
 return {x:sg*(.28*temple+.42*cheek+.24*jaw),z:.28*temple+.58*cheek+.38*jaw+nose+lip+chin+brow}
}
// Side-view identity correction. The shared skull envelope supplies the
// animation topology, while these measured-fit deltas keep the bridge,
// vermilion and chin transition distinct for every cast in profile.
export function identityProfileDelta(id,d){
 const s=sideRows[id]||sideRows[0]
 const anchors=[
  [s.pronasale[0]-104.8,39],
  [s.upperLip[0]-94.1,69],
  [s.lowerLip[0]-91.8,76],
  [s.pogonion[0]-85.0,99]
 ]
 const g=v=>Math.exp(-(v*v))
 return .22*anchors[0][0]*g((d-anchors[0][1])/11)
  +.18*anchors[1][0]*g((d-anchors[1][1])/9)
  +.16*anchors[2][0]*g((d-anchors[2][1])/10)
  +.14*anchors[3][0]*g((d-anchors[3][1])/18)
}
export function landmarkCoverage(target){
 if(!target)return {views:0,points:0,complete:false}
 const views=['front','threeQuarter','side']
 const points=views.reduce((n,v)=>n+Object.keys(target[v]||{}).length,0)
 return {views:views.filter(v=>target[v]).length,points,complete:views.every(v=>Object.keys(target[v]||{}).length>=7),measured:target.measured===true,referenceIds:target.referenceIds||[]}
}
