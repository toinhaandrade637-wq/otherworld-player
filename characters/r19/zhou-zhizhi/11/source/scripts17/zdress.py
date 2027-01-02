"""Zhou Zhizhi. Pattern dimensions in mm, d is distance below the eye line.
The surface coordinates are also the cutting coordinates for dress.wgsl.
"""
import numpy as np
from scipy.interpolate import CubicSpline, PchipInterpolator
from numpy import sin,cos,pi,exp

def _ease(x):
    t=np.clip(x,0,1)
    return t*t*(3.-2*t)

def _grid(m,n):
    return np.linspace(0.,1.,m)[:,None],np.linspace(-pi,pi,n)[None,:]

def _fit(d,knots):
    a=np.array(knots,float)
    return np.moveaxis(PchipInterpolator(a[:,0],a[:,1:])(d),-1,0)

def _panel(out,k,x,d,z,u,v,ao=1.,flip=False,soften=False):
    x,d,z,u,v,ao=np.broadcast_arrays(x,d,z,u,v,ao)
    if k==11:
        # Fit loose edges to the actual shoulder volume. Displace only
        # where a wave would otherwise cut into the deltoid or back.
        if __package__:
            from .zbody import envelope
        else:
            from zbody import envelope
        from scipy.ndimage import gaussian_filter
        for _ in range(2):
            gap=envelope(x,d,z)
            delta=np.maximum(0,1.9-gap)
            if not delta.any(): break
            delta=.68*delta+.51*gaussian_filter(delta,(.95,.95))
            gx=(envelope(x+.3,d,z)-gap)/.3
            gd=(envelope(x,d+.3,z)-gap)/.3
            gz=(envelope(x,d,z+.3)-gap)/.3
            amount=delta/np.maximum(.39,gx*gx+gd*gd+gz*gz)
            x,d,z=x+amount*gx,d+amount*gd,z+amount*gz
        # Blend out kinks left by the shoulder contact near the armhole.
        if soften:
            def smooth(a):
                g=gaussian_filter(a[:,:-1],(.63,.87),mode=('nearest','wrap'))
                return np.c_[g,g[:,0]]
            x,d,z=map(smooth,(x,d,z))
    m,n=x.shape
    assert m*n<65000
    ij=np.arange(m*n,dtype=np.uint32).reshape(m,n)[:-1,:-1].ravel()
    tri=(ij[:,None]+[0,n,1,1,n,n+1]).reshape(-1,3).astype('i')
    if flip: tri=tri[:,::-1].copy()
    out.append((np.stack((x,-d,z),axis=-1).reshape(-1,3).astype('f'),tri,
                np.stack((u,v),axis=-1).reshape(-1,2).astype('f'),k,ao.ravel().astype('f')))

def _bodice(t,d):
    w,f,b=_fit(d,[(240,132,26,-156),(250,133,27,-158),(300,137,40,-163),
                  (330,135,42,-164),(375,125,31,-159),(405,121,18,-153)])
    # Elastic gathers beneath the neckline ease out over the bust.
    h=(d-250)/155
    q=t+.012*sin(9*t+4*h)+.018*sin(6*t-2*h)+.008*sin(16*t-7*h)
    fold=.64*sin(51*q+1.8*h)+.36*sin(83*q-2*h)+.54*cos(35*q)+.22*sin(14*h+14*t)
    # Tension breaks the elastic flutes into separate, irregular gathers.
    relief=.48+.31*sin(18*t+1.7*h)+.22*cos(6*t-9*h)
    r=fold*(.19+.70*relief+.54*_ease((292-d)/42)+.42*_ease((d-363)/38))
    r+=.088*cos(142*h+1.3*sin(22*t))+.103*sin(88*h+3*cos(9*t))
    r+=.32*sin(pi*h)*cos(17*t+2.3*h+1.6*sin(9*t-4.*h))
    # Elastic smocking eases away from its upper and lower seams. Its
    # shallow corrugations bow where the vertical threads are gathered.
    tension=cos(18*t+2.73*h)+.38*sin(37*t-1.14*h)
    r+=.23*cos(t)**4*sin(pi*h)**2*sin(104*h+1.34*tension+.57*sin(11*h+4*t))
    r*=1.-_ease((d-399)/6)
    cup=2.2*cos(7*t+pi)*_ease(cos(t))*sin(pi*h)
    return (w+r)*sin(t),(f+b)*.5+((f-b)*.5+r+cup)*cos(t),r

