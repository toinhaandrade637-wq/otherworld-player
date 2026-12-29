#!/usr/bin/env bash
# Execute only after root grants browser exclusivity; no concurrent browsers.
# Usage: run_r8_actual_matrix.sh /path/to/new/R8_freeze manifest_sha /path/to/new/evidence [orders...]
set -euo pipefail
BASE=$(cd "$(dirname "$0")" && pwd)
FREEZE=$(realpath "$1");SHA="$2";OUT=$(realpath -m "$3");shift 3
ORDERS=("$@");if [ ${#ORDERS[@]} -eq 0 ];then ORDERS=(213 231 123 321 132 312);fi
export EP01_R8_MANIFEST="$FREEZE/frozen-source-manifest.json" EP01_R8_EXPECT_MANIFEST_SHA="$SHA"
export EP01_R8_PROP_STRICT=${EP01_R8_PROP_STRICT:-1} EP01_BLOCK_SCENARIO=0
export EP01_OUT="$OUT" EP01_RECOVERY=0 EP01_EXPECT_GRADE=3 EP01_VIEW_WIDTH=640 EP01_VIEW_HEIGHT=360
export CAPTURE_NAMES=first-slot,third-exact-pressed-disc,third-exact-clear-paw,actual-foot-supported-shoe,third-real-slot,two-actual-slots,actual-last-palm-contact,six-real-palms,first-wind-paused,failure-review
mkdir -p "$OUT"
# Browser binary is optional: Playwright uses its installed Chromium by default.
export TMPDIR=$(realpath -m "${EP01_BROWSER_TEMP_ROOT:-$OUT/browser-tmp}")
mkdir -p "$TMPDIR"
SCRATCH_ROOT="$TMPDIR"
PORT=${EP01_PORT:-8799}
export EP01_ROOT="http://127.0.0.1:$PORT"
verify(){ python - "$FREEZE" "$SHA" <<'PY'
import json,hashlib,sys
from pathlib import Path
root=Path(sys.argv[1]);p=root/'frozen-source-manifest.json'
assert hashlib.sha256(p.read_bytes()).hexdigest()==sys.argv[2]
m=json.loads(p.read_bytes());assert m['candidate']=='R8-final-frozen' and m['profile']=='R14+R9+approved-domestic' and m['qaQuery']=='qa=1'
for x in m['sources']+m['assets']:
 f=root/x['path'];assert f.is_file() and f.stat().st_size==x['bytes'] and hashlib.sha256(f.read_bytes()).hexdigest()==x['sha256'],x['path']
print('R8 byte-exact manifest checked',len(m['sources']),len(m['assets']))
PY
}
verify
cd "$FREEZE"
python3 -m http.server "$PORT" --bind 127.0.0.1 >"$OUT/http.log" 2>&1 & server=$!
trap 'kill "$server" 2>/dev/null || true' EXIT
for order in "${ORDERS[@]}";do
 case "$order" in 123|132|213|231|312|321) ;; *) exit 2;; esac
 verify
 if [ -e "$OUT/$order" ];then echo "Refuse to overwrite prior run $order";exit 2;fi
 export EP01_ORDER="$order"
 export TMPDIR=$(mktemp -d "$SCRATCH_ROOT/ep01-$order-XXXXXX")
 # Any new hard game failure or native physical gate issue stops the default
 # matrix; root can inspect & decide another independent order without claiming all.
 set +e
 python -u "$BASE/r8_all_orders_browser.py" >"$OUT/order-$order.log" 2>&1
 rc=$?
 set -e
 verify
 python "$BASE/archive_r8_order.py" "$OUT/$order" "$EP01_R8_MANIFEST" "$rc"
 if [ "$rc" -ne 0 ];then echo "R8 actual order $order needs investigation; not a certified matrix";exit "$rc";fi
done
python "$BASE/r8_matrix_gate.py" "$OUT" "$SHA"
