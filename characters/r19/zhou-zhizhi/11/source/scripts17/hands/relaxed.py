"""Two relaxed arms. Millimetres in the standing rig, +Z forward."""
import numpy as np
from scipy.spatial.transform import Rotation
from scipy.interpolate import PchipInterpolator


def ease(x):
    x=np.clip(x,0.,1.)
    return x*x*(3.-2.*x)


class RelaxedArm:
    def __init__(self,side,elbow,wrist):
        self.side=side
        self.elbow=elbow
        self.rest=wrist
        axis=wrist-elbow
        length=np.linalg.norm(axis)
        self.along=axis/length
        # Small carrying angles with the thumbs turned toward the front.
        # The two elbows stay inside the original sleeves. Preserve the
        # distance between the elbow and the wrist on each side.
        reach=np.array([side*(.042+.002*side),-1.,.208+.013*side])
        reach/=np.linalg.norm(reach)
        self.wrist=elbow+length*reach
        swing=Rotation.align_vectors(reach,self.along)[0]
        # Partial pronation exposes the outer metacarpals from the front
        # without turning the thumb back into the thigh.
        roll=Rotation.from_rotvec(-reach*side*(-.750+.012*side))
        self.arm=(roll*swing).as_matrix()
        # Relax the ulnar deviation of the hand independently of the
        # bracelet. All the metacarpals and phalanges share this frame.
        neutral=Rotation.from_rotvec([-.298-.010*side,0.,-.178*side])
        self.hand=neutral.as_matrix()@self.arm

    def pose(self,p):
        a=p-self.elbow
        d=p-self.rest
        forearm=self.wrist+d@self.arm.T
        palm=self.wrist+d@self.hand.T
        # Neither pivot slips. The bracelet and its support surface lie
        # in the rigid interval between the two short blending regions.
        turn=ease((a@self.along+46.)/97.)[:,None]
        flex=ease((d@self.along+8.)/53.)[:,None]
        out=p+turn*(forearm-p)+flex*(palm-forearm)
        # Ease the radial side of the carpus into the thenar pad. Work
        # below the bracelet seat so the fitted bead clearances survive.
        t=np.clip(d@self.along,-8.,62.)
        radial=ease((self.side*(self.wrist[0]-out[:,0])+2.)/21.)
        arc=PchipInterpolator([-8.,-3.,3.,8.,11.,14.,21.,30.,43.,62.],
                              [0.,.63,2.12,4.01,4.52,4.1,1.31,-1.04,-.85,0.])(t)
        out[:,0]-=self.side*radial*arc
        # Fill the two wrist hollows gradually after the bead seat.
        # The hand blends into a compact elliptical carpal cross-section.
        distal=d@self.along
        carpus=ease((distal+11.)/11.)*ease((26.-distal)/25.)
        strand=(out[:,0]-self.wrist[0])*self.side
        out[:,0]+=self.side*carpus*3.47*np.tanh(strand/18.)
        out[:,2]+=carpus*.91*np.tanh((out[:,2]-self.wrist[2])/20.)
        # Ease the buried upper-arm surface around the side panel.
        # The fitted medial clearances take most of the displacement.
        # Fade completely before the elbow, leaving the sleeve intact.
        depth=np.clip(-p[:,1],210.,430.)
        shift=PchipInterpolator([210.,240.,260.,275.,306.,330.,355.,380.,400.,430.],
                 [13.2,12.8,10.8,12.6,17.2,18.,15.4,7.1,2.1,0.])(depth)
        medial=ease((232.-self.side*p[:,0])/68.)
        out[:,0]+=self.side*shift*(.18+.82*medial)
        return out

    def metadata(self):
        return {'restWrist':self.rest.tolist(),'wrist':self.wrist.tolist(),
                'forearmRotation':self.arm.tolist(),'palmRotation':self.hand.tolist()}


def _hinge(points,axis,pivot,angle,weight):
    """Skin a rounded hinge in the mirrored palm frame, including the nail."""
    axis=np.array(axis,dtype=float)
    axis/=np.linalg.norm(axis)
    theta=(angle*weight)[:,None]
    offset=points-pivot
    tangent=np.cross(axis,offset)
    return points+np.sin(theta)*tangent+(1.-np.cos(theta))*np.cross(axis,tangent)


