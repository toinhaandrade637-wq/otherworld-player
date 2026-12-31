# EP01 巨人住宅 · 三厘米视角 R59（在制）

## 当前 R59（在制）
R58 优化后 [独立三芯真实动态 QA](v6/qa-chip-safety.html?run=all) 再次 3/3 通过。R59 默认启用经过此验证的有界近处真实支撑退回机制，`chipSafety=legacy` 回到历史逻辑；局部障碍仍阻挡或无法证明支撑时不授予拾取或计分，保留原计时。不代表普通游戏正常通关。
新增独立真实掌印审查 `directorPalmSurfaceFit=1`（导演实物）与 `livePalmSurfaceFit=1`（交互实体接触）选项，六人实际掌心、前置钥匙、持续0.30秒和负例的原生验证通过，默认旧掌印判定无变化，待真实浏览器验收。另有[独立三秒规则演示及十秒准备](v6/qa-rule-demo.html)，只演示实体关系，不向真实游戏授予芯片或计分。详见[证据](v6/evidence/round59-safety-default-and-palm-review/README.md)。

## R58 已有变化
R57 [独立三芯实机 QA](v6/qa-chip-safety.html?run=all) 已全部通过，每枚实体身份、实际支撑、行走拾取和接触交接无提前计分，人工持芯检查点不代表完整游戏。R58 针对地板接缝延迟及0.5mm障碍移动漏复核作了原生精确优化，保持八条实际测试落点不变，待实际浏览器再验，默认规则未改。
R58 提供三项独立实景审查候选：[实体窗帘步行碰撞及真实吊轨](v6/index.html?curtainWalk=solid&curtainRail=mounted)；[装饰玻璃弹珠非金属材质](v6/index.html?shot=understory&marbleDielectric=1)。均保持默认房间布局不变，原生实体结构检查已通过，待实际多视角与步行验证。[证据](v6/evidence/round58-room-detail-review/README.md)

## R57 已有变化
全身机位经 R56 实际浏览器对照通过，默认完整显示猫的头、四爪、尾巴及环境尺度；[旧机位诊断](v6/index.html?shot=cat_body&catBody=legacy)。源材质非金属候选 `catMaterial=dielectric0` 仅实景对照，保留原始色纹和粗糙度，非默认。实体芯片安全退回候选 `chipSafety=nearest` 经过原生实际运动、碰撞、支撑、归属、接触和规则检查，提供[独立 QA 人工检查点](v6/qa-chip-safety.html)，正常游戏默认保持旧逻辑、没有快速授予功能，真实浏览器动态验收尚待完成。详见[证据](v6/evidence/round57-body-and-chip-review/README.md)。

## R56 已有变化
原生对照确认加载同一猫模型可以省去两次完整缓冲复制，源字节、实际几何、材质、纹理和13个静态姿态完全一致。避免 23,413,464 字节的复制操作，不宣称帧率或峰值内存。另有[全身机位候选](v6/index.html?shot=cat_body&catBody=front48)，五种画幅下完整原始猫网格入画，待实景复查，非默认；没有改动物理、材质或剧情。详见[验证记录](v6/evidence/round56-cat-startup-and-body/README.md)。

## R55 已有变化
R54 在线对照中旧猫脸近景看不到脸部，新机位完整显示双眼、双耳、鼻口和胡须，现为默认；[旧机位诊断](v6/index.html?shot=cat_portrait&catPortrait=legacy)。参见[实景对照与原生门禁](v6/evidence/round55-portrait-default/README.md)。短毛猫仍是静态模型，材质及动态游戏未验收。以下 R40 与更早记录仅为历史版本，不代表当前默认实现。

## R40 质感猫脸与巨人镜头修复

