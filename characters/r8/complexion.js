import {surface} from './table.js'
export const W=384,H=456
export const atlas=[null,...await Promise.all(["zhou-zhizhi-face-albedo.js","cheng-xi-face-albedo.js","chen-mo-face-albedo.js","a-ye-face-albedo.js","ji-heng-face-albedo.js","director-xu-face-albedo.js","lin-brother-face-albedo.js"].map(surface))]
