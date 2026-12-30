"""Check EP08 R6 evidence independently of the browser. Does not certify visual quality.
Optional --raw points at the parent of the original capture directories.
"""
from hashlib import sha256
from pathlib import Path
import argparse
import json
import math
from PIL import Image

HERE = Path(__file__).resolve().parent

def check(ok, label):
    if not ok:
        raise ValueError(label)

def file_hash(path):
    return sha256(path.read_bytes()).hexdigest()

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--raw', type=Path)
    args = parser.parse_args()
    doc = json.loads((HERE/'verification.json').read_text(encoding='utf-8'))
    rounds = doc['rounds']
    manifest = json.loads((HERE/'asset-manifest.json').read_text(encoding='utf-8'))
    for base, rows in [(HERE, manifest['files']), (HERE.parents[1], manifest['shared'])]:
        for row in rows:
            path = base / row['path']
            check(path.stat().st_size == row['bytes'] and file_hash(path) == row['sha256'], path)
    frames = 0
    for name, batch in rounds.items():
        check(not batch['errors'], (name, batch['errors']))
        for shot, frame in batch['frames'].items():
            check(not frame.get('error') and not frame.get('lost'), (name, shot))
            if args.raw:
                png = args.raw / name / (shot+'.png')
                check(file_hash(png) == frame['sha256'], png)
                with Image.open(png) as image:
                    check(image.size == (frame['width'], frame['height']), png)
            frames += 1
        if 'stress' in batch:
            stress = batch['stress']
            times = sorted(stress['times'])
            count = len(times)
            check(count == stress['completedFrames'] and min(times) > 0, name)
            check(stress['completedP95Ms'] == times[math.ceil(.95*count)-1], name)
            check(math.isclose(1000*count/sum(times), stress['completedFPS']), name)
    for web, item in doc['proofs'].items():
        frame = rounds[item['from']]['frames'][item['shot']]
        check(frame['sha256'] == item['sourcePNG'], web)
        with Image.open(HERE/web) as copy:
            check(copy.size == (frame['width'], frame['height']), web)
            copy.load()
    for name in ('passB', 'passC', 'passD', 'contact'):
        r = rounds[name]
        before, empty, after = (r['frames'][key] for key in ('cast', 'empty', 'restored'))
        for key in ('eye', 'quaternion', 'fov', 'width', 'height'):
            check(before[key] == empty[key] == after[key], (name, key))
        check(not before['pure'] and empty['pure'] and not after['pure'], name)
        check(before['sha256'] == after['sha256'] != empty['sha256'], name)
        check(not r['cast-restored']['bbox'] and r['cast-empty']['bbox'], name)
    check(not rounds['exterior']['station-exterior']['bbox'], 'station')
    check(not rounds['reset']['recovery']['bbox'], 'context recovery')
    check(max(rounds['contact']['gi-off-gi-on']['meanRGB']) > 0, 'indirect lighting')
    check(rounds['uhd2']['frames']['desktop']['width'] == 3840, 'UHD')
    room = doc['tests']['scale']['scale']['classroom']
    joints = room['clockJointsMM'] + sum(room['outerGalleryJointsMM'], [])
    check(len(joints) == 30 and max(map(abs, joints)) < .1, 'support joints')
    feet = doc['tests']['life']['life']['chairFeet']
    check(feet['count'] == 32 and feet['maxGapMM'] < .1, 'chair feet')
    audio = doc['audio']
    check(audio['steps']['actorPeak'] > 0 and audio['stepsAgain']['actorPeak'] > 0, 'footsteps')
    check(audio['noSteps']['actorPeak'] == 0 < audio['noSteps']['ambientPeak'], 'pure audio')
    print('Evidence consistent:', frames, 'captures,', len(doc['proofs']), 'proofs')
    print('Raw images checked' if args.raw else 'Raw images not supplied')
    if not doc['release']:
        print('Release held')
        for reason in doc['open']:
            print('-', reason)

if __name__ == '__main__':
    main()
