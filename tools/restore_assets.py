"""Restore the original delivered bytes from this repository and verify SHA-256. Python 3 standard library only."""
import argparse,base64,gzip,hashlib,json,re,shutil
from pathlib import Path
root=Path(__file__).resolve().parents[1]
ap=argparse.ArgumentParser(description=__doc__);ap.add_argument("--output",default="restored");args=ap.parse_args();out=Path(args.output).resolve()
if out==root or root.is_relative_to(out): raise SystemExit("Choose a separate output folder")
assets=json.loads((root/"docs/asset-manifest.json").read_text(encoding="utf-8"))
for a in assets:
 p=Path(a["path"]);dest=out/p;dest.parent.mkdir(parents=True,exist_ok=True);s=a["storage"]
 if s["kind"]=="direct":
  raw=(root/s["path"]).read_bytes()
 elif s["kind"]=="source-composed":
  shell=(root/s["shell"]).read_text(encoding="utf-8")
  js="\n".join((root/x).read_text(encoding="utf-8") for x in s["scripts"])
  raw=shell.replace("<!--SCRIPTS-->","<script>\n"+js+"\n</script>").encode("utf-8")
 elif s["kind"] in ("raw-binary-parts","gzip-binary-parts"):
  chunks=[(root/f).read_bytes() for f in s["parts"]];
  assert [len(x) for x in chunks]==s["partBytes"],str(p)
  assert [hashlib.sha256(x).hexdigest() for x in chunks]==s["partSha256"],str(p)
  raw=b"".join(chunks)
  if s["kind"]=="gzip-binary-parts":
   assert hashlib.sha256(raw).hexdigest()==s["compressed_sha256"],str(p)
   raw=gzip.decompress(raw)
 else:
  chunks=[]
  for file in s["parts"]:
   text=(root/file).read_text(encoding="ascii");m=re.search(r'="([A-Za-z0-9+/=]+)";\s*$',text)
   if not m: raise ValueError("Bad pack: "+file)
   chunks.append(base64.b64decode(m.group(1),validate=True))
  gz=b"".join(chunks)
  assert hashlib.sha256(gz).hexdigest()==s["compressed_sha256"],str(p)
  raw=gzip.decompress(gz)
 assert len(raw)==a["bytes"] and hashlib.sha256(raw).hexdigest()==a["sha256"],str(p)
 dest.write_bytes(raw);print("VERIFIED",p,len(raw))
print("Restored",len(assets),"original files into",out)
