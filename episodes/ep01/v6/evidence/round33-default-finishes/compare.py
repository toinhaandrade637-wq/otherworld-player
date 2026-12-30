import json, math,gzip
from pathlib import Path
load=lambda f:json.load(open(f+'.json') if Path(f+'.json').exists() else gzip.open(f+'.json.gz','rt'))
A,B,C,D,E,F=map(load,['egg-old-default','egg-old-satin','egg-new-default','egg-new-legacy','egg-new-explicit','egg-new-duplicate'])
assert A['worldSHA']==B['worldSHA']=='31c542ffbf66be05b5e8fb7ab00f0121abb422a1d14c8a8e0fb7dea7800b99e3'
assert C['worldSHA']=='d191e036eeb0e696e27fd2c886e6b37996af8b3a848a7722fcf36417f16b37d8'
assert C['gradeSHA']=='cc75cd34e60b97488d8609e3ddb9df99c28507c5e5512deb4bb3d229d5509e2c'
assert set(k for k in B if B[k]!=C[k])=={'worldSHA','gradeSHA'}
assert set(k for k in A if A[k]!=D[k])=={'worldSHA','gradeSHA'}
assert C==E==F
assert A['geometryHash']==C['geometryHash'] and A['occupancy']==C['occupancy'] and A['geometryCount']==C['geometryCount']==25
changes=[]
for a,b in zip(A['materials'],C['materials']):
 d=[k for k in a if a[k]!=b[k]]
 if d:
  assert set(d)=={'roughness','roughQ','clearcoat','clearcoatRoughness'}
  assert a['roughness']==.47 and b['roughness']==.76 and a['clearcoat']==.38 and b['clearcoat']==.09 and a['clearcoatRoughness']==.29 and b['clearcoatRoughness']==.58
  changes.append(a['object'])
assert set(changes)=={'eggChairOuterShell','eggCutEdgeRim','eggChairSwivelPedestal','eggChairIntegratedLoadCup'}
assert A['report']['lightSourcesChanged']==C['report']['lightSourcesChanged']==False
A,B,C,D,E,F=map(load,['desk-old-default','desk-old-widegrain','desk-new-default','desk-new-legacy','desk-new-explicit','desk-new-duplicate'])
assert set(k for k in B if B[k]!=C[k])=={'sourceSHA','sectionSHA'}
assert set(k for k in A if A[k]!=D[k])=={'sourceSHA','sectionSHA'}
assert C==E==F
assert all(A[k]==C[k] for k in ['geometryExceptSlabUV','occupancy','legs','bookContacts','bowls','pencils','leanExact','houseGeometryHash'])
assert all(abs(v-1.575)<1e-5 for v in C['slabMetric']['u']) and all(abs(v-1.62)<1e-5 for v in C['slabMetric']['v'])
print('PASS R32 actual two old optional finishes become exact new defaults, strict explicit legacy reproduces prior behavior, original explicit values and duplicates retain new default. Only 4 gelcoat scalars or tabletop UV; no geometry/collision/material map/light/source receiver regression.')
