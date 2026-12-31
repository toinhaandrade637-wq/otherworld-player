(function(){
'use strict';
const $=id=>document.getElementById(id),iframe=$('stage'),run=$('run'),stop=$('stop'),save=$('save'),status=$('status'),details=$('details'),p=new URLSearchParams(location.search);
const one=(k,v)=>p.getAll(k).length===1&&p.get(k)===v,expected=p.get('mainSha'),api=()=>iframe.contentWindow?.EP01;
let running=false,cancelled=false,parentEpoch=0,evidence=null,initialParentEpoch=0,targetAPI=null;
document.addEventListener('visibilitychange',()=>{parentEpoch++;});
function report(s,d){status.textContent=s;if(d!==undefined)details.textContent=JSON.stringify(d,null,2);}
function assert(x,m){if(!x)throw Error(m);}
function equal(a,b){return JSON.stringify(a)===JSON.stringify(b);}
function med(a){const b=a.slice().sort((x,y)=>x-y),i=b.length>>1;return b.length%2?b[i]:(b[i-1]+b[i])/2;}
function stats(a){return{samples:a,min:Math.min(...a),median:med(a),max:Math.max(...a)};}
const pause=()=>new Promise(r=>setTimeout(r,0));
async function visibleFrames(){await new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(Error('可见帧等待超时')),120000);requestAnimationFrame(a=>requestAnimationFrame(b=>{clearTimeout(timer);if(b<=a)reject(Error('父页面帧未前进'));else resolve();}));});}
function guard(){
 assert(!cancelled&&!document.hidden&&document.visibilityState==='visible'&&parentEpoch===initialParentEpoch&&api()===targetAPI,'观察页面中断或切换');
 const s=targetAPI.ordinaryLosQA.state();assert(s.bootReady&&s.contextOK&&s.visible&&s.contextEpoch===0&&s.visibilityEpoch===0&&!s.liveMode&&!s.storyPlaying&&!s.clockOn&&!s.walking&&!s.preview,'实际场景、图形上下文或静止状态中断');return s;
}
function rule(s){return{game:s.game,liveRule:s.liveRule};}
function sourceState(s){const {renderFrame,renderCalls,dirty,...rest}=s;return rest;}
async function servedHash(){
 const scripts=[...iframe.contentDocument.scripts].filter(n=>{try{return new URL(n.src).pathname.endsWith('/src/main.js')}catch(_){return false}});
 assert(scripts.length===1,'实际 main.js 地址不唯一');
 const url=scripts[0].src,response=await fetch(url,{cache:'no-store',credentials:'same-origin'});
 assert(response.ok&&response.url===url,'实际版本源响应不可核对');
 const bytes=await response.arrayBuffer(),hash=[...new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))].map(x=>x.toString(16).padStart(2,'0')).join('');
 assert(hash===expected,'当前服务器 main.js 哈希与指定发布版本不一致');
 return{url,sha256:hash,bytes:bytes.byteLength,loadedScriptElement:url,resourceTiming:iframe.contentWindow.performance.getEntriesByName(url).map(x=>({name:x.name,initiatorType:x.initiatorType,transferSize:x.transferSize,decodedBodySize:x.decodedBodySize})),scope:'Published source URL response digest, not a claim that browser exposes executed original bytes.'};
}
function proof(x){return{ok:x.ok,block:x.block,hits:x.hits,origin:x.origin,point:x.point};}
function checkPair(a,b,tag,inventory){
 assert(a.path===('notch cupSight loopAbility'.split(' ').includes(tag)?'special-full-tree':'original-full-tree'),'原始路径错误');
 const special=['notch','cupSight','loopAbility'].includes(tag);
 assert(b.path===(special?'special-full-tree':String(inventory.threeRevision)!=='160'?'revision-full-tree':inventory.unknown.length?'unknown-custom-full-tree':'bounded-native'),'有界／保留特殊光路／实际未知自定义方法回退路径错误');
 assert(equal(proof(a),proof(b)),'完整真实有序命中或第一阻挡不等：'+tag);
}
function point(s,id,kind){const a=s.actors.find(x=>x.id===id).position;if(kind==='down')return[a[0],-.045,a[2]];return[a[0]+.018,a[1]+.023,a[2]+.012];}
// Hardcoded tags/anchor names correspond to public source cases, not state achievements.
// Exact actual actor positions and authored target vectors come from the current paused source.
const groups=[
 {t:70,rows:[['aye','takeChip','chip1'],['aye','takeChip','down'],['aye','takeChip','near'],['aye','notch','sofa']]},
 {t:720,rows:[['chen','pressRescue','lever'],['chen','takeSecond','chip2'],['chen','takeSecond','near']]},
 {t:1200,rows:[['cheng','cupSight','cups'],['ji','loopAbility','hook'],['cheng','takeThird','chip3']]},
 {t:1755,rows:[['cheng','depositThird','slot2'],['zhou','takePhysicalKey','key'],['zhou','takePhysicalKey','near']]},
 {t:1762.98,rows:[['lin','handoffPhysicalKey','key'],['lin','handoffPhysicalKey','near']]},
 {t:1766.84,rows:[['lin','insertPhysicalKey','lock'],['lin','insertPhysicalKey','down']]},
 {t:1780,rows:[['zhou','pressOwnPalm','palm'],['zhou','pressOwnPalm','near']]}
];
function resolvePoint(s,id,k){
 const story=iframe.contentWindow.EP01Story,a=story.anchors;
 if(k==='near'||k==='down')return point(s,id,k);
 const xz=k==='palm'?story.palms[id]:k==='slot2'?a.slot[2]:a[k];
 assert(Array.isArray(xz)&&xz.length===2,'原场景标记不存在');
 return[xz[0],story.floorHeight(xz)+.003,xz[1]];
}
stop.onclick=()=>{cancelled=true;stop.disabled=true;report('已请求停止；本页不推进游戏。');};
save.onclick=()=>{if(!evidence)return;const blob=new Blob([JSON.stringify(evidence,null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='ep01-ordinary-los-actual-browser-ab.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);};
if(!one('ordinaryLosQA','1')||p.getAll('mainSha').length!==1||!/^[a-f0-9]{64}$/.test(expected||'')){report('缺少明确单值检查选项和发布 main.js SHA256。');return;}
iframe.src='index.html?v=ep01-r66-ordinary-los-qa&qa=1&ordinaryLosQA=1';
const wait=setInterval(()=>{try{const x=api(),b=iframe.contentWindow?.EP01Boot;if(b?.firstDrawFailed){clearInterval(wait);report('真实首帧失败，未进行检查。',b.firstDrawFailure);return;}if(x?.ready&&b?.firstFrameRendered&&x.ordinaryLosQA){clearInterval(wait);run.disabled=false;report('真实首帧完成，等待手动启动。');}}catch(e){clearInterval(wait);report('真实场景不可访问。',String(e));}},250);
run.onclick=async()=>{
 if(running)return;running=true;run.disabled=true;stop.disabled=false;save.disabled=true;cancelled=false;initialParentEpoch=parentEpoch;targetAPI=api();
 evidence={scope:'Actual same-instance native ordinary LOS CPU A/B, fixed director poses only; no game tick, scores, artificial mesh, FPS or GPU performance claim. Optical tags are original path controls, not optical success proof.',result:'incomplete',groups:[],initial:null,final:null,source:null};
 try{
  assert(targetAPI?.ordinaryLosQA,'缺少实际只读接口');evidence.source=await servedHash();const q=targetAPI.ordinaryLosQA;
  assert(targetAPI.graphicsQuality.set('standard')!==false,'标准固定画质设置失败');await visibleFrames();
  const baseline=guard();evidence.initial=baseline;const initialRule=rule(baseline);
  for(const group of groups){
   const beforeSeek=guard();assert(targetAPI.story.seek(group.t,true)!==false,'无法选择现有导演时点');
   const start=performance.now();let s;
   do{await visibleFrames();s=guard();if(performance.now()-start>180000)throw Error('实际静止画面未完成');}while(s.dirty);
   assert(s.storyT===group.t&&equal(rule(s),initialRule)&&s.quality==='standard'&&s.renderFrame>beforeSeek.renderFrame,'导演时点改变真实规则或画质');
   const inventory=q.inventory(),row={pose:s,previousRenderFrame:beforeSeek.renderFrame,inventory,rows:[]};evidence.groups.push(row);
   for(const [id,tag,k] of group.rows){
    const now=guard();assert(equal(sourceState(now),sourceState(s)),'同一取样姿态改变');
    const target=resolvePoint(s,id,k),aTimes=[],bTimes=[],orders=[];
    // Two untimed warm rounds, including reverse order; measured alternating AB/BA.
    for(const order of [['original','bounded'],['bounded','original']]){const rr={};for(const m of order)rr[m]=q.query(id,target,tag,m);checkPair(rr.original,rr.bounded,tag,inventory);}
    let first=null;
    for(let j=0;j<12;j++){
     guard();const order=j%2?['bounded','original']:['original','bounded'],rr={};for(const m of order)rr[m]=q.query(id,target,tag,m);
     checkPair(rr.original,rr.bounded,tag,inventory);if(!first)first=rr;else assert(equal(proof(first.original),proof(rr.original)),'静止同一射线重复结果改变');
     aTimes.push(rr.original.ms);bTimes.push(rr.bounded.ms);orders.push(order.join('/'));
    }
    const after=guard();assert(equal(sourceState(after),sourceState(s))&&equal(rule(after),initialRule),'取样改变实体、规则或摄像机');
    row.rows.push({id,tag,anchor:k,target,original:stats(aTimes),bounded:stats(bTimes),orders,originalPath:first.original.path,boundedPath:first.bounded.path,fullOriginal:proof(first.original),fullBounded:proof(first.bounded),all12Exact:true});
    report('实际同姿态 A/B '+group.t+' · '+tag,{originalMedian:med(aTimes),boundedMedian:med(bTimes),hits:first.original.hits.length,block:first.original.block,path:first.bounded.path});await pause();
   }
  }
  const end=guard();evidence.final=end;assert(equal(rule(end),initialRule),'真实游戏状态改变');
  const rows=evidence.groups.flatMap(x=>x.rows),special=rows.filter(x=>x.originalPath==='special-full-tree'),normal=rows.filter(x=>x.originalPath==='original-full-tree'),blocked=normal.filter(x=>!x.fullOriginal.ok),clear=normal.filter(x=>x.fullOriginal.ok);
  assert(special.length===3&&blocked.length>0&&clear.length>0,'缺少实际特殊、阻挡或畅通负控');
  evidence.summary={rows:rows.length,actualBlocked:blocked.length,actualClear:clear.length,specialOriginal:special.length,actualAuthoredNoopCounts:evidence.groups.map(x=>x.inventory.authoredNoop.length),unknownCustomFallbackRows:normal.filter(x=>x.boundedPath==='unknown-custom-full-tree').length,unknownCustomScope:'If no actual unknown custom exists, this fallback is not exercised in this actual browser; never add fabricated geometry.',all12Exact:true,gameRuleUnchanged:true,contextEpoch:end.contextEpoch,childVisibilityEpoch:end.visibilityEpoch,parentVisibilityEpoch:parentEpoch};
  evidence.result='actual-browser-native-cpu-parity';report('真实原生射线 A/B 通过；未开始游戏或计分。',evidence.summary);
 }catch(e){evidence.failure={reason:String(e),current:targetAPI?.ordinaryLosQA?.state?.()??null};report('检查未通过／未完成，已停止。',evidence.failure);}
 finally{running=false;stop.disabled=true;save.disabled=false;}
};
})();
