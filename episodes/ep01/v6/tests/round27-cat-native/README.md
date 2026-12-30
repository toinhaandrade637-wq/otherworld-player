# R27 candidate merged V37 progress + lifetime + opt-in turn

Use a public R26 checkout at 5c1157a as the baseline argument. This test directory contains the exact merged candidate loaders and transport plus the earlier isolated R25/R26 turn loader baseline. The combined patch is applied after the independently prepared loader progress patch. The main additive patch preserves boot/progress callbacks, only adds explicit catGait=turn and updated loader cache keys.

Run: node --expose-gc r27-merged-lifetime-progress-native.mjs "$R26_REPO"

Actual GLTF bytes and actual native geometry/pose tested; image handles are headless placeholders. The independent progress work separately tested actual image decode. WeakRef observations after forced Node GC do not imply browser garbage collection timing or a quantitative memory/VRAM saving. The original raw input ArrayBuffer was collectible in both versions.

For actual merged main selection and observer gating: node r27-main-selector-progress-contract.mjs path/to/merged/main.js

The isolated turn candidate remains opt-in, not final visual acceptance.
