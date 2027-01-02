"""Bake Zhou Zhizhi's vermilion from the fitted CLD1 triangles.

The rectangle in the face chart is (0.44, 0.496, 0.12, 0.06). The four
linear planes store half slopes in +u/-v, pigment, and open surface.
Run after pack.py. No photographs or other character assets are inputs.
"""
import argparse
from pathlib import Path
import struct
import subprocess

import numpy as np
from scipy.ndimage import gaussian_filter, distance_transform_edt, zoom

ROOT = Path(__file__).resolve().parents[1]
W, H = 2048, 1024
ORIGIN = np.array([.44, .496])
SPAN = np.array([.12, .06])


def ramp(x):
    x = np.clip(x, 0, 1)
    return x*x*(3-2*x)


def metric(mesh):
    """Rasterize the actual lip triangles, then measure their two arc lengths."""
    with mesh.open('rb') as stream:
        if stream.read(4) != b'CLD1':
            raise ValueError('Expected a CLD1 head')
        stream.seek(20)
        kind, count, size, _ = struct.unpack('<4I', stream.read(16))
        if kind != 0 or not 0 < count <= 65535 or size % 3:
            raise ValueError('The first CLD1 part must be the fitted skin')
        data = np.fromfile(stream, '<f4', count*11).reshape(count, 11)
        triangles = np.fromfile(stream, '<u2', size).reshape(-1, 3)

    w, h = W//4, H//4
    uv = (data[:, 6:8]-ORIGIN)/SPAN*[w, h]-.5
    visible = (np.abs(uv-[w/2, h/2]) < [w*.56, h*.56]).all(1) & (data[:, 2] > -4)
    surface = np.full((h, w, 3), np.nan)
    for tri in triangles[visible[triangles].any(1)]:
        pts = uv[tri]
        left, top = np.maximum(0, np.ceil(pts.min(0))).astype(int)
        right, bottom = np.minimum([w-1, h-1], np.floor(pts.max(0))).astype(int)
        if left > right or top > bottom:
            continue
        a, b = pts[1:]-pts[0]
        det = a[0]*b[1]-b[0]*a[1]
        if abs(det) < 1e-9:
            continue
        ys, xs = np.mgrid[top:bottom+1, left:right+1]
        dx, dy = xs-pts[0, 0], ys-pts[0, 1]
        i, j = (dx*b[1]-dy*b[0])/det, (dy*a[0]-dx*a[1])/det
        inside = (i >= 0) & (j >= 0) & (i+j <= 1)
        xyz = np.stack((1-i-j, i, j), axis=-1) @ data[tri, :3]
        surface[ys[inside], xs[inside]] = xyz[inside]
    gaps = np.isnan(surface[:, :, 0])
    if gaps.mean() > .025:
        raise ValueError(f'Lip chart coverage only {1-gaps.mean():.3f}')
    if gaps.any():
        surface = surface[tuple(distance_transform_edt(gaps, return_distances=False,
                                                       return_indices=True))]
    # Smooth local stretch before integrating. The contact surface folds
    # inward, so use the last exposed row's metric inside the wet line.
    dy, dx = np.gradient(surface, axis=(0, 1))
    horizontal, vertical = [
        gaussian_filter(np.clip(np.linalg.norm(d, axis=2), .042, .237), (4., 8.))
        for d in (dx, dy)]
    return horizontal, vertical


def grow(values):
    return zoom(values.astype(np.float32), 4, order=1, grid_mode=True, mode='nearest')


