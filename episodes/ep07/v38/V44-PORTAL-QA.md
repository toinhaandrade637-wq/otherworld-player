# V44 EP07 统一人物动线：实际状态、关键帧与失败停止

## 修改和边界
- 同一现有制作台／人物动线工具。未增加游戏页。自动K2导览按已有真实机制的九个物理阶段取样，不直接跳时；快档GPU fence完成后停留750ms，不为停留重复提交同一场景。
- 严格区分原钥实物局部导演核验、剖视镜头与正式玩家视野。手动拖看标为不连续验收。普通桥面人物调度不等同验钥。整个航行夹具启动不冒充实际开局历史。
- 初始化、实体交接blocked、GPU等待失败、航段apply=false均停本轨，未改变正式游戏规则或计分。
- 主补丁 v44-portal.patch。另有独立 voyage-camera.patch，只有在实际遮挡审查后才应合。

## CPU验证
- guide-unit: 9真实关键时刻，2×不会越过；旧帧GPU fence不能释放新阶段；真实提交后等待该帧fence、失败停止。此为模拟GPU状态，不是实拍。
- guide-native: 用实际V43三维机构、角色、原钥、实体双柄及输送载座采样；同UUID在0.275 push-held、0.54 throat、0.855 closing-real-jaws、3.065 on-carrier、5.31 receiver-mouth、5.525/5.84/5.995 presenting-grip、6.28 received。9/9；主动注入sample返回blocked，实际控制器停在0.20333不再前进。不是自然发生的真实故障。
- key-custody-entry: 真实原钥向前、反向拖动再到终点均通过，结束恢复原件。
- voyage-failure: 真实导览无实际opening名单时 fixture=true；注入真实apply返回false，停轨、正式状态不变，exit0。
- voyage-camera 独立候选初轮：一、二、三岛，三时刻，共9机位18条真实实体头胸射线无阻挡，FOV均包含目标。完整六岛及两回访另测，不把初轮称全量。

## 真实浏览器测试
- V43冻结网页+主导览候选，用户实际统一页进入 #ep07，实际人物动线搜索周之之并点击K2，实际速度按钮2×。
- 软件SwiftShader、1120×720视口，实际WebGL640×411；ready 63.47s，首站build约20.25s，首render CPU约21.94s。并发环境影响，不宣称流畅或Windows真机性能。
- 真实自动8/9阶段观察到对应fence完成并显示；同一原钥UUID，末点6.28实际received，但QA脚本错误在最后画面仍为gpu时提前退出，因此最后一帧未确认呈现，本轮故障注入/步行未执行。不是自然物理失败，不能声称实机9/9。已修便携脚本结束条件；末点复验用 --mode terminal 是手动seek后验证单节点，不是连续全部九步。
- gpu/portal-stage-1.png：实际0.275原始用户网页，真实槽口和当前阶段字幕；gpu/portal-stage-4.png：实际3.065，真实机关剖视，钥匙相对画面偏小且竖柱遮挡，是仍弱问题。gpu/stage-1.png、stage-4.png为额外原生帧，读取时刻较引导节点略后，日志记录实际时码，不当作同刻图。
- 不提供伪造帧率或正式游戏通过。软件首帧/连续渲染仍需优化。

## 便携复验脚本
将 portable/*.cjs 放入 episodes/ep07/v38；从任何工作目录执行即可读取所在版本src。test_portal_ep07_v44.py 放 tools/，或用 --root 指定公开项目web根；--browser 或 CHROMIUM_BIN 指定实际Chromium，自动尝试系统及TMP路径。GPU实机需要可用WebGL；headless软件环境使用实际SwiftShader。
- node episodes/ep07/v38/v44-guide-unit.cjs
- node episodes/ep07/v38/v44-guide-native.cjs
- node episodes/ep07/v38/v44-voyage-failure.cjs
- node episodes/ep07/v38/v44-dock-camera-check.cjs （需合独立camera patch）
- python tools/test_portal_ep07_v44.py --mode terminal
- python tools/test_portal_ep07_v44.py --mode fault
- python tools/test_portal_ep07_v44.py --mode walk
- python tools/test_portal_ep07_v44.py --mode auto （全过程不拖时间；耗时较长）

### 六岛、两回访完整扩测
V44 voyage camera候选对六岛首访和一、四岛复访共8实际站，每站0.5/5.2/12/25/29秒，40/40实际q.rows选择的原接件者与所在重力面相符；80条实体头胸射线统计见 voyage-camera-all.log；全部目标FOV内且每组至少一个无遮挡。测试不是从隐含答案选相机，使用导演实际原接件者身份、真实演员脚点及其face。此为CPU实体视线验证，尚未本候选GPU抽两面。水门剖视保持原样，进入不同面为明确导演机位剪辑而非摄像机穿墙或人物再次过水门。
