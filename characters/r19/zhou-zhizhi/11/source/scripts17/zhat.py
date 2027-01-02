"""Zhou Zhizhi · soft eight-section corduroy cap. Head-local millimetres."""
import numpy as np
from scipy.interpolate import CubicSpline

pi=np.pi
sin,cos=np.sin,np.cos


def _bell(d,w):
    return np.exp(-(d/w)**2)


def _sheet(p,u,v,kind,ao,reverse=False):
    rows,cols=p.shape[:2]
    i=np.arange((rows-1)*cols).reshape(-1,cols)[:,:-1].ravel()
    tri=np.vstack((np.c_[i,i+1,i+1+cols],np.c_[i,i+1+cols,i+cols]))
    if reverse:tri=tri[:,::-1]
    shape=rows,cols
    uv=np.stack(np.broadcast_arrays(u,v),axis=-1).reshape(-1,2)
    v=p.reshape(-1,3)
    shade=np.broadcast_to(ao,shape).ravel()
    assert len(v)==len(uv)==len(shade)<65000
    return v,tri,uv,kind,shade


def _base(a):
    return (7.2+30.2*cos(a)-9.7*sin(a)+1.34*sin(2*a+.22)+6.1*sin(a)**6
            +10.8*np.maximum(0.,cos(a))**2.8-5.4*sin(a)**2*cos(a))


def _temple(a):
    # Ease the turned band down over the side hair. The rear and front
    # centres retain the original hairline and bill attachment heights.
    # A little daylight between the folded hem and the exposed
    # upper helix. Anchor the front of the peak and the back seam.
    return ((11.1-4.23*sin(a))*sin(a)**4*_bell(cos(a)-.105,.542)
            -(4.88-.81*sin(a))*sin(a)**4*_bell(cos(a)+.114,.377))


def _drop(a):
    # Weight of the overhanging fabric, anchored at the middle of the bill.
    # The higher left side has a little more slack than the right.
    return (13.35-1.55*sin(a))*sin(a)**4


