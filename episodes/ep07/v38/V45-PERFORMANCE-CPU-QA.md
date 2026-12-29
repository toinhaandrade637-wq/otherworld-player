# V45 CPU 精确性验收（低风险独立修复）

1. 岸台石块裁切不再为每一颗石头重新算相同真实岸台 footprint。仅提前剔除三顶点全部在一个裁切平面外的三角；其余按原多边形算法，不变物理位置。
2. terrain_clip.js 全部在海面内/外的三角不分配临时多边形；交线仍用原插值和第一出现顺序，所有索引与原属性保持。
3. 在 V44 与独立候选真实 buildIsland/loadStation 上运行 exact-geometry-v45-check.cjs，逐面按网格次序计算材质名称、位置/颜色/UV/法线等全部属性、索引、世界矩阵、实例变换和颜色字节 SHA256。12/12面1964 Mesh结果一致。不是只比对少量路径。两并行进程在负载变化的云端本站加载总耗时（不含先行一岛）8655→8492ms，差异小，不能宣称系统性速度大幅提升。
4. 修复摄影材质长久停留“加载中”：无动作、无待呈现帧的暂停动线与打开但未正在编辑的工具面板允许原材质队列；真正播放/换面/输入、GPU待完成关键帧、步行及截图仍阻止材质应用。photo-idle-route-v45-check.cjs 穷尽这些状态；旧 photo-queue-v41-check.cjs 保持通过。动态材质同源、无移除纹理或降分辨率。
5. 已查知识库《高质量HTML三维作品怎样做怎么验》。此修复不改游戏规则、不移动实体、不使用素材替代实际场景。

复测：在本目录运行 node exact-geometry-v45-check.cjs 并分别记录 V44/候选输出；逐面 hash 必须一致。其他 node photo-idle-route-v45-check.cjs, photo-queue-v41-check.cjs, cull-math.cjs, matrix-update-v41-check.cjs。最后一项旧V44测试脚本自身遗漏已存在的lensAction41变量注入，本轮只补测试模拟值，并非更改现场公式。