def _dorsum(p,d):
    # Filter the baked extensor ridges over a local patch on the back
    # of the palm. Do not average across the fingers or around an edge.
    from scipy.spatial import cKDTree
    x,_,z=p.T
    plane=163.-.179*(d-705.)-.25*(z+25.)
    ids=np.flatnonzero((d>694.)&(d<794.)&(x>plane+1.))
    chart=np.column_stack((d[ids]*.8,z[ids],x[ids]*.72))
    tree=cKDTree(chart)
    dist,n=tree.query(chart,k=96)
    weight=np.exp(-.5*(dist/5.4)**2)*ease((dist[:,-1:]-dist)/2.5)
    surface=(x[ids[n]]*weight).sum(1)/weight.sum(1)
    gate=ease((d[ids]-705.)/22.)*ease((791.-d[ids])/19.)
    gate*=ease((x[ids]-plane[ids]-1.)/8.)
    x[ids]+=gate*(.91*(surface-x[ids])+.56)


def relax_fingers(v,side,thumb,fingers,wrist):
    # The R19 bind carries the nail UVs and the shape of the pads. Each
    # axis below passes through a joint centre of the shortened hand.
    mirror=np.array([side,1.,1.])
    origin=np.array([0.,-1.65*(side<0.),-.28*(side<0.)])
    p=v*mirror-origin
    d=-p[:,1].copy()
    _dorsum(p,d)
    # Arch the palm from the fixed second ray towards the mobile fourth
    # and fifth metacarpals. Keep this continuous through the finger webs.
    ray=ease((-p[:,2]+12.)/65.)
    fan=ease((d-738.)/49.)
    fan[thumb]=0.
    p[:,0]-=fan*(1.95*ray**2-.52*ray)
    # A shallow oblique hollow from the heel of the palm to the
    # little finger, easing into the arc of the metacarpal heads.
    saddle=np.exp(-((d-756.)/23.)**2)*ease((d-723.)/17.)
    thenar=np.exp(-((p[:,2]+1.5)/12.)**2)
    hollow=np.exp(-((p[:,2]+24.+.25*(d-752.))/13.)**2)
    palm=ease((144.-p[:,0]-.30*p[:,2])/18.)
    p[:,0]+=saddle*palm*(1.32*hollow-.83*thenar)
    # Blend the outer ridge of the little finger across its base;
    # lowering the crest only on the free digit leaves a sharp ledge.
    ridge=ease((-p[:,2]-44.)/11.)*ease((p[:,0]-147.)/12.)
    crest=np.exp(-((d-799.)/5.4)**2)
    root=np.exp(-((d-782.)/13.)**2)
    p[:,0]+=ridge*(.69*root-1.08*crest)
    p[:,2]+=ridge*(.72*crest-.34*root)
    # Carry the base of the thumb out of the index silhouette, including
    # the skin of the first web. Let the fingertip roll back inwards.
    thumb_base=ease((d-721.)/33.)*ease((781.-d)/24.)
    thumb_base*=ease((149.-p[:,0])/20.)*ease((p[:,2]+14.)/14.)
    thumb_base[thumb]+=ease((d[thumb]-748.)/12.)*(1.-thumb_base[thumb])
    p[:,0]-=5.28*thumb_base
    p[:,2]+=2.15*thumb_base
    p[:,1]+=2.33*thumb_base
    # Thumb opposition at the web and a softer return of the distal pad.
    t=d[thumb]
    q=_hinge(p[thumb],[.16,0.,.99],[122.5,-750.6,2.95],
             -.112,ease((t-749.)/12.))
    q=_hinge(q,[1.,0.,0.],[122.5,-745.6,3.15],
             -.332-.012*side,ease((t-749.)/14.))
    q=_hinge(q,[.87,0.,.49],[120.5,-754.6,6.25],
             .187,ease((t-751.)/12.))
    # Taper the oblique distal thumb towards its oval pad.
    q[:,0]-=(q[:,0]-117.2)*.072*ease((t-750.)/13.)
    p[thumb]=q
    # Draw the outer palm and its two short rays in towards the centre
    # of the hand. Most of the adduction occurs before the middle joint.
    fold=ease((d-770.)/36.)*ease((-p[:,2]-13.)/44.)
    p[:,2]+=4.65*fold
    p[:,0]+=2.0*fold
    # Bend the end phalanx first, then carry it around the proximal
    # joint. The ulnar digits have a slightly deeper resting curl.
    for i,ids in enumerate(fingers):
        t=d[ids]
        pip=[(136.3,-801.,12.3),(143.,-806.,-7.9),
             (147.,-805.,-29.6),(151.8,-798.,-50.6)][i]
        dip=[(129.5,-820.,16.6),(135.,-826.,-6.1),
             (139.5,-823.,-29.6),(144.6,-813.,-51.6)][i]
        axis=[[.41,.35,.24,.16][i],0.,-1.]
        flex=[.192,.227,.242,.207][i]+[.011,-.013,-.012,.006][i]*side
        last=[.246,.263,.262,.287][i]-.008*side
        # The middle phalanx tapers into the pad below the distal joint.
        # Preserve the joint crests but soften the straight shaft.
        q=p[ids].copy()
        lateral=q[:,2]-dip[2]
        shaft=np.exp(-((t+.5*(pip[1]+dip[1]))/6.4)**2)
        pad=np.exp(-((t+dip[1]-9.)/6.5)**2)
        taper=(.051*shaft+.042*pad)*ease((t-791.)/11.)
        q[:,2]-=taper*lateral
        centre=dip[0]-.38*(t+dip[1])
        q[:,0]+=.49*pad*(.47-ease((centre-q[:,0]+3.)/8.))
        # The terminal tuft is wider in the plane of the nail than
        # across it. Retain the fleshy pad on the flexor surface.
        pulp=ease((t+dip[1]+4.)/15.)
        trunk=ease((t-791.)/13.)*(1.-pulp)
        transverse=q[:,2]-(dip[2]+[.16,.11,.02,-.015][i]*(t+dip[1]))
        q[:,0]-=(q[:,0]-centre)*(.132*pulp+.061*trunk)
        q[:,2]-=transverse*(.023*trunk+.026*pulp)
        q=_hinge(q,axis,dip,last,ease((t+dip[1]+6.)/12.))
        q=_hinge(q,axis,pip,flex,ease((t+pip[1]+6.)/13.))
        # Release the index pad a little earlier. Most of the lateral
        # spread comes from the proximal ray, before the nail plate.
        spread=ease((t-791.)/[37.,41.,38.,31.][i])
        q[:,1]+=spread*[3.96,0.,-2.15,-.47][i]
        q[:,2]+=spread*[.12,1.1,.15,.33][i]
        # The relaxed fingers converge on different arcs. Carry the
        # pads, nail plates, and the intervening skin together.
        turn=ease((t-790.)/[39.,42.,42.,29.][i])
        q[:,0]+=turn*[-.76,-.2,3.04,4.4][i]
        q[:,2]+=turn*[-.36,.23,.82,-.26][i]
        # Let the four digits settle towards the middle axis. The
        # index keeps the widest range. The fifth ray closes earlier.
        settle=ease((t-791.)/[40.,36.,34.,22.][i])
        adduction=settle*[-4.36,-1.29,1.17,3.56][i]
        q[:,2]+=adduction
        q[:,0]+=.22*adduction
        p[ids]=q
    # Match the already shortened R19 middle ray. Avoid stretching any
    # nail or distal pad as the joint rotates.
    ids=fingers[1]
    marker=ids[d[ids].argmax()]
    r=p[marker]+origin-wrist*mirror
    target=np.linalg.norm(v[marker]-wrist)
    delta=r*(target/np.linalg.norm(r)-1.)
    p[ids]+=ease((d[ids]-796.)/37.)[:,None]*delta
    return (p+origin)*mirror
