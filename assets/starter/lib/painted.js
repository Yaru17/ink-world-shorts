// painted.js: paint.js textures as ready set materials at their right size in metres, for box() and buildings.
//   const PS = paintedSet(kit);  box('ground', [...], [...], PS.cobble());  box('table', ..., PS.planks('#C98B4E'))
//   createBuildings(E, { painted: true })   brick walls and roofs painted the same way
import * as THREE from 'three';
import * as P from './paint.js';

const img = (t) => t.image;
// recolours a painted canvas: keeps its light and dark, moves its average colour to `hex`
const done = new Map();
export function tint(canvas, hex) {
  if (!hex) return canvas;
  const at = done.get(canvas) || new Map(); done.set(canvas, at);
  if (at.has(hex)) return at.get(hex);
  const small = document.createElement('canvas'); small.width = small.height = 1;
  const s = small.getContext('2d'); s.imageSmoothingQuality = 'high'; s.drawImage(canvas, 0, 0, 1, 1);
  const cv = document.createElement('canvas'); cv.width = canvas.width; cv.height = canvas.height;
  const g = cv.getContext('2d'); g.drawImage(canvas, 0, 0);
  const d = g.getImageData(0, 0, cv.width, cv.height), a = d.data, sum = [0, 0, 0]; let n = 0;
  for (let i = 0; i < a.length; i += 64) { sum[0] += a[i]; sum[1] += a[i + 1]; sum[2] += a[i + 2]; n++; }
  const c = new THREE.Color(hex).getHex(THREE.SRGBColorSpace), to = [(c >> 16) & 255, (c >> 8) & 255, c & 255], k = sum.map((v, j) => to[j] / Math.max(1, v / n));
  for (let i = 0; i < a.length; i += 4) { a[i] = a[i] * k[0]; a[i + 1] = a[i + 1] * k[1]; a[i + 2] = a[i + 2] * k[2]; }
  g.putImageData(d, 0, 0); at.set(hex, cv); return cv;
}
export const PAINT = {                                        // [canvas, repeats per metre]
  brick: (c) => [tint(img(P.brick()), c), 0.5], roof: (c = '#B5543C', slate = false) => [img(P.roofHD(c, slate)), 0.25],
  cobble: (c) => { const t = img(P.cobbleHD()); return [tint(t, c), 256 / t.width]; },
  stone: (c) => { const t = img(P.stoneHD()); return [tint(t, c), 256 / t.width]; },
  planks: (c) => [tint(img(P.planksHD()), c), 0.5], beam: (c) => [tint(img(P.beamHD()), c), 1 / 3], grass: (c) => [tint(img(P.grassHD()), c), 0.25],
};
export function paintedSet(kit) {
  return Object.fromEntries(Object.entries(PAINT).map(([k, f]) => [k, (c, extra) => { const [map, tile] = f(c, extra); return kit.mat('paint-' + k + (c || '') + (extra || ''), { map, tile, rough: 0.92 }); }]));
}
// facade(kit, name, [w, h], [x, y, z], { wall, shutter, door, timber, brick }): one flat painted house front, for backgrounds
export const facade = (kit, name, size, at, o, rot = 0) => kit.panel(name, img(P.facadeHD(name, size[0], size[1], { wall: '#E8D9B8', shutter: '#4E7A6A', ...o })), size, at, rot, { glow: 0.12, cast: true });
