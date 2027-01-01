"""Check the shipped actor data without using the private fitting references.

Only a regression guard against a reused face or uniform rescaling.
The residual is not a perceptual identity score.
"""
from array import array
from pathlib import Path
from itertools import combinations
from hashlib import sha256
from math import sqrt
from struct import unpack_from
from sys import byteorder
import json, zlib

folder=Path(__file__).resolve().parents[1]/'r11'
data=zlib.decompress((folder/'anatomy.bin').read_bytes())
nv,ni,n,version=unpack_from('<4I',data)
assert version==13 and n==12466 and len(data)==16+6*nv+2*ni
assert max(unpack_from(f'<{nv}H',data,16))<n
assert max(unpack_from(f'<{ni}H',data,16+6*nv))<nv

profiles=[]
textures=set()
for i in range(8):
    b=zlib.decompress((folder/f'profile-{i}.bin').read_bytes())
    assert len(b)==32+22*n
    l,_,_,r,_,_,scale,version=unpack_from('<8f',b)
    assert version==13 and 50<r-l<76 and .9<scale<1.1
    v=array('h')
    v.frombytes(b[32:32+6*n])
    if byteorder!='little':
        v.byteswap()
    profiles.append([x/100 for x in v])
    textures.add(sha256((folder/f'dermis-{i}.webp').read_bytes()).hexdigest())
assert len(textures)==8
# Sample the common facial area in the eye-centred millimetre frame.
# Exclude skull, hair, lid interiors, oral cavity, ears, and lower neck.
common=[k for k in range(n) if all(
    abs(v[3*k])<58 and -76<v[3*k+1]<55 and v[3*k+2]>46
    and not (8<v[3*k+1]<30 and 11<abs(v[3*k])<51)
    and not (-60<v[3*k+1]<-34 and abs(v[3*k])<30)
    for v in profiles)]
assert len(common)>1000
def shape(v):
    parts=[[v[3*k+j] for k in common] for j in range(3)]
    means=[sum(q)/len(q) for q in parts]
    p=[x-m for q,m in zip(parts,means) for x in q]
    scale=sqrt(sum(x*x for x in p)/len(common))
    return [x*40/scale for x in p]
residuals=[]
for i,j in combinations(range(8),2):
    a,b=shape(profiles[i]),shape(profiles[j])
    rms=sqrt(sum((x-y)**2 for x,y in zip(a,b))/len(common))
    assert rms>.25,(i,j,rms)
    residuals.append(dict(pair=[i,j],rms_mm=round(rms,3)))
print(json.dumps(dict(profiles=len(profiles),pigments=len(textures),samples=len(common),
                      normalized_rms_radius_mm=40,pairs=residuals)))
