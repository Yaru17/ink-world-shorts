// anim.js: keyframe tracks and camera cuts.

// track([[frame, value | [values]], ...], mode): 'bezier' (default), 'linear' or 'constant' (holds; expressions).
// 'bezier' is Blender's auto-clamped Bezier, approximated with cubic Hermite: slopes from the neighbours, flat at
// the ends and at every local peak or dip (no overshoot).
export function track(keys, mode = 'bezier') {
  const map = new Map();
  for (const [f, v] of keys) map.set(f, Array.isArray(v) ? v.slice() : [v]);
  const F = [...map.keys()].sort((a, b) => a - b), V = F.map((f) => map.get(f)), dim = V[0].length;
  const M = V.map(() => new Array(dim).fill(0));
  if (mode === 'bezier') for (let i = 1; i < F.length - 1; i++) for (let c = 0; c < dim; c++) {
    const a = V[i - 1][c], b = V[i][c], d = V[i + 1][c];
    M[i][c] = (b >= a && b >= d) || (b <= a && b <= d) ? 0 : (d - a) / (F[i + 1] - F[i - 1]);
  }
  return { F, V, M, dim, mode };
}
// at(track, frame): the value at any (fractional) frame
export function at(tr, f) {
  const { F, V, M, dim, mode } = tr, n = F.length;
  if (f <= F[0]) return dim === 1 ? V[0][0] : V[0].slice();
  if (f >= F[n - 1]) return dim === 1 ? V[n - 1][0] : V[n - 1].slice();
  let i = 0;
  while (f >= F[i + 1]) i++;
  const h = F[i + 1] - F[i], t = (f - F[i]) / h, t2 = t * t, t3 = t2 * t, out = [];
  for (let c = 0; c < dim; c++) {
    const p0 = V[i][c], p1 = V[i + 1][c];
    if (mode === 'constant') out.push(p0);
    else if (mode === 'linear') out.push(p0 + (p1 - p0) * t);
    else out.push((2 * t3 - 3 * t2 + 1) * p0 + (t3 - 2 * t2 + t) * M[i][c] * h + (-2 * t3 + 3 * t2) * p1 + (t3 - t2) * M[i + 1][c] * h);
  }
  return dim === 1 ? out[0] : out;
}

// Camera cuts: shots = [{ from, keys: [[frame, [px, py, pz, tx, ty, tz]], ...], roll?, whipIn?, whipOut?, whipDir? }, ...]
// in frame order. The shot whose `from` is the last one <= f is live: a hard cut happens at each `from`.
// Whip pan between two shots: whipOut: 4 on the shot that ends (the camera snaps sideways faster and faster),
// whipIn: 4 on the next one (it arrives from the other side and settles); whipDir 1 = pan left, -1 = right.
// The MP4's motion blur turns the snap into a streak; use it for a change of place, not inside one scene.
export function cameraCuts(engine, shots) {
  const tr = shots.map((s, i) => ({ ...s, t: track(s.keys), rollT: s.roll ? track(s.roll) : null,
                                    end: i + 1 < shots.length ? shots[i + 1].from : Infinity }));
  const SWING = 1.25;                                               // radians at the cut
  const fn = (f) => {
    let s = tr[0];
    for (const x of tr) if (f >= x.from) s = x;
    const dir = s.whipDir ?? 1;
    let pan = 0;
    if (s.whipOut && f > s.end - s.whipOut) pan += dir * SWING * Math.pow((f - (s.end - s.whipOut)) / s.whipOut, 2);
    if (s.whipIn && f < s.from + s.whipIn) pan -= dir * SWING * Math.pow(1 - (f - s.from) / s.whipIn, 2);
    const c = at(s.t, f);
    engine.aim(c.slice(0, 3), c.slice(3, 6), s.rollT ? at(s.rollT, f) : 0, pan);
  };
  // true on whip-pan frames: E.setBlur((f) => cam.whipping(f) ? 16 : null) gives them a smooth streak
  fn.whipping = (f) => tr.some((s) => (s.whipOut && f > s.end - s.whipOut - 1 && f < s.end) || (s.whipIn && f >= s.from && f < s.from + s.whipIn));
  return fn;
}
