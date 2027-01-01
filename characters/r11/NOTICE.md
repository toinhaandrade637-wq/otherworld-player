# 人间乐园 · R16 资产来源

八位人物的外观、服装、参考视图和纹理属于本项目授权范围。公开展示不授予第三方再分发人物形象的许可。仓库中的纹理是按网格展开的局部材质采样，未收录原始定妆板。

- 头部拓扑、UV 和形状基底来自 Google 的 [GNM v4](https://huggingface.co/google/gnm-v4) 和 [GNM 代码库](https://github.com/google/GNM)，采用 [Apache License 2.0](LICENSE-Apache.txt)。在本地用 [GMR v4](https://huggingface.co/google/gmr-v4) 和 [GLR v4](https://huggingface.co/google/glr-v4) 估计头型、表情和定位点。分发文件仅保留表面拓扑及按人物重拟合、裁切和量化的静态顶点与两组表情位移。重新处理发际、眼睑、颈部与 UV 接缝，加入眼球、睫毛和独立材质。没有分发推理权重。
- 着色器设计参考 [Claudia](https://github.com/hidoba/claudia.actor) 的皮肤漫反射分离、眼球折射和镜头处理方法。浏览器着色器和造型由本项目实现。没有收录其他数字演员的角色网格、扫描贴图或演出。
- 腕口以内的手部控制网格沿用项目所收录的 [MakeHuman hm08](../ARM.md)。原始资产署名 Data Collection AB、Joel Palmius、Jonas Hauquier，2020 年 9 月按 CC0 1.0 公开。本轮重建前臂、上臂、指骨绑定和权重。
- 浏览器依赖仓库内 Three.js r170，见 [MIT 许可](../r8/LICENSE.txt)。人物页没有运行时第三方 CDN 依赖。
- 发型、服装、头饰、眼镜、鞋、包与其他配件由项目代码生成。新模型中的帽饰使用自制八角图案。
