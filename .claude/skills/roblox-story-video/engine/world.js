// Procedural environment pieces shared by the shots.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';

// ---------- seeded noise ----------
export function rng(seed = 1) { let s = seed >>> 0 || 1; return () => (s = Math.imul(s, 1664525) + 1013904223 >>> 0) / 4294967296; }
function hash(i, j) { let h = (Math.imul(i, 374761393) + Math.imul(j, 668265263)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
export function vnoise(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
export function fbm(x, y, oct = 5) { let s = 0, a = 0.5, f = 1, n = 0; for (let i = 0; i < oct; i++) { s += a * vnoise(x * f, y * f); n += a; a *= 0.5; f *= 2.03; } return s / n; }
export const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const lerp = (a, b, t) => a + (b - a) * t;

// ---------- canvas helpers ----------
export function canvasTexture(w, h, draw, srgb = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t;
}
// height function (u,v in 0..1, tileable expected) -> normal map texture
export function normalMapFromHeight(size, heightFn, strength = 2) {
  const hgt = new Float32Array(size * size);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) hgt[y * size + x] = heightFn(x / size, y / size);
  return canvasTexture(size, size, (g) => {
    const img = g.createImageData(size, size);
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
      const l = hgt[y * size + ((x - 1 + size) % size)], r = hgt[y * size + ((x + 1) % size)];
      const u = hgt[((y - 1 + size) % size) * size + x], d = hgt[((y + 1) % size) * size + x];
      let nx = (l - r) * strength, ny = (d - u) * strength, nz = 1; const len = Math.hypot(nx, ny, nz);
      const i = (y * size + x) * 4; img.data[i] = (nx / len * 0.5 + 0.5) * 255; img.data[i + 1] = (ny / len * 0.5 + 0.5) * 255; img.data[i + 2] = (nz / len * 0.5 + 0.5) * 255; img.data[i + 3] = 255;
    }
    g.putImageData(img, 0, 0);
  }, false);
}
// tileable periodic noise for textures
function tnoise(u, v, p) { // periodic value noise with period p
  const x = u * p, y = v * p, xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const H = (i, j) => hash(((i % p) + p) % p, ((j % p) + p) % p);
  const uu = xf * xf * (3 - 2 * xf), vv = yf * yf * (3 - 2 * yf);
  const a = H(xi, yi), b = H(xi + 1, yi), c = H(xi, yi + 1), d = H(xi + 1, yi + 1);
  return a + (b - a) * uu + (c - a) * vv + (a - b - c + d) * uu * vv;
}
export function rippleNormalMap() {
  return normalMapFromHeight(512, (u, v) => {
    const warp = tnoise(u, v, 4) * 2.2 + tnoise(u, v, 8) * 0.8;
    const r = Math.sin((v * 14 + warp) * Math.PI * 2);
    return Math.pow(r * 0.5 + 0.5, 1.6) * 1.0 + tnoise(u, v, 64) * 0.18;
  }, 7);
}
export function waterNormalMap() {
  return normalMapFromHeight(512, (u, v) => tnoise(u, v, 8) * 0.6 + tnoise(u, v, 16) * 0.3 + tnoise(u, v, 32) * 0.15, 6);
}

// ---------- sky ----------
export function makeSky(p) {
  const uniforms = {
    sunDir: { value: p.sunDir.clone() }, zenith: { value: new THREE.Color(p.zenith) }, horizon: { value: new THREE.Color(p.horizon) },
    ground: { value: new THREE.Color(p.groundSky || p.horizon) }, sunCol: { value: new THREE.Color(p.sunCol) }, glowCol: { value: new THREE.Color(p.glowCol || p.sunCol) },
    cloudLit: { value: new THREE.Color(p.cloudLit) }, cloudDark: { value: new THREE.Color(p.cloudDark) }, cover: { value: p.cover ?? 0.52 }, time: { value: 0 }, sunSize: { value: p.sunSize ?? 1 },
  };
  const mat = new THREE.ShaderMaterial({
    uniforms, side: THREE.BackSide, depthWrite: false,
    vertexShader: `varying vec3 vDir; void main(){ vDir = normalize(position); vec4 p = projectionMatrix * modelViewMatrix * vec4(position,1.0); gl_Position = p.xyww; }`,
    fragmentShader: `
      uniform vec3 sunDir, zenith, horizon, ground, sunCol, glowCol, cloudLit, cloudDark; uniform float cover, time, sunSize; varying vec3 vDir;
      float h21(vec2 p){ p = fract(p*vec2(123.34,456.21)); p += dot(p,p+45.32); return fract(p.x*p.y); }
      float vn(vec2 p){ vec2 i=floor(p), f=fract(p); vec2 u=f*f*(3.0-2.0*f);
        return mix(mix(h21(i),h21(i+vec2(1,0)),u.x), mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),u.x), u.y); }
      float fbm(vec2 p){ float s=0.0, a=0.5; for(int i=0;i<6;i++){ s+=a*vn(p); p=p*2.03+vec2(1.7,9.2); a*=0.5;} return s; }
      void main(){
        vec3 d = normalize(vDir); float h = d.y;
        vec3 col = mix(horizon, zenith, pow(clamp(h,0.0,1.0), 0.5));
        col = mix(col, ground, smoothstep(0.0, -0.25, h));
        float sd = max(dot(d, sunDir), 0.0);
        col += glowCol * (pow(sd, 6.0)*0.35 + pow(sd, 48.0)*0.9);
        col += sunCol * smoothstep(1.0 - 0.00012*sunSize, 1.0 - 0.00004*sunSize, sd) * 18.0;
        if (h > 0.0) {
          vec2 uv = d.xz / (h + 0.09) * 0.42 + vec2(time*0.006, 0.0);
          vec2 q = vec2(fbm(uv*0.8 + 3.1), fbm(uv*0.8 + 7.7));
          vec2 p2 = uv*1.25 + q*0.9;
          float n = fbm(p2);
          float c = smoothstep(cover, cover + 0.10, n);
          float thick = smoothstep(cover, cover + 0.38, n);
          vec2 sdir = normalize(sunDir.xz + vec2(1e-4)) * 0.11;
          float occ = 0.0;
          for (int k = 1; k <= 4; k++) occ += smoothstep(cover, cover + 0.3, fbm(p2 + sdir * float(k)));
          float shade = exp(-occ * 0.75);
          vec3 cc = mix(cloudDark, cloudLit, clamp(shade * 1.15 + (1.0 - thick) * 0.25, 0.0, 1.0));
          cc += glowCol * pow(sd, 3.0) * (1.0 - thick) * 1.6;   // silver lining toward the sun
          cc *= mix(0.9, 1.06, smoothstep(0.0, 0.5, h));
          cc = mix(cc, horizon, smoothstep(0.22, 0.0, h) * 0.6);
          col = mix(col, cc, c * smoothstep(0.0, 0.07, h) * 0.97);
        }
        gl_FragColor = vec4(col, 1.0);
      }`,
  });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(4500, 48, 24), mat);
  mesh.frustumCulled = false; mesh.renderOrder = -10;
  return mesh;
}

