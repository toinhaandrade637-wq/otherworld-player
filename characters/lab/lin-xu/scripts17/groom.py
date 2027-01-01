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
(6,4,[(11,98,35),(6,98,69),(-13,71,86),(-32,56,87),(-51,42,78),(-61,36,69)]),
(5,3,[(19,99,39),(15,93,71),(5,67,85),(-13,51,87),(-32,42,84),(-48,33,72)]),
# Irregular outer fringe: successive smaller locks release at staggered
# lengths and depths. No constant-width ribbon spans the eyebrow.
(4,1.3,[(16,90,44),(17,95,77),(-5,63,96),(-21,51,94),(-42,43,86),(-55,32,74)]),
(3.7,.94,[(17,89,44),(20,88,76),(5,64,92),(-13,48,91),(-29,40,87),(-40,30,83)]),
(3.6,.86,[(18,91,44),(12,90,73),(-5,67,90),(-16,49,95),(-29,37,90),(-37,33,83)]),
(3.4,.63,[(17,95,43),(16,90,72),(5,66,89),(-5,49,92),(-18,37,87),(-31,32,82)]),
(3,.42,[(15,94,38),(16,92,69),(8,64,92),(-2,48,91),(-14,34,88),(-25,29,84)]),
(4,.51,[(21,94,32),(18,88,71),(11,60,91),(-2,43,90),(-17,30,85)]),
(3.4,.25,[(23,90,31),(22,87,72),(15,57,91),(3,38,89),(-10,28,84)]),
(3.4,.17,[(21,90,31),(20,86,72),(15,56,88),(6,39,87),(-4,30,83)]),
(2.9,.09,[(16,87,45),(22,78,75),(16,54,85),(11,37,85),(5,29,83)]),
(2.7,.06,[(19,94,35),(23,72,79),(22,53,85),(20,42,82),(17,36,81)]),
(3.1,.33,[(19,94,35),(23,72,79),(27,53,86),(28,41,85),(24,32,82)]),
(3.5,.15,[(24,94,36),(29,81,73),(32,68,87),(41,54,82),(54,45,69)]),
(7,5,[(24,100,22),(35,109,56),(45,79,78),(61,61,70),(74,45,48),(78,35,33)]),
(9,7,[(22,109,12),(45,117,40),(63,94,56),(75,79,47),(84,56,27),(80,40,9)]),
(8,5,[(22,104,-10),(39,126,13),(62,113,45),(77,82,45),(83,58,23),(79,38,7)]),
(7,5,[(17,112,-5),(34,125,37),(53,96,69),(60,71,70),(66,52,63),(78,43,36)]),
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
        size=7 if small else 15
        length=.967+(.069*family(m,size)+.033*N(m))*(1.23 if wisp else 1.)
        k=t*np.minimum(1.105,length)
        guide=path(k)
        tangent=normal(path(k,1))
        across=normal(np.cross(normal(guide-CENTER),tangent))
        up=normal(np.cross(tangent,across))
        warp=family(m,size)*.47+N(m)*.145
        phase=tau*family(m,size)
        wave=np.sin(phase+7.2*k)*.42*np.sin(t*np.pi*.82)
        shoulder=width*(warp*(1.31-.78*t)+wave+.09*np.sin(t*11+tau*u(m)))
        depth=width*(.38*family(m,size)+.095*N(m)+.4*np.sin(8*k+phase))
        # Slightly different curvature within a lock breaks a broad specular
        # band into a line of highlights without kinks at the control knots.
        depth+=.52*np.sin(12*k+tau*u(m))
        depth+=(.96 if small else 1.46)*np.sin(13*k+phase)*np.sin(t*np.pi)
        shoulder+=.74*np.sin(10*k+phase)*t
        release=step((t-.49)/.51)
        shoulder+=release*(1.56*family(m,size)+.68*N(m))
        depth+=release*(1.38*family(m,size)+.86*N(m))
        guide+=across*shoulder[...,None]+up*depth[...,None]
        guide+=V(m)*[6,2,5]*(1-t[...,None])**2
        if wisp:
            guide+=normal(guide-CENTER)*((1+10*u(m)**3)*np.sin(np.pi*t)**1.3)[...,None]
            guide+=V(m)*np.sin(12*t+tau*u(m))[...,None]*t[...,None]*.83
        temple=step((np.abs(guide[:,:,0])-44)/26)*step((guide[:,:,2]-6)/25)
        guide[:,:,1]+=temple*step((78-guide[:,:,1])/37)*7.9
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
    hairline=np.interp(r,[0,.4,.8,.99,1.16,1.25,1.43,1.57,1.83,2.01,2.19,2.37,2.47,2.69,2.92,3.145],
          [47,48,46,35,14,1,24,30,30,12,-15,-38,-46,-51,-52,-55])
    nape=step((r-2.03)/.5)
    hairline+=(1.-.73*nape)*(2.2*np.sin(14*a)+1.7*np.cos(22*a))+2.5*N(n)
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
    swing=(.22*sign*(1-rear)+.082*rear)*(.38+.62*(1-under))
    swing+=front*np.where(a<.30,-.21,.22)
    if layer=='whorl':swing+=.31-.09*sign
    swing*=1-.82*under*side
    e=elev+(eend-elev)*t
    b=a+swing*t
    phase=10*a+2.1*elev
    aval=b+.055*np.sin(phase+4.9*t)*np.sin(t*np.pi)
    aval+=.034*N(n)*t+.014*np.sin(t*7+tau*u(n))
    # Pull neighbouring hairs together toward each wave's trailing
    # edge. Azimuthal modulation continues smoothly across the nape.
    lock=29*b+3.4*np.sin(3*e+5*b)+1.2*np.sin(8*e+3*b)
    aval-=.022*np.sin(lock)*step(t/.72)*(1.-.8*step((-e-.5)/.4))
    e+=.034*np.sin(13*a+4*t+4*elev)*t*(1.-.62*nape)
    ear=step((abs(aval)-1.27)/.22)*(1-step((abs(aval)-1.82)/.28))
    e=np.maximum(e,np.minimum(elev-.08,ear*1.094-1.05))
    bend=step(t/.46)*(1-.36*t*t)
    lift0={'under':5,'temple':10,'back':12,'whorl':17}[layer]
    lift=lift0*(.90+.071*N(n)+.12*np.sin(phase+3*t)+.13*np.cos(lock))*bend
    lift*=.54+.46*step((e+.67)/1.31)
    lift+=step(t/.56)*rear*(2+2*u(n))
    lift+=1.45*step((e-.02)/.4)*np.sin(14*aval+8*e)*bend
    lift*=1.-.5*side*under
    if layer=='whorl':
        lift+=np.sin(t*np.pi)*(2+3*u(n))
    if wisp:
        lift+=np.sin(t*np.pi)*(2.+7*u(n)**3)
        aval+=.029*t*np.sin(t*8+u(n)*tau)
    # The nape turns inward with the neck. Reduce the offset before
    # sampling the scalp, so the control points never float behind it.
    lift*=1.-.78*rear*step((-e-.42)/.58)
    pos=shell((aval+np.pi)%tau-np.pi,e,lift)
    return support(pos,t)

