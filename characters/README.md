# 人间乐园 · 共用人物 R13 · Hero 人物完成层（在制）

当前浏览器版本是 procedural preview finish，不能等同于演员扫描资产。人物身份拟合已接入[三视图身份目标](r8/IDENTITY_PIPELINE.md)，真实演员相似度仍需要授权的正面、45°、侧面参考或扫描贴图完成校准。

[定妆图](https://toinhaandrade637-wq.github.io/otherworld-player/characters/) · [林序三维试镜](https://toinhaandrade637-wq.github.io/otherworld-player/characters/?mode=3d&cast=0) · [纪衡 · 巨人住宅](https://toinhaandrade637-wq.github.io/otherworld-player/characters/?mode=3d&cast=5&ep=1) · [文件清单和校验值](assets.json)

[建模复盘和打回条件](LESSONS.md) · [八人侧脸与全身复测](PROFILE.md) · [连续臂腕与资产来源](ARM.md) · [林序正侧试镜](https://toinhaandrade637-wq.github.io/otherworld-player/characters/?mode=3d&cast=0&yaw=90)

R13 在 R12 的共享完成层上继续收紧人物比例与材质响应。头身比例、颈肩过渡和手掌尺度重新校准，裸露皮肤统一到物理材质响应。发丝改用带方向高光的物理透明材质，梭织服装提高粗糙度并保留纱线微起伏，避免整块衣物出现塑料纵向亮带。脸部继续保留上下唇体积、湿润口裂和鼻孔开口，定妆图继续使用清理隐藏 RGB 与安全留白的 alpha matte。

`actors.js` 是给其他场景使用的稳定入口。为避免已有场景断链，沿用 `r8/` 目录名，版本以 [清单](assets.json) 为准。R13 在 R12 的皮肤完成层上继续建立共享 Hero 角色完成层。皮肤微孔与粗糙度使用独立的线性通道，浅表散射在标准材质光照阶段参与计算，角膜使用物理高光材质，8 位角色在完成服装、头发和姿态后执行比例审计并把结果暴露在 `window.__WORLD__.diagnostics().hero`。脸部继续保留局部肤色与表情形变，颈肩、手臂、腿和眼睛从同一套人物完成规则出发。WebGL 使用 ACES 电影色调和 sRGB 输出，软件渲染器继续走同一套材质语义。三维页在材质切换下方显示实际渲染尺寸，支持性能、精细、原生、4K 四档。WebGL 2 模式下，原生跟随设备像素比，4K 按视口比例适配横向或纵向 UHD。浏览器的无 WebGL 兼容路径不支持全部材质。

## 从场景调用

在仓库根目录启动 HTTP 服务，例如 `python -m http.server 8000`。访问 `http://localhost:8000/characters/`。展示页与剧集可共用建模、服装和皮肤响应模块。接口不会创建画布、相机、监听器或另一个渲染循环。客户端依赖 WebGL 2 和仓库内的 Three.js r170，[MIT 许可](r8/LICENSE.txt)。

以下示例位于 `episodes/ep02/`，假定已有场景和逐帧调度器。

```js
import {createCharacter} from '../../characters/actors.js'

const actor = createCharacter({id: '林序', episode: 'EP02', detail: 'preview'})
scene.add(actor.root)

function update(seconds, footPosition, heading, walking) {
  const action = walking ? 'walk' : 'idle'
  if (action !== update.last) actor.crossfade(action, 0.24)
  update.last = action
  actor.root.position.copy(footPosition)
  actor.root.rotation.y = heading
  actor.pose(seconds, action, {smile: 0.05})
}

function visibility(pure) { actor.setPureScene(pure) }
function unload() { actor.dispose() }
```

- 1 单位为 1 米，Y 向上。位置以脚下为基准。场景提供位置、地面、朝向、碰撞、步频同步与灯光。走路动作本身不会让人物向前移动。切换造型时新建实例并释放旧实例。
- `roster` 列出序号、角色名与打版身高。可按场景设置正数 `height`（米）。`detail` 可选 `preview` 或 `full`。用 `actor.arms[i].hand` 绑定手持物，先更新姿态再取世界矩阵。外置声音、名牌和未挂在人物根节点的道具由调用方同步管理。
- 动作为 `idle`、`walk`、`point`、`watch`、`grip`。仅在切动作时调用 `crossfade`。倒拖时间会中止过渡。住宅版林序的眼镜和陈默的耳机由剧情用 `setAccessory(true)` 开启。
- 展示页可用按钮、H、`?pureScene=1` 或 `window.__WORLD__.setPureScene(true)` 隐藏人物。三维模式可拖动视角、切换前侧视角并按住对照。定妆图的局部参数只作用于图像，不能当作三维网格参数。各集保持原有调度，需独立接入与复核。

## 角色和造型范围

| 序号 | 角色 | 跨场辨认线索 |
| --- | --- | --- |
| 0 | 林序 | 侧分黑发、条纹翻领 |
| 1 | 周之之 | 长发、浅色报童帽 |
| 2 | 程希 | 齐刘海、双马尾 |
| 3 | 陈默 | 狼尾、耳机 |
| 4 | 阿野 | 蓝黄条纹与棒球帽，住宅改为针织帽、砖红卫衣 |
| 5 | 纪衡 | 酒红短发，黄色运动服，住宅改为珊瑚色上衣 |
| 6 | 徐主任 | 挑染低马尾、细框眼镜 |
| 7 | 林序哥哥 | 黑衬衫、银表 |

六位主角的 EP00、EP01、EP02 与两位专属造型共 20 套有定妆参考。99 个处理视角来自项目提供的定妆板，周之之 EP00 缺少独立背面。后六集主角服装为初稿，展示页标记为未定妆。共享模块默认拒绝调用这些未确认的服装，仅内部试排可显式传入 `allowDraft: true`。公开文件仅含处理过的视角、采样贴图与代码，无整张原始定妆板或录音。授权范围限本项目。

## 轮廓对照

在「三维模型」里可切换材质、白模、线框。打开「轮廓对照」可选正、侧面，依次查看调整前、第一轮和本轮的拟合，拖动滑杆调整定妆图透明度。绿色轮廓记录固定站姿，独立于当前动作与视角。详见[逐人拟合结果和测量口径](PROFILE.md)。

## 复测

安装 Python Playwright 和 Chromium 后执行下列命令。可用环境变量 `CHROMIUM` 指定现有可执行文件。三维复测需要支持 WebGL 2 或 SwiftShader 的 Chromium。

```sh
python characters/tests/navigation.py
python characters/tests/reuse.py
python characters/tests/armature.py
python characters/tests/handview.py /tmp/cast-hand
python characters/tests/profiles.py /tmp/cast-profiles
python characters/tests/resolution.py
python characters/tests/visual.py /tmp/cast-review
python characters/tests/outfits.py /tmp/cast-looks
python characters/tests/inspection.py /tmp/cast-inspection
```

导航检查首页和四种视口下的入口顺序、快速切换、刷新与返回。独立导入检查八人父级位移、手腕矩阵、开关、动作过渡、倒拖与重复销毁。可视化脚本保留 1920 × 1080 转头、灯光、透明边缘、照片对照、三视图及手机布局，记录浏览器异常。出现加载或控制台错误、人物错位、开关残留时须重新检查。

R8 历史记录用于参照。八人预览侧颊采样范围为局部 x ≥ 35 mm、−80 ≤ y ≤ −18 mm、z ≥ −15 mm，取端点高差不超过 1.1 mm 的边。最长边从 26.30 降到 5.79 mm，最大相邻端点法线夹角从 17.72° 降到 4.71°。这些数值用于检查折角。人物基于定妆视图拟合，耳根、鬓角、颈肩与衣物动态仍有近景差距。软件渲染器旋转高清单人模型较慢，未在独立显卡或真机手机上验收。
