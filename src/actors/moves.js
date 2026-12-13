// Attack, skill and gesture poses for every body plan, as keyframes over a
// move's progress (0..1). Times may be numbers or relative to the hit moment
// ('h' = the hit, 'w' = the wind-up just before it, 'f' = the follow-through).
// Values are bone rotations [x, y, z] added on top of the base pose.
// Humanoids face +z; their right is -x. Positive x swings a limb's end
// backwards and bows the spine forward; positive y on the spine turns left.

const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
const ease = (x) => x * x * (3 - 2 * x);

function resolve(t, h) {
  if (typeof t === 'number') return t;
  if (t === 'h') return h;
  if (t === 'w') return h * 0.62;
  if (t === 'f') return Math.min(0.98, h + (1 - h) * 0.35);
  return Number(t);
}

// keys: [[time, { bone: [x, y, z] }], ...]
function K(keys, extra = null) {
  return (r, t, A) => {
    const h = A.hitN ?? 0.45;
    let i = 0;
    while (i < keys.length - 1 && resolve(keys[i + 1][0], h) < t) i++;
    const [ta, a] = keys[i], [tb, b] = keys[Math.min(i + 1, keys.length - 1)];
    const t0 = resolve(ta, h), t1 = resolve(tb, h);
    const k = t1 > t0 ? ease(clamp01((t - t0) / (t1 - t0))) : 1;
    for (const bone in a) {
      const va = a[bone], vb = b[bone] || [0, 0, 0];
      r.set(bone, va[0] + (vb[0] - va[0]) * k, va[1] + (vb[1] - va[1]) * k, va[2] + (vb[2] - va[2]) * k);
    }
    for (const bone in b) {
      if (a[bone]) continue;
      const vb = b[bone];
      r.set(bone, vb[0] * k, vb[1] * k, vb[2] * k);
    }
    // Two-handed grips bring the left hand to the weapon.
    if (A.twoHand && !(a.lArm || b.lArm)) {
      const ra = r.T.rArm;
      r.set('lArm', ra[0] * 0.9, 0, -ra[2] * 0.6 + 0.25);
      r.set('lFore', -0.9, 0, 0);
    }
    if (extra) extra(r, t, A, h);
  };
}

const LUNGE = { lThigh: [-0.55, 0, 0], lShin: [0.5, 0, 0], rThigh: [0.35, 0, 0], rShin: [0.2, 0, 0] };
const CROUCH = { lThigh: [-0.7, 0, 0.1], rThigh: [-0.7, 0, -0.1], lShin: [1.1, 0, 0], rShin: [1.1, 0, 0] };

