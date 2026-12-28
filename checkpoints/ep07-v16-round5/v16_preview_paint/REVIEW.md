# EP07 V16 入口真实静态预览先呈现候选

## 根因与证据边界

实际旧入口报告 ../qa-v16-portal-actual/report.json：root previewFirstPaint=31571.5ms，liveReady=35853.5ms，父导航 wall=53731ms，软件设备真实首帧800×500、2555 draws、1,716,314 triangles，firstPresented=true。**旧previewFirstPaint是img.decode完成后第一次requestAnimationFrame的回调时间，回调在paint之前，并不是真实像素首次出现的时间**。旧 portal.js 90ms 定时只让真实预览请求有机会启动，未等图解码/可渲染机会；重归档child的HTML解析、主线程长任务或资源竞争可以阻塞图像decode回调/RAF直到模型已很重。它们是合理的竞争原因，现有日志未逐任务量化，不能宣称30秒完全由单一阶段造成。wall包含本地sceneStarted之前时间（父导航、脚本、DOM首屏）以及Playwright调用开销；需单列绝对sceneStart、资源请求/解码、iframe launch，不以旧局部标记反推整站首屏。

## 最小改动（仅父入口index.html与portal.js）

- 真实 poster 仍按当前实际scene catalog/机位选择，不使用生成替代图。portal同步 scenechange 事件由 index.html 传入当前场景真实图的 gate Promise，再允许重 iframe.src 导航。
- 真实图片成功 decode、完整像素尺寸非零且当前可见后，两次独立 requestAnimationFrame 渲染机会；随后启动iframe。无图直接启动；失败直接启动；后台RAF暂停、请求迟缓则以650ms短截止启动。定时器与回调仍是浏览器调度的机会，不承诺后台或被主线程占用时准确墙钟毫秒。
- 启动前的iframe保留原 about:blank 容器，只有一个活动场景。一旦真正导航才启动原16s页面加载提示定时器。旧 iframe 已由原 discardFrame 立即销毁，generation令牌检查位于所有实际launch路径之前；不存在旧promise清除新deadline或旧iframe重新启动。
- scene epoch、独立的新poster img DOM节点/attempt序号用于守卫decode、RAF与真实静态截图标记。同场静态机位替换时旧attempt取消，当前场景gate继续等待新图（截止仍按原650ms）；切换场景、重复reload则旧gate结束且新epoch重新计时。历史图可见但不标成当前实际静态截图；只有元数据真实当前完整预览且实际尺寸>=1000×500才保留原静态捕获marker。
- 原 liveReady 仍由原实际 child studiochange 实时就绪流程决定，未更改 child EP07BootStatus/实际GPU fence、首帧、规则钟、暂停、正式进度或截图捕获实现。父级gate只改变导航安排（最坏预览等待650ms额外墙钟，但不改变实际游戏时间）。
- OWPortalTiming 真实指标分离：sceneStartedAt是父导航 performance 时间轴上的场景开始；previewDecodeReady是真实图解码后回调；previewPaintOpportunity是双RAF机会；iframeLaunch与previewGateOutcome是启动时点/原因；previewFirstPaint改为支持Element Timing浏览器的真实img renderTime（独立elementtiming ID + 原始entry时间戳，非观察回调执行时间，未知即null）；旧名为previewFirstPaint的RAF字段**不再同义**。Element Timing不支持、没有合格entry或renderTime=0时绝不退回用RAF冒称实际paint。即使 observer 在重iframe阻塞后才返回，也记录浏览器entry原始时间；只有同epoch、同图节点、可见时间窗口内有效。
- 两份独立统一补丁 portal.js.patch、index.html.patch，完整副本与 build.py 在本目录。合并时按diff上下文保留其他portal工作，发布入口脚本 query version由整合方同步更新缓存键。没有改生产源，也没有运行GPU。

## 证据
event-test.js/log 从候选父门户及inline实际函数抽取运行真实事件代码，以CPU浏览器DOM/timer/RAF/observer mock逐条验证：
1. 正常解码后两次独立RAF，重iframe只在后者后启动，Element Timing真正时间戳独立于延迟回调，静态预览不是真实ready。
2. 无图场景立即启动。
3. decode失败立即启动且无静态截图标志。
4. 650ms截止，晚到图像不能重复导航。
5. 后台/暂停RAF截止正常。
6. 跨场景旧decode、RAF、截止、observer均失效，仅新活动iframe。
7. 同场机位更换等待当前图而非被替换掉的图。
8. 同scene reload唯一本次epoch，旧图/旧导航不可用。
9. 不支持Element Timing时保持previewFirstPaint=null但另有opportunity。
10. 历史预览未冒充当前静态图。
11. 实时hide后迟到的Observer有效原始时间戳仍可记录（前提在同epoch与其可见区间）。
两份JS语法检查均通过；实际CPU模拟事件全部通过，非GPU或浏览器像素认证。

## 独立真实测法（整合方串行）
采用原来的 Playwright portal QA 冷启动条件，额外记录 OWPortalTiming 新字段与 performance.getEntriesByType('resource') 的实际poster资源startTime/responseEnd、导航起点时间；用 previewFirstPaintSource==='element-timing' 与实际renderTime>0才说有真实图元素绘制时间。支持性未知则仅报双RAF机会。正常本地图片应在650ms前有解码+RAF；若经常deadline且没有真实绘制时间，需继续查图片下载、浏览器解码、父入口预加载和外壳脚本，请勿继续拉长无限等待。

随附 qa_preview_observed.py，已Python语法检查、**未实际运行**。在相同真实站点/源/浏览器上用CDP Page.startScreencast 捕获实际合成帧（非应用draw/假截图），图像与真实catalog poster按object-fit同尺寸缩放后，在避开顶底UI和spinner的两个场景细节ROI做相关/像素差匹配，保存首张实际匹配画面。记录其元数据timestamp和第一次真正child网络请求的wallTime，若匹配帧timestamp早于请求则有独立的预览先画再启动child证据；采样缺失/时间戳不可用为inconclusive，并非判定失败或虚报成功。独立注入ElementTiming observer交叉校验原生renderTime，且续测原来的实际GPU首帧、可用输入、正式暂停规则时间不前进。示例（目录名须以最终实际catalog为准）：

    python qa_preview_observed.py --site /path/to/test-site --poster episodes/ep07/v16/evidence/dock.webp --child episodes/ep07/v16/index.html --chromium /path/to/chromium --out /path/to/qa-result --software

不把历史版本截图伪作新模型。冷A/B使用相同分辨率、浏览器、终端、网络、缓存方式，若实测图元素首绘改善但首次可交互增加少量≤650ms，要单列两项取舍，不混淆“静态图已出”和真实3D首帧。父级绝对sceneStart若仍巨大，应再测外壳初始脚本与poster真实预加载，不是此gate所能承诺。
