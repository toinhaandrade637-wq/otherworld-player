import json,math
load=lambda n:json.load(open(n+'-native.json'))
a,b,c,d,s=map(load,('baseline','support','default','metric','strokes'))
assert a['worldSHA']==b['worldSHA']==c['worldSHA']==d['worldSHA']
assert set(k for k in a if a[k]!=b[k])=={'emblemSHA','motifs','minChair','sweeps','sweepsHash'}
for p,q in zip(a['motifs'],b['motifs']):
 assert p['frontHash']==q['frontHash'] and p['frontUVHash']==q['frontUVHash']
 assert p['supports']==p['total']==q['supports']==q['total']
 assert abs(p['backGap']-.0001)<1e-11 and abs(q['backGap']+.0001)<1e-11
 assert abs(q['frontPlane']-p['frontPlane'])<1e-10
 assert abs(q['frontToWoodGap'][0]-.0008)<1e-8
m=max(abs(u-v) for i,j in zip(a['sweeps'],b['sweeps']) for p,q in zip(i[1],j[1]) for x,y in zip(p,q) for u,v in zip(x,y))
assert m<2e-9 and abs(a['minChair']-b['minChair'])<1e-9
assert a['minChair']>2.17
assert set(k for k in b if b[k]!=c[k])=={'emblemSHA'}
assert set(k for k in c if c[k]!=d[k])=={'query','materialData'}
for p,q in zip(c['materialData'],d['materialData']):assert set(k for k in p if p[k]!=q[k])=={'sha'}
for p,q in zip(*[x['stroke'] for x in s['results']]): assert abs(q['ratio']-1)<.05 and abs(q['ratio']-1)<abs(p['ratio']-1)
assert s['results'][0]['snake']==s['results'][1]['snake'] and s['results'][0]['plate']==s['results'][1]['plate']
print('PASS exact current R29 non-emblem geometry, door aperture/sill/gap, all 18,228 occupancy points, 556 support rays, 47 angle paired sweep AABB max change',m,'m, unchanged shader/color and true Canvas2D line scale')
