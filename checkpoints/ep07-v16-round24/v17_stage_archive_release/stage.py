#!/usr/bin/env python3
"""Local-only V17 stage overlay. No GitHub/API, no publication, no GPU.
Never alters base site or source; source order and final raw SHA are recomputed."""
import argparse,ast,hashlib,json,re,urllib.parse,os
from pathlib import Path,PurePosixPath
from collections import Counter
from html.parser import HTMLParser
from PIL import Image
HERE=Path(__file__).resolve().parent
WORK=HERE.parent
DEST='episodes/ep07/v17/'
DEFER=('photo_pbr.js','photo_rock.js','photo_planks.js')
ALIAS={'dock':'dock1_upper','hero':'island1_upper','work':'work1_upper','passenger':'passenger1_upper','waterline':'waterline1_upper','vessel':'vessel-side','terminal':'terminal_1668','corridor':'corridor','cabin':'cabin','keys':'keys','routechart':'routechart'}
LABEL={'dock':'靠泊全景','hero':'海际英雄机位','work':'真实作业区','passenger':'侧舷上下船','waterline':'贴水侧景','vessel':'船体外观','terminal':'归途双闸','corridor':'玻璃走廊','cabin':'独立候验室','keys':'钥匙台','routechart':'航线图'}
def sha(raw):return hashlib.sha256(raw).hexdigest()
def filehash(path):
 with path.open('rb') as f:return hashlib.file_digest(f,'sha256').hexdigest()
def jread(path):return json.loads(path.read_text('utf8'))
def jbody(obj):return (json.dumps(obj,ensure_ascii=False,indent=2)+'\n').encode()
def safe_path(rel):
 p=PurePosixPath(rel)
 if not rel or '\\' in rel or p.is_absolute() or any(x in ('','..','.') for x in p.parts):raise ValueError('unsafe path '+str(rel))
 return p
def pack_names(path):
 tree=ast.parse(path.read_text('utf8'));assign=[x for x in tree.body if isinstance(x,ast.Assign) and any(isinstance(t,ast.Name) and t.id=='names' for t in x.targets)]
 assert len(assign)==1,'unique pack names assignment required'
 names=ast.literal_eval(assign[0].value)
 assert isinstance(names,list) and len(names)==len(set(names)) and all(re.fullmatch(r'[A-Za-z0-9_.-]+\.js',n) for n in names),'unique safe script names'
 assert names[0]=='three.min.js' and names[-1]=='main.js' and set(DEFER)<=set(names)
 assert names.index('materials.js')<names.index('islands.js')<names.index('main.js')
 return names
def compose(shell,parts):
 assert shell.count('<!--SCRIPTS-->')==1
 return shell.replace('<!--SCRIPTS-->','<script>\n'+'\n'.join(parts)+'\n</script>').encode('utf8')
def wrapper(shell,names):
 loader="""<script>/* Photo scripts have no pre-main consumers; load only after actual first-frame presentation. */
window.EP07DeferredPhoto={promise:null,load(){return this.promise??=Promise.all(['photo_pbr.js','photo_rock.js','photo_planks.js'].map(name=>new Promise((resolve,reject)=>{const s=document.createElement('script');s.src='src/'+name;s.async=true;s.onload=resolve;s.onerror=()=>reject(Error('摄影材质资源加载失败：'+name));document.head.append(s)})))}};</script>"""
 blocks=[]
 for n in names:
  if n in DEFER:blocks.append('');continue
  if n=='main.js':blocks.append(loader)
  blocks.append(f'<script src="src/{n}"></script>')
 return shell.replace('<!--SCRIPTS-->','\n'.join(blocks)).encode('utf8')
class Links(HTMLParser):
 def __init__(self):super().__init__();self.urls=[];self.script_src=[]
 def handle_starttag(self,tag,attrs):
  a=dict(attrs)
  for k in ('src','href','poster'):
   if a.get(k):self.urls.append((tag,k,a[k]))
  if tag=='script' and a.get('src'):self.script_src.append(a['src'])
