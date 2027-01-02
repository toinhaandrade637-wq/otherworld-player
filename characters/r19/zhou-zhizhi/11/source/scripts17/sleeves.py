"""Loose cotton sleeves with a pressed striped turnback. Local millimetres, +Z front."""
import numpy as np
from scipy.interpolate import PchipInterpolator
from scipy.ndimage import gaussian_filter1d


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
    peak=arc(theta-.049*s,.48)
    bias=2.65*np.sin(2*theta-.58*s)+1.45*np.cos(3*theta+.61*s)
    # Pin the upturned tip at the outer seam. The rest of the fold is
    # softer at the front, with a longer return towards the armpit.
    # Let the turnback climb from the underarm, sag just before the
    # tip and roll with the loaded forearm. Both returns share this path.
    pitch=(4.1-1.05*s)*u+1.75*f*np.sin(2*theta+.58*s)
    dip=arc(theta-.43-.11*s,.32)
    high=-434.5-.9*s+6.5*f-1.8*u-2.8*peak+.74*bias+pitch-4.2*dip
    high+=3.55*arc(theta-1.39-.09*s,.74)-3.4*arc(theta-2.62,.58)
    high-=5.5-1.2*s+(3.8+.72*s)*peak
    low=high-46.-2.2*np.sin(theta+.33*s)+1.1*peak+1.6*s*f
    low+=1.9*arc(theta-1.1-.1*s,.49)-4.1*arc(theta-1.39-.09*s,.73)
    # Both the turnback and inner sleeve end at this same continuous crease.
    seam=209.9+u*(51.+1.1*s)+1.65*np.sin(2*theta+.37*s)
    depth=-121.7+f*(62.9+1.25*s)+2.35*np.sin(3*theta-.42*s)
    if n==54:
        # Keep the arm and wrist centreline under the original cap.
        # Keep the underlying cap and the first part of the shoulder untouched.
        knots=[6,12,19,28,36,44,48,53]
        def interp(vals):
            return PchipInterpolator(knots,vals)(np.maximum(j,6))
        x=interp([162,170,179,188,197,204,207,210])
        z=interp([-81,-82,-85,-90,-99,-111,-116,-122])
        width=interp([44,51,54.5,55.6,55,54.5,52.5,51.])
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
        # The high point of the dropped shoulder rolls into a sewn
        # armhole. Use the sleeve's own ring index for grain direction.
        # Draft the sleeve head across the deltoid then down the front
        # and back. A belt around the upper arm would interrupt the fall.
        shoulder=9.6*(u-.24+.015*(j-15))+.31*f+.12*s
        seam_weight=ramp((j-2)/6.)*ramp((31-j)/12.)
        ridge=(.86*arc(shoulder+1.5,1.7)-.98*arc(shoulder,1.34)
               +.48*arc(shoulder-1.73,1.42))*seam_weight
        fold=j-34.+4.2*u-3.1*f+1.9*s
        gather=(3.66*arc(fold,2.5)-3.3*arc(fold-2.2,1.72))*arc(u+.58,.45)
        # A long shallow trough runs down the front from the armhole.
        # The outer cap stays quiet instead of pushing its seam forward.
        fall=u+.18-.26*t-.08*s
        draw=(3.4*arc(fall+.23,.23)-4.25*arc(fall,.16))*arc(j-28,19)*ramp(f)
        # A deep return toward the crook of each elbow pinches the
        # inner cloth. Its outer edge runs back up to the shoulder.
        crease=u+.27-.013*(j-24)+.042*s-.066*f
        length=arc(j-32.,19.)
        channel=(8.7*arc(crease-.24,.26)-9.7*arc(crease,.17))*length
        corner=j-40.+8.3*(u+.19)-2.*f+1.3*s
        buckle=(6.3*arc(corner,2.35)-4.9*arc(corner-2.5,1.82))*arc(u+.17,.42)
        roll=(1.15*drag+.67*flute+press+.57*grain+gather+ridge+.53*draw
              +channel+buckle)*fading
        mix=ramp((j-6)/7.)
        tuck=ramp((j-44)/9.)
        a=x+u*(width+roll)
        b=v[:,1]+2.7*np.sin(.15*j+u+.27*s)*fading
        c=z+f*(radius+roll-2.85*arc(j-17.,9.)*fading)
        c+=f*arc(crease-.45,.42)*length*fading*4.
        shell=np.c_[a*s,b,c]
        target=np.c_[s*seam,low+3.9+6.25*(53-j),depth]
        shell+=(target-shell)*tuck[:,None]
        v+=(shell-v)*mix[:,None]
        # The source collapses the cap into a doubly traversed line,
        # reversing the angular order of the first ring. End the allowance
        # under the yoke with a small inset of the next intact section.
        cap_centre=v[41:81].mean(0)
        v[:41]=cap_centre+.12*(v[41:82]-cap_centre)+[0.,1.24,0.]
        # Join the closely spaced cap rings to the hanging warp with a
        # continuous slope. The buried yoke and the elbow stay registered.
        cap=arc(j-9.,6.8)*ramp((j-2.)/4.)
        shell=gaussian_filter1d(v.reshape(n,41,3),1.54,axis=0,mode='nearest')
        v+=(shell.reshape(-1,3)-v)*(.84*cap[:,None])
        v[:,0]+=s*cap*(2.43*arc(u-.93,.55)+1.27*f)
        v[:,1]+=cap*(3.68*arc(u-.75,.62)+1.21*f)
        # Broad slack below the yoke turns in at the crook of the arm.
        bias=u-.43+.012*(j-24.)+.067*s
        skirt=fading*arc(j-29.,14.)*(4.9*arc(bias,.25)-3.42*arc(bias-.28,.19))
        v[:,2]+=f*skirt
        v[:,0]+=s*u*.39*skirt
        # The outer sleeve hangs from the cap, then briefly changes
        # direction at the crook. Two unpressed folds fan out from the
        # two ends of the armhole. Leave the underarm and cuff join fixed.
        extent=ramp((j-4.)/8.)*ramp((51.-j)/10.)
        outer=ramp((u+.36)/.92)
        crown=arc(j-9.,6.)*ramp((j-1.)/5.)*ramp((u+.46)/1.06)
        v[:,0]+=s*(3.65*crown+extent*outer*(4.6+1.9*arc(j-28.,11.)))
        v[:,1]+=crown*(5.25+1.45*f)
        # The flattened side of a sleeve reflects along a long crease,
        # instead of wrapping a continuous highlight around the deltoid.
        flute=u-.52+.019*(j-24.)+.08*s+.13*(1.-f)
        fan=u+.13-.016*(j-28.)-.027*s
        panel=(5.8*arc(flute+.23,.27)-5.6*arc(flute,.16))*arc(j-24.,14.)
        panel+=(6.8*arc(fan-.24,.27)-4.4*arc(fan,.19))*arc(j-35.,12.)
        fold=j-42.2+11.*(u+.18)-2.5*f+1.6*s
        panel+=(6.1*arc(fold,1.93)-4.9*arc(fold-2.58,1.49))*arc(u-.32,.43)
        # This seam falls from the top of the dropped shoulder. Narrow
        # turned allowances interrupt the broader cotton highlights.
        piping=(1.66*arc(shoulder-1.09,1.32)-1.29*arc(shoulder+.47,1.04))*seam_weight
        v[:,2]+=f*(extent*(panel+2.84*outer)+piping)
        v[:,0]+=s*u*(extent*.43*panel+piping)
        light[:]=light*(1.-.23*arc(pleat,.13)*fading-.12*arc(elbow+2.,1.8)*ramp(.4-u))
        light*=1.-.255*ramp((high+11.-v[:,1])/16.)
        light*=1.-.12*arc(shoulder,.93)*seam_weight-.26*arc(crease,.18)*length
        # Millimetres from the seam. The high range identifies the
        # sleeve's non-overlapping UV island for the needle marks.
        uv[:,1]=2400.+6.12*(shoulder+np.minimum(j-6.,0.)*2.4+np.maximum(j-23.,0.)*.86)
    else:
        # Draft a physical turnback. Three narrow strips round each cut edge,
        # then continue under the shirt. Returning the wing into the dark
        # cloth closes the crescent of air that was visible at quarter view.
        upper=uv[:,0].mean()>1170
        t=j/12. if n==13 else np.full_like(theta,0. if upper else 1.)
        crease=1.05*np.sin(4*theta+.36*s)+.64*np.cos(7*theta+.21*s)
        outer=(1.-t)**1.09
        ease=5.55+5.2*outer+2.3*np.sin(np.pi*t)+crease
        # A loose tip curls back towards the sleeve rather than running
        # straight from the seam to the edge. Keep both boundary rows.
        bend=np.sin(np.pi*t)
        wing=(11.6-1.9*s)*peak*outer**1.12
        wing+=2.75*arc(theta-.047*s,.27)*outer
        ease+=bend*(2.15*np.sin(3*theta-s*.68)+1.62*arc(theta-1.12,.63))
        ease+=.91*arc(t-.09,.083)-.63*arc(t-.18,.077)+.78*arc(t-.9,.063)
        a=seam+ease*u+wing-2.1*outer
        b=high+(low-high)*t+2.6*np.sin(theta*2+.31*s)*outer+1.35*s*peak*outer
        b+=bend*(2.75*dip-1.68*np.cos(theta*3-.4*s))
        b-=1.88*peak*bend
        # Roll the outer corner into the turn rather than forming a
        # straight, pointed wing. Both return strips inherit the same rim.
        a+=2.6*peak*bend
        b-=(2.6+1.32*s)*peak*outer
        c=depth+f*ease+(9.65+5.15*np.minimum(f,0.))*outer
        c+=bend*(4.7*peak+3.6*arc(theta-1.36,.53))
        # Broaden the front band and turn the outseam into a short
        # pressed point. The top is free, the foot stays on the sleeve.
        # Apply this to the two narrow return pieces too.
        wingline=arc(theta-.049*s,.44)
        corner=arc(theta-.049*s,.218)
        a+=outer*(9.7*wingline+7.2*corner)+3.1*wingline*bend
        b+=outer*(4.35+7.4*wingline+3.55*corner-2.3*dip)
        b+=outer*(1.92*arc(theta-1.1-.11*s,.51)-1.6*arc(theta-2.1,.32))
        c+=outer*(4.8*corner-3.25*arc(theta-.69,.32)+2.39*arc(theta-1.26,.34))
        # A tight pressed turn lies either side of the stitch.
        relief=1.32*arc(t-.081,.063)-1.15*arc(t-.182,.066)
        relief+=.83*arc(t-.906,.065)-.67*arc(t-.825,.068)
        a+=relief*u
        c+=relief*f
        uv[:,0]=7.2*(164.13+4.75*t+.047*np.cos(3*theta)+.033*np.sin(5*theta+s))
        if n==4:
            if upper:
                # Rounded edge turns down before it dives into the underlayer.
                # Use millimetres for the turned lip, so the pointed seam
                # has the same thickness as the inner side of the cuff.
                width=np.maximum(4.,np.hypot(seam-8.3*u-4.2-a,depth-7.8*f+5.6-c))
                h=np.choose(j,[0.,1.21/width,3.32/width,1.])
                a+=(seam-8.3*u-4.2-a)*h
                c+=(depth-7.8*f+5.6-c)*h
                b+=np.choose(j,[0.,.92,-.63,-15.4-7.8*wingline])
            else:
                h=np.choose(j,[0.,.195,.56,1.])
                a+=(seam-a)*h
                c+=(depth-c)*h
                b+=np.choose(j,[0.,-.87,.94,3.9])
            light*=np.choose(j,[1.,.96,.91,.66])
        else:
            light*=1.-.16*arc(t-.963,.076)-.12*arc(t-.033,.08)
        v[:]=np.c_[s*a,b,c]
    # Carry the turned cuff past the elbow toward the forearm. Extend
    # the woven body over several rings and move all three return
    # pieces together so the two stitched edges still meet at rest.
    hang=ramp((j-41.)/11.) if n==54 else 1.
    outerEdge=arc(theta-.06*s,.56)
    v[:,1]-=hang*(16.8+1.08*s+1.25*f-1.8*outerEdge)
    v[:,2]+=hang*(2.5+4.8*f)
    v[:,0]+=s*hang*(2.1*u+2.5*outerEdge)
    for array in (v,light):
        array[40::41]=array[::41]