def _top(t):
    return 250+2*cos(4*t)+59*_ease((.65-abs(cos(t)))/.53)+16*_ease(-cos(t)*1.6)

def _shirt(out):
    h,t=_grid(77,361)
    start=_top(t)
    d=start+(405-start)*h
    x,z,r=_bodice(t,d)
    _panel(out,10,x,d,z,t*139,d,.965+.025*r-.12*exp(-h*25)-.09*h**16)
    # Neckline ruffle and the raised, turned facing that anchors it.
    h,t=_grid(10,521)
    a=1-h
    x,z,_=_bodice(t,_top(t))
    high=_ease((abs(cos(t))-.46)/.19)
    pleat=(.79+.24*sin(11*t+.49))*sin(t*57+1.15*sin(t*17)+.88*a)+.29*cos(t*87+.7*a)
    r=1.73+a*(.76+high*(2.3+2.49*pleat))+.78*sin(pi*a)
    r+=high*(.68*exp(-((a-.907)/.103)**2)+.29*sin(8*a+17*t)*sin(pi*a))
    d=_top(t)-a*(2.5+high*(12.1+1.19*sin(29*t)+1.31*pleat+1.34*sin(9*t)))
    _panel(out,11,x+r*sin(t),d,z+r*cos(t),t*157,19*h,.892+.093*a,soften=True)
    r=1.83+.75*sin(h*pi)+.29*sin(39*t)
    _panel(out,12,x+r*sin(t),_top(t)+5.6*h-1.6,z+r*cos(t),t*133,h*5.6,.966)
    # Bring the free collar down to the binding along the same sewn
    # curve. Distribute the small take-up over all the gathered rows.
    collar=out[-2][0].reshape(10,521,3)
    facing=out[-1][0].reshape(10,521,3)
    collar+=h[...,None]*(facing[0]-collar[-1])
    collar[-1]=facing[0]
    for side in (-1,1):
        # Crown rolls out over the shoulder. Narrow tape and both free
        # edges use the same moving frame along the shoulder path.
        path=np.array([[102,255,1],[106,236,-6],[116,197,-20],[126,173,-43],
                       [133,162,-75],[129,178,-117],[117,216,-138],[103,271,-136]])
        arc=np.r_[0,np.cumsum(np.linalg.norm(np.diff(path,axis=0),axis=1))]
        spline=CubicSpline(arc,path)
        h,t=_grid(173,15)
        s=h*arc[-1]
        X,D,Z=np.moveaxis(spline(s),-1,0)
        _,zd,dd=np.moveaxis(spline(s,1),-1,0)
        def ribbon(left,width,edge=False):
            a=(t/pi+1)*.5
            # Concentrate existing samples at the turn of the folded hem.
            a=.48*a+.26*(1.-cos(pi*a))
            u=left+a*width
            # The free edge rolls softly in bias folds. Vary wavelength
            # and depth together to avoid equally spaced pointed flutes.
            frill=(a if left>0 else 1-a) if edge else 0
            phase=.197*s+.81*cos(.067*s)+1.53*frill+.054*left+.49*side
            phase+=.66*sin(.097*s-.31*side)+.41*cos(.034*s+.66*frill)
            flutter=sin(phase)*(.81+.28*cos(.079*s))+.245*cos(.331*s+.79*frill)
            # Ease both gathered edges into a flatter strip of topstitching.
            # A shallow crosswise curl reveals the underside of the frill.
            w=u+.82*sin(.047*s)+frill*(2.04*cos(phase-.76)+1.67*sin(.076*s))
            r=1.96-.158*w-.0045*w*w-1.95*sin(pi*h)**8
            if edge:
                bias=sin(pi*frill)
                drift=sin(pi*h)**8
                r+=frill*(4.38+1.14*sin(pi*h)-5.7*drift)+2.13*bias
                # Short pleats fan out from the elastic edge, with a
                # smaller opposing crease and a narrow rolled free rim.
                free=_ease(h/.19)*_ease((1.-h)/.19)
                pinch=(sin(.39*s+1.46*frill+.77*cos(.123*s-side))+.36*cos(.59*s-2.6*frill))*free
                r+=(3.66*frill+1.34*bias)*flutter+.52*cos(phase*2.03)*bias
                r+=(.64*bias+.53*frill)*pinch+.72*_ease((frill-.72)/.28)
                w-=frill**2*(2.55*drift+.82*sin(phase))
                w+=frill**2*(.89*pinch+.54*sin(.176*s+1.48*side))
                margin=(1.-frill)*width
                r+=free*(.77*exp(-((margin-1.22)/1.18)**2)-.29*exp(-(margin/.66)**2))
                r+=free*.58*frill*sin(.059*s-2.4*frill+side*.7)
            else:
                # The two rows of stitching compress the narrow tape.
                edgeDist=width*np.minimum(a,1-a)
                r+=.71*sin(pi*a)+.17*flutter+.19*sin(.51*s+.41*side)*sin(pi*a)
                r+=.32*exp(-((edgeDist-.81)/.67)**2)-.29*exp(-((edgeDist-2.19)/.85)**2)
            # Fan both ends smoothly onto the sloping armhole facing.
            x,d,z=X+w,D+r*dd,Z-r*zd
            for back in (False,True):
                end=(1.-h if back else h)
                weight=1.-_ease(end/.213)
                angle=.882+u/117.
                angle=pi-angle if back else angle
                de=_top(angle)+3.6
                xe,ze,_=_bodice(angle,de)
                j=-1 if back else 0
                x=x+weight*(xe+3.12*sin(angle)-x[j])
                z=z+weight*(ze+3.12*cos(angle)-z[j])
                d=d+weight*(de-d[j])
            # Both frills count millimetres in from their free edge.
            # Place the 16 mm shoulder facing on a separate UV strip,
            # clear of the neckline bindings and loose bow tapes.
            cross=margin if edge else 32.+u-left
            ao=.867+.124*(frill if edge else sin(pi*a))+.024*flutter
            if edge: ao+=.023*pinch-.041*exp(-((margin-2.41)/1.31)**2)
            _panel(out,11 if edge else 12,side*x,d,z,s,cross,ao,side>0)
        ribbon(-21,13,True)
        ribbon(8,26,True)
        ribbon(-8,16)
        # Join each frill to the actual turned edge of the topstitched
        # facing. Distinct UV charts share a single geometric seam.
        tape=out[-1][0].reshape(173,15,3)
        for index,step in ((-3,-1),(-2,1)):
            fabric=out[index][0].reshape(173,15,3)[:,::step]
            delta=tape[:,0 if step<0 else -1]-fabric[:,0]
            fabric[:,1]+=.36*delta
            fabric[:,0]=tape[:,0 if step<0 else -1]

