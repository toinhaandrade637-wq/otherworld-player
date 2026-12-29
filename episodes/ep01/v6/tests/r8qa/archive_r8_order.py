"""Archive even failed R8 observed trials. PASS iff all independent native
and game gates passed and served byte witnesses match exact candidate.
Archives retain both physics frame journal and original raw game proof."""
import sys,json,hashlib,gzip,shutil
from pathlib import Path
p=Path(sys.argv[1]);manifest=Path(sys.argv[2]);rc=int(sys.argv[3]);p.mkdir(parents=True,exist_ok=True);order=p.name
m=json.loads(manifest.read_text());sha=hashlib.sha256(manifest.read_bytes()).hexdigest()
summary={'order':order,'sourceManifestSHA256':sha,'candidate':'R8-final-frozen','driverExitCode':rc,'status':'FAILED_OR_INCOMPLETE','gameCompleted':False,'nativeGatePassed':False}
proof=p/'continuous-three-final-proof.json';obs=p/'native-observation.ndjson'
log=p.parent/f'order-{order}.log'
if log.exists():summary['logSHA256']=hashlib.sha256(log.read_bytes()).hexdigest()
def archive(f,out):
 raw=f.read_bytes()
 with gzip.GzipFile(out,'wb',mtime=0) as z:z.write(raw)
 assert gzip.open(out,'rb').read()==raw
 return {'rawSHA256':hashlib.sha256(raw).hexdigest(),'gzipSHA256':hashlib.sha256(out.read_bytes()).hexdigest(),'rawBytes':len(raw),'gzipBytes':out.stat().st_size}
if obs.exists():summary['nativeObservation']=archive(obs,p/f'actual-order-{order}-native.ndjson.gz')
events=p/'prop-support-events.ndjson'
if events.exists():summary['propSupportEvents']=archive(events,p/f'actual-order-{order}-prop-events.ndjson.gz')
if proof.exists():
 summary['proof']=archive(proof,p/f'actual-order-{order}-proof.json.gz')
 j=json.loads(proof.read_text());a=j.get('acceptance',{});rows=j.get('actions',[]);c=j.get('checkpoints',{});ticks=[x for x in rows if 'tick' in x]
 summary.update(acceptance=a,gameCompleted=bool(a.get('gameCompleted')),nativeGatePassed=bool(a.get('physicalGatePassed')),pageErrors=j.get('pageErrors'),nativeSummary=j.get('nativeSummary'),propLifecycleSummary=j.get('propLifecycleSummary'),propGatePassed=a.get('propGatePassed'),actualFixtureTransitions=[x['actualFixtureTransition'] for x in rows if 'actualFixtureTransition' in x],r13SingleStance=[x['r13SingleStance'] for x in rows if 'r13SingleStance' in x],physicalSlotRechecks=[x for x in rows if 'physicalSlot' in x],actualKey=[x['actualKeyTip'] for x in rows if 'actualKeyTip' in x],publicActions=sum('op' in x for x in rows),observedFrames=sum(x.get('observedFrames',0) for x in ticks))
 issues=[]
 if j.get('sourceManifestSHA256')!=sha or a.get('sourceManifestSHA256')!=sha:issues.append('source-manifest')
 expected=[{k:v[k] for k in ('path','sha256','bytes')} for v in m['sources'] if v.get('runtimeWitness')]
 if not rows or rows[0].get('browserSourceWitness')!=expected:issues.append('browser-source-witness')
 if j.get('pageErrors'):issues.append('page-errors')
 if not a.get('gameCompleted'):issues.append('game-incomplete')
 if not a.get('physicalGatePassed'):issues.append('native-physical-gate')
 if not a.get('propStrict') or not a.get('propGatePassed'):issues.append('actual-prop-lifecycle-gate')
 if not obs.exists() or summary['nativeObservation']['rawSHA256']!=a.get('nativeObservationSHA256'):issues.append('native-journal-hash')
 if not events.exists() or summary['propSupportEvents']['rawSHA256']!=a.get('propSupportEventSHA256'):issues.append('prop-event-journal-hash')
 else:
  ev=[json.loads(line) for line in events.read_text().splitlines()]
  if len(ev)!=a.get('propSupportEventCount') or not ev or any(x.get('sourceManifestSHA256')!=sha or x['frameRef']['observedFrame']!=x['new']['frame'] or x['frameRef']['clock']!=x['new']['clock'] or x['new']['worldPose'] is None for x in ev):issues.append('prop-event-witness')
  if any(x['frameRef']['observedFrame']>y['frameRef']['observedFrame'] for x,y in zip(ev,ev[1:])):issues.append('prop-event-frame-order')
 keys={1:'first_actual_slot',2:'second_actual_slot',3:'third_actual_slot'};bits=[False]*3;slots=[]
 for i in map(int,order):
  bits[i-1]=True;s=c.get(keys[i],{}).get('rule',{})
  if s.get('chips')!=bits:issues.append(f'wrong-score-bit-vector-{i}')
  slots.append({'id':i,'t':s.get('elapsed'),'bits':s.get('chips')})
 summary['scoreTimeline']=slots
 r=c.get('six_actual_palms',{}).get('rule',{})
 summary['elapsedSeconds']=r.get('elapsed')
 if r.get('phase')!='success' or r.get('palmCount')!=6 or not r.get('keyInserted') or r.get('elapsed',1801)>1800:issues.append('terminal')
 if not ticks or ticks[-1].get('tick')!=1 or ticks[-1].get('t')!=r.get('elapsed'):issues.append('clock-stop')
 if any('supersededPublicNavigation' in x or 'blockedDetail' in x or 'publicCanvasFloorClick' in x for x in rows):issues.append('manual-recovery-forbidden')
 if len(summary['r13SingleStance'])!=1 or summary['r13SingleStance'][0].get('extraDeskDriveCount')!=0:issues.append('r13-stance')
 if len(summary['physicalSlotRechecks'])<9:issues.append('slot-recheck-coverage')
 if rc:issues.append('nonzero-driver-exit')
 summary['archiveGateIssues']=issues
 if not issues:summary['status']='PASS'
