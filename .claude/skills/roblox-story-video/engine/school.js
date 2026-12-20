// THCS Cầu Vồng exterior, built into the city's south side (street at z = -28, campus towards -z).
// Local frame: z' = 0 is the pavement edge, +z' goes into the campus, group is rotated by PI. Cool palette only.
// buildSchool({ scene, rng, STRIPES, lit, xc }) -> { group, reserve:{side,x0,x1}, gateX, frontZ }
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

function canvasTex(w, h, draw, srgb = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t;
}
const COOL_RAINBOW = ['#7C5CE0', '#4B55C8', '#2F6BD8', '#35A0E8', '#35B6C9', '#3EBFA0', '#7ADBB5'];

// One window bay (13 x 13 world units) tiled across the facade.
function bayTex(wall, lit) {
  return canvasTex(256, 256, (g, w) => {
    g.fillStyle = lit ? '#000' : wall; g.fillRect(0, 0, w, w);
    const gx = w * 0.2, gy = w * 0.2, gw = w * 0.6, gh = w * 0.52;
    if (lit) { if (Math.random() < 0.6) { g.fillStyle = '#E4F0FF'; g.fillRect(gx, gy, gw, gh); } return; }
    const grd = g.createLinearGradient(gx, gy, gx + gw, gy + gh); grd.addColorStop(0, '#9CC0E8'); grd.addColorStop(1, '#6E98CC');
    g.fillStyle = grd; g.fillRect(gx, gy, gw, gh);
    g.fillStyle = 'rgba(255,255,255,0.35)'; g.beginPath(); g.moveTo(gx, gy + gh * 0.6); g.lineTo(gx + gw * 0.5, gy); g.lineTo(gx + gw * 0.75, gy); g.lineTo(gx, gy + gh * 0.9); g.fill();
    g.strokeStyle = '#FFFFFF'; g.lineWidth = 8; g.strokeRect(gx, gy, gw, gh); g.beginPath(); g.moveTo(gx + gw / 2, gy); g.lineTo(gx + gw / 2, gy + gh); g.stroke();
    g.fillStyle = '#C9D6E8'; g.fillRect(gx - 8, gy + gh, gw + 16, 10);
    g.fillStyle = '#B8CBE6'; g.fillRect(0, w - 18, w, 18); // floor band
  });
}
function signTex(text, bg, fg) {
  return canvasTex(1024, 192, (g, w, h) => {
    g.fillStyle = bg; g.fillRect(0, 0, w, h); g.strokeStyle = fg; g.lineWidth = 8; g.strokeRect(12, 12, w - 24, h - 24);
    g.fillStyle = fg; g.font = "800 92px 'Be Vietnam Pro', system-ui, sans-serif"; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, w / 2, h / 2 + 4);
  });
}
function clockTex() {
  return canvasTex(256, 256, (g, w) => {
    g.fillStyle = '#F4F8FF'; g.beginPath(); g.arc(128, 128, 124, 0, 7); g.fill(); g.strokeStyle = '#2F5FB8'; g.lineWidth = 12; g.stroke();
    g.fillStyle = '#2A3A66'; for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; g.fillRect(128 + Math.sin(a) * 100 - 4, 128 - Math.cos(a) * 100 - 8, 8, 16); }
    g.strokeStyle = '#2A3A66'; g.lineCap = 'round'; g.lineWidth = 10; g.beginPath(); g.moveTo(128, 128); g.lineTo(128 + 50, 128 - 18); g.stroke();
    g.lineWidth = 7; g.beginPath(); g.moveTo(128, 128); g.lineTo(128 - 6, 128 - 82); g.stroke();
  });
}

