"""Assemble Lin Xu against a locked claudia.actor source tree, or its local source subset."""
from pathlib import Path
import os, json, subprocess, shutil, hashlib
HERE = Path(__file__).resolve().parents[1]
LOCK = json.loads((HERE/'lin17/upstream/lock.json').read_text())
LOCAL = HERE/'native17'
ROOT = os.environ.get('CLAUDIA_ROOT')

def check_inputs():
    if ROOT:
        rev = subprocess.check_output(['git','-C',ROOT,'rev-parse','HEAD'],text=True).strip()
        if rev != LOCK['commit']:
            raise ValueError('Use the matching claudia.actor revision '+LOCK['commit'])
    inputs = {}
    for rel,meta in LOCK['dependencies'].items():
        stored = HERE/meta['path']
        current = Path(ROOT)/rel if ROOT else stored
        if hashlib.sha256(current.read_bytes()).hexdigest()!=meta['sha256'] or current.read_bytes()!=stored.read_bytes():
            raise ValueError('Claudia source mismatch: '+rel)
        inputs[rel] = current
    return inputs

def section(file,start,end):
    code = file.read_text()
    first=code.index(start) if start else 0
    return code[first:code.index(end,first)]

def studio_renderer(host):
    """Share one per-renderer staging frame between the cue and the R7 fill."""
    body=section(host,'// Creates everything','// The studio normally')
    changes=(
        ("import('./lens.js')", "import('./lens.js?v=19.4')"),
        ("lens?.prepare(focus ? lensSettings.aperture : 0,now);",
         "lens?.prepare(focus ? lensSettings.aperture : 0,now,viewportCrop.scale,skinPose);"),
        ('const uniforms = groom && new Float32Array(memory.buffer, avatar_buffer(FRAME),',
         'const uniforms = new Float32Array(memory.buffer, avatar_buffer(FRAME),'),
        ('const cueFrame = opening ? new Float32Array(uniforms.length) : null;',
         'const cueFrame = new Float32Array(uniforms.length);'),
        ('    if (!opening || plate) upload(frame, FRAME);',
         '''    if (!opening && !plate && softEnabled) queue.writeBuffer(frame,0,softLights(cueFrame,uniforms));
    else if (!opening || plate) upload(frame, FRAME);'''))
    for old,new in changes:
        if body.count(old)!=1:
            raise ValueError('Unexpected frame upload in studio renderer')
        body=body.replace(old,new)
    return body

def assemble():
    source=check_inputs()
    host=source['web/avatar.js']
    light=source['shaders/lighting.wgsl']
    skin=source['shaders/skin.wgsl']
    cloth=source['studio/shaders/clothes.wgsl']
    units={
        'studio/shaders/clothes.wgsl':{
            'cotton':section(cloth,'  let thread =','  let color ='),
            'cottonLight':section(cloth,'  let lamp =','  let shoulder =')},
        'web/avatar.js':{
            'mipmaps':section(host,'// Fills a mip level','async function load(name)'),
            'renderer':studio_renderer(host)},
        'shaders/lighting.wgsl':{
            'shadow':section(light,None,'// Sky and ground light'),
            'reflectance':section(light,'// Sky and ground light','fn studio_wall(')},
        'shaders/skin.wgsl':{
            'vertex':section(skin,'struct Varyings','@group(0) @binding(12)'),
            'tangent':section(skin,'// slope is x','// Three shallow folds'),
            'film':section(skin,'    let tight = ggx(n,v,compactDir','    let edge = 1. - smoothstep(.27, .96, slant)')}}
    copies={}
    for name,path in source.items():
        if name in units or name.startswith('core/') or name.endswith('.mjs') or '/' not in name:
            continue
        directory = 'textures/' if name.startswith('studio/textures/') else (
            'shaders/' if name.endswith('.wgsl') else '')
        target=directory+path.name
        # Narrow the footprint across static hair in this long style.
        # Leave the face, optics and moving strands on the original path.
        if name=='studio/shaders/lens.wgsl':
            lens=path.read_text()
            lens=lens.replace('let strength = cut.filterParams.x*',
                'let strength = cut.filterParams.x*(1.-.42*smoothstep(.81,2.17,frame.params.y))*')
            lens=lens.replace('vec2f(-tangent.y,tangent.x)*d*.68','vec2f(-tangent.y,tangent.x)*d*.46')
            lens=lens.replace('smoothstep(vec2f(.55),vec2f(2.),abs(r))',
                'smoothstep(vec2f(.55,1.07),vec2f(2.,3.25),abs(r))')
            assert '3.25),abs(r)' in lens
            (LOCAL/target).write_text(lens)
            copies[target]=name+' (modified for Zhou Zhizhi)'
            continue
        shutil.copyfile(path,LOCAL/target)
        copies[target]=name
    hashes={}
    for name,parts in units.items():
        code=(HERE/'lin17'/name).read_text()
        if name=='shaders/skin.wgsl':
            clothes=HERE/'lin17/studio/shaders/clothes.wgsl'
            join=section(clothes,'struct Cloth','@vertex fn vs')+section(clothes,'fn dye_cell','fn shirting')
            code=code.replace('// @zhou neck',join)
        if name=='studio/shaders/clothes.wgsl':
            additions='\n'.join((HERE/'scripts17'/n).read_text() for n in ('hat.wgsl','dress.wgsl'))
            code=code.replace('// @zhou material',additions)
        for key,body in parts.items():
            marker='// @claudia '+key+'\n'
            if code.count(marker)!=1: raise ValueError('Missing unique import '+key)
            code=code.replace(marker,body)
            hashes[key]=hashlib.sha256(body.encode()).hexdigest()
        if '// @claudia ' in code: raise ValueError('Unresolved import in '+name)
        (LOCAL/name.removeprefix('web/').removeprefix('studio/')).write_text(code)
    report={'source':LOCK['repository'],'revision':LOCK['commit'],'imports':copies,'sections':hashes}
    (LOCAL/'renderer.json').write_text(json.dumps(report,indent=2)+'\n')
    print('WebGPU source',LOCK['commit'][:7],'from', 'git checkout' if ROOT else 'locked offline distribution')

if __name__=='__main__':
    assemble()