def strands(n,samples,wisp):
    t=np.linspace(0,1,samples)[None,:]
    pieces=[]
    counts=np.round(n*np.array([.353,.211,.199,.169])).astype(int)
    pieces.append(fringe(counts[0],t,wisp))
    for m,layer in zip([*counts[1:],n-counts.sum()],['under','back','temple','whorl']):
        pieces.append(fall(m,t,wisp,layer))
    p=np.concatenate(pieces)
    # Slight pigmentation differences between neighbouring locks are
    # assigned before shuffling to preserve them in both detail levels.
    base=family(n,24).ravel()
    seed=np.clip(np.rint(31.5+6.2*base+R.uniform(-30,30,n)),0,63).astype(int)
    order=R.permutation(n)
    p=p[order]
    seed=seed[order]
    # Preserve the broad crown and a short taper at the collar. The
    # longest loose fibres are allowed a few extra millimetres.
    y=p[:,:,1]
    y+=step((y-105)/32)*(2.6*np.sin(.103*p[:,:,0]+.043*p[:,:,2])+1.4*np.cos(.146*p[:,:,0]-.051*p[:,:,2]))
    y+=.45*np.maximum(0.,-y-61)
    diam=(.059 if wisp else .076)*(1+.174*N(n))
    end=.48+.25*u(n)
    taper=1-(.95 if wisp else .92)*step((t-end)/(1-end))
    width=diam*(.93+.07*step(t/.15))*taper
    # A fraction of front hairs are finer, preserving translucent ends.
    width*=1-.29*step((p[:,:,2]-64)/21)
    width*=1-.17*step((53-y)/20)*step((p[:,:,2]-67)/15)
    width*=1-.15*step((-y-25)/32)
    return p-O,width,seed

def encode(p,width,seed,k,limit):
    n=len(p)
    idx=np.rint(np.linspace(0,limit,k)).astype(int)
    assert np.min(np.diff(idx))>0
    xyz=np.rint(p[:,idx]*128)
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
