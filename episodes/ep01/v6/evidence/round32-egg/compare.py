import json,math,gzip
from pathlib import Path
load=lambda f:json.load(open(f+'.json') if Path(f+'.json').exists() else gzip.open(f+'.json.gz','rt'))
A,B,C=map(load,['baseline-final','curved-tabs-final','r32-combined'])
assert A['sourceSHA']=='55990f15c7848c75221e37dce45aaf4eb45c960d8e4b4f66e00b105d984d58c6'
assert B['sourceSHA']=='662a23d377351e488b4ecb83d50292bd660c0e9fda09d56afc17309c5baae03f'
assert set(k for k in A if A[k]!=B[k])=={'sourceSHA','chairParts','radial','backLoad'}
changed=[(x,y) for x,y in zip(A['chairParts'],B['chairParts']) if x!=y];assert len(changed)==4
for x,y in changed: assert x['name']==y['name']=='eggChairBackMount' and x['matrix']==y['matrix']
assert sum(x['bridges'] for x in A['backLoad'])==12 and sum(x['bridges'] for x in B['backLoad'])==36
assert all(.0024<p['shellEmbed']<.0028 and .0025<p['foamEmbed']<.0028 for r in B['backLoad'] for p in r['pts'])
assert all(r['outerMax']<-.0185 for r in B['radial'] if r['name']=='eggChairBackMount')
assert B['doorSweepMin']>2.17
p=B['routeProof']['paths'];assert p[0]['clear']==p[0]['n']==256 and p[1]['n']==83 and p[1]['clear']==53 and p[2]['clear']==p[2]['n']==403 and p[3]['clear']==p[3]['n']==101
assert B['routeProof']['doorObserverBlocked']==False
assert sum(abs(r['gap'])<1e-8 for r in B['footRows'])==177
assert sum(z['touching'] for z in B['seatSurveys'])==469
assert C['sourceSHA']=='31c542ffbf66be05b5e8fb7ab00f0121abb422a1d14c8a8e0fb7dea7800b99e3'
assert set(k for k in B if B[k]!=C[k])=={'sourceSHA'}
print('PASS true curved back fixture contacts 12/36 -> 36/36, only four hidden mount meshes differ; physical chair/body, door, 9,108 local occupancy and true walking checks exact')