def finish_sleeve(o,v,light,uv,ix):
    """Fair each cut on the cylinder, leaving the turned edges coincident."""
    from scipy.interpolate import CubicSpline
    h=len(v)//41
    assert h in (54,13,4)
    # Bending in the underarm runs across the original sparse radial rows.
    # Smooth the widest changes in direction on the sleeve only. The cap,
    # piping, and terminal rings stay registered to the adjoining panels.
    shell=v.reshape(h,41,3)
    if h==54:
        j=np.arange(h)
        band=ramp((j-1.)/7.)*ramp((52.-j)/6.)
        around=gaussian_filter1d(shell[:,:40],.86,axis=1,mode='wrap')
        around=gaussian_filter1d(around,.62,axis=0,mode='nearest')
        shell[:,:40]+=.69*band[:,None,None]*(around-shell[:,:40])
        shell[:,40]=shell[:,0]
    w=121
    q=np.linspace(0,40,w)
    # Angular knots are periodic. UVs have a deliberate cut at the inseam.
    knots=np.arange(41)
    vv=CubicSpline(knots,shell,axis=1,bc_type='periodic')(q)
    ll=CubicSpline(knots,light.reshape(h,41),axis=1,bc_type='periodic')(q)
    tex=CubicSpline(knots,uv.reshape(h,41,2),axis=1)(q)
    if h==54:
        yy=np.arange(h)
        y=np.linspace(0,h-1,2*h-1)
        # A bounded first step keeps the cap inside the shoulder.
        vv=PchipInterpolator(yy,vv)(y)
        ll=PchipInterpolator(yy,ll)(y)
        tex=PchipInterpolator(yy,tex)(y)
        h=len(y)
    i=np.arange(h-1)[:,None]*w+np.arange(w-1)
    t=i[:,:,None,None]+np.array([[0,1,w+1],[0,w+1,w]])
    if ix.ravel()[1]!=1:
        t=t[:,:,:,[0,2,1]]
    o['values']={'ix':t.reshape(-1,1)}
    return vv.reshape(-1,3),ll.ravel(),tex.reshape(-1,2)
