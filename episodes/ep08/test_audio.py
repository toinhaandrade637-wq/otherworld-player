"""Probe the EP08 Web Audio graph on the CPU renderer with Playwright Chromium."""
import argparse
import functools
import json
import threading
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

from playwright.sync_api import sync_playwright


class Handler(SimpleHTTPRequestHandler):
    def log_message(self, fmt, *args):
        pass


# Observe actual connections. The two analyser taps have no outputs, do not
# replace any nodes, and never feed an additional signal into the destination.
PROBE = """
const raf = window.requestAnimationFrame.bind(window);
window.requestAnimationFrame = f => f.name === 'tick' ? 0 : raf(f);
window.audioTest = (() => {
 const connect = AudioNode.prototype.connect;
 let ctx;
 const panners = new Set(), impulses = new Map(), master = new Map();
 function tap(node, group) {
   if (group.has(node)) return;
   const meter = node.context.createAnalyser();
   meter.fftSize = 2048;
   connect.call(node, meter);
   group.set(node, meter);
 }
 AudioNode.prototype.connect = function (...args) {
   const result = connect.apply(this,args);
   if (args[0] instanceof AudioDestinationNode) {
      ctx = this.context;
      tap(this,master);
   }
   if (this instanceof PannerNode) panners.add(this);
   if (this instanceof ConvolverNode) tap(this,impulses);
   return result;
 };
 const wave = new Float32Array(2048);
 function peak(group) {
   let v = 0;
   for (const meter of group.values()) {
     meter.getFloatTimeDomainData(wave);
     for (const x of wave) v = Math.max(v, Math.abs(x));
   }
   return v;
 }
 function direction() {
   const xyz = name => ['X','Y','Z'].map(axis=>ctx.listener[name+axis].value);
   return {forward:xyz('forward'), position:xyz('position'),
      camera:camera.position.toArray(), aim:camera.getWorldDirection(v3()).toArray()};
 }
 function hardware() {
   return {real:ctx instanceof AudioContext, rate:ctx.sampleRate,
     output:ctx.destination.channelCount, seconds:ctx.currentTime,
     hrtf:[...panners].filter(p=>p.panningModel==='HRTF').length,
     convolution:[...impulses.keys()].filter(c=>c.buffer)
       .map(c=>[c.buffer.numberOfChannels,c.buffer.duration])};
 }
 // Drive the production listener and, when requested, the same WASD sweep as tick().
 // Time, ramps and convolution are always advanced by the browser's audio thread.
 async function read(ms,walking=false) {
   const begin=performance.now();
   let last=begin, values=[];
   do {
     const now=performance.now();
     if(walking) frameWalk(Math.min(.05,(now-last)/1000));
     last=now;
     foley08.frame();
     const s=foley08.inspect();
     values.push({duck:s.duck,wet:s.wet,peak:s.peak,actorPeak:s.actorPeak,
       ambientPeak:s.ambientPeak,out:peak(master),verb:peak(impulses)});
     await new Promise(ok=>setTimeout(ok,16));
   } while(performance.now()-begin<ms);
   const max={},min={};
   for(const k of Object.keys(values[0])) {
     max[k]=Math.max(...values.map(v=>v[k]));
     min[k]=Math.min(...values.map(v=>v[k]));
     if(!Number.isFinite(max[k]+min[k])) throw Error('Invalid audio sample '+k);
   }
   return {max,min,last:foley08.inspect(),frames:values.length};
 }
 return {read,hardware,direction};
})();
"""


