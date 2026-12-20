// Procedural modern city for the school series. 1 unit = 1 stud (avatar ~5.3 tall, floor ~11, window cell 12 x 11).
// Layout: main street runs along X (road z in [-18, 18], sidewalks to |z| = 28, buildings behind them), cross streets every ~190.
// Build: const C = buildCity({ scene, rng, STRIPES, lit, seed }) -> { group, anim(t), sidewalkY, roadHalf, ... }
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export const ROAD_HALF = 18, WALK_OUT = 28, WALK_Y = 0.6, CELL_W = 12, CELL_H = 11;

function canvasTex(w, h, draw, srgb = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t;
}

// Facade texture: 4 x 4 window cells (cell = CELL_W x CELL_H world units). kind: 'punch' (windows in a wall) | 'glass' (curtain wall).
function facade(wall, glass, kind, lit, seed) {
  let s = seed >>> 0 || 1; const R = () => (s = Math.imul(s, 1664525) + 1013904223 >>> 0) / 4294967296;
  const draw = (g, N, isLit) => {
    const cw = N / 4;
    if (!isLit) { g.fillStyle = wall; g.fillRect(0, 0, N, N); }
    else { g.fillStyle = '#000'; g.fillRect(0, 0, N, N); }
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
      const x = i * cw, y = j * cw;
      const inset = kind === 'glass' ? cw * 0.04 : cw * 0.17, top = kind === 'glass' ? cw * 0.04 : cw * 0.2;
      const wx = x + inset, wy = y + top, ww = cw - inset * 2, wh = cw - top - (kind === 'glass' ? cw * 0.04 : cw * 0.22);
      if (isLit) { if (R() < lit) { g.fillStyle = R() < 0.5 ? '#DCEBFF' : '#FFFFFF'; g.fillRect(wx, wy, ww, wh); } continue; }
      const grd = g.createLinearGradient(wx, wy, wx + ww, wy + wh); grd.addColorStop(0, glass); grd.addColorStop(1, shade(glass, -28));
      g.fillStyle = grd; g.fillRect(wx, wy, ww, wh);
      g.fillStyle = 'rgba(255,255,255,0.35)'; g.beginPath(); g.moveTo(wx, wy + wh * 0.55); g.lineTo(wx + ww * 0.55, wy); g.lineTo(wx + ww * 0.8, wy); g.lineTo(wx, wy + wh * 0.85); g.fill();
      g.strokeStyle = kind === 'glass' ? 'rgba(255,255,255,0.7)' : shade(wall, -34); g.lineWidth = Math.max(2, cw * 0.05); g.strokeRect(wx, wy, ww, wh);
      if (kind === 'punch') { g.fillStyle = shade(wall, -22); g.fillRect(wx - 3, wy + wh, ww + 6, cw * 0.06); }
    }
  };
  return { map: canvasTex(256, 256, (g, w) => draw(g, w, false)), em: lit > 0 ? canvasTex(256, 256, (g, w) => draw(g, w, true)) : null };
}
function shade(hex, amt) { const c = new THREE.Color(hex); const k = amt / 255; c.r = Math.min(1, Math.max(0, c.r + k)); c.g = Math.min(1, Math.max(0, c.g + k)); c.b = Math.min(1, Math.max(0, c.b + k)); return '#' + c.getHexString(); }

function shopTex(color, glass) {
  return canvasTex(256, 128, (g, w, h) => {
    g.fillStyle = color; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 2; i++) { g.fillStyle = glass; g.fillRect(10 + i * 124, 36, 112, 84); g.fillStyle = 'rgba(255,255,255,0.35)'; g.fillRect(10 + i * 124, 36, 40, 84); }
    g.fillStyle = 'rgba(0,0,0,0.12)'; g.fillRect(0, 0, w, 24);
  });
}

// Scale a BoxGeometry's UVs so facade cells keep their world size. Box face order: +x, -x, +y, -y, +z, -z.
function tileUV(geo, w, h, d) {
  const uv = geo.attributes.uv, dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let f = 0; f < 6; f++) for (let i = 0; i < 4; i++) { const k = f * 4 + i; uv.setXY(k, uv.getX(k) * dims[f][0] / (CELL_W * 4), uv.getY(k) * dims[f][1] / (CELL_H * 4)); }
  return geo;
}

