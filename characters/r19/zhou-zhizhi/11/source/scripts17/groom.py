"""Lin Xu's asymmetric parted cut. Offline controls in head-local millimetres.

Build the two spline-knot streams for studio/pack-runtime.mjs. Both use
the same roots, guide interpolation, pigment seed, taper and ordering.
"""
from pathlib import Path
import struct
import zlib
import numpy as np
from scipy.interpolate import CubicSpline, LinearNDInterpolator
from scipy.ndimage import gaussian_filter, map_coordinates

R = np.random.default_rng(1261817)
P = Path(__file__).resolve().parent.parent
OUT = P / 'lin17/studio'
def read_scalp():
    # A fitted surface is the only external input. The 0.01 mm quantized
    # control cage can regenerate the cut without photographs.
    exact=P / 'head16/sh0.npz'
    if exact.is_file():
        return np.load(exact)['v']
    for prefix in (P/'repo',P):
        profile=prefix/'characters/r11/profile-0.bin'
        if profile.is_file():
            raw=zlib.decompress(profile.read_bytes())
            if len(raw)!=32+12466*22 or struct.unpack_from('<f',raw,28)[0]!=13:
                raise ValueError('Unsupported control cage')
            return np.frombuffer(raw,dtype='<i2',offset=32,count=12466*3).reshape(-1,3)*.01
    raise FileNotFoundError('Need either head16/sh0.npz or characters/r11/profile-0.bin')
HEAD=read_scalp()
CENTER = np.array([0., 28., 0.])
O = np.array([0.,21.,68.])
tau = np.pi*2
def sat(t):
    return np.clip(t,0,1)
def step(t):
    t=sat(t)
    return t*t*(3-2*t)
def line(a):
    return np.interp(np.abs(a),[0,.41,.72,.98,1.15,1.25,1.43,1.58,1.82,1.98,2.13,2.36,2.62,2.88,3.142],[82,79,70,52,35,16,36,39,40,27,1,-15,-25,-32,-28])
def angles(pos):
    x,y,z=np.moveaxis(pos,-1,0)
    return np.arctan2(x,z),np.arctan2(y,np.hypot(x,z))
def direction(a,e):
    return np.stack([np.sin(a)*np.cos(e),np.sin(e),np.cos(a)*np.cos(e)],axis=-1)

# Interpolate an unwrapped radial field of the actual temple, mastoid and
# occiput. Ignore the protruding helices. Azimuth wraps across the nape.
def make_field():
    p=HEAD[(HEAD[:,1]>-88)&(np.abs(HEAD[:,0])<70.4)]-CENTER
    a,e=angles(p)
    az=np.concatenate([a-tau,a,a+tau])
    el=np.tile(e,3)
    r=np.tile(np.linalg.norm(p,axis=-1),3)
    az=np.r_[az,np.linspace(-tau,tau,145)]
    el=np.r_[el,np.full(145,np.pi*.5)]
    r=np.r_[r,np.full(145,92.25)]
    grid=np.mgrid[-np.pi:np.pi:361j,-np.pi*.5:np.pi*.5:181j]
    dist=LinearNDInterpolator(np.c_[az,el],r,fill_value=85.)(*grid)
    return gaussian_filter(dist,1.7,mode=('wrap','nearest'))
FIELD=make_field()
def radius(a,e):
    return map_coordinates(FIELD,[a*180/np.pi+180,e*180/np.pi+90],order=1,mode='nearest')
def shell(a,e,offset=0):
    return CENTER+(radius(a,e)+offset)[...,None]*direction(a,e)
def normal(p):
    return p/np.maximum(.0001,np.linalg.norm(p,axis=-1,keepdims=True))
def support(p,t):
    delta=p-CENTER
    a,e=angles(delta)
    dist=np.linalg.norm(delta,axis=-1)
    floor=radius(a,e)
    lift=step(t/.155)
    dst=np.maximum(dist,floor+.75)
    dst=(floor-1.6)*(1-lift)+dst*lift
    return CENTER+normal(delta)*dst[...,None]
def N(n):
    return np.clip(R.normal(size=(n,1)),-2.12,2.12)
def V(n):
    return np.clip(R.normal(size=(n,1,3)),-2.2,2.2)
def u(n):
    return R.random((n,1))
