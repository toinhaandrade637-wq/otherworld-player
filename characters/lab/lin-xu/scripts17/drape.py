"""Lin Xu, asymmetric crossover shirt pattern in the ocular rest frame (mm)."""
import numpy as np
from scipy.interpolate import PchipInterpolator
from scipy.ndimage import map_coordinates

def ease(a):
 t=np.clip(a,0.,1.)
 return t*t*(3.-2.*t)

def g(x,w): return np.exp(-np.square(x/w))
def spline(d,nodes):
 x,y=np.array(nodes,float).T
 return PchipInterpolator(x,y)(np.clip(d,x[0],x[-1]))

def grid(width,height,s):
 i=(np.arange(height-1)[:,None]*width+np.arange(width-1)).ravel()
 t=i[:,None,None]+np.array([[0,1,width+1],[0,width+1,width]])
 return t[:,:,::s].reshape(-1,1).astype(int)

def cut(side,d):
 if side<0:
  return spline(d,[(135,-58),(190,-51),(206,-47),(236,-33),(261,-22),(279,-17),
                   (310,-21),(359,-31),(382,-35),(439,-47),(542,-78),(650,-95)])
 return spline(d,[(135,59),(190,51),(209,45),(250,25),(298,-1),(348,-27),(381,-44),
                  (427,-72),(489,-97),(548,-117),(583,-121),(642,-131)])

def point(side,d,alpha,width):
 # Warp yarns emerge underneath the dropped shoulder. Grain is
 # continuous from there to the tuck. Arc zero points at the camera.
 sa=np.sin(alpha);co=np.cos(alpha)
 x=side*width*sa
 f=ease((co+.04)/.63)
 b=ease((.04-co)/.63)
 hang=ease((d-205)/130)
 tuck=ease((d-538)/88)
 fall=ease((d-215)/115)*(1-ease((d-614)/31))
 p=spline(d,[(180,8),(212,27),(253,39),(310,49),(376,51),(463,52),
             (555,59),(588,62),(604,58),(613,49),(623,30),(632,13),(643,7)])
 q=spline(d,[(180,-177),(228,-192),(262,-200),(317,-210),(426,-218),
             (548,-227),(582,-228),(608,-223),(621,-213),(638,-184),(650,-170)])
 cy=-86.
 # Longitudinal folds. Each fold has an independently located crest,
 # compressed slope and release point; no revolved pleats.
 def crease(m,w):return g(m,w)-.53*g(m-w*1.07,w*.68)
 line1=x-96+.049*(d-421)+6.*np.sin(d*.016)
 line2=x+138-.21*(d-342)-7*np.sin(.014*d-.7)
 pull=d-554+.54*(x-81)-.0041*(x-77)**2
 warp= (5.7*crease(line1,23)*g(d-385,159)-4.7*crease(line1+40,19)*g(d-508,135)
       +7.8*crease(line2,19)*g(d-380,149)+5.*crease(x+42+.34*(d-439),22)
       -3.3*crease(x+20-.09*(d-453),28)*g(d-553,96))
 drag= (8.5*crease(pull,15)*g(x-108,54)+5.3*crease(pull+64,23)*g(x-132,49)
       +7.4*crease(d-567-.84*(x+120),18)*g(x+135,51)
       +4.9*crease(d-587+.23*x,12)*g(x-63,47))
 # A few deep pinches at the entry to the waistband.
 pinch= (7.2*crease(x+103+.28*(d-600),13)-5.1*crease(x+60-.089*(d-625),9)
        +4.3*crease(x-13+.22*(d-614),18)+7.3*crease(x-107-.28*(d-589),12)
        -3.7*crease(x-61+.14*(d-570),18))*g(d-612,59)
 bias=x-cut(1,d)
 lap=ease((d-212)/78)*(1.-.79*ease((d-350.)/123.))
 lip=(2.3*crease(bias-8.,10)+1.6*g(bias,2.8)-2.35*crease(bias-23,14))*lap
 if side<0:lip=-2.3*ease((d-320)/43)*g(bias,28.)
 # Yoke and the back of the tucked shirt.
 dorsal=(4.3*crease(x-95+.133*(d-472),21)*g(d-447,166)
        -4.7*crease(x+90-.085*(d-493),16)+4.3*crease(x+41+.13*(d-520),33)
        +4.5*crease(d+abs(x)*.68-619,19)*g(abs(x)-123,67)
        -4.3*crease(d-602-.127*x,16)*g(x-96,77)+.67*pinch)
 # Tension at the armhole and slack above each hip.
 flanks=(4.7*crease(d-365+side*.38*(x-121*side)+.41*(90*co),22)*g(co-.21,.41)
       +6.7*crease(d-589+side*8+co*48,22)*g(co,.47)
       -3.8*g(co+.1,.24)*g(d-494,121))
 extra=f*((warp*1.28+drag*1.35+pinch*1.25)*fall+lip)+b*dorsal*1.58*fall+flanks*1.27*fall
 # The two paper pattern edges at the centre-back terminate together.
 backEdge=ease((np.pi-alpha)/.3)
 extra+=1.12*np.sin(.049*d+.025*x)*g(d-527,109)*fall*backEdge
 x=x+side*sa*extra*.77
 z=cy+np.where(co>=0,p-cy,cy-q)*co+extra*co
 # Put the underlap behind the right front plane where they meet.
 if side<0:
  z-=ease((d-320.)/38)*ease((bias+16)/21)*f*6.
 else:
  z+=ease((d-300)/48)*g(bias-5,19)*4.*f*(1.-.67*ease((d-355.)/102.))
 # Irregular blousing over the waistband, modest exposure at the centre.
 drop=(8+4.5*np.sin(.021*x+.8)+7.6*g(x+92,50)+5.7*g(x-119,32)
       -16.*g(x-13,63))*f+10.*b+4*sa*sa
 drop+=1.25*np.sin(.057*x+.023*d)*fall
 y=-d-drop*ease((d-503)/99)*(1-ease((d-623)/28))
 return np.stack((x,y,z),axis=-1),extra

