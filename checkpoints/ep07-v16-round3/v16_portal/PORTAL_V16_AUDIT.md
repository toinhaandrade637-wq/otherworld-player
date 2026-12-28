# V16门户加载与交互审计（独立候选，未执行GPU）
## 确认的V15问题
- 原main在renderer.render返回后直接ep07.ready=true，并立即隐藏loading。没有提交完成/真实绘图缓冲/viewport变化验收；根bridge只读ready，poster由此消失。
- resize无条件setPixelRatio及setSize；即使值相同也可能重建/清空缓冲。真实375×812测试暂停render后不能自动恢复画面。
- 原根native-close仅随原生面板open显示，正式态关闭原生面板后按钮消失；仅关面板不会回到独立导演状态。
- 分文件网页先同步加载photo_pbr.js、photo_rock.js、photo_planks.js，合计约10.3MB。实际调用只发生在main第一帧后的异步摄影材质应用阶段。V15软件WebGL首帧63–84s，尚缺单变量真实A/B和Windows GPU。

## 三块独立候选
1. main-first-ready.patch：基V15公开release snapshot main.js。保留原生正式规则、地形、人物、灯、机位和画质。GPU默认高性能偏好，不强制SwiftShader；可报告软件确认或未报告。真实draw有效三角/尺寸、GPU fence完成、两次RAF且viewport revision稳定才ready。WebGL初始化失败和首帧失败清楚提示。真实firstReady指标不复用静图。实际尺寸或DPR变化才重建缓冲，正式暂停/QA暂停render仅安排1次同真实场景render。没有game.advance、没有syncWorld推进。
2. portal-ui-ready.patch：根index/portal.css/tools/studio-bridge.js/portal-capture.js。读取boot状态，真实首帧前静态预览明确标记，历史版本不冒充实时截图，错误保持静态参考及明确错误。正式/实验态持续返回导演按钮，调用原manual scope切换保存当前历史（不重置规则）。移动端保留44px目标，禁净画面吞按钮。默认日光PMREM改由导演空闲任务触发，避免正式运行时自动重编译。摄影状态等待或材质回退均明示。
3. photo-stream-main.patch + split-photo-defer.patch：先应用(1)，再对同main应用photo-stream-main。只有分文件站点HTML应用split-photo-defer（路径原v15，V16实际路径需重定向）。仅将3个纯摄影贴图脚本改晚加载，不改其内容/纹理尺寸/PBR/模型，保留sky_hdr、scan_rocks、真实地形、灯光、船、角色、游戏与所有控制源在原启动序列。没有提前/跳过摄影素材处理。现有摄影应用仍在真实首帧后执行；photoState prepared表示CPU材质已应用，下一实际draw加GPU fence及双RAF才complete。失败显示fallback、保留原程序材质。现有photoReady兼容资产队列；不把它当摄影视觉已经呈现。根截图等待complete/fallback，fallback文件名明确材质回退预览；直接原生早截标注快速预览，旧版本静态参考不冒充实时截图。

合并main-boot-resize.patch是方便重用的(1)+(3主源码)合集，**不要与拆分的1/3主源码重复应用**。如果已合早期版，photo-frame-fence-followup.patch只针对旧早期main。
所有文件仅独立候选，未修改真实发布目录。

## 兼容检查
相对于V15 release snapshot和当前V16 visual candidate（检查时的main.js），先在独立副本按1再3主源码顺序apply，5处hunk均成功（V16偏移8行），node --check通过。根UI以V15 public门户文件为基准，V16目录换版本号时不覆盖新的catalog/缩略图。split HTML保留其余脚本顺序；单文件自包含HTML不按路径加载3个脚本，保留原inline数据和真实贴图流程。
三摄影模块仅由main异步处理使用，grep未发现这3个global在其他几何/规则脚本的首帧依赖；摄影板/岩石应用的原函数仍然照旧。
每个用户实际设备性能差异很大，GPU fence不提速，主要减少假就绪；晚加载可减少首次解析/网络工作，但不承诺总摄影完成更快。首帧真实分辨率不削弱，以当前viewport及原自适应设备规则运行。真实硬件或软件比较必须分别记录。

## 证据/复测
- node portal-cpu-test.js：从实际候选源提取GPU fence success/wait/fail/context lost/WebGL1 finish路径，mock GPU；真实resize代码验证同尺寸不清屏、不同尺寸仅一次补画；实际Game实例时钟保持不变、没有advance调用。mock不是GPU实测。
- python qa_v16_portal.py --site <合整V16公开门户目录> [--software]：真实根页面、原子ready/poster/材质状态与实际首输入；800x500真实合成画面，暂停renderer后375x812尺寸改变，不调用draw掩盖原bug；正式原生暂停状态再390x812实景补画且前后clock精确相等；375px正式面板关闭后返回按钮仍可点击、不覆盖顶部动作；实际回导演。
- 产出PNG、SHA、状态、根计时、软件分类、错误。未执行GPU；由根串行运行。基线和候选同机、同viewport、同assets、同设备策略、冷缓存比较，分别报告实际首帧、真正可操作、摄影准备和摄影呈现、首次真实输入延迟。
