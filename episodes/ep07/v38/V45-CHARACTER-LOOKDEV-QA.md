# EP07 V45 原六人角色实体与材质审查

## 基线反例和真实制作标准
V44 原六人实际模型同机位近景可见：独立小鼻件造成亮缝，眼白与下睑亮点明显，平直脸/制服厚肩像人偶；浅色织物、裸腕和颈部混用织物凹凸，原大披发明显成块。远景人物虽可分辨，但未达到电影真人级。进一步查出默认快档用 Lambert 替换原角色 PBR 时丢掉全部原生材质修饰；这正是用户真实网页观看画面不如离线材质试验的原因之一。

参照自有制作经验库 docs/lookdev.md 的同机位、固定曝光、材质分离、真实支撑与运动档验收。[OpenPBR surface](https://academysoftwarefoundation.github.io/OpenPBR/) 的 diffuse / subsurface / fuzz 分层及 [ambientCG Fabric 041](https://ambientcg.com/view?id=Fabric041) 织物通道作为技术参考。当前网页采用 Three.js r160 物理纤维 sheen 和程序米制织纹，并非完整 OpenPBR 或真实人体扫描材质；不嵌入第三方人物图片。

## 最终候选实修
- 仅修原六人及同源镜像材质。原生骨架、头像根、观察眼/耳/手/脚锚点、所有原人物身高、全部顶点/三角/法线、姿态时间函数、人物标志和身份完全保留。
- epSkin 精确标注同网格的原裸露肌肤，区分袖口/颈和布料，包括阿野原肤色变体。织物米制斜纹、按距离淡出细纹；皮肤漫反射、粗糙度、局部肤色及唇/眼非皮肤部分分开；布纹不污染裸露手腕和脖颈。
- 织纹/染料微变化使用固定织物 UV，不依赖动态套袖 mesh.position，避免弯折时纹理滑动。布料真实 PBR 纤维 sheen 只给织物，裸皮肤无织物高光；鞋、头发有独立材质，并保持原衣色。
- 大幅修改面部的第一、第二稿均实绘审查后明确拒绝：尽管实体眼位与包络基本合格且二岛真钥流程不回归，鼻部圆团、嘴唇弱化/眼形呆滞仍不达标，新增数万面不值。最终没有合并任何新面部网格，保留原头身和眼位以避免伤害剧情光学、角色身份和性能。
- 快档兼容：在 fast-detail-v42.js configure() 首行接入 EP07CharacterSurfaceV45.configureFast(v,src)，快档继承实际角色局部 albedo/皮肤掩码、缓存织物及发丝 bump relief；PBR 的粗糙/纤维 sheen 仅在完整 PBR 中使用。旧材质的金属/腕环灯不改。

## 实体回归
基线 commit 9e94515637328a3a5972b9f4844b4a8e84534b48。自 episodes/ep07/v38 执行：

    git show 9e94515637328a3a5972b9f4844b4a8e84534b48:episodes/ep07/v38/src/characters.js > /tmp/v44-characters.js
    node character-regression-v45.cjs /tmp/v44-characters.js "$(pwd)/src/characters.js" "$(pwd)/src/three.min.js"
    node character-fast-material-v45-check.cjs "$(pwd)/src/three.min.js" "$(pwd)/src/characters.js"

1008 个原身/镜像、正倒面、12 种动作和多个相邻时间的实体姿态矩阵、所有三角拓扑、几何位置、法线 SHA-256 完全一致；原六人148网格、105439顶点不变。最终皮肤9388个顶点，980个属于皮肤与布料混合网格。以上测试不是全部实体游戏路线认证。快速材质4类真实 Lambert shader 路径合同通过，织物和头发复用原缓存 bump 纹理对象；肌肤和鞋不伪造 bump。两次连续面部尝试候选未入库。

## 不足与后续
仍是原6.5头身、发型大形、制服肩宽及卡通式着装，不能因局部改善称达到电影人物。需要在完整反馈和准确剧本约束下重新制作全身写实角色资产/头身比例、面部肌肉和真实皮肤次表面、头发方向性、版型与布料垂坠，并重新验证具体每个角色的手脚及观察/听筒接触点。真实场景光照与运动质感亦需要更强的动态接触阴影，不可用另一个假人演示代替。

## 真实 WebGL 验收及未通过项
- 软件 SwiftShader 的 EP07 实际直接入口（原 V44 页面，只替换最终角色材质与快档接入）37.1956秒 ready，software-confirmed，1466 draws / 1,493,538 triangles，585×390 首帧。没有改变输入规则和导演轨。使用实际 K2 既有轨81，定位真钥 t0.250 / t0.283333 两相邻30fps画面，均 push-held，摄影机位置完全一致；实际截帧耗时5.223/3.309秒。0 pageerror/console shader error。相邻帧肉眼无材质突变；手腕细动、源端主体和现有道具关系稳定。两帧不是完整实时播放性能或玩家正式通关证明。
- 统一门户外壳的独立浏览器第一次测试在 iframe ready 之前报告 Target crashed，明确未通过该次测试；直接入口复测成功。仍需主集成版本统一入口正式核对及 Windows 真机帧率。
- 真实同机位 V44 对 V45 画面，白袖和皮肤更少白亮，但主体依然有低模/模型感。不可掩盖。见 [v45-k2-fast-compare.webp](evidence/v45-qa/v45-k2-fast-compare.webp)（旧图625×416缩放到新图585×390）及 [v45-k2-fast-adjacent.webp](evidence/v45-qa/v45-k2-fast-adjacent.webp)（原生两帧）。
- 最终源码 SHA256: 4d148ce459b57b3187323b64b1dd822381e727cffc14a24456f31906def29afe。PBR面部两版拒绝；不要将候选网格文件用于发布。
