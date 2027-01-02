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

def button(p,light,tex,faces):
 # The exposed top button sits on the striped placket. Its back is
 # buried in the overlap at y=-243 mm, its outer edge stands proud.
 # Use the spare negative V range in the facing packet for the resin.
 profile=np.array([[1.35,-1.46],[1.63,.22],[3.59,.34],[4.02,.66],
                   [4.08,1.65],[3.85,2.11],[3.22,2.16],[2.74,1.72],[2.33,1.56]])
 count=32
 phase=np.arange(count)*2.*np.pi/count
 xy=profile[:,0,None,None]*np.stack((np.cos(phase),np.sin(phase)),axis=-1)
 xy=np.vstack((xy.reshape(-1,2),np.zeros((2,2))))
 depth=np.r_[np.repeat(profile[:,1],count),-1.46,1.55]
 x,y=xy.T
 stud=np.c_[x-.38,y-243.,24.75+depth-.077*x-.167*y]
 first=np.arange(count)
 k=np.arange(count*(len(profile)-1))
 other=k+np.where(k%count==count-1,1-count,1)
 last=first+count*(len(profile)-1)
 shell=np.vstack((np.c_[k,other,k+count],np.c_[other,other+count,k+count],
                  np.c_[np.roll(first,-1),first,0*first+len(stud)-2],
                  np.c_[last,np.roll(last,-1),0*last+len(stud)-1]))
 return (np.vstack((p,stud)),np.r_[light,.85+.1*ease(depth)],
         np.vstack((tex,xy-[0.,24.])),np.r_[faces.ravel(),len(p)+shell.ravel()][:,None])

def cut(side,d):
 # Below the V, the facing turns straight down into the waistband.
 # Ease the underlap behind it so there is no opening below the turn.
 if side<0:
  return spline(d,[(135,-58),(190,-63),(206,-64),(236,-48),(261,-34),(288,-17),
                   (300,-16),(330,-24),(367,-34),(393,-38),(421,-26),(542,-26),(650,-26)])
 return spline(d,[(135,59),(190,73),(209,71),(250,49),(298,21),(348,-8),(381,-28),
                  (418,-46.5),(453,-47.8),(512,-45.5),(574,-46.5),(645,-48)])

