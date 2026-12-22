// Blocky R6-style avatar built procedurally. 1 unit = 1 stud. Feet at y=0, ~5.3 studs tall.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { addOutline } from './look.js';

const geoCache = new Map();
const rbox = (w, h, d, r = 0.1) => {
  const k = `${w}|${h}|${d}|${r}`;
  if (!geoCache.has(k)) geoCache.set(k, new RoundedBoxGeometry(w, h, d, 3, r));
  return geoCache.get(k);
};

// Classic "marshmallow" head: lathe profile, rounded top and bottom edges.
const HEAD_R = 0.62, HEAD_H = 1.2, HEAD_C = 0.27;
let headGeo;
function headGeometry() {
  if (headGeo) return headGeo;
  const pts = [new THREE.Vector2(0, -HEAD_H / 2)];
  const arc = (cx, cy, a0, a1) => { for (let i = 0; i <= 8; i++) { const a = a0 + (a1 - a0) * i / 8; pts.push(new THREE.Vector2(cx + Math.cos(a) * HEAD_C, cy + Math.sin(a) * HEAD_C)); } };
  arc(HEAD_R - HEAD_C, -HEAD_H / 2 + HEAD_C, -Math.PI / 2, 0);
  arc(HEAD_R - HEAD_C, HEAD_H / 2 - HEAD_C, 0, Math.PI / 2);
  pts.push(new THREE.Vector2(0, HEAD_H / 2));
  headGeo = new THREE.LatheGeometry(pts, 56);
  return headGeo;
}

