#!/usr/bin/env bash
# Zhou Zhizhi R19, transparent WebGPU edition. Modified 2027-01-02.
# Based on super-real by David Dalcu. AGPL-3.0 with additional terms in NOTICE.
set -euo pipefail
cd "$(dirname "$0")"
unset CLAUDIA_ROOT
export PYTHONDONTWRITEBYTECODE=1 OPENBLAS_NUM_THREADS=1 OMP_NUM_THREADS=3
mkdir -p lin17/studio/textures native17/{shaders,textures}
python3 scripts17/eyes.py
python3 scripts17/zhair.py
node scripts17/check-groom.mjs
python3 scripts17/lower.py
python3 scripts17/pack.py
python3 scripts17/lips.py
node scripts17/skin.cjs
bash scripts17/build.sh
bash scripts17/refresh.sh
for name in groom groom-mobile; do
  node lin17/studio/pack-runtime.mjs "lin17/studio/$name.bin" "native17/$name.bin"
done
for check in test check-gaze check-eyelids; do
  node "scripts17/$check.mjs"
done
node prepare-runtime.cjs
python3 -B scripts17/check-zhou.py
