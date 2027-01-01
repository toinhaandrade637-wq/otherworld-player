# 人间乐园 · 八人造型室 R19

**审看分支。** 林序有两种三维版本。精修试装使用 WebGPU、静态插袋站姿、独立眼球和可切换的自然眨眼。动作版使用与其他七人相同的 Three.js 场景接口，可换动作、导出 GLB。其他七人只提供各自的动作版。目前还未达到实拍标准，未更新剧集入口。

本轮重新调整七人的眼睑开度、鼻梁、颧弓、下颌和颈侧。徐主任另调镜架、鼻托与鬓发，纪衡和林序哥哥缩短下唇至颏底的距离。各身服装使用分区织物、袖口、裤脚和腰部张力。七人的局部轮廓在 r11/head.js 中对各自的拟合网格逐人调整。人物日常服装分别在 r11/tops.js 和 r11/bottoms.js 中建模。

## 在浏览器里打开

先按[林序工程说明](lab/lin-xu/README.md)准备 Zig、Python 和 Node。下列命令从仓库根目录执行。单文件随附原程序署名与许可，打包后不需要网络。网页分目录运行时，先生成同一份 LinXu.html，随后启动本地 HTTP 服务。没有 WebGPU 支持时，页面提供 Three.js 动作版。

```sh
(cd characters/lab/lin-xu && npm install && python3 -m pip install -r requirements.txt && bash author.sh)
node characters/standalone.cjs Cast.html
python3 -m http.server 8000 --bind 127.0.0.1
```

重建后可用 Playwright 与 Chromium 运行 `python3 characters/tests/switch19.py` 测试离线切人、侧脸机位与对照布局。`python3 characters/tests/group19.py` 用一次性同场布景检查七人侧面与服装，OUTPUT 可指定新的输出目录。林序单独的 WebGPU 检查见子项目。

默认打开定妆面部大图，桌面用左侧头像换人，窄屏使用下方头像。首屏只读取档案内已裁切的定妆素材。20 套造型共有 99 个视角，周之之的万界骰庭造型缺少背面。点「三维人物」进入八套日常造型，进入时保留人物和景别。点「对照」并排查看日常定妆与实时三维，手机上参考图在上。当前各集其他服装只在定妆图内切换。

## 头部重建

14 张图板上选择 50 处头部，按定位置信度保留 48 处。每位主角 7 处，徐主任和林序哥哥各 3 处。单人共用一组 GNM 头部系数，按角度分别估算相机，联合拟合 170 个形状分量，用局部残差修正眼眶、颊部和鼻唇。GLR 定位点只用在离线拟合阶段。用视角、法线、分辨率和遮挡筛选多视图取色，再拆分底色和细节，原片光影仍可能有残留。所有后脑、耳周和遮挡部位都有推断成分。材料包含各自展开的底色、毛孔法线、油脂粗糙度、局部遮蔽和发色。以 128 个方向估计面部凹处遮光。眼睛包含独立可转动的角膜、虹膜光学采样和眼睑附着的睫毛。每人共用面部顶点编号，便于表情和附着点复用。

解压 anatomy.bin 得到 UV 和 24,820 个基础三角形。profile-0.bin 到 profile-7.bin 各自含 12,466 个控制顶点、眼球中心、两组相对形变、组织颜色和遮光。长度单位为毫米，坐标精度 0.01 毫米，加载时挂在米制骨架下。full 档面部一次细分到 99,280 个三角形。

半身和面部视图使用可分离的屏幕空间漫反射扩散，要求 WebGL 2、浮点颜色附件及相应尺寸支持。超出能力时回退到普通 PBR。角膜折射和屏幕扩散只在浏览器运行。GLB 存储标准 PBR 和接近正视效果的眼球顶点色。没有完整口腔、可说话的音素表情、实时发丝动力学或跨场景服装碰撞解算。

R15 从下颌到衣领使用同一段面部拓扑。头部与锁骨之间保留 110 个边界点，完整档细分到 220 个。肩颈和头部两侧共用位置、法线和脊柱权重，向上逐渐交给头骨。眼球、眉毛、发束和眼镜保留局部骨架。详见 [R15 复核](REVIEW15.md) 和 [上轮正侧轮廓复测](REVIEW14.md)。

## 动作版的使用和导出

在仓库根目录执行 `python -m http.server 8000`，打开 [本地人物页](http://localhost:8000/characters/)。选择「三维人物」后可拖动旋转、滚轮切换全身、半身、特写，按住 Shift 再滚动可精细缩放，选择全身、半身、面部、侧面、背面和灯光。选「骨相」临时隐藏发型、眉毛和镜架，用灰模对照面部，切人时保留观察角度。可暂停、拖动时间轴、切换「看镜头」。支持白模、线框、播放动作、环绕和 H 键隐藏。需要 WebGL 2。首屏只读定妆资料，三维运行时按需加载。

图片上左右滑动换人，上下滑动切景别。数字键 1 至 5 切换全身、半身、面部、侧面和背面。C 切换对照，F 隐藏面板。三维中在取景窗双击恢复当前景别。取景和朝向可以分别选择。换人时保留取景和朝向，重置为本人静止站姿。仅戴表的哥哥提供看表预览，导出保留共有动作。人物链接可以包含 cast、shot、mode。三维模式还支持 crop（0 全身、1 半身、2 面部）及 axis（0 正面、1 朝左、2 朝右、3 背面）。shot 取 full、half、face、side、back。手机上的动作、表面、导出在「试镜设置」中。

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

## 既有动作版的回归测试

在仓库根目录运行以下命令。Python 测试使用 Playwright，设置 CHROMIUM 指向本机 Chromium。导出验证可选 `--output` 后接新的本地输出目录。

```sh
node tools/check_scene_ui.cjs
node characters/tests/rig11.mjs
node characters/tests/rest15.mjs
node characters/tests/cervical15.mjs
node characters/tests/eyes13.mjs
python characters/tests/profiles13.py
node characters/tests/r11-tops.mjs
node characters/tests/r11-bottoms.mjs
python characters/tests/navigation.py
python characters/tests/room11.py
python characters/tests/reuse.py
python characters/tests/export11.py --full --bundle
```

历史复核覆盖桌面和手机宽度的 Chromium 模拟视口、八人五动作写出与回读、选定表面与绑定检查。Blender 复核为实际导入和姿态抽查。没有真机移动端、独立显卡帧率、每个关节角度或每个场景的实地验收。白模和同角度回看见 [制作记录](LESSONS.md)。旧版专用脚本保留为历史回归。
