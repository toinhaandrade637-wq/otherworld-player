# V17 S1 fitted timber photo-strip material candidate
Frozen 71776 source v17_material_clip_candidate compared to ef607
v17_structure_integrated. Both actual work1_upper 1280x800 screenshots.

## Specific diagnosis
Same foreground patch (x160..920,y630..760) actual 71776 RGB mean
.637/.615/.559, std .0175/.0172/.0172, mean luminance P10/P50/P90
.584/.605/.625. ef607 RGB .454/.414/.353, std .0469/.0396/.0375,
P10/P50/P90 .359/.412/.454. The new base 0x938879 with low amplitude
grain and uniform salt smoothing lacks the CC0 photographed albedo.
Isotropic max derivative also suppresses cross-fibre when the projected
long dimension is foreshortened. This is material, not global exposure.

## Remedy
- Retain every real chamfered fitted board. Existing color source
  Poly Haven Old Planks 02 (Rob Tuytel CC0), 1024x1024, physical 2m.
  Original RGB mean .383/.332/.277 and per-board std .03–.04.
- Source shows vertical grain and seven planks. Use six safe interior
  strips, excluding last edge strip; actual board width .21186–.21429m,
  source width ≤109.71px, minimum measured source-seam margin 13.14px.
  Native board long axis X maps along photo V, cross board maps source U,
  both physical 2m/metre scale. Per-board hash selects strip and continuous
  phase along axis. No repeated photographed plank joints across real seams.
  Mipmap remains source native; extremely distant subpixel boards need GPU review.
- Original cached textures decoded once (albedo sRGB, normal/roughness
  linear), bind three custom uniforms via existing photoPlanks.apply
  even for fitted non-BoxGeometry. No clone/reparent no extra texture bytes.
- Restore actual photographed color, per-board tone, real source
  roughness, derivative cotangent photo normal frame; physical wind
  splash/joist fixation and endgrain fallback remain. More directional
  procedural contrast only while photograph unavailable, actual
  procedural shading relief amplitude ~1.1mm. No board mesh displacement.
- Source photograph has old weathering marks; no newly invented actual
  protruding fasteners. Existing real joist-centred fixing shader unchanged.

## CPU validation
verify.js uses actual original/current builders and shader hooks plus a
mock TextureLoader to validate async attachment, no GPU. 1,677 boards
each face, 3,354 total, four materials per face, all 12,743 source
instance matrices exactly equal, original anchors and geometry equal.
Each fitted board mesh UUID,parent,material identity unchanged before and
after photoPlanks.apply. Actual decoded source images were separately
inspected and analyzed. One shared cache loads each of three textures
exactly once for both faces. Strict source strips >13px seam margin.
Shader hook source checked; no native GPU shader compile or final visual
approval performed. The result still requires actual same camera A/B
GPU rendering plus lower/near/grazing view, FPS/mip review.

Integration patch only islands.js and photo_planks.js against 71776.
Do not replace later island geometry or source photograph file wholesale.
