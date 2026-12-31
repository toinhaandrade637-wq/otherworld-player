#!/usr/bin/env python3
"""Fail when characters/assets.json no longer describes the checked-out files."""
from __future__ import annotations
import hashlib
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
MANIFEST = ROOT / "characters" / "assets.json"


def main() -> int:
    data = json.loads(MANIFEST.read_text(encoding="utf-8"))
    mismatches: list[str] = []
    for rel, expected in data.get("files", {}).items():
        path = ROOT / "characters" / rel
        if not path.is_file():
            mismatches.append(f"missing: {path.relative_to(ROOT)}")
            continue
        raw = path.read_bytes()
        actual_bytes = len(raw)
        actual_sha = hashlib.sha256(raw).hexdigest()
        if actual_bytes != expected.get("bytes") or actual_sha != expected.get("sha256"):
            mismatches.append(
                f"{path.relative_to(ROOT)}: "
                f"bytes {actual_bytes} != {expected.get('bytes')}, "
                f"sha256 {actual_sha} != {expected.get('sha256')}"
            )
    if mismatches:
        print("characters/assets.json is stale:")
        print("\n".join(f"- {item}" for item in mismatches))
        print("Regenerate the manifest after changing character assets.")
        return 1
    print(f"character manifest OK ({len(data.get('files', {}))} files)")
    return 0


if __name__ == "__main__":
    sys.exit(main())
