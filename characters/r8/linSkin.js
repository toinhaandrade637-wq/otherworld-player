import {surface} from './table.js'
export const W=792,H=768,EW=160,EH=224
export const atlas=await Promise.all(["lin-xu-face-albedo.js","lin-xu-ear-albedo.js"].map(surface))
