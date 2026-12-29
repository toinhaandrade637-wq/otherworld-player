"""Lossless append-only gzip members per observed batch; no raw-journal copy.
Resource caps stop rather than truncate or delete evidence. A killed write's
partial final gzip member remains evidence and archive must report incomplete.
"""
import gzip,hashlib,json,os,shutil,time
from pathlib import Path
def append_rows(path,rows):
    # Buffer only one batch, fsync member close before returning to the trial.
    raw=b''.join((json.dumps(x,ensure_ascii=False,separators=(',',':'))+'\n').encode() for x in rows)
    if not raw:return
    with path.open('ab') as f:
        with gzip.GzipFile(fileobj=f,mode='wb',mtime=0,filename='') as z:z.write(raw)
        f.flush();os.fsync(f.fileno())
def init_journal(path):
    with path.open('xb') as f:
        with gzip.GzipFile(fileobj=f,mode='wb',mtime=0,filename=''):pass
def iter_rows(path):
    with gzip.open(path,'rt',encoding='utf-8') as f:
        for line in f:yield json.loads(line)
def hash_stream(f):
    h=hashlib.sha256();n=0
    while True:
        b=f.read(1<<20)
        if not b:break
        h.update(b);n+=len(b)
    return h.hexdigest(),n
def gzip_witness(path):
    with gzip.open(path,'rb') as f:r,n=hash_stream(f)
    with path.open('rb') as f:g,k=hash_stream(f)
    return {'rawSHA256':r,'gzipSHA256':g,'rawBytes':n,'gzipBytes':k,'file':path.name}
def raw_sha(path):return gzip_witness(path)['rawSHA256']
def retain_raw_archive(source,dest):
    # Do not remove original raw proof/failure. Stream without reading it all.
    with source.open('rb') as f:r,n=hash_stream(f)
    with source.open('rb') as f,dest.open('xb') as o:
        with gzip.GzipFile(fileobj=o,mode='wb',mtime=0,filename='') as z:shutil.copyfileobj(f,z,1<<20)
    w=gzip_witness(dest);assert (w['rawSHA256'],w['rawBytes'])==(r,n)
    return w
def tree_bytes(path):
 total=0
 for f in path.rglob('*'):
  try:
   if f.is_file() and not f.is_symlink():total+=f.stat().st_size
  except FileNotFoundError:pass
 return total
def descendant_rss_bytes():
 # Linux only; own browser/Playwright descendants, never unrelated processes.
 proc=Path('/proc');root=os.getpid();seen=set();todo=[root];total=0
 if not proc.is_dir():return None
 while todo:
  pid=todo.pop()
  if pid in seen:continue
  seen.add(pid)
  try:
   stat=(proc/str(pid)/'status').read_text()
   line=next((x for x in stat.splitlines() if x.startswith('VmRSS:')),None)
   if line:total+=int(line.split()[1])*1024
   children=proc/str(pid)/'task'/str(pid)/'children'
   if children.is_file():todo.extend(map(int,children.read_text().split()))
  except (FileNotFoundError,ProcessLookupError,PermissionError):continue
 return total
class ResourceGuard:
    def __init__(self,out):
        self.out=Path(out);self.tmp=Path(os.environ.get('TMPDIR',str(self.out))).resolve()
        self.limit=int(os.getenv('EP01_TRIAL_MAX_MIB','512'))*(1<<20)
        self.free=int(os.getenv('EP01_MIN_FREE_MIB','1024'))*(1<<20)
        self.seconds=int(os.getenv('EP01_TRIAL_WALL_SECONDS','14400'));self.tmp_limit=int(os.getenv('EP01_BROWSER_TMP_MAX_MIB','1024'))*(1<<20);self.rss_limit=int(os.getenv('EP01_TRIAL_RSS_MAX_MIB','4096'))*(1<<20)
        self.start=time.monotonic()
    def check(self):
        total=tree_bytes(self.out)
        log=self.out.parent/f'order-{self.out.name}.log';total+=log.stat().st_size if log.is_file() else 0
        tmp_total=tree_bytes(self.tmp) if self.tmp!=self.out else total
        elapsed=time.monotonic()-self.start;rss=descendant_rss_bytes()
        free={k:shutil.disk_usage(p).free for k,p in [('evidence',self.out),('browserTmp',self.tmp)]}
        if total>self.limit or tmp_total>self.tmp_limit or min(free.values())<self.free or elapsed>self.seconds or rss is not None and rss>self.rss_limit:
            row={'status':'RESOURCE_LIMIT_STOPPED_NOT_CERTIFIED','bytes':total,'bytesLimit':self.limit,'browserTmpBytes':tmp_total,'browserTmpLimit':self.tmp_limit,'free':free,'freeFloor':self.free,'seconds':elapsed,'secondsLimit':self.seconds,'descendantRSS':rss,'descendantRSSLimit':self.rss_limit,'rssScope':'sum of current Linux trial descendant RSS, shared mappings can be counted multiple times; not portable hard OS limit'}
            (self.out/'resource-limit-stop.json').write_text(json.dumps(row,indent=2))
            raise RuntimeError(row)
