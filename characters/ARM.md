# 从肩到指尖的连续蒙皮

[使用角色](README.md) · [缺陷和打回条件](LESSONS.md) · [正侧轮廓](PROFILE.md)

## 哪些数据来自外部

手部控制网格取自 [MakeHuman hm08 base.obj](https://github.com/makehumancommunity/makehuman/blob/master/makehuman/data/3dobjs/base.obj)。源文件 Git blob 为 `d26635e9326e3cca30778fd7b9c00062b03cce09`。文件头标明 2020 年 9 月以 [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) 发布，列名为 Data Collection AB、Joel Palmius、Jonas Hauquier。这里只取手部，重新定向、调整指骨比例、接腕、配重并细分。上述授权仅描述这份上游资产。人物的定妆图和贴图不随之开放许可。

[Human in Motion 的制作说明](https://human-in-motion.ai/) 里分别列出了手脚、头身、耳口与运动资料。本站只采用同一来源的手部基础网格。面部按自己的定妆资料拟合。没有导入对方的人物、动作、音乐或肌肉系统。另可对照 [MANO](https://mano.is.tue.mpg.de/) 研究姿态相关的形变，以及 [ContactOpt](https://arxiv.org/abs/2104.07267) 对手物接触的处理。两者均未集成。

## 如何改动和验证

1. [armCage.js](r8/armCage.js) 保存手部和自建臂部控制点。取手腕处 20 条边的环，向肘与上臂接出四边面。关节在静止姿势对齐后再扩散权重，避免把手腕重复蒙皮。每个顶点最多保留四项影响。
2. [armSkin.js](r8/armSkin.js) 细分曲面、平滑权重、恢复左右手的绕序与法线。每侧 8,894 个顶点，17 个驱动节点。腕、掌、指根在同一张闭合网格上。左右臂各自独立，肩部与躯干仍有接合面。
3. [body.js](r8/body.js) 求肩肘、腕与手指姿态。调整握柄直径时，要同时复核虎口、四指远端、拇指、腕带的相对位置。新手型在指腹采样，握距按柄径求解。通用圆柄不覆盖所有异形道具。包、笔与册子仍需分别验收。
4. [ensemble.js](r8/ensemble.js) 在姿态求解后更新表面。其他集从 [actors.js](actors.js) 调用，挂接点见 [调用示例](README.md)。用同一时间源驱动角色及手持物。不要再额外创建可见指节或把道具绑定在未变形顶点上。
5. [export.js](r8/export.js) 在动画 GLB 写出关节、逆绑定矩阵和归一化权重。[checkSkin.js](r8/checkSkin.js) 从二进制读回动画和网格，逐帧复算每个顶点。林序握持与住宅版阿野缩小行走，各验证 97 帧、1,725,436 个顶点时刻。动画回读只验证导出与页面一致。接触质量须另看画面。

## 回归要求

改手型先跑 `python characters/tests/armature.py`。检查成对有向边、欧拉示性数、权重和、动作倒拖、支撑高度和 GLB 回读。再运行 `python characters/tests/handview.py /tmp/hand-review`。相同镜位检查手背、掌纹、握柄、指向、两种袖口、提包与腕表。拓扑闭合仍可能有自交、关节挤压或接触过深。手指受力变色、肌腱隆起、掌垫压缩和随动衣料仍需实拍或多帧形变参考。