def pattern(i,o,v,col,uv):
 # Preserve the fitted sleeve head, neck and seams of the original yoke.
 facing=i in (16,24)
 side=-1 if i in (4,16) else 1
 H,W=(45,7) if facing else (69,51)
 nh,nw=(128,11) if facing else (177,131)
 u,t=np.meshgrid(np.linspace(0,1,nw),np.linspace(0,1,nh))
 def interp(values,t):
  q=np.stack((np.clip(t,0,1)*(H-1),u*(W-1)))
  return np.stack([map_coordinates(val.reshape(H,W),q,order=3,mode='nearest') for val in values.T],-1)
 if facing:
  hi,lo=v[::W,1].max(),v[::W,1].min()
  d=(645 if side==1 else 360)*(1-t)-hi*t
  w=(-d-lo)/(hi-lo)
 else:
  d=643.2-511.1*t
  w=t
 old=interp(v,w)
 width=spline(d,[(132,78),(174,161),(218,175),(265,172),(309,169),(404,166),
             (485,163.5),(574,162),(598,164),(612,160),(625,149),(645,135)])
 start=np.arcsin(np.clip(side*cut(side,d)/width,-.99,.99))
 if facing:
  arc=start+u*(12.8 if side==1 else 10.)/width
 else:
  arc=start+u*(np.pi-start)
 new,relief=point(side,d,arc,width)
 f=ease((np.cos(arc)+.2)/.9)
 k=ease((d-(241-43*f))/(79-32*f))
 # The seam binding rides 1 mm above the shell and rolls at both edges.
 if facing:
  welt=.88+1.06*np.sin(u*np.pi)+.32*g(u-.18,.085)
  welt*=1.-.81*ease((d-298)/134)
  new[:,:,2]+=welt*np.cos(arc)
  new[:,:,0]+=side*welt*np.sin(arc)
  newuv=np.stack((u*12.,1494.-d),axis=2)
  ao=.89+.10*np.sin(u*np.pi)+.048*g(u-.075,.12)
 else:
  newuv=np.stack((side*arc*159.0,1644.-d),axis=2)
  ao=(.975-.19*g(np.cos(arc),.36)*g(d-316,95)-.07*g(d-625,19)
     -.054*g(u,.019)*f-.043*ease((-relief-1)/5.))
 vv=old+(new-old)*k[:,:,None]
 tex=interp(uv,w)*(1-k[:,:,None])+k[:,:,None]*newuv
 light=interp(col[:,None],w)[:,:,0]*(1-k)+ao*k
 indices=grid(nw,nh,side)
 o['values']={'ix':indices}
 return vv.reshape(-1,3),light.ravel(),tex.reshape(-1,2)
