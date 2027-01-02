"""Lin Xu's facial groom, in the fitted head's millimetre frame."""
import numpy as np


def ramp(x):
    u = np.clip(x, 0., 1.)
    return u*u*(3.-2.*u)


def unit(x):
    return x / np.maximum(np.linalg.norm(x, axis=1, keepdims=True), 1e-9)


def vellus(p, normals, triangles, f, rng):
    # Select by area so subdivisions of the lips / eye rims cannot concentrate roots.
    a,b,c = p[triangles].transpose(1,0,2)
    area = .5*np.linalg.norm(np.cross(b-a,c-a), axis=1)
    idx = triangles[rng.choice(len(area), round(1.37*area.sum()), p=area/area.sum())]
    w = rng.dirichlet([1.,1.,1.], len(idx))[:,:,None]
    roots = (p[idx]*w).sum(1)
    normal = unit((normals[idx]*w).sum(1))
    x,y,z = roots.T
    a,s = abs(x),np.sign(x)
    # Keep the philtrum, lips, orbits, hairline and ears bare. Soft jaw and
    # forehead transitions keep the grazing profile light on a clean-shaven face.
    temple = ramp((a-41)/20)
    forehead = ramp((y-12)/18)
    jaw = ramp((-y-48)/37)
    density = ramp((z+49)/23)*ramp((72-a)/7)*ramp((normal[:,2]+.08)/.36)
    density *= ramp((y+102)/23)*ramp((62-y)/22)
    density *= ramp((a-17+forehead*29)/15)
    density *= ramp((np.hypot((a-31)/24,(y-1)/17)-1)/.32)
    density *= ramp((np.hypot(a/28,(y+65)/20)-1)/.35)
    density *= (.96-.66*forehead-.32*jaw)
    keep = rng.random(len(x)) < density
    # Turn down and behind the cheekbone, then sweep back along the jaw.
    flow = np.c_[s*(.37+.5*forehead+.17*jaw),
                 -.95+.66*forehead+.51*jaw, -.28-.74*temple-.62*jaw]
    n,base = normal[keep],roots[keep]
    v = flow[keep]
    tangent = unit(v-n*np.sum(n*v,axis=1,keepdims=True))
    angle = (.17*np.sin(.17*x+.084*y)+.12*np.cos(.22*y-.09*z))[keep,None]
    angle += rng.normal(0,.23,angle.shape)
    tangent = np.cos(angle)*tangent+np.sin(angle)*np.cross(n,tangent)
    length = np.clip((.88+.18*temple-.26*forehead-.15*jaw)[keep,None] *
                     rng.lognormal(-.03,.27,angle.shape), .36, 1.53)
    lift = rng.uniform(.24,.57,angle.shape)
    t = f[None,:,None]
    curve = base[:,None] + tangent[:,None]*(length*f)[:,:,None]
    curve += n[:,None]*((length*lift*f*(1.-.40*f)-.012)[:,:,None])
    curve += np.cross(n,tangent)[:,None]*rng.normal(0,.043,(len(n),1,1))*t*t
    radius = rng.uniform(.006,.0107,angle.shape)*(1.-.82*f**1.85)
    return curve,0,radius
