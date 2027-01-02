"""Lin Xu R19. Relax the trouser fronts and turn the unloaded pocket welts."""
import numpy as np
from scipy.interpolate import PchipInterpolator
from scipy.ndimage import gaussian_filter1d


def _ease(t):
    t=np.clip(t,0.,1.)
    return t*t*(3.-2.*t)


def _unit(v):
    return v/np.maximum(1.e-9,np.linalg.norm(v,axis=-1,keepdims=True))


def _sample(sheet,y,x):
    """Interpolate on the same diagonal as the trouser pattern triangles."""
    i,j=y.astype(int),x.astype(int)
    f=(y-i)[...,None]
    g=(x-j)[...,None]
    return (sheet[i,j]*(1.-np.maximum(f,g))+sheet[i+1,j+1]*np.minimum(f,g)
            +sheet[i+1,j]*np.maximum(f-g,0.)+sheet[i,j+1]*np.maximum(g-f,0.))


# The two complete leg sheets precede both facings in the lower packet.
_legs={}


def _pressed_front(p,light,side):
    """Press a forward pleat down the warp, then release it over the shoe."""
    row=np.arange(101)[:,None]
    j=np.arange(77)[None,:]
    def g(x,r):
        return np.exp(-(x/r)**2)
    def fold(x,r):
        return g(x,r)-.68*g(x-1.26*r,.79*r)
    # The crease travels across the pattern as the hip broadens. Keep
    # the line of suspension continuous through the old pocket boundary.
    path=PchipInterpolator([0,15,35,52,66,79,88,96,100],
            [19.,20.8,22.2,23.1,23.7,22.8,20.9,16.1,15.5])(row)
    path+=side*(1.53*g(row-43.,14.)-.75*g(row-21.,9.))
    cut=j-path
    reach=_ease((row-8.)/14.)*_ease((99.-row)/5.)
    load=.93-.37*g(row-48.-3.*side,10.)+.24*g(row-82.,10.)
    width=1.91+.84*g(row-42.,19.)-.36*g(row-84.,10.)
    press=12.8*fold(cut,width)*load
    # The pocket mouth ends on a shallow secondary release, slightly
    # outboard of the main press. The opposite edge runs toward the fly.
    tuck=cut-5.2-.109*(row-81.)
    pocket=g(row-83.,14.)
    press+=7.6*fold(tuck,1.54)*pocket
    press-=6.3*fold(j-13.2-.082*(row-68.),2.35)*g(row-70.,15.)
    press+=4.5*fold(row-76.+.68*(j-12.),2.35)*g(j-12.,4.8)
    press-=4.9*fold(row-48.-side*2.7+.67*(j-16.),2.56)*g(j-14.,6.3)
    gate=reach*_ease((j-4.)/7.)*_ease((36.-j)/5.)
    p[:,:,2]+=press*gate
    light*=1.-gate*(.25*g(cut-1.26*width,.88*width)*load+
                       .17*g(tuck-1.8,1.24)*pocket)
    # Breaks above the instep are oblique and turn round the outer calf.
    # Below row 9 the original floor and vamp contact samples stay fixed.
    near=_ease((row-9.)/4.)*_ease((j-3.)/9.)*_ease((38.-j)/7.)
    a=row-13.8+.36*(j-20.)-.011*(j-18.)**2+1.3*side
    b=row-20.1-.54*(j-21.)-.73*side
    tip=g(j-20.,10.)
    fan=g(j-27.,6.)
    p[:,:,2]+=near*(13.7*tip*fold(a,1.86)-8.4*fan*fold(b,2.3))
    light*=1.-near*(.32*tip*g(a-2.,1.54)+.21*fan*g(b,1.86))