// ---- humanoids -------------------------------------------------------------------------
const H = {};
H.slashR = K([
  [0, {}],
  ['w', { spine: [0.05, -0.6, 0], rArm: [-0.5, 0, -1.5], rFore: [-0.6, 0, 0], lArm: [-0.3, 0, 0.5] }],
  ['h', { spine: [0.18, 0.6, 0], rArm: [-1.45, 0, 0.55], rFore: [-0.1, 0, 0], lArm: [0.2, 0, 0.6], ...LUNGE }],
  ['f', { spine: [0.1, 0.45, 0], rArm: [-1.1, 0, 0.6], rFore: [-0.3, 0, 0], ...LUNGE }],
  [1, { spine: [0.02, 0.1, 0], rArm: [-0.5, 0, 0], rFore: [-0.5, 0, 0] }],
]);
H.slashL = K([
  [0, {}],
  ['w', { spine: [0.05, 0.6, 0], rArm: [-1.3, 0, 0.75], rFore: [-0.9, 0, 0] }],
  ['h', { spine: [0.18, -0.6, 0], rArm: [-1.3, 0, -1.3], rFore: [-0.1, 0, 0], lArm: [0.3, 0, 0.5], ...LUNGE }],
  ['f', { spine: [0.1, -0.45, 0], rArm: [-1.0, 0, -1.2], ...LUNGE }],
  [1, { spine: [0, -0.1, 0], rArm: [-0.5, 0, -0.2], rFore: [-0.5, 0, 0] }],
]);
H.thrust = K([
  [0, {}],
  ['w', { spine: [0, -0.4, 0], rArm: [0.35, 0, -0.3], rFore: [-1.7, 0, 0], lArm: [-0.9, 0, 0.3] }],
  ['h', { spine: [0.25, 0.25, 0], rArm: [-1.6, 0, 0.05], rFore: [0, 0, 0], lArm: [0.4, 0, 0.4], lThigh: [-0.8, 0, 0], lShin: [0.7, 0, 0], rThigh: [0.5, 0, 0], rShin: [0.1, 0, 0] }],
  ['f', { spine: [0.2, 0.2, 0], rArm: [-1.5, 0, 0], ...LUNGE }],
  [1, { rArm: [-0.4, 0, 0], rFore: [-0.5, 0, 0] }],
]);
H.kick = K([
  [0, {}],
  ['w', { spine: [-0.15, -0.2, 0], rThigh: [-0.7, 0, 0], rShin: [1.4, 0, 0], lArm: [-0.4, 0, 0.6], rArm: [0.2, 0, -0.6] }],
  ['h', { spine: [-0.3, 0.1, 0], rThigh: [-1.55, 0, 0], rShin: [0.05, 0, 0], lShin: [0.2, 0, 0], lArm: [-0.2, 0, 0.9], rArm: [0.4, 0, -0.9] }],
  ['f', { spine: [-0.2, 0, 0], rThigh: [-1.2, 0, 0], rShin: [0.4, 0, 0] }],
  [1, {}],
]);
H.overhead = K([
  [0, {}],
  ['w', { spine: [-0.3, 0, 0], rArm: [-2.95, 0, -0.15], rFore: [-0.5, 0, 0], neck: [-0.15, 0, 0] }],
  ['h', { spine: [0.5, 0, 0], rArm: [-0.95, 0, 0.1], rFore: [-0.1, 0, 0], ...LUNGE, lShin: [0.8, 0, 0] }],
  ['f', { spine: [0.45, 0, 0], rArm: [-0.7, 0, 0.1], ...LUNGE }],
  [1, { rArm: [-0.4, 0, 0], rFore: [-0.4, 0, 0] }],
]);
H.slam = K([
  [0, {}],
  ['w', { spine: [-0.4, 0, 0], rArm: [-3.0, 0, 0], rFore: [-0.3, 0, 0], ...{ lThigh: [-0.3, 0, 0], rThigh: [-0.3, 0, 0] } }],
  ['h', { spine: [0.75, 0, 0], rArm: [-0.55, 0, 0.1], rFore: [0, 0, 0], ...CROUCH }],
  ['f', { spine: [0.7, 0, 0], rArm: [-0.5, 0, 0.1], ...CROUCH }],
  [1, { rArm: [-0.3, 0, 0] }],
]);
// Spins: the body turns all the way round (read by the controller via bodyYaw).
const spinArms = (turns) => K([
  [0, { rArm: [-1.3, 0, -0.9] }],
  [0.15, { rArm: [-1.45, 0, -1.4], spine: [0.15, 0, 0], ...CROUCH }],
  [0.85, { rArm: [-1.45, 0, -1.4], spine: [0.15, 0, 0], lArm: [-0.4, 0, 1.2] }],
  [1, { rArm: [-0.5, 0, 0] }],
], (r, t, A) => {
  A.bodyYaw = ease(clamp01((t - 0.1) / 0.8)) * Math.PI * 2 * turns;
});
H.spin = spinArms(1);
H.whirl = spinArms(2);
H.twirl = K([
  [0, { rArm: [-1.4, 0, 0.2], lArm: [-1.4, 0, -0.2] }],
  [0.25, { rArm: [-1.7, 0, 0.5], lArm: [-1.0, 0, -0.6], spine: [0.1, 0.3, 0] }],
  [0.5, { rArm: [-1.0, 0, -0.6], lArm: [-1.7, 0, 0.5], spine: [0.1, -0.3, 0] }],
  [0.75, { rArm: [-1.7, 0, 0.5], lArm: [-1.0, 0, -0.6], spine: [0.1, 0.3, 0] }],
  [1, {}],
]);
H.uppercut = K([
  [0, {}],
  ['w', { spine: [0.35, -0.3, 0], rArm: [0.5, 0, -0.3], rFore: [-0.3, 0, 0], ...CROUCH }],
  ['h', { spine: [-0.3, 0.2, 0], rArm: [-2.9, 0, 0], rFore: [-0.1, 0, 0], neck: [-0.2, 0, 0] }],
  ['f', { spine: [-0.25, 0.15, 0], rArm: [-2.7, 0, 0] }],
  [1, { rArm: [-0.5, 0, 0] }],
]);
H.iai = K([
  [0, {}],
  ['w', { spine: [0.35, 0.6, 0], rArm: [0.15, 0, 0.75], rFore: [-1.2, 0, 0], lArm: [0.1, 0, 0.2], lFore: [-1.4, 0, 0], ...CROUCH }],
  ['h', { spine: [0.3, -0.7, 0], rArm: [-1.5, 0, -1.45], rFore: [0, 0, 0], lArm: [0.5, 0, 0.6], lThigh: [-0.9, 0, 0], lShin: [0.8, 0, 0], rThigh: [0.7, 0, 0], rShin: [0.2, 0, 0] }],
  ['f', { spine: [0.25, -0.6, 0], rArm: [-1.3, 0, -1.5], lThigh: [-0.8, 0, 0], rThigh: [0.6, 0, 0] }],
  [1, { rArm: [-0.4, 0, -0.2] }],
]);
H.vault = K([
  [0, {}],
  ['w', { spine: [0.4, 0, 0], rArm: [-1.2, 0, 0.1], lArm: [-1.2, 0, -0.1], ...CROUCH }],
  ['h', { spine: [-0.4, 0, 0], rArm: [-2.2, 0, 0], lArm: [-2.2, 0, 0], rThigh: [-1.5, 0, 0], rShin: [0.1, 0, 0], lThigh: [-1.2, 0, 0], lShin: [0.4, 0, 0] }],
  [1, {}],
], (r, t, A) => {
  A.hop = Math.sin(clamp01(t / 0.8) * Math.PI) * 0.9;
});
H.dualR = K([
  [0, {}],
  ['w', { spine: [0.1, -0.4, 0], rArm: [-0.8, 0, -1.2], lArm: [-0.6, 0, 0.4], lFore: [-1.2, 0, 0] }],
  ['h', { spine: [0.2, 0.4, 0], rArm: [-1.4, 0, 0.5], rFore: [-0.2, 0, 0], lArm: [-0.6, 0, 0.4], lFore: [-1.2, 0, 0], ...LUNGE }],
  [1, {}],
]);
H.dualL = K([
  [0, {}],
  ['w', { spine: [0.1, 0.4, 0], lArm: [-0.8, 0, 1.2], rArm: [-0.6, 0, -0.4], rFore: [-1.2, 0, 0] }],
  ['h', { spine: [0.2, -0.4, 0], lArm: [-1.4, 0, -0.5], lFore: [-0.2, 0, 0], rArm: [-0.6, 0, -0.4], rFore: [-1.2, 0, 0], rThigh: [-0.55, 0, 0], rShin: [0.5, 0, 0], lThigh: [0.35, 0, 0] }],
  [1, {}],
]);
H.dualX = K([
  [0, {}],
  ['w', { spine: [-0.15, 0, 0], rArm: [-2.6, 0, -0.6], lArm: [-2.6, 0, 0.6], rFore: [-0.4, 0, 0], lFore: [-0.4, 0, 0] }],
  ['h', { spine: [0.45, 0, 0], rArm: [-1.0, 0, 0.7], lArm: [-1.0, 0, -0.7], ...LUNGE }],
  [1, {}],
]);
H.dashcut = K([
  [0, { spine: [0.5, 0, 0], rArm: [0.8, 0, -0.4], lArm: [0.8, 0, 0.4] }],
  ['h', { spine: [0.35, -0.3, 0], rArm: [-1.4, 0, -1.2], lArm: [0.6, 0, 0.5], ...LUNGE }],
  [1, { rArm: [-0.5, 0, 0] }],
]);
H.jabR = K([
  [0, {}],
  ['w', { spine: [0, -0.35, 0], rArm: [-0.4, 0, -0.2], rFore: [-1.9, 0, 0], lArm: [-0.9, 0, 0.2], lFore: [-1.6, 0, 0] }],
  ['h', { spine: [0.15, 0.3, 0], rArm: [-1.6, 0, 0.15], rFore: [0, 0, 0], lArm: [-0.9, 0, 0.2], lFore: [-1.6, 0, 0], ...LUNGE }],
  [1, {}],
]);
H.jabL = K([
  [0, {}],
  ['w', { spine: [0, 0.35, 0], lArm: [-0.4, 0, 0.2], lFore: [-1.9, 0, 0], rArm: [-0.9, 0, -0.2], rFore: [-1.6, 0, 0] }],
  ['h', { spine: [0.15, -0.3, 0], lArm: [-1.6, 0, -0.15], lFore: [0, 0, 0], rArm: [-0.9, 0, -0.2], rFore: [-1.6, 0, 0], rThigh: [-0.55, 0, 0], rShin: [0.5, 0, 0], lThigh: [0.35, 0, 0] }],
  [1, {}],
]);
H.lash = K([
  [0, {}],
  ['w', { spine: [-0.25, -0.3, 0], rArm: [-2.7, 0, -0.5], rFore: [-0.9, 0, 0], lArm: [-0.8, 0, 0.4] }],
  ['h', { spine: [0.35, 0.25, 0], rArm: [-1.45, 0, 0.1], rFore: [0, 0, 0], ...LUNGE }],
  ['f', { spine: [0.3, 0.2, 0], rArm: [-1.3, 0, 0.1] }],
  [1, {}],
]);
H.aim = K([
  [0, { spine: [0, -0.5, 0], head: [0, 0.45, 0], lArm: [-1.55, 0, 0.05], rArm: [-1.45, 0, 0.45], rFore: [-1.9, 0, 0] }],
  [1, { spine: [0, -0.5, 0], head: [0, 0.45, 0], lArm: [-1.55, 0, 0.05], rArm: [-1.45, 0, 0.45], rFore: [-1.95, 0, 0] }],
]);
H.shoot = K([
  [0, { spine: [0, -0.5, 0], head: [0, 0.45, 0], lArm: [-1.55, 0, 0.05], rArm: [-1.4, 0, 0.4], rFore: [-1.6, 0, 0] }],
  ['w', { spine: [0, -0.55, 0], head: [0, 0.5, 0], lArm: [-1.58, 0, 0.05], rArm: [-1.45, 0, 0.5], rFore: [-2.0, 0, 0] }],
  ['h', { spine: [0, -0.5, 0], head: [0, 0.45, 0], lArm: [-1.55, 0, 0.05], rArm: [-1.1, 0, -0.3], rFore: [-0.5, 0, 0] }],
  [1, { spine: [0, -0.2, 0], lArm: [-0.8, 0, 0.1] }],
]);
H.cast = K([
  [0, {}],
  ['w', { spine: [-0.2, 0, 0], rArm: [-2.2, 0, -0.5], lArm: [-2.2, 0, 0.5], rFore: [-0.8, 0, 0], lFore: [-0.8, 0, 0] }],
  ['h', { spine: [0.25, 0, 0], rArm: [-1.5, 0, 0.15], lArm: [-1.5, 0, -0.15], rFore: [0, 0, 0], lFore: [0, 0, 0], ...LUNGE }],
  [1, {}],
]);
H.nova = K([
  [0, {}],
  ['w', { spine: [0.4, 0, 0], rArm: [-0.6, 0, 0.6], lArm: [-0.6, 0, -0.6], rFore: [-1.8, 0, 0], lFore: [-1.8, 0, 0], ...CROUCH }],
  ['h', { spine: [-0.3, 0, 0], rArm: [-1.9, 0, -1.3], lArm: [-1.9, 0, 1.3], neck: [-0.3, 0, 0] }],
  [1, {}],
]);
H.plunge = K([
  [0, { spine: [-0.2, 0, 0], rArm: [-2.8, 0, 0], rFore: [-0.2, 0, 0], lThigh: [-1.2, 0, 0], lShin: [1.6, 0, 0], rThigh: [-0.9, 0, 0], rShin: [1.4, 0, 0] }],
  ['h', { spine: [0.7, 0, 0], rArm: [-0.4, 0, 0], ...CROUCH }],
  [1, {}],
]);
H.guard = K([
  [0, { rArm: [-1.3, 0, 0.5], lArm: [-1.3, 0, -0.5], rFore: [-1.2, 0, 0], lFore: [-1.2, 0, 0] }],
  [1, { rArm: [-1.3, 0, 0.5], lArm: [-1.3, 0, -0.5], rFore: [-1.2, 0, 0], lFore: [-1.2, 0, 0] }],
]);
H.drink = K([
  [0, {}],
  [0.3, { rArm: [-2.3, 0, 0.6], rFore: [-2.1, 0, 0], head: [-0.25, 0, 0] }],
  [0.75, { rArm: [-2.3, 0, 0.6], rFore: [-2.2, 0, 0], head: [-0.35, 0, 0] }],
  [1, {}],
]);
H.pray = K([
  [0, {}],
  [0.25, { spine: [0.35, 0, 0], neck: [0.4, 0, 0], rArm: [-0.9, 0, 0.35], lArm: [-0.9, 0, -0.35], rFore: [-1.4, 0, 0], lFore: [-1.4, 0, 0], lThigh: [-1.4, 0, 0], lShin: [1.6, 0, 0], rThigh: [0.2, 0, 0], rShin: [1.5, 0, 0] }],
  [0.85, { spine: [0.35, 0, 0], neck: [0.4, 0, 0], rArm: [-0.9, 0, 0.35], lArm: [-0.9, 0, -0.35], rFore: [-1.4, 0, 0], lFore: [-1.4, 0, 0], lThigh: [-1.4, 0, 0], lShin: [1.6, 0, 0], rThigh: [0.2, 0, 0], rShin: [1.5, 0, 0] }],
  [1, {}],
], (r, t) => {
  r.bones.hips.position.y -= 0.25 * Math.sin(clamp01(t) * Math.PI) * (r.scale || 1) * 0.1;
});
H.light = K([
  [0, {}],
  [0.3, { spine: [-0.25, 0, 0], rArm: [-2.8, 0, -0.25], lArm: [-2.8, 0, 0.25], neck: [-0.35, 0, 0] }],
  [0.8, { spine: [-0.3, 0, 0], rArm: [-2.9, 0, -0.3], lArm: [-2.9, 0, 0.3], neck: [-0.4, 0, 0] }],
  [1, {}],
]);
H.wave = K([
  [0, {}],
  [0.25, { rArm: [-2.4, 0, -0.5], rFore: [-0.4, 0, 0.4] }],
  [0.5, { rArm: [-2.4, 0, -0.5], rFore: [-0.4, 0, -0.4] }],
  [0.75, { rArm: [-2.4, 0, -0.5], rFore: [-0.4, 0, 0.4] }],
  [1, {}],
]);
H.roar = K([
  [0, {}],
  [0.3, { spine: [-0.35, 0, 0], neck: [-0.4, 0, 0], rArm: [-2.0, 0, -1.0], lArm: [-2.0, 0, 1.0], rFore: [-0.8, 0, 0], lFore: [-0.8, 0, 0] }],
  [0.85, { spine: [-0.4, 0, 0], neck: [-0.45, 0, 0], rArm: [-2.1, 0, -1.1], lArm: [-2.1, 0, 1.1], rFore: [-0.9, 0, 0], lFore: [-0.9, 0, 0] }],
  [1, {}],
]);
H.claw = K([
  [0, {}],
  ['w', { spine: [-0.1, -0.3, 0], rArm: [-2.4, 0, -0.6], rFore: [-0.8, 0, 0], lArm: [-0.9, 0, 0.4] }],
  ['h', { spine: [0.35, 0.3, 0], rArm: [-0.9, 0, 0.4], rFore: [-0.2, 0, 0], lArm: [-1.2, 0, 0.3], ...LUNGE }],
  [1, {}],
]);
H.stomp = K([
  [0, {}],
  ['w', { spine: [-0.25, 0, 0], rThigh: [-1.6, 0, 0], rShin: [0.9, 0, 0], rArm: [-1.6, 0, -0.9], lArm: [-1.6, 0, 0.9] }],
  ['h', { spine: [0.35, 0, 0], rThigh: [-0.35, 0, 0], rShin: [0.25, 0, 0], ...{ lThigh: [-0.4, 0, 0], lShin: [0.6, 0, 0] }, rArm: [-0.6, 0, -0.9], lArm: [-0.6, 0, 0.9] }],
  [1, {}],
]);
H.charge = K([
  [0, { spine: [0.55, 0, 0], neck: [-0.3, 0, 0], rArm: [0.7, 0, -0.3], lArm: [0.7, 0, 0.3] }],
  [1, { spine: [0.55, 0, 0], neck: [-0.3, 0, 0], rArm: [0.7, 0, -0.3], lArm: [0.7, 0, 0.3] }],
]);
H.pounce = K([
  [0, {}],
  ['w', { spine: [0.6, 0, 0], rArm: [0.5, 0, -0.4], lArm: [0.5, 0, 0.4], ...CROUCH }],
  ['h', { spine: [0.2, 0, 0], rArm: [-2.0, 0, -0.3], lArm: [-2.0, 0, 0.3], lThigh: [-0.9, 0, 0], rThigh: [0.4, 0, 0] }],
  [1, {}],
]);
H.throw = K([
  [0, {}],
  ['w', { spine: [-0.35, 0, 0], rArm: [-3.0, 0, -0.3], lArm: [-3.0, 0, 0.3], rFore: [-0.9, 0, 0], lFore: [-0.9, 0, 0] }],
  ['h', { spine: [0.5, 0, 0], rArm: [-1.2, 0, 0.1], lArm: [-1.2, 0, -0.1], rFore: [0, 0, 0], lFore: [0, 0, 0], ...LUNGE }],
  [1, {}],
]);
H.breath = K([
  [0, {}],
  [0.25, { spine: [-0.3, 0, 0], neck: [-0.35, 0, 0], rArm: [-0.5, 0, -0.8], lArm: [-0.5, 0, 0.8] }],
  [0.35, { spine: [0.2, 0, 0], neck: [0.25, 0, 0], rArm: [-0.4, 0, -0.9], lArm: [-0.4, 0, 0.9] }],
  [0.9, { spine: [0.25, 0, 0], neck: [0.3, 0, 0], rArm: [-0.4, 0, -0.9], lArm: [-0.4, 0, 0.9] }],
  [1, {}],
]);
H.swingR = H.slashR;
H.strike = H.thrust;
H.sting = H.thrust;
H.spit = K([[0, {}], ['w', { spine: [-0.25, 0, 0], neck: [-0.3, 0, 0] }], ['h', { spine: [0.3, 0, 0], neck: [0.35, 0, 0] }], [1, {}]]);
H.burrow = K([[0, {}], [0.3, { spine: [0.8, 0, 0], ...CROUCH }], [0.9, { spine: [0.8, 0, 0], ...CROUCH }], [1, {}]]);
H.swoop = H.charge;
H.bite = H.claw;

