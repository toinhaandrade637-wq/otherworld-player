# EP01 Round 2 — independent continuous live QA

Baseline: published 162265d, actual browser entry via root portal `/#ep01`; no direct gameplay state writes, no local rehearsals, no director scoring. Only one full-start call. The observed test used the application's public invoke and deterministic 75ms step APIs after opening the actual frame, with embedded render/contact auditing. QA clock is deliberately stepped, not an uninterrupted real-time play session.

## Reproduce
From checkout root:
```sh
python3 -m http.server 8799 --bind 127.0.0.1
EP01_ROOT=http://127.0.0.1:8799 CHROMIUM=/path/to/chromium EP01_OUT=/tmp/ep01qa-continuous python episodes/ep01/v6/tests/continuous_first_second_browser.py
```
The script creates a JSON audit, intermediate captures and failure checkpoint. Do not run concurrent software-WebGL captures.

## Result
- Actual complete start: 10s preparation + 1s gap, then all six walk to their individual sofa marks at 58.075s. Aye brings the axle continuously.
- Cheng's real visible notch and one consumed ability; physical reflection and full cat route, toe pressing at 108.100s. Empty axle forward/reverse, stop after holder release and resume, then wind first chip. No premature credit.
- First chip actual two-person palm handoff and physical slot at 214.975s; no score until socket contact.
- All six independently reached the desk zone, including the axle actively carried by Aye (arrived 344.950s); first chip retained. Two actors' routes stopped at approximately 31mm before their assigned marks, due to other actors; both were in the desk area and subsequently walked to their functional positions.
- Actual desk band slips, stops during release, resumes; axle pushed to legal side; actual Aye planted foot crossing triggers temporary out. Rescue disallowed before two reverse rotations. Incomplete press is reset; Chen alone holds the actual lever 45s, opens pod, Aye independently exits (481.825s). Real flip, haul stop/resume, second chip loaded (562.825s) and physically carried back; second slot (697.675s).
- Final score exactly 2/3, both original slots still active, third not scored, mode still full, Cheng still has one ability remaining, zero page errors.
- 91 public gameplay actions, 195 elapsed-time segments, approximately 9,300 75ms samples, 151 sampled desk/lever physical hand contacts. Max hand-target distance 1.2003mm in these samples. Minimum non-pod actor centre separation 26.0737mm, largest non-pod sample displacement 7.125mm, clock increment no more than 75ms. These are centre/target checks, not full skeletal-volume or force validation.

## Remaining independent findings
- Baseline dynamic teammate collision behavior directly cancels route to avoid interpenetration. In deterministic non-WebGL preflight with 0.6s stagger 3/6 actors stalled before sofa; 3s stagger reached all exact sofa marks in actual browser. During desk arrival, Zhou/Ji stopped ~31mm before nominal marks; actual required physical interaction positions remained reachable. Improve waiting/priority/replanning; don't mark movement success simply because a queue is empty.
- Current baseline actual captures show large-scale carpet field blur/streaking at miniature eye height, repetitive wood-floor marks, chair/desk pedestal texture too flat and homogeneous; table surface, wood and stone should read distinctly in walking views. Mechanism contact passes do not independently establish visual quality. Bright white small guide props need readable material, actual connected geometry and meaningful scale, not just brighter light.
- Existing published historical evidence files have older color/cat frames (e.g. old tiger cat), and must not be presented as current visuals. All files in the fresh JSON/image capture directory are current baseline.
- No third-chip/cup optical gameplay or end-to-end all-three/final deadline claim. Separate final fixture and scripted director cannot substitute for completing the third trip in this same live session.