def point(side,d,alpha,width):
 # Warp yarns emerge underneath the dropped shoulder. Grain is
 # continuous from there to the tuck. Arc zero points at the camera.
 sa=np.sin(alpha);co=np.cos(alpha)
 x=side*width*sa
 f=ease((co+.04)/.63)
 b=ease((.04-co)/.63)
 fall=ease((d-215)/115)*(1-ease((d-614)/31))
 p=spline(d,[(180,8),(212,27),(253,39),(310,49),(376,51),(463,52),
             (555,50),(588,54),(604,51),(613,43),(623,27),(632,13),(643,7)])
 q=spline(d,[(180,-177),(228,-192),(262,-200),(317,-210),(426,-218),
             (548,-211),(582,-216),(608,-210),(621,-201),(638,-184),(650,-170)])
 cy=-86.
 # Longitudinal folds. Each fold has an independently located crest,
 # compressed slope and release point; no revolved pleats.
 def crease(m,w):return g(m,w)-.53*g(m-w*1.07,w*.68)
 line1=x-96+.049*(d-421)+6.*np.sin(d*.016)
 line2=x+138-.21*(d-342)-7*np.sin(.014*d-.7)
 pull=d-554+.54*(x-81)-.0041*(x-77)**2
 # The crossover in the fitting plate holds one long diagonal roll.
 # Its upper end flattens as it reaches the collar, the lower end
 # spreads towards the pocket. The two front panels take the same load.
 draw=x+59.+.38*(d-408.)+.00041*(d-408.)**2
 tension=g(d-463.,149.)*(1.-ease((d-538.)/65.))
 warp= (6.6*crease(line1,30)*g(d-377,148)-4.7*crease(line1+40,21)*g(d-507,124)
       +6.9*crease(line2,25)*g(d-338,120)-3.8*crease(x+20-.09*(d-453),28)*g(d-553,96))
 drag= (4.2*crease(pull,17)*g(x-134,48)+3.6*crease(pull+68,25)*g(x-142,51)
       +5.3*crease(d-570-.81*(x+126),17)*g(x+139,43)
       +5.1*crease(d-598+.23*x,11)*g(x-79,51))
 # The loose left panel forms one pronounced bias fold. Carry the
 # ridge along the grain with a deep return towards the underarm.
 ridge=12.+8.*g(d-393.,126.)
 bias_roll=(19.6*crease(-draw,ridge)-4.1*g(draw-36.,23.))*tension
 # A suspended fold on the opposite chest spreads out as it enters
 # the tuck. The last centimetres pinch together over the belt.
 flute=x-47.-.104*(d-345.)-.00048*(d-424.)**2
 hanging=(13.7*crease(flute,21.+9.*g(d-515.,75.))*g(d-414.,160.)
          -7.1*crease(flute-49.,16.)*g(d-454.,105.))
 # The crossover pulls the outer panel towards the button. A second
 # softer fold spreads towards the pocket and disappears at the tuck.
 bias_line=x-84.+.184*(d-367.)+.0008*(d-400.)**2
 hanging+=6.9*crease(bias_line,24.)*g(d-411.,135.)*ease((x-14.)/37.)
 hanging-=4.4*crease(x-118.-.25*(d-452.),22.)*g(d-434.,125.)
 bias_roll+=6.7*crease(draw+37.,14.)*g(d-518.,78.)*g(x+114.,57.)
 turn=d-583.+.44*(x-75.)-.0052*(x-75.)**2
 slack=10.7*crease(turn,12.)*g(x-84.,41.)-6.2*crease(turn+12.,9.)*g(x-111.,36.)
 slack+=7.9*crease(d-598.-.33*x,10.)*g(x+83.,46.)
 # Two compressed returns rise out of the tucked hem on the bias.
 # Deform the facing with the garment so its stitching stays seated.
 slack+=7.3*crease(d-603.+.25*x-.003*x*x,10.8)*g(x-15.,54.)
 slack-=5.1*crease(d-572.+.48*(x+96.),13.)*g(x+108.,39.)
 slack+=6.4*crease(d-558.-.37*(x-113.),15.4)*g(x-116.,42.)
 slack+=5.3*crease(x+71.+.37*(d-582.),11.)*g(d-589.,35.)
 # A few deep pinches at the entry to the waistband.
 pinch= (7.2*crease(x+103+.28*(d-600),13)-5.1*crease(x+60-.089*(d-625),9)
        +4.3*crease(x-13+.22*(d-614),18)+7.3*crease(x-107-.28*(d-589),12)
        -3.7*crease(x-61+.14*(d-570),18))*g(d-612,59)
 bias=x-cut(1,d)
 lap=ease((d-212)/78)*(1.-.79*ease((d-350.)/123.))
 lip=(3.35*crease(bias-8.,12)+1.2*g(bias,2.8)-1.9*crease(bias-23,16))*lap
 if side<0:lip=-2.3*ease((d-320)/43)*g(bias,28.)
 # Yoke and the back of the tucked shirt.
 # Two broad drapes between the shoulder blades and the rear waistband.
 # Preserve the centre-back join. Scapular volume and lower blousing
 # share a single coordinate across that seam, including the return.
 blade=abs(x)-87.+.075*(d-340.)
 load=abs(x)-119.+.11*(d-438.)+3.4*np.sin(.016*d+.012*x)
 dorsal=(5.8*g(blade,41.)*g(d-292.,90.)+
        8.9*crease(load+21.,29.)*g(d-432.,177.)-
        4.4*crease(load-8.,21.)*g(d-390.,141.)
        +6.2*crease(d+abs(x)*.62-619,20)*g(abs(x)-123,61)
        -5.6*crease(d-602-.127*x,16)*g(x-96,77)+.85*pinch)
 dorsal+=6.8*crease(x+41.-.083*(d-370),26.)*g(d-390.,197.)
 dorsal-=5.4*crease(x-49.-.066*(d-338),18.)*g(d-323.,155.)
 dorsal+=6.9*crease(d-569.+.23*x+.0018*x*x,15.)*g(x+42.,70.)
 # Tension at the armhole and slack above each hip.
 flanks=(4.7*crease(d-365+side*.38*(x-121*side)+.41*(90*co),22)*g(co-.21,.41)
       +4.1*crease(d-589+side*8+co*48,22)*g(co,.47)
       -3.8*g(co+.1,.24)*g(d-494,121))
 # A shallow, asymmetric diagonal pucker comes off each armhole.
 # Above it the R19 shoulder cap still meets the sleeve head.
 strain=g(abs(x)-133.,34.)*g(d-352.,106.)
 gathers=(5.6*crease(d-319.+.85*(abs(x)-143.)+8.*co,16.)
           -2.48*crease(d-377.-.62*(abs(x)-124.)+8.*side,13.))
 extra=f*((warp*.97+drag*.43+pinch*.52)*fall+lip)+b*dorsal*1.34*fall+flanks*1.1*fall
 extra+=strain*gathers*fall*ease((abs(co)-.12)/.38)
 # Distributed pull across the two shoulder blades, with a long
 # diagonal return towards the belt on the loaded side.
 extra+=b*fall*(6.1*crease(x-78.+.097*(d-369.),22.)*g(d-409.,162.)
               -4.7*crease(x+89.-.15*(d-392.),23.)*g(d-404.,131.))
 # The two paper pattern edges at the centre-back terminate together.
 backEdge=ease((np.pi-alpha)/.3)
 extra+=1.12*np.sin(.049*d+.025*x)*g(d-527,109)*fall*backEdge
 # Keep the tucked side seams quite straight. The soft panel rises
 # out towards the viewer independently of the edge silhouette.
 x=x+side*sa*extra*.49
 # One long bias fold reaches the tuck. Keep the front above the
 # waistband planar between the two diagonal tension lines.
 # On the free front panel tension follows the placket into a single
 # long knife fold. Its negative return is narrow at the hem.
 diagonal=x+68.+.404*(d-400.)+.00033*(d-396.)**2
 return_fold=5.85*crease(diagonal-8.,11.4)*g(d-505.,92.)
 # The opposite panel hangs vertically before it is pulled into the belt.
 # The lower-right pinch absorbs most of the excess. The other hip
 # sits flat under the longer bias fold.
 vertical=x-118.+.108*(d-354.)+.00031*(d-357.)**2
 free=(8.6*crease(vertical,18.)-5.48*crease(vertical-27.,11.))*g(d-406.,119.)
 lock=x-67.+.35*(d-610.)
 corner=(9.45*crease(lock,12.8)-4.8*crease(lock+11.,9.8))*g(d-601.,26.)
 extra+=f*fall*(.92*bias_roll+.73*hanging+.56*slack+.85*return_fold+free+corner)
 z=cy+np.where(co>=0,p-cy,cy-q)*co+extra*co
 # Put the underlap behind the right front plane where they meet.
 if side<0:
  z-=ease((d-320.)/38)*ease((bias+16)/21)*f*6.
 else:
  z+=ease((d-300)/48)*g(bias-5,19)*4.*f*(1.-.67*ease((d-355.)/102.))
 # Irregular blousing over the waistband, modest exposure at the centre.
 drop=(8.+3.9*g(x+87,61)+5.1*g(x-125,43)
       -8.1*g(x-35,69)-6.3*g(x-71,10.8))*f+6.5*b+5.4*sa*sa
 drop+=.55*np.sin(.057*x+.023*d)*fall
 drop+=f*(-2.75*g(x+47.,13.)+2.3*g(x-96.,29.))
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
  d=(645 if side==1 else 420)*(1-t)-hi*t
  w=(-d-lo)/(hi-lo)
 else:
  d=643.2-511.1*t
  w=t
 old=interp(v,w)
 width=spline(d,[(132,78),(174,161),(218,175),(265,175),(309,175),(404,168),
             (485,162),(550,158.5),(590,161),(611,159.5),(625,148),(645,135)])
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
  welt=.88+.91*np.sin(u*np.pi)+.32*g(u-.18,.085)-.19*g(u-.25,.094)
  welt*=1.-.49*ease((d-298)/134)
  welt+=.19*np.sin(.44*d+.81*side)*g(u-.25,.14)*g(d-315.,104.)
  new[:,:,2]+=welt*np.cos(arc)
  new[:,:,0]+=side*welt*np.sin(arc)
  newuv=np.stack((u*12.,1494.-d),axis=2)
  ao=.946+.048*np.sin(u*np.pi)+.022*g(u-.075,.12)
 else:
  newuv=np.stack((side*arc*159.0,1644.-d),axis=2)
  ao=(.975-.19*g(np.cos(arc),.36)*g(d-316,95)-.07*g(d-625,19)
     -.054*g(u,.019)*f-.12*ease((-relief-1)/8.))
  ao-=.155*g(d-590.,54.)*ease((-relief+2.)/10.)*f
 vv=old+(new-old)*k[:,:,None]
 # Lift the cloth over the outer clavicle and carry the shoulder line
 # out flatter. Release before the armhole and the attached sleeve.
 x,y,z=vv.copy().transpose(2,0,1)
 a=np.abs(x)
 crown=ease((a-87.)/66.)*ease((186.-a)/34.)*ease((y+216.)/43.)
 vv[:,:,1]+=5.55*crown*g(z+83.,69.)
 # A long outer chest dart descends from the shoulder. The front panel
 # turns back under the sleeve along a flatter plane near the armhole.
 pad=ease((a-98.)/36.)*ease((184.-a)/26.)*ease((z+49.)/42.)
 load=ease((-y-175.)/57.)*ease((455.+y)/118.)
 fold=a-144.+.087*(y+245.)-1.6*side
 vv[:,:,2]+=pad*load*(4.6+4.9*g(fold+11.,14.)-6.25*g(fold,8.2))
 # Widen both sides of the V directly beneath the collar stand, where
 # the inherited pattern still contributes to the final surface.
 throat=ease((-y-164.)/34.)*ease((246.+y)/40.)*ease((z+9.)/22.)
 vv[:,:,0]+=side*13.65*throat*ease((100.-a)/37.)
 tex=interp(uv,w)*(1-k[:,:,None])+k[:,:,None]*newuv
 light=interp(col[:,None],w)[:,:,0]*(1-k)+ao*k
 vv,light,tex=vv.reshape(-1,3),light.ravel(),tex.reshape(-1,2)
 indices=grid(nw,nh,side)
 if i==16:
  vv,light,tex,indices=button(vv,light,tex,indices)
 o['values']={'ix':indices}
 return vv,light,tex
