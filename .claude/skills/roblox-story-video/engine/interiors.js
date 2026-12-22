// Extra interiors for the series (cool palette): corridor, library (+ back room), guard room, bedroom. All return { group, ceil, marks, cams }.
// marks: named standing/sitting spots {x,y,z,ry,sit?}; cams: named wide camera presets {p:[x,y,z], l:[x,y,z], fov}.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export function canvasTex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; }
const M = (o) => new THREE.MeshStandardMaterial(o);
const FONT = "'Be Vietnam Pro',system-ui,sans-serif";
function room(scene, W, D, H, { wall = '#F1F5FA', band = '#8FB4DE', floor = '#CFDBEA', ceilCol = '#F6F8FC', lights = 2 } = {}) {
  const group = new THREE.Group(); scene.add(group); const ceil = new THREE.Group(); group.add(ceil);
  const add = (geo, mat, x, y, z, p = group, sh = true) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = sh; m.receiveShadow = true; p.add(m); return m; };
  const wallM = M({ color: wall });
  add(new THREE.BoxGeometry(W + 2, 1, D + 2), M({ color: floor }), 0, -0.5, 0);
  add(new THREE.BoxGeometry(W + 2, H, 1), wallM, 0, H / 2, -D / 2 - 0.5); add(new THREE.BoxGeometry(W + 2, H, 1), wallM, 0, H / 2, D / 2 + 0.5);
  add(new THREE.BoxGeometry(1, H, D + 2), wallM, -W / 2 - 0.5, H / 2, 0); add(new THREE.BoxGeometry(1, H, D + 2), wallM, W / 2 + 0.5, H / 2, 0);
  for (const [bx, bz, bw, bd] of [[0, -D / 2 + 0.07, W, 0.14], [0, D / 2 - 0.07, W, 0.14], [-W / 2 + 0.07, 0, 0.14, D], [W / 2 - 0.07, 0, 0.14, D]]) add(new THREE.BoxGeometry(bw, 4, bd), M({ color: band }), bx, 2, bz, group, false);
  for (const [bx, bz, bw, bd] of [[0, -D / 2 + 0.09, W, 0.18], [0, D / 2 - 0.09, W, 0.18], [-W / 2 + 0.09, 0, 0.18, D], [W / 2 - 0.09, 0, 0.18, D]]) add(new THREE.BoxGeometry(bw, 0.55, bd), M({ color: '#4C78B8' }), bx, H - 1.3, bz, group, false);   // frieze stripe
  add(new THREE.BoxGeometry(W + 2, 0.8, D + 2), M({ color: ceilCol }), 0, H + 0.4, 0, ceil, false);
  const nx = Math.max(1, Math.round(W / 14)), nz = Math.max(1, Math.round(D / 14));
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) add(new THREE.BoxGeometry(8, 0.25, 2), M({ color: '#fff', emissive: '#EAF4FF', emissiveIntensity: 1.2 }), -W / 2 + (i + 0.5) * W / nx, H - 0.05, -D / 2 + (j + 0.5) * D / nz, ceil, false);
  return { group, ceil, add, W, D, H };
}
function windowCut(r, side, z, w, sill, top) { /* simple glass pane + frame on wall plane x = side*(W/2) */
  const { add, W, group } = r; const x = side * (W / 2 - 0.15);
  add(new THREE.PlaneGeometry(w, top - sill), M({ color: '#BFD8F4', transparent: true, opacity: 0.35, depthWrite: false }), x, (sill + top) / 2, z, group, false).rotation.y = side < 0 ? Math.PI / 2 : -Math.PI / 2;
  const fm = M({ color: '#FFFFFF' }); for (const [sx, sy, sz, px, py, pz] of [[0.3, top - sill, 0.3, x, (sill + top) / 2, z - w / 2], [0.3, top - sill, 0.3, x, (sill + top) / 2, z + w / 2], [0.3, 0.3, w, x, sill, z], [0.3, 0.3, w, x, top, z]]) add(new THREE.BoxGeometry(sx, sy, sz), fm, px, py, pz, group, false);
}
function boardTex(lines, { bg = '#DDE6F2', fg = '#2A3A66', title = '', w = 768, h = 512 } = {}) {
  return canvasTex(w, h, (g, W, H) => { g.fillStyle = bg; g.fillRect(0, 0, W, H); g.fillStyle = '#2F5FB8'; g.fillRect(0, 0, W, 78); g.fillStyle = '#fff'; g.font = `800 46px ${FONT}`; g.textBaseline = 'middle'; g.fillText(title, 28, 40);
    g.fillStyle = fg; g.font = `600 34px ${FONT}`; lines.forEach((l, i) => g.fillText(l, 28, 130 + i * 56)); });
}

