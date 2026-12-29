# 镜像群岛 · V41 实际场景与机关修订（在制）

[打开统一制作台](../../../index.html#ep07) → 人物动线。在同一个场景切机位、暂停、拖动、查看另一面、实景步行与截帧，不另建玩法页面。V40已发布基线 `23aa3f088b2f968ee92a60eb677bc2cdc093cdf9`，旧独立档均保留。

## 本轮
- 六岛十二面从实际靠岸点到各房屋与工作区连续可达；新增卸货、暂存、包装等真实工位，区分货物与人活动空间。候验舱→接件台、岸侧接件桥、真实船岸双向路径接通；四岛斜桥改真实方正口到陆桥的渐渡钢板，和侧门互锁。
- 首道水门一次复制、同12实体登蓝船、实际三秒验窗演示、第二水幕真实交换、四人首站就位、十秒原位静止。技术调度约263秒而非正片时长；完整正式主钟尚未接入。
- 五岛原程希的真实目镜：轨道红漆、背梯与真实纪衡着漆掌的实体光学观察，实际皮肤握扫描轮、拨挡及返回。二岛同K2原钥从真实柜槽、独立握具、载座、三级伸缩/转环到真人手；错误后原件退回。导演演示不计分。
- 真实CC0扫描山石、木板实体接缝、作业屋材质、货仓和实际打包装具；快档首帧保留真实场景，软件设备采用真实低缓冲、显式锐图重新实际渲染，HDR按需、照片空闲排队。任何场景美术仍在制。

## 验收和明确限制

[本轮实际整合验收与截图](evidence/V41-validation.md)，[正式规则/层位审计](FORMAL-CONTRACT-V41-AUDIT.md)，[机械扫掠](WATER-GATE-MECHANICAL-V41-QA.md)，[V40历史证据](evidence/V40-validation.md)。旧预览机位只作历史资料。

**正式试炼仍关闭。** 只允许导演核验及独立勘景；真实6站完整交接、后续各150秒航段同身份换面与实时时钟、实际私窗声道/录音、最终同原身份白船登舷尚须接通。真实局部CPU几何、光路、接触和导演预演不等于正式多玩家通关。软件浏览器实渲与Windows硬件帧率不同，尚未认证电影级材质、人物真实表演或低配实时高刷新。

主要复验（本目录）：

```
node tracks.cjs
node island-route-network-v41.cjs --stations=1,2,3,4,5,6 --faces=A,B
node receiver-live-nav-v41-check.cjs
node receiver-bank-v41-check.cjs
node passenger-live-v41-check.cjs
node water-fold-sweep-v41.cjs
node water-fold-sweep-v41.cjs --passenger-only --station=4
node opening-ready-v41-check.cjs
node opening-sequence-check.cjs
node opening-hardware-qa.cjs
node key-custody-dual-chain-v41.cjs up
node key-custody-dual-chain-v41.cjs down
node key-custody-entry-v40.cjs
node key-custody-interop-v40.cjs
node optic-v41-track-check.cjs
node optic-v41-privacy-check.cjs
node optic-v41-table-check.cjs
node wood-seam-v41-check.cjs
node formal-walk-fail-closed-v41.test.cjs
node formal-session.test.cjs
```
