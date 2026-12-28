"""Sanitize the exact independently executed local CPU audit for a public repo.
No raw logs, route answers, private source docs, local absolute paths or timings
published. All supplied evidence is validated locally; no browser/GPU calls."""
from pathlib import Path,PurePosixPath
import json,hashlib,re
NAMES={'camera-validate','material-validate','receiving-qa','sweep-cart','nav','terrain-clip-world','qa-route-walk-refine','r07_v10_test','walk26_v10_test','terminal_lanes_v10_test','full-campaign-clock-order','ramp-walk-current','ramp-negative-current','phone-stance-current','passenger12-current','cabinet-stand-current','vessel-current-qa','handoff-current','handoff-dense','carrier-actual-contact-current','carrier-lin-transition-current','lin-real-current','ferry-clearance','wood-verify'}
ROOT_FILES=('index.html','portal.css','scene-catalog.js','tools/studio-shots.js','portal.js','portal-capture.js','tools/studio-mode.js','tools/studio-legacy.js','tools/ep07-lighting-v17.js','tools/studio-bridge.js')
def digest_dict(obj):return hashlib.sha256(json.dumps(obj,sort_keys=True,separators=(',',':')).encode('utf8')).hexdigest()
def gallery_binding(files):
 relevant={k:v['sha256'] for k,v in files.items() if k.startswith('episodes/ep07/v17/evidence/') and (k.endswith('.webp') or k.endswith('/review-render-summary.json'))}
 assert relevant and any(k.endswith('/review-render-summary.json') for k in relevant),'complete actual gallery assets required for root binding'
 return digest_dict(relevant)
def binding_digest(files,gallery_sha):return digest_dict({'files':files,'gallerySHA256':gallery_sha})
REQUIRED_FRONT=('split_boot_order','split_photo_ready','split_actual_native_capture','split_face_station_switch','portal_scene_switch_return','portal_capture_button','portal_viewport_resize','portal_real_input','portal_mobile_layout','portal_no_runtime_errors')
DESC={
 'split_boot_order':'正式拆分入口真实运行并加载全部43模块，terrain_clip先于islands；三摄影材质文件在首帧后实际请求',
 'split_photo_ready':'实际有效画面与GPU完成后，记录ready、photoComplete和动态材质状态，非仅DOM事件',
 'split_actual_native_capture':'真实canvas原生尺寸截图与GPU fence；上下重力面、曝光/材质检查，无遮挡虚报',
 'split_face_station_switch':'通过实际按钮切换两面及不同至少两个站点，照片加载、状态和可见性正常',
 'portal_scene_switch_return':'通过总门户进入EP07、返回/切换原EP02及公共骰子，保留已有历史入口；主响应资源正确',
 'portal_capture_button':'门户真实点击截图按钮，实际画面截帧及文件尺寸/内容核验，不是静态海报',
 'portal_viewport_resize':'真实用户窗口缩放及DPR/resize恢复，等待实际重绘，未冻结规则时钟',
 'portal_real_input':'真实pointer/wheel（可信DOM输入）或实走操作，验证实际相机/画面改变及规则时钟正确',
 'portal_mobile_layout':'真实窄视口，入口和主要交互可点击且无遮挡；如未实际手机GPU不能说真机性能',
 'portal_no_runtime_errors':'浏览器所有上述运行中，实际pageerror和HTTP错误为0，不能用HEAD代替',
}
def load(p):return json.loads(Path(p).read_text('utf8'))
def sha(p):return hashlib.file_digest(Path(p).open('rb'),'sha256').hexdigest()
def read_json_lines(p):
 out=[]
 for line in Path(p).read_text('utf8').splitlines():
  if line.startswith('{'):
   try:out.append(json.loads(line))
   except json.JSONDecodeError:pass
 return out
def local_artifact(base,rel):
 assert isinstance(rel,str) and rel and '\\' not in rel
 q=PurePosixPath(rel)
 assert not q.is_absolute() and all(v not in ('..','.','') for v in q.parts),'evidence must be relative inside local report folder'
 p=(base/q).resolve();assert p.is_file() and p.is_relative_to(base),str(q)
 return p