def _drape_tape(out):
    """Outer envelope of the actual skirt and belt, including fold crests.
    Sampling the triangles, rather than just mesh vertices, captures the
    steep walls between neighbouring gathers. Return the forward surface
    of the cloth dilated by each requested tape-to-cloth distance.
    """
    from scipy.spatial import cKDTree
    from scipy.ndimage import gaussian_filter1d
    patch=[]
    for v,tri,*_ in out[-2:]:
        xyz=v[tri]
        use=(abs(xyz[:,:,0]).min(1)<35)&(xyz[:,:,1].max(1)>-578)&(xyz[:,:,2].min(1)>0)
        patch.append(xyz[use])
    tri=np.concatenate(patch)
    a,b=np.triu_indices(23)
    bary=np.stack((a,b-a,22-b),axis=1)/22.
    points=(bary@tri).reshape(-1,3)
    tree=cKDTree(points[:,:2])
    def follow(x,d,gap):
        xy=np.stack((x,-d),axis=-1).reshape(-1,2)
        near=tree.query_ball_point(xy,gap.ravel())
        ids=np.repeat(np.arange(len(xy)),[len(group) for group in near])
        p=points[np.concatenate(near).astype(int)]
        dz=np.sqrt(np.maximum(0.,gap.ravel()[ids]**2-((xy[ids]-p[:,:2])**2).sum(1)))
        z=np.full(len(xy),-np.inf)
        np.maximum.at(z,ids,p[:,2]+dz)
        assert np.isfinite(z).all()
        return gaussian_filter1d(z.reshape(x.shape),.63,axis=0,mode='nearest')
    return follow

