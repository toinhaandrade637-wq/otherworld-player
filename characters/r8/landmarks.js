// Per-cast identity targets. Coordinates are head-space millimetres.
// x is lateral, y is vertical in the neutral bind pose, and z is anterior.
// These authored targets are separate from render code so measured reference
// plates can replace them without rewriting the sculpt or camera.
const sideRows = [
  {radix:[88.1,36.3],pronasale:[105.5,39],subnasale:[95,31.8],upperLip:[94,28.7],lowerLip:[92,25.4],labiomental:[83,20.2],pogonion:[85,18]},
  {radix:[89.6,34.1],pronasale:[101.8,37],subnasale:[94.8,30.9],upperLip:[92.7,28.3],lowerLip:[91,25.5],labiomental:[83.8,20.5],pogonion:[86,18.4]},
  {radix:[89.1,32.85],pronasale:[104.8,37],subnasale:[94,30.2],upperLip:[93.2,27.4],lowerLip:[91.2,24.7],labiomental:[82,19.5],pogonion:[83.8,17.8]},
  {radix:[89,36],pronasale:[105.8,39],subnasale:[94.7,32],upperLip:[94.1,29],lowerLip:[92,26],labiomental:[83.4,20.7],pogonion:[85,18.5]},
  {radix:[90.1,36.35],pronasale:[108,40],subnasale:[96,33],upperLip:[95,29.8],lowerLip:[93,26.2],labiomental:[84,20.8],pogonion:[86,18.5]},
  {radix:[90.5,36.65],pronasale:[106.3,39.6],subnasale:[95,32.2],upperLip:[94.8,29],lowerLip:[92.4,25.8],labiomental:[83.6,20.4],pogonion:[85.5,18.2]},
  {radix:[89.7,35],pronasale:[105.3,38],subnasale:[94.3,31.4],upperLip:[93.4,28.1],lowerLip:[91.2,25.1],labiomental:[82.8,20],pogonion:[84.4,17.9]},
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
const camera = {front:{focalLength:85,azimuth:0,scale:1},threeQuarter:{focalLength:85,azimuth:45,scale:1},side:{focalLength:100,azimuth:90,scale:1}}
export const heroLandmarks = sideRows.map((side,id)=>({
 id, schema:'identity-landmarks-v1', units:'mm', camera, side, front:frontRows[id],
 threeQuarter:{...frontRows[id],eyeOuter:[frontRows[id].eyeOuter[0]*.72,frontRows[id].eyeOuter[1]],eyeInner:[frontRows[id].eyeInner[0]*.72,frontRows[id].eyeInner[1]],noseWing:[frontRows[id].noseWing[0]*.72,frontRows[id].noseWing[1]],mouthCorner:[frontRows[id].mouthCorner[0]*.72,frontRows[id].mouthCorner[1]]},
 source:'authored fit targets pending measured scan/photogrammetry replacement',measured:false,referenceIds:[]
}))
export function landmarksFor(id){return heroLandmarks[id]||heroLandmarks[0]}
export function landmarkCoverage(target){
 if(!target)return {views:0,points:0,complete:false}
 const views=['front','threeQuarter','side']
 const points=views.reduce((n,v)=>n+Object.keys(target[v]||{}).length,0)
 return {views:views.filter(v=>target[v]).length,points,complete:views.every(v=>Object.keys(target[v]||{}).length>=7),measured:target.measured===true,referenceIds:target.referenceIds||[]}
}
