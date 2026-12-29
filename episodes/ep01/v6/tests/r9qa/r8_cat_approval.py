"""Explicit approved frozen candidate identity. Never infer expected geometry
from the currently running model; approval names an authorized public manifest,
exact model and packed digests, runtime loader, and independently approved counts.
No source/approval absolute path is stored in proof.
"""
import json,hashlib,re,os
from pathlib import Path
HEX=re.compile(r'^[0-9a-f]{64}$')
def digest(p):
 h=hashlib.sha256()
 with p.open('rb') as f:
  while True:
   b=f.read(1<<20)
   if not b:break
   h.update(b)
 return h.hexdigest()
def checked_relative(p,root,prefix):
 rel=Path(p);assert not rel.is_absolute() and '..' not in rel.parts and rel.is_relative_to(Path(prefix)),p
 actual=(root/rel).resolve();assert actual.is_relative_to(root.resolve()) and actual.is_file(),rel
 return actual
def load_approval(root):
 p=Path(os.environ['EP01_CAT_APPROVAL']);approval_hash=digest(p);assert approval_hash==os.environ['EP01_CAT_APPROVAL_SHA256'] and HEX.fullmatch(approval_hash)
 a=json.loads(p.read_text());assert set(a)=={'candidateId','manifest','manifestSHA256','decodedSHA256','packedSHA256','runtimeLoader','topology','requiredMorphFlags','requiredMaterialFlags'},'unexpected approval schema fields'
 assert re.fullmatch(r'domestic-v[0-9]+(?:-[a-z0-9-]+)?',a['candidateId'])
 for key in ('manifestSHA256','decodedSHA256','packedSHA256'):assert HEX.fullmatch(a[key]),key
 t=a['topology'];assert set(t)=={'vertices','triangles','bones'} and all(type(x) is int and 0<x<=500000 for x in t.values()) and t['bones']>=1
 assert {'exactPawMesh','exactLosslessAssetTransport'}<=set(a['requiredMorphFlags']) and {'ok','sourceUV','oldNativeUVGradeSkipped'}<=set(a['requiredMaterialFlags'])
 assert all(re.fullmatch(r'[a-zA-Z][a-zA-Z0-9]*',x) for x in a['requiredMorphFlags']+a['requiredMaterialFlags'])
 mf=checked_relative(a['manifest'],root,'episodes/ep01/v6/assets/models');loader=checked_relative(a['runtimeLoader'],root,'episodes/ep01/v6/src/vendor')
 assert re.fullmatch(r'cat-short-hair-v\d+-manifest\.json',mf.name) and loader.suffix=='.js'
 version=re.match(r'domestic-v(\d+)',a['candidateId']).group(1);assert mf.name==f'cat-short-hair-v{version}-manifest.json','candidate/model label mismatch'
 assert digest(mf)==a['manifestSHA256'];j=json.loads(mf.read_text());assert j['sha256']==a['decodedSHA256'] and j['packedSha256']==a['packedSHA256'] and j['format']=='ep01-glb-lane-shuffle-gzip-v1' and j['sourceLicense']=='CC0-1.0'
 h=hashlib.sha256();n=0
 for part in j['parts']:
  name=part['file'];assert re.fullmatch(rf'cat-short-hair-v{version}\.glb\.gz\.part\d+',name);q=checked_relative(str(Path(a['manifest']).parent/name),root,'episodes/ep01/v6/assets/models');assert q.stat().st_size==part['bytes'] and digest(q)==part['sha256'];
  with q.open('rb') as f:
   while True:
    b=f.read(1<<20)
    if not b:break
    h.update(b);n+=len(b)
 assert n==j['packedBytes'] and h.hexdigest()==a['packedSHA256'];assert len(j['parts'])>0
 return {**a,'approvalSHA256':approval_hash,'kind':'unique-real-domestic','parts':j['parts'],'runtimeLoaderSHA256':digest(loader)}
def verify_runtime(meta,expected):
 t=expected['topology'];m=meta['morph'];skins=meta['skins'];cm=meta['catMaterial'];resources=meta['resources']
 assert m and all(m.get(k)==v for k,v in [('nativeVertices',t['vertices']),('triangles',t['triangles']),('bones',t['bones'])]) and all(m.get(k) is True for k in expected['requiredMorphFlags']),meta
 assert len(skins)==1 and skins[0]['visible'] and all(skins[0].get(k)==v for k,v in t.items()) and skins[0]['sourcePBR'],meta
 assert all(cm.get(k) is True for k in expected['requiredMaterialFlags']),meta
 assert expected['kind']=='unique-real-domestic' and all(any(x.endswith('/'+part['file']) for x in resources) for part in expected['parts']),meta
 loaded=[x for x in resources if re.search(r'/cat-short-hair-v\d+-manifest\.json$',x)]
 assert loaded and set(loaded)=={'/'+expected['manifest']},loaded
 assert any(x=='/'+expected['runtimeLoader'] for x in resources),('approved loader not actually loaded',expected['runtimeLoader'])
