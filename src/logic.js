// The rules of First Light, kept free of graphics so they can be tested on their own.

export const LANES = [-2.2, 0, 2.2];
export const RUN = {
  standHeight: 1.75,   // the runner's height standing or jumping
  slideHeight: 0.85,   // height while sliding
  halfWidth: 0.35,     // half the runner's width
  jumpSpeed: 7.5,      // m/s straight up
  gravity: 22,         // m/s²
  slideTime: 0.75,     // seconds
  invulnerable: 1.1,   // seconds after a hit
};

// Barriers of the Grey. Heights are in metres above the track; depth is along the track.
export const KINDS = {
  low:  { y0: 0,   y1: 0.75, depth: 0.5, halfWidth: 0.95 },  // jump over it
  high: { y0: 1.1, y1: 2.0,  depth: 0.5, halfWidth: 0.95 },  // slide under it
  wall: { y0: 0,   y1: 3.0,  depth: 1.2, halfWidth: 0.95 },  // change lanes
};

export const COLOUR = { start: 100, max: 100, shard: 4, hit: 30, gate: 20 };
export const SCORE = { perMetre: 1, shard: 25, gate: 250 };
export const GATE_EVERY = 700; // metres between rifts

// Speed grows with distance, from 14 m/s up to 34 m/s.
export function speedAt(distance) { return Math.min(34, 14 + Math.max(0, distance) * 0.012); }

// The Grey drains colour faster the further you get: 3 a second at the start, up to 7.
export function drainAt(distance) { return Math.min(7, 3 + Math.max(0, distance) * 0.0024); }

// How much harder the course is, from 0 at the start to 1 at full speed.
export function difficultyAt(distance) { return Math.min(1, Math.max(0, distance) / 1667); }

// Rows are spaced by time, so the gap grows with speed: about 1.25 s apart at the start, 0.95 s at full difficulty.
export function rowGap(speed, difficulty) { return speed * (1.25 - 0.3 * difficulty); }

// Does the runner touch this barrier? The runner stands at z = 0.
// runner: { x, y (feet above the track), sliding }; ob: { lane, kind, z }.
export function hits(runner, ob) {
  const k = KINDS[ob.kind];
  if (Math.abs(ob.z) > k.depth / 2 + 0.3) return false;
  if (Math.abs(runner.x - LANES[ob.lane]) > k.halfWidth + RUN.halfWidth) return false;
  const top = runner.y + (runner.sliding ? RUN.slideHeight : RUN.standHeight);
  return runner.y < k.y1 && top > k.y0;
}

// Does the runner pick up this shard? shard: { lane, y, z }.
export function collects(runner, shard) {
  if (Math.abs(shard.z) > 0.8) return false;
  if (Math.abs(runner.x - LANES[shard.lane]) > 0.9) return false;
  const top = runner.y + (runner.sliding ? RUN.slideHeight : RUN.standHeight);
  return shard.y > runner.y - 0.3 && shard.y < top + 0.3;
}

// A small seeded random number generator, so a course can be replayed.
export function rng(seed = 1) {
  let s = (seed >>> 0) || 1;
  return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
}

// One row of the course: barriers across the lanes, and shards to collect.
// There's always at least one lane you can get through, and on early rows an empty one.
export function makeRow(rand, difficulty) {
  const lanes = [0, 1, 2];
  const obstacles = [];
  const n = rand() < 0.25 + 0.5 * difficulty ? 2 : 1;           // how many lanes get a barrier
  const order = lanes.slice().sort(() => rand() - 0.5);
  for (let i = 0; i < n; i++) {
    const r = rand();
    const kind = r < 0.38 ? "low" : r < 0.7 ? "high" : "wall";
    obstacles.push({ lane: order[i], kind });
  }
  // never wall off every lane, and keep an empty lane until things speed up
  const walls = obstacles.filter(o => o.kind === "wall");
  if (walls.length === 3 || (difficulty < 0.35 && obstacles.length === 3)) obstacles.pop();

  const blocked = new Set(obstacles.map(o => o.lane));
  const free = lanes.filter(l => !blocked.has(l));
  const shards = [];
  const r = rand();
  if (free.length && r < 0.5) {
    // a line of shards down a free lane
    const lane = free[Math.floor(rand() * free.length)];
    for (let i = 0; i < 4; i++) shards.push({ lane, y: 1.0, dz: -2 - i * 2.2 });
  } else if (r < 0.8) {
    // or an arc of shards over a low barrier, as a reward for jumping
    const low = obstacles.find(o => o.kind === "low");
    if (low) for (let i = 0; i < 5; i++) shards.push({ lane: low.lane, y: 1.2 + Math.sin((i / 4) * Math.PI) * 1.1, dz: (2 - i) * 1.6 });
  }
  return { obstacles, shards };
}

// True if at least one lane can be got through by running, jumping or sliding.
export function passable(row) {
  return [0, 1, 2].some(l => !row.obstacles.some(o => o.lane === l && o.kind === "wall"));
}
