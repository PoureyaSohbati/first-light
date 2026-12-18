// First Light: the first world of the Dreamspace. Run the floating highways and keep the Grey from draining the colour out of the world.
import * as THREE from "three";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { ShaderPass } from "three/addons/postprocessing/ShaderPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { createCharacter } from "./runner.js";
import { buildWorld, PALETTES } from "./world.js";
import * as L from "./logic.js";
import { unlock, sfx, toggleMute, isMuted } from "./audio.js";

const $ = id => document.getElementById(id);
const params = new URLSearchParams(location.search);
const touch = matchMedia("(pointer: coarse)").matches;
const lite = params.has("lite") || touch;
const SPAWN = 150;

// ---------- rendering ----------
const canvas = $("cv");
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: "high-performance" });
renderer.setPixelRatio(Math.min(devicePixelRatio, lite ? 1.25 : 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.AgXToneMapping; renderer.toneMappingExposure = 1.05;
renderer.shadowMap.enabled = !lite; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(60, 1, 0.1, 1400);
const world = buildWorld(scene, { lite });

const target = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: lite ? 0 : 4 });
const composer = new EffectComposer(renderer, target);
composer.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), 0.75, 0.45, 0.85); composer.addPass(bloom);
// the Grey: drains colour from the picture as your colour runs out, and flashes on a hit
const grey = new ShaderPass({
  uniforms: { tDiffuse: { value: null }, uGrey: { value: 0 }, uHit: { value: 0 } },
  vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }`,
  fragmentShader: `uniform sampler2D tDiffuse; uniform float uGrey, uHit; varying vec2 vUv;
    void main(){ vec4 c = texture2D(tDiffuse, vUv); float l = dot(c.rgb, vec3(.2126,.7152,.0722));
      vec3 g = mix(c.rgb, vec3(l) * vec3(.93,.96,1.), uGrey);
      float d = distance(vUv, vec2(.5)); g *= mix(1., smoothstep(.9, .25, d), .3 + uGrey * .45);
      g = mix(g, g * vec3(1.5,.55,.55) + vec3(.06,0.,0.), uHit * .7);
      gl_FragColor = vec4(g, c.a); }`,
});
composer.addPass(grey);
composer.addPass(new OutputPass());
function resize() {
  const w = innerWidth, h = innerHeight;
  renderer.setSize(w, h, false); composer.setSize(w, h);
  bloom.resolution.set(w * (lite ? 0.5 : 1), h * (lite ? 0.5 : 1));
  camera.aspect = w / h; camera.fov = w < h ? 74 : 60; camera.updateProjectionMatrix();
}
addEventListener("resize", resize); resize();

// ---------- the runner ----------
const ch = createCharacter();
ch.root.rotation.y = Math.PI;
const runner = new THREE.Group(); runner.add(ch.root); scene.add(runner);
const blobTex = (() => { const c = document.createElement("canvas"); c.width = c.height = 64; const g = c.getContext("2d"); const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, "rgba(0,0,0,1)"); r.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = r; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
const blob = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 1.3), new THREE.MeshBasicMaterial({ map: blobTex, transparent: true, opacity: 0.5, depthWrite: false }));
blob.rotation.x = -Math.PI / 2; blob.position.y = 0.012; scene.add(blob);

// ---------- barriers, shards and rifts ----------
const greyMat = new THREE.MeshStandardMaterial({ color: 0x9ba1a6, roughness: 0.55, metalness: 0.15 });
const greyDark = new THREE.MeshStandardMaterial({ color: 0x5c6166, roughness: 0.6, metalness: 0.2 });
const edgeMat = new THREE.MeshStandardMaterial({ color: 0x111111, emissive: 0xffffff, emissiveIntensity: 2.2 });
const box = (w, h, d, mat, x, y, z = 0) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; return m; };
const BUILD = {
  low() { const g = new THREE.Group(); g.add(box(0.12, 0.75, 0.12, greyDark, -0.85, 0.375), box(0.12, 0.75, 0.12, greyDark, 0.85, 0.375), box(1.9, 0.38, 0.3, greyMat, 0, 0.55), box(1.9, 0.04, 0.31, edgeMat, 0, 0.75)); return g; },
  high() { const g = new THREE.Group(); g.add(box(0.16, 2.1, 0.16, greyDark, -0.97, 1.05), box(0.16, 2.1, 0.16, greyDark, 0.97, 1.05), box(2.06, 0.85, 0.36, greyMat, 0, 1.55), box(2.06, 0.04, 0.37, edgeMat, 0, 1.12)); return g; },
  wall() { const g = new THREE.Group(); g.add(box(1.9, 3.0, 1.2, greyMat, 0, 1.5), box(1.92, 0.05, 1.22, edgeMat, 0, 3.0), box(1.92, 0.05, 1.22, edgeMat, 0, 0.06)); return g; },
};
const pools = { low: [], high: [], wall: [], shard: [], pop: [] };
const take = (kind, make) => { const m = pools[kind].pop() || make(); m.visible = true; m.rotation.set(0, 0, 0); scene.add(m); return m; };
const give = (kind, m) => { scene.remove(m); pools[kind].push(m); };

const shardMats = [0, 1].map(() => new THREE.MeshStandardMaterial({ color: 0x0b1513, emissive: 0xffffff, emissiveIntensity: 3.2, roughness: 0.2, metalness: 0.3 }));
const shardGeo = new THREE.OctahedronGeometry(0.26);
const popTex = (() => { const c = document.createElement("canvas"); c.width = c.height = 64; const g = c.getContext("2d"); const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, "rgba(255,255,255,1)"); r.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = r; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();

const gate = (() => {
  const g = new THREE.Group();
  const ringMat = new THREE.MeshStandardMaterial({ color: 0x0b1513, emissive: 0xffffff, emissiveIntensity: 3.5 });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(4.4, 0.28, 16, 96), ringMat); ring.position.y = 2.6; g.add(ring);
  const u = { uTime: { value: 0 }, uA: { value: new THREE.Color() }, uB: { value: new THREE.Color() } };
  const disc = new THREE.Mesh(new THREE.CircleGeometry(4.2, 64), new THREE.ShaderMaterial({
    uniforms: u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }`,
    fragmentShader: `uniform float uTime; uniform vec3 uA, uB; varying vec2 vUv;
      void main(){ vec2 p = vUv - .5; float r = length(p) * 2., a = atan(p.y, p.x);
        float s = sin(a * 5. + r * 9. - uTime * 3.) * .5 + .5;
        vec3 c = mix(uA, uB, s) * (.35 + .65 * r) * smoothstep(1., .85, r);
        gl_FragColor = vec4(c * .55, 1.); }`,
  }));
  disc.position.y = 2.6; g.add(disc);
  return { group: g, ringMat, u, z: 0, active: false, passed: false };
})();