def _tie(out):
    follow=_drape_tape(out)
    for side in (-1,1):
        # A narrow folded tape for each bow loop. Its ends turn back
        # under the knot; the loose tails fall monotonically from there.
        curve=np.array([[2.1,402.9,24.35],[14,399,27],[31,402,30],[33,407,29],[19,408,26],[2.1,407.35,23.72]],float)
        curve[:,1]+=(.127*side+.065)*curve[:,0]
        curve[:,0]*=1.02+.071*side
        curve[:,0]*=side
        h,t=_grid(49,13)
        path=CubicSpline(np.linspace(0,1,len(curve)),curve)
        x,d,z=np.moveaxis(path(h),-1,0)
        dx,dd,_=np.moveaxis(path(h,1),-1,0)
        twist=1.16*sin(3*pi*h+.39*side)
        width=(1.98*cos(t)*cos(twist)-.65*sin(t)*sin(twist))/np.hypot(dx,dd)
        lift=1.98*cos(t)*sin(twist)+.65*sin(t)*cos(twist)
        _panel(out,12,x-width*dd,d+width*dx,z+lift,h*77,20+t*1.23,.987,True)
        length=155 if side<0 else 92
        h,t=_grid(92,17)
        s=h*length
        tip=_ease((s-length+1.9)/1.9)
        flutter=.84*sin(.09*s+side*.44)+.53*sin(.055*s)
        width=(1.89+.19*flutter)*(1.-.3*tip)
        x=side*(2.95+13.5*(1-exp(-s/29.))+1.88*sin(.045*s+.32*side))+width*cos(t)
        d=405+s+.49*cos(t)*tip
        gap=2.17+(.59*sin(t)+.24*flutter*cos(t))*(1.-.91*tip)+.14*sin(.117*s)
        _panel(out,12,x,d,follow(x,d,gap),s,20+t*1.23,.965,True)
    h,t=_grid(11,23)
    r=.46+.54*sin(pi*h)
    _panel(out,12,3.98*r*sin(t)+1.3*h-.65,401+8.6*h,23.68+3.75*r*cos(t),t*3.7,16+h*8.6)