def _profile(rings,tag,cols,nodes):
    # A continuous turned hem, band lining, gathered crown or fabric button.
    a=np.linspace(-pi,pi,cols+1)[None,:]
    t=np.linspace(0,len(rings)-1,nodes)
    rx,rz,y,pitch,z,oc=CubicSpline(np.arange(len(rings)),rings,axis=0)(t).T[:,:,None]
    y=y+pitch*(_base(a)-6.3)
    off=0.
    u=(a+pi)*83.
    if tag==20:
        r=t[:,None]/(len(rings)-1)
        # Slanted seams fan into the crown button. Alternate raised folds
        # let adjacent petals carry unequal tension down to the elastic.
        az=a+.019*sin(5.2*r+.5)+.036*r+.018*sin(3*a+9*r)-.041
        seam=(az+pi)*4/pi
        d=(seam-np.round(seam))*pi/4*rx
        envelope=np.clip(1.-r**5,0,1)
        tuck=1.23*_bell(d,1.74)-.43*_bell(abs(d)-2.83,1.63)
        relief=(.47*cos(8*az+pi)+1.92*sin(a*3+3*r)+1.15*cos(a*5+7*r-.7)
               +.48*sin(a*11-6*r+.6)+.26*cos(a*17+r))*envelope-tuck
        # A few darts and soft hollows skew the bias of the eight panels.
        # Keep every fold periodic across the back join.
        def fold(center,slant,where,width,span):
            da=a-center-slant*(r-where)
            return _bell(np.arctan2(sin(da),cos(da)),width)*_bell(r-where,span)
        slack=(8.85*fold(1.18,-.32,.415,.23,.215)-9.6*fold(.95,-.77,.53,.14,.179)
              +4.9*fold(.54,-.71,.48,.18,.24)-6.1*fold(-.66,.67,.56,.19,.295)
              +5.7*fold(-.98,.58,.43,.31,.27)-5.5*fold(-1.4,.18,.46,.16,.225)
              -5.7*fold(-2.33,-.7,.56,.21,.23)-6.*fold(1.76,.99,.66,.15,.19)
              -5.8*fold(2.65,-.52,.43,.24,.22)+3.6*fold(2.34,-.1,.41,.18,.27)
              -4.3*fold(.14,-.42,.73,.33,.124)
              -3.8*fold(-.19,.61,.45,.095,.157)+3.1*fold(-.32,.35,.42,.121,.135)
              -4.6*fold(.45,.87,.343,.082,.102)+3.6*fold(.31,.53,.32,.127,.119)
              +3.4*fold(-1.28,.1,.61,.34,.151)-3.8*fold(-1.15,1.55,.48,.32,.055)
              +5.1*fold(1.85,-1.53,.36,.26,.104)-3.1*fold(1.71,-1.79,.31,.23,.052))
        roll=_bell(r-.295,.15)
        gathers=(2.28*sin(6*a+.5+8*r)+1.21*sin(13*a+1.3-3*r)
                -.93*cos(21*a+12*r))*roll*(1.11-.42*cos(a))
        mask=np.clip(rx/33.,0,1)
        # The cloth is caught just above the piping. Let small gathers
        # open over a broad shoulder, without inflating each panel.
        off=(.74*relief+.52*gathers+.57*slack)*mask
        y+=.62*mask*(1.63*sin(4*a+5*r+.12)+2.1*cos(a-.42)*sin(4.8*r)
           +.75*cos(10*a+1.2*r)+(slack+relief+.55*gathers)*(.27+.7*r)
           -4.6*sin(a)*_bell(r-.59,.26)+1.6*sin(7*a+4*r)*roll)
        # Shape the crest as a soft sloping crown with most of the
        # slack on the right and a little bias compression at the band.
        y+=2.3*r**1.8-2.4*sin(pi*r)**2-2.6*sin(a)*_bell(r-.38,.209)*mask
        y+=.34*sin(22*a+6*r)*_bell(r-.216,.11)
        # Broader band-side drape and softer rise over the crown,
        # measured against the upright pupil-to-pupil reference.
        wing=_bell(r-.368,.217)*np.clip(r/.187,0.,1.)**2
        rx=rx+9.84*wing+3.15*_bell(r-.61,.16)
        y+=9.4*r**2-11.3*wing*sin(a)**2+5.77*sin(a)*wing-4.12*_bell(r-.217,.118)*sin(a)**2
        # A fold hanging diagonally off each seam, and a shallower
        # compression crease on the opposite side of the crown.
        drape=(2.85*fold(.57,-.66,.45,.205,.203)
              -4.26*fold(.76,-.64,.48,.118,.181)
              +1.61*fold(-.9,.78,.46,.209,.194)
              -3.44*fold(-.68,.83,.47,.134,.216)
              -2.92*fold(-.28,-1.9,.693,.31,.081)
              -3.76*fold(1.48,-1.56,.435,.311,.074)
              -2.7*fold(-1.74,1.97,.5,.37,.096))
        off+=drape*mask
        y+=mask*(.72*drape-_temple(a)*_bell(r,.491)
                 -3.21*fold(.58,-.33,.49,.5,.18)
                 -4.84*fold(-1.24,.27,.32,.39,.19))
        # A hanging return instead of a straight shelf above either ear.
        # The underfold sinks first, easing off as it rolls over the side.
        fall=np.clip((r-.154)/.535,0.,1.)
        # The bias extends the drop a little farther round the back
        # of the overhang, without lowering the fitted inner band.
        loose=_drop(a)+12.4*sin(a)**2*cos(a)**2*_bell(r-.266,.159)
        y-=loose*(1.-fall*fall*(3.-2.*fall))
        y+=sin(a)**2*(3.5*fold(-1.48,.36,.349,.393,.109)
                     +2.6*fold(1.54,-.47,.354,.384,.108))
        # Larger, diagonal soft dents in the front quarters. Fade them
        # before the centre seam, the full width and the top button.
        soft=(3.77*fold(-.95,.59,.525,.169,.176)
              -4.35*fold(-.74,.97,.556,.117,.166)
              -3.95*fold(.95,-1.25,.613,.201,.124))
        extent=np.clip((.34-abs(cos(a)-.61))*8.,0.,1.)
        soft*=sin(2*a)**2*np.clip((.864-r)*8.,0.,1.)*extent**2*(3.-2.*extent)
        off+=soft
        y+=.84*soft
        rx=rx-.84*wing
        x0=7.2*r*r+2.7*sin(pi*r)+.97*sin(2*pi*r)
        oc=oc*(1.-.093*_bell(d,1.6))
        u=seam*66.
    else:
        x0=7.2 if tag==24 else 0.
        if tag==24:y+=11.7
        if tag in (21,23):
            y+=.64*sin(6*a+.44)+.42*sin(12*a-.2)-_temple(a)
            # Leave room inside for the upper ear as the outside drops.
            ear=_bell(cos(a)+.348,.267)*np.maximum(sin(a),0.)
            lift=.945*ear*_bell(t[:,None],4.1) if tag==21 else 0.
            y-=_drop(a)*(1.-lift)
            off=.56*sin(5*a+.71)+.31*cos(9*a-.52)
    x=x0+(rx+off)*sin(a)
    depth=z+(rz+off)*cos(a)
    p=np.stack(np.broadcast_arrays(x,y,depth),axis=-1)
    p[:,-1]=p[:,0]
    # Distance across the ribs is curved with the taper of the cap.
    length=np.linalg.norm(np.diff(p,axis=0),axis=2).mean(1)
    return _sheet(p,u,np.cumsum(np.r_[0.,length])[:,None],tag,oc)