def parse_html(b):
 p=Links();p.feed(b.decode('utf8'));return p

ap=argparse.ArgumentParser(description=__doc__)
ap.add_argument('--source',type=Path,required=True)
ap.add_argument('--base',type=Path,default=WORK/'v16_publish')
ap.add_argument('--out',type=Path,required=True)
ap.add_argument('--raw',type=Path,help='candidate HTML; default source/EP07_镜像群岛_V15_candidate.html')
ap.add_argument('--expected-sha',help='optionally assert current approved SHA; never hardcoded')
ap.add_argument('--light',type=Path,help='actual reviewed lighting module, default source/ep07-lighting-v10.js')
ap.add_argument('--qa',type=Path,help='directory containing complete summary.json + genuine native PNGs; optional draft')
ap.add_argument('--archived-gallery',type=Path,help='round22 actual saved WebP blobs + round21 native hashes; local QA only')
ap.add_argument('--archive-release',action='store_true',help='explicit in-production archival continuity release; fresh core+root+motion+independent approval mandatory')
ap.add_argument('--fresh-cpu-report',type=Path,help='newly re-executed actual recovered-core report with retained log bytes')
ap.add_argument('--motion-report',type=Path,action='append',help='new actual source-bound motion report, retained original native PNGs, may repeat')
ap.add_argument('--archived-cpu',action='store_true',help='verify historical CPU report/digests, original logs may be missing; local QA only')
ap.add_argument('--cpu-report',type=Path,default=WORK/'v17_final_art_cpu/report.json',help='actual local audit report; only sanitized summary is staged')
ap.add_argument('--frontend-report',type=Path,help='actual split/portal runtime review structured record; requires actual artifacts; only sanitized outcomes are staged')
ap.add_argument('--promote-default',action='store_true',help='generate locally staged portal default switch, NOT publish')
ap.add_argument('--qa-root-projection',action='store_true',help='local-only temporary prospective root for browser QA; NO upload list or promotion')
ap.add_argument('--approval',type=Path,help='local independent approval record only for --promote-default')
a=ap.parse_args()
source=a.source.resolve();base=a.base.resolve();out=a.out.resolve();rawpath=(a.raw or source/'EP07_镜像群岛_V15_candidate.html').resolve();light=(a.light or source/'ep07-lighting-v10.js').resolve()
assert source.is_dir() and base.is_dir() and base!=source
assert not (out==base or base.is_relative_to(out) or out.is_relative_to(base) or out==source or out.is_relative_to(source) or source.is_relative_to(out)), 'isolated output directory required'
assert not out.exists() or not any(out.iterdir()),'must stage in empty directory'
assert (base/'episodes/ep07/v16/index.html').is_file() and (base/'episodes/ep02/index.html').is_file()
assert not (base/DEST).exists(),'base already includes V17; choose a verified prior base'
out.mkdir(parents=True,exist_ok=True);overlay=out/'overlay';overlay.mkdir()
written={};checks=[];missing=[]
def put(rel,b):
 p=safe_path(rel);f=overlay/p;assert not f.exists(),f'duplicate write {p}'
 f.parent.mkdir(parents=True,exist_ok=True);f.write_bytes(b);written[str(p)]={'bytes':len(b),'sha256':sha(b)}
def read(rel):
 p=safe_path(rel);f=overlay/p
 if not f.is_file():f=base/p
 if not f.is_file():raise FileNotFoundError(str(p))
 return f.read_bytes()
def exists(rel):
 p=safe_path(rel);return (overlay/p).is_file() or (base/p).is_file()
def checked(label,condition,details=None):
 checks.append({'check':label,'ok':bool(condition),'details':details})
 if not condition:raise AssertionError(label+': '+str(details))
