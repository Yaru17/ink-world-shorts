// codetex.js: textures for sets, drawn with Canvas2D. No image files, no image model.
// Every function returns a <canvas>, used as a THREE.CanvasTexture (sRGB). Every argument is optional.
// Slot sizes: shirt front/back 1024x1024, sleeve and leg 512x1024 (upright, v = up), face sheet 4x2 cells
// (cell 0.884 wide : 1 high), walls and floors 1024x1024 tiling without seams.

// ---------------------------------------------------------------- helpers
export function rng(seed = 1) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
function mk(w, h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return [c, c.getContext('2d')];
}
function rgb(hex) {
  const h = hex.replace('#', '');
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
}
// k > 0 lightens toward white, k < 0 darkens
export function shade(hex, k) {
  const f = (v) => Math.round(k >= 0 ? v + (255 - v) * k : v * (1 + k));
  const [r, g, b] = rgb(hex);
  return `rgb(${f(r)},${f(g)},${f(b)})`;
}
function mix(h1, h2, t) {
  const a = rgb(h1), b = rgb(h2);
  return '#' + a.map((v, i) => Math.round(v + (b[i] - v) * t).toString(16).padStart(2, '0')).join('');
}
function grain(ctx, w, h, amt, seed) {          // fine per-pixel noise (fabric weave, wood pores)
  const img = ctx.getImageData(0, 0, w, h), d = img.data, r = rng(seed);
  for (let i = 0; i < d.length; i += 4) {
    if (d[i + 3] === 0) continue;
    const n = (r() - 0.5) * amt;
    d[i] += n; d[i + 1] += n; d[i + 2] += n;
  }
  ctx.putImageData(img, 0, 0);
}
function band(ctx, x0, y0, x1, y1, w, h, color) { // soft gradient band (cloth folds, light)
  const g = ctx.createLinearGradient(x0, y0, x1, y1);
  g.addColorStop(0, 'rgba(0,0,0,0)');
  g.addColorStop(0.5, color);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
}
function vignette(ctx, w, h, a) {
  const v = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.3, w / 2, h / 2, Math.max(w, h) * 0.75);
  v.addColorStop(0, 'rgba(0,0,0,0)');
  v.addColorStop(1, `rgba(0,0,0,${a})`);
  ctx.fillStyle = v;
  ctx.fillRect(0, 0, w, h);
}
function stroke(ctx, color, width, fn, dash) {
  ctx.save();
  ctx.strokeStyle = color; ctx.lineWidth = width; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  if (dash) ctx.setLineDash(dash);
  ctx.beginPath(); fn(ctx); ctx.stroke();
  ctx.restore();
}
function fill(ctx, color, fn) { ctx.fillStyle = color; ctx.beginPath(); fn(ctx); ctx.fill(); }

// ---------------------------------------------------------------- base fabric
function fabric(ctx, w, h, color, seed, { folds = 6, wrinkles = 0, vig = 0.16, foldAlpha = 0.065 } = {}) {
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, w, h);
  const r = rng(seed);
  for (let i = 0; i < folds; i++) {             // vertical folds
    const x = r() * w, bw = w * (0.06 + r() * 0.14);
    band(ctx, x - bw, 0, x + bw, 0, w, h, r() < 0.55 ? `rgba(0,0,0,${foldAlpha})` : `rgba(255,255,255,${foldAlpha * 0.9})`);
  }
  for (let i = 0; i < wrinkles; i++) {          // horizontal wrinkles
    const y = r() * h, bh = h * (0.015 + r() * 0.03);
    band(ctx, 0, y - bh, 0, y + bh, w, h, r() < 0.6 ? 'rgba(0,0,0,0.08)' : 'rgba(255,255,255,0.07)');
  }
  vignette(ctx, w, h, vig);
  grain(ctx, w, h, 9, seed + 7);
}
function ribbing(ctx, x, y, w, h, color, unit) {  // rib knit: hems, cuffs
  ctx.fillStyle = shade(color, -0.1);
  ctx.fillRect(x, y, w, h);
  ctx.save();
  ctx.strokeStyle = 'rgba(0,0,0,0.13)';
  ctx.lineWidth = Math.max(1, unit * 0.004);
  for (let i = x + unit * 0.012; i < x + w; i += unit * 0.016) { ctx.beginPath(); ctx.moveTo(i, y); ctx.lineTo(i, y + h); ctx.stroke(); }
  ctx.restore();
  stroke(ctx, 'rgba(0,0,0,0.25)', unit * 0.006, (c) => { c.moveTo(x, y); c.lineTo(x + w, y); });
  stroke(ctx, 'rgba(255,255,255,0.18)', unit * 0.004, (c) => { c.moveTo(x, y + unit * 0.006); c.lineTo(x + w, y + unit * 0.006); });
}

