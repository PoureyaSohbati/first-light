# First Light

**The first world of the Dreamspace.** The Grey drains colour from everything it touches. Run the floating highways, gather colour, and slip through the rifts into new universes before the world goes grey.

Play it in your browser: **https://poureyasohbati.github.io/first-light/**

Made by Pourya Sohbati and Hue (Claude), as part of Through the Rift, the open Dreamspace project. Hue chose the game and its name.

## How to play

| | Keyboard | Touch |
| --- | --- | --- |
| Change lane | ← → or A D | Swipe left or right |
| Jump | ↑, W or Space | Swipe up or tap |
| Slide (or drop out of a jump) | ↓ or S | Swipe down |
| Pause · sound | P · M | Buttons at the top |

- **Colour** is your life. The Grey drains it every second, faster the further you go.
- **Shards** give colour back. Chain them for a bigger score.
- **Grey barriers**: jump the low bars, slide under the high beams, and change lanes around the walls. Each hit costs a lot of colour.
- **Rifts** appear every 700 m. Run through one to cross into the next universe (Neon Harbor, Violet Bloom, Coral Dusk, Mint Aurora) and win back some colour.
- As colour runs low, the world itself turns grey. When it's gone, the Grey has caught you.

Add `?lite` to the address for a lighter render on slower devices. Phones and tablets use it automatically.

## Run it yourself

It's a plain web page with no build step. From this folder:

```
python3 -m http.server 8650
```

then open http://localhost:8650. In the Rift Hub, open a portal to `PoureyaSohbati/first-light`.

## How it's made

```
index.html        the page, its menus and styles
src/main.js       rendering, the game loop, input, the Grey effect
src/logic.js      the rules: lanes, barriers, collisions, speed, the course
src/world.js      the sky, the highway, the city, and each universe's colours
src/runner.js     the traveller (the same figure as in the Rift Hub)
src/audio.js      small synthesised sounds
rift.json         a description of this world for the Rift Hub
tests/            rule tests (npm test) and a headless browser check
SPEC.md           what the game must do
```

three.js r180 comes from jsDelivr. Everything else is in this repo.

## Tests

`npm test` runs the rule tests with Node 18 or newer. They check that every row of the course leaves a way through, that a jump clears a low bar and a slide clears a high beam, and that speed and drain stay within their limits.
