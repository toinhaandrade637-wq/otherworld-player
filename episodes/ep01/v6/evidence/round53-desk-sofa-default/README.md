### R52 米制石腿与沙发独立UV实拍对照

R52 `b6c66ca80030cb108ca77230c5b50a03abed82de`，Pages 52935461645 success，4/4实际HTTP精确SHA。单个QA标签依次正常加载默认A、仅石腿候选B、仅沙发候选C。三者1363×936、standard、冷开暂停t=-21，均无probe，不调光、不拖镜头、不改变游戏状态，每对原生固定机位收起面板后实际观察。

- **东墙·竹藤书桌**（desk，源fov48/near.045）：[默认](https://toinhaandrade637-wq.github.io/otherworld-player/episodes/ep01/v6/index.html?v=ep01-r52-20261231) 对比 [石腿米制UV](https://toinhaandrade637-wq.github.io/otherworld-player/episodes/ep01/v6/index.html?v=ep01-r52-20261231&deskStoneUV=metric)。两条完整石腿均可见。候选下端外扩弧面的斜纹略更连贯，接地、上端连接、轮廓保留，未见新增裂口或突兀亮暗接缝。斜向重复石脉及贴图感依旧存在，改善细微。可结合原生不变量验收作为局部UV纠错，不是石材终验。
- **沙发低正面与下框软包**（sofa / sofa_frame，源fov52/53，near.045）：同一默认A对比 [仅沙发米制UV](https://toinhaandrade637-wq.github.io/otherworld-player/episodes/ep01/v6/index.html?v=ep01-r52-20261231&sofaUV=metric)；不包含石腿候选参数。酒红色座垫、靠背、压线接缝、披毯/下方道具位置和光照保持；软包近景纹理尺度略更均匀、方向拉伸少些，改善很细微，暗色布无法证明所有织纹方向。两视角未见新增缝开、亮边、塌陷。若原生属性/几何和UV采样验收通过，可作局部纹理采样纠错，不是软包材质终验。

未测GPU性能、内存、量化像素色差或整屋动态游戏。详细证据 `r52-desk-stone-uv-browser-ab.json`、`r52-sofa-uv-browser-ab.json`。QA标签已关闭。

R53 defaults match the explicit verified metric charts (native deep equality); former charts remain available via deskStoneUV=legacy and sofaUV=legacy. Exact original expanded position, normal, color, matrix, actual maps and triangle counts remain invariant within the UV pairs, with the sofa's 15,149 native static occupancy queries unchanged. Actual same-view R52 observations were subtle local sampling improvements and no obvious new geometry damage, not final stone or textile material or GPU acceptance.
