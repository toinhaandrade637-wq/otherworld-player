"""Local-only recovery from actual archived WebP blobs and original PNG hashes."""
from pathlib import Path
import hashlib,json,re,io
from PIL import Image
from public_acceptance import NAMES
H=lambda b:hashlib.sha256(b).hexdigest()
def gitblob(b):return hashlib.sha1(b'blob '+str(len(b)).encode()+bytes([0])+b).hexdigest()
def load(p):return json.loads(Path(p).read_text('utf8'))
def archive_gallery(archive,source,rawsha,lightsha,wsha,names,DEST,put,checked):
 archive=Path(archive).resolve();manifest=load(archive/'gallery-webp-manifest.json');srcmanifest=load(archive/'source-manifest.json');native_path=(archive/manifest['nativeEvidence']).resolve();native=load(native_path)
 checked('archived gallery source/light match',manifest['sourceSHA256']==native['sourceSHA256']==rawsha and manifest['lightSHA256']==native['lightSHA256']==lightsha and srcmanifest['rawSHA256']==rawsha)
 checked('archived actual native record complete, no JS/HTTP errors',native['nativeCount']==56 and len(native['frames'])==56 and native['JS_ERRORS']==native['HTTP_ERRORS']==[])
 checked('archive complete 112 original WebP derivatives',len(manifest['frames'])==112 and len({q['file']for q in manifest['frames']})==112)
 by={q['file']:q for q in manifest['frames']};checked('exact archive filenames for every native identity',set(by)=={n+s+'.webp' for n in native['frames'] for s in ['', '-thumb']})
 rows={q['name']:q for q in srcmanifest['source']};checked('all archive ordered source + wrapper/light in manifest',set(names+['pack.py','shell.html','ep07-lighting-v10.js','index.html'])==set(rows))
 for n,q in rows.items():
  b=(archive/'actual-source'/n).read_bytes();checked('archived source Git blob/SHA256 '+n,len(b)==q['bytes'] and gitblob(b)==q['sha'] and H(b)==q['sha256'])
  if n!='index.html':checked('current restored same archive source bytes '+n,(source/n).read_bytes()==b)
  else:checked('restored split wrapper equals archived actual',H(b)==wsha)
 gallery={}
 for n,v in native['frames'].items():
  assert re.fullmatch('[A-Za-z0-9_-]+',n) and re.fullmatch('[0-9a-f]{64}',v['sha256']) and len(v['pose'])==3 and v['pixels']==[1280,800]
  # Station metadata derived from recorded shot plan and names, not raw game truth.
  m=re.fullmatch(r'(?:island|work|dock|passenger|waterline)([1-6])_(upper|lower)',n);mode='lower' if v['pose'][1]<0 else 'upper'
  if m:station=int(m[1]);checked('archived pose agrees physical named side '+n,mode==m[2])
  elif n.startswith('terminal_') or n=='tank4_lower':station=4
  elif n.startswith('mirror_'):station=2
  elif n.startswith('cargo_') or n.startswith('warehouse_'):station=6
  elif n=='red_sign_actual_eye':station=5
  else:assert n in ('corridor','cabin','keys','routechart','vessel','vessel-side');station=1
  paths=[];gits=[];dimensions=[]
  for suff in ['', '-thumb']:
   fname=n+suff+'.webp';q=by[fname];b=(archive/'actual-webp'/fname).read_bytes();checked('exact archived WebP Git blob '+fname,len(b)==q['bytes'] and gitblob(b)==q['gitBlobSHA'])
   im=Image.open(io.BytesIO(b));checked('actual stored derivative dimensions '+fname,im.format=='WEBP' and list(im.size)==([320,200]if suff else v['pixels']));p=DEST+'evidence/'+fname;put(p,b);paths.append(p);dimensions.append(list(im.size));gits.append(q['gitBlobSHA'])
  gallery[n]={'nativePixels':v['pixels'],'pose':v['pose'],'fov':v['fov'],'station':station,'mode':mode,'sha256PNG':v['sha256'],'nativePNGAvailable':False,'webpGitBlobSHA':gits[0],'thumbGitBlobSHA':gits[1],'preview':paths[0],'thumb':paths[1],'thumbPixels':dimensions[1]}
 return gallery,native,{'archiveNativeRecordSHA256':H(native_path.read_bytes()),'archiveWebPManifestSHA256':H((archive/'gallery-webp-manifest.json').read_bytes()),'archiveSourceManifestSHA256':H((archive/'source-manifest.json').read_bytes()),'originalPNGFilesAvailable':False,'nativeFrameCountHistorical':56,'verifiedOriginalWebPDerivatives':112,'note':'Original native PNG SHA-256 hashes retained from actual prior gallery, source/light verified, original PNG bytes lost in reset. Stored WebP bytes unchanged and each Git SHA-1 blob verified. No PNG reconstruction.'}
def archived_cpu(p,rawsha):
 p=Path(p).resolve();root=p.parent;r=load(p);assert r['sourceSHA256']==rawsha and r['complete'] is True and r['sourceFrozen'] is True and len(r['runs'])==24 and {q['test']for q in r['runs']}==NAMES and all(q['actualExit']==0 for q in r['runs'])
 checks={line.split('  ',1)[1]:line.split('  ',1)[0] for line in (root/'SHA256SUMS').read_text().splitlines() if '  ' in line}
 for n in ['report.json','RESULT.md','ADAPTATIONS.md','source-diff.json','halfspace-visibility.log']:assert H((root/n).read_bytes())==checks[n],n
 result=(root/'RESULT.md').read_text(); assert all(t in result for t in ['24/24','154','142','59,565','1743.952439','6863','4115'])
 missing=[];forensic=[]
 for q in r['runs']:
  log=root/q['log']
  if log.is_file():assert H(log.read_bytes())==q['SHA'];forensic.append(q['test'])
  else:missing.append(q['test'])
 return {'sourceSHA256':rawsha,'sourceFrozen':True,'archivedHistorical':True,'processes':{'passed':24,'total':24,'evidenceScope':'重置前实际执行的24项 CPU 归档报告，原始逐项日志未全部恢复，当前不能逐份复算'},'originalRuleCases':{'passed':29,'total':29},'legacyWalkCases':{'passed':26,'total':26},'routeAudit':{'tested':154,'passed':142,'knownBoundaryNegative':12,'baselineFailed':14,'newRegressions':0,'sampledSteps':59565,'description':'历史记录中的12个名义岸边无足印支撑负例；不能称154/154。'},'scriptedOracle':{'actualTickCount':14381,'keys':6,'originalPlayersCrossed':6,'finishSeconds':1743.952439,'description':'历史已知答案连续时钟回归，不是未知答案真人通关。'},'realShipShore':{'faces':12,'actualStepSamples':6863,'eyeRayViews':24,'closedGateRejected':12},'actualWaterlineFaces':12,'outerCoast':{'stateCases':36,'dualRevealCases':18},'s6Cargo':{'actualStateSamples':4115,'actualNavChecks':9600},'archiveAudit':{'reportSHA256':checks['report.json'],'resultSHA256':checks['RESULT.md'],'originalLogCountRetained':len(forensic),'originalLogsMissing':len(missing),'historicalOnly':True},'limitations':['本次读取重置前实际CPU报告和验收摘要哈希；未在新环境重新执行24项，不能把存档报告冒称新实测。','独立K2/K5/K6正式机制未整入此冻结源。','不宣称真实设备性能。']}