// ---------- terrain (seabed) ----------
export function heightFn(seed, flatCenters = []) {
  const ox = seed * 17.3, oz = seed * -9.1;
  return (x, z) => {
    let n = fbm(x * 0.016 + ox, z * 0.016 + oz, 5);
    let h = (n - 0.47) * 2.6;
    for (const c of flatCenters) { const k = smooth(c.r, c.r * 2.6, Math.hypot(x - c.x, z - c.z)); h = lerp(c.h, h, k); }
    return h;
  };
}
export function makeTerrain({ H, size, seg, cx = 0, cz = 0, water = -0.2, dry = '#C9AD83', wet = '#7E6A52', deep = '#5d4b3b', ripples = 0.07, yOff = 0 }) {
  const geo = new THREE.PlaneGeometry(size, size, seg, seg); geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position, col = new Float32Array(pos.count * 3);
  const cDry = new THREE.Color(dry), cWet = new THREE.Color(wet), cDeep = new THREE.Color(deep), tmp = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i) + cx, z = pos.getZ(i) + cz;
    let h = H(x, z);
    const warp = fbm(x * 0.05, z * 0.05, 3) * 6;
    const above = smooth(water + 0.08, water + 0.6, h);
    h += ripples * Math.sin((x * 0.55 + z * 0.84) * 2.3 + warp) * above;
    pos.setXYZ(i, pos.getX(i), h + yOff, pos.getZ(i));
    const wetK = 1 - smooth(water, water + 0.7, h);
    tmp.copy(cDry).lerp(cWet, Math.min(1, wetK * 1.2)).lerp(cDeep, smooth(water, water - 0.6, h));
    const v = 0.9 + fbm(x * 0.3, z * 0.3, 2) * 0.2; tmp.multiplyScalar(v);
    col[i * 3] = tmp.r; col[i * 3 + 1] = tmp.g; col[i * 3 + 2] = tmp.b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); geo.computeVertexNormals();
  const nm = rippleNormalMap(); nm.repeat.set(size / 9, size / 9);
  const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.82, normalMap: nm, normalScale: new THREE.Vector2(0.55, 0.55) }));
  m.position.set(cx, 0, cz); m.receiveShadow = true; m.castShadow = false;
  return m;
}
export function makePools({ size, cx = 0, cz = 0, y, color = '#2c4650', transmission = false }) {
  const nm = waterNormalMap(); nm.repeat.set(size / 30, size / 30);
  const m = new THREE.MeshPhysicalMaterial({
    color, roughness: 0.05, metalness: 0, specularIntensity: 0.6, normalMap: nm, normalScale: new THREE.Vector2(0.08, 0.08), envMapIntensity: 1.25,
    ...(transmission ? { transmission: 0.82, thickness: 0.6, ior: 1.33, attenuationColor: new THREE.Color('#5d7f7c'), attenuationDistance: 2.5 } : {}),
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(size, size), m); mesh.rotation.x = -Math.PI / 2; mesh.position.set(cx, y, cz); mesh.receiveShadow = false;
  mesh.userData.nm = nm; return mesh;
}

// ---------- scatter: shells, rocks, starfish ----------
export function scatter({ H, cx, cz, radius, count, water, yOff = 0, seed = 3, density = (x, z) => 1 }) {
  const R = rng(seed), group = new THREE.Group();
  const shellGeos = [
    (() => { const g = new THREE.SphereGeometry(0.3, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2); g.scale(1, 0.32, 0.85); return g; })(),
    (() => { const g = new THREE.ConeGeometry(0.16, 0.55, 10, 4); g.rotateZ(Math.PI / 2); return g; })(),
    (() => { const g = new THREE.CylinderGeometry(0.22, 0.24, 0.04, 16); return g; })(),
  ];
  const shellCols = ['#F4EDE2', '#EBD7C4', '#F1C6B8', '#E8A98F', '#D88A6A', '#CDB9D8', '#F7E6C4', '#E9E2DA'];
  const per = Math.ceil(count / 3), dummy = new THREE.Object3D(), c = new THREE.Color();
  shellGeos.forEach((g, gi) => {
    const im = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ roughness: 0.45 }), per);
    let n = 0;
    for (let tries = 0; n < per && tries < per * 6; tries++) {
      const a = R() * Math.PI * 2, r = Math.sqrt(R()) * radius, x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r;
      const h = H(x, z); if (h < water + 0.02 || R() > density(x, z)) continue;
      const s = 0.35 + R() * 0.5;
      dummy.position.set(x, h + yOff + 0.02, z); dummy.rotation.set((R() - 0.5) * 0.5, R() * 6.28, (R() - 0.5) * 0.5); dummy.scale.setScalar(s); dummy.updateMatrix();
      im.setMatrixAt(n, dummy.matrix); im.setColorAt(n, c.set(shellCols[Math.floor(R() * shellCols.length)])); n++;
    }
    im.count = n; im.castShadow = true; im.receiveShadow = true; group.add(im);
  });
  // rocks
  let rg = new THREE.IcosahedronGeometry(1, 4); rg.deleteAttribute('normal'); rg.deleteAttribute('uv'); rg = mergeVertices(rg); const p = rg.attributes.position;
  for (let i = 0; i < p.count; i++) { const v = new THREE.Vector3().fromBufferAttribute(p, i); const k = 0.72 + vnoise(v.x * 2 + 5, v.y * 2 + v.z * 1.7) * 0.4 + vnoise(v.x * 6, v.z * 6 + v.y * 3) * 0.12; v.multiplyScalar(k); v.y *= 0.62; p.setXYZ(i, v.x, v.y, v.z); }
  rg.computeVertexNormals();
  const rocks = new THREE.InstancedMesh(rg, new THREE.MeshStandardMaterial({ roughness: 0.75, color: '#ffffff' }), Math.ceil(count / 12));
  let n = 0;
  for (let i = 0; i < rocks.count * 3 && n < rocks.count; i++) {
    const a = R() * Math.PI * 2, r = Math.sqrt(R()) * radius, x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r;
    const h = H(x, z); const s = 0.25 + Math.pow(R(), 4) * 1.6;
    dummy.position.set(x, h + yOff - s * 0.15, z); dummy.rotation.set(0, R() * 6.28, 0); dummy.scale.set(s, s * (0.7 + R() * 0.5), s * (0.8 + R() * 0.4)); dummy.updateMatrix();
    rocks.setMatrixAt(n, dummy.matrix); rocks.setColorAt(n, c.set(['#4f4a45', '#5c564e', '#3f3d3a', '#6a6157'][Math.floor(R() * 4)])); n++;
  }
  rocks.count = n; rocks.castShadow = true; rocks.receiveShadow = true; group.add(rocks);
  // starfish
  const shape = new THREE.Shape();
  for (let i = 0; i <= 10; i++) { const a = i / 10 * Math.PI * 2 + Math.PI / 2, rr = i % 2 ? 0.13 : 0.38; const pt = [Math.cos(a) * rr, Math.sin(a) * rr]; i ? shape.lineTo(...pt) : shape.moveTo(...pt); }
  const sg = new THREE.ExtrudeGeometry(shape, { depth: 0.06, bevelEnabled: true, bevelSize: 0.04, bevelThickness: 0.03, bevelSegments: 2 }); sg.rotateX(-Math.PI / 2);
  const stars = new THREE.InstancedMesh(sg, new THREE.MeshStandardMaterial({ roughness: 0.6 }), Math.ceil(count / 40)); n = 0;
  for (let i = 0; i < stars.count * 4 && n < stars.count; i++) {
    const a = R() * Math.PI * 2, r = Math.sqrt(R()) * radius, x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r; const h = H(x, z); if (h < water + 0.02) continue;
    dummy.position.set(x, h + yOff + 0.03, z); dummy.rotation.set(0, R() * 6.28, 0); dummy.scale.setScalar(0.8 + R() * 0.7); dummy.updateMatrix();
    stars.setMatrixAt(n, dummy.matrix); stars.setColorAt(n, c.set(['#E2683C', '#D9483B', '#F09A4A'][Math.floor(R() * 3)])); n++;
  }
  stars.count = n; stars.castShadow = true; group.add(stars);
  return group;
}

