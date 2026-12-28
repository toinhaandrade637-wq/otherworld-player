# V16 同画面安全阴影复用：拒绝泛化缓存的独立核验

冻结 6cf 的 main.js 证据见 audit.js (真实 Three r160 CPU 测试)，原角色 factory 源码真实实例化，不使用GPU。实拍图库抓取的岛1正反面10个真实摄影机世界坐标固定在 actual-poses.json。

## 发现
1. light 的 shadowTarget 按实际相机投影确定 48m / 108m shadow extent；近景网格目标每2.5m变更，正反相机改变 castShadow 的主灯。台账实际10个相邻 shot，仅2次 light footprint 相等（hero→dock各面），并不保证 caster 相同。其余至少有 target、extent、gravity light ID 之一变化。不能以站/面/时间相同推断可复用。
2. 实际人物 factory 的固定站位 idle 动画即使规则时钟没变，也使用 wall time。以原第一位角色独立实例验证：22个 visible shadow caster，10.01→10.07s 同一个5Hz桶矩阵不变；到10.31s 时**16个caster world matrix发生变化**。syncWorld每次draw都用performance.now/1000，因此图库约数秒至数十秒各镜的状态不能假定不变。其他实体还存在 event clock、moor、darkbox、预览、动态绳索、附属机件与身份物证。
3. syncWorld按 camera 改变 phoneBatches、farStatic、farMechanism 的 source/batched 物件及 visibility；舱内选灯依据距离。切拍摄机位还会切机件状态、物证隐藏组和截面。灯光模块在water.update与renderer.render前重新拟合真实灯，不只是 setCamera 中的原始目标。
4. water.reflect明确将位于反重力面的实物 mesh 临时隐藏，并且隐藏 water group，使用 vc + 真实 oblique clip；它只把 shadowMap.autoUpdate 设 false，不保存/清空 needsUpdate。若 dirty，反射 draw 可生成属于不同可见 caster 集合的 shadow map；随后 ep07.draw 强制 main dirty 是必要保底。同一 clock、station、face 都不足以证明 reflection shadow 和 main shadow 相同。
5. 真实图库照片统计 reflectionAge 数秒，反射 pass 经由 renderer.render 执行，但统计 lastCost 是 JS 提交时间，不代表 GPU实际总价。无法据此归因 shadow 占全部耗时。

## 仅可接受的严格候选基线（未实现到生产）
- 必须有上一张真实完整主视图成功GPU fence后的 shadow cache 元数据。每份 cache 记录生成时 exact stage main/reflection、全 caster 集与灯状态，不允许将反射临时消隐集当完整主视图。
- final pre-render 必须先完成实际 lighting pose 和 syncWorld，取得 shadow light instance ID/visibility/castShadow、layers、world+target matrices、原始 projection+near/far/left/right/top/bottom、map尺寸、shadow type、bias/normalBias、渲染器 context generation；instrumentation 应在 lighting 的 renderHook 内 pose 后，实际 renderer.render 前，而不是 main capture 外层。
- 精确比较实际 visible mesh/line/points、camera layers mask、castShadow 及 (VSM receiveShadow)；几何对象 ID、drawRange/groups/index/vertex属性及版本，world matrix、InstancedMesh矩阵及count和bounds；material visible/shadowSide/side/alphaTest alphaMap map displacement/clipping 等；shader hooks/customDepthMaterial/skinning/morph 需独立审计或任何未知即拒绝。不得用近似矩阵容差、只比较材质名字、假定 clock不变或覆盖 unknown dirty。若需保证未标记CPU数组变动也准确，使用有效GPU数据版本审计或逐值比较，不能用碰撞概率未定义的 Number hash 当完全证明。
- 主 pass 与 reflection 使用不同可见集合，缓存前必须证明 full caster set 在 light frustum内对 shadow map 完全相同。无法证明时必须重建。真实反射频率和原生分辨率不动，正式模式/移动/物证/动态画面不启用。
- 一份完整签名的计算成本、复制 geometry/instance 数据开销、实际 miss rate，再同像素 diff 和 fence A/B 共同决定是否值得。真实当前图集仅有2/9相邻甚至通过第1层 light gate；人员动画已证存在16/22 caster 改变。即使只做 far hero，同机位按 capture 不推进规则也照样更新 idle，除非完整场景已被证明逐值相同。不可为性能冻结角色或把旧阴影用于游戏。
- 极窄可复用情形：原生 resize-only redraw，没有 syncWorld，没有切换相机/lighting/geometry，而且 shadowMap.needsUpdate=false；当前6cf resize already follows this，无须新代码。可能有效的不同手段是独立真实全阴影 warm prepass（另已提供候选），但不能在没有实际像素证据时称 reflection阴影等价。

结论：严格安全候选理论可行，但当前证据未证明收益。**不提交会跳过现有强制 shadow rebuild 的 production patch**；用户明确要求画面正确性优先。现阶段真正节省时间应首先减少重复 QA 截图请求，按每个不同真实机位一次 capture，不能减掉其真实画面内容或验收。后续若能实际测得大量 identically-signed cache hits，再逐一验证。
