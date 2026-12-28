#!/usr/bin/env python3
"""Isolated director QA only. Real V15 scene, real stage5 same-hand red/stamp,
real existing 5→6 inspection bucket. No rule-score writes or forged pigment.
The director technical seek from station selection's 908s to 905s is logged.
No production source modification. Run serially when GPU is available.
"""
from pathlib import Path
from urllib.parse import quote
import argparse, base64, hashlib, functools, http.server, socketserver, threading, time, json, traceback
from playwright.sync_api import sync_playwright

HERE = Path(__file__).resolve().parent
PROJECT = HERE.parent.parent
DEFAULT = HERE.parent / 'v15_release_snapshot' / 'EP07_镜像群岛_V15_review.html'
P = argparse.ArgumentParser()
P.add_argument('--html', type=Path, default=DEFAULT)
P.add_argument('--out', type=Path, default=HERE/'gpu-relay-qa')
P.add_argument('--chromium', type=Path, default=PROJECT/'chromium_pkg/bin/chromium')
P.add_argument('--timeout', type=int, default=240000)
args = P.parse_args()
html = args.html.resolve()
out = args.out.resolve()
out.mkdir(parents=True, exist_ok=True)
modules = ['s6-board-qa-capture.js','s6-relay-deployment.js','s6-optical-relay.js','s6-ocular.js','s6-board-director.js','s6-board-live-qa.js']
report = {'qaOnly':True,'formalGameplayClaim':False,'source':str(html),'steps':[],'errors':[],'httpErrors':[],'captures':{},'sourceSHA256':None,'moduleSHA256':{}}
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def save(): (out/'summary.json').write_text(json.dumps(report,ensure_ascii=False,indent=2,default=str),encoding='utf-8')
def require(cond,message):
    if not cond:raise RuntimeError(message)
def step(name,data=None):
    report['steps'].append({'stage':name,'data':data,'utc_ns':time.time_ns()});save();print(name, str(data)[:400],flush=True)
