"""Zhou Zhizhi. Shape and expression fields on the R19 rest chart, in mm."""
import numpy as np
from profiles import G, taper as T

def orbital(p):
    """One transform for lid walls, blink targets and the meniscus."""
    x,y,z=p.T
    a=np.abs(x-.18)
    q=(a-32.)/12.
    region=T((z+24.)/14)*T((a-8)/9)*T((56.-a)/11)*T((y+19.)/11)*T((15.-y)/10)
    # Raise the tarsal margin while retaining the small lower-lid
    # squeeze. Apply the same field to the blink target and tear strips.
    dy=.28-.18*q+1.10*G(q,.88)*G(y-2.75,4.72)+1.235*G(y+6.,3.6)
    dy-=.066*np.sign(x)*G(q-.16,.61)*G(y-2.55,4.1)
    # Drop the nasal corner while the lateral half of the lower
    # lash line follows the smiling lid pad and arcs to the canthus.
    dy-=1.39*G(q+.98,.59)*G(y+1.4,7.0)
    dy+=.52*G(q-.43,.47)*G(y+4.1,3.85)
    dy+=.26*G(q-.05,.58)*G(y-3.,3.98)
    # Lid compression follows the closed smile. Move the wet line,
    # lid and blink target with one field so the corner stays sealed.
    dy-=.61*G(q-.13,1.12)*G(y-2.8,4.31)+.42*G(q-.95,.47)*G(y,6.4)
    dy+=.18*G(q,.73)*G(y+5.,2.8)
    # A smile engages the lower temporal lid before the inner corner.
    # Zero at the upper margin, including its lash and fold anchors.
    dy+=(.38+.035*np.sign(x))*G(q-.45,.48)*G(y+6.3,4.4)*T((-y-2.1)/2.8)
    dy-=.13*G(q+.37,.4)*G(y+6.1,3.9)*T((-y-2.1)/2.8)
    # Let the wet line turn down toward the tear duct at the inner
    # corner. A shallow curve on the outer third supports the smile.
    dy-=.46*G(q+.97,.46)*G(y+1.7,4.8)
    dy-=.41*G(q-.55,.61)*G(y+5.,3.7)*T((-y-1.2)/2.4)
    # A pointed lacrimal corner turns quickly into the high nasal
    # arc. Keep the lower margin low under the iris, then lift the
    # smiling cheek side. The same map is used on both wet edges.
    dy-=.78*G(q+.985,.237)*G(y+3.55,2.28)
    dy+=.56*G(q+.55,.265)*G(y-.48,2.55)
    dy+=.27*G(q-.46,.28)*G(y-1.3,2.25)
    dy-=.36*G(q+.13,.355)*G(y+6.95,1.85)
    dy+=.25*G(q-.49,.32)*G(y+5.9,1.81)
    # Roll the lower lash line progressively around the outside of
    # the globe. The upper margin rests slightly on the dark limbus.
    dy+=.66*G(q-.765,.315)*G(y+5.3,2.53)*T((-y-1.04)/2.08)
    dy-=.46*G(q-.036,.619)*G(y-2.52,2.7)
    dy-=.18*G(q-.63,.274)*G(y-1.42,2.03)
    dy+=.19*G(q+.67,.23)*G(y-.17,2.6)
    # The relaxed portrait has a gentler aperture on the viewer's
    # right. Shape the two margins separately about a common globe.
    # Keep the canthal fall across the entire thickness of the rim.
    right=(x>0.).astype(float)
    upper=T((y+4.8)/4.6)
    lower=T((-y-2.4)/2.8)
    dy-=upper*((.245+.226*right)*G(q+.06,.79)+(.31+.289*right)*G(q-.62,.49))
    dy+=lower*(.253+.474*right)*G(q+.18,.68)
    dy-=(.453+.383*right)*G(q-.91,.27)*G(y+3.6,2.4)
    dy+=(.19*right-.05)*G(q+.95,.22)*G(y+3.6,2.4)
    # Temporal fall in the aligned p01 portrait. Move both walls at
    # the corner, with separate tangents at the top and bottom rims.
    # Neither the globe centre nor the gaze axis moves.
    dy-=(.24+.67*right)*G(q-.973,.277)*G(y+2.15,4.76)
    dy-=upper*(.126+.407*right)*G(q-.529,.439)
    dy+=lower*(.058+.266*right)*G(q-.129,.485)
    # Delay the turn of the lower rim into the corner. Otherwise the
    # last two millimetres pinch into a second, rising point.
    sweep=T((-y-1.86)/3.08)
    dy-=sweep*(.266+.537*right)*G(q-.706,.338)*G(y+5.22,5.1)
    dy-=(.381+.076*right)*G(q+.925,.206)*G(y+3.26,2.48)
    # The horizontal opening narrows at the inner canthus and curves
    # back around the sclera at its temporal end.
    dx=2.29*q+.29-(.44-.24*right)*G(q-.96,.32)
    dz=-.59*q*q-1.08*T((q-.40)/.58)
    # The tear strip follows both margins. Show the lower edge of the
    # iris in the relaxed pose, yet keep the temporal cheek pad high.
    release=(.428-.093*right)*G(q+.05,.554)*lower*G(y+5.93,5.34)
    dy-=release+.35*G(q+.989,.206)*G(y+3.7,2.18)
    dy-=(.207+.36*right)*upper*G(q-.14,.69)*G(y-2.8,3.4)
    tail=right*G(q-.982,.241)*G(y+2.7,4.87)
    dy-=.597*tail+.18*right*G(q-.553,.368)*G(y+.25,3.84)
    dx+=.31*tail
    dz-=.17*release
    return region[:,None]*np.c_[np.sign(x)*dx,dy,dz]