export function buildSchool({ scene, rng, lit = 0, xc = 95, seed = 3 }) {
  const R = rng(seed); const M = (o) => new THREE.MeshStandardMaterial(o);
  const group = new THREE.Group(); group.position.set(xc, 0, -28); group.rotation.y = Math.PI; scene.add(group);
  const add = (geo, mat, x, y, z, parent = group, shadow = true) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = shadow; m.receiveShadow = true; parent.add(m); return m; };
  const WALL = '#EAF0F8', BLUE = '#2F5FB8', WHITE = '#FFFFFF';

  // plaza and field
  add(new THREE.BoxGeometry(150, 0.3, 40), M({ color: '#E3EAF4' }), 0, 0.15, 20, group, false);
  add(new THREE.BoxGeometry(150, 0.2, 110), M({ color: '#7FC4A8' }), 0, 0.1, 100, group, false);   // sports field behind the building
  for (const z of [48, 140]) add(new THREE.BoxGeometry(92, 0.05, 0.5), M({ color: '#F4F8FF' }), 0, 0.25, z, group, false);

  // main building: 3 floors x 8 bays
  const bayW = 13, W = bayW * 8, FL = 3, H = bayW * FL, D = 26, z0 = 36;
  const bay = bayTex(WALL, false), em = lit > 0 ? bayTex(WALL, true) : null;
  const sideM = M({ map: bay, ...(em ? { emissive: '#FFFFFF', emissiveMap: em, emissiveIntensity: 0.9 } : {}) }), flat = M({ color: WALL }), roofM = M({ color: '#B9C4D6' });
  const bg = new THREE.BoxGeometry(W, H, D), uv = bg.attributes.uv, dims = [[D, H], [D, H], [W, D], [W, D], [W, H], [W, H]];
  for (let f = 0; f < 6; f++) for (let i = 0; i < 4; i++) { const k = f * 4 + i; uv.setXY(k, uv.getX(k) * dims[f][0] / bayW, uv.getY(k) * dims[f][1] / bayW); }
  add(bg, [sideM, sideM, roofM, roofM, sideM, sideM], 0, H / 2, z0 + D / 2);
  add(new THREE.BoxGeometry(W + 3, 1.6, D + 3), M({ color: BLUE }), 0, H + 0.8, z0 + D / 2);   // roof edge
  // entrance porch with canopy, pillars, steps, doors
  add(new THREE.BoxGeometry(30, 1, 12), M({ color: BLUE }), 0, 9.5, z0 - 6);
  for (const px of [-13, -4.5, 4.5, 13]) add(new THREE.CylinderGeometry(0.8, 0.8, 9, 14), M({ color: WHITE }), px, 4.5, z0 - 10.5);
  for (let i = 0; i < 3; i++) add(new THREE.BoxGeometry(34 - i * 3, 0.5, 4 + i * 1.5 - 3.5 + 3.5), M({ color: '#D3DCEA' }), 0, 0.55 + i * 0.5, z0 - 11 + i * 1.5);
  add(new THREE.BoxGeometry(16, 8, 0.4), M({ color: '#5F8FD4' }), 0, 4.2, z0 - 0.3);               // glass doors
  add(new THREE.BoxGeometry(0.4, 8, 0.5), M({ color: WHITE }), 0, 4.2, z0 - 0.5);
  // sign over the entrance
  const sign = add(new THREE.PlaneGeometry(26, 4.9), M({ map: signTex('THCS CẦU VỒNG', '#2F5FB8', '#F4F8FF'), transparent: false }), 0, 12.2, z0 - 0.05, group, false); sign.rotation.y = Math.PI;
  // clock tower
  const tz = z0 + 10;
  add(new THREE.BoxGeometry(18, 20, 16), M({ color: WALL }), 0, H + 10, tz);
  add(new THREE.BoxGeometry(19.6, 1.2, 17.6), M({ color: BLUE }), 0, H + 20.5, tz);
  const cone = add(new THREE.ConeGeometry(14, 10, 4), M({ color: '#4C7DE0' }), 0, H + 26, tz); cone.rotation.y = Math.PI / 4;
  const clock = add(new THREE.CircleGeometry(6, 40), M({ map: clockTex() }), 0, H + 12, tz - 8.05, group, false); clock.rotation.y = Math.PI;
  // rainbow gate (cool spectrum) over a 22-wide opening in the fence, name board under it
  COOL_RAINBOW.forEach((col, i) => { const r = 11.5 - i * 0.78; const arch = add(new THREE.TorusGeometry(r, 0.42, 10, 48, Math.PI), M({ color: col }), 0, 0.3, 2, group, false); });
  for (const sx of [-1, 1]) add(new THREE.CylinderGeometry(0.5, 0.5, 0.4, 12), M({ color: '#7C8EF0' }), sx * 11, 0.2, 2, group, false);
  // fence
  const fenceM = M({ color: '#F4F8FF' }), capM = M({ color: '#2F6BD8' });
  for (const sx of [-1, 1]) { const x0 = sx * 13, x1 = sx * 74; const len = Math.abs(x1 - x0), cx = (x0 + x1) / 2;
    add(new THREE.BoxGeometry(len, 0.35, 0.35), fenceM, cx, 3.4, 2.2, group, false); add(new THREE.BoxGeometry(len, 0.35, 0.35), fenceM, cx, 0.9, 2.2, group, false);
    for (let k = 0; k <= len; k += 2) { add(new THREE.BoxGeometry(0.4, 4.2, 0.4), fenceM, x0 + sx * k, 2.1, 2.2, group, false); if (k % 8 === 0) add(new THREE.BoxGeometry(0.9, 0.9, 0.9), capM, x0 + sx * k, 4.5, 2.2, group, false); } }
  // flagpole (school flag: blue with a white wave), planters and trees
  add(new THREE.CylinderGeometry(0.25, 0.3, 28, 10), M({ color: '#DDE6F2' }), -30, 14, 24, group, false);
  const flag = add(new THREE.PlaneGeometry(9, 5.6), M({ map: canvasTex(180, 112, (g, w, h) => { g.fillStyle = '#2F6BD8'; g.fillRect(0, 0, w, h); g.fillStyle = '#F4F8FF'; g.beginPath(); g.moveTo(0, h * 0.7); g.bezierCurveTo(w * 0.3, h * 0.4, w * 0.6, h * 1.0, w, h * 0.6); g.lineTo(w, h * 0.78); g.bezierCurveTo(w * 0.6, h * 1.18, w * 0.3, h * 0.58, 0, h * 0.88); g.fill(); }), side: THREE.DoubleSide }), -25.6, 24.6, 24, group, false);
  const trunkM = M({ color: '#6B5B5F' }), leafM = [M({ color: '#3E9E7A' }), M({ color: '#4BAE86' })];
  for (const [x, z] of [[-60, 10], [-45, 28], [45, 28], [60, 10], [-22, 14], [22, 14], [-70, 34], [70, 34], [-66, 70], [66, 70]]) {
    add(new THREE.CylinderGeometry(0.55, 0.75, 6, 8), trunkM, x, 3, z, group); add(new THREE.SphereGeometry(5 + R() * 1.2, 24, 16), leafM[Math.floor(R() * 2)], x, 9.5, z);
  }
  return { group, reserve: { side: -1, x0: xc - 78, x1: xc + 78 }, gateX: xc, frontZ: -30, camTarget: [xc, 14, -64] };
}
