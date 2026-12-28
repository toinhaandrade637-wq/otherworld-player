from pathlib import Path
import ast,re,shutil
root=Path(__file__).resolve().parents[1];src=root/'ep07_next/v15_integrated';pub=root/'publish';dest=root/'ep07_next/v15_preview_site';dest.mkdir(exist_ok=True)
# Only the test site gets new root and tool files; the public base remains unchanged.
for f in pub.iterdir():
 if f.name in {'episodes','index.html','scene-catalog.js','tools'}:continue
 d=dest/f.name
 if not d.exists():d.symlink_to(f,target_is_directory=f.is_dir())
for e in (pub/'episodes').iterdir():
 d=dest/'episodes'/e.name;d.parent.mkdir(exist_ok=True)
 if e.name=='ep07':
  d.mkdir(exist_ok=True)
  for h in e.iterdir():
   f=d/h.name
   if not f.exists():f.symlink_to(h,target_is_directory=h.is_dir())
 else:
  if not d.exists():d.symlink_to(e,target_is_directory=e.is_dir())
e=dest/'episodes/ep07/v15';e.mkdir(exist_ok=True);d=e/'src';d.mkdir(exist_ok=True)
names=ast.literal_eval(re.search(r'^names=(\[.*\])',(src/'pack.py').read_text(),re.M).group(1))
for n in names:shutil.copy2(src/n,d/n)
(e/'index.html').write_text((src/'shell.html').read_text().replace('<!--SCRIPTS-->','\n'.join(f'<script src="src/{x}"></script>' for x in names)))
(dest/'tools').mkdir(exist_ok=True)
for t in (pub/'tools').iterdir():
 if t.name in {'ep07-lighting-v10.js','studio-bridge.js'}:
  d=dest/'tools'/t.name
  if d.is_symlink():d.unlink()
  shutil.copy2(src/t.name if t.name=='ep07-lighting-v10.js' else root/'ep07_next/v15_root_bridge.js',d)
 elif not (dest/'tools'/t.name).exists():(dest/'tools'/t.name).symlink_to(t,target_is_directory=t.is_dir())
(dest/'index.html').write_text((pub/'index.html').read_text().replace('ep07-v10-20261228','ep07-v15-preview-20261228'))
(dest/'scene-catalog.js').write_text((pub/'scene-catalog.js').read_text().replace('V10 · 实体机制与海岸世界重构','V15 · 仅本地功能测试（静态图仍V10）').replace('episodes/ep07/v10/index.html','episodes/ep07/v15/index.html'))
print('preview-only',dest,len(names))
