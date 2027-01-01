#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
if ! test -e data17/parts.json; then
  node scripts17/prepare.mjs
  node scripts17/derive.mjs
fi
mkdir -p lin17/studio/textures
python3 scripts17/eyes.py
python3 scripts17/groom.py
node scripts17/check-groom.mjs
if ! test -e data18/lower-source.json; then
  node scripts17/lower.mjs
fi
python3 scripts17/lower.py
python3 scripts17/pack.py
python3 scripts17/seam.py
node scripts17/skin.cjs
bash rebuild.sh
