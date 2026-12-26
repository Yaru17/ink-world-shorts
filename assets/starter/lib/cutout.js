// cutout.js: flat, ink-outlined paper characters that stand inside the 3D set, are lit by it and cast real shadows.
// Set coordinates (x right, y depth, z up, the character faces -y). Every part is real geometry, not a transparent
// picture, so shadows, ambient occlusion and depth of field follow the drawn outline exactly.
import * as THREE from 'three';
import { track, at } from './anim.js';

const INK = '#17130F';
const S = 512;                                                    // texture pixels per part side
const TAU = Math.PI * 2;

// ---- outline shapes: arrays of [x, z] points centred on 0,0
const superEllipse = (w, h, n = 2.4, k = 64) => Array.from({ length: k }, (_, i) => {
  const a = (i / k) * TAU, c = Math.cos(a), s = Math.sin(a);
  return [Math.sign(c) * Math.abs(c) ** (2 / n) * w / 2, Math.sign(s) * Math.abs(s) ** (2 / n) * h / 2];
});
// a tunic / coat: narrow round shoulders, wider hem
const coatShape = (w, h, flare = 1.25, k = 40) => {
  const top = Array.from({ length: k }, (_, i) => { const a = (i / (k - 1)) * Math.PI; return [Math.cos(a) * w / 2 / flare, h / 2 - w * 0.36 + Math.sin(a) * w * 0.36]; });
  return [...top, [-w / 2, -h / 2 + 0.05], [-w / 2 + 0.05, -h / 2], [w / 2 - 0.05, -h / 2], [w / 2, -h / 2 + 0.05]];
};
const bounds = (p) => { const x = p.map((q) => q[0]), z = p.map((q) => q[1]); return [Math.min(...x), Math.min(...z), Math.max(...x), Math.max(...z)]; };

