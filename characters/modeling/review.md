# 单人制作与复核表

[制作手册](README.md) · [三人复盘](cases.md) · [Claudia 源码导读](claudia.md)

复制下面的记录区，每人、每套造型、每个候选版本单独填。先认准版本再动网格。把「通过」「退回」「未测」「缺资料推定」分开，不能拿测试结果代替画面判断。

## 可复制的记录区

| 记录项 | 本轮填写 |
| --- | --- |
| 姓名、造型、姿势、用途、版本、父提交 |  |
| 原图编号、视角、镜像、遮挡、缺图与授权 |  |
| 附着基准、坐标轴、单位、头部俯仰、焦距或投影、灯光和曝光 |  |
| 最差机位、复现动作与时刻、原图和上版偏差 |  |
| 本轮只改变的变量、文件、重建步骤 |  |
| 修改前后同机位原帧、灰模、近景和相邻帧 |  |
| 设备、浏览器、GPU、分辨率、画质、实际渲染或静帧 |  |
| 复测命令、数值、失败样本、适用边界 |  |
| 人工复核意见、未测项、下一步、源码及回退版本 |  |
| 保存位置、发布范围和确认状态 | 默认记录在制作分支，另行决定展示范围 |

### 逐项判断

- [ ] **相似度。** 对齐瞳距和眼线，切换正面、左右斜面和正侧。鼻根、唇峰、耳位或下巴只有某一面像，退回头部比例和深度。静态正脸与表演帧分开判。
- [ ] **眼睛。** 标左右眼。核对上睑折线、下睑弧、虹膜遮挡、内外眼角、泪膜和睫毛。在同一注视目标下复测自然、单侧提颊、微笑和眨眼叠加。闭眼漏白、薄片翻转、交叠露线分别记录。周之之的 3 档微笑 × 9 档眨眼可作起点。
- [ ] **肤质。** 同曝光检查脸、耳、颈、手。单独查看基色通道，再关补光复查受光，转侧光检查高光位置，检查肤色断层、鼻翼阴影、唇纹尺度和散射漏边。近、远各看一次，切掉景深排除失焦。
- [ ] **耳朵和头发。** 单独隐藏发层、帽饰查看耳根。恢复后看额角、发顶、耳前细发、耳后、后颈和发梢。不同发层分辨率、显示密度和投影密度各做一次单变量对照。有一档突然缺失一整束，先查取样。
- [ ] **身体与手。** 全身看肩颈、比例、掌端高度和鞋底。半身内平移放大，侧看前臂至腕掌的轴线、指节逐指弯曲、甲面方向及拇指间隙。袖口穿手、手指反折、表面互穿立即退回。静态站立未验证动作。
- [ ] **服装。** 灰模看领、肩、袖、腰、裙摆、鞋和饰品，材质看格纹接缝、拉伸、粗糙度与纱层遮挡。运动镜头另测提臂、转身、坐下等实际用到的姿势。
- [ ] **展示。** 先确认显示「实时三维」再检查拖动、角度切换、缩放、平移、复位、表情和切出重进。关闭 WebGPU 再查静帧，验证空位、照片切换、首尾画幅、手机横竖屏。记录真实硬件帧率和显存。桌面模拟触控只能说明这条代码路径。
- [ ] **交付。** 保存参考、原帧、脚本和对应版本。查授权、改编说明、许可、署名、清单、入口和回退路径。任一影响身份或画面的缺陷未解决，标明预版和最差机位，不能写成真人质感验收通过。

## 固定机位和对照

同一人物修改前后固定灯光、相机投影、姿态、背景、曝光、画质和表情权重，另留实际展示页截图。17 个共用机位采用下表，详见[台账](baseline.json)。角度为弧度，缩放值是此相机的参数。

| 景别 | 画幅 | 缩放 | 方向 |
| --- | --- | --- | --- |
| 面部 | 1620 × 918 | 1.152 | 正、斜、两侧、背 |
| 眼部 | 1620 × 918 | 2.15 | 正、斜。斜眼部偏航 +0.69，普通斜面 −0.64 |
| 半身 | 891 × 1188 | 0.366 | 正、斜、两侧、背 |
| 全身 | 891 × 1188 | 0.218 | 正、斜、两侧、背 |

背面偏航 3.03 与约 −3.2531853 相差一圈，按周期比较。程希另有 `crown` 和 `rear` 两个发型检查机位，不占 17 个位置。需要另一侧斜面、手部局部、表情或动画时另存补充组。静帧清单不记录全部灯光与表情参数，须补填上面的表。

## 从仓库根目录复查

Python 3.10+ 标准库和 Node.js 24。前两项检查记录与异常输入，第三项需要完整人物资源，最后一项检查项目入口。

```sh
python3 characters/tests/modeling19.py
python3 -B characters/tests/test_modeling19.py
python3 characters/tests/modeling19.py --assets characters
node tools/check_scene_ui.cjs
```