def refine_nasal_lids(p):
    """Follow the nasal end of both lid walls and the adjacent epicanthal fold.

    Input is the final portrait in millimetres, before reattaching the
    lashes and resampling the wet and occlusion strips. The closed target
    is evaluated in the same field. No displacement is applied to the eye.
    """
    x,y,z=p.T
    eye=x-.18
    a=abs(eye)
    right=(eye>0.).astype(float)
    gate=T((z+13.)/7.)*T((a-10.8)/5.1)*T((y+14.)/6.)*T((7.-y)/5.)
    gate*=T((40.-a)/6.)
    # Bring the meeting point inward. Compress the nasal fold gently at
    # its outer end so it does not form a long horizontal second corner.
    head=G(a-18.75,4.05)*G(y+4.15,4.62)
    slope=G(a-18.27,2.34)*G(y+4.91,3.43)
    dx=-(1.14-.11*right)*head-.18*slope
    # The two ends sit at slightly different heights in the levelled
    # portrait. Ease the upper rim onto the point and keep a low, curved
    # lower rim under the iris. Fade out before the outer third.
    dy=-(.54+.54*right)*slope
    lower=T((-y-2.01)/2.7)
    roll=G(a-26.8,7.1)*G(y+4.42,3.32)*lower
    dy-=(.38+.20*right)*roll
    dy+=(.27+.20*right)*G(a-22.17,3.2)*G(y+.79,2.54)
    # Tuck the first millimetres between the lids into the lacrimal
    # lake. Soften the nasal wall below the fold, keeping the depth
    # of the conjunctival surface separate from the nasal root.
    dz=-.35*head+.54*G(a-15.83,2.33)*G(y+4.17,3.6)
    dz+=.16*roll
    delta=gate[:,None]*np.c_[np.sign(eye)*dx,dy,dz]
    # Fair the old groove on the nasal side of the relocated corner.
    # Use a monotone soft floor so adjacent layers stay in depth order.
    u,h,depth=a+gate*dx,y+gate*dy,z+gate*dz
    wall=T((u-12.4)/1.8)*(1.-T((u-15.8-.15*right)/1.64))
    wall*=T((h+10.)/3.1)*T((-h+.1)/3.1)*T((depth+11.)/4.)
    bed=-.49-.55*(u-14.)-.082*(h+4.7)
    gap=bed-depth
    delta[:,2]+=.86*wall*.5*(gap+np.sqrt(gap**2+.052))
    return delta


def malar_profile(p):
    """Taper the zygomatic arch into the temple and the lower cheek."""
    x,y,z=p.copy().T
    a=np.abs(x)
    # The widest point lies 17-22 mm below the pupils and behind
    # the outer orbital wall. Hold the rim, ear roots and mouth.
    arch=G(y+19.5,23.6)*T((z+62.)/20.)*T((a-38.)/24.)
    arch*=T((-y+26.)/19.)*T((y+65.)/21.)
    p[:,0]-=np.sign(x)*1.49*arch*(.62+.38*G(z+34.,24.))
    pad=G(a-48.,14.7)*G(y+23.,15.3)*T((z+39.)/29.)*T((-y-7.)/11.)
    p[:,2]-=.88*pad
    # Keep the upper helix under the temple strand. A slight outward
    # roll of the lobe on the lit side opens the conchal silhouette.
    lobe=T((a-64.)/9.)*G(y+34.,9.)*G(z+86.,13.)*T((-y-21.)/7.)
    p[:,0]+=np.sign(x)*np.where(x<0,1.05,.32)*lobe
    p[:,2]+=.55*lobe


def smile_orbit(p):
    """Orbicularis oculi and the moving cheek pad, in the lid frame."""
    x,y,z=p.T
    a=np.abs(x-.18)
    q=(a-31.71)/14.28
    gate=T((z+24.)/17.)*T((a-11.)/9.)*T((56.-a)/10.)*T((y+29.)/13.)*T((12.-y)/8.)
    rim=G(q-.21,.716)*G(y+5.26,3.86)
    pad=G(q-.24,.88)*G(y+10.3,5.7)
    corner=G(q-.875,.31)*G(y+2.95,5.41)
    hood=G(q-.17,.714)*G(y-2.97,2.93)
    return gate[:,None]*np.c_[-np.sign(x)*(.136*rim+.19*corner),
                               .916*rim+.417*pad+.302*corner-.243*hood,
                               .177*rim+.761*pad+.102*corner]


def closed_smile(p,source):
    """Move the two rolls of the lip together during cheek drags."""
    x,y,z=p.T
    a=np.abs(x-.5)
    s=T((a-3.)/24.)
    h=y+66.47-5.43*s
    band=T((42.-a)/12.)*T((21.-abs(h))/13.)*T((z+31.)/19.)
    # Keep the cleft sealed across depth. Both sides of the contact
    # follow exactly the same curve, including inner, unlit vertices.
    corner=G(a-26.,9.3)
    roll=np.c_[np.sign(x-.5)*(.84*s+.94*corner),
               .12+1.37*s+1.31*corner,
               -.14-.74*s-.56*corner]
    return source+(roll-source)*band[:,None]+smile_orbit(p)


def actor_surface():
    """Rebuild the corresponding Zhou control net and the actual 1:4
    subdivision stencils. Only coordinates and rest-expression offsets
    are read, never the colour, texture or any camera pixels."""
    import zlib
    from pathlib import Path
    src=Path(__file__).resolve().parents[1]/'repo/characters/r11'
    chart=zlib.decompress((src/'anatomy.bin').read_bytes())
    n,ni,k,rev=np.frombuffer(chart,'<u4',4).astype(int)
    ids=np.frombuffer(chart,'<u2',n,16)
    triangles=np.frombuffer(chart,'<u2',ni,16+n*6).reshape(-1,3)
    actor=zlib.decompress((src/'profile-1.bin').read_bytes())
    meta=np.frombuffer(actor,'<f4',8)
    assert rev==meta[7]==13 and n==12608 and k==12466
    neutral,_,smile=np.frombuffer(actor,'<i2',9*k,32).reshape(3,k,3)*.01
    v=(neutral[ids]-[0,21,68])*(61.69456/(meta[3]-meta[0]))
    # The side and three-quarter sources show a shallower maxilla and
    # lifted cheeks. A little smile tension remains in the neutral pose.
    x,y,z=v.T
    v+=.36*smile[ids]*T((z+50.)/30.)[:,None]
    v[:,2]+=2.12*G(y+59.,44.)*T((z+38.)/27.)
    v[:,0]+=np.sign(x)*1.42*G(y+40.,34.)*G(abs(x)-52.,19.)
    edges=np.stack([triangles,np.roll(triangles,-1,axis=1)],axis=2).reshape(-1,2)
    opposite=np.roll(triangles,1,axis=1).reshape(-1)
    keys=np.sort(edges.astype(np.int64),axis=1)@[65536,1]
    _,first,counts=np.unique(keys,return_index=True,return_counts=True)
    ordered=first.argsort()
    start=first[ordered]
    last=(len(keys)-1-np.unique(keys[::-1],return_index=True)[1])[ordered]
    a,b=edges[start].T
    mids=.5*(v[a]+v[b])
    closed=counts[ordered]==2
    mids[closed]+=.106*(v[opposite[start]]+v[opposite[last]]-2*mids)[closed]
    assert n+len(mids)==50035
    return np.vstack([v,mids])


