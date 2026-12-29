"""Independent actual suite evidence check; NOT whole visual release sign-off."""
import sys,json,hashlib
from pathlib import Path
from r8_evidence_io import gzip_witness
if len(sys.argv)!=8:raise SystemExit('r8_final_suite_gate.py MANIFEST_SHA SAFE_ROOT BLOCK_ROOT DIRECTOR_ROOT UI_ROOT ROOM_ROUTE_ROOT NEW_OUTPUT_JSON')
sha=sys.argv[1];safe,block,director,ui,room,out=map(Path,sys.argv[2:]);issues=[];checks={}
def read(label,p):
    try:return json.loads(p.read_text())
    except (OSError,ValueError) as e:issues.append({'missing':label,'error':type(e).__name__});return {}
def manifest(label,p):
    if not p.is_file() or hashlib.sha256(p.read_bytes()).hexdigest()!=sha:issues.append({'sourceManifestMismatch':label});return False
    return True
matrix=read('six-safe',safe/'r8-six-order-matrix.json')
if matrix.get('status')!='PASS' or matrix.get('exactManifestSHA256')!=sha or len(matrix.get('rows',[]))!=6:issues.append('ordinary six actual gates unavailable or failed')
checks['safe']=matrix.get('status','NOT_CERTIFIED')
bs=read('adversarial',block/'123'/'actual-order-123-r8-summary.json');b=bs.get('acceptance',{})
manifest('adversarial',block/'123'/'frozen-source-manifest.json')
if bs.get('status')!='PASS' or bs.get('sourceManifestSHA256')!=sha or not b.get('independentAyeChenBlockTrial') or not b.get('ayeChenBlockScenarioCertified'):issues.append('independent Aye→Chen actual obstruction/refusal/clearance/palm missing or failed')
checks['adversarial']=bs.get('status','NOT_CERTIFIED')
d=read('director cat/human',director/'summary.json');manifest('director',director/'frozen-source-manifest.json')
if d.get('status')!='PASS_SAMPLED_ONLY' or d.get('sourceManifestSHA256')!=sha or not d.get('nearActorRows') or d.get('violations') or d.get('ambiguousParity') or d.get('sampleTimes')!=d.get('requiredTimes') or len(d.get('sampleTimes',[]))<570:issues.append('director exact sampled skin intersections/containment missing or failed')
try:
    actual=gzip_witness(director/'actual-director-cat-human.ndjson.gz')
    if actual!=d.get('journal'):issues.append('director raw/gzip hash mismatch')
except (OSError,EOFError,ValueError):issues.append('director sampled journal missing or corrupt')
if matrix.get('catAuditSHA256')!=[d.get('auditSHA256')]:issues.append('same cat/human algorithm identity missing')
if matrix.get('catApprovalSHA256')!=[d.get('catApprovalSHA256')] or matrix.get('catDecodedSHA256')!=[d.get('catDecodedSHA256')] or b.get('catApprovalSHA256')!=d.get('catApprovalSHA256') or b.get('catDecodedSHA256')!=d.get('catDecodedSHA256'):issues.append('same explicitly approved cat model identity missing')
checks['directorCatHuman']=d.get('status','NOT_CERTIFIED')
u=read('production pointer/UI',ui/'r8-portal-pointer-sweep-proof.json');manifest('UI',ui/'frozen-source-manifest.json')
if u.get('candidate')!='R8-final-frozen' or u.get('sourceManifestSHA256')!=sha or u.get('status')!='PASS' or u.get('errors'):issues.append('actual current UI regression missing or failed')
checks['pointerUI']=u.get('status','NOT_CERTIFIED')
rg=read('room connectivity/actual routes',room/'summary.json');manifest('room connectivity',room/'frozen-source-manifest.json')
if rg.get('status')!='PASS_ACTUAL_SAMPLED_ROUTES' or rg.get('sourceManifestSHA256')!=sha or rg.get('unresolved') or rg.get('errors') or [(c['mode'],c['door']) for c in rg.get('cases',[])]!=[('human','closed'),('human','open'),('micro','closed')]:issues.append('same-source actual room human closed/open and micro route samples missing or failed')
try:
 if gzip_witness(room/'actual-walk-routes.ndjson.gz')!=rg.get('journal'):issues.append('room actual route journal hash mismatch')
 for c in rg.get('cases',[]):
  if hashlib.sha256((room/c['graphFile']).read_bytes()).hexdigest()!=c['graphSHA256']:issues.append('room static graph hash mismatch')
except (OSError,EOFError,ValueError,KeyError):issues.append('room actual static/route journal missing or corrupt')
checks['roomConnectedActualRoutes']=rg.get('status','NOT_CERTIFIED')
summary={'scope':'same-source safe game permutations, separate actual obstruction, actual finite cat/human mesh samples and production UI; does not assert continuous collision freedom or entire visual/performance release','sourceManifestSHA256':sha,'status':'PASS_SAMPLED_GAME_UI_AND_CAT_HUMAN' if not issues else 'NOT_CERTIFIED','checks':checks,'issues':issues,'visualReleaseStillRequiresPhysicalDirectorAndRoomArtReview':True}
assert not out.exists();out.parent.mkdir(parents=True,exist_ok=True);out.write_text(json.dumps(summary,indent=2));print(json.dumps(summary,indent=2));assert not issues
