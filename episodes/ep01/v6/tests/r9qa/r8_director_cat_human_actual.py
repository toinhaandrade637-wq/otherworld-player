"""Actual production portal director seek, rendered mesh audit, no native
fixture or controller scoring. All indexed cat triangles tested at finite
sampled frames; sampled human vertex containment, NOT continuous collision."""
import json,hashlib,os,sys,base64
from pathlib import Path
from playwright.sync_api import sync_playwright
from r8_cat_approval import verify_runtime
from r8_evidence_io import init_journal,append_rows,gzip_witness,ResourceGuard
P=Path(__file__).parent
root=os.getenv('EP01_ROOT','http://127.0.0.1:8799');out=Path(os.environ['EP01_OUT']);out.mkdir(exist_ok=False,parents=True)
manifest=Path(os.environ['EP01_R8_MANIFEST']);sha=hashlib.sha256(manifest.read_bytes()).hexdigest();assert sha==os.environ['EP01_R8_EXPECT_MANIFEST_SHA'];j=json.loads(manifest.read_text());assert j['candidate']=='R8-final-frozen' and j['profile']=='R14+R9+approved-domestic' and j['qaQuery']=='qa=1'
src=(P/'r8_cat_human_actual_audit.js').read_text();auditSHA=hashlib.sha256(src.encode()).hexdigest();critical=P/'cat-human-critical-times.txt'
walktimes=P/'cat-human-whole-walk-times.txt'
times=set(float(x) for x in critical.read_text().strip().split(','));times.update(float(x) for x in walktimes.read_text().strip().split(','))
for center in [52,73,88,95,100,110,118,126,144,280,300,310,320,330,380,395,403,407,409,476,478.5,480,481.4,495,535,536,1145.6,1146,1150,1153,1156,1158,1160,1167,1370,1390,1405,1410,1608,1611,1613,1618,1626]:
    times.update(center+i*.075 for i in range(-2,3))
times.update(range(0,1801,5));times.update([-11,87.925,403,403.075,1800])
journal=out/'actual-director-cat-human.ndjson.gz';init_journal(journal);guard=ResourceGuard(out);guard.check()
proof={'scope':'actual ordinary production portal, finite director time samples; all approved current domestic indexed skin triangles and actual visible human triangles; sampled vertex containment only, tangency separately noted, no claim continuous flawless motion','sourceManifestSHA256':sha,'auditSHA256':auditSHA,'criticalTimeFileSHA256':hashlib.sha256(critical.read_bytes()).hexdigest(),'wholeWalkTimeFileSHA256':hashlib.sha256(walktimes.read_bytes()).hexdigest(),'catApprovalSHA256':j['expectedCat']['approvalSHA256'],'catDecodedSHA256':j['expectedCat']['decodedSHA256'],'status':'RUNNING','errors':[],'violations':[],'samples':0,'sampleTimes':[],'nearActorRows':0,'ambiguousParity':0}
def write():
    proof['journal']=gzip_witness(journal);(out/'summary.json').write_text(json.dumps(proof,ensure_ascii=False,indent=2))