def register(p):
    v=p[:50035]
    target=actor_surface()
    x,y,z=v.copy().T
    a=abs(x)
    # Keep the tear film and blink loops tied to their own optical
    # frame, and leave the ear and the stitched base of the neck intact.
    mask=T((z+55.)/33.)*T((y+125.)/19.)*T((45.-y)/22.)*T((73.-a)/12.)
    socket=T((a-10.)/8)*T((57.-a)/11)*T((y+21.)/11.)*T((15.-y)/8.)
    influence=mask*(1.-socket)
    # Blend area by area so the artist can still move the bridge, chin
    # and mouth corners without disturbing the ophthalmic calibration.
    mid=G(x,33.)*G(y+64.,34.)
    tip=G(x,22.)*G(y+39.,18.)
    r=target-v
    assert np.percentile(np.linalg.norm(r[mask>.8],axis=1),95)<23
    v[:,0]+=influence*r[:,0]*(.75-.20*mid)
    v[:,1]+=influence*r[:,1]*(.68-.30*mid)
    v[:,2]+=influence*r[:,2]*(.72-.18*mid-.13*tip)
    # Restore the infraorbital cushion under the lower lid. Release
    # the sides of the chin onto the mandible in one continuous arc.
    v[:,2]+=mask*(1.07*G(a-36.,18.)*G(y+25.,12.)+.79*G(a-15.,12.)*G(y+8.,13.))*(1.-socket)
    v[:,0]+=np.sign(x)*mask*G(a-41.,20.)*G(y+66.,24.)*2.25
    v[:,1]-=mask*1.52*G(y+99.,18.)*G(x,28.)
    v[:,2]-=mask*1.44*G(a-23.,7.)*G(y+60.,5.5)
    v[:,2]+=mask*1.42*G(a-32.,9.)*G(y+59.,14.)
    v[:,1]+=mask*.79*G(a-22.,8.)*G(y+62.,7.)
    v[:,0]+=mask*np.sign(x)*1.38*G(a-25,10)*G(y+63.,10.)
    # A light asymmetry as the left cheek contracts.
    v[:,1]+=.48*np.sign(x)*mask*G(a-28.,14.)*G(y+58.,19.)
    v[:,2]+=.57*mask*G(x+38.,14.)*G(y+35.,25.)
    # Smile compresses the cheek against the lateral lip, a small
    # furrow tapering from the alar base into each corner. The lower
    # roll and the chin have separate sagittal and vertical motion.
    groove=G(a-(15.3+.59*(-y-43.)),2.45)*G(y+55.,11.6)
    v[:,2]-=mask*((.55+.09*np.sign(x))*groove+.63*G(a-31.,3.85)*G(y+61.,4.9))
    v[:,2]+=mask*(.86*G(a-36.,8.)*G(y+56.,13.)+1.25*G(x,15.)*G(y+92.,11.))
    v[:,2]-=mask*(1.85*G(x,18.)*G(y+60.,7.)+.67*G(x,15.)*G(y+72.,5.))
    v[:,1]+=mask*(.68*G(a-6.,3.6)*G(y+60.,5.)-.38*G(x,3.)*G(y+61.,4.9))
    v[:,1]+=mask*.81*G(a-27.,5.)*G(y+59.,6.)
    v[:,0]-=1.82*np.sign(x)*mask*G(a-24.,9.)*G(y+64.,10.)
    # Relax the lip corners toward the centre. The upper roll
    # narrows laterally and the lower roll tucks under the seam.
    roll=mask*G(y+65.,10.)*G(x,24.)
    v[:,1]-=roll*(.17*(y+65.)+.52)
    v[:,2]+=.44*roll*G(y+67.,3.)
    v[:,0]-=.79*np.sign(x)*mask*G(a-50.,13.)*G(y+27.,25.)
    v[:,2]-=.92*mask*G(a-29.,18.)*G(y+30.,18.)
    # Lower lid pad and a soft hollow. The displacement fades out
    # before the margin so the closure and tear path remain coincident.
    low=G(a-32.,12.8)*T((-y-4.8)/4.1)*mask
    v[:,2]+=low*(.54*G(y+9.,3.8)-.25*G(y+14.,4.5))
    v[:,2]-=mask*(1.06*G(a-3.,9.)*G(y+35.,14.)+.4*G(a-12.,5.)*G(y+34.,9.))
    v[:,0]-=np.sign(x)*mask*.73*G(a-11.,5.)*G(y+40.,8.)


