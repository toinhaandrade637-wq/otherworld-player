# Cooperative material generation, R31 WIP
Native named-surface Three data fixture, not browser/WebGL. Baseline R30 synchronous material methods are compared to byte-identical final output from R31 asynchronous row chunks. Default 11 / optional 14 independently shared actual texture sources; final RGBA, sampler state, geometry, UV, material scalars and report exact. Total CPU / wall throughput improvement is NOT claimed; no GPU memory saving is claimed by splitting. The explicit required async method and valid report guard stops a failed load and reports the actual stage, no false ready. Existing finish=0 comparison continues. Source digests and metrics in JSON. To rerun from repo root:
```
mkdir -p episodes/ep01/v6/evidence/round31-material-yield/{base,candidate}
for f in visual-grade5-reference.js visual-grade6-textiles.js; do
  git show ec8a70f:episodes/ep01/v6/src/$f > episodes/ep01/v6/evidence/round31-material-yield/base/$f
  cp episodes/ep01/v6/src/$f episodes/ep01/v6/evidence/round31-material-yield/candidate/$f
done
node --expose-gc episodes/ep01/v6/evidence/round31-material-yield/test-native.cjs .
node episodes/ep01/v6/evidence/round31-material-yield/boot-material-contract.cjs .
```
The test's temporary base and candidate are not committed. Native timing uses setImmediate; actual browser implementation uses scheduler.yield or setTimeout fallback. Actual R29 failed to establish first frame; R31 actual start and complete visuals still pending.