def bake(mesh):
    rng = np.random.default_rng(190427)
    du, dv = metric(mesh)
    u = (np.arange(W, dtype=np.float32)+.5)/W*SPAN[0]-.06
    v = (np.arange(H, dtype=np.float32)[:, None]+.5)/H*SPAN[1]+ORIGIN[1]
    q = (u/.052)**2
    seal = .527-.0024*q+.0021*q*q
    upper, lower = .512-.002*q+.014*q*q, .5425-.003*q-.01*q*q
    dry = (ramp((v-upper+.001)/.0035)*ramp((lower-v+.001)/.0035)
           * ramp((.050-abs(u))/.007)*ramp((abs(v-seal)-.0023)/.0033)).astype('f')
    # Upper and lower pads have independent origins and independent
    # branching. Ignore the hidden distance across the inside of the mouth.
    def field(rows, cols):
        return zoom(rng.standard_normal((rows, cols)).astype('f'),
                    (H/rows, W/cols), order=3, mode='reflect')
    furrows = np.zeros((H, W), 'f')
    height = np.zeros_like(furrows)
    warp = .071*field(8, 23)+.023*field(28, 68)
    for top in (True, False):
        start = round(((.522 if top else .532)-ORIGIN[1])/SPAN[1]*len(du))
        rows = np.arange(len(du))
        rows = np.minimum(rows, start) if top else np.maximum(rows, start)
        arc = np.cumsum(du[rows], axis=1)-.5*du[rows]
        arc -= arc[:, [arc.shape[1]//2]]
        along = np.cumsum(dv[rows], axis=0)
        t = grow((along-along[[start]])*(-1 if top else 1))
        # Keep the long grooves coherent across neighbouring UV rows.
        s = grow(.26*arc+.74*arc[[start]])+warp
        xref = np.median(s, axis=0)
        pad = dry*((v < seal) if top else (v > seal))
        center = -27.
        while center < 27.:
            center += rng.uniform(.57, 1.55)
            slant = rng.normal(.019*center if top else -.008*center, .058)
            half = rng.uniform(1.05, 3.9)
            mid = rng.uniform(.28, 3.8)
            radius = rng.uniform(.052, .117)
            depth = rng.uniform(.009, .030)*(.85 if top else 1.)
            # Thin, curved troughs with a softer raised bank. Some fork
            # away in the last few millimetres toward the outer lip.
            first, last = np.searchsorted(xref, [center-5., center+5.])
            section = np.s_[:, first:last]
            a = t[section]
            delta = s[section]-center-slant*a-.083*np.sin(.91*a+center)
            envelope = pad[section]*ramp(1.-((a-mid)/half)**2)
            def groove(distance, width, strength):
                r2 = np.square(distance/width)
                bowl = np.exp(-.72*r2)
                height[section] += strength*(.12*np.exp(-.065*r2)-bowl)
                furrows[section] += strength*bowl/.042
            groove(delta, radius, depth*envelope)
            if rng.random() < .67:
                branch = a-(mid-.5*half)
                groove(delta+branch*rng.choice([-.22, .22]), .59*radius,
                       .47*depth*envelope*ramp(branch/.85))

    # Shallow lines break up the specular return without adding dark dots.
    height += dry*(.0041*field(22, 253)+.0019*field(69, 398)+.00083*field(233, 497))
    height = gaussian_filter(height, .82)
    hy, hx = np.gradient(height)
    slopes = [-hx/grow(du)*4, hy/grow(dv)*4]
    pigment = .5+dry*(.041*field(10, 36)+.023*field(27, 131))
    planes = [128/255+.5*np.clip(slope, -.83, .83) for slope in slopes]
    planes.extend([pigment, 1.-np.clip(gaussian_filter(furrows, .95), 0., 1.)])
    for name, plane in zip('xyzw', planes):
        if not np.isfinite(plane).all() or plane.std() < .001:
            raise ValueError('Invalid lip channel '+name)
        yield name, np.rint(np.clip(plane, 0., 1.)*255).astype('u1')


ENCODE = """
const sharp = require('sharp')
const [file,w,h] = process.argv.slice(1)
sharp(require('node:fs').readFileSync(0), {raw:{width:+w,height:+h,channels:1}})
  .toColourspace('b-w').avif({quality:87,effort:2}).toFile(file)
  .catch(err=>{console.error(err); process.exitCode=1})
"""


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--mesh', type=Path, default=ROOT/'lin17/core/linxu.bin')
    parser.add_argument('--output', type=Path, default=ROOT/'lin17/studio/textures')
    args = parser.parse_args()
    args.output.mkdir(exist_ok=True, parents=True)
    for channel, plane in bake(args.mesh):
        target = (args.output/f'lips-{channel}.avif').resolve()
        subprocess.run(['node', '-e', ENCODE, str(target), str(W), str(H)],
                       cwd=ROOT, input=plane.tobytes(), check=True)
        print(target.name, target.stat().st_size, 'bytes', flush=True)
