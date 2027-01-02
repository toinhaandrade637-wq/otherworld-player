"""Post-build regression check for Zhou Zhizhi's static hands.
Run 'python3 -B check-fingers.py path/to/Zhou-R19-lumen' after building.
Based on super-real by David Dalcu. Modified for the Zhou 09 review.
See LICENSE and NOTICE. https://github.com/ddalcu/super-real
"""
from pathlib import Path
import runpy, sys, json, hashlib, struct
import numpy as np
from scipy.sparse import coo_matrix, csgraph

root = Path(sys.argv[1]).resolve()
sys.path.insert(0,str(root/'scripts17'))
test = runpy.run_path(str(root/'scripts17/check-zhou.py'))
dot = test['dot']
data = (root/'lin17/core/linxu.bin').read_bytes()
assert data[:4] == b'CLD1'

def meshes():
    cursor = 20
    for part in range(struct.unpack_from('<I',data,4)[0]):
        k,n,ni,nd = struct.unpack_from('<4I',data,cursor)
        cursor += 16
        v = np.frombuffer(data,'<f4',n*11,cursor).reshape(-1,11)
        cursor += n*44
        t = np.frombuffer(data,'<u2',ni,cursor).reshape(-1,3).astype(np.int32)
        cursor += ni*2
        for _ in range(nd):
            cursor += 36+8*struct.unpack_from('<I',data,cursor+32)[0]
        if k == 5 and v[0,9] == 3 and n < 30000:
            yield v.astype(float),t

def gap(a,b):
    # Vertex-to-triangle, then interior edge-to-edge. The closest vertex
    # pair gives an upper bound for the triangle search.
    va = np.unique(a.reshape(-1,3),axis=0)
    vb = np.unique(b.reshape(-1,3),axis=0)
    r = test['cKDTree'](va).query(vb)[0].min()+1.e-6
    best = min(test['gaps'](va,b,r).min(), test['gaps'](vb,a,r).min())
    for i,j in test['candidates'](a,b,radius=best):
        for e in range(3):
            u = a[i,(e+1)%3]-a[i,e]
            for f in range(3):
                w = b[j,(f+1)%3]-b[j,f]
                d = b[j,f]-a[i,e]
                cross = np.cross(u,w)
                det = dot(cross,cross)
                p = dot(np.cross(d,w),cross)
                q = dot(np.cross(d,u),cross)
                inside = (p>0)&(p<det)&(q>0)&(q<det)
                if inside.any():
                    best = min(best,(abs(dot(cross,d)[inside])/np.sqrt(det[inside])).min())
    return round(float(best),4)

def audit(v,t):
    assert np.isfinite(v).all()
    hands = t[v[t,1].min(1)<-680.]
    hit = test['crossings'](v[hands,:3])['pairs']
    assert not hit, hit
    graph = coo_matrix((np.ones(t.size),(t.ravel(),np.roll(t,-1,axis=1).ravel())),shape=(len(v),)*2).tocsr()
    def components(mask):
        ids = np.flatnonzero(mask)
        count, labels = csgraph.connected_components(graph[ids][:,ids],directed=False)
        return [ids[labels==i] for i in range(count)]
    arc = -v[:,7]
    nails = components(v[:,6]>190.)
    assert len(nails)==5
    fingers = sorted([a for a in components(arc>100.) if len(a)>200], key=lambda a:-v[a,2].mean())
    assert len(fingers)==4
    parts = []
    # Each ray from its proximal interphalangeal joint towards the fingertip.
    for ids,pip in zip(fingers,[114.8,116.2,112.8,102.4]):
        assert sum(nail[0] in ids for nail in nails)==1
        assert np.all(v[ids,9] < -256.)
        block = t[np.isin(t,ids).all(1)&(arc[t].min(1)>=pip)]
        assert len(block)
        parts.append(v[block,:3])
    clear = {name:gap(a,b) for name,a,b in zip(['index_middle','middle_ring','ring_little'],parts,parts[1:])}
    # Include the near palm and the base of the index finger on the
    # other side of the thumb. Exclude the shared web itself.
    split = [a for a in components(arc>55.) if len(a)>200]
    assert len(split)==2
    first,other = sorted(split,key=len)
    thumb = t[np.isin(t,first).all(1)&(arc[t].min(1)>=64.)]
    palm = t[np.isin(t,other).all(1)]
    clear['terminal_thumb_to_hand'] = gap(v[thumb,:3],v[palm,:3])
    assert min(clear.values())>0., clear
    return dict(self_crossings=hit,nail_islands=len(nails),adjacent_distances_mm=clear)

result = {'sha256':hashlib.sha256(data).hexdigest(),
          'scope':'Static pose. Distances between adjacent finger surfaces beyond PIP. Thumb distal surface compared with adjacent hand beyond the shared web. Self-crossings count transverse intersections below the wrist.'}
for v,t in meshes():
    result['left' if v[:,0].mean()>0 else 'right'] = audit(v,t)
assert 'left' in result and 'right' in result
print(json.dumps(result,indent=2))
