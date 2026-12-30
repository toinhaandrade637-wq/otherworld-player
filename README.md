# 异界玩家 · Otherworld Player

原创生存游戏影视项目的场景、道具、规则与制作工程仓库。以**真实空间、可运行规则和专业影视/游戏美术质量**为制作目标，不把概念图当作精确尺寸蓝图。

## 统一在线制作台

[在线场景入口](https://toinhaandrade637-wq.github.io/otherworld-player/)（GitHub Pages 启用、构建成功后可用）；[制作台说明与维护](docs/portal.md)。可由本地 HTTP 静态服务器打开克隆仓库中的根 index.html；原模型查看需通过 HTTP/HTTPS。

## 场景与资产入口

- [人物 · 八人定妆与三维试镜](https://toinhaandrade637-wq.github.io/otherworld-player/characters/) · [场景调用与测试](characters/README.md) · [角色资产清单](characters/assets.json) · [建模复盘](characters/LESSONS.md)。R9 在制，入口与场景并列，紧接最后一个场景。

- [项目导航（HTML）](index.html)：下载或克隆仓库后本地打开。
- [EP01 巨人住宅 · 三厘米视角](episodes/ep01/index.html) · [19 个实景镜头与新旧对比](episodes/ep01/v6/review.html) · [路线、交互和验收范围](episodes/ep01/README.md) · [资产清单](episodes/ep01/v6/asset-manifest.json) · [校验值](episodes/ep01/v6/SHA256SUMS)
- [EP02 重力倒置城市 · 倒悬 V19](index.html#ep02) · [排演与闯关说明](episodes/ep02/README.md) · [V18 存档](episodes/ep02/v18.html)
- [EP03 时间循环森林 · R3 在制](index.html#ep03)　[场地与操作说明](episodes/ep03/README.md) · [章节资产](episodes/ep03/asset-manifest.json)。源文件使用 HTTP 服务打开。
- [EP05 天工 · 机械王国](episodes/ep05/index.html) · [在线制作台](https://toinhaandrade637-wq.github.io/otherworld-player/?ep05=r5#ep05) · [R5 操作与验收](episodes/ep05/README.md) · [同机位对照与独立复查](episodes/ep05/REVIEW.md)。按《人间乐园》V7.4.2 制作。
- [EP06 织梦 · 梦境集市](episodes/ep06/index.html) · [在线排演](https://toinhaandrade637-wq.github.io/otherworld-player/#ep06) · [空间、规则、测试和边界](episodes/ep06/README.md)
- [EP07 镜像群岛 V47 实体动线与物证修订（在制）](episodes/ep07/v38/index.html?v=47.0-wip)：[当前验收与限制](episodes/ep07/v38/README.md) · [V16 历史](episodes/ep07/v16/index.html) · [V15 历史](episodes/ep07/v15/index.html) · [V10 历史](episodes/ep07/v10/index.html) · [V9 历史](episodes/ep07/v9/index.html) · [V8 历史](episodes/ep07/v8/index.html) · [V7 历史](episodes/ep07/v7/index.html) · [V6 历史](episodes/ep07/v6/index.html) · [V5 历史](episodes/ep07/v5/index.html) · [V4 历史](episodes/ep07/v4/index.html) · [V3 历史](episodes/ep07/v3/index.html) · [V2 历史](episodes/ep07/index.html) · [12/26历史剧本（非现行V6.1）](episodes/ep07/spec/script-20261226.txt) · [现行全局审查与限制](episodes/ep07/v38/V45-WHOLE-FLOW-AUDIT.md) · [V43实物与局部玩法验收](episodes/ep07/v38/V43-PHYSICAL-OPERATION-AUDIT.md) · [V1 历史](episodes/ep07/history/v1.html)。
- [EP08 人间 · 第零号世界](episodes/ep08/index.html) · [在线制作台](https://toinhaandrade637-wq.github.io/otherworld-player/#ep08) · [分场排演与实测](episodes/ep08/README.md) · [同机位对照与道具近景](https://toinhaandrade637-wq.github.io/otherworld-player/episodes/ep08/review.html) · [场景资产](episodes/ep08/asset-manifest.json)。V7.4.2 R5，V 隐藏人物，H 收起界面。可[看日间空景](episodes/ep08/index.html?v=5&scene=8&empty=1)或[单独试排教室](episodes/ep08/index.html?v=5&take=class)，按人[查看实测走位](episodes/ep08/review.html#routes)。
- [公共道具](index.html#props)：仅展示用户指定原版红色八卦骰 Bagua_Red.glb；其它道具、旧造型与独立骰子入口已从制作台移除，历史原档保留可恢复。
- [资产台账及校验](docs/asset-manifest.json) · [制作标准](docs/production-standard.md) · [历史版本策略](CHANGELOG.md) · [全场景与公共资产台账](docs/scene-registry.md) · [长期维护流程](docs/maintenance.md)。

这些原交付均完整保留。GitHub 插件单次传输有限制，因此较大 HTML/模型以可逆、分卷 gzip 保存，并提供浏览器一键恢复入口。请下载完整仓库 ZIP 或克隆后打开根 index.html；大型页面自动解包并直接显示三维场景，不在网页工作台堆叠下载HTML按钮；原始交付由仓库校验和恢复工具保留。EP07 V2 等较小文件直接是原始 HTML。BLEND/GLB 可在 [模型恢复页](assets/d8/source/index.html) 下载。另可运行 python3 tools/restore_assets.py --output restored，将全部逻辑路径恢复成原始字节并逐件验证 SHA-256。docs/SHA256SUMS 记录的是恢复后原始内容，不是浏览器解包壳。仓库不使用大小作为质量指标。

- [全季剧本与资产要求](scripts/README.md)：9期128场未定稿、全季资产表及不同版本参考。

## 继续制作

每一集拥有独立目录，公共道具只保留一个权威资产 ID；规则、米制坐标、角色接触锚点、状态变更与摄影视角分离。先验证剧本与动线，再制作精细模型、独立材质通道、灯光和真实帧；最后进行独立复审。

EP07 V47 当前模块源码位于 `episodes/ep07/v38`，在根目录运行 HTTP 静态服务后打开 index.html。 [当前运行与工程验收说明](episodes/ep07/v38/README.md)。V15是保留的历史构建（`cd episodes/ep07/v15/src && python3 pack.py`），[历史冻结复验结果](episodes/ep07/v15/evidence/cpu-validation.json)。

V10 历史基线测试（不替代V15复验）：

    cd episodes/ep07/v10/src
    python3 pack.py
    node strict_state_test.js
    node walk_test.js
    node walk_project_test.js
    node terminal_lanes_v10_test.js
    node walk26_v10_test.js
    node r07_v10_test.js
    node full_campaign_v10_test.js

生成的 HTML 与当前发布版需分别保留并校验，不能将测试通过等同于影视级美术达标。EP02 当前保存的是可直接运行和编辑的完整 HTML，未声称已恢复全部历史中间工程。

通用经验单独维护于 [3d-scene-knowledge-base](https://github.com/toinhaandrade637-wq/3d-scene-knowledge-base)，本仓不重复搬运经验库。

## 许可

原创剧本、角色、美术设计与项目资产的权利保留。公开查看不自动授予改编、商业使用或再发布许可。第三方代码和摄影贴图按其自身许可证使用；Three.js（MIT），Poly Haven 摄影材质/HDRI（CC0，具体来源写于 EP07 源码及页面）。不含账号凭证和无关个人资料。