class Handler(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a):pass
server=None
browser=None
try:
    require(html.is_file(),f'Missing actual candidate HTML: {html}')
    html.relative_to(PROJECT)
    require(args.chromium.is_file(),f'Missing Chromium: {args.chromium}')
    report['sourceSHA256']=sha(html)
    report['moduleSHA256']={n:sha(HERE/n) for n in modules}
    handler=functools.partial(Handler,directory=str(PROJECT))
    server=socketserver.ThreadingTCPServer(('127.0.0.1',0),handler)
    threading.Thread(target=server.serve_forever,daemon=True).start()
    url=f'http://127.0.0.1:{server.server_address[1]}/'+quote(html.relative_to(PROJECT).as_posix())+'?qa=1'
    with sync_playwright() as p:
        browser=p.chromium.launch(executable_path=str(args.chromium.resolve()),headless=True,args=['--no-sandbox','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader','--disable-dev-shm-usage'])
        context=browser.new_context(viewport={'width':800,'height':500})
        # This catches the existing native main factory without duplicating actors.
        context.add_init_script(path=str(HERE/modules[0]))
        page=context.new_page()
        page.on('pageerror',lambda e:report['errors'].append(str(e)))
        page.on('console',lambda m:report['errors'].append(m.text) if m.type=='error' else None)
        page.on('response',lambda r:report['httpErrors'].append({'status':r.status,'url':r.url}) if r.status>=400 else None)
        page.goto(url,wait_until='domcontentloaded',timeout=args.timeout)
        page.wait_for_function("window.ep07?.ready",timeout=args.timeout)
        page.evaluate("ep07.pauseRender=true")
        page.wait_for_function("ep07.photoReady",timeout=args.timeout)
        require(page.evaluate("ep07.sessionKind()==='director'&&!!window.__ep07QaActualCastFactory"),'Existing director or main native factory capture failed')
        step('real_page_and_actual_cast_ready',page.evaluate("()=>({scope:ep07.sessionKind(),state:ep07.getDirectorState()})"))
        # Real station UI selection; native Stage5 hand poses produce red pigment,
        # then stamp it onto the actual sign. Never assign state.stamped or pigment.
        page.evaluate("()=>document.querySelector('[data-station=\"5\"]').click()")
        red=page.evaluate("ep07.previewStage5Evidence('red')")
        step('actual_stage5_native_red_contact',red)
        require(isinstance(red,dict) and red.get('ok') is True,'Actual native red paint touch failed')
        stamp=page.evaluate("ep07.previewStage5Evidence('stamp')")
        step('actual_stage5_same_hand_stamp',stamp)
        require(isinstance(stamp,dict) and stamp.get('ok') is True,'Actual native same-hand stamp failed')
        require(page.evaluate("ep07.st[4].m.stationSign.state.stamped===true"),'Physical stamp not present')
        require(page.evaluate("ep07.previewInspection()") is True,'Actual inspection director start denied')
        page.wait_for_function("['await_explicit_cut','stopped'].includes(ep07.inspectionDirectorState()?.phase)",timeout=args.timeout)
        five=page.evaluate("ep07.inspectionDirectorState()")
        step('actual_five_local_bucket_travel_and_red_contact',five)
        require(five.get('phase')=='await_explicit_cut' and five.get('carrier',{}).get('pigment') is True,'Actual bucket paint transfer failed')
        require(any(x.get('kind')=='physical_red_transfer' for x in five.get('events',[])),'Missing director physical red transfer event')
        entity=five.get('carrier',{}).get('entity')
        require(bool(entity),'Missing actual unique carrier identity')
        # Existing station button preserves the carrier only in this exact phase.
        page.evaluate("()=>document.querySelector('[data-station=\"6\"]').click()")
        before=page.evaluate("()=>({state:ep07.getDirectorState(),carrier:ep07.inspectionDirectorState()})")
        step('existing_editorial_cut_to_six',before)
        require(before.get('carrier',{}).get('phase')=='await_explicit_cut','Actual same-carrier cut permission failed')
        # Station 6 default UI seek = 908s, which is already selected/closed.
        # Reposition only the director replay clock to the actual 905s script beat.
        # No scoring action, pigment assignment or forced curtain visibility.
        page.evaluate("()=>{if(ep07.sessionKind()!=='director')throw Error('director only');ep07.game.seek(905,{replay:true});ep07.draw();}")
        actual=page.evaluate("()=>({state:ep07.getDirectorState(),actor:ep07.game.actorState('original'),carrier:ep07.inspectionDirectorState(),curtain:ep07.ship.children.find(o=>o.name==='EP07_DarkBox_ActualDesk'&&o.scale.y>0)?.getObjectByName('observation_window_1')?.getObjectByName('roll_down_curtain')?.scale.y})")
        step('director_technical_seek_905_before_selection',actual)
        a=actual.get('actor',{}); s=actual.get('state',{})
        require(s.get('station')==6 and s.get('sender')=='ji' and s.get('docked') is True and 905<=s.get('elapsed',-1)<908 and not a.get('selectedRoute') and not a.get('lockRemaining') and not a.get('attemptUsed') and not a.get('pending') and not a.get('sealed') and actual.get('curtain',1)<0.1,'Actual original observation not available; refuse to bypass')
        require(actual.get('carrier',{}).get('carrier',{}).get('entity')==entity,'Carrier identity lost after technical director seek')
        require(page.evaluate("ep07.previewInspection()") is True,'Actual six local bucket entry denied')
        page.wait_for_function("['finished','stopped'].includes(ep07.inspectionDirectorState()?.phase)",timeout=args.timeout)
        six=page.evaluate("ep07.inspectionDirectorState()")
        step('actual_six_local_bucket_travel_finished',six)
        require(six.get('phase')=='finished' and six.get('carrier',{}).get('pigment') is True and six.get('carrier',{}).get('owner')==6 and six.get('carrier',{}).get('entity')==entity,'Same bucket actual six-side travel failed')
        page.wait_for_function("(()=>{const x=ep07.lifecycleStats?.();return !x||(!x.photoDrainBusy&&x.queuedPhoto===0)})()",timeout=args.timeout)
        page.evaluate("ep07.draw()")
        require(page.evaluate("ep07.inspectionDirectorState()?.phase==='finished'&&ep07.getDirectorState().elapsed>=905&&ep07.getDirectorState().elapsed<908"),'Actual scene synchronization invalidated the original window observation')
        # Live scene, not screenshots/fake evidence. Load only independent candidate modules.
        for n in modules[1:-1]:page.add_script_tag(path=str(HERE/n))
        result=page.evaluate((HERE/modules[-1]).read_text(encoding='utf-8'))
        require(isinstance(result,dict) and result.get('actualNativeIdentity')=='orig:ji','Live native director candidate refused')
        for name in ('wide','closePNG','handPNG','exteriorPNG','zoomRT','zoomEyePNG'):
            uri=result.pop(name,None);require(isinstance(uri,str) and uri.startswith('data:image/png;base64,'),f'Missing real PNG {name}')
            data=base64.b64decode(uri.split(',',1)[1],validate=True)
            require(data.startswith(b'\x89PNG\r\n\x1a\n'),f'Invalid PNG: {name}')
            file=out/f'{name}.png';file.write_bytes(data);report['captures'][name]={'file':str(file),'sha256':sha(file),'bytes':len(data)}
        step('native_board_and_real_RT_result',result)
        report['candidatePassed']=True;report['browserClean']=not report['errors'] and not report['httpErrors']
        save()
        browser.close();browser=None
except BaseException as exc:
    report['candidatePassed']=False
    report['failure']={'message':str(exc),'traceback':traceback.format_exc()}
    save()
    raise
finally:
    if server:server.shutdown();server.server_close()
    save()
print(json.dumps({'passed':report.get('candidatePassed'),'browserClean':report.get('browserClean'),'summary':str(out/'summary.json')},ensure_ascii=False),flush=True)
