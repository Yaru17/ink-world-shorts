// demo.js: 5 s worked example of flat ink characters in a lit 3D set (lib/cutout.js). Open with ?scene=demo.js
import { createEngine, THREE } from './lib/engine.js';
import { createKit } from './lib/kit.js';
import { createBuildings } from './lib/buildings.js';
import { createSky } from './lib/sky.js';
import { createCinematic } from './lib/cinematic.js';
import { createCutoutKit } from './lib/cutout.js';
import { paintSet } from './lib/painterly.js';
import { paintedSet } from './lib/painted.js';
import { inkWorld } from './lib/ink.js';
import { cameraCuts } from './lib/anim.js';

const E = createEngine({ sky: '#9FD3FF', exposure: 0.98, saturation: 1.38 });
const sky = createSky(E, { time: 'day', seed: 5 });
const kit = createKit(E), { mat, box } = kit, PS = paintedSet(kit), B = createBuildings(E, { painted: true }), CK = createCutoutKit(E);

// ---- set: a market street
box('ground', [34, 34, 0.2], [0, 8, -0.1], PS.cobble(), 0);
B.house({ at: [-4.6, 7.4, 0], floors: 2, walls: 'brick', wall: '#B9694A', roof: 'gable', ridge: 'x', roofColor: '#6B3A2C', windows: { x: [-1.1, 1.1], box: '#7A4A2A' } });
B.house({ at: [0.2, 8.0, 0], floors: 2, walls: 'plain', wall: '#E9B44C', roof: 'hip', roofColor: '#8C4630', shopfront: {}, awning: { colors: ['#2E7D6B', '#FFF4DC'] } });
B.house({ at: [4.9, 7.4, 0], floors: 2, walls: 'siding', wall: '#7FA9A3', roof: 'gable', ridge: 'y', roofColor: '#4B4A57' });
B.dress({ area: [-10, 11.5, 10, 14], items: { tree: 7 }, seed: 8, minGap: 1.6 });
B.dress({ area: [-6, 4.6, 6, 5.1], items: { bush: 4, pot: 5 }, seed: 3, minGap: 0.8 });
// the stall
const wood = PS.planks();
box('counter', [1.9, 0.7, 0.72], [1.0, 1.55, 0.36], wood, 0.02);
for (const [x, y] of [[0.12, 2.2], [1.9, 2.2]]) box('pole' + x, [0.07, 0.07, 2.7], [x, y, 1.35], mat('pole', { color: '#7A4B2B' }), 0.01);
for (let i = 0; i < 8; i++) { const m = box('strip' + i, [0.29, 1.5, 0.05], [-0.02 + i * 0.29, 1.55, 2.52], mat(i % 2 ? 'aw1' : 'aw2', { color: i % 2 ? '#FFF1D6' : '#C93B32', rough: 0.9 }), 0.01); m.rotation.x = 0.28; }
const fruit = new THREE.SphereGeometry(0.075, 20, 14);
[['#F29A2E', 0.35], ['#D8342B', 1.0], ['#7FB23A', 1.65]].forEach(([c, x], k) => {
  box('crate' + k, [0.52, 0.44, 0.14], [x, 1.45, 0.79], wood, 0.01);
  const m = new THREE.MeshStandardMaterial({ color: c, roughness: 0.45 });
  for (let i = 0; i < 9; i++) { const s = new THREE.Mesh(fruit, m); s.position.set(x - 0.16 + (i % 3) * 0.16, 1.32 + Math.floor(i / 3) * 0.13, 0.9 + (i % 2) * 0.02); s.castShadow = s.receiveShadow = true; E.SET.add(s); }
});
// ---- cast
const seller = CK.character({ skin: '#EFC9A2', coat: '#2E7D6B', apron: '#F3E3C3', top: 'straw', topColor: '#E2B65B', moustache: '#4A3A30', scale: 1.0, wide: 1.12 });
const buyer = CK.character({ skin: '#F3D3B0', coat: '#C8503C', collar: '#FFF4DC', buttons: '#F2C14E', belt: '#5A3522', top: 'messy', topColor: '#231A1A', glasses: true, scale: 0.95 });
const lady = CK.character({ skin: '#D9A77C', coat: '#7B5EA7', stripe: '#9C82C4', top: 'bun', topColor: '#35211B', lashes: true, blush: 'rgba(220,90,80,.35)', scale: 0.92 });
const coin = CK.prop([[0.06, 0], [0, 0.06], [-0.06, 0], [0, -0.06]], (c) => { c.fillStyle = '#F6C945'; c.fillRect(0, 0, 999, 999); }, 0.012);
buyer.hold(coin, 'R'); coin.position.z += 0.09;