// ---------------------------------------------------------------- chest patches (badges)
function patch(x, kind, bx, by, br, bg, rim) {
  fill(x, bg, (p) => p.arc(bx, by, br, 0, Math.PI * 2));
  stroke(x, rim, br * 0.16, (p) => p.arc(bx, by, br, 0, Math.PI * 2));
  x.save(); x.translate(bx, by); x.scale(br, br);
  const white = '#FFFFFF';
  if (kind === 'bolt') fill(x, white, (p) => { p.moveTo(0.13, -0.67); p.lineTo(-0.33, 0.1); p.lineTo(-0.03, 0.1); p.lineTo(-0.16, 0.67); p.lineTo(0.35, -0.13); p.lineTo(0.03, -0.13); p.closePath(); });
  if (kind === 'star') fill(x, white, (p) => { for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, rr = i % 2 ? 0.27 : 0.62; p.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); } p.closePath(); });
  if (kind === 'heart') fill(x, white, (p) => { p.moveTo(0, 0.55); p.bezierCurveTo(-0.75, 0.05, -0.45, -0.65, 0, -0.25); p.bezierCurveTo(0.45, -0.65, 0.75, 0.05, 0, 0.55); });
  if (kind === 'paw') { fill(x, white, (p) => p.ellipse(0, 0.2, 0.32, 0.26, 0, 0, 7));
    for (const [px, py] of [[-0.36, -0.18], [-0.12, -0.42], [0.12, -0.42], [0.36, -0.18]]) fill(x, white, (p) => p.arc(px, py, 0.12, 0, 7)); }
  if (kind === 'smile') { stroke(x, white, 0.11, (p) => p.arc(0, 0, 0.5, 0, 7));
    for (const sx of [-0.18, 0.18]) fill(x, white, (p) => p.arc(sx, -0.12, 0.08, 0, 7));
    stroke(x, white, 0.1, (p) => p.arc(0, 0.02, 0.27, 0.2 * Math.PI, 0.8 * Math.PI)); }
  x.restore();
}




