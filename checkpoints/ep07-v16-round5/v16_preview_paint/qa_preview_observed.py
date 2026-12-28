#!/usr/bin/env python3
"""Independent *actual browser* compositor measurement; do NOT run concurrently
with heavy render QA. This script is supplied but has not been executed here.
Uses CDP screencast frames rather than asking app to draw or read WebGL.
"""
from pathlib import Path
import argparse,base64,functools,http.server,threading,time,json,io
from urllib.parse import urlparse
import numpy as np
from PIL import Image,ImageOps
from playwright.sync_api import sync_playwright
a=argparse.ArgumentParser()
a.add_argument('--site',required=True,type=Path)
a.add_argument('--poster',required=True,help='exact catalog relative poster URL/path')
a.add_argument('--child',required=True,help='exact catalog relative nested archive HTML path')
a.add_argument('--chromium',required=True,type=Path)
a.add_argument('--scene',default='ep07')
a.add_argument('--out',required=True,type=Path)
a.add_argument('--software',action='store_true');a.add_argument('--timeout',type=int,default=240000)
args=a.parse_args();site=args.site.resolve();args.out.mkdir(parents=True,exist_ok=True)
reference=Image.open(site/args.poster).convert('RGB')
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a):pass
srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(H,directory=str(site)))
threading.Thread(target=srv.serve_forever,daemon=True).start()
# For EP07 dock frames at desktop aspect: right mountain and left vessel,
# away from center spinner, top menus and bottom film strip. On another
# scene verify/replace these ROIs against its actual catalog poster.
rois=[(.60,.29,.82,.43),(.22,.62,.47,.72)]
report={'scene':args.scene,'poster':args.poster,'child':args.child,'software':args.software,'rois':rois,'frameCount':0,'matched':None,'childNetwork':None,'errors':[]}
def save(): (args.out/'report.json').write_text(json.dumps(report,ensure_ascii=False,indent=2,default=str))
def compare(raw):
    im=Image.open(io.BytesIO(raw)).convert('RGB')
    ref=ImageOps.fit(reference,im.size,method=Image.Resampling.BILINEAR)
    rows=[]
    for x0,y0,x1,y1 in rois:
        w,h=im.size;coords=tuple(round(v*z) for v,z in zip((x0,y0,x1,y1),(w,h,w,h)))
        aa=np.asarray(im.crop(coords).resize((96,96)),dtype=float);bb=np.asarray(ref.crop(coords).resize((96,96)),dtype=float)
        c=np.corrcoef((aa@[.2126,.7152,.0722]).ravel(),(bb@[.2126,.7152,.0722]).ravel())[0,1]
        mae=float(np.abs(aa-bb).mean());rows.append({'correlation':float(c),'RGB_mae':mae,'std':float(aa.std())})
    return rows
try:
    with sync_playwright() as p:
        flags=['--no-sandbox','--disable-dev-shm-usage']
        if args.software:flags+=['--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader']
        b=p.chromium.launch(executable_path=str(args.chromium),headless=True,args=flags)
        page=b.new_page(viewport={'width':800,'height':500},device_scale_factor=1)
        page.on('pageerror',lambda e:report['errors'].append(str(e)))
        page.add_init_script("""(()=>{
        window.__externalElementTiming=[];
        try{const o=new PerformanceObserver(l=>{for(let e of l.getEntries())if(e.identifier?.startsWith('ow-stage-preview-'))window.__externalElementTiming.push({identifier:e.identifier,renderTime:e.renderTime,loadTime:e.loadTime,startTime:e.startTime})});o.observe({type:'element',buffered:true});}catch(_){}
        })()""")
        cdp=page.context.new_cdp_session(page)
        cdp.send('Page.enable');cdp.send('Network.enable')
        def request(e):
            if urlparse(e['request']['url']).path.endswith('/'+args.child) and report['childNetwork'] is None:
                report['childNetwork']={'wallTime':e.get('wallTime'),'monotonicCDP':e.get('timestamp'),'url':e['request']['url']}
        cdp.on('Network.requestWillBeSent',request)
        def frame(e):
            # Ack quickly; frame metadata.timestamp, not Python callback time,
            # represents when Chromium captured this actual compositor sample.
            cdp.send('Page.screencastFrameAck',{'sessionId':e['sessionId']})
            report['frameCount']+=1
            if report['matched'] is not None:return
            raw=base64.b64decode(e['data']);rows=compare(raw)
            if all(r['correlation']>.93 and r['RGB_mae']<24 and r['std']>6 for r in rows):
                report['matched']={'timestamp':e.get('metadata',{}).get('timestamp'),'ROI':rows,'frameIndex':report['frameCount']}
                (args.out/'first-matched-poster.jpg').write_bytes(raw);save()
        cdp.on('Page.screencastFrame',frame)
        cdp.send('Page.startScreencast',{'format':'jpeg','quality':86,'maxWidth':800,'maxHeight':500,'everyNthFrame':1})
        start=time.monotonic()
        page.goto(f'http://127.0.0.1:{srv.server_address[1]}/index.html#{args.scene}',wait_until='commit',timeout=args.timeout)
        page.wait_for_function("window.OWStudio?.getState?.()?.ready===true&&document.querySelector('#stage-poster')?.hidden===true",timeout=args.timeout)
        report['wall_ms']=round((time.monotonic()-start)*1000)
        report['root']=page.evaluate("""()=>({timing:window.OWPortalTiming,external:window.__externalElementTiming,nav:performance.getEntriesByType('navigation').map(x=>({start:x.startTime,domContentLoadedEventEnd:x.domContentLoadedEventEnd,responseEnd:x.responseEnd})),posterResource:performance.getEntriesByType('resource').filter(x=>x.name.includes('webp')).map(x=>({url:x.name,start:x.startTime,responseEnd:x.responseEnd,duration:x.duration}))})""")
        e=report['matched'];n=report['childNetwork'];tm=e and e.get('timestamp');nt=n and n.get('wallTime')
        report['knownPosterPaintBeforeChildRequest']=True if tm is not None and nt is not None and tm<nt else None
        report['note']='null is inconclusive: sampled compositor frames may miss a short-lived poster; do not call it a failure or assert paint occurred earlier without evidence.'
        cdp.send('Page.stopScreencast');b.close();save()
finally:
    srv.shutdown();srv.server_close();save()
