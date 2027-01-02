# 人间乐园 · THE HUMAN GAME

原创生存游戏影视项目的三维场景、道具与制作工程仓库。以**真实空间、连续步行和专业影视美术质量**为制作目标，不把概念图当作精确尺寸蓝图。

## [打开人间乐园制作台](https://toinhaandrade637-wq.github.io/otherworld-player/#overview)

从左上角返回总览，在「光照」旁选「画质」。各场景按自己的渲染能力显示选项，原设置入口继续保留。从底部机位栏直接换景，切换章节用顶部场景栏。森林的四季在「空间」内选择，道具使用固定棚灯。

**检查画面**　在实时三维中点「白模」切换材质。支持暂停的排演可在画面上拖动查看，滚轮拉近。「回原镜头」保持暂停，「继续」恢复排演。仅在需要时载入当前场景。章节独立调试页保留原有菜单。

[场景直达与并行协作标准](docs/scene-display.md)

本地在仓库根目录启动 HTTP 静态服务后打开根 index.html。每次进入一个场景，分享带场景编号的链接即可直达。

## 场景与资产入口

- [EP00 万界骰庭](https://toinhaandrade637-wq.github.io/otherworld-player/#ep00)
- [EP01 巨人住宅](https://toinhaandrade637-wq.github.io/otherworld-player/#ep01)
- [EP02 重力倒置城市](https://toinhaandrade637-wq.github.io/otherworld-player/#ep02)
- [EP03 时间循环森林](https://toinhaandrade637-wq.github.io/otherworld-player/#ep03)
- [EP04 归铃校园](https://toinhaandrade637-wq.github.io/otherworld-player/#ep04)
- [EP05 天工 · 机械王国](https://toinhaandrade637-wq.github.io/otherworld-player/#ep05)
- [EP06 织梦 · 梦境集市](https://toinhaandrade637-wq.github.io/otherworld-player/#ep06)
- [EP07 镜像群岛 · 预演](https://toinhaandrade637-wq.github.io/otherworld-player/#ep07)
- [EP08 人间 · 第零号世界](https://toinhaandrade637-wq.github.io/otherworld-player/#ep08)
- [人物造型室](https://toinhaandrade637-wq.github.io/otherworld-player/characters/) · [R19 人物制作手册](characters/modeling/README.md)
- [公共道具 · 八卦骰](https://toinhaandrade637-wq.github.io/otherworld-player/#props)

## 本地预览与检查

在项目根目录运行 `python3 -m http.server 8000`，从浏览器打开本机 8000 端口。使用 `#overview` 回到总览，用 `#ep00` 至 `#ep08` 直达章节，用 `#props` 查看道具。保留原目录和资源分卷。

更新前请先看[展示与并行维护说明](docs/scene-display.md)。在根目录运行 `node tools/check_scene_ui.cjs` 检查入口，再逐个打开变更页面复测。旧版交付和测试记录保留在原目录。

## 许可

原创内容、角色、美术设计和项目资产的权利保留。公开查看不自动授予改编、商业使用或再发布许可。第三方代码及摄影贴图按各自许可使用，包含 Three.js（MIT）和 Poly Haven 的摄影材质及 HDRI（CC0）。原有素材署名与许可随对应资产保留。
