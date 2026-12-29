"""Run only on explicit root authorization and completed integrated R8 source.
Copies authorized runtime sources and official publicly distributable assets,
never a .git tree, _ep01_private_backup, raw guide/reference or external files.
Never overwrites a frozen candidate or old QA proof.
"""
import sys,shutil,hashlib,json,re,subprocess,datetime
from pathlib import Path
if len(sys.argv)!=4 or sys.argv[3] not in ('root-authorized-final-R8','root-authorized-ui-candidate'):
 raise SystemExit('freeze_r8_candidate.py ROOT_CHECKOUT NEW_EMPTY_FREEZE root-authorized-final-R8|root-authorized-ui-candidate')
final=sys.argv[3]=='root-authorized-final-R8'
src=Path(sys.argv[1]).resolve();dst=Path(sys.argv[2]).resolve()
assert src!=dst and not dst.exists()
ep=Path('episodes/ep01/v6')
assert (src/ep/'src/mechanical-contact.js').is_file(),'R13 integration not present'
text=(src/ep/'src/first-live.js').read_text()
assert 'pawPressAmount' in text and 'windPaused' in text and 'deskAttachmentGap' in text,'not R13 new physics'
assert 'deskUnwind' in text
html=(src/ep/'index.html').read_text()
if final:assert 'liveAt' in (src/ep/'src/story.js').read_text(),'director/live mark separation missing'
else:assert 'liveInputTrace' in (src/ep/'src/main.js').read_text(),'pointer trace not integrated'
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
assets={p.relative_to(src) for p in (src/ep/'assets').rglob('*') if p.is_file()}
assets|={p.relative_to(src) for p in (src/ep/'evidence/whole-room').glob('*.webp') if p.is_file()}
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
def copy(f,is_source):
 p=src/f;d=dst/f;d.parent.mkdir(parents=True,exist_ok=True);shutil.copy2(p,d)
 h=hashlib.sha256(d.read_bytes()).hexdigest()
 assert h==hashlib.sha256(p.read_bytes()).hexdigest()
 row={'path':str(f),'bytes':d.stat().st_size,'sha256':h}
 if is_source:
  witness=(f.name in {'index.html','main.js','first-live.js','second-view.js','third-mechanism.js','third-view.js','stage-view.js','actor-realism.js','world.js','mechanical-contact.js','state.js','layout.js','story.js','final-live.js','observed-step.js','characters.js','cat-shortcoat.js','rigged-cat.js','paw-contact.js','cat-walk-support.js','walkthrough.js','door-emblem-v3.js'} and str(f).startswith('episodes/'))
  row['runtimeWitness']=witness
 return row
dst.mkdir(parents=True)
rows=[copy(x,True) for x in sorted(sources)];official=[copy(x,False) for x in sorted(assets)]
cat=json.loads((dst/ep/'assets/models/cat-shortcoat-delta-manifest.json').read_text());assert cat.get('sha256')
for part in cat['parts']:
 p=dst/ep/'assets/models'/part['file'];assert p.stat().st_size==part['bytes'] and hashlib.sha256(p.read_bytes()).hexdigest()==part['sha256']
head=subprocess.check_output(['git','-C',str(src),'rev-parse','HEAD'],text=True).strip()
m={'candidate':'R8-final-frozen' if final else 'R8-UI-candidate-only','sourceStatus':'root-authorized final integration candidate' if final else 'root-authorized short UI candidate, not final matrix source','rootHEAD':head,'capturedUTC':datetime.datetime.now(datetime.timezone.utc).isoformat(),'sourceScope':'actual portal/EP01 runtime sources/shared EP07 referenced actor and official assets/preview only; no private materials; candidate may be unstaged root integration','expectedCatCombinedSHA256':cat['sha256'],'sources':rows,'assets':official,'portalPreviewPaths':[str(x) for x in sorted(preview_refs)]}
p=dst/'frozen-source-manifest.json';p.write_text(json.dumps(m,indent=2))
assert all(hashlib.sha256((dst/x['path']).read_bytes()).hexdigest()==x['sha256'] for x in rows+official)
print(json.dumps({'manifest':str(p),'manifestSHA256':hashlib.sha256(p.read_bytes()).hexdigest(),'sources':len(rows),'assets':len(official),'bytes':sum(x['bytes'] for x in rows+official),'sharedActor':[(x['path'],x['sha256']) for x in rows if 'characters.js' in x['path']]},ensure_ascii=False))
