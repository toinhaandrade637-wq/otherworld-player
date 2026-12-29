# V45 海港实材质：恢复实景中丢失的米制质感（局部候选）

## 实际问题

V44 普通用户步行截图 `walk-primary-initial-canvas-v44.webp` 中白屋近乎纯白、道路近乎纯灰、木板纹路被压扁。追查真实 `draw38`：为了快档，将 MeshStandard 材质替换为 MeshLambert；地貌只有若干专用 shader 得以保留。第二岛真实每栋房屋的测量门窗/sill/屋檐/雨水渍 shader 和铺路米制纹样 shader 被替换掉，普通用户没有看到已在源码中的材质。第一、三岛木材的投影也退回到单位盒面默认 UV（不是真实米制）。仅在精细档写 PBR 不等于网页实际好看。

## 背景对标和实修

- 研究真实苏格兰 Crail 石港照片 [Crail & East Neuk](https://www.thescottishcountryman.co.uk/crail)，仅视觉参考不嵌入：古白灰墙的轻微体色差异、蓝灰窗框、近墙湿痕、有缝石铺、石岸与水面分材。不是强行改变镜像群岛既有建筑数量/风格。
- 真实本地材质：[White Plaster Rough 01, Rob Tuytel, CC0](https://polyhaven.com/a/white_plaster_rough_01) 1m；[Cobblestone Pavement, Charlotte Baglioni, CC0](https://polyhaven.com/a/cobblestone_pavement) 2.5m。来源URL、原件SHA256、实际 WebP 处理及输出SHA256见 [manifest](textures/v45/manifest.json)。颜色 sRGB，位移和粗糙为非几何线性 relief；只加载该站使用的四小张图，不调用外部服务，无AI生成景片。原始位移用于毫米级表面扰动，未修改真实几何或碰撞。
- 墙面从实际墙脚、各宅外窗端、檐高、管位计算渗水/雨痕，窗和檐下面轻微局部遮蔽；五宅保持白灰墙语义和既有开口，仅白灰倾向、窗框色随建筑个体不同。照片归一化保持灰泥固有色与风化，不涂成一片褐色。更真实的石铺贯穿原实际道路构件的空间坐标，近墙接触暗化采用五宅真实占地边缘（不是动态影子，也不是新障碍）；单个真实铺石只取石内部纹样，不再在小铺石面重复一组拼缝。
- 快档明确仅对已检查的 S2、木屋 shader 保留物理局部投影与颜色逻辑，正确复制每宅逆变换的 material.onBeforeRender；粗糙度和法线凹凸仍仅高档原生 PBR，Lambert 不冒充全 PBR。快档减少冗余高频程序噪声，保留实拍纹理和原基面采样。原有海面镜像机制、船体、暗箱、机关、导航完全不改。
- 本轮没有改变灯光方向。当前快档关闭真实动态阴影、双方向光仍同时照射；墙檐与墙根的局部近接触遮蔽只改善量感，真实太阳投影、海面镜像反射、地表植被、角色高质量光照仍需另行视觉验收。
  
## 实体回归

- `node v45-art-geometry-check.cjs` 在 V44 与候选各运行一次：所有六个S1/S2/S3 A/B实景网格的真实 position、index、世界matrix、全部实例matrix按内容SHA排序，六个面的散列逐字相同。总 3,236,302 实体三角（非每帧可见三角）。
- `node ordinary-dock-landmark-v44-check.cjs --stations=2` 上下两面仍从同一真实码头脚点 [0,0,26] 入场，实际W移动均1.7415m，最后前向无遮挡距离 21.72/21.45m，原单个自定义阁楼脚点误差3.18e-14m。见 [日志](evidence/v45-environment-qa/s2-walk.log)。
- `node v45-art-shader-contract.cjs` 逐一在实际场景源材质重建真实快档替换并执行 shader hooks：128 个材料对象正确进入定制米制投影（S1 A/B 15/17、S2 34/34、S3 15/13），其中12个真实S2面材质绑定本地照片与对应正倒坐标。此为 CPU shader 构造/坐标契约校验，**不是GPU编译/呈现证明**；结果在 [日志](evidence/v45-environment-qa/shader-hook.log)。

## 真实快档统一页面呈现

使用真实根入口与实际S2建模，不替代或用图渲染：SwiftShader/Chromium，640×411，候选首ready 38.33s，实际4帧GL error=0、JS/渲染console errors=[]、四张本地纹理全部加载。实际普通步行入口从原码头 [0,0,26] 进入，并没有单独创建展示页面；日志记录真实机位、时间和绘制统计。 [V44旧版同脚点](evidence/walk-primary-initial-canvas-v44.webp) · [V45真实步行](evidence/v45-environment-qa/after-S2-walk.webp) · [V45近地近窗](evidence/v45-environment-qa/after-S2-close.webp) · [倒面](evidence/v45-environment-qa/after-S2-lower.webp) · [船岸全景](evidence/v45-environment-qa/after-S2-dock.webp)。
 
实景比较：原灰色空路面已经显示真实尺度的不规则石铺、房屋有不同老灰泥/石脚/窗框/深木；墙面不再完全白片。这不是最终电影质量：平光、没有动态投影、门窗细节和白灰墙块接缝仍可见，倒面后山裸露、像锥体，草地过于单调，海面在软件快档不具真实活动物体镜像。快档镜像实体规则及几何未动。高质量PBR实渲染、目标Windows真实GPU以及S1/S3全部机位未验收。截图耗时5.64/2.20/1.53/4.05s不代表硬件帧率，仍未达到用户的流畅要求。
 
测试命令（需准备有WebGL2的实际Chromium并按硬件设定）：`python v45-coast-visual.py --root /path/to/repo --tag after --out /path/to/captures --browser /path/to/chromium`。 [真实浏览器记录](evidence/v45-environment-qa/browser-after.log)；仅真实软件GPU快档，不是静态图或三维重绘模拟。

根整合发现 GPU 纹理1×1初始存储和512×512异步照片冲突；修为固定512×512同Canvas的像素更新，`node v45-texture-size-invariant.cjs` 通过。实际根故意延迟4张照片请求，K2末端照片全部加载、GL和JS均为0，见全局审查。首轮独立GPU结果未发现竞态不代表原实现无错；保留失败日志。
