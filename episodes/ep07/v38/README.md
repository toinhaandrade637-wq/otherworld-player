# 镜像群岛 · V39 动线、机关修订（在制）

[打开统一制作台](../../../index.html#ep07) → 人物动线。按人名、岛名或动作筛选；在同一场景中播放、暂停、拖动和查看另一面。不另建玩法页面。原 V38.2 基线见公开仓库提交 `4d419b3ad3f368bd866abc5c546387076d73c711`，V16及旧档仍独立。

## 本轮可见变化

- 第二幕改为蓝船的同一12个身份换位，不再复用岸边首次复制水门。程希特写为8.4秒真实跟拍导演候选；完整约200.10秒为逐人调度核验，不是正片时间、不计主钟。首岸门、蓝船领钥和验窗到换位的全程正式物理接线尚未闭合。
- 上下接收桥同一剧情时刻连续穿水摄影，遇实体遮挡时拒绝而不穿模；确认低速的软件渲染设备默认同刻快切，完整连续路径仍可查看；暗箱同一时刻切换实体舱，不穿过密闭隔墙。原人、镜像及实际重力面分别标明。
- 暗箱删除虚拟观察屏。实际入口、狭缝、拨挡、握柄、钥槽、录音台由导演机位分段展示。二岛周之之为真实握杆、随杆转动、松手、原始K2持有与靠近钥槽示范，未执行正式验收；真实观察缝光路仍未验收，不将导演近景称为玩家实际所见。
- 修复活动挡片误合批、下层两根立柱与弯头限界冲突、真钥退回坐标不一致。四岛工作艇修复与系绳/蓝船交叉以及靠泊突然跳位；五岛红漆由真实栏杆、桥面、背梯表面组成物证链。
- 24条候验室至接收位/暗箱的真实脚点轨道；真实门启闭与角速度限制。余下全岛、桥及物证交接尚不等同完整实际步行。
- 摄影材质延迟到离开人物动线且空闲后升级；首帧即可导出实际三维预览，文件名标明摄影材质是否未完成。低功耗岩体按真实局部三平面采样、保留扫描岩缘融合。

## 验收与边界

本版仍是制作候选，不是成片或正式通关。查 [整合局部验收](evidence/V39-validation.md)、`actor-route-QA.md`、`darkbox-v39-evidence.md`、`FORMAL-CONTRACT-V39.md`。正式开赛入口继续关闭；独立规则适配器31项合成负面与状态测试通过，并非实际12人、真钥、白船完整通关。CPU真实几何测试采用同一Three对象与模拟浏览器，不能证明Windows设备帧率或电影级画质。

主要回归命令（本目录）：

```
node tracks.cjs
node verify.cjs
node water-ship-check.cjs
node water-camera-focus-check.cjs
node first-stair-ik-check.cjs
node portal-track-transition.cjs
node actor-route-qa.cjs
node actor-route-live-qa.cjs
node actor-route-sync-qa.cjs
node workboat-clearance.cjs
node s5-paint-contact.cjs
node darkbox-volume-open-check.cjs
node darkbox-shuttle-return-check.cjs
node darkbox-action-check.cjs
node formal-session.test.cjs
```

实际六站光路及可读性、同钥从原持有人经载座到接收人并物理验收、真实退钥完整链、整体镜头和角色审美、Windows真实浏览器持续交互/帧率仍需专项验收。历史 V16 机位缩略图始终标作历史资料。