// ---- quadrupeds --------------------------------------------------------------------------
const Q = {};
Q.bite = K([
  [0, {}],
  ['w', { neck: [-0.45, 0, 0], head: [-0.2, 0, 0], body: [-0.08, 0, 0] }],
  ['h', { neck: [0.55, 0, 0], head: [0.35, 0, 0], body: [0.12, 0, 0], flu: [-0.4, 0, 0], fru: [-0.4, 0, 0] }],
  [1, {}],
]);
Q.pounce = K([
  [0, {}],
  ['w', { body: [0.18, 0, 0], neck: [0.1, 0, 0], flu: [0.7, 0, 0], fru: [0.7, 0, 0], fll: [-0.8, 0, 0], frl: [-0.8, 0, 0], blu: [-0.6, 0, 0], bru: [-0.6, 0, 0], bll: [0.9, 0, 0], brl: [0.9, 0, 0] }],
  [0.55, { body: [-0.45, 0, 0], neck: [-0.2, 0, 0], flu: [-1.3, 0, 0], fru: [-1.3, 0, 0], blu: [0.9, 0, 0], bru: [0.9, 0, 0] }],
  ['h', { body: [0.2, 0, 0], neck: [0.5, 0, 0], flu: [-0.6, 0, 0], fru: [-0.6, 0, 0] }],
  [1, {}],
], (r, t, A) => {
  A.hop = Math.sin(clamp01((t - 0.2) / 0.6) * Math.PI) * 1.2;
});
Q.charge = K([
  [0, { neck: [0.65, 0, 0], head: [0.2, 0, 0], body: [0.12, 0, 0] }],
  [1, { neck: [0.65, 0, 0], head: [0.2, 0, 0], body: [0.12, 0, 0] }],
]);
Q.claw = K([
  [0, {}],
  ['w', { body: [-0.55, 0, 0], fru: [-1.7, 0, 0.2], frl: [-0.6, 0, 0], neck: [-0.2, 0, 0] }],
  ['h', { body: [0.1, 0, 0], fru: [0.4, 0, -0.1], frl: [0.2, 0, 0], neck: [0.3, 0, 0] }],
  [1, {}],
]);
Q.slam = K([
  [0, {}],
  ['w', { body: [-0.8, 0, 0], flu: [-1.4, 0, 0], fru: [-1.4, 0, 0], fll: [-0.6, 0, 0], frl: [-0.6, 0, 0], neck: [-0.3, 0, 0] }],
  ['h', { body: [0.28, 0, 0], flu: [0.25, 0, 0], fru: [0.25, 0, 0], neck: [0.4, 0, 0] }],
  [1, {}],
]);
Q.stomp = Q.slam;
Q.quake = Q.slam;
Q.roar = K([
  [0, {}],
  [0.3, { body: [-0.2, 0, 0], neck: [-0.55, 0, 0], head: [-0.45, 0, 0] }],
  [0.85, { body: [-0.22, 0, 0], neck: [-0.6, 0, 0], head: [-0.5, 0, 0] }],
  [1, {}],
]);
Q.breath = K([
  [0, {}],
  [0.25, { neck: [-0.5, 0, 0], head: [-0.3, 0, 0], body: [-0.15, 0, 0] }],
  [0.35, { neck: [0.15, 0, 0], head: [0.2, 0, 0] }],
  [0.9, { neck: [0.2, 0, 0], head: [0.25, 0, 0] }],
  [1, {}],
]);
Q.sting = K([
  [0, {}],
  ['w', { tail: [2.5, 0, 0], body: [-0.1, 0, 0] }],
  ['h', { tail: [1.5, 0, 0], body: [0.15, 0, 0], neck: [0.2, 0, 0] }],
  [1, {}],
]);
Q.cast = Q.roar;
Q.spin = K([[0, {}], [0.5, { body: [0, 0, 0.3], tail: [0.4, 1.2, 0] }], [1, {}]], (r, t, A) => {
  A.bodyYaw = ease(clamp01((t - 0.1) / 0.8)) * Math.PI * 2;
});
Q.swoop = Q.charge;
Q.strike = Q.bite;
Q.spit = Q.breath;
Q.burrow = K([[0, {}], [0.3, { body: [0.5, 0, 0], neck: [0.6, 0, 0] }], [1, {}]]);

