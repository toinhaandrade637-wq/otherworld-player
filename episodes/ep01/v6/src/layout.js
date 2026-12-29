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
    { id: 'egg_chair',   type: 'circle', x: 6.55, z: 3.55, r: 0.45 },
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
    { id: 1, x: -4.15, z: 0.30, note: '沙发翻板后（A15.03）' },
    { id: 2, x: 4.52,  z: 1.30, note: '透明板远端背后（A15.04）' },
    { id: 3, x: 1.20,  z: 1.68, note: '猫爪下（A15.07）' }
  ];
  const GREEN_MAT = { x: -3.72, z: 2.86, w: 1.84, d: 1.54, h: 0.012, slots: 3, rings: 6 };
  const POD = { x: 4.35, z: 1.55, w: 0.08, d: 0.10, h: 0.055, leverSide: -1 }; // 杆朝 -X，朝绿垫一侧
  const PALM_BOX = { x: -2.42, z: 2.62, r: 0.44 };

  // 相机预设：pos/target 为米；fov 度；hideCeiling 用于俯视校核。
  const CAMERAS = [
    { id: 'overview', label: '全屋 · 入口高机位', group: '总览', pos: [0.25, 2.55, 4.20], target: [0.0, 0.55, -1.0], fov: 70 },
    { id: 'hero',     label: '入口 · 电视墙',     group: '总览', pos: [0.0, 1.62, 4.38], target: [0.0, 0.85, -1.4], fov: 83 },
    { id: 'window',   label: '窗墙 · 庭院',       group: '总览', pos: [2.8, 1.55, 0.9],  target: [-8.0, 0.9, -1.0], fov: 62 },
    { id: 'console',  label: '装饰柜墙',           group: '分区', pos: [0.3, 1.45, 0.4], target: [-0.2, 1.3, -4.5], fov: 50 },
    { id: 'desk',     label: '东墙 · 竹藤书桌',    group: '分区', pos: [2.4, 1.40, 0.6],  target: [5.35, 0.90, 0.50], fov: 48 },
    { id: 'table',    label: '茶几杯机位',          group: '分区', pos: [-1.45, 0.72, 1.05], target: [-0.44, 0.42, 0.29], fov: 42 },
    { id: 'sofa',     label: '沙发底机位',          group: '分区', pos: [-1.70, 0.78, 1.05], target: [-4.2, 0.45, 0.95], fov: 52 },
    { id: 'under_sofa',label:'01-07 · 沙发底 · 道具近景',group:'贴地',pos:[-3.71,.085,.215],target:[-3.865,.018,.35],fov:56 },
    { id:'axle_inner',label:'01-07 · 内侧反打 / 8mm 缝',group:'贴地',pos:[-3.923,.040,.371],target:[-3.864,.006,.35],fov:61 },
    { id: 'green',    label: '绿垫起点 · 六人近景', group: '贴地', pos: [-3.72, .089, 3.13], target: [-3.72, .023, 2.86], fov: 58 },
    { id: 'pod',      label: '透明避险点 · 双钟近景', group: '贴地', pos: [4.173,.112,1.725], target: [4.307,.053,1.55], fov: 53 },
    { id: 'cat',      label: '猫爪 / 第三芯 · 贴地', group: '贴地', pos: [.83,.052,1.81], target: [1.20,.048,1.68], fov: 50 },
    { id: 'top',      label: '正俯视 · 校核',        group: '校核', pos: [0, 14, 0.15], target: [0, 0, 0.15], fov: 38, hideCeiling: true }
  ];

  return { ROOM, SCALE, ZONES, OBSTACLES, POINTS, ROUTES, CHIPS, GREEN_MAT, POD, PALM_BOX, CAMERAS };
});
