# 《Cinematic City Blender》源码复核与《异界玩家》EP07 可落地经验
**核验口径：** 2026-12-29，只读稀疏克隆公开源码/文档，冻结 Git commit `e507bb439a4e7f8b549265dad5738ed6b8b5b3d0`。实际阅读 Python、GLSL思路、脚本和示例；仅以 Python AST 静态分析注册名，未运行项目、未安装技能、未执行第三方脚本、未下载1.2GB整包、未独立复现作者耗时。**作者自报成绩≠本机或网页亲测成绩。**

## 1. 用户提及的四项，哪些是真的？
| 内容 | 源码和文档核验 | 正确理解 |
|---|---|---|
| 49纯程序材质 | **成立，基础材质库口径。** 对 `source/lib/mats/base.py` 的19个 `@material` 函数装饰器静态展开（其中BRICKS四款、PAINTS九款），确得49个不同注册名，无未解析项。 | 全项目还另有街道、人物、塔楼、车辆、屋顶、招牌等材质模块，不能说整部片只用49种；程序化不等于无纹理：15张贴图由NumPy算法生成，不是从外部下载。 |
| 15章 | **成立。** `docs/00` 至 `14` 共15正文，另有brief附录和术语表。 | 不仅有提示词，还有源码、材质、镜头反求、几何、运动、调度、后期和失败清单。 |
| 90秒本地重建 | **有作者文档和对应脚本，未在本环境计时。** README约50s生成15张贴图，约45s组装，Chapter11自报约44s组装。 | 约94–95s的**确定性几何/贴图重建**，不是90s生成成片；不含依赖安装、GPU首次编译、蒸汽模拟烘焙、逐帧渲染/后期，Windows未实测。 |
| 阴影图体积雾后期 | **确有实际实现。** `source/render_pass.py` 输出太阳正交深度EXR和矩阵，`source/pipeline/atmos.py` 做相机视锥froxel单散射积分，与beauty/depth合成。 | 不是简单一层白雾，也不是浏览器实时体积雾；固定太阳静态遮挡图省去了逐帧求解，但运动物体被明确排除。|

作者自报整片：10s、24fps、240帧、7680×3216（8K宽幅，不是7680×4320）、7,496,077 **unique** 三角、5,454对象、15模块，1,311人/16款、150车辆；MacBook Air M5 16GB无风扇，Blender 5.3.1 macOS上测试，Cycles 32 samples + Open Image Denoise，约4分钟/帧，约17.5小时总渲染，图形内存约7GB、Blender约11GB、峰17GB。21个代理为13建模+4审查+4修复；不是多代理自动保证无错。项目明确仅实测这一Mac组合，Linux脚本未验证、Windows建议打开完成场景而非原样运行shell。

