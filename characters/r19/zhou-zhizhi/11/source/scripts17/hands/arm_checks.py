"""Anatomical probes shared by the R19 WASM checks, in studio millimetres."""
import json
from pathlib import Path
import numpy as np
from scipy.sparse import coo_matrix, csgraph

DIGITS=('thumb','index','middle','ring','little')


def joint_file(wasm,lower=None,provided=None):
    if provided:return Path(provided)
    if lower:return Path(lower).with_suffix('.json')
    for root in (Path(wasm).resolve().parents[1],Path(__file__).resolve().parents[2]):
        path=root/'data18/lower.json'
        if path.exists():return path
    raise FileNotFoundError('Supply --joints from the matching R19 build')


def landmarks(p,tri,nail,source,side):
    """Locate each digit by the nail patches and connectivity of this pose."""
    joints=json.loads(Path(source).read_text())['joints']
    prefix='Right' if side<0 else 'Left'
    shoulder,elbow,wrist=[np.asarray(joints[prefix+k]) for k in ('Arm','ForeArm','Hand')]
    graph=coo_matrix((np.ones(tri.size),(tri.ravel(),np.roll(tri,-1,axis=1).ravel())),
                     shape=(len(p),len(p))).tocsr()
    def islands(mask):
        ids=np.flatnonzero(mask)
        count,groups=csgraph.connected_components(graph[ids][:,ids],directed=False)
        return [ids[groups==i] for i in range(count)]
    norm=np.linalg.norm
    unit=lambda v:v/norm(v)
    pads=islands(nail)
    assert len(pads)==5 and min(map(len,pads))>30, 'Expected five separate R19 nail plates'
    ctr=lambda g:p[g].mean(0)
    pads.sort(key=lambda g:norm(ctr(g)-wrist))
    thumb=pads.pop(0)
    along=unit(np.mean([ctr(g) for g in pads],0)-wrist)
    # The radial side is determined by thumb opposition. A fixed x or z
    # cutoff fails after rotating the hands out of the trouser pockets.
    direction=ctr(thumb)-wrist
    radial=unit(direction-along*direction.dot(along))
    pads.sort(key=lambda g:-ctr(g).dot(radial))
    across=ctr(pads[0])-ctr(pads[-1])
    across=unit(across-along*across.dot(along))
    depth=(p-wrist)@along
    peak=depth[pads[1]].max()
    # Probe the thumb saddle and the four distal shafts in the hand's
    # own frame. Confirm one nail per connected digit, even at the webs.
    proximal=islands(depth>.40*peak)
    distal=islands(depth>.65*peak)
    assert len(proximal)==2 and len(distal)==4, (len(proximal),len(distal),'finger topology')
    def containing(patch,sets):
        return next(g for g in sets if np.isin(patch,g).all())
    digits=[containing(thumb,proximal)]+[containing(g,distal) for g in pads]
    assert len({int(g[0]) for g in digits})==5, 'Merged fingers'
    tips=[]
    for patch,g in zip([thumb]+pads,digits):
        # Find the pad extremum along its own distal axis.
        direction=unit(ctr(patch)-ctr(g))
        tips.append(int(g[np.argmax(p[g]@direction)]))
    # Exclude the thumb from the transverse span over the knuckles.
    palm=containing(pads[1],proximal)
    band=palm[(depth[palm]>.492*peak)&(depth[palm]<.535*peak)]
    assert len(band)>15
    width=np.ptp(p[band]@across)
    lengths=norm(p[tips]-wrist,axis=1)
    forearm=norm(wrist-elbow)
    middle=lengths[2]
    wrist_band=p[np.abs(depth)<2.]
    assert len(wrist_band)>5
    center=(wrist_band.min(0)+wrist_band.max(0))*.5
    tilt=lambda v:float(np.degrees(np.arccos(np.clip(-unit(v)[1],-1.,1.))))
    # These are regression ranges around the accepted R19 hand (~162 x
    # 79 mm), not population percentiles or a photographic scale estimate.
    checks=dict(wrist_registered=bool(norm(center-wrist)<12.),
                r19_hand_length=bool(150.<middle<175.),
                r19_palm_width=bool(70.<width<89.),
                r19_aspect=bool(1.85<middle/width<2.30),
                relative_lengths=bool(lengths[0]<lengths[4]<min(lengths[1:4]) and
                                      lengths[2]>=max(lengths[1:])-.5),
                forearm_reach=bool(215.<forearm<260.),
                forearm_down=tilt(wrist-elbow)<24.,
                hand_down=tilt(along)<34.)
    result=dict(wrist_mm=wrist.round(4).tolist(),elbow_mm=elbow.round(4).tolist(),
                upper_arm_mm=round(float(norm(elbow-shoulder)),3),forearm_mm=round(float(forearm),3),
                forearm_tilt_deg=round(tilt(wrist-elbow),3),hand_tilt_deg=round(tilt(along),3),
                axis=along.round(6).tolist(),wrist_center_error_mm=round(float(norm(center-wrist)),3),
                wrist_to_tip_mm=dict(zip(DIGITS,lengths.round(3).tolist())),
                tips_mm=dict(zip(DIGITS,p[tips].round(4).tolist())),
                palm_width_mm=round(float(width),3),length_to_width=round(float(middle/width),4),
                digit_vertices=dict(zip(DIGITS,map(len,digits))),checks=checks)
    return result,depth,dict(zip(DIGITS,digits))