// shared wall poster / banner helpers
export function posterTexture(col, k) { return canvasTex(128, 168, (g) => { g.fillStyle = '#FBFAF4'; g.fillRect(0, 0, 128, 168); g.fillStyle = col; g.fillRect(8, 8, 112, 44); g.fillStyle = '#FFF'; g.fillRect(20, 22, 88, 8); g.fillStyle = col + '99'; if (k % 2) { g.beginPath(); g.arc(64, 98, 30, 0, 7); g.fill(); } else g.fillRect(24, 64, 80, 66); g.fillStyle = '#9AA0AD'; for (let q = 0; q < 3; q++) g.fillRect(16, 138 + q * 8, 96 - q * 14, 3); }); }
function wallPosters(add, group, n, x0, dx, y, z, ry, sx = 2.6, sy = 3.4) { const cols = ['#F2A33A', '#4AA3DF', '#7BC67B', '#E8657A', '#9B7EDC', '#F5D547']; for (let i = 0; i < n; i++) { const p = add(new THREE.PlaneGeometry(sx, sy), new THREE.MeshStandardMaterial({ map: posterTexture(cols[i % 6], i), roughness: 0.9 }), x0 + i * dx, y, z, group, false); p.rotation.y = ry; } }
export function buildCorridor({ scene }) {
  const r = room(scene, 90, 16, 11.5, { floor: '#D6CFC1', wall: '#EDE9DC', band: '#8FB0BC' }); const { add, group } = r;
  const lockM = ['#4B6FC8', '#35A0C9', '#5F8FD4', '#3E9E9A']; for (let i = 0; i < 24; i++) add(new THREE.BoxGeometry(3.0, 6.3, 1.4), M({ color: '#808B94', metalness: 0.35, roughness: 0.55 }), -40 + i * 3.4, 3.15, -8 + 0.7);
  for (let i = 0; i < 5; i++) { add(new THREE.BoxGeometry(0.5, 7.3, 3.2), M({ color: '#7A5230' }), -34 + i * 17, 3.65, 8 - 0.4, group, false); add(new THREE.BoxGeometry(0.2, 5, 4), M({ color: '#BFD8F4', transparent: true, opacity: .55 }), -34 + i * 17, 5.0, 8 - 0.7, group, false); }
  { const cols = ['#F2A33A', '#4AA3DF', '#7BC67B', '#E8657A', '#9B7EDC', '#F5D547'];
    const pt = (col, k) => canvasTex(128, 168, (g) => { g.fillStyle = '#FBFAF4'; g.fillRect(0, 0, 128, 168); g.fillStyle = col; g.fillRect(8, 8, 112, 44); g.fillStyle = '#FFF'; g.fillRect(20, 22, 88, 8); g.fillStyle = col + '99'; if (k % 2) { g.beginPath(); g.arc(64, 98, 30, 0, 7); g.fill(); } else g.fillRect(24, 64, 80, 66); g.fillStyle = '#9AA3AD'; for (let q = 0; q < 3; q++) g.fillRect(16, 138 + q * 8, 96 - q * 14, 3); });
    for (let i = 0; i < 14; i++) { const x = -40 + i * 6.2 + (i % 3) * 0.7; add(new THREE.PlaneGeometry(2.6, 3.4), new THREE.MeshStandardMaterial({ map: pt(cols[i % 6], i), roughness: 0.9 }), x, 8.6, -8 + 0.12, group, false); } }
  // notice board with the Van meeting schedule (clue 3) and timetable
  const nb = add(new THREE.PlaneGeometry(10, 6.6), new THREE.MeshStandardMaterial({ map: boardTex(['Họp tổ Văn', '8:50 – 10:10', 'Phòng họp, lầu ba', 'Chủ trì: cô Lan'], { title: 'THÔNG BÁO' }), roughness: 0.9 }), -8, 6.2, -6.2, group, false); nb.userData.board = 'meeting';
  add(new THREE.BoxGeometry(10.8, 7.4, 0.3), M({ color: '#2F5FB8' }), -8, 6.2, -6.4, group, false);
  window.__notice = nb;
  const marks = { a: { x: -14, y: 0, z: 2, ry: Math.PI / 2 }, b: { x: -10, y: 0, z: 3.4, ry: -Math.PI / 2 }, board: { x: -8, y: 0, z: -4, ry: Math.PI }, c: { x: 14, y: 0, z: 2, ry: 0 }, d: { x: 18, y: 0, z: 3, ry: Math.PI }, run: { x: 30, y: 0, z: 1, ry: -Math.PI / 2 } };
  const cams = { wide: { p: [-34, 8, 5], l: [-2, 5.5, -1], fov: 55 }, wide2: { p: [30, 7.5, 4], l: [-5, 5, 0], fov: 52 }, board: { p: [-8, 7.2, 7.2], l: [-8, 7.2, -6], fov: 38 } };
  return { group, ceil: r.ceil, marks, cams, notice: nb };
}
export function buildLibrary({ scene }) {
  const r = room(scene, 56, 36, 11.5, { floor: '#B9A88C', wall: '#EDE9DC', band: '#9B7448' }); const { add, group } = r;
  windowCut(r, -1, -6, 7, 3.4, 8.6); windowCut(r, -1, 6, 7, 3.4, 8.6);
  const bk = ['#4B6FC8', '#35A0C9', '#7C8EF0', '#F4F8FF', '#3E9E9A', '#5F8FD4', '#9CB8E8'];
  const R = (() => { let s = 7; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
  const shelf = (x, z, ry, len = 14) => { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; group.add(g);
    add(new THREE.BoxGeometry(len, 7, 2.6), M({ color: '#8A6842' }), 0, 3.5, 0, g); for (let y = 0; y < 4; y++) { let xx = -len / 2 + 0.5; while (xx < len / 2 - 0.5) { const w = 0.35 + R() * 0.4, h = 1.0 + R() * 0.5; add(new THREE.BoxGeometry(w, h, 1.9), M({ color: bk[Math.floor(R() * bk.length)] }), xx + w / 2, 0.4 + y * 1.65 + h / 2, 0.75, g, false); xx += w + 0.04; } } };
  for (let i = 0; i < 3; i++) shelf(-10 + i * 16, -16.5, 0);
  wallPosters(add, group, 8, -22, 6.4, 8.4, 18 - 0.14, Math.PI, 3.2, 4.2);
  for (let i = 0; i < 4; i++) { const p = add(new THREE.PlaneGeometry(3.2, 4.2), new THREE.MeshStandardMaterial({ map: posterTexture(['#4AA3DF', '#7BC67B', '#F2A33A', '#9B7EDC'][i], i + 1), roughness: 0.9 }), 28 - 0.14, 8.4, -9 + i * 6, group, false); p.rotation.y = -Math.PI / 2; }
  // reading tables
  for (const [x, z] of [[-14, 6], [-2, 8], [10, 4]]) { add(new RoundedBoxGeometry(10, 0.25, 4.2, 2, 0.06), M({ color: '#C99B63' }), x, 2.8, z); for (const sx of [-4.4, 4.4]) for (const sz of [-1.8, 1.8]) add(new THREE.BoxGeometry(0.3, 2.7, 0.3), M({ color: '#3C4248' }), x + sx, 1.35, z + sz, group, false); }
  // librarian counter
  add(new RoundedBoxGeometry(12, 3.4, 3.2, 2, 0.1), M({ color: '#8A6842' }), 4, 1.7, -10); add(new THREE.BoxGeometry(12.6, 0.3, 3.8), M({ color: '#D9D2C2' }), 4, 3.55, -10);
  // book trolley (xe đẩy sách) with cloth cover, in the back room corner (visible through opening on the right)
  const tr = new THREE.Group(); tr.position.set(22, 0, 12); group.add(tr);
  add(new THREE.BoxGeometry(6, 0.3, 3), M({ color: '#9CB8E8' }), 0, 1.2, 0, tr); add(new THREE.BoxGeometry(6, 0.3, 3), M({ color: '#9CB8E8' }), 0, 2.9, 0, tr);
  for (const sx of [-2.8, 2.8]) for (const sz of [-1.3, 1.3]) { add(new THREE.BoxGeometry(0.25, 3.0, 0.25), M({ color: '#3C4248' }), sx, 1.6, sz, tr, false); add(new THREE.CylinderGeometry(0.5, 0.5, 0.35, 14), M({ color: '#2A3A66' }), sx, 0.5, sz, tr, false).rotation.x = Math.PI / 2; }
  const cloth = add(new RoundedBoxGeometry(5.8, 3.2, 3.2, 3, 0.5), M({ color: '#D7E3F4' }), 0, 4.5, 0, tr); tr.userData.cloth = cloth;
  const marks = { desk: { x: 4, y: 0, z: -7.4, ry: 0 }, front: { x: 4, y: 0, z: -6.5, ry: Math.PI }, door: { x: -20, y: 0, z: 14, ry: 0 }, trolley: { x: 22, y: 0, z: 8.5, ry: Math.PI }, table: { x: -2, y: 0, z: 4, ry: Math.PI }, shelf: { x: -2, y: 0, z: -12, ry: Math.PI }, c1: { x: -8, y: 0, z: 10, ry: Math.PI }, c2: { x: -4, y: 0, z: 11, ry: Math.PI }, c3: { x: 0, y: 0, z: 10.5, ry: Math.PI }, c4: { x: 4, y: 0, z: 11, ry: Math.PI } };
  const cams = { wide: { p: [-22, 9, 15], l: [4, 5, -4], fov: 55 }, wide2: { p: [24, 8, -10], l: [-4, 5, 6], fov: 52 }, trolley: { p: [22, 6.5, 2.5], l: [22, 4.6, 12], fov: 40 } };
  return { group, ceil: r.ceil, marks, cams, trolley: tr };
}
export function buildGuardRoom({ scene }) {
  const r = room(scene, 28, 22, 11.5, { floor: '#CFC8B8', wall: '#EDE9DC', band: '#8FB0BC' }); const { add, group } = r;
  add(new RoundedBoxGeometry(12, 0.25, 4.4, 2, 0.06), M({ color: '#C99B63' }), 0, 2.8, -4); for (const sx of [-5.6, 5.6]) add(new THREE.BoxGeometry(0.4, 2.7, 4), M({ color: '#8A6842' }), sx, 1.35, -4, group, false);
  wallPosters(add, group, 3, -9, 4.5, 8.6, 11 - 0.14, Math.PI, 2.6, 3.4); wallPosters(add, group, 1, 14 - 0.14, 0, 8.4, 0, -Math.PI / 2, 2.4, 3.1);
  // key rack on the wall: rows of hooks with keys
  add(new THREE.BoxGeometry(10, 6, 0.4), M({ color: '#8A6842' }), 0, 6.8, -10.8, group, false);
  for (let i = 0; i < 4; i++) for (let j = 0; j < 7; j++) add(new THREE.BoxGeometry(0.35, 1, 0.2), M({ color: '#D9B44A', metalness: 0.6 }), -4 + j * 1.35, 8.5 - i * 1.4, -10.5, group, false);
  // teapot + cups
  add(new THREE.CylinderGeometry(0.8, 0.9, 1, 14), M({ color: '#F4F8FF' }), -4, 3.1, -4.4, group, false); add(new THREE.SphereGeometry(0.85, 12, 8), M({ color: '#F4F8FF' }), -4, 3.95, -4.4, group, false);
  const logTex = canvasTex(512, 320, (g, W, H) => { g.fillStyle = '#F4F8FF'; g.fillRect(0, 0, W, H); g.fillStyle = '#2F5FB8'; g.fillRect(0, 0, W, 54); g.fillStyle = '#fff'; g.font = `800 30px ${FONT}`; g.textBaseline = 'middle'; g.fillText('SỔ MƯỢN CHÌA KHÓA', 16, 28); g.fillStyle = '#2A3A66'; g.font = `600 24px ${FONT}`;
    [['8:10', 'Thầy Đạt – phòng Lý', 'Đạt'], ['8:55', 'Bác lao công – kho', 'Hà'], ['9:40', 'Cô Lan – tủ lớp 8A', 'Lan']].forEach((r, i) => { g.fillText(r[0], 16, 92 + i * 62); g.fillText(r[1], 96, 92 + i * 62); g.font = `italic 700 30px ${FONT}`; g.fillText(r[2], 400, 92 + i * 62); g.font = `600 24px ${FONT}`; });
    g.fillStyle = '#C8D6EC'; g.beginPath(); g.moveTo(512, 0); g.lineTo(470, 0); g.lineTo(512, 40); g.closePath(); g.fill(); });
  const log = add(new THREE.BoxGeometry(5, 0.12, 3.2), M({ map: logTex }), 1.2, 2.95, -3.6, group, false); log.rotation.y = 0.12; log.rotation.x = -0.0;
  const marks = { guard: { x: -3, y: 0, z: -7, ry: 0 }, visitor: { x: 0, y: 0, z: 1, ry: Math.PI }, v2: { x: 3, y: 0, z: 1, ry: Math.PI } };
  const cams = { wide: { p: [-10, 8, 9], l: [0, 5, -6], fov: 55 }, log: { p: [1.2, 7.2, -1.2], l: [1.2, 2.95, -3.6], fov: 34 } };
  return { group, ceil: r.ceil, marks, cams, log };
}
export function buildBedroom({ scene }) {
  const r = room(scene, 30, 24, 11, { floor: '#B79A74', wall: '#E6E1D3', band: '#9DB4C4', ceilCol: '#F1EFE8' }); const { add, group } = r;
  windowCut(r, -1, 0, 12, 3.2, 8.4);
  add(new RoundedBoxGeometry(12, 1.0, 6.6, 2, 0.1), M({ color: '#8A6842' }), 8, 0.8, -8); add(new RoundedBoxGeometry(11.2, 1.0, 6, 2, 0.4), M({ color: '#9CB4D0' }), 8, 1.75, -8);
  add(new RoundedBoxGeometry(9, 0.25, 3.4, 2, 0.06), M({ color: '#C99B63' }), -6, 2.8, 8); for (const sx of [-4.2, 4.2]) for (const sz of [-1.4, 1.4]) add(new THREE.BoxGeometry(0.3, 2.7, 0.3), M({ color: '#3C4248' }), -6 + sx, 1.35, 8 + sz, group, false);
  const phoneTex = canvasTex(256, 512, (g, W, H) => { g.fillStyle = '#EAF4FF'; g.fillRect(0, 0, W, H); g.fillStyle = '#1B2A5C'; g.fillRect(0, 0, W, 60); g.fillStyle = '#fff'; g.font = `800 26px ${FONT}`; g.fillText('Bảng Tin Cú Đêm', 14, 38); g.fillStyle = '#8FA0C8'; g.fillRect(14, 90, W - 28, 150); g.fillStyle = '#1B2A5C'; g.font = `700 22px ${FONT}`; g.fillText('Chào Cú Đêm...', 14, 290); });
  const phone = add(new RoundedBoxGeometry(1.8, 0.14, 3.6, 2, 0.08), M({ map: phoneTex, emissive: '#7CC8FF', emissiveIntensity: 0.25, emissiveMap: phoneTex }), -6, 3.0, 7.6); phone.rotation.y = 0.2;
  add(new THREE.SphereGeometry(0.7, 14, 10), M({ color: '#FFFFFF', emissive: '#CFE3FF', emissiveIntensity: 0.55 }), -9, 4.6, 9.5, group, false);
  const marks = { desk: { x: -6, y: 0, z: 5, ry: Math.PI, sit: 1 }, door: { x: 0, y: 0, z: 9, ry: 0 } };
  const cams = { wide: { p: [6, 7, 10.8], l: [-6, 3.0, 6.5], fov: 58 }, over: { p: [-6, 8, 2.5], l: [-6, 3.0, 8], fov: 36 }, window: { p: [-3, 6, 0], l: [-20, 6, 0], fov: 50 } };
  return { group, ceil: r.ceil, marks, cams, phone };
}

export function buildGym({ scene }) {   // PE equipment room: stacked mats, ball rack, cones, benches, high windows
  const r = room(scene, 36, 22, 12, { floor: '#C9A06A', wall: '#E4DFCF', band: '#9DB4C4' }); const { add, group } = r;
  const matCols = ['#3F6FB0', '#4E9A6E', '#C0504A', '#3F6FB0'];
  for (let i = 0; i < 4; i++) for (let k = 0; k < 4 - i % 2; k++) add(new RoundedBoxGeometry(8, 0.9, 4.4, 2, 0.25), M({ color: matCols[(i + k) % 4], roughness: 0.9 }), -6 + (i % 2) * 0.4, 0.5 + k * 0.95, -8.2 + (i < 2 ? 0 : 0.0) + (i === 1 ? 0.3 : 0) - (i > 1 ? 0 : 0), group, true);
  add(new THREE.BoxGeometry(6, 5, 1.6), M({ color: '#7C8B96' }), 10, 2.5, -9.6, group); add(new THREE.BoxGeometry(5.6, 0.2, 1.8), M({ color: '#5B6770' }), 10, 3.1, -9.6, group, false);
  for (let i = 0; i < 6; i++) { const col = ['#E8832A', '#F2C230', '#4AA3DF'][i % 3]; add(new THREE.SphereGeometry(0.85, 14, 10), M({ color: col, roughness: 0.6 }), 8 + (i % 3) * 1.9, 3.95 + (i > 2 ? 1.5 : 0), -9.4, group, false); }
  for (let i = 0; i < 5; i++) add(new THREE.ConeGeometry(0.55, 1.4, 12), M({ color: '#F2812A' }), 2 + i * 1.5, 0.7, 7.6 - (i % 2) * 0.6, group, false);
  for (const z of [-2, 2]) add(new THREE.BoxGeometry(9, 1.3, 1.1), M({ color: '#8A6842' }), 12, 0.7, z + 3, group, false);
  const skyTex = canvasTex(256, 180, (g, W, H) => { const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#6FA8DC'); gr.addColorStop(1, '#CFE4F5'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
    g.fillStyle = 'rgba(255,255,255,0.9)'; for (const [x, y, r] of [[60, 50, 22], [84, 46, 28], [112, 54, 20], [190, 90, 18], [212, 86, 24]]) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
    g.fillStyle = '#9DB7CC'; for (const [x, w, h] of [[10, 40, 70], [60, 34, 100], [110, 44, 60], [170, 38, 90], [220, 30, 76]]) g.fillRect(x, H - h, w, h);
    g.fillStyle = '#4E9A5C'; for (const x of [30, 100, 160, 230]) { g.beginPath(); g.arc(x, H - 14, 24, 0, 7); g.fill(); } });
  for (let i = 0; i < 5; i++) { const x = -14 + i * 7;
    add(new THREE.PlaneGeometry(3.4, 2.4), new THREE.MeshBasicMaterial({ map: skyTex }), x, 9.3, -10.88, group, false);
    const fm = M({ color: '#F1F0EA' }); for (const [w, h, dx, dy] of [[3.7, 0.14, 0, 1.25], [3.7, 0.14, 0, -1.25], [0.14, 2.6, -1.78, 0], [0.14, 2.6, 1.78, 0], [0.08, 2.4, 0, 0], [3.4, 0.08, 0, 0]]) add(new THREE.BoxGeometry(w, h, 0.12), fm, x + dx, 9.3 + dy, -10.82, group, false);
    add(new THREE.BoxGeometry(3.9, 0.18, 0.5), M({ color: '#E4DED0' }), x, 7.95, -10.65, group, false); }
  const marks = { door: { x: -14, y: 0, z: 8, ry: Math.PI / 2 }, mats: { x: -2, y: 0, z: -4, ry: Math.PI } };
  const cams = { wide: { p: [-6, 8, 9.5], l: [0, 3.4, -6], fov: 58 } };
  return { group, ceil: r.ceil, marks, cams };
}