const S1 = CK.actor(seller, { seed: 2 }).key(1, { x: 1.0, y: 2.05, dir: -1, handL: [-0.3, 0.72], handR: [0.32, 0.78], expr: 'calm', look: [0.6, 0], tilt: 0 })
  .key(62, { tilt: 0, handR: [0.32, 0.78] }).key(70, { expr: 'smug', tilt: 0.08, handR: [0.4, 1.02] }).key(110, { expr: 'laugh', tilt: -0.06, handR: [0.4, 1.02], squash: 0 }).key(116, { squash: 0.05 }).key(122, { squash: 0 });
const B1 = CK.actor(buyer, { seed: 5 }).walk(1, 50, [-2.6, 1.0], [-0.55, 1.15], { step: 7, stride: 0.15 })
  .key(1, { handL: [-0.3, 0.62], handR: [0.32, 0.64], expr: 'happy', look: [0.6, 0], hop: 0, lean: 0 }).key(54, { handR: [0.32, 0.64], lean: 0 }).key(64, { handR: [0.5, 1.05], lean: 0.05, expr: 'talk' })
  .key(108, { handR: [0.5, 1.05], lean: 0.05, hop: 0 }).key(112, { expr: 'shocked', look: [0.5, 0.3], hop: 0.12, lean: -0.08, handR: [0.42, 1.2], handL: [-0.42, 1.05] }).key(118, { hop: 0 });
const L1 = CK.actor(lady, { seed: 9 }).walk(1, 150, [3.6, 3.6], [-1.6, 3.9], { step: 8, stride: 0.14 }).key(1, { expr: 'happy', look: [0.5, 0], handL: [-0.3, 0.62], handR: [0.3, 0.62] });

E.lights.hemi('#B7D4FF', '#FFDDB0', 0.75);
E.lights.sun({ target: [0, 3, 1], euler: [58, 8, -42], intensity: 4.2, color: [1, 0.86, 0.62], size: 9 });
E.lights.area([0, -7, 4], [0, 3, 1], 1.0, 10, 7, [1, 0.95, 0.88]);
const cam = cameraCuts(E, [
  { from: 1, keys: [[1, [-2.6, -6.2, 1.15, -0.4, 1.6, 1.5]], [55, [-1.3, -5.0, 1.1, 0.15, 1.6, 1.4]]] },
  { from: 56, keys: [[56, [0.25, -3.5, 1.3, 0.25, 1.6, 1.3]], [108, [0.25, -3.1, 1.3, 0.25, 1.6, 1.3]]] },
  { from: 109, keys: [[109, [-0.2, -1.35, 1.2, -0.46, 1.15, 1.3]], [150, [-0.25, -1.05, 1.2, -0.46, 1.15, 1.32]]] },
]);
let last = [0, -5, 1.4];
function setFrame(f) {
  cam(f);
  const c = E.camera.position; last = [c.x, -c.z, c.y];                 // three.js -> set coordinates
  S1.apply(f, last); B1.apply(f, last); L1.apply(f, last);
}
paintSet(E, { strength: 0.7 });
inkWorld(E);
createCinematic(E, { sky, aperture: 0.00075, maxblur: 0.011 });
E.start({ first: 1, last: 150, label: 'demo', setFrame, chapters: [{ f: 1, title: 'Wide' }, { f: 56, title: 'Two-shot' }, { f: 109, title: 'Close-up' }] });
