"""Sculpt the ten existing R19 nail beds in the connected finger surface."""
import numpy as np
from scipy.sparse import coo_matrix, csgraph


def _unit(x):
    return x/np.maximum(1.e-9,np.linalg.norm(x,axis=-1,keepdims=True))


def _ease(x):
    x=np.clip(x,0.,1.)
    return x*x*(3.-2.*x)


def _bell(x,width):
    return np.exp(-(x/width)**2)


def _area(v,t):
    a,b,c=v[t].transpose(1,0,2)
    return np.cross(b-a,c-a)


def sculpt_nails(v,tri,uv):
    """Refit nail crowns, side folds and free edges in place, in mm.

    Run between sculpt_hand and RelaxedArm.pose. The coverage island is
    part of the watertight pad. No extra faces, UVs or material IDs.
    """
    pairs=tri.ravel(),np.roll(tri,1,axis=1).ravel()
    graph=coo_matrix((np.ones(tri.size),pairs),shape=(len(v),)*2).tocsr()
    nails=np.flatnonzero(uv[:,0]>190.)
    count,group=csgraph.connected_components(graph[nails][:,nails],directed=False)
    if count!=5:
        raise ValueError('Expected five separate R19 nail islands')
    n=np.zeros_like(v)
    area=_area(v,tri)
    for i in tri.T:
        np.add.at(n,i,area)
    n=_unit(n)
    move=np.zeros_like(v)
    for i in range(count):
        ids=nails[group==i]
        # Distal direction follows the V gradient, even on the rotated
        # thumb. Exclude the curled end of the pad from the bed plane.
        along=-uv[ids,1]
        t=(along-along.min())/np.ptp(along)
        mid=ids[(t>.17)&(t<.76)]
        centre=v[mid].mean(0)
        up=_unit(n[mid].sum(0))
        length=_unit((along-along.mean())@(v[ids]-centre))
        across=_unit(np.cross(length,up))
        length=np.cross(up,across)
        # Fit the transverse crown between the two nail walls. Follow
        # the slight diagonal of the distal phalanx on the nail chart.
        coords=(v[mid]-centre)@across
        spans=-uv[mid,1]-along.mean()
        drift=np.polyfit(spans,coords,1)[0]
        edges=np.percentile(coords-drift*spans,[1.,99.])
        radius=.5*np.ptp(edges)
        arch=np.clip(.198*radius,.73,1.46)
        lateral=(coords-drift*spans-edges.mean())/radius
        apex=np.median((v[mid]-centre)@up+arch*lateral*lateral)
        # The adjacent ring carries the cuticle and lateral nail folds.
        # In particular U is coverage, not a measure of transverse width.
        shell=np.unique(np.r_[ids,graph[ids].indices])
        u,dist=uv[shell].T
        dist=-dist
        f=(dist-along.min())/np.ptp(along)
        x=((v[shell]-centre)@across-drift*(dist-along.mean())-edges.mean())/radius
        z=(v[shell]-centre)@up
        facing=n[shell]@up
        wall=_ease((facing-.13)/.65)
        cover=_ease((u-181.)/42.)
        # Continuous C-curve, gently flatter towards the distal third.
        # Taper into the proximal nail fold. A narrow groove underneath
        # that fold separates the cuticle from the hard plate.
        base=f-.082*x*x
        end=f+.074*x*x
        roll=_ease((base+.075)/.20)*(1.-_ease((end-.84)/.20))
        crest=apex+.26+.18*_bell(f-.47,.33)-arch*x*x*(1.12-.24*f)
        crown=.94*np.tanh((crest-z)/.94)
        crown*=wall*roll*cover
        cuticle=(.13*_bell(base+.046,.070)-.21*_bell(base-.045,.055))
        cuticle*=_ease((u-139.)/60.)*wall
        sides=_ease((f-.05)/.21)*(1.-_ease((f-.78)/.19))
        channel=(-.20*_bell(u-193.,17.)+.085*_bell(u-151.,22.))*sides
        # Lift the plate just before the free edge, then round it into
        # the fingertip. Leave the underside and the pulp untouched.
        centreline=_ease((1.13-np.abs(x))/.59)
        free=_ease((f-.69)/.21)*(1.-_ease((f-.966)/.083))
        rim=free*_ease((u-181.)/42.)*(.38+.62*centreline)
        lip=.38*rim*_ease((facing+.15)/.87)
        inset=-.15*_bell(u-175.,20.)*_ease((f-.82)/.16)
        advance=.49*rim*centreline*_ease((facing+.45)/.94)
        root=-.55*cover*centreline*_bell(f,.186)*wall
        move[shell]=(crown+lip)[:,None]*up+(advance+root)[:,None]*length
        move[shell]+=(cuticle+channel+inset)[:,None]*n[shell]
    # Keep the very short triangles at the cuticle well oriented.
    active=np.any(np.linalg.norm(move,axis=1)[tri]>0.,axis=1)
    local,ref=tri[active],area[active]
    for _ in range(10):
        bent=_area(v+move,local)
        limited=np.sum(bent*ref,axis=1)<.34*np.sum(ref*ref,axis=1)
        if not limited.any():
            break
        move[np.unique(local[limited])]*=.68
    else:
        raise ValueError('Nail fit inverted a cuticle triangle')
    v+=move
    return v
