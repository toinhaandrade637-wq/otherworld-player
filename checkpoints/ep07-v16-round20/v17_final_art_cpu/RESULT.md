# 55972 final V17 independent actual CPU release evidence

Frozen raw SHA: `55972cf128e5c9beb459afb3359a53ffd28e31517a9d2fe9f4e3ab9e6a8b9a74`; 43 packed modules, exact rebuild matches all bytes. Original source and audit snapshot remained byte-exact. No GPU was run by this subagent.

## Actual exit summary

| Test | Exit | Wall sec |
|---|---:|---:|
| camera-validate | 0 | 43.318 |
| material-validate | 0 | 25.543 |
| receiving-qa | 0 | 10.825 |
| sweep-cart | 0 | 5.139 |
| nav | 0 | 6.86 |
| terrain-clip-world | 0 | 14.378 |
| qa-route-walk-refine | 0 | 107.319 |
| r07_v10_test | 0 | 6.662 |
| walk26_v10_test | 0 | 74.845 |
| terminal_lanes_v10_test | 0 | 32.565 |
| full-campaign-clock-order | 0 | 49.3 |
| ramp-walk-current | 0 | 5.403 |
| ramp-negative-current | 0 | 0.568 |
| phone-stance-current | 0 | 3.045 |
| passenger12-current | 0 | 31.788 |
| cabinet-stand-current | 0 | 3.444 |
| vessel-current-qa | 0 | 6.466 |
| handoff-current | 0 | 7.903 |
| handoff-dense | 0 | 12.042 |
| carrier-actual-contact-current | 0 | 0.83 |
| carrier-lin-transition-current | 0 | 2.037 |
| lin-real-current | 0 | 1.274 |
| ferry-clearance | 0 | 10.964 |
| wood-verify | 0 | 8.305 |

24/24 processes exited 0, plus independent halfspace test exited 0. Actual runtime total 470.82s (shared software GPU environment, CPU test timings not browser FPS).

## Main verified outcomes
- R07 legacy rules 29/29; 26/26 actual walking tests; terminal complete for six originals, fails five actors; scripted-answer continuous formal oracle 14,381 actual tick, six keys/six originals exit at 1743.952439 s (29:03.952, 56.048 s remaining), not blind or live multiplayer.
- All 154 registered route scenarios re-run; 142 passed versus 140 6cf baseline, two fixed and 12 remaining nominal route failures; 0 regressions, 59,565 steps, 3851.3248899513646m. Ship/shore passenger12 real 6863 steps, 24 eye ray views, stopped closed-door 12/12; no false teleport.
- 12 true world-transformed terrain clip/waterline faces exit0. Physical A/B coast signs correct. Two outer-coast meshes each 22,824 triangles, 34,236 edges all 2 incidence (manifold closed), nearest XZ >673m from centre. 36 actual halfspace visibility cases, 18 dual-face reveal cases pass.
- S6 final source exactly preserves all e0d physical instance+world transformations (A3592,B3559), 32 route cases (30 passed/baseline identical), 9600 nav samples (including initial checks), 4115 cargo timeline samples, 207 exact moving geometry digests. Timber/steel material callbacks and 327 cart track texels each actual. No new objects.
- S6 A/B actual rail static visibility 673/720, same dynamic skip+trolley rays 135/144 respectively; B gate static129 and dynamic26/26 both gate and payload. No eye path collision, unchanged 1361/1232 other samples. Midpoint aim legitimately sometimes crosses support; physical objects remain visible. Receiver canopy207 real parts per side, actual minimum moving cargo clearances 0.647795/0.647737m, zero overlap. Original clear angles 0 new obstruction.
- Existing exact phone, ramp negative, cabinet, vessel, handoff (dense), carrier and Lin actual interaction/pose suites all re-executed. Independent S5/S6 ferry route has actual swept hull OBB0 overlaps 459/959 positions respectively; because it is a separate candidate, does not imply formal mechanism integrated. Existing S1 wood fit photo test uses mock decode only, actual geometry/shader binding evidence, not GPU texture appearance.

## Honest limitations
New formal K5/K6 mechanics, formal observation path and full new bridge physical sequence have not been integrated in this frozen artwork. Old formal rule implementation is unchanged, not upgraded by aesthetic changes. Remaining 12 nominal registered route failures are known baseline limitations, not shown as 154/154. Actual native imagery, WebGL shader compile, filmic illumination, temporal flicker and true hardware performance remain root GPU work. See ADAPTATIONS.md and reflection-ab/README.md.