def sculpt(p,tri):
    x,y,z=p.T
    a=np.abs(x-.16)
    s=np.sign(x-.16)
    face=T((z+72.)/40)*T((y+134.)/21)
    dx,dy,dz=orbital(p).T.copy()
    # The arch is wide at the zygoma. The slim jaw continues upward
    # under the ear instead of ending in a horizontal gonial ledge.
    side=T((a-23.)/23)*face
    dx+=s*side*(3.45*G(y+30,34)-1.61*G(y+75,22))
    # Carry the width of the smiling cheek farther down to a rounded
    # chin, with extra support at each mental tubercle.
    dx+=s*3.36*G(a-24.,17.)*T((a-3)/15)*G(y+93,19)*face*T((z+40.)/20.)
    dy+=3.48*G(x,24.)*G(y+103.,15.5)*face*T((z+44.)/18.)
    dy+=4.96*G(y+100,27)*face
    # Raise the whole posterior mandibular plane with a continuous sweep
    # from chin through gonion. Release before the base of the neck.
    edge=G(y+96.,21.)*T((z+69.)/32.)*T((y+134.)/24.)
    dy+=edge*(4.18*G(a-40.,16.4)+.23*G(a-18.,10.))
    dx-=s*1.34*edge*T((a-27.)/15.)
    dz-=1.98*G(x,24)*G(y+99,17)*face
    dz+=1.02*G(y+84.,7)*G(x,15.)*face
    # Apple of the cheek rotates up with the outer eye. Continue the
    # volume under the lateral labial corner without a carved fold.
    cheek=G(a-35.,21)*G(y+33.,25)*face
    dz+=3.62*cheek+.29*G(a-33,17)*G(y+13.,5.7)*face
    dz+=2.72*G(a-33.,16.)*G(y+68.,21.)*face
    dy+=1.98*cheek
    # Soften the brow and blend the radix into both medial sockets.
    dz-=2.26*G(y-16.,10)*G(a-22.,22)*face
    bridge=T((z+1.)/11.)*G(x,13.)
    dz-=bridge*(5.84*G(y,19)+3.71*G(y+24.,17))
    # The inner canthi begin at 18 mm. Broaden the nasal bones and
    # ease both sidewalls into the socket, stopping before the lid rim.
    radix=T((z+14.)/10.)*T((17.9-a)/4.9)*G(y+9.,22.)
    dx+=s*1.32*G(a-8.,6.1)*T(a/6.)*radix
    dz+=radix*(1.71*G(a-12.7,5.8)-.83*G(x,6.3))
    front=T((z-3.)/8.)
    alar=G(y+40.,10)*front*T((26.-a)/8)
    dx+=.87*s*T(a/12.)*alar
    dy+=front*G(y+41.,11)*G(x,16.)*2.15
    dy-=.62*G(a-12.,5.)*alar
    dz-=1.93*alar+.52*G(a-11,5)*G(y+38,6)*front
    dz+=.39*G(y+37,5)*G(x,7.8)*T((z-15.)/8.)
    dz+=.81*G(a-16.,5.3)*G(y+32.,9.)*front
    # Closed smile. Displace the complete oral cleft without using
    # the jaw-opening expression built into the generic puller channel.
    field=T((z+23.)/22.)*T((y+99.)/16.)*T((-y-40.)/19.)*T((51.-a)/22.)
    oral=field*G(y+70,18)
    pull=T((a-8.)/18.)
    dx+=s*5.66*oral*T(a/24)
    dy+=field*(3.38*G(y+68.,28.)+(3.53-.29*s)*pull*G(y+70,14))
    # Let the corners roll up individually. Release the tight central
    # V in the closed cleft, keeping the short central lip tubercle.
    dy+=(1.73-.17*s)*G(a-21.,4.8)*G(y+70,6.2)*field
    dy+=.52*G(x,5.9)*G(y+71.,3.)*field
    # Project both rolls without moving their common seam apart.
    lip=G(x,19.)*G(y+70.,9.)*field
    dy+=.102*(y+71.)*lip
    dy+=.61*G(a-5.4,2.8)*G(y+63.,5.)*field
    dz+=.61*G(y+76.,5.)*G(x,14.)*field
    dz+=field*(-2.67*G(y+63.,10)*G(x,13.)+.89*G(y+77.,6)*G(x,13.))
    dz-=.37*G(a-21.,7)*oral
    # Small asymmetric dimples with raised cheeks on the outer side.
    dimple=G(a-25.+.21*(y+69),3.6)*G(y+69.,6.1)*field
    dz-=(.71-.12*s)*dimple
    dz+=.4*G(a-34.+.21*(y+64.),9.)*G(y+62.,17.)*face
    # Fair the lateral smile onto the submalar plane, limiting the
    # bulge where the upper and lower vermilion meet.
    dz-=.96*G(a-22.,10.)*G(y+68.,14.)*field
    dz+=1.87*G(a-24.,11.)*G(y+82.,11.)*face
    p+=np.c_[dx,dy,dz]
    # Tuck the helix along the wool band under the temple curl. Reduce
    # lateral flare continuously and release it over the ear lobe.
    x,y,z=p.T
    flare=np.maximum(0.,np.abs(x)-60.)
    fold=T((y+38.)/25.)*T((24.-y)/13.)*T((-z-58.)/27.)*T((z+128.)/20.)
    p[:,0]-=np.sign(x)*(.58-.39*T((-y-8.)/15.))*fold*flare
    p[:,2]+=.184*fold*flare
    register(p)
    fair(p,tri)
    portrait_constraints(p)
    # Tangential smoothing on a welded copy at the mandibular corner.
    # Minimize changes at vermilion, eyelid and ear boundaries.
    from scipy.sparse import coo_matrix
    _,i,rev=np.unique(p.round(4),axis=0,return_index=True,return_inverse=True)
    rev=rev.ravel()
    q=p[i].copy()
    faces=rev[tri.reshape(-1,3).astype(int)]
    u,w=faces.ravel(),np.roll(faces,1,axis=1).ravel()
    m=coo_matrix((np.ones(len(u)*2),(np.r_[u,w],np.r_[w,u])),shape=(len(q),len(q))).tocsr()
    den=np.maximum(1,m.sum(1).A)
    x,y,z=q.T
    alpha=.33*G(abs(x)-44.,16.)*G(y+75.,22.)*T((z+53.)/18.)*T((abs(x)-23.)/13.)*T((-y-41.)/19.)
    # Blend the lower orbit out into the broad plane of the cheek.
    # Keep the visible lash boundary, nose wing and lip folds intact.
    a=np.abs(x)
    plane=G(a-38.,23.)*T((a-19.)/7.)*G(y+24.,21.)*T((-y-6.8)/7.)*T((z+43.)/25.)
    alpha=np.maximum(alpha,.44*plane)
    for _ in range(12):
        q+=alpha[:,None]*(m.dot(q)/den-q)
    smile_rest(q)
    # Relax the change in slope below the zygoma and along the edge
    # of the jaw. Fade before the vermilion, eyelids and ear helix.
    x,y,z=q.T
    cheek=G(abs(x)-47.,21.)*G(y+32.,20.)*T((-y-9.)/9.)*T((abs(x)-18.)/12.)
    jaw=G(abs(x)-32.,24.)*G(y+84.,14.)*T((-y-64.)/15.)
    rate=T((z+57.)/22.)*T((70.-abs(x))/12.)*np.maximum(.42*cheek,.46*jaw)
    for _ in range(13):
        q+=rate[:,None]*(m.dot(q)/den-q)
    # The front photograph fixes the lip width and jaw height. Recess
    # the lower vermilion and the labiomental sulcus in depth only.
    # Never pull apart the inner and outer loops of the closed smile.
    from scipy.interpolate import PchipInterpolator
    x,y,z=q.copy().T
    d=-y
    pitch=PchipInterpolator([36,46,53,59,62,65,68,71,75,83,87,94,102,112],
                            [0,-.23,-.88,-.32,-.09,-.39,-1.02,-1.57,-1.93,-2.62,-2.43,-1.36,-.91,0])
    q[:,2]+=pitch(np.clip(d,36.,112.))*G(x-.45,15+5*T((d-71.)/18.))*T((z+22.)/16.)
    q[:,1]+=2.05*G(x,17.)*G(y+109.,8.)*G(z+22.,11.)*T((y+130.)/10.)
    # Continuity from the radix to the nasal tip, without moving the
    # eye socket. Allow a slightly fuller turn behind the chin.
    q[:,2]+=G(x,9.)*T((z+5.)/9.)*(-.28*G(y+10.,8.)+.25*G(y+22.,9.))
    q[:,1]-=.48*G(x,12.)*G(y+40.,8.)*T((z-4.)/10.)
    turn=G(abs(x)-45.,13.)*G(y+73.,15.)*T((z+51.)/28.)*T((-y-41.)/14.)
    q[:,0]+=.63*np.sign(x)*turn
    q[:,1]+=.31*turn
    settle_portrait(q)
    p[:]=q[rev]
    assert np.isfinite(p).all()


