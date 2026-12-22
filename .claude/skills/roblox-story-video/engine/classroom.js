// Classroom 8A at real-world scale (see the scale note below). buildClassroom({ scene, rng, lit }) -> { group, ceil, seat(i, j), xs, zs, deskGroups, seatDz, ... }
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

function canvasTex(w, h, draw, srgb = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t;
}
// REAL-WORLD SCALE: 1 unit = 0.287 m (an R6 avatar is ~5.4 units = 1.55 m, a 13-year-old). Sizes follow EN 1729 size-mark 5 (age 11-14):
// seat 0.43 m = 1.5 u, desk 0.71-0.8 m = ~2.9 u; room 8.6 x 6.3 m (~54 m2, Vietnamese standard 40-50+ m2), ceiling 3.3 m = 11.5 u, door 0.9 x 2.1 m, window 1.5 m tall, sill 0.9 m.
// Seated avatars have root y = 0 (hips at 2.0 u sit on the 1.5 u seat). Colours = real materials: cream wall, pale-blue wainscot, beige tile, beech-wood desks, steel frames, green chalkboard, brown wood door.
export const ROOM = { W: 40, D: 30, H: 11.5 };   // roomier than a minimum-standard class (~11 x 8.6 m) so shots breathe
export const SEAT_DZ = 2.0;   // chair centre is this far behind the desk centre (+z)

function boardTex() {
  return canvasTex(1024, 340, (g, w, h) => {
    g.fillStyle = '#2E5B49'; g.fillRect(0, 0, w, h);
    const grd = g.createLinearGradient(0, 0, w, h); grd.addColorStop(0, 'rgba(255,255,255,0.07)'); grd.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = grd; g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(240,240,232,0.06)'; for (let i = 0; i < 40; i++) { g.beginPath(); g.ellipse(Math.random() * w, Math.random() * h, 120, 14, Math.random() * 3, 0, 7); g.fill(); }  // eraser smudges
    g.fillStyle = 'rgba(247,247,240,0.93)'; g.font = "700 60px 'Be Vietnam Pro', system-ui, sans-serif"; g.textBaseline = 'top';
    g.fillText('Lớp 8A', 50, 26); g.font = "600 42px 'Be Vietnam Pro', system-ui, sans-serif"; g.fillStyle = 'rgba(240,240,232,0.88)';
    g.fillText('Tiết 1: Toán', 50, 108); g.fillText('x² + 2x + 1 = (x + 1)²', 50, 170); g.fillText('Bài tập: trang 42', 50, 232);
    g.strokeStyle = 'rgba(240,240,232,0.75)'; g.lineWidth = 5; g.beginPath(); g.arc(800, 170, 80, 0, 7); g.stroke(); g.beginPath(); g.moveTo(800, 90); g.lineTo(800, 250); g.moveTo(720, 170); g.lineTo(880, 170); g.stroke();
  });
}
function clockTex() {
  return canvasTex(256, 256, (g, w) => {
    g.fillStyle = '#F6F4EC'; g.beginPath(); g.arc(128, 128, 124, 0, 7); g.fill(); g.strokeStyle = '#3A3F45'; g.lineWidth = 16; g.stroke();
    g.fillStyle = '#2A2E33'; for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; g.fillRect(128 + Math.sin(a) * 100 - 4, 128 - Math.cos(a) * 100 - 8, 8, 16); }
    g.strokeStyle = '#2A2E33'; g.lineCap = 'round'; g.lineWidth = 10; g.beginPath(); g.moveTo(128, 128); g.lineTo(128 + 40, 128 + 30); g.stroke(); g.lineWidth = 7; g.beginPath(); g.moveTo(128, 128); g.lineTo(128 + 8, 128 - 84); g.stroke();
  });
}
function corkTex() {
  return canvasTex(512, 256, (g, w, h) => {
    g.fillStyle = '#B88B5B'; g.fillRect(0, 0, w, h); for (let i = 0; i < 900; i++) { g.fillStyle = Math.random() < .5 ? 'rgba(120,80,40,.25)' : 'rgba(230,190,140,.25)'; g.fillRect(Math.random() * w, Math.random() * h, 3, 3); }
    const cols = ['#F4F1E6', '#F2D96B', '#9CC4E4', '#F4F1E6', '#E8A6A0', '#A9D6B0'];
    for (let i = 0; i < 12; i++) { g.fillStyle = cols[i % cols.length]; const x = 24 + (i % 6) * 80, y = 24 + Math.floor(i / 6) * 112; g.save(); g.translate(x + 30, y + 40); g.rotate(Math.sin(i * 7) * 0.12); g.fillRect(-30, -40, 60, 80); g.fillStyle = 'rgba(40,40,50,0.45)'; for (let k = 0; k < 5; k++) g.fillRect(-22, -30 + k * 14, 44, 3); g.fillStyle = '#C0392B'; g.beginPath(); g.arc(0, -36, 4, 0, 7); g.fill(); g.restore(); }
  });
}
function floorTex() {
  // 60 x 60 cm ceramic tiles (2.1 u), beige-grey with grout lines
  const t = canvasTex(256, 256, (g, w) => { g.fillStyle = '#D6CFC1'; g.fillRect(0, 0, w, w); for (let i = 0; i < 700; i++) { g.fillStyle = Math.random() < .5 ? 'rgba(255,255,255,.12)' : 'rgba(110,100,85,.10)'; g.fillRect(Math.random() * w, Math.random() * w, 5, 5); } g.strokeStyle = '#A9A194'; g.lineWidth = 5; g.strokeRect(0, 0, w, w); });
  t.repeat.set(ROOM.W / 2.1, ROOM.D / 2.1); return t;
}