def run(page):
    log = {}

    def sample(name, ms=420, walk=False):
        result = page.evaluate('([ms,w])=>audioTest.read(ms,w)', [ms, walk])
        log[name] = result
        return result

    def pose(name, x, z, dx=0, dy=0, dz=1):
        page.evaluate('''([x,z,dx,dy,dz])=>{
          camera.position.set(x,eye08,z);
          camera.lookAt(x+dx,eye08+dy,z+dz);camera.updateMatrixWorld();
        }''', [x, z, dx, dy, dz])
        state = sample(name)['last']
        axes = log[name]['axes'] = page.evaluate('audioTest.direction()')
        for actual, expected in [(axes['forward'], axes['aim']), (state['forward'], axes['aim']),
                                 (axes['position'], axes['camera'])]:
            assert max(abs(a-b) for a, b in zip(actual, expected, strict=True)) < .025, axes
        return state

    def step(name):
        page.evaluate('''()=>{
          survey(true);feet={x:0,z:-5.98};heading=Math.PI;tilt=0;viewpoint();foley08.frame();
        }''')
        page.keyboard.down('w')
        try:
            result = sample(name, 800, True)
        finally:
            page.keyboard.up('w')
        assert page.evaluate('feet.z') > -5.12, name
        return result['max']

    # Use the real one-shot keydown binding. K has no player command.
    page.keyboard.press('k')
    page.wait_for_function("foley08.inspect().state==='running'", timeout=8000)
    def engine(state):
        return next(b for b in state['beds'] if b['x']==.3 and b['z']==-6)

    def clock(value):
        page.evaluate('(t)=>{elapsed=t;moves.forEach(f=>f(t,0))}', value)

    clock(0)
    inside = pose('coach', 0, -5.3)
    assert inside['on'] and not inside['pure'] and inside['master'] > 0, inside
    assert inside['beds'] and all(b['pan']=='HRTF' for b in inside['beds']), inside
    assert log['coach']['max']['out'] > 0, 'silent destination'
    pose('turn', 0, -5.3, 1, .31, 0)
    blocked = engine(pose('shut', 0, -1.3))
    clock(2)
    outside = pose('platform', 0, -1.3)
    clear = engine(outside)
    assert not engine(inside)['blocked'] and blocked['blocked'] and not clear['blocked'], (blocked, clear)
    assert blocked['cutoff'] < clear['cutoff'], (blocked, clear)
    assert inside['zone']=='carriage' and outside['zone']=='canopy', (inside, outside)
    assert abs(outside['wet']-inside['wet']) > .001, (inside, outside)
    pose('coachOpen', 0, -5.3)
    edge = [inside['wet']]
    for z in [-4.5, -3.8, -3.35, -3.23, -3.1, -2.78, -2.1, -1.3]:
        page.evaluate('(z)=>{camera.position.z=z}', z)
        edge.append(page.evaluate('async()=> (await audioTest.read(110)).last.wet'))
    log['wetCrossing'] = edge
    low, high = sorted([inside['wet'], outside['wet']])
    assert any(low+.05*(high-low) < v < high-.05*(high-low) for v in edge[1:]), edge

    before = step('steps')
    page.keyboard.down('h')
    page.keyboard.down('h')  # hardware key-repeat must not undo the first press
    page.keyboard.up('h')
    muted = sample('fadeActors', 390)['last']
    hidden = step('noSteps')
    page.keyboard.press('h')
    visible = sample('restoreActors', 390)['last']
    after = step('stepsAgain')
    assert muted['pure'] and muted['actors'] < .002, muted
    assert not visible['pure'] and visible['actors'] > .9, visible
    assert min(before['actorPeak'], after['actorPeak']) > 1e-6, (before, after)
    assert hidden['actorPeak'] < 1e-6 and min(hidden['ambientPeak'], hidden['out']) > 0, hidden

    def toggle():
        page.locator('#options').click()
        page.locator('#contents button').filter(has_text='现场音效').click()

    toggle()
    page.evaluate('foley08.event(story)')
    sample('fadeAll', 500)
    off = sample('off', 180)
    assert not off['last']['on'] and off['max']['out'] < 1e-6, off
    toggle()
    resumed = sample('on', 600)
    assert resumed['last']['on'] and resumed['max']['out'] > 0, resumed

    # Use an actual door and its action position. Invalid commands must not
    # trigger the door cue. Trigger the valid cue directly so rebuilding the
    # room on slow CPU-only browsers cannot hide its short attack from meters.
    page.evaluate('''()=>{
      story={...opening08(),act:'open',who:2,covered:true,choices:Array(6).fill('leave'),
        returned:[0,1,2,3,4,5]};
      buildWorld();feet=goalFoot();faceTarget();refresh();foley08.frame();
    }''')
    baseline = sample('quietDoor', 680)['last']['duck']
    assert not page.evaluate("issue('invalid')")
    invalid = sample('invalid', 170)
    assert abs(invalid['min']['duck']-baseline) < .01, invalid
    page.evaluate('foley08.event(story)')
    door = sample('door', 500)
    assert door['min']['duck'] < baseline-.01 and door['max']['out'] > 0, door
    recovered = sample('release', 1800)['last']
    assert abs(recovered['duck']-baseline) < .025, recovered
    hw = log['native'] = page.evaluate('audioTest.hardware()')
    assert hw['real'] and hw['rate'] == recovered['rate'] and hw['hrtf'] > 0, hw
    assert recovered['impulses'] > 0 and recovered['channels'] == 1 and hw['output'] == 2, recovered
    assert hw['convolution'] and all(c == 2 and t > 0 for c, t in hw['convolution']), hw
    assert max(log[k]['max']['verb'] for k in ['coach','platform','door']) > 0, hw
    return log


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--chromium', help='Defaults to Playwright Chromium.')
    parser.add_argument('--out', type=Path)
    args = parser.parse_args()
    directory = Path(__file__).resolve().parents[2]
    serve = functools.partial(Handler, directory=str(directory))
    with ThreadingHTTPServer(('127.0.0.1', 0), serve) as server, sync_playwright() as pw:
        threading.Thread(target=server.serve_forever, daemon=True).start()
        try:
            browser = pw.chromium.launch(executable_path=args.chromium,
                args=['--disable-dev-shm-usage', '--disable-webgl'])
            page = browser.new_page(viewport={'width':480, 'height':288})
            errors = []
            page.on('pageerror', lambda e: errors.append(str(e)))
            page.on('response', lambda r: errors.append(str(r.status)+' '+r.url) if r.status>=400 else None)
            page.add_init_script(PROBE)
            page.goto('http://127.0.0.1:%d/episodes/ep08/' % server.server_port)
            page.wait_for_function('window.EP08?.ready', timeout=210000)
            assert page.evaluate('renderer.cpu')
            results = run(page)
            assert not errors, errors
            if args.out:
                args.out.write_text(json.dumps(results, indent=1, ensure_ascii=False)+'\n', encoding='utf-8')
            print('audio passed', results['native'], 'wet', results['wetCrossing'],
                  'duck', results['door']['min']['duck'], 'peak', results['door']['max']['out'])
        finally:
            server.shutdown()


if __name__ == '__main__':
    main()
