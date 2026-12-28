# EP07 V16 独立高分辨率软件渲染分段候选

## 实证与边界

`qa-v16-next-gallery-r2.log` 已证明 1600×1000、High、DPR=1 尺寸实际正确；软件 WebGL 路径，viewportRevision=2，presentedViewportRevision=1，真实 GPU fence 超过 120s，因此**未就绪**。1280×800 首帧统计为 2608 draw calls / 1,752,338 triangles，首 CPU render 14.409s，photoPresented 70.535s。不能把本次超时归咎于自动分辨率错误。

冻结 `v16_next_review_source/main.js` 的 `redrawAfterResize` 仅执行 `renderer.render(scene,cam)`，没有 `syncWorld`、`water.update`，也不是 `ep07.capture(true)`；故无实证证明本次超时本身是水面反射重新计算。当前 `setCamera(hero)` 可标记真实阴影图更新；真实软件 GPU 的 raster/shadow 组合、着色器以及提交等待均可能消耗预算，具体占比仍未测。Three r160 WebGLShadowMap 可见 `!autoUpdate&&!needsUpdate` 直接返回，其对象材质来自 `n.material`（非 scene.overrideMaterial），阴影深度材质另行决定；完成阴影提交后会置 `needsUpdate=false`。

## 独立补丁

源码 SHA256 见 SHA256SUMS。只修改原 resize 段，将极限定场景（确认软件 WebGL、显式 High、静止、>=1.4M 原生画布、真实待更新阴影、无互动预览/拍照/已有 offscreen target/override 等）分两次真实 GPU 提交：

1. 64×40 等比例、不可见 offscreen target 执行原完整阴影缓存更新，临时 MeshBasicMaterial 的廉价色彩 pass 不改原 shadow caster/customDepthMaterial 或 shadow map 尺寸。同步恢复场景 override、target 和 renderer viewport/scissor/test。真实 warm fence 完成后检查机位、状态、规则时间、最近输入、环境及 viewport revision；变更时重新标记真实阴影更新，不继承无效缓存。
2. 以原 1600×1000 全分辨率执行真实最终 color pass，原有 fence+双 RAF 验收完全不变。此时只有实际最终像素完成才可标记 presented revision。失败继续诚实报错，单 revision 不无穷重试。普通 Auto、硬件、1280、游戏交互及拍照行为不动。

`test_shadow_stage.js` 是从候选实际 resize 代码抽取的 CPU/事件模拟，不是 GPU benchmark。`test_shadow_stage.log` 11 个分支通过；`node --check main.js` 通过。实际 GPU 是否加速、实际 shadow map 是否可见一致、真实 1600 图质尚未运行验证，不能声称改善既成。

## 实际验收建议

独立使用同冻结素材、hero、原生 1600×1000、High、paused 的两版本 A/B；采集 warm submitted/fence complete/cachedShadowValid，以及最终 revision/fence。核对最终像素（尤其阴影投影、桥/窗/船体接触、水面反射边界）与能够完成的原生参考；不能只看延时。若 warm 本身或最终 pass 仍超时，不应放宽 fence 或宣称就绪。固定原生 1280 全景图库、独立原生 1600 关键帧是可靠备选。若真实高质量离线输出必须进一步分区，可研究保持同机位投影、线性颜色与最终原生像素拼合的实际 tiled render（未实现/未验证），不允许上采样冒充原生，不允许将离线图冒充实时交互就绪。