export function buildClassroom({ scene, rng, lit = 0, seed = 11 }) {
  const R = rng(seed); const M = (o) => new THREE.MeshStandardMaterial({ roughness: 0.85, ...o });
  const { W, D, H } = ROOM; const group = new THREE.Group(); scene.add(group);
  const add = (geo, mat, x, y, z, parent = group, shadow = true) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = shadow; m.receiveShadow = true; parent.add(m); return m; };
  const WALL = '#E2DBC6', BAND = '#8FB0BC', STEEL = '#3C4248', WOOD = '#C99B63', WOOD_D = '#9B7448', DOORC = '#7A5230';
  const wallM = M({ color: WALL }), bandM = M({ color: BAND });
  const WB = 4.2;   // wainscot height 1.2 m

  // floor, walls
  add(new THREE.BoxGeometry(W + 2, 1, D + 2), M({ map: floorTex(), roughness: 0.4 }), 0, -0.5, 0);
  add(new THREE.BoxGeometry(W + 2, H, 1), wallM, 0, H / 2, -D / 2 - 0.5);                                   // front (board)
  add(new THREE.BoxGeometry(W + 2, H, 1), wallM, 0, H / 2, D / 2 + 0.5);                                    // back (door)
  add(new THREE.BoxGeometry(1, H, D + 2), wallM, W / 2 + 0.5, H / 2, 0);                                    // right
  for (const [bx, bz, bw, bd] of [[0, -D / 2 + 0.06, W, 0.14], [0, D / 2 - 0.06, W, 0.14], [W / 2 - 0.06, 0, 0.14, D]]) add(new THREE.BoxGeometry(bw, WB, bd), bandM, bx, WB / 2, bz, group, false);
  for (const [bx, bz, bw, bd] of [[0, -D / 2 + 0.03, W, 0.2], [0, D / 2 - 0.03, W, 0.2], [W / 2 - 0.03, 0, 0.2, D]]) add(new THREE.BoxGeometry(bw, 0.35, bd), M({ color: '#6E8D99' }), bx, WB, bz, group, false);   // wainscot cap
  add(new THREE.BoxGeometry(W, 0.5, 0.25), M({ color: '#F5F3EC' }), 0, 0.25, -D / 2 + 0.12, group, false);  // skirting
  // left wall with four window openings (1.5 m wide x 1.5 m tall, sill 0.9 m)
  const ow = 5.2, sill = 3.1, top = 8.4, openZ = [-10.5, -3.5, 3.5, 10.5];
  add(new THREE.BoxGeometry(1, sill, D + 2), bandM, -W / 2 - 0.5, sill / 2, 0); add(new THREE.BoxGeometry(1, H - top, D + 2), wallM, -W / 2 - 0.5, top + (H - top) / 2, 0);
  const edges = [-D / 2 - 1, ...openZ.flatMap(z => [z - ow / 2, z + ow / 2]), D / 2 + 1];
  for (let i = 0; i < edges.length; i += 2) { const a = edges[i], b = edges[i + 1]; add(new THREE.BoxGeometry(1, top - sill, b - a), wallM, -W / 2 - 0.5, (sill + top) / 2, (a + b) / 2); }
  const frameM = M({ color: '#D9DDE0', metalness: 0.4, roughness: 0.5 }), glassM = M({ color: '#BFD8EA', transparent: true, opacity: 0.2, depthWrite: false });
  for (const z of openZ) { for (const dz of [-ow / 2, 0, ow / 2]) add(new THREE.BoxGeometry(0.4, top - sill, 0.22), frameM, -W / 2 + 0.2, (sill + top) / 2, z + dz, group, false);
    for (const y of [sill, top, (sill + top) / 2 + 1.3]) add(new THREE.BoxGeometry(0.4, 0.22, ow), frameM, -W / 2 + 0.2, y, z, group, false);
    add(new THREE.PlaneGeometry(ow, top - sill), glassM, -W / 2 + 0.1, (sill + top) / 2, z, group, false).rotation.y = Math.PI / 2;
    add(new THREE.BoxGeometry(0.7, 0.3, ow + 0.6), M({ color: '#E4DED0' }), -W / 2 + 0.4, sill - 0.15, z, group, false); }   // sill
  // depth props: curtains + potted plants at the windows, bin and broom by the door, ceiling fans
  for (const z of openZ) { for (const sz of [-1, 1]) add(new THREE.BoxGeometry(0.25, 6.2, 1.5), M({ color: '#A9C4BC', roughness: 0.95 }), -W / 2 + 0.35, 5.9, z + sz * (ow / 2 + 0.55), group, false);
    add(new THREE.CylinderGeometry(0.4, 0.3, 0.7, 12), M({ color: '#B5653D' }), -W / 2 + 0.45, sill + 0.35, z - 1.6, group, false); add(new THREE.SphereGeometry(0.7, 12, 10), M({ color: '#4E9A5C' }), -W / 2 + 0.45, sill + 1.1, z - 1.6, group, false); }
  add(new THREE.CylinderGeometry(0.7, 0.55, 1.6, 14), M({ color: '#5B6770' }), 7.6, 0.8, D / 2 - 1.0, group, false);
  add(new THREE.CylinderGeometry(0.05, 0.05, 5, 6), M({ color: '#8B6B3E' }), 13.6, 2.5, D / 2 - 1.4, group, false);
  add(new THREE.BoxGeometry(0.8, 0.3, 0.3), M({ color: '#D9B44A' }), 13.6, 0.2, D / 2 - 1.4, group, false);
  // ceiling with light panels (toggle: E.ceil.visible)
  const ceil = new THREE.Group(); group.add(ceil);
  for (const fx of [-10, 10]) for (const fz of [-7.5, 7.5]) { const fan = new THREE.Group(); fan.position.set(fx, H - 0.6, fz); ceil.add(fan);
    add(new THREE.CylinderGeometry(0.12, 0.12, 0.9, 8), M({ color: '#9AA0A6' }), 0, 0.4, 0, fan, false); add(new THREE.CylinderGeometry(0.45, 0.45, 0.35, 12), M({ color: '#7E858C' }), 0, -0.1, 0, fan, false);
    for (let b = 0; b < 3; b++) { const bl = add(new THREE.BoxGeometry(3.4, 0.1, 0.7), M({ color: '#D8D3C4' }), 0, -0.1, 0, fan, false); bl.position.set(Math.cos(b * 2.094) * 1.9, -0.1, Math.sin(b * 2.094) * 1.9); bl.rotation.y = -b * 2.094; } }
  add(new THREE.BoxGeometry(W + 2, 0.8, D + 2), M({ color: '#F3F1EA' }), 0, H + 0.4, 0, ceil, false);
  for (const x of [-8, 0, 8]) for (const z of [-5, 4]) add(new THREE.BoxGeometry(4.6, 0.2, 0.9), M({ color: '#FFFFFF', emissive: '#F4F8FF', emissiveIntensity: 1.2 }), x, H - 0.05, z, ceil, false);

  // chalkboard 3.6 x 1.2 m, bottom edge at 0.9 m; clock; cork board; door
  add(new THREE.BoxGeometry(13.2, 4.8, 0.4), M({ color: WOOD_D }), 0, 5.6, -D / 2 + 0.2, group, false);
  add(new THREE.PlaneGeometry(12.5, 4.1), M({ map: boardTex(), roughness: 0.95 }), 0, 5.6, -D / 2 + 0.42, group, false);
  add(new THREE.BoxGeometry(12.5, 0.3, 0.7), M({ color: WOOD_D }), 0, 3.2, -D / 2 + 0.45, group, false);   // chalk tray
  add(new THREE.CircleGeometry(0.9, 32), M({ map: clockTex() }), 8.2, 9.2, -D / 2 + 0.15, group, false);
  add(new THREE.PlaneGeometry(6, 3.4), M({ map: corkTex() }), W / 2 - 0.12, 6.4, -2.5, group, false).rotation.y = -Math.PI / 2;
  add(new THREE.BoxGeometry(0.2, 3.6, 6.2), M({ color: WOOD_D }), W / 2 - 0.1, 6.4, -2.5, group, false);
  // wall decor: national flag + portrait above the board, posters on the back wall
  { const c = document.createElement('canvas'); c.width = 192; c.height = 128; const g = c.getContext('2d'); g.fillStyle = '#DA251D'; g.fillRect(0, 0, 192, 128); g.fillStyle = '#FFDD00'; g.beginPath();
    for (let k = 0; k < 10; k++) { const r = k % 2 ? 17 : 42, a = -Math.PI / 2 + k * Math.PI / 5; g.lineTo(96 + r * Math.cos(a), 66 + r * Math.sin(a)); } g.fill();
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    add(new THREE.PlaneGeometry(4.2, 2.8), M({ map: t }), 0, 9.6, -D / 2 + 0.16, group, false);
    add(new THREE.PlaneGeometry(1.5, 1.9), M({ color: '#C9B58A' }), -3.4, 9.5, -D / 2 + 0.16, group, false);
    add(new THREE.PlaneGeometry(1.5, 1.9), M({ color: '#C9B58A' }), 3.4, 9.5, -D / 2 + 0.16, group, false);
  }
  // upper-wall decor so the top third of close shots is not a blank cream wall: frieze band + posters on back and right walls
  { const cols2 = ['#F2A33A', '#4AA3DF', '#7BC67B', '#E8657A', '#9B7EDC', '#F5D547'];
    for (const [wx, wz, ry, len] of [[0, D / 2 - 0.16, Math.PI, W], [W / 2 - 0.16, 0, -Math.PI / 2, D], [0, -D / 2 + 0.16, 0, W], [-W / 2 + 0.16, 0, Math.PI / 2, D]]) {
      const fr = add(new THREE.PlaneGeometry(len, 0.55), M({ color: '#4C78B8' }), wx, 10.4, wz, group, false); fr.rotation.y = ry; }
    const posterTex = (col, k) => { const cv = document.createElement('canvas'); cv.width = 128; cv.height = 168; const g = cv.getContext('2d'); g.fillStyle = '#FBFAF4'; g.fillRect(0, 0, 128, 168); g.fillStyle = col; g.fillRect(8, 8, 112, 44); g.fillStyle = '#FFFFFF'; g.fillRect(20, 22, 88, 8); g.fillRect(34, 36, 60, 6);
      g.fillStyle = col + '99'; if (k % 2) { g.beginPath(); g.arc(64, 98, 30, 0, 7); g.fill(); } else { g.fillRect(24, 64, 80, 66); } g.fillStyle = '#9AA3AD'; for (let r = 0; r < 3; r++) g.fillRect(16, 138 + r * 8, 96 - r * 14, 3);
      const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t; };
    for (let i = 0; i < 6; i++) { const pw = add(new THREE.PlaneGeometry(2.4, 3.1), M({ map: posterTex(cols2[i], i) }), -13 + i * 4.4, 8.3, D / 2 - 0.16, group, false); pw.rotation.y = Math.PI; }
    for (let i = 0; i < 5; i++) { const pw = add(new THREE.PlaneGeometry(2.4, 3.1), M({ map: posterTex(cols2[(i + 2) % 6], i + 1) }), W / 2 - 0.16, 8.3, -8 + i * 4.2, group, false); pw.rotation.y = -Math.PI / 2; }
  }
  const dz0 = D / 2 - 0.2, dx0 = 10.5;    // door 0.9 x 2.1 m
  add(new THREE.BoxGeometry(3.7, 7.6, 0.3), M({ color: '#5F4126' }), dx0, 3.8, dz0 + 0.02, group, false);
  add(new THREE.BoxGeometry(3.1, 7.3, 0.35), M({ color: DOORC }), dx0, 3.65, dz0 - 0.05, group, false); add(new THREE.BoxGeometry(1.5, 2.2, 0.4), M({ color: '#BFD8EA', transparent: true, opacity: 0.7 }), dx0, 5.4, dz0 - 0.08, group, false);
  add(new THREE.SphereGeometry(0.22, 10, 8), M({ color: '#B9BEC4', metalness: 0.8 }), dx0 - 1.1, 3.6, dz0 - 0.3, group, false);
  // steel cabinet (1.8 m) on the right wall + low shelf of books by the window side
  for (let i = 0; i < 4; i++) { add(new THREE.BoxGeometry(1.5, 6.3, 2.5), M({ color: '#808B94', metalness: 0.35, roughness: 0.55 }), W / 2 - 0.9, 3.15, 3.2 + i * 2.55); add(new THREE.BoxGeometry(0.1, 0.6, 0.9), M({ color: '#D8DCDF' }), W / 2 - 1.7, 3.6, 3.2 + i * 2.55, group, false); }
  add(new THREE.BoxGeometry(2, 3.1, 8), M({ color: WOOD }), -W / 2 + 1.2, 1.55, D / 2 - 5.2);
  for (let i = 0; i < 7; i++) add(new THREE.BoxGeometry(0.5, 0.9 + R() * 0.4, 0.4), M({ color: ['#C0504A', '#3F6FB0', '#E3C25A', '#5A9A6E', '#EDE9DC', '#7C5CA8'][i % 6] }), -W / 2 + 1.2, 3.55 + 0.1, D / 2 - 8 + i * 1.05, group, false);

  // teacher's desk (1.2 x 0.6 x 0.75 m), globe, plant
  const deskTop = M({ color: WOOD }), steel = M({ color: STEEL, metalness: 0.5, roughness: 0.45 });
  add(new RoundedBoxGeometry(4.4, 0.25, 2.2, 2, 0.06), deskTop, 7, 2.62, -D / 2 + 3.2); add(new THREE.BoxGeometry(4.2, 2.4, 0.18), M({ color: WOOD_D }), 7, 1.3, -D / 2 + 2.2);
  for (const sx of [-1, 1]) add(new THREE.BoxGeometry(0.22, 2.5, 2), steel, 7 + sx * 2, 1.25, -D / 2 + 3.2, group, false);
  add(new THREE.SphereGeometry(0.75, 24, 16), M({ color: '#5E93C4' }), 8.2, 3.8, -D / 2 + 3.2); add(new THREE.CylinderGeometry(0.12, 0.3, 0.9, 10), steel, 8.2, 3.05, -D / 2 + 3.2, group, false);
  add(new THREE.CylinderGeometry(0.8, 0.6, 1.8, 14), M({ color: '#B8683F' }), -12.2, 0.9, -D / 2 + 1.2); add(new THREE.SphereGeometry(1.3, 18, 12), M({ color: '#3E8A52' }), -12.2, 2.7, -D / 2 + 1.2);

  // student desks and chairs (4 columns x 4 rows), facing -z.  desk 0.6 x 0.45 m, top 2.9 u; chair seat 1.5 u
  const xs = [-12, -4, 4, 12], zs = [-8.4, -2.8, 2.8, 8.4];
  const topM = M({ color: WOOD }), edgeM = M({ color: WOOD_D });
  const topG = new RoundedBoxGeometry(2.4, 0.18, 1.7, 2, 0.05), seatG = new RoundedBoxGeometry(1.6, 0.18, 1.6, 2, 0.05), backG = new RoundedBoxGeometry(1.6, 1.3, 0.14, 2, 0.05);
  const legG = new THREE.CylinderGeometry(0.07, 0.07, 2.8, 8), clegG = new THREE.CylinderGeometry(0.06, 0.06, 1.45, 8), shelfG = new THREE.BoxGeometry(2.1, 0.08, 1.3);
  const deskGroups = [];
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
    const x = xs[i], z = zs[j], g = new THREE.Group(); deskGroups.push(g); g.position.set(x, 0, z); group.add(g);
    add(topG, topM, 0, 2.81, 0, g); add(new THREE.BoxGeometry(2.4, 0.12, 0.1), edgeM, 0, 2.66, 0.8, g, false);
    for (const [lx, lz] of [[-1.05, -0.7], [1.05, -0.7], [-1.05, 0.7], [1.05, 0.7]]) add(legG, steel, lx, 1.4, lz, g, false);
    add(shelfG, steel, 0, 1.95, 0.0, g, false);   // under-desk bookshelf rail
    add(seatG, M({ color: WOOD }), 0, 1.41, SEAT_DZ, g); add(backG, M({ color: WOOD }), 0, 2.45, SEAT_DZ + 0.78, g);
    for (const [lx, lz] of [[-0.7, -0.7], [0.7, -0.7], [-0.7, 0.7], [0.7, 0.7]]) add(clegG, steel, lx, 0.72, SEAT_DZ + lz, g, false);
    if (R() < 0.7) add(new RoundedBoxGeometry(0.9, 0.12, 0.7, 2, 0.04), M({ color: ['#F2F0E8', '#6FA0C8', '#E6C56A', '#A9C9A0'][Math.floor(R() * 4)] }), (R() - 0.5) * 0.8, 2.96, (R() - 0.5) * 0.3, g, false);   // exercise book
  }
  return { group, ceil, xs, zs, ROOM, deskGroups, seatDz: SEAT_DZ, seat: (i, j) => ({ x: xs[i], z: zs[j] + SEAT_DZ, y: 0 }), deskTopY: 2.9 };
}
