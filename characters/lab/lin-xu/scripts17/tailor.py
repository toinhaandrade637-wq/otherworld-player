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
 if name.startswith(('双片袖','翻折袖口','袖口翻边')):
  # One field for the two surfaces and topstitching of the turnback.
  # The crest rises only at the outer end. Ease the underarm inwards.
  loose=fall((-y-238.)/172.)
  twist=z+99+.087*(y+470)
  ridge=fall((a-240.)/58.)*bell(twist,58.)
  wing=ridge*fall((y+490.)/62.)
  c=fall((-y-403.)/30.)
  v[:,0]+=s*loose*(8.7*wing-4.1*c+1.9*np.sin(y*.042+.044*twist+s))
  v[:,1]+=loose*(11.4*wing-3.3*c*bell(a-191.,42.)+3.2*np.sin(.031*twist+.036*a+s))
  v[:,2]+=loose*(.077*twist*np.cos(a*.020+1.45)+2.1*np.sin(y*.069+s+.027*a))
  light*=1.-.12*bell(y+430.,7.)*(1.-ridge)
  return
 if name in ('翻领','领底','领尖','领边','翻折','沿边压线'):
  # Let the points lie over the lapels, with slightly different bends.
  tip=fall((a-50)/62)*fall((z+22)/40)
  v[:,0]+=s*(8.+2.1*s)*tip
  v[:,1]+=(1.8+2.6*s)*tip
  v[:,2]+=tip*(4.6-1.6*s)
  return
 if name not in ('裁片 · 林序','门襟','内搭'):return
 front=fall((z+93)/80)
 back=fall((-z-99)/82)
 lap=fall((-y-195)/165)*fall((y+604)/135)
 waist=fall((-y-392)/211)*fall((y+644)/38)
 hang=fall((-y-280)/162)*fall((y+643)/57)
 # A bias fold from the open lapel toward the opposite hip.
 crease=x+.53*(-y-312)+12.-7.*np.sin((y+331.)*.016)
 drape=6.7*bell(crease-13,17)-3.45*bell(crease+3,12)-2.78*bell(crease-46,17)
 # The other panel bridges the chest. Folds have separate anchors,
 # depths and decay lengths instead of a sinusoid around the waist.
 gather=(6.4*bell(x-80+.13*(y+550),17)-4.1*bell(x-106-.11*(y+520),10)
        -6.2*bell(x+54+.30*(y+562),14)+4.2*bell(x+72+.20*(y+553),15)
        +3.9*bell(y+553+.26*x,10)*bell(x-97,42))
 v[:,0]*=1.-.071*hang-.022*waist
 v[:,1]+=waist*(4.8*np.sin(x*.026+.013*z)+2.1*np.sin(x*.081-.018*z))
 v[:,2]+=front*(lap*drape+waist*gather+3.7*bell(y+329,49)-6.4*waist)
 v[:,2]+=back*(hang*(10.8-4.6*bell(x+30-.19*(y+520),26))+
               waist*(4.8*bell(x-52+.14*(y+537),14)-3.7*bell(x+91,13)))
 light*=1.-front*(.18*lap*bell(crease+2,9)+.09*waist*bell(gather+4,2.5))
 if name=='裁片 · 林序':
  light*=1.-.21*bell(y+613-6*np.sin(x*.031),11)
  light*=1.-.15*bell(a-147,27)*bell(y+361.,82)
  light*=1.-.22*bell(y+217-.25*a,16)*bell(a-88.,41)*front
