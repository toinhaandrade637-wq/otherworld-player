# 天工 · 机械王国　EP05 / R5

[统一制作台](../../index.html?ep05=r5#ep05)　·　[独立三维入口](index.html)　·　[独立审查与对照图](REVIEW.md)　·　[资产表](asset-manifest.json)　·　[校验](SHA256SUMS)

本集使用《人间乐园》第一季 V7.4.2 分场剧本 05-01 至 05-12、06-00 前的机械居民尾声、同版世界观与锁定规则。2026-12-30 提供的 20 张图用于研究建筑轮廓、比例关系、材料和车辆构造。参考平面标注 V7.2，断桥与接力的顺序按 V7.4.2 处理。旧资产表 A20 和仓库早期 25 分钟过闸稿保留在历史资料中。参考原图、整份新剧本和用户附件不公开上传。

![水闸回廊，R5 纯场景软件预览](empty/quay.webp)

点「Blender 样片」可从 R4 留档中查看高架飞驰、蒸汽之城和核心与图纸。滑块比较同一时刻、同一机位的 Cycles 静帧与软件三维预览。点「返回三维」回到原来的操作界面。样片用于检查光影与材质，互动部分继续由浏览器绘制。

## 人物与声音

- 选择「隐藏人物」或在场景获得焦点后按 P，保留车辆、建筑、灯光与机关。点击「显示人物」恢复。开关在当前标签页内记忆，切机位、排演与挑战时保持。隐藏人物会一起隐藏交接牌等手持物，装载机位直接展示落座后的核心。分镜也有对应的无人版。纯场景时暂时收起带人物的 Blender 留档。
- 选择「开启声音」启动 Web Audio。走近水闸、主轴、蒸汽阀和车间，声音的方向、距离和空间感会随听点变化。切回「关闭声音」释放音频上下文。默认静音。
- 在制作台「显示」菜单，或独立页「景深」按钮切换近景对焦，也可在三维画面内按 F。人物近景优先选择靠近画面中心的可见眼位。手动构图后以环绕目标为准。步行与全图不虚化。

## 四种使用方式

- 勘景时，在底部 35 个机位之间切换，拖动环看、滚轮缩放、右键平移。H 切换净画面。日光、柔光、黄昏改变场内光源和天空。相机按钮输出当前三维画面。车辆单品机位默认隐藏人物，可在空间菜单恢复。
- 选择「剧情排演」按场次观看，可暂停、拖回、跳段和变速。准备倒计时 10 秒。排演和挑战动作播放时让出底部视野，暂停排演或等待下一步发令时恢复机位条。排演压缩 30 分钟故事时间，中间场次钟点为排演估算。28:16 开始塔坡，29:54 左轮折偏，29:58 卡榫到位，30:00 白线未对齐、灯灭，切黑后转入尾声。拖动后可选择「跟拍」。
- 选择「接力挑战」，10 秒准备结束才启动独立 30 分钟计时。按屏幕提示领料、完成三车两轮测试、驱动接力、压低刹、修轮、在两条交接区交棒、人工推车、合体装载和验灯。可以在动作之间切换观察机位，不能靠切换机位获得完成记录。挑战允许提前完赛，成功必须入槽、咬合、主轴运转且亮灯。每一动作由玩家发令，转向、关节和部分车速由排演系统控制。
- 「步行勘景」沿有支撑的中央路线双向通行，桥叶闭合。W/S 或画面按键控制前后，A/D 在走廊内侧移，Shift 加速，拖动转头。步行不是自由穿楼或车辆驾驶模式。路线面板内有「全域动线图」，右侧色标对应三棒和合体路线。

## 坐标和调度

Y 向上，1 单位为 1 米。表内尺寸为本轮建模和通行选择，参考图没有标定尺寸。

|区域|位置或尺寸|动作约束|
|---|---|---|
|集合广场、零件架|中心 X -75，集合 Z -30，料架 Z -12 至 10|六名玩家从钟楼下穿入，师傅留在玩家运输线外|
|制造、试车|车道 X -84、-75、-66，车间至 Z 44，测试段到 Z 72|中心线间隔 9 米，先空载再带载，低刹移到小腿外侧|
|中继赛道|中心线约 291 米，桥口 7 米|起点 Z 66，第一棒断桥落轮后修复。等待组在桥合拢时先到位|
|两次交棒、终点|X 20，Z -11 / -36 / -61|来车中心过线、交接在区内，双手间距不超过牌长 0.295 米|
|合体台|中央 Z -66，三条坡脚 Z -76|核心停放在台上，比赛期间不跟车，三辆车同时到场才合体|
|主塔|中心 X 20、Z -120，厅面高 8 米，中央坡道净铺面宽约 8 米|前后轴分别采样坡面。四人牵引、一人后推、一人压刹。核心底心目标 (20,8.65,-116)|

|道具|宽 × 高 × 长，米|
|---|---|
|浴缸车|1.355 × 1.200 × 2.482|
|轮椅车|1.355 × 1.458 × 2.354|
|柜门车|1.575 × 1.244 × 2.369|
|合体车|2.239 × 1.593 × 3.608|
|动力核心含外部构件|0.932 × 1.044 × 0.964|

## 制作与复查

在仓库根目录启动 HTTP 服务，打开本集入口。复查需 Node 22 或更高版本，打包需 Python 3。测试直接运行三维几何、骨骼与判定，替换画布和外部贴图加载。逐帧碰撞脚本会比规则测试花费更多时间。

```sh
node episodes/ep05/test.mjs
node episodes/ep05/audit.mjs
node episodes/ep05/clearance.mjs
python3 episodes/ep05/pack.py EP05.html
(cd episodes/ep05 && sha256sum -c SHA256SUMS)
```

- [基础流程](checks.json)覆盖 35 个机位、完整挑战、重复取件、超时和剧情结局。[动作与反例](audit.json)列出 78 次拒绝和三组完整通关。[道路实测](clearance.json)按车体和场地三角面复查路面、桥端、装载、塔坡和槽基。测试覆盖与限制见[分段审查](REVIEW.md)。
- WebGL 2 的高画质模式用场内环境反射、方向光、阴影与体积蒸汽。浮点渲染可用时为运河增加镜像相机、裁剪、水纹及近景景深。较慢的设备会精简材质与光影。WebGL 不可用时，Canvas 软件光栅器绘制同一套模型与机位，近处金属使用屏幕空间反射，屏外物体无法准确反射。移动时降低分辨率，静止后补绘。若两种渲染都不可用，可用分镜继续排演和挑战。
- 人物是风格化骨骼角色。手指按动作合拢，未逐指计算压力。装拆、传递和尾声接车包含压缩动作。车辆沿规定路线行进。尚未完成自由驾驶、全刚体碰撞、布料与皮肤仿真、成片混音和多设备实机验收。

### 复查图像与交互

以下命令在仓库根目录执行。分镜输出到独立文件夹。控制测试会模拟渲染器，镜面测试会故意触发一次反射失败以验证回退。

```sh
d=$(mktemp -d)
npm install --prefix "$d" @napi-rs/canvas@0.1.100
export NODE_PATH="$d/node_modules"
node episodes/ep05/linkage.mjs
node episodes/ep05/pixels.mjs
node episodes/ep05/reflection.mjs
for tier in normal low boards; do node episodes/ep05/controller.cjs EP05.html "$tier" || exit 1; done
node episodes/ep05/preview.mjs frames/preview both
```

## 在 Blender 中复现

网页样片保留 [R4 出片时的工程](https://github.com/toinhaandrade637-wq/otherworld-player/tree/0eaddd650c2009c3f92cfd90eef48f59e78a94fb/episodes/ep05)。滑块另一侧使用 R4.1 的同机位预览。R5 调整了机械、人物、运河与表面。重新导出的快照会有差异，实时镜面和景深由浏览器计算。

导出器使用本集网格、当帧人物姿势、相机、颜色、法线、粗糙度和蒸汽数据。输出为固定姿势的场景快照，动作逻辑仍保存在网页工程。实测 Blender 4.3.2 和 @napi-rs/canvas 0.1.100。可在仓库外安装导出依赖。

```sh
d=$(mktemp -d)
npm install --prefix "$d" @napi-rs/canvas@0.1.100
NODE_PATH="$d/node_modules" node episodes/ep05/export.mjs frames hero forge detail
SAVE_EP05_BLEND=1 blender -b -t 6 -noaudio --python-exit-code 1 -P episodes/ep05/cycles.py -- frames hero 1440 20
blender -b -t 6 -noaudio --python-exit-code 1 -P episodes/ep05/cycles.py -- frames forge 1344 20
blender -b -t 6 -noaudio --python-exit-code 1 -P episodes/ep05/cycles.py -- frames detail 1280 24
NODE_PATH="$d/node_modules" node episodes/ep05/resolve.mjs frames hero forge detail
```

结果写入 frames 目录。设置 SAVE_EP05_BLEND=1 时会同时打包贴图并保存该镜头的 .blend。网页在 film 目录使用同名 WebP，R4 使用 frames/resolved 子目录里经亮度引导降噪、按质量 90 转码的文件。默认经双边滤波合成，支持 OpenImageDenoise 的安装可选用 DENOISE_EP05=1。重渲染的噪声与细节会受平台、采样和滤波影响。

## 材质与许可

在仓库根目录运行 `NODE_PATH="$d/node_modules" node episodes/ep05/surfaces.mjs` 可重建墙石、铜材、钢铁、木板、板岩和弯道铺石的六组图像。每组含颜色图、切线空间法线图和线性三通道图，红、绿、蓝分别记录高度、粗糙度和裸露金属覆盖度。

场景使用独立的石材、瓦、青铜、氧化铁、黄铜、木材、搪瓷和皮革表面。金属划痕与氧化色、粗糙度及高度来自程序纹理。复用本仓 Three.js r170（MIT）及其 OrbitControls、RoomEnvironment。使用已存于仓库的 Poly Haven CC0 图像 [white_plaster_rough_01](https://polyhaven.com/a/white_plaster_rough_01)（Rob Tuytel）与 [cobblestone_pavement](https://polyhaven.com/a/cobblestone_pavement)（Charlotte Baglioni），[通道及来源](../ep07/v38/textures/v45/manifest.json)。原项目美术与故事权利仍按仓库声明保留。