def _brim():
    # The bill is a solid return. Start beneath the hat band on the
    # underside, go around the rounded front and end on the top face.
    t=np.linspace(-1.,1.,241)[None,:]
    a=1.248*t
    flat=np.linspace(0,1,32)
    f=np.r_[flat,np.ones(7),flat[::-1]][:,None]
    angle=np.r_[np.full(32,-pi/2),np.linspace(-pi/2,pi/2,9)[1:-1],np.full(32,pi/2)][:,None]
    # Elliptical leading edge dives back under the inner band. The
    # closing ends and starting row are buried in the turned hem.
    old=_bell(abs(t)-.758,.136)
    side=np.clip((abs(t)-.17)/.36,0.,1.)
    side=side**2*(3.-2.*side)
    turn=old+side*(_bell(abs(t)-.724,.166)-old)
    hem=1.76+(.41+.26*side)*turn
    tip=cos(angle)*hem
    hide=np.clip((abs(t)-.796)/.196,0.,1.)
    hide=hide*hide*(3.-2.*hide)
    # Intersect each spoke of the band with the leading ellipse.
    # Matching the two ellipses by angle instead would double the cloth
    # back on itself where it vanishes into the band at the temples.
    xb,zb=81.*sin(a),92.*cos(a)
    A=(xb/82.8)**2+(zb/107.5)**2
    B=28.*zb/107.5**2
    outer=(B+np.sqrt(B*B+A*(1.-(28./107.5)**2)))/A
    h=np.arcsin(np.clip(xb*outer/82.8,-1.,1.))
    scale=1.+f*((outer-1.)*(1.-hide)+.017*hide)+tip/np.hypot(xb,zb)
    x=xb*scale*(1.+.069*f*(1.-hide))
    z=-67.+zb*scale
    # Wrapping the bill over an oval last produces a much deeper
    # transverse bend than the front-to-back bend. The tips turn back
    # once, in the shadow of the headband.
    back=_base(a)+3.72+.64*sin(6*a+.44)+.42*sin(12*a-.2)-_temple(a)-_drop(a)
    edge=30.8-18.3*sin(h)**2-2.61*sin(h)-.59*sin(3.3*t-.2)
    # Dip just inside the two widest points. The rim then rounds
    # upwards into the band instead of ending in a pair of sharp tips.
    edge-=(6.8-1.1*t-side*(1.61+.11*t))*turn-(1.46+.18*side)*sin(h)**3
    edge+=4.83*_bell(abs(t)-.86,.067)
    edge=edge*(1.-hide)+back*hide
    y=back*(1.-f)+edge*f+hem*sin(angle)
    y+=1.54*sin(f*pi)+.66*sin(5.*t+1.6)*f
    p=np.stack((x,y,z),axis=-1)
    return _sheet(p,83.*a,(f-1.)*(outer-1.)*np.hypot(xb,zb)+tip,22,.881+.077*sin(angle)+.038*f)


def parts():
    # Each row defines lateral and sagittal radii, height, head tilt
    # fraction, centre depth and contact attenuation.
    band=_profile([(80,90,11,1,-67,.51),(80.5,92,7,1,-67,.72),
                   (83,95,6,1,-67,.86),(85.2,96,7,1,-67,.93),
                   (85.8,96.6,10,1,-67,.99),(86.6,97,17,1,-67,.97),
                   (87.1,97.2,25,1,-67,.9),(86.4,96,33,1,-67,.7)],21,320,33)
    crown=_profile([(84,95,27.5,1,-67,.64),(89,99,27.6,1,-67,.77),
             (92.8,102,27.9,1.04,-67,.88),(98.6,106,29.7,1.08,-68,.93),
             (104.6,111,34.,1.03,-69,.99),(105.7,113,46.,.94,-70,1.),
             (101.7,111,58.,.88,-71,1.),(95,108,71.,.77,-73,1.),
             (88.6,101,83,.64,-75,1.),(78,91,94,.55,-77,1.),
             (68,78,104,.39,-78,1.),(48,60,111,.26,-78,1.),
             (30,40,116,.14,-79,1.),(14,20,120.,.058,-79,.98),
             (4.3,4.3,122.4,0,-79,.75)],20,448,127)
    bead=_profile([(85,96,25.5,1,-67,.74),(87.2,98,26,1,-67,.95),
                   (88,98.3,27,1,-67,1.),(87.1,97,28,1,-67,.8)],23,320,10)
    button=_profile([(4,4,120,0,-79,.74),(5.6,5.6,122.4,0,-79,.94),
                     (4.9,4.9,123.9,0,-79,1.),(3.,3.,124.5,0,-79,1.),(.005,.005,124.8,0,-79,1.)],
                     24,64,19)
    return [crown,band,_brim(),bead,button]
