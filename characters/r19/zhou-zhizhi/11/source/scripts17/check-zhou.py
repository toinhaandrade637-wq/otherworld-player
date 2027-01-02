"""Read-only Zhou Zhizhi fit check. Run with python3 -B scripts17/check-zhou.py.

Requires numpy, scipy and scikit-image. Reconstruct the in-memory meshes from
the same input as zbody.compose, without running the exporter or renderer.
A crossing is a transverse intersection segment, not a shared edge, point
contact, or coplanar patch. Tape gaps are point-to-triangle distances sampled
at all vertices and triangle centres, in millimetres.
"""
import sys
sys.dont_write_bytecode = True
from contextlib import redirect_stdout
from pathlib import Path
import hashlib
import json
import numpy as np
from scipy.spatial import cKDTree
import zbody
import zdress
import zhat
import struct

ROOT = Path(__file__).resolve().parents[1]
EPS = 1e-7


def dot(a, b):
    return np.sum(a*b, axis=-1)


def candidates(a, b, same=False, radius=0.):
    """Bounded batches of overlapping boxes; b is binned by triangle size."""
    low, high = a.min(1)-radius, a.max(1)+radius
    base, top = b.min(1), b.max(1)
    use = np.flatnonzero(((high >= base.min(0)) & (low <= top.max(0))).all(1))
    if not use.size:
        return
    other = np.flatnonzero(((top >= low[use].min(0)) & (base <= high[use].max(0))).all(1))
    bins = np.ceil(np.log2(np.maximum(.125, .5*(top[other]-base[other]).max(1))))
    for power in np.unique(bins):
        subset = other[bins == power]
        tree = cKDTree(.5*(top[subset]+base[subset]))
        for start in range(0, len(use), 4096):
            ids = use[start:start+4096]
            q = .5*(low[ids]+high[ids])
            r = .5*(high[ids]-low[ids]).max(1) + 2.**power
            nn = tree.query_ball_point(q, r, p=np.inf, return_sorted=False)
            if not any(nn):
                continue
            i = np.repeat(ids, [len(row) for row in nn])
            j = subset[np.concatenate(nn).astype(int)]
            overlap = ((high[i] >= base[j]) & (low[i] <= top[j])).all(1)
            if same:
                overlap &= i < j
            if overlap.any():
                yield i[overlap], j[overlap]


def normals(t):
    a, b, c = t.transpose(1, 0, 2)
    n = np.cross(b-a, c-a)
    return n / np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-24)


def interval(t, dist, axis):
    # Project the segment cut by the opposite plane onto the common line.
    x = dot(t, axis[:, None])
    s = np.roll(dist, -1, axis=1)
    edge = (dist*s <= 0.) & (dist != s)
    fraction = np.divide(dist, dist-s, out=np.zeros_like(dist), where=edge)
    p = x+fraction*(np.roll(x, -1, axis=1)-x)
    return np.where(edge, p, np.inf).min(1), np.where(edge, p, -np.inf).max(1)


def crossings(a, b=None):
    same = b is None
    if same:
        b = a
    total, examples = 0, []
    na, nb = normals(a), normals(b)
    for i, j in candidates(a, b, same):
        da = dot(a[i]-b[j, :1], nb[j, None])
        db = dot(b[j]-a[i, :1], na[i, None])
        both = ((da.min(1) < -EPS) & (da.max(1) > EPS) &
                (db.min(1) < -EPS) & (db.max(1) > EPS))
        if not both.any():
            continue
        i, j = i[both], j[both]
        axis = np.cross(na[i], nb[j])
        axis /= np.maximum(np.linalg.norm(axis, axis=1, keepdims=True), 1.e-24)
        l, r = interval(a[i], da[both], axis)
        u, v = interval(b[j], db[both], axis)
        hit = np.minimum(r, v)-np.maximum(l, u) > EPS
        total += int(hit.sum())
        for x, y in zip(i[hit][:3], j[hit][:3]):
            if len(examples) < 3:
                examples.append(dict(pair=[int(x), int(y)],
                                     centres_mm=np.array([a[x], b[y]]).mean(1).round(3).tolist()))
    return dict(pairs=total, examples=examples)


def gaps(points, triangles, limit=5.):
    """Exact closest face or edge within the search band, no vertex shortcut."""
    best = np.full(len(points), np.inf)
    for i, j in candidates(points[:, None], triangles, radius=limit):
        p, t = points[i], triangles[j]
        n = normals(t)
        inside = np.ones(len(i), bool)
        closest = np.full(len(i), np.inf)
        for k in range(3):
            w = p-t[:, k]
            edge = t[:, (k+1)%3]-t[:, k]
            inside &= dot(np.cross(edge, w), n) >= 0.
            s = np.clip(dot(w, edge)/np.maximum(dot(edge, edge), 1.e-24), 0., 1.)
            vec = w-edge*s[:, None]
            closest = np.minimum(closest, dot(vec, vec))
        np.minimum.at(best, i, np.where(inside, dot(n, p-t[:, 0])**2, closest))
    best[best > limit*limit] = np.inf
    return np.sqrt(best)