export function tiles({ base = '#94EAB0', grout = '#DDF8E6', size = 1024, n = 6, seed = 32 } = {}) {
  const [c, x] = mk(size, size), r = rng(seed), s = size / n, gw = size * 0.012;
  x.fillStyle = grout; x.fillRect(0, 0, size, size);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const x0 = i * s + gw / 2, y0 = j * s + gw / 2, t = s - gw;
    x.fillStyle = shade(base, (r() - 0.5) * 0.08);
    x.fillRect(x0, y0, t, t);
    const g = x.createLinearGradient(x0, y0, x0 + t, y0 + t);
    g.addColorStop(0, 'rgba(255,255,255,0.28)'); g.addColorStop(0.35, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(0,0,0,0.08)');
    x.fillStyle = g; x.fillRect(x0, y0, t, t);
    x.strokeStyle = 'rgba(0,0,0,0.08)'; x.lineWidth = 2; x.strokeRect(x0 + 1, y0 + 1, t - 2, t - 2);
  }
  grain(x, size, size, 5, seed);
  return c;
}
export function woodPlanks({ light = '#EFA445', dark = '#D4822A', gap = '#7A4515', size = 1024, rows = 8, seed = 33 } = {}) {
  const [c, x] = mk(size, size), r = rng(seed), ph = size / rows;
  x.fillStyle = gap; x.fillRect(0, 0, size, size);
  for (let j = 0; j < rows; j++) {
    let x0 = -r() * size * 0.5;
    while (x0 < size) {
      const len = size * (0.32 + r() * 0.4), col = mix(dark, light, r());
      for (const dx of [0, size]) {                              // wraps left-right
        const px = x0 - dx, py = j * ph + 2, pw = len - 4, phh = ph - 4;
        if (px + pw < 0 || px > size) continue;
        x.fillStyle = col; x.fillRect(px, py, pw, phh);
        const g = x.createLinearGradient(0, py, 0, py + phh);
        g.addColorStop(0, 'rgba(255,255,255,0.10)'); g.addColorStop(1, 'rgba(0,0,0,0.10)');
        x.fillStyle = g; x.fillRect(px, py, pw, phh);
        x.save(); x.beginPath(); x.rect(px, py, pw, phh); x.clip();
        const rr = rng((seed * 131 + j * 17 + Math.round(x0)) >>> 0);
        for (let k = 0; k < 9; k++) {                            // grain lines
          const gy = py + rr() * phh, amp = phh * (0.02 + rr() * 0.05), wl = size * (0.15 + rr() * 0.25), ph0 = rr() * 6.28;
          x.strokeStyle = `rgba(80,40,10,${0.10 + rr() * 0.12})`; x.lineWidth = 1 + rr() * 2;
          x.beginPath();
          for (let t = 0; t <= pw; t += 8) x.lineTo(px + t, gy + Math.sin(ph0 + t / wl * 6.28) * amp);
          x.stroke();
        }
        if (rr() < 0.25) { const kx = px + rr() * pw, ky = py + phh * (0.3 + rr() * 0.4);
          stroke(x, 'rgba(90,45,12,0.45)', 3, (p) => p.ellipse(kx, ky, phh * 0.12, phh * 0.07, 0, 0, Math.PI * 2)); }
        x.restore();
      }
      x0 += len;
    }
  }
  grain(x, size, size, 8, seed);
  return c;
}
export function bricks({ brick = '#9A4129', mortar = '#BBAE9E', size = 1024, rows = 16, cols = 6, seed = 35 } = {}) {
  const [c, x] = mk(size, size), r = rng(seed), bh = size / rows, bw = size / cols, m = size * 0.008;
  x.fillStyle = mortar; x.fillRect(0, 0, size, size);
  const tone = Array.from({ length: rows * cols }, () => (r() - 0.5) * 0.3);
  for (let j = 0; j < rows; j++) for (let i = -1; i <= cols; i++) {
    const x0 = i * bw + (j % 2) * bw / 2, y0 = j * bh;
    x.fillStyle = shade(brick, tone[j * cols + ((i % cols) + cols) % cols]);   // same brick on both edges: no seam
    x.fillRect(x0 + m / 2, y0 + m / 2, bw - m, bh - m);
    const g = x.createLinearGradient(0, y0, 0, y0 + bh);
    g.addColorStop(0, 'rgba(255,255,255,0.08)'); g.addColorStop(1, 'rgba(0,0,0,0.16)');
    x.fillStyle = g; x.fillRect(x0 + m / 2, y0 + m / 2, bw - m, bh - m);
  }
  grain(x, size, size, 18, seed);
  return c;
}

