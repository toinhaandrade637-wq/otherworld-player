"""EP01 gallery from a completed, actual integrated browser capture only.

Usage: python tools/build_ep01_review.py /tmp/<review-capture-directory>
The capture should be from the same source/default rendering grade as the
candidate being released. This checks evidence consistency, not aesthetics.
The human visual acceptance gate remains separate.
"""
import argparse
import hashlib
import json
import shutil
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[1]
EP = ROOT / 'episodes/ep01/v6'
GALLERY = ROOT / 'tools/ep01-visual-review.js'

def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument('captures', type=Path)
    p.add_argument('--grade', type=int, required=True)
    p.add_argument('--details', type=int, choices=(0,1), default=0)
    p.add_argument('--font', type=Path, default=Path('/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc'))
    p.add_argument('--dry-run', action='store_true')
    args = p.parse_args()
    cap = args.captures
    proof = json.loads((cap / 'integrated-proof.json').read_text())
    stations = json.loads((cap / 'station-proof.json').read_text())
    visual = json.loads((cap / 'latest-visual-state-proof.json').read_text())
    assert proof['stations'] == stations and len(stations) == 21
    assert not proof['errors'] and proof['walk']['walkLength'] > 40
    assert proof['live']['preservesLive'] and proof['live']['blocksDirectorDuringLive']
    assert visual['lighting']['grade'] == args.grade and visual['door']['degrees'] == 0
    assert bool(visual.get('details')) == bool(args.details)
    ids = [s['id'] for s in stations]
    assert len(set(ids)) == 21 and {'entry_door', 'orange_seat', 'cat_coat'} <= set(ids)
    old = json.JSONDecoder().raw_decode(GALLERY.read_text().split('window.OW_THUMBNAILS.ep01=',1)[1])[0]
    by_camera = {e['camera']:e for e in old['entries']}
    new_labels = {'egg_seat':'橙色休闲椅 · 可坐结构复审', 'cat_body':'狸花猫 · 体型与毛纹复审', 'door_clearance':'东南门 · 闭门原纹与尺寸'}
    dest = EP / 'evidence/whole-room'
    entries, cameras, manifest = [], {}, []
    sheet = Image.new('RGB',(3*336,7*213),(15,20,25))
    draw = ImageDraw.Draw(sheet)
    font = ImageFont.truetype(str(args.font),16)
    for i,s in enumerate(stations):
        sid, camera = s['id'], s['camera']
        a, b = cap / f'{sid}.webp', cap / f'{sid}-thumb.webp'
        with Image.open(a) as im, Image.open(b) as thumb:
            assert list(im.size) == s['imageSize'] and thumb.size == (320,180)
            x,y=(i%3)*336+8,(i//3)*213+8
            sheet.paste(thumb.convert('RGB'),(x,y))
        label = new_labels.get(camera,by_camera.get(camera,{}).get('label',sid))
        draw.text((x,y+184),label,font=font,fill=(228,234,240))
        full_path = (dest / a.name).relative_to(ROOT).as_posix()
        thumb_path = (dest / b.name).relative_to(ROOT).as_posix()
        entries.append(dict(id=camera,label=label,url=thumb_path,preview=full_path,
            previewWidth=s['imageSize'][0],previewHeight=s['imageSize'][1],width=320,height=180,
            state='current',version='闭门与实物复审／在制',group='巨人住宅 · 同一实景',
            source=f'真实 WebGL / 住宅分场 {s["time"]}s / grade {args.grade}；非最终成片',camera=camera))
        cameras[camera] = thumb_path
        manifest.append(dict(id=sid,camera=camera,time=s['time'],
            sha256=hashlib.sha256(a.read_bytes()).hexdigest(),thumbSHA256=hashlib.sha256(b.read_bytes()).hexdigest()))
    assert len(cameras)==21
    updated=dict(poster=entries[0]['preview'],posterCamera='hero',posterWidth=entries[0]['previewWidth'],posterHeight=entries[0]['previewHeight'],cameras=cameras,entries=entries)
    if args.dry_run:
        print('Valid actual gallery:',len(entries),'grade',args.grade,'dry run; not changed.')
        return
    dest.mkdir(exist_ok=True,parents=True)
    for sid in ids:
        for name in (f'{sid}.webp',f'{sid}-thumb.webp'):
            shutil.copy2(cap/name,dest/name)
    for name in ('integrated-proof.json','station-proof.json','actual-follow-clock-proof.json','actual-triangle-walk-proof.json','physical-material-proof.json','latest-visual-state-proof.json'):
        shutil.copy2(cap/name,dest/name)
    shutil.copy2(cap/'station-proof.json',dest/'review-stations-proof.json')
    (dest/'gallery-proof.json').write_text(json.dumps({'grade':args.grade,'details':bool(args.details),'purpose':'actual browser WIP, not formal acceptance','stations':manifest},ensure_ascii=False,indent=2)+'\n')
    sheet.save(dest/'whole-review-sheet.jpg',quality=92,subsampling=0)
    GALLERY.write_text('/* EP01 integrated actual WebGL captures only; other world catalogues unchanged. */\nwindow.OW_THUMBNAILS=window.OW_THUMBNAILS||{};\nwindow.OW_THUMBNAILS.ep01='+json.dumps(updated,ensure_ascii=False,separators=(',',':'))+';\n')
    print('Gallery regenerated from',len(entries),'actual stations; verify visual gate before publication.')

if __name__=='__main__':
    main()
