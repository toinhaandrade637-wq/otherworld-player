"""Strict fresh local artifacts for archived V17 in-production continuity release.
The historical 56 PNG digest record / actual original 112 WebP blobs are NOT
recreated. New root frontend and motion PNG bytes plus core CPU logs required."""
from pathlib import Path
import hashlib,json,re,math
from PIL import Image,ImageChops,ImageStat
from public_acceptance import digest_dict,local_artifact
sha=lambda p:hashlib.sha256(Path(p).read_bytes()).hexdigest()
load=lambda p:json.loads(Path(p).read_text('utf8'))
CORE={'r07_v10_test','walk26_v10_test','terminal_lanes_v10_test'}
def log_jsons(p):
 s=Path(p).read_text('utf8')
 # The logs mix PASS lines and Three warning with compact or pretty JSON.
 # Only accept complete JSON objects beginning at line start.
 rows=[]
 for m in re.finditer(r'^\{',s,re.M):
  try:r,_=json.JSONDecoder().raw_decode(s[m.start():]);rows.append(r)
  except json.JSONDecodeError:pass
 return rows
def cpu_fresh(p,rawsha):
 p=Path(p).resolve();r=load(p);base=p.parent
 assert r['sourceSHA256']==rawsha and r['scope']=='actual-recovered-core' and r['complete'] is True
 assert len(r['runs'])==3 and {q['test']for q in r['runs']}==CORE
 hashes={};data={}
 for row in r['runs']:
  assert row['actualExit']==0
  f=local_artifact(base,row['log']);h=sha(f);assert h==row['SHA'];hashes[row['test']]=h
  candidates=log_jsons(f)
  if row['test']=='r07_v10_test':
   q=next(x for x in candidates if x.get('passed')==29 and isinstance(x.get('rows'),list))
   assert len(q['rows'])==29 and all(x['ok'] is True for x in q['rows']) and q['geometryPayloads']>0
   data['legacyRuleCases']={'passed':29,'total':29,'actualGeometryPayloads':q['geometryPayloads']}
  elif row['test']=='walk26_v10_test':
   q=next(x for x in candidates if x.get('passed')==x.get('total')==26)
   data['legacyActualWalkingCases']={'passed':q['passed'],'total':q['total']}
  else:
   q=next(x for x in candidates if 'R07_07'in x)
   good=q['R07_07'];bad=next(x for k,x in q.items() if k!='R07_07' and x.get('late') is True)
   assert good['frames']==7173 and good['xCount']==6 and good['complete'] is True and good['failed'] is False and good['at']==1800 and good['earlyAccessible'] is False
   assert bad['frames']==7184 and bad['xCount']==5 and bad['complete'] is False and bad['failed'] is True and bad['at'] is None
   data['terminal']={'sixActorsPassed':True,'sixActors actualSteps':good['frames'],'fiveActorNegativeRejected':True,'fiveActorActualSteps':bad['frames'],'exactDeadlineSeconds':good['at']}
 bind=digest_dict({'sourceSHA256':rawsha,'reportSHA256':sha(p),'logSHA256':hashes})
 return {'scope':'fresh actual core tests after cloud reset; three processes re-run, not historical 24 rerun','sourceSHA256':rawsha,'passedProcesses':3,'actualLogSHA256':hashes,'reportSHA256':sha(p),'freshCPUBindingSHA256':bind,**data}
def motion_fresh(paths,rawsha,lightsha):
 assert paths,'fresh real adjacent PNG/motion artifact required';items=[];crossing=False;live=False
 for path in paths:
  p=Path(path).resolve();r=load(p);base=p.parent
  assert r['rawSHA']==rawsha and r['lightSHA']==lightsha and r.get('completed') is True and r.get('errors')==r.get('httpErrors')==[]
  mode=r['args']['mode'];assert mode in ('cross-live','tour','live'),'actual cross/live sequence required'
  checks=r.get('checks');assert checks and all(x['ok'] is True for x in checks)
  fs=r['frames'];assert len(fs)==r['args']['frames'] and 2<=len(fs)<=6
  hashes=[];images=[]
  for z in fs:
   q=local_artifact(base,z['file']);im=Image.open(q)
   assert im.format=='PNG' and list(im.size)==z['native']==z['pixels'] and min(im.size)>=300
   assert z['gpuComplete']>=z['submitted'] and z['reflection']['errors']==0
   hashes.append(sha(q));images.append(im.convert('RGB'))
   if z['hasReflection']:assert z['reflection']['side']==z['eyeSide']
   assert (1 if z['camera'][1]>=0 else -1)==z['eyeSide']
   assert 0<=z['reflectionWeight']<=1 and 0<=z['membranePresence']<=1
   seen=[x['sign']for x in z['outerCoastVisibility']if x['visible']]
   assert seen==([1,-1] if z['tour'].get('phase')=='cross' or z['reflection']['mode']=='section' else [z['eyeSide']])
  assert all(z['native']==fs[0]['native'] for z in fs)
  diff=[sum(ImageStat.Stat(ImageChops.difference(x,y)).mean)/3 for x,y in zip(images,images[1:])]
  assert any(v>.01 for v in diff),'actual native adjacent images must contain genuine changes'
  if mode in ('cross-live','live'):
   assert all(y['mainCount']==x['mainCount']+1 for x,y in zip(fs,fs[1:]));live=True
  if mode in ('cross-live','tour'):
   assert all(z['tour']['active'] and z['elapsed']==fs[0]['elapsed'] and z['shipMatrix']==fs[0]['shipMatrix'] and z['keys']==fs[0]['keys'] and z['solved']==fs[0]['solved']for z in fs)
   assert all(not z['hasReflection']for z in fs if abs(z['camera'][1])<.12)
   dt=[y['tour']['time']-x['tour']['time']for x,y in zip(fs,fs[1:])]
   if mode=='cross-live':assert all(0<=t<=1/12+1e-7 for t in dt) and any(t>0 for t in dt)
   if mode=='tour':assert all(abs(t-r['args']['dt'])<1e-7 for t in dt)
   span=min(z['camera'][1]for z in fs)<0<max(z['camera'][1]for z in fs);crossing|=span
  else:span=False
  items.append({'mode':mode,'frames':len(fs),'nativePixels':fs[0]['native'],'actualAdjacentMainSubmissions':mode in ('cross-live','live'),'actualCrossesWaterPlane':span,'nativePNG_SHA256':hashes,'reportSHA256':sha(p),'pairMeanAbsoluteRGB8bitDifferences':[round(x,6)for x in diff]})
 assert live,'actual consecutive main render frame sequence needed'
 assert crossing,'actual sampled world passage must span physical water plane; separate tour allowed if live sequence did not span'
 bind=digest_dict({'rawSHA':rawsha,'lightSHA':lightsha,'motion':items})
 return {'sameRawSHA':rawsha,'sameLightSHA':lightsha,'freshMotionBindingSHA256':bind,'items':items,'scope':'actual adjacent main submissions and physical crossing sample; difference metric is not a flicker/visual-quality certification. Independent human/visual critique must review actual images. Software/diagnostic fence is not native FPS.'}