def settle_portrait(p):
    """Fine registration in the fitted chart, before the UV seam is split."""
    x,y,z=p.copy().T
    sign=np.sign(x-.32)
    a=abs(x-.32)
    # Open both alar sills away from the central columella while
    # keeping the tip and the root independent of this expansion.
    nasal=T((z-.5)/8.)*T((24.-a)/9.)*T((a-.6)/4.)
    sill=nasal*G(a-9.35,6.61)*G(y+43.9,6.63)
    p[:,0]+=sign*(1.12*sill+.45*nasal*G(a-14.2,5.1)*G(y+41.,10.))
    p[:,1]+=.48*sill-.36*G(x,9.6)*G(y+39.4,8.2)*T((z-9.)/8.)
    p[:,2]+=.48*sill-.39*nasal*G(a-15.9,3.24)*G(y+41.5,5.6)
    # The central lip has more volume, with a short upward turn
    # confined to each corner and a softer outline above the chin.
    r=abs(x-.54)
    h=y+66.47-5.43*T((r-4.)/24.)
    roll=T((z+17.)/14.)*T((41.-r)/10.)*G(h,11.)
    knot=G(r-27.3,4.42)*G(h,5.)
    p[:,0]-=sign*.245*roll*T(r/23.)
    p[:,1]+=roll*(-.32*G(r-18.,7.6)+.25*knot-.24*T(r/21.)
                   +.074*h*G(r,14.1)*G(h,10.)-.48*G(r-3.,12.)*G(h+7.,4.8))
    p[:,2]+=roll*(.77*G(r,14.)*G(h+4.9,4.8)-.61*knot
                  +.65*G(r-22.,6.1)*G(h-3.1,8.6))
    # A gentler cheek-to-jaw transition below the zygoma. Keep the
    # original width at the eye, the chin height and the neck join.
    jaw=T((z+57.)/32.)*T((-y-42.)/15.)*T((y+111.)/14.)
    p[:,0]+=sign*jaw*(.51*G(a-49.,15.)*G(y+68.,13.)
                      -1.30*G(a-23.,14.)*G(y+94.,13.4)*T(a/14.))
    p[:,0]+=sign*T((z+65.)/28.)*G(a-56.,13.)*G(y+50.,12.)
    p[:,2]-=.51*T((z+27.)/17.)*G(x-31.8,4.7)*G(y+58.4,5.)
    p[:,1]+=jaw*.86*G(a-45.,17.)*G(y+79.,14.1)
    p[:,2]+=T((z+34.)/21.)*T((-y-9.)/11.)*(
        1.05*G(a-39.,14.8)*G(y+36.,21.)-.54*G(a-23.,13.)*G(y+17.,8.5))


