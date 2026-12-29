# EP07 V38.2 → V39 正式规则候选（隔离契约，正式入口关闭）

**基线**：公开仓库 main `2c83673db647b986e051204eafde11cb2bfd30fe`，`episodes/ep07/v38/src`。仅对 `state.js` 作兼容增量；新建 `formal-session-v39.js` 和负面测试，不写 main、几何、公开仓库。

## 本轮解决什么

- 正式前置为 **6 原身真实首道岸水门 → 同 12 人实体登蓝船 → 3 秒教学样片 → 蓝船第二水幕交换同 12 实体 → 固定脚点准备 10 秒（最后 1 秒安静，长音确认）→ 主钟 00:00**。不允许回拖导演时间条来赋予身份或任务结果。若最新剧本对最后一秒语音或样片输出有进一步修订，只改前置事件合同，保持真实路线验证独立。
- 不自动签收：现有游戏引擎 `beginObservedSubmit` 建立等待真实到达的事务；`confirmObservedSubmit` 只经正式适配器进行。其间时钟推进不会使在途钥匙自动成为成功。未完成/失握/超时原对象返回，不消耗有效尝试；错误真实到达后才触发 90 秒锁定和删除当前窗当前班末段。
- 选择不代替推入，不接受 UI 自传坐标。正式会话内持有私有 Game 实例，读物理适配器快照取得当前真实位置、手接触、原钥 UUID、载座 UUID 与接收人。每段至少三次递增载座样本、进度无大跳（每采样最多 .251），终点实际指定手持才结算。
- 窗内观察与通信独立。真实观察缝的实体光路才能作为观察；双电子渲染屏不能认证真实窗。私窗语音需独立实际设施，公共电话离岸后恢复，不能为了修语音打开遮光帘。本人实际录音控制采样，历史记录只能由拥有该窗的指定发件人从实体回放控件访问。站4 21:00 留两敲，不会误删早段/镜窗。
- 30 秒靠泊为 `[0,30)`。实际到达 29.9 可结算，30.000 不收。白船需要6个真实原身当前都在白船、各自真实越过平面和支撑面，30:00 不收。
- **这不是新玩法页面，不更换现有导演人物动线。** 独立模块作为正式校验器，应由现有同页面控制调用；旧导演预演继续使用原来的回放 Game，彼此不共享成绩。

## 安装/接线

本版 `src/state.js` 已含兼容增量。在现有 HTML 中 `state.js` 后引入 `formal-session-v39.js`（也可加入现有 pack.js）。**先不要打开正式开关**。

```js
const formal = EP07FormalSessionV39.create({
  Game: EP07Game,
  adapter: {
    read() { return nativeSimulation.snapshot(); },
    beginTransfer(side, context) {
      // same real key UUID, physical jaws engaged, proper current route,
      // source and destination hands actually on their hardware
      return physicalTransfer.begin(side, context) === true;
    },
    requestReturn(side, context) { return physicalTransfer.returnSameKey(side, context); }
  }
});
```

以上 nativeSimulation / physicalTransfer 是待联接的实体模拟接口，并非本文件虚构实现。**没有实体机构和完整见证应返回缺失/false，正式就不能开放**。不能从 `currentState.correctRoute`、导演路径标签或预置 answers 构造适配器证据。正式测试只在该私有 Game 内计分；不要把旧 `walker.startFormalRoster` 或导演 `game.seek` 的结果复制进该会话。

### `adapter.read()` 快照（每次交互先刷新实际物理帧）

