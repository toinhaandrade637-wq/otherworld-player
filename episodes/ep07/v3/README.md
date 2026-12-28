# 镜像群岛 V3 — 一岛及核心道具精修 / 在制

从项目统一入口进入，优先看一岛完整靠泊、栈桥、钥匙台、暗箱和穿水机位；尚不是全六站的最终影视资产。V2保留在上一级。

## 变更
- 一岛正反面使用真实近岸扫描岩层与原生 UV/法线，和程序地形逐步衔接；木屋/栈道使用真实米制木材贴图。其余岛屿仍为程序精模，需后续逐站美术改造。
- 船体连续外壳、吃水轮廓、系缆、舷侧结构、船尾真实支承及走行表面；钥匙、钥匙台、台账、双窄窗和操作杆的几何/接触点实际建模。
- 水面反射、船身和岸边接触波纹；保留上下世界同一水幕、连续穿越摄影路径。
- 统一项目入口一键截取当前实际三维画面；镜像群岛的规则、机位和实走控制按需展开。页面不是完整游戏发行版。
- 修正正文和图册两模式四岛回泊时接轨未完成（27:07）仍可过早提交的错误。

## 材质证据
Poly Haven CC0，原素材作者及可核查来源：
- Dario Barresi：[Rock Face 01](https://polyhaven.com/a/rock_face_01)
- Rob Tuytel、Rico Cilliers：[Coastal Cliff 01](https://polyhaven.com/a/coastal_cliff_01)、[Coast Rocks 03](https://polyhaven.com/a/coast_rocks_03)
- Rob Tuytel：[Old Planks 02](https://polyhaven.com/a/old_planks_02)，2m 物理尺寸映射。
- Jenelle van Heerden：[Ystervarkpunt Lighthouse](https://polyhaven.com/a/ystervarkpunt_lighthouse) — 实拍天空候选源码单独保留，未接入默认成片。

## 实际渲染取证
[七个实景机位一览](evidence/actual-webgl-views.jpg) · [靠泊](evidence/dock.jpg) · [反面世界](evidence/lower.jpg) · [钥匙台](evidence/keys.jpg) · [暗箱](evidence/darkbox.jpg)。最终七机位云端软件WebGL全部成功绘制，未发现JS错误或外部网络请求。

## 已核验与限制
实际六站双端握柄、错交退钥、九十秒锁止、记录保留、回泊更换轨道、终局原六人越界：正文13/13，图册13/13。另有9项规则、11项局部实走回归。局部实走并非完整12角色实时联机，记录拟音不代表演员录音。 
实际WebGL视觉核验仅在云端软件渲染环境，非Windows显卡性能实测。还需完善全部六站材质/远景地貌、真实人物模型与手部动作、图册白船实体实走；没有宣称影视最终质量。

## 后续制作
[下一轮具体重构与验收门槛](NEXT_PASS.md)。先完成本场景六岛及玩法、美术，不提前扩张新场景。

## 构建
在 src 目录执行 `python3 pack.py`，然后 `node walk_all_stations_test.js`；原始HTML与全部源文件均有 SHA-256 校验清单。
