# 镜像群岛 · V52 船岸衔接与人物动线

[进入制作台](../../../index.html?v=52#ep07) · [纯场景直达](../../../index.html?v=52&people=0#ep07) · [本轮变更与校验值](assets-v52.json)

在制作台选择「空间 → 隐藏人物」或按 **V**。直接打开本章也可使用「隐藏人物」快捷按钮。再按一次，人物回到当前剧情时刻。**H** 单独收起制作台界面。纯场景保留船、岸、桥、固定机关和摆在台上的物件。演员、随身物件与人物投影会从渲染中移除。重复切换不改角色身份、机关时间、计分和已交接的钥匙。纯场景是勘景功能，正式试炼不开放此开关。

进入本章时，首岛地形和图形设备检查并行。自动检查有 1.25 秒时限，这个时限只约束设备检查。已识别的本机硬件先使用快速三维预览。软件渲染、无响应或无法确认硬件时先用简化材质，不等待完整船体贴图。主制作台可在「画质」选择「重开并尝试标准材质」，重开将结束当前预演。兼容入口可用 [流畅预览](../../../index.html?v=52&quality=cpu#ep07)。

在支持标准材质的设备上选择自适应或高画质，可调光束和镜头景深。近景优先取画面中心附近角色的双眼高度，空景对焦机位目标。景深默认关闭，便于核对机关。海港声场也默认关闭，开启后海水、动力与船身声随方位及舱内外衰减，与剧情证据音分开。声音由浏览器合成，不需麦克风。

## V7.4.2 规则清单

`src/canonical-v742.js` 是当前唯一的关卡规则入口。它定义六组交接关系、10 个靠站窗口、四岛 09:21 错交后的 90 秒锁窗和本窗末段录音删除范围，以及 27:24 集齐钥匙、29:42 按林序、程希、纪衡、周之之、阿野、陈默登白船的导演回放。`state.js` 和 `src/qa/canonical-v742.cjs` 共同读取该清单。旧文本回放只保留为兼容测试数据，不再提供第二套路由表。

## V52 船岸与验窗

同页打开「人物动线 → 01 · 入场与双重力」，暂停后拖动进度。下表使用片头预演时间，正式比赛计时从长音开始。

| 片头秒数 | 画面检查 |
| --- | --- |
| 16.9 | 沿出水阶梯跟到岸边，人物保持在画面中。 |
| 26.7 | 十二人沿两面分流。船与岸之间没有离岸灰色浮墩和拉索。 |
| 42、46 | 倒面登船。侧舷通道已展开，验窗桥仍收起。 |
| 61 | 沿走廊跟进独立候验室。最后一人离开通道后才能撤桥。 |
| 93.8、94.22、94.9 | 教学剖面显示夹爪送出示例钥、挡板阻挡、原路退回。 |
| 135、139 | 同一船体上下两面的第二道水幕，换位时维持十二人。 |
| 257 | 接收人已在观察位，十秒准备尚未结束。 |

六岛沿用码头固定防撞垫和船侧轮胎护舷。旧浮墩脚本只保留历史源码，页面不再加载。靠泊、跳板和开窗分别按调度表动作，未模拟缆绳受力。教学专用剖面只影响观察机位，正式操作仍受实体外壳和视窗限制。

## 勘景与复查

初次进入先看靠泊参考图，载入期间可以预选机位。实景就绪后，在「人物动线」选择入场、交钥、全程、白船或六岛的过桥段落。用「机位」进入驾驶室、独立候验室、玻璃走廊或上下船口。照片参考和实时三维分别标识。

- 蓝船总长 37.5 米、型宽 8.8 米。两面各六间候验室，模型内净空约 2.39 × 2.10 × 2.35 米。通道墙面净宽 1.80 米，分段扶手再占用两侧局部宽度。船体与室内共用坐标，驾驶视角按甲板上 1.67 米站立眼高布置。
- 首次破水的镜像伸手、两人转向阿野以及其余镜像依次出现都在第一岛的同一入口。两面平台边缘与出水后的分流是预演调度选择。其后过水幕只换位。十二人按固定身份回蓝船随航，验完一站后不留岸过岛。上下位置不能证明身份。
- 「三秒教学」使用独立示例钥。教学时先移开没有钥匙的空载架，完毕后复位。正式在途交接不允许教学介入。误投时真实持有权不会交给镜像。
- 声场按相机与舱壁、水面的实际相对位置变化。海港声与录音器分离，默认静音。水下衰减和船内早期反射是听感模拟。
- 预演可查调度与构图。正式试炼保留实物接触认证。动作、手掌间距和脚点只证明各自采样条件，手指、衣摆和全部自由视角仍需逐镜复核。未覆盖真机手机、全档 GPU、持续三十分钟正式通关和各设备首开时长。

章节目录下复测

```sh
node src/qa/graphics51.cjs
node src/qa/shore51.cjs
node src/qa/shore_connection.cjs
node src/qa/rules49.cjs
node src/qa/custody51.cjs
node src/qa/audio51.cjs
node src/qa/blocking49.cjs --scene
SWEEP=1 node src/qa/progressive48.cjs
```

最后一项用真实 Three 几何和软件渲染器抽取每条动线的一个时刻，另查片头往返拖动、人物投影、示例钥中心视线、六岛人物显隐、首岛启动和船舱尺寸。投影只检查构图范围，遮挡仍要看实际渲染。交钥适配器测试使用可控的输送架夹具。它与真实原钥轨道测量、导演演示、正式计分分别验收。

## V49 历史浏览器实帧

![一岛靠泊全景](evidence/v49/harbor.webp)

| 桥口 · 上面 | 桥口 · 倒面 |
| --- | --- |
| ![正面桥与岸线](evidence/v49/approach.webp) | ![倒面桥与岸线](evidence/v49/reverse.webp) |
| ![桥板、压条与防锈件](evidence/v49/deck.webp) | ![六个有独立站号的收钥座](evidence/v49/keys.webp) |

[上版同机位](evidence/v49/approach-v48.jpg)可对照岸林、山体斑块、桥板和水面。上版用轻量档，本版用高画质，分辨率及灯光也变化，只用于构图和整体观感对照。另有[角色棚测 A](evidence/v49/rig-a.jpg)和[角色棚测 B](evidence/v49/rig-b.jpg)，用于检查人物差异、服装和眼睑。

## 本轮核对

- 上下海面按当前重力面取实时平面反射。高画质使用深度、太阳阴影和有限采样近似雾中散射。光束强弱随遮挡和视角变化。远景、剖面、穿水镜头和物证光路各自保留原有可见性约束。轻量档及无可用 WebGL 的兼容模式会简化画面。
- 开启木纹、氧化层与钢材表面细节前，先在每段活动桥上按实物尺寸计算纹理坐标，随后合批。银钥座增加 01 至 06 的站号。实体钥匙回收、锁窗或随人移动时沿用原有归属关系。证据机位留在所选重力面，对面可见的结构用于对照。
- 第四岛误交后本班锁窗。第二、三岛已签收时回访封两面。第五、第六岛没有下一班。离岸边界按统一的微秒精度结算。导演预演在 27 分 24 秒集齐六钥，直到 29 分 42 秒第六名原身登船才过关。前五人的过线时刻依据跳板路径推算，供调度使用，手动模式不限定这五个时刻。
- 用同一批 12 个角色实例检查十次停靠。用 5,881 个采样时刻检查白船段，双端扶板握持与六把实体钥匙单独核对。六岛各两面共 24 次中心射线检查覆盖不同剧情时刻。切镜或隐藏人物清空旧反射与镜内缓存。
- Chromium 的 WebGL2 软件光栅化环境验证了上下海面、景深、反射和倒面首次切灯。兼容模式的制作台测试覆盖 1260 × 760 与 390 × 844 视口、六段过桥显隐前后画面和状态、声场启停。95 段动线在后台线程与本地计算两种路径下均可装载。上述结果不代表手机或独显帧率，也不代表每一帧都经过视觉审核。
- 人物仍是程序化风格，皮肤、头发、室内接触阴影和远处重复建筑仍可改进。正式入口现在会在实体水门完成、12 个原生 rig 同步、NavWorld 支撑后，自动让原人沿真实船内路径到钥架，完成原始 `ship.key_i` 的手部接触、抬升越唇、抽出、携带回位，再安装 native ledger。六站交接优先使用同一原始对象的真实座入、夹持、连续运输、收件手释放和回退。当前仓库已通过离线链路与实体网格 QA。执行环境没有可用本地 Chromium 二进制，远程 Chrome 已验收部署版门户、水门、六站定位和白船入口，不能把远程旧部署当作本地改动的完整实帧证明。历史测试 `roster.cjs` 仍覆盖旧的 fail-closed 断言，新测试另查钥架准备与同一对象运输。

在本目录以 Node.js 22+ 运行下列检查。最后一项还需 Python、Playwright 和 Chromium，可用环境变量 CHROMIUM 指定浏览器路径。

```sh
node src/qa/canonical-v742.cjs
node src/qa/formal-causal-chain-v742.cjs
node src/qa/native-rack-preparation-v742.cjs
node src/qa/native-key-transfer-v742.cjs
node src/qa/state.cjs
node src/qa/recordings.cjs
node src/qa/people-collision.cjs
node src/qa/actors49.cjs
node src/qa/surfaces49.cjs
node src/qa/blocking49.cjs
node src/qa/blocking49.cjs --scene
node src/qa/cabin_entities.cjs
node src/qa/entity_quality.cjs
node src/qa/shore_connection.cjs
node src/qa/progressive48.cjs
NO_WORKER=1 node src/qa/progressive48.cjs
python src/qa/studio49.py
```

## 版本沿革

[统一制作台](../../../index.html?v=52#ep07) → 人物动线 / 空间。V42已确认线上基线 `e35d1a739a86577fa76728b55c52b31121c7c3e6`，历史版本保留。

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
**正式整关的实体前置与原钥链已经接入。** 开局准备阶段会实际走到钥架并逐帧释放六把原钥，正式时钟只在六把钥匙均保持原人手部挂接后开始。正式交接走同一原始对象的实体运输架状态机，收件释放后才提交规则结算，失败时沿原架回退。完整六站连续浏览器实走仍受本环境缺少 Chromium 二进制影响，已经用离线实体 QA、传输 QA 和远程部署版门户检查覆盖可执行路径。声道、现场录音与独立硬件 FPS 仍不在本轮承诺范围。画面仍有低模、山地平滑、局部过亮以及人物玩偶感，不宣称电影级。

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
