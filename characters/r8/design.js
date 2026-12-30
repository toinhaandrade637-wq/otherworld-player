import {landmarksFor,landmarkCoverage} from './landmarks.js'
// 身高为服装打版参考。角色特征依照第一季主控文档，颜色采用 sRGB。
export const cast=[
 ['林序','LIN XU',181,0xdeb094,0x211f20,0xb2c2ca,'侧分黑发，收紧的下颌。等人时，他习惯把手边的东西理齐。'],
 ['周之之','ZHOU ZHIZHI',175,0xeebca3,0x362423,0xd98d62,'高挑，长发沿肩线落下。她开口前，笑意先到眼尾。'],
 ['程希','CHENG XI',166,0xedb9a4,0x211c22,0xb63043,'黑发齐刘海，眼梢上挑。她喜欢俯身看清机关的咬合处。'],
 ['陈默','CHEN MO',177,0xdba98d,0x202027,0x509dc7,'狼尾与耳机勾出后颈轮廓。听到关键处，他会微微前倾。'],
 ['阿野','A YE',186,0xc18e6e,0x211c1a,0xd33428,'晒痕与旧伤，肩背宽。重心略向前，随时准备起步。'],
 ['纪衡','JI HENG',179,0xe1a982,0x79212a,0xf49b44,'酒红发色，眉峰明晰。扫过周遭地势后，他才会指明方向。'],
 ['徐主任','DIRECTOR XU',171,0xe0af9c,0x201c1e,0xbc9b67,'低马尾，银灰挑染，细框眼镜。点名时目光平稳，动作克制。'],
 ['林序哥哥','LIN · ELDER',184,0xc7947d,0x1c191a,0xa49f91,'眉骨与林序相似。下颌更宽，黑衬衫配灰褐长裤，腕间是旧银表。']
]
export const looks=[
 ['万界骰庭','日常私服','48474c f1f0ee 1f1e22|c7cbae fbf9f4 9cb4cc|36272d 17151b 18151c|57574e f6f4ed dcd1c0|f1bd44 2f67aa 1d2432|f2c65b afc9e4 eec254|19191c f1eae6 2a292d|1d1b1e 282427 b5ac9c'],
 ['巨人住宅','定妆私服','f1e4a9 579d5b a4b9cc|fce4e8 aecb89 acd080|305292 e3e59e b52f38|938679 fff9ed 654936|9b3d39 f6dfb3 292b52|cd4d40 1d335e b4a5b0'],
 ['重力倒置城市','美式复古','eacdd0 f9f8f6 1f1f23|181a2b f5f1e6 675459|4d3939 efe3d4 473336|d7c8ba cdcdbb 52463e|503930 e4d7c6 656051|60212d d9c4aa 222434'],
 ['时间循环森林','户外机能','43564d b4bfaf 26342e|d9c7a3 b78552 685641|412831 842534 2d232a|263d48 50838d 202f38|363732 9d3421 292c29|b8542a e6ac55 4f4033'],
 ['归铃校园','学院制服','344059 ebebdf 282a34|a98b71 f1e3c6 5e3b34|392737 f6dece 552733|1d354a b4cdd3 1d2839|393744 d4c9bb 282934|864139 f8e6c5 493634'],
 ['机械王国','蒸汽朋克','3d4448 c4a578 322c27|946243 e2c5a2 593d2a|362127 90313c 241e22|293944 936e43 21292e|4d342c 9b3929 302821|93472e c79658 442a26'],
 ['梦境集市','古装','496271 cae1dd 253846|edd1a5 c98071 e9b997|301e2c 991e37 3d1a25|273355 6598a6 21263e|493638 9a3424 251f21|a0402b e2a154 582a2a'],
 ['镜像岛屿','海岛私服','78909b efebe1 394654|e3c391 fffff4 ae7759|642639 211d27 3e233a|395c6b 86c0bd 1e3244|34323b b03a37 24212c|d66e3b f0cf91 765341'],
 ['零号城市','纯白套装','e3e8ec fffefe d9e2eb|f8f4e9 fffffa e7e0d9|eee8e6 fffaf8 e1dbdc|e4e9ec f7fbff dbe3e7|efeeea ffffff e3e2de|f3efea fffefc e8e4df']
]
export function design(id=0,world=0){
 if(id>5)world=0
 const [name,latin,cm,skin,hair,personal,note]=cast[id]
 const [base,trim,pants]=looks[world][2].split('|')[id].split(' ').map(v=>parseInt(v,16))
 const landmarks=landmarksFor(id)
 return {name,latin,id,world:world===1?7:world,alternate:world===1,episode:world,note,height:cm/100,female:[1,2,6].includes(id),skin,hair,base,trim,pants,accent:world===8?0xd9dbdf:personal,landmarks,landmarkCoverage:landmarkCoverage(landmarks)}
}

