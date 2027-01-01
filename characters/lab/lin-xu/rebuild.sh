#!/usr/bin/env bash
set -eu
cd "$(dirname "$0")"
mkdir -p native17/{shaders,textures}
cp app17/* native17/
bash scripts17/build.sh
bash scripts17/refresh.sh
for name in groom groom-mobile; do node lin17/studio/pack-runtime.mjs lin17/studio/$name.bin native17/$name.bin; done
node scripts17/test.mjs
node scripts17/check-gaze.mjs
node scripts17/registration.mjs
node scripts17/framing.mjs
node scripts17/bundle.cjs
