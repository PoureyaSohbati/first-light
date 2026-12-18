// The runner: a jointed traveller, 1.75 m tall, carrying a portal gun (the same figure as in the Rift Hub).
import * as THREE from "three";

export const HEIGHT = 1.75;

function cap(r, len, mat, y) {
  const g = new THREE.CapsuleGeometry(r, len, 6, 14); g.translate(0, y, 0);
  const m = new THREE.Mesh(g, mat); m.castShadow = true; return m;
}

export function makeGun() {
  const gun = new THREE.Group();
  const shell = new THREE.MeshStandardMaterial({ color: 0xf2f4f3, roughness: 0.25, metalness: 0.2 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x23282b, roughness: 0.4, metalness: 0.6 });
  const glow = new THREE.MeshStandardMaterial({ color: 0x0b1513, emissive: new THREE.Color(0x8fd3c8), emissiveIntensity: 2.2 });
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.13, 0.34), shell); body.position.z = 0.05;
  const grip = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.14, 0.08), dark); grip.position.set(0, -0.1, -0.04); grip.rotation.x = 0.3;
  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, 0.26, 16), dark); barrel.rotation.x = Math.PI / 2; barrel.position.z = 0.3;
  const coils = [0.18, 0.25, 0.32].map(z => { const t = new THREE.Mesh(new THREE.TorusGeometry(0.058, 0.012, 8, 24), glow); t.position.z = z; return t; });
  const tip = new THREE.Mesh(new THREE.SphereGeometry(0.04, 16, 12), glow); tip.position.z = 0.45;
  const fin = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.07, 0.2), dark); fin.position.set(0, 0.09, 0.08);
  for (const p of [body, grip, barrel, tip, fin, ...coils]) { p.castShadow = true; gun.add(p); }
  const muzzle = new THREE.Object3D(); muzzle.position.z = 0.5; gun.add(muzzle);
  return { gun, muzzle, glow };
}

export function createCharacter() {
  const root = new THREE.Group();
  const jacket = new THREE.MeshStandardMaterial({ color: 0x2e5a54, roughness: 0.75 });
  const trim = new THREE.MeshStandardMaterial({ color: 0xff6b57, roughness: 0.6 });
  const pants = new THREE.MeshStandardMaterial({ color: 0x2a2c33, roughness: 0.85 });
  const skin = new THREE.MeshStandardMaterial({ color: 0xd9a47e, roughness: 0.7 });
  const hair = new THREE.MeshStandardMaterial({ color: 0x1f1a17, roughness: 0.8 });
  const shoe = new THREE.MeshStandardMaterial({ color: 0x1d2224, roughness: 0.6 });

  const body = new THREE.Group(); root.add(body);
  body.add(cap(0.2, 0.46, jacket, 1.2));
  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.205, 0.205, 0.05, 20), trim); belt.position.y = 0.96; body.add(belt);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.135, 20, 16), skin); head.position.y = 1.6; head.castShadow = true; body.add(head);
  const cut = new THREE.Mesh(new THREE.SphereGeometry(0.142, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.52), hair); cut.position.y = 1.615; cut.rotation.x = -0.25; body.add(cut);
  const visor = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.035, 0.05), new THREE.MeshStandardMaterial({ color: 0x0b1513, emissive: 0x8fd3c8, emissiveIntensity: 0.6 }));
  visor.position.set(0, 1.62, 0.12); body.add(visor);

  const joint = (x, y) => { const j = new THREE.Group(); j.position.set(x, y, 0); body.add(j); return j; };
  const legL = joint(-0.1, 0.9), legR = joint(0.1, 0.9);
  for (const leg of [legL, legR]) {
    leg.add(cap(0.085, 0.62, pants, -0.4));
    const s = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.08, 0.22), shoe); s.position.set(0, -0.84, 0.04); s.castShadow = true; leg.add(s);
  }
  const armL = joint(-0.27, 1.42), armR = joint(0.27, 1.42);
  for (const arm of [armL, armR]) {
    arm.add(cap(0.065, 0.42, jacket, -0.25));
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.055, 12, 10), skin); hand.position.y = -0.53; hand.castShadow = true; arm.add(hand);
  }
  const { gun, muzzle, glow } = makeGun();
  gun.position.set(0, -0.56, 0.05); gun.rotation.x = Math.PI / 2; armR.add(gun);

  let phase = 0, aim = 0, recoil = 0;
  const tmp = new THREE.Vector3();
  return {
    root, muzzle, gunGlow: glow,
    // speed in m/s; aiming 0..1 raises the gun arm; recoil kicks after a shot
    update(dt, speed, aiming) {
      const moving = Math.min(1, speed / 3);
      phase += dt * (4 + speed * 2.2) * (moving > 0.02 ? 1 : 0);
      aim += (aiming - aim) * Math.min(1, dt * 10);
      recoil = Math.max(0, recoil - dt * 4);
      const sw = Math.sin(phase) * 0.6 * moving;
      legL.rotation.x = sw; legR.rotation.x = -sw;
      armL.rotation.x = -sw * 0.7;
      // the gun arm swings less, and lifts to point the gun forward when aiming
      armR.rotation.x = (sw * 0.3 - 0.25) * (1 - aim) + (-Math.PI / 2 + 0.08 + recoil * 0.5) * aim;
      armR.rotation.z = -0.05 * aim;
      body.position.y = Math.abs(Math.cos(phase)) * 0.04 * moving;
      body.rotation.x = 0.06 * moving;
    },
    kick() { recoil = 1; },
    muzzleWorld(out = tmp) { return muzzle.getWorldPosition(out); },
  };
}