默认狸花猫入口现使用 R40 版本的四肢解算。此前静止机位也会重复运行前掌与四腿地面 CCD，短腕骨可能翻到相反肘面，造成脚掌、前肢和后肢局部折叠。当前改为带肘部极点的两段式极点 IK，静止机位保留原生 idle 姿态，接触与行走仍使用实际蒙皮表面测量。默认脸型使用平衡后的 R22 轮廓，胡须根点与凝视中心保持同一脸型坐标，默认身体使用原生 idle。V37 原始歪脸可用 `?catFace=natural` 对照，旧导演身体姿态可用 `?catPose=director`，尾端拉形可用 `?catTail=sculpt`。

R40 还把雕刻脸的凝视中点重新映射到双角膜实际中点，收紧近景眼球光学孔径，并把冷开巨人镜头调整为低机位中长焦，减少胸腔和前腿的透视拉伸。加载封面已换成自然侧听全身镜头。

已通过 `v6/tests/cat-anti-twist-native.mjs`、`cat-natural-silhouette-native.mjs`、`tabby-face.mjs`、`tabby-life-native.mjs`、`tabby_domestic_native.mjs`、`tabby-arc.mjs`、`cat_walk_support_native.mjs`、`src/story_test.js` 和 `src/space_test.js`。这组原生检查不能替代真实浏览器 GPU 画面验收，近景仍需观察耳、脸、毛发和脚掌在连续帧中的外观。