def link(owner,url):
 d=urllib.parse.urlsplit(url)
 if d.scheme or d.netloc or not d.path or d.path.startswith('#'):return
 path=urllib.parse.unquote(d.path)
 if path.startswith('/') or '\\' in path or path.split('/').count('..'):
  missing.append([owner,url,'outside root or unsafe relative'])
  return
 rel=str(PurePosixPath(owner).parent/PurePosixPath(path))
 if rel.endswith('/'):rel+='index.html'
 if not exists(rel):missing.append([owner,url,rel])
def rootlink(url):link('index.html',url)
def json_shots(b):
 s=b.decode();m=re.search(r'window\.OW_THUMBNAILS\s*=\s*(\{.*\})\s*;\s*$',s,re.S)
 assert m,'expected JSON studio-shots';return json.loads(m.group(1))
def walk_strings(obj):
 if isinstance(obj,str):yield obj
 elif isinstance(obj,list):
  for v in obj:yield from walk_strings(v)
 elif isinstance(obj,dict):
  for v in obj.values():yield from walk_strings(v)

try:
 checked('historical archived gallery never substitutes new original PNG bytes',not(a.archived_gallery and a.qa))
 if a.archive_release:
  checked('explicit archived in-production continuity release requires all fresh evidence',a.promote_default and not a.qa_root_projection and bool(a.archived_gallery) and a.archived_cpu and bool(a.fresh_cpu_report) and bool(a.motion_report) and bool(a.frontend_report) and bool(a.approval))
 else:
  checked('archived evidence local QA only without explicit continuity release',not(a.archived_gallery or a.archived_cpu) or a.qa_root_projection and not a.promote_default)
  checked('fresh archival evidence flags only allowed with archive-release',not(a.fresh_cpu_report or a.motion_report))
 checked('QA root projection cannot be approved/published',not(a.qa_root_projection and (a.promote_default or a.approval or a.frontend_report)))
 if a.qa_root_projection:checked('QA projection requires genuine matching gallery',a.qa is not None or a.archived_gallery is not None)
 if a.promote_default:checked('promotion requires final gallery + actual split/portal runtime review + independent approval',(a.qa is not None or a.archive_release and a.archived_gallery is not None) and a.frontend_report is not None and a.approval is not None)
 names=pack_names(source/'pack.py')
 for n in names+['shell.html','pack.py']:assert (source/n).is_file(),n
 shell=(source/'shell.html').read_text('utf8')
 raw=rawpath.read_bytes();rawsha=sha(raw);lightbytes=light.read_bytes();lightsha=sha(lightbytes)
 checked('raw exact from CURRENT shell and ordered scripts',compose(shell,[(source/n).read_text('utf8') for n in names])==raw,rawsha)
 if a.expected_sha:checked('explicit expected SHA',rawsha==a.expected_sha,a.expected_sha)
 # Required new runtime dependency must exist and run before island builder.
 if 'EP07BedrockCut' in (source/'islands.js').read_text('utf8'):
  checked('terrain_clip before islands in actual pack order','terrain_clip.js' in names and names.index('terrain_clip.js')<names.index('islands.js'),names.index('terrain_clip.js'))
  checked('actual shoreline consumer present','ep07WaterlineEdges' in (source/'water.js').read_text('utf8'))
 # Reproduce prior published split wrapper exactly, before using same audited recipe.
 oldnames=pack_names(base/'episodes/ep07/v16/src/pack.py')
 oldshell=(base/'episodes/ep07/v16/src/shell.html').read_text('utf8')
 oldwrap=wrapper(oldshell,oldnames)
 checked('published V16 split wrapper recipe byte exact',oldwrap==(base/'episodes/ep07/v16/index.html').read_bytes(),sha(oldwrap))
 wrap=wrapper(shell,names);wsha=sha(wrap)
 parsed=parse_html(wrap)
 checked('live split order equals pack minus ONLY approved deferred photography scripts',parsed.script_src==['src/'+n for n in names if n not in DEFER],parsed.script_src)
 checked('deferred loader appears immediately before main',wrap.index(b'window.EP07DeferredPhoto')<wrap.index(b'<script src="src/main.js">') and wrap.count(b'window.EP07DeferredPhoto=')==1)
 for n in names+['shell.html','pack.py']:put(DEST+'src/'+n,(source/n).read_bytes())
 put(DEST+'index.html',wrap)
 put('tools/ep07-lighting-v17.js',lightbytes)
 gallery={};summary=None;alias_images={};archive_provenance=None
 if a.qa:
  qa=a.qa.resolve();summary=jread(qa/'summary.json')
  checked('actual reviewed source and light SHA',summary.get('sha256',summary.get('raw'))==rawsha and summary.get('lightSHA')==lightsha)
  checked('actual gallery complete and no errors',isinstance(summary.get('shots'),dict) and len(summary['shots'])>0 and summary.get('errors')==[] and summary.get('httpErrors')==[])
  for n,v in summary['shots'].items():
   assert re.fullmatch(r'[A-Za-z0-9_-]+',n) and isinstance(v,dict)
   png=qa/(n+'.png');assert png.is_file(),png
   im=Image.open(png).convert('RGB');checked('actual native image size '+n,list(im.size)==v['pixels'],v['pixels'])
   assert isinstance(v.get('pose'),list) and len(v['pose'])==3 and isinstance(v.get('fov'),(int,float))
   import io
   def encode(q,quality):
    stream=io.BytesIO();q.save(stream,'WEBP',quality=quality);return stream.getvalue()
   full=DEST+'evidence/'+n+'.webp';thumb=DEST+'evidence/'+n+'-thumb.webp';small=im.copy();small.thumbnail((320,200));put(full,encode(im,91));put(thumb,encode(small,81))
   # Only numeric station and physical view side, never raw rule truth/answers.
   shot_station=v.get('truth',{}).get('station');assert isinstance(shot_station,int) and 1<=shot_station<=6
   shot_mode='lower' if v['pose'][1]<0 else 'upper'
   expected=re.fullmatch(r'(?:island|work|dock|passenger|waterline)([1-6])_(upper|lower)',n)
   if expected:checked('actual station and gravity side '+n,shot_station==int(expected[1]) and shot_mode==expected[2])
   gallery[n]={'nativePixels':list(im.size),'pose':v['pose'],'fov':v['fov'],'station':shot_station,'mode':shot_mode,'sha256PNG':filehash(png),'preview':full,'thumb':thumb,'thumbPixels':list(small.size)}
 elif a.archived_gallery:
  from archived_evidence import archive_gallery
  gallery,summary,archive_provenance=archive_gallery(a.archived_gallery,source,rawsha,lightsha,wsha,names,DEST,put,checked)
 if a.qa or a.archived_gallery:
  required=[f'{k}{i}_{face}' for i in range(1,7) for face in ['upper','lower'] for k in ['island','work']]
  checked('all 12 actual hero+work pairs present',all(n in gallery for n in required),[n for n in required if n not in gallery])
  put(DEST+'evidence/review-render-summary.json',jbody({'sourceSHA256':rawsha,'lightSHA':lightsha,'shots':gallery,'errors':[],'httpErrors':[],'archiveProvenance':archive_provenance,'notes':'archived exact WebP derivatives; historical original PNG SHA only; no recovered original PNG bytes' if archive_provenance else 'actual gallery source SHA verified; image conversion only, no claim of hardware FPS or full gameplay'}))
  for key,n in ALIAS.items():
   if n not in gallery:continue
   d=gallery[n];full=DEST+'evidence/'+key+'.webp';thumb=DEST+'evidence/'+key+'-thumb.webp'
   # Preserve the original actual gallery name, even when the portal alias matches
   # a different native shot (e.g. vessel vs vessel-side). Point at the exact
   # reviewed target instead of overwriting/duplicating the other shot.
   if full!=d['preview']:
    if full in written or thumb in written:full,thumb=d['preview'],d['thumb']
    else:put(full,read(d['preview']));put(thumb,read(d['thumb']))
   alias_images[key]={**d,'preview':full,'thumb':thumb}
 # Produce a strictly whitelisted public CPU summary from actual local exit
 # evidence. Never copy raw logs, route answers, private attachments, local
 # paths or diagnostic/character/state dumps. Source must match exactly.
 from public_acceptance import cpu_public,frontend_public,render_public,readme_public,ROOT_FILES,gallery_binding,binding_digest
 if a.archived_cpu:
  from archived_evidence import archived_cpu
  cpu=archived_cpu(a.cpu_report,rawsha)
 else:cpu=cpu_public(a.cpu_report,rawsha)
 checked('same-source actual CPU and physical route report verified',cpu['sourceSHA256']==rawsha and cpu['processes']['passed']==24)
 front=frontend_public(a.frontend_report,rawsha,wsha,lightsha) if a.frontend_report else None
 if a.promote_default:checked('actual frontend release checks all present, passed, and bound to source/split wrapper',front is not None and front['allRequiredPassed'])
 freshcore=None;freshmotion=None
 if a.archive_release:
  from fresh_release import cpu_fresh,motion_fresh
  freshcore=cpu_fresh(a.fresh_cpu_report,rawsha);freshmotion=motion_fresh(a.motion_report,rawsha,lightsha)
  checked('fresh actual core CPU and actual motion evidence complete',freshcore['passedProcesses']==3 and any(q['actualAdjacentMainSubmissions'] for q in freshmotion['items']) and any(q['actualCrossesWaterPlane']for q in freshmotion['items']))
 accept={'sourceSHA256':rawsha,'wrapperSHA256':wsha,'lightSHA256':lightsha,'stageOnly':True,'cpu':cpu,'gpuGallery':render_public(gallery),'frontend':front,'status':'在制美术勘景；不是正式完整玩法验收','windowsHardware':'未提供独立Windows硬件验收数据，不给出分数或FPS','formallyIntegrated':'本版没有整合仍独立的K2/K5新证据机关及K6正式新机制；不得据此宣称正式完整版'}
 if archive_provenance:accept['gpuGallery']={**accept['gpuGallery'],'status':'archived_webp_only','archiveProvenance':archive_provenance,'note':'历史实际56张原PNG的SHA保留、原PNG已遗失，112个原WebP衍生文件按Git blob哈希验证；未重新生成、未把WebP当原PNG。'}
 if a.archive_release:accept['freshCoreCPU']=freshcore;accept['freshMotion']=freshmotion;accept['archiveContinuityRelease']=True
 put(DEST+'evidence/acceptance-summary.json',jbody(accept))
 status='review staging; actual gallery not supplied' if not gallery else 'actual matching gallery staged; independent acceptance still required'
 readme=readme_public(accept)
 if a.archived_cpu:readme=readme.replace('同源冻结源码重新执行24项独立测试进程，24/24通过；原15项均重新执行。','重置前同源冻结源码实际执行24项独立测试进程，24/24通过；现在仅核验历史报告与SHA，逐项原日志未全部恢复，未在新环境重新执行。')
 if archive_provenance:readme+='\n恢复说明：历史56张原生PNG已丢失，原PNG SHA-256记录保留；112个真实原WebP衍生文件已逐个按Git blob验证，未重新编码，未把WebP冒充原生PNG。' + ('此次仅本地实际门户测试，不能作为发布门禁。' if not a.archive_release else '此次归档延续仅限在制美术勘景，结合新真实CPU核心、实际根前端和真实运动验收；不宣称原24项日志仍可本地重算。')+'\n'
 if a.archive_release:readme+='\n新环境已经真实重新执行3项CPU核心进程，3/3通过（原规则29/29、原真实步行26/26、6人终局与5人负例）。历史其他CPU项没有声称重跑。实际根门户10项重新执行通过，另提供真实相邻主渲染帧和跨实际水面证据的摘要与文件SHA；像素差不是无闪烁认证。独立审查同意仅作为在制勘景。\n'
 put(DEST+'README.md',readme.encode('utf8'))
 # Optional local default promotion ONLY after same-source gallery and explicit
 # independent reviewer approval. Never pushes, never modifies prior site.
 if a.promote_default or a.qa_root_projection:
  if a.promote_default:
   checked('approval record required',a.approval is not None and bool(gallery) and bool(summary))
   approve=jread(a.approval)
   checked('same-source explicit release gate',approve.get('approved') is True and approve.get('sourceSHA256')==rawsha and approve.get('lightSHA256')==lightsha and approve.get('scope')=='local-stage-only' and bool(approve.get('reviewer')))
  else:checked('local test projection needs complete same-source actual gallery',bool(gallery) and bool(summary))
  checked('all reviewed portal camera aliases available',set(alias_images)==set(ALIAS),list(alias_images))
  data=json_shots(read('tools/studio-shots.js'));prior=data['ep07'];entries=[];cams={}
  for key,d in alias_images.items():
   cams[key]=d['thumb'];entries.append(dict(id=key,label=LABEL[key],url=d['thumb'],state='current',version='V17',group='当前实际实景',source='V17同源实际WebGL勘景；独立审核以验收记录为准',width=d['thumbPixels'][0],height=d['thumbPixels'][1],camera=key,mode=d['mode'],station=d['station'],preview=d['preview'],previewWidth=d['nativePixels'][0],previewHeight=d['nativePixels'][1]))
  ss={};sh={};sw={}
  for i in range(1,7):
   for face in ['upper','lower']:
    key=f'{i}:{face}';st={k:gallery[n]['thumb'] for k,prefix in [('hero','island'),('work','work'),('dock','dock'),('passenger','passenger'),('waterline','waterline')] if (n:=f'{prefix}{i}_{face}') in gallery};ss[key]=st;sh[key]=st['hero'];sw[key]=st['work']
  poster=entries[0];assert poster['id']=='dock'
  data['ep07']={'stationHeroes':sh,'stationWorks':sw,'stationShots':ss,'poster':poster['preview'],'posterCamera':poster['id'],'posterWidth':poster['previewWidth'],'posterHeight':poster['previewHeight'],'cameras':cams,'entries':entries,'historyEntries':[{**x,'state':'history'} for x in prior.get('entries',[])]+prior.get('historyEntries',[]),'historyCameras':prior.get('historyCameras',{})}
  put('tools/studio-shots.js',('/* Actual rendered snapshots only. */\nwindow.OW_THUMBNAILS='+json.dumps(data,ensure_ascii=False,separators=(',',':'))+';\n').encode())
  catalog=read('scene-catalog.js').decode();lines=catalog.splitlines(keepends=True);targetlines=[i for i,l in enumerate(lines) if 'id:"ep07"' in l]
  assert len(targetlines)==1
  i=targetlines[0];old=lines[i];assert 'episodes/ep07/v16/' in old
  lines[i]=re.sub(r'version:"[^"]+"','version:"V17 · 实体双面地编精修（在制）"',old.replace('episodes/ep07/v16/',DEST))
  put('scene-catalog.js',''.join(lines).encode())
  # Portal code unchanged: only cache-busting identifiers and exact light script.
  idx=read('index.html').decode();checked('existing published lighting selector','tools/ep07-lighting-v16.js' in idx)
  idx=idx.replace('tools/ep07-lighting-v16.js','tools/ep07-lighting-v17.js').replace('ep07-v16-20261228','ep07-v17-'+rawsha[:10]).replace('light-v16-20261228','light-v17-'+rawsha[:10])
  put('index.html',idx.encode())
  md=read('README.md').decode();old='[EP07 镜像群岛 V16 在制](episodes/ep07/v16/index.html)：[V16 模块源码](episodes/ep07/v16/src/)'
  assert old in md
  put('README.md',md.replace(old,'[EP07 镜像群岛 V17 勘景](episodes/ep07/v17/index.html)：[V17 模块源码](episodes/ep07/v17/src/) · [V16 历史](episodes/ep07/v16/index.html)',1).encode())
  registry=read('docs/scene-registry.md').decode()
  marker='V16 在制（实体工位、镜窗、渲染与门户复审）'
  checked('scene registry historical marker found',registry.count(marker)==1)
  put('docs/scene-registry.md',registry.replace(marker,'V17 在制（实体双面地编精修及同源勘景验收）',1).encode())
 # Root files/gallery must match actual browser review, not just raw scene SHA.
 root_binding=None
 if a.promote_default or a.qa_root_projection:
  rootfiles={n:sha(read(n)) for n in ROOT_FILES};galbind=gallery_binding(written);root_binding={'rootFilesSHA256':rootfiles,'galleryAssetsSHA256':galbind,'rootBindingSHA256':binding_digest(rootfiles,galbind)}
  if a.promote_default:
   checked('actual frontend exact root files and gallery content unchanged',front['rootFilesSHA256']==rootfiles and front['galleryAssetsSHA256']==galbind and front['rootBindingSHA256']==root_binding['rootBindingSHA256'])
   checked('independent approval binds exact root/gallery identity',approve.get('rootBindingSHA256')==root_binding['rootBindingSHA256'],root_binding['rootBindingSHA256'])
   if a.archive_release:
    checked('independent reviewer binds fresh core/motion and historical archive limitation',approve.get('archiveReleaseScope')=='in-production-archive-plus-fresh-actual-retest' and approve.get('freshCPUBindingSHA256')==freshcore['freshCPUBindingSHA256'] and approve.get('freshMotionBindingSHA256')==freshmotion['freshMotionBindingSHA256'] and approve.get('acknowledgesOriginalPNGLoss') is True and approve.get('acknowledgesHistoricalCPULogLoss') is True and approve.get('motionFramesVisuallyReviewed') is True)

 # Manifest preserves ALL prior records byte values; appends new composed+direct.
 items=jread(base/'docs/asset-manifest.json');olditems=list(items)
 checked('unique original asset-manifest paths',len({x['path'] for x in items})==len(items))
 prior16=[x for x in items if x['path'].startswith('episodes/ep07/v16/')]
 for x in prior16:
  t=x['storage']
  if t['kind']=='direct':
   q=base/t['path'];assert q.is_file() and q.stat().st_size==x['bytes'] and filehash(q)==x['sha256'],x['path']
  elif t['kind']=='source-composed':
   q=compose((base/t['shell']).read_text('utf8'),[(base/n).read_text('utf8') for n in t['scripts']]);assert len(q)==x['bytes'] and sha(q)==x['sha256'] and filehash(base/t['entrypoint'])==t['wrapper_sha256'],x['path']
  else:raise AssertionError('unexpected V16 storage '+t['kind'])
 checked('all previously published V16 raw/composed/direct entries verified',bool(prior16),len(prior16))
 indexentry={'path':DEST+'index.html','bytes':len(raw),'sha256':rawsha,'origin':'V17 current-source verified staging','role':'reproducible single-file source','storage':{'kind':'source-composed','shell':DEST+'src/shell.html','scripts':[DEST+'src/'+n for n in names],'entrypoint':DEST+'index.html','wrapper_sha256':wsha}}
 items.append(indexentry)
 for n,v in sorted(written.items()):
  if n==DEST+'index.html' or (not n.startswith(DEST) and n!='tools/ep07-lighting-v17.js'):continue
  items.append({'path':n,**v,'origin':'EP07 V17 stage','role':'source or matching actual review evidence','storage':{'kind':'direct','path':n}})
 checked('all historical manifest records preserved, all new records unique',items[:len(olditems)]==olditems and len({x['path'] for x in items})==len(items))
 put('docs/asset-manifest.json',jbody(items))
 sums=read('docs/SHA256SUMS').decode();newitems=items[len(olditems):];put('docs/SHA256SUMS',(sums.rstrip('\n')+'\n'+'\n'.join(x['sha256']+'  '+x['path'] for x in newitems)+'\n').encode())
 # Resolver validates local overlay + unchanged V16 base. No HTTP or network required.
 for x in items:
  t=x['storage']
  for p in [t.get('entrypoint'),t.get('shell'),t.get('path'),*(t.get('scripts') or []),*(t.get('parts') or [])]:
   if p and not exists(p):missing.append(['manifest',x['path'],p])
 for x in newitems:
  if x['storage']['kind']=='direct':checked('new direct asset hash '+x['path'],sha(read(x['path']))==x['sha256'])
  else:
   t=x['storage'];b=compose(read(t['shell']).decode(),[read(n).decode() for n in t['scripts']]);checked('source-composed staged restore exact raw bytes',sha(b)==x['sha256'] and len(b)==x['bytes']);checked('separate split wrapper digest exact',sha(read(t['entrypoint']))==t['wrapper_sha256'])
 for owner in [DEST+'index.html','index.html']:
  for tag,k,u in parse_html(read(owner)).urls:link(owner,u)
 for n in DEFER:checked('dynamic deferred file '+n,exists(DEST+'src/'+n))
 for u in re.findall(r'(?:src|thumbnail|poster):"([^"]+)"',read('scene-catalog.js').decode()):rootlink(u)
 for u in walk_strings(json_shots(read('tools/studio-shots.js'))):
  if u.startswith(('assets/','episodes/','tools/')):rootlink(u)
 checked('static local script/portal/catalog/image paths, no missing resources',not missing,missing)
 protected=[n for n in written if n.startswith('episodes/ep02/') or n.startswith('assets/') or (n.startswith('episodes/ep07/') and not n.startswith(DEST))]
 checked('no historical / EP02 / asset modifications in overlay',not protected,protected)
 if not a.promote_default and not a.qa_root_projection:checked('V16 remains default, no root switch included',not set(written)&{'index.html','scene-catalog.js','tools/studio-shots.js','README.md'})
 stage_report={'sourceSHA256':rawsha,'wrapperSHA256':wsha,'lightSHA256':lightsha,'sourceScripts':names,'deferred':DEFER,'status':status,'rootDefaultSwitchStaged':a.promote_default,'qaRootProjection':a.qa_root_projection,'rootBinding':root_binding,'archivedGallery':archive_provenance,'archivedCPU':a.archived_cpu,'archiveContinuityRelease':a.archive_release,'freshCoreCPU':freshcore,'freshMotion':freshmotion,'published':False,'runtime404NotTested':front is None,'publicAcceptance':{'cpuActual':True,'gpuGallerySupplied':bool(gallery),'frontendActual':front is not None},'baseManifestRecords':len(olditems),'appendedRecords':len(newitems),'files':written,'checks':checks}
 (out/'stage-report.json').write_bytes(jbody(stage_report))
 if a.qa_root_projection:(out/'QA_ONLY_DO_NOT_UPLOAD.txt').write_text('Local prospective root for browser tests only. Not approved release. No upload list. Use a fresh approved stage after actual QA.\n')
 else:(out/'upload-files.json').write_bytes(jbody(sorted(written)))
 print('STAGED LOCAL ONLY',rawsha,'files',len(written),'defaultSwitch',a.promote_default,'STATIC 404 missing',len(missing),flush=True)
except Exception as exc:
 (out/'failed-stage.json').write_bytes(jbody({'failure':str(exc),'checks':checks,'missing':missing,'written':written,'published':False}))
 raise