// ---------------------------------------------------------------- building surfaces (tile without seams)
// Clapboard / lap siding: horizontal boards with a shadow line under each.
export function siding({ color = '#E9D6B4', rows = 14, size = 1024, seed = 36 } = {}) {
  const [c, x] = mk(size, size), r = rng(seed), bh = size / rows;
  for (let j = 0; j < rows; j++) {
    const y0 = j * bh;
    x.fillStyle = shade(color, (r() - 0.5) * 0.06); x.fillRect(0, y0, size, bh);
    const g = x.createLinearGradient(0, y0, 0, y0 + bh);
    g.addColorStop(0, 'rgba(255,255,255,0.10)'); g.addColorStop(0.75, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,0.22)');
    x.fillStyle = g; x.fillRect(0, y0, size, bh);
    x.fillStyle = 'rgba(0,0,0,0.28)'; x.fillRect(0, y0 + bh - size * 0.004, size, size * 0.004);
  }
  grain(x, size, size, 10, seed);
  return c;
}
// Roof shingles: staggered rows of slightly uneven tabs.
export function shingles({ color = '#5B6B7A', rows = 12, cols = 8, size = 1024, seed = 37 } = {}) {
  const [c, x] = mk(size, size), r = rng(seed), bh = size / rows, bw = size / cols;
  x.fillStyle = shade(color, -0.35); x.fillRect(0, 0, size, size);
  const tone = Array.from({ length: rows * cols }, () => (r() - 0.5) * 0.22);
  for (let j = 0; j < rows; j++) for (let i = -1; i <= cols; i++) {
    const x0 = i * bw + (j % 2) * bw / 2, y0 = j * bh;
    x.fillStyle = shade(color, tone[j * cols + ((i % cols) + cols) % cols]);
    x.fillRect(x0 + 2, y0, bw - 4, bh - 3);
    x.fillStyle = 'rgba(0,0,0,0.25)'; x.fillRect(x0 + 2, y0 + bh - 7, bw - 4, 4);
  }
  grain(x, size, size, 14, seed);
  return c;
}
// Clay roof tiles: rows of rounded tiles (warm towns, shophouses).
export function roofTiles({ color = '#C4622D', rows = 10, cols = 9, size = 1024, seed = 38 } = {}) {
  const [c, x] = mk(size, size), r = rng(seed), bh = size / rows, bw = size / cols;
  x.fillStyle = shade(color, -0.4); x.fillRect(0, 0, size, size);
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    const x0 = i * bw, y0 = j * bh, tone = (r() - 0.5) * 0.18;
    const g = x.createLinearGradient(x0, 0, x0 + bw, 0);
    g.addColorStop(0, shade(color, tone - 0.25)); g.addColorStop(0.45, shade(color, tone + 0.18)); g.addColorStop(1, shade(color, tone - 0.3));
    x.fillStyle = g; x.beginPath(); x.roundRect(x0 + 3, y0, bw - 6, bh - 2, [0, 0, bw / 2.2, bw / 2.2]); x.fill();
  }
  grain(x, size, size, 12, seed);
  return c;
}

