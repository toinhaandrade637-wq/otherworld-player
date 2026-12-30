import json
load=lambda f:json.load(open(f))
b,c,d=map(load,['board-baseline.json','board-candidate.json','board-default.json'])
assert [k for k in b if b[k]!=d[k]]==['sourceSHA','sectionSHA']
assert [k for k in b if b[k]!=c[k]]==['sourceSHA','sectionSHA','slabMetric','slab','deskGeometryHash']
assert b['geometryExceptSlabUV']==c['geometryExceptSlabUV'] and b['occupancy']==c['occupancy'] and b['legs']==c['legs'] and b['bookContacts']==c['bookContacts'] and b['bowls']==c['bowls']
assert all(abs(v-1.575)<1e-5 for v in c['slabMetric']['u']) and all(abs(v-1.62)<1e-5 for v in c['slabMetric']['v'])
print('PASS actual isolated slab UV-only candidate, default unchanged; no GPU visual claim')