def geometry(lower):
    data = ROOT/'data17'
    fields = json.loads((data/'parts.json').read_text())[3]['fields']
    def field(name):
        file, width = fields[name]
        return np.fromfile(data/file, '<f4').reshape(-1, width)
    v = (field('p')*1000-[0., 665., 14.])/1.035-[0., 21., 68.]
    neck = np.c_[v, field('n')].astype('<f4')
    torso, vertices, n = zbody.girdle(neck)
    def decode(blob):
        _, q, ix = next(zbody.raw_parts(blob))
        return q[ix, :3].astype(float)
    arms = {}
    for k, a, t in zbody.raw_parts(lower):
        if k == 5 and a[0, 9] == 3:
            side = 'x-' if a[:, 0].mean() < 0 else 'x+'
            arms[side] = decode(zbody.forearm(a, t, vertices, n))
    panels, tapes, backing = [], {}, []
    for v, t, _, kind, _ in zdress.parts():
        tri = v[t].astype(float)
        panels.append(tri)
        d = -v[:, 1]
        if kind == 12 and 400 <= d.min() <= 410 and d.max() > 450 and abs(v[:, 0]).max() < 60:
            tapes['x-' if v[:, 0].mean() < 0 else 'x+'] = (v, tri)
        if kind == 10 or (kind == 12 and d.min() > 390 and abs(v[:, 0]).max() > 90):
            backing.append(tri)
    if not (set(arms) == set(tapes) == {'x-', 'x+'} and len(backing) == 3):
        raise ValueError('Expected two arms, two loose tapes, bodice, skirt and belt.')
    return decode(torso), arms, np.concatenate(panels), tapes, np.concatenate(backing)


def main():
    lower = (ROOT/'data18/lower.bin').read_bytes()
    with redirect_stdout(sys.stderr):
        upper, arms, dress, ties, backing = geometry(lower)
    check = {'shoulders_chest_vs_dress': crossings(upper, dress),
             'shoulders_chest_self': crossings(upper),
             'arm_vs_arm': crossings(arms['x-'], arms['x+'])}
    # Read the final fitted rest surface from CLD1 to catch the upper
    # rim of the ears emerging through the band at either temple.
    model = (ROOT / 'lin17/core/linxu.bin').read_bytes()
    assert model[:4] == b'CLD1'
    kind, count, nidx, _ = struct.unpack_from('<4I',model,20)
    assert kind == 0 and count > 0
    coords = np.frombuffer(model,'<f4',11*count,36).reshape(-1,11)[:,:3]
    ix = np.frombuffer(model,'<u2',nidx,36+44*count).reshape(-1,3)
    head = coords[ix].astype(float)
    hats = np.concatenate([v[t].astype(float) for v,t,_,_,_ in zhat.parts()])
    check['head_vs_cap'] = crossings(head, hats)
    report = dict(lower_sha256=hashlib.sha256(lower).hexdigest(),
                  geometry_sha256=hashlib.sha256(b''.join(a.tobytes() for a in
                     [upper, arms['x-'], arms['x+'], dress])).hexdigest(),
                  triangles=dict(upper=len(upper), dress=len(dress),
                                 arms={s: len(v) for s, v in arms.items()}),
                  transverse_crossings=check, tape_clearance_mm={})
    ok = True
    for side, arm in arms.items():
        check[side+'_self'] = crossings(arm)
        check[side+'_vs_shoulder'] = crossings(arm, upper)
        check[side+'_arm_hand_vs_dress'] = crossings(arm, dress)
        v, t = ties[side]
        check[side+'_tape_vs_dress'] = crossings(t, backing)
        dist = gaps(np.vstack((v, t.mean(1))), backing)
        beyond = ~np.isfinite(dist)
        report['tape_clearance_mm'][side] = dict(
            samples=len(dist), outside_search=int(beyond.sum()),
            min=round(float(dist.min()), 4) if not beyond.all() else None,
            max=round(float(dist.max()), 4) if not beyond.any() else None)
        ok &= bool(((dist >= 1.) & (dist <= 4.)).all())
    report['pass'] = ok and all(c['pairs'] == 0 for c in check.values())
    print(json.dumps(report, indent=2, allow_nan=False))
    return int(not report['pass'])


if __name__ == '__main__':
    raise SystemExit(main())
