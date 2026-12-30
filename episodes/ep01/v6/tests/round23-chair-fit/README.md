# EP01 actual R22 household chair fit native proof

These scripts derive data from the actual Three r160 world and Residence modules, with controlled canvas/actor fixture hosts; no raster result is claimed. The private reference source images are not included. R22 baseline source is from `7dd9510`; use a temporary baseline copy.

From repository root after copying this folder under episodes/ep01/v6/tests/round23-chair-fit and applying candidate patches:

```sh
mkdir -p /tmp/ep01-r22-source
for p in world.js residence.js; do git show 7dd9510:episodes/ep01/v6/src/$p > /tmp/ep01-r22-source/$p; done
EP01_WORLD_JS=/tmp/ep01-r22-source/world.js EP01_RESIDENCE_JS=/tmp/ep01-r22-source/residence.js node episodes/ep01/v6/tests/round23-chair-fit/chair-native.js > /tmp/ep01-chair-before.json
node episodes/ep01/v6/tests/round23-chair-fit/chair-native.js > /tmp/ep01-chair-after.json
EP01_WORLD_JS=/tmp/ep01-r22-source/world.js EP01_RESIDENCE_JS=/tmp/ep01-r22-source/residence.js node episodes/ep01/v6/tests/round23-chair-fit/tiger-fit-support-native.js > /tmp/ep01-tiger-fit-support.json
```

The last script solves the target from baseline rather than rewriting sources; independent native ray cross-check and an equal-density ellipsoid union support proxy, not verified mass/friction of real cloth. A real camera A/B remains necessary for visual evaluation. The chair insert is still the existing cane material and plane; this fixes attachment and orientation only, not realism of the cane weave or its finite thickness.

The geometry support proxy was originally solved on the exact R21 source. R22 after the concurrent Residence/prop changes was independently rerun and matched contact values, actual shoe/prop occupancy and unrelated geometry; both historical and rebased raw proof files are provided.
