# 人间乐园 · 林序 R19.2 人物造型室

[人物页](https://toinhaandrade637-wq.github.io/otherworld-player/characters/?v=19.2) · [全身](https://toinhaandrade637-wq.github.io/otherworld-player/characters/?v=19.2&view=full) · [面部](https://toinhaandrade637-wq.github.io/otherworld-player/characters/?v=19.2&view=face) · [定妆图](https://toinhaandrade637-wq.github.io/otherworld-player/characters/?mode=photo&cast=0) · [模型源码及许可](r19/source/) · [展示资产清单](r19/manifest.json)

目前只展示林序的万界骰庭造型。其余七个位置禁用，无缩略图。沿用旧链接中的其他角色编号时会显示空位。单独的手部入口已合并到半身和全身，可直接放大查看。三维模型双手离开裤袋自然下垂，定妆图保留最初的插袋姿势。这一版还在调整静态造型，未验收抓握、走动和表演时的手指接触。

首屏显示半身实渲。支持 WebGPU 的设备载入后可拖动旋转、眨眼。软件渲染器可能需要更长时间。加载失败、不支持 WebGPU 或开启节省流量时，仍可浏览各角度的固定机位实渲、三视图及定妆图。页面上的保存按钮下载当前预设机位的原图。

- 滚轮或双指缩放，双击放大，点击倍率还原。选择平移工具或按住 Shift 拖动，可检查局部细节。静帧放大后直接拖动即可平移。
- 按住对照按钮显示相应定妆图。左右键切换角度，H 切换纯场景，Esc 退出纯场景或还原缩放。
- 桌面版取消右侧面板。实时画布以窗口宽度取景，缩放和平移作用于相机投影。手机竖屏的控制栏位于画面下方。

## 更新与检查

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
