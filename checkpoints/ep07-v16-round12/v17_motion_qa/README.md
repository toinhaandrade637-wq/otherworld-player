# ef607 实际帧与输入验收（独立工具，不改变正式版本）

## 启动

必须在主智能体确认独占GPU任务后，从 otherworld_project 的上级目录运行下列之一；同一时间仅运行一条。软件渲染很慢，按每次独立的启动/摄影材质完成计时，绝不把离散时间采样伪装成可实时运行的影片。

    python otherworld_project/ep07_next/v17_motion_qa/run.py --mode input
    python otherworld_project/ep07_next/v17_motion_qa/run.py --mode fixed --frames 4
    python otherworld_project/ep07_next/v17_motion_qa/run.py --mode vessel --frames 4
    python otherworld_project/ep07_next/v17_motion_qa/run.py --mode tour --direction upper --frames 6
    python otherworld_project/ep07_next/v17_motion_qa/run.py --mode tour --direction lower --frames 6
    python otherworld_project/ep07_next/v17_motion_qa/run.py --mode cross-live --direction upper --frames 4
    python otherworld_project/ep07_next/v17_motion_qa/run.py --mode live --frames 3

工具默认强制 SwiftShader 符合当前QA设备；实际浏览器报告 renderer/vendor 入档。硬件环境可以用 --renderer hardware（请求真实硬件，不保证浏览器实际没有 fallback，必须读实际GL字段）。默认原生 viewport1280×800、DPR1；序列 live/cross-live 默认High防止动态比率转变影响比较，其余 Auto。可以显式 --quality high/auto；绝不以重采样假装原生。--out 指定必须为空的目录，否则使用独立时间戳目录。--station 1..6 用实际UI进入相应站。--timeout 240000 单位ms为每个浏览等待的上限；真实GPU fence仍120秒，不松绑。错误会保存现有真实证据并停止。

## 六种模式的证据区分

- fixed：停靠、真实游戏状态及固定真实镜头不变，水面 shader 时间由测试明确指定 131.25+i*dt（默认1/12s），实际逐帧渲染并读取原生 framebuffer。未冻结人物 wall-time idle，物体自然运动可能导致画面差异。**这是摄影采样，不是原生连续回放**。
- vessel：相机固定，导演的原game.seek按小步长从离泊后35秒取样，原 syncWorld 更新真实船位；像素、船体矩阵、原船位计算实证。没有修改游戏评分或船位公式。**定时样本**。
- tour：通过实际startMirrorTour建立真实路径，调用原plan.sample在物理y=0附近以固定dt采样（原applyMirrorFrame、真实水面、实际scene render都会运行）。每个样本记录原生路径时间、真实镜头位置四元数、船、游戏时钟、reflection side、矩阵、cross/weight/presence。上下两方向需单独启动核验。这是**原路径离散采样**，不是软件GPU连续影片。
- cross-live：先单独记录一个显式原生plan采样作为seed，随后**不改advance**采集2–6个真实连续主pass；核对相邻编号、时步≤1/12s、时钟/船/钥匙 invariance、实际水面和重力面。seed不计入序列邻帧。软件时实际呈现间隔可远大于动画模拟时间，水面实际墙钟不强制定步。
- live：固定镜头下**实际相邻主pass**；水面真实墙钟，请如实查看每帧时距。观察器每帧native image的readback与真实fence可能拉长软件GPU帧间隔；不是未插桩FPS测试。 
- input：实际浏览器mouse drag和wheel事件（isTrusted必须为真）；先实际主pass基准compositor截图，再捕获事件后第一个真实主pass。不调用ep07.capture或先阻塞toDataURL；先GPU fence，再两RAF，且viewport revision一致，再独立浏览器canvas compositor screenshot，断言实际画面改变、相机变化且规则时间不被操作改动。记录DOM event.timeStamp→observer/CPU submit/GPU fence/2RAF各阶段；两RAF是**真实渲染机会**而非显示器光子级input-to-photon，也不宣称截图一定等于第一次compositor swap。

## 图像差与人工审视

report.json保存帧路径、时间采样方式（args.mode）、实际native尺寸和质量状态、reflection统计、每帧真实GPU完成。序列最后记录真实fence后两RAF；所有序列帧均有读回+单独fence，未伪称每张均独立屏幕呈现。图像对比计算全画面和三个屏幕带8bit MAE/P95/(任一通道差>3的像素比例)，另有4×绝对差图和小接触表。屏幕带不是语义水体/角色分割；不能仅凭数字判定闪烁，需要打开真实图像放大，检查水面高光、船边泡沫/接触、建筑/岩石、翻转相位、反射方向和接缝。若画面/视口尺寸变换，应将差异标为不同比较条件而非插值归一后冒充原生。失败保留部分图像与错误。

## 已验证程度

冻结源码 ef607 SHA在程序启动时核对，照明文件SHA记录；不重写源码/HTML。Python语法、help及实际observer.js运行的CPU模拟事件测试通过，模拟了仅主camera/主target触发、固定水时钟、三个相邻提交与每帧fence、原plan特定采样、trusted事件路径无readback以及restore。**本子智能体未启动浏览器/GPU，未生成实际图像，不能声称通过任何正式GPU/实际视觉验收。** 根任务的GPU串行运行才能形成实际证据。