def cpu_public(p,rawsha):
 p=Path(p).resolve();base=p.parent;report=load(p)
 assert report['sourceSHA256']==rawsha and report['complete'] is True and report['sourceFrozen'] is True,'actual same-source frozen CPU report required'
 rows=report['runs'];assert len(rows)==24 and {r['test'] for r in rows}==NAMES,'exact 24 known tests required'
 logs={}
 for r in rows:
  assert r['actualExit']==0
  f=local_artifact(base,r['log']);assert sha(f)==r['SHA'];logs[r['test']]=f
 r=read_json_lines(logs['qa-route-walk-refine']);summary=r[-1];assert summary['count']==154 and summary['pass']==142 and summary['baselineFail']==14 and summary['regressions']==0 and summary['steps']==59565
 fails=[q for q in r[:-1] if 'after'in q and not q['after']['ok']]
 assert len(fails)==12 and {(q['id'],q['face']) for q in fails}=={(i,face)for i in range(1,7) for face in ['A','B']}
 assert all(q['name']=='main_nominal_shore_edge' and q['after']['last']['code']=='unsupported_footprint' for q in fails)
 R=read_json_lines(logs['r07_v10_test'])[-1];assert R['passed']==29
 oracle_text=logs['full-campaign-clock-order'].read_text('utf8')
 oracle=json.loads(next(l.split(' ',1)[1] for l in oracle_text.splitlines() if l.startswith('FULL_CONTINUOUS_FORMAL_PASS ')))
 assert oracle['frames']==14381 and oracle['keys']==oracle['crossed']==6 and abs(oracle['finish']-1743.952439)<1e-6
 passenger=[q for q in read_json_lines(logs['passenger12-current']) if 's'in q]
 assert len(passenger)==12 and sum(q['steps'] for q in passenger)==6863 and all(q['closedRejected'] and not q['failures'] for q in passenger)
 assert sum(len(q['eyeRows'])for q in passenger)==24 and all(not v['block'] for q in passenger for v in q['eyeRows'])
 hs=read_json_lines(base/'halfspace-visibility.log')[-1];assert hs['samples']==36 and hs['sectionAndTransitBoth']==18 and len(hs['meshStats'])==2 and all(q['closedManifoldEdges']==34236 for q in hs['meshStats'])
 cam=load(base/'snapshot/camera-validate.json');mat=load(base/'snapshot/material-report.json')
 for a in cam:
  assert not a['failures'] and not a['continuityErrors']
 assert sum(a['phaseCameraChanged']for a in cam)==1522 and sum(a['oldUnchanged']for a in cam)==2593
 assert len(mat)==2 and all(q['anchorsExact'] for q in mat)
 assert sum(q['phases'] for q in mat)==4115 and sum(q['steps'] for q in mat)==9600
 assert 'PASS all 12 physical faces' in logs['terrain-clip-world'].read_text('utf8')
 return {
  'sourceSHA256':rawsha,'sourceFrozen':True,'processes':{'passed':24,'total':24,'evidenceScope':'实际 CPU 进程 exit 0（原15项重新执行）'},
  'originalRuleCases':{'passed':29,'total':29},
  'legacyWalkCases':{'passed':26,'total':26},
  'routeAudit':{'tested':154,'passed':142,'knownBoundaryNegative':12,'baselineFailed':14,'newRegressions':0,'sampledSteps':59565,'description':'12个仍失败的是各岛正/倒面名义岸边的足印缺支撑负例，不是实际船岸着地点；不能称154/154可走。'},
  'scriptedOracle':{'actualTickCount':14381,'keys':6,'originalPlayersCrossed':6,'finishSeconds':1743.952439,'description':'预置正确答案及路线选择的连续时钟回归测试，不是未知答案的真人/多人自由通关。未公开路线或答案。'},
  'realShipShore':{'faces':12,'actualStepSamples':6863,'eyeRayViews':24,'closedGateRejected':12},
  'actualWaterlineFaces':12,'outerCoast':{'physicalFaceMeshes':2,'stateCases':36,'dualRevealCases':18,'closedManifoldEdgesPerFace':34236},
  's6Cargo':{'actualStateSamples':4115,'actualNavChecks':9600,'changedCameraSamples':1522,'otherCameraSamplesUnchanged':2593,'baselineGeometryUnchanged':True},
  'limitations':['本轮是既有正式规则的回归测试及美术勘景，不表示全剧情机关正式完成。','独立研究的K2/K5正式证据机关和K6新正式机制并未整合进此艺术冻结源。独立候选验证不计入此版本正式功能。','CPU 不等于 WebGL 编译/实际屏幕呈现、相邻帧无闪烁或真实设备FPS。']
 }
