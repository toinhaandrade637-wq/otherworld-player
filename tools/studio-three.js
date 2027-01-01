// Share the active chapter's ES module instance and WebGL context.
import * as engine from '../assets/props/vendor/three-r170/three.module.min.js';
document.dispatchEvent(new CustomEvent('studio:engine',{detail:engine}));
