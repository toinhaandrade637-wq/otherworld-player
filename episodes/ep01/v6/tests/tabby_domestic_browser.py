"""Run from a checkout with Playwright and Chromium installed.
Optional CHROMIUM_PATH points to a custom Chromium binary.
Optionally pass an output folder for actual EP01 test frames.
"""
import base64
import functools
import http.server
import json
import os
from pathlib import Path
import sys
import threading
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[4]
OUT = Path(sys.argv[1]) if len(sys.argv) > 1 else None
if OUT:
    OUT.mkdir(parents=True, exist_ok=True)


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, fmt, *args):
        pass


with http.server.ThreadingHTTPServer(('127.0.0.1', 0),
        functools.partial(Quiet, directory=str(ROOT))) as server, sync_playwright() as p:
    threading.Thread(target=server.serve_forever, daemon=True).start()
    browser = p.chromium.launch(
        executable_path=os.environ.get('CHROMIUM_PATH'),
        args=['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader',
              '--enable-unsafe-swiftshader', '--renderer-process-limit=1'])
    page = browser.new_page(viewport={'width': 560, 'height': 340})
    errors=[]
    page.on('pageerror', lambda e: (errors.append(str(e)),print(e, flush=True)))
    page.on('console',lambda m: (errors.append(m.text),print(m.text, flush=True))
            if m.type=='error' and ('THREE.WebGLProgram' in m.text or 'Shader Error' in m.text) else None)
    page.goto(f'http://127.0.0.1:{server.server_port}/episodes/ep01/v6/?qa=1&quality=lite&grade=2')
    page.wait_for_function('window.EP01?.ready', timeout=160000)
    report=page.evaluate("""()=>{
      const e=EP01, T=window.THREE, c=e.world.hooks.catRig, view=e.story.view;
      const v=()=>new T.Vector3();
      const skins=[], fibres=[];
      c.group.traverse(o=>{if(o.isSkinnedMesh)skins.push(o); if(o.name.includes('vibrissae'))fibres.push(o)});
      const mesh=skins[0];
      function frame(t,paw) {
        const q=e.story.sample(t);
        if(paw!==undefined){q.cat={p:q.cat.p,yaw:0,moving:false,lookDown:1};q.paw=paw}
        view.render(q);c.group.updateMatrixWorld(true);mesh.skeleton.update();
        const loc=b=>c.group.worldToLocal(b.getWorldPosition(v())).toArray();
        const m=q.cat.thirdPressY==null?null:c.contactDisc({chip:view.chipGroups[2],paw:q.paw,chipXZ:q.props.chips[2]});
        return {t,paw:q.paw,toe:loc(c.toe),head:loc(c.bones.head),
          first:c.firstPressProof()?.contact,firstGap:c.firstPressProof()?.actualGap,
          third:m?.contact,thirdGap:m?.discGap};
      }
      window.tabbyFrame=frame;
      frame(0);
      const box=new T.Box3(), pt=v();
      for(let i=0;i<mesh.geometry.attributes.position.count;i++){
        box.expandByPoint(mesh.getVertexPosition(i,pt).applyMatrix4(mesh.matrixWorld));
      }
      const before=Array.from(mesh.skeleton.boneMatrices);
      const cold=[0,.3,.7,1,.7,0].map(p=>frame(0,p));
      frame(0);
      const maxBoneDrift=Math.max(...before.map((x,i)=>Math.abs(x-mesh.skeleton.boneMatrices[i])));
      const check=[118,1400,1406,1612,1613,1400,118].map(t=>frame(t));
      return {coat:e.catGrade.coat,skins:skins.length,fibreGroups:fibres.length,
        bones:mesh.skeleton.bones.length,vertices:mesh.geometry.attributes.position.count,
        triangles:mesh.geometry.index.count/3,size:box.getSize(v()).toArray(),maxBoneDrift,cold,check};
    }""")
    print(json.dumps(report,indent=2), flush=True)
    if OUT:
        for name,t,paw,eye,look,fov in [
            ('cold',0,0,[-.25,.015,-.027],[-.082,.234,-.017],42),
            ('body',1400,None,[-.44,.26,.64],[.15,.17,0],32),
            ('press',1400,None,[-.095,.019,.081],[0,.011,0],32),
            ('lift',1613,None,[-.095,.019,.081],[0,.011,0],32)]:
            data=page.evaluate("""([t,paw,eye,look,fov])=>{
              tabbyFrame(t,paw??undefined);const {world,camera:c,renderer:r,scene:s}=EP01;
              const group=world.hooks.catRig.group;
              c.position.copy(group.localToWorld(new THREE.Vector3(...eye)));
              c.lookAt(group.localToWorld(new THREE.Vector3(...look)));c.fov=fov;c.near=.0004;
              r.setPixelRatio(1);r.setSize(720,480,false);c.aspect=720/480;c.updateProjectionMatrix();
              r.render(s,c);return r.domElement.toDataURL('image/png').split(',')[1]
            }""",[t,paw,eye,look,fov])
            (OUT/f'{name}.png').write_bytes(base64.b64decode(data))
    browser.close()
    server.shutdown()
    assert not errors, errors
    assert report['skins']==1 and report['bones']==55 and report['vertices']==83336 and report['triangles']==123141
    assert .30 < report['size'][1] < .37
    assert report['coat']['whiskers']==32 and report['fibreGroups']==1
    assert report['coat']['originalUV'] and report['coat']['originalNormals']
    assert report['maxBoneDrift']<1e-5
    assert report['cold'][2]['toe'][1]>.08 and report['cold'][2]['toe'][0]<-.12
    assert all(row['first'] for row in report['check'] if row['t']==118)
    assert all(row['third'] for row in report['check'] if row['t']==1400)
    assert all(row['thirdGap']>.002 for row in report['check'] if row['t']==1612)
