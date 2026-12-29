import gzip,tempfile,hashlib,json,os
from pathlib import Path
from r8_evidence_io import init_journal,append_rows,iter_rows,gzip_witness,retain_raw_archive,ResourceGuard
with tempfile.TemporaryDirectory() as d:
 p=Path(d);j=p/'x.gz';init_journal(j);append_rows(j,[{'i':1},{'i':2}]);append_rows(j,[{'i':3}]);assert [x['i'] for x in iter_rows(j)]==[1,2,3]
 raw=gzip.decompress(j.read_bytes());w=gzip_witness(j);assert w['rawSHA256']==hashlib.sha256(raw).hexdigest()
 a=p/'raw.json';a.write_bytes(raw);b=p/'archive.gz';assert retain_raw_archive(a,b)['rawSHA256']==w['rawSHA256'] and a.exists()
 # Truncation is not a valid journal; original malformed bytes stay present.
 q=p/'partial.gz';q.write_bytes(j.read_bytes()[:-4])
 try:gzip_witness(q);raise AssertionError('truncated gzip accepted')
 except EOFError:pass
 assert q.exists()
 old=os.environ.get('EP01_TRIAL_MAX_MIB');os.environ['EP01_TRIAL_MAX_MIB']='0'
 try:
  try:ResourceGuard(p).check();raise AssertionError('over-cap accepted')
  except RuntimeError:assert (p/'resource-limit-stop.json').is_file() and j.exists() and a.exists()
 finally:
  if old is None:os.environ.pop('EP01_TRIAL_MAX_MIB',None)
  else:os.environ['EP01_TRIAL_MAX_MIB']=old
print('PASS append-only gzip raw hash, archive without deletion, incomplete member rejection, resource cap retains evidence')
