// A simple autopilot for testing: dodges walls, jumps low bars, slides under high beams.
(() => {
  window.__bot = { acts: 0 };
  setInterval(() => {
    const F = window.__fl, G = F.G; if (G.state !== "run") return;
    const ahead = F.obs().filter(o => !o.done && o.z < 1 && o.z > -16);
    const first = l => ahead.filter(o => o.lane === l).sort((a, b) => b.z - a.z)[0];
    const cur = first(G.lane);
    if (!cur) return;
    const free = [0, 1, 2].filter(l => !first(l) || first(l).z < cur.z - 8);
    const reach = free.filter(l => Math.abs(l - G.lane) === 1);
    if (cur.kind === "wall" || reach.length) {
      if (reach.length) { F.act(reach[0] < G.lane ? "left" : "right"); __bot.acts++; return; }
      const far = free[0]; if (far !== undefined) { F.act(far < G.lane ? "left" : "right"); __bot.acts++; return; }
    }
    const t = -cur.z / G.speed;
    if (cur.kind === "low" && t < 0.22 && G.y === 0) { F.act("up"); __bot.acts++; }
    if (cur.kind === "high" && t < 0.3 && G.slideT === 0) { F.act("down"); __bot.acts++; }
  }, 16);
})();
