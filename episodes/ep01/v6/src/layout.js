/* EP01 巨人住宅 · V3 布局数据（按 2026-12-29 EP01 分区平面图母图重构，米制唯一事实源）
 * 房间 X[-8,8] Z[-4.5,4.5] 高 2.75；+X=平面图右（书桌墙），+Z=平面图下（入口墙），+Y 向上。
 * 母图 = 用户 2026-12-29 提供的「EP01 分区平面图（三趟往返 × 猫 / 扫地机交）16m×9m 室内空间」。
 * 本版坐标：用母图房间四角做单应变换（四角像素→16×9m）后逐件量取，来源与量取说明见 spec/source-notes.md §6。
 * 本文件同时被浏览器 (world.js/main.js) 和 Node 测试 (tests/route_test.js) 读取，禁止在别处重抄坐标。 */
(function (root, factory) {
  const L = factory();
  if (typeof module === 'object' && module.exports) module.exports = L;
  if (root) root.EP01Layout = L;
})(typeof window !== 'undefined' ? window : globalThis, function () {
  'use strict';

  const ROOM = { x0: -8, x1: 8, z0: -4.5, z1: 4.5, h: 2.75, wall: 0.15 };

  // 人物尺度：六人 0.030 m 高；眼线约 0.027；身体半径按肩宽的一半取 0.012
  const SCALE = { person: 0.030, eye: 0.027, walkRadius: 0.012 };

  // Physical east entry opening. The rectangular 16×9 game room and all
  // chip coordinates remain unchanged. The optional hall lies beyond +X.
  // Clear throat excludes frame width; leaves pivot into the living room.
  const ENTRY = {wall:'east',centerZ:3.60,clearWidth:1.50,clearHeight:2.26,frameWidth:.055,leafThickness:.047,centerX:7.932,hingeX:7.932,openDegrees:0,maxOpenDegrees:92,hallEndX:9.55};

  // 八个分区（地面 XZ 中心）—— 全部按母图量取（V2 及以前是目测，V3 改为单应矩阵量取）
  const ZONES = {
    green:   { id: 'green',   label: '绿垫',       x: -3.72, z: 2.86, w: 1.84, d: 1.54, note: 'A15.01 起点 / 回收垫（母图：绿垫 1.84×1.54）' },
    palm:    { id: 'palm',    label: '掌印盒',     x: -2.42, z: 2.62, note: 'A16 掌印盒 / 绿垫右侧两只红盒' },
    sofa:    { id: 'sofa',    label: '沙发底',     x: -3.15, z: 0.35, note: 'A15.03 第一芯 / 弧形沙发内侧' },
    table:   { id: 'table',   label: '茶几杯',     x: -1.03, z: 0.50, note: 'A15.06 杯影 / 玻璃桌与橙桌之间' },
    desk:    { id: 'desk',    label: '书桌下',     x: 4.15,  z: 0.80, note: 'A15.04 第二芯 / 书桌西侧' },
    pod:     { id: 'pod',     label: '透明避险点', x: 4.35,  z: 1.55, note: 'A15.05 救援杆 / 书桌西侧板外' },
    cat:     { id: 'cat',     label: '猫爪 / 椅脚', x: 1.20,  z: 1.68, note: 'A15.07 第三芯 / 粉色椅西侧' },
    console: { id: 'console', label: '装饰柜墙',   x: 0.00,  z: -4.45, note: '长柜 + 三幅主画（母图上方墙）' }
  };

  // 家具占位（静态障碍）。rect: x0<x<x1, z0<z<z1；circle: 圆心 + 半径。
  // 弧形沙发用 7 个圆近似母图轮廓（自下向上再向右弯）。
  const OBSTACLES = [
    { id: 'sofaGlass', type:'circle', x:-3.56, z:.152, r:.039 },
    { id: 'sofa_1', type: 'circle', x: -4.18, z: 1.42,  r: 0.55 },
    { id: 'sofa_2', type: 'circle', x: -4.50, z: 0.75,  r: 0.48 },
    { id: 'sofa_3', type: 'circle', x: -4.42, z: 0.05,  r: 0.50 },
    { id: 'sofa_4', type: 'circle', x: -4.02, z: -0.62, r: 0.52 },
    { id: 'sofa_5', type: 'circle', x: -3.35, z: -1.22, r: 0.56 },
    { id: 'sofa_6', type: 'circle', x: -2.70, z: -1.48, r: 0.52 },
    { id: 'sofa_7', type: 'circle', x: -2.08, z: -1.35, r: 0.45 },
    { id: 'glass_table', type: 'circle', x: -1.62, z: 0.72, r: 0.52 },
    { id: 'orange_table',type: 'circle', x: -0.44, z: 0.29, r: 0.52 },
    { id: 'side_table',  type: 'circle', x: -0.82, z: -0.60, r: 0.25 },
    { id: 'fruit_bowl',  type: 'circle', x: -1.10, z: 1.55, r: 0.22 },
    { id: 'chair_black_1', type: 'circle', x: 0.94, z: -1.87, r: 0.48 },
    { id: 'chair_black_2', type: 'circle', x: 2.12, z: -0.98, r: 0.48 },
    { id: 'pink_chair',  type: 'circle', x: 2.11, z: 1.87, r: 0.60 },
    { id: 'desk',        type: 'rect',   x0: 4.64, x1: 6.12, z0: -1.05, z1: 2.10 },
    { id: 'desk_chair_1',type: 'circle', x: 6.55, z: -0.20, r: 0.25 },
    { id: 'desk_chair_2',type: 'circle', x: 6.78, z: 1.42, r: 0.25 },
    { id: 'console',     type: 'rect',   x0: -5.70, x1: 4.00, z0: -4.50, z1: -4.05 },
    { id: 'egg_chair',   type: 'circle', x: 4.55, z: 3.84, r: 0.50 },
    { id: 'blue_shelf',  type: 'rect',   x0: 1.70, x1: 3.10, z0: 4.10, z1: 4.50 },
    { id: 'leather_chair',type: 'circle', x: 0.50, z: 3.55, r: 0.35 },
    { id: 'green_shelf', type: 'rect',   x0: -1.90, x1: -0.70, z0: 4.10, z1: 4.50 },
    { id: 'bench',       type: 'rect',   x0: -4.20, x1: -2.60, z0: 3.95, z1: 4.50 },
    { id: 'floor_lamp',  type: 'circle', x: 6.95, z: -3.55, r: 0.18 },
    { id: 'pod',         type: 'circle', x: 4.35, z: 1.55, r: 0.07 },
    { id: 'palm_box',    type: 'circle', x: -2.42, z: 2.62, r: 0.44 },
    // 动态（扫地机）——静态路线测试跳过它，由单独用例检查与静态障碍的净距。
    { id: 'robot_vacuum', type: 'circle', x: 2.99, z: 3.25, r: 0.17, dynamic: true }
  ];

  // Stand-alone speaker pair visible beside, not on top of, the console
  // in the room reference. Default native support: exact measured relative
  // spacing is a conservative interpretation of the perspective image.
  const speakerQuery=new URLSearchParams(globalThis.location?.search||''),speakerValues=speakerQuery.getAll('consoleSpeakerStands');
  const CONSOLE_SPEAKERS={enabled:(speakerValues.length===0||speakerValues.length===1&&speakerValues[0]==='separate')&&speakerQuery.get('consoleProps')!=='legacy',centers:[-6.35,4.70],z:-4.245,baseW:.46,baseD:.37,topY:.235};
  if(CONSOLE_SPEAKERS.enabled)for(const x of CONSOLE_SPEAKERS.centers)OBSTACLES.push({id:'console_speaker_'+(x<0?'left':'right'),type:'rect',x0:x-CONSOLE_SPEAKERS.baseW/2,x1:x+CONSOLE_SPEAKERS.baseW/2,z0:CONSOLE_SPEAKERS.z-CONSOLE_SPEAKERS.baseD/2,z1:CONSOLE_SPEAKERS.z+CONSOLE_SPEAKERS.baseD/2});

  // 关键点（路线/机关端点）。全部是 0.03 m 小人可站立的脚点。
  const POINTS = {
    w_green:  { x: -3.72, z: 2.86 },   // 绿垫中心
    w_palm:   { x: -3.02, z: 2.72 },   // 掌印盒西侧（离盒边 0.168 m）
    w_sofa:   { x: -3.15, z: 0.35 },   // 沙发底（弧形沙发内侧）
    w_round:  { x: -1.62, z: -0.05 },  // 绕玻璃茶几北侧
    w_table:  { x: -1.03, z: 0.505 },  // 两桌之间（玻璃—橙桌净距 0.216 m 的中点）
    w_south:  { x: -0.60, z: 1.10 },   // 绕橙色茶几南侧
    w_cat:    { x: 1.20,  z: 1.68 },   // 猫爪 / 第三芯（粉色椅西侧）
    w_under:  { x: 2.00,  z: 2.86 },   // 粉色躺椅正南
    w_pod:    { x: 3.80,  z: 1.60 },   // 避险点外（离避险仓 0.55 m）
    w_chip2:  { x: 4.52,  z: 1.30 },   // 板后第二芯（书桌西缘外 0.12 m）
    w_desk:   { x: 4.15,  z: 0.80 }    // 书桌下（书桌西侧）
  };

  // 行走路线（按手册「行动路线」：三趟往返）。每一段都必须通过 route_test 的净空检查。
  const ROUTES = {
    start:    ['w_green', 'w_palm', 'w_sofa'],
    back:     ['w_sofa', 'w_palm', 'w_green'],
    left2right: ['w_green', 'w_palm', 'w_sofa', 'w_round', 'w_table', 'w_south', 'w_cat', 'w_under', 'w_pod'],
    toChip2:  ['w_pod', 'w_chip2'],
    backToGreen: ['w_chip2', 'w_pod', 'w_under', 'w_cat', 'w_south', 'w_table', 'w_round', 'w_sofa', 'w_palm', 'w_green'],
    tableToCat: ['w_table', 'w_south', 'w_cat'],
    catToPod:  ['w_cat', 'w_under', 'w_pod'],
    podToDesk: ['w_pod', 'w_desk']
  };

  // 机关坐标
  const CHIPS = [
    { id: 1, x: -3.94, z: 0.35, note: '沙发翻板后实际芯片（A15.03）' },
    { id: 2, x: 4.52,  z: 1.30, note: '透明板远端背后（A15.04）' },
    { id: 3, x: 1.20,  z: 1.68, note: '猫爪下（A15.07）' }
  ];
  const GREEN_MAT = { x: -3.72, z: 2.86, w: 1.84, d: 1.54, h: 0.012, slots: 3, rings: 6 };
  const POD = { x: 4.35, z: 1.55, w: 0.08, d: 0.10, h: 0.055, leverSide: -1 }; // 杆朝 -X，朝绿垫一侧
  const CHAIR_HOOK={x:1.50,z:1.64,height:.0185,ringCenterHeight:.010,tipRadius:.0025};
  const PALM_BOX = { x: -2.42, z: 2.62, r: 0.44 };

  const catPortraitFront35=(()=>{try{const values=new URLSearchParams(globalThis.location?.search||'').getAll('catPortrait');return values.length===0||(values.length===1&&values[0]==='front35');}catch{return false;}})();

  const catBodyFront48=(()=>{try{const values=new URLSearchParams(globalThis.location?.search||'').getAll('catBody');return values.length===0||(values.length===1&&values[0]==='front48');}catch{return false;}})();

  // 相机预设：pos/target 为米；fov 度；hideCeiling 用于俯视校核。
  const CAMERAS = [
    { id:'salon',label:'客厅 · 剖开南墙看三趟',group:'总览',pos:[-.46,6.2,8.8],target:[-.46,.455,0],fov:36,near:7.48 },
    { id:'procession',label:'六人 · 侧向跟拍',group:'贴地',pos:[-3.68,.046,3.02],target:[-3.72,.038,2.87],fov:52 },
    { id: 'overview', label: '全屋 · 入口高机位', group: '总览', pos: [0.25, 2.55, 4.20], target: [0.0, 0.55, -1.0], fov: 70 },
    { id: 'hero',     label: '入口 · 电视墙',     group: '总览', pos: [-.48, 1.33, 3.86], target: [-.39, .66, -.85], fov: 60 },
    { id: 'reference_wide', label:'正面 · 原参考构图对照', group:'总览',pos:[0.15,1.40,4.22],target:[.15,.94,-1.8],fov:78 },
    { id:'door_clearance',label:'东南门 · 门框与入口净空',group:'分区',pos:[5.15,1.48,3.14],target:[7.92,1.15,3.60],fov:58 },
    { id:'egg_seat',label:'橙色休闲椅 · 真实坐面与靠背',group:'分区',pos:[3.30,1.05,2.92],target:[4.55,.53,3.84],fov:52 },
    { id:'cat_reach',label:'伸爪 · 侧面',group:'分区',pos:[-3.377,.207,3.952],target:[-3.998,.14,3.278],fov:29,near:.0005 },
    { id:'cat_listen',label:'听到银扣声',group:'贴地',pos:[-3.87,.032,3.08],target:[-3.61,.150,2.81],fov:53 },
    { id:'cat_glint',label:'侧上方 · 猫看鞋眼',group:'分区',pos:[.896,.510,2.105],target:[1.223,.127,1.661],fov:46 },
    // Static authored portrait review default with explicit legacy fallback; preserve
    // legacy camera, all other presets and timeline/scene transforms.
    { id:'cat_portrait',label:'猫 · 胡须与眼神',group:'分区',...(catPortraitFront35?{pos:[1.167,.549,2.454],target:[1.075,.465,1.865],fov:35,near:.045}:{pos:[.854,.32,1.814],target:[1.166,.257,1.662],fov:30}) },
    // Static authored whole-body framing: verified default; explicit legacy fallback.
    { id:'cat_body',label:'狸花猫 · 身体与毛纹检查',group:'分区',...(catBodyFront48?{pos:[1.520,.461,2.873],target:[1.175,.305,1.680],fov:48,near:.045}:{pos:[.60,.35,1.84],target:[1.22,.18,1.69],fov:54}) },
    { id: 'window',   label: '窗墙 · 庭院',       group: '总览', pos: [2.8, 1.55, 0.9],  target: [-8.0, 0.9, -1.0], fov: 62 },
    { id: 'console',  label: '装饰柜墙',           group: '分区', pos: [0.3, 1.45, 0.4], target: [-0.2, 1.3, -4.5], fov: 50 },
    { id: 'desk',     label: '东墙 · 竹藤书桌',    group: '分区', pos: [2.4, 1.40, 0.6],  target: [5.35, 0.90, 0.50], fov: 48 },
    { id: 'table',    label: '茶几杯机位',          group: '分区', pos: [-1.45, 0.72, 1.05], target: [-0.44, 0.42, 0.29], fov: 42 },
    { id: 'sofa',     label: '沙发底机位',          group: '分区', pos: [-1.70, 0.78, 1.05], target: [-4.2, 0.45, 0.95], fov: 52 },
    { id:'dust',label:'01-01 · 14 mm 棋垫上仰看',group:'贴地',pos:[-4.014,.020,3.55],target:[-4.01,.123,3.34],fov:71.75 },
    { id:'crossing',label:'01-06 · 贴地看扫地机折返',group:'贴地',pos:[-4.365,.041,2.552],target:[-4.62,.047,2.442],fov:50 },
    { id:'enamel',label:'虎牌与锁孔',group:'贴地',pos:[-3.661,.048,2.894],target:[-3.72,.026,2.873],fov:39 },
    { id:'relief',label:'三芯 · 虎、云、双鱼',group:'贴地',pos:[-3.72,.078,2.852],target:[-3.72,.017,2.792],fov:47 },
    { id:'seal',label:'01-19 · 最后一掌',group:'贴地',pos:[-3.72,.135,3.067],target:[-3.72,.026,2.943],fov:36 },
    { id:'seal_group',label:'六掌齐亮 · 竖屏全组',group:'贴地',pos:[-3.72,.27,3.15],target:[-3.72,.023,2.942],fov:58 },
    { id:'desk_leaf',label:'书桌 · 院落手稿与榫卯',group:'分区',pos:[4.03,1.94,.71],target:[5.35,.82,.51],fov:54 },
    { id:'understory',label:'沙发暗格 · 纸老虎',group:'贴地',pos:[-3.898,.027,.35],target:[-4.045,.029,.349],fov:65 },
    { id: 'under_sofa',label:'01-07 · 沙发底 · 道具近景',group:'贴地',pos:[-3.71,.085,.215],target:[-3.865,.018,.35],fov:56 },
    { id:'axle_inner',label:'01-07 · 内侧反打 / 8mm 缝',group:'贴地',pos:[-3.923,.040,.371],target:[-3.864,.006,.35],fov:61 },
    { id: 'green',    label: '绿垫起点 · 六人近景', group: '贴地', pos: [-3.871,.063,2.935], target: [-3.722,.047,2.86], fov: 38 },
    { id: 'pod',      label: '透明避险点 · 双钟近景', group: '贴地', pos: [4.173,.112,1.725], target: [4.307,.053,1.55], fov: 53 },
    { id: 'cat',      label: '猫爪 / 第三芯 · 贴地', group: '贴地', pos: [.83,.052,1.81], target: [1.20,.048,1.68], fov: 50 },
    { id:'shoe_handoff',label:'鞋子交接 · 真实脚背与双人动作',group:'贴地',pos:[1.024,.091,1.655],target:[.932,.024,1.574],fov:58 },
    // Complete-room review: real cameras inside the same world; these do not
    // load a different scene or change any live game state.
    { id:'south_room',label:'南墙 · 装饰柜 / 橙椅',group:'分区',pos:[2.65,1.48,-.95],target:[1.9,1.00,4.15],fov:64 },
    { id:'palm_box',label:'红掌印盒 · 绿垫与房间关系',group:'分区',pos:[-1.84,.40,3.58],target:[-2.62,.09,2.69],fov:52 },
    { id:'sofa_frame',label:'沙发 · 下框与软包连接',group:'分区',pos:[-3.14,.28,.09],target:[-3.91,.24,.46],fov:53 },
    { id:'cup_floor',label:'杯壁 / 猫影 · 人物眼高',group:'贴地',pos:[.57,.035,1.48],target:[.73,.041,1.32],fov:56 },
    { id:'desk_under',label:'书桌下 · 轴 / 斜缝 / 板后芯',group:'贴地',pos:[3.84,.13,1.67],target:[4.32,.038,1.43],fov:61 },
    { id:'pod_hook',label:'仓外 · 鞋带钩与人物手腕',group:'贴地',pos:[4.14,.074,1.71],target:[4.27,.020,1.62],fov:45 },
    { id:'desk_push',label:'斜缝 · 阿野逐段推轴',group:'贴地',pos:[3.39,.090,1.42],target:[3.49,.015,1.33],fov:53 },
    { id:'desk_unwind',label:'摇柄与翻扣 · 真人接触',group:'贴地',pos:[3.43,.070,1.42],target:[3.50,.012,1.35],fov:52 },
    { id:'route_sketch',label:'地板路线 · 纸笔交接',group:'贴地',pos:[.915,.080,1.735],target:[.947,.018,1.637],fov:50 },
    { id:'carrier_watch',label:'运输 · 实际吊带与步态跟拍',group:'贴地',pos:[3.58,.094,1.60],target:[3.646,.025,1.53],fov:50 },
    { id:'wrapper_reveal',label:'包装纸 · 猫爪遮挡与真实银膜显露',group:'贴地',pos:[-3.57,.11,2.82],target:[-3.5125,.0122,2.78625],fov:47 },
    { id:'green_cargo',label:'三芯 · 实体握持与入槽',group:'贴地',pos:[-3.738,.081,2.681],target:[-3.738,.029,2.795],fov:55 },
    { id:'green_key',label:'真实钥匙 · 双手交接与锁孔',group:'贴地',pos:[-3.68,.056,2.926],target:[-3.71,.029,2.857],fov:46 },
    { id:'lock_focus',label:'锁孔 · 安全钥匙实插',group:'贴地',pos:[-3.80,.080,2.855],target:[-3.72,.022,2.885],fov:58 },
    { id:'green_relationship',label:'绿垫 · 肩碰肩',group:'贴地',pos:[-3.86,.070,2.97],target:[-3.79,.029,2.89],fov:50 },
    { id:'release',label:'撤手 · 六人与银扣',group:'贴地',pos:[1.055,.080,1.992],target:[1.084,.028,1.662],fov:46 },
    { id:'cat_hook',label:'椅脚 · 布环与木刺',group:'贴地',pos:[1.29,.085,1.29],target:[1.35,.024,1.655],fov:54 },
    { id:'green_slots',label:'绿垫 · 三槽 / 钥匙 / 六掌',group:'贴地',pos:[-3.54,.12,2.66],target:[-3.72,.017,2.87],fov:59 },
    { id: 'top',      label: '正俯视 · 校核',        group: '校核', pos: [0, 14, 0.15], target: [0, 0, 0.15], fov: 38, hideCeiling: true }
  ];

  // Review labels intentionally separate visual review from playable and
  // scripted state. Representative time is only used in director review.
  const REVIEW_STATIONS=[
    {id:'enamel',label:'虎牌与锁孔',camera:'enamel',time:1773,studioReview:true},
    {id:'salon',label:'住宅剖视 · 沙发、书桌与猫',camera:'salon',time:0},
    {id:'journey',label:'第二趟 · 向书桌出发',camera:'procession',time:560,studioReview:true},
    {id:'shoe_handoff',label:'鞋子交接 · 脚背接住',camera:'shoe_handoff',time:1370.35,studioReview:true},
    {id:'key',label:'钥匙交接',camera:'green_key',time:1763,studioReview:true},
    {id:'lock_focus',label:'锁孔 · 安全钥匙实插',camera:'lock_focus',time:1767.3,studioReview:true},
    {id:'cold',label:'冷开 · 棋垫上仰看',camera:'dust',time:-17,studioReview:true},
    {id:'crossing',label:'起步 · 棕线外急停',camera:'crossing',time:12,studioReview:true},
    {id:'understory',label:'纸老虎与发条蛙',camera:'understory',time:70,studioReview:true},
    {id:'desk_leaf',label:'书桌 · 展开手稿',camera:'desk_leaf',time:630,studioReview:true},
    {id:'relief',label:'三芯归槽',camera:'relief',time:1757,studioReview:true},
    {id:'seal',label:'六掌齐亮',camera:'seal',time:1800,studioReview:true},
    {id:'seal_group',label:'六掌齐亮 · 竖屏全组',camera:'seal_group',time:1800,studioReview:true},
    {id:'whole',label:'01 整屋母图构图与空间',camera:'hero',time:0},
    {id:'reference_front',label:'整屋正面 · 原参考构图',camera:'reference_wide',time:0},
    {id:'entry_door',label:'东南门 · 实体尺寸／通行净空',camera:'door_clearance',time:0},
    {id:'orange_seat',label:'橙色休闲椅 · 实际可坐构造',camera:'egg_seat',time:0},
    {id:'cat_reach',label:'冷开 · 前爪落下前',camera:'cat_reach',time:-11.27,studioReview:true},
    {id:'cat_listen',label:'耳朵先转 · 听声',camera:'cat_listen',time:480.7,studioReview:true},
    {id:'cat_glint',label:'猫与鞋眼反光',camera:'cat_glint',time:1610,studioReview:true},
    {id:'cat_portrait',label:'狸花猫 · 眼神',camera:'cat_portrait',time:0,studioReview:true},
    {id:'cat_coat',label:'狸花猫 · 实体外观与毛纹',camera:'cat_body',time:0,studioReview:true},
    {id:'plan',label:'02 俯视 · 家具占位与路线',camera:'top',time:0},
    {id:'window',label:'03 西侧窗墙 / 庭院',camera:'window',time:0},
    {id:'console',label:'04 北墙长柜与三幅画',camera:'console',time:0},
    {id:'south',label:'05 南墙装饰柜 / 橙椅',camera:'south_room',time:0},
    {id:'desk_room',label:'06 东墙竹藤书桌整体',camera:'desk',time:630},
    {id:'green',label:'07 绿垫起点与六人',camera:'green',time:-8,studioReview:true},
    {id:'palm',label:'08 掌印盒与绿垫退路',camera:'palm_box',time:0},
    {id:'sofa_shell',label:'09 沙发下框与布/软包',camera:'sofa_frame',time:71},
    {id:'sofa_gap',label:'10 沙发底 · 窄缝与首芯',camera:'under_sofa',time:120,studioReview:true},
    {id:'sofa_reverse',label:'11 窄口反打 · 轴包络',camera:'axle_inner',time:118,studioReview:true},
    {id:'desk_mechanism',label:'12 书桌下 · 斜缝与第二芯',camera:'desk_under',time:660,studioReview:true},
    {id:'rescue',label:'13 救援仓 · 连续45秒',camera:'pod',time:740,studioReview:true},
    {id:'cup',label:'14 茶几杯壁 / 光学路线',camera:'cup_floor',time:1112,studioReview:true},
    {id:'cat',label:'15 猫爪与第三芯',camera:'release',time:1613,studioReview:true},
    {id:'hook',label:'16 椅脚木刺 / 布环',camera:'cat_hook',time:1157,studioReview:true},
    {id:'slots',label:'17 三芯归槽、钥匙、六掌',camera:'green_slots',time:1797,studioReview:true}
  ];
  return { REVIEW_STATIONS, ROOM, ENTRY, CONSOLE_SPEAKERS, SCALE, ZONES, OBSTACLES, POINTS, ROUTES, CHIPS, GREEN_MAT, POD, CHAIR_HOOK, PALM_BOX, CAMERAS };
});
