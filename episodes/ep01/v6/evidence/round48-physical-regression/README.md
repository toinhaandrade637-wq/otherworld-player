# R48 scoped physical regression
- The door is still closed by default. Actual authored double-leaf geometry, V4 snake inlay and recessed pulls are unchanged. Native actual world/SceneOccupancy witnesses show bodies outside both end positions but in the leaf sweep at 45 degrees. Both leaves, each human and micro mode, reject both opening and closing, preserve the exact original angle and static occupancy cache, and permit safe operation. Invalid observer shape/coordinates/radius also reject. This is conservative swept geometry, not a hinge-force simulation or browser input/appearance proof.
- Director shoe visibility now synchronizes with the current sampled director state before native actor sole fitting. Fifteen time seeks from two preceding shoe states produce identical actual visible soles and ankle positions. The actual actor rig and stage are used, with no-pixel canvas and cat host stubs; not GPU or complete story acceptance. Live rule/state untouched.
- R47 actual online ordinary-portal evidence includes both walk scales and quality behavior. It does not imply R48 actual deployed browser has already been tested. R46 static cat remains untouched; real cat motion and other physical story checks remain in progress.
Reproduce:
- `node episodes/ep01/v6/tests/r48-door-dual-scale-native.cjs`
- `node episodes/ep01/v6/tests/r47-director-shoe-seek-native.cjs`
### R47 真实制作台抽检（非全量验收）

基线 `e27b739cda480b81abae9964eb7f815735f01952`；[R47 入口](https://toinhaandrade637-wq.github.io/otherworld-player/index.html?v=ep01-r47-20261230#ep01)，子页版本 `ep01-r47-20261231`，HTTP 根页面 SHA-256 `726518c07d3de8cc0f83bf0449df2f810ea5fe0d957fea1a23ffb7fc3cc9ca09`；两个新回归资源亦已 HTTP 实际取得。

- 真实首帧后，标题旁人高与3cm入口均可用；人高从 (0.25, 4.20) 前进至 (0.24, 4.06) m，标准→流畅保持该 HUD 脚点及1.55m眼高。
- 书桌3cm步行从 (4.03, 0.71) 至 (4.05, 0.71) m，流畅→标准保持位置与眼高，继续前进至 (4.07, 0.70) m。两种模式退出均恢复双入口。
- 沙发口实体试演：标题及原路线3cm按钮均禁用，显示限制说明；人高按钮两处均可用，但实际点击发生浏览器输入超时，未进入人高，不计为实体人高真走成功。
- 上述脚点来自实际页面 HUD 厘米舍入值；320/390/768px完整响应式测试、精确脚点/朝向/相机/缓冲、实体主钟逐帧回归尚未运行。全屋碰撞、道具、人物、材质效果与游戏剧情仍需独立动态验收。

详细记录：`r47-browser-ui.json`。

Third-chip restoration-only controller restriction: after third chip is loaded, re-loaning/re-tossing/re-shining is refused; dropped-shoe recovery remains available; taking the chip requires restored shoes, and the slotted third chip cannot reactivate its props. Actual controller tests use mocked contacts and do not prove current cat contact or complete browser traversal. No script/rules timing change.
- \`node episodes/ep01/v6/tests/third_live_rules_test.js\`
- \`node episodes/ep01/v6/tests/third_rules_edge_audit.js\`
- \`node episodes/ep01/v6/tests/free_order_rules_test.js\`

R48 online follow-up: exact Pages build and six HTTP source SHA-256 values matched the published commit. Actual human explorer opened the door from a safe position, attempted closing in the moving leaf range and was refused, walked through the actual open doorway, returned to a clear position and closed the door with both wood leaves visibly reunited. Rounded HUD observations: see `r48-door-browser.json`. This supplements native both-scale sweep tests; real micro moving-leaf sweep and complete physical game were not verified by the browser sample.
