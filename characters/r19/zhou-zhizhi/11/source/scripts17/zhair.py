"""Zhou Zhizhi: chestnut lengths, ear tucks and windings under a peaked cap.

Both BOB streams are in head coordinates. Store Y at 64/mm for the long
lengths, and X and Z at 128/mm. The roots and free ends agree at both LODs.
"""
import struct
import numpy as np
from scipy.interpolate import CubicSpline
from groom import OUT, O, shell, step, spline_controls
from zhat import _base, _temple

rng=np.random.default_rng(216701)
pi=np.pi
sin,cos=np.sin,np.cos


def rand(n):
    return rng.random(n)


def noise(n):
    return np.clip(rng.standard_normal(n),-2.3,2.3)


def _lay_back(x,y,z,layer):
    # Back profile through the nape, deltoid, shoulder ruffles, gathered
    # bodice and waist. The centre of the neckline projects beyond the
    # back, but the straps are farther forward at the outer shoulders.
    d=-y
    wall=np.interp(d,[104,135,154,185,219,237,249,268,286,326,365,395,407,432,470],
                     [140,146,149,152,156,163,175,174,169,170,167,162,165,174,180])
    ease=step((d-114.)/56.)
    flank=step((abs(x)-14.)/95.)
    hollow=step((d-223.)/37.)*(1.-step((d-387.)/46.))
    clearance=-wall+flank*(4.+18.*hollow)
    # The light underlayer drapes closer to the body, whereas the
    # heavier outer curls retain their turns beyond the scapula.
    travel=step((d-81.)/88.)
    z+=travel*(17.+5.*step((d-221.)/68.)+7.*step((d-300.)/95.)
               +5.*flank-3.4*layer[:,None])
    gap=z-clearance
    z-=.5*ease*(gap+np.hypot(gap,4.7))
    z+=.5*(np.hypot(z+247.,4.)-(z+247.))


