import hashlib,json,os,tempfile
from pathlib import Path
from r8_cat_approval import load_approval,verify_runtime
sha=lambda b:hashlib.sha256(b).hexdigest()
def reject(fn):
 try:fn();raise RuntimeError('negative fixture erroneously accepted')
 except AssertionError:pass
with tempfile.TemporaryDirectory() as t:
 r=Path(t);a=r/'episodes/ep01/v6/assets/models';a.mkdir(parents=True);s=r/'episodes/ep01/v6/src/vendor';s.mkdir(parents=True)
 blob=b'isolated synthetic transport bytes, not a real model';part='cat-short-hair-v99.glb.gz.part00';(a/part).write_bytes(blob)
 manifest={'sha256':sha(b'dummy-decoded'), 'packedSha256':sha(blob),'packedBytes':len(blob),'format':'ep01-glb-lane-shuffle-gzip-v1','sourceLicense':'CC0-1.0','parts':[{'file':part,'bytes':len(blob),'sha256':sha(blob)}]};mf=a/'cat-short-hair-v99-manifest.json';mf.write_text(json.dumps(manifest));loader=s/'rigged-cat-v99.js';loader.write_text('// synthetic code fixture only')
 approval={'candidateId':'domestic-v99','manifest':str(mf.relative_to(r)),'manifestSHA256':sha(mf.read_bytes()),'decodedSHA256':manifest['sha256'],'packedSHA256':manifest['packedSha256'],'runtimeLoader':str(loader.relative_to(r)),'topology':{'vertices':10,'triangles':12,'bones':2},'requiredMorphFlags':['exactPawMesh','exactLosslessAssetTransport'],'requiredMaterialFlags':['ok','sourceUV','oldNativeUVGradeSkipped']};ap=r/'approval.json';ap.write_text(json.dumps(approval));os.environ['EP01_CAT_APPROVAL']=str(ap);os.environ['EP01_CAT_APPROVAL_SHA256']=sha(ap.read_bytes());selected=load_approval(r)
 meta={'morph':{'nativeVertices':10,'triangles':12,'bones':2,'exactPawMesh':True,'exactLosslessAssetTransport':True},'skins':[{'visible':True,'vertices':10,'triangles':12,'bones':2,'sourcePBR':True}],'catMaterial':{'ok':True,'sourceUV':True,'oldNativeUVGradeSkipped':True},'resources':['/'+approval['manifest'],'/'+str((a/part).relative_to(r)),'/'+approval['runtimeLoader']]};verify_runtime(meta,selected)
 # Old asset with same geometry/UV cannot count as current selected source.
 wrong={**meta,'resources':meta['resources']+['/episodes/ep01/v6/assets/models/cat-short-hair-v33-manifest.json']};reject(lambda:verify_runtime(wrong,selected))
 reject(lambda:verify_runtime({**meta,'skins':meta['skins']*2},selected));reject(lambda:verify_runtime({**meta,'skins':[{**meta['skins'][0],'sourcePBR':False}]},selected));mf.write_text('{}');reject(lambda:load_approval(r))
 print('PASS explicit model approval / verified packed digest / actual loaded model identity; stale model, duplicate skin, missing PBR, changed manifest rejected (synthetic only)')
