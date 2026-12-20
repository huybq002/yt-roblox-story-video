// Body actions for avatars: each returns arguments for avatar.pose(). t = seconds, k = seconds since the action began.
// Arm angles: rotation.x negative = forward/up (-1.5 horizontal, -2.9 overhead); z = sideways swing.
const S = Math.sin;
export const ACT = {
  idle: (t, k, o) => ({ armL: S(t * 0.8 + o) * 0.05, armR: -0.05 }),
  desk: (t, k, o) => ({ armL: -1.1, armR: -1.1, headX: 0.12 }),
  talk: (t, k, o) => ({ armR: -0.75 + 0.4 * S(t * 5.1 + o), armL: -0.25 + 0.2 * S(t * 3.7 + o), armRz: -0.12 }),
  talk2: (t, k, o) => ({ armL: -0.6 + 0.3 * S(t * 4.3 + o), armR: -0.6 + 0.3 * S(t * 5 + o + 1), armLz: 0.1, armRz: -0.1 }),
  point: (t, k, o) => ({ armR: -1.5 + 0.05 * S(t * 6), armRz: -0.1, armL: -0.1, headY: 0.0 }),
  think: (t, k, o) => ({ armR: -2.3 + 0.03 * S(t * 2), armRz: 0.25, armL: -0.9, headX: 0.12 }),
  hips: (t, k, o) => ({ armL: -0.1, armLz: 0.8, armR: -0.1, armRz: -0.8 }),
  shock: (t, k, o) => ({ armL: -2.0 + 0.08 * S(t * 25), armR: -2.0 + 0.08 * S(t * 25 + 1), armLz: 0.5, armRz: -0.5, headX: -0.1 }),
  cheer: (t, k, o) => ({ armL: -2.9 + 0.25 * S(t * 9), armR: -2.9 + 0.25 * S(t * 9 + 1.5), armLz: 0.3, armRz: -0.3 }),
  wave: (t, k, o) => ({ armR: -2.7, armRz: -0.6 * S(t * 8), armL: -0.05 }),
  facepalm: (t, k, o) => ({ armR: -2.6, armRz: 0.15, armL: -0.1, headX: 0.4 }),
  phone: (t, k, o) => ({ armL: -1.25, armR: -1.35, armLz: -0.15, armRz: 0.15, headX: 0.45 }),
  read: (t, k, o) => ({ armL: -1.25, armR: -1.25, headX: 0.5 }),
  hold: (t, k, o) => ({ armL: -1.2, armR: -1.2, armLz: -0.2, armRz: 0.2 }),
  pull: (t, k, o) => { const p = Math.min(1, k / 0.7); return { armR: -1.5 + 1.9 * p * p, armL: -1.5 + 1.9 * p * p, armRz: -0.3 * p, armLz: 0.3 * p, headX: 0.15 }; },
  nod: (t, k, o) => ({ armL: -0.05, armR: -0.05, headX: 0.18 * S(t * 7) }),
  shake: (t, k, o) => ({ armL: -0.05, armR: -0.05, headY: 0.35 * S(t * 8) }),
};
// automatic gesture for a speaker line: explicit act wins, then expression, then a rotating pool by line index
export function gestureFor(expr, act, lineIdx, seated) {
  if (act && ACT[act]) return act;
  if (seated) return ['desk', 'talk2', 'desk', 'talk'][lineIdx % 4];
  const byExpr = { surprised: 'shock', scared: 'shock', shout: 'cheer', thinking: 'think', suspicious: 'hips', angry: 'hips', awe: 'shock', cry: 'facepalm', embarrassed: 'talk2', determined: 'point', smirk: 'hips', happy: 'talk' };
  if (expr && byExpr[expr]) return byExpr[expr];
  return ['talk', 'talk2', 'point', 'talk', 'talk2'][lineIdx % 5];
}
