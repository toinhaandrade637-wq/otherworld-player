"""Check R7 capture records, view copies, sweep evidence, sound and local assets.
Supply --raw with the directory containing the original r7A* and r7B* captures
to validate the source PNGs as well. Run with standard Python and Pillow.
"""
import argparse
from hashlib import sha256
import json
from math import ceil, isclose
from pathlib import Path
from PIL import Image, ImageChops

HERE = Path(__file__).resolve().parent


def check(valid, label):
    if not valid:
        raise ValueError(label)


def digest(file):
    return sha256(file.read_bytes()).hexdigest()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--raw', type=Path)
    raw = parser.parse_args().raw
    doc = json.loads((HERE/'verification-r7.json').read_text(encoding='utf-8'))
    manifest = json.loads((HERE/'asset-manifest.json').read_text(encoding='utf-8'))
    check(manifest['edition'] == doc['edition'] == 'R7-environment', 'edition')
    for root, rows in ((HERE, manifest['files']), (HERE.parents[1], manifest['shared'])):
        for asset in rows:
            file = root / asset['path']
            check(file.stat().st_size == asset['bytes'] and digest(file) == asset['sha256'], file)

    rounds = doc['rounds']
    n = 0
    for name, batch in rounds.items():
        check(not batch['errors'] and batch['device']['hdr'], name)
        for key, f in batch['frames'].items():
            check(not f['lost'] and not f['error'] and f['backend'] == 'WebGL2', (name, key))
            check((f['width'], f['height']) == (1920, 1080), (name, key))
            if raw:
                file = raw/name/(key+'.png')
                check(digest(file) == f['sha256'], file)
                with Image.open(file) as image:
                    check(image.size == (f['width'], f['height']), file)
                    image.load()
            n += 1
    for version in ('r7A', 'r7B'):
        batch = rounds[version+'room']
        frames = batch['frames']
        for a, b, equal in [('cast', 'empty', False), ('cast', 'restored', True),
                            ('gi-off', 'gi-on', False)]:
            for k in ('eye', 'quaternion', 'fov', 'width', 'height'):
                check(frames[a][k] == frames[b][k], (version, a, b, k))
            check((frames[a]['sha256'] == frames[b]['sha256']) == equal, (version, a, b))
            check(bool(batch[a+'-'+b]['bbox']) != equal, (version, a, b))
            if raw:
                images = [Image.open(raw/(version+'room')/(s+'.png')).convert('RGB') for s in (a, b)]
                check(bool(ImageChops.difference(*images).getbbox()) != equal, (version, a, b))
        check([frames[k]['pure'] for k in ('cast', 'empty', 'restored')] == [False, True, False], version)
        check(frames['gi-on']['gi'] and not frames['gi-off']['gi'], version)
        check(abs(frames['pov']['eye'][1]-1.68) < .01, version)
    check(not rounds['r7Boutside']['station-exterior']['bbox'], 'shared station')
    stress = rounds['r7Broom']['stress']
    times = sorted(stress['times'])
    count = len(times)
    check(count == stress['completedFrames'] and count >= 6 and min(times) > 0, 'frame count')
    check(stress['completedP95Ms'] == times[ceil(.95*count)-1], 'P95')
    check(isclose(1000*count/sum(times), stress['completedFPS']), 'FPS')
    for web, proof in doc['proofs'].items():
        f = rounds[proof['from']]['frames'][proof['shot']]
        check(f['sha256'] == proof['sourcePNG'], web)
        with Image.open(HERE/web) as copy:
            check(copy.size == (f['width'], f['height']), web)
            copy.load()
    tests = doc['tests']
    framing = tests['framing']['framing']
    check(not framing['hits'] and not framing['eyeErrors'], 'near plane and eye')
    check(sum(len(s['lenses']) for s in framing['report']) == 116, 'camera count')
    check(tests['studio'] == tests['integration'], 'studio host controls')
    flow = tests['flow']['flow']
    portal = tests['portals']['portals']
    check(len(flow['gates']) == len(portal['result']) == 6 and portal['samples'] >= 1464, 'entries')
    check([gate[2] for gate in flow['gates']] == [gate['x'] for gate in portal['result']], 'route order')
    life = tests['life']['life']
    check(life['returns'] == ['瓷碗', '水瓶', '作品页', '行李箱', '黑红外套', '日历'], 'return objects')
    check(life['chairFeet']['count'] == 32 and life['chairFeet']['maxGapMM'] < .1, 'feet')
    car = tests['train']['train']
    check(len(car['doors']) == 3 and len(car['seatHeights']) == 18, 'train')
    check(car['keys']['maxErrorMM'] < .1 and car['crossings'] == 6, 'keys and crossings')
    bus = car['transit']
    check(bus['contacts'] >= 452 and bus['maxErrorMM'] < .1 and bus['views'] >= 60, 'transit')
    room = tests['scale']['scale']['classroom']
    check(room['floorGapMM'] < .1 and room['boardDriftMM'] < .1, 'classroom')
    check(len(room['deskTops']) == len(room['seats']) == 6 and min(room['aisles']) >= 1.3, 'desk layout')
    states = tests['pure']['pure']
    check([s['flag'] for s in states] == [True, False, True, False, True], 'pure flags')
    check(all(s['feet'] == states[0]['feet'] and bool(s['actors']) != s['flag'] for s in states), 'restore')
    audio = tests['sound']
    check(audio['native']['real'] and audio['native']['hrtf'] > 0, 'audio context')
    check(min(audio[t]['max']['actorPeak'] for t in ('steps', 'stepsAgain')) > 0, 'footsteps')
    mute = audio['noSteps']['max']
    check(mute['actorPeak'] == 0 < mute['ambientPeak'], 'pure ambience')
    print('R7 checks passed', n, 'frames,', len(doc['proofs']), 'copies, raw PNGs', bool(raw))


if __name__ == '__main__':
    main()
