import * as T from './three.js'
import {landmarkCoverage} from './landmarks.js'

// A lightweight anatomical gate for every shared performer. It records the
// measurable model state without changing the authored sculpt, so scene pages
// can refuse to label a placeholder as a finished hero asset.
export function auditHero(root,c){
 if(!root||!c)return {pass:false,reason:'missing performer'}
 root.updateMatrixWorld(true)
 const world=new T.Box3().setFromObject(root),size=world.getSize(new T.Vector3())
 const head=root.getObjectByName('头面 · '+c.name)
 const headBox=head?new T.Box3().setFromObject(head):null
 const headSize=headBox?.getSize(new T.Vector3())||new T.Vector3()
 const faceHeight=headSize.y
 const height=size.y
 const coverage=landmarkCoverage(c.landmarks)
 const report={
  version:'R13-hero-gate',actor:c.id,name:c.name,
  bounds:{width:+size.x.toFixed(4),height:+height.toFixed(4),depth:+size.z.toFixed(4)},
  head:{width:+headSize.x.toFixed(4),height:+faceHeight.toFixed(4),depth:+headSize.z.toFixed(4)},
  ratios:{headToBody:+(faceHeight/Math.max(height,.001)).toFixed(4),shoulderToHeight:+(size.x/Math.max(height,.001)).toFixed(4)},
  identity:{schema:c.landmarks?.schema||null,units:c.landmarks?.units||null,coverage,camera:c.landmarks?.camera||null,source:c.landmarks?.source||null,measured:coverage.measured===true,referenceIds:coverage.referenceIds},
  checks:{
   metricScale:height>1.35&&height<2.25,
   headPresent:!!head&&faceHeight>0.18&&faceHeight<.62,
   adultProportion:size.x/Math.max(height,.001)>.22&&size.x/Math.max(height,.001)<.72,
   depthPresent:size.z>0.12,
   identitySchema:!!c.landmarks&&coverage.complete,
   identityMeasured:coverage.measured===true&&coverage.referenceIds.length>0
  }
 }
 report.pass=Object.values(report.checks).every(Boolean)
 root.userData.heroAudit=report
 root.userData.heroReady=report.pass
 return report
}