def frontend_public(p,rawsha,wrapsha,lightsha):
 p=Path(p).resolve();base=p.parent;x=load(p)
 assert x.get('sourceSHA256')==rawsha and x.get('wrapperSHA256')==wrapsha and x.get('lightSHA256')==lightsha
 assert x.get('scope')=='actual-split-portal-runtime-local-stage'
 files=x.get('rootFilesSHA256');served=x.get('rootFilesActuallyServedSHA256');gal=x.get('galleryAssetsSHA256')
 assert isinstance(files,dict) and set(files)==set(ROOT_FILES) and all(re.fullmatch(r'[0-9a-f]{64}',v) for v in files.values()),'complete actual root script/style/file binding required'
 assert served==files,'all exact root assets must have been actually served in browser run'
 assert isinstance(gal,str) and re.fullmatch(r'[0-9a-f]{64}',gal),'actual gallery asset binding required'
 binding=binding_digest(files,gal);assert x.get('rootBindingSHA256')==binding,'root binding digest mismatch'
 checks=x.get('checks');assert isinstance(checks,list) and len(checks)==len(REQUIRED_FRONT)
 assert {r.get('id') for r in checks}==set(REQUIRED_FRONT) and len({r.get('id') for r in checks})==len(checks)
 out=[]
 for r in checks:
  assert r.get('actual') is True and r.get('passed') is True,'only complete actual passing frontend tests accepted'
  arts=r.get('artifacts');assert isinstance(arts,list) and arts,'real local evidence required'
  hashes=[]
  for evidence in arts:
   f=local_artifact(base,evidence['relative']);h=sha(f);assert h==evidence['sha256'];hashes.append(h)
  out.append({'id':r['id'],'passed':True,'evidenceSHA256':hashes,'description':DESC[r['id']]})
 # Public only cryptographic evidence identity; do not publish raw locally
 # collected page logs, device IDs or screenshots not pre-vetted as public project.
 return {'allRequiredPassed':True,'rootFilesSHA256':files,'galleryAssetsSHA256':gal,'rootBindingSHA256':binding,'checks':out,'note':'实际本地拆分入口及门户浏览器验收，不是 GitHub Pages 已上线网络核验；设备性能分数不从逻辑用例推断。'}
def render_public(gallery):
 if not gallery:return {'status':'pending','actualNativeCaptures':0,'note':'此本地stage未附完整同源实际原生图库，不能称视觉或GPU审查通过。'}
 return {'status':'matched_gallery_only','actualNativeCaptures':len(gallery),'nativeDimensions':sorted({tuple(q['nativePixels']) for q in gallery.values()}),'note':'匹配同一源码/照明SHA且错误列表为空的实际原生PNG图库；网页WebP仅为有损预览。图库本身不证明实时帧率、视觉专业程度、交互或相邻帧无闪烁。'}
def readme_public(a):
 cpu=a['cpu'];gpu=a['gpuGallery'];front=a['frontend']
 f='尚未提交完整实际拆分门户运行验收（不是将静态HTTP HEAD算成功）' if not front else '已提供全部实际本地拆分门户浏览器用例的通过记录，发布后仍需线上独立核对'
 g='完整同源原生图库待核验，当前没有作为已通过的GPU证据' if gpu['status']=='pending' else f"已入库 {gpu['actualNativeCaptures']} 张同源实际原生截图的WebP预览和原PNG SHA记录；最终观感、连续帧与交互性能仍须按实际证据分别评价"
 return f"""# EP07 镜像群岛 V17｜在制美术勘景

本版定位为实体地编、船岸关系、场景材质、工位与摄影机位的在制勘景版。不是正式完整游戏发布，也不表示所有独立开发的剧情机关已经集成。保留V16及以前历史源码、EP02和既有公共资产。本地拆分入口为 `index.html`；完整单文件可由 `src/pack.py` 按有序43模块复原。

- 完整合成源码 SHA-256：`{a['sourceSHA256']}`
- 本版拆分入口 SHA-256：`{a['wrapperSHA256']}`
- 灯光模块 SHA-256：`{a['lightSHA256']}`
- [验收摘要（公开精简版）](evidence/acceptance-summary.json)

## 实际CPU核验

- 同源冻结源码重新执行24项独立测试进程，24/24通过；原15项均重新执行。原规则29/29，原步行用例26/26。
- 注册路线154条，142条通过，对旧基线无新增退化，59,565次步行采样。仍有12个各岛正倒面名义岸边足印无完整支撑的负例（不是实际船岸落点）；不声称所有154条可走。
- 实际船岸12面、6,863次移动采样，24个眼高视线；关闭原舱门的12次测试全部正确拒绝。
- 原正式规则已知答案回归：14,381个连续正式时钟步进，六把真钥匙及六位原角色越线，在29分03.952秒完成。该用例是预置答案的机制测试，不是未知答案条件下的真人自由通关。
- 第六岛货运机关、相机与材质：4,115个真实货运状态及9,600次动线采样，原物理结构未改；12面实际水线及36个远岸显隐状态（剖视/穿水保留双面）也经CPU核对。

## GPU与实际前端

- {g}。
- {f}。
- 未提供独立Windows实际硬件性能验收，不承诺FPS、分数、输入延迟或手机真机流畅度。软件渲染与静态HTTP检查不等同于实际设备测试。
- 独立开发的K2/K5正式证据机关及K6新正式机制不属于本冻结美术源码。独立的技术验证不能替代此版本的正式集成验证；本版不宣称全部剧情、游戏机关与正式体验完工。

内部原始日志、解题答案、项目私人材料和未经许可的参考文件不在公开验收摘要内。
"""
