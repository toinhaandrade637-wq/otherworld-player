# 原版八卦骰查看器

只读取用户上传的原始 Bagua_Red.glb（19,613,764 bytes；SHA256 638318a17e89fc4508650bc0ce579d848cf9812b651a6c8aa8065c05363b7f2c），无需重建模型、修改材质、替换纹理或切换设计。分卷按原顺序拼接并校验 SHA-256。原始 glTF 2.0 含 173 网格节点、8 个 PBR 材质、嵌入 PNG。卦面机位来自原文件命名节点与实际几何坐标。仅照明、摄影、工作室背景是查看器设置。不是物理投掷或游戏规则模拟，不改变原始比例。

three.js r170.0 (npm three@0.170.0, https://github.com/mrdoob/three.js/tree/r170 ) 和随包 GLTFLoader, OrbitControls, RoomEnvironment, BufferGeometryUtils，均 MIT；原许可见 vendor/three-r170/LICENSE.txt。版本固定并本地提供；没有依赖第三方在线 CDN。