有对应资料时再指定下面的目录。引号中的变量指实际路径。`PINNED`、`COMPARED` 分别是两个指定提交的 Claudia Git 工作树。`LIN`、`ZHOU`、`CHENG` 指各自已构建、含 `runtime/` 的工程根目录。当前主线只附林序源码包。周之之见[独立审看](https://github.com/toinhaandrade637-wq/otherworld-player/tree/8ceecf010e4310dade546d6d22c074dd12ed8260/characters/r19/zhou-zhizhi/11)，程希的本地包名为 `Cheng-Xi-R19-source.zip`。

```sh
python3 characters/tests/modeling19.py --pinned "$PINNED" --compared "$COMPARED"
python3 characters/tests/modeling19.py --source lin "$LIN" --source zhou "$ZHOU" --source cheng "$CHENG"
python3 characters/tests/modeling19.py --frames "$HEAD_FRAMES" "$BODY_FRAMES"
python3 characters/tests/modeling19.py --exact zhou --frames "$ZHOU_FRAMES"
python3 characters/tests/modeling19.py --exact cheng --frames "$CHENG_FRAMES" --cheng-extra "$CHENG_FRAMES/crown"
node characters/tests/cheng-fringe19.mjs "$CHENG"
```

- `--frames` 接收一或多个目录，每个目录都应有对应的 `shots.json` 和同名 PNG。17 张必须来自同一轮。新版本只查标签、角度、缩放、画幅、PNG 文件头、数据块校验码、重复帧与本轮摘要。旧版加 `--exact lin|zhou|cheng` 逐帧核对存档。此工具不分析像素是否好看，也不负责浏览器解码测试。程希的两个发顶机位单独按原包核对。
- `--source` 按 [sources.json](sources.json) 中该角色归档的相对文件名排序，逐项取 SHA-256，将每行「摘要、两个空格、相对路径、换行」按 UTF-8 合并后再取 SHA-256。另查上游依赖和完整运行文件集。归档以外的新增源文件没有计入。核验旧版失败时保留旧值，先定位源文件、工具链、图像编码或渲染差异。
- 发梢脚本要求 03 对应的两份原始 BOB、运行时脚本和着色器。输出是按旧版规则进行的定点估计。`--strict` 在可见或投影抽样漏掉该区普通发时返回非零，**当前程希 03 预期会报警**。改过取样实现后要更新实验规则，不能把旧数当新帧结果。

## 这次实际核查了什么

本次以主线 `b8c5d95` 的人物资源、周之之 11 审看提交和程希 03 本地归档为准。检查复用了相应工程与原始渲染，不把旧图说成本轮重新生成。

| 已核对 | 结果和限制 |
| --- | --- |
| 源文件与运行资源 | 林序 289、周之之 325、程希 326 份归档文件与留存工程一致，各 50 份运行文件一致。林序主线展示清单 91 项匹配。未在本轮从零重建三人 |
| 原帧 | 三组各 17 张，另核对程希 2 张发顶检查图。机位和文件摘要通过。角度相同不保证光照、头部俯仰和曝光相同 |
| 人物专项 | 林序袖口和对焦、手部与鼻部，周之之眼角与指间，程希视线、头部姿态及指定表面通过各自脚本。程希发梢抽样告警仍在，周之之眼角交叠另见[问题记录](cases.md) |
| 上游和展示范围 | 复核两个 Claudia 提交与 35 份锁定输入，运行场景目录检查。未发布页面，未重测真实手机、独立显卡、全身动作或跨版本性能 |

## 在各自的角色工程中重建

使用干净副本并保留原包。按对应 README 安装 Python 环境、Node 依赖、Zig、C/C++ 编译器。以下命令在各角色的源码根目录执行。若只做记录核对，无需重建。

```sh
python3 -m venv .venv
. .venv/bin/activate
python3 -m pip install -r requirements.txt
npm ci
bash build.sh
python3 verify.py
```

三份 `build.sh` 都会清除 `CLAUDIA_ROOT`，默认取随包保留的输入。需要外部版本核查时单独使用上面的 `--pinned`。不要将 `native17`、`runtime` 和源网格混为一份数据。构建脚本会更新派生文件。不同版本的角色专用检查如下。

| 版本 | 执行位置和命令 |
| --- | --- |
| 林序 | 源码根目录依次运行 `node scripts17/check-nose.mjs runtime/avatar.wasm --strict`、`python3 scripts17/check-hands.py runtime/avatar.wasm --strict`、`python3 scripts17/hands/pocket_fit.py runtime/avatar.wasm --strict`。另在展示仓库根目录运行 `node characters/tests/handfocus19.mjs` 与 `node characters/tests/sleeves19.mjs` |
| 周之之 | 源码目录执行 `python3 scripts17/check-zhou.py`。在审看分支的 `characters/r19/zhou-zhizhi/11` 目录运行 `node checks/corners.mjs source/runtime` 和 `python3 checks/check-fingers.py source`。眼角交叠中点为另一次本地分析，未包含在该脚本中 |
| 程希 | 源码根目录运行 `python3 scripts17/check-cheng.py`、`python3 scripts17/check-x-hands.py .`、`python3 scripts17/check-carriage.py`。最后一项读取实际出图姿态。检查项依赖当前网格的部位、索引和姿势，不跨人套用 |

程希 03 的同机位出图示例，另需 Python Playwright 和 Chromium。每次使用新目录，避免后一次运行重写前一组的 `shots.json`。移动档用桌面浏览器模拟。

```sh
W=1200 H=680 python3 room/shoot.py runtime out/head front reverse oblique eye frontal_eyes side back
W=660 H=880 python3 room/shoot.py runtime out/body full full_reverse half half_side half_reverse half_oblique full_oblique full_side half_back full_back
W=1200 H=680 python3 room/shoot.py runtime out/crown crown rear
GROOM_MOBILE=1 W=550 H=484 python3 room/shoot.py runtime out/mobile front crown back
```

回填台账时，保留旧提交与失败样本。把升级后的引擎、角色新版本和新机位分开登记。没有原始材料的项目写明未复核，不要自动刷新摘要把差异消掉。