// ---------- Faces: 2D line art drawn on a canvas, wrapped on the front of the head ----------
const FACE_W = 1024, FACE_H = 768;
const faceCache = new Map();
export const EXPRESSIONS = ['neutral', 'happy', 'surprised', 'scared', 'determined', 'singing', 'shout', 'shut', 'sleep', 'panting', 'smirk', 'suspicious', 'thinking', 'sad', 'angry', 'embarrassed', 'wink', 'cunning', 'deadpan', 'cry', 'awe'];
export function faceTexture(expr = 'neutral', mouth = -1) {
  const key = mouth < 0 ? expr : expr + '#' + mouth;
  if (faceCache.has(key)) return faceCache.get(key);
  const c = document.createElement('canvas'); c.width = FACE_W; c.height = FACE_H;
  const g = c.getContext('2d');
  g.lineCap = 'round'; g.lineJoin = 'round'; g.strokeStyle = '#111'; g.fillStyle = '#111';
  const cx = FACE_W / 2, ey = 330, ex = 118;
  const eye = (x, rx, ry, pupil = 1, look = [0, 0]) => {
    g.save(); g.lineWidth = 13; g.fillStyle = '#fff';
    g.beginPath(); g.ellipse(x, ey, rx, ry, 0, 0, Math.PI * 2); g.fill(); g.stroke();
    if (pupil) {
      g.fillStyle = '#111'; g.beginPath(); g.ellipse(x + look[0], ey + look[1], rx * 0.42 * pupil, ry * 0.46 * pupil, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#fff'; g.beginPath(); g.arc(x + look[0] - rx * 0.16, ey + look[1] - ry * 0.2, rx * 0.12, 0, Math.PI * 2); g.fill();
    }
    g.restore();
  };
  const closedEye = (x, up = true) => { g.lineWidth = 15; g.beginPath(); g.arc(x, ey + (up ? 22 : -10), 46, up ? Math.PI * 1.1 : Math.PI * 0.1, up ? Math.PI * 1.9 : Math.PI * 0.9, !up && false); g.stroke(); };
  const brow = (x, tilt, y = 228, len = 70) => { g.lineWidth = 15; g.beginPath(); g.moveTo(x - len / 2, y + tilt); g.lineTo(x + len / 2, y - tilt); g.stroke(); };
  const blush = () => { g.save(); g.fillStyle = 'rgba(235,110,110,0.35)'; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(cx + s * 205, 430, 52, 26, 0, 0, Math.PI * 2); g.fill(); } g.restore(); };
  g.translate(cx, ey); g.scale(1.55, 1.55); g.translate(-cx, -ey);
  g.lineWidth = 14;
  switch (expr) {
    case 'happy':
      closedEye(cx - ex); closedEye(cx + ex); blush();
      g.beginPath(); g.moveTo(cx - 95, 455); g.quadraticCurveTo(cx, 560, cx + 95, 455); g.closePath(); g.fillStyle = '#3a1414'; g.fill(); g.stroke();
      break;
    case 'surprised':
      eye(cx - ex, 64, 76, 0.75); eye(cx + ex, 64, 76, 0.75); brow(cx - ex, 0, 210); brow(cx + ex, 0, 210);
      g.beginPath(); g.ellipse(cx, 500, 34, 44, 0, 0, Math.PI * 2); g.fillStyle = '#3a1414'; g.fill(); g.stroke();
      break;
    case 'scared':
      eye(cx - ex, 66, 80, 0.45); eye(cx + ex, 66, 80, 0.45); brow(cx - ex, -14, 215); brow(cx + ex, 14, 215);
      g.beginPath(); g.moveTo(cx - 80, 520);
      for (let i = 0; i <= 8; i++) g.lineTo(cx - 80 + i * 20, 520 + (i % 2 ? -14 : 8));
      g.stroke();
      break;
    case 'determined':
      eye(cx - ex, 56, 54, 1, [6, 4]); eye(cx + ex, 56, 54, 1, [-6, 4]); brow(cx - ex, -18, 245, 84); brow(cx + ex, 18, 245, 84);
      g.beginPath(); g.moveTo(cx - 60, 480); g.quadraticCurveTo(cx, 465, cx + 60, 482); g.stroke();
      break;
    case 'singing':
      closedEye(cx - ex); closedEye(cx + ex); blush();
      g.beginPath(); g.ellipse(cx, 490, 48, 40, 0, 0, Math.PI * 2); g.fillStyle = '#3a1414'; g.fill(); g.stroke();
      break;
    case 'shout':
      eye(cx - ex, 60, 70, 0.55); eye(cx + ex, 60, 70, 0.55); brow(cx - ex, -20, 222, 84); brow(cx + ex, 20, 222, 84);
      g.beginPath(); g.ellipse(cx, 505, 62, 62, 0, 0, Math.PI * 2); g.fillStyle = '#3a1414'; g.fill(); g.stroke();
      g.fillStyle = '#c95a5a'; g.beginPath(); g.ellipse(cx, 540, 34, 16, 0, 0, Math.PI * 2); g.fill();
      break;
    case 'shut':
      g.lineWidth = 15; for (const s of [-1, 1]) { const x = cx + s * ex; g.beginPath(); g.moveTo(x - 50 * s, ey - 22); g.lineTo(x + 30 * s, ey); g.lineTo(x - 50 * s, ey + 22); g.stroke(); }
      brow(cx - ex, -14, 225); brow(cx + ex, 14, 225);
      g.beginPath(); g.moveTo(cx - 70, 505); for (let i = 0; i <= 7; i++) g.lineTo(cx - 70 + i * 20, 505 + (i % 2 ? -12 : 8)); g.stroke();
      break;
    case 'sleep':
      g.lineWidth = 14; for (const s of [-1, 1]) { g.beginPath(); g.arc(cx + s * ex, ey - 6, 40, Math.PI * 0.15, Math.PI * 0.85); g.stroke(); }
      blush(); g.beginPath(); g.moveTo(cx - 40, 480); g.quadraticCurveTo(cx, 505, cx + 40, 480); g.stroke();
      break;
    case 'panting':
      closedEye(cx - ex); closedEye(cx + ex); blush(); brow(cx - ex, 10, 235); brow(cx + ex, -10, 235);
      g.beginPath(); g.ellipse(cx, 495, 44, 34, 0, 0, Math.PI * 2); g.fillStyle = '#3a1414'; g.fill(); g.stroke();
      break;
    case 'smirk': // confident, one corner up (Tin when he already knows)
      eye(cx - ex, 58, 50, 1, [10, 2]); eye(cx + ex, 58, 50, 1, [10, 2]); brow(cx - ex, 4, 232); brow(cx + ex, 14, 222);
      g.beginPath(); g.moveTo(cx - 55, 490); g.quadraticCurveTo(cx + 10, 505, cx + 70, 462); g.stroke();
      break;
    case 'suspicious': // narrowed eyes, side glance, one brow lowered
      eye(cx - ex, 58, 34, 1, [-14, 2]); eye(cx + ex, 58, 34, 1, [-14, 2]); brow(cx - ex, -10, 244, 80); brow(cx + ex, 12, 206, 80);
      g.beginPath(); g.moveTo(cx - 50, 490); g.lineTo(cx + 50, 486); g.stroke();
      break;
    case 'thinking': // looking up and aside, mouth pursed to the side
      eye(cx - ex, 56, 64, 1, [18, -24]); eye(cx + ex, 56, 64, 1, [18, -24]); brow(cx - ex, 6, 220); brow(cx + ex, -6, 208);
      g.beginPath(); g.moveTo(cx + 5, 492); g.quadraticCurveTo(cx + 40, 478, cx + 75, 494); g.stroke();
      break;
    case 'sad':
      eye(cx - ex, 56, 66, 0.8, [0, 12]); eye(cx + ex, 56, 66, 0.8, [0, 12]); brow(cx - ex, 18, 226); brow(cx + ex, -18, 226);
      g.beginPath(); g.moveTo(cx - 55, 505); g.quadraticCurveTo(cx, 465, cx + 55, 505); g.stroke();
      break;
    case 'cry':
      eye(cx - ex, 56, 60, 0.9, [0, 10]); eye(cx + ex, 56, 60, 0.9, [0, 10]); brow(cx - ex, 18, 226); brow(cx + ex, -18, 226);
      g.save(); g.fillStyle = '#8FD0FF'; g.strokeStyle = '#2F6BD8'; g.lineWidth = 7; for (const sx of [-1, 1]) { g.beginPath(); g.moveTo(cx + sx * ex, ey + 60); g.quadraticCurveTo(cx + sx * (ex + 40), ey + 150, cx + sx * (ex + 28), ey + 240); g.lineTo(cx + sx * (ex - 4), ey + 240); g.quadraticCurveTo(cx + sx * (ex - 10), ey + 140, cx + sx * ex, ey + 60); g.fill(); g.stroke(); } g.restore();
      g.beginPath(); g.ellipse(cx, 505, 52, 38, 0, 0, Math.PI * 2); g.fillStyle = '#3a1414'; g.fill(); g.stroke();
      break;
    case 'angry':
      eye(cx - ex, 56, 46, 1, [6, 6]); eye(cx + ex, 56, 46, 1, [-6, 6]); brow(cx - ex, -28, 238, 96); brow(cx + ex, 28, 238, 96);
      g.beginPath(); g.moveTo(cx - 65, 500); g.quadraticCurveTo(cx, 460, cx + 65, 500); g.stroke();
      break;
    case 'embarrassed':
      eye(cx - ex, 56, 60, 0.8, [-8, 12]); eye(cx + ex, 56, 60, 0.8, [-8, 12]); blush(); brow(cx - ex, 12, 222); brow(cx + ex, -12, 222);
      g.beginPath(); g.moveTo(cx - 60, 490); for (let i = 0; i <= 6; i++) g.lineTo(cx - 60 + i * 20, 490 + (i % 2 ? -9 : 9)); g.stroke();
      g.save(); g.lineWidth = 8; g.strokeStyle = 'rgba(47,107,216,0.75)'; for (const sx of [-1, 1]) for (let k = 0; k < 3; k++) { g.beginPath(); g.moveTo(cx + sx * (ex + 80) + k * 14 * sx, ey + 80); g.lineTo(cx + sx * (ex + 70) + k * 14 * sx, ey + 150); g.stroke(); } g.restore();
      break;
    case 'wink':
      eye(cx - ex, 58, 64); closedEye(cx + ex); brow(cx - ex, 4, 215); brow(cx + ex, -6, 222);
      g.beginPath(); g.moveTo(cx - 70, 470); g.quadraticCurveTo(cx, 540, cx + 70, 466); g.stroke();
      break;
    case 'cunning': // villain grin: slit eyes, sharp brows, wide thin smile with teeth line
      eye(cx - ex, 58, 30, 1, [0, 0]); eye(cx + ex, 58, 30, 1, [0, 0]); brow(cx - ex, -22, 232, 96); brow(cx + ex, 22, 232, 96);
      g.beginPath(); g.moveTo(cx - 100, 468); g.quadraticCurveTo(cx, 560, cx + 100, 468); g.closePath(); g.fillStyle = '#fff'; g.fill(); g.stroke();
      g.lineWidth = 8; g.beginPath(); g.moveTo(cx - 84, 490); g.lineTo(cx + 84, 490); g.stroke();
      break;
    case 'deadpan': // flat, half-lidded
      eye(cx - ex, 58, 64, 1, [0, 6]); eye(cx + ex, 58, 64, 1, [0, 6]); g.save(); g.fillStyle = '#2B3550'; g.lineWidth = 0;
      for (const sx of [-1, 1]) { g.beginPath(); g.rect(cx + sx * ex - 66, ey - 76, 132, 70); g.fill(); } g.restore(); g.lineWidth = 14; for (const sx of [-1, 1]) { g.beginPath(); g.moveTo(cx + sx * ex - 62, ey - 8); g.lineTo(cx + sx * ex + 62, ey - 8); g.stroke(); }
      g.beginPath(); g.moveTo(cx - 45, 492); g.lineTo(cx + 45, 492); g.stroke();
      break;
    case 'awe': // sparkling eyes, small open mouth
      eye(cx - ex, 68, 78, 1.25); eye(cx + ex, 68, 78, 1.25); brow(cx - ex, 6, 205); brow(cx + ex, -6, 205);
      g.save(); g.fillStyle = '#fff'; for (const sx of [-1, 1]) { g.beginPath(); g.arc(cx + sx * ex + 14, ey + 18, 9, 0, 7); g.fill(); } g.restore();
      g.beginPath(); g.ellipse(cx, 498, 30, 26, 0, 0, Math.PI * 2); g.fillStyle = '#3a1414'; g.fill(); g.stroke();
      break;
    default: // neutral
      eye(cx - ex, 58, 64); eye(cx + ex, 58, 64);
      g.beginPath(); g.moveTo(cx - 55, 478); g.quadraticCurveTo(cx, 515, cx + 55, 478); g.stroke();
  }
  if (mouth >= 0) {   // lip-sync: wipe the drawn mouth and paint the requested shape (0 closed, 1 small, 2 half, 3 wide, 4 round)
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(cx - 232, 470, 464, 290);
    const my = 590; g.lineWidth = 20; g.strokeStyle = '#111'; g.lineCap = 'round'; g.fillStyle = '#3a1414';
    const oval = (rx, ry) => { g.beginPath(); g.ellipse(cx, my, rx, ry, 0, 0, Math.PI * 2); g.fill(); g.stroke(); };
    if (mouth === 0) { g.beginPath(); g.moveTo(cx - 62, my - 8); g.quadraticCurveTo(cx, my + 20, cx + 62, my - 8); g.stroke(); }
    else if (mouth === 1) oval(48, 26);
    else if (mouth === 2) oval(70, 48);
    else if (mouth === 3) { oval(100, 64); g.fillStyle = '#fff'; g.fillRect(cx - 52, my - 40, 104, 17); g.beginPath(); g.ellipse(cx, my + 36, 38, 14, 0, 0, Math.PI * 2); g.fillStyle = '#d9606a'; g.fill(); }
    else oval(44, 62);
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  faceCache.set(key, t);
  return t;
}

// ---------- Cloth textures ----------
function canvasTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
const texCache = new Map();
const uniformTexCache = {};
// painted school-uniform front: V collar, placket + buttons, chest pocket, optional red neckerchief (black ink outline, flat colours)
function uniformDecal(scarf) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 380; const g = c.getContext('2d'); g.lineJoin = 'round'; g.lineCap = 'round';
  const ink = '#1B1B1F';
  g.fillStyle = '#F3F1E8'; g.strokeStyle = ink; g.lineWidth = 5;
  g.beginPath(); g.moveTo(70, 0); g.lineTo(128, 98); g.lineTo(186, 0); g.stroke();           // V neckline
  for (const sx of [-1, 1]) { g.beginPath(); g.moveTo(128, 98); g.lineTo(128 + sx * 70, 12); g.lineTo(128 + sx * 86, 56); g.lineTo(128 + sx * 20, 124); g.closePath(); g.fill(); g.stroke(); }
  if (scarf) { g.fillStyle = '#C93A32'; g.beginPath(); g.moveTo(98, 70); g.lineTo(158, 70); g.lineTo(128, 190); g.closePath(); g.fill(); g.stroke(); g.fillStyle = '#A82C27'; g.beginPath(); g.arc(128, 82, 17, 0, 7); g.fill(); g.stroke(); }
  g.strokeStyle = '#7C828A'; g.lineWidth = 3; g.beginPath(); g.moveTo(128, scarf ? 190 : 124); g.lineTo(128, 372); g.stroke();
  g.fillStyle = '#9CA3AB'; for (const y of [175, 235, 295]) { if (scarf && y < 200) continue; g.beginPath(); g.arc(128, y, 5, 0, 7); g.fill(); }
  g.strokeStyle = ink; g.lineWidth = 4; g.fillStyle = 'rgba(0,0,0,0.05)'; g.beginPath(); g.roundRect(34, 168, 62, 70, 6); g.fill(); g.stroke();
  g.beginPath(); g.moveTo(34, 184); g.lineTo(96, 184); g.stroke();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
function stripeTex(a, b, n = 9) {
  const k = `s${a}${b}${n}`; if (texCache.has(k)) return texCache.get(k);
  const t = canvasTex(64, 256, (g, w, h) => { for (let i = 0; i < n * 2; i++) { g.fillStyle = i % 2 ? b : a; g.fillRect(0, i * h / (n * 2), w, h / (n * 2) + 1); } });
  texCache.set(k, t); return t;
}
function raincoatFrontTex(base) {
  const k = `coat${base}`; if (texCache.has(k)) return texCache.get(k);
  const t = canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(0,0,0,0.28)'; g.lineWidth = 6;
    g.beginPath(); g.moveTo(w / 2 + 18, 0); g.lineTo(w / 2 + 18, h); g.stroke(); // placket seam
    g.fillStyle = 'rgba(0,0,0,0.12)'; g.fillRect(w / 2 + 6, 0, 26, h);
    for (const x of [70, 300]) { // flap pockets
      g.strokeStyle = 'rgba(0,0,0,0.3)'; g.lineWidth = 5; g.strokeRect(x, 330, 140, 110);
      g.fillStyle = 'rgba(0,0,0,0.12)'; g.fillRect(x - 6, 322, 152, 34);
    }
    g.fillStyle = 'rgba(255,255,255,0.08)'; g.fillRect(0, 0, w, 40);
  });
  texCache.set(k, t); return t;
}