源：[README，冻结版本](https://github.com/Prithvi-Web/cinematic-city-blender/blob/e507bb439a4e7f8b549265dad5738ed6b8b5b3d0/README.md)；[环境与局限](https://github.com/Prithvi-Web/cinematic-city-blender/blob/e507bb439a4e7f8b549265dad5738ed6b8b5b3d0/docs/00-start-here.md)；[最终渲染调度](https://github.com/Prithvi-Web/cinematic-city-blender/blob/e507bb439a4e7f8b549265dad5738ed6b8b5b3d0/docs/11-final-render.md)。

## 2. 真正值得迁移的技术机制

### A. 从机位和尺度决定几何，而不是先造海量零件
- Chapter2用真实视频多点视差和透视线约束镜头、镜头高度、参考尺度，再投影到统一地平面/屋面。README报告主片重投影误差约0.3像素；另一次港口测试原方法竟通过检查但焦距29.5mm错误，改进后接近真实26.5mm，且作者主动说明非完全盲试。**漂亮相似不等于世界尺寸正确。**
- Chapter5按预期像素占比决定细节层次。改变轮廓、接触、阴影的构件是真几何；贴平的砖缝、涂漆磨损、细裂纹、污渍用材质。可见倒角1–4cm的实例来自其航拍比例，不是EP07固定参数；源码中倒角盒44三角 vs 普通盒12三角。只有看得见并有意义的边倒角。
- `source/lib/core.py` 的 `MB` 将部件合并为mesh，同时为每个部件保留材质槽、以米计UV和确定性随机属性 `rnd`。多款原型再instances共享真实几何，例如753窗只需要14套。不可见边/面按用途节省；不可把会被玩家走到、可接触的门和内部房间当作摄影假面。
- 该方法的核心是统一资产坐标、随机seed、真实米制、局部模块，可复建，不是无限堆模型、加文件大小。Unique三角数不是实时提交总三角、draw call或内存用量：实例仍消耗渲染/加速结构和遮挡成本，尤其植被重叠。

源：[Ch02 Matchmove](https://github.com/Prithvi-Web/cinematic-city-blender/blob/e507bb439a4e7f8b549265dad5738ed6b8b5b3d0/docs/02-matchmove.md)；[Ch05 Geometry](https://github.com/Prithvi-Web/cinematic-city-blender/blob/e507bb439a4e7f8b549265dad5738ed6b8b5b3d0/docs/05-modelling-detail.md)；[实际Mesh Builder](https://github.com/Prithvi-Web/cinematic-city-blender/blob/e507bb439a4e7f8b549265dad5738ed6b8b5b3d0/source/lib/core.py)。

### B. 程序材质不是随机噪声往上堆
实际文件 `source/lib/textures.py` 的 ALL 列表正好15个生成函数：grime, streaks, brick, stucco, roof, asphalt, sidewalk, gravel, asph_macro, pavers, limestone, concrete, galv, rust, wood。其FFT频谱noise给出可无缝循环的尺度分布；cells区分石子与缝隙；warp、walks生成方向扰动/裂纹，均固定seed。每张RGB PNG多通道是**数据**（例如tone/height/mask），非天然sRGB颜色；shader另决定材质颜色、粗糙度和凸凹。
- **尺度/可见性：** 4096像素覆盖5.2m砖纹，砖20×6.5cm和9.5mm缝。不是所有地图都4K，而是用物理覆盖和近景像素决定分辨率；远处逐渐退化到平均tone/bump，避免亚像素闪烁。EP07应分别配置2m近岩/20m地表宏块、真实栈板/涂漆边缘尺度。
- **去重复：** 对单部件/实例使用固定随机值，随机移动整砖/整板、不同尺度世界空间污渍（约23m、6.3m、11m）叠加不等周期；版缝仍对齐，颜色和磨损不一。雨污仅垂直面向重力下流，接地潮湿、曾经修补、锈蚀从接缝和漏水源产生。
- **材质因果：** 木纹/木板端面、磨损油漆、镀锌钢锈蚀、湿混凝土分别有不同反射、粗糙度和高度；不是全场景共用金属反光或变灰。源码`weather()`共享风化机制、`G.done()`真实组建PBR节点，49种基础注册含砖、灰泥、屋顶、金属涂层、木材、玻璃、路面等。
- **EP07已知纠偏：** V46曾把快档的albedo插在vertex color之前，造成顶点固有色再乘一次、快/native亮差很大。借鉴本库时须明确每个变体的通道、线性/色彩空间、米制UV、实例属性和一次着色，先用相同实际机位快/高档A/B验证，不通过不能靠全局曝光补救。小部分现有真实CC0扫描可与无缝程序纹理结合，勿因“纯程序”一词删掉实际摄影几何。

源：[Ch06 Materials](https://github.com/Prithvi-Web/cinematic-city-blender/blob/e507bb439a4e7f8b549265dad5738ed6b8b5b3d0/docs/06-materials.md)；[真实15贴图生成器](https://github.com/Prithvi-Web/cinematic-city-blender/blob/e507bb439a4e7f8b549265dad5738ed6b8b5b3d0/source/lib/textures.py)；[49基础材质源](https://github.com/Prithvi-Web/cinematic-city-blender/blob/e507bb439a4e7f8b549265dad5738ed6b8b5b3d0/source/lib/mats/base.py)。

### C. 真实体积雾怎么做，以及为什么不能直接塞进网页
源码`render_pass.py`的sunmap分支创建太阳朝向正交相机：宽8192（文档示例）、范围460m（配置可改）、单采样无运动模糊、深度EXR+矩阵JSON、固定第120帧，排除traffic/people等移动collection。通过`cam_export.py`记录每帧相机，改机位必须重导，否则雾会漂移。
`pipeline/atmos.py` 处理：
1. 相机视锥640×268×128格，约2195万froxel；每层4个固定seed抖动采样点查太阳深度图，判断空气是否受光；采用深度偏差0.6m（该城市配置，不是船舱）。
2. 密度结合高度指数衰减、可移动3D云噪声、局部雾带；按单散射相位函数、透射率及累计入射光积分，平滑避免采样闪烁。
3. beauty EXR实际深度决定每像素积分终点，再以`I + T·beauty`形式合成，256行strip执行避免8K内存爆增；最后色彩和tone map独立，避免重复grade。
**具体边界：** 小格数也是2200万，光一个I RGB+T四个float字段约335MiB（不含密度/采样/其他数组），原离线NumPy/SciPy处理不能直接每帧跑在WebGL主线程。源码静态太阳图会忽略移动吊机/门/船/人，因此在互动游戏中若需要动态机关投影产生解题证据，必须真实动态阴影/光线计算，不能用静态假光束。原片体积仅适用于固定摄影预演，不是实际航行全程的物理认证。

源：[Ch09 Haze & Grade](https://github.com/Prithvi-Web/cinematic-city-blender/blob/e507bb439a4e7f8b549265dad5738ed6b8b5b3d0/docs/09-haze-and-grade.md)；[太阳图渲染代码](https://github.com/Prithvi-Web/cinematic-city-blender/blob/e507bb439a4e7f8b549265dad5738ed6b8b5b3d0/source/render_pass.py)；[体积积分实际实现](https://github.com/Prithvi-Web/cinematic-city-blender/blob/e507bb439a4e7f8b549265dad5738ed6b8b5b3d0/source/pipeline/atmos.py)。

## 3. 对EP07尤其有价值：仓库还有真实港口示例
作者自报港口静帧由单代理23分钟搭建，唯一三角726,394，货场1,154箱、船249箱；纹理约45秒，1600宽32采样带后期预览24秒、同渲染改look后6秒，2560宽128采样完整静帧约1分钟，其中渲染34–39秒。后续10s镜头取每3帧共80帧，1280宽16采样渲染约2分钟，后期另14分钟（忙机器）。均为作者成绩。它的诚实不足列表直接说：第二吊机被挡、船侧及拖船过简、山体突然结束、暗反射残留；除相机和屋顶风扇外，卡车、人物、海鸥、**水全部静止**。不能当成互动港口、真实上下船、镜像规则已完成的样板。

其`assets/ship.py`不是单长方体：按纵向截面/高度变化确定船壳宽度（首部外倾、倾首、艉部形状），两侧连续mesh，实际舷墙/甲板/绞盘缆绳的结构件独立建，码头及货场模块另立。**它是长约229m级集装箱船，不是EP07约37.5×8.8m蓝船；不能复制其尺寸、仓位、船名或货箱布局。** 可迁移结构工程办法：沿真实截面设计壳体与船身走向，外侧护舷与上下船舷门按接触点对齐，详细索具/支撑件随着实际作业要求建。
其`lib/mats/harbour.py`：
- container颜色以稳定实例随机值选择，锈、划痕、污渍分离；
- quay湿度由平面地表坡向变化、浅水洼及轮辙的平滑掩膜决定，与色/粗糙度/反射耦合，而非整个码头像镜面；
- 船壳涂层、涂装钢、缆索和水体是不同具体材质。可借物理机制，不套用其港口海面的静止处理，也不可用货场道具堆填EP07没有剧情用途的空位。

源：[Harbour README及明确局限](https://github.com/Prithvi-Web/cinematic-city-blender/blob/e507bb439a4e7f8b549265dad5738ed6b8b5b3d0/examples/harbour/README.md)；[船壳实做](https://github.com/Prithvi-Web/cinematic-city-blender/blob/e507bb439a4e7f8b549265dad5738ed6b8b5b3d0/examples/harbour/assets/ship.py)；[港口PBR材质](https://github.com/Prithvi-Web/cinematic-city-blender/blob/e507bb439a4e7f8b549265dad5738ed6b8b5b3d0/examples/harbour/lib/mats/harbour.py)。

## 4. 对EP07的具体建议：互动浏览器 vs 离线影视是两个输出，不是两套剧情
| 项目 | V47现有WebGL迭代（先确保逻辑） | V48及后续Blender离线电影 |
|---|---|---|
| 尺度/动线 | 唯一米制坐标保留。每岛先列剧本必要物、实体支撑、视线/接触和游戏状态；站点同刻双面可达，既有12身份不可替换。灰模验证完整航程再加质感；V47真实水幕中间outerZ9.65与幕z8.33使旋转在幕外，须标P1空间逻辑缺口，不用假水遮。 | 使用同一几何和局部锚点、同一事件时间轴导出镜位/角色/cut。Blender Z-up与Three Y-up统一坐标转换及尺寸验证。摄影用近/中/远和上下两面的真实轨迹数据，而不是另做看起来相似的静态港口。 |
| 资产 | 4–14种有意义的实例矛盾消除原型、每部件确定性assetID种子。S1岩台继续真实CC0扫描+物理米制纹理；近景维持门、窗、缆绳、板/桥、设备可操作几何。S2白屋各自不同补漆/湿污但同一结构规范。S3晒网/冰车、S4储罐/齿轮、S5红牌背梯、S6卸货轨道/旗均以工作流程组织，真实承重与操作面优先。 | 可额外启用高模倒角、真实接缝/雨迹/木端面、较高分辨率贴图和实际近景特有部件；同一接口与碰撞框保持不变。使用真PBR、物理镜头、环境/太阳光。 |
| 水/雾 | 现有真实Y=0膜与局部水幕分离。实时先利用真实天空环境Fresnel、已有真实岸线contact、局部湿度或深度雾；未做真正反射/折射就明确说明。快档默认清晰，不能全局雾遮住红牌/暗箱/路线。可试低分辨率深度雾/少量体积格，静态遮挡且实时动态更新有证据；**建议实验**64×36×24格仅55,296单元，实测GPU帧耗再决定，非标定成片规格。 | 用相同实际船、水幕、海岸、真实摄像机生成beauty/depth/静态sunmap，按离线体积积分；移动真机关、人物影子需要动态相应光线或明确不纳入雾。遮挡解谜的镜头不能后期伪造光路，物理证据仍独立验收。 |
| 性能/交付 | 以真正首可用帧、输入响应、用户实走时FPS和GPU frame time、模组按需加载、实际draws/提交三角及真实内存为验收；不是拿7.5M unique tris当网页目标。大于2像素的轮廓/接触几何可保留，其余纹理与LOD，远重复件instance/批次。摄影材质延迟局部加载，快档和高档均实图通过同镜比较，禁止改完只看程序数值。 | 独立高质量预演/关键镜头离线出图，保留相同场景版本和LOD源；有时间预算后先关键帧/相邻帧再逐帧渲染。静态浏览器不承担每帧4分钟的Cy​cles工作。 |

**立即执行优先级（避免堆素材而遗漏逻辑）：**
1. **P0 正式游戏/水域空间事实**：完整剧本规则有可靠版本才冻结；在实体状态/碰撞层确认接触、关键道具起止、门窗/桥板、身份与时钟因果。当前不是正式六人通关，不能标已完成。水幕实际“外侧旋转而非持续在水内”已找到，应由运动与关卡组先设计真实水域/接触区，并检验镜头，不要靠视觉雾掩饰。
2. **P1 材质字典+真实局部工位样板**：选最关键的S1渔棚木板或S4机件或蓝船暗箱外舷作为一轮pilot，先做可操作/可步行几何和实际参考尺寸。单独固定材质通道、米制比例、边缘/粗糙度、局部雨污与颜色；真正截图，同机位快、高保持同一固有色。过关才把通用种子方法扩展其余岛。
3. **P1 独立摄影验证**：同一机位/同一时刻A/B面，远景/实际眼位/近景；真实透明、遮挡、相邻帧变化与运动脚点。建立按物体、几何或shader源位置记录的修复单，优先修用户可感知的错误。只隔着诊断页跑成功要标局部原生验证，不冒称网页全流程。
4. **P2 整体离线成片**：等以上通过，再逐镜输出Blender导演验证及高质渲染，用真实深度/太阳图、控制雾量/湿度，审查细节、轨道和颜色。所有镜头必须对应同一剧本/规则/三维世界坐标，不在后期重画虚假道具。

## 5. 审查与自动化流程也值得复制
- Chapter10每张8K拆12格原像素裁切，4个审查者部分交叉，发现约50项并定位具体源；先修最差细节，再同机位重拍，不评价压缩缩略图。动作检查比较相邻帧/稳定化后局部画面；`verify.py`检查帧数、重复帧及异常变化。
- Chapter11安排分散全程的早期抽帧（1、9、17...）先看到全程风险，不在线性渲染到一半才发现错；补充4帧间隔和最终全帧。首帧真实全尺寸检查发现项目移动目录后纹理遗失；pack应失败退出，不能警告后继续。
- EP07建议使用同一方法但新增游戏硬门槛：剧本动作/状态先对、真实 nav 和人物姿态逐帧、摄像机非穿模/真实观察口、碰撞和时钟误差，再进影像审美审查；更换材质不等于解决空间/玩法。当前项目的CPU/实体/WebGL实证经验不能丢掉，也不能用专业城市场景的图片替代。

源：[Ch10 Review](https://github.com/Prithvi-Web/cinematic-city-blender/blob/e507bb439a4e7f8b549265dad5738ed6b8b5b3d0/docs/10-review.md)；[Ch11 render failure/packing](https://github.com/Prithvi-Web/cinematic-city-blender/blob/e507bb439a4e7f8b549265dad5738ed6b8b5b3d0/docs/11-final-render.md)；[Ch14 失败清单](https://github.com/Prithvi-Web/cinematic-city-blender/blob/e507bb439a4e7f8b549265dad5738ed6b8b5b3d0/docs/14-mistakes.md)。

## 6. 版权、许可与可迁移性
[LICENSE MIT](https://github.com/Prithvi-Web/cinematic-city-blender/blob/e507bb439a4e7f8b549265dad5738ed6b8b5b3d0/LICENSE) 允许代码、相关文档使用、修改与分发，若复制实质部分须保留2026版权和许可文本。README明确原片构图/街道布局/机位是对Abrar Ahmed作品的重建（其创作参考Unit Image），原视频素材不在仓库，并要求分享基于此制作的成果保留Abrar Ahmed署名；不要把原影片或他人素材取来公开分发，不直接复用招牌文字/船名/整套城市。更稳妥是复用方法、公开许可下代码片段，重新按《异界玩家》剧本设计自有资产。此次是研究，未改动或推送任何项目仓库。