def smile_rest(p):
    """Closed smile on the welded, relaxed surface. Measurements in mm."""
    x,y,z=p.copy().T
    side=np.sign(x)
    a=abs(x)
    front=T((z+28.)/24.)
    # The visible cleft rises ~5 mm from the centre to its ends. Tuck
    # both rolls into this common curve, rather than rotating the mouth.
    r=abs(x-.54)
    seam=-66.47+5.43*T((r-4.)/24.)+.25*side*T(r/21.)
    h=y-seam
    outer=T((r-8.)/17.)*T((35.-r)/8.)
    lip=front*G(h,9.5)*T((39.-r)/9.)
    p[:,1]+=lip*(.12*G(r,13.)+(.27+.09*side)*outer
                 -h*(.045+.236*outer+.116*G(r-12.,7.)*T(h/3.)))
    # Trace the soft central break and round the lateral return. The
    # inner and outer loops move together to maintain closed contact.
    p[:,1]+=lip*(.61*G(r-7.,6.4)*G(h,3.44)
                 -(.94+.18*side)*G(r-21.,5.9)*G(h,5.3)
                 -1.11*G(r-5.,9.)*G(h+8.,3.9))
    p[:,2]+=lip*(.59*G(r-5.,7.1)*G(h+4.2,3.2)-.42*G(r-14.,6.2)*G(h+6.,3.4))
    p[:,0]+=lip*side*(1.07+.09*side)*G(r-26.,10.)*T(r/13.)
    # Bring the commissure forward from its deep socket, with support
    # from the buccinator underneath. The cheek dimple sits above and
    # beyond the lip, more pronounced on the viewer's right.
    p[:,2]+=front*((1.69-.06*side)*G(r-27.,5.8)*G(h+.88,4.58)
                   +.47*G(r-22.,8.4)*G(h+.52,7.9)
                   -.61*G(r,13.)*G(y+70.7,4.6))
    fold=r-31.82+.235*(y+57.8)
    groove=G(fold,3.14)*G(y+57.8,3.9)
    p[:,2]+=front*((.41+.09*side)*G(fold-4.,5.)*G(y+57.1,8.8)
                   -(.91+.57*side)*groove)
    # The far corner recedes into the cheek while its outer rim rises.
    # This movement is continuous from the upper to the lower roll.
    p[:,2]-=front*(.33+.19*side)*G(r-27.7,3.2)*G(h-.2,3.1)
    p[:,1]+=front*((.46+.09*side)*G(r-31.,5.1)*G(y+57.,6.)-.31*G(r-20.,5.8)*G(h,4.8))
    p[:,0]+=front*(.37*G(x,15.)*G(y+41.,13.)+.23*G(x,24.)*G(y+63.,10.))
    # Rotate cheek volume upward into a smiling lower lid. Stop short
    # of the lid wall, which is driven with its tear strip by orbital().
    pad=front*G(a-36.,15.)*T((-y-6.)/4.)
    p[:,2]+=pad*(.33*G(y+10.,3.8)+.35*G(y+23.,13.))
    p[:,1]+=pad*(1.44+.17*side)*G(y+30.,18.)
    p[:,2]-=front*(.78*G(a-37.,16.)*G(y+46.,13.)+.32*G(a-42.,11.)*G(y+55.,10.))
    # Blend the smile into the outer cheek. Keep the upper edge
    # of the nostril distinct beneath a soft, rounded lobule.
    p[:,0]+=side*T((z+62.)/32.)*(1.98*G(a-62.,12.)*G(y+24.,29.)
                              +1.15*G(a-50.,12.)*G(y+64.,23.))
    p[:,1]+=front*(.54*G(a-9.,4.)*G(y+43.,4.3)-.52*G(x,8.3)*G(y+37.,6.9))
    p[:,0]+=front*.47*G(x,14.)*G(y+40.,15.)
    p[:,2]-=front*.56*G(a-9.2,3.8)*G(y+43.,3.6)
    # Ease the sharp submalar ledge and the break between gonion and
    # chin in three-quarter view. Exclude both the nape and ear.
    jaw=T((z+55.)/28.)*T((-y-33.)/19.)*T((y+113.)/21.)
    p[:,0]+=side*jaw*(1.35*G(a-39.,12.)*G(y+82.,10.2)
                      -1.64*G(a-54.,13.)*G(y+61.,14.))
    p[:,1]-=jaw*1.20*G(a-42.,11.)*G(y+80.,13.)
    p[:,2]+=jaw*(.67*G(a-37.,14.)*G(y+72.,13.)+.82*G(x,16.)*G(y+82.,6.))


def fair(p,tri):
    # Relax normals across the smile's outer plane, mandibular angle
    # and throat on the welded mesh. Preserve the eyelids, lips and
    # nasal margins as well as the complete neck join.
    from scipy.sparse import coo_matrix
    _,first,inv=np.unique(p.round(4),axis=0,return_index=True,return_inverse=True)
    inv=inv.ravel()
    q=p[first]
    t=inv[tri.reshape(-1,3).astype(int)]
    i,j=t.ravel(),np.roll(t,1,axis=1).ravel()
    mat=coo_matrix((np.ones(2*len(i)),(np.r_[i,j],np.r_[j,i])),shape=(len(q),)*2).tocsr()
    degree=np.maximum(mat.sum(axis=1).A,1.)
    x,y,z=q.T
    a=np.abs(x)
    jaw=T((-y-55.)/35.)*T((y+133.)/17.)*T((z+82.)/27.)
    side=G(a-38.,19.)*T((a-25.)/8)*G(y+62.,26.)*T((z+52.)/29)
    socket=G(y-7.,16)*G(x,13.)*T((18.-a)/5.)*T((z+1)/5.)
    cheek=T((-y-7.)/12.)*G(y+30.,20.)*G(a-33.,18.)*T((a-16.)/6.)*T((z+31.)/18.)
    corner=G(a-32.,12.)*G(y+65.,19.)*T((z+30.)/22.)*T((a-23.)/6.)
    lower=G(a-24.,14.)*G(y+82.,12.)*T((-y-76.)/7.)*T((z+41.)/25.)
    nasal=G(y+10.,20.)*T((18.-a)/3.8)*T((z+11.)/7.)*T((y+32.)/11.)
    move=np.maximum.reduce([.49*side,.42*jaw*T((-y-74.)/11.),.16*socket,.27*nasal,.19*cheek,.72*corner,.46*lower])
    for _ in range(12):
        q+=move[:,None]*(mat.dot(q)/degree-q)
    p[:]=q[inv]


def brows(p,f,rng):
    from scipy.interpolate import LinearNDInterpolator
    x,y,z=p.T
    use=(y>3)&(y<30)&(abs(x)<61)&(z>-23)
    interp=LinearNDInterpolator(p[use,:2],p[use,2])
    lines=[]
    for side in (-1,1):
        size=1332
        u=rng.uniform(0,1,(size,1))
        t=f[None,:]
        # The inner hairs rise first and comb into the more lateral,
        # finer tail. Small tufts follow the same low arch on each side.
        a=13.7+36.84*u
        flow=T(u/.37)
        a=a+t*(.92+3.61*flow+rng.normal(0,.79,u.shape))+.63*t*t*(1.-flow)
        h=13.88+2.64*np.sin((a-13.6)/38.6*np.pi)-.24*side
        h-=.87*side*T((a-30.)/16.)
        thickness=(1.89-.38*u)*(.58+.42*T((1.-u)/.42))
        root=rng.normal(0.,1.,u.shape).clip(-1.92,1.92)*thickness
        h+=root*(1.-.43*t)
        # Upright, sparse heads converge to overlapping upper and lower
        # courses. Bend the long tips down along the temporal arch.
        h+=(t-.5)*(2.52-2.27*flow-.58*T((u-.53)/.42)+rng.normal(.0,.87,u.shape))
        h+=.42*np.sin(np.pi*t)*(.72-root*.26)
        zz=interp(side*a,h)
        curve=np.stack([side*a,h,zz-.07+.51*t+.32*np.sin(np.pi*t)],axis=-1)
        lines.append(curve[np.isfinite(curve).all((1,2))])
    line=np.vstack(lines)
    taper=.46+.54*T((np.abs(line[:,0,0])-13.)/10.)*T((51.-np.abs(line[:,0,0]))/11.)
    return line,1,taper[:,None]*rng.uniform(.025,.044,(len(line),1))*(1.-.91*f**2.1)


