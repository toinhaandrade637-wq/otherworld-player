# 林序与 Claudia 的双机位对照

R16 是单人质感试作。Claudia 原版可在本地独立运行。林序使用本项目的人物和 Three.js 渲染器。两边使用相同的标称焦距、相机平移、仰俯和轨道角。人物姿态、材质、灯光和渲染器有差别。不能据此宣称画质等同，也不能用软件渲染的耗时估算用户显卡帧率。

## 跑原版

使用独立目录，避免将第三方角色包、参考图或输出静帧提交进人物库。需要 Zig 0.17.1、Node.js 24、Python 3.10 以上及支持 WebGPU 的 Chromium。本次用 Node 24.24.0。以下命令在项目根目录运行。

```sh
LAB="$(mktemp -d)"
git clone --branch claudia https://github.com/hidoba/claudia.actor.git "$LAB/claudia"
git -C "$LAB/claudia" checkout --detach 8996021b7f17e76a9d71eca8c226ab709e116cdc
(cd "$LAB/claudia" && zig build -Dhair -j3 install test --summary all)
python3 -m http.server 8787 --bind 127.0.0.1 --directory "$LAB/claudia/zig-out/claudia-hair"
```

在浏览器打开 [原版交互肖像](http://127.0.0.1:8787/)，结束服务后在同一终端运行下列命令。这里选用上游的有发静候模式，未启用有声演出。网页保留全部原署名。软件环境可在脚本的最后附加 `--software`，需要时通过 `CHROMIUM` 环境变量指定本机浏览器路径。

```sh
python3 -m venv "$LAB/env"
. "$LAB/env/bin/activate"
python -m pip install playwright
python -m playwright install chromium
python characters/lab/reference.py "$LAB/claudia" "$LAB/reference" --preflight
python characters/lab/portrait.py "$LAB/lin" --preflight
```

预演以 270 × 360 验证 0、−0.62、1.57 弧度三个机位，不落静帧。通过后仅生成 810 × 1080 的正脸与斜侧脸。两种渲染各输出同一对机位。每轮用新的输出目录保存结果。以下步骤不会启动录像。

```sh
python characters/lab/reference.py "$LAB/claudia" "$LAB/reference"
python characters/lab/portrait.py "$LAB/lin"
python characters/lab/compare.py "$LAB/reference" "$LAB/lin" "$LAB/review.html"
```

直接打开 `review.html` 切角度、放大眼睑。此页只看渲染静帧。实时三维在本仓库根目录运行 `python3 -m http.server 8000 --bind 127.0.0.1` 后打开 [人物造型室](http://127.0.0.1:8000/characters/)，点「三维人物」再拖动。模型走 `characters/actors.js`，不走定妆图的显示路径。

## 为什么要检查像素

上游 [原版 core/main.zig](https://github.com/hidoba/claudia.actor/blob/8996021b7f17e76a9d71eca8c226ab709e116cdc/core/main.zig#L307-L314) 在没有演出数据时跳过暂停状态下的 reframe。相机状态可能已经改变，但屏幕停在上一帧。脚本用一次暂停取样触发 update(0)，等待队列和合成完成。两张 PNG 相同即失败。对照页还会核实源清单、角度、图片尺寸及 SHA-256。指纹只校验本次文件，不要求不同显卡返回完全相同的像素。

## 记录与界限

- 本轮原版 41 个构建步骤、73 个测试通过。检查载入完整版发丝、眼球、皮肤、扩散着色和 WASM，记录在各输出目录的 JSON 中。机位参照 [camera.zig](https://github.com/hidoba/claudia.actor/blob/8996021b7f17e76a9d71eca8c226ab709e116cdc/core/camera.zig)，镜头以双眼中心对位，使用 5996 / 1200 的焦距和画幅高度之比，静候的头部姿态保持各自默认值。
- 原版用其棚拍闪光和原生景深。林序前两轮使用近轴主光，第三轮移到右上方，保留棚内补光并使用眼平面薄透镜近似。不同于上游的发丝渲染，林序的发丝使用贴合头骨的多层发束和细丝。原版 [制作说明](https://github.com/hidoba/claudia.actor/blob/8996021b7f17e76a9d71eca8c226ab709e116cdc/studio/README.md#rebuilding-the-runtime-assets) 写明重制打包数据仍需外部制作文件。
- 同一名独立评审看了林序三轮，每轮两帧。初轮暴露颈胸接缝、管状项链及眼周问题。第二轮颈胸连接和链环改善。第三轮的下颌明暗与翻领衔接更自然，仍有下眼睑亮边、平行发束、颈肌和锁骨起伏偏弱。没有通过实拍级审查。没有制作最终视频，未替换各集演员。
- [Claudia](https://github.com/hidoba/claudia.actor) 的演示与三维署名 @grankovsky，人物署名 @anabology。Based on [super-real](https://github.com/ddalcu/super-real) by David Dalcu。参见 [原版许可和署名](https://github.com/hidoba/claudia.actor/blob/8996021b7f17e76a9d71eca8c226ab709e116cdc/NOTICE)。本目录只提供独立运行与审看工具，没有收录上游角色包或本项目的私密原图。
