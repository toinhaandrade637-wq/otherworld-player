# Claudia 的人物制作与 R19 的接入范围

[制作手册](README.md) · [三人复盘](cases.md) · [复核命令](review.md)

**先选对版本。** 下列源码链接固定到本次查阅的提交。研究新功能时保留两份工作树，复查旧人物时使用它自己的锁定文件。原作者的构建说明、这里的静态源码核对和本项目的实际测试分开记录。

| 版本 | 用途 | 关键边界 |
| --- | --- | --- |
| [1c082d5](https://github.com/hidoba/claudia.actor/tree/1c082d5c5d3f546f1460ea197a1447b5a308c7a9) | 林序、周之之、程希共同锁定的上游版本 | 以肖像和肩颈为主。项目另做身体、垂手、服装和人物界面 |
| [c277989](https://github.com/hidoba/claudia.actor/tree/c2779894f42aaedac92525def0de7eef859aa247) | 另查的上游版本，新增站立全身和手臂摆动 | 未接入三人。先检查全身拼接、肩部驱动、采样时钟及新的渲染接口 |

## 1　能从公开文件重做什么

[上游工作室说明](https://github.com/hidoba/claudia.actor/blob/1c082d5c5d3f546f1460ea197a1447b5a308c7a9/studio/README.md) · [构建开关](https://github.com/hidoba/claudia.actor/blob/1c082d5c5d3f546f1460ea197a1447b5a308c7a9/build.zig) · [引擎说明](https://github.com/hidoba/claudia.actor/blob/1c082d5c5d3f546f1460ea197a1447b5a308c7a9/ENGINE.md)

上游用外部的角色绑定与求值器制作网格和形变，再把预计算数据打包。浏览器用 Zig 编译的 WebAssembly 求值，用 JavaScript 组织 WebGPU，WGSL 着色。要区分三件事。

- **从现有包构建浏览器版本。** 源码与打包数据支持此路径。上游说明指定 Zig 0.17.1、Node.js 24、Python 3 和支持 WebGPU 的浏览器。下列两行在对应上游的完整检出目录执行，第一行构建带发丝及表演的版本，第二行仅供本地预览。
- **重新烘焙自有人物。** 需要可使用的中性网格、套用到相同拓扑的形变、UV、原始贴图、发束曲线、单位和校准数据。原版 `pack.py` 还读取匹配的 gs175 rig、原生求值库、LOD0 导出和制作快照。录像、特定动作导出和固定机位后期也有外部依赖。公开运行包无法取代这些输入。
- **制作新的身份。** 仓库展示了如何处理已有角色，不能从中推断原始人物究竟如何扫描、雕刻或最初拟合，更不能承诺输入一张正脸就得到准确的侧脸、后脑、全身和手。

```sh
zig build -Dhair -Dperformance install test
python3 -m http.server 8084 --bind 127.0.0.1 --directory zig-out/claudia-hair
```

裸 `zig build` 走原始 super-real 示例。`-Dclaudia` 为轻量肖像，省去头皮发和发夹，`-Dhair` 单独启用带发丝的待机版。遇到“完全没有头发”，先看构建开关、网页的 `data-groom`、实际请求和解码结果，再查模型。头顶局部凹口、刘海投影不足和整个发层缺失要分别排查。

## 2　锁定版的资产如何变成画面

### 头部网格与表情

1. [studio/pack.py](https://github.com/hidoba/claudia.actor/blob/1c082d5c5d3f546f1460ea197a1447b5a308c7a9/studio/pack.py#L163-L201) 的 `morphs` 从外部原生 rig 取中性和控制器激活后的位置，核对中性及左右独立眨眼导出。原始点以米计，转换到毫米、相对头部原点并换轴，位移需应用相同的轴变换。
2. [geometry](https://github.com/hidoba/claudia.actor/blob/1c082d5c5d3f546f1460ea197a1447b5a308c7a9/studio/pack.py#L320-L406) 按材质索引分离面部皮肤、眼球、口腔和眼周薄片，保留三角关系与 UV。上游单独修画面左颊凹陷，重算法线，以 72 个方向估计近处遮蔽。按材质和顶点表写入 `CLD1`，62 个面部控制通道以稀疏位移保存。**左颊修正量是该角色的数据**，新人物须重新量。
3. [core/claudia.zig](https://github.com/hidoba/claudia.actor/blob/1c082d5c5d3f546f1460ea197a1447b5a308c7a9/core/claudia.zig#L162-L411) 读取并处理补形、眼窝、重睑折线、嘴角与笑时面颊。结合 [core/deform.zig](https://github.com/hidoba/claudia.actor/blob/1c082d5c5d3f546f1460ea197a1447b5a308c7a9/core/deform.zig) 看变形路径。改拓扑时重新建立索引、形变、法线和眉睫绑定。静态中性脸正常，眨眼仍可能错位。
4. **表演有多条路径。** [observe_idle.py](https://github.com/hidoba/claudia.actor/blob/1c082d5c5d3f546f1460ea197a1447b5a308c7a9/studio/observe_idle.py) 用 MediaPipe 从录像逐帧提取头姿、虹膜、眼睑和面部关键点。[observe_gnm.py](https://github.com/hidoba/claudia.actor/blob/1c082d5c5d3f546f1460ea197a1447b5a308c7a9/studio/observe_gnm.py) 独立回归 GNM 头部控制并转成 OpenXR 权重。[pack_expressions.py](https://github.com/hidoba/claudia.actor/blob/1c082d5c5d3f546f1460ea197a1447b5a308c7a9/studio/pack_expressions.py) 读取两路观测数据，结合人工关键帧与 CSV 校准。带表演的构建把六段跟踪片段与衔接的 `expressions.bin` 打包成运行时 `idle.bin`。另有 [v10 表演](https://github.com/hidoba/claudia.actor/blob/1c082d5c5d3f546f1460ea197a1447b5a308c7a9/core/performance.zig)，固定拍摄参数和独立表演数据。R19 的眨眼、目光和提颊只能证明本地绑定能被驱动，不代表重建了这几套表演或演员的演技。

### 眼睛、皮肤和嘴唇

| 部位 | 上游实现和入口 | 在新角色上如何核对 |
| --- | --- | --- |
| 眼球 | [eye.wgsl](https://github.com/hidoba/claudia.actor/blob/1c082d5c5d3f546f1460ea197a1447b5a308c7a9/shaders/eye.wgsl#L77-L198) 在眼球表面计算半径 8.78 mm 的解析角膜、折射和工作室反光 | 眼球中心先与上下睑匹配，校准双眼共同注视点。反光有专门的近似光源，不能拿固定亮点代替环境反射 |
| 眼睑 | [crease](https://github.com/hidoba/claudia.actor/blob/1c082d5c5d3f546f1460ea197a1447b5a308c7a9/core/claudia.zig#L255-L282) 参与几何，[skin.wgsl](https://github.com/hidoba/claudia.actor/blob/1c082d5c5d3f546f1460ea197a1447b5a308c7a9/shaders/skin.wgsl#L130-L157) 混合分级睑图。[眼角湿润层](https://github.com/hidoba/claudia.actor/blob/1c082d5c5d3f546f1460ea197a1447b5a308c7a9/shaders/eye.wgsl#L208-L285) 与遮挡片分开，随各自眼睑衰减 | 看折线是否随皮肤走，泪膜亮边是否穿进鼻侧，闭眼或笑时睫毛根有没有悬空。眼裂轮廓错误时先修几何 |
| 皮肤 | [face_maps / textures](https://github.com/hidoba/claudia.actor/blob/1c082d5c5d3f546f1460ea197a1447b5a308c7a9/studio/pack.py#L539-L604) 配置 2048² 基色、1024² 面部法线及微表面数据。[皮肤着色器](https://github.com/hidoba/claudia.actor/blob/1c082d5c5d3f546f1460ea197a1447b5a308c7a9/shaders/skin.wgsl) 处理皮沟、粗糙度、双瓣高光与区域衰减 | 微纹理在上游脸部图表重复 44 次，沿颈部淡出。新 UV 要用实际毫米尺度重定密度。基色按色彩空间读取，法线、粗糙度和遮蔽按数值读取，避免重复加光或上色 |
| 透光与散射 | [sss.wgsl](https://github.com/hidoba/claudia.actor/blob/1c082d5c5d3f546f1460ea197a1447b5a308c7a9/shaders/sss.wgsl#L28-L74) 按深度和覆盖率横、纵两次做屏幕空间散射，不同通道扩散距离不同，最后补回细纹 | 查近侧手臂、鼻翼、耳边、发际明暗和轮廓漏光。全身镜头需扩大深度覆盖，不能靠全局模糊获得皮肤感 |
| 唇、眉睫与绒毛 | [lips.py](https://github.com/hidoba/claudia.actor/blob/1c082d5c5d3f546f1460ea197a1447b5a308c7a9/studio/lips.py) 用表面度量制作 2048 × 1024 局部唇纹。[fringe.py](https://github.com/hidoba/claudia.actor/blob/1c082d5c5d3f546f1460ea197a1447b5a308c7a9/studio/fringe.py) 处理眉睫，[vellus.py](https://github.com/hidoba/claudia.actor/blob/1c082d5c5d3f546f1460ea197a1447b5a308c7a9/studio/vellus.py) 按区域生成面部细毛 | 唇纹是创作细节，不能当作照片还原。牙齿、嘴角和唇峰检查开合，法线和唇色分开。眉毛、睫毛随变形检查，鼻孔、睑缘、唇红不应长出面毛 |

### 头皮发与衣装

[原发束打包](https://github.com/hidoba/claudia.actor/blob/1c082d5c5d3f546f1460ea197a1447b5a308c7a9/studio/pack_groom.py) · [样条拟合](https://github.com/hidoba/claudia.actor/blob/1c082d5c5d3f546f1460ea197a1447b5a308c7a9/studio/fit_groom.cpp) · [采样与绘制](https://github.com/hidoba/claudia.actor/blob/1c082d5c5d3f546f1460ea197a1447b5a308c7a9/studio/groom.js) · [发丝着色](https://github.com/hidoba/claudia.actor/blob/1c082d5c5d3f546f1460ea197a1447b5a308c7a9/studio/shaders/groom.wgsl) · [引导链](https://github.com/hidoba/claudia.actor/blob/1c082d5c5d3f546f1460ea197a1447b5a308c7a9/studio/hair-dynamics.js)

上游取已有的发束点、宽度、变换和发夹，以位置、切向和宽度（发丝直径）的误差选择控制点，保留发根、中点和发梢。上游宽度按每毫米 512 个量化单位编码。运行时把样条重采样成带状几何。写深度的核心遮掉不可见部分，细发与飞发保留连续覆盖。发丝亮点沿发长分布，按局部方向过滤孤立闪光。发根、发缝、耳前遮挡和马尾重力仍要通过三维曲线解决。

| 参数，斜杠两边为普通发与飞发 | Claudia 锁定版 | 林序与周之之 | 程希 03 |
| --- | ---: | ---: | ---: |
| 曲线根数 | 91,461 / 7,725 | 75,800 / 3,200 | 75,800 / 3,200 |
| 桌面控制点 → 采样点 | 19/41 → 55/81 | 19/41 → 55/81 | 19/41 → 55/81 |
| 移动控制点 → 采样点 | 13/29 → 15/23 | 13/29 → 15/23 | 13/29 → 23/35 |
| 移动普通发写深度的比例 | 68% | 68% | 38.5% |
| 引导链响应、滞后上限 | 3.35 Hz、31 mm | 4.35 Hz、8 mm | 4.35 Hz、8 mm |

写深度比例和整头发丝显示比例是两个量。上游有颈肩碰撞胶囊，三人包的 `runtime/hair-dynamics.js` 在引导链调用里传入 `null`，长发过肩主要靠离线曲线。静态造型室启动 `animate → present`，不能因保留了旧循环中的 `hairTiming` 就认定实际降档生效。程希的初始发层分辨率及选发风险见[复盘](cases.md)。

锁定版的 [cloth](https://github.com/hidoba/claudia.actor/blob/1c082d5c5d3f546f1460ea197a1447b5a308c7a9/studio/pack.py#L204-L247) 保留领口、袖窿等边界并简化内部，身体只截取约 y > −321 mm 的上段。[肩颈修合](https://github.com/hidoba/claudia.actor/blob/1c082d5c5d3f546f1460ea197a1447b5a308c7a9/studio/pack_collar.py) 同步处理位置、法线和颈部权重。[针织着色](https://github.com/hidoba/claudia.actor/blob/1c082d5c5d3f546f1460ea197a1447b5a308c7a9/studio/shaders/clothes.wgsl) 用真实尺度与屏幕导数过滤织纹。学的是裁片、接缝和纹理尺度，格纹、蕾丝、金属扣、鞋和垂手都要另建。

### 相机与合成

读 [web/avatar.js](https://github.com/hidoba/claudia.actor/blob/1c082d5c5d3f546f1460ea197a1447b5a308c7a9/web/avatar.js#L300-L480) 时追踪实际启用的通道。表面与发丝投影影响受光，主场景分离光照和皮肤细节。眼球、遮挡片、湿润层和睫毛有前后顺序。随后处理散射，按配置合成独立发层、景深、运动模糊和色调映射。切掉某个通道时核对它依赖的深度、透明度和输入布局。

[Portrait F](https://github.com/hidoba/claudia.actor/blob/1c082d5c5d3f546f1460ea197a1447b5a308c7a9/studio/portrait.js) 使用固定 900 × 1200 画幅和 15 对黑白背景绘制，输出线性颜色与透过率，覆盖率取 1 减透过率。原后期还依赖外部的 `develop.film_response`。这与 R19 自由旋转或 17 个固定镜头的普通截图存在差异，不能用两张相机、光照和后期不同的图直接判定着色器优劣。

## 3　另查版本新增的全身与摆臂

以下链接仅对应 `c277989`。详见[站立全身说明](https://github.com/hidoba/claudia.actor/blob/c2779894f42aaedac92525def0de7eef859aa247/studio/README.md#standing-figure)与[构建分支](https://github.com/hidoba/claudia.actor/blob/c2779894f42aaedac92525def0de7eef859aa247/build.zig#L5-L100)。

1. `hair` 和 `performance` 同时开启才启用该版本的 `room` 扩展。[pack_body.py](https://github.com/hidoba/claudia.actor/blob/c2779894f42aaedac92525def0de7eef859aa247/studio/pack_body.py#L158-L220) 从拟合身体和校准数据构建站姿，按原有皮肤和背心开口拼接，保留接缝顶点映射。发布构建读取已打包的 `body.bin`。重做新身份仍需相匹配的拟合数据。
2. [body.js](https://github.com/hidoba/claudia.actor/blob/c2779894f42aaedac92525def0de7eef859aa247/studio/body.js) 与 [body.wgsl](https://github.com/hidoba/claudia.actor/blob/c2779894f42aaedac92525def0de7eef859aa247/studio/shaders/body.wgsl) 将胸肩变换传递到上肢和腰部，髋和脚保持支撑。近景可略过额外绘制。要查远近切换时的接缝、腰部连续性和脚底支撑。
3. [pack-arms.mjs](https://github.com/hidoba/claudia.actor/blob/c2779894f42aaedac92525def0de7eef859aa247/studio/pack-arms.mjs) 从录到的肩部轨迹取样，平滑加速度，通过重力与阻尼模拟每臂三段联动，烘焙 `swing.bin`。[arms.js](https://github.com/hidoba/claudia.actor/blob/c2779894f42aaedac92525def0de7eef859aa247/studio/arms.js) 使用相同播放时钟与过渡权重。原录像没有追踪手，手指保留放松姿态。握物、指尖接触、走路和踩地变化还需独立绑定及验证。
4. [check_body.mjs](https://github.com/hidoba/claudia.actor/blob/c2779894f42aaedac92525def0de7eef859aa247/studio/check_body.mjs) 随相应构建测试身体包与摆臂。迁移前先做单人测试，固定时间点检查暂停、拖动进度、循环首尾、不同帧率和大幅侧倾，尤其看手与大腿、袖口、腰带。这里完成了源码查阅和锁定文件比对，未在本次工作中运行整套新版全身构建。

## 4　R19 怎样使用这些代码

- 每个人的 `lin17/upstream/lock.json` 记录原路径、本地副本、提交及 SHA-256。`scripts17/engine.py` 的 `check_inputs` 检查内容，`assemble` 剪取渲染、光照、皮肤和织物代码段，结合本地实现。另有直接复制的输入和自编的眼球、发丝及服饰路径。以构建时生成的 `native17/renderer.json` 与最终 `runtime` 为准，不按文件夹名推断能力。
- 林序锁定 31 个文件，周之之和程希各 35 个，去重后 35 个。与另查的上游相比，**13 个输入发生变化**，包含 `web/avatar.js`、公共着色定义、光照、皮肤、阴影、嘴、衣料、镜头、快门、速度、运动和许可说明等。完整路径见[台账](baseline.json)。这是所选输入的差异计数，不代表全仓库变化量。
- 升级先比较输入和许可证，再在独立分支核对着色绑定、顶点格式、坐标、缓冲区大小、相机和调用顺序。单独验证旧人物的眼睑、衣领、发丝阴影、焦点与移动档。通过后再调整锁定文件、运行资源清单和同机位证据。遇到取段标记缺失应停下核对，不能只改摘要跳过错误。
- 角色图像、模型与代码来源分别记录。保留 [LICENSE](https://github.com/hidoba/claudia.actor/blob/1c082d5c5d3f546f1460ea197a1447b5a308c7a9/LICENSE)、[NOTICE](https://github.com/hidoba/claudia.actor/blob/1c082d5c5d3f546f1460ea197a1447b5a308c7a9/NOTICE) 及例外材料许可。修改版注明修改，界面显眼处保留 Based on [super-real](https://github.com/ddalcu/super-real) by David Dalcu。发布时提供对应源码和必要的构建说明，另核对 [新版 NOTICE](https://github.com/hidoba/claudia.actor/blob/c2779894f42aaedac92525def0de7eef859aa247/NOTICE) 的身体数据条款及各素材授权。上游项目署名见 [Claudia](https://github.com/hidoba/claudia.actor)，人物模型与定妆图沿用本项目授权。