def _skirt(out):
    h,t=_grid(94,321)
    q=t+.043*sin(5*t+1.2*h)+.034*sin(7*t-h)+.038*sin(3*t-1.84*h)
    d=405+h*(412+9*sin(t)+4*cos(3*t)+3*cos(8*t))
    w,f,b=_fit(d,[(405,121,18,-153),(440,132,32,-168),(530,151,58,-182),
                  (670,172,83,-201),(840,198,108,-213)])
    gathers=sin(29*q)+.65*sin(43*q+2*h)+.35*cos(69*t-3*h)
    drape=sin(12*q+.56)+.6*sin(18*q-1.6)+.65*cos(7*q-.6)
    tension=.71+.18*sin(5*t-h)+.19*cos(13*t+5*h)
    r=_ease(h*37)*((4.16*exp(-6*h)+.29)*gathers*tension+(3.14+2.45*h)*drape)
    r+=_ease(h*15)*(.62*cos(5*t-5*h)+.69*sin(13*t-6*h))
    r+=_ease(h*8)*cos(t)**4*(2.66*sin(8*t+1.73*h)-1.93*sin(15*t+.87*h))
    # The centre-front seam is eased where the bow is sewn in.
    r*=1.-.64*exp(-((d-418)/92)**2-(t/.209)**4)
    z=(f+b)*.5+((f-b)*.5+r)*cos(t)
    # The loose side folds settle where the thumb rests against the skirt.
    contact=exp(-((d-779)/45)**2-((z+43)/45)**2)
    w=w-contact*(6.1-2.55*sin(t))*sin(t)**8
    _panel(out,10,(w+r)*sin(t),d,z,t*198,d,
           .969-.17*exp(-29*h)+.026*drape+.017*gathers)
    h,t=_grid(8,321)
    x,z,_=_bodice(t,405.)
    r=1.02+.56*sin(pi*h)+.22*sin(32*t+.72*sin(7*t))
    _panel(out,12,x+r*sin(t),402.7+4.7*h+.52*sin(11*t),z+r*cos(t),t*114,h*4.7,.948)
    _tie(out)
    # Two tiers of embroidered tulle. Each lower fold originates under
    # the horizontal insertion tape, ending in a scalloped lace border.
    def tulle(t,d):
        a=(d-740)/455
        w,f,b=_fit(d,[(730,149,57,-168),(812,169,77,-183),(926,201,93,-207),(988,210,103,-214),(1155,245,123,-236),(1220,259,131,-244)])
        q=t+.029*cos(6*t-a)+.039*sin(5*t+1.4*a)
        fullness=_ease((d-794)/113)
        low=_ease((d-join(t)+2)/45)
        # Large bias-cut pleats continue through the insertion lace.
        # The lower flounce has additional cloth, gathered only at its head.
        pleat=cos(11*q-.49*a)+.53*cos(7*q+1.44*a)+.25*sin(19*q)
        gathers=sin(25*q+.93*a)+.42*cos(37*q-.63*a)
        # Deep rolls grow from uneven pinches along the horizontal tape.
        # Their angles follow the bias of the fabric, not the camera.
        roll=np.zeros_like(pleat)
        layers=np.zeros_like(pleat)
        for angle,drift,width,depth in (
                (-2.71,.11,.127,15),(-2.24,-.04,.085,10),(-1.81,.13,.121,14),
                (-1.13,-.12,.118,12),(-.74,.09,.148,9),(-.318,.083,.082,16),
                (.081,-.078,.068,13),(.426,.047,.116,19),(.921,-.162,.095,13),
                (1.47,.15,.123,10),(1.92,-.084,.082,13),(2.62,-.048,.159,14)):
            theta=t-angle-drift*(a-.47)-.024*sin(4*a+angle*7)
            bias=np.arctan2(sin(theta),cos(theta))/width
            peak=exp(-bias*bias)
            crease=exp(-((bias+1.16)/.71)**2)
            roll+=depth*(peak-.56*crease)
            layers+=exp(-((bias+.27)/1.24)**2)
        bunch=.5+.5*cos(8*t+a*1.3)
        r=(5.55*pleat+gathers*(1.27+low*(1.43+3.57*bunch)))*(.28+.72*fullness)
        r+=roll*(.55+.45*low)*_ease((d-799)/81)
        r+=1.72*low*sin(17*q+1.64*a)*sin(6.9*a)
        ao=.983-.218*np.minimum(layers,1.)-.031*low*bunch
        return (w+r)*sin(t),(f+b)*.5+((f-b)*.5+r)*cos(t),ao
    def join(t): return 940+6*sin(2*t)+3*cos(7*t)-3.75*sin(t)
    def hem(t): return 1172+8*sin(t)+5.2*cos(4*t)+2.2*sin(11*t)+1.3*sin(19*t)
    h,t=_grid(59,393)
    d=730+h*(hem(t)-730)
    x,z,ao=tulle(t,d)
    _panel(out,13,x,d,z,t*270,d,ao-.22*exp(-((d-792)/49)**2))
    h,t=_grid(8,393)
    for base in (join,hem):
        d=base(t)+h*8.8-5
        x,z,ao=tulle(t,d)
        r=.98+.42*sin(pi*h)+.15*cos(4*pi*h)
        _panel(out,14,x+r*sin(t),d,z+r*cos(t),t*260,h*8.8,ao)
    h,t=_grid(11,577)
    # The wide net and the finer eyelet braid have unequal edge counts.
    # Keep a small sewing allowance under the facing so their chordal
    # approximations do not cut repeatedly through one another.
    d=hem(t)+.38*(1.-h)+h*(17.8+2.52*cos(61*t)+.79*sin(24*t))
    x,z,ao=tulle(t,d)
    _panel(out,15,x,d,z,t*264,d-hem(t),ao)

