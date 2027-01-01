# 人间乐园 · 林序三维试装 R18

**仅供审看，尚未达到实拍和定妆相似度标准。** 仅处理林序的日常造型。项目正式入口、原造型室和其他七人不变。定妆板原图不进入工程、模型或公开仓库。

## 浏览器查看

用开启硬件加速、支持 WebGPU 的桌面 Chrome 或 Edge 打开 LinXu.html。默认显示项目已公开的定妆裁片。在定妆图上滚轮切换景别，点「三维人物」才启动 WebGPU。三维模式下左键旋转、右键调整垂直构图、滚轮或双指缩放，双击复位。左侧为全身、半身、特写，正面、斜面、左右侧与背面可独立切换，右侧提供自然眨眼和眼部放大。窄屏把景别移到下方。没有 WebGPU 时会提示，可返回定妆图。

这是全身静态试装，使用插袋站姿，头部保留眼部形变。没有全身行走、换装模拟或对白演出。三维画面由本地数据实时绘制，离线可用。

## 构建

在本目录运行。测试环境为 Bash、Node 24.24、Zig 0.17.1、Python 3.12。Zig 不在搜索路径时请设置环境变量 ZIG 为可执行文件完整路径。保留已有目录名以便对比改动。

```sh
npm install
python3 -m pip install -r requirements.txt
bash author.sh
```

从仓库首次构建时保留上级 characters 档案和项目 assets/props/vendor/three-r170。prepare.mjs 读取 R16 的五张定妆裁片，derive.mjs 和 lower.mjs 从 R16 人物系统提取林序的网格、姿势和形变。独立制作工程随附 data17 和 data18 中的提取结果，可以从这一步之后开始。如果在仓库里改动了旧角色的绑定或姿态，重新执行 node scripts17/lower.mjs 更新提取结果。

制作工程已包含编好的 CLD1、BOB6、BOB7 和 AVIF。只改浏览器或着色器时可直接重编。

```sh
npm install
bash rebuild.sh
python3 -m http.server 8090 --bind 127.0.0.1 --directory native17
```

构建输出为 native17 目录和可单独打开的 LinXu.html，构建机的 SHA-256 记录在 manifest.json。完整重算与快速重编在测试环境生成了相同的 HTML。

## 模型与空间

- 原版参照为 [hidoba/claudia.actor 8996021](https://github.com/hidoba/claudia.actor/tree/8996021b7f17e76a9d71eca8c226ab709e116cdc)，沿用上游 Zig、WASM 和原生 WebGPU 管线。林序使用自己的脸部网格、眼球、皮肤数据、梳发样条和服装。上游演出与 Claudia 的模型数据未打进人物程序。
- 细分耳部并重新适配双眼睁闭、下颌、鼻唇和耳廓。额发、头顶、后脑和后颈分区梳理，桌面及移动两档各有 79,000 条发丝曲线。皮肤用分区肤色、粗糙度、微法线和次表面散射，还原角膜反射和睑缘水线。计算方式见 scripts17/fit18.py、eyes.py、groom.py、skin.cjs。定妆照片只在二维模式显示。
- 全身模型包含 179,716 个顶点、345,748 个三角形及 6,024 条眉毛、睫毛和面部绒毛曲线。双手随袋布一起变形，袖口和压线共用弯折，腰口有斜向张力褶，裤脚按鞋面起伏。条纹、斜纹、浅色缝线、金属链、皮革及鞋底分别处理反射和粗糙度。着色器以 lin17/studio/shaders 同名覆盖为准。
- 局部坐标采用毫米，发顶至鞋底约 1726.92 毫米。按项目已有的含发造型标称高度 1.81 米等比换算，眼中心高约 1.666 米。脚底接触区域中心为世界原点，+Y 向上、+Z 向前。data18/registration.json 有列主序的 studioToWorld 和 worldToStudio，场景导入时应用一次变换即可。此文件用于场景定位，未把本版接入剧集骨骼。

## 验证及保留问题

- 低清预演后，三轮各三张 600 × 800 竖幅静帧。软件 WebGPU 的画幅限制低于目标高清尺寸。第一轮检查头肩，第二轮查看全身，第三轮复核头肩。全身审看帧是修改姿势前的版本，最终插袋姿势和鞋面距离通过几何及浏览器功能复测。头肩终审取景外的裤脚间隙在打包时作了最后调整。未额外拍摄第四轮或视频。
- 与 Claudia 原版使用相同的旋转、俯仰、缩放和画幅，保留各自灯光和背景。独立盲审认为眼神光、鼻尖大小和后颈贴合有改善，耳垂偏尖、颏下接颈急转、刘海仍连片，眼睑和肤质的细腻程度不足。三维形象仍与定妆照有差距。
- scripts17/test.mjs 检查网格、数值与眨眼形变。framing.mjs 检查五个方位的三个景别。seam.py 对最终模型后背中央发射 1,176 条射线，未检出内搭穿出，最小间距 2.748 毫米。两臂各 25 段袖筒截面抽测最小余量 11.98 和 11.84 毫米。lower.py 从七个方向抽查手与袋布，裤脚最低处离地约 5.28 毫米，抽测最接近鞋面处约 1.75 毫米。上述间距指局部坐标，抽样不保证任意视角或动作均无穿插。
- Playwright 配合 Chromium 软件 WebGPU 验证离线启动、三种屏宽的定妆切换、滚轮、进入三维、全身、半身、背面、眼部放大、复位、眨眼开关及返回，全程未发出外部请求。未测真机手机、独显帧率。scripts17/offline.py 需要 Playwright，可用 CHROMIUM 指向 Chromium。
- scripts17/reference.py 从原版独立构建目录取帧。compare.mjs 的参数依次为原版目录、上版目录、新版目录、输出 HTML。它校验每张图片的 SHA-256 与机位，再把已有实渲 PNG 并排展示。boardcheck.py 用于检查对照页的桌面与手机布局。对照页单独交付，公开仓库只含工具。

## 来源与许可

Based on [super-real](https://github.com/ddalcu/super-real) by David Dalcu. Modified for Lin Xu. 程序许可和附加署名条款见 [LICENSE](LICENSE)、[NOTICE](NOTICE)。GNM 修改说明与 Apache 2.0 条款见 lin17/core/gnm.bin.license，语音组件条款见 lin17/core/voice.bin.license。本试作关闭了联网、麦克风和对话模块。角色使用《人间乐园》既有林序衍生资产。