// ---------- cliff with strata ----------
// Periodic noise with separate periods in u and v (for tileable textures)
function tnoise2(u, v, pu, pv) {
  const x = u * pu, y = v * pv, xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const H = (i, j) => hash(((i % pu) + pu) % pu, ((j % pv) + pv) % pv + 977);
  const uu = xf * xf * (3 - 2 * xf), vv = yf * yf * (3 - 2 * yf);
  const a = H(xi, yi), b = H(xi + 1, yi), c = H(xi, yi + 1), d = H(xi + 1, yi + 1);
  return a + (b - a) * uu + (c - a) * vv + (a - b - c + d) * uu * vv;
}
const STRATA_PERIOD = 40;
function strataModel(seed) {
  const R = rng(seed * 31 + 7), pal = ['#C98A4B', '#E0AC74', '#B4693A', '#EBC28E', '#9E5A34', '#D69A5C', '#C27C47', '#F0D2A4'];
  const layers = []; let acc = 0;
  while (acc < STRATA_PERIOD) { const th = Math.min(STRATA_PERIOD - acc, 0.8 + Math.pow(R(), 1.6) * 5.5); layers.push({ y0: acc, y1: acc + th, col: new THREE.Color(pal[Math.floor(R() * pal.length)]), hard: R() }); acc += th; }
  const warp = (u) => (tnoise2(u, 0.37, 2, 1) - 0.5) * 2.2 + (tnoise2(u, 0.71, 9, 1) - 0.5) * 0.7;
  const at = (b) => { const m = ((b % STRATA_PERIOD) + STRATA_PERIOD) % STRATA_PERIOD; for (const L of layers) if (m < L.y1) return [L, m - L.y0, L.y1 - m]; return [layers[0], 0, 1]; };
  return { layers, warp, at };
}
function strataTextures(model) {
  const S = 1024, hgt = new Float32Array(S * S), rgb = new Float32Array(S * S * 3);
  for (let y = 0; y < S; y++) {
    const v = 1 - (y + 0.5) / S;
    for (let x = 0; x < S; x++) {
      const u = (x + 0.5) / S;
      const b = v * STRATA_PERIOD + model.warp(u) + (tnoise2(u, v, 24, 16) - 0.5) * 0.3;
      const [L, d0, d1] = model.at(b);
      const edge = Math.min(d0, d1);
      const streak = tnoise2(u, v, 96, 6) * 0.7 + tnoise2(u, v, 220, 14) * 0.3;
      const grain = tnoise2(u, v, 160, 160) * 0.6 + tnoise2(u, v, 400, 400) * 0.4;
      const groove = 1 - smooth(0, 0.22, edge);
      let k = 0.82 + grain * 0.3 - (streak - 0.5) * 0.35 - groove * 0.45;
      const i = y * S + x;
      rgb[i * 3] = L.col.r * k; rgb[i * 3 + 1] = L.col.g * k; rgb[i * 3 + 2] = L.col.b * k;
      hgt[i] = L.hard * 0.9 + grain * 0.35 - groove * 0.8 - streak * 0.25 + smooth(0, 0.6, edge) * 0.2;
    }
  }
  const map = canvasTexture(S, S, (g) => { const img = g.createImageData(S, S); for (let i = 0; i < S * S; i++) { const c = new THREE.Color(rgb[i * 3], rgb[i * 3 + 1], rgb[i * 3 + 2]).convertLinearToSRGB(); img.data[i * 4] = c.r * 255; img.data[i * 4 + 1] = c.g * 255; img.data[i * 4 + 2] = c.b * 255; img.data[i * 4 + 3] = 255; } g.putImageData(img, 0, 0); });
  const normal = canvasTexture(S, S, (g) => {
    const img = g.createImageData(S, S); const st = 9;
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      const l = hgt[y * S + ((x - 1 + S) % S)], r = hgt[y * S + ((x + 1) % S)], u = hgt[((y - 1 + S) % S) * S + x], d = hgt[((y + 1) % S) * S + x];
      let nx = (l - r) * st, ny = (d - u) * st, nz = 1; const len = Math.hypot(nx, ny, nz); const i = (y * S + x) * 4;
      img.data[i] = (nx / len * 0.5 + 0.5) * 255; img.data[i + 1] = (ny / len * 0.5 + 0.5) * 255; img.data[i + 2] = (nz / len * 0.5 + 0.5) * 255; img.data[i + 3] = 255;
    }
    g.putImageData(img, 0, 0);
  }, false);
  return { map, normal };
}
export function makeCliff({ width = 700, height = 82, seg = [420, 90], x = 0, z = 0, top = 0, seed = 5, ladders = [], lights = false, bulbR = 0.16, bulbEvery = 3 }) {
  const model = strataModel(seed);
  const HH = height + 6;
  const geo = new THREE.PlaneGeometry(width, HH, seg[0], seg[1]);
  const pos = geo.attributes.position, col = new Float32Array(pos.count * 3);
  const wet = new THREE.Color('#3E2C22'), grass = new THREE.Color('#6F8A3E'), tmp = new THREE.Color();
  const base = top - height;
  const dzAt = (px, py) => {
    const depthFromTop = top - py;
    const u = (px + width / 2) / STRATA_PERIOD;
    const b = (py - base) + model.warp(u - Math.floor(u));
    const [L, d0, d1] = model.at(b);
    let dz = fbm(px * 0.045 + seed, py * 0.06, 5) * 5.5;
    dz += L.hard * 1.6 * smooth(0, 0.5, Math.min(d0, d1)); // harder layers stick out as ledges
    dz += Math.pow(fbm(px * 0.012, 3.3 + seed, 3), 2) * 14;  // big buttresses
    dz += Math.max(0, fbm(px * 0.03 + 9, py * 0.012, 3) - 0.55) * 18; // vertical gullies / ribs
    return dz * smooth(-1, 12, depthFromTop) + Math.max(0, depthFromTop) / height * 9;
  };
  for (let i = 0; i < pos.count; i++) {
    const px = pos.getX(i); let py = pos.getY(i) - HH / 2 + 6 + top;
    let dz;
    if (py > top) { dz = -(py - top) * 2.5; py = top; } else dz = dzAt(px, py);
    pos.setXYZ(i, px, py, dz);
    tmp.setRGB(1, 1, 1).multiplyScalar(0.82 + fbm(px * 0.03, py * 0.03, 3) * 0.36);
    tmp.lerp(wet, smooth(base + 16, base + 1.5, py) * 0.85);
    if (py > top - 1.6) tmp.lerp(grass, smooth(top - 1.6, top - 0.2, py));
    col[i * 3] = tmp.r; col[i * 3 + 1] = tmp.g; col[i * 3 + 2] = tmp.b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); geo.computeVertexNormals();
  const tex = strataTextures(model);
  tex.map.repeat.set(width / STRATA_PERIOD, HH / STRATA_PERIOD); tex.normal.repeat.copy(tex.map.repeat);
  const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, map: tex.map, normalMap: tex.normal, normalScale: new THREE.Vector2(1.4, 1.4), roughness: 0.92 }));
  mesh.position.set(x, 0, z); mesh.castShadow = true; mesh.receiveShadow = true;
  const g = new THREE.Group(); g.add(mesh);
  // ladders that follow the rock surface
  const railMat = new THREE.MeshStandardMaterial({ color: '#7a3d2a', roughness: 0.6, metalness: 0.35 });
  const bulbMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(5, 3.2, 1.4) });
  const d = new THREE.Object3D(), step = 0.9; g.userData.ladders = {}; const bulbs = [];
  const off = new THREE.Color(0.035, 0.03, 0.028), on = new THREE.Color(1, 1, 1), tc = new THREE.Color();
  // level(y) -> 0..1 brightness for the bulb at height y
  g.userData.setLights = (level) => { for (const { b, ys } of bulbs) { ys.forEach((y, i) => { const k = Math.max(0, Math.min(1, level(y))); b.setColorAt(i, tc.copy(off).lerp(on, k)); }); b.instanceColor.needsUpdate = true; } };
  for (const lx of ladders) {
    const n = Math.floor(height / step);
    const zs = [];
    for (let i = 0; i <= n; i++) { const y = top - i * step; let m = -1e9; for (const ox of [-1.2, 0, 1.2]) for (const oy of [-0.6, 0, 0.6]) m = Math.max(m, dzAt(lx + ox, y + oy)); zs.push(z + m + 0.55); }
    for (let i = 1; i <= n; i++) zs[i] = Math.max(zs[i], zs[i - 1] - 0.35); // no sudden steps inward
    g.userData.ladders[lx] = { zs, step, top, zAt: (y) => { const f = Math.min(n, Math.max(0, (top - y) / step)); const i = Math.min(n - 1, Math.floor(f)); return zs[i] + (zs[i + 1] - zs[i]) * (f - i); } };
    const rungs = new THREE.InstancedMesh(new THREE.BoxGeometry(1.4, 0.12, 0.14), railMat, n + 1);
    const rails = new THREE.InstancedMesh(new THREE.BoxGeometry(0.16, 1, 0.16), railMat, n * 2);
    for (let i = 0; i <= n; i++) { d.position.set(lx, top - i * step, zs[i]); d.rotation.set(0, 0, 0); d.scale.set(1, 1, 1); d.updateMatrix(); rungs.setMatrixAt(i, d.matrix); }
    for (let i = 0; i < n; i++) for (const [k, sx] of [[0, -0.7], [1, 0.7]]) {
      const y0 = top - i * step, y1 = top - (i + 1) * step, z0 = zs[i], z1 = zs[i + 1];
      const len = Math.hypot(step, z1 - z0);
      d.position.set(lx + sx, (y0 + y1) / 2, (z0 + z1) / 2); d.rotation.set(Math.atan2(z1 - z0, step) * -1, 0, 0); d.scale.set(1, len + 0.02, 1); d.updateMatrix(); rails.setMatrixAt(i * 2 + k, d.matrix);
    }
    rungs.castShadow = rails.castShadow = true; g.add(rungs, rails);
    if (lights) {
      const nb = Math.floor(n / bulbEvery); const b = new THREE.InstancedMesh(new THREE.SphereGeometry(bulbR, 8, 6), bulbMat, nb); const ys = [];
      for (let i = 0; i < nb; i++) { const j = i * bulbEvery + 1; d.position.set(lx + 1.05, top - j * step - 0.3, zs[j] + 0.15); d.rotation.set(0, 0, 0); d.scale.set(1, 1, 1); d.updateMatrix(); b.setMatrixAt(i, d.matrix); b.setColorAt(i, new THREE.Color(1, 1, 1)); ys.push(top - j * step); }
      g.add(b); bulbs.push({ b, ys });
    }
  }
  return g;
}

