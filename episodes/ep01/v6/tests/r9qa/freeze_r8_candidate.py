"""Run only on explicit root authorization and completed integrated R8 source.
Copies authorized runtime sources and official publicly distributable assets,
never a .git tree, private backup directories, raw guide/reference or external files.
Never overwrites a frozen candidate or old QA proof.
"""
import sys,shutil,hashlib,json,re,subprocess,datetime,os,tempfile
from urllib.parse import parse_qs
from r8_cat_approval import load_approval
from pathlib import Path
if len(sys.argv)!=4 or sys.argv[3] not in ('root-authorized-final-R8','root-authorized-ui-candidate'):
 raise SystemExit('freeze_r8_candidate.py ROOT_CHECKOUT NEW_EMPTY_FREEZE root-authorized-final-R8|root-authorized-ui-candidate')
final=sys.argv[3]=='root-authorized-final-R8'
src=Path(sys.argv[1]).resolve();dst=Path(sys.argv[2]).resolve()
assert src!=dst and not dst.exists()
assert shutil.disk_usage(dst.parent if dst.parent.exists() else src).free>=1024**3,'freeze destination must have >=1GiB free; use a roomy evidence filesystem, not low-space temporary mount'
ep=Path('episodes/ep01/v6')
assert (src/ep/'src/mechanical-contact.js').is_file(),'R13 integration not present'
text=(src/ep/'src/first-live.js').read_text()
assert 'pawPressAmount' in text and 'windPaused' in text and 'deskAttachmentGap' in text,'not R13 new physics'
assert 'deskUnwind' in text
html=(src/ep/'index.html').read_text()
if final:
 assert 'liveAt' in (src/ep/'src/story.js').read_text(),'director/live mark separation missing'
 assert 'director-wrapper.js' in html and (src/ep/'src/director-wrapper.js').is_file(),'R9 wrapper not integrated'
 assert 'padFitted' in (src/ep/'src/third-mechanism.js').read_text() and 'padProofCurrent' in (src/ep/'src/third-mechanism.js').read_text(),'R14 return and current pad proof absent'
 for x in ('shoe-fit.js','shoe-return-flow.js','shoe-return-view.js','shoe-return-pose-data.js'):
  assert (src/ep/'src'/x).is_file() and x in html,('R14 actual runtime asset absent',x)
 approved=load_approval(src)
 q=os.environ.get('EP01_FINAL_QA_QUERY','qa=1')
 parsed=parse_qs(q,strict_parsing=True);assert parsed.get('qa')==['1'] and all(len(v)==1 for v in parsed.values())
 assert set(parsed)<= {'qa','catShape','shoeFit'},'final QA query must not activate unrelated research'
 assert not parsed.get('catShape') and not parsed.get('shoeFit'),'final normal defaults required'
 assert q=='qa=1','formal final matrix must use defaults; opt-in combinations are independent candidate evidence, not final certification'
else:
 q='qa=1'
 assert 'liveInputTrace' in (src/ep/'src/main.js').read_text(),'pointer trace not integrated'
assert 'mechanical-contact.js' in html,'physical handoff script missing'
sources=set(Path(x) for x in ('index.html','portal.js','portal.css','portal-capture.js','scene-catalog.js'))|{ep/'index.html'}
sources|={p.relative_to(src) for p in (src/ep/'src').rglob('*') if p.is_file() and p.suffix in ('.js','.mjs','.json','.html','.css')}
sources|={p.relative_to(src) for p in (src/'tools').iterdir() if p.is_file() and p.suffix in ('.js','.css')}
# Freeze the actual index-referenced shared character library, not whichever EP07
# happened to be tested previously. Read other shared runtime imports explicitly.
actor_refs=re.findall(r'<script\s+src="([^"]*ep07/[^"?]+)',html)
assert actor_refs,['shared actor source missing',actor_refs]
for ref in actor_refs:
 p=(src/ep/ref).resolve();assert p.is_relative_to(src/'episodes/ep07') and p.is_file();sources.add(p.relative_to(src))