# Raw WebGL observations only. No supplied reference image is copied.
from PIL import Image,ImageDraw
pictures=[]
for f in sorted(p.glob('*.png')):
 im=Image.open(f).convert('RGB');out=f.with_suffix('.webp');im.save(out,quality=88,method=5)
 pictures.append((f.stem,im.copy(),{'file':out.name,'sha256':hashlib.sha256(out.read_bytes()).hexdigest(),'bytes':out.stat().st_size}))
if pictures:
 tw,th=360,203;sheet=Image.new('RGB',(720,((len(pictures)+1)//2)*(th+26)),(15,15,15));draw=ImageDraw.Draw(sheet)
 for i,(name,im,_) in enumerate(pictures):
  x=i%2*tw;y=i//2*(th+26);im.thumbnail((tw,th));sheet.paste(im,(x,y));draw.text((x+7,y+th+3),name,fill='white')
 out=p/f'actual-order-{order}-contact-sheet.webp';sheet.save(out,quality=88)
 summary['actualWebGLFrames']=[x[2] for x in pictures];summary['actualContactSheet']={'file':out.name,'sha256':hashlib.sha256(out.read_bytes()).hexdigest(),'bytes':out.stat().st_size}
shutil.copy2(manifest,p/'frozen-source-manifest.json')
(p/f'actual-order-{order}-r8-summary.json').write_text(json.dumps(summary,ensure_ascii=False,indent=2))
print(json.dumps({'order':order,'status':summary['status'],'elapsed':summary.get('elapsedSeconds'),'issues':summary.get('archiveGateIssues'),'sourceManifestSHA256':sha},ensure_ascii=False))
