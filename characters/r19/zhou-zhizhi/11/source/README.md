# 人间乐园 · 周之之 / 万界骰庭

角色 02 的定妆校正预版。2027-01-02 修改，继承林序 R19.4 的渲染和静态站姿制作流程。

Based on [super-real](https://github.com/ddalcu/super-real) by David Dalcu

Copyright (C) 2026 David Dalcu

源代码按 GNU Affero General Public License 第 3 版及 [NOTICE](NOTICE) 的附加条款提供。不提供任何担保。分发时请保留完整的 [LICENSE](LICENSE)、NOTICE 和界面中的英文署名与原项目链接。其他权利人的例外材料按各自许可使用。

## 人物与来源

- 以《人间乐园》原人物页和林序 R19.4 的源码为基础，来自 [otherworld-player](https://github.com/toinhaandrade637-wq/otherworld-player/tree/9e3c0b6bfc04cd7864ec35c5b166e554e8662b40/characters)。room/photos 中的定妆图为项目原图，用于对照、切换造型和测量五官轮廓，未贴到模型表面。定妆图和人物形象按原项目授权使用。
- 沿用 [Claudia](https://github.com/hidoba/claudia.actor/tree/1c082d5c5d3f546f1460ea197a1447b5a308c7a9) 的 Zig、WASM、WebGPU、WGSL 和发丝渲染。Claudia 三维制作 @grankovsky，角色 @anabology。lin17/upstream/lock.json 记录依赖来源与摘要。scripts17/engine.py 核对上游代码并组装修改过的着色器。
- [GNM Head 4](https://github.com/google/GNM) 头部拓扑与纹理坐标用于角色拟合，按模型重新组织、细分和调整。见 [Apache License 2.0](lin17/core/gnm.bin.license)。voice.bin 源自 Carnegie Mellon University 的 CMU ARCTIC 数据库，不含录音，见[许可](lin17/core/voice.bin.license)。预版没有周之之的语音或表演。
- 复用原版基础头网、眼睑绑定和手部拓扑。scripts17/zface.py、eyes.py、lips.py 和 pack.py 重新调整面部形状、嘴角、眉睫和眼睑。skin.cjs 按周之之的头部拓扑生成肤色、法线、粗糙度和遮蔽。cutis.cjs 保留在源码里，供对照上一版。形状与阴影沿用同一套毫米坐标。
- 手部控制网格沿用项目中的 [MakeHuman hm08](https://github.com/makehumancommunity/makehuman/blob/master/makehuman/data/3dobjs/base.obj)。原始资产署名 Data Collection AB、Joel Palmius、Jonas Hauquier，2020 年 9 月按 CC0 1.0 公开。
- zbody.py 建立颈肩、锁骨、上臂和腕掌过渡。下层数据保留原来的手部细节与各自指甲。zhair.py 和 zhat.py 制作栗色长发和灯芯绒帽。zdress.py 与 dress.wgsl 生成荷叶肩带、抽褶上衣、布带、网纱裙、蕾丝、牛仔裤与皮鞋。白纱在四次多重采样下由样本蒙版控制覆盖，使内层牛仔布在部分样本里可见。单采样下使用视向和内衬近似。
- 当前只建模万界骰庭一套造型。其余造型仅供看定妆图。缺少背面原图，后脑、发尾、后背和背面衣褶按现有视角推定。检查针对静态站姿，未覆盖关节运动和穿衣模拟。人物相似度仍需视觉复核。

## 复现

Linux x86-64、Node.js 24.22.3、Python 3.12.14、Zig 0.17.1 和 C 编译器。将 Zig 置于 PATH 或把 ZIG 设为其可执行文件的绝对路径。在解压后的 Zhou-R19-lumen 目录运行以下命令。

```sh
python3 -m pip install -r requirements.txt
npm ci
bash build.sh
python3 verify.py
```

build.sh 会重建 runtime 目录并运行视线、眼睑及几何检查。verify.py 按 runtime.sha256 核对每一份运行资源。工具链或编码器版本不同可能改变二进制摘要。check-zhou.py 检查头与帽子、手臂、躯干、服装等三角形之间的横向交叉与两根系带的离面间距，不判定共面重合和相切。

## 离线人物页

room19 和 prepare-runtime.cjs 生成独立渲染窗口。room/ 为人物展示界面。用 Python Playwright 和 Chromium 拍摄预置机位，浏览器默认在 /usr/bin/chromium，可通过 CHROMIUM 环境变量更改。

```sh
python3 -m pip install playwright
W=1200 H=680 python3 room/shoot.py runtime renders front side oblique reverse back frontal_eyes eye
W=660 H=880 python3 room/shoot.py runtime renders half full half_side half_back half_reverse half_oblique full_side full_back full_reverse full_oblique
node room/offline.cjs renders ../Zhou-R19-lumen-source.zip ../Zhou.html
```

打开生成的 HTML 即可查看。模型启动后可拖动和缩放。无 WebGPU 时页面使用同一模型的固定实渲。定妆和渲染资源均内嵌，主动点击林序、作品首页和外部署名链接时会访问网络。再次分发修改版时，请用自己的对应源码包替换打包命令中的 ZIP。

## 定妆校正

- 从角色资料 profile-1.bin 读取周之之本人的三维静止位置与微笑位移。按原始拓扑细分，配准眼距后调整颧面、下颌、上颌、鼻尖和唇角。保留原绑定的眨眼闭合边界，所有肤色及反射仍由材质生成。
- 以 p01face.webp 的双瞳为基准，从定妆图和上轮实渲提取面部标志点，以同一瞳距归一化。在测量坐标中去掉照片的歪头角度。确定鼻翼、唇缘、颧面、下颌和下巴的成对目标，通过薄板样条求解 3D 顶点移动，保留眼睑和颈部接缝。标志点来自 Google MediaPipe Face Landmarker，属于估计值，不是人体实测尺寸。可复现的约束值见 scripts17/zface.py 的 portrait_constraints。运行和构建不需联网下载标志点检测器。皮肤纹理没有投影定妆照片。
- 正面采用无额外侧倾的静态站姿。上、下眼睑与泪膜共用形变。眉梢和睫毛根据新眼眶曲线重排。锁骨、手、发根及布料按本套服饰单独调整。
- 重新处理帽冠和帽檐、耳侧碎发、长发反射、肩带、系结、裙摆和裤脚。重做肩线、肘窝、手腕和左右手的自然内旋。调整光比、眼表反射、颧面油脂反射和肤色层次。
- 材质复核版重新分配鼻尖、眼下、唇周与两颊的皮脂反射和漫反射。加宽帽檐投影的半影，优化眉毛和睫毛方向。虹膜、角膜和内眼角仍由独立眼球与水线几何渲染。长发着色按照单根曲线的方向、颜色和发束的疏密计算两层反射。scripts17/engine.py 在核对上游散列后仅对头发镜头的采样范围作局部修改。
- 上一轮把两侧过厚的主发束收窄，发梢在肩带后方分开。耳前分三组短发并保留少量散丝。在同一套眼睑和泪膜曲线上收小微笑时的睑裂，下移上睑褶线。帽檐两角回卷，帽冠及带口一起下垂。三维素材与图片对照分开展示，模型未投影定妆照。


## 肤质与微笑

本次直接使用 [Claudia 1c082d5](https://github.com/hidoba/claudia.actor/tree/1c082d5c5d3f546f1460ea197a1447b5a308c7a9) 的皮肤镜面反射计算，以及通用表面细纹。Zig 和 WebGPU 仍沿用原工程。所有修改遵守 LICENSE 与 NOTICE 的署名条款。

- lin17/upstream/studio/textures/skin-micro-{x,y,z,w}.avif 是原仓库 studio/textures 内的四个未改动的通用材质平面。前两张表示切线方向的斜率，后两张表示凹陷与凸起。scripts17/skin.cjs 与 scripts17/engine.py 按 lock.json 检查摘要。四张材质不含人脸形状、五官或肤色。
- scripts17/engine.py 从上游 skin.wgsl 导入紧致和宽散的两层反光。周之之的肤色、面部粗糙度、局部起伏与口唇图集依旧按她自己的模型生成。光线随视角和表面方向变化。
- scripts17/zface.py 用同一套静态微笑形变牵动唇角、脸颊和下眼睑。scripts17/zhair.py 重新梳理长发，调整头发和肩背之间的间距。scripts17/zdress.py 和 dress.wgsl 改了白纱、抽褶和肩带。现有检查仅对应静态造型。

### 耳廓、肩颈和布料

- scripts17/pack.py 从未经过脸颊平滑的原始耳网格塑出耳轮、对耳轮、耳甲腔、耳屏和耳垂，使用同一张网格计算薄处的透光。zhair.py 将长发绕到耳后。zbody.py 重新连接下巴、颈前曲面、锁骨及肩线。
- skin.cjs 重新分配毛孔和大面积肤色之间的中等尺度起伏。面部细节附着在三维表面。衣料着色使用布片上的纱线方向，肩带双行压线和卷边随形状弯曲。
- 正面点击面部神态，轻轻向上拖一侧脸颊，两侧会一起微笑，拖动侧稍高。松开后回到定妆表情。动态效果需要 WebGPU。静帧采用定妆表情，不包括其他动作。

### 06 版的脸、手和肤色

- scripts17/zface.py 的 orbital() 同步控制下睑与泪膜，settle_portrait() 调整鼻翼内缘、笑时的唇缘和下颊。以定妆图的眼距为尺度，对照片转正后核对，不把照片贴到模型表面。
- scripts17/skin.cjs 调整了面部的色素基底和粗糙度。lin17/shaders/skin.wgsl 保留 Claudia 原始双层反射计算，单独控制唇、泪膜和其余皮肤的反光，减轻脸颊迎光面的白斑。相机和全局曝光不变。
- scripts17/zbody.py 的 settle_hand() 从肘下逐步收拢手腕和掌弓。小指和无名指先弯曲，拇指向身侧收。lin17/studio/shaders/clothes.wgsl 的 forearm() 反向还原这段形变后再计算甲床、指缝与手背的坐标，受光沿用摆好姿势后的表面方向。两处应一起修改和检查。
- 手部穿插检查只适用于定妆站姿。键鼠交互可以测试微笑，尚未测试抓握、摆臂与衣料接触的动态变化。

### 07 版的耳廓与鬓发

- pack.py 让耳轮下段向耳垂卷回，调整耳屏、对耳屏之间的凹口和耳垂连接处。耳廓的遮蔽及厚度随网格输出，skin.wgsl 区分凹陷和耳轮的受光。
- zhair.py 让耳侧细发从帽檐下分束收梢，少量长发掠过耳轮上部。定妆照只提供可见的外轮廓和遮挡关系，暗部和帽下的结构按解剖关系推定。
- 延续 06 版的手部与肤色，微调双眼睑开度和画面右侧的眼尾。对照板中的上轮均为 05 版。
- room/expression.js 调缓了拖动接近上限时的微笑增量，防止眼尾两条睑缘相挤。对一侧拖满时，笑肌左右通道为 0.208 和 0.180，反侧拖动时交换。

### 08 版的腕掌与手指

- 仅修改周之之的静态手势。以 07 版为基线，减小手掌相对前臂的前倾，分别调整左右手的虎口、掌弓和小指侧轮廓。拇指根部的调整限于大鱼际附近。
- scripts17/zbody.py 的 settle_hand 按掌指交界以远的网格连通性分出四指。沿每根手指的表面长度确定近端、远端指间关节中心，围绕各自的关节分段旋转，平滑过渡。放松食指和中指，保留无名指和小指的部分内弯。按末节朝向调整指腹厚度与甲缘。
- 每个移动过的顶点把三轴位移量化到 24 位，写入 aux.y 的负值。未移动的前臂顶点仍为 3，首顶点保留肩缝的材质标记。lin17/studio/shaders/clothes.wgsl 在插值前还原原始表面坐标，供甲床与关节褶皱使用。受光沿用摆姿后的法线。改动编码时需同时更新解码。lin17/shaders/skin.wgsl 的喉部共用同一结构，直接传入原坐标。
- 人物页保留原机位。手部放大图只用来检查站姿。没有验证抓握、摆臂或其他动态姿势。

### 09 版的垂手姿态与肤质

- 在 08 版静态手势上继续。以 p01half、p01side 的腕宽、前臂方向、虎口和指尖错落为准，同时观察了 [真人站姿样图](https://github.com/yisol/IDM-VTON/tree/main/gradio_demo/example/human) 中的自然垂手。参考照片不进入本版的手部数据或材质。
- scripts17/zbody.py 的 settle_hand 沿前臂、腕部和掌骨设置连续的横向与前后位移曲线。对拇指单独计算沿网格的表面距离，让转动平滑过渡到大鱼际，避免控制范围穿过虎口影响食指。其他四指分别调整近端、远端指间关节、横向间距和指腹轮廓。aux.y 的位移量化参数和 clothes.wgsl 的解码同步更新。
- lin17/studio/shaders/clothes.wgsl 在腕部沿前臂方向过渡肤色，手背与指腹使用不同的粗糙度、透射和微表面起伏。指节褶线避开关节两侧，近景保留较短的纹理，远景按像素覆盖范围淡出。甲缘、甲床和指腹的反射分开计算。
- 这套参数对应周之之「万界骰庭」的垂手站姿。没有新增人物页的独立手部机位，也没有模拟动态抓握或衣物接触。请同时检查正面、斜侧、左右侧和背面的指间遮挡。
- 右手微距复核时，较大的重复单元使交叉皮纹呈现三角形。依照 Claudia 的 shaders/skin.wgsl 对皮纹尺度的说明，在 frame.params.y 超过每毫米 5 个像素后，手部逐渐混入更密的同源微表面纹理。两种纹理坐标都固定在手部表面，在约每毫米 8.5 个像素时完成过渡。常规人物页站姿、手部中近景保留原采样路径。

### 10 版的皮肤与服饰材质

- 以 09 版静态模型为准，沿用原有网格、手势、头发造型、灯位和相机。定妆图用来对照脸颊、鼻尖、口周和颈肩的色调与受光范围。未将参考照片用作皮肤贴图。
- scripts17/skin.cjs 重新分配大面积肤色和细小色素斑的强度。将脸颊的红润区沿笑肌上缘过渡到眼下，鼻尖、鼻翼和唇缘独立控制。皮脂分布随表面起伏变化，近景保留毛孔和细纹。
- lin17/shaders/skin.wgsl 在 Claudia 的双层反射和次表面散射基础上，调整鼻尖和颧部的反光范围、眼窝及背光脸颊的间接光、耳轮的暖色透光。lin17/shaders/eye.wgsl 调整角膜上的窗光、虹膜和下睑泪膜的亮度。眼睑轮廓和视线保持原样。
- lin17/studio/shaders/clothes.wgsl 让肩部、颈侧、手腕到手背的肤色渐变沿着肌肉方向延伸，减轻背光面偏橙的问题。前臂保留能分辨的成片肤色变化，微小皮纹随距离平滑淡出。肘窝和腕部按不同皮脂分布调整反光宽度。沿用 09 的手部细纹和指甲。groom.wgsl 让单根发丝的反光随切线改变，降低内层头发亮度。scripts17/dress.wgsl 调整面料纱线的过滤、衣身的明暗和牛仔布颜色。
- 这版着重检查固定站姿。肤色与表面光泽是根据现有定妆照拟合的视觉效果，未经实物肤色测量。定妆图中没有展示的背面仍为推定。

### 11 版的内眼角与鼻根

- 以 10 版为起点。将正面定妆照按双瞳连线转正约 7.2°，再按瞳距等比放大，用来判断两侧眼头的距离、倾角和下睑弧度。实渲仍使用原机位和灯光。只有对照排版使用定妆照。
- scripts17/zface.py 在最终头部坐标内调整鼻侧眼睑和内眦皮褶。画面左、右的眼头分别朝中线收约 1.28 和 1.17 毫米，下落量不同。下睑中段稍放低，在外眼角前渐退。抚平鼻侧残留的沟槽，保留鼻梁中线、鼻尖、眼球和原有视线。毫米数是网格调整量。
- scripts17/pack.py 将同一形变传给闭眼、微笑和睫毛。绒毛抽样沿用原有面积分布，避免眼部的小改动影响整个面颊。scripts17/eyes.py 让泪膜的附着边随下睑移动，宽度随眨眼收窄，避免微笑时两个形变同时收窄泪膜。
- scripts17/skin.cjs 和 lin17/shaders/skin.wgsl 减轻内眼角横向的红影，沿眼头转折重置褶皱阴影。lin17/shaders/eye.wgsl 以两侧泪膜从眼头起向外第 6 个采样间隔的中点高度为光泽中心，分别处理内眦小块组织的暖色、上睑遮蔽和泪膜反射。
- 颈肩、手、服装与发型沿用 10 版。人物页仍为定妆站姿，眼部表情抽样只用于检查几何与遮挡。定妆照角度、分辨率和光照都与模型有差异，单张照片不能精确反推出眼角深度。