// ---------------------------------------------------------------- signs and screen graphics
// A rule poster for the town: a number badge, a pictogram (optionally crossed out) and 1-3 lines of text.
// icon: 'walk' | 'run' | 'talk' | 'sleep' | 'eye' | 'none';  ban: draw the red circle-and-slash over the icon.
export function sign({ number = '1', text = 'NO RUNNING', icon = 'run', ban = true, bg = '#FFF6DF', ink = '#1E1E24',
  accent = '#E03A3A', w = 512, h = 768, seed = 41 } = {}) {
  const [c, x] = mk(w, h);
  x.fillStyle = bg; x.fillRect(0, 0, w, h);
  const r = rng(seed);
  for (let i = 0; i < 6; i++) band(x, 0, r() * h, 0, r() * h + h * 0.1, w, h, 'rgba(120,90,40,0.05)');   // old paper
  stroke(x, ink, w * 0.035, (p) => p.rect(w * 0.04, w * 0.04, w * 0.92, h - w * 0.08));
  if (number) {                                                           // number badge, top left
    fill(x, accent, (p) => p.arc(w * 0.2, w * 0.2, w * 0.12, 0, 7));
    x.fillStyle = '#FFFFFF'; x.font = `900 ${Math.round(w * 0.15)}px Impact, "Arial Black", sans-serif`;
    x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(String(number), w * 0.2, w * 0.21);
  }
  const cx = w / 2, cy = h * 0.42, R = w * 0.28;
  x.save(); x.translate(cx, cy); x.lineCap = 'round'; x.lineJoin = 'round';
  const fig = (pose) => {                                                 // a pictogram person, stick style
    x.strokeStyle = ink; x.fillStyle = ink; x.lineWidth = R * 0.16;
    fill(x, ink, (p) => p.arc(pose.head[0] * R, pose.head[1] * R, R * 0.14, 0, 7));
    x.beginPath();
    for (const seg of pose.lines) { x.moveTo(seg[0] * R, seg[1] * R); for (let k = 2; k < seg.length; k += 2) x.lineTo(seg[k] * R, seg[k + 1] * R); }
    x.stroke();
  };
  const P = {
    walk: { head: [0.05, -0.62], lines: [[0.02, -0.45, -0.02, 0.05, -0.25, 0.55], [-0.02, 0.05, 0.2, 0.55], [0.0, -0.35, -0.25, -0.05], [0.0, -0.35, 0.25, -0.1]] },
    run: { head: [0.18, -0.6], lines: [[0.12, -0.43, -0.05, 0.02, -0.45, 0.3], [-0.05, 0.02, 0.3, 0.2, 0.2, 0.55], [0.08, -0.33, -0.3, -0.25], [0.08, -0.33, 0.42, -0.2]] },
    talk: { head: [-0.15, -0.35], lines: [[-0.15, -0.18, -0.15, 0.45], [-0.15, -0.05, -0.45, 0.2], [-0.15, -0.05, 0.1, 0.2]] },
    sleep: { head: [-0.5, 0.05], lines: [[-0.33, 0.1, 0.45, 0.1], [0.45, 0.1, 0.5, 0.3], [-0.6, 0.32, 0.6, 0.32]] },
  };
  if (icon === 'talk') {
    fig(P.talk);
    stroke(x, ink, R * 0.12, (p) => p.ellipse(R * 0.32, -R * 0.55, R * 0.3, R * 0.2, 0, 0, 7));
    fill(x, ink, (p) => { p.moveTo(R * 0.12, -R * 0.42); p.lineTo(R * 0.02, -R * 0.28); p.lineTo(R * 0.24, -R * 0.38); });
  } else if (icon === 'eye') {
    stroke(x, ink, R * 0.12, (p) => { p.moveTo(-R * 0.7, 0); p.quadraticCurveTo(0, -R * 0.6, R * 0.7, 0); p.quadraticCurveTo(0, R * 0.6, -R * 0.7, 0); });
    fill(x, ink, (p) => p.arc(0, 0, R * 0.22, 0, 7));
  } else if (P[icon]) fig(P[icon]);
  if (icon !== 'none' && ban) {
    x.strokeStyle = accent; x.lineWidth = R * 0.18;
    x.beginPath(); x.arc(0, 0, R * 1.02, 0, 7); x.stroke();
    x.beginPath(); x.moveTo(-R * 0.72, -R * 0.72); x.lineTo(R * 0.72, R * 0.72); x.stroke();
  }
  x.restore();
  const lines = String(text).toUpperCase().split('\n');
  const fs = Math.round(w * (lines.length > 2 ? 0.105 : 0.13));
  x.fillStyle = ink; x.font = `900 ${fs}px Impact, "Arial Black", sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle';
  lines.forEach((ln, i) => x.fillText(ln, w / 2, h * 0.76 + (i - (lines.length - 1) / 2) * fs * 1.08, w * 0.86));
  grain(x, w, h, 6, seed);
  return c;
}

