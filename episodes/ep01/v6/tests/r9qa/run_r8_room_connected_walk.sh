#!/usr/bin/env bash
# Required actual room observer sampled graph and physical route on frozen source.
set -euo pipefail
BASE=$(cd "$(dirname "$0")" && pwd)
FREEZE=$(realpath "$1");SHA="$2";OUT=$(realpath -m "$3")
test ! -e "$OUT"
export EP01_R8_MANIFEST="$FREEZE/frozen-source-manifest.json" EP01_R8_EXPECT_MANIFEST_SHA="$SHA" EP01_OUT="$OUT"
PORT=${EP01_PORT:-8799};export EP01_ROOT="http://127.0.0.1:$PORT"
export TMPDIR=$(realpath -m "${EP01_BROWSER_TEMP_ROOT:-$(dirname "$OUT")/browser-tmp}");mkdir -p "$TMPDIR"
export TMPDIR=$(mktemp -d "$TMPDIR/ep01-trial-XXXXXX")
verify(){ python3 - "$FREEZE" "$SHA" <<'PY'
import json,hashlib,sys
from pathlib import Path
root=Path(sys.argv[1]);p=root/'frozen-source-manifest.json';assert hashlib.sha256(p.read_bytes()).hexdigest()==sys.argv[2]
m=json.loads(p.read_bytes());assert m['candidate']=='R8-final-frozen' and m['profile']=='R14+R9+approved-domestic' and m['qaQuery']=='qa=1'
for x in m['sources']+m['assets']:
 f=root/x['path'];assert f.is_file() and f.stat().st_size==x['bytes'] and hashlib.sha256(f.read_bytes()).hexdigest()==x['sha256'],x['path']
PY
}
verify
cd "$FREEZE";python3 -m http.server "$PORT" --bind 127.0.0.1 >"$TMPDIR/room-connected-walk-http.log" 2>&1 & server=$!
trap 'kill "$server" 2>/dev/null || true' EXIT
set +e
python3 -u "$BASE/r8_room_connected_walk_actual.py"
rc=$?
set -e
verify
if [ -d "$OUT" ];then cp "$EP01_R8_MANIFEST" "$OUT/frozen-source-manifest.json";fi
exit "$rc"
