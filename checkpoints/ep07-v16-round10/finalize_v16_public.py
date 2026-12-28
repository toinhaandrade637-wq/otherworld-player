from pathlib import Path
import json,hashlib
r=Path(__file__).resolve().parent;pub=r/'v16_publish';qa=r/'qa-v16-publish-root';report=json.loads((qa/'report.json').read_text());assert report['passed'] and report.get('browserClean') and not report['errors'] and not report['httpErrors'],'No fake release, real root must pass'
sha=lambda b:hashlib.sha256(b).hexdigest();src='6cfca61dc16550a8b3f1e4b2fd899fc14dac7d45b9f1ca759496113e4d55d3a4';report.pop('site',None);report['sourceSHA256']=src;report['notes']='Actual staged unified site; software SwiftShader; timings not Windows benchmark; element timing deadline is reported honestly; static image is not realtime canvas.'
files=json.loads((r/'v16_publish_files.json').read_text());dest='episodes/ep07/v16/evidence/portal-summary.json';p=pub/dest;p.write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n');files.append(dest)
for n in ['desktop_true_canvas.png','mobile_true_canvas_paused_resize.png','formal_paused_true_canvas.png']:
 source=qa/n;assert source.exists();dest='episodes/ep07/v16/evidence/'+n;(pub/dest).write_bytes(source.read_bytes());files.append(dest)
# Final public note uses real staged site checks and no internal machine paths.
readme=pub/'episodes/ep07/v16/README.md';s=readme.read_text();first=next(x['data'] for x in report['steps'] if x['label']=='verified_real_first_present');timing=first['root'];s+='\n## 实际统一网页验收\n在真正相同的V16入口、实际三维文件与新图册上，软件WebGL完成首次真实GPU呈现、实际镜头输入、摄影材质完成、375×812暂停后视口真实画面、390×812正式暂停计时不推进、88×44以上实际返回导演按钮及实际模式返回。无JS或HTTP错误。\n';s+=f"本次软件环境根层实际静态参考绘制 {timing.get('previewFirstPaint',0)/1000:.2f}s，实际可交互三维首帧 {timing.get('liveReady',0)/1000:.2f}s（相对本次场景启动），此处静态图出现与实际GPU就绪分开。预览gate本次为deadline，因此未宣称实际先画再请求子页；不代表真实Windows速度。公开网页证据附3张实际浏览器合成截图。\n";readme.write_text(s)
# Update manifest for README & new evidence, keep source-composed logical index checksum.
mp=pub/'docs/asset-manifest.json';items=json.loads(mp.read_text());update=['episodes/ep07/v16/README.md','episodes/ep07/v16/evidence/portal-summary.json']+['episodes/ep07/v16/evidence/'+n for n in ['desktop_true_canvas.png','mobile_true_canvas_paused_resize.png','formal_paused_true_canvas.png']];items=[x for x in items if x['path'] not in update]
for n in update:
 b=(pub/n).read_bytes();items.append(dict(path=n,bytes=len(b),sha256=sha(b),origin='EP07 V16 actual validated candidate',role='public readme or actual portal evidence',storage=dict(kind='direct',path=n)))
mp.write_text(json.dumps(items,ensure_ascii=False,indent=2)+'\n');sp=pub/'docs/SHA256SUMS';lines=[line for line in sp.read_text().splitlines() if line.split('  ',1)[-1] not in update];lines += [f"{x['sha256']}  {x['path']}" for x in items if x['path'] in update];sp.write_text('\n'.join(lines)+'\n')
files=sorted(set(files));(r/'v16_publish_files.json').write_text(json.dumps(files));print('final safe staged count',len(files))