// ---- flyers ----------------------------------------------------------------------------
const F = {};
F.swoop = K([
  [0, { body: [0.7, 0, 0], legs: [-0.9, 0, 0], lWing: [0, 0, -0.5], rWing: [0, 0, 0.5] }],
  [1, { body: [0.7, 0, 0], legs: [-0.9, 0, 0], lWing: [0, 0, -0.5], rWing: [0, 0, 0.5] }],
]);
F.claw = K([
  [0, {}],
  ['w', { body: [-0.5, 0, 0], legs: [0.4, 0, 0] }],
  ['h', { body: [-0.3, 0, 0], legs: [-1.3, 0, 0], head: [0.3, 0, 0] }],
  [1, {}],
]);
F.cast = K([
  [0, {}],
  [0.3, { body: [-0.4, 0, 0], head: [-0.3, 0, 0], lWing: [0, 0, 0.9], rWing: [0, 0, -0.9] }],
  ['h', { body: [0.1, 0, 0], head: [0.3, 0, 0], lWing: [0, 0, -0.6], rWing: [0, 0, 0.6] }],
  [1, {}],
]);
F.roar = F.cast;
F.bite = F.claw;

// ---- serpents ------------------------------------------------------------------------
const heads = (fn) => (r, t, A) => {
  for (let k = 0; k < (r.heads || 1); k++) fn(r, t, A, k);
};
const S = {};
S.strike = heads((r, t, A, k) => {
  const h = A.hitN ?? 0.45, w = clamp01(t / (h * 0.7)), s = clamp01((t - h * 0.7) / (h * 0.35)), back = clamp01((t - h) / (1 - h));
  const x = -0.5 * ease(w) * (1 - s) + 0.9 * ease(s) * (1 - back);
  r.set(`n${k}`, x, 0, 0);
  r.set(`h${k}`, 0.3 * ease(s) * (1 - back), 0, 0);
});
S.spit = heads((r, t, A, k) => {
  const h = A.hitN ?? 0.45, up = Math.sin(clamp01(t / h) * Math.PI * 0.5), down = clamp01((t - h) / (1 - h));
  r.set(`n${k}`, -0.4 * up * (1 - down) + 0.2 * down, 0, 0);
  r.set(`h${k}`, 0.3 * up * (1 - down), 0, 0);
});
S.roar = heads((r, t, A, k) => {
  const e = Math.sin(clamp01(t) * Math.PI);
  r.set(`n${k}`, -0.7 * e, (k - ((r.heads || 1) - 1) / 2) * 0.4 * e, 0);
  r.set(`h${k}`, -0.4 * e, 0, 0);
});
S.burrow = (r, t) => {
  const e = Math.sin(clamp01(t) * Math.PI);
  r.set('s0', 0.9 * e, 0, 0);
};
S.cast = S.roar;
S.bite = S.strike;
S.breath = S.spit;