// mostly neutral walls, a few soft accents (keeps the street bright but not glaring)
const WALLS = ['#F3F6FA', '#FFFFFF', '#E3EAF3', '#D6E2F0', '#EDF1F7', '#C9D9EC', '#E3EAF3', '#FFFFFF', '#BFD3EA', '#CFE3E8', '#D8D4F0'];
const GLASS = ['#7FA6D6', '#8CB4E0', '#6E98CC', '#9BC0E6'];

// reserve: [{ side: -1|1, x0, x1 }] lots left empty (e.g. for the school). lowrise: 4-9 floors everywhere (view from a classroom window).
export function buildCity({ scene, rng, STRIPES, lit = 0, seed = 7, xMin = -520, xMax = 520, reserve = [], lowrise = false }) {
  const R = rng(seed); const pick = a => a[Math.floor(R() * a.length)];
  const group = new THREE.Group(); scene.add(group);
  const M = (o) => new THREE.MeshStandardMaterial(o);
  const add = (geo, mat, x, y, z, parent = group, shadow = true) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = shadow; m.receiveShadow = true; parent.add(m); return m; };

  // ---- ground, road, sidewalks, markings ----
  const FAR = 3000;
  add(new THREE.PlaneGeometry(FAR * 2, FAR * 2), M({ color: '#9CC9B0' }), 0, -0.05, 0, group, false).rotation.x = -Math.PI / 2;
  const asphalt = M({ color: '#8E99AE' });
  add(new THREE.PlaneGeometry(xMax - xMin + 400, ROAD_HALF * 2), asphalt, 0, 0.02, 0, group, false).rotation.x = -Math.PI / 2;
  const tile = canvasTex(128, 128, (g, w, h) => { g.fillStyle = '#DDE3EC'; g.fillRect(0, 0, w, h); g.strokeStyle = '#B9C2D0'; g.lineWidth = 4; g.strokeRect(0, 0, w, h); });
  tile.repeat.set(120, 4);
  const walkMat = M({ map: tile });
  const cross = [-380, -190, 0, 190, 380].filter(x => x > xMin - 60 && x < xMax + 60);
  for (const side of [-1, 1]) {
    const w = add(new THREE.BoxGeometry(xMax - xMin + 400, WALK_Y, WALK_OUT - ROAD_HALF), walkMat, 0, WALK_Y / 2, side * (ROAD_HALF + WALK_OUT) / 2, group, false);
    add(new THREE.BoxGeometry(xMax - xMin + 400, WALK_Y + 0.1, 0.8), M({ color: '#C3CAD6' }), 0, WALK_Y / 2 + 0.05, side * ROAD_HALF, group, false);
  }
  // cross streets (asphalt strips) and zebra crossings
  const white = M({ color: '#FFFFFF' }), yellow = M({ color: '#DDE6F2' });
  for (const cx of cross) {
    add(new THREE.PlaneGeometry(36, 700), asphalt, cx, 0.03, 0, group, false).rotation.x = -Math.PI / 2;
    for (const sd of [-1, 1]) for (let k = -5; k <= 5; k++) add(new THREE.BoxGeometry(5, 0.06, 1.6), white, cx + sd * 21, 0.06, k * 3.2, group, false);
  }
  // lane markings (skip intersections)
  for (let x = xMin - 100; x < xMax + 100; x += 14) { if (cross.some(c => Math.abs(x - c) < 26)) continue; add(new THREE.BoxGeometry(7, 0.05, 0.5), yellow, x, 0.06, 0, group, false); }
  for (const s of [-1, 1]) for (let x = xMin - 100; x < xMax + 100; x += 4) { if (cross.some(c => Math.abs(x - c) < 22)) continue; add(new THREE.BoxGeometry(3, 0.05, 0.35), white, x, 0.06, s * (ROAD_HALF - 1.2), group, false); }

  // ---- buildings ----
  const facadeCache = new Map();
  const facadeFor = (wall, glass, kind) => { const k = wall + glass + kind; if (!facadeCache.has(k)) facadeCache.set(k, facade(wall, glass, kind, lit, facadeCache.size * 977 + 13)); return facadeCache.get(k); };
  const roofMat = M({ color: '#B9C0CC' }), shopCache = new Map();
  function building(x, z, side, w, floors, wall, kind, glass) {
    const g = new THREE.Group(); const h = floors * CELL_H, d = 56 + R() * 20, F = facadeFor(wall, glass, kind);
    const sideMat = M({ map: F.map, ...(F.em ? { emissive: '#FFFFFF', emissiveMap: F.em, emissiveIntensity: 0.9 } : {}) });
    const upper = new THREE.BoxGeometry(w, h - CELL_H, d); tileUV(upper, w, h - CELL_H, d);
    const um = add(upper, [sideMat, sideMat, roofMat, roofMat, sideMat, sideMat], 0, CELL_H + (h - CELL_H) / 2, 0, g);
    // ground-floor shop band + awning
    const sk = wall + glass; if (!shopCache.has(sk)) shopCache.set(sk, shopTex(shade(wall, -10), '#BFE6FF'));
    const shopM = M({ map: shopCache.get(sk) }); const sg = new THREE.BoxGeometry(w + 0.4, CELL_H, d + 0.4); const suv = sg.attributes.uv;
    for (let i = 0; i < suv.count; i++) suv.setX(i, suv.getX(i) * Math.max(1, Math.round(w / 24)));
    add(sg, shopM, 0, CELL_H / 2, 0, g);
    const awn = add(new THREE.BoxGeometry(w - 2, 0.5, 5), M({ map: STRIPES(pick(['#3A6FD0', '#2E9FB8', '#6A7FD8', '#4FB3A5']), '#FFFFFF', Math.max(3, Math.round(w / 6))) }), 0, CELL_H * 0.62, -side * (d / 2 + 2.2), g);
    awn.rotation.x = side * 0.18;
    // rooftop clutter
    for (let i = 0; i < 2 + Math.floor(R() * 3); i++) add(new THREE.BoxGeometry(3 + R() * 4, 2 + R() * 2, 3 + R() * 3), M({ color: pick(['#D9DEE6', '#AEB7C4']) }), (R() - 0.5) * (w - 8), h + 1.2, (R() - 0.5) * (d - 10), g);
    if (R() < 0.35) add(new THREE.CylinderGeometry(3, 3, 6, 14), M({ color: '#6E8FB8' }), (R() - 0.5) * (w - 10), h + 4, (R() - 0.5) * (d - 12), g);
    g.position.set(x, 0, z + side * d / 2); group.add(g); return g;
  }
  const gapAt = (x, w) => cross.some(c => x + w / 2 > c - 22 && x - w / 2 < c + 22);
  for (const side of [-1, 1]) {
    let x = xMin;
    while (x < xMax) {
      const w = [24, 36, 36, 48, 60][Math.floor(R() * 5)]; const cx = x + w / 2;
      if (gapAt(cx, w) || reserve.some(r => r.side === side && cx + w / 2 > r.x0 && cx - w / 2 < r.x1)) { x += 6; continue; }
      const far = Math.abs(cx) > 200; const floors = lowrise ? 4 + Math.floor(R() * 6) : Math.round((far ? 14 : 5) + R() * (far ? 22 : 12));
      const kind = R() < 0.4 ? 'glass' : 'punch';
      building(cx, side * WALK_OUT, side, w, floors, pick(WALLS), kind, pick(GLASS));
      x += w + 2;
    }
  }
  // distant skyline (cheap tinted boxes, hazy in fog)
  for (const side of [-1, 1]) for (let i = 0; i < 70; i++) {
    const w = 30 + R() * 50, h = lowrise ? 50 + R() * 90 : 90 + R() * 260, d = 30 + R() * 40;
    const m = add(new THREE.BoxGeometry(w, h, d), M({ color: pick(['#DDE8F5', '#CFDDEE', '#E9F0F8', '#BFD3EA']) }), xMin - 200 + R() * (xMax - xMin + 400), h / 2, side * (230 + R() * 420), group, false);
  }

  // ---- street furniture: trees, lamps, benches ----
  const trunkM = M({ color: '#6B5B5F' }), leafMs = [M({ color: '#3E9E7A' }), M({ color: '#4BAE86' })];
  const lampLit = M({ color: '#FFFFFF', emissive: '#EAF4FF', emissiveIntensity: lit > 0 ? 2.2 : 0.15 }), poleM = M({ color: '#5B6475' });
  for (const s of [-1, 1]) for (let x = xMin; x < xMax; x += 24) {
    if (cross.some(c => Math.abs(x - c) < 24)) continue;
    const z = s * (ROAD_HALF + 3), tg = new THREE.Group(); tg.position.set(x, WALK_Y, z); group.add(tg);
    add(new THREE.CylinderGeometry(0.5, 0.7, 5, 8), trunkM, 0, 2.5, 0, tg); add(new THREE.SphereGeometry(4.6 + R() * 1.2, 24, 16), pick(leafMs), 0, 8, 0, tg);
    if (Math.floor(x / 24) % 2 === 0) { // lamp between trees
      const lz = s * (ROAD_HALF + 6), lg = new THREE.Group(); lg.position.set(x + 12, WALK_Y, lz); group.add(lg);
      add(new THREE.CylinderGeometry(0.28, 0.36, 14, 8), poleM, 0, 7, 0, lg); add(new THREE.BoxGeometry(5, 0.4, 0.4), poleM, -s * 0.0 - 2.2, 14, 0, lg); add(new THREE.BoxGeometry(2.4, 0.7, 1.2), lampLit, -2.2, 13.6, 0, lg);
    }
  }
  // bus stop shelters + street signs
  for (const x of [-96, 130]) { const bs = new THREE.Group(); bs.position.set(x, WALK_Y, ROAD_HALF + 5); group.add(bs);
    add(new THREE.BoxGeometry(14, 0.5, 6), M({ color: '#2F7BFF' }), 0, 9, 0, bs); for (const px of [-6.5, 6.5]) add(new THREE.BoxGeometry(0.4, 9, 0.4), poleM, px, 4.5, 2.4, bs);
    add(new THREE.BoxGeometry(12, 6, 0.3), M({ color: '#BFE6FF', transparent: true, opacity: 0.55 }), 0, 4.5, 2.6, bs, false); add(new THREE.BoxGeometry(10, 0.7, 2), M({ color: '#FFFFFF' }), 0, 1.6, 0.4, bs); }

  // ---- cars ----
  const cars = [];
  const carCols = ['#2F6BD8', '#35B6C9', '#F2F5FA', '#8FA0B8', '#4B55C8', '#2A3A66', '#7C8EF0'];
  const bodyG = new RoundedBoxGeometry(12.6, 3.0, 5.6, 3, 0.9), cabG = new RoundedBoxGeometry(6.6, 2.5, 5.0, 3, 0.8), wheelG = new THREE.CylinderGeometry(1.05, 1.05, 0.8, 16);
  const glassM = M({ color: '#8FB4DE' }), tireM = M({ color: '#262B36' }), lightM = M({ color: '#EAF4FF', emissive: '#DCEBFF', emissiveIntensity: lit > 0 ? 2 : 0.2 });
  function car(col) {
    const g = new THREE.Group(); const bm = M({ color: col });
    add(bodyG, bm, 0, 2.2, 0, g); add(cabG, glassM, -0.6, 4.6, 0, g); add(new RoundedBoxGeometry(6.3, 0.5, 5.2, 2, 0.2), bm, -0.6, 6.0, 0, g);
    for (const [wx, wz] of [[-4, 2.8], [4, 2.8], [-4, -2.8], [4, -2.8]]) { const w = add(wheelG, tireM, wx, 1.05, wz, g); w.rotation.x = Math.PI / 2; }
    for (const wz of [-2, 2]) add(new THREE.BoxGeometry(0.4, 0.8, 1.2), lightM, 6.3, 2.6, wz, g, false);
    group.add(g); return g;
  }
  let ci = 0;
  for (const lane of [{ z: -ROAD_HALF * 0.5, dir: 1 }, { z: ROAD_HALF * 0.5, dir: -1 }]) for (let k = 0; k < 9; k++) {
    const g = car(carCols[ci++ % carCols.length]); const span = xMax - xMin + 300; const x0 = xMin - 150 + (k + R() * 0.5) * span / 9;
    g.userData = { x0, dir: lane.dir, sp: 9 + R() * 7, span, z: lane.z }; g.rotation.y = lane.dir > 0 ? 0 : Math.PI; g.position.set(x0, 0.02, lane.z); cars.push(g);
  }
  // parked cars
  for (const x of [-140, -30, 70, 160, -250]) { const g = car(pick(carCols)); g.position.set(x, 0.02, ROAD_HALF - 3.6); }

  return {
    group, roadHalf: ROAD_HALF, walkY: WALK_Y, cross,
    anim(t) { for (const c of cars) { const u = c.userData; let x = u.x0 + u.dir * u.sp * t; x = ((x - (xMin - 150)) % u.span + u.span) % u.span + (xMin - 150); c.position.x = x; } },
  };
}
