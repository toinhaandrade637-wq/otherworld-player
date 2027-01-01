# 人间乐园 · R11 资产来源

八位人物的外观、服装、参考视图和纹理属于本项目授权范围。公开展示不授予第三方再分发人物形象的许可。仓库中的纹理是按网格展开的局部材质采样，未收录原始定妆板。

- 面部控制拓扑改编自 [MediaPipe canonical_face_model.obj](https://github.com/google-ai-edge/mediapipe/blob/e06e573c6da2e06f446f6d05897c0666d6e4f907/mediapipe/modules/face_geometry/data/canonical_face_model.obj)，Copyright 2020 The MediaPipe Authors，见 [Apache License 2.0](LICENSE-Apache.txt)。保留三角连接关系，按每位角色重新求取坐标和纹理参数，补足后脑、下颌和耳廓并细分。定位点由 MediaPipe Face Mesh 0.10.21 在本地测量。未分发检测器权重。
- 腕口以内的手部控制网格沿用项目所收录的 [MakeHuman hm08](../ARM.md)。原始资产署名 Data Collection AB、Joel Palmius、Jonas Hauquier，2020 年 9 月按 CC0 1.0 公开。本轮重建前臂、上臂、指骨绑定和权重。
- 浏览器依赖仓库内 Three.js r170，见 [MIT 许可](../r8/LICENSE.txt)。人物页没有运行时第三方 CDN 依赖。
- 发型、服装、头饰、眼镜、鞋、包与其他配件由项目代码生成。新模型中的帽饰使用自制八角图案。