def relax_leg(v,tex,tone):
    """Restore the volume behind each pocket without moving its side cord."""
    _legs.clear()
    for start,side in ((0,-1),(7931,1)):
        block=slice(start,start+101*77)
        p=v[block].reshape(101,77,3)
        t=tex[block].reshape(101,77,2)
        light=tone[block].reshape(101,77)
        assert p[81,38,0]*side>135. and abs(t[81,38,0]-300.)<.01
        # Re-loft the former recessed lining from the intact thigh and
        # waist cross sections. Keep the outer seam and rise as anchors.
        rows=np.arange(66,101)
        j=np.arange(8,39)
        q=p[66:,8:39].copy()
        low,high=q[0],q[-1]
        w=_ease((rows[:,None]-66.)/34.)
        a=(q[:,0,0]*side)[:,None]
        b=(q[:,-1,0]*side)[:,None]
        def span(curve):
            line=gaussian_filter1d(curve[:,0],1.35,mode='nearest')
            return (line-line[0])/(line[-1]-line[0])
        x=a+(b-a)*((1.-w)*span(low)+w*span(high))
        # Ease over the hip, then let the pressed crease descend free.
        z0,z1=q[:,0,2],q[:,-1,2]
        apex=21.+7.*np.exp(-((rows-87.)/8.)**2)+(11.+11.*side)*(1.-w.ravel())
        z=PchipInterpolator([8,13,18,24,30,35,38],
             [z0,.34*z0+.66*apex,apex-6.*w.ravel(),apex-9.-13.*w.ravel(),
              .56*apex+.44*z1,.20*apex+.80*z1,z1],axis=0)(j).T
        free=_ease((rows[:,None]-66.)/7.)*_ease((99.-rows[:,None])/7.)
        amount=free*_ease((j-8.)/3.)*_ease((38.-j)/2.)
        q[:,:,0]+=amount*(side*x-q[:,:,0])
        q[:,:,2]+=amount*(z-q[:,:,2])
        p[66:,8:39]=q
        light[66:,8:39]+=amount*(.952-light[66:,8:39])
        _pressed_front(p,light,side)
        normal=_unit(side*np.cross(np.gradient(p,axis=1),np.gradient(p,axis=0)))
        _legs[side]=(p.copy(),t.copy(),normal)


def relaxed_pocket(v,tri,tex,tone):
    """A narrow folded welt following the actual relaxed surface."""
    side=int(np.sign(v[:,0].mean()))
    shell,uv,normals=_legs[side]
    n=41
    u=np.linspace(0.,1.,n)
    w=np.linspace(0.,1.,31)[:,None]
    # Only the folded strip is outside the garment. An overlaid bag
    # covering the thigh would leave a false horizontal seam at its foot.
    end=_ease(u/.19)*_ease((1.-u)/.19)
    x=21.75+14.35*u+(.6+.53*u)*(w-1.)
    y=97.56-5.2*u-9.8*u*u+(1.48-.54*u)*(w-1.)
    outline=_sample(shell,y,x)
    normal=_unit(_sample(normals,y,x))
    tc=_sample(uv,y,x)
    # A shallow stitch channel and a standing lip with sewn-down ends.
    channel=np.exp(-((w-.29)/.068)**2)*end
    rounded=_ease((w-.39)/.59)*end
    relief=.78+.57*_ease(w/.52)+1.55*rounded-.29*channel
    g=outline+normal*relief[:,:,None]
    ao=.93+.058*rounded-.205*channel-.135*(1.-end)
    # A half-circle turns into the bag. Its last row sits beneath
    # the outside cloth, a fraction of a millimetre above the backing.
    angle=np.linspace(0.,np.pi,8)[1:,None]
    bend=.38+.60*end
    thickness=normal[-1]
    out=_unit(np.cross(thickness,side*np.gradient(g[-1],axis=0)))
    edge=g[-1]+bend[None,:,None]*((np.cos(angle)-1.)[:,:,None]*thickness+np.sin(angle)[:,:,None]*out)
    leaf=edge[-1:]-1.35*_unit(g[-1:]-g[-2:-1])
    g=np.vstack((g,edge,leaf))
    ao=np.vstack((ao,ao[-1:]*(.74+.23*np.cos(angle)),ao[-1:]*.35))
    tc=np.vstack((tc,tc[-1:]+np.stack((np.zeros_like(edge[:,:,0]),edge[:,:,1]-g[30,:,1]),axis=-1),tc[-1:]-[0.,1.35]))
    i=np.arange((len(g)-1)*n).reshape(-1,n)[:,:-1].ravel()
    faces=np.vstack((np.c_[i,i+1,i+n],np.c_[i+n,i+1,i+n+1]))
    if side<0:faces=faces[:,::-1]
    return g.reshape(-1,3),faces,tc.reshape(-1,2),ao.ravel()
