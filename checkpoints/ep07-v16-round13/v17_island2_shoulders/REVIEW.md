# EP07 V17 · 二岛真实乡村路基和可选铺面材质 (独立候选)
 
**基线** EF607完整艺术候选所对应 `../v17_structure_integrated/islands.js` SHA 3405eef0e732770b7e1ece86c2ca25395fad7862d6352bb2b4a2b608c1b581a4。只提供两个分离hunk，不改主冻结源，不混其它候选，不启动GPU，保原所有游戏与住宅门锚。
 
## 原画面问题和实证来源
 
实际V17 `../qa-v17-structure-auto1280/work2_upper.png`：原码头木面通向4.6m白铺街，五个入户路突出草色地面、边缘可见棕色薄板，像展示台。源原 `gradeRect/gradeLine` 将最高约束压至原路顶−.15m，粗地形采样不足以让原实际道路自然嵌地；原路顶已被正式走行验证，不能整体下压/改门坐标。参考来自原项目授权图册及现有实际帧；老港村应少人工硬边，而不是新建无理由装饰或重复道路。
 
- [Historic England: Historic street surfaces](https://historicengland.org.uk/images-books/publications/streets-for-all/heag149-sfa-national/#page=17)：真实花岗石setts、石板及道路排水与地方历史特征；用于质感参照而非原地复刻。
- [Historic England: setted road, Ballast Quay](https://historicengland.org.uk/listing/the-list/list-entry/1393679)：实际铺石方向、近港路面及碎石/混凝土基础，有实材承载而非悬饰。
- [Maidstone Rural Lanes Practice Note](https://maidstone.gov.uk/__data/assets/pdf_file/0018/24471/SPG_Rural_Lanes_Practice_Note.pdf#page=12)：乡村路自然色骨料、草木路缘与碎石路基有地方特征；不加无必要连续现代混凝土缘石。
- [Kent Downs Rural Streets and Lanes Design Handbook](https://www.folkestone-hythe.gov.uk/downloads/file/2239/9-17-kent-downs-aonb-rural-streets-and-lanes-design-handbook#page=75)：保留自然土堆、碎石和坡肩与周边草地的真实关系。
 
## 候选一：真实路基/路肩（几何为首）
 
`s2-shoulder.patch` SHA da4327b71ceb64d1a5e1b51e46f641efc6da149f1d60764688097cd7b764a18b；独立源 `islands.shoulder.js` SHA f914af6162cc4b4afe5b2a86186b6aa3b41c5c7d6df5e9ec9504f715b78a9994。
 
原60×4.6m通街、原岸升坡、5真实入户路、5门前铺面下新增12道**实际连续有厚度的碎石填土体**/面。每条横面以真实地形三角插值、转折道路实际顶面为基准；原路边留约35–40mm实体石材露边，坡肩依据原地形高差选择0.4–1.25m尺度，缓接原草色，不补过宽铺装区。上覆填料渐变至真正terrain的固有色色样，米制骨料粗糙度、物理微凸导数与接缝，不以纯白贴片盖住地面。路基几何埋入原地形，非平面盖板。原海面/船和自然岩体不改。
 
采用所有原实际路面/门前footprint及原顶高来限制邻路交叠；初次完整检查发现局部新肩比相邻原路高8–11mm（`shoulder-qa-first.log`确实失败），现交叠区限制到低于相邻最低实路顶40mm，并保留邻路margin，末次实际射线再验全0。不能把这次真实缺陷抹掉当成第一次无问题。
 
每面12个闭合物体最后静态拼为**一个绘制mesh**；实际12个原子体每项position/normal/UV/color数组与拼接展回精确吻合，未优化丢物理网格。新增两面共23,984三角、2个mesh对象，不等于实际FPS；原terrain所有位置和颜色数组、全部anchors逐项精确一致。
 
### 实际CPU证据
 
|检查|A面|B面|
|---|---:|---:|
|实际连续闭合路基体|12|12|
|实际一个静态拼批|1|1|
|射线证实实际terrain承托的底顶位置|2,975|3,045|
|最小实际地形埋深（m）|0.1199997|0.1199998|
|最外缘真实terrain测点|850|870|
|最大向上空隙（m）|0|0|
|原路顶采样数|2,790|2,847|
|原路顶最大新位移（m）|0|0|
|原路边凹差位置实际有更高填肩支承|1,180/1,180|1,228/1,228|
|闭合体签名正体积总和（含邻接重叠/旧路基下部，非实际新增土方量 m³）|130.99|131.17|
 
- `nav.js`：真实胶囊14条原可走注册路线4274有效65mm步进/276.72m无退化；2原名义z20临水点缺真实船桥的岛-only负例仍拒绝，不说假可走。
- `verge-walk.js`：两面56条实际从路中心跨路缘到草边再回来的0.045m胶囊线路，55条来回8690步通过、0新增退化；A原x−28.8向海侧非登记野路因unsupported footprint原就拒绝，保留不造假踏面。
- `passenger2.js`：S2原同舟双面真正走船岸1144步、4眼高射线、448真实相机接近采样、2关门拒绝，无失败，世界足点接缝误差≤1.655e−9m。
- `shoulder-qa.log`、`nav.log`、`verge-walk.log`、`passenger2.log`都实际0。涉及地基/支承采用当前模型真实三角网格，不代表工程荷载设计证明。
 
## 候选二：原路顶实米制粗石铺面（着色独立）
 
`s2-paving.patch` SHA e379c1833f677e7945bbbbaa7da828b1fd1802ac25982d99bc846fec809e0b81；独立源 `islands.paving.js` SHA 0e7847867e1f1cc59f5854f836538bfc89e0c5d16b39a8f99976a3c5ed7c6548。
 
原铺面0.265×0.165m的风化岗石setts样式，错缝及微粗糙度/泥质接缝按实际局部米制尺寸，不复制既有商业纹理。每条路会随原真实长轴走向排布，路口不假拼同一世界纹理。改变颜色、糙度、厘米/毫米微法线及远处导数渐消，不改顶面、footpoint或添加数千饰石mesh。该shader近景需真实渲染验证；微凹凸是材质模拟，不声称路顶已替换为逐块碰撞实体。
 
`paving-geometry.js`实际A/B全部几何 position/normal/color/UV/index、instanceMatrix、物件世界矩阵、真实三角数/mesh数及原anchors完全同SHA。原每面单一12实例铺面batch保持，shaderHook物理单位/roughness/normal衍生字符串CPU确认，退出0；没有真实GL编译/FPS证据。
 
## 真实视觉A/B
 
先测肩体本身（原铺色保持），再测铺面材质（原路径和体积保持），最终可把两个不重叠hunk应用到同一新候选。固定原work2、岛全景、同脸高机位回看真实边缘接地、路口和门槛，检查颜色是否像自然村落、非一张统一白台或人工灰毯，放大细节及连续帧、实走核验。两patch都不碰父级S1/2连续地表法线、S3质量、其它木/潮位补丁，未合/未发布/未跑GPU。
