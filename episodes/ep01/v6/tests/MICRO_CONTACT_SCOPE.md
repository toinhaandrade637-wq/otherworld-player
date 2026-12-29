# 第三轮局部道具：微距接触与微表面候选

本轮针对3cm人物与毫米机关在10–30cm近景中的浮空观感。房间全尺寸原阴影贴图(22m/2048=10.7mm/texel)甚至大于鞋底；512格本地阴影约1.25mm/texel。远距的屋内AO分辨率也不适合微型机关。新增的局部补充不是全局照明/受力模拟，不能替代角色实际脚底接地和碰撞逻辑。

- `micro-contact.js`: 从实际可见鞋、裸足（借鞋）、跪坐/伏地的脚腿手网格、芯片/轴/钥匙的世界坐标顶点得到接触投影。间隙超7.5 mm或侵入超1.2mm不画并输出原因；坡面投影每三角检查中心及边中点，偏离实际支撑函数0.36mm不画；小于0.06mm深度抬起防止共面冲突。原模型、物体矩阵、实体判定、射线目标完全不挪动。单一合并半透明补充贴地层，关闭时无更新，近视更新远距淡出，不做多次全屋渲染。
- `micro-look.js`: 原UV尺度20cm×6cm木纵纹、4cm端纹、8.3mm微金属纹覆盖可见指定道具材质；木纤维、节疤、疏密变化及金属腐蚀/细磨痕取代规整线条，边缘过渡连续。仅替换三个贴图，原材质色/粗糙参数与透明件完整保留。手动杯反射探针为单次实际静态室内六面HDR采集，输出PMREM给杯壁玻璃/水体材质；默认关闭，不代表真正的动态反射/折射或光路判据。
- `tests/micro-static-test.js`: Three r160矩阵与9种支撑类型，实际小鞋脚、悬空、道具和raycast图层禁入。
- `tests/micro_contact_browser.py`: 真实生产EP01页面同机位前后对照，实际整room支持网格抽样ray hit和全scene射线UUID、命中距离一致；验证游戏状态不变。手动探针恢复、首二芯公开实物交互独立路线测试。使用已独立通过的 world3 与 grade2（grade3另行试验，因插值扇形伪影未作为默认）。

安装：script加载两模块，主流程 `EP01MicroContact.create(T,scene,world,stageView,Story,L).attach()`；`EP01MicroLook.apply(T,stageView)`；具体A/B通过 `EP01.micro` API。探针只用于显式检查，不能默认在每帧/进入房间时进行。可逆：AO visible=false；look.rollback()；恢复原envMap probe.dispose()。

限制：不是完整光线追踪，不增加真实物体权重/碰撞，不宣称最终影视材质，不改变玻璃真实物理光束判分。动态悬空/模型确实穿模必须由角色/游戏轨道修复而不是加浓阴影掩盖。


## 第三轮实际结果（world3+grade2+micro）

2026-12-29 实际浏览器渲染，无页面/Shader error。四个导演近景的现有投影层从529→530、545→546、379→380、650→651 drawcalls，均只增加一条。实际完整场景射线（名字、UUID、距离）及规则状态在A/B前后完全相同；首、二实际入槽状态也通过相同断言。四站投影三角真实网格竖射线抽样120余点中大部分在1.2mm内；少数差异包括静态物体本身遮住底面、坡面取样以及现存角色脚底/布面不完全贴合，不宣称逐顶点精确物理接触。沙发布面导演t118有穿透诊断已转角色轨道，AO拒绝显著侵入源，不通过浓暗阴影遮盖。

首芯实体公开控制47动作、36处8mm口实测、1306真实移动采样通过，第二芯独立实体公开控制43动作、连续45秒救援、180°翻扣、轴承载并最终物理入槽通过。两局均独立启动，不是连续三芯通关。HTML、真实GL与相机一致。
微距几何更新单次9–21.5ms（首轮不同场景冷/暖），明显需要正常人高视角不更新、近景源裁剪/缓存优化；不得宣传已达60fps。正常人高AO不可辨，根仓将在人高相机跳过更新并另验。实际静态杯HDR探针64px、3材质、6.237s一次采集，图像仍偏平，不建议默认。该项没有改变光路判据。

证据路径：`evidence/micro-contact`；`ab-contact-sheet.jpg`、`pad-sole-detail.jpg`（纹理已开、仅AO对照）、`ab-proof.json`、`first-proof.json`、`second-proof.json`、`live-first-ray-proof.json`、`live-second-ray-proof.json`、`probe-proof.json`。

Root integration gate: normal-height/room cameras above 0.65 m skip the micro-geometry update because 1–5 mm contact shading is subpixel at that scale. The full layer remains active in close-up/miniature cameras. Combined browser recheck pending.