def _lengths(n,t,fly):
    # Locks turn at different heights. The outer layer falls over a
    # shorter underlayer at the nape, splitting again over the scapula.
    size=6 if fly else 94
    groups=(n+size-1)//size
    def family(a):return np.repeat(a,size)[:n]
    shape=family((np.arange(groups)+rand(groups))/groups*2.-1.)
    q=shape+.016*noise(n)
    strength=family(rand(groups))
    layer=np.clip(strength+.051*noise(n),0.,1.)
    wave=family(rand(groups)*pi*2)
    crest=family(noise(groups))
    ang=pi-q*1.103-.029*noise(n)
    root=shell(ang,.044+.30*rand(n),-1.48)-O
    lower=shell(ang,-.193-.014*noise(n),2.28+1.27*layer)-O
    x=sin(1.31*q)
    a=abs(x)
    # Combine small locks into independently twisting larger windings.
    # As weight drops away, narrow each winding around its own core.
    lane=np.floor((shape+1.)*7)
    mid=(lane+.5)/7.-1.
    tier=np.floor(strength*2.999)
    spin=lane*2.39996+2.36*tier
    drift=sin(spin+.9)
    depth=17.-36.*layer
    long=409.-48.*a**3+15.*crest+8.*noise(n)-66.*(rand(n)**7)
    long+=22.*drift+14.*cos(1.54*spin)-16.*(1.-layer)
    # Length dispersal instead of a horizontal cut across the lowest curls.
    long-=np.maximum(0.,long-446.)*.82
    long=296.+.5*(long-296.+np.hypot(long-296.,12.))
    if fly:long+=17.*rand(n)
    def key(px,h,pz):
        return np.stack(np.broadcast_arrays(px,h,pz),axis=-1)
    # The hair leaves the cap behind the ears. Roll it clear of both
    # shoulder tapes before letting it turn back towards the waist.
    knots=[root,lower,
       key((69.+14.*layer)*x,-46.,-149.-21.*layer+31.*q*q),
       key((75.+16.*layer)*x,-86.,-148.-32.*layer+47.*q*q),
       key((80.+18.*layer)*x,-126.,-162.-34.*layer+37.*q*q),
       key((85.+19.*layer)*x,-161.,-184.-31.*layer+24.*q*q),
       key((90.+17.*layer)*x,-199.,-207.+depth+16.*q*q),
       key((90.+15.*layer)*x,-243.,-212.+depth+14.*q*q),
       key((88.+14.*layer)*x,-290.,-205.+depth+12.*q*q),
       key((87.+11.*layer)*x,-290.-(long-290.)*.37,-209.+depth+9.*q*q),
       key((85.+8.*layer)*x,-290.-(long-290.)*.74,-218.+depth+8.*q*q),
       key((80.+6.*layer)*x,-long,-212.+depth+9.*q*q)]
    p=CubicSpline(np.linspace(0.,1.,len(knots)),np.array(knots),axis=0,
                  bc_type='natural')(t).transpose(1,0,2)
    x,y,z=np.moveaxis(p,-1,0)
    tail=step((-y-109.)/244.)
    flow=step((-y-10.)/57.)
    phase=wave[:,None]+y*(.042+.0048*crest[:,None])
    width=flow*(.26+.74*tail)
    twist=spin[:,None]+y*(.031+.0022*drift[:,None])
    # Retain a loose underlayer between the twisting surface locks.
    # Compressing all the layers equally opens regular slots at the back.
    split=step((-y-53.)/169.)*(.36+.64*step((layer[:,None]-.12)/.51))
    # Distinctive C and S bends continue out of the silhouette at the ends.
    x+=width*(13.9*sin(twist)+6.4*cos(.52*twist)+3.8*sin(.91*phase))*(.58+.42*layer[:,None])
    z+=width*(14.1*cos(twist)+6.9*sin(.72*twist)+3.55*cos(.97*phase))
    x+=flow*(3.7*sin(.026*y+shape[:,None]*3.2)-.008*y)
    x+=split*(1.31*(mid-q)*86.*cos(1.31*q))[:,None]
    z+=split*((layer-(tier+.5)/3.)*30.)[:,None]
    x+=split*split*(6.8*sin(twist*.72)+6.1*cos(twist*1.88))
    z+=split*split*(5.7*cos(twist*1.32)+5.4*sin(twist*1.87))
    # Loose hairs retain the same natural turn but leave each lock at
    # different heights. The finest wisps are retained in both LODs.
    stray=(1.13+rand(n)**5*(9.1 if fly else 3.8))[:,None]
    fuzz=(y*.04+rand(n)[:,None]*(2*pi))
    x+=flow*stray*(sin(fuzz)+.37*sin(1.74*fuzz))
    z+=flow*stray*cos(fuzz*.86)
    if fly:
        x+=flow*np.sign(shape[:,None])*a[:,None]**3*(4.+5.1*sin(fuzz*.52))
    # Fan the underlayer below the lobes, leaving a little more
    # volume on the right and preserving the waist-length silhouette.
    release=step((-y-16.)/46.)*(1.-step((-y-151.)/105.))
    x+=release*step((abs(x)-29.)/43.)*(np.sign(x)*(1.5+2.6*sin(phase))+1.05)
    # Divide each long section into smaller, staggered waves. Vary both
    # pitch and radial position along a lock while leaving roots and ends
    # fixed. Keep a dark underlayer so no new parts open on the nape.
    ribbon=np.floor(np.arange(n)/float(3 if fly else 13))
    loose=sin(ribbon*2.39996+.67*crest)[:,None]
    arc=flow*(1.-t[None,:]**5)*(.32+.68*layer[:,None])
    wisp=y*(.061+.012*loose)+wave[:,None]+loose*1.9
    swell=arc*(2.6+1.3*loose)
    x+=swell*(sin(wisp)+.43*sin(phase*.61+loose))
    z+=swell*(cos(wisp*.92)-.52*cos(twist*.71+loose))
    _lay_back(x,y,z,layer)
    seed=41.+10.*drift+6.*crest+8.*sin(wave)+noise(n)*9.
    return p,seed


