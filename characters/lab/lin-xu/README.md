# 人间乐园 · 林序的 WebGPU 头肩试作 R17

**审看中，未通过实拍标准。** 仅林序的定妆造型。正式页面、R16 全身模型与其余七人的数据保持原样。本工程可从 R16 的林序网格和贴图重建，不需要提供原始参考照片。

## 查看

双击 `LinXu.html`，优先使用开启硬件加速且支持 WebGPU 的 Chrome 或 Edge。默认显示项目已公开的定妆照。滚轮或按钮在全身、半身与脸部切换，侧面和背面有各自的定妆照。

右上角点「三维人物」加载实时模型。左键拖动旋转，滚轮或双指缩放，右键拖动调整构图，双击复位。按钮提供正、斜、左右侧、背面、眼部特写和实时眨眼。地址末尾加 `#3d` 可直接进三维。没有 WebGPU 的浏览器会提示错误并保留返回定妆图的入口。三维视图限制在头像和肩胸，当前没有全身运动、口型演出或场景接口。

## 构建

工作目录为本说明所在目录。测试组合为 Bash、Node 24.24、Zig 0.17.1 和 Python 3.12。Zig 不在搜索路径时可先设置环境变量 ZIG 为可执行文件完整路径。常规构建后生成 native17 目录和可独立打开的 LinXu.html。

从审看分支首次构建，或从制作工程重新计算皮肤、眼睛、头发和网格，可运行以下命令。仓库版会先读取两层目录以上的 characters 档案。制作工程另带提取好的 data17 和三份林序材质输入。

```sh
npm install
python3 -m pip install -r requirements.txt
bash author.sh
```

制作工程已包含编好的 CLD1、BOB6、BOB7 和 AVIF。只改浏览器或着色器时可直接重编。

```sh
npm install
bash rebuild.sh
python3 -m http.server 8090 --bind 127.0.0.1 --directory native17
```

打开 http://127.0.0.1:8090/ 即可。首次着色器编译和头发细分可能需要等待。发布单文件时同时提供本工程源码及完整署名。若单独托管 native17，请在同一服务提供对应源码和许可。

## 模型与渲染

- 改编自 [Claudia 原仓](https://github.com/hidoba/claudia.actor/tree/8996021b7f17e76a9d71eca8c226ab709e116cdc)。直接编译 Zig 变形和注视程序为 WebAssembly，保留原生 WebGPU 肤质散射、曲线毛发、阴影、角膜折射、景深及后期渲染流程。只带林序数据，未引入 Claudia 的脸、发型、演出和训练权重。
- 上游 CLD1 把网格、眼中心、表情通道、唇点和毛发根部绑定在一起。在 scripts17/derive.mjs 中提取项目角色 0 的细分面部和上衣。scripts17/pack.py 再拟合下颌、颏下弧、耳软骨、眼眶和领口，重算法线和遮蔽，绑定眉睫与细绒毛。输入头部基底使用 Google GNM v4。保留双眼闭合和嘴角牵拉形变。
- 工作尺度为毫米。换至米制场景前对坐标和位移乘 0.001。原点为头部局部原点，不能当作脚底坐标。保留 R16 全身装配，未将这里的头部接入走动骨骼。
- scripts17/skin.cjs 从林序的 UV 肤色和网格制作局部肤色变化、毛孔、粗糙度与微法线。scripts17/eyes.py 重建两眼、眼睑遮光、泪膜与虹膜。scripts17/groom.py 根据头皮、额前导向、耳周与后颈分区生成两档发丝样条。三维着色器没有读取定妆图。
- app17 为查看器源码。lin17/core、lin17/shaders、lin17/studio 与 lin17/web 是改编后的程序。先复制通用着色器，再用 studio/shaders 的同名文件覆盖。scripts17/bundle.cjs 嵌入单文件所需的资源和许可，不依赖运行时网络。

## 验证记录

- 低清预演后，三轮各审三张正面、近侧面与后脑静帧，每张 600 × 800。810 × 1080 尝试在本机软件适配器上中止，未产出该尺寸图片。盲审未通过，未渲染最终视频。
- 第三轮下颌尖角、领片大范围交叠和后颈规则尖发已明显减少。主要差距仍在后脑交叉发束、耳内结构、唇缝、两眼视线以及领片厚度。第三轮后修正后衣片中央的层次，重新编译并以实网格射线复核，未增加第四轮静帧。制作工程 review 目录保留修正前的无界面原始审看画面与机位记录。
- node scripts17/test.mjs 检查索引、浮点有效性和真实眨眼变形。python3 scripts17/seam.py 读取打包的三角网格，检验后背中央 96 毫米宽区域内的两层衣片。1,176 条射线均未发现内搭穿出，最小前后间距为 2.754 毫米。此项不涵盖所有衣片和任意动作。
- 使用 Playwright 与 Chromium 软件 WebGPU 验证无网络启动、三种屏宽的定妆图按钮、滚轮、三维切换、背面、眼部放大、复位、动态开关及返回。scripts17/offline.py 需要 Playwright 和支持 WebGPU 的 Chromium，可通过 CHROMIUM 指定本机浏览器。scripts17/check.py 用于指定静帧检查。未测实机手机和独立显卡帧率。
- 如需从头还原离线包，先在项目目录运行 bash author.sh。检查浏览器输出和对应源码时对照 manifest.json 中的哈希。不同编译器、平台和 AVIF 编码器可能产生不同的二进制。

## 来源与许可

Based on [super-real](https://github.com/ddalcu/super-real) by David Dalcu. Modified for Lin Xu. 程序许可和附加署名条款见 [LICENSE](LICENSE)、[NOTICE](NOTICE)。GNM 修改说明与 Apache 2.0 条款见 lin17/core/gnm.bin.license，语音组件条款见 lin17/core/voice.bin.license。本试作关闭了联网、麦克风和对话模块。角色资料源自《人间乐园》既有林序衍生资产，原始定妆板未收录。
