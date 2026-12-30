import json,math,gzip
from pathlib import Path
load=lambda f:json.load(open(f+'.json') if Path(f+'.json').exists() else gzip.open(f+'.json.gz','rt'))
a,b,c,d=map(load,['refined-old-native','refined-joined-native','refined-default-native','refined-duplicate-native'])
assert a['worldSHA']=='d191e036eeb0e696e27fd2c886e6b37996af8b3a848a7722fcf36417f16b37d8' and b['worldSHA']=='aa5737b5b263f9218dd6656056b4fc885cc3c8a7be89101677c39d58808823db'
assert set(k for k in a if a[k]!=c[k])=={'worldSHA'} and set(k for k in a if a[k]!=d[k])=={'worldSHA','query'}
for f in ['refined-legacy-native','refined-invalid-native']:
 q=load(f);assert set(k for k in a if a[k]!=q[k])=={'worldSHA','query'}
assert a['chairBox']==b['chairBox'] and a['frontPositionUVHash']==b['frontPositionUVHash'] and a['frontPositionCount']==b['frontPositionCount']==1228 and a['occupancy']==b['occupancy']
assert set(p['name'] for p,q in zip(a['parts'],b['parts']) if p!=q)=={'eggChairSeatCushion','eggChairLoadBearingSeatPan'}
assert min(g['gap'] for g in a['gaps'])>.115 and .008<min(g['gap'] for g in b['gaps'])<.0081
assert sum(r['touch'] for r in a['rows'])==480 and sum(r['touch'] for r in b['rows'])==643
assert b['fit']['seat']['actualRays']==191 and b['fit']['pan']['actualRays']==2185 and b['fit']['seat']['outside']==b['fit']['pan']['outside']==0 and not b['fit']['seat']['unresolved'] and not b['fit']['pan']['unresolved']
assert b['fit']['seat']['nearestInner']>.0062 and b['fit']['pan']['nearestInner']>.0097
assert b['intersectionProof']['overlapAABBPairs']==397 and b['intersectionProof']['triangleEdgeIntersections']==0
for x,y in zip(a['braceContact'],b['braceContact']):
 assert all(abs(i-j)<1e-10 for k in ['pan','mount','extent'] for i,j in zip(x[k],y[k]))
a,b=map(load,['joined-grade4-base','joined-grade4-candidate']); assert a['occupancy']==b['occupancy'] and a['gradeSHA']==b['gradeSHA']
for p,q in zip(a['materials'],b['materials']):
 if p!=q:
  assert p['object']==q['object']=='eggChairSeatCushion'
  assert set(k for k in p if p[k]!=q[k])=={'map','normal','rough'}
  for k in ['map','normal','rough']: assert set(s for s in p[k] if p[k][s]!=q[k][s])=={'repeat'}
print('PASS optional strict rear-seat geometry fit, actual support and no new collision; exact default and duplicate fallback. Grade4 only actual seat fabric repeat adapts, lighting/body shell finish unchanged.')
for f in ['pose-baseline','pose-joined','pose-tapered-baseline','pose-tapered-joined']:
 p=load(f)
 print(f,[(r['spec']['label'],r['preferred'],r['deepReclined'],None if not r['best'] else round(r['best']['kneeAngle'],2)) for r in p['rows']])
 for r in p['rows']:
  if r['best']:
   q=r['best'];assert q['hard']['intersections']==0 and q['contact']['maxPen']<=.035 and 90<=q['kneeAngle']<=128
   assert len(q['ground'])==18 and sum(abs(x['gap'])<1e-8 for x in q['ground'])>=16
print('Proxy bounded test, not ergonomic certification; accepted illustrative poses checked.')

p=load('portal-seat-proof');assert len(p['results'])==2 and all(r['count']==180 and r['changed']==7 and r['invalidSourceRejected']==6 and r['plannedRejected'] for r in p['results'])
print('PASS portal strict singleton only EP01 360 URL cases including current independent R34 cat parameter; all others exact.')