def family(n,m):
    # Sub-lock displacements are shared by a changing number of followers.
    return np.repeat(np.clip(R.normal(size=((n+m-1)//m,1)),-2,2),m,axis=0)[:n]

# The swept part above his left brow splits into a long downstroke on
# camera left and a shorter relaxed fold that clears the opposite temple.
# Each guide has a family width, a weight, and its own comb path.
FORE=[
# Low part and the recessed underlayer. Each arch ends on a separate
# plane of the forehead, with the curl turning slightly back at its tip.
(8,7,[(12,111,-5),(-3,134,15),(-30,132,39),(-59,98,57),(-76,68,45),(-80,43,22)]),
(7,5,[(19,112,9),(11,134,33),(-19,121,65),(-47,94,80),(-68,65,63),(-78,48,40)]),
(7,6,[(20,105,10),(7,125,41),(-16,98,77),(-34,72,88),(-60,52,75),(-76,43,48)]),
(7,5,[(17,100,31),(11,108,65),(-8,86,86),(-38,64,88),(-58,48,73),(-67,33,58)]),
(6,4,[(11,98,35),(6,98,69),(-13,67,86),(-32,51,87),(-51,42,78),(-61,36,69)]),
(5,3,[(19,99,39),(15,93,71),(5,67,85),(-13,51,87),(-32,42,84),(-48,33,72)]),
# The finer hairs beneath the combed ridges partially bridge the gaps.
# They turn in towards the forehead, leaving the long upper tips free.
(4.7,.91,[(17,101,33),(10,95,68),(-5,73,83),(-23,57,84),(-38,48,78),(-53,39,69)]),
(4.1,.78,[(18,100,32),(15,85,69),(5,65,81),(-10,49,83),(-24,41,80),(-38,34,76)]),
(3.1,.36,[(19,98,38),(21,86,69),(9,62,84),(-2,48,85),(-12,39,83),(-20,32,81)]),
# Ease the part into the temple behind the high fold in true profile.
(4.4,1.38,[(22,103,28),(36,99,56),(53,82,64),(66,70,52),(74,61,38),(76,55,22)]),
# Irregular outer fringe: successive smaller locks release at staggered
# lengths and depths. No constant-width ribbon spans the eyebrow.
(4,1.3,[(16,90,44),(17,95,77),(-5,63,96),(-21,51,94),(-42,43,86),(-55,32,74)]),
(3.7,.94,[(17,89,44),(20,88,76),(5,64,92),(-13,48,91),(-29,40,87),(-40,30,83)]),
(3.6,.86,[(18,91,44),(12,90,73),(-5,67,90),(-16,49,95),(-29,37,90),(-37,33,83)]),
(3.4,.63,[(17,95,43),(16,90,72),(5,66,89),(-5,49,92),(-18,37,87),(-31,32,82)]),
(3,.42,[(15,94,38),(16,92,69),(8,64,92),(-2,48,91),(-14,34,88),(-25,29,84)]),
(4,.51,[(21,94,32),(18,88,71),(11,60,91),(-2,43,90),(-17,30,85)]),
# Split the bottom of the sweep into narrow overlapping tails. Keep
# daylight above the inner brow and turn the small return curl toward
# the outer brow on his left. Coordinates here precede the eye offset.
(2.8,.79,[(23,90,31),(22,87,72),(15,57,91),(3,38,89),(-9,30,84)]),
(2.1,.54,[(21,90,31),(22,86,72),(16,56,88),(6,39,87),(-4,31,83)]),
(1.9,.22,[(19,87,45),(24,78,75),(17,54,85),(8,42,87),(-5,30,84)]),
(2.0,.11,[(19,94,35),(26,82,74),(23,64,86),(17,51,89),(8,37,85)]),
(1.7,.105,[(24,95,35),(32,88,67),(27,72,83),(22,60,85),(13,46,84)]),
# Narrow S return next to the part. A small gap separates the core from
# its two shorter neighbours. Their ends curve towards the brow.
(1.6,.345,[(22,96,37),(30,87,68),(36,74,78),(40,57,80),(38,45,78),(33,37,75)]),
(1.2,.093,[(21,99,32),(28,92,68),(34,77,80),(38,61,81),(35,45,78),(29,36,75)]),
(1.3,.085,[(25,94,36),(33,87,69),(40,74,79),(43,61,77),(43,49,75),(41,43,73)]),
(1.1,.049,[(23,95,34),(30,90,70),(32,72,80),(35,58,80),(32,46,77)]),
(1.2,.061,[(23,95,34),(36,91,68),(43,71,77),(45,56,76),(44,42,74)]),
(2.6,.34,[(24,94,36),(32,83,73),(40,69,81),(48,59,75),(57,51,65)]),
(7,5,[(24,100,22),(35,109,56),(45,79,78),(61,61,70),(74,45,48),(78,35,33)]),
(9,7,[(22,109,12),(45,117,40),(63,94,56),(75,79,47),(84,56,27),(80,40,9)]),
(8,5,[(22,104,-10),(39,126,13),(62,113,45),(77,82,45),(83,58,23),(79,38,7)]),
(7,5,[(17,112,-5),(34,125,37),(53,96,69),(64,73,60),(71,55,51),(78,43,36)]),
(9,6,[(8,112,-22),(-8,129,10),(-50,119,28),(-73,95,35),(-81,57,9),(-82,39,-3)]),
(8,4,[(20,106,-10),(-6,131,6),(-44,133,38),(-70,90,53),(-80,53,39)]),
(6,3,[(15,112,-11),(21,134,14),(-7,137,36),(-32,124,62),(-54,97,76)]),
(5,2,[(12,112,-18),(37,134,-10),(66,105,6),(77,88,24),(82,65,21)]),
# Lifted outer layers follow the same part. Stagger the ends to leave
# air between the overhanging waves and the shorter hair at each temple.
(4.6,2.2,[(19,107,20),(9,128,60),(-17,105,95),(-43,81,98),(-69,67,74),(-80,49,44)]),
(4.2,1.6,[(23,103,18),(17,122,59),(-2,113,91),(-39,94,97),(-63,76,75),(-76,58,59)]),
(4.5,1.8,[(13,104,25),(11,116,66),(-10,93,94),(-33,68,97),(-56,55,85),(-71,39,60)]),
(3.4,1.2,[(13,105,30),(15,101,76),(-5,75,97),(-29,58,96),(-47,49,88),(-60,34,73)]),
(3,.49,[(17,94,38),(21,83,76),(10,61,93),(-9,44,95),(-24,32,86)]),
# Surface waves vary in arc length and in lift. The shorter tufts comb
# over the longer strands before rejoining the same general sweep.
(3.2,.87,[(14,109,9),(9,131,54),(-16,124,88),(-47,103,86),(-63,83,75),(-70,71,64)]),
(2.5,.54,[(17,104,17),(19,125,62),(-4,115,95),(-32,105,99),(-60,89,88),(-73,63,73)]),
(3.1,.68,[(16,103,21),(19,119,58),(-9,107,96),(-42,87,103),(-66,63,90),(-75,51,62)]),
(3.2,.71,[(20,101,21),(14,112,64),(-8,95,94),(-37,74,103),(-60,66,87),(-72,48,67)]),
(2.9,.64,[(11,103,22),(11,114,67),(-12,95,97),(-30,67,101),(-47,50,94),(-64,43,72)]),
(2.6,.41,[(15,102,20),(18,99,72),(6,73,98),(-14,56,104),(-38,47,94),(-51,32,78)]),
(3,.47,[(20,103,25),(21,94,70),(5,73,93),(-8,52,98),(-25,41,91),(-45,38,81)]),
(2.2,.42,[(21,108,13),(40,126,42),(48,100,74),(62,71,78),(74,54,61),(75,44,43)]),
(2.4,.68,[(18,112,6),(37,130,22),(57,122,51),(73,93,57),(82,71,40),(82,57,26)]),
(2.6,.38,[(12,115,-10),(-7,145,27),(-37,138,63),(-59,109,74),(-71,93,61)]),
(5,1.8,[(10,109,-17),(-7,139,7),(-37,132,50),(-59,103,75),(-79,75,55),(-81,54,29)]),
(5,2.5,[(19,106,-5),(4,144,30),(-23,136,66),(-44,105,90),(-66,84,78),(-76,68,53)]),
(4,1.6,[(18,109,-21),(6,143,0),(-25,145,22),(-54,121,43),(-74,93,40),(-81,61,21)]),
(4,1.3,[(20,107,7),(41,134,19),(60,112,60),(67,86,70),(78,66,50),(80,53,29)]),
(5,1.9,[(19,108,18),(37,120,55),(52,92,78),(62,72,76),(76,52,53),(75,36,26)]),
(3,1.4,[(20,101,26),(29,112,58),(40,86,86),(53,66,82),(70,54,62),(75,40,42)]),
# Folded edge of the part and crossing locks on the longer side.
# Their tips lift off the underlayer before falling back into the temples.
(3.9,1.35,[(17,110,13),(27,136,45),(10,131,77),(-19,116,96),(-51,114,91),(-71,101,70)]),
(2.8,.89,[(18,110,21),(29,128,57),(14,117,88),(-20,101,103),(-55,99,90),(-76,81,62)]),
(2.6,.86,[(24,102,21),(26,121,64),(12,102,95),(-18,84,104),(-52,76,94),(-70,83,74)]),
(3.1,.91,[(20,101,21),(25,117,65),(9,97,93),(-15,69,103),(-40,62,97),(-64,67,80)]),
(3.2,.85,[(23,103,20),(29,126,54),(46,113,79),(61,86,80),(76,77,61),(83,67,32)]),
(2.4,.64,[(21,108,17),(31,132,43),(54,119,67),(69,100,66),(80,87,43),(83,68,22)]),
(3.4,1.28,[(18,109,8),(14,137,33),(-8,143,54),(-44,126,58),(-73,104,41),(-81,80,22)]),
(3.7,1.45,[(14,109,7),(-9,141,15),(-42,131,53),(-73,100,59),(-82,68,40),(-85,43,27)]),
(3.4,.89,[(19,104,27),(18,120,70),(-15,91,95),(-51,70,89),(-74,58,71),(-81,38,43)]),
(2.5,.92,[(15,96,40),(20,99,72),(3,70,93),(-16,54,94),(-30,38,88),(-46,31,79)]),
(2.4,.77,[(18,99,38),(14,97,75),(-1,67,95),(-20,50,91),(-42,43,87),(-58,32,73)]),
(2.8,.56,[(20,100,32),(25,102,75),(22,74,88),(12,54,92),(-1,40,92),(-15,32,87)]),
# Overlapping waves from the part. The outside ends turn back in profile
# and the shorter interior locks drop below them to separate at the brow.
(3.7,1.55,[(21,105,26),(12,124,62),(-11,121,91),(-41,96,100),(-64,92,91),(-80,80,59),(-83,56,27)]),
(2.7,.89,[(18,109,20),(14,132,43),(-4,131,81),(-29,115,99),(-59,112,85),(-73,93,67),(-80,72,40)]),
(2.9,1.08,[(23,104,23),(26,122,63),(5,107,95),(-26,81,107),(-49,78,100),(-69,87,76),(-80,71,45)]),
(2.6,.79,[(21,106,26),(18,105,75),(-6,85,100),(-28,61,104),(-51,56,96),(-67,65,81),(-80,59,51)]),
(2.5,.64,[(20,98,34),(25,99,68),(7,75,92),(-8,52,99),(-27,41,97),(-45,40,88),(-55,44,76)]),
(1.9,.30,[(20,96,36),(19,97,69),(16,71,88),(8,53,94),(-4,40,94),(-19,31,87)]),
(1.4,.06,[(22,97,33),(22,85,75),(24,72,86),(21,53,89),(12,41,89),(2,33,85)]),
(1.3,.12,[(19,95,39),(23,85,73),(22,68,87),(14,53,92),(2,41,91),(-15,30,85)]),
# Deblend the middle of the fringe into a fan of separate returns.
# Keep the outside edge fuller than the wisps facing the part.
(1.7,.13,[(21,94,33),(25,89,71),(20,67,90),(11,51,91),(-2,39,88),(-18,33,81)]),
(1.4,.11,[(19,97,30),(28,83,74),(22,65,90),(14,49,91),(1,34,86)]),
(1.3,.084,[(19,96,34),(25,86,77),(23,64,89),(18,48,91),(9,30,85)]),
(1.5,.061,[(22,96,34),(29,81,75),(26,61,86),(22,45,89),(14,36,85)]),
(1.3,.045,[(22,96,35),(28,84,75),(29,66,87),(26,51,86),(19,39,83)]),
(1.6,.098,[(26,100,29),(34,88,66),(33,70,84),(31,55,83),(26,44,82)]),
(2.8,.49,[(26,100,27),(34,88,68),(40,69,81),(46,55,78),(50,42,72)]),
(2.6,.39,[(26,100,28),(33,88,70),(44,67,80),(55,57,71),(59,44,65)]),
(2.3,.22,[(22,97,34),(32,91,67),(40,69,83),(44,55,81),(44,39,74)]),
(2.2,.19,[(22,98,33),(35,88,65),(37,71,81),(37,56,81),(35,41,78),(31,35,76)]),
# Narrow curtains under each side of the sweep close the exposed
# lines at the temple without filling the part with a continuous cap.
(5.4,2.56,[(-19,92,41),(-30,93,70),(-52,76,71),(-66,60,58),(-73,51,35),(-76,40,23)]),
(4.8,2.12,[(30,92,38),(40,97,63),(52,77,69),(64,65,56),(74,54,35),(75,43,18)]),
(4.1,1.49,[(20,98,34),(31,88,70),(47,68,73),(67,57,57),(72,43,39),(74,32,26)]),
(3.5,1.37,[(-30,88,35),(-43,89,61),(-59,59,66),(-64,49,54),(-72,43,37),(-74,36,25)]),
# Cross the high crown in front of the occipital whorl, where the long
# fringe and short temple cut meet. Keep the crest low and asymmetric.
(5.2,3.43,[(17,111,12),(9,133,14),(-11,140,3),(-30,137,-19),(-54,116,-40),(-72,85,-46)]),
(4.9,2.85,[(14,112,9),(20,136,-3),(9,139,-25),(-15,126,-53),(-40,99,-75),(-51,72,-81)]),
(4.4,2.89,[(16,109,13),(36,126,18),(58,114,-10),(74,90,-26),(76,66,-40),(72,39,-43)]),
(4.1,2.67,[(15,109,19),(-14,137,37),(-49,132,29),(-73,113,5),(-82,78,-18),(-79,48,-22)]),
# Swept back from the crown. These do not span the midline at the
# occiput. The soft cut below is grown separately from a scalp field.
(7,3,[(11,113,-14),(-5,143,-23),(-31,131,-55),(-42,96,-83),(-39,62,-92),(-40,29,-81)]),
(7,3,[(13,110,-13),(24,137,-25),(47,122,-50),(61,89,-68),(65,62,-66),(60,36,-64)]),
(7,3,[(10,112,-19),(22,135,-42),(26,111,-79),(18,81,-98),(16,43,-99),(24,20,-81)]),
(6,2,[(6,111,-14),(-4,136,-45),(-17,115,-78),(-21,82,-98),(-15,52,-99),(-10,32,-88)]),
(7,3,[(8,111,-24),(-15,135,-44),(-45,115,-62),(-65,88,-64),(-72,58,-52),(-66,34,-47)]),
(7,3,[(9,111,-19),(1,135,-46),(9,111,-79),(2,71,-103),(-2,42,-97),(2,24,-87)])]
def fringe(n,t,wisp):
    out=[]
    weights=np.array([v[1] for v in FORE])
    groups=R.multinomial(n,weights/weights.sum())
    for (width,_,knots),m in zip(FORE,groups):
        if not m:continue
        path=CubicSpline(np.linspace(0,1,len(knots)),knots,bc_type='natural')
        # Narrow guide groups share a curl but split into free tips. Mix
        # lengths in physical space so the cusp never ends in a hard line.
        small=width<=4.6
        tendril=width<=2.
        size=5 if tendril else 7 if small else 15
        length=.967+(.069*family(m,size)+.033*N(m))*(1.23 if wisp else 1.)
        if tendril:
            length=.994+1.23*(length-.967)
        k=t*np.minimum(1.105,length)
        guide=path(k)
        tangent=normal(path(k,1))
        across=normal(np.cross(normal(guide-CENTER),tangent))
        up=normal(np.cross(tangent,across))
        warp=family(m,size)*.43+N(m)*.10
        phase=tau*family(m,size)
        wave=np.sin(phase+6.35*k)*.34*np.sin(t*np.pi*.82)
        shoulder=width*(warp*(1.31-.78*t)+wave+.066*np.sin(t*11+tau*u(m)))
        depth=width*(.36*family(m,size)+.072*N(m)+.31*np.sin(7*k+phase))
        # Slightly different curvature within a lock breaks a broad specular
        # band into a line of highlights without kinks at the control knots.
        depth+=.29*np.sin(12*k+tau*u(m))
        depth+=(.96 if small else 1.46)*np.sin(13*k+phase)*np.sin(t*np.pi)
        shoulder+=.74*np.sin(10*k+phase)*t
        # Broad locks collect halfway through the stroke, then break into
        # smaller forks. The rotation varies between families, not fibres.
        release=step((t-.50-.064*family(m,size))/.39)
        fork=family(m,3 if small else 6)
        twist=phase+.87*release
        shoulder+=release*(1.47*family(m,size)+1.44*fork*np.cos(twist)+.21*N(m))
        depth+=release*(1.18*family(m,size)+1.19*fork*np.sin(twist)+.23*N(m))
        spread=1.-(.16 if tendril else .24)*step((t-.28)/.5)
        if knots[-1][0]<0 and knots[-1][2]>68:
            spread+=.43*step((t-.56)/.38)
        guide+=(across*shoulder[...,None]+up*depth[...,None])*spread[...,None]
        guide+=V(m)*[6,2,5]*(1-t[...,None])**2
        if wisp:
            guide+=normal(guide-CENTER)*((.5+6.8*u(m)**9)*np.sin(np.pi*t)**1.3)[...,None]
            guide+=V(m)*np.sin(12*t+tau*u(m))[...,None]*t[...,None]*.59
        temple=step((np.abs(guide[:,:,0])-44)/26)*step((guide[:,:,2]-6)/25)
        guide[:,:,1]+=temple*step((78-guide[:,:,1])/37)*np.where(guide[:,:,0]<0,3.8,6.2)
        out.append(support(guide,t))
    return np.concatenate(out)

def fall(n,t,wisp,layer):
    # Root flow uses azimuth and elevation. Short support hairs follow
    # the skull, longer locks sweep around it and converge at the nape.
    if layer=='back': start=1.81+u(n)*(np.pi-1.81)
    elif layer=='temple': start=.99+u(n)*1.08
    elif layer=='whorl':start=1.23+u(n)*1.94
    else:start=u(n)*np.pi
    sign=np.where(u(n)>.5,1,-1)
    a=start*sign
    h=line(a)
    e0=np.arctan2(h-28,66.+10*np.cos(a)**2)
    elev=e0+(1.46-e0)*(u(n)**1.15)
    if layer=='whorl':
        elev=1.08+.48*u(n)
    # Different families break up the skyline above the ear and taper
    # in soft V shapes down the centre and both wings of the neckline.
    r=np.abs(a)
    hairline=np.interp(r,[0,.4,.8,.99,1.16,1.25,1.33,1.43,1.57,1.83,2.01,2.13,2.24,2.37,2.47,2.69,2.92,3.145],
          [47,48,46,35,16,4,5,21,30,30,9,-16,-35,-43,-45,-46,-46,-47])
    nape=step((r-2.03)/.5)
    hairline+=(1.-.33*nape)*(2.2*np.sin(14*a)+1.7*np.cos(22*a))+2.35*N(n)
    reach=np.arctan2(hairline-28,np.interp(r,[0,1.8,2.25,2.5,3.15],[78,69,63,57,56]))
    if layer=='whorl': length=1.23+.29*N(n)
    elif layer=='back': length=.94+.20*N(n)
    elif layer=='temple': length=.71+.17*N(n)
    else:length=.43+.15*N(n)
    eend=np.maximum(elev-length,np.minimum(elev-.158,reach))
    front=1-step((r-.76)/.43)
    rear=step((r-1.85)/.58)
    side=step((r-.9)/.3)*(1-step((r-1.36)/.33))
    # A shared tangent field with one slow rotation at the crown and a
    # slight curl over the ears. Keep underlayers close to the surface.
    under=step((1.19-elev)/.98)
    swing=(.32*sign*(1-rear)+.16*rear)*(.38+.62*(1-under))
    swing+=front*np.where(a<.30,-.21,.22)
    if layer=='whorl':swing+=.31-.09*sign
    swing*=1-.82*under*side
    e=elev+(eend-elev)*t
    b=a+swing*t
    phase=10*a+2.1*elev
    aval=b+.055*np.sin(phase+4.9*t)*np.sin(t*np.pi)
    aval+=.026*N(n)*t+.009*np.sin(t*7+tau*u(n))
    # The upper side layers follow a diagonal arc to a loose whorl.
    # Short hair near the cheek and ear follows the skull more closely.
    comb=step((r-.83)/.52)*step((elev-.18)/.7)*step(t/.7)
    aval+=comb*(.14*sign*(1.-rear)+.092*np.sin(6*a+1.52*elev+1.75*t))
    # Pull neighbouring hairs together toward each wave's trailing
    # edge. Azimuthal modulation continues smoothly across the nape.
    lock=21*b+3.6*np.sin(2.8*e+5*b)+1.7*np.sin(6*e+3*b)+1.1*np.cos(11*a+5*e)
    # Loosen the alternating troughs, with finer groups within a wave.
    # The wave phase follows the original roots rather than screen space.
    curl=12*a+3*elev+1.4*np.sin(7*a+2*elev)
    sweep=np.sin(curl+4.2*t)*step(t/.56)
    aval+=rear*(.046*sweep+.021*np.sin(4*a+3*e))*np.sin(np.pi*t)
    aval-=.032*np.sin(lock)*step(t/.72)*(1.-.68*step((-e-.5)/.4))
    e+=.034*np.sin(13*a+4*t+4*elev)*t*(1.-.62*nape)
    ear=step((abs(aval)-1.27)/.22)*(1-step((abs(aval)-1.82)/.28))
    e=np.maximum(e,np.minimum(elev-.08,ear*1.094-1.05))
    bend=step(t/.46)*(1-.36*t*t)
    lift0={'under':5,'temple':10,'back':12,'whorl':17}[layer]
    lift=lift0*(.90+.056*N(n)+.108*np.sin(phase+3*t)+.16*np.cos(lock))*bend
    lift+=comb*(1.03+2.1*np.sin(8*a+2.74*t+1.7*elev))
    lift*=.54+.46*step((e+.67)/1.31)
    lift+=step(t/.56)*rear*(2+2*u(n))
    lift+=1.45*step((e-.02)/.4)*np.sin(14*aval+8*e)*bend
    lift*=1.-.5*side*under
    if layer=='whorl':
        lift+=np.sin(t*np.pi)*(2+3*u(n))
    if wisp:
        lift+=np.sin(t*np.pi)*(.85+6*u(n)**5)
        aval+=.029*t*np.sin(t*8+u(n)*tau)
    # The nape turns inward with the neck. Reduce the offset before
    # sampling the scalp, so the control points never float behind it.
    lift*=1.-.78*rear*step((-e-.42)/.58)
    lift+=rear*(2.8+2.5*sweep+1.4*np.cos(8*a+3*e))*bend*step((e+1.05)/.64)
    lift+=rear*step((-e-.26)/.5)*bend*(2.8+1.4*np.sin(10*a+3*e))
    lift*=1.-.68*rear*step((-e-.58)/.4)*step((t-.55)/.4)
    pos=shell((aval+np.pi)%tau-np.pi,e,lift)
    # A slanted comb line at the nape keeps the wings long and the
    # centre soft, with shorter undergrowth at the neck.
    x,y,z=np.moveaxis(pos,-1,0)
    skirt=rear*step((6.-y)/49.)*step(t/.77)
    wing=step((np.abs(x)-37.)/18.)
    x+=skirt*sign*step(np.abs(x)/37.)*(1.5+1.3*np.cos(19*a)-5.3*wing)
    # Curl the loose tips inwards over the neck. The longest tips
    # lie nearest the skin. Preserve volume higher on the occiput.
    turn=step((-y-21.)/30.)*step((t-.56)/.39)
    z-=skirt*((6.5-5.6*turn)+1.5*np.sin(15*a)+1.05*N(n))
    y+=skirt*(.35*np.maximum(0.,-y-44.)-4.5*step((np.abs(x)-21.)/24.)+6.5*wing)
    # Break the symmetry of the back with a secondary wave across
    # the primary comb direction. It rides over the crown and disappears
    # below the occiput, leaving the skull contact surface intact.
    crest=rear*bend*step((y+7.)/44.)*step((120.-y)/40.)
    ripple=14.*a+2.3*np.sin(5.*a)+4.5*t+2.7*elev
    x+=crest*(2.35*np.sin(ripple)+1.35*np.sin(.057*y+3.*a))
    z-=crest*(2.55*np.cos(ripple)+1.35*np.sin(25.*a+6.2*t))
    # Fine, staggered groups at the hairline. A smooth curl and an
    # independent length offset affect only the final part of a shaft.
    tips=skirt*step((t-.51)/.49)*step((-y-8.)/26.)
    stagger=.35*x+.79*np.sin(.17*x)+.08*z
    release=np.random.default_rng(11903+n).random((n,2))
    loose=release[:,0:1]**(2 if wisp else 7)
    x+=tips*(1.46*np.sin(stagger)+1.14*np.cos(.19*x)+loose*2.76*np.sin(6.*a))
    y+=tips*(1.95*np.sin(stagger+.6)+1.18*np.cos(.21*x)+2.1*(release[:,1:2]-.5)-5.6*loose)
    z-=tips*loose*(1.45+1.4*np.cos(stagger))
    return support(pos,t)

def finish_cut(p,t,wisp):
    """Shape the combed silhouette in head space. Never move the roots."""
    x,y,z=np.moveaxis(p,-1,0)
    free=step(t/.27)
    # Keep the high part on his left. Round the ridge over the longer
    # sweep and reduce the bulge at the shorter temple.
    crest=step((y-78.)/43.)*free
    y+=crest*(2.8*np.exp(-((x+47.)/28.)**2)-2.6*np.exp(-((x-47.)/24.)**2))
    # Ease the triple ridge at the part into a single, broad skull arc.
    # Keep some variation at maximum lift and never hard-clip the tips.
    crown=free*step((y-112.)/28.)
    envelope=144.-.0042*(z-8.)**2-.0056*(x+7.)**2
    y+=crown*(.35*(envelope-y)+1.27*np.sin(.083*x+.057*z))
    # A few little ridges group the long crown hairs. Their height
    # depends on which side of the part supports the bundle.
    ridge=step((y-103.)/31.)*free
    y+=ridge*(1.46*np.sin(.147*x-.098*z+.21*np.sin(.29*z))+
              1.09*np.cos(.091*x+.155*z)+1.44*np.exp(-((x+31.)/25.)**2))
    # The long side curves back into the temple. Guide ends floating
    # over the side silhouette would read as detached hooks in profile.
    curl=step((-x-39.)/26.)*step((z-50.)/29.)*step((y-62.)/26.)*free
    z-=curl*(5.3+3.2*step((t-.62)/.35))
    x+=curl*2.9
    z-=free*step((z-69.)/26.)*step((y-86.)/25.)*5.1
    x+=free*(np.where(x>0.,-4.35,-1.35)*step((abs(x)-69.)/20.)*np.exp(-((y-74.)/47.)**2))
    # The temple hairs tuck behind the sideburns. Bend the outer
    # lengths back without sliding the growth line over the ear.
    side=step((abs(x)-54.)/15.)*step((53.-y)/30.)*np.exp(-((z-24.)/14.)**2)
    z-=free*side*4.9
    if wisp:
        # Release a sparse subset of fine curves at each temple,
        # retaining the original attachment and first two intervals.
        wind=np.random.default_rng(3719).random((len(p),2))
        # Retain sparse curls that depart from the high part and rejoin
        # their neighbours, rather than raising every outside strand.
        halo=wind[:,1:2]**5*np.sin(np.pi*t)**1.3*ridge
        y+=halo*(6.9+2.55*np.sin(t*15.+wind[:,0:1]*tau))
        x+=halo*4.3*np.cos(t*10.+wind[:,0:1]*tau)
        fly=wind[:,0:1]**4*step((t-.12)/.41)*step((abs(x)-62.)/15.)
        fly*=step((y-9.)/26.)*step((107.-y)/39.)
        wave=wind[:,1:2]*tau+7.*t
        x+=np.sign(x)*fly*(3.85+1.9*np.cos(wave))
        z+=fly*3.6*np.sin(wave)
        y-=fly*4.6*t
    # The bottom fringe kisses the brow plane. Keep the upper layers
    # lofted, preserving depth and independent silhouettes in profile.
    lower=free*step((84.-y)/40.)*step((z-66.)/24.)
    z-=lower*(3.9+1.6*np.sin(.142*x))
    y+=free*.45*np.maximum(0.,-y-61.)
    # Projecting the part against the eye line puts the short side a
    # little closer to the midline. Open the tips in uneven clusters.
    fan=free*step((z-50.)/32.)*step((y-23.)/30.)
    x-=4.65*fan*np.exp(-((x-23.)/29.)**2)
    x+=np.sign(x)*free*2.55*step((abs(x)-54.)/24.)*np.exp(-((y-77.)/48.)**2)
    tips=free*step((z-55.)/25.)*step((69.-y)/33.)
    phase=.245*x+.087*z+.024*y
    loose=np.random.default_rng(2193).normal(0,1,(len(p),1))
    y+=tips*(1.3*np.sin(phase)+.64*np.cos(phase*2.2)+loose*(2.2 if wisp else 1.13))
    x+=tips*(1.35*np.sin(phase+.49)+.59*loose)
    z+=tips*(1.8*np.cos(phase+.26)+.62*loose)
    # Sweep the fringe away from the part and curl it back onto the
    # forehead. This breaks the vertical face of the old front volume.
    brow=free*step((z-58.)/34.)*step((116.-y)/39.)
    z-=brow*(4.6+1.77*np.sin(.067*x+.054*y))
    y+=brow*(1.38*np.sin(.16*x-.041*y)+1.85*np.exp(-((x+32.)/20.)**2))
    # Slight asymmetry, graduated towards the lower sideburn edge.
    burn=free*step((np.abs(x)-52.)/15.)*step((46.-y)/35.)*step((z+5.)/21.)
    z+=burn*(.78*np.sign(x)+.84*np.sin(.30*z)+.84*loose-2.15)
    x-=np.sign(x)*burn*1.75
    y+=burn*(2.5+.92*np.sin(.45*z)+1.13*loose)
    y+=crest*(1.41+.85*np.cos(x*.134+z*.092))
    # The longest strands at the inner brow need enough space to pass
    # in front of the skin. A clump that crosses the forehead all at
    # once would acquire an unnaturally straight, dark end.
    end=step((t-.51)/.46)*step((z-61.)/17.)*step((72.-y)/29.)
    split=end*np.exp(-((x-4.)/19.)**2)
    branch=family(len(p),5)
    x+=split*(3.42*branch+1.11*loose+1.76*np.sin(z*.29+.11*x))
    y+=split*(2.67*branch+2.59*loose+1.81*np.cos(.41*x))
    y+=end*1.2*np.maximum(0.,25.5-y)
    z+=end*(2.26+.62*branch+.43*loose)+1.31*split
    # The thin return lock emerges from the right bank. Preserve a
    # narrow scalp opening, then comb the free tips towards the brow.
    part=step((z-51.)/24.)*step((99.-y)/36.)*free
    x-=3.68*part*np.exp(-((x-37.)/13.)**2)
    y-=1.64*part*np.exp(-((x-46.)/12.)**2)
    return support(p,t)

def strands(n,samples,wisp):
    t=np.linspace(0,1,samples)[None,:]
    pieces=[]
    counts=np.round(n*np.array([.353,.211,.199,.169])).astype(int)
    pieces.append(fringe(counts[0],t,wisp))
    for m,layer in zip([*counts[1:],n-counts.sum()],['under','back','temple','whorl']):
        pieces.append(fall(m,t,wisp,layer))
    p=finish_cut(np.concatenate(pieces),t,wisp)
    # Slight pigmentation differences between neighbouring locks are
    # assigned before shuffling to preserve them in both detail levels.
    base=family(n,24).ravel()
    seed=np.clip(np.rint(31.5+6.2*base+R.uniform(-30,30,n)),0,63).astype(int)
    y=p[:,:,1]
    diam=(.047 if wisp else .076)*(1+.154*N(n))
    end=(.46 if wisp else .57)+.22*u(n)
    end-=.092*step((16.-y[:,-1:])/48.)
    taper=1-(.95 if wisp else .92)*step((t-end)/(1-end))
    width=diam*(.93+.07*step(t/.15))*taper
    # A fraction of front hairs are finer, preserving translucent ends.
    width*=1-.24*step((p[:,:,2]-64)/21)
    width*=1-.09*step((53-y)/20)*step((p[:,:,2]-67)/15)
    central=np.exp(-((p[:,:,0]-3.)/18.)**2)*step((p[:,:,2]-63.)/15.)
    width*=1.-.41*central*step((65.-y)/25.)*step((t-.51)/.35)
    width*=1-.24*step((-y-25)/32)
    # The last 24% of short strands receive analytical coverage rather
    # than depth writes. Prefer the thin silhouette and brow to avoid
    # stippled edges. Shuffle each pool for every runtime density.
    if wisp:
        order=R.permutation(n)
    else:
        x,y,z=p[:,-1].T
        brow=step((66.-y)/29.)*step((z-53.)/23.)
        wispy=step((abs(x)-72.)/14.)+step((y-112.)/32.)
        narrow=step((.08-diam[:,0])/.032)
        nape=step((-y-7.)/36.)*step((-z-23.)/24.)
        score=.77*brow+.48*wispy+.35*narrow+.48*nape+R.random(n)
        split=int(np.ceil(.76*n))
        order=np.argpartition(score,split)
        R.shuffle(order[:split])
        R.shuffle(order[split:])
    return p[order]-O,width[order],seed[order]

def spline_controls(p,idx):
    # The renderer evaluates cubic B-splines, not a polyline through
    # the supplied controls. Recover the curved crest and the return
    # curl without overshoot along a strand. Hold the root, midpoint
    # and last control fixed for identical guide placement on phones.
    q=p[:,idx].copy()
    interior=q[:,1:-1]
    tangent=normal(q[:,2:]-q[:,:-2])
    delta=(2*interior-q[:,:-2]-q[:,2:])/6
    delta-=tangent*np.sum(delta*tangent,axis=-1,keepdims=True)
    strength=.86*step((idx[1:-1]/idx[-1]-.06)/.22)
    strength[len(idx)//2-1]=0
    interior+=delta*strength[None,:,None]/np.sqrt(1.+np.sum(delta**2,axis=-1,keepdims=True)/.76**2)
    return q

def encode(p,width,seed,k,limit):
    n=len(p)
    idx=np.rint(np.linspace(0,limit,k)).astype(int)
    assert np.min(np.diff(idx))>0
    xyz=np.rint(spline_controls(p,idx)*128)
    assert np.isfinite(xyz).all() and abs(xyz).max()<32768
    block=np.empty((n,k,8),'u1')
    block[:,:,:6]=np.ascontiguousarray(xyz,dtype='<i2').view('u1')
    block[:,:,6]=np.clip(np.rint(width[:,idx]*512),1,255)
    block[:,0,7]=seed*4
    block[:,1:,7]=idx[1:]
    return block.tobytes()
def main():
    n,m=75800,3200
    desktop=bytearray(struct.pack('<4sIII',b'BOB6',n,m,0))
    mobile=bytearray(struct.pack('<4sIII',b'BOB7',n,m,0))
    for count,limit,k,l,wisp in ((n,38,19,13,False),(m,149,41,29,True)):
        p,width,seed=strands(count,limit+1,wisp)
        print(count,p.min((0,1)),p.max((0,1)),np.median(width),flush=True)
        desktop.extend(encode(p,width,seed,k,limit))
        mobile.extend(encode(p,width,seed,l,limit))
    for name,buf in [('groom.bin',desktop),('groom-mobile.bin',mobile)]:
        (OUT/(name+'.tmp')).write_bytes(buf)
        (OUT/(name+'.tmp')).replace(OUT/name)
if __name__=='__main__': main()
