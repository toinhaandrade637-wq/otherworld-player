# 人间乐园 · 八人共用角色 R11

[定妆图](https://toinhaandrade637-wq.github.io/otherworld-player/characters/) · [三维审看](https://toinhaandrade637-wq.github.io/otherworld-player/characters/?mode=3d&cast=0) · [徐主任](https://toinhaandrade637-wq.github.io/otherworld-player/characters/?mode=3d&cast=6) · [林序哥哥](https://toinhaandrade637-wq.github.io/otherworld-player/characters/?mode=3d&cast=7) · [历次造型与修图](archive.html) · [资产清单](assets.json) · [来源与许可](r11/NOTICE.md)

默认打开定妆图。点击肖像或衣装可放大、保存，方向键切换人物。定妆图包括 20 套造型的 99 个视角，周之之的万界骰庭造型没有单独背面。三维页使用本轮重做的八套日常造型。切换到三维时保留人物，返回定妆图时保留已选服装。旧版各集造型、修图和轮廓对照保存在历史入口。

当前处于三维审看阶段。已完成三轮关键帧复核，尚未通过真人特写成片验收。主要限制是发际和鬓角的束状轮廓、耳下至下颌肤色过渡、帽檐阴影和部分站姿相似。皮肤为参考点拟合的三维控制网格与局部肤色采样，存在参考光照残留。眼部采用眼窝、角膜起伏、眼睑形变和纹理采样，暂不能独立转动眼球。徐主任的正面分辨率有限，面部纹理由较清晰的斜侧图补样。发束与头部联动，服装用骨骼权重近似变形。未做动态布料、发丝碰撞或完整口型捕捉。

## 使用和导出

在仓库根目录执行 `python -m http.server 8000`，打开 [本地人物页](http://localhost:8000/characters/)。选择「三维人物」后可拖动旋转、双指或滚轮缩放，选择全身、半身、面部、侧面、背面和灯光。支持白模、线框、播放动作、环绕和 H 键隐藏。需要 WebGL 2。首屏只读定妆资料，三维运行时按需加载。

每次「导出 GLB」只写出当前演员，包括嵌入材质、44 根骨骼、眨眼和微笑两个形变及五个独立的 4 秒、24 fps 片段。行走片段为原地步态，各动作未承诺首尾无缝。Blender 4.3.2 导入后会将身体与面部拆成不同动作轨道。更换片段时要同步选择。三维网页中的棚灯和相机由场景管理，不随模型导出。

| ID | 人物 | 身高基准 | 识别线索 |
| --- | --- | --- | --- |
| 0 | 林序 | 1.81 m | 侧分黑发、条纹翻领 |
| 1 | 周之之 | 1.75 m | 长发、报童帽、纱裙 |
| 2 | 程希 | 1.66 m | 双马尾、格纹、条纹袜 |
| 3 | 陈默 | 1.77 m | 狼尾、耳机、格纹外套 |
| 4 | 阿野 | 1.86 m | 棒球帽、蓝黄条纹 |
| 5 | 纪衡 | 1.79 m | 酒红短发、黄色运动服 |
| 6 | 徐主任 | 1.71 m | 银丝低马尾、眼镜、珍珠、提包 |
| 7 | 林序哥哥 | 1.84 m | 黑衬衫、银表、浅色长裤 |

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
