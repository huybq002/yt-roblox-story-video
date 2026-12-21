// Classroom 8A (cool palette). Room x in [-22, 22], z in [-17, 17], height 14. Board on the front wall (z = -17), windows on the left wall (x = -22),
// door on the back wall. Desks face -z. buildClassroom({ scene, rng, lit }) -> { group, ceil, seat(i, j), xs, zs, ... }
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

function canvasTex(w, h, draw, srgb = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t;
}
export const ROOM = { W: 44, D: 34, H: 14 };

function boardTex() {
  return canvasTex(1024, 384, (g, w, h) => {
    g.fillStyle = '#2E7F78'; g.fillRect(0, 0, w, h);
    const grd = g.createLinearGradient(0, 0, w, h); grd.addColorStop(0, 'rgba(255,255,255,0.10)'); grd.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = grd; g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(255,255,255,0.92)'; g.font = "800 64px 'Be Vietnam Pro', system-ui, sans-serif"; g.textBaseline = 'top';
    g.fillText('Lớp 8A', 56, 36); g.font = "700 44px 'Be Vietnam Pro', system-ui, sans-serif"; g.fillStyle = 'rgba(235,245,255,0.85)';
    g.fillText('Tiết 1: Toán', 56, 120); g.fillText('x² + 2x + 1 = (x + 1)²', 56, 190); g.fillText('Bài tập: trang 42', 56, 260);
    g.strokeStyle = 'rgba(235,245,255,0.7)'; g.lineWidth = 6; g.beginPath(); g.arc(800, 190, 90, 0, 7); g.stroke(); g.beginPath(); g.moveTo(800, 100); g.lineTo(800, 280); g.moveTo(710, 190); g.lineTo(890, 190); g.stroke();
  });
}
function clockTex() {
  return canvasTex(256, 256, (g, w) => {
    g.fillStyle = '#F4F8FF'; g.beginPath(); g.arc(128, 128, 124, 0, 7); g.fill(); g.strokeStyle = '#2A3A66'; g.lineWidth = 14; g.stroke();
    g.fillStyle = '#2A3A66'; for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; g.fillRect(128 + Math.sin(a) * 100 - 4, 128 - Math.cos(a) * 100 - 8, 8, 16); }
    g.strokeStyle = '#2A3A66'; g.lineCap = 'round'; g.lineWidth = 10; g.beginPath(); g.moveTo(128, 128); g.lineTo(128 + 40, 128 + 30); g.stroke(); g.lineWidth = 7; g.beginPath(); g.moveTo(128, 128); g.lineTo(128 + 8, 128 - 84); g.stroke();
  });
}
function corkTex() {
  return canvasTex(512, 256, (g, w, h) => {
    g.fillStyle = '#C9D6E8'; g.fillRect(0, 0, w, h);
    const cols = ['#7C8EF0', '#35B6C9', '#F4F8FF', '#4B55C8', '#9CC0E8', '#7ADBB5'];
    for (let i = 0; i < 14; i++) { g.fillStyle = cols[i % cols.length]; const x = 20 + (i % 7) * 70, y = 24 + Math.floor(i / 7) * 110; g.save(); g.translate(x + 30, y + 40); g.rotate(Math.sin(i * 7) * 0.12); g.fillRect(-30, -40, 60, 80); g.fillStyle = 'rgba(42,58,102,0.5)'; for (let k = 0; k < 4; k++) g.fillRect(-22, -28 + k * 14, 44, 4); g.restore(); }
  });
}
function floorTex() {
  const t = canvasTex(128, 128, (g, w) => { g.fillStyle = '#DCE6F2'; g.fillRect(0, 0, w, w); g.fillStyle = '#CDDAEA'; g.fillRect(0, 0, w / 2, w / 2); g.fillRect(w / 2, w / 2, w / 2, w / 2); g.strokeStyle = '#B9C9DE'; g.lineWidth = 3; g.strokeRect(0, 0, w, w); });
  t.repeat.set(ROOM.W / 4, ROOM.D / 4); return t;
}

