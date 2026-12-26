---
name: ink-world-shorts
description: Makes vertical story shorts with flat, ink-outlined 2D cutout characters inside a detailed, sunlit 3D world, built fully in code. Use for paradox, history and "did you know" shorts in that look. Not for Roblox or blocky characters.
---

# Ink World Shorts

Flat paper people with thick ink outlines, big heads, stick legs and simple faces, inside a real 3D set with sun,
shadows and background blur. The contrast is the look. Everything is code (three.js in a headless browser, ffmpeg), so
it renders on Claude's side: no Roblox, no Studio, no drawing, no AI video generator, no credits.

**Which skill:** this one builds the picture. `animated-shorts` holds the longer directing rules (script formula, shot
vocabulary, continuity bible): use it with this one when it is installed. Blocky characters belong to the Roblox skills.

## Flow

| # | Step | Stop for the user |
|---|---|---|
| 1 | Idea and script (rules below), as its own document | yes |
| 2 | Shot list on the script's clauses | yes, together with 3 |
| 3 | **Look frames**: 3 stills (wide, two-shot, close-up) with the real cast and set | yes |
| 4 | The user makes the voice-over in their own tool (Fish Audio, ElevenLabs...) and sends the file | the audio |
| 5 | Word timings, animation, sound, captions; stills of every shot, looked at and fixed | |
| 6 | Render, check, deliver MP4 + cover frame | |

Do not animate before the audio exists: every cut and action sits on a word. For a silent look test, invent timings.

## Script

Read `references/story.md`: three story shapes, line rules, facts, title and cover. In short: open on somebody doing
something that sounds wrong, hold back the reason, pay it off at about 75%, end on a callback. Original stories only.

## Set up a film

```bash
cp -r <skill>/assets/starter <project>/three          # demo.js is a complete 5 s example: read it first
python3 <skill>/assets/scripts/stills.py <project> film.js 25,90,135 out/still     # JPEG stills, ~3 s each on a CPU
python3 <skill>/assets/scripts/word_times.py audio/vo.mp3 --out audio/words.json   # pip install openai-whisper
python3 <skill>/assets/scripts/soundtrack.py sound.json --out audio/soundtrack.wav
python3 <skill>/assets/scripts/render.py <project>/three --scene film.js           # frames + sound + captions -> MP4
```
Needs Chrome or Chromium, Python with numpy and Pillow, ffmpeg; `stills.py` also needs playwright. Write the film in
`<project>/three/film.js`. Order inside the file: engine, sky, set, cast, keys, lights, camera, `paintSet(E)`,
`inkWorld(E)`, `createCinematic(E, { sky })`, `E.start(...)`.

Long renders on a CPU take minutes: render in frame ranges (`--frames 1-300`, `--keep-frames`) and tell the user first.

## References (read when you reach that step)

- `references/story.md`: story shapes, script rules, title and cover
- `references/characters.md`: cast options, poses, expressions, props, adding hats or faces
- `references/animation.md`: timing, acting, camera, shot rhythm
- `references/sets-and-lighting.md`: buildings, painted textures, ink lines, sky, light
- `references/sound.md`, `references/render.md`: mix, captions, preview, MP4, troubleshooting

## Look rules

- **Characters stay flat, the world stays 3D.** Never shade a character like a ball, or leave the set without its thin black lines.
- Big head, small body, thin black legs, tiny feet. Readable by hat, hair and coat colour alone.
- One clear colour per character, away from the wall behind them.
- Warm low sun, long soft shadows, blue sky. Night: deep blue with one warm lamp near the face.
- Three layers in every frame: something close, the cast, a street or room behind. No empty ground, no bare walls.
- The camera always drifts slowly. No fast swings and no flashing: they hurt viewers' eyes.
- Captions: 1 to 2 words, white with a black outline, in the lower third and never on a face.

## Check before delivering

Look at the first, middle and last still of every shot: whole head in frame, feet on the ground, nobody hidden behind a
pole, hands not inside tables, props in the hand, captions clear of faces. Then watch the MP4 at the cuts. Say plainly
what was checked by eye and that nobody has listened to the sound.

## Credits

Created by Yaru. Built on MIT-licensed work by Bang Tutorial and Mr omi: see `CREDITS.md` and `licenses/`, and keep them
when sharing.