def _sides(n,t,fly):
    # A graduated layer from the mastoid to the shoulder. Each family
    # has its own turn, length and place in the section behind the ear.
    size=4 if fly else 19
    m=(n+size-1)//size
    def family(v):return np.repeat(v,size)[:n]
    sign=family(np.where(np.arange(m)%2==1,1.,-1.))
    right=(sign>0).astype(float)
    rank=family(rand(m))
    a=rank+.045*noise(n)
    back=family(rand(m))+.042*noise(n)
    bias=family(noise(m))
    phase=family(rand(m))*2*pi
    root=shell(sign*(1.32+.59*back),.186+.29*rand(n),-1.48)-O
    # Both sides leave the hat behind the upper helix.
    length=263.+47.*bias+31.*a+9.*noise(n)
    length=219.+np.logaddexp(0.,(length-219.)*.12)/.12
    length-=np.maximum(0.,length-366.)*.93
    def key(x,y,z):
        return np.stack(np.broadcast_arrays(sign*x,y,z),axis=-1)
    knots=[root,
        key(70.+6.*a,13.-6.*back,-77.-22.*back),
        key(72.+7.*a+1.2*right,-3.-6.*back,-102.-15.*back),
        key(69.+17.*a+2.6*right,-27.,-102.-18.*back),
        key(67.+18.*a+2.7*right,-57.,-91.-26.*back),
        key(66.+23.*a+2.5*right,-87.,-103.-29.*back),
        key(68.+34.*a+6.*right,-119.,-123.-35.*back),
        key(74.+38.*a+6.*right,-151.,-157.-29.*back),
        key(79.+36.*a+4.*right,-179.,-180.-25.*back),
        key(84.+30.*a,-194.-.34*(length-194.),-188.-32.*back),
        key(79.+26.*a,-194.-.69*(length-194.),-191.-31.*back),
        key(73.+21.*a,-length,-193.-29.*back)]
    p=CubicSpline(np.linspace(0.,1.,len(knots)),np.array(knots),axis=0,
                  bc_type='natural')(t).transpose(1,0,2)
    x,y,z=np.moveaxis(p,-1,0)
    turn=phase[:,None]+y*(.041+.005*bias[:,None])
    fall=step((-y-22.)/67.)
    sub=rand(n)[:,None]*2*pi+.059*y
    stray=rand(n)**4*(9.8 if fly else 3.6)
    curl=fall*(3.8+step((-y-127.)/80.)*6.4)
    x+=curl*(sin(turn)+.48*cos(1.61*turn))
    x+=fall*((1.1+stray[:,None])*cos(sub)+2.1*sin(.93*turn))
    z+=curl*(cos(turn)+.43*sin(1.42*turn))
    z+=fall*((1.2+stray[:,None])*sin(sub))
    if fly:x+=fall*(sign*a**2)[:,None]*(5.2+4.7*sin(turn*.62))
    # The main fall follows the back of the ears. A small separate
    # lock on each side rolls forward, then rejoins it at the neck.
    falloff=step((-y-11.)/42.)*(1.-step((-y-148.)/82.))
    x+=falloff*sign[:,None]*(1.8+2.4*right[:,None]+2.3*sin(turn))
    # Less volume at the shoulder. Keep the torsion of each lock
    # instead of forcing the entire silhouette against a fixed boundary.
    x-=sign[:,None]*falloff*(2.3+2.3*step((-y-91.)/70.))
    # Smaller curls emerge at the rim of the cap, then fall away at
    # different heights. Do not change the underlying bulk of the fall.
    peel=step((-y-9.)/35.)*(1.-step((-y-116.)/63.))
    hook=phase[:,None]+.013*y*bias[:,None]+turn*.68
    x+=sign[:,None]*peel*(1.89*sin(hook)+1.38*cos(turn*1.47))
    z+=peel*(2.67*cos(hook)+1.34*sin(turn*.87))
    winding=family(np.arange(m)//2)
    # Individual free fibres peel away in small, unequal batches.
    # Avoid a solid, detached ribbon curving around the ear.
    escaped=(winding % (8 if fly else 29))==1
    escaped &= ((np.arange(n) % size)<(1 if fly else 3))
    if np.any(escaped):
        h=-y[escaped]
        bend=bias[escaped,None]
        flank=right[escaped,None]
        direction=sign[escaped,None]
        turnY=h+7.4*bend+5.3*(back[escaped,None]-.5)-flank*7.5
        arc=CubicSpline([-9,0,12,25,46,65,88,114,147,174,205],
                        [73,76,81,90,99,100,94,94,107,115,111],
                        bc_type='natural')(np.clip(turnY,-9.,205.))
        f=step((h-4.)/27.)*(1.-step((h-146.)/57.))
        bow=sin(turn[escaped]*1.06)
        arc+=flank*(3.1+1.87*bow)+2.9*bend+1.65*bow+1.69*sin(sub[escaped])
        # Let each lock part from its parent at a different distance.
        # Keep the root behind the ear until the helix is clear.
        emergence=.71+.23*rank[escaped,None]
        blend=1.-step((h-8.)/21.)*(1.-emergence)
        x[escaped]+=f*blend*(direction*arc-x[escaped])
        front=CubicSpline([-10,5,20,40,69,94,124,148,183,205],
                          [-32,-40,-51,-66,-81,-102,-126,-156,-182,-193],
                          bc_type='natural')(np.clip(turnY,-10.,205.))
        front+=2.3*bow-5.6*back[escaped,None]+1.4*cos(sub[escaped])
        z[escaped]+=step((h-45.)/41.)*f*(.47+.53*blend)*(front-z[escaped])
    _lay_back(x,y,z,back)
    return p,37.+12.*rank+7.*bias+noise(n)*9.-escaped*4.


def _temples(n,t,fly):
    # Sweep over the upper rim of the helix. A fraction of the hairs
    # stay in front, catching the light against the temples and lobe.
    size=5 if fly else 17
    m=(n+size-1)//size
    def family(a):return np.repeat(a,size)[:n]
    s=np.where(family(rand(m))>.5,1.,-1.)
    a=.85+.55*rand(n)
    root=shell(s*a,.19+.37*rand(n),-1.48)-O
    lock=family(rand(m))
    inner=family(rand(m))+.079*noise(n)
    reach=family(rand(m))+.085*noise(n)
    bias=family(noise(m))+.31*noise(n)
    def key(x,y,z):
        return np.stack(np.broadcast_arrays(x*s,y,z),axis=-1)
    # At eye height the helix projects past the side of the skull.
    # Sweep from temple to mastoid ABOVE that rim. A few short shafts
    # stay in front of the tragus and terminate before reaching the ear.
    flank=(s>0.).astype(float)
    fringe=lock<np.where(flank,.15 if fly else .036,.16 if fly else .046)
    # Keep most of the mass over the helix, with a light veil crossing
    # just its upper crease. Its lower boundary varies from lock to lock.
    lift=reach*8.+1.25*bias-2.5*flank
    sweep=step((.89-lock)/.64)*(9.5+1.55*bias+1.03*inner)
    breakaway=lock>np.where(flank,.84 if fly else .961,.88 if fly else .974)
    arc=breakaway*(3.7+1.2*inner)
    rim=1.3*bias+1.1*inner
    knots=[root,
           key(67.+5.*inner,18.+4.*reach,-20.-16.*inner+1.5*bias),
           key(69.+5.*inner,6.+lift,-34.-9.*inner+1.5*bias),
           key(72.+6.*inner,-5.+lift-.52*sweep,-45.-10.*inner+1.5*bias),
           key(75.+4.*inner,-10.+lift-.99*sweep,-61.-7.*inner+1.3*bias),
           key(76.8+3.*inner,-10.+lift-.92*sweep,-79.-8.*inner+1.25*bias),
           key(75.+3.*inner,-11.+lift-.65*sweep,-98.-5.*inner+rim),
           key(71.+10.*inner+arc,-22.+5.*reach,-102.-6.*inner+rim),
           key(70.+14.*inner+1.6*arc,-35.+4.*reach,-96.-8.*inner+rim),
           key(69.+16.*inner+1.75*arc,-49.+3.*reach,-85.-18.*inner+rim),
           key(72.+13.*inner,-72.-15.*reach,-118.-17.*inner),
           key(84.+16.*inner,-110.-31.*reach,-150.-19.*inner)]
    p=CubicSpline(np.linspace(0.,1.,len(knots)),np.array(knots),axis=0,
                  bc_type='natural')(t).transpose(1,0,2)
    # Vary the curl and length by follicle family. Taper these strands
    # in front of the sideburn instead of drawing a line across the pinna.
    short=12.+14.4*inner+5.*reach+2.2*bias+1.35*flank
    bend=2.45*bias+2.*flank-4.*reach
    tips=[root,
          key(66.+3.*inner,16.+5.*reach,-19.-7.*inner),
          key(69.+3.*inner,7.+3.*reach,-28.-6.*inner+bend),
          key(71.+2.*inner,-.22*short,-36.-6.*inner+bend),
          key(72.+2.*inner,-.55*short,-41.-6.*inner+bend),
          key(71.+3.*inner,-.84*short,-43.-8.*inner+.73*bend),
          key(70.+3.*inner,-short,-43.-9.*inner+.83*bend)]
    p[fringe]=CubicSpline(np.linspace(0.,1.,len(tips)),np.array(tips)[:,fringe],axis=0,
                           bc_type='natural')(t).transpose(1,0,2)
    # The foremost section is brushed diagonally across the upper helix,
    # passing in front of the ear before curling around its outside edge.
    # Keep most of the sweep to the left. Stagger the families so its
    # edge graduates into the fine hairs without a straight parting.
    veil=(lock>.25)&(lock<np.where(flank,.343,.391))
    group=family(np.arange(m))
    free=veil&((np.arange(n)%size)<(1 if fly else 2))
    wave=group%3
    # Only the lightest ends cross the bowl. Vary the path through
    # depth as well as height so they remain separate in profile.
    height=(reach-.5)*8.3+1.27*bias+2.25*flank+2.64*(wave-1)-1.66
    depth=5.8*(inner-.5)+1.32*bias
    breadth=2.35*(inner-.5)+.98*bias
    curl=free*(.73+.13*wave+.093*bias)
    bow=1.85*(inner-.5)+2.32*(wave-1)+1.13*bias
    # Comb the high locks obliquely towards the brim, leaving a few
    # lower ones to detach and cross the upper rim. Change their slope
    # as well as curvature so a side view never shows a single band.
    drift=np.tanh(.62*bias+1.74*(inner-.5)-.6*(wave-1.))
    lift=3.8*drift-.6-.65*(1.-flank)
    arc=2.6-1.5*drift+1.05*sin(13.*lock)
    near=[root,
          key(68.+2.*inner,14.+reach,-28.+depth),
          key(70.9+.62*breadth,3.+.42*height,-37.+depth),
          key(72.3+.78*breadth+.75*arc+.6*curl,-4.+.65*height+.52*lift,-44.+depth),
          key(73.1+breadth+arc+1.6*curl,-10.+height+lift,-51.+depth+1.55*drift),
          key(75.7+breadth+arc+2.4*curl,-14.+height-.38*bow+1.5*lift,-58.+depth+2.4*drift),
          key(79.3+.89*breadth+.83*arc+3.7*curl,-18.+height-.64*bow+1.23*lift,-65.+depth+1.8*drift),
          key(82.7+.75*breadth+.71*arc+4.6*curl,-21.+.95*height-.72*bow+.77*lift,-74.+depth+3.*curl),
          key(83.1+.72*breadth+.56*arc+6.8*curl,-26.+height-.37*bow+.54*lift,-85.+depth+5.*curl),
          key(83.4+breadth+9.3*curl,-37.+height,-97.+depth+9.*curl),
          key(84.+breadth+(10.+1.85*wave)*curl,-55.+height,-108.+depth+10.*curl),
          key(84.+1.7*breadth+(6.8+1.44*wave)*curl,-77.+height,-114.+depth+7.*curl),
          key(84.+1.8*breadth+3.*curl,-91.-6.*reach,-126.+depth+3.*curl)]
    # Most of this section has broken ends. Only a fine inner strand
    # crosses the ear, turning round the top of the helix. The shorter
    # hairs fall from the same roots but taper before the concha.
    finger=np.arange(n)%size
    cross=veil&((finger+group)%size < (2 if fly else 6))
    loose=veil&~cross
    # Move the bend up to the top of the ear. With the top partially
    # covered by the cap the lower rim is still visible in profile.
    rise=7.9+2.6*(1.-flank)+1.7*drift
    for point,weight in zip(near[3:11],(.28,.63,.86,1.,1.07,1.08,.68,.14)):
        point[:,1]+=weight*rise
    p[cross]=CubicSpline(np.linspace(0.,1.,len(near)),np.array(near)[:,cross],axis=0,
                        bc_type='natural')(t).transpose(1,0,2)
    # A few tips curl toward the tragus, others fan back to meet the
    # longer section. Keep the dark central streak above the ear bowl.
    curlBack=np.sin(2.4*group+1.97*inner)
    scatter=sin(3.1*bias+1.26*finger)
    fall=19.+4.8*curlBack+2.8*scatter+3.6*reach-1.5*flank
    turn=5.5*drift+4.4*curlBack+2.8*scatter
    outer=2.9*inner+1.5*drift+1.2*scatter
    ends=[root, near[1], near[2],
          key(72.5+.55*outer,1.-.19*fall+.42*height,-43.+.67*depth),
          key(73.8+.98*outer,-.41*fall+.35*height,-50.+.46*turn),
          key(75.8+1.04*outer,-.60*fall+.25*height,-56.+.68*turn),
          key(77.2+.87*outer,-.78*fall,-60.+.83*turn),
          key(77.9+outer-.59*curlBack,-fall,-63.+turn)]
    p[loose]=CubicSpline(np.linspace(0.,1.,len(ends)),np.array(ends)[:,loose],axis=0,
                         bc_type='natural')(t).transpose(1,0,2)
    # Comb neighbours together through the hat and release a few
    # hairs gradually at each end. Avoid noisy, equally spaced flecks.
    phase=2*pi*inner[:,None]+(.39*noise(n))[:,None]+(8.+.73*bias[:,None])*t
    spread=step(t/.52)[None,:]*(1.12+rand(n)[:,None]**5*(3.7 if fly else 1.95))
    spread[fringe]*=1.28
    spread[veil]*=1.12
    # A few warm, individually visible fibres peel away from each fan.
    h=-p[veil,:,1]
    fan=step((h+7.)/17.)*(1.-step((h-25.)/24.))
    p[veil,:,1]+=fan*(.91*sin(phase[veil]*1.7)+.74*cos(phase[veil]*1.16))
    p[:,:,0]+=spread*sin(phase)
    p[:,:,1]+=spread*cos(phase*.71)
    p[:,:,2]+=spread*sin(phase*1.38)
    shortEnd=fringe
    # Vary the exposed lengths without moving any roots. A different
    # release point on each side breaks the line of tips near the ear.
    weight=step((t-.43)/.57)[None,:]*shortEnd[:,None]
    p[:,:,1]+=weight*(2.6*bias[:,None]+1.1*s[:,None])
    return p,39.+6.*bias+noise(n)*7.-fringe*4.


def strands(n,samples,fly):
    t=np.linspace(0.,1.,samples)
    clumps=[]
    nshort=int(n*(.19 if fly else .058))
    sides=int(n*(.48 if fly else .142))
    rest=n-nshort-sides
    while rest:
        part=min(rest,6470)
        clumps.append(_lengths(part,t,fly))
        rest-=part
    clumps.append(_sides(sides,t,fly))
    clumps.append(_temples(nshort,t,fly))
    p,seed=map(np.concatenate,zip(*clumps))
    assert np.isfinite(p).all()
    diameter=(.044 if fly else .072)*(1.+.142*noise(n))
    diameter[-nshort-sides:-nshort]*=.81
    end=p[-nshort:,-1,1]
    veil=(end<-87.)&(end>-101.)
    diameter[-nshort:]*=np.where(end>-52.,.46,np.where(veil,.49,.64))
    taper=.58+.22*rand(n)
    width=diameter[:,None]*(1.-.946*step((t-taper[:,None])/(1.-taper[:,None])))
    width*=.86+.14*step(t/.12)
    # Thin escaped ends use analytic alpha. Preserve the distribution
    # of pigments when subjects are viewed at reduced strand density.
    score=rand(n)+.53*step((abs(p[:,-1,0])-72.)/23.)-.42*step((diameter-.04)/.05)
    # Sparse temple ends need continuous coverage rather than isolated
    # depth-writing pixels on the skin, also at mobile strand density.
    score[-nshort:]+=1.8*(p[-nshort:,-1,1]>-98.)
    split=int(np.ceil(.76*n))
    order=np.argpartition(score,split)
    rng.shuffle(order[:split])
    rng.shuffle(order[split:])
    return p[order],width[order],np.clip(seed[order].round(),0,63).astype(int)


def _under_band(q):
    # Fit in the oval of the inner band until the hair clears the lip.
    # Apply to recovered B-spline controls: the interpolated samples stay
    # inside their convex hull, including on the coarser phone stream.
    x,y,z=np.moveaxis(q,-1,0)
    # The lower edge of the pinna reaches 46 mm below eye level.
    # Allow the full fall to regain depth below it. Preserve the short
    # sideburns in front of the ear and leave every scalp root intact.
    # Short front locks end at the nape. Only the long fall behind
    # the ear needs this clearance offset.
    rear=(q[:,-1,1]<-101.)[:,None]
    # The portrait-left lock travels behind the exposed upper rim.
    # Turn the long roots as they leave the band, leaving the short
    # foreground wisps to fall diagonally in front of the ear.
    # Do not send every follicle beneath the band at the same height.
    # Each section peels back gradually, higher toward the temple.
    fall=2.9*sin(.32*x[:,:1]+.19*z[:,:1])+.91*sin(.51*x[:,-1:])
    tuck=rear*step((-x-48.)/16.)*step((18.+fall-y)/17.)
    tuck[:,0]=0.
    lip=z+102.-10.*step((-y-17.)/24.)
    z-=.5*tuck*(lip+np.hypot(lip,4.))*(1.-step((-y-17.)/13.))
    # Round the fall in behind the cartilage as the ear narrows
    # towards its lobe. Leave the upper sweep above the concha.
    gate=rear*step((-y-4.+.83*fall)/10.)*(1.-step((-y-45.)/17.))*step((abs(x)-43.)/19.)
    gate[:,0]=0.
    gapZ=z+102.-12.*step((-y-21.)/22.)
    z-=.5*gate*(gapZ+np.hypot(gapZ,4.))
    a=np.arctan2(x/85.,(z+67.)/96.)
    gap=_base(a)-_temple(a)-y
    r=np.hypot(x/85.,(z+67.)/96.)
    bound=.965+2.1*step((gap-4.)/58.)
    scale=1.-np.maximum(0.,r-bound)/np.maximum(.01,r)
    x*=scale
    z[:]=(z+67.)*scale-67.


def encode(p,width,seed,k,limit):
    idx=np.rint(np.linspace(0,limit,k)).astype(int)
    q=spline_controls(p,idx)
    _under_band(q)
    xyz=np.rint(q*[128.,64.,128.])
    assert np.isfinite(xyz).all() and abs(xyz).max()<32768
    block=np.empty((len(p),k,8),'u1')
    block[:,:,:6]=np.ascontiguousarray(xyz,dtype='<i2').view('u1')
    block[:,:,6]=np.clip(np.rint(width[:,idx]*512),1,255)
    block[:,0,7]=seed*4
    block[:,1:,7]=idx[1:]
    return block.tobytes()


def main():
    n,m=75800,3200
    desktop=bytearray(struct.pack('<4sIII',b'BOB6',n,m,0))
    mobile=bytearray(struct.pack('<4sIII',b'BOB7',n,m,0))
    for count,limit,k,l,fly in ((n,38,19,13,False),(m,149,41,29,True)):
        p,width,seed=strands(count,limit+1,fly)
        print(count,p.min((0,1)),p.max((0,1)),np.median(width),flush=True)
        desktop.extend(encode(p,width,seed,k,limit))
        mobile.extend(encode(p,width,seed,l,limit))
    for name,buf in [('groom.bin',desktop),('groom-mobile.bin',mobile)]:
        (OUT/(name+'.tmp')).write_bytes(buf)
        (OUT/(name+'.tmp')).replace(OUT/name)


if __name__=='__main__':
    main()