// ---------- town ----------
const PASTELS = ['#E8A9A0', '#F2C38F', '#EFD48E', '#9DB9D3', '#A9D3C0', '#E39C7E', '#F4E3C9', '#D7B3CF'];
function facadeTex(base, shutter, lit, seed) {
  return canvasTexture(256, 320, (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    const R = rng(seed); for (let i = 0; i < 400; i++) { g.fillStyle = `rgba(0,0,0,${R() * 0.05})`; g.fillRect(R() * w, R() * h, 6, 6); }
    g.fillStyle = 'rgba(0,0,0,0.07)'; g.fillRect(0, h - 22, w, 22);
    const wx = 88, wy = 90, ww = 80, wh = 132;
    g.fillStyle = shutter; g.fillRect(wx - 34, wy, 30, wh); g.fillRect(wx + ww + 4, wy, 30, wh);
    g.strokeStyle = 'rgba(0,0,0,0.25)'; g.lineWidth = 2; for (let y = wy + 8; y < wy + wh; y += 10) { g.beginPath(); g.moveTo(wx - 34, y); g.lineTo(wx - 4, y); g.moveTo(wx + ww + 4, y); g.lineTo(wx + ww + 34, y); g.stroke(); }
    g.fillStyle = '#F5F1EA'; g.fillRect(wx - 8, wy - 8, ww + 16, wh + 16);
    g.fillStyle = lit ? '#FFC77A' : '#2E3B45'; g.fillRect(wx, wy, ww, wh);
    if (!lit) { g.fillStyle = 'rgba(160,190,210,0.25)'; g.fillRect(wx, wy, ww * 0.45, wh); }
    g.fillStyle = '#F5F1EA'; g.fillRect(wx + ww / 2 - 3, wy, 6, wh); g.fillRect(wx, wy + wh * 0.45, ww, 6);
    g.fillStyle = '#EDE6DA'; g.fillRect(wx - 14, wy + wh + 8, ww + 28, 10);
  });
}
function emissiveTex(lit) { return canvasTexture(256, 320, (g) => { g.fillStyle = '#000'; g.fillRect(0, 0, 256, 320); if (lit) { g.fillStyle = '#FFB060'; g.fillRect(88, 90, 80, 132); } }); }
function boxWorldUV(geo, w, h, d, tw = 4, th = 5) { // BoxGeometry faces: px,nx,py,ny,pz,nz
  const uv = geo.attributes.uv; const dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let f = 0; f < 6; f++) for (let k = 0; k < 4; k++) { const i = f * 4 + k; uv.setXY(i, uv.getX(i) * dims[f][0] / tw, uv.getY(i) * dims[f][1] / th); }
}
export function makeTown({ x0 = -160, x1 = 160, z = -24, y = 0, seed = 11, litChance = 0, rows = 2 }) {
  const R = rng(seed), g = new THREE.Group();
  const mats = [];
  for (let i = 0; i < PASTELS.length; i++) {
    const sh = ['#3F6B55', '#2F5277', '#6E8F5A', '#7A5240'][i % 4];
    const a = facadeTex(PASTELS[i], sh, false, i), b = facadeTex(PASTELS[i], sh, true, i + 50);
    mats.push({ day: new THREE.MeshStandardMaterial({ map: a, roughness: 0.85 }), lit: new THREE.MeshStandardMaterial({ map: b, roughness: 0.85, emissive: '#ffffff', emissiveMap: emissiveTex(true), emissiveIntensity: 2.2 }), base: PASTELS[i] });
  }
  const roofMat = new THREE.MeshStandardMaterial({ color: '#B85A3E', roughness: 0.8 });
  const roofMat2 = new THREE.MeshStandardMaterial({ color: '#A84B33', roughness: 0.8 });
  for (let row = 0; row < rows; row++) {
    let x = x0;
    while (x < x1) {
      const w = 9 + R() * 6, h = 15 + Math.floor(R() * 3) * 5 + row * 4, d = 11;
      const geo = new THREE.BoxGeometry(w, h, d); boxWorldUV(geo, w, h, d);
      const m = mats[Math.floor(R() * mats.length)]; const mm = R() < litChance ? m.lit : m.day;
      const sideMat = new THREE.MeshStandardMaterial({ color: m.base, roughness: 0.9 });
      const house = new THREE.Mesh(geo, [sideMat, sideMat, sideMat, sideMat, mm, sideMat]);
      house.position.set(x + w / 2, y + h / 2 - 0.2, z - row * 16 - R() * 2); house.castShadow = true; house.receiveShadow = true; g.add(house);
      const roof = new THREE.Mesh(new THREE.ConeGeometry(Math.SQRT1_2, 1, 4, 1), R() < 0.5 ? roofMat : roofMat2);
      roof.rotation.y = Math.PI / 4; roof.scale.set(w * 1.06, 3.2 + R() * 1.5, d * 1.06); roof.position.set(house.position.x, y + h - 0.2 + roof.scale.y / 2, house.position.z);
      roof.castShadow = true; roof.receiveShadow = true; g.add(roof);
      if (R() < 0.5) { const ch = new THREE.Mesh(new THREE.BoxGeometry(1, 2.4, 1), sideMat); ch.position.set(house.position.x + (R() - 0.5) * w * 0.5, y + h + 2, house.position.z - 2); ch.castShadow = true; g.add(ch); }
      x += w + (R() < 0.15 ? 4 : 0.2);
    }
  }
  return g;
}
// umbrella pines
export function makePines(points, R = rng(9)) {
  const g = new THREE.Group();
  const trunk = new THREE.MeshStandardMaterial({ color: '#5b4636', roughness: 0.9 }), leaf = new THREE.MeshStandardMaterial({ color: '#3E5B2E', roughness: 0.85 });
  for (const [x, y, z] of points) {
    const h = 9 + R() * 5; const t = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.6, h, 8), trunk); t.position.set(x, y + h / 2, z); t.rotation.z = (R() - 0.5) * 0.2; t.castShadow = true; g.add(t);
    for (let i = 0; i < 4; i++) { const c = new THREE.Mesh(new THREE.SphereGeometry(3 + R() * 1.5, 10, 7), leaf); c.scale.y = 0.42; c.position.set(x + (R() - 0.5) * 5, y + h + R(), z + (R() - 0.5) * 4); c.castShadow = true; c.receiveShadow = true; g.add(c); }
  }
  return g;
}

