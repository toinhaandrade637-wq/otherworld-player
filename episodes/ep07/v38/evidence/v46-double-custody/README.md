# EP07 V46: two actual keys, one actual recipient, two safe personal keepers

## Scope

This is a bounded, non-canonical engineering case for native key custody. It is not the opening key-rack release, the screenplay's first station encounter, a complete 30-minute player run, or a formal-play certification. The initial K3 storage is physically prepared as a test precondition, before the measured active receipt. K1 and K3 are existing original alloy objects, never clones; both are under the same actual Aye rig in the same native ledger.

## Fixes

- Native receiver grip retains the real contacted local point, orientation and finger curl relative to its physical handle instead of forcing angle zero at each step. The validated Aye hand used 15° / 68 mm / 26 mm; the existing K2 native grip defaults continue to work. The native grip must first pass the original palm/finger and anchor tests.
- The original rig's rigid arm IK permits a finite optional body-frame elbow-pole hint. Omitted values keep the prior six-character logic. The hand target stays in world metres; arm lengths remain unchanged.
- The actual right arm must clear the first stored key, both keeper meshes, adjacent steel/hull, and actual left arm. A short interpolation between receipt and seat crossed the right cuff; a later path still hit the first keeper. The accepted path uses an opposite ~181° wrist turn in free chest-front space and eases a physical elbow direction only on final insertion. The actual bottom, ring bore, open pin and real palm/fingers are independently tested.

## Reproduce

From episodes/ep07/v38, with Node and the repository's actual scene assets:

    node native-key-double-custody-v46-check.cjs 1 upper down original 1 stored
    node native-key-transaction-v44-check.cjs 2 upper up original
    node native-key-transaction-v44-check.cjs 2 upper down mirror

## Results

- S1 isolated engineering case: actual native selected detent, full slot stroke, 6,275 carrier samples / 7,843 motion sweeps, accepted one original key at game clock 15.67 s.
- 303 actual K1 held pose samples to second keeper, body/clothing, both independent handle meshes, station/ship geometry, first keeper and stored K3 tested. Key enters actual cavity; no new geometry is hidden to make it fit. Ring error ~1.4e-14 m; angular fit exact; bore rays 0/12 blocked and annulus rays 12/12 hit; 586 actual below-mouth geometry vertices with 0 outside. Maximum adjacent key step 15.61 mm, angle 2.72°. These are discrete pose checks, not continuous mathematical collision certification for every possible player motion.
- After actual rest-on-bottom, 51 release poses and 101 actual captive pin/retaining-toggle steps. No cross-body/keeper collision accepted. At 23.052 s both independently closed holders are storageSafe, original K3 and newly received K1 retain their distinct UUIDs, each keeper has unique slot/pin/toggle UUID, same Aye rig, both hands empty. Wrong actor, skipped pin stroke and extraction while closed rejected. A separately re-run occupied-hand fixture denies beginning a new K1 transaction while actual K3 occupies the hand.
- K2 ordinary route regression: 2,641 sweeps, actual original Cheng accepts at 195.25 s. Wrong-recipient regression: 15,043 sweeps; same original K2 returns to Zhou at 204.42 s, 90-second station lock from wrong-receipt event, no accepted key.
- No real GPU image-render claim is made from these CPU scene/mesh fixtures. This is not a full route or player-level acceptance and formal gate remains false. A separate continuation from the exact double-key state must still verify physical return to the ship, both keys throughout the actual voyage/water turn and the later extraction/next transaction.

## Higher-density recheck and a real route-integration blocker

A full independent rerun of the same engineering test at twice the insertion frequency (605 poses, 0.009 s each) again closed two actual independent keepers in the same native recipient, preserving both original UUIDs. Measured max adjacent movement became 7.812 mm and rotation 1.361°. No right skin penetrated the K1 alloy in these sampled poses. Actual game time 23.043 s, both hands empty and both storageSafe.

The continuation into the voyage route was intentionally rejected. The real K1 receipt/stow foot mark was ship-local [-0.178, -2.458, 7.560]; the existing S1-B original receiver route expected [-0.450, -2.458, 7.550]. The 0.272184 m gap is not an acceptable pose cut, even though each isolated fixture passed. An actual supported end-of-route approach/retreat and timing revalidation is required; do not teleport or count this as a continuous full game run. See 605-poses-secure-then-route-mismatch-rejected.log.

### Physical endpoint/sole-contact diagnosis

    node receiver-native-endpoint-support-v46-check.cjs

The old-to-native S1-B original 0.272184 m correction was independently sampled at 41 footmarks (6.8 mm intervals), all legal on actual receiver navigation, max height error 5.35e-8 m. A separate 61-pose original Aye mesh check used 22 actual human meshes against 113 scene meshes / 3,313 triangles. No arm, sleeve, body or guard collisions were found on this bounded offset. 117 sandal/traction-rib contacts were explicitly retained as 0.705–4.000053 mm sole contact with the real 4 mm physical grip ribs; one walking-plate contact was 5.41e-9 m. The ribs were not hidden, flattened or removed. This is a local support/pose diagnostic, not a complete route or GPU proof, and flexible footwear is still to be visually reviewed. The production route should replace the obsolete trailing window mark, not walk past and return merely to match two test fixtures.
