### R51 无探针真实全柜构图与茶几局部纹理复查

基线 `06efe53ddfd19f8ee71241c6a9e2afb260372e36`；之前实际HTTP 7/7文件校验与Pages成功记录见 `r51-console-render-probe-browser-ab.json`。

- **全柜构图**：[候选](https://toinhaandrade637-wq.github.io/otherworld-player/episodes/ep01/v6/index.html?v=ep01-r51-20261231&consoleProps=physical) 先、[默认](https://toinhaandrade637-wq.github.io/otherworld-player/episodes/ep01/v6/index.html?v=ep01-r51-20261231) 后，同一窗口，同固定「入口·电视墙」hero（源fov60/near.045），1363×936、standard、t=-21、无renderProbe，全部真实首帧和正常光照。默认右端棕罐遮挡音箱下部正面；候选棕罐左移，音箱前脸分明，相邻浅色罐微调仍与其他陶罐留有视觉分隔，原始摆设顺序和整体构图不变。配合原生尺寸及接触验证和之前同一版本正常的柜墙近景探针，建议仅作为柜面摆件物理纠正默认。R50黑画面根因仍未知。
- **茶几去相关纹理**：沿用上面正常默认A（没有consoleProps和probe），另开同源 [去相关候选](https://toinhaandrade637-wq.github.io/otherworld-player/episodes/ep01/v6/index.html?v=ep01-r51-20261231&tableNoise=decorrelated)，只变此参数。同原生「茶几杯机位」table（源fov42/near.045）、1363×936、standard、t=-21，正常真实画面。默认橙桌底座可见周期性的横向条带；候选明显减弱，呈不规则软云斑，左边可见的黑桌侧壁类似改善。圆边连续高光和颜色/轮廓/杯垫位置保留，未见新增明显回归。漆面仍略显塑料且软云斑尚需继续优化，不是最终物理质感。原生纹理和几何不变量通过前提下仅建议作为局部去周期性纹理纠错。

以上不含GPU测时、内存或整屋材质/游戏终验。详细隔离证据分别是 `r51-console-full-composition-browser-ab.json` 和 `r51-table-noise-browser-ab.json`；QA窗口已释放。

R52 promotes only the two R51 preview options verified in these real same-view comparisons. `consoleProps=legacy` and `tableNoise=legacy` select the former mappings/placements for diagnosis. Native tests require default to equal the explicit verified physical/decorrelated options; they continue to check real support, triangle-vs-speaker clearance, actual texture spectra/moments, expanded geometry and original material values. Early R50 black render remains an intermittent unresolved event; the reverse-order clean R51 actual diagnostic does not prove its cause. No GPU frame-rate, whole-scene final material or complete game acceptance claim.
