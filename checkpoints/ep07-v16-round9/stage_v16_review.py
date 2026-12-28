from pathlib import Path
from PIL import Image
import json,hashlib,ast,re,shutil,sys
root=Path(__file__).resolve().parents[1];work=root/'ep07_next';pub=work/'v16_publish';src=work/'v16_next_review_source';qa=work/'qa-v16-auto1280';site=work/'v16_portal_site';dst=pub/'episodes/ep07/v16';files=[]
sha=lambda b:hashlib.sha256(b).hexdigest();expected='6cfca61dc16550a8b3f1e4b2fd899fc14dac7d45b9f1ca759496113e4d55d3a4'
assert (qa/'summary.json').exists(),'No final native gallery yet';summary=json.loads((qa/'summary.json').read_text());assert len(summary['shots'])==51 and summary['sha256']==expected and not summary['errors'] and not summary['httpErrors']
raw=(src/'EP07_镜像群岛_V15_candidate.html').read_bytes();assert sha(raw)==expected
if not pub.exists():shutil.copytree(root/'publish',pub)
assert (pub/'episodes/ep07/v15/index.html').exists();assert not dst.exists(),'Prevent duplicate stale staging';dst.mkdir(parents=True)
def rel(p):return str(p.relative_to(pub))
def put(p,b):p.parent.mkdir(parents=True,exist_ok=True);p.write_bytes(b);files.append(rel(p))
def txt(p,s):put(p,s.encode())
def copy(a,b):put(b,a.read_bytes())
def jout(p,o):txt(p,json.dumps(o,ensure_ascii=False,indent=2)+'\n')
names=ast.literal_eval(re.search(r'^names=(\[.*\])',(src/'pack.py').read_text(),re.M).group(1));scripts=[rel(dst/'src'/n) for n in names]
for n in names+['shell.html','pack.py']:copy(src/n,dst/'src'/n)
shell=(src/'shell.html').read_text();assert sha(shell.replace('<!--SCRIPTS-->','<script>\n'+'\n'.join((src/n).read_text() for n in names)+'\n</script>').encode())==expected
entry=(site/'episodes/ep07/v15/index.html').read_bytes();assert b'EP07DeferredPhoto' in entry;put(dst/'index.html',entry)
def webp(name,alias=None):
 f=qa/(name+'.png');assert f.exists(),name;im=Image.open(f).convert('RGB');assert im.size==(1280,800);alias=alias or name
 full=dst/'evidence'/(alias+'.webp');full.parent.mkdir(parents=True,exist_ok=True);im.save(full,'WEBP',quality=91);files.append(rel(full));thumb=dst/'evidence'/(alias+'-thumb.webp');small=im.copy();small.thumbnail((320,200));small.save(thumb,'WEBP',quality=81);files.append(rel(thumb));return rel(full),rel(thumb),im.width,im.height,small.width,small.height
allshots={n:webp(n) for n in summary['shots']}
aliases={'dock':'dock1_upper','hero':'island1_upper','work':'work1_upper','passenger':'passenger1_upper','waterline':'waterline1_upper','vessel':'vessel-side','terminal':'terminal_1668','corridor':'corridor','cabin':'cabin','keys':'keys','routechart':'routechart'}
labels={'dock':'靠泊全景','hero':'海际英雄机位','work':'真实作业区','passenger':'侧舷上下船','waterline':'贴水侧景','vessel':'船体外观','terminal':'归途双闸','corridor':'玻璃走廊','cabin':'独立候验室','keys':'钥匙台','routechart':'航线图'}
entries=[];cams={}
for key,n in aliases.items():
 full,thumb,w,h,tw,th=webp(n,key);cams[key]=thumb;entries.append(dict(id=key,label=labels[key],url=thumb,state='current',version='V16',group='当前实际实景',source='V16同源实际WebGL原生1280×800；在制勘景，非正式完整游戏',width=tw,height=th,camera=key,mode='upper',station=1,preview=full,previewWidth=w,previewHeight=h))
stShots={};stHeroes={};stWorks={}
for i in range(1,7):
 for face in ['upper','lower']:
  key=f'{i}:{face}';v={}
  for cam,prefix in [('hero','island'),('dock','dock'),('work','work'),('passenger','passenger'),('waterline','waterline')]:
   name=f'{prefix}{i}_{face}';
   if name in allshots:v[cam]=allshots[name][1]
  assert 'hero' in v and 'work' in v
  stShots[key]=v;stHeroes[key]=v['hero'];stWorks[key]=v['work']
