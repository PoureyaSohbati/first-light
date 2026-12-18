// The world around the runner: sky, a floating highway, a city on both sides, and the palettes of each universe.
import * as THREE from "three";

export const PALETTES = [
  { name: "Neon Harbor",  top: 0x050e14, horizon: 0x1d5a5e, bottom: 0x020709, a: 0x8fd3c8, b: 0xff6b57, city: 0x2fb8ff, light: 0xbfe8ff },
  { name: "Violet Bloom", top: 0x0b0617, horizon: 0x5a3283, bottom: 0x05030b, a: 0xb9a3ff, b: 0xf2c46d, city: 0xff7ad9, light: 0xe6d6ff },
  { name: "Coral Dusk",   top: 0x170812, horizon: 0xc9513b, bottom: 0x0c0507, a: 0xffb36b, b: 0xff6b57, city: 0xffd29a, light: 0xffc59a },
  { name: "Mint Aurora",  top: 0x020b10, horizon: 0x1f7262, bottom: 0x010507, a: 0x7dffcf, b: 0x6bb8ff, city: 0x9dffe0, light: 0xd6fff0 },
];

const TRACK_LEN = 420, TRACK_W = 7.4, SPAN = 360;

function canvasTex(w, h, draw, { srgb = true, repeat = [1, 1] } = {}) {
  const c = document.createElement("canvas"); c.width = w; c.height = h;
  draw(c.getContext("2d"), w, h);
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); t.anisotropy = 8;
  return t;
}

