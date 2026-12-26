# Ink World Shorts

**Created by Yaru**

A Claude skill that makes vertical story shorts with flat, ink-outlined characters inside a painted 3D world. Everything is
built in code: no drawing, no AI video generator, no paid tools.

![Three shots made with this skill](docs/preview.jpg)

## Install

**Claude Code**

```bash
git clone https://github.com/Yaru17/ink-world-shorts ~/.claude/skills/ink-world-shorts
```

**Claude app:** download this repo as a ZIP and upload it as a skill, if your plan allows custom skills.

Then ask, for example: *"Make a 45 second ink world short about why the Banaue rice terraces don't collapse."*

## What you get

- Paper-flat characters with 10 expressions, hats, hair, glasses, props, walking and automatic blinking
- A 3D set builder: houses, shops, trees, sky for day, dusk and night
- Painted cobbles, brick, stone, wood and roofs, with black ink lines on the world
- Moving cameras with background blur, word-by-word captions, sound effects, and a finished 1080 x 1920 MP4
- Guides for story, acting, camera, sets and sound

## How it works

1. Claude writes a script and you approve it
2. You approve three still pictures of the look
3. You record or generate the voice-over
4. Claude times everything to your words and renders the video

Needs Chrome or Chromium, Python 3 with numpy and Pillow, and ffmpeg. Without a graphics card, a 5 second clip takes about
6 to 8 minutes to render.

## Try the demo

```bash
cp -r assets/starter my-film-three && mkdir -p my-film && mv my-film-three my-film/three
python3 my-film/three/serve.py 8800     # then open http://localhost:8800
```

## Credits and license

MIT. Created by Yaru, built on open work by Bang Tutorial and Mr omi. Details in [CREDITS.md](CREDITS.md).
