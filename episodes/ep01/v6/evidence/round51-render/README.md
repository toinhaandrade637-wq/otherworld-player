### R50 装饰柜候选实际对照（暂缓）

R50官方Pages workflow 52931633367 已成功，4/4实际HTTP文件SHA精确匹配。单个浏览器先后加载 [A 默认](https://toinhaandrade637-wq.github.io/otherworld-player/episodes/ep01/v6/index.html?v=ep01-r50-20261231) 与 [B 实体柜道具候选](https://toinhaandrade637-wq.github.io/otherworld-player/episodes/ep01/v6/index.html?v=ep01-r50-20261231&consoleProps=physical)，实际画面1363×936、标准、冷开t=-21、未计时，原生「装饰柜墙」「入口·电视墙」两对固定机位（源near=.045）。不改灯光、镜头、游戏时间。

候选开口陶罐轮廓更清楚；完整全柜机位可见，右端棕罐从音箱正前方移至左侧，音箱不再被棕罐遮住。相邻浅色容器仍分开，书垛布局保留。没有浏览器毫米接触量测。

**硬性暂缓：**B画面中墙、柜、地板、沙发几乎发黑，橙桌甚至呈现黑色镜面，画作/顶灯仍亮。在同一候选切换到入口机位、再一次返回柜墙机位仍持续；不属于可信同光照材质A/B。最近30条日志仅见两版本都有的PMREM采样警告、Three.js重复实例警告以及非场景浏览器扩展错误；无法确认具体渲染根因。不能断言是柜道具几何导致，也不能将候选视为通过。保留opt-in，待干净渲染上下文中结合实际纹理、光照、PMREM、GL检查重新对照后决定。未测GPU性能。

详细证据：`r50-console-props-browser-ab.json`；QA窗口已关闭。

R51 opt-in `?renderProbe=1` adds a reversible in-page diagnostic panel; production defaults remain unchanged. The panel can isolate baseline, direct display (HDR/depth pass), scene environment and the two RectAreaLights in the same running page. Actual driver observations include sparse pre-present samples, reported color read format/type, FBO status/error and context events and real scene/material state, plus actual PMREM atlas face-center samples. A nonempty draw is not a guarantee of valid pixels, and no root cause or performance improvement is claimed. Native Three Scene controller and mock-framebuffer plumbing tests verify scoped controls, target restoration and disabled no-op behavior, not real GPU.