[在线制作台](https://toinhaandrade637-wq.github.io/otherworld-player/#ep01) · [19 镜实拍](https://toinhaandrade637-wq.github.io/otherworld-player/episodes/ep01/v6/review.html#cold) · [单独进入场景](v6/index.html?shot=cold) · [R22 猫脸与棋垫检查](v6/evidence/r22/verification.json) · [R19 猫动作检查](v6/evidence/r19/verification.json) · [R15 历史记录](v6/evidence/r15/verification.json)

## R25 当前变化

沙发蓝灰毛毯默认按原参考落地，真实网格遮挡纳入人物与运输轴行走碰撞；保留旧形态参数 [throwContact=0](v6/index.html?throwContact=0)。实测所有正式首趟站位保持在主连通域，真实38+38审查机位均可实际到达/返回；旧抽象布局仍有非目标数学合法小区被布料实际阻隔，不能从正常演员入口进入。微型观察远离猫时避免不必要的详细准备，附近仍用实际闭合皮肤与真实三角接触。完整实机与最终画质待。

## R24 已有变化

普通暂停预演的3cm步行现在检查猫当前真实蒙皮三角与闭合表面，不进入猫身体。同一姿态复用已经实际变换的几何；若当前观察点在猫体内，按真实家具扫掠寻找外侧合法位置并提示。移动实玩中的3cm观察默认暂不可用（实验参数 `observerCatLive=1`），原人高漫游、角色、道具和真实主钟不改变。实际R23原生静态80步复验，尚不是设备帧率或真实浏览器验收。

## R23 已有变化

保留R22实际渲染对照和自然深色狸花、平铺棋垫。两张藤编椅真实靠背改为沿实际倾斜承重框接合；粉椅参考布偶的足底/躯干贴合真正座面、消除严重陷入。原生实际网格/射线与测得路线占用复验，不替代新GPU图或完整游戏实机验收。


从棋垫上抬头，先让猫爪和六人同框。再看客厅剖视，定位沙发、书桌和粉椅。回到人物视线后，家具仍在相同的位置。实拍页可用左右键逐镜查看。开场、准备、沙发口、救援以及猫的动作均能切换旧帧。脸部和全身可查看同机位灰模。

## 两种毛色与步行

独立页沿用 R20 [自然深色](v6/index.html?shot=cat_portrait)，也可选择 [灰白虎斑](v6/index.html?shot=cat_portrait&catCoat=grey)。两种毛色共用 R22 修正的网格。实拍页以灰白版对照 R19。开场与猫脸近景可切换两种实时毛色，再从同一镜头进入三维。独立页顶部点「步行」可进入原有的方向键、WASD 或四方向单步观察。保留 [鞋交接机位](v6/index.html?shot=shoe_handoff) 和 [顶灯亮度对照](v6/index.html?ceilingRadiance=match)。旧长绒只保留在历史画面和提交里。

## 保留的 R21 机位与步行

装饰橙桌玻璃杯修正真实杯底，保持外形和真实承重。新增 [钥匙插入近景](v6/index.html?shot=lock_focus) 与 [六掌终局全组](v6/index.html?shot=seal_group)，在竖屏中留出实际人物和道具位置，表面被真实物体遮挡时不会视为可见或成功。既有可选地形步态计算复用，原默认及实时玩法不改。第三芯拉带、真实动态观察避让和全部实体玩法仍在制。

## 棋垫与猫脸

[从六人身后仰看](v6/review.html#cold) · [猫脸近景](v6/review.html#cat_portrait) · [棋垫与机关](v6/review.html#green)

冷开场保留人物原来的脚底标高。暗绿和黄褐拼布用颜色、凹凸和粗糙度表现经纬与收褶，撤去高出垫面的绿色长条。准备镜头从棋垫侧前方看两列三排的六人。走位、压布和钥匙落点继续使用原有实体。

复查时先看猫脸的灰模，再切回材质，检查鼻梁、口鼻和颈侧。若再次出现下巴前翘、鼻尖偏向一侧、眼睛与皮肤滑动或脸侧折痕，需回到头部网格和蒙皮复查。自动测试只检查标志点、局部形变和选定姿势，不能判断相貌是否自然。

## 灰白虎斑的动作

[伸爪侧面](v6/review.html#cat_reach) · [外形对照](v6/review.html#cat_coat) · [眼神](v6/review.html#cat_portrait) · [听声](v6/review.html#cat_listen) · [抬爪前](v6/review.html#cat_glint) · [离开银扣](v6/review.html#cat)

冷开从肩胛前移开始伸爪。前腕保持掌面方向，肘关节按上臂和前臂的原长求解。播放和倒回时从同一个站姿开始计算。08:00 随落槽声先转耳再低头。第二段鞋眼反光改瞄准承重木脚露出的侧面，避开猫的后爪和椅面。26:50 从侧上方看人和猫，26:53 镜头切到抬爪一侧，可以看清白袜与银扣之间的间隙。交互模式下切换机位只改相机。

保留[地垫绳结步态选项](v6/index.html?catGait=route&catTerrain=footprint)，本轮画面使用默认步态。沿用 V37 蒙皮和 55 根骨骼。[深色原纹对照](v6/index.html?shot=cat_coat&catCoat=dark)与灰白版共用姿势。鼻尖和下巴对齐双眼中线，耳根、脸颊、嘴边与颈侧平滑过渡。新旧两组坐标分别控制三维轮廓与毛色。瞳孔、虹膜、窗光和眨眼由眼部曲面着色。外层短毛沿三角面取样，继承各自的皮肤骨骼和纹理。胡须和短毛只参与显示，接触由原猫掌网格检测。灯光反射、毛发和眼睑仍有实时近似，口鼻没有独立表情绑定。

## 尺度和机位

| 参照 | 尺寸或用法 |
| --- | --- |
| 客厅 | 16 × 9 × 2.75 米，坐标以米为单位。客厅剖视使用专用近裁面，漫游时恢复房间围护。 |
| 六人 | 身高 30 毫米，观察眼高 27 毫米，通行半径 12 毫米。沿用共享人物骨架。 |
| 绿垫 | 1.84 × 1.54 米，厚 12 毫米。八列七行拼色布、回纹、针脚和角结。 |
| 运输轴 | 直径 6 毫米，卡口高 8 毫米。空轴试行和载芯回收分别检查。 |
| 灰白虎斑 | 沿用仓库 V37 短毛猫，保留蒙皮关节，修改脸颊、口鼻、白胸、足尖、眼神与胡须。近景能看到部分毛丝锯齿。 |

场景内的沙发旧物、书桌图纸、灯罩、七巧板和银扣纹样由本地代码构造。原有图画和家具沿用工程已有资产及许可。屏幕空间接触阴影、材质凹凸和局部反光用于实时预演。玻璃杯用杯壁切面和反光片的两段反射近似，尚未模拟整只杯子的连续折射和手动旋杯。

## 排演和操作

独立场景左上角可选镜头，窄屏用右上角菜单展开。冷开场单独预演，不占主钟。住宅连续预演当前接入 01-01、01-04 至 01-19；01-02、01-03、01-20 的跨场内容和 01-21 的混合尾声尚待衔接，不应视为已完成全部章节或完整实体游戏。场次时点含排演估时。勾选本场六人路线可查运动方向。实体互动中切换审查镜头只换观察位置，不能改变成绩。

| 主钟 | 因果和可复查动作 |
| --- | --- |
| 开始前 | 10 秒观察。倒数结束直接计时。扫地机以 90 秒为周期，近路第 12 秒开始折返，第 15 秒让开。 |
| 08:00 | 沙发下三端张紧，杯影引猫压布。空轴进退不计分。带回虎头芯后须放进对应槽。 |
| 11:30 至 12:45 | 木轴先过，阿野脚跟越线。周之之试压松手后归零，陈默从 12:00 连压 45 秒。救援不暂停主钟。 |
| 15:38 | 第二枚云头芯回垫。继续去粉椅查布环、木刺、鞋和猫爪。 |
| 26:53 至 29:15 | 松手解扣后看银扣与猫爪分离。双鱼芯回槽才打开钥匙腔。 |
| 29:23 至 30:00 | 周之之与林序同握交钥，插好后各按本人掌印。陈默最后按下，30:00 有效，超时失败。 |

进入「路线」的实体游戏区，选择「沙发口试演」或从绿垫起跑。失去支撑会停轴，重新握紧后须等猫爪压实。载芯返回后可由持有人直接送槽。若要交给队友，持芯人和接收人先各自返回绿垫，接收人选择「走到首芯交接位」，再由持芯人选定对方并传递。只有两人保持真实手部接触，所有权才改变。站位被挡时先让开队友或木轴。

## 验证范围

从仓库根目录启动静态服务器 `python3 -m http.server 8000`。在本目录下运行以下检查。浏览器部分需要 Playwright 和 Chromium。可用 CHROMIUM 指定浏览器路径。

```sh
cd v6
node src/story_test.js
node src/space_test.js
node tests/blocking_v742.js
node tests/green_park_route_test.js
node tests/prop-finishes-native.js
node tests/tabby_domestic_native.mjs
node tests/tabby-life-native.mjs
node tests/tabby-arc.mjs
node tests/blocking_shared_tow.cjs
node tests/key-cavity-native.cjs
node tests/free_order_rules_test.js
node tests/tabby-face.mjs
node tests/round20-materials/rug-pile-native.js
EP01_STILLS=/tmp/ep01-r22 node tests/r15-browser.cjs
EP01_COAT=dark EP01_STILLS=/tmp/ep01-r22 node tests/r15-browser.cjs
DIRECT=1 python3 tests/first_live_browser.py
```

导演轨迹采样、原生网格抽查、实际交互和控制器模拟分别记录。六种顺序使用模拟接触验证资源与机关，完整六序的逐网格联排、全部技能组合、鞋带各角度的穿插以及 Windows 和手机实机帧率仍待复验。重型场景首次加载需要解码分块资产，低内存设备可以先看实拍。此版是可交互预演，尚未完成影视成片验收。

[原阶段说明](v6/说明-EP01-实体与材质在制.md) · [上一轮提交](https://github.com/toinhaandrade637-wq/otherworld-player/commit/9853b331440fd1987ac98f1f6518f1d9009972f3) · [资产台账](v6/asset-manifest.json) · [校验清单](v6/SHA256SUMS)