export function createCutoutKit(E, { ink = INK, selfLight = 0.42 } = {}) {
  const material = (map, color = '#FFFFFF') => {
    const m = new THREE.MeshStandardMaterial({ color: map ? 0xffffff : new THREE.Color(color), map, roughness: 0.95, side: THREE.DoubleSide });
    m.emissive = new THREE.Color(map ? 0xffffff : color); m.emissiveMap = map; m.emissiveIntensity = selfLight; m.envMapIntensity = 0.25; m.userData.ink = true;
    return m;
  };
  const inkMat = new THREE.MeshStandardMaterial({ color: ink, roughness: 1, side: THREE.DoubleSide, envMapIntensity: 0 });
  inkMat.userData.ink = true;
  const finish = (mesh, y) => { mesh.position.y = y; mesh.castShadow = true; mesh.receiveShadow = false; return mesh; };

  // part(points, paint, y): paint(ctx, X, Z, px) draws in metres through X(x), Z(z); px = pixels per metre.
  function part(points, paint, y = 0, line = 0.022) {
    const [x0, z0, x1, z1] = bounds(points), w = x1 - x0, h = z1 - z0, px = S / Math.max(w, h);
    const geo = new THREE.ShapeGeometry(new THREE.Shape(points.map((p) => new THREE.Vector2(...p))));
    const pos = geo.attributes.position, uv = geo.attributes.uv;
    for (let i = 0; i < pos.count; i++) uv.setXY(i, (pos.getX(i) - x0) / w, (pos.getY(i) - z0) / h);
    geo.rotateX(Math.PI / 2);
    const draw = (extra) => {
      const cv = document.createElement('canvas'); cv.width = Math.ceil(w * px); cv.height = Math.ceil(h * px);
      const c = cv.getContext('2d'), X = (x) => (x - x0) / w * cv.width, Z = (z) => (1 - (z - z0) / h) * cv.height;
      c.lineCap = c.lineJoin = 'round'; c.strokeStyle = c.fillStyle = ink;
      paint(c, X, Z, px, extra);
      c.beginPath(); points.forEach((p, i) => c[i ? 'lineTo' : 'moveTo'](X(p[0]), Z(p[1]))); c.closePath();
      c.strokeStyle = ink; c.lineWidth = line * 2 * px; c.stroke();                       // half falls outside: clipped
      return E.texture(cv, { unique: true });
    };
    return { mesh: finish(new THREE.Mesh(geo, material(draw())), y), draw };
  }
  // a noodle limb: a ribbon along a curve a -> bend -> b, rebuilt each frame (ink ribbon behind, colour in front)
  function limb(width, color, y, line = 0.02) {
    const N = 18, g = new THREE.Group(), rib = (w, m, yy) => {
      const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array((N + 1) * 6), 3));
      const nor = new Float32Array((N + 1) * 6); for (let i = 1; i < nor.length; i += 3) nor[i] = -1;
      geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
      const idx = []; for (let i = 0; i < N; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
      geo.setIndex(idx); const me = finish(new THREE.Mesh(geo, m), yy); me.frustumCulled = false; g.add(me); return [me, w];
    };
    const parts = [rib(width + line * 2, inkMat, y)]; if (color) parts.push(rib(width, material(null, color), y - 0.003));
    g.set = (a, b, bend) => {
      const mx = (a[0] + b[0]) / 2 + bend[0], mz = (a[1] + b[1]) / 2 + bend[1];
      for (const [me, w] of parts) {
        const p = me.geometry.attributes.position;
        for (let i = 0; i <= N; i++) {
          const t = i / N, u = 1 - t;
          const x = u * u * a[0] + 2 * u * t * mx + t * t * b[0], z = u * u * a[1] + 2 * u * t * mz + t * t * b[1];
          let dx = 2 * u * (mx - a[0]) + 2 * t * (b[0] - mx), dz = 2 * u * (mz - a[1]) + 2 * t * (b[1] - mz);
          const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l;
          p.setXYZ(i * 2, x - dz * w / 2, 0, z + dx * w / 2); p.setXYZ(i * 2 + 1, x + dz * w / 2, 0, z - dx * w / 2);
        }
        p.needsUpdate = true;
      }
    };
    return g;
  }

  // ---- faces: everything is drawn, so a new expression is one more line here
  const FACES = {
    calm:      { lid: 0.1, brow: [0, 0], mouth: 'flat' },     happy:  { lid: 0, brow: [0.02, 0], mouth: 'smile' },
    smug:      { lid: 0.42, brow: [0.02, 0.12], mouth: 'side' }, worried: { lid: 0, brow: [0.03, -0.35], mouth: 'wavy' },
    shocked:   { lid: 0, brow: [0.07, 0], mouth: 'o', big: 1.2 }, angry: { lid: 0.25, brow: [-0.03, 0.4], mouth: 'frown' },
    laugh:     { shut: 1, brow: [0.04, 0], mouth: 'open' },    sad:    { lid: 0.3, brow: [0.02, -0.4], mouth: 'frown' },
    talk:      { lid: 0.05, brow: [0.02, 0], mouth: 'open' },  tired:  { lid: 0.55, brow: [-0.01, -0.15], mouth: 'flat' },
  };
  function face(c, X, Z, px, o, { expr = 'calm', lx = 0, lz = 0, blink = 0 } = {}) {
    const F = FACES[expr] || FACES.calm, r = 0.075 * (F.big || 1) * (o.eye || 1), ex = 0.125, ox = 0.05 + lx * 0.045, oz = 0.02 + lz * 0.03;
    const line = (w) => { c.lineWidth = w * px; c.strokeStyle = ink; };
    if (o.blush) { c.fillStyle = o.blush; for (const s of [-1, 1]) { c.beginPath(); c.ellipse(X(ox + s * 0.225), Z(oz - 0.11), 0.05 * px, 0.028 * px, 0, 0, TAU); c.fill(); } }
    for (const s of [-1, 1]) {
      const x = ox + s * ex, shut = F.shut || blink;
      if (shut) { line(0.018); c.beginPath(); c.arc(X(x), Z(oz - (F.shut ? 0.03 : -0.02)), r * px * 0.8, F.shut ? Math.PI * 1.12 : Math.PI * 0.12, F.shut ? Math.PI * 1.88 : Math.PI * 0.88); c.stroke(); } else {
        c.save(); c.beginPath(); c.ellipse(X(x), Z(oz), r * px * 0.88, r * px, 0, 0, TAU); c.fillStyle = '#FFFFFF'; c.fill(); c.clip();
        c.fillStyle = ink; c.beginPath(); c.arc(X(x + lx * r * 0.45), Z(oz + lz * r * 0.45), r * px * 0.42 / (F.big || 1), 0, TAU); c.fill();
        c.fillStyle = o.skin; c.fillRect(X(x - r), Z(oz + r) - 2, 2 * r * px, 2 * r * F.lid * px + 2);
        if (F.lid) { line(0.016); c.beginPath(); c.moveTo(X(x - r), Z(oz + r - 2 * r * F.lid)); c.lineTo(X(x + r), Z(oz + r - 2 * r * F.lid)); c.stroke(); }
        c.restore(); line(0.014); c.beginPath(); c.ellipse(X(x), Z(oz), r * px * 0.88, r * px, 0, 0, TAU); c.stroke();
        if (o.lashes) for (const k of [0, 1]) { c.beginPath(); c.moveTo(X(x + s * r * 0.8), Z(oz + r * (0.35 + k * 0.35))); c.lineTo(X(x + s * r * 1.35), Z(oz + r * (0.55 + k * 0.5))); c.stroke(); }
      }
      if (o.glasses) { line(0.016); c.beginPath(); c.arc(X(x), Z(oz), 0.108 * px, 0, TAU); c.stroke(); }
      const [bz, slant] = F.brow, by = oz + 0.13 + bz;                                    // slant > 0: angry, < 0: worried
      line(0.026); c.strokeStyle = o.brow || o.hair || ink; c.beginPath(); c.moveTo(X(x - s * 0.055), Z(by - slant * 0.06)); c.lineTo(X(x + s * 0.055), Z(by + slant * 0.06)); c.stroke();
    }
    if (o.glasses) { line(0.016); c.beginPath(); c.moveTo(X(ox - 0.02), Z(oz + 0.02)); c.lineTo(X(ox + 0.02), Z(oz + 0.02)); c.stroke(); }
    const mx = ox, mz = oz - (o.moustache ? 0.225 : 0.185), P = (pts) => { c.beginPath(); c.moveTo(X(mx + pts[0]), Z(mz + pts[1])); c.quadraticCurveTo(X(mx + pts[2]), Z(mz + pts[3]), X(mx + pts[4]), Z(mz + pts[5])); };
    line(0.018); c.fillStyle = '#5A1C1C';
    switch (F.mouth) {
      case 'smile': P([-0.08, 0.02, 0, -0.07, 0.08, 0.02]); c.stroke(); break;
      case 'side': P([-0.05, 0, 0.02, -0.03, 0.08, 0.03]); c.stroke(); break;
      case 'frown': P([-0.07, -0.03, 0, 0.05, 0.07, -0.03]); c.stroke(); break;
      case 'wavy': c.beginPath(); for (let i = 0; i <= 20; i++) c[i ? 'lineTo' : 'moveTo'](X(mx - 0.07 + i * 0.007), Z(mz + Math.sin(i * 0.9) * 0.012)); c.stroke(); break;
      case 'o': c.beginPath(); c.ellipse(X(mx), Z(mz - 0.01), 0.035 * px, 0.05 * px, 0, 0, TAU); c.fill(); c.stroke(); break;
      case 'open': P([-0.085, 0.025, 0, -0.15, 0.085, 0.025]); c.closePath(); c.fill(); c.stroke(); break;
      default: P([-0.05, 0, 0, 0, 0.05, 0]); c.stroke();
    }
    if (o.moustache) {
      c.fillStyle = o.moustache; line(0.012); c.beginPath(); c.moveTo(X(ox), Z(oz - 0.12));
      c.bezierCurveTo(X(ox + 0.08), Z(oz - 0.08), X(ox + 0.15), Z(oz - 0.12), X(ox + 0.2), Z(oz - 0.09));
      c.bezierCurveTo(X(ox + 0.18), Z(oz - 0.21), X(ox + 0.06), Z(oz - 0.21), X(ox), Z(oz - 0.17));
      c.bezierCurveTo(X(ox - 0.06), Z(oz - 0.21), X(ox - 0.18), Z(oz - 0.21), X(ox - 0.2), Z(oz - 0.09));
      c.bezierCurveTo(X(ox - 0.15), Z(oz - 0.12), X(ox - 0.08), Z(oz - 0.08), X(ox), Z(oz - 0.12)); c.fill(); c.stroke();
    }
  }
  // ---- hats and hair, in head coordinates (head is about 0.76 wide, 0.72 high)
  const TOPS = {
    cap: [[0.38, 0.1], [0.37, 0.22], [0.24, 0.39], [0, 0.44], [-0.24, 0.39], [-0.37, 0.22], [-0.38, 0.1], [0, 0.17], [0.3, 0.1], [0.55, 0.06], [0.56, 0.1]],
    beret: [[0.36, 0.16], [0.42, 0.3], [0.2, 0.44], [0.02, 0.45], [0.02, 0.5], [-0.03, 0.5], [-0.03, 0.45], [-0.3, 0.42], [-0.5, 0.28], [-0.4, 0.17], [0, 0.23]],
    brim: [[0.56, 0.15], [0.55, 0.2], [0.32, 0.23], [0.27, 0.48], [0.08, 0.52], [0, 0.48], [-0.08, 0.52], [-0.27, 0.48], [-0.32, 0.23], [-0.55, 0.2], [-0.56, 0.15], [0, 0.1]],
    straw: [[0.62, 0.1], [0.3, 0.32], [0.05, 0.52], [-0.05, 0.52], [-0.3, 0.32], [-0.62, 0.1], [0, 0.17]],
    messy: [[0.36, -0.02], [0.43, 0.16], [0.36, 0.26], [0.36, 0.38], [0.2, 0.38], [0.12, 0.48], [0, 0.4], [-0.14, 0.48], [-0.2, 0.39], [-0.36, 0.38], [-0.36, 0.26], [-0.45, 0.14], [-0.37, -0.04], [-0.3, 0.14], [-0.16, 0.12], [-0.08, 0.2], [0.04, 0.13], [0.14, 0.21], [0.27, 0.13]],
    bun: [[0.38, 0], [0.37, 0.2], [0.24, 0.36], [0.12, 0.39], [0.14, 0.5], [0, 0.57], [-0.14, 0.5], [-0.12, 0.39], [-0.24, 0.36], [-0.37, 0.2], [-0.38, 0], [-0.26, 0.16], [0, 0.23], [0.26, 0.16]],
  };
  // soft corners: a closed Catmull-Rom through the points
  const round = (p) => new THREE.CatmullRomCurve3(p.map((q) => new THREE.Vector3(q[0], q[1], 0)), true, 'catmullrom', 0.28).getPoints(p.length * 8).slice(0, -1).map((v) => [v.x, v.y]);

  // character({ skin, coat, coatDark, belt, buttons, collar, stripe, hair, top, topColor, band, moustache, glasses, lashes, blush, legs, shoes, scale, wide })
  function character(o = {}) {
    o = { skin: '#F6E3CF', coat: '#6B7A45', legs: null, shoes: '#2A211B', top: 'messy', topColor: '#2B211C', scale: 1, wide: 1, ...o };
    const root = new THREE.Group(), body = new THREE.Group(), head = new THREE.Group();
    root.rotation.order = 'ZYX'; E.SET.add(root); root.add(body); root.scale.setScalar(o.scale);
    const bw = 0.52 * o.wide, bh = 0.72;
    const coat = part(coatShape(bw, bh), (c, X, Z, px) => {
      c.fillStyle = o.coat; c.fillRect(0, 0, 9999, 9999);
      if (o.stripe) { c.fillStyle = o.stripe; for (let z = -0.3; z < 0.3; z += 0.12) c.fillRect(0, Z(z + 0.05), 9999, 0.05 * px); }
      c.fillStyle = 'rgba(20,10,30,.20)'; c.beginPath(); c.moveTo(X(-bw), Z(0.4)); c.lineTo(X(-0.1), Z(0.4)); c.quadraticCurveTo(X(-0.2), Z(0), X(-0.08), Z(-0.4)); c.lineTo(X(-bw), Z(-0.4)); c.fill();
      c.strokeStyle = ink; c.lineWidth = 0.011 * px;
      if (o.buttons) { c.beginPath(); c.moveTo(X(0.05), Z(0.34)); c.lineTo(X(0.05), Z(-0.36)); c.stroke(); for (const z of [0.16, 0.04, -0.2]) { c.fillStyle = o.buttons; c.beginPath(); c.arc(X(0.095), Z(z), 0.02 * px, 0, TAU); c.fill(); c.stroke(); } }
      if (o.pocket) { c.strokeRect(X(-0.17), Z(0.12), 0.13 * px, 0.11 * px); c.beginPath(); c.moveTo(X(-0.17), Z(0.08)); c.lineTo(X(-0.04), Z(0.08)); c.stroke(); }
      if (o.apron) { c.fillStyle = o.apron; c.beginPath(); c.roundRect(X(-0.15), Z(0.14), 0.32 * px, 0.6 * px, 0.04 * px); c.fill(); c.stroke(); }
      if (o.belt) { c.fillStyle = o.belt; c.fillRect(0, Z(-0.06), 9999, 0.075 * px); c.strokeRect(-9, Z(-0.06), 9999, 0.075 * px); c.fillStyle = '#E3B84A'; c.fillRect(X(0.01), Z(-0.05), 0.09 * px, 0.055 * px); c.strokeRect(X(0.01), Z(-0.05), 0.09 * px, 0.055 * px); }
      if (o.collar) { c.fillStyle = o.collar; c.beginPath(); c.moveTo(X(-0.14), Z(0.34)); c.lineTo(X(0.05), Z(0.2)); c.lineTo(X(0.2), Z(0.34)); c.lineTo(X(0.2), Z(0.5)); c.lineTo(X(-0.14), Z(0.5)); c.fill(); c.stroke(); }
    }, 0);
    coat.mesh.position.z = 0.36 + bh / 2; body.add(coat.mesh);
    const skull = part(superEllipse(0.76, 0.72, 2.25), (c, X, Z, px, f) => {
      c.fillStyle = o.skin; c.fillRect(0, 0, 9999, 9999);
      c.fillStyle = 'rgba(60,20,50,.13)'; c.beginPath(); c.arc(X(0.09), Z(0.06), 0.42 * px, 0, TAU); c.rect(9999, 0, -9999, 9999); c.fill('evenodd');
      face(c, X, Z, px, o, f || {});
    }, -0.02);
    head.add(skull.mesh); head.position.z = 1.3; body.add(head);
    if (o.top && TOPS[o.top]) {
      const t = part(round(TOPS[o.top]), (c, X, Z, px) => {
        c.fillStyle = o.topColor; c.fillRect(0, 0, 9999, 9999); c.fillStyle = 'rgba(255,255,255,.13)'; c.beginPath(); c.ellipse(X(0.12), Z(0.36), 0.13 * px, 0.045 * px, 0.35, 0, TAU); c.fill();
        if (o.band) { c.strokeStyle = o.band; c.lineWidth = 0.055 * px; c.beginPath(); c.moveTo(X(-0.36), Z(0.235)); c.quadraticCurveTo(X(0), Z(0.19), X(0.36), Z(0.235)); c.stroke(); }
        if (o.top === 'straw') { c.strokeStyle = 'rgba(60,35,10,.45)'; c.lineWidth = 0.008 * px; for (let x = -0.6; x <= 0.6; x += 0.1) { c.beginPath(); c.moveTo(X(0), Z(0.54)); c.lineTo(X(x), Z(0.08)); c.stroke(); } }
      }, -0.03);
      head.add(t.mesh);
    }
    const legs = [-1, 1].map(() => limb(o.legs ? 0.075 : 0.012, o.legs, 0.012)), arms = [limb(0.07, o.sleeve || o.coat, 0.016), limb(0.07, o.sleeve || o.coat, -0.03)];
    const feet = [-1, 1].map((s, i) => part(superEllipse(0.2, 0.1, 2.2, 32), (c) => { c.fillStyle = o.shoes; c.fillRect(0, 0, 999, 999); }, 0.008 - i * 0.004).mesh);
    const hands = [0.008, -0.036].map((y) => part(superEllipse(0.115, 0.115, 2, 32), (c) => { c.fillStyle = o.skin; c.fillRect(0, 0, 999, 999); }, y, 0.017).mesh);
    root.add(...legs, ...feet); body.add(...arms, ...hands);
    const cache = new Map();
    // apply(pose, camPos): one still pose. x y z place it; dir 1 faces right, -1 left; handL/handR are [x, z] in the body.
    function apply(p, cam) {
      const q = { x: 0, y: 0, z: 0, dir: 1, lean: 0, squash: 0, hop: 0, tilt: 0, nod: 0, look: [0, 0], expr: 'calm', blink: 0, handL: [-0.3, 0.62], handR: [0.3, 0.62], stride: 0, phase: 0, ...p };
      const d = q.dir < 0 ? -1 : 1;
      root.position.set(q.x, q.y, q.z);
      if (cam) root.rotation.z = Math.max(-0.7, Math.min(0.7, Math.atan2(cam[0] - q.x, q.y - cam[1]) * 0.85));     // turn towards the lens
      body.scale.set(d * (1 + q.squash * 0.5), 1, 1 - q.squash);
      const swing = Math.sin(q.phase), up = Math.abs(Math.cos(q.phase)) * 0.05 * Math.min(1, q.stride * 5);
      body.position.z = q.hop + up; body.rotation.y = q.lean * d;
      head.rotation.y = q.tilt; head.position.x = q.nod * 0.05; head.position.z = 1.3 + q.nod * 0.03;
      [-1, 1].forEach((s, i) => {
        const w = i ? swing : -swing, lift = Math.max(0, Math.cos(q.phase) * (i ? 1 : -1)) * 0.1 * Math.min(1, q.stride * 5);
        const fx = s * 0.1 + d * w * q.stride, fz = 0.05 + lift + q.hop * 0.75;
        legs[i].set([s * 0.09, 0.42 + q.hop + up - q.squash * 0.3], [fx, fz], [d * 0.03 * (lift > 0 ? 2 : 1), 0]);
        feet[i].position.x = fx + d * 0.04; feet[i].position.z = fz; feet[i].rotation.y = -d * lift * 2;
      });
      [q.handL, q.handR].forEach((h, i) => {
        const s = i ? 1 : -1, a = [s * bw * 0.33, 0.93], w = q.stride ? (i ? -swing : swing) * q.stride * 0.6 : 0, b = [h[0] + w, h[1]];
        const len = Math.hypot(b[0] - a[0], b[1] - a[1]), slack = Math.max(0, 0.46 - len) * 0.9 + 0.03;
        arms[i].set(a, b, [s * slack, -slack * 0.5]); hands[i].position.x = b[0]; hands[i].position.z = b[1];
      });
      const f = { expr: q.expr, blink: q.blink ? 1 : 0, lx: Math.round(q.look[0] * 4) / 4, lz: Math.round(q.look[1] * 4) / 4 }, key = JSON.stringify(f);
      if (!cache.has(key)) cache.set(key, skull.draw(f));
      if (skull.mesh.material.map !== cache.get(key)) { skull.mesh.material.map = skull.mesh.material.emissiveMap = cache.get(key); skull.mesh.material.needsUpdate = true; }
    }
    // hold(mesh or group, 'L' | 'R'): puts a prop in a hand
    const hold = (obj, side = 'R') => { hands[side === 'R' ? 1 : 0].add(obj); obj.position.y -= 0.006; return obj; };
    return { root, body, head, hands, apply, hold, options: o };
  }

  // actor(character, { seed }): keyframes. key(frame, { any pose fields }) changes only the fields it names.
  // walk(f0, f1, [x, y], [x, y]) moves with steps. Breathing and blinking are automatic and repeatable.
  function actor(ch, { seed = 1 } = {}) {
    const K = {}, walks = [], HOLD = new Set(['expr', 'dir']);
    const tr = {}, api = {
      key(f, o) { for (const k in o) (K[k] ||= []).push([f, o[k]]); return api; },
      walk(f0, f1, a, b, { step = 6, stride = 0.2 } = {}) {
        walks.push({ f0, f1, step, stride });
        api.key(f0, { x: a[0], y: a[1], dir: b[0] < a[0] ? -1 : 1 }); return api.key(f1, { x: b[0], y: b[1] });
      },
      pose(f) {
        const p = {};
        for (const k in K) {
          if (HOLD.has(k)) { p[k] = K[k][0][1]; for (const [g, v] of K[k].slice().sort((a, b) => a[0] - b[0])) if (g <= f + 1e-6) p[k] = v; continue; }
          tr[k] ||= track(K[k]); const v = at(tr[k], f); p[k] = Array.isArray(K[k][0][1]) ? Array.from(v) : (Array.isArray(v) ? v[0] : v);
        }
        const w = walks.find((g) => f >= g.f0 && f <= g.f1);
        if (w) { const e = Math.min(1, (f - w.f0) / 5, (w.f1 - f) / 5); p.stride = w.stride * Math.max(0, e); p.phase = ((f - w.f0) / w.step) * Math.PI; }
        p.squash = (p.squash || 0) + Math.sin(f * 0.07 + seed * 1.7) * 0.008;
        p.blink = p.blink || ((f + seed * 37) % (83 + (seed * 13) % 30)) < 4 ? 1 : 0;
        return p;
      },
      apply(f, cam) { ch.apply(api.pose(f), cam); return api; },
    };
    return api;
  }
  // prop(points, paint): a flat ink-outlined prop (sign, tool, fish, coin) to hold or stand in the set
  const prop = (points, paint, line) => part(round(points), paint, 0, line).mesh;
  return { character, actor, prop, part, FACES, TOPS };
}
