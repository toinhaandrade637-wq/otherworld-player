"""Only true six identical-source native-physical results certify R8.
Historical 123/321/R7 evidence cannot satisfy any row."""
import json,hashlib,sys
from pathlib import Path
p=Path(sys.argv[1]);sha=sys.argv[2]
orders=['123','132','213','231','312','321'];rows=[];failures=[];driver_hashes=set();audit_hashes=set();prop_hashes=set()
for order in orders:
 f=p/order/f'actual-order-{order}-r8-summary.json'
 if not f.is_file():
  failures.append({'order':order,'why':'missing actual trial'});continue
 q=json.loads(f.read_text())
 if q.get('sourceManifestSHA256')!=sha or q.get('candidate')!='R8-final-frozen':failures.append({'order':order,'why':'wrong exact candidate'})
 driver_hashes.add(q.get('acceptance',{}).get('driverSHA256'));audit_hashes.add(q.get('acceptance',{}).get('stepAuditSHA256'));prop_hashes.add(q.get('acceptance',{}).get('propAuditSHA256'))
 if q.get('status')!='PASS' or not q.get('nativeGatePassed') or not q.get('gameCompleted') or not q.get('propGatePassed'):failures.append({'order':order,'why':'actual/native gates not passed','issues':q.get('archiveGateIssues')})
 if hashlib.sha256((p/order/'frozen-source-manifest.json').read_bytes()).hexdigest()!=sha:failures.append({'order':order,'why':'manifest bytes mismatch'})
 rows.append({'order':order,'status':q.get('status'),'elapsed':q.get('elapsedSeconds'),'proof':q.get('proof'),'nativeObservation':q.get('nativeObservation'),'propSupportEvents':q.get('propSupportEvents'),'summarySHA256':hashlib.sha256(f.read_bytes()).hexdigest(),'publicActions':q.get('publicActions'),'observedFrames':q.get('observedFrames'),'nativeGatePassed':q.get('nativeGatePassed')})
if len(driver_hashes)!=1 or None in driver_hashes or len(audit_hashes)!=1 or None in audit_hashes or len(prop_hashes)!=1 or None in prop_hashes:failures.append({'why':'actual drivers/instrumentation not identical or missing'})
m={'candidate':'R8-final-frozen','exactManifestSHA256':sha,'status':'PASS' if len(rows)==6 and not failures else 'NOT_CERTIFIED','rows':rows,'failures':failures,'driverSHA256':sorted(str(x) for x in driver_hashes),'stepAuditSHA256':sorted(str(x) for x in audit_hashes),'propAuditSHA256':sorted(str(x) for x in prop_hashes)}
(p/'r8-six-order-matrix.json').write_text(json.dumps(m,ensure_ascii=False,indent=2));print(json.dumps(m,ensure_ascii=False,indent=2));assert not failures and len(rows)==6
