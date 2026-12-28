# 项目制作与验收基线

采用 [三维场景知识库](https://github.com/toinhaandrade637-wq/3d-scene-knowledge-base) 的 [制作流程](https://github.com/toinhaandrade637-wq/3d-scene-knowledge-base/blob/main/docs/production.md)、[材质标准](https://github.com/toinhaandrade637-wq/3d-scene-knowledge-base/blob/main/docs/lookdev.md)、[HTML 交付标准](https://github.com/toinhaandrade637-wq/3d-scene-knowledge-base/blob/main/docs/html-master.md)。通用方法变更必须有版本与证据，不能凭宣传就升级。

1. 场次、角色、真实玩法、失败代价和本版剧本来源冻结。明确冲突版本，不合并不同模式的规则。
2. 建立米制布局、支撑/重力、机位、角色站点、道具锚点和可验证通路。先做最难的交互端到端。
3. 实体建模按制造工艺、接缝、承重和接触；不以大幅伸缩旧模型充当重构。贴图区分 Base Color（sRGB），Normal、Roughness、Metallic、AO（线性数据）。保留真实来源、授权、纹理尺度。
4. 完成同光照、同机位和相邻帧审查。动态交互分离自由勘景相机与实际人物碰撞；只在合法位置、真实接触和状态条件均通过时确认规则。
5. 逐步验证浏览器加载、首可操作、真实渲染帧和 Windows GPU；保留兼容画质档，不能用一项测试替代另一项。独立批判审美、逻辑、动线和细节并至少一次返工。
6. 记录发布版散列值、实际测试、弱项与未验收内容。当前 EP07 V2 是结构/规则重构基线，**不是最终电影视觉资产**；优先一岛英雄镜头和交接道具真实使用特写。

## 资产版本规则
- 场景分别归 episodes/epXX/，公共 A 编号归 assets/props/，D8 归 assets/d8/。
- 原始交付 HTML 可直接使用；模块源码与构建器保留。历史/原始模型不能伪称等于最新 HTML 内的资产。
- asset-manifest.json 与 SHA256SUMS 记录实际文件身份；更换权威文件时更新回归和变更记录。
