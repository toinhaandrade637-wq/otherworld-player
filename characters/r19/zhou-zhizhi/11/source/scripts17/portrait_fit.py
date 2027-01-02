"""Local adjustments on the original R19 Lin Xu face, in millimetres."""
import numpy as np
from profiles import G, taper, canthus


def upper_lid(p):
    """Sculpt the open supratarsal fold, preserving the closed-lid target."""
    # The profile fit sweeps the outer canthus back later in the pipeline.
    # Evaluate in that frame so the surface and material share a curve.
    rest=p.copy()
    canthus(rest)
    x,y,z=rest.T
    a=np.abs(x-.18)
    q=(a-32.)/12.
    crest=5.42+q*(.82-q*(4.68-.12*q))
    h=y-crest
    # The epicanthal end disappears into the lid. At the opposite end
    # the fold runs out above the lateral canthus and opens into the brow.
    run=taper((a-21.5)/5.9)*taper((44.8-a)/5.7)
    # Stop short of the lash-bearing edge and the back wall of the orbit.
    surface=taper((z+1.4+.036*(a-30.)**2)/1.9)
    mask=run*surface*taper((h+2.25)/1.02)*taper((5.8-h)/2.2)
    # Anterior tarsal plate, recessed attachment and overlapping upper
    # roll. Use a broad pad so even the coarser outer triangles follow it.
    lower=G(h+1.24,.94)
    upper=G(h-1.37,1.40)
    seam=G(h,.69)
    shift=np.zeros_like(p)
    shift[:,1]=mask*(.04*lower-.17*upper)
    shift[:,2]=mask*(.21*lower+.46*upper-.25*seam)
    assert np.linalg.norm(shift,axis=1).max()<.51
    p+=shift
    return shift


def level(p):
    # In the original mesh the right mouth corner in the frontal view
    # is 1.77 mm below its counterpart. Both sides share the correction.
    x,y,z=p.copy().T
    a=np.abs(x)
    front=taper((z+4.)/8.)
    lip=taper((y+87.)/12.)*taper((-y-51.)/13.)*taper((34.-a)/11.)
    wing=taper((z-8.)/6.)*taper((20.-a)/7.)*taper((-y-28.)/12.)*taper((y+57.)/9.)
    dy=x*(.0416*lip*front+.0253*wing)
    assert np.max(abs(dy))<1.05 and not np.any(dy[y>-28.])
    p[:,1]+=dy
    # Level the oral fissure towards its ends, keeping the upper and
    # lower contact loops together. Preserve the central Cupid's bow.
    x,y,z=p.copy().T
    a=np.abs(x-.18)
    mouth=G(y+70.5,8.6)*taper((z+4.)/9.)*taper((32.-a)/9.)
    p[:,1]+=1.19*mouth*taper((a-7.)/12.)
    # The nasal tip in profile sits slightly lower than the R19 rest fit.
    # The neighbouring alar rim follows it without widening the bridge.
    tip=G(y+35.5,12.2)*G(x-.18,13.6)*taper((z-9.)/14.)
    p[:,1]-=1.28*tip
    # At matched pupil spacing the lower cheek on the front plate is
    # narrower than the original silhouette. Fade before the ear, mouth
    # and side of the neck so the jaw keeps a continuous oblique contour.
    cheek=G(y+59.,31.)*taper((a-28.)/23.)*taper((z+72.)/34.)*taper((y+94.)/17.)
    cheek*=taper((-y-11.)/18.)
    chin=G(y+91.,14.)*G(a-24.,16.)*taper((a-5.)/17.)*taper((z+29.)/26.)*taper((y+107.)/10.)
    p[:,0]-=np.sign(x-.18)*(2.12*cheek+1.14*chin)
    nose(p)


def nose(p):
    """Ease the dorsal arc towards the ocular-to-labial centreline in mm."""
    # Cross-sections of the R19 rest mesh put the root, middle and tip
    # at x ≈ .18, .34 and .40. The eye midpoint is 0 and the upper lip
    # is near .18. Move whole sections, never mirror either side.
    x,y,z=p.copy().T
    a=np.abs(x-.18)
    skin=taper((z-3.)/8.)*taper((12.-y)/10.)*taper((y+54.)/7.)
    bridge=.146+.111*taper((-y-1.)/15.)
    tip=.037*G(y+38.6,4.5)
    # Release the nostril rims and philtrum as the tip curves under.
    support=taper((z-13.)/14.)
    drift=(bridge+tip)*(1.-taper((-y-34.)/13.)*(1.-support))
    width=taper((15.-a-4.*taper((-y-33.)/10.))/8.)
    dx=-skin*width*drift
    # The lateral alar base on viewer right sits lower. Level the low
    # edge only, not the nostril aperture or columella.
    rim=G(y+46.5,5.7)*G(z-14.,6.4)*taper((a-5.)/7.)*taper((21.-a)/6.)
    dy=.094*skin*np.sign(x)*rim
    assert np.hypot(dx,dy).max()<.30
    p[:,0]+=dx
    p[:,1]+=dy
