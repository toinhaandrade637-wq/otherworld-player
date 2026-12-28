# 未部署性能实验（不替换当前V3）

候选仅留供后续专业性能工作；实际近景提速未充分证明。运行 node verify.js ordinary/native，可使用相邻 src 原始模块。

# EP07 性能候选（隔离实验）

此目录不替换 `ep07_v3` 或已发布的 V3 单文件。原 V3 原始 HTML SHA256：`23dfcd211cf05beeb2fe3da2c6f61754b4cb3ef7c191006d6ce6a598eff0ef57`（20,052,490 bytes）。

- `ship.js`：普通 BufferGeometry 静态合批，按同一面、同一舷侧的三个候验室分区，以及独立屋顶、交付室。**仅作为实验保留：近景视锥粒度变粗，不建议全局启用。**
- `ship_batched.js`：同一候选范围，使用 Three r160 原生 BatchedMesh 的逐物体边界与视锥裁剪。后续实测结论见性能审查。
- 两者模块入口均为 `buildShip(ctx)`；`ctx.ep07PerfBatch=false` 为严格原 V3 路径，默认候选启用。应明确由实验页面调用，不能给用户静默切换。
- 先运行与原 V3 相同 `applyMaterialPass`，再复制顶点、法线、UV及材质对象，不重新生成纹理；不合并透明、Shader、命名语义物件、动态门、公共话机/门叶等。碰撞原始 AABB 与锚点在合批前已捕获。
- `qa` 中为同机位隔离船体渲染与对照，属于软件渲染实验，未覆盖整场海面、岛屿、真实Windows GPU性能。

## 实验结果与推荐

普通合批潜在绘制调用840→700，但近景视锥范围扩大，实际候验室三角132,704→160,352、draw83→89，不建议启用。原生 BatchedMesh 候选实际四机位调用900→760、559→501、83→72、88→83；对应三角数完全不变。两种候选四镜像素差>4占比均0%，原始命名、锚点与碰撞完全一致。原生候选新增CPU约443ms且小样本软件GPU近景耗时未证明提速，因此也不直接替换发布包。真实Windows整场测试是必要采用门槛。

`qa_results/ordinary` 和 `qa_results/native` 保存前后同机位实渲 PNG 与原始测量 JSON。测试浏览器 ANGLE Vulkan SwiftShader，WEBGL_multi_draw=true。完整工程审查见 `otherworld_project/publish/docs/ep07-performance.md`。