export function buildClassroom({ scene, rng, lit = 0, seed = 11 }) {
  const R = rng(seed); const M = (o) => new THREE.MeshStandardMaterial(o);
  const { W, D, H } = ROOM; const group = new THREE.Group(); scene.add(group);
  const add = (geo, mat, x, y, z, parent = group, shadow = true) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = shadow; m.receiveShadow = true; parent.add(m); return m; };
  const WALL = '#F3F6FA', BAND = '#8FB4DE', TRIM = '#2F5FB8';

  // floor, walls
  add(new THREE.BoxGeometry(W + 2, 1, D + 2), M({ map: floorTex() }), 0, -0.5, 0);
  const wallM = M({ color: WALL }), bandM = M({ color: BAND });
  add(new THREE.BoxGeometry(W + 2, H, 1), wallM, 0, H / 2, -D / 2 - 0.5);                                   // front (board)
  add(new THREE.BoxGeometry(W + 2, H, 1), wallM, 0, H / 2, D / 2 + 0.5);                                    // back (door)
  add(new THREE.BoxGeometry(1, H, D + 2), wallM, W / 2 + 0.5, H / 2, 0);                                    // right (lockers)
  for (const [bx, bz, bw, bd] of [[0, -D / 2 + 0.06, W, 0.14], [0, D / 2 - 0.06, W, 0.14], [W / 2 - 0.06, 0, 0.14, D]]) add(new THREE.BoxGeometry(bw, 4.2, bd), bandM, bx, 2.1, bz, group, false);
  // left wall with four window openings
  const openZ = [-10.5, -3.5, 3.5, 10.5], ow = 5.6, sill = 4.4, top = 10.6;
  add(new THREE.BoxGeometry(1, sill, D + 2), bandM, -W / 2 - 0.5, sill / 2, 0); add(new THREE.BoxGeometry(1, H - top, D + 2), wallM, -W / 2 - 0.5, top + (H - top) / 2, 0);
  const edges = [-D / 2 - 1, ...openZ.flatMap(z => [z - ow / 2, z + ow / 2]), D / 2 + 1];
  for (let i = 0; i < edges.length; i += 2) { const a = edges[i], b = edges[i + 1]; add(new THREE.BoxGeometry(1, top - sill, b - a), wallM, -W / 2 - 0.5, (sill + top) / 2, (a + b) / 2); }
  const frameM = M({ color: '#FFFFFF' }), glassM = M({ color: '#BFD8F4', transparent: true, opacity: 0.22, depthWrite: false });
  for (const z of openZ) { add(new THREE.BoxGeometry(0.4, top - sill, 0.35), frameM, -W / 2 + 0.2, (sill + top) / 2, z, group, false); add(new THREE.BoxGeometry(0.4, 0.35, ow), frameM, -W / 2 + 0.2, (sill + top) / 2, z, group, false);
    add(new THREE.PlaneGeometry(ow, top - sill), glassM, -W / 2 + 0.1, (sill + top) / 2, z, group, false).rotation.y = Math.PI / 2;
    add(new THREE.BoxGeometry(0.6, 0.35, ow + 0.8), M({ color: '#DDE6F2' }), -W / 2 + 0.5, sill, z, group, false);   // sill
    for (const dz of [-1, 1]) add(new THREE.BoxGeometry(0.4, 7.4, 1.8), M({ color: '#5B7FD0' }), -W / 2 + 0.6, 7.4, z + dz * (ow / 2 + 0.7), group, false); }   // curtains
  // ceiling with light panels (toggle: E.ceil.visible)
  const ceil = new THREE.Group(); group.add(ceil);
  add(new THREE.BoxGeometry(W + 2, 0.8, D + 2), M({ color: '#F6F8FC' }), 0, H + 0.4, 0, ceil, false);
  for (const x of [-12, 0, 12]) for (const z of [-8, 8]) add(new THREE.BoxGeometry(9, 0.25, 2.2), M({ color: '#FFFFFF', emissive: '#EAF4FF', emissiveIntensity: 1.2 }), x, H - 0.05, z, ceil, false);

  // board, clock, bulletin board, door
  add(new THREE.BoxGeometry(23, 8, 0.7), M({ color: '#DDE6F2' }), 0, 7.6, -D / 2 + 0.35, group, false);
  add(new THREE.PlaneGeometry(21.6, 6.8), M({ map: boardTex() }), 0, 7.6, -D / 2 + 0.72, group, false);
  add(new THREE.BoxGeometry(21, 0.5, 0.9), M({ color: '#B9C4D6' }), 0, 3.9, -D / 2 + 0.6, group, false);
  add(new THREE.CircleGeometry(1.6, 32), M({ map: clockTex() }), 14.5, 11.6, -D / 2 + 0.2, group, false);
  add(new THREE.PlaneGeometry(10, 5), M({ map: corkTex() }), W / 2 - 0.12, 8.6, -6, group, false).rotation.y = -Math.PI / 2;
  const door = add(new THREE.BoxGeometry(5.2, 9.2, 0.4), M({ color: '#4B6FC8' }), 15, 4.6, D / 2 - 0.2, group, false); add(new THREE.BoxGeometry(2.4, 2.6, 0.5), M({ color: '#BFD8F4' }), 15, 6.8, D / 2 - 0.25, group, false);
  // lockers on the right wall, shelf on the back wall
  const lockCols = ['#4B6FC8', '#35A0C9', '#5F8FD4', '#3E9E9A'];
  for (let i = 0; i < 8; i++) { const z = 3 + i * 1.9 - 0; if (z > D / 2 - 3) break; add(new THREE.BoxGeometry(2.2, 9, 1.8), M({ color: lockCols[i % 4] }), W / 2 - 1.2, 4.5, z - 3 + 0.0 + 3, group); add(new THREE.BoxGeometry(0.1, 0.9, 1.2), M({ color: '#F4F8FF' }), W / 2 - 2.3, 6.8, z, group, false); }
  add(new THREE.BoxGeometry(14, 0.4, 2.4), M({ color: '#DDE6F2' }), -12, 6.2, D / 2 - 1.4); for (let i = 0; i < 12; i++) add(new THREE.BoxGeometry(0.7, 1.4 + R() * 0.6, 1.6), M({ color: ['#4B6FC8', '#35A0C9', '#7C8EF0', '#F4F8FF', '#3E9E9A'][i % 5] }), -18 + i * 1.15, 7.2, D / 2 - 1.4, group, false);

  // teacher's desk, globe, plant
  const deskTop = M({ color: '#EAF1F8' }), steel = M({ color: '#2F5FB8' });
  add(new RoundedBoxGeometry(9, 0.5, 4, 2, 0.15), deskTop, 8, 4.6, -12.6); for (const [x, z] of [[-4, -1.6], [4, -1.6], [-4, 1.6], [4, 1.6]]) add(new THREE.BoxGeometry(0.5, 4.4, 0.5), steel, 8 + x, 2.2, -12.6 + z, group, false);
  add(new THREE.SphereGeometry(1.3, 24, 16), M({ color: '#5BA8E8' }), 11, 6.7, -12.2); add(new THREE.CylinderGeometry(0.15, 0.4, 1.4, 10), steel, 11, 5.4, -12.2, group, false);
  add(new THREE.CylinderGeometry(1.2, 0.9, 2, 14), M({ color: '#DDE6F2' }), -19, 1, -14.5); add(new THREE.SphereGeometry(2, 18, 12), M({ color: '#3E9E7A' }), -19, 3.6, -14.5);

  // student desks and chairs (4 columns x 4 rows), facing -z
  const xs = [-12.5, -4, 4.5, 13], zs = [-8, -1.5, 5, 11.5];
  const topM = M({ color: '#EAF1F8' }), seatCols = ['#35A0C9', '#7C8EF0', '#3E9E9A', '#5F8FD4'];
  const topG = new RoundedBoxGeometry(5.8, 0.4, 3.4, 2, 0.12), seatG = new RoundedBoxGeometry(2.8, 0.4, 2.8, 2, 0.12), backG = new RoundedBoxGeometry(2.8, 2.6, 0.35, 2, 0.12), legG = new THREE.CylinderGeometry(0.16, 0.16, 4.1, 8), clegG = new THREE.CylinderGeometry(0.14, 0.14, 2.6, 8);
  const deskGroups = [];
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
    const x = xs[i], z = zs[j], g = new THREE.Group(); deskGroups.push(g); g.position.set(x, 0, z); group.add(g);
    add(topG, topM, 0, 4.3, 0, g); for (const [lx, lz] of [[-2.6, -1.4], [2.6, -1.4], [-2.6, 1.4], [2.6, 1.4]]) add(legG, steel, lx, 2.05, lz, g, false);
    const sm = M({ color: seatCols[(i + j) % 4] }); add(seatG, sm, 0, 2.8, 3.3, g); add(backG, sm, 0, 4.4, 4.6, g);
    for (const [lx, lz] of [[-1.1, 2.2], [1.1, 2.2], [-1.1, 4.4], [1.1, 4.4]]) add(clegG, steel, lx, 1.3, 3.3 + (lz - 3.3), g, false);
    if (R() < 0.6) add(new RoundedBoxGeometry(1.6, 0.35, 1.1, 2, 0.08), M({ color: ['#4B6FC8', '#35A0C9', '#7C8EF0', '#3E9E9A'][Math.floor(R() * 4)] }), (R() - 0.5) * 2.4, 4.7, (R() - 0.5) * 1, g, false);
  }
  return { group, ceil, xs, zs, ROOM, deskGroups, seat: (i, j) => ({ x: xs[i], z: zs[j] + 3.3, y: 3.0 }), deskTopY: 4.5 };
}
