# 镜像群岛 · V40 机关、接件与连续开局修订（在制）

[打开统一制作台](../../../index.html#ep07) → 人物动线。按人名、岛名或动作筛选；同一场景可播放、暂停、拖动、查看另一面及截帧。不另建玩法页面。V39基线提交 `03a663d038e597b07be0f10bdc1ee2e5ade8bd88`。V16和旧档保持独立。

## 本轮重点

- 蓝船连续开局：首次水门 → 从岸实走登船 → 互锁撤跳板／展开候验翼 → 独立教学钥退回 → 四人原路返位 → 第二水幕换面 → 同12身份原位准备10秒。技术调度全程约239秒，不是正片时长；第二水幕从约200秒缩到约112秒。
- 一、五岛晚确认后的独立船载接件承台、折桥与安全栅；二、三、四岛真实桥面缝、铰接踏板、湿轨物证与接件位置修订。一至五岛双面44条真实脚点路线，相关数值验证见下。
- 二岛同一原钥的手、槽、夹爪、实体轨道、伸缩出口、真实原接收人连续交接；错误后原件逆向退回独立诊断。二岛原身及五岛镜身的实体观察光井局部验证；跨面原身红漆不可读，未发布失败候选。
- 快速预览只在完全不透明、连续海平面、无阴影且相机不处于剖面时剔除被海面完全遮住的几何；不会改变碰撞和实体。透明、跨面光路及剖视禁止此优化。真实天空方向反射与近水波纹层次得到改善。
- 一岛山体分层与岩石色泽重新整理，二、三岛地表自然过渡；暂无照片级最终美术验收。

## 验收和已知限制

[本次局部验收与实际预览](evidence/V40-validation.md)，[V39历史验收](evidence/V39-validation.md)，`FORMAL-CONTRACT-V39.md` 为正式规则适配契约。正式开赛入口继续关闭。CPU三角碰撞及实体导演动作与真实多人通关、实际玩家能从所有狭缝看见所需物证、Windows 渲染性能是不同的验收层级。人物、海岸、船、道具仍有明显预演模型感，不能标记为电影级完成。六岛全关物理认证、低配设备持久交互与最终美术需继续完善。

主要本轮测试（本目录）：

```
node opening-route-data-check.cjs
node opening-demo-geometry-check.cjs
node opening-sequence-check.cjs
node opening-hardware-qa.cjs
node preflight-sample-check.cjs
node key-custody-entry-v40.cjs
node key-custody-interop-v40.cjs
node key-custody-endpoint-flow-v40.cjs up
node key-custody-endpoint-flow-v40.cjs down
node wrong-window-walk-check.cjs
node optic-v40-privacy-check.cjs
node receiver-route-qa-v40.cjs
node receiver-route-sync-v40.cjs
node receiver-late-short-sync-v40.cjs
node receiver-short-tongue-clearance.cjs
node cull-math.cjs
node water-appearance-check.cjs
node tracks.cjs
```

历史预演图使用历史标签，不冒充本版画面。
