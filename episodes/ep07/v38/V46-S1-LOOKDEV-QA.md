# EP07 镜像群岛 · S1 自然地貌与摄影材质改造（候选）
基准：otherworld-player main `de88daa8b0a2a8a56f16209e3d8d78630463bef3`，EP07 V45。

## 设计依据
- Quixel Megascans 免费政策不自动赋予公开仓库源资源再分发权。此候选未下载、未部署 Megascans 原始资产。
- 使用 Poly Haven 明确 CC0 1.0 摄影材质：[Coast Land Rocks 01](https://polyhaven.com/a/coast_land_rocks_01)（Rico Cilliers、Rob Tuytel；20m 实际覆盖）、[Seaside Rock](https://polyhaven.com/a/seaside_rock)（Dimitrios Savva；2m 实际覆盖）；[许可页面](https://polyhaven.com/license)。已有 Coastal Cliff 01 CC0 实体扫描保持官方来源及原拓扑。
- 原始四通道各为官方 1k JPEG（diffuse / displacement / roughness / AO）；仅转为 512px 可实时采样 WebP，源与输出 URL、SHA256、大小、颜色空间详见 `textures/v46/manifest.json`。
- 大地貌通过实际顶点重构，不添加独立石柱、圆锥或背景图片。新增的宽顶、错动岩层、不对称浅鞍与山脚坡积过渡发生于既有自然陡坡 z>81m，保留港岸与建筑/操作布局。下层不是原身身份的固定对应，保留原游戏规则。
- 摄影材质分20m广域地表团块、2m局部岩石纹理。真实照片色差反射率用于局部细节，按项目当地矿物灰/暖氧化色控制整体岩性；近水略湿暗、坡肩植被仍由既有坡度及实体支持分布控制。真实AO仅做有限接触影响，不假冒投影。
- **性能**：轻量模式仅加载2张RGB+AO图。高质量材质需要时才加载真实位移/粗糙度图，固定512×512画布，图片更新沿用同一WebGL纹理尺寸（避免旧版GL1281问题）。材质仅注册S1，不是全站强制下载。

## 独立CPU核验（最终几何，非导演预置关卡通过）
- `v2/cpu-comparison.json`：S1 A/B高程47.25→35.24、43.27→34.57m；54,054个真实高地顶点变化。z≤81m所有地形坐标逐值相同。
- 1092个低区地面射线结果逐值与V45相同；2,139个实际服务路径合法核验点相同且全部通过。额外S2两面3182路径采样与V45相同，说明候选未改变S2。
- `v2/after-support.json` 与 `before-support.json`：12,257个低区完整实体几何/变换/实例哈希与V45一致。原独立扫描drape 43,277顶点重新投射零遗漏，最大原偏移误差9.54×10^-7m，141个原高地实例按真实支撑ΔY调整。
- 原扫描在改造前具备既定相对埋入量，这里的偏移误差证明保留该关系，不冒称所有悬崖能攀爬；既有自然陡坡不可攀爬。

## 视觉反审
- 首轮 WebGL 轻量 mode：上岛实走、A面中景、B面中景、码头远景四张真实图均GL0、材质资源4/4加载；判为不合格首稿，因照片原色过黑、山体仍像湿土且B面双锥。未发布。
- 第二轮：增加截面不等宽平台、错动层理，岩层按新高程计算；实拍照片不直接将源地貌颜色复制进项目，保持摄影细节并校正曝光/岩性。
- 首轮整站 high 全远景在软件GPU环境崩溃；此现象不冒充通过。第二轮尝试同场近景 native 材质，明确无反射/无阴影诊断，以隔离材质和避免全站软件GPU开销；不能代替真硬件整站高质量验收。
- 后续图像、WebGL状态、路径测试结果在同目录按实际运行输出更新。场景不是电影终稿：木屋和人物仍具风格化/游戏资产感，天气/海面/全局光照不在本候选修改范围；正式六人完整计分通关不在此候选修复范围。

## 普通实走复测（最终）
`v2/ordinary-cross.log` 使用原UI真实导航适配器、原桥板和眼位，非新虚拟代理。A/B各2096步，8次双向跨岸，同人再登岛与原渔棚作业点来回，闭桥实体拒穿，两面全部PASS。最大水平步0.0645m，垂直0.025m，306×2个短过板采样无错误，踏步支持误差≤2.161e-10m。普通实走明确未计分；不代表正式剧本全通关。

## V2真实WebGL验收（第二轮实际源代码）
`v2/browser.log`：独立完整门户，启动正常，浏览器页面错误0；A面中景、B面中景、整岛码头远景3张轻量真实帧GL0，仅两张色/AO图按需下载；native近景1120×720，在明确关闭阴影与反射的诊断条件下，真实完整场景渲染GL0，4幅材质均加载。无反射无阴影不是整站高质量最终验收。原生材质表现明显比轻量Lambert明亮，快材质略暗土色；已保留第二轮实际截图原件，不进行后期图片调亮。

## V3轻量模式局部材质校正（待真实WebGL独立验证）
只调S1岩体原生色与固有色差，不改全局灯光或任何木屋/道具材质。生成的native shader正文逐字与已验证V2相同（代码断言True）；不提高原生模式已经很明亮的山体。V3的快材质需要重新真实帧验证，未通过不能替代V2证据。

## 真实海岸地貌研究来源
- [NPS: Rocky Coast Landforms](https://home.nps.gov/articles/rocky-coast-landforms.htm)：崖形受到岩性、岩层构造与沉积倾角影响；抗侵蚀地层形成突出的岬角，较软地层被侵蚀成湾。对应本项目非等宽斜岩层、宽顶与不对称鞍部，避免密集独立石柱。
- [NPS: High Relief Shorelines](https://www.nps.gov/articles/high-relief-erosional-shorelines.htm)：波浪侵蚀基部与上部坍塌共同塑造岩岸；如此形成局部陡峭面，不是整体均匀圆锥。
- [USGS Professional Paper 1693](https://pubs.usgs.gov/pp/pp1693/pp1693.pdf#page=15)：沿岸岩性、层理与结构导致差别侵蚀，断裂软弱部位形成凹处。对应实际鞍部、局部斜错动层理。
- [NPS: Rockfall](https://www.nps.gov/yose/learn/nature/rockfall.htm)：崩落岩石形成坡积碎屑，支持本项目在沟谷脚部保留堆积带，而不把所有斜坡涂成草。该页面为一般岩落机理参考，并非虚构岛屿的地质鉴定。

## V3关键技术诊断（待最终实拍）
实际 Three Lambert shader 顺序为 `map_fragment → color_fragment → normal_fragment_maps`，Standard 则为 `map_fragment → color_fragment → roughnessmap_fragment → normal_fragment_maps`。V2首轮修复将轻量 albedo 放在 map 内，导致后续顶点色重复乘暗，形成同镜位快/高巨大亮差（V2山岩选区显示亮度中位数51 vs native152）。V3轻量的照片混合在实际 color_fragment 之后，避免重复乘暗，矿物与植物只做局部审慎配色；native hook 和生成的 GLSL 正文保持V2逐字一致。原始房屋/道具材质、灯光曝光完全不变。

## 整合复拍与冻结基线更正
排队期间根目录已合入V2；原名“before”那次真实渲染实际是**整合V2复拍**，它不是V45图。已单独归档至 `repeat-v2-integrated`，不冒充反照。与独立V2同机位对照，A、B中景两幅640×411逐像素RGB完全相同（mean Δ=0），远景像素均值差0.695（包含水面/船变化）。为避免再取到变动仓库，冻结V45通过 `git archive de88daa8b0a2a8a56f16209e3d8d78630463bef3` 单独解包，`islands.js` SHA256=65374646775d65be30c3da288f9b59558c47d7397f07e64d1e189a6a4e87f003；与Git原始对象逐字验证相同。此前CPU V45数据在V2合并前已完成并保留，仍有效。

## V3最终接收、范围与剩余问题
真实WebGL V3三张快档原件 `evidence/v46-landscape/after-S1-mid.webp`、`after-S1-lower.webp`、`after-S1-dock.webp` 全GL0，浏览器ERRORS=[]；下载色/AO两图2/2无异常，实走入口成功。与V2同相机、同几何、同运行状态：山体亮度中位数51.34→157.49（native V2 151.77），快/高关键土色偏差大幅缩小；木屋纯墙区域RGB均值只发生编码量级小差，未统一增亮场景。原生shader源级合同证明V3完全保留V2真实确认的 native shader；本轮不以无阴影/无反射诊断代替真硬件整站高质验收。对应文件 `evidence/v46-landscape/shader-order.log`、`v3/tone-comparison.json`、`v3/browser.log`。
作为增量接收，而非摄影最终完成：去除旧尖锥/暗泥，解决重复顶点色导致的快档异常，但岩坡显得偏浅、植被及岩层细分还不够丰富；水面、木屋、角色仍需要后续专项。未声称正式关卡完整通关或Windows真GPU帧率。冻结原V45重跑正在排队/执行，当前可依据早期真实V45静帧及原始CPU记录比较；不得将重复V2画面称为V45。