with sync_playwright() as pw:
    opts={'headless':True,'args':['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']}
    if os.getenv('CHROMIUM'):opts['executable_path']=os.environ['CHROMIUM']
    b=pw.chromium.launch(**opts);p=b.new_page(viewport={'width':640,'height':360});p.on('pageerror',lambda e:proof['errors'].append(str(e)))
    p.on('console',lambda m:proof['errors'].append(m.text) if m.type=='error' and any(k in m.text.lower() for k in ('shader','webglprogram','gl_invalid')) else None)
    p.add_init_script('performance.setResourceTimingBufferSize(2000);window.requestAnimationFrame=()=>0;window.cancelAnimationFrame=()=>{};')
    try:
        p.goto(root+'/#ep01',wait_until='domcontentloaded');p.wait_for_function("()=>[...document.querySelectorAll('iframe')].some(f=>{try{return f.contentWindow.EP01?.ready}catch{return false}})",timeout=180000,polling=100)
        f=next(fr for fr in p.frames if '/episodes/ep01/v6/index.html' in fr.url)
        meta=f.evaluate("""()=>{let skins=[];EP01.world.hooks.catRig.group.traverse(o=>{if(o.isSkinnedMesh){let visible=true;for(let p=o;p;p=p.parent)if(!p.visible)visible=false;skins.push({visible,vertices:o.geometry.attributes.position.count,triangles:o.geometry.index.count/3,bones:o.skeleton.bones.length,sourcePBR:[].concat(o.material).every(m=>!!m.map&&!!m.normalMap)})}});return{morph:EP01.catMorph,catMaterial:EP01.catMaterial,skins,resources:performance.getEntriesByType('resource').map(x=>new URL(x.name).pathname),beats:EP01.story.beats.map(b=>({start:b.start,end:b.end})),liveMarks:!!EP01Story.liveAt,returnFit:!!EP01.story.view.returnFit}}""")
        expectedCat=j['expectedCat'];verify_runtime(meta,expectedCat);assert meta['liveMarks'] and meta['returnFit'],meta
        proof['ordinaryPortalDefault']=meta
        expected=[{k:x[k] for k in ('path','sha256','bytes')} for x in j['sources'] if x.get('runtimeWitness')]
        c=j['expectedCat'];assetpaths=[c['manifest'],*(str(Path(c['manifest']).parent/x['file']) for x in c['parts'])]
        expected += [{k:x[k] for k in ('path','sha256','bytes')} for x in j['assets'] if x['path'] in assetpaths]
        witness=f.evaluate("""async rows=>Promise.all(rows.map(async x=>{let r=await fetch('/'+x.path);if(!r.ok)throw Error(x.path);let a=await r.arrayBuffer();return{path:x.path,bytes:a.byteLength,sha256:[...new Uint8Array(await crypto.subtle.digest('SHA-256',a))].map(x=>x.toString(16).padStart(2,'0')).join('')}}))""",expected)
        assert expected==witness;proof['actualServedSourceAndCatAssets']=witness
        for beat in meta['beats']:
            for t in (beat['start'],beat['end']):
                if t is not None:times.update((t-.075,t,t+.075))
        times=sorted(set(round(x,6) for x in times if -11<=x<=1800));proof['requiredTimes']=times;write()
        for i,t in enumerate(times):
            q=f.evaluate("""({src,t,expected})=>{if(!EP01.invoke('ep01:story:seek',t))throw Error('public seek refused');let a=(new Function('return ('+src+')'))()({T:THREE,V:EP01.story.view,root:EP01.world.root,D:EP01Story,expected});return a(t)}""",{'src':src,'t':t,'expected':expectedCat})
            assert q['t']==t and q['allSkinVertices']==expectedCat['topology']['vertices'] and q['allIndexedSkinTriangles']==expectedCat['topology']['triangles'] and q['catApprovalSHA256']==expectedCat['approvalSHA256'] and q['catDecodedSHA256']==expectedCat['decodedSHA256'] and len(q['actors'])==6,q
            append_rows(journal,[{'sourceManifestSHA256':sha,'directorOrdinal':i+1,**q}])
            proof['samples']+=1;proof['sampleTimes'].append(t)
            for z in q['actors']:
                proof['nearActorRows']+=int(z['actorTriangles']>0);c=z.get('containment') or {}
                proof['ambiguousParity']+=c.get('ambiguousParity',0)
                if z['properSurfaceCrossings'] or c.get('insideActualVertices') or c.get('ambiguousParity'):
                    row={'t':t,'id':z['id'],'crossings':z['properSurfaceCrossings'],'first':z['first'],'containment':c};proof['violations'].append(row)
            if proof['violations'] and proof['violations'][-1]['t']==t:
                if len([x for x in out.glob('actual-failure-*.png')])<16:
                    img=f.evaluate("()=>EP01.capture()");(out/f'actual-failure-{i+1:04d}.png').write_bytes(base64.b64decode(img.split(',')[1]))
            if i%20==0:write();guard.check()
        proof['status']='PASS_SAMPLED_ONLY' if not proof['errors'] and not proof['violations'] and proof['nearActorRows']>0 and proof['sampleTimes']==proof['requiredTimes'] else 'NOT_CERTIFIED'
        write();assert proof['status']=='PASS_SAMPLED_ONLY',proof['violations'][:5]
    except Exception as e:
        proof['status']='NOT_CERTIFIED';proof['terminalError']=str(e);write();raise
    finally:
        write();b.close()
