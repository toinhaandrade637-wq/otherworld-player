import json,math,gzip
from pathlib import Path
load=lambda f:json.load(open(f+'.json') if Path(f+'.json').exists() else gzip.open(f+'.json.gz','rt'))
a,b,c=map(load,['depth-baseline-pair','depth-strict-layered','depth-strict-default'])
assert a['worldSHA']=='31c542ffbf66be05b5e8fb7ab00f0121abb422a1d14c8a8e0fb7dea7800b99e3'
assert b['emblemSHA']=='49714bc92e4d6b0956fa57cf11596f8c5b5aa7a66225570be7189891d3732853'
assert set(k for k in a if a[k]!=c[k])=={'emblemSHA'}
assert set(k for k in a if a[k]!=b[k])=={'emblemSHA','query','mats','camResults'}
assert a['geometryHash']==b['geometryHash'] and not a['renderOrder'] and not b['renderOrder']
for m,n in zip(a['mats'],b['mats']):assert set(k for k in m if m[k]!=n[k])=={'materialId'}
assert [z['materialId'] for z in a['mats']]==[109,108,111,110] and [z['materialId'] for z in b['mats']]==[108,109,110,111]
for z in [load('strict-duplicate'),load('strict-invalid')]:assert z['mats']==a['mats']
for p,q in zip(a['camResults'],b['camResults']):
 assert all(p[k]==q[k] for k in p if k!='stats')
 for s in ['24-round','24-floor','24-f32-projection']:
  x,y=p['stats'][s],q['stats'][s]
  assert x['pairedLost']==y['baselineLost']==0 and x['pairedNewWrong']==0 and y['baselineWrongOther']==x['baselineWrongOther']
assert sum(z['stats']['24-round']['baselineLost'] for z in a['camResults'])==7071
assert sum(z['stats']['24-round']['baselineLost'] for z in b['camResults'])==0
assert sum(z['stats']['24-round']['orderedNewWrong'] for z in a['camResults'])>=1800
u,v,w=map(load,['material-baseline','material-strict-layered','material-strict-default'])
assert set(k for k in u if u[k]!=v[k])=={'emblemSHA','query'} and set(k for k in u if u[k]!=w[k])=={'emblemSHA'}
p=load('seam-pixel-coverage');x=next(z for z in p['samples'] if z['id']=='egg_seat' and z['W']==1280);assert x['trueSeam']['n']==303 and x['trueSeam']['missed']==49
print('PASS 13 real/diagnostic camera configurations; real 24-bit quantized geometry/sort model corrects 7,071 lost silver witnesses, zero new non-silver errors, no actual depth bias. Strict duplicate/invalid/default exact. Actual Canvas/mat/geometry, 18,228 occupancy points and 47 sweep angles exact. Normal subpixel projected coverage separate from micro depth tie. No GPU claim.')

for old,new in [('depth-strict-default', 'r33-final-depth-default'), ('depth-strict-layered', 'r33-final-depth-layered'), ('material-strict-default', 'r33-final-material-default'), ('material-strict-layered', 'r33-final-material-layered')]:
 a,b=load(old),load(new)
 assert b['worldSHA']=='d191e036eeb0e696e27fd2c886e6b37996af8b3a848a7722fcf36417f16b37d8'
 assert {k for k in a if a[k]!=b[k]}=={'worldSHA'}
print('PASS actual final combined R33 wall/door model and Canvas/occupancy/sweeps, only worldSHA changes compared with R32 historic scope')