// ---------- promenade props ----------
export function cobbleTextures() {
  const size = 512, R = rng(21), stones = [];
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) stones.push([(x + (y % 2) * 0.5 + (R() - 0.5) * 0.25) / 16, (y + (R() - 0.5) * 0.25) / 16, 0.4 + R() * 0.2]);
  const hfn = (u, v) => { let best = 9, second = 9; for (const s of stones) { for (const ox of [-1, 0, 1]) for (const oy of [-1, 0, 1]) { const d = Math.hypot(u - s[0] - ox, v - s[1] - oy); if (d < best) { second = best; best = d; } else if (d < second) second = d; } } return Math.min(1, (second - best) * 28); };
  const normal = normalMapFromHeight(256, hfn, 3);
  const map = canvasTexture(256, 256, (g, w, h) => {
    const img = g.createImageData(w, h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const v = hfn(x / w, y / h); const n = vnoise(x * 0.08, y * 0.08) * 0.15; const k = (0.55 + 0.4 * v + n); const i = (y * w + x) * 4; img.data[i] = 178 * k; img.data[i + 1] = 168 * k; img.data[i + 2] = 152 * k; img.data[i + 3] = 255; }
    g.putImageData(img, 0, 0);
  });
  return { map, normal };
}
export function makeRailing({ x0, x1, z, y = 0 }) {
  const g = new THREE.Group(); const m = new THREE.MeshStandardMaterial({ color: '#F1EFEA', roughness: 0.5 });
  const n = Math.floor((x1 - x0) / 1.1); const posts = new THREE.InstancedMesh(new THREE.BoxGeometry(0.14, 2.6, 0.14), m, n); const d = new THREE.Object3D();
  for (let i = 0; i < n; i++) { d.position.set(x0 + i * 1.1, y + 1.3, z); d.updateMatrix(); posts.setMatrixAt(i, d.matrix); }
  posts.castShadow = true; g.add(posts);
  for (const [hy, th] of [[2.6, 0.24], [1.4, 0.12]]) { const r = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, th, th * 1.4), m); r.position.set((x0 + x1) / 2, y + hy, z); r.castShadow = true; g.add(r); }
  const pillar = new THREE.MeshStandardMaterial({ color: '#CDBFA8', roughness: 0.85 });
  for (let x = x0; x <= x1; x += 22) { const p = new THREE.Mesh(new RoundedBoxGeometry(1.2, 3.2, 1.2, 2, 0.08), pillar); p.position.set(x, y + 1.6, z); p.castShadow = true; p.receiveShadow = true; g.add(p); }
  return g;
}
export function makeLampsAndBunting({ x0, x1, z, y = 0, step = 16, lit = true }) {
  const g = new THREE.Group(); const iron = new THREE.MeshStandardMaterial({ color: '#1f2b27', roughness: 0.5, metalness: 0.4 });
  const glass = new THREE.MeshBasicMaterial({ color: lit ? new THREE.Color(6, 3.6, 1.6) : new THREE.Color('#f0e2c0') });
  const tops = [];
  for (let x = x0; x <= x1; x += step) {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.2, 7.5, 8), iron); p.position.set(x, y + 3.75, z); p.castShadow = true; g.add(p);
    const l = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.8, 0.6), glass); l.position.set(x, y + 7.8, z); g.add(l);
    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.55, 0.4, 4), iron); cap.position.set(x, y + 8.4, z); cap.rotation.y = Math.PI / 4; g.add(cap);
    tops.push(new THREE.Vector3(x, y + 7.2, z));
  }
  // bunting between posts and also across to the houses
  const cols = ['#C8423B', '#F2EEE6', '#24375C', '#3E8C8C', '#E9C46A'];
  const tri = new THREE.BufferGeometry(); tri.setAttribute('position', new THREE.Float32BufferAttribute([-0.32, 0, 0, 0.32, 0, 0, 0, -0.75, 0], 3)); tri.computeVertexNormals();
  const flags = []; const line = [];
  for (let i = 0; i < tops.length - 1; i++) {
    const a = tops[i], b = tops[i + 1];
    for (let k = 0; k < 18; k++) { const t = (k + 0.5) / 18; const p = a.clone().lerp(b, t); p.y -= Math.sin(t * Math.PI) * 1.4; flags.push(p); }
    const pts = []; for (let k = 0; k <= 20; k++) { const t = k / 20; const p = a.clone().lerp(b, t); p.y -= Math.sin(t * Math.PI) * 1.4; pts.push(p); }
    line.push(...pts);
  }
  const im = new THREE.InstancedMesh(tri, new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.8 }), flags.length); const d = new THREE.Object3D(); const c = new THREE.Color();
  flags.forEach((p, i) => { d.position.copy(p); d.rotation.set(0, 0, 0); d.updateMatrix(); im.setMatrixAt(i, d.matrix); im.setColorAt(i, c.set(cols[i % cols.length])); });
  im.castShadow = true; g.add(im);
  return { group: g, lanterns: tops };
}