# Snapshot *all* official runtime assets exactly; public review thumbnails are
# small and included so initial production portal renders the same preview.
if final:
 tracked=set(Path(x) for x in subprocess.check_output(['git','-C',str(src),'ls-files','-z','--',str(ep/'assets')],text=True).split('\0') if x)
 authorized={Path(approved['manifest']),*(Path(approved['manifest']).parent/x['file'] for x in approved['parts'])}
 # Runtime assets already public Git or explicitly approved new derived
 # references only; reject an unexplained new asset without opening it.
 if os.getenv('EP01_PUBLIC_ASSET_APPROVAL'):
  af=Path(os.environ['EP01_PUBLIC_ASSET_APPROVAL']);approved_bytes=af.read_bytes();assetApprovalSHA=hashlib.sha256(approved_bytes).hexdigest();assert assetApprovalSHA==os.environ['EP01_PUBLIC_ASSET_APPROVAL_SHA256']
  aj=json.loads(approved_bytes);assert isinstance(aj,list)
  for row in aj:
   f=Path(row['path']);assert f.is_relative_to(ep/'assets') and '..' not in f.parts and not f.is_absolute() and set(row)=={'path','sha256'},f
   assert (src/f).resolve().is_relative_to(src) and (src/f).is_file() and re.fullmatch(r'[0-9a-f]{64}',row['sha256']);assert hashlib.sha256((src/f).read_bytes()).hexdigest()==row['sha256'];authorized.add(f)
 else:assetApprovalSHA=None
 assets=tracked|authorized
 actual={p.relative_to(src) for p in (src/ep/'assets').rglob('*') if p.is_file()}
 assert actual<=assets,('unapproved runtime asset paths, no contents copied',[str(x) for x in sorted(actual-assets)])
 assert all((src/x).is_file() for x in assets), 'approved runtime asset missing'
else:assets={p.relative_to(src) for p in (src/ep/'assets').rglob('*') if p.is_file()};assetApprovalSHA=None
if not final:assets|={p.relative_to(src) for p in (src/ep/'evidence/whole-room').glob('*.webp') if p.is_file()}
# The portal has a legacy shot table and current visual-review override.
# Include every referenced EP01 public image from either table/catalog; do
# not omit the legacy previews that a browser may request during startup.
preview_refs=set()
for cfg in [src/'scene-catalog.js',src/'tools/studio-shots.js',src/'tools/ep01-visual-review.js']:
 if cfg.exists():
  preview_refs.update(Path(x) for x in re.findall(r'(episodes/ep01/v6/evidence/[\w./-]+\.(?:webp|png|jpg|jpeg))',cfg.read_text()))
for path in preview_refs:assert (src/path).is_file(),('missing EP01 production preview',path)
assets|=preview_refs

# Root's public gallery may contain no private source imagery. Only official
# assets path and known published runtime WebP previews allowed.
for f in sources|assets:
 assert '_private' not in str(f).lower() and 'backup' not in str(f).lower()
 assert (src/f).resolve().is_relative_to(src),f
def filehash(f):
 h=hashlib.sha256()
 with f.open('rb') as stream:
  while True:
   b=stream.read(1<<20)
   if not b:break
   h.update(b)
 return h.hexdigest()
