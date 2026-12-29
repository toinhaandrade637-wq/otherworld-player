# 远景靠泊→同岛真实主步道：用户默认步行入场修正
已通过真正GPU防米白墙工作的上一版仍由远景的构图焦点（二岛[0,5,42]）选中实际阁楼脚点，转向只是使室内画面可读，作为靠泊总览的初始步行体验仍不合理。
唯一逻辑变更是 `walkSpawnIsland` target preference：仅 `!freeView && cameraKey==='dock' && 原世界相机与构图焦点的水平距离>20m` 使用已存在 `EP07WalkSpawnMap[station][face].dock.position`（实际原地编主步道定位；全景相机到人视定位不是角色瞬移路径）。仍交给原 connectedSpawn 找真实脚点/双向与真实已验路线连接，未添加地板、障碍或坐标捷径。不影响近地机位或用户自由机位的精确脚点偏好，尚未开始步行时显式定位一次，不改正在实走的用户角色。
12/12独立只读真实生产根入口CPU复验（`ordinary-dock-landmark-v44.log`）：每面actual和原landmark距离最多0.0235m（S6B真实实体板面Y，X/Z不变）；1岛真实木板Y约-3.41mm；所有实际W约.81s移动1.7415m以上，后续heading未主动改变，0阻断。所有预测视野选择open=true，W后中心射线最短14.43m（30m表示检测窗口无命中）。二岛A/B准确[0,0,26]，初始中心23.465/23.193m，W后21.723/21.451m；前向3.2m物理有效。自定义freeView即使cameraKey=dock也仍保持先前阁楼脚点[2.25,1.92,46.30625]，误差3.18e-14m。
便携CPU复验 `node ordinary-dock-landmark-v44-check.cjs --stations=2` 或无参数全12面，仅从当前目录实际src加载。用于取代旧中间版默认入场=阁楼的固定脚点P0断言；旧防白壁机制仍保留，历史旧日志不删除。实际GPU像素和体验由根单独复验；本CPU结果不宣称Windows FPS。
