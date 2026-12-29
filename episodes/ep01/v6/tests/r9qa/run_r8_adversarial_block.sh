#!/usr/bin/env bash
# Independent public full-start game with actual Aye shoe obstruction.
# Does not replace ordinary safe 123; never consumes matrix evidence directory.
set -euo pipefail
BASE=$(cd "$(dirname "$0")" && pwd)
FREEZE=$(realpath "$1");SHA="$2";OUT=$(realpath -m "$3")
test ! -e "$OUT";mkdir -p "$OUT"
export EP01_R8_MANIFEST="$FREEZE/frozen-source-manifest.json" EP01_R8_EXPECT_MANIFEST_SHA="$SHA" EP01_OUT="$OUT" EP01_ORDER=123 EP01_BLOCK_SCENARIO=1 EP01_RECOVERY=0 EP01_R8_PROP_STRICT=1 EP01_VIEW_WIDTH=800 EP01_VIEW_HEIGHT=450
export CAPTURE_NAMES=aye-shoe-blocks-chen,chen-score-after-clear,six-real-palms,failure-review
PORT=${EP01_PORT:-8799}
export EP01_ROOT="http://127.0.0.1:$PORT"
export TMPDIR=$(realpath -m "${EP01_BROWSER_TEMP_ROOT:-$OUT/browser-tmp}");mkdir -p "$TMPDIR"
export TMPDIR=$(mktemp -d "$TMPDIR/ep01-trial-XXXXXX")
verify(){ python3 - "$FREEZE" "$SHA" <<'PY'
import json,hashlib,sys
from pathlib import Path
root=Path(sys.argv[1]);p=root/'frozen-source-manifest.json'
assert hashlib.sha256(p.read_bytes()).hexdigest()==sys.argv[2]
m=json.loads(p.read_bytes());assert m['candidate']=='R8-final-frozen' and m['profile']=='R14+R9+approved-domestic' and m['qaQuery']=='qa=1'
for x in m['sources']+m['assets']:
 f=root/x['path'];assert f.is_file() and f.stat().st_size==x['bytes'] and hashlib.sha256(f.read_bytes()).hexdigest()==x['sha256'],x['path']
PY
}
verify
cd "$FREEZE";python3 -m http.server "$PORT" --bind 127.0.0.1 >"$OUT/http.log" 2>&1 & server=$!
trap 'kill "$server" 2>/dev/null || true' EXIT
set +e
python3 -u "$BASE/r8_all_orders_browser.py" >"$OUT/order-123.log" 2>&1
rc=$?
set -e
verify
python3 "$BASE/archive_r8_order.py" "$OUT/123" "$EP01_R8_MANIFEST" "$rc"
python3 - "$OUT/123/actual-order-123-r8-summary.json" <<'PY'
import json,sys
j=json.load(open(sys.argv[1]));assert j['status']=='PASS' and j['acceptance']['independentAyeChenBlockTrial'] and j['acceptance']['ayeChenBlockScenarioCertified'],j
PY
exit "$rc"