- `frame`: 单调递增原生模拟步号。状态 tick 接受新快照，陈旧帧不能执行动作。运行中墙钟即使卡顿也照走，>0.25s 或无新帧会中断在途，不模拟缺失动作。
- `actors`: 当前**激活**实体（首次门前只有 6 原身），每行 `{id:'orig:aye'|'mirror:aye'|...,actorUUID,rigUUID,face:'upper'|'lower',frame:'shore'|'blue'|'white'|... ,position:[worldX,worldY,worldZ],supported,collisionFree,active}`。UUID 必须是同一实际对象及骨骼根节点；不应给提前绘制但未出现的镜实体 active。船岸/water 逻辑给标准 frame 名；人在水中可用其他 frame，出口报告支持。首门完成后、第二门、正式钟都要求同12对象。
- `gate`: `{kind:'first'|'second',serial,sourceFrame,destinationFrame,completed,physicalCertified,copiedOnce,crossings:[{id,count:1,fromFace,toFace,continuous,actualPlaneCrossing}]}`。首门岸→岸，原6先真实过界才出现镜6；第二门蓝船→蓝船，同12仅交换面。证据必须由实际位置计算，而非导演剪辑帧。
- `blueBoarding`: `{physicalCertified,ids:[12个id]}`，实际岸→船行走完成。不是 spawn 到候验箱。
- `sample`: `{serial,running,complete,elapsedSeconds,physicalCertified,instructionOnly,usesDemoKey,visibleTrack,showsWrongReturn,noFormalMutation}`。从连续0–3秒开始，演示专用道具不可污染六把真钥。
- `keys`: `[{id:'K1'..'K6',uuid,holderId:'orig:...',phase:'held',actualHandContact:true}]`；原钥编号/持有人按 Game.PAIRS；预备阶段的真实6把必须稳定，同 UUID，镜钥不能混用。正式运输在 windows handoff 证明。
- `voiceActive`: 准备最后1秒必须显式为false；`longCue`: 准备10秒结束且真实长音播放才启动主钟。
- `windows[original|mirror]`: 实际窗体 `{station,visit,physicalFace,bridgeSupported,selector,view,audio,recording,handoff}`。
  - `selector={route:'up'|'down',actorId,contact,atDetent}` 真手拨挡，先调用 `formal.select(side, actorId)`，再真实压槽触发 `formal.push(side,actorId)`。
  - `view={atEyepoint,aperture,physicalPath,relay:false,visible:[实际可见物件描述]}`。前述视域是物理检测；UI嵌屏或摄影机不算。通过 `sampleWindow` 获得可见物件描述，不直接返回正确答案或真人身份。
  - `audio={privateConnected,atMic,voiceAllowed,receivers:{[actorId]:{physicalConnected,atMic,voiceAllowed}}}`；`publicPhone[actorId]={connected,handsetContact,atPhone}`，私窗语音与公共电话分开。
  - `recording={atControls,contact,sample:{serial,tag,waveform,durationSeconds,description}}`；仅实际新 sample serial 可保存一次。
  - `playback[actorId]={station,atControls,contact,connected}` 须由实体回放旋钮给出。调用 `formal.listen(actorId,station)` 按记录原拥有者校验，不凭当前站或同面判断。
  - `handoff={keyId,keyUUID,cradleUUID,senderId,receiverId,route,senderPosition,receiverPosition,senderGrip,receiverGrip,senderAnchor,receiverAnchor,senderHeld,receiverHeld,pushedFully,physicallyCertified,phase:'sender'|'carrier'|'receiver'|'returning',progress:0..1,holderId,sourceReleased,carrierEngaged,receiverCustody,continuousMotion}`。
  - `sender` 起点必须源钥在本人实际手中，槽到底、双实体握稳，未释放；会话内部对接触位移严格实际手/锚点≤35mm、站位一致性<50mm。传送开始后同一 keyUUID、cradleUUID，两端每帧手到真实锚点保持≤35mm、脚点位置与观察样本一致，拨挡固定原路线；carrier 阶段 `holderId='carrier:'+cradleUUID`，`continuousMotion:true` 只能来自真正机构无穿模/连续运动。接收末端 `receiverCustody` 真手实际持有且同UUID才确认。
  - `returns[side]={keyUUID,holderId,phase:'sender',actualHandContact:true}`：错交或中断后实际退回原手才能解除返回占用；即使已离站，也能采集回归证据。
- `boarding[actorId]`: `actorUUID,rigUUID,physicallyCertified,whiteConnected,boardingSupported,destinationFrame:'white',position,previousPosition,boardingAnchor,crossingNormal`。必须同原生人物真实越过接驳平面、当前脚点在白船且所有此前已登人仍在白船。

`formal.start()` 从真6原身岸区开始；每次物理采样后 `formal.tick(dtWallSeconds)`。游戏时钟独立于摄影播放速度。任何正式路由不接导演 seek、初始正确答案或者自动 board。公共状态仅 `formal.publicState()`，私人窗状态 `formal.actorState(side,actorId)`；勿将底层 Game 的 directorState/真实身份映射暴露给玩家。它是离线单机场景契约，不是网络安全或防作弊承诺。

## 验证及边界

```
node qa/state.cjs
node qa/recordings.cjs
node formal-session.test.cjs
```

前两组为仓库现有 state-only 回归；新测试 31 项包括完整六钥/终局、错交锁期、3秒/10秒前置、21:00 录音归属、双窗保密、拒绝导演/过时帧、30秒/30分钟硬截止、同源载座和白船身份连续性。**所有新测试是合成适配器证据/状态契约，不是正式真实玩家跑通，不是实际GPU或三维画质验证。**

尚未实现或认证：所有岸上人体碰撞、第二水幕实际连续定位、真实从收取12把钥匙到暗箱、实际透明槽物理载座/真钥到手交接返回、暗箱真实观察缝光路、自然语音设施以及连续全场景演员动作。因此在正式 UI 尚应保持 V38.2 的 `formalPreflightCertified() = false`，不应以任何本文件测试通过或导演镜头替代实体验收。