// ---------- game state ----------
let best = 0; try { best = +localStorage.getItem("firstlight.best") || 0; } catch {}
const G = { state: "menu", t: 0 };
let obs = [], shards = [], pops = [];
function reset() {
  for (const o of obs) give(o.kind, o.mesh);
  for (const s of shards) give("shard", s.mesh);
  obs = []; shards = [];
  if (gate.active) scene.remove(gate.group);
  gate.active = false;
  Object.assign(G, {
    dist: 0, speed: L.speedAt(0), slow: 1, colour: L.COLOUR.start, score: 0, shardCount: 0, combo: 0, comboT: 0,
    lane: 1, x: 0, y: 0, vy: 0, slideT: 0, queueSlide: false, inv: 0, hit: 0, shake: 0,
    ahead: -38, gateAt: L.GATE_EVERY, rifts: 0, rand: L.rng(Date.now() & 0xffffffff),
  });
  world.reset();
}
reset();

function spawnRow(z) {
  if (gate.active && Math.abs(z - gate.z) < 18) return;
  const row = L.makeRow(G.rand, L.difficultyAt(G.dist));
  for (const o of row.obstacles) {
    const mesh = take(o.kind, BUILD[o.kind]);
    mesh.position.set(L.LANES[o.lane], 0, z);
    obs.push({ ...o, z, mesh, done: false });
  }
  row.shards.forEach((s, i) => {
    const mesh = take("shard", () => { const m = new THREE.Mesh(shardGeo, shardMats[0]); m.castShadow = false; return m; });
    mesh.material = shardMats[i % 2];
    mesh.position.set(L.LANES[s.lane], s.y, z + s.dz);
    shards.push({ lane: s.lane, y: s.y, z: z + s.dz, mesh, taken: false });
  });
}
function placeGate(z) {
  const next = PALETTES[(PALETTES.indexOf(world.palette()) + 1) % PALETTES.length];
  gate.ringMat.emissive.set(next.a); gate.u.uA.value.set(next.a); gate.u.uB.value.set(next.b);
  gate.z = z; gate.passed = false; gate.active = true; gate.group.position.set(0, 0, z); scene.add(gate.group);
}