def lashes(p,f,rng):
    from eyes import LOOP
    from scipy.interpolate import CubicSpline
    lines=[]
    radii=[]
    for off,side in [(0,1),(6128,-1)]:
        for top in (True,False):
            n=151 if top else 68
            src=p[off+(LOOP[:21] if top else LOOP[(-np.arange(21))%40])]
            arc=np.r_[0,np.cumsum(np.linalg.norm(np.diff(src,axis=0),axis=1))]
            u=np.linspace(.146,.969,n)+rng.normal(0,.004,n)
            root=CubicSpline(arc/arc[-1],src)(u)
            root[:,2]+=.28+rng.normal(0,.097,n)
            root[:,1]+=rng.uniform(.05,.4,n)*(1 if top else -1)
            t=f[None,:]
            l=(.56+.46*np.sin(np.pi*(u-.14)))*rng.uniform(.74,1.14,n)
            curl=rng.normal(0,.22,n)
            # Several lashes join into an irregular tuft. Tips continue
            # along the tangent at the outer canthus.
            group=2.*np.pi*(u*24.+.36*np.sin(u*39.))
            clump=np.sin(group)*(.45+.27*np.cos(21.*u))+.16*rng.normal(0.,1.,n)
            out=side*(3.39*(u-.41)+.6*curl+clump+(1.28*T((u-.48)/.36) if top else 0.))
            l*=.98+.11*np.sin(37.*u)+.069*np.sin(89.*u)
            up=(.34+curl if top else -1.26+curl)[:,None]+(1.86 if top else .23)*t
            if top:
                # Gradual fan along the falling outer arc, with shorter
                # tips on the viewer-right side of the portrait.
                fan=T((u-.65)/.31)
                up-=fan[:,None]*(.46 if side<0 else .96)*(.46+.54*t)
                l*=1.-(.058 if side<0 else .116)*fan
            flow=np.stack([out[:,None]+.24*side*t,up,(4.85 if top else 2.80)-1.23*t*np.ones((n,1))],axis=-1)
            lines.append(root[:,None,:]+(l[:,None]*t)[:,:,None]*flow)
            radii.append(rng.uniform(.029,.056,(n,1))*(1.-.93*f**2.15)*(1. if top else .68))
    return np.vstack(lines),2,np.vstack(radii)

