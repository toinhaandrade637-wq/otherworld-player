"""Reproducible EP06 Web Audio check. Requires Python Playwright and Chromium.
No GPU, external requests or live microphone/speaker permissions are needed.
"""
import json
from pathlib import Path
import os
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]
SCRIPT = r"""async () => {
 const {sceneAudio,transmission}=await import('./acoustics.js');
 const {PerspectiveCamera}=await import('../../assets/props/vendor/three-r170/three.module.min.js');
 const rate=48000;
 function rig(pos,direction=-1){
  const ctx=new OfflineAudioContext(2,Math.round(1.2*rate),rate);
  const camera=new PerspectiveCamera();
  const s={tide:0,gate:0,hidePeople:false,moving:-1,action:'',index:0,actionTime:0};
  const engine=sceneAudio(ctx);
  function pose([x,y,z]){
   camera.position.set(x,y,z);camera.lookAt(x,y,z+direction);camera.updateMatrixWorld(true)
  }
  pose(pos);
  function tick(mode='walk',x=14,z=-2){
   engine.update(s,camera,ctx.currentTime,mode,[x,z]);
   return engine.inspect()
  }
  return {ctx,s,engine,pose,tick}
 }
 function rms(buf,start=.5,end=1.1,reference=null){
  let peak=0;
  const a=Math.round(start*rate),b=Math.round(end*rate);
  const channels=[0,1].map(ch=>{
   const x=buf.getChannelData(ch),y=reference?.getChannelData(ch);
   let energy=0;
   for(let i=a;i<b;i++){
    const v=x[i]-(y?y[i]:0);
    if(!Number.isFinite(v))throw Error('Invalid PCM');
    peak=Math.max(peak,Math.abs(v));energy+=v*v
   }
   return Math.sqrt(energy/(b-a))
  });
  return {left:channels[0],right:channels[1],peak}
 }
 async function stereo(dir){
  // All six water sources are west of this listener. A 180-degree
  // camera turn must put the same ambient mix in the opposite ear.
  const r=rig([35.25,-.82,3.48],dir);
  r.tick('orbit');
  return rms(await r.ctx.startRendering())
 }
 async function walk(pure,move){
  // Same pose, same wet path and identical seeded water in all three cases.
  // Pause on an audio quantum, then trigger a stride, never a wall timer.
  const r=rig([14,1.68,-2]),{ctx,engine,s}=r;
  s.hidePeople=pure;engine.pure(pure);r.tick();
  const event=ctx.suspend(.4),render=ctx.startRendering();
  await event;
  const state=r.tick('walk',move?14.7:14);
  await ctx.resume();
  return {pcm:await render,state}
 }
 async function inFlight(move){
  const {ctx,engine,s,tick}=rig([14,1.68,-2]),x=move?14.7:14;
  tick();
  const [stride,hide,show,restored]=[.4,.425,.49,.56].map(t=>ctx.suspend(t));
  const rendering=ctx.startRendering();
  await stride;tick('walk',x);await ctx.resume();
  await hide;s.hidePeople=true;engine.pure(true);tick('walk',x);await ctx.resume();
  await show;const muted=engine.inspect().actorGain;
  s.hidePeople=false;engine.pure(false);tick('walk',x);await ctx.resume();
  await restored;const live=engine.inspect().actorGain;await ctx.resume();
  return {pcm:await rendering,muted,live}
 }
 async function compareTails(){
  // Identical update times in the reference keep the moving river envelope
  // phase-aligned while we measure the dry signal and convolution decay.
  const {pcm,muted,live}=await inFlight(true),reference=(await inFlight(false)).pcm;
  return {muted,live,initial:rms(pcm,.40,.425,reference).peak,
    tail:rms(pcm,.46,.49,reference).peak,returnTail:rms(pcm,.53,.65,reference).peak}
 }
 // Warm Chromium's HRTF database independently of the comparison renders.
 await stereo(-1);
 const west=await stereo(-1),east=await stereo(1);
 const baseline=await walk(false,false),person=await walk(false,true),empty=await walk(true,true);
 const pos=rig([13,1.68,-2]),street=pos.tick('play');
 pos.pose([0,1.68,4.1]);const cabin=pos.tick('play');
 pos.pose([9,.6,7]);const river=pos.tick('play');
 const line=[.10,.02,0,-.02,-.10].map(h=>{
  pos.pose([9,-1.25+h,7]);return pos.tick('play').submerged
 });
 pos.pose([-2.5,1.68,.4]);pos.s.gate=1;
 const impact=pos.tick('play');
 const gate=[-2.5,0,2.5].map(x=>[0,1,2,3].map(g=>transmission([x,1.6,.1],[x,1.6,2],g)));
 const window=transmission([0,1.68,2.6],[0,1.68,4.1],0);
 const door=transmission([2.5,1.68,4.1],[0,1.68,4.1],0);
 return {west,east,gate,window,door,line,street,cabin,river,impact,toggle:await compareTails(),
  actor:person.state,empty:empty.state,water:rms(empty.pcm),
  foot:rms(person.pcm,.4,.65,baseline.pcm),residual:rms(empty.pcm,.4,.65,baseline.pcm)}
}"""


def serve(route):
    path = urlsplit(route.request.url).path
    if path == '/episodes/ep06/':
        route.fulfill(content_type='text/html', body='<!doctype html><link rel="icon" href="data:,">')
    elif path in ('/episodes/ep06/acoustics.js', '/assets/props/vendor/three-r170/three.module.min.js'):
        route.fulfill(path=ROOT / path[1:], content_type='text/javascript')
    else:
        route.abort()


def main():
    failures = []
    with sync_playwright() as driver:
        browser = driver.chromium.launch(headless=True, executable_path=os.getenv('CHROMIUM'),
                                         args=['--no-sandbox', '--disable-gpu'])
        page = browser.new_page()
        page.route('**/*', serve)
        page.on('pageerror', lambda err: failures.append(str(err)))
        page.on('console', lambda msg: failures.append(msg.text) if msg.type == 'error' else None)
        page.goto('http://127.0.0.1/episodes/ep06/')
        d = page.evaluate(SCRIPT)
        browser.close()
    print(json.dumps(d, indent=2, ensure_ascii=False))
    assert not failures, failures
    assert d['west']['left'] > 1.05*d['west']['right'] > 0
    assert d['east']['right'] > 1.05*d['east']['left'] > 0
    assert d['water']['left'] > 1e-6 and d['water']['right'] > 1e-6
    assert d['foot']['peak'] > 1e-5 and d['residual']['peak'] < d['foot']['peak']*.01
    toggle = d['toggle']
    assert toggle['muted'] == 0 and toggle['live'] == 1
    assert toggle['initial'] > 1e-5 and max(toggle['tail'], toggle['returnTail']) < 1e-6
    assert d['actor']['actorVoices'] and not d['empty']['actorVoices']
    assert d['empty']['actorGain'] == 0 and d['actor']['actorGain'] > 0
    for zone in ('street', 'cabin', 'river'):
        state = d[zone]
        assert state['zone'] == zone and state['voices'] >= 6 and state['mono'] and state['hrtf']
    assert len(set(d['street']['impulseLengths'])) >= 3
    assert d['cabin']['wet'] > d['river']['wet']
    assert d['line'][0] == 0 and d['line'][-1] == 1
    assert all(a < b for a,b in zip(d['line'], d['line'][1:]))
    for i, row in enumerate(d['gate']):
        assert all((value < .99) == (g > i) for g, value in enumerate(row))
    assert d['window'] < d['door']
    assert d['impact']['ducks'] > d['street']['ducks']


if __name__ == '__main__':
    main()