export function buildWorld(scene, { lite = false } = {}) {
  const group = new THREE.Group(); scene.add(group);
  const col = k => new THREE.Color(PALETTES[0][k]);

  // ---- sky: a gradient dome with stars ----
  const skyU = { uTop: { value: col("top") }, uHorizon: { value: col("horizon") }, uBottom: { value: col("bottom") } };
  const sky = new THREE.Mesh(new THREE.SphereGeometry(600, 32, 16), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false, uniforms: skyU,
    vertexShader: `varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }`,
    fragmentShader: `uniform vec3 uTop, uHorizon, uBottom; varying vec3 vP;
      float h(vec3 p){ return fract(sin(dot(p, vec3(12.9898,78.233,45.164))) * 43758.5453); }
      void main(){ float y = vP.y;
        vec3 c = y > 0. ? mix(uHorizon, uTop, pow(clamp(y * 1.6, 0., 1.), .7)) : mix(uHorizon, uBottom, clamp(-y * 4., 0., 1.));
        vec3 g = floor(vP * 260.); float s = step(.9975, h(g)) * smoothstep(.05, .4, y);
        gl_FragColor = vec4(c + s * .8, 1.); }`,
  }));
  sky.renderOrder = -1; group.add(sky);

  // a great rift hanging in the sky ahead
  const ringMat = new THREE.MeshBasicMaterial({ color: col("a").multiplyScalar(2.2), fog: false });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(70, 1.6, 12, 120), ringMat);
  ring.position.set(0, 60, -480); group.add(ring);
  const ring2 = new THREE.Mesh(new THREE.TorusGeometry(56, 0.6, 8, 120), new THREE.MeshBasicMaterial({ color: col("b").multiplyScalar(1.6), fog: false }));
  ring2.position.copy(ring.position); group.add(ring2);

  // ---- the highway ----
  const trackTex = canvasTex(256, 512, (g, w, h) => {
    g.fillStyle = "#1a2124"; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 1400; i++) { g.fillStyle = `rgba(255,255,255,${Math.random() * 0.035})`; g.fillRect(Math.random() * w, Math.random() * h, 2, 2); }
    g.fillStyle = "#11171a"; for (let y = 0; y < h; y += 128) g.fillRect(0, y, w, 3);
  }, { repeat: [1, TRACK_LEN / 8] });
  const lineTex = canvasTex(256, 512, (g, w, h) => {
    g.fillStyle = "#000"; g.fillRect(0, 0, w, h);
    g.fillStyle = "#fff";
    const lane = w / 3;
    for (const x of [lane, lane * 2]) for (let y = 0; y < h; y += 128) g.fillRect(x - 2, y, 4, 70);
    g.fillRect(2, 0, 5, h); g.fillRect(w - 7, 0, 5, h);
  }, { repeat: [1, TRACK_LEN / 8] });
  const trackMat = new THREE.MeshStandardMaterial({ map: trackTex, roughness: 0.42, metalness: 0.25, emissive: col("a"), emissiveMap: lineTex, emissiveIntensity: 1.4 });
  const track = new THREE.Mesh(new THREE.PlaneGeometry(TRACK_W, TRACK_LEN), trackMat);
  track.rotation.x = -Math.PI / 2; track.position.z = -TRACK_LEN / 2 + 20; track.receiveShadow = true; group.add(track);
  const sideMat = new THREE.MeshStandardMaterial({ color: 0x0c1113, roughness: 0.6, metalness: 0.5 });
  const slab = new THREE.Mesh(new THREE.BoxGeometry(TRACK_W + 0.4, 0.6, TRACK_LEN), sideMat);
  slab.position.set(0, -0.31, track.position.z); group.add(slab);
  const railMat = new THREE.MeshStandardMaterial({ color: 0x0b1513, emissive: col("a"), emissiveIntensity: 3 });
  for (const s of [-1, 1]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, TRACK_LEN), railMat);
    rail.position.set(s * (TRACK_W / 2 + 0.1), 0.05, track.position.z); group.add(rail);
  }

  // pylons under the highway
  const pylonGeo = new THREE.CylinderGeometry(0.5, 0.9, 40, 10); pylonGeo.translate(0, -20.6, 0);
  const pylons = new THREE.InstancedMesh(pylonGeo, sideMat, 20);
  const pylonZ = Array.from({ length: 20 }, (_, i) => 20 - i * 24);
  group.add(pylons);

  // ---- the city on both sides ----
  const winTex = canvasTex(64, 256, (g, w, h) => {
    g.fillStyle = "#000"; g.fillRect(0, 0, w, h);
    for (let y = 6; y < h; y += 10) for (let x = 4; x < w; x += 10) if (Math.random() < 0.42) { g.fillStyle = `rgba(255,255,255,${0.35 + Math.random() * 0.65})`; g.fillRect(x, y, 5, 4); }
  });
  const cityMat = new THREE.MeshStandardMaterial({ color: 0x0d1418, roughness: 0.55, metalness: 0.4, emissive: col("city"), emissiveMap: winTex, emissiveIntensity: 1.6 });
  const N = lite ? 120 : 200;
  const city = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), cityMat, N);
  const bld = [];
  for (let i = 0; i < N; i++) {
    const side = i % 2 ? 1 : -1, near = Math.random() < 0.45;
    const x = side * (near ? 9 + Math.random() * 14 : 24 + Math.random() * 60);
    bld.push({ x, z: 20 - Math.random() * SPAN, w: 3 + Math.random() * 6, d: 3 + Math.random() * 6, h: (near ? 6 : 14) + Math.random() * (near ? 26 : 70), y0: -30 - Math.random() * 10 });
  }
  group.add(city);
  // a far skyline that never gets closer
  const far = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ color: 0x05090b, fog: false }), 90);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), sc = new THREE.Vector3();
  for (let i = 0; i < 90; i++) {
    const a = -Math.PI / 2 + (i / 89 - 0.5) * Math.PI * 1.1, r = 420 + Math.random() * 60, h = 30 + Math.random() * 110;
    m4.compose(v.set(Math.cos(a) * r, h / 2 - 50, Math.sin(a) * r), q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), -a), sc.set(12 + Math.random() * 24, h, 12));
    far.setMatrixAt(i, m4);
  }
  group.add(far);

  // ---- light ----
  const hemi = new THREE.HemisphereLight(col("light"), 0x0a0d10, 0.9); group.add(hemi);
  const key = new THREE.DirectionalLight(col("light"), 2.2);
  key.position.set(-6, 14, 8); key.castShadow = !lite;
  key.shadow.mapSize.set(1024, 1024); Object.assign(key.shadow.camera, { left: -8, right: 8, top: 10, bottom: -10, near: 1, far: 40 });
  key.shadow.bias = -0.0008; key.shadow.radius = 3;
  key.target.position.set(0, 0, -4); group.add(key, key.target);
  const glow = new THREE.PointLight(col("a"), 30, 14, 1.6); glow.position.set(0, 3, -6); group.add(glow);

  scene.fog = new THREE.Fog(col("horizon"), 45, 330);

  // ---- palettes ----
  let from = 0, to = 0, blend = 1;
  const cur = {}, keys = ["top", "horizon", "bottom", "a", "b", "city", "light"];
  for (const k of keys) cur[k] = col(k);
  function applyPalette() {
    const A = PALETTES[from], B = PALETTES[to], t = blend;
    for (const k of keys) cur[k].set(A[k]).lerp(new THREE.Color(B[k]), t);
    skyU.uTop.value.copy(cur.top); skyU.uHorizon.value.copy(cur.horizon); skyU.uBottom.value.copy(cur.bottom);
    scene.fog.color.copy(cur.horizon);
    trackMat.emissive.copy(cur.a); railMat.emissive.copy(cur.a); cityMat.emissive.copy(cur.city);
    ringMat.color.copy(cur.a).multiplyScalar(2.2); ring2.material.color.copy(cur.b).multiplyScalar(1.6);
    hemi.color.copy(cur.light); key.color.copy(cur.light); glow.color.copy(cur.a);
  }

  let offset = 0;
  function place() {
    for (let i = 0; i < pylonZ.length; i++) { m4.makeTranslation(0, 0, pylonZ[i]); pylons.setMatrixAt(i, m4); }
    pylons.instanceMatrix.needsUpdate = true;
    for (let i = 0; i < N; i++) {
      const b = bld[i];
      m4.compose(v.set(b.x, (b.h + b.y0) / 2, b.z), q.identity(), sc.set(b.w, b.h - b.y0, b.d));
      city.setMatrixAt(i, m4);
    }
    city.instanceMatrix.needsUpdate = true;
  }
  place();

  return {
    group,
    palette: () => PALETTES[to],
    colors: cur,
    // move the world toward the runner by dz metres
    advance(dz, t, dt) {
      offset += dz;
      trackTex.offset.y = lineTex.offset.y = (offset / 8) % 1;
      for (let i = 0; i < pylonZ.length; i++) { pylonZ[i] += dz; if (pylonZ[i] > 30) pylonZ[i] -= 24 * pylonZ.length; }
      for (const b of bld) { b.z += dz; if (b.z > 30) { b.z -= SPAN; b.h = (Math.abs(b.x) < 24 ? 6 : 14) + Math.random() * (Math.abs(b.x) < 24 ? 26 : 70); } }
      place();
      ring.rotation.z = t * 0.05; ring2.rotation.z = -t * 0.08;
      if (blend < 1) { blend = Math.min(1, blend + dt * 0.6); applyPalette(); }
    },
    // fade to the next universe's colours
    nextPalette() { from = to; to = (to + 1) % PALETTES.length; blend = 0; return PALETTES[to]; },
    reset() { from = to = 0; blend = 1; applyPalette(); },
  };
}
