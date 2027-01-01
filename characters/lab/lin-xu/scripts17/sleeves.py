"""Short cotton sleeves for the pocket pose. Local millimetres, +Z front."""
import numpy as np
from scipy.interpolate import PchipInterpolator


def ramp(t):
    t=np.clip(t,0.,1.)
    return t*t*(3.-2.*t)


def arc(x,w):
    return np.exp(-(x/w)**2)


def sleeves(name,v,light,uv):
    """Use the same 40 stations around each panel and its two turned edges."""
    n,rem=divmod(len(v),41)
    assert rem==0 and n in (54,13,4)
    s=np.sign(v[:,0].mean())
    theta=np.tile(np.linspace(-np.pi,np.pi,41),n)
    # Preserve coincident pattern edges, including the hidden inner sleeve seam.
    theta[40::41]=-np.pi
    u,f=np.cos(theta),np.sin(theta)
    j=np.repeat(np.arange(n),41)
    # Side seam folded to a point between the front and back cuff panels.
    # Taper the peak over a short arc without rising at the entire outer hem.
    peak=np.exp(-5.25*np.sqrt((theta-.036*s)**2+.0007)) * 1.16
    bias=2.65*np.sin(2*theta-.58*s)+1.45*np.cos(3*theta+.61*s)
    high=-434.5+1.8*s+4.25*f-3.8*u+4.8*peak+bias
    low=high-53.3-2.2*np.sin(theta+.33*s)
    # Both the turnback and inner sleeve end at this same continuous crease.
    seam=209.9+u*(51.+1.1*s)+1.65*np.sin(2*theta+.37*s)
    depth=-121.7+f*(62.9+1.25*s)+2.35*np.sin(3*theta-.42*s)
    if n==54:
        # Fit the garment centreline to the bent right and left arms.
        # Keep the underlying cap and the first part of the shoulder untouched.
        knots=[6,12,19,28,36,44,48,53]
        def interp(vals):
            return PchipInterpolator(knots,vals)(np.maximum(j,6))
        x=interp([162,170,179,188,197,204,207,210])
        z=interp([-81,-82,-85,-90,-99,-111,-116,-122])
        width=interp([44,51,51.5,52.6,53,53.5,52.5,51.])
        radius=interp([67,74,75,74,71.5,66,64,63])
        # A hanging fold starts at the armhole. Tension over the outer elbow
        # and compression nearer the underarm draw the two faces differently.
        t=(j-6)/47.
        fading=ramp((j-6)/6.)*ramp((53-j)/8.)
        pleat=u-.31-.42*t+.09*s+.14*f
        drag=(5.4*arc(pleat-.21,.18)-6.3*arc(pleat,.12))*arc(j-25,17)
        side=u-.014*(j-26)-.09*s+.19*f
        flute=(4.8*arc(side+.62,.23)-3.5*arc(side+.39,.15))*arc(j-33,17)
        elbow=(j-41.5+u*6.2+2.8*f+1.65*s)
        press=(4.1*arc(elbow,2.2)-4.3*arc(elbow+2.4,1.45))*ramp(.43-u)
        grain=1.2*np.sin(theta*7+.118*j+.83*s)+.84*np.cos(4*theta-.091*j+.57*s)
        roll=(1.32*drag+1.18*flute+press+grain)*fading
        mix=ramp((j-6)/7.)
        tuck=ramp((j-44)/9.)
        a=x+u*(width+roll)
        b=v[:,1]+2.7*np.sin(.15*j+u+.27*s)*fading
        c=z+f*(radius+roll)
        shell=np.c_[a*s,b,c]
        target=np.c_[s*seam,low+3.9+6.25*(53-j),depth]
        shell+=(target-shell)*tuck[:,None]
        v+=(shell-v)*mix[:,None]
        light[:]=light*(1.-.23*arc(pleat,.13)*fading-.12*arc(elbow+2.,1.8)*ramp(.4-u))
        light*=1.-.255*ramp((high+11.-v[:,1])/16.)
    else:
        # Draft a physical turnback. Three narrow strips round each cut edge,
        # then continue under the shirt. Returning the wing into the dark
        # cloth closes the crescent of air that was visible at quarter view.
        upper=uv[:,0].mean()>1170
        t=j/12. if n==13 else np.full_like(theta,0. if upper else 1.)
        crease=1.05*np.sin(4*theta+.36*s)+.64*np.cos(7*theta+.21*s)
        outer=(1.-t)**1.09
        ease=5.55+6.8*outer+1.45*np.sin(np.pi*t)+crease
        wing=(27.6+2.55*s)*peak*outer
        a=seam+ease*u+wing-2.1*outer
        b=high+(low-high)*t+2.6*np.sin(theta*2+.31*s)*outer+2.48*s*peak*outer
        c=depth+f*ease+(11.65+6.15*np.minimum(f,0.))*outer
        uv[:,0]=7.2*(164.13+4.75*t+.047*np.cos(3*theta)+.033*np.sin(5*theta+s))
        if n==4:
            if upper:
                # Rounded edge turns down before it dives into the underlayer.
                h=np.choose(j,[0.,.071,.232,1.])
                a+=(seam-8.3*u-4.2-a)*h
                c+=(depth-9.1*f+6.4-c)*h
                b+=np.choose(j,[0.,.75,-.49,-11.75])
            else:
                h=np.choose(j,[0.,.195,.56,1.])
                a+=(seam-a)*h
                c+=(depth-c)*h
                b+=np.choose(j,[0.,-.5,.74,3.9])
            light*=np.choose(j,[1.,.96,.91,.66])
        else:
            light*=1.-.16*arc(t-.963,.076)-.12*arc(t-.033,.08)
        v[:]=np.c_[s*a,b,c]
    for array in (v,light):
        start=7*41 if n==54 else 0
        array[start+40::41]=array[start::41]
