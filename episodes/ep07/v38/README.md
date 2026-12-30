# 镜像群岛 · V48 渐进载入与人物动线（在制）

[统一制作台](../../../index.html#ep07) → 人物动线 / 空间。V42已确认线上基线 `e35d1a739a86577fa76728b55c52b31121c7c3e6`，历史版本保留。

## V48 · 从同一个画面进入人物动线

首次选择镜像群岛时，先显示标明版本的历史参考。可以先选机位，实际场景完成首帧后切到最后选择的机位。预览不参与当前版本的实景截帧。首站同时准备上下层，桥、接件人、暗箱和脚下承重都装配完成后再切换。其余岛屿按需构建。悬停或键盘聚焦会提前计算候选岛的地形，省流量模式跳过这一步。「设置」可查看本次可操作耗时、已建岛数和复用情况。

从静止勘景暂时回总览或看骰子，在设备内存允许时，制作台会让原场景休眠 90 秒。返回时恢复原画面和人物显隐。只允许一个活动画面。设备报告内存不足 4 GB、正在实走或试炼、仍有对象在装配、上下文丢失或手动重新载入时都重新打开。跨到其他重型场景时仅在设备报告至少 8 GB 时保留休眠。离开人物动线会结束本段预演。刷新页面会重新组装模型。

- 初始 HTML 所列本地脚本由 12,852,408 字节减至 4,456,087 字节。四块独立岸岩网格共 2,301,078 字节，拆出的 WebP 共 2,374,146 字节，均另计。这些是源文件长度，不能换算为等待时间或网络流量。来源与许可沿用原船舱和 Poly Haven CC0 扫描清单。没有更换原地形、船体或路线数据。
- IndexedDB 只保存按版本校验的计算结果，未写入人物选择、相机和游戏状态。改动地形、纹理算法或数据格式时须同步更新 stream48.js 中的版本和网页脚本版本。缓存失效或后台线程不可用会在本地重算。文件方式打开时保留原扫描数据脚本回退。
- 在目录 episodes/ep07/v38 使用 Node.js 22 或更新版本执行下列测试。第一项使用内存存储模拟 IndexedDB 克隆，逐项比较 15 组冷算与回读。第二、三项使用模拟 DOM、实际三维网格和兼容绘制器，分别检查后台线程和本地计算。最后一项检查切出与返回、低内存释放、上下文失效和强制重开。

```sh
node src/qa/worker48.cjs
node src/qa/progressive48.cjs
NO_WORKER=1 node src/qa/progressive48.cjs
node src/qa/portal48.cjs
```

以 V47 为对照，六岛十二面逐面核验网格属性、实例矩阵、世界变换、索引与每面 10,935 个高度采样，摘要一致。95 条目录中抽测六条接收人路线的启动、定位、绘制、退出和回访。上述核验不覆盖所有机位及剧情时刻。首次访问仍需建模和图形编译。无 WebGL 时使用简化材质和深度缓冲预览，不能用于验收摄影材质、精确镜面、实时帧率或正式关卡。未测实体手机、独立显卡及浏览器主动回收缓存后的长时运行。

## V47 当前审查

[本轮实体动线、物证与限制](V47-ITERATION-AUDIT.md) · [S1实际接触拟声留存](V47-S1-EVIDENCE-QA.md) · [水幕材质](V47-WATER-LOOKDEV-QA.md) · [三岛排水实体](V47-S3-PHYSICAL-DRAIN-QA.md) · [六岛有限镜面](V47-S6-FINITE-MIRROR-QA.md) · [人物步行换面](V47-INSPECTION-WATERGATE-QA.md) · [程序化离线参考](V47-CINEMATIC-CITY-RESEARCH.md)。正式入口仍关闭。

## V46 历史审查

[本轮全局审查与剩余缺口](V46-ITERATION-AUDIT.md) · [Megascans研究](V46-MEGASCANS-AND-GAMEPLAY-RESEARCH.md) · [航段与角色](V46-ROUTE-MOTION-QA.md) · [水幕真实机位](V46-WATERGATE-CAMERA-QA.md) · [二/三岛实体物证](V46-S2-S3-PHYSICAL-EVIDENCE-QA.md) · [真实接件锚点](V46-NATIVE-RECEIVER-QA.md) · [一岛地貌](V46-S1-LOOKDEV-QA.md) · [六岛物证](V46-S6-PROPS-QA.md) · [双原钥工程夹具](evidence/v46-double-custody/README.md)。仍是工程制作预演，正式游戏关闭。

## V45 历史审查

[联合全局实修与边界](V45-WHOLE-FLOW-AUDIT.md) · [实物接件](V45-RECEIVER-PHYSICAL-QA.md) · [同原钥领出与保管](V45-KEY-RACK-CUSTODY-QA.md) · [四岛侧卸](V45-S4-PHYSICAL-RECEIVING-QA.md) · [场景材质](V45-COASTAL-MATERIAL-QA.md) · [角色材质](V45-CHARACTER-LOOKDEV-QA.md) · [性能与拒收候选](V45-PERFORMANCE-RESULTS.md) · [独立审查](V45-INDEPENDENT-FINAL-REVIEW.md)。正式全关不开启。

## V44 历史审查

[全局实操审查](V44-WHOLE-FLOW-AUDIT.md) · [船岸连续实走](ORDINARY-CROSS-V44-QA.md) · [水幕摄影](opening-review-v44.md) · [原生交钥与真实存钥](native-key-v44-QA.md) · [统一网页验收](V44-PORTAL-QA.md) · [独立缺项审查](V44-INDEPENDENT-REVIEW.md)。

V44 修复桥缝、倒船控制、连续跨接和原生工位、公用键独占与局部保管，按真实q.rows跟随航段机位，实际器件失败停轨；三岛局部冲洗排水已实测。正式全关和影视美术仍未认证。

## V43 历史增量

- 真实遮光轨机壳从悬浮黑块改为封闭钢板、带实际船壳接触支架、真实检修板、滑门和遮光密封；上下舌片与滑门实体扫掠和原五岛物证光路复验。
- 二岛同K2局部原生操作：真人在上/下窗均须实际签收，镜像即使在旧预设正确窗也错退锁90秒。真实站侧孔径、滑门联动、真实实槽与两端握持；实际物件归指定真人手的帧才结算。独立受控工程时钟测试，不是公开全关。
- 上舱真实REC手部按下6mm与释放，独立实际WebAudio私有电声两舱隔离、作用域/实物口坐标及实时浏览器AudioWorklet采样。真实说话/六站全流程仍待接入。
- 手动角色同一12身份保留、允许航行移动和靠泊操作分离；无已认证实际开局就拒绝进入正式模式。单页暗箱机位提示与换面等待实际画面，继续保留原步行与截图。
- 一岛原扫描网片重新贴合地貌，消除棕硬浮块并改善岩面RGB；仍未达到最终真实影视标准。未合入仍未完整验收的S3地形和湿网候选。

[本轮实体、局部玩法、声道、画面证据](V43-PHYSICAL-OPERATION-AUDIT.md) · [二岛K2实际例证](NATIVE-K2-V43-QA.md) · [原子结算补充](NATIVE-K2-V43-QA-latest.md) · [V42全部实走/航段/终局](FORMAL-CONTRACT-V42-PHYSICAL-AUDIT.md)。

## 仍未完成
**正式整关依旧保持关闭。** 当前实现有导演预演、独立真实局部物理事务和实走，不是完整实时玩家游戏。真实开局、六把原钥完整链、声道/实际现场录音、所有物证以及正式实时计分的联合输入尚缺，软件帧耗和硬件FPS未认证。画面仍有低模、山地平滑、局部过亮以及人物玩偶感，不宣称电影级。

### 新增可复验
```
node native-k2-transaction-v43-check.cjs up original postreceipt-release
node native-k2-transaction-v43-check.cjs down original
node native-k2-transaction-v43-check.cjs up mirror
node native-k2-transaction-v43-check.cjs up original late
node native-k2-transaction-v43-check.cjs up original release
node manual-walk-motion-check.cjs
node private-acoustics-v43-geometry-check.cjs
node recorder-press-v43-check.cjs
node v43-transfer-housing-check.cjs
node v43-transfer-privacy-key-sweep.cjs
node optic-v41-scan-painted-check.cjs
node receiver-live-nav-v41-check.cjs
node tracks.cjs
```
实际浏览器工程声道测试为 `private-acoustics-v43-browser-check.html`（不属于玩家页面）。
