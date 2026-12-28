# EP07 V16: physical route and deadline audit (engineering candidate)

Primary source: `../../publish/episodes/ep07/spec/script-20261226.txt`, especially lines 11–34, 137–148. User rule table: 30min, 3min/stop,30s dock,18min round, unique original holder/recipient, wrong returns and locks 90s, five/six one opportunity. All 12 originally aboard. Only current two related pairs enter candidate areas before arrival. Receiver output is re-routed (“每次下桥重分出口”), identity does not inherently imply gravity side.

## Actual assignment table (text variant, current state.js; original sender/receiver physical faces)
|Dock|Original sender|Sender face|Expected true receiver|True output|Mirror output|Movement requirements|
|--|--|--|--|--|--|--|
|01 00:00|陈默|Upper|阿野|Lower|Upper|Chen walks candidate cabin to real selector/recorder, can return same cabin; Aye original/mirror need pre-arrival routing to opposite gravity compared with initial upper/lower staging. Both receive-side routes and simultaneous holds; retreat before departure.|
|02 03:00|周之之|Lower|程希|Lower|Upper|Both original sender and receiver need appropriate lower staging, mirror sender/receiver upper. Need physical cross-face routing for original and mirror before t=180; no identity flip.|
|03 06:00|阿野|Upper|周之之|Upper|Lower|Same provisional original/mirror cabin faces as init, only if actually returned from previous stops; physical short interface plus record/selection/hold and return.|
|04 09:00|林序|Upper|陈默|Lower|Upper|Original Chen receives lower, mirror upper; wrong upper attempt for source story then 90s lock; route return and persistent state.|
|05 12:00|程希|Upper|纪衡|Lower|Upper|Authentic clue and physical output, one-time window; both receiver roles need physical transition to correct staged outputs.|
|06 15:00|纪衡|Upper|林序|Lower|Upper|Opaque-water clue unresolved, physical optical path must be authored/verified; no answer overlay; both actors cannot swap via camera.|
|01 18:00|陈默|Upper|阿野|Lower|Upper|Second full stop, same identity (not new clone), old recording retained if not attempted at this stop.|
|02 21:00|周之之|Lower|程希|Lower|Upper|Sealed/no repeated key if solved; if not solved, real previous cabin location remains.|
|03 24:00|阿野|Upper|周之之|Upper|Lower|Second stop, state still persistent.|
|04 27:00|林序|Upper|陈默|Upper|Lower|Source actual 27:00–04 bridge deploy, 04–08 evidence+selector, 08–16 hand delivery, 16–22 swallow/confirm, 22–28 withdraw, 30 depart and gate opens. Both ends retreat to actual ship.|
|30:00+|—|—|—|—|—|No 5/6 second full dock. Last original at deadline inclusive.|

This table describes actual engine assignment, not claims of a physical route. Source establishes output reassignment, but current actor controller cannot physically cross layers. No identity-based “upper=real” shortcut.

## Proven local route and terminal
- Current real Chen first-stop cabin → actual selection and recorder → x=-3.05 side bypass (direct reverse x=-2.4 blocked) → same cabin at t15.316933 (same actor object; no score claimed).
- Same-layer receiver staged at existing x3.85,z6.25 ship side; short side drawer connector passes around sealed window to actual receiver grip x-.45,z7.45 at normal speed in3.65s, returns to same ship foot within 5mm at7.30s. Original long key bridge is not a tourist path. Source original steel railing omitted collision in V15; receiver-gate candidate physically cuts only side gate opening and retains underside structural beam, directs movable guard into far side, adds real joint cover. First open fixture across all six earlier (before rail patch) showed equal route; dynamic rail-corrected fixture is actual first station two-face verified, not all six.
- Proposed dock timing: host bridge 0→1.4 (existing behavior); side drawer 1.4→2.8, actual support ready 2.8 to27.5, then withdraw and stow by28.7 before host retraction. Full receiver round trip7.3s + settle2.8s + explicit final6s confirmation =16.1s conservative; still leaves ~11.4s before withdraw, but real player clue discovery and pre-arrival position require proof. Gate must refuse folding while occupied (no relocation). This is a proposed timing, not canonical amendment. The script last stop should be preserved exactly where more specific: 0–4 bridge, etc.
- Concurrent terminal: isolated replay-key history (not actual six-key campaign) and same 6 persistent actors from cabin positions, start27:22. Actual moving vessel transform at all ticks; 6 users' independent explicit control vectors (not forced path in browser); physical capsule separation .515023m; each travel 27.8–30.8m, max step .02750055m at1.65m/s. Crossings 27:39.367,40.167,40.217,40.850,40.884,41.784, earlier than source27:48. Need author choreography matching exact story if 27:48 is mandatory cinematographic beat (hold safe after arriving, not slow motion or teleport). Opposite cabin exits require yielding to clear corridor; archived deadlocks prove why unrestricted simultaneity fails.

## Remaining P0 true cross-face routing
Current NavWorld.move only finds surfaces in same layer; camera transition does not change actor. Both foot levels are 1.25 and -2.45, separated3.70m. Physical solution must have continuous support, collision, orientation, authored transition and masked candidate identity (do not expose correctRoute). Minimum clearance an adult capsule 1.72m tall, radius .25m, plus rail/structural clearances. If using rotary bridge around boundary y=-.60, foot radius1.85m with outward body means sweep ≥3.57m from pivot, not a 3.7m-height floor-to-floor shaft. A vertical moving cabin with rotating internal gravity needs an actual ≥2m high enclosed body path between approximately y2.1 and -3.3, and compatible hull/sea/door geometry; it is an unapproved proposal and may require design change. Better follow exact source darkbox bridge reassignment and prove a genuine human-scale route, not invent teleport or use tourist navigation. Need source-verified transition trigger and actual mesh, then ensure no original/mirror contact or view prohibited by independent windows, all four reach correctly staged before timers. No route score until true physical actor gets there.
- Use actual ship same-face candidate staging and measured shortest connector; two-face reallocation during 150s sail interval, so no need artificial in-dock walking speed.
- Return after handoff via short connector, preserve actor ship frame, then physically return to original cabin during sail. Need guarantee sender cannot use receiver support to cheat and receiver deck authorized only for designated actor and active station. Current candidate fixtures use staged probe actors; no false claim of those staged positions arising from earlier action.

## Dynamic drawer mechanics candidate
Files `deploy-short-access.js`, `mechanisms.js` / `receiver-gate.patch`, `deploy-short-access-test.js` and clearance scripts. Open-state geometry uses actual host third bridge projection. Stowed lateral drawers nested under host, split into five thin overlapping levels, two actual nested hollow beam assemblies (0.98m stages with0.34m overlap), sliding tongue and inner joint plate, stowed rails. This is NOT a structural load certificate. Geometry-only collision reviews must include old host, other segments, station, hull, opposite-face and between new parts; report any remaining broad-phase intersection, distinguish true mesh collision versus deliberate bearing contacts and nested hollow sleeves. Do not hide evidence-bearing dry board or use collision-only planes without visible material. Actual physical storage/transport path and structural attachment must be accepted before production merge.

## How to rerun
`node v16_parallel/parallel-test.js v15_integrated`
`node v16_parallel/deploy-short-access-test.js v15_integrated`
`node v16_parallel/deploy-clearance-test.js v15_integrated`
`node v16_parallel/deploy-clearance-all.js v15_integrated`
`node v16_parallel/deploy-clearance-full.js v15_integrated`
No production source, GPU or published artifacts modified.