const matCache = new Map();
function mat(color, opts = {}) {
  const k = color + JSON.stringify(opts, (key, v) => (v && v.isTexture ? v.uuid : v));
  if (matCache.has(k)) return matCache.get(k);
  const m = opts.clearcoat
    ? new THREE.MeshPhysicalMaterial({ color, roughness: 0.4, ...opts })
    : new THREE.MeshStandardMaterial({ color, roughness: 0.62, ...opts });
  matCache.set(k, m); return m;
}

function part(geo, material, x, y, z, parent) {
  const m = new THREE.Mesh(geo, material); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; parent.add(m); return m;
}

// ---------- Minifig (toy-brick figure) pieces ----------
// default for the anime look; &char=r6 keeps the old avatar
const MINIFIG = (() => { const q = new URLSearchParams(globalThis.location?.search || ''); return q.get('char') !== 'r6' && q.get('look') === 'anime'; })();
const plastic = (color) => mat(color, { roughness: 0.32 });
function miniTorsoGeo() {   // trapezoid: narrow shoulders, wide waist
  const sh = new THREE.Shape(); sh.moveTo(-0.84, -0.95); sh.lineTo(0.84, -0.95); sh.lineTo(0.66, 0.99); sh.lineTo(-0.66, 0.99); sh.closePath();
  const g = new THREE.ExtrudeGeometry(sh, { depth: 0.8, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.04, bevelSegments: 2 }); g.translate(0, 0, -0.4); return g;
}
function miniHeadGeo() {
  const R = HEAD_R, H = 0.56, b = 0.14, p = [new THREE.Vector2(0, -H)];
  for (let i = 0; i <= 5; i++) { const a = -Math.PI / 2 + i * Math.PI / 10; p.push(new THREE.Vector2(R - b + Math.cos(a) * b, -H + b + Math.sin(a) * b)); }
  for (let i = 0; i <= 5; i++) { const a = i * Math.PI / 10; p.push(new THREE.Vector2(R - b + Math.cos(a) * b, H - b + Math.sin(a) * b)); }
  p.push(new THREE.Vector2(0, H)); return new THREE.LatheGeometry(p, 40);
}
function miniHand(parent, skin) {   // C-shaped clip hand
  part(new THREE.CylinderGeometry(0.15, 0.15, 0.24, 14), skin, 0, -0.9, 0, parent);
  const c = part(new THREE.TorusGeometry(0.21, 0.11, 10, 24, Math.PI * 1.5), skin, 0, -1.18, 0, parent);
  c.rotation.set(0, Math.PI / 2, -Math.PI / 4);
}

