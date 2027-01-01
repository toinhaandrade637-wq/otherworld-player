"""Drape over a fixed figure. All offsets in rest millimetres."""
import numpy as np

def fall(t):
 t=np.clip(t,0.,1.)
 return t*t*(3-2*t)

def bell(x,w):
 return np.exp(-(x/w)**2)

def tailor(name,v,light):
 x,y,z=v.copy().T
 a=np.abs(x)
 s=np.sign(x)
 if name in ('翻领','领底','领尖','领边','翻折','沿边压线'):
  # Let the points lie over the lapels, with slightly different bends.
  tip=fall((a-50)/62)*fall((z+22)/40)
  v[:,0]+=s*(8.+2.1*s)*tip
  v[:,1]+=(1.8+2.6*s)*tip
  v[:,2]+=tip*(4.6-1.6*s)
  return
 if name=='内搭':
  light*=1.-.13*bell(a-31.,19)*bell(y+246.,82)
  v[:,2]+=2.3*bell(x-9,7)*bell(y+272,51)
