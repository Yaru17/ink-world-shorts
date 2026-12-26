# Timing, acting, camera

- 30 fps, frame 1 = 0.00 s. A word at `s` seconds is frame `round(s * 30) + 1`.
- Cut on the first word of a clause. Average shot 2 to 3 s; a joke or a reveal may hold 4 s.
- The action lands on its word; the other person reacts 6 to 10 frames later.

## Acting on flat characters

- Order: eyes, then head, then hand. Move `look` 3 to 4 frames before `tilt`, and `tilt` before the hand.
- Anticipate: a hop needs `squash: 0.06` for 4 frames before it, and again for 3 frames on landing.
- Hands do the talking. Point, hold the prop up, scratch the chin (`handR: [0.16, 1.02]`), arms wide, hand on hip (`[0.2, 0.6]`).
- Someone who is listening still acts: a slow blink, a look at the prop, a new expression when the point lands.
- Walk: `step` 6 brisk, 7 normal, 9 old or tired; `stride` 0.14 to 0.24. Speed is about `2 * stride * 30 / step` m/s, or
  the feet slide.

## Camera

`cameraCuts(E, [{ from: 1, keys: [[1, [px, py, pz, tx, ty, tz]], [55, [...]]] }, ...])`: position, then what it looks at.
The lens shows 1.0 m of height and 0.56 m of width for each metre of distance. So:

| Shot | Distance to the cast | Shows |
|---|---|---|
| Wide | 7 to 9 m | the place, 2 to 4 people |
| Two-shot | 4.5 to 5.5 m | two people about 1.5 m apart |
| Medium | 3 to 3.5 m | one person and the prop |
| Close-up | 2 to 2.5 m | head and shoulders |

Vertical video is narrow: stage people in depth (one nearer, one further) instead of side by side. Keep the camera low, at
1.1 to 1.4 m, looking slightly up, and push in 5 to 15% over a shot. Keep faces between 25% and 60% of the frame's height.
Keep the camera within about 40 degrees of the front: seen from the side, a flat character is a line.

## Numbers that make it feel right (30 fps)

| Thing | Value |
|---|---|
| Camera move | 18 to 40 frames, slow in and slow out; start it so the middle lands on the word |
| Bigger than half a frame, or over 40% zoom | cut instead of moving |
| Every hold | still creeps in, 0.15 to 0.35% a frame; about 0.6% on a punch line; at most 0.1% on groups |
| Impact | offset flips side every frame, gone in 7 frames; the push stops at the hit |
| Reaction or new face | 0 to 3 frames before its word, hidden under a blink |
| Hit or grab | 3 to 4 frames wind-up, held 6, one-frame strike on the word |
| Walk | 9 to 12 frames a step for normal people, body bob 3 to 7% of height, feet planted |
| Blink | every 0.5 to 2.3 s (automatic in `CK.actor`) |

- Change of place: dip through black for 6 to 10 frames each way. Same place: a plain cut.
- Whip pans at most once a film. No hand-held wobble.
- Nobody freezes: people in the background breathe, look around and shift too.
- The hero's object belongs in the middle third, never within 20% of the side edges.
- Sound-off test: with no audio, each shot should still say what happens, and none should give away the next line.