// painted outfit layers over the shirt / uniform (flat ink style): 'jacket' | 'vest' | 'sport' | 'cardigan' | 'aodai' | 'guard'
function outfitDecal(kind, col, trim) {
  const k = `o${kind}${col}${trim}`; if (uniformTexCache[k]) return uniformTexCache[k];
  const c = document.createElement('canvas'); c.width = 256; c.height = 380; const g = c.getContext('2d'); g.lineJoin = 'round'; g.lineCap = 'round';
  const poly = (pts, fill) => { g.beginPath(); pts.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](x, y)); g.closePath(); g.fillStyle = fill; g.fill(); g.strokeStyle = '#1B1B1F'; g.lineWidth = 6; g.stroke(); };
  const line = (x0, y0, x1, y1, w, col2) => { g.strokeStyle = col2; g.lineWidth = w; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); };
  if (kind === 'jacket' || kind === 'sport' || kind === 'cardigan') {
    for (const m of [0, 1]) { const X = (x) => (m ? 256 - x : x); poly([[X(8), 4], [X(72), 4], [X(104), 130], [X(100), 374], [X(8), 374]], col); line(X(26), 270, X(78), 250, 6, '#1B1B1F');
      if (kind === 'sport') { line(X(34), 20, X(34), 360, 12, trim); line(X(54), 20, X(54), 360, 6, trim); }
      if (kind === 'jacket') { line(X(72), 12, X(104), 132, 12, trim); line(X(86), 6, X(92), 110, 4, '#F3F1E8'); }
      if (kind === 'cardigan') for (const y of [200, 260, 320]) { g.fillStyle = trim; g.beginPath(); g.arc(X(90), y, 7, 0, 7); g.fill(); } }
  } else if (kind === 'vest') {
    poly([[30, 6], [78, 6], [128, 150], [178, 6], [226, 6], [232, 372], [24, 372]], col);
    for (let y = 185; y < 360; y += 34) line(34, y, 222, y, 4, 'rgba(255,255,255,0.18)');
    line(40, 350, 216, 350, 14, trim);
  } else if (kind === 'aodai') {
    poly([[40, 4], [216, 4], [222, 374], [34, 374]], col);
    line(128, 0, 196, 80, 6, '#1B1B1F'); line(100, 8, 156, 8, 16, trim);
    for (const [x, y] of [[70, 250], [96, 300], [66, 340], [180, 210]]) { g.fillStyle = trim; for (let i = 0; i < 5; i++) { g.beginPath(); g.arc(x + Math.cos(i * 1.26) * 12, y + Math.sin(i * 1.26) * 12, 8, 0, 7); g.fill(); } }
  } else if (kind === 'guard') {
    line(128, 0, 128, 374, 5, '#1B1B1F'); for (const x of [34, 160]) { poly([[x, 120], [x + 62, 120], [x + 62, 186], [x, 186]], col); }
    g.fillStyle = trim; g.strokeStyle = '#1B1B1F'; g.lineWidth = 4; g.beginPath(); g.arc(192, 88, 18, 0, 7); g.fill(); g.stroke(); line(20, 340, 236, 340, 34, '#1B1B1F'); poly([[108, 322], [148, 322], [148, 358], [108, 358]], trim);
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return (uniformTexCache[k] = t);
}
function flatDecal(tex, w, h, y, z, order, parent) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, transparent: true, polygonOffset: true, polygonOffsetFactor: -3 - order, polygonOffsetUnits: -3 - order, depthWrite: false }));
  m.position.set(0, y, z); m.renderOrder = order; parent.add(m); return m;
}

