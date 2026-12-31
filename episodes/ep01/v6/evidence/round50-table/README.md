### R49 茶几UV真实同机位对照

基线 `ab4abc078d22d3f00739993bd6a3366fa52d478b`；Pages workflow 52930538024 success；4/4实际HTTP文件SHA精确相符。直接子页 [A 原UV](https://toinhaandrade637-wq.github.io/otherworld-player/episodes/ep01/v6/index.html?v=ep01-r49-20261231) 与 [B 米制UV候选](https://toinhaandrade637-wq.github.io/otherworld-player/episodes/ep01/v6/index.html?v=ep01-r49-20261231&tableUV=metric)，同一浏览器窗口先后加载。两者都是真实首帧、1363×936画布、标准档、未播放冷开t=-21，不改灯光、不拖拽镜头；每对用相同原生相机并收起面板。

- 「茶几杯机位」：A 橙桌前部弧形边缘明显细密竖纹；B 竖向拉伸大幅减弱，沿弧边连续高光、厚度和底座连接保留，未见新增裂缝或错位。底座横带和略显塑料的漆面仍未解决。
- 「窗墙·庭院」：A 黑侧桌桌面有明显同心圆；B 同心圆消失，替换为顺着室内照明方向的连续反光，薄滚边和黑侧壁保留。黑桌桌面该角度仍偏灰亮，微观的粗糙度与侧壁接缝尚需更近距离检验；橙桌面仍有斜向光带。

两对画面中未见明显新视觉回归。仅建议在原生几何不变性通过前提下将米制UV作为**局部UV纠错**默认使用，不代表漆面/珐琅材质终验。没有测GPU帧耗或内存，不能声称性能通过。详细证据 `r49-table-uv-browser-ab.json`。

R50 promotes the verified R49 metric chart to default; `?tableUV=legacy` preserves the old mapping for diagnosis. The explicit `?tableUV=metric` and default must have exactly equal actual mesh, texture and mapping. R50 tests recheck original expanded positions/normals, triangle count, texture maps, matrices and native chart Jacobians. Console-prop changes are an independent opt-in only and do not affect the A/B default. No GPU performance or final material acceptance is claimed.
