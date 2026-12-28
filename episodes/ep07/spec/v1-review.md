# 《镜像群岛》V1 专业复审与下一版制作标准
**2026-12-28｜对照原剧本、图册、飞书资产、现有工程与既有经验库**

## 0. 结论：V1 不是正式美术交付版
V1 有真实可操作的三维场景、六站十二面、环线、穿水、双船与交接状态机；但按照自有经验库 G0–G7、L0–L3 的标准，只能称为 **L1 技术勘景/规则验证版，部分道具接近局部深化级**。不符合 L2 全场交付，也不符合 L3 英雄镜头的真实感。需要换制作方法，不应通过增加文件大小、任意多加模型、调亮调暗和反复换滤镜掩饰。

### 证据与范围
- 已读取网盘《场景与道具制作全流程经验手册》《Awesome AI Art 美术与实时着色专题》，并以自有 GitHub 经验库固定提交 [61d7f9c](https://github.com/toinhaandrade637-wq/3d-scene-knowledge-base/tree/61d7f9cdd683688c5a5c7a42b8d5f5568c958167) 的 [HTML 标准](https://github.com/toinhaandrade637-wq/3d-scene-knowledge-base/blob/61d7f9cdd683688c5a5c7a42b8d5f5568c958167/docs/html-master.md)、[材质同机位法](https://github.com/toinhaandrade637-wq/3d-scene-knowledge-base/blob/61d7f9cdd683688c5a5c7a42b8d5f5568c958167/docs/lookdev.md)、[制作流程](https://github.com/toinhaandrade637-wq/3d-scene-knowledge-base/blob/61d7f9cdd683688c5a5c7a42b8d5f5568c958167/docs/production.md) 和方法台账为门槛，不再重复搜集相同经验。
- 取回并亲自查看《李华》V77 固定提交 [81b635c](https://github.com/toinhaandrade637-wq/lihua-world/tree/81b635c2a1e6f6b398862297dde51706c0be328f) 中 [试玩台](https://github.com/toinhaandrade637-wq/lihua-world/blob/81b635c2a1e6f6b398862297dde51706c0be328f/stills/boardGame.webp)、[会议室](https://github.com/toinhaandrade637-wq/lihua-world/blob/81b635c2a1e6f6b398862297dde51706c0be328f/stills/meetingOut.webp)、[观察窗](https://github.com/toinhaandrade637-wq/lihua-world/blob/81b635c2a1e6f6b398862297dde51706c0be328f/stills/spaceWindow.webp)、[接驳舱门](https://github.com/toinhaandrade637-wq/lihua-world/blob/81b635c2a1e6f6b398862297dde51706c0be328f/stills/threshold.webp)、[科研楼](https://github.com/toinhaandrade637-wq/lihua-world/blob/81b635c2a1e6f6b398862297dde51706c0be328f/stills/tower.webp) 五张真实交付机位；评的是工艺、光照、空间和交互，不照搬未来城市风格。
- V1 冻结文件 SHA256：501fbc0dfd1524c8b025f9b74aebb69c112e362c8759824efaed328aa5b46b86（884,684字节）；飞书A22 29张原图、用户上传14图、AGY V3 12页图册，与既有实际浏览器画面21张对照。另附实际画面对照板。原图及私有项目不进入公开经验库。
- 本轮复跑最终状态核心 21/21；浏览器 Chromium 131/SwiftShader 真实打开 1280×800 约9.02s（程序首ready 8.79s），页面错误0；此前最新含英雄道具的1280附近测试见约10.3s。均是软件渲染，非Windows硬件测试。
- 本轮375×667实测：固定侧栏240px，三维视窗仅135×667（宽度36%）；177px HUD越界被遮，触摸 touch-action 为 auto。这个测试直接证明移动适配不合格，不是理论推测。

## 1. 当前版本审查表
| 模块 | 问题和证据 | 优先级/下一步 |
|---|---|---|
| G0 剧本 | 12/27 V3图册与飞书正文二/三岛、终局冲突已分开，V6.1全文未取得；正文模式只对照逻辑，V3物证没有跟随旧版。 | P0 正式可玩版先冻结单一权威版本；不拿两版拼装。 |
| G1/G2 物理 | V1线路示意、三维桥和舷门开闭有，但没有真正角色控制器、人体扫掠及可走区域；同一布尔值同时代替双方在位和握持。登船点击直接登记、角色位置按状态跳变。 | P0 人物、支撑、手部触点与碰撞状态接入。不能把21项状态测试称为真实通行验收。 |
| G2 盲玩 | 手动时仍有线索文字、首轮/正确路线提示；“留录音”未充分保证所勘景站就是实际船位。 | P0 玩家模式只能看到剧本允许的信息；调试答案和勘景分离；镜像不泄露结果。 |
| G3 岸边 | 参考是真实港湾、错落建筑、自然岸壁；V1是宽直码头、离散重复小屋、山峰视觉趋同，未还原一岛长引桥的空间比例和五/六岛辨识地标。 | P0 地编重构，不只加噪声。维持两重力实体、六站与已验证逻辑，但重算尺度/泊位及路线。 |
| G3 船体 | 参考蓝船有真实弧形壳体、漆线、焊缝、设备层级，V1仍偏平直蓝块，低频体块和船艏线型不足，重复窗模组。 | P1 三视图校核船壳曲面、甲板标高、连续壳体、厚度、设备和接缝；蓝/白船同型而职责独立。 |
| G3 暗箱 | 原图是整合为一体的两个狭长观察孔；V1两条帘杆跨过另一套白窗框，如浮在洞口前的独立组件。 | P0 单一带厚度实体开口和卷帘结构，固定物理观察线，不虚构一间正常舱能直接观察两个分离重力面。 |
| G3 道具 | 钥匙、海鸟已重做过，但钥匙筒、旧钢桌、册页、脚撑和铜合金色高光仍未达到原图或李华演示的制造质感。 | P1 近景英雄样板先做过关，再复制品质。 |
| G3 材质 | materials.js 中颜色Canvas纹理被克隆作bump，金属度/粗糙度多为常量；船窗多为低opacity、depthWrite=false；没有完整独立通道/实际表面接触机制。 | P0/P1 建专业材质库和跨管线映射；几何与纹理分开，旧漆、裸钢、氧化、木纹、玻璃各自物理响应。 |
| G4 光照 | 天空和IBL近似梯度，整船室内外受到泛蓝填充；灯具虽然发亮但影子的方向、强度与遮挡关系偏弱。V1截图缺真实层次、触点阴影及室内外曝光过渡。 | P1 固定色彩管理和主光、先校准一处窗内/窗外，再用统一环境。禁止全局调色代替空间受光。 |
| G5/G6 摄影 | 六岛基本复用同一组dock/horizon；HUD挡住主峰，近景缺陆侧、反打及证据动作完整视角，穿水镜头测试数学连续但非每帧审查。 | P1 每岛单独构图；固定相机、无UI出图、区域留出机位验收，再检查连续穿水。 |
| G7 HTML | 375px 窄屏实际视窗135px，HUD遮挡；单指拖动，无可靠双指、pointercancel、blur、后台恢复/帧时间系统。 | P0/P1 以作品主体为第一屏，工作台折叠/手机底部抽屉，步行与自由相机与规则模式区分；兼容说明。 |
| G7 性能 | 首站尽快显示后继续构建全部岛面，没有完整卸载/资源预算；静置时仍反复重绘，软件测试不能外推实际GPU。 | P1 分区加载，LOD，帧工作预算；真实首可交互帧、输入延迟、P95/P99，Windows实机 NOT_RUN。 |
| G7 工程 | 内部虽分模块，但交付单页的公开源/验收归档未充分便携，原测试入口依赖/tmp绝对路径。 | P1 相对路径、统一build、冻结版本和可重复复测；正式发布前按全链路实测重新验证。 |

## 2. 按岛地编重构任务
| 场景 | 应该让观众看懂什么 | 修复方向及验证 |
|---|---|---|
| 1 高脚木屋渔村 | 险岩中层层村落、桥与船停靠关系、干板端点与船底支架 | 真实长栈台和游戏短桥分开；村落靠山错层，木屋真实支柱与台阶；首班遮住末端，回泊才显露；海侧、村后反打和下窗同源核对。 |
| 2 五栋白屋 | 同一建筑家族、岸台与湿痕物证 | 五栋白屋数量保持；地形轮廓A/B不能变成答案；湿痕有时序，扶手水滴与真实轨道对应；旧正文物证不混用。 |
| 3 晒网场长栈桥 | 撑架、晒网、渔获/冰车、桥缝 | 路径与晒网场分区，融冰迹从车至实物桥缝连续可追踪；非靠泊时短桥缩回但长栈台不消失。 |
| 4 巨轮齿轮港 | 重工业量感、巨轮和真实小判题齿轮、调度牌 | 补真实设备体块、传送廊、厂棚、码头梁柱与层高；分清远景飞轮和近景联动机构；第一次真实下、错拨上及回泊换轨上分别实测。 |
| 5 双楼梯石壁港 | 中央红牌、双楼梯、石壁、挡片诱导与红漆真实接触 | 地标和两梯正反打同框，保留可走支撑与台阶；红色只在实际触面，牌背/反射不冒充身份信息。 |
| 6 吊斗高架港 | L形港湾、弧轨、悬吊斗、潮旗及最后一梁 | 大型实体吊斗不是小示范机械，轨道和支承连接成立；遮旗与末梁和下窗同镜验证，动线与生产装卸区分开。 |
| 全海域 | 六站实际航程，水线即真实双重力空间 | 近中远岸景、自然岩海交接与航迹；俯瞰不因雾吞掉全岛；水面反射不计碰撞/站点，真实倒面、剖视与穿水要彼此一致。 |

**最重要先冻结困难样板，而不是同时扩大六岛。** 用蓝船暗箱—双桥—一座真实港岸做一个端到端样板，能从两侧走、能手握并失败后返回、两个重力面切换、玻璃和桌近景达到原图精神、首次进入有效。第一次实拍不合格就整段重做；通过后再把统一资产语义、构造和光线扩散至其余五岛。

## 3. 新补的17项公开工具如何用于制作
均为本轮官方源码/作者文档只读核验；未安装或执行项目、未亲自复现作者基准，许可证和版本后续可能改变。建立制作管线优先，**不用17项工具数量作为质量指标**。

| 工具/资料 | 适用性与实际边界 | 本项目优先级 |
|---|---|---|
| [OpenPBR](https://github.com/AcademySoftwareFoundation/OpenPBR) | 开放表面着色规范和MaterialX参考实现；不是通用渲染器。统一材质语义、参数与通道，Three r160仅映射其支持部分；最新版[MaterialXLoader](https://threejs.org/docs/pages/MaterialXLoader.html)面向WebGPU节点材质，不等于当前WebGL单页原生完整支持。 | P0 作为材质基线与导出对照。 |
| [3dsmax-mcp](https://github.com/cl0nazepamm/3dsmax-mcp) | 第三方连接器，需实际Windows 3ds Max及相应渲染器；操作几何、材质、相机、渲染不是独立画质引擎。 | 条件性备选，未安装不强行切换。 |
| [Substance Designer MCP](https://github.com/yang1190/substance-designer-mcp) | 需运行Adobe SD及桥接环境；材质图生成、预览及纹理输出。节点正确的测试不等于视觉通过。 | P0/P1 当设备可用时造专业材质；先以离线纹理小样验收。 |
| [Bloodshot](https://github.com/anomalyco/bloodshot) | 代码优先的离线影视创作系统含场景、时间轴与渲染；早期项目、Windows实验，不可直接替代现有实时HTML。 | P2 独立试验，不迁移整项目。 |
| [Dr.Agent](https://arxiv.org/abs/2612.14084) · [论文](https://arxiv.org/html/2612.14084v1) · [项目](https://xupaya.github.io/dragent/) | 将离散结构与连续参数分工，路径追踪拟合及留出视角审查。对少图、镜面、非物理合成仍会有误差；未见完整可安装管线。 | P0借鉴工作方法，非声称已运行完全重建。 |
| [MCP for Blender](https://github.com/ahujasid/mcp-for-blender) | 社区插件加运行中的Blender与Python桥。建模、看实际视角、脚本编排；不自动变成高质量。代码新版本GPL，第三方服务或资产另查许可。 | P0离线精模；优先直接bpy与现有环境。 |
| [OpenUSD](https://github.com/PixarAnimationStudios/OpenUSD) | 分层、引用、payload、场景资产组合；非浏览器渲染器，材质导出子集有限。 | P1 主资产的数据组织思想，发布保留GLB+JSON。 |
| [Infinigen](https://github.com/princeton-vl/infinigen) · [安装](https://github.com/princeton-vl/infinigen/blob/main/docs/source/Installation.md) · [导出](https://github.com/princeton-vl/infinigen/blob/main/docs/source/ExportingToExternalFileFormats.md) | 自然地形、岩/植被和材料程序化；完整场景导出USDC而不是GLB，单资产转入Blender后才烘焙出口；液体、玻璃等需另验。 | P1 先做局部可信岸岩和地形，非全岛生成。 |
| [BlenderGIS](https://github.com/domlysz/BlenderGIS) | GIS/DEM/OSM自然地形基底，数据需独立授权；不是细建筑建模器。 | P1 真实海岸的地貌和尺度参照。 |
| [MoGe](https://github.com/microsoft/MoGe) · [MoGe-3论文](https://arxiv.org/html/2607.17967v2) | 单图可见表面深度、点、内参、部分版本法线/尺度；非完整闭合资产，水镜面和薄栏杆易错。权重CC BY-NC-SA 4.0，商业资产不可直接默认用。 | P2 非商业研究初值；真实尺寸校准。 |
| [Camera Shakify](https://github.com/EatTheFuture/camera_shakify) | 实录运动附加于已有摄影机轨迹，不解决布景。源码GPL，公开运动数据CC0，可独立实现获准的数据。 | P2 可选船上真实手持摄影；验收机位和穿界不抖。 |
| [Gaffer](https://github.com/gregzaal/Gaffer) | Blender灯光管理插件，实际灯光资产、反射和间接光仍由制作和渲染决定。 | P1 灯光工作台和物理样板。 |
| [SAM 3D Objects](https://github.com/facebookresearch/sam-3d-objects) · [环境](https://github.com/facebookresearch/sam-3d-objects/blob/main/doc/setup.md) | 单图有遮罩物体粗胚/纹理；背面推断，32GB以上NVIDIA等环境，权重/纹理烘焙有额外非商用等限制。 | P2 授权确认后的道具粗胚，机械结构及尺寸仍重建。 |
| [MPFB2](https://github.com/makehumancommunity/mpfb2) · [许可](https://github.com/makehumancommunity/mpfb2/blob/master/LICENSE.md) | Blender人体、骨骼及比例资产，源码GPLv3+、自带资产CC0；第三方衣服与纹理另查。 | P1 替换比例白模，真实触点、手脚及演员走位。 |
| [FreeMoCap](https://github.com/freemocap/freemocap) · [官方文档](https://docs.freemocap.org/) | 标定同步多相机动作捕捉；不靠单机凭空获得可靠3D，需演员和环境；导出BVH/FBX等。 | P2 真实演员条件具备后再进入动作采集。 |
| [MMAudio](https://github.com/hkchengrex/MMAudio) · [权重许可](https://huggingface.co/hkchengrex/MMAudio) | 视频/文本同步音效，代码MIT但官方权重CC BY-NC 4.0，不能默认用于商业项目。 | P2 仅研究；商业项目另采原创/授权环境声，不借用版权音乐。 |
| [HyperFrames](https://github.com/heygen-com/hyperframes) · [引擎文档](https://hyperframes.heygen.com/packages/engine) | HTML时间轴和帧精确视频导出工具，不等于实时游戏或3D建模。不同设备渲染的像素未必一致。 | P1/P2 场景验收后用于确定帧导出和预演。 |

## 4. 下一版生产标准与Acceptance
1. **锁定结构契约**：剧本规则绑定对象ID、坐标、单位、重力轴、航线、桥船接口、暗箱开孔、实际人体姿态。正倒面是实体，不是镜像额外站；实际正确路线不和外观绑定。
2. **离线高质量资产与实时交付拆层**：Blender/bpy/必要时许可可用的SD负责高品质几何、UV、独立PBR贴图、顶点色、烘焙和LOD；GLB或内嵌资源给Three，游戏事件和碰撞JSON独立；可选OpenUSD作为主场景资产组织。真实摄影渲染与实时漫游两套输出共享尺度和状态。
3. **材质唯一参数源**：底色、粗糙、金属、法线、透射/IOR、厚度、清漆层、AO不混；旧漆/铁锈非金属覆盖区、裸露钢金属区，接触处磨损有具体成因；木纹方向对应板材；玻璃有厚边和真实反射/透射；湿石、干岩的响应不同。若OpenPBR字段不能等价映射到glTF/Three，保留源，记录近似。
4. **固定机位对照**：每岛至少海侧、斜侧、陆侧、俯拍、证据特写，再加下方重力面等效角度；输出16:9/2.39:1主镜头和无UI静帧。灰模侧光→完整材质→横移/反打→真实动作，先锁参数，再做单变量；相机匹配失败不能硬拟成错误几何。
5. **真实交互**：三套控制分开（真实人物步行/自由相机/剧情回放）。人体碰撞、脚底支撑、手部触点、交接感知区、错误退钥、桥帘门状态、锁止和时钟为唯一事实源。反向走、桥未平/窗未开、人体占用不能收桥、放手中断、镜像不计分全部反例实测。自由镜头的安全防穿可独立开关，禁止用碰撞锁死用户勘景。
6. **HTML主界面**：主要画面沉浸、可折叠小型工作台、快捷机位、底部时间轴、模式清晰。状态/玩法提示和调试答案分离；全屏干净出图、相机复位；移动端画面优先，双指/取消/失焦恢复、后台暂停。真正的离线测试，不用图片伪装已走通。
7. **性能验收**：当前/远景/下一站按需装载；纹理和几何分配按投影、实际摄像需求决定，缓存静态画面及局部反射。建议目标设备（Windows Chrome/Edge 1920×1080）先约定30fps可用、60fps理想的预算，报告真实绘制至少300帧P50/P95/P99/最长卡顿、首帧/首次输入/首移动、资源卸载/内存。软件渲染只用于画面与功能复测，不能冒充目标GPU验收。
8. **三轮独立评审**：先灰模硬规则，后艺术/材质与实际视角，最后陌生玩家盲玩和全量回归。明确PASS、FAIL、WARN、NOT_RUN。关键结构、所有镜头、六站成功失败和终局、两种模式、窄屏/键鼠/触控、断网与刷新必须有实际证据。正式交付前冻结源码SHA与实际渲染文件一致。

### 是否可以发布新版本
P0尚未闭环，V1应保留为可勘景技术基线；不应宣称是完整游戏或电影精模。下一版先制作达到旧标准的一段困难样板，通过同机位审查后再重构全岛与HTML。以实际画面与实际走位判定，不以文件大小、代理人数或测试数量判定。
