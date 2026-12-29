# EP07 V44 整合统一制作台真实浏览器验收

环境：实际当前项目统一网页 #ep07；1120×720浏览器窗口，确认SwiftShader软件渲染，实际Canvas 640×411。不是Windows独显基准。脚本使用真实DOM按钮／滑条／键盘，未调用移动API；明确的故障注入仅为测试，不是自然发生的故障。各轮未直接改共用源。

## 一、整合主功能：实际实页
日志：gpu.log，截图/json：gpu/。
- 首次无效尝试发现根内联JS字面反斜杠n错误，导致按钮未注册；根修复后五段内联及主JS解析通过，再次真实入口验证。
- 修复后实际页面ready 43.547s；首帧仍慢，非“流畅”。
- 真实人物动线搜索周之之的原钥，进入K2，手动滑条5.97后自动推进并等待最后关键帧guide=shown；6.280000000000001秒，received，同一原程希持有原钥，未正式计分。真实截图terminal-canvas.png与terminal-portal.png，读回2.05s。是手动seek后末节点验证，不是一次完整九节点实机连续验收（上一轮实际连续8/9）。
- 实际K2故障注入：0.2033333333秒冻结、playing=false，之后不推进，真实portal字幕说明“实体动作未通过·已停止”。故障注入不是自然异常。
- 全班真实航行轨：实际统一页滑条12秒原阿野下层，192秒原程希上层；真实q.rows选中人物自身重力面，cam.up分别-1/+1，截图7.246/14.459s。画面可见实际人物桥面与舱口，标清夹具启动、非实际开局、非计分、不冒充验钥。是两时刻观看而非实际连续全部航行。
- 普通步行：真实二岛从靠泊全景进入，W产生脚点实际变化。第一次截图却几乎纯米白，不能用移动数值冒充画面通过。后续专项诊断见下。
- 主会话ERRORS[]、SOURCE_CHANGED_DURING_TEST False，exit0。电影画面仍欠缺：终点收钥镜头背/臂遮挡原钥；船桥角色脚点与前景栏杆投影重叠；塑料感、LOD与构图仍非影视级。

## 二、基线“白屏”实际原因
日志：walk-diagnostic.log；三组原生Canvas与完整统一页截图/诊断json在walk-diagnostic/。
- 真实根同一用户路径：全班轨192秒退出，普通靠泊机位、顶部步行、真实W与实际鼠标拖转。初始脚点[2.25,1.92,46.30625]；cam层1，FOV65，near .08，background null，draw64/807944tris。
- 初始镜头中心实际A2白屋面距离2.739m，1015种RGB，并非初始化全白。
- W后同真实脚点[2.55867,2.6,48.00117]，实际draw62/807476tris，camera仍原方向。中心及四角真实射线全命中A2白屋lime墙，距离1.015–1.680m；截图仅12种RGB，白墙填屏。不是WebGL故障或相机入墙。
- 实际拖鼠标420px转身：脚点保持原样，方向改变、中心墙距6.670m、2705种RGB、draw635/1.703M，画面恢复。用户自由观察正常。

## 三、根已合初始朝向修复后的同入口
日志：walk-fixed.log；两组原始Canvas、统一页与真实诊断json在walk-fixed/。
- 同原脚点[2.25,1.919999957,46.30625]保持不变；初始朝向3.12538，中心真实射线4.708m，2084种RGB。
- 实际W后[2.2778778,0.89999998,44.5864759]，沿真实楼梯下行；中心实际窗帘2.881m、5条射线2.88–4.15m，1742种RGB（旧W后12种），exit0、errors[]。没有渲染假图，没有改变实际碰撞。
- 这只修正**默认初始朝向的白墙填屏**，未改变用户随后可自由转头/主动走近墙壁的行为；不能保证所有用户朝向无白墙。实际两张图仍然是阁楼/较远白窗墙，开阔程度与从业者级默认入口不满足。应优先继续将远程dock粗机位首次进入定位在已验证的真实主要步道，而非阁楼；须标为导演定位，不能冒充人物连续从空中机位落地。

## 四、证据和便携脚本
- test-integrated.py --root <project-web-root>：同一真实门户会话做末点／故障／两层／普通W，明确QA注入与手动seek。
- walk-diagnostic.py --root <project-web-root>：实际同站入口+W+转身、实际前方/四角射线、近远焦/layer/background/GL draw与像素统计。--skip-turn为已有转身验收后的初始方向快速复验。
- check-inline.cjs <project-root>：解析全部实际root及EP07内联JS，防止“WebGL ready但按钮失效”的语法问题。

### Final default dock entry (merged root, actual same portal)
`walk-primary.log` exit 0 with `errors []`; ready 30.7519s (software SwiftShader), captures 4.4501s/4.4351s. Real previous voyage192→exit→靠泊全景·上面→步行 button, focus actual canvas, actual W 0.8s. Initial foot exactly [0,0,26]; moved [0.645258,~0,27.632123], center physical ray 23.4647m→21.7093m, unique RGB 9704→8127, draw calls 103→102, triangles 811984→811816. Viewed both independently rendered PNGs: public dock road, white houses and courtyard, sky visible; W actual scene perspective changes without white wall fill. Much better default walkthrough than loft, but flat materials, sparse contact shadows, neat houses remain visibly under film-production standard. `walk-primary/{initial,moved}-{canvas,portal}.png`, corresponding JSON with physical rays/poses. This verifies actual second-island A default entry only; actor CPU 12/12 covers both faces of each island. Windows/hardware real frame rate not verified. No other test or claim implied.
