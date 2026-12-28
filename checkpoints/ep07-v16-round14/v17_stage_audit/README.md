# V17 未来上线拆分打包和路径审计（独立本地工具）

当前71776仅用于验证方法，不被脚本硬编码；后续S2/S4/S5/S6确定后必须以实际最后候选source和同SHA实际图库重新stage。此目录不发布、不调用GitHub、不改源、不占GPU。

## 已验证71776

- 当前实际 pack.py 有43个有序JS模块，terrain_clip.js 在 islands.js 之前（非deferred），旧三份 photo_pbr/rock/planks 独立延迟在真实首帧后加载，main.js 最后。所有ordered source shell合成的原完整HTML逐字对应SHA 71776df91976e7e3ab934eed130464dc87cfac247b755e5bd338eea013cd37e0；不允许pack.py原来的存在判断静默漏掉新模块。
- 对真实已上线V16 split wrapper本地发布快照，原shell+旧pack的拆分生成配方逐字复原入口（包含保留原三个deferred空行），历史166个V16 manifest源合成/direct记录实际SHA全部通过，保留1276条旧资产manifest记录及原SHA256SUMS历史。既有 manifest 将 index.html path作为“可恢复的原完整单文件”，独立 wrapper_sha256验证实际线上拆分入口；新脚本明确保持这种语义，不把wrapper hash当原文件hash。
- 71776 dry stage最终目录 preview71776-final/overlay：50文件、48新资产manifest项；实际拆分入口SHA c00637410ac21251f2921f099a24f0c8d7e4ca46fa3955ef8dfa363c92a5f。新版本位于 episodes/ep07/v17/ ，保留独立版本化照明 tools/ep07-lighting-v17.js。没有新图库时只能称候选，不编造预览、不写假验收，不触及默认catalog、root入口、其他场景、EP02或公共道具。
- 所有旧manifest存储路径、全部新模块路径、拆分入口、三项动态deferred、根portal、catalog/shot图像静态检查缺失0；另真实本地loopback HTTP HEAD 223/223=200，Content-Length与本地真实文件相同。该HEAD使用overlay+V16基础快照，非已发布网络验证，也不证明实际浏览器JS运行无404。
- 边界拒绝实测：没有 final QA与明确审核凭据的默认切换直接失败；传入旧V16图库与71776源SHA不匹配拒绝，不可将早期图套入新版本。
- 实际Three CPU水岸：source buildIsland 12面，用正式main真实站心半径410、每站yaw、A y+1.25/B zπ y−2.45映射。抽取并执行真实water.collectPlaneSegments；实际ep07WaterlineEdges的每一个index合法，变换后A水面误差0、B最坏1.91e−7m（严格阈值1e−5m），12面全部正确半空间，消耗实际边数与长度一致（没有贴图伪造水线）。详waterline-world.log。不能把这个CPU结论当真实海水渲染图已验。

## 以后实际末版操作

在独立空目录dry stage（不改任何历史或默认入口），用主助手确定最后候选source；可显式给SHA，也可让程序重新计算，不要求71776：

    python otherworld_project/ep07_next/v17_stage_audit/stage.py \
      --source otherworld_project/ep07_next/FINAL_CANDIDATE \
      --expected-sha FINAL_SHA \
      --out otherworld_project/ep07_next/v17_stage_draft_FINAL
    python otherworld_project/ep07_next/v17_stage_audit/http-preflight.py \
      --stage otherworld_project/ep07_next/v17_stage_draft_FINAL

需要运行真实最终GPU的独立任务时，使用这个overlay+V16 base 的实际拆分入口而不是只测完整单文件。验证三deferred在真实首帧后、 terrain_clip先于islands、ready和photoComplete只有真实frame fence后报告、旋转重力面与站点切换、手机与Win GPU实际体验。脚本本身不运行GPU。最终若另选灯光脚本，明确--light参数并保持真实QA lightSHA与其一致。

审查接受以后，才可以通过同源的完整实际gallery与独立明确本地stage授权JSON产生**新的空目录**默认切换overlay；不改旧历史，不自动发布：

    python otherworld_project/ep07_next/v17_stage_audit/stage.py \
      --source otherworld_project/ep07_next/FINAL_CANDIDATE \
      --expected-sha FINAL_SHA \
      --qa otherworld_project/ep07_next/FINAL_NATIVE_GALLERY \
      --promote-default --approval REVIEW_RECORD.json \
      --out otherworld_project/ep07_next/v17_stage_approved_FINAL

REVIEW_RECORD结构（实际审批者填写真实值，不是本工具生成审批）：

    {"approved":true,"sourceSHA256":"FINAL_SHA","lightSHA256":"FINAL_LIGHT_SHA","scope":"local-stage-only","reviewer":"independent accepted reviewer"}

QA目录必须有实际summary.json、精确相同source/light hash、明确 errors=[]和httpErrors=[]、正反12面全部hero/work实际渲染图。默认切换还需要11个门户camera别名真实源图（dock/hero/work/passenger/waterline/vessel/terminal/corridor/cabin/keys/routechart）；证据只提炼已给的native尺寸/相机姿态/FOV/原图hash和压缩预览，不将私密游戏状态、原始debug/答案公开。生成实际图WebP只做预览转换，不把有损WebP称原生PNG，原始PNG SHA保存。

最终检查 stage-report.json、upload-files.json、http-preflight.json，保留V16及以下历史所有条目、EP02及公共资产原状。默认切换仅在显式审核记录后本地生成少量root/catalog/studio metadata文件，最终GitHub发布仍由主智能体独立确认和执行，本工具不会调用任何远程服务。

## 文件
stage.py、http-preflight.py、waterline-world.js为独立可重复工具，支持未来新的source目录。preview71776-final是方法测试，不是正式候选。SHA256SUMS仅校验工具、核心报告和示例manifest，不对未来raw预设哈希。
