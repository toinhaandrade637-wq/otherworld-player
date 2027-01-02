# 人间乐园 · 林序 R19.4 人物造型室 · R7 界面

[人物制作手册](modeling/README.md) · [林序、周之之、程希复盘](modeling/cases.md) · [Claudia 源码导读](modeling/claudia.md) · [下一位角色复核表](modeling/review.md)

[定妆图](https://toinhaandrade637-wq.github.io/otherworld-player/characters/?v=19.4.r7) · [三维面部](https://toinhaandrade637-wq.github.io/otherworld-player/characters/?v=19.4.r7&mode=3d&view=face) · [三维半身](https://toinhaandrade637-wq.github.io/otherworld-player/characters/?v=19.4.r7&mode=3d&view=half) · [三维全身](https://toinhaandrade637-wq.github.io/otherworld-player/characters/?v=19.4.r7&mode=3d&view=full) · [许可与源码](r19/source/) · [展示资产清单](r19/manifest.json)

按 R7 人物页录屏的操作顺序，入口先显示林序的面部定妆图。左边选择工具，右边设置，人物下方切换景别，底部保留林序和七个空位。右上角 × 和左上角「万界骰庭」均可返回首页。手机竖屏把工具区移到下方。

- 定妆图支持脸型、眉眼、口鼻和身体共 23 项调节。拖动后可按住对比、撤销、重做、还原和保存图片。所有调整仅用于当次定妆图预览，刷新会清空，不修改三维模型。侧向、背面显示原图。
- 「服装造型」可选万界骰庭、巨人住宅、重力倒置城市三套定妆。点击「造型对照」并排看三套原图，点图选回。服装、发型和细节沿用本仓库已有林序素材。
- 顶部「三维模型」使用林序 R19.4 的万界骰庭造型，双手离开裤袋自然垂下。定妆图保留原始姿势。实时面部支持目光跟随、眨眼、轻拖提颊后回弹、柔光补光和背景切换。点右下「机位」展开角度、平移、缩放及按住对照。三维页点服装造型进入定妆图，三套服装未做三维切换。音色、身体动作和 GLB 导出未接入。
- WebGPU 不可用、加载出错或开启节省流量时使用同机位实渲静帧。可查看各角度、三视图和定妆图。保存实渲下载预设机位的原图，不含实时表情和光线调整。无需单独的手部视图。
- 定妆图滚轮切换景别，双击进入纯场景放大检查。三维可滚轮或双指缩放、双击放大、拖动旋转，按 Shift 拖动平移。H 切换纯场景，Esc 退出或还原缩放。手机可双指缩放，静帧放大后直接拖动。

## 更新与检查

- R19.4 调整腕掌宽度、虎口、手背筋腱和手指的弯曲，细化甲面弧度及甲缘。皮肤散射的深度范围覆盖近侧手臂。实时三维在半身或全身视图放大手部、把手移到画面中央时自动调整焦点，静帧使用固定焦点。保留原界面和景别。
- 运行 `node characters/tests/handfocus19.mjs`，从六个取景位置检查手部放大四倍时的对焦和皮肤深度范围。最近手部表面的离焦半径超过 0.7 像素、深度范围漏掉近侧皮肤或未放大时主焦点改变，均视为失败。
- [取回 R19.3 的 R7 界面和原模型](https://github.com/toinhaandrade637-wq/otherworld-player/tree/0587fef5564ce30be675b3b84877f91de875d86b/characters)。

- R19.3 保留垂手站姿。四指按指节分别收拢，拇指与掌弓联动，指背褶纹和甲面随末节方向更新。重做肩袖、翻边、门襟及腰口，裤袋改为窄斜边。窄屏「纯场景」半身按双袖外缘等比取景，实时三维与同机位静帧共用相同的缩放和下边缘位置。布面弯曲对受光的影响改为随顶点平滑插值。
- 运行 `node characters/tests/sleeves19.mjs` 检查最终模型两边袖身、翻边及回折边。接缝间隙达到 0.01 毫米或模型缺件时检查失败。保持半身和全身机位，分别从正面、斜面、两侧及背面复核手指轮廓、褶皱阴影和接缝。此项只检查静态站姿，未覆盖动态抓握。
- [取回 R19.2 的 R7 界面和原模型](https://github.com/toinhaandrade637-wq/otherworld-player/tree/dc2e961ff5943d7b82ea3a5dcbac565dd100343f/characters)。

- 对照 1600 × 900 桌面录屏检查上下栏及人物同轴、右侧滑杆、造型对照和主页往返。横屏 568 × 320 不可让上下栏重叠，竖屏 320 × 568 不可让姓名、景别挡住三视图。三维未启动时不加载渲染器。只允许请求林序的定妆图。已测 Chromium 与模拟触屏，仍需手机真机和不同显卡复核。
- [取回 R19.2 的上一套界面](https://github.com/toinhaandrade637-wq/otherworld-player/tree/3469068782018c0af44a9e650abd878f6954ab11/characters)。

- 入口为 `characters/index.html`，界面和素材独立放在 `r19/` 下。保留旧版 `actors.js` 场景 API 和历史资源。请勿把其他人物的照片包接入此页。
- 修改模型时，同步重建 `runtime/`、17 张透明机位图及 `source/` 中的对应源码。构建步骤在源码压缩包内。实渲和交互初始相机共用全身 0.218、半身 0.366、面部 1.152、眼部 2.15 的缩放参数。刷新资源版本、清单和文件摘要。
- 用源码包中的 `node scripts17/check-nose.mjs runtime/avatar.wasm --strict` 核对鼻部截面中心。用 `python3 scripts17/check-hands.py runtime/avatar.wasm --strict` 和 `python3 scripts17/hands/pocket_fit.py runtime/avatar.wasm --strict` 检查指长、左右差、手臂自交和衣物穿插。检查不覆盖共面重叠、相切或角色相似度。
- 从仓库根目录运行 `node tools/check_scene_ui.cjs`。本地 HTTP 服务启动后，运行 `python3 characters/tests/pages19.py http://127.0.0.1:3000/characters/`，把端口换成实际值。另在支持 WebGPU 的浏览器检查初次加载、左右转向、放大平移、全身、眨眼、换图后重进。已用 Chromium 模拟窄屏，尚未覆盖手机真机。
- [取回上一版 R19 插袋造型和原展示页](https://github.com/toinhaandrade637-wq/otherworld-player/tree/f6d83330e688bb89de41081bec19cc838c68ffe5/characters)。
- [R11 历史展示版本](https://github.com/toinhaandrade637-wq/otherworld-player/tree/1d4cba7e2ef70b4f18b8d29c993022cdc8a49f70/characters)可以独立取回。以下为场景共用接口，和当前人物页分别维护。

## 场景调用

从 `characters/actors.js` 引入。模型为米制、Y 向上、+Z 向前，原点为脚下。身高用于缩放人体基准，鞋帽发梢会使可见包围盒略有差异。调用方管理位置、碰撞、步态同步、灯光、外接道具、声音和卸载。下例位于集数目录内。

```js
import {createCharacter} from '../../characters/actors.js'
const actor = createCharacter({id:'林序', episode:'EP03', costume:'daily', detail:'preview'})
await actor.ready
scene.add(actor.root)
actor.crossfade('walk', 0.24)
actor.pose(1.3, 'walk', {smile:0.15})
actor.setPureScene(true)
actor.dispose()
```

- 八人日常版可在任一集显式选 `costume:'daily'`。集数记录调用环境。新版还没有为各集重做换装，原场景的演员调度维持现状。需要旧版专集演员时可显式导入 `characters/r8/shared.js`。EP03 以后的六人未确认造型仍有调用保护。
- `detail` 可用 `preview` 和 `full`。动作有 `idle`、`walk`、`point`、`watch`、`grip`。每次切换调用一次 `crossfade`，每帧以秒为单位调用 `pose`。按 `actor.walkSpeed` 向前移动可匹配平地支撑步速。右手为 `arms[0].hand`，左手为 `arms[1].hand`。徐主任右手提包，操作使用左手。外接资源应在销毁前卸下。
- 独立页支持 `?mode=3d&cast=2&yaw=45`、`?pureScene=1`、`window.__WORLD__.setPureScene(true)`。共享入口不会创建相机、灯光或动画循环。

## 验证

在仓库根目录运行以下命令。Python 测试使用 Playwright，设置 CHROMIUM 指向本机 Chromium。导出验证可选 `--output` 后接新的本地输出目录。

```sh
node tools/check_scene_ui.cjs
node characters/tests/rig11.mjs
node characters/tests/r11-tops.mjs
node characters/tests/r11-bottoms.mjs
python characters/tests/navigation.py
python characters/tests/room11.py
python characters/tests/reuse.py
python characters/tests/export11.py --full --all
python characters/tests/export11.py --full --bundle
```

复核覆盖桌面和手机宽度的 Chromium 模拟视口、八人五动作写出与回读、选定表面与绑定检查。Blender 复核为实际导入和姿态抽查。没有真机移动端、独立显卡帧率、每个关节角度或每个场景的实地验收。白模和同角度回看见 [制作记录](LESSONS.md)。旧版专用脚本保留为历史回归。
