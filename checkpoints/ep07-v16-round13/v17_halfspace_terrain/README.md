# EP07 V17 physical bedrock half-space repair

Root screenshot showed opposite lower island slab at +0.75 m (upper view),
upper island underside at -1.55 m (lower view). This is geometry, not
a texture/material error. Do not shallow-scale terrain, as that changes
shore silhouette and the water field.

## Integration (only four precise changes)
1. Add terrain_clip.js browser module.
2. Apply integration.patch (islands.js one-line trim before bedrock mesh construction, water.js actual clipping edge branch, pack.py order).
3. Keep normal_halfspace.js separate OPTIONAL render-only fallback;
   not installed or GPU-qualified, not needed for the bedrock correction.
4. Run actual native GPU views including both island3 faces, low waterline,
   section and mirror transit. No GPU run was requested here.

Geometry genuinely clips the original indexed source triangles at local
A=-1.25/B=-2.45. All unchanged land triangles keep positions/UV/color/normal;
crossing triangles interpolate exact original edges. The actual converged
shoreline forms a single simple closed loop on each of 12 faces. Triangulate
and cap with real downward face normals. B Float32 goes inward by
0.190735 µm (not outward); A exact plane. Existing water shader's original
triangle-plane intersection cannot detect a non-crossing clipped shell,
so it consumes the actual clipped triangle edge indices for shore field.
No hidden proxy, texture overlay, fake mask or silhouette rescale.

## CPU evidence
- verify.js/log: 12 faces, 4,700 genuine original triangle intersections;
  new clipped edges max Euclidean deviation 7.80704µm from original.
- Closed section cap area discrepancy max 3.63798e-12 m²; all vertices
  transformed by native A/B datum and flip lie inside correct half-space.
- 1,443 non-bedrock actual mesh positions, transforms and instance arrays
  exactly equal. 1,281 positive-face original terrain hits unchanged height.
- Same original static Nav legal routes: 142/154 pass both before/after,
  12 original failures remain, no new regression, 59,565 steps.
- black_plate_rays.js/log: exact hero camera matches 1280×800 island3_upper
  summary pose, target from actual hero_camera.js. 260 sampled real rays
  x65–140,y426–444: 228 old B shells in positive half before water, new 0.
  This is actual source geometry CPU QA, not a final visual review.
- Existing shore field counts should stay identical, all source masks
  read exactly the new actual edge indices with a strict ≤10µm Y check.

Reminder: this corrects continuous bedrock only; other cross-water load
bearing footings and boats are not altered. It is not a fix for all visual
quality defects and is not a physical full mirror gameplay implementation.
- closure.js/log: each actual waterline polygon has zero proper edge 
  self-intersections. Every coordinate-welded nondegenerate mesh edge on
  all twelve complete capped bedrocks has exactly two incident triangles;
  verified watertight at 10µm coordinate weld tolerance.
