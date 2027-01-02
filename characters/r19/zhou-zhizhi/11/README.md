# 人间乐园 · THE HUMAN GAME ｜ 周之之 11

万界骰庭，角色 02。独立审看版，保留现有林序和其他章节入口。[下载单文件三维人物页](https://github.com/toinhaandrade637-wq/otherworld-player/raw/refs/heads/review/zhou-zhizhi-r19-11/characters/r19/zhou-zhizhi/11/Zhou-11.html) 后在最新版桌面 Chrome 或 Edge 中打开。请点「眼部特写」。支持 WebGPU 时可旋转和缩放，否则可看 17 个内嵌机位。[眼角滑动对照](eyes.html) 使用同机位的 10、11 版实渲和转正定妆照。

![三维实渲与定妆照](preview.png)

## 改动与复核

修整双侧内眦、下睑弧线和鼻侧皮褶，校准泪膜高光与闭眼和微笑叠加形变。保留手势、身体、衣装和原镜头。背面根据现有定妆角度推定。 [站姿](poses.png) · [微笑与闭眼抽查](blink.png) · [机位](shots.json) · [资产清单](manifest.json)

在 Chromium 软件 WebGPU 环境检查了旋转和全身缩放，静帧模式检查了桌面和模拟手机宽度、17 个机位、内嵌源码。27 组眼睑形变抽样和静态肢体检查见 checks 与 geometry.json。眼头附近仍有局部网格交叠，闭眼时鼻侧折痕偏硬、睫毛根部偏淡。未覆盖真机、所有表情和动作。模型仍在制作。

## 构建

按 [源码说明](source/README.md) 构建并核验 runtime。再从本目录运行 `node checks/corners.mjs source/runtime` 和 `python3 checks/check-fingers.py source` 可检查眼角和手部。人物页中也附带完整源码包。根目录下的 LICENSE、NOTICE 和 source 中第三方许可须保留。

Based on [super-real](https://github.com/ddalcu/super-real) by David Dalcu · [Claudia](https://github.com/hidoba/claudia.actor)