def portrait_constraints(p):
    """Landmarks in the interpupillary frame of p01face and the
    measured render, before this pass. Columns = source XY, desired XY.
    Average homologous points after removing the camera roll so neither
    the photographic angle nor a one-sided shadow bends the midline.
    No raster, skin colours, texture samples or depth map are used.
    """
    from scipy.interpolate import RBFInterpolator
    table=np.array([
        [ 0.00,  -0.70,  0.00,  -0.14],  # 168
        [ 0.00,  -9.67,  0.00,  -9.37],  # 6
        [ 0.00, -39.11,  0.00, -39.46],  # 4
        [ 0.00, -44.56,  0.00, -45.28],  # 1
        [ 0.00, -48.33,  0.00, -49.45],  # 2
        [ 0.00, -59.71,  0.00, -60.39],  # 0
        [ 0.00, -65.39,  0.00, -66.13],  # 13
        [ 0.00, -75.05,  0.00, -76.01],  # 17
        [ 0.00, -99.66,  0.00,-106.15],  # 152
        [17.07, -44.31, 16.14, -45.48],  # 98 / 327
        [20.35, -37.64, 19.76, -38.90],  # 129 / 358
        [29.98, -58.58, 27.72, -60.39],  # 61 / 291
        [27.68, -59.48, 25.52, -61.05],  # 78 / 308
        [65.72,  -9.80, 69.57, -12.01],  # 234 / 454
        [64.45, -21.76, 67.35, -24.19],  # 93 / 323
        [62.14, -34.92, 64.22, -37.69],  # 132 / 361
        [58.45, -49.44, 60.36, -52.86],  # 58 / 288
        [53.00, -61.95, 55.19, -66.05],  # 172 / 397
        [46.38, -71.77, 49.00, -76.44],  # 136 / 365
        [37.80, -80.80, 40.51, -85.92],  # 150 / 379
        [22.51, -93.69, 24.35, -99.45],  # 176 / 400
        [12.82, -98.26, 13.88,-104.51],  # 148 / 377
        [47.54, -30.11, 50.08, -31.61],  # 50 / 280
        [39.68, -38.61, 41.54, -40.10],  # 205 / 425
        [31.70, -45.40, 32.68, -47.00],  # 206 / 426
        [33.76, -25.10, 35.63, -26.27],  # 101 / 330
        [51.33, -40.48, 53.58, -42.42],  # 187 / 411
        [59.21, -25.10, 61.99, -26.81],  # 123 / 352
        [22.34, -66.75, 20.58, -67.77],  # 91 / 321
        [ 8.32, -60.80,  7.86, -61.63],  # 72 / 302
        [0.,19.,0.,19.],[31.,14.,31.,14.],[52.,19.,52.5,19.],
        [15.,0.,15.,0.],[32.,0.,32.,0.],[45.,-3.,45.,-3.],
        [23.,-12.,23.,-12.],[37.,-10.,37.,-10.],
    ])
    dual=table[table[:,0]>0]*[-1.,1.,-1.,1.]
    links=np.vstack([table,dual])
    field=RBFInterpolator(links[:,:2],links[:,2:]-links[:,:2],
                          kernel='thin_plate_spline',smoothing=7.0)
    x,y,z=p.copy().T
    a=abs(x)
    # Projection in the original portrait lens. Hold the stitching ring
    # and avoid pulling the neck down with the point of the chin.
    cut=T((z+64.)/31.)*T((y+129.)/23.)*T((37.-y)/21.)*T((78.-a)/14.)
    cut*=1.-T((a-10.)/8.)*T((56.-a)/9.)*T((y+20.)/10.)*T((14.-y)/9.)
    cut*=1.-T((-y-82.)/15.)*T((-z-15.)/29.)*T((a-19.)/17.)
    region=np.where(cut>0.)[0]
    q=np.c_[x,y-.1098*(z-4.)]
    shift=field(q[region])
    p[region,:2]+=shift*cut[region,None]*[1.08,.991]
    # Tighten the jaw below the cheek. Keep the chin rounded on the
    # underside and support it in profile with a separate mental pad.
    p[:,2]+=cut*(1.1*G(x,18.)*G(y+94.,14.)-.89*G(x,8.)*G(y+34.,17.))
    p[:,2]+=cut*(.74*G(a-28.,12.)*G(y+63.,15.)-.63*G(a-35.,16.)*G(y+30.,13.))
    # Remove the residual horizontal drift between nasal base and
    # philtrum. Follow the entire oral cleft, including its inner faces.
    p[:,0]+=cut*(.88*G(y+42.,13.)*G(x,18.)+.85*G(y+64.,13.)*G(x,29.))
    p[:,1]+=cut*.13*np.sign(x)*G(a-26.,9.)*G(y+62.,8.)
    # Recede the infraorbital plane to allow the lower lid to curve
    # into the cheek without a hard shelf just outside the nose.
    p[:,0]-=cut*np.sign(x)*(1.34*G(a-57.,13.)*G(y+45.,20.)+.88*G(a-12.,6.)*G(y+39.,9.))
    p[:,2]-=cut*(1.39*G(a-32.,12.)*G(y+23.,15.)+.32*G(x,9.)*G(y+37.,7.))
    p[:,2]+=cut*(.71*G(a-18.,8.)*G(y+55.,11.)-.39*G(a-28.,3.8)*G(y+59.,3.))
    # Very local movement of the vermilion, keeping the occlusion
    # of the closed mouth. The corners lift as the cheek contracts.
    p[:,2]+=cut*(.68*G(x,13.)*G(y+68.,3.7)-.54*G(x,16.)*G(y+60.,3.3))
    p[:,1]-=cut*(.41*G(x,16.)*G(y+64.,4.)+.74*G(x,19.)*G(y+98.,13.))
    # Roll from ramus to chin over a broader arc.
    p[:,0]+=np.sign(x)*cut*(2.26*G(a-31.,14.)*G(y+85.,13.)+.55*G(a-15.,12.)*G(y+96.,9.))
    p[:,2]+=cut*1.65*G(a-34.,13.)*G(y+82.,10.)
    # Bring the mouth and tip into the vertical plane through the
    # mid-glabella. Smooth the step between the jaw and the mental pad.
    p[:,2]+=cut*(.92*G(x,9.)*G(y+36.,6.)-.56*G(x,18.)*G(y+46.,6.))
    p[:,2]-=cut*(1.28*G(a-28.5,3.4)*G(y+60.,4.6)+.71*G(a-26.,6.)*G(y+55.,7.))
    p[:,1]+=cut*.37*G(a-27.,6.)*G(y+61.,6.)
    p[:,1]-=cut*(.73*G(a-30.,17.)*G(y+88.,9.)-.58*G(x,12.)*G(y+98.,8.))
    p[:,0]+=cut*.47*G(a-46.,11.)*G(y+63.,18.)
    # Smooth the malar bulge in profile. Allow the outer cheek to
    # run into the zygoma without a sudden change below the socket.
    p[:,2]-=cut*1.63*G(a-31.,16.8)*G(y+32.,19.5)
    p[:,2]+=cut*.87*G(a-43.,12.)*G(y+53.,17.)
    p[:,2]+=cut*.66*G(a-13.,7.3)*G(y+28.,13.)
    p[:,1]+=cut*.94*G(y+40.,9.1)*G(x,16.)
    p[:,1]-=cut*.45*G(y+39.,5.2)*G(a-9.8,3.2)
    p[:,1]+=cut*(1.36*G(x,17.)*G(y+65.,9.)-.41*G(a-5.7,3.9)*G(y+59.,4.2))
    p[:,0]+=cut*np.sign(x)*.25*G(a-29.,8.)*G(y+61.,7.)
    p[:,2]+=cut*1.51*G(a-27.1,5.8)*G(y+60.,7.)
    p[:,2]-=cut*.72*G(a-31.,3.55)*G(y+59.,5.8)
    # Lower helix is broad and visible up to the temple. The upper
    # helix remains tucked in, clear of the inner cap band.
    ear=T((a-57.)/11.)*T((-z-48.)/16.)*T((z+108.)/18.)*T((-y-5.)/13.)*T((y+54.)/16.)
    p[:,0]+=np.sign(x)*ear*(7.11+1.36*G(y+21.,9.)-.52*G(y+33.,5.))
    p[:,2]+=6.38*ear
    p[:,1]-=ear*4.85*G(y+27.,19.)
    # The outer face wraps gradually into the zygomatic arch. Lift
    # the mandibular border beneath the smile without shortening the chin.
    p[:,0]+=cut*np.sign(x)*(.94*G(a-56.,15.)*G(y+66.,24.)-1.64*G(a-57.,12.)*G(y+29.,14.))
    p[:,1]+=cut*1.52*G(a-45.,18.)*G(y+77.,17.)
    p[:,2]-=cut*1.16*G(a-43.,19.)*G(y+29.,16.)
    p[:,2]+=cut*.68*G(a-33.,18.)*G(y+14.,7.)
    p[:,1]-=cut*.82*G(x,15.)*G(y+40.,10.)
    p[:,2]+=cut*.73*G(a-10.,5.6)*G(y+42.,5.)
    # Smile groove rises away from the vermilion on the cheek.
    p[:,2]-=cut*.93*G(a-30.6+.24*(y+60.),2.45)*G(y+59.8,5.9)
    p[:,1]+=cut*.52*G(a-27.,6.)*G(y+60.,6.)
    p[:,1]-=cut*.44*G(x,16.)*G(y+69.,5.)
    p[:,0]-=np.sign(x)*ear*1.78
