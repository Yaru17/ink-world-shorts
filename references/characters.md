# Characters (`lib/cutout.js`)

```js
const CK = createCutoutKit(E);                 // { selfLight: 0.42 } = how much they glow on their own; raise it at night
const maya = CK.character({ skin: '#EFC9A2', coat: '#2E7D6B', top: 'bun', topColor: '#35211B', lashes: true, scale: 0.95 });
const M = CK.actor(maya, { seed: 3 })          // give everyone another seed, or they blink together
  .walk(1, 50, [-2.6, 1.0], [-0.5, 1.1], { step: 7, stride: 0.2 })
  .key(1, { expr: 'happy', handR: [0.32, 0.64] }).key(60, { handR: [0.5, 1.05], expr: 'talk' });
// in setFrame(f), after the camera: M.apply(f, [camX, camY, camZ])   (they turn towards the lens by themselves)
```

A character is about 1.7 m tall at scale 1: head 0.74 m, coat 0.72 m, legs 0.4 m. Children 0.7 to 0.8, adults 0.95 to 1.1.

| Option | Values |
|---|---|
| `skin`, `coat`, `sleeve`, `shoes` | colours |
| `top` + `topColor`, `band` | hair `messy`, `bun`; hats `cap`, `beret`, `brim`, `straw`; `null` = bald |
| `belt`, `buttons`, `collar`, `stripe`, `pocket: true`, `apron` | clothing details, by colour |
| `moustache`, `glasses: true`, `lashes: true`, `blush`, `brow` | face details |
| `legs` | a colour for trousers; leave it out for stick legs |
| `wide` | 0.85 thin to 1.35 stout |

Pose fields for `key()`: `x y z`, `dir` (1 right, -1 left), `handL` / `handR` as `[x, z]` from the body's centre line (rest
is `[±0.3, 0.62]`, forward is +x whichever way they face), `look [x, z]` from -1 to 1, `expr`, `lean`, `tilt` (head),
`nod`, `hop`, `squash`, `blink`. A key changes only the fields it names, and each field moves smoothly between its own
keys: **repeat the old value just before a move**, or it drifts from the previous key.

Expressions: `calm happy smug worried shocked angry laugh sad talk tired`. Add one as a line in `FACES`
(`CK.FACES.proud = { lid: .2, brow: [.03, .1], mouth: 'smile' }`), a hat or hairdo as an outline in `CK.TOPS`
(points in metres round the head's centre, clockwise or not; the head is 0.76 x 0.72).

Props: `CK.prop(points, paint, lineWidth)` makes a flat inked object; `maya.hold(prop, 'R')` puts it in her hand. Objects
the story turns on should be 3D set pieces instead, so they catch the light.

Design each cast for its story: a different silhouette, colour and hat per person. Do not reuse the demo's people.
