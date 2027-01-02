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
  v[:,0]+=s*(20.2+1.6*s)*tip
  v[:,1]+=(-3.7+1.7*s)*tip
  v[:,2]+=tip*(4.6-1.6*s)
  # Bend the poplin above the clavicle as one piece, including the
  # narrow cut edge, the underside and both topstitching curves.
  crease=bell(a-72.+.41*(y+198),25)*fall((z+41.)/52.)
  v[:,1]+=crease*(.97+1.42*s)
  v[:,2]+=crease*(2.12-.52*s)+1.12*tip*bell(y+218.,16.)
  # The stand turns over on the neck, rolls up next to the V,
  # then hangs off the shoulder under the weight of the points.
  front=fall((z+38.)/47.)*fall((-y-142.)/49.)
  turn=bell(a-55.+.32*(y+191.),29.)*front
  v[:,1]+=7.45*turn-1.4*tip*bell(a-102.,15.)
  v[:,2]+=3.5*turn+1.92*tip*bell(a-92.-.25*(y+196.),15.)
  v[:,2]-=10.1*tip*fall((a-80.)/34.)
  # Weight of the long point carries the edge down against the chest.
  # Keep the inside roll higher and let the two sides break separately.
  join=front*bell(a-69.+.51*(y+195.)+3.3*s,16.)
  v[:,1]-=front*bell(a-70.,22.)*(3.68+.83*s)
  v[:,2]+=1.9*join-.94*front*bell(a-88.+.43*(y+190.),12.)
  # Extend the collar's horizontal point. Turn down just its last
  # centimetre and sweep the throat of the stand towards the lapel.
  # Work from the same material coordinates for both edge bindings.
  tipEnd=fall((a-67.)/45.)*fall((z+22.)/29.)
  foldLine=a-54.+.4*(y+191.)+2.4*s
  falloff=bell(y+200.,41.)*front
  v[:,0]+=s*(7.6-1.05*s)*tipEnd
  v[:,1]+=(6.9-1.72*s)*tipEnd+3.85*bell(a-65.,29.)*front
  v[:,1]-=2.37*bell(a-108.,10.)*tipEnd
  v[:,2]+=(2.63*bell(foldLine,12.)-1.56*bell(foldLine+11.,8.))*falloff
  v[:,2]+=tipEnd*(2.32*bell(a-93.,17.)-2.59*fall((a-98.)/14.))
  light*=1.-.067*join
  light*=1.-.12*turn*bell(y+185.,9.)
  light*=1.-.083*crease*bell(y+197.,7.)
  return
 if name=='内搭':
  # Extra cloth under the longer crossover keeps the lining continuous
  # when the overlap is viewed obliquely. Clear the top button.
  v[:,1]-=58.*fall((-y-269.)/105.)*fall((z+20.)/36.)*fall((95.-a)/46.)
  light*=1.-.13*bell(a-31.,19)*bell(y+246.,82)
  v[:,2]+=2.3*bell(x-9,7)*bell(y+272,51)
  # Ease returning from the top button. Keep the centre overlap,
  # chain and the skin below the open neck in the original positions.
  support=fall((z-6.)/13.)*fall((a-6.)/10.)*bell(a-21.,14.)
  lift=bell(y+246.-.57*a,6.)-.64*bell(y+252.-.57*a,6.)
  v[:,2]+=support*(1.5*lift-.92*bell(y+269.+.51*a,8.))
  # Slight diagonal roll from the button towards each collar point.
  roll=bell(a-28.+.23*(y+226.)+2.3*s,6.4)-.56*bell(a-21.+.23*(y+226.),5.9)
  v[:,2]+=support*bell(y+232.,39.)*(2.13*roll+.84*bell(y+253.-.46*a,6.3))
  light*=1.-.18*support*bell(y+232.,39.)*bell(a-21.+.23*(y+226.),6.7)
  light*=1.-.25*bell(x,6.)*bell(y+244.,5.)*fall((z-4.)/11.)
