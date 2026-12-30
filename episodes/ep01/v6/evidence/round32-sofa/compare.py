import json,base64,math,gzip
from pathlib import Path
load=lambda f:json.load(open(f+'-native.json') if Path(f+'-native.json').exists() else gzip.open(f+'-native.json.gz','rt'))
a,b,c,d,e=map(load,['r30-baseline','r30-optin','r31-default','r31-legacy','r31-zero'])
assert a['worldSHA']=='55990f15c7848c75221e37dce45aaf4eb45c960d8e4b4f66e00b105d984d58c6'
assert c['worldSHA']=='cbb632153aaf73c242bce40e0455d9a979e98771ae905c9834b11d22f3c8969c'
assert a['sourceHashes']['main']=='60512df195e0be167a1ff0b08ed9ee7b8294bd562b1233d3dd7dfcd6931e93b0'
assert a['sourceHashes']['callbacks']=='1505ba8ecb38a6f10ba4ce53b82208489fc52d3b9ba2da1347a7cecd2f4f4e94'
assert set(k for k in a if a[k]!=c[k])=={'worldSHA','seamMeshesHash','seamRows','occupancy'}
assert set(k for k in b if b[k]!=c[k])=={'worldSHA','query'}
for z in [d,e]:assert set(k for k in a if a[k]!=z[k])=={'worldSHA','query'}
assert sum(x['summary']['samples'] for x in a['seamRows'])==784
assert sum(x['summary']['entireTubeSectionOutside'] for x in a['seamRows'])==685
assert sum(x['summary']['entireTubeSectionOutside'] for x in c['seamRows'])==0
assert sum(x['summary']['entireTubeSectionInside'] for x in c['seamRows'])==0
assert all(x['summary']['cordRadiusMm']==1.24 and x['summary']['minExposedMm']>1.5 and 0<x['summary']['maxBuriedDepthMm']<1.0 for x in c['seamRows'])
assert a['hems']==c['hems'] and len(c['hems'])==33 and all(abs(x['gap']-.002)<1e-8 for x in c['hems'])
assert a['othersCount']==c['othersCount']==223
assert a['routes']==c['routes']
for p,q in zip(a['occupancy'],c['occupancy']):
 assert p['samples']==q['samples']==19668
 for k,expected in [('bits',7),('rawBits',11)]:
  x,y=map(base64.b64decode,[p[k],q[k]])
  assert sum(u<v for u,v in zip(x,y))==(expected if p['mode']=='human' else 0)
  assert sum(u>v for u,v in zip(x,y))==0
print('PASS exact published R30 callback, candidate default/old explicit1 parity, legacy/0 exact revert; 685/784 detached -> 0, no fully hidden section, 223 other meshes exact, actual cloth and all static route/game samples exact, no new occupancy blocking')
x=json.load(open('ergonomics-native.json'));assert len(x['rows'])==7 and len(x['support'])==7
assert all(z['samples']==74 and z['minEmbed']>.001 and z['maxEmbed']<.0018 and abs(z['floorGap'])<1e-8 for z in x['support'])
print('PASS isolated ergonomic ray audit: original deep low-back open end form; all 518 native foot bearing samples attached and floor contact')
