# 统一三维制作台
- 唯一入口：项目根页面。裸链接进入当前在制 EP07；#overview 为轻量总览。#ep02、#ep07、#props、#d8 直达各场景与公共道具。未制作条目折叠，绝不显示假模型。
- 按需展开场景目录；默认收起以保留画幅。任一时刻只加载一个场景。内部工具由场景负责，外部不嵌套新菜单。
- 单一截帧按钮取当前真实渲染画面、保存PNG，不包含网页界面。原始离线大文件仍通过 SHA-256 和恢复脚本保存，线上不展示下载HTML按钮。
- 新场景完成后，在 episodes/epXX/ 创建经测试的入口、源码和验收，更新 scene-catalog.js，复核现有路由及截图。
- GitHub Pages Settings → Pages → Deploy from a branch → main → /(root)。.nojekyll 保证 _packs 正常发布。
- 实际场景可缩放、旋转，场景内规则面板按需开合。不要使用多个WebGL场景并行填充首屏。Windows GPU实机性能仍需测试。
