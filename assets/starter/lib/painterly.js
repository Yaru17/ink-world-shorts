// painterly.js: makes plain set materials look hand-painted. Large soft colour drift, brush-like mottling, worn edges
// near the ground and a light-to-dark wash, computed in world space so nothing repeats. Ink characters are skipped.
// Call paintSet(E) after the set exists and before createCinematic(). paintSet(E, { strength: 0 }) switches it off.
import { num } from './engine.js';

const NOISE = `
float pH(vec3 p){ p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float pN(vec3 x){ vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(pH(i), pH(i + vec3(1,0,0)), f.x), mix(pH(i + vec3(0,1,0)), pH(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(pH(i + vec3(0,0,1)), pH(i + vec3(1,0,1)), f.x), mix(pH(i + vec3(0,1,1)), pH(i + vec3(1,1,1)), f.x), f.y), f.z); }
float pF(vec3 p){ return 0.55 * pN(p) + 0.3 * pN(p * 2.1 + 7.0) + 0.15 * pN(p * 4.3 + 3.0); }`;

export function paintSet(E, { strength = 1, grime = 1, warm = [1.10, 1.02, 0.86], cool = [0.84, 0.92, 1.10] } = {}) {
  const k = num('paint', strength); if (!k) return 0;
  const seen = new Set(), v = (a) => `vec3(${a.map((x) => x.toFixed(3)).join(',')})`;
  E.SET.traverse((m) => { for (const mat of m.material ? [].concat(m.material) : []) {
    if (seen.has(mat) || !mat.isMeshStandardMaterial || mat.userData.ink || mat.transparent || mat.emissiveIntensity > 0.9 && mat.emissive.getHex()) continue;
    seen.add(mat);
    const before = mat.onBeforeCompile;
    mat.onBeforeCompile = (s, r) => {
      before.call(mat, s, r);
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vPaint;')
        .replace('#include <project_vertex>', '#include <project_vertex>\nvPaint = (modelMatrix * vec4(transformed, 1.0)).xyz;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vPaint;' + NOISE)
        .replace('#include <map_fragment>', `#include <map_fragment>
          { float big = pF(vPaint * 0.8), mid = pF(vPaint * vec3(3.2, 1.5, 3.2)), dab = pN(vPaint * vec3(16.0, 5.0, 16.0));
            vec3 paint = mix(${v(cool)}, ${v(warm)}, smoothstep(0.3, 0.7, big));                 // warm / cool drift
            paint *= 0.80 + 0.34 * smoothstep(0.25, 0.75, mid) + 0.09 * (dab - 0.5);              // brush mottling
            float low = exp(-max(vPaint.y, 0.0) * 2.6) * step(0.03, vPaint.y);
            paint *= 1.0 - ${(0.38 * grime).toFixed(3)} * low * (0.5 + mid);                      // wear at the foot of walls
            diffuseColor.rgb *= mix(vec3(1.0), paint, ${k.toFixed(3)}); }`);
    };
    mat.customProgramCacheKey = () => 'paint' + k + grime + warm + cool;
    mat.needsUpdate = true;
  } });
  return seen.size;
}
