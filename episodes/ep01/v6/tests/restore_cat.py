from pathlib import Path
import hashlib,json
p=Path(__file__).resolve().parents[1]/'assets/models'
m=json.loads((p/'cat-rigged-parts.json').read_text())
parts=[]
for r in m['parts']:
 b=(p/r['file']).read_bytes()
 assert len(b)==r['bytes'] and hashlib.sha256(b).hexdigest()==r['sha256']
 parts.append(b)
data=b''.join(parts)
assert len(data)==m['bytes'] and hashlib.sha256(data).hexdigest()==m['sha256']
out=p/m['original'];out.write_bytes(data);print('Restored byte-exact CC0 original:',out)
