"""Check a freshly generated Zhou Zhizhi R19 runtime against the published manifest."""
from hashlib import sha256
from pathlib import Path
import sys

root = Path(__file__).resolve().parent
items = (root/'runtime.sha256').read_text(encoding='utf-8').splitlines()
expected = {}
for item in items:
    digest, name = item.split('  ',1)
    path = Path(name)
    if not name.startswith("runtime/") or '..' in path.parts or name in expected:
        raise ValueError(name)
    expected[name] = digest
actual = {p.relative_to(root).as_posix():sha256(p.read_bytes()).hexdigest()
          for p in (root/'runtime').rglob('*') if p.is_file()}
failed = False
for name in sorted(set(expected) | set(actual)):
    if expected.get(name) != actual.get(name):
        print(name, 'missing' if name not in actual else 'extra' if name not in expected else 'changed')
        failed = True
if failed or not expected:
    sys.exit('Check failed')
print(f'SHA-256 OK · {len(expected)} files')
