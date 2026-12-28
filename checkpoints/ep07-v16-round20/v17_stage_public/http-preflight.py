#!/usr/bin/env python3
"""Real loopback HTTP HEAD of split entry, all current static assets and V16 portal dependencies. No GPU/no external network."""
from pathlib import Path,PurePosixPath
import argparse, http.server, socketserver, threading, urllib.request, urllib.parse, json, re
from html.parser import HTMLParser
p=argparse.ArgumentParser();p.add_argument('--stage',type=Path,required=True);p.add_argument('--base',type=Path,default=Path(__file__).resolve().parents[1]/'v16_publish');a=p.parse_args()
root=a.stage.resolve();over=root/'overlay';base=a.base.resolve();rep=json.loads((root/'stage-report.json').read_text('utf8'))
assert not rep['published'];assert over.is_dir()
def resolve(uri):
 path=urllib.parse.unquote(urllib.parse.urlsplit(uri).path).lstrip('/')
 P=PurePosixPath(path)
 if P.is_absolute() or '..' in P.parts or '\\' in path:return None
 for d in (over,base):
  f=d/P
  if f.is_file() and f.resolve().is_relative_to(d):return f
 return None
class Handler(http.server.BaseHTTPRequestHandler):
 def do_HEAD(self):
  f=resolve(self.path)
  if f is None:self.send_error(404);return
  self.send_response(200);self.send_header('Content-Length',str(f.stat().st_size));self.end_headers()
 def log_message(self,*args):pass
class Server(socketserver.ThreadingTCPServer):allow_reuse_address=True
server=Server(('127.0.0.1',0),Handler)
threading.Thread(target=server.serve_forever,daemon=True).start()
baseurl=f'http://127.0.0.1:{server.server_address[1]}'
paths=set(rep['files'])
owner='episodes/ep07/v17/index.html'
class L(HTMLParser):
 def __init__(self,owner):super().__init__();self.owner=owner
 def handle_starttag(self,tag,attrs):
  for k,v in attrs:
   if k not in ('src','href','poster') or not v:continue
   d=urllib.parse.urlsplit(v)
   if not d.scheme and not d.netloc and d.path:paths.add(str(PurePosixPath(self.owner).parent/urllib.parse.unquote(d.path)))
for n in [owner,'index.html']:
 parser=L(n);parser.feed(resolve(n).read_text('utf8'));paths.add(n)
paths.update('episodes/ep07/v17/src/'+n for n in rep['deferred'])
catalog=resolve('scene-catalog.js').read_text('utf8')
for n in re.findall(r'(?:src|thumbnail|poster):"([^"]+)"',catalog):paths.add(urllib.parse.urlsplit(n).path)
shots=json.loads(re.search(r'window\.OW_THUMBNAILS\s*=\s*(\{.*\})\s*;\s*$',resolve('tools/studio-shots.js').read_text('utf8'),re.S).group(1))
def walk(x):
 if isinstance(x,str):
  if x.startswith(('assets/','episodes/','tools/')):paths.add(urllib.parse.urlsplit(x).path)
 elif isinstance(x,list):
  for v in x:walk(v)
 elif isinstance(x,dict):
  for v in x.values():walk(v)
walk(shots)
results=[]
try:
 for path in sorted(paths):
  try:
   req=urllib.request.Request(baseurl+'/'+urllib.parse.quote(path,safe='/'),method='HEAD')
   with urllib.request.urlopen(req,timeout=5) as r:
    size=int(r.headers['Content-Length']);real=resolve(path);assert real and size==real.stat().st_size
    results.append({'path':path,'status':r.status,'bytes':size})
  except Exception as e:results.append({'path':path,'error':str(e)})
finally:server.shutdown()
missing=[r for r in results if r.get('status')!=200]
report={'sourceSHA256':rep['sourceSHA256'],'HTTPSource':'localhost overlay+unchanged prior base, HEAD only, not public deployment or actual browser script run','requests':len(results),'missing':missing,'results':results}
(root/'http-preflight.json').write_text(json.dumps(report,indent=2,ensure_ascii=False))
print('real local HTTP HEAD',len(results),'missing',len(missing));assert not missing,missing
