# 统一在线制作台

- 项目根 index.html 是唯一的实时场景导航工作台；打开 #ep02、#ep07、#props、#d8 可直达相应场景。其它集数是待制作状态，不虚构交互页面。
- 每次只创建一个活动 iframe，切换卸载原场景及其 WebGL；重新进入恢复原场景的默认状态。所有已有单页内部控制、原始下载和独立打开继续可用。
- 新场景完成后：在 episodes/epXX/ 创建经测试的入口及源代码、填写验收，然后更新 scene-catalog.js 的 src、version 和 status；不要在待制作条目提供假模型。
- GitHub Pages 设置只需一次：Settings → Pages → Deploy from a branch → main → /(root)。.nojekyll 保证大型离线资产目录 _packs 等可正常发布；不需要其他网站账号。网址以 GitHub Pages 设置显示的实际发布地址为准。
- 桌面与移动端支持收起目录、全屏、重载和独立打开。门户不同时加载多个大型3D制作台；EP02、公共道具、D8 的归档解包后可以正常获得原始 HTML。
- tools/test_portal.py 提供隔离浏览器回归测试；实际整站还需在真实访问地址验证 HTTP 静态资产及机位交互。Windows GPU性能需独立测试。