meta=pub/'tools/studio-shots.js';old=meta.read_text();data=json.loads(old[old.index('window.OW_THUMBNAILS=')+21:].strip().rstrip(';'));prior=data['ep07'];historyEntries=[{**x,'state':'history'} for x in prior.get('entries',[])]+prior.get('historyEntries',[]);poster=entries[0]
data['ep07']=dict(stationHeroes=stHeroes,stationWorks=stWorks,stationShots=stShots,poster=poster['preview'],posterCamera=poster['id'],posterWidth=poster['previewWidth'],posterHeight=poster['previewHeight'],cameras=cams,entries=entries,historyEntries=historyEntries,historyCameras=prior.get('historyCameras',{}));txt(meta,'/* Actual rendered snapshots only. */\nwindow.OW_THUMBNAILS='+json.dumps(data,ensure_ascii=False,separators=(',',':'))+';\n')
p=pub/'scene-catalog.js';s=p.read_text().replace('V15 · 全岛精修在制版','V16 · 实体工位及镜面勘景精修').replace('episodes/ep07/v15/','episodes/ep07/v16/').replace('双面地编、真实设备与通行精修的在制版本；六岛正式物证视线与跨站连续演员尚未验证。','实际双面地编、设备、人物与门户精修在制；独立完整正式换层和物证仍在开发。');txt(p,s)
for n in ['index.html','portal.js','portal.css','portal-capture.js','tools/studio-bridge.js']:
 s=(site/n).read_text().replace('ep07-v15-20261228','ep07-v16-20261228').replace('tools/ep07-lighting-v15.js','tools/ep07-lighting-v16.js');txt(pub/n,s)
copy(src/'ep07-lighting-v10.js',pub/'tools/ep07-lighting-v16.js')
# Actual same-source shot evidence, no private debug/answer data in public metadata.
jout(dst/'evidence/review-render-summary.json',{'sourceSHA256':expected,'lightSHA':summary['lightSHA'],'shots':{n:{'nativePixels':v['pixels'],'pose':v['pose'],'fov':v['fov'],'sha256PNG':sha((qa/(n+'.png')).read_bytes())} for n,v in summary['shots'].items()},'errors':[],'httpErrors':[],'notes':'native auto-quality software WebGL captures at 1280x800; not a Windows performance benchmark'})
# The portal/CPU exact final-source QA reports must be added after actual checks before publication.
copy(work/'v16_public_review_draft.md',dst/'README.md');copy(work/'v16_public_cpu.json',dst/'evidence/cpu-validation.json')
p=pub/'docs/asset-manifest.json';items=json.loads(p.read_text());items=[x for x in items if not x['path'].startswith('episodes/ep07/v16/')];items.append(dict(path=rel(dst/'index.html'),bytes=len(raw),sha256=sha(raw),origin='V16 actual visual review candidate',role='reproducible single-file source',storage=dict(kind='source-composed',shell=rel(dst/'src/shell.html'),scripts=scripts,entrypoint=rel(dst/'index.html'),wrapper_sha256=sha(entry))))
for n in sorted(set(files)):
 if n.startswith('episodes/ep07/v16/') and n!=rel(dst/'index.html'):
  b=(pub/n).read_bytes();items.append(dict(path=n,bytes=len(b),sha256=sha(b),origin='EP07 V16',role='source or actual WebGL evidence',storage=dict(kind='direct',path=n)))
jout(p,items);p=pub/'docs/SHA256SUMS';s='\n'.join(x for x in p.read_text().splitlines() if 'episodes/ep07/v16/' not in x)+'\n'+'\n'.join(f"{a['sha256']}  {a['path']}" for a in items if a['path'].startswith('episodes/ep07/v16/'))+'\n';txt(p,s)
p=pub/'README.md';s=p.read_text().replace('[EP07 镜像群岛 V15 在制](episodes/ep07/v15/index.html)：[V15 模块源码](episodes/ep07/v15/src/)','[EP07 镜像群岛 V16 在制](episodes/ep07/v16/index.html)：[V16 模块源码](episodes/ep07/v16/src/) · [V15 历史](episodes/ep07/v15/index.html)');txt(p,s)
p=pub/'docs/scene-registry.md';s=p.read_text().replace('V15 在制（实际双面功能地编与真实景物复审）','V16 在制（实体工位、镜窗、渲染与门户复审）');txt(p,s)
(work/'v16_publish_files.json').write_text(json.dumps(sorted(set(files))));print('staged local only',len(set(files)),expected,len(summary['shots']))