export function makeRowboat() {
  const g = new THREE.Group(); const pts = [];
  for (let i = 0; i <= 10; i++) { const t = i / 10; pts.push(new THREE.Vector2(Math.sin(t * Math.PI / 2) * 1.5, -1 + t)); }
  const hull = new THREE.LatheGeometry(pts, 24, 0, Math.PI); hull.scale(1, 0.8, 3.0); hull.rotateZ(Math.PI); hull.rotateY(Math.PI / 2); // open-top half shell
  const m = new THREE.Mesh(hull, new THREE.MeshStandardMaterial({ color: '#3F6E86', roughness: 0.7, side: THREE.DoubleSide }));
  m.castShadow = true; m.receiveShadow = true; g.add(m);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(1, 0.08, 6, 30), new THREE.MeshStandardMaterial({ color: '#E9E2D2' })); rim.scale.set(1.5, 3.0, 1); rim.rotation.x = Math.PI / 2; rim.position.y = 0.0; g.add(rim);
  const seat = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.12, 0.6), new THREE.MeshStandardMaterial({ color: '#8B6A45' })); seat.position.y = -0.25; g.add(seat);
  return g;
}
export function makePosts(from, to, n, H, yOff = 0) {
  const g = new THREE.Group(); const m = new THREE.MeshStandardMaterial({ color: '#3d3026', roughness: 0.95 }); const R = rng(4);
  for (let i = 0; i < n; i++) { const t = i / (n - 1); const x = lerp(from[0], to[0], t), z = lerp(from[1], to[1], t); const h = 2.5 + R() * 2.5;
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, h, 8), m); p.position.set(x, H(x, z) + yOff + h / 2 - 0.3, z); p.rotation.set((R() - 0.5) * 0.15, 0, (R() - 0.5) * 0.15); p.castShadow = true; p.receiveShadow = true; g.add(p); }
  return g;
}

