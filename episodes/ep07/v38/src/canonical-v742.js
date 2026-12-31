(function(root,factory){
  const manifest=factory();
  if(typeof module==='object'&&module.exports)module.exports=manifest;
  if(root)root.EP07CanonicalV742=manifest;
})(typeof window!=='undefined'?window:globalThis,function(){
  'use strict';

  const VERSION='V7.4.2';
  const STATION_SECONDS=180,DOCK_SECONDS=30,ROUND_SECONDS=1080,END_SECONDS=1800,LOCK_SECONDS=90;
  const STATIONS=Object.freeze([
    {station:1,name:'一岛',keyId:'K1',sender:'chen',senderName:'陈默',recipient:'aye',recipientName:'阿野',route:'down'},
    {station:2,name:'二岛',keyId:'K2',sender:'zhou',senderName:'周之之',recipient:'cheng',recipientName:'程希',route:'up'},
    {station:3,name:'三岛',keyId:'K3',sender:'aye',senderName:'阿野',recipient:'zhou',recipientName:'周之之',route:'down'},
    {station:4,name:'四岛',keyId:'K4',sender:'lin',senderName:'林序',recipient:'chen',recipientName:'陈默',route:'down'},
    {station:5,name:'五岛',keyId:'K5',sender:'cheng',senderName:'程希',recipient:'ji',recipientName:'纪衡',route:'down'},
    {station:6,name:'六岛',keyId:'K6',sender:'ji',senderName:'纪衡',recipient:'lin',recipientName:'林序',route:'down'}
  ]);
  const PLAYERS=Object.freeze([
    {id:'aye',name:'阿野'},{id:'zhou',name:'周之之'},{id:'cheng',name:'程希'},
    {id:'ji',name:'纪衡'},{id:'chen',name:'陈默'},{id:'lin',name:'林序'}
  ]);
  const PAIRS=Object.freeze(STATIONS.map(s=>Object.freeze([s.sender,s.recipient])));
  const ROUTES=Object.freeze(STATIONS.map(s=>s.route));
  const BOARD_CUES=Object.freeze({lin:1702.735133,cheng:1717.407491,ji:1734.803987,zhou:1749.728918,aye:1776.465654,chen:1782});
  const BOARD_ORDER=Object.freeze(['lin','cheng','ji','zhou','aye','chen']);

  const DOCK_WINDOWS=Object.freeze(Array.from({length:10},(_,stop)=>{
    const station=stop%6+1,visit=Math.floor(stop/6)+1;
    return Object.freeze({stop,stopIndex:stop,station,visit,dockStart:stop*STATION_SECONDS,dockEnd:stop*STATION_SECONDS+DOCK_SECONDS,
      departureOnly:station===5||station===6,finalBoardingWindow:station===4&&visit===2});
  }));
  const WRONG_HANDOFF=Object.freeze({station:4,visit:1,time:561,clock:'09:21',lockUntil:651,lockClock:'10:51',lockSeconds:LOCK_SECONDS,deleteScope:'current-station-current-window-current-visit-tail'});
  const BOARDING=Object.freeze({whiteShip:'白色归途船',deadline:END_SECONDS,deadlineClock:'30:00',allKeysAt:1644,allKeysClock:'27:24',allOriginalsAt:1782,allOriginalsClock:'29:42',order:BOARD_ORDER});
  const MOBILITY=Object.freeze({
    cabinCount:12,
    cabinPolicy:'fixed-independent-cabin-per-original-and-mirror',
    senderAfterHandoff:'return-to-assigned-blue-ship-cabin',
    receiverAfterHandoff:'return-to-assigned-blue-ship-cabin',
    completedAfterHandoff:'travel-in-assigned-cabin-until-six-keys-then-originals-board-white-ship',
    wrongHandoff:'return-key-lock-window-delete-current-tail',
    missedDeparture:'wait-next-cycle-unless-station-five-or-six'
  });

  // Director replay used by the V7.4.2 build. The state machine and QA read
  // this data instead of maintaining a second route/timing table.
  const AUTHOR_REPLAY=Object.freeze([
    {time:29,action:'record',data:{tag:'一岛_首班尾音',waveform:null,durationSeconds:null,description:'首班不交；本项仅是导演剧本记录位。可复听的接触拟声须在实际连续过桥中留存，不生成虚构波形。'}},
    {time:184,action:'note',label:'二岛上扶手连续湿痕'},
    {time:191.65,action:'select',route:'up'},{time:194,action:'submit',route:'up',delay:6},
    {time:372.7,action:'note',label:'本班碎冰抵达窗端窄沟'},
    {time:373.4,action:'select',route:'down'},{time:374,action:'submit',route:'down',delay:6},
    {time:548,action:'record',data:{tag:'四岛_两下敲击',waveform:[0,1,0,1,0]}},{time:553,action:'select',route:'up'},{time:561,action:'submit',route:'up'},
    {time:551,action:'note',label:'看见熟悉让位，未低头验证断齿'},
    {time:741,action:'select',route:'down'},{time:744,action:'submit',route:'down',delay:2},{time:735,action:'note',label:'挡片落下，实心轨新漆沿背面楼梯接下窗'},
    {time:912,action:'select',route:'down'},{time:914,action:'submit',route:'down',delay:6},{time:909,action:'note',label:'湿旗掀起，最后一梁接入下窗'},
    {time:1091,action:'select',route:'down'},{time:1100,action:'submit',route:'down',delay:6},{time:1085,action:'note',label:'重听首班：船底支架、干木、船身回震；下窗'},
    {time:1628,action:'select',route:'up'},{time:1638,action:'submit',route:'up',delay:6},{time:1621,action:'note',label:'四岛重泊：实心圆缺齿咬合上桥豁口'},
    {time:559,action:'record',data:{tag:'四岛_末段（导演拟音占位）',waveform:[0.12,0.08,0.05],durationSeconds:0.3}},
    ...BOARD_ORDER.map(actor=>({time:BOARD_CUES[actor],action:'board',actor}))
  ].sort((a,b)=>a.time-b.time));

  // Compatibility replay for old QA fixtures. It shares the V7.4.2 route
  // table and is not a second ruleset.
  const LEGACY_REPLAY=Object.freeze([
    {time:29,action:'record',data:{tag:'一岛_尾音与轻刮',description:'首班不交；留最后录音。',waveform:[0.2,0.6,0.24,1,0.1]}},
    {time:184,action:'note',label:'二岛双镜、倒向裂口、实心圆及夹子证据'},{time:188,action:'select',route:'up'},{time:194,action:'submit',route:'up',delay:6},
    {time:364,action:'note',label:'三岛网结、黄铜线和从上往下的冰水'},{time:368,action:'select',route:'down'},{time:374,action:'submit',route:'down',delay:6},
    {time:548,action:'record',data:{tag:'四岛_两下敲击',waveform:[0,1,0,1,0]}},{time:551,action:'note',label:'看见熟悉让位，未低头验证断齿'},{time:553,action:'select',route:'up'},{time:561,action:'submit',route:'up'},
    {time:725,action:'note',label:'五岛油漆工翻牌后确认牌背楼梯和红掌'},{time:728,action:'select',route:'down'},{time:734,action:'submit',route:'down',delay:6},
    {time:905,action:'note',label:'六岛翻观察窗桥牌、检修斗底红漆'},{time:908,action:'select',route:'down'},{time:914,action:'submit',route:'down',delay:6},
    {time:1085,action:'note',label:'重听首班：船底支架、干铁板接触差异；下窗'},{time:1091,action:'select',route:'down'},{time:1100,action:'submit',route:'down',delay:6},
    {time:1621,action:'note',label:'四岛重泊；新轨道接上窗，另放安全梯'},{time:1636,action:'select',route:'up'},{time:1638,action:'submit',route:'up',delay:6},
    {time:1656,action:'cross',actor:'aye'},{time:1658,action:'cross',actor:'zhou'},{time:1660,action:'cross',actor:'cheng'},{time:1662,action:'cross',actor:'ji'},{time:1665,action:'cross',actor:'lin'},{time:1668,action:'cross',actor:'chen'}
  ].sort((a,b)=>a.time-b.time));

  function stationAt(seconds){
    const t=Math.max(0,Number(seconds)||0),stopIndex=Math.min(9,Math.floor(t/STATION_SECONDS));
    const dock=DOCK_WINDOWS[stopIndex];
    return {...dock,docked:t<END_SECONDS&&t<dock.dockEnd};
  }
  function expectedRoute(station,visit=1){return station===4&&visit===2?'up':STATIONS[station-1]?.route||null;}
  function keyWindow(keyId){
    const station=Number(String(keyId).replace(/^K/,''));
    if(!Number.isInteger(station)||station<1||station>6)return null;
    return {station,first:DOCK_WINDOWS.find(x=>x.station===station&&x.visit===1),final:station===4?DOCK_WINDOWS.find(x=>x.station===4&&x.visit===2):null};
  }
  function validate(){
    const errors=[];
    if(ROUTES.join(',')!=='down,up,down,down,down,down')errors.push('routes');
    if(PAIRS.map(x=>x.join('>')).join('|')!=='chen>aye|zhou>cheng|aye>zhou|lin>chen|cheng>ji|ji>lin')errors.push('pairs');
    if(DOCK_WINDOWS.length!==10||DOCK_WINDOWS[0].dockStart!==0||DOCK_WINDOWS[9].dockStart!==1620)errors.push('dock_windows');
    if(WRONG_HANDOFF.lockUntil!==WRONG_HANDOFF.time+LOCK_SECONDS)errors.push('lock_window');
    if(BOARD_ORDER.join(',')!=='lin,cheng,ji,zhou,aye,chen')errors.push('boarding_order');
    return {ok:errors.length===0,errors};
  }
  return Object.freeze({version:VERSION,stationSeconds:STATION_SECONDS,dockSeconds:DOCK_SECONDS,roundSeconds:ROUND_SECONDS,end:END_SECONDS,lockSeconds:LOCK_SECONDS,
    bridgeSwapEachDocking:true,positionProvesIdentity:false,
    players:PLAYERS,pairs:PAIRS,stations:STATIONS,routes:ROUTES,dockWindows:DOCK_WINDOWS,mobility:MOBILITY,wrongHandoff:WRONG_HANDOFF,boarding:BOARDING,boardCues:BOARD_CUES,boardOrder:BOARD_ORDER,
    authorReplay:AUTHOR_REPLAY,legacyReplay:LEGACY_REPLAY,stationAt,expectedRoute,keyWindow,validate});
});