// ---- floaters ---------------------------------------------------------------------------
const L = {};
L.cast = K([
  [0, {}],
  ['w', { core: [-0.3, 0, 0], lArm: [0.8, 0, 0.5], rArm: [0.8, 0, -0.5] }],
  ['h', { core: [0.25, 0, 0], lArm: [-1.7, 0, -0.1], rArm: [-1.7, 0, 0.1] }],
  [1, {}],
]);
L.wail = K([
  [0, {}],
  [0.3, { core: [-0.45, 0, 0], head: [-0.5, 0, 0], lArm: [-0.7, 0, 1.4], rArm: [-0.7, 0, -1.4] }],
  [0.85, { core: [-0.5, 0, 0], head: [-0.55, 0, 0], lArm: [-0.8, 0, 1.5], rArm: [-0.8, 0, -1.5] }],
  [1, {}],
]);
L.claw = K([
  [0, {}],
  ['w', { core: [-0.2, -0.3, 0], rArm: [-2.2, 0, -0.4] }],
  ['h', { core: [0.3, 0.3, 0], rArm: [-0.8, 0, 0.4] }],
  [1, {}],
]);
L.roar = L.wail;
L.bite = L.claw;

const LIB = { humanoid: H, quadruped: Q, flyer: F, serpent: S, floater: L };
const FALLBACK = { humanoid: 'slashR', quadruped: 'bite', flyer: 'claw', serpent: 'strike', floater: 'cast' };

export function poseFor(plan, name) {
  const lib = LIB[plan] || H;
  return lib[name] || lib[FALLBACK[plan]] || H.slashR;
}

// Starts an action on a rig: returns the action object the rig reads.
export function action(plan, name, dur, hit = null, extra = {}) {
  const h = Array.isArray(hit) ? hit[0] : hit;
  return { pose: poseFor(plan, name), name, t: 0, dur, hitN: h != null ? Math.min(0.95, h / dur) : 0.45, bodyYaw: 0, hop: 0, ...extra };
}