cache=Path(os.getenv('EP01_PUBLIC_ASSET_CACHE',str(dst.parent/'ep01-public-assets-by-sha256'))).resolve()
assert cache!=src and not cache.is_relative_to(src),'asset cache must not be inside source checkout'
cache.mkdir(parents=True,exist_ok=True)
assert cache.stat().st_dev==dst.parent.stat().st_dev,'cache must share freeze filesystem for deduplicated immutable links'
def copy(f,is_source):
 p=src/f;d=dst/f;d.parent.mkdir(parents=True,exist_ok=True);h=filehash(p)
 if is_source:shutil.copy2(p,d)
 else:
  blob=cache/h
  if not blob.exists():
   fd,tmp=tempfile.mkstemp(prefix='.asset-copy-',dir=cache);os.close(fd);tmp=Path(tmp)
   shutil.copyfile(p,tmp);assert filehash(tmp)==h;tmp.chmod(0o444)
   try:os.link(tmp,blob)
   except FileExistsError:pass
   tmp.unlink() # only redundant uncommitted cache temp, not QA evidence
  assert blob.is_file() and not blob.is_symlink() and filehash(blob)==h,blob.name
  os.link(blob,d)
 assert filehash(d)==h and filehash(p)==h
 row={'path':str(f),'bytes':d.stat().st_size,'sha256':h}
 if is_source:
  witness=(final and str(f).startswith('episodes/') or f.name in {'index.html','main.js','first-live.js','second-view.js','third-mechanism.js','third-view.js','stage-view.js','actor-realism.js','world.js','mechanical-contact.js','state.js','layout.js','story.js','final-live.js','observed-step.js','characters.js','cat-shortcoat.js','rigged-cat.js','paw-contact.js','cat-walk-support.js','walkthrough.js','door-emblem-v3.js'} and str(f).startswith('episodes/'))
  row['runtimeWitness']=witness
 return row
dst.mkdir(parents=True)
rows=[copy(x,True) for x in sorted(sources)];official=[copy(x,False) for x in sorted(assets)]
catFile=Path(approved['manifest']).name if final else 'cat-shortcoat-delta-manifest.json'
cat=json.loads((dst/ep/'assets/models'/catFile).read_text());assert cat.get('sha256')
for part in cat['parts']:
 p=dst/ep/'assets/models'/part['file'];assert p.stat().st_size==part['bytes'] and hashlib.sha256(p.read_bytes()).hexdigest()==part['sha256']
if final:
 assert cat['sha256']==approved['decodedSHA256'] and filehash(dst/approved['manifest'])==approved['manifestSHA256'] and filehash(dst/approved['runtimeLoader'])==approved['runtimeLoaderSHA256']
head=subprocess.check_output(['git','-C',str(src),'rev-parse','HEAD'],text=True).strip()
m={'candidate':'R8-final-frozen' if final else 'R8-UI-candidate-only','sourceStatus':'root-authorized final integration candidate' if final else 'root-authorized short UI candidate, not final matrix source','rootHEAD':head,'capturedUTC':datetime.datetime.now(datetime.timezone.utc).isoformat(),'sourceScope':'actual portal/EP01 runtime sources/shared EP07 referenced actor and official assets/preview only; no private materials; candidate may be unstaged root integration','expectedCatCombinedSHA256':cat['sha256'],'additionalPublicAssetApprovalSHA256':assetApprovalSHA,'qaQuery':q,'profile':'R14+R9+approved-domestic' if final else 'UI-only','expectedCat':approved if final else {'kind':'legacy-shortcoat','manifest':str(ep/'assets/models'/catFile),'manifestSHA256':filehash(dst/ep/'assets/models'/catFile),'decodedSHA256':cat['sha256'],'parts':cat['parts']},'defaultEquivalenceRequiresActualNormalPortal':bool(final),'sources':rows,'assets':official,'portalPreviewPaths':[str(x) for x in sorted(preview_refs)]}
p=dst/'frozen-source-manifest.json';p.write_text(json.dumps(m,indent=2))
assert all(filehash(dst/x['path'])==x['sha256'] for x in rows+official)
print(json.dumps({'manifest':str(p),'manifestSHA256':hashlib.sha256(p.read_bytes()).hexdigest(),'sources':len(rows),'assets':len(official),'bytes':sum(x['bytes'] for x in rows+official),'sharedActor':[(x['path'],x['sha256']) for x in rows if 'characters.js' in x['path']]},ensure_ascii=False))
