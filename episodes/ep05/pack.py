"""Bundle this episode for offline use, no local server, CDN or runtime import."""
import re,json,base64,sys
from pathlib import Path
here=Path(__file__).resolve().parent
root=here.parents[1]
lib=root/'assets/props/vendor/three-r170'
def data(p):return 'data:image/webp;base64,'+base64.b64encode(p.read_bytes()).decode()
def wrap(js,name):
    js=re.sub(r"import\s*\{([^}]+)\}\s*from\s*'three'\s*;",r"const {\1}=THREE;",js)
    js,public=js.rsplit('export',1)
    public=public.strip().rstrip(';')[1:-1].strip()
    symbols=[v.split(' as ') for v in public.split(',')]
    exported=','.join(x[-1].strip()+':'+x[0].strip() for x in symbols)
    return 'const '+name+'=(()=>{\n'+js+'\nreturn {'+exported+'};})();\n'
def script(s):
    return '<script>\n'+s.replace('</script','<\\/script')+'\n</script>\n'
src=(here/'index.html').read_text()
a,rest=src.split('<!-- bundle:start -->')
modules,b=rest.split('<!-- bundle:end -->')
fns=re.findall(r'<script src="([^"]+)"',modules)
a=a.replace('src="stills/cover.webp?r=50"','src="'+data(here/'stills/cover.webp')+'"')
tables={'SURFACE05':{x.stem:data(x) for x in (root/'episodes/ep07/v38/textures/v45').glob('*.webp')},
        'FILM05':{x.stem:data(x) for x in (here/'film').glob('*.webp') if '-preview' not in x.stem},
        'MATCH05':{x.stem.split('-')[0]:data(x) for x in (here/'film').glob('*-preview.webp')},
        'EMPTY05':{x.stem:data(x) for x in (here/'empty').glob('*.webp')},
        'STILLS05':{x.stem:data(x) for x in (here/'stills').glob('*.webp') if x.stem!='cover'}}
tables['SURFACE05'].update({x.stem:data(x) for x in (here/'surfaces').glob('*.webp')})
assert len(tables['SURFACE05'])==22 and len(tables['STILLS05'])==35 and set(tables['EMPTY05'])==set(tables['STILLS05']) and set(tables['MATCH05'])==set(tables['FILM05']) and set(tables['FILM05'])=={'hero','forge','detail'}
license=(lib/'LICENSE.txt').read_text()
thirdparty='/*\n'+license+'\nPoly Haven, CC0 1.0. Rob Tuytel, white_plaster_rough_01. Charlotte Baglioni, cobblestone_pavement.\n*/\n'
vendor=thirdparty+wrap((lib/'three.module.min.js').read_text(),'THREE')+wrap((lib/'controls/OrbitControls.js').read_text(),'OC05')+wrap((lib/'environments/RoomEnvironment.js').read_text(),'RE05')
out=a+script(vendor)+script('Object.assign(window,'+json.dumps(tables)+');')+''.join(script((here/f.split('?')[0]).read_text()) for f in fns)
out+=script('boot05(OC05.OrbitControls,RE05.RoomEnvironment);')+b
assert not re.search(r'<(?:script|img)[^>]+src="(?!data:)',out)
Path(sys.argv[1] if len(sys.argv)>1 else 'EP05.html').write_text(out)
