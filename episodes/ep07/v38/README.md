# 镜像群岛 · V42 实体玩法与连续调度（在制）

[统一制作台](../../../index.html#ep07) → 路线 / 空间。仍是一页切换场景，原步行、截帧与历史版本保留。V41已发布基线 `e672c9cb0afc9cd3568f43f034279925a670fc9c`。

## 实际可验收的新增内容

- 从六岛十二面真实靠岸脚点连续遍历252个功能端点。四岛实体储罐与工作面真实材质、六岛实际同箱装卸、验收、包装、入架；新增作业点和实际角色动作。
- 路线列表旧83轨仍存在；新增九个150秒实际航段、白船实走和全程导演技术轨，首次点击按需读入真实采样。12个身份同原生rig连续换面；首访、回访四岛真人所在层不同。技术轨不从预设答案重生人物。
- 原钥实物K2双端、真实跨站持有及错误原件退回；正式独立合约拒绝同UUID瞬移、错误身份、假白船点位、脱手/迟到、重复录音。真实三手矛盾改为锁定拨杆后双手操作。
- 五岛真实目镜动态缓存与实际转腕修正，可看到同一纪衡握掌翻正并回拨；黑色遮光轨机壳保留，不隐藏。双面技术剖视只用于实际换面段，其他恢复正常海面。
- 白船实体铰缝新增真实滑动踏板和出发联锁。六人从实际蓝船候验房连续步行，陈默/阿野实际支撑跳板两端，陈最后29:41.97踏入白甲板。新材质不改走面或人物比例。

## 正式游戏仍未打开

[本轮逐项验收、截图及明确未完成项](FORMAL-CONTRACT-V42-PHYSICAL-AUDIT.md) · [S6同箱实操复核](warehouse-operation-v42-QA.md) · [V41实际证据](evidence/V41-validation.md) · [V6.1规则与层位审计](FORMAL-CONTRACT-V41-AUDIT.md)。

现有导演预演和独立实走并非正式玩家从头进行完整游戏；仍须实际连接六名原身/镜像连续发件、全部六把原钥领出与交接、私窗真实声道/录音、观察物证及正式墙钟/计分。正式守卫保持关闭。不要把导演调度、CPU合成规则测试或软件WebGL截图称作真实正式通关或影视成片。现有角色、海岸地貌、暗箱罩体、局部材质与流畅度仍需完善；失败的S1/S3地貌候选和无实际整体加速的分批方案未合入。

### 可复验入口

```
node formal-session.test.cjs
node formal-walk-fail-closed-v41.test.cjs
node native-key-ledger-v42-check.cjs up
node native-key-ledger-v42-check.cjs down
node physical-recorder-v42.test.cjs
node optic-v42-palm-orientation-check.cjs
node warehouse-operation-v42-qa.cjs
node white-boarding-continuity-v42.cjs
node white-boarding-sweep-v42.cjs
node island-route-network-v41.cjs --stations=1,2,3,4,5,6 --faces=A,B
node voyage-dock-route-v42-check.cjs
node voyage-series-v42-check.cjs
node voyage-white-route-v42-check.cjs
node voyage-white-v42-check.cjs
node voyage-revisit-evidence-v42.cjs
node voyage-track-ui-v42.cjs
node tracks.cjs
```