def _jeans(out,side):
    # Construct full denim legs behind the translucent tiers. The wide
    # legs touch at the inner seam and break over the insteps independently.
    def denim(h,t):
        toe=_ease((cos(t)-.07)/.91)**1.15
        low=1580-59*toe+2.13*cos(4*t+.57*side)+1.86*sin(3*t+side*.89)
        d=751+(low-751)*h
        c,w,r,z=_fit(d,[(751,58,54,71,-55),(832,66,63,82,-57),(944,78,76,92,-61),
                       (1080,88,85,97,-65),(1198,91,89,100,-66),(1324,90,88.5,101,-65),
                       (1438,89,87,103,-64),(1498,80,78,108,-60),(1589,69,65,104,-56)])
        x=c+w*sin(t)
        shift=5*side+6.4*sin(3*t+side*.52)
        crease=d-1438+.235*(x-52)+shift+.0018*(x-58)**2
        diagonal=d-1405+.97*(x-45)+.66*shift
        front=_ease((cos(t)+.2)/.79)
        # Long shallow thigh bias ending in the dark inner tuck, then
        # compressed Z folds over the shoe. Do not mirror their crests.
        thigh=(8*exp(-((diagonal+17)/49)**2)-6*exp(-((diagonal-38)/27)**2))
        ridge=(11.5*exp(-((crease+6)/15)**2)-10.2*exp(-((crease-14)/10)**2)
               +6.2*exp(-((crease-33)/24)**2))
        reverse=d-1494-.36*(x-76)+12*sin(t+.43*side)
        tuck=8.7*exp(-((reverse+4)/18)**2)-5.6*exp(-((reverse-14)/12)**2)
        longfold=sin(t*6+.29*d/180)+.48*sin(t*11+.83*sin(t*4)+.008*d)+.37*cos(t*5-.009*d)
        outer=_ease((sin(t)+.94)/.47)
        fall=_ease((d-845)/196)
        turn=_ease((d-1470)/58)
        volume=(thigh*front+ridge*(.42+.72*front)+tuck*(.43+.71*front)+3.4*longfold)*fall
        volume+=1.31*_ease((h-.976)/.012)
        # The pressed outside join travels slightly toward the front.
        seam=pi*.402+.046*sin(6*h+.23*side)+.12*turn
        volume+=.86*exp(-((t-seam)/.138)**2)
        xx=x+outer*(.55+.34*front)*volume*sin(t)
        zz=z+(r+volume*(.27+.73*outer))*cos(t)
        zz+=11.6*exp(-((d-1534)/26)**2)*_ease(-sin(t))*_ease(cos(t)*2)
        ao=.963+.013*longfold+.003*volume-.071*(1-_ease((d-1150)/56))
        ao-=.107*exp(-((xx-9)/21)**2)*front
        return side*xx,d,zz,ao
    h,t=_grid(121,113)
    x,d,z,ao=denim(h,t)
    _panel(out,16,x,d,z,t*96,(h-1)*811,ao,side<0)
    h,t=_grid(125,11)
    a=t/pi
    theta=pi*.402+.046*sin(6*h+.23*side)+.12*_ease((h-.875)/.066)+.087*a
    x,d,z,ao=denim(h,theta)
    lip=1.12+1.47*cos(pi*a*.5)-.41*cos(pi*a*2.)
    _panel(out,17,x+side*lip*sin(theta),d,z+lip*cos(theta),a*7.6,(h-1)*811,ao,side<0)
    h,t=_grid(10,113)
    x,d,z,ao=denim(.976+.024*h,t)
    lip=.81+1.2*sin(pi*h)+.42*cos(3*pi*h)
    _panel(out,17,x+side*lip*sin(t),d,z+lip*cos(t),19*h-9.5,t*96,ao,side<0)

def _shoe(out,side):
    # Supple round-toed last. The flexible leather contracts at the throat,
    # turns over the toe box and meets a narrow dark leather welt.
    def last(d,w,f,b,k):
        t=np.linspace(-pi,pi,101)[None,:]
        s=np.sign(sin(t))*abs(sin(t))**.912
        c=np.sign(cos(t))*abs(cos(t))**.912
        z=.5*(f+b)+.5*(f-b)*c
        flex=(.65*cos(.34*z+1.28*sin(4*t))+.33*sin(.64*z-2*t))*exp(-((z-29)/26)**2)
        if k==18:
            d=d+flex*_ease(c)*_ease((1555-d)/23)
        crown=_ease((d-1562)/13)
        x=side*(66.1+.046*(z+53)+s*w*(.921+.139*c+.033*sin(2*t)))
        _panel(out,k,x,d,z,t*82,d,.80+.16*_ease(c)-.048*crown,side<0)
    d=np.linspace(1460,1577,42)[:,None]
    w,f,b=_fit(d,[(1460,31,-9,-108),(1491,39,4,-129),(1525,45,31,-140),
                  (1536,50,75,-144),(1547,53,98,-145),(1561,54.6,108,-146),(1571,54,106,-146),(1577,53,103,-145)])
    last(d,w,f,b,18)
    p=np.array([[1574,54,105,-146],[1575.3,55.4,108,-147],[1577.2,55.6,109,-147],
                [1578.6,54.8,107,-146],[1580,55.6,108,-146],[1586,55.2,106,-146],
                [1589,53.5,104,-144],[1589,.2,-28,-29]],float)
    last(*(p[:,i,None] for i in range(4)),19)

def parts():
    out=[]
    _shirt(out)
    _skirt(out)
    for side in (-1,1):
        _jeans(out,side)
        _shoe(out,side)
    return out
