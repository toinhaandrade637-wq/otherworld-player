#!/usr/bin/env bash
# Start only after exclusive browser authorization. This is an independent
# local R13 UI/physics regression, not a full-order game certificate.
set -euo pipefail
BASE=$(cd "$(dirname "$0")" && pwd)
FREEZE=$(realpath "$1");SHA="$2";OUT=$(realpath -m "$3")
export EP01_R8_MANIFEST="$FREEZE/frozen-source-manifest.json" EP01_R8_EXPECT_MANIFEST_SHA="$SHA" EP01_OUT="$OUT"
PORT=${EP01_PORT:-8799}
export EP01_ROOT="http://127.0.0.1:$PORT"
# Preserve fresh evidence directory for the browser driver.
export TMPDIR=$(realpath -m "${EP01_BROWSER_TEMP_ROOT:-$(dirname "$OUT")/browser-tmp}");mkdir -p "$TMPDIR"
python - "$FREEZE" "$SHA" <<'PY'
import json,hashlib,sys
from pathlib import Path
p=Path(sys.argv[1]);m=p/'frozen-source-manifest.json'
assert hashlib.sha256(m.read_bytes()).hexdigest()==sys.argv[2]
j=json.loads(m.read_bytes());assert j['candidate'] in ('R8-final-frozen','R8-UI-candidate-only')
for x in j['sources']+j['assets']:
 f=p/x['path'];assert f.is_file() and f.stat().st_size==x['bytes'] and hashlib.sha256(f.read_bytes()).hexdigest()==x['sha256'],x['path']
print('exact R8 browser UI source verified')
PY
test ! -e "$OUT"
cd "$FREEZE"
python3 -m http.server "$PORT" --bind 127.0.0.1 >"$TMPDIR/r8-pointer-sweep-http.log" 2>&1 & server=$!
trap 'kill "$server" 2>/dev/null || true' EXIT
set +e
python -u "$BASE/r8_portal_pointer_sweep_regression.py"
rc=$?
set -e
if [ -d "$OUT" ];then cp "$EP01_R8_MANIFEST" "$OUT/frozen-source-manifest.json";fi
exit "$rc"