// ---------- Avatar ----------
// style: {skin, shirt, shirtTex, pants, shoe, hair, hairStyle:'mop'|'cap'|'bun'|'none', capColor, coat:true, bag:true}
export function makeAvatar(style = {}) {
  const s = { skin: '#E9BE95', shirt: '#D2382B', pants: '#22385C', shoe: '#ECEBE6', hair: '#3B2619', hairStyle: 'mop', ...style };
  if (MINIFIG && s.stripes) s.shirt = s.stripes[0];
  if (s.stripes && !s.shirtTex) s.shirtTex = stripeTex(...s.stripes);
  const root = new THREE.Group();
  const body = new THREE.Group(); root.add(body);
  const skin = mat(s.skin, { roughness: 0.55 });

  // Legs (pivot at hip)
  const legs = [];
  if (MINIFIG) part(rbox(1.68, 0.26, 0.8, 0.05), plastic(s.pants), 0, 2.02, 0, body);   // hip piece
  for (const side of [-1, 1]) {
    const leg = new THREE.Group(); leg.position.set(side * (MINIFIG ? 0.43 : 0.4), 2, 0); body.add(leg);
    if (MINIFIG) { part(rbox(0.8, 1.66, 0.8, 0.06), plastic(s.pants), 0, -1.0, 0, leg); part(rbox(0.8, 0.34, 1.04, 0.06), plastic(s.pants), 0, -1.82, 0.12, leg); legs.push(leg); continue; }
    part(rbox(0.64, 1.72, 0.7, 0.26), mat(s.pants, { roughness: 0.85 }), 0, -0.86, 0, leg);
    part(rbox(0.7, 0.34, 1.0, 0.15), mat(s.shoe, { roughness: 0.6 }), 0, -1.83, 0.06, leg);
    part(rbox(0.72, 0.08, 1.02, 0.03), mat('#3a3a3f', { roughness: 0.9 }), 0, -1.97, 0.06, leg);
    legs.push(leg);
  }
  // Torso
  const torso = new THREE.Group(); torso.position.y = 3; body.add(torso);
  if (s.coat && !MINIFIG) {
    const front = raincoatFrontTex(s.shirt);
    const coatMats = [mat(s.shirt, { clearcoat: 0.7, clearcoatRoughness: 0.25 })];
    const coatMesh = part(rbox(2.16, 2.36, 1.16, 0.16), coatMats[0], 0, -0.16, 0, torso);
    // front panel carries seams & pockets
    const panel = new THREE.Mesh(new THREE.PlaneGeometry(2.0, 2.2), mat('#ffffff', { map: front, clearcoat: 0.7, clearcoatRoughness: 0.25, roughness: 0.38 }));
    panel.position.set(0, -0.16, 0.585); torso.add(panel); panel.receiveShadow = true;
    // hood rolled behind neck + toggles
    part(rbox(1.7, 0.42, 0.62, 0.2), mat(s.shirt, { clearcoat: 0.5, roughness: 0.45, color: new THREE.Color(s.shirt).multiplyScalar(0.82) }), 0, 1.05, -0.32, torso);
    for (const y of [0.55, 0.05, -0.45]) part(rbox(0.26, 0.11, 0.1, 0.04), mat('#F2C230', { roughness: 0.5 }), 0.06, y, 0.62, torso);
    coatMesh.userData.coat = true;
  } else {
    const m = s.shirtTex ? mat('#ffffff', { map: s.shirtTex, roughness: 0.75 }) : mat(s.shirt, { roughness: 0.75 });
    part(MINIFIG ? miniTorsoGeo() : rbox(1.55, 2.0, 0.88, 0.3), MINIFIG ? plastic(s.shirt) : m, 0, 0, 0, torso);
    if (s.uniform) {   // school uniform: painted on (flat ink-line decal, no 3D collar/pocket)
      const key = 'u' + (s.scarf ? 1 : 0);
      if (!uniformTexCache[key]) uniformTexCache[key] = uniformDecal(!!s.scarf);
      const dec = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 1.9), new THREE.MeshBasicMaterial({ map: uniformTexCache[key], transparent: true, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3, depthWrite: false, toneMapped: true }));
      dec.position.set(0, -0.02, MINIFIG ? 0.447 : 0.452); dec.renderOrder = 1; torso.add(dec);
      if (s.scarf) part(rbox(1.3, 0.22, MINIFIG ? 0.92 : 1.0, 0.1), mat('#C93A32', { roughness: 0.8 }), 0, 0.97, MINIFIG ? 0.0 : 0.03, torso);
    }
  }
  if (MINIFIG && s.outfit) flatDecal(outfitDecal(s.outfit, s.outfitColor || '#2C3E6B', s.trim || '#E8C547'), 1.36, 1.94, -0.02, 0.452, 2, torso);
  if (MINIFIG && s.badge) { const b = new THREE.Mesh(new THREE.CircleGeometry(0.11, 20), mat(s.badge, { roughness: 0.3 })); b.position.set(0.36, 0.42, 0.47); b.renderOrder = 3; torso.add(b); }
  if (MINIFIG && s.skirt) { const sk = part(new THREE.CylinderGeometry(0.6, 0.86, 0.72, 4, 1), plastic(s.skirt), 0, 1.86, 0.0, body); sk.rotation.y = Math.PI / 4; sk.scale.set(1.42, 1, 0.82); sk.geometry = sk.geometry; }
  // Arms (pivot at shoulder)
  const arms = [];
  for (const side of [-1, 1]) {
    const arm = new THREE.Group(); arm.position.set(side * (MINIFIG ? 0.94 : 0.98), MINIFIG ? 3.7 : 3.8, 0); body.add(arm);
    const sleeveCol = s.uniform ? mat(new THREE.Color(s.shirt).multiplyScalar(0.9).getStyle(), { roughness: 0.75 }) : s.coat ? mat(s.shirt, { clearcoat: 0.7, clearcoatRoughness: 0.25 }) : (s.shirtTex ? mat('#ffffff', { map: s.shirtTex, roughness: 0.75 }) : mat(s.shirt, { roughness: 0.75 }));
    // upper arm (shoulder pivot) + forearm (elbow pivot at y = -0.92) so the elbow can bend
    const ew = s.coat ? 0.8 : s.uniform ? 0.6 : 0.56;
    if (MINIFIG) {
      const sc = plastic(['jacket', 'sport', 'cardigan', 'aodai'].includes(s.outfit) ? (s.outfitColor || '#2C3E6B') : s.shirt);
      part(new THREE.SphereGeometry(0.27, 16, 12), sc, 0, 0, 0, arm);
      part(new THREE.CylinderGeometry(0.26, 0.24, 0.94, 16), sc, 0, -0.46, 0, arm);
      const fore = new THREE.Group(); fore.position.set(0, -0.92, 0); arm.add(fore); arm.userData.fore = fore;
      part(new THREE.SphereGeometry(0.24, 14, 10), sc, 0, 0, 0, fore);
      part(new THREE.CylinderGeometry(0.24, 0.23, 0.8, 16), sc, 0, -0.4, 0, fore);
      miniHand(fore, skin);
      const hand = new THREE.Group(); hand.position.set(0, -1.1, 0); fore.add(hand); arm.userData.hand = hand; arms.push(arm); continue;
    }
    part(new THREE.SphereGeometry(ew * 0.56, 14, 10), sleeveCol, 0, 0.02, 0, arm);   // shoulder ball hides the seam to the torso
    part(rbox(ew, 1.0, ew, 0.24), sleeveCol, 0, -0.46, 0, arm);
    const fore = new THREE.Group(); fore.position.set(0, -0.92, 0); arm.add(fore); arm.userData.fore = fore;
    part(new THREE.SphereGeometry(ew * 0.52, 14, 10), sleeveCol, 0, 0, 0, fore);   // elbow joint
    if (s.uniform) { part(rbox(0.46, 1.0, 0.46, 0.2), skin, 0, -0.52, 0, fore); part(new THREE.SphereGeometry(0.29, 16, 12), skin, 0, -1.08, 0, fore); }
    else { part(rbox(ew * 0.96, 0.55, ew * 0.96, 0.22), sleeveCol, 0, -0.3, 0, fore); part(rbox(0.46, 0.4, 0.46, 0.16), skin, 0, -0.76, 0, fore); part(new THREE.SphereGeometry(0.29, 16, 12), skin, 0, -1.0, 0, fore); }
    const hand = new THREE.Group(); hand.position.set(0, -1.1, 0); fore.add(hand);
    arm.userData.hand = hand;
    arms.push(arm);
  }
  // Bag + strap
  if (s.bag) {   // school backpack on the back (no strap across the chest); two short flat straps over the shoulders
    part(rbox(1.4, 1.7, 0.55, 0.2), mat('#2C4A86', { roughness: 0.8 }), 0, 3.0, -0.78, body);
    part(rbox(1.0, 0.7, 0.2, 0.1), mat('#243C70', { roughness: 0.8 }), 0, 2.8, -1.1, body);
  }
  // Head
  const head = new THREE.Group(); head.position.y = 4.68; body.add(head);
  part(rbox(0.7, 0.2, 0.7, 0.06), skin, 0, -0.62, 0, head); // neck
  const headMesh = part(MINIFIG ? miniHeadGeo() : headGeometry(), skin, 0, 0, 0, head);
  if (MINIFIG) part(new THREE.CylinderGeometry(0.36, 0.36, 0.2, 24), skin, 0, 0.65, 0, head);   // top stud
  const faceMat = new THREE.MeshStandardMaterial({ map: faceTexture('neutral'), transparent: true, roughness: 0.55, polygonOffset: true, polygonOffsetFactor: -2, depthWrite: false });
  const face = new THREE.Mesh(new THREE.CylinderGeometry(HEAD_R + 0.006, HEAD_R + 0.006, 0.9, 40, 1, true, -0.95, 1.9), faceMat);
  face.renderOrder = 2; head.add(face);
  // Hair / hats
  const hairMat = mat(s.hair, { roughness: 0.7 });
  if (s.hairStyle === 'mop') {
    part(rbox(1.38, 0.42, 1.38, 0.16), hairMat, 0, 0.6, -0.02, head);
    part(rbox(1.36, 0.9, 0.36, 0.14), hairMat, 0, 0.22, -0.52, head);
    for (const [x, w, h] of [[-0.42, 0.42, 0.3], [0.02, 0.5, 0.24], [0.44, 0.4, 0.34]]) {
      const f = part(rbox(w, h, 0.3, 0.1), hairMat, x, 0.42, 0.5, head); f.rotation.z = x * 0.35;
    }
    for (const sx of [-1, 1]) part(rbox(0.26, 0.6, 0.9, 0.1), hairMat, sx * 0.62, 0.28, -0.08, head);
  } else if (s.hairStyle === 'cap') {
    part(rbox(1.36, 0.36, 1.36, 0.16), mat(s.capColor || '#24375C', { roughness: 0.75 }), 0, 0.62, 0, head);
    part(rbox(1.2, 0.08, 0.6, 0.04), mat(s.capColor || '#24375C', { roughness: 0.75 }), 0, 0.5, 0.82, head);
  } else if (s.hairStyle === 'bun') {
    part(rbox(1.34, 0.34, 1.34, 0.16), hairMat, 0, 0.6, 0, head);
    part(new THREE.SphereGeometry(0.38, 20, 14), hairMat, 0, 0.95, -0.3, head);
    part(rbox(1.34, 0.8, 0.3, 0.12), hairMat, 0, 0.25, -0.52, head);
  } else if (s.hairStyle === 'side') {   // side-swept fringe
    part(rbox(1.4, 0.4, 1.4, 0.18), hairMat, 0, 0.6, -0.02, head); part(rbox(1.36, 0.86, 0.36, 0.14), hairMat, 0, 0.22, -0.52, head);
    const f = part(rbox(1.0, 0.3, 0.34, 0.13), hairMat, -0.16, 0.5, 0.5, head); f.rotation.z = 0.24;
    const t = part(rbox(0.5, 0.24, 0.5, 0.11), hairMat, 0.3, 0.84, 0.1, head); t.rotation.z = -0.35;
    for (const sx of [-1, 1]) part(rbox(0.24, 0.55, 0.9, 0.1), hairMat, sx * 0.62, 0.3, -0.08, head);
  } else if (s.hairStyle === 'spiky') {
    part(rbox(1.36, 0.36, 1.36, 0.14), hairMat, 0, 0.58, -0.02, head); part(rbox(1.34, 0.72, 0.32, 0.12), hairMat, 0, 0.28, -0.52, head);
    for (const [x, z, h] of [[-0.42, 0.3, 0.46], [0, 0.38, 0.62], [0.42, 0.3, 0.46], [-0.25, -0.2, 0.5], [0.25, -0.2, 0.5]]) { const c = part(new THREE.ConeGeometry(0.24, h, 8), hairMat, x, 0.72 + h / 2, z, head); c.rotation.z = -x * 0.6; c.rotation.x = z * 0.4; }
  } else if (s.hairStyle === 'pony') {
    part(rbox(1.4, 0.4, 1.4, 0.18), hairMat, 0, 0.6, -0.02, head); part(rbox(1.36, 0.95, 0.34, 0.14), hairMat, 0, 0.18, -0.52, head);
    const f = part(rbox(1.2, 0.22, 0.3, 0.1), hairMat, 0.04, 0.52, 0.52, head); f.rotation.z = -0.08;
    for (const sx of [-1, 1]) part(rbox(0.22, 0.95, 0.5, 0.1), hairMat, sx * 0.63, 0.06, -0.12, head);
    const p = part(rbox(0.46, 1.1, 0.42, 0.2), hairMat, 0, 0.1, -0.98, head); p.rotation.x = 0.4;
    part(rbox(0.5, 0.18, 0.3, 0.08), mat(s.clip || '#D94A55', { roughness: 0.4 }), 0, 0.66, -0.74, head);
  } else if (s.hairStyle === 'beret') {
    const b = part(new THREE.CylinderGeometry(0.78, 0.72, 0.22, 28), mat(s.capColor || '#2b2b33', { roughness: 0.85 }), 0.08, 0.66, 0, head); b.rotation.z = -0.12;
  }

  if (MINIFIG && s.glasses) { const gm = mat(s.glasses, { roughness: 0.3 }); for (const sx of [-1, 1]) { const r = part(new THREE.TorusGeometry(0.17, 0.028, 8, 28), gm, sx * 0.21, 0.08, HEAD_R + 0.035, head); r.rotation.y = sx * 0.3; } part(new THREE.BoxGeometry(0.12, 0.035, 0.03), gm, 0, 0.1, HEAD_R + 0.06, head); }
  if (MINIFIG && s.moustache) for (const sx of [-1, 1]) { const m = part(rbox(0.24, 0.08, 0.08, 0.035), mat(s.moustache, { roughness: 0.8 }), sx * 0.12, -0.2, HEAD_R + 0.02, head); m.rotation.z = -sx * 0.22; }

  const api = {
    root, body, head, torso, arms, legs, face, faceMat,
    setFace(expr, mouth = -1) { faceMat.map = faceTexture(expr, mouth); faceMat.needsUpdate = true; },
    pose({ walk = 0, phase = 0, breathe = 0, armL = 0, armR = 0, armRz = 0, armLz = 0, headY = 0, headX = 0, elbowL, elbowR } = {}) {
      const sw = Math.sin(phase) * walk;
      legs[0].rotation.x = sw * 0.75; legs[1].rotation.x = -sw * 0.75;
      arms[0].rotation.x = -sw * 0.75 + armL; arms[1].rotation.x = sw * 0.75 + armR;
      arms[0].rotation.z = armLz + 0.09; arms[1].rotation.z = armRz - 0.09;
      // elbow: natural slight bend, more when the arm is raised forward (negative x), swings with the walk
      const eb = (x, w) => -(0.14 + 0.62 * Math.max(0, Math.min(1, -x / 1.7))) - 0.25 * Math.max(0, w);
      arms[0].userData.fore.rotation.x = elbowL ?? eb(arms[0].rotation.x, -sw); arms[1].userData.fore.rotation.x = elbowR ?? eb(arms[1].rotation.x, sw);
      body.position.y = Math.abs(Math.cos(phase)) * 0.12 * walk; body.rotation.z = Math.sin(phase) * 0.035 * walk; torso.rotation.y = -sw * 0.16 + headY * 0.15; torso.rotation.z = breathe * 0.012 + armRz * 0.04 - armLz * 0.04;
      torso.scale.y = 1 + breathe * 0.012;
      head.rotation.set(headX, headY, 0);
    },
  };
  addOutline(root);
  return api;
}

