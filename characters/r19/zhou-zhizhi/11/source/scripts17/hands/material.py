"""Update the rigid inverse transforms for the wrist material from the pose."""
from pathlib import Path
import json
import re
import sys

root = Path(__file__).resolve().parents[2]
source = root / 'lin17/studio/shaders/clothes.wgsl'
pose = json.loads((root / 'data18/lower.json').read_text())['handTransform']
sides = (pose['Right'], pose['Left'])

def vector(row):
    return 'vec3f(' + ','.join(f'{n:.9f}' for n in row) + ')'

def pair(values, space=''):
    return 'select(' + (','+space).join(map(vector, values)) + ',left)'

def inverse(field):
    # A WGSL matrix constructor takes columns, so using rows of the
    # forward rotation applies the transpose without rounding twice.
    rows = zip(*(hand[field] for hand in sides))
    return 'mat3x3f(' + ',\n    '.join(map(pair,rows)) + ')'

shader = source.read_text()
start = shader.index('fn forearm(')
end = shader.index('  let offset=sceneIn.pos-newWrist;',start)
preamble = shader[start:end]
for key,value in (
    ('h',pair([arm['restWrist'] for arm in sides],' ')),
    ('newWrist',pair([arm['wrist'] for arm in sides],' ')),
    ('foreUndo',inverse('forearmRotation')),
    ('palmUndo',inverse('palmRotation')),
):
    preamble, count = re.subn(r'(let '+key+r'=)[^;]*;',r'\g<1>'+value+';',preamble)
    assert count == 1, key
if preamble != shader[start:end]:
    if '--check' in sys.argv:
        raise SystemExit('Wrist material does not match the current arm pose.')
    source.write_text(shader[:start]+preamble+shader[end:])
    print('Updated forearm and palm material frames.')
