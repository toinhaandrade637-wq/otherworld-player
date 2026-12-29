# V6 live free-order real acceptance (candidate, not completed)

`free_order_browser.py` is an executable public-entry acceptance driver for each of the six orders. It uses the same portal entry and `EP01.invoke`/observed `step` boundary as the canonical same-game QA, and reads geometry/contacts only for diagnostics. It never writes a controller field, slot score, pose, clock, position, director time or object ownership. One reset at `startFull` per order. It stops at the first failed asserted operation and writes the real checkpoint rather than claiming completion.

Run one browser at a time from the full repository served on localhost:

```sh
ORDER=321 REQUIRE_FOOT=1 EP01_ROOT=http://127.0.0.1:8799 \
 CHROMIUM=/tmp/chromium131/chromium CAPTURE=0 \
 python episodes/ep01/v6/tests/free_order_browser.py
```

Repeat for `123 132 213 231 312 321`. Use `EP01_RECOVERY=1` only for transparent observed public commands (the script records each explicit floor click/action, no state injection). Default no recovery. `REQUIRE_FOOT=1` requires the new actual foot-back candidate; older free-play fall-and-pick recovery remains a valid game branch but is not evidence of the intended intercepted-shoe action.

## Ordering and observed gates

- Carry empty single shaft to exact `dockSofa`, `dockDesk` or `dockThird`; require shaft position within 2mm, actual arrival plus orientation, release before other actors occupy the docking marks. RouteOutcome `blocked` is not arrival even when queue=0. If a person occupies a docking point, first walk them clear; do not move a fixture or actor by code.
- First: one Cheng notch charge, actual cat arrival, empty probe in/back, actual load and reverse pass. Release all three cloth grips. Cheng must leave the reflector corridor before carrier reaches it. The green parking position is independent of the six gather marks. Pick from actual visible disc's exposed side and require matching cargo cleared before deposit.
- Second: in free-order acceptance, Aye pushes the shaft back to its safe side and **voluntarily walks clear**, Ji turns twice, Ji leaves the drive point, Chen flips, Ji guides and Aye hauls, Chen walks away before carrier grips. No forced hazard/out. Canonical QA separately covers intentional crossing, 45s rescue and re-entry. Actual contact success in this safe branch remains to be measured on every order.
- Third: single cat travels/rests, no stale `catReady`. Cheng cup uses the other one of her two shared charges even when third is first. Ji uses one ring charge. Aye and Chen each have actual long room routes to/from the hook; avoid starting the two actor routes in collision. As tested, actual native shoes are ~30mm character scale, separate identities. Require full return of borrowed shoes before carrying third cargo.
- After each trip: exact distinct slot bit flips; previously slotted bits stable; one cargo or none, no holder while bound, no two chips on one palm; elapsed never resets. Final key only after the third distinct bit, physically deliver to lock; six own palm contacts before 30:00.

## Risks to watch by order

| Order | Real failure risk to exercise |
|---|---|
| 123 | Canonical baseline; first return shaft near gather marks; desk intentional rescue separate. |
| 132 | Cat still departing sofa when cup is approached; do not spend Cheng's second charge until actual reflection. |
| 213 | Safe desk route before first, empty shaft reacquisition and reverse desk→sofa navigation, changed carry offset into exact mouth. |
| 231 | Desk and cat arrangement complete, active third presentation must not keep old cat at chair during first reflection. |
| 312 | First Cheng skill is cup, third shoe support/return, cat must continuously move from chair to sofa. |
| 321 | Most distant reordered fixture sequence; after two different loads, first exact dock and true empty probe must still work. |

The previous six-order **pure fixture-arrival** preflight at 1291.13s is not a full-route elapsed result. Actual Aye fixture transport lower bound is roughly 2×(3.7m+11.6m+8.2m)/.095m/s≈495s; this is not accounting for docking, teammates, hook round trips, contact/pause/retry, final travel or actual GPU pacing. Driver records actual time at every slot and fails at 1800 seconds. Do not certify the six permutations until each genuinely completes in its own uninterrupted public run.

### Additional controller-only no-position-injection preflight

`free_order_public_route_preflight.js` starts full once, runs public controller methods with injected deterministic contact/ray probes, and follows actual route coordinates to each dock; unlike the earlier fixture-arrival preflight, no actor/axle arrival positions are injected. It passed all six to exact three slot bits under one clock: 123 1194.825s, 132 1162.125s, 213 1424.325s, 231 1349.325s, 312 1257.225s, 321 1219.725s. These are simulated controller times **before the actual terminal key/palms**, not browser geometry, renderer timing or final time evidence. `TERMINAL=1` optionally extends the same pure route script to the final rule/pose requests. In actual browser, canonical 123 took 1492.900 seconds including intentional rescue, key and six palms, leaving 307.1s. It is the only genuine full order at this writing.