export const STRIPES = stripeTex;

// Random townsperson palette
export function randomStyle(rand) {
  const skins = ['#EAB892', '#CC8E69', '#7C5C46', '#F1D0B2', '#A0714F', '#E3B38C'];
  const pants = ['#22385C', '#2E2E33', '#5A4A3A', '#3E5C7A', '#6B6F78', '#7A2E2E'];
  const solids = ['#3E8C8C', '#C8423B', '#E9C46A', '#5B7DB1', '#7FA36B', '#B56576', '#F2EEE6'];
  const hairs = ['#2B1B12', '#5A3A22', '#C9A36A', '#8A8A8A', '#1C1C1C', '#A0522D'];
  const pick = a => a[Math.floor(rand() * a.length)];
  const r = rand();
  const st = { skin: pick(skins), pants: pick(pants), hair: pick(hairs), shoe: pick(['#2b2b2b', '#ECEBE6', '#6b4a33']), hairStyle: pick(['mop', 'cap', 'bun', 'beret', 'none', 'mop']), capColor: pick(['#24375C', '#2b2b33', '#C8423B', '#E9E4D8']) };
  if (r < 0.4) st.shirtTex = stripeTex('#F2EEE6', pick(['#24375C', '#24375C', '#B8322C']));
  else st.shirt = pick(solids);
  return st;
}