function pop(at, color) {
  const s = pools.pop.pop() || new THREE.Sprite(new THREE.SpriteMaterial({ map: popTex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
  s.material.color.copy(color).multiplyScalar(2.5); s.position.copy(at); s.scale.setScalar(0.3); s.userData.t = 0; scene.add(s); pops.push(s);
}

// ---------- actions ----------
function move(d) { const l = Math.max(0, Math.min(2, G.lane + d)); if (l !== G.lane) { G.lane = l; sfx.lane(); } }
function jump() { if (G.y <= 0.001 && G.vy <= 0) { G.vy = L.RUN.jumpSpeed; G.slideT = 0; sfx.jump(); } }
function slide() {
  if (G.y > 0.001) { G.vy = Math.min(G.vy, -14); G.queueSlide = true; return; } // drop fast, then slide
  G.slideT = L.RUN.slideTime; sfx.slide();
}
function act(a) {
  if (G.state !== "run") return;
  ({ left: () => move(-1), right: () => move(1), up: jump, down: slide })[a]();
}

function start() {
  unlock(); reset(); G.state = "run";
  for (const id of ["menu", "over", "paused"]) $(id).hidden = true;
  $("hud").classList.add("on");
}
function pause(on) {
  if (on && G.state === "run") { G.state = "paused"; $("paused").hidden = false; }
  else if (!on && G.state === "paused") { G.state = "run"; $("paused").hidden = true; last = performance.now(); }
}
function gameOver() {
  G.state = "over"; sfx.over();
  const s = Math.floor(G.score), isBest = s > best;
  if (isBest) { best = s; try { localStorage.setItem("firstlight.best", String(best)); } catch {} }
  $("oScore").textContent = s.toLocaleString(); $("oBest").textContent = isBest ? "New best!" : `Best ${best.toLocaleString()}`;
  $("oDist").textContent = `${Math.floor(G.dist).toLocaleString()} m`; $("oShards").textContent = G.shardCount.toLocaleString(); $("oRifts").textContent = G.rifts;
  $("over").hidden = false; $("hud").classList.remove("on");
  setTimeout(() => $("againBtn").focus(), 50);
}
let toastT = 0;
function toast(text) { const t = $("toast"); t.textContent = text; t.classList.add("on"); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove("on"), 2200); }
function flash() { const f = $("flash"); f.classList.remove("go"); void f.offsetWidth; f.classList.add("go"); }

// ---------- input: keys, swipes and taps ----------
const KEYS = { ArrowLeft: "left", KeyA: "left", ArrowRight: "right", KeyD: "right", ArrowUp: "up", KeyW: "up", Space: "up", ArrowDown: "down", KeyS: "down" };
addEventListener("keydown", e => {
  if (e.code === "KeyM") { $("muteBtn").textContent = toggleMute() ? "Sound off" : "Sound on"; return; }
  if (e.code === "KeyP" || e.code === "Escape") { if (G.state === "run") pause(true); else if (G.state === "paused") pause(false); return; }
  if (G.state === "menu" || G.state === "over") { if (e.code === "Space" || e.code === "Enter") { e.preventDefault(); start(); } return; }
  if (G.state === "paused" && (e.code === "Space" || e.code === "Enter")) { e.preventDefault(); pause(false); return; }
  const a = KEYS[e.code]; if (!a) return;
  e.preventDefault(); if (!e.repeat) act(a);
});
let ptr = null;
canvas.addEventListener("pointerdown", e => { ptr = { x: e.clientX, y: e.clientY, t: performance.now(), done: false }; unlock(); });
canvas.addEventListener("pointermove", e => {
  if (!ptr || ptr.done) return;
  const dx = e.clientX - ptr.x, dy = e.clientY - ptr.y;
  if (Math.hypot(dx, dy) > 30) { ptr.done = true; act(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "right" : "left") : (dy > 0 ? "down" : "up")); }
});
canvas.addEventListener("pointerup", () => { if (ptr && !ptr.done && performance.now() - ptr.t < 300) { if (G.state === "run") act("up"); } ptr = null; });
$("startBtn").addEventListener("click", start);
$("againBtn").addEventListener("click", start);
$("resumeBtn").addEventListener("click", () => pause(false));
$("pauseBtn").addEventListener("click", () => pause(G.state === "run"));
$("muteBtn").textContent = isMuted() ? "Sound off" : "Sound on";
$("muteBtn").addEventListener("click", () => { unlock(); $("muteBtn").textContent = toggleMute() ? "Sound off" : "Sound on"; });
addEventListener("blur", () => pause(true));
document.addEventListener("visibilitychange", () => { if (document.hidden) pause(true); });
$("bestMenu").textContent = best ? `Best ${best.toLocaleString()}` : "";
if (touch) document.body.classList.add("touch");

// ---------- the loop ----------
const runnerBox = { x: 0, y: 0, sliding: false };
const tmp = new THREE.Vector3(), look = new THREE.Vector3();
let last = performance.now(), hudScore = -1, hudDist = -1, hudFill = -1;
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now; G.t += dt;
  const running = G.state === "run";
  if (G.state !== "paused") {
    let dz;
    if (running) {
      G.slow += (1 - G.slow) * Math.min(1, dt * 1.5);
      G.speed = L.speedAt(G.dist) * G.slow;
      dz = G.speed * dt; G.dist += dz;
      G.score += dz * L.SCORE.perMetre;
      G.colour -= L.drainAt(G.dist) * dt;
      G.comboT -= dt; if (G.comboT <= 0) G.combo = 0;
      // the runner
      G.x += (L.LANES[G.lane] - G.x) * Math.min(1, dt * 14);
      if (G.y > 0 || G.vy > 0) {
        G.vy -= L.RUN.gravity * dt; G.y += G.vy * dt;
        if (G.y <= 0) { G.y = 0; G.vy = 0; if (G.queueSlide) { G.queueSlide = false; G.slideT = L.RUN.slideTime; sfx.slide(); } }
      }
      G.slideT = Math.max(0, G.slideT - dt); G.inv = Math.max(0, G.inv - dt);
      // the course ahead
      G.ahead += dz;
      if (!gate.active && G.dist + SPAWN >= G.gateAt) { placeGate(-(G.gateAt - G.dist)); G.gateAt += L.GATE_EVERY; }
      while (G.ahead > -SPAWN) { G.ahead -= L.rowGap(G.speed, L.difficultyAt(G.dist)); spawnRow(G.ahead); }
    } else {
      dz = 10 * dt; // the world drifts by behind the menu
      G.x += (0 - G.x) * Math.min(1, dt * 4); G.y = 0; G.slideT = 0;
    }
    world.advance(dz, G.t, dt);

    // move everything toward the runner, and check what the runner touches
    runnerBox.x = G.x; runnerBox.y = G.y; runnerBox.sliding = G.slideT > 0;
    for (const o of obs) {
      o.z += dz; o.mesh.position.z = o.z;
      if (o.done) { o.mesh.rotation.x = Math.min(1.4, o.mesh.rotation.x + dt * 5); o.mesh.position.y -= dt * 2; }
      else if (running && G.inv <= 0 && L.hits(runnerBox, o)) {
        o.done = true; G.colour -= L.COLOUR.hit; G.inv = L.RUN.invulnerable; G.combo = 0; G.slow = 0.55; G.shake = 0.45; G.hit = 1; sfx.hit();
      }
    }
    for (const s of shards) {
      s.z += dz; s.mesh.position.z = s.z; s.mesh.rotation.y += dt * 3; s.mesh.position.y = s.y + Math.sin(G.t * 4 + s.z) * 0.06;
      if (running && !s.taken && L.collects(runnerBox, s)) {
        s.taken = true; s.mesh.visible = false; G.shardCount++; G.combo++; G.comboT = 1.6;
        G.colour = Math.min(L.COLOUR.max, G.colour + L.COLOUR.shard);
        G.score += L.SCORE.shard * (1 + Math.floor(G.combo / 10));
        sfx.shard(G.combo); pop(s.mesh.position, s.mesh.material.emissive);
      }
    }
    obs = obs.filter(o => (o.z > 14 ? (give(o.kind, o.mesh), false) : true));
    shards = shards.filter(s => (s.z > 6 ? (give("shard", s.mesh), false) : true));
    if (gate.active) {
      gate.z += dz; gate.group.position.z = gate.z; gate.u.uTime.value = G.t; gate.group.children[0].rotation.z = G.t * 0.6;
      if (running && !gate.passed && gate.z > 0) {
        gate.passed = true; G.rifts++;
        const p = world.nextPalette();
        G.colour = Math.min(L.COLOUR.max, G.colour + L.COLOUR.gate); G.score += L.SCORE.gate;
        toast(`Through the rift: ${p.name}`); sfx.rift(); flash();
      }
      if (gate.z > 20) { scene.remove(gate.group); gate.active = false; }
    }
    shardMats[0].emissive.copy(world.colors.a); shardMats[1].emissive.copy(world.colors.b);
    for (const s of pops) { s.userData.t += dt; const k = s.userData.t / 0.35; s.scale.setScalar(0.3 + k * 1.6); s.material.opacity = 1 - k; s.position.z += dz; }
    pops = pops.filter(s => (s.userData.t > 0.35 ? (scene.remove(s), pools.pop.push(s), false) : true));
    if (running && G.colour <= 0) { G.colour = 0; gameOver(); }
  }

  // the runner's pose
  const sliding = G.slideT > 0;
  runner.position.set(G.x, G.y, 0);
  runner.rotation.x += ((sliding ? 1.1 : 0) - runner.rotation.x) * Math.min(1, dt * 18);
  runner.rotation.z = (L.LANES[G.lane] - G.x) * -0.12;
  ch.update(G.state === "paused" ? 0 : dt, G.y > 0 ? 2 : sliding ? 0 : Math.min(9, (G.speed || 10) * 0.5), 0);
  ch.root.visible = !(G.inv > 0 && Math.floor(G.t * 18) % 2 === 0);
  blob.position.set(G.x, 0.012, 0.1); blob.scale.setScalar(1 / (1 + G.y * 0.6)); blob.material.opacity = 0.5 / (1 + G.y);

  // the camera rides behind
  G.shake = Math.max(0, (G.shake || 0) - dt); G.hit = Math.max(0, (G.hit || 0) - dt * 2.5);
  const sp = (G.speed || 14) - 14;
  tmp.set(G.x * (innerWidth < innerHeight ? 0.85 : 0.55) + (Math.random() - 0.5) * G.shake * 0.5, 3.1 + G.y * 0.35 + (Math.random() - 0.5) * G.shake * 0.4, 6.4 - sp * 0.02);
  if (G.state === "menu") tmp.set(Math.sin(G.t * 0.25) * 3.2, 2.4, 6.8);
  camera.position.lerp(tmp, Math.min(1, dt * 6));
  look.set(G.x * 0.7, 1.3 + G.y * 0.4, -9);
  camera.lookAt(look);
  const fov = (innerWidth < innerHeight ? 74 : 60) + sp * 0.45;
  if (Math.abs(camera.fov - fov) > 0.05) { camera.fov += (fov - camera.fov) * Math.min(1, dt * 3); camera.updateProjectionMatrix(); }

  // the Grey
  const c = G.colour ?? 100;
  grey.uniforms.uGrey.value = G.state === "menu" ? 0 : Math.max(0, Math.min(1, 1 - c / 60));
  grey.uniforms.uHit.value = G.hit;

  // the HUD
  if (running) {
    const sc = Math.floor(G.score), di = Math.floor(G.dist), fi = Math.round(c);
    if (sc !== hudScore) { hudScore = sc; $("score").textContent = sc.toLocaleString(); }
    if (di !== hudDist) { hudDist = di; $("dist").textContent = `${di.toLocaleString()} m`; }
    if (fi !== hudFill) { hudFill = fi; $("fill").style.width = `${fi}%`; $("meter").classList.toggle("low", fi < 30); }
    $("combo").textContent = G.combo >= 3 ? `×${G.combo}` : "";
    const a = "#" + world.colors.a.getHexString(), b = "#" + world.colors.b.getHexString();
    $("fill").style.background = `linear-gradient(90deg, ${b}, ${a})`;
  }

  composer.render();
  requestAnimationFrame(frame);
}
requestAnimationFrame(t => { last = t; frame(t); });
$("loading").remove();

if (params.has("test")) window.__fl = { G, start, act, pause, obs: () => obs, shards: () => shards, gate, world };
