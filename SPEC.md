# First Light spec

First Light is the first world of the Dreamspace: a 3D endless runner where colour is life and the Grey is always draining it. Requirements have IDs so issues and changes can point at them.

## The run

| ID | Requirement |
| --- | --- |
| FL-1 | The runner moves forward on a floating highway with three lanes, 2.2 m apart. The world moves toward the runner; the runner stays at the centre of play. |
| FL-2 | Speed starts at 14 m/s and rises 0.012 m/s for every metre run, up to 34 m/s. |
| FL-3 | Lane changes are instant to ask for and take about a fifth of a second to complete. |
| FL-4 | A jump rises to about 1.3 m and lasts about 0.7 s. A slide lowers the runner to 0.85 m for 0.75 s. Asking to slide in mid-air drops the runner fast and slides on landing. |

## Colour and the Grey

| ID | Requirement |
| --- | --- |
| FL-5 | Colour starts at 100 and can't go above 100. The Grey drains 3 a second at the start, rising to 7 a second. |
| FL-6 | A shard gives back 4. Shards come in lines down a clear lane, or in arcs over low bars. Chains of 10 or more multiply their score. |
| FL-7 | Touching a barrier costs 30, slows the runner for a moment, and gives a second of protection from further hits. |
| FL-8 | Below 60 colour, the whole picture starts losing its colour, and is fully grey at 0. |
| FL-9 | At 0 colour the run ends, with score, distance, shards and rifts shown, and the best score kept in the browser. |

## The course

| ID | Requirement |
| --- | --- |
| FL-10 | Barriers: low bars (0 to 0.75 m, jump them), high beams (1.1 to 2.0 m, slide under them), and walls (3 m, go round them). |
| FL-11 | Rows come about 1.25 s apart at the start, tightening to 0.95 s. A row blocks one or two lanes, never all three with walls. Until the course is a third of the way to full speed, one lane is always fully clear. |
| FL-12 | Every 700 m a rift crosses the highway. Running through it changes the universe (sky, city lights, track glow, shard colours), gives 20 colour and 250 points. No barriers stand within 18 m of a rift. |
| FL-13 | Universes in order: Neon Harbor, Violet Bloom, Coral Dusk, Mint Aurora, then round again. |

## Play anywhere

| ID | Requirement |
| --- | --- |
| FL-14 | Keyboard, touch swipes and taps, and mouse drags all play the game. |
| FL-15 | It runs as a static page with no build step, so GitHub Pages, the Rift Hub and any file server can host it. |
| FL-16 | Phones and tablets get a lighter render automatically; `?lite` forces it anywhere. |
| FL-17 | It pauses when the page loses focus or is hidden. |

## Scoring

1 point a metre, 25 a shard (×2 from a chain of 10, ×3 from 20, and so on), 250 a rift.

## Next

- Leaderboard shared through the Rift Hub.
- Knobs: let each universe's look and pace come from Dreamspace knob values, so other creators can fork First Light into their own worlds.
- A dream: after a run, the hub shows a jumbled glimpse of the universes you crossed.