// ---------- returning sea: wave wall + rising water ----------
const GLSL_NOISE = `
float h21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
  return mix(mix(h21(i), h21(i+vec2(1,0)), f.x), mix(h21(i+vec2(0,1)), h21(i+vec2(1,1)), f.x), f.y); }
float fb(vec2 p){ float s = 0.0, a = 0.5; for (int i = 0; i < 5; i++){ s += a * vn(p); p = p * 2.03 + 17.1; a *= 0.5; } return s; }`;
const WATER_FRAG = `
uniform float time, fogDensity, foamBase, foamCrest, sunPow, shoreZ, surge; uniform vec3 sunDir, sunCol, deep, mid, glow, sky, fogColor;
varying vec3 vW, vN; varying vec2 vUv;
${GLSL_NOISE}
void main(){
  vec3 N = normalize(vN); vec3 V = normalize(cameraPosition - vW); if (dot(N, V) < 0.0) N = -N;
  float v = vUv.y; float back = step(1.0, v); float fv = clamp(v, 0.0, 1.0);
  vec2 q = vec2(vW.x * 0.035, fv * 4.0 - time * 0.9);
  float streak = fb(vec2(vW.x * 0.09, fv * 1.5 - time * 0.5)) ;
  vec3 col = mix(deep, mid, smoothstep(0.05, 0.6, fv) * (1.0 - back));
  float thin = smoothstep(0.3, 0.88, fv) * (1.0 - back);
  float through = 0.45 + 0.9 * pow(max(dot(-V, sunDir), 0.0), 2.0);
  col = mix(col, glow, thin * through);
  float runs = fb(vec2(vW.x * 0.05, fv * 0.6 - time * 0.35)); col *= 0.55 + 0.9 * streak * (0.6 + 0.8 * runs);
  float dif = 0.45 + 0.55 * max(dot(N, sunDir), 0.0);
  col *= dif;
  float fres = pow(1.0 - max(dot(N, V), 0.0), 4.0);
  col = mix(col, sky, fres * 0.55);
  col += sunCol * pow(max(dot(reflect(-sunDir, N), V), 0.0), sunPow) * 1.5;
  // foam: crest + base + back-side patches
  float n = fb(q * vec2(1.0, 1.0) + vec2(0.0, time * 0.3));
  float crest = smoothstep(foamCrest - 0.06, foamCrest + 0.02, fv + (n - 0.5) * 0.18) * (1.0 - back);
  float basef = smoothstep(foamBase + 0.05, foamBase - 0.05, fv + (n - 0.5) * 0.12) * (1.0 - back);
  float patches = back * smoothstep(0.62, 0.75, fb(vW.xz * 0.02 + time * 0.05));
  float n2 = fb(vW.xz * 0.12 + vec2(time * 0.5, -time * 0.3));
  float shore = back * smoothstep(shoreZ + 9.0 + surge * 22.0, shoreZ + 1.0, vW.z + (n2 - 0.5) * 16.0) * smoothstep(0.3, 0.6, n2 + 0.15);
  float foam = clamp(crest + basef + patches * 0.7 + shore, 0.0, 1.0);
  vec3 fcol = vec3(1.0, 1.02, 1.04) * (1.25 + 0.6 * max(dot(N, sunDir), 0.0)) * (0.85 + 0.3 * n);
  col = mix(col, fcol, foam);
  float d = length(cameraPosition - vW); float f = 1.0 - exp(-fogDensity * fogDensity * d * d);
  gl_FragColor = vec4(mix(col, fogColor, f), 1.0);
}`;
const WATER_VERT = `varying vec3 vW, vN; varying vec2 vUv;
void main(){ vUv = uv; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * w; }`;
export function waterMaterial({ sunDir, sunCol = '#FFF1DC', deep = '#0B3B36', mid = '#0F5A4E', glow = '#2FB48A', sky = '#BCD3E6', fogColor = '#C3D2DD', fogDensity = 0.0006, foamBase = 0.1, foamCrest = 0.9, sunPow = 60 }) {
  const C = (c) => new THREE.Color(c);
  return new THREE.ShaderMaterial({ side: THREE.DoubleSide, vertexShader: WATER_VERT, fragmentShader: WATER_FRAG, uniforms: {
    time: { value: 0 }, sunDir: { value: sunDir.clone().normalize() }, sunCol: { value: C(sunCol) }, deep: { value: C(deep) }, mid: { value: C(mid) }, glow: { value: C(glow) },
    sky: { value: C(sky) }, fogColor: { value: C(fogColor) }, fogDensity: { value: fogDensity }, foamBase: { value: foamBase }, foamCrest: { value: foamCrest }, sunPow: { value: sunPow }, shoreZ: { value: -1e5 }, surge: { value: 0 } } });
}
// A wall of water whose face points to -z. Local origin = toe of the wave at y=0. Scale y/z together to grow it.
export function makeWave({ width = 2400, H = 90, segX = 480, mat, seed = 4 }) {
  const front = [[0, -0.06], [0.12, 0.0], [0.4, 0.02], [0.68, -0.08], [0.86, -0.22], [0.97, -0.36], [1.0, -0.46], [0.95, -0.58], [0.84, -0.62], [0.74, -0.58]];
  const backP = [[1.0, -0.46], [0.97, -0.2], [0.85, 0.25], [0.66, 0.9], [0.55, 1.8], [0.52, 3.2]];
  const strip = (prof, v0, v1, segY) => {
    const curve = new THREE.SplineCurve(prof.map(([y, z]) => new THREE.Vector2(z, y)));
    const pts = curve.getSpacedPoints(segY);
    const geo = new THREE.PlaneGeometry(1, 1, segX, segY); const p = geo.attributes.position, uv = geo.attributes.uv;
    for (let j = 0; j <= segY; j++) for (let i = 0; i <= segX; i++) {
      const k = j * (segX + 1) + i; const u = i / segX; const x = (u - 0.5) * width;
      const amp = 0.82 + 0.36 * fbm(x * 0.0035 + seed, 1.7, 3); const off = (fbm(x * 0.0018, 5.3 + seed, 3) - 0.5) * 0.9;
      const s = pts[segY - j]; const lip = Math.max(0, (j === 0 ? 0 : 0)) ;
      p.setXYZ(k, x, s.y * H * amp, (s.x + off) * H + (s.y > 0.9 ? (fbm(x * 0.02, 9, 2) - 0.5) * 0.06 * H : 0));
      uv.setXY(k, u, v0 + (v1 - v0) * ((segY - j) / segY));
    }
    geo.computeVertexNormals(); return new THREE.Mesh(geo, mat);
  };
  const g = new THREE.Group();
  const f = strip(front, 0, 1, 120), b = strip(backP, 1.0, 2.0, 40);
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(width * 1.5, 6000), mat); sea.rotation.x = -Math.PI / 2; sea.position.set(0, 0.52 * H, 3.2 * H + 3000);
  const sg = sea.geometry.attributes.uv; for (let i = 0; i < sg.count; i++) sg.setY(i, 2.0);
  g.add(f, b, sea); f.frustumCulled = b.frustumCulled = false;
  // spray riding the crest
  const NP = 5000, pg = new THREE.BufferGeometry(), pp = new Float32Array(NP * 3); pg.setAttribute('position', new THREE.BufferAttribute(pp, 3));
  const spr = canvasTexture(64, 64, (c) => { const r = c.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,0.9)'); r.addColorStop(0.5, 'rgba(255,255,255,0.35)'); r.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = r; c.fillRect(0, 0, 64, 64); });
  const pm = new THREE.PointsMaterial({ size: 5.5, map: spr, color: new THREE.Color(1.5, 1.55, 1.6), transparent: true, opacity: 0.55, depthWrite: false, fog: true });
  const spray = new THREE.Points(pg, pm); spray.frustumCulled = false; g.add(spray);
  const R = rng(seed + 99); const seeds = Array.from({ length: NP }, () => [R(), R(), R(), R()]);
  g.userData.animate = (t) => {
    mat.uniforms.time.value = t;
    for (let i = 0; i < NP; i++) { const [a, bb, c, d] = seeds[i]; const x = (a - 0.5) * width; const amp = 0.82 + 0.36 * fbm(x * 0.0035 + seed, 1.7, 3); const off = (fbm(x * 0.0018, 5.3 + seed, 3) - 0.5) * 0.9;
      const life = (t * (0.25 + c * 0.35) + bb) % 1;
      pp[i * 3] = x + (d - 0.5) * 6; pp[i * 3 + 1] = (amp * (0.98 + life * 0.22) + (d - 0.5) * 0.05) * H; pp[i * 3 + 2] = (off - 0.5 + life * 0.25 + (c - 0.5) * 0.15) * H; }
    pg.attributes.position.needsUpdate = true;
  };
  return g;
}
