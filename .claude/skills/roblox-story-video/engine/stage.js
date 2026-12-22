// Data-driven shots for the series. A shot ID is  <LOC>_<CAM>[_who[_who2]]   or  INS_<name>   e.g. CLS_CU_tin, LIB_OTS_tin_thuthu, COR_TWO_tin_mai, LBF_WIDE, INS_timetable
//   LOC: CLS classroom 8A | COR corridor | LIB library (Tin + librarian) | LBF library finale (everyone at the trolley) | GRD guard room | BED bedroom
//   CAM: WIDE WIDE2 (location presets) | CU close-up of who | MED medium of who | OTS over who2's shoulder onto who | TWO two-shot | LOW low angle on who | TRACK slow orbit on who
//   who: tin bo mai hung thuthu colan cao.  Faces/nods follow film_speakers.json (speak lines + [expr] hints); manga marks pop on strong expressions.
import * as THREE from 'three';
import { buildClassroom } from './classroom.js';
import { buildCorridor, buildLibrary, buildGuardRoom, buildBedroom, buildGym, canvasTex } from './interiors.js';
import { buildCity } from './city.js';
import { ACT, gestureFor } from './actions.js';

const BOUNDS = { CLS: [18.5, 14.2, 11], COR: [44, 7.2, 10.5], LIB: [27, 17, 10.5], LBF: [27, 17, 10.5], GRD: [13.2, 10.2, 10.5], BED: [14, 11.2, 10], EQP: [17, 10.2, 11.5] };
const SPK_LOOK = new Set(['Tín', 'Bơ', 'Mai', 'Hùng', 'Cô Thủ Thư', 'Cô Lan']);   // narration (Tín kể) and Con Cáo do not draw glances
// scripted walks per location: who, line (start at that line's start + delay), from/to [x, z], dur seconds, optional final facing ry
const MOVES = {
  LIB: [{ who: 'tin', line: 92, delay: -3.4, from: [-20, 13], to: [4, -2.6], dur: 6, ry: Math.PI }],
  GRD: [{ who: 'mai', line: 60, delay: -0.3, from: [9, 9], to: [2, 0.5], dur: 1.6, ry: -Math.PI / 2 }],
  EQP: [{ who: 'tin', line: 82, delay: 0.3, from: [-14, 8], to: [-1, 2.5], dur: 4, ry: Math.PI }, { who: 'mai', line: 82, delay: 0.6, from: [-16, 6], to: [-4.6, 3.6], dur: 4, ry: Math.PI }, { who: 'hung', line: 82, delay: 0.9, from: [-12, 6.2], to: [2.4, 1.8], dur: 4, ry: Math.PI }],
  LBF: [{ who: 'colan', line: 106, delay: 0, from: [-6, 10], to: [8, 9], dur: 4, ry: 0 }],
};
const SPK2ID = { 'Tín': 'tin', 'Tín kể': 'tin', 'Bơ': 'bo', 'Mai': 'mai', 'Hùng': 'hung', 'Cô Thủ Thư': 'thuthu', 'Cô Lan': 'colan', 'Con Cáo': 'cao', 'Bác Tư': 'bactu' };
const LOCS = { CLS: 'class', COR: 'corridor', LIB: 'library', LBF: 'library', GRD: 'guard', BED: 'bedroom', EQP: 'gym' };
const FONT = "'Be Vietnam Pro',system-ui,sans-serif";
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const lerp = (a, b, k) => a + (b - a) * k;
const MARK = { surprised: '!', scared: '!', shout: '!', thinking: '?', suspicious: '?', awe: '✦', angry: '#' };

export function installStage(c) {
  const { scene, camera, camAt: camAt0, CAST, makeAvatar, randomStyle, STRIPES, idle, speakerAt, skyAndSun, W, STRIPES: ST, tod0 } = c;
  const camAt = (p, l) => { camAt0(p, l); camera.updateProjectionMatrix(); };   // fov changes per frame
  const mk = (id) => { const st = CAST[id] || (id === 'tin' ? CAST.hero : {}) || {}; const a = makeAvatar({ ...st, shirtTex: st.stripes ? STRIPES(...st.stripes) : undefined }); a.id = id; a.cfg = { ph: id.length * 1.7, sp: 0.8 }; scene.add(a.root); blob(a); return a; };
  const face = (x, z, tx, tz) => Math.atan2(tx - x, tz - z);

  async function envInterior(kind, tod) {
    const S = skyAndSun(tod); const cs = S.sun.shadow.camera; cs.left = cs.bottom = -45; cs.right = cs.top = 45; cs.far = 700; cs.updateProjectionMatrix();
    let R;
    if (kind === 'corridor') R = buildCorridor({ scene }); else if (kind === 'library') R = buildLibrary({ scene }); else if (kind === 'guard') R = buildGuardRoom({ scene }); else if (kind === 'gym') R = buildGym({ scene }); else R = buildBedroom({ scene });
    if (kind === 'library' || kind === 'bedroom') { const out = new THREE.Group(); scene.add(out); out.position.set(-150, -26, 0); out.rotation.y = Math.PI / 2; buildCity({ scene: out, rng: W.rng, STRIPES, lit: S.P.lit, seed: 9, xMin: -300, xMax: 300, lowrise: true }); }
    S.sun.follow(V3(0, 4, 0));
    return { ...S, ...R, anim: (t) => { S.sky.material.uniforms.time.value = t + c.capT0(); } };
  }
  let blobTex = null;
  const blob = (a) => { blobTex ||= canvasTex(128, 128, (g) => { const r = g.createRadialGradient(64, 64, 8, 64, 64, 62); r.addColorStop(0, 'rgba(20,18,30,0.5)'); r.addColorStop(1, 'rgba(20,18,30,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(3, 2.6), new THREE.MeshBasicMaterial({ map: blobTex, transparent: true, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.position.y = 0.04; a.root.add(m); return a; };
  const crowd = (E, spots, seed) => { const R = W.rng(seed); return spots.map(([x, z, tx, tz, sit], i) => { const st = randomStyle(R); delete st.shirtTex; delete st.stripes; st.hairStyle = ["mop", "bun", "cap", "mop"][i % 4]; Object.assign(st, { shirt: ['#F4F3EE', '#F4F3EE', '#E9EEF4'][i % 3], pants: ['#27345C', '#2C3A63', '#303848'][i % 3], coat: false, uniform: true, scarf: i % 3 === 0 }); const a = makeAvatar(st); a.cfg = { ph: i * 1.3, sp: 0.7 }; a.root.position.set(x, 0, z); a._sit = !!sit; a.root.rotation.y = face(x, z, tx, tz); if (sit) a.legs.forEach(l => l.rotation.x = -Math.PI / 2); a.setFace(['neutral', 'happy', 'surprised'][i % 3]); scene.add(a.root); return blob(a); }); };

  // layouts: id -> [x, z, faceX, faceZ, sit?]   (y filled in by sit)
  const LAY = {
    CLS: (E) => { const s0 = E.seat(0, 3), s1 = E.seat(1, 3); return { tin: [s0.x, s0.z, s0.x, -20, 1], bo: [s1.x, s1.z, s1.x, -20, 1], mai: [(s0.x + s1.x) / 2, s0.z - 0.8, s0.x, s0.z], hung: [(s1.x + E.xs[2]) / 2, s1.z - 0.4, s1.x, s1.z] }; },
    COR: () => ({ tin: [-14, 2, -10, 3.4], mai: [-10.5, 3.4, -14, 2], bo: [-18, 3, -14, 2], hung: [-7, 1.6, -10.5, 3.4] }),
    LIB: () => ({ tin: [4, -2.6, 4, -7.4], thuthu: [4, -7.6, 4, -2.6] }),
    LBF: () => ({ mai: [22, 8.4, 22, 12], tin: [25.8, 7.6, 22, 12], bo: [28.6, 5.2, 22, 12], hung: [18.2, 6.8, 22, 12], thuthu: [22.2, 3.4, 22, 12], colan: [8, 9, 22, 12] }),
    GRD: () => ({ tin: [-2, 0.5, 2, 0.5], mai: [2, 0.5, -2, 0.5], bactu: [0.5, -4.2, 0.5, 0.5] }),
    BED: () => ({ tin: [-6, 7.0, -6, 9.5, 1] }),
    EQP: () => ({ tin: [-14, 8, -6, -4], mai: [-16, 6, -6, -4], hung: [-12, 6.2, -6, -4] }),
  };
  const sitAt = (a, x, y, z, ry) => { a._sit = true; a.root.position.set(x, 0, z); a.root.rotation.y = ry; a.legs.forEach(l => l.rotation.x = -Math.PI / 2); };

  function parse(id) {
    let m = id.match(/^(CLS|COR|LIB|LBF|GRD|BED|EQP)_(WIDE2?|CU|MED|OTS|TWO|LOW|TRACK)(?:_([a-z]+))?(?:_([a-z]+))?$/);
    if (m) return { loc: m[1], cam: m[2], w1: m[3], w2: m[4] };
    m = id.match(/^INS_([a-z0-9]+)$/); if (m) return { ins: m[1] };
    return null;
  }

  // ---------- INS cards ----------
  const CARDS = {
    timetable: { title: 'THỜI KHÓA BIỂU – LỚP 8A', rows: [['Tiết', 'Thứ Năm'], ['1', 'Toán'], ['2', 'Ngữ văn'], ['3', 'Tiếng Anh'], ['4', 'Thể dục   9:35 – 10:20'], ['5', 'Vật lý']], hi: 4, rings: [{ u: 0.5, v: 0.745, r: 0.2, label: 'Lớp trống 45 phút', t0: 0.5 }] },
    hand: { custom: 'hand', rings: [{ u: 0.74, v: 0.52, r: 0.12, label: 'L trơn, không có móc', t0: 0.6 }, { u: 0.26, v: 0.52, r: 0.12, label: 'Chữ ký thật của cô Lan', t0: 1.6 }] },
    tear: { custom: 'tear', rings: [{ u: 0.3, v: 0.4, r: 0.13, label: 'Góc giấy bị xé', t0: 0.5 }, { u: 0.72, v: 0.45, r: 0.13, label: 'Khớp y như mảnh ghép', t0: 1.8 }] },
    trolleylog: { title: 'SỔ MƯỢN XE ĐẨY SÁCH', rows: [['Giờ', 'Lớp', 'Ghi chú'], ['9:38', '7C – trực thư viện', 'Ký: Minh'], ['10:05', 'Trả xe', '—'], ['', 'Tuần này: lớp 7A trực', '']], hi: 1, rings: [{ u: 0.4, v: 0.46, r: 0.16, label: '7C không trực tuần này', t0: 0.5 }] },
    tip: { custom: 'phone', msg: ['Bảng Tin Cú Đêm', 'Tin ẩn danh', 'Mình bị oan, Cú Đêm ơi.', 'Cậu giúp mình với.'] },
    hinge: { title: 'BẢN LỀ TỦ LỚP TÁM A', rows: [['Vị trí', 'Tình trạng'], ['Ốc trên – phải', 'Sáng bóng, xước mới'], ['Ổ khóa', 'Còn nguyên'], ['Đầu vít', 'Loại 3 li']], hi: 1, rings: [{ u: 0.5, v: 0.49, r: 0.17, label: 'Có người vừa vặn ốc này', t0: 0.5 }] },
    ants: { custom: 'crumbs', rings: [{ u: 0.52, v: 0.68, r: 0.16, label: 'Hàng kiến: vụn đã nằm từ sáng', t0: 0.5 }] },
    kit: { title: 'ĐỒ NGHỀ THÁM TỬ CỦA HÙNG', rows: [['Món', 'Ghi chú'], ['Kính lúp', ''], ['Thước dây', ''], ['Tua vít nhỏ', 'cỡ 3 li']], hi: 3, rings: [{ u: 0.5, v: 0.73, r: 0.17, label: 'Đúng cỡ ốc bản lề', t0: 0.6 }] },
    card33: { title: 'THIỆP KÝ TÊN LỚP TÁM A', rows: [['Chữ ký', '33'], ['Học sinh lớp', '32'], ['Chữ ký thứ 33', 'đuôi cáo']], hi: 3, rings: [{ u: 0.5, v: 0.72, r: 0.18, label: 'Thừa một chữ ký', t0: 0.5 }] },
    caopost: { custom: 'phone', msg: ['Bảng Tin Cú Đêm', 'Đăng bởi: Con Cáo', 'Chào Cú Đêm...', 'Bí mật của cậu, tôi biết rồi.'], tail: true },
    crumbs: { custom: 'crumbs', rings: [{ u: 0.52, v: 0.68, r: 0.16, label: 'Vụn bánh nằm ngoài tủ', t0: 0.5 }] },
  };
  function drawCard(spec) {
    return canvasTex(1024, 768, (g, w, h) => {
      g.fillStyle = '#F4F8FF'; g.fillRect(0, 0, w, h); g.fillStyle = '#2F5FB8'; g.fillRect(0, 0, w, 96); g.fillStyle = '#fff'; g.font = `800 48px ${FONT}`; g.textBaseline = 'middle';
      if (spec.custom === 'hand') { g.fillText('SO SÁNH CHỮ KÝ', 36, 50); g.fillStyle = '#2A3A66'; g.font = `600 34px ${FONT}`; g.fillText('Bài kiểm tra', 90, 150); g.fillText('Sổ mượn chìa', 560, 150);
        g.strokeStyle = '#1B2A5C'; g.lineWidth = 14; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); g.moveTo(190, 300); g.lineTo(190, 480); g.lineTo(300, 480); g.moveTo(190, 300); g.quadraticCurveTo(220, 270, 170, 280); g.stroke();
        g.beginPath(); g.moveTo(690, 300); g.lineTo(690, 480); g.lineTo(800, 480); g.stroke(); g.font = `italic 700 52px ${FONT}`; g.fillStyle = '#1B2A5C'; g.fillText('an', 230, 470); g.fillText('an', 730, 470); g.fillStyle = '#8FA0C8'; g.fillRect(512, 120, 4, 600); return; }
      if (spec.custom === 'tear') { g.fillText('MẢNH GIẤY BỊ XÉ', 36, 50); g.fillStyle = '#E4ECF8'; g.strokeStyle = '#2A3A66'; g.lineWidth = 6; g.beginPath(); g.moveTo(80, 160); g.lineTo(420, 160); g.lineTo(420, 600); g.lineTo(80, 600); g.lineTo(80, 300); g.lineTo(200, 160); g.closePath(); g.fill(); g.stroke(); g.fillStyle = '#C0CFE6'; g.fillRect(100, 200, 250, 10); g.fillRect(100, 240, 250, 10);
        g.fillStyle = '#E4ECF8'; g.save(); g.translate(560, 260); g.rotate(0.3); g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(160, 60, 300, 160); g.quadraticCurveTo(200, 120, 180, 220); g.quadraticCurveTo(100, 140, 0, 160); g.closePath(); g.fill(); g.strokeStyle = '#2A3A66'; g.stroke(); g.restore(); g.fillStyle = '#E55'; g.globalAlpha = 0; return; }
      if (spec.custom === 'phone') { g.fillStyle = '#1B2A5C'; g.fillRect(0, 0, w, h); g.fillStyle = '#EAF4FF'; g.fillRect(250, 30, 524, 708); g.fillStyle = '#35B6C9'; g.fillRect(250, 30, 524, 90); g.fillStyle = '#fff'; g.font = `800 36px ${FONT}`; g.fillText(spec.msg[0], 276, 76); g.fillStyle = '#6A7FA8'; g.font = `600 28px ${FONT}`; g.fillText(spec.msg[1], 276, 170);
        g.fillStyle = spec.tail ? '#2A2F5C' : '#CFE3FF'; g.beginPath(); g.roundRect(276, 210, 470, 250, 28); g.fill(); g.fillStyle = spec.tail ? '#EAF4FF' : '#1B2A5C'; g.font = `700 36px ${FONT}`; g.fillText(spec.msg[2], 306, 290); g.fillText(spec.msg[3], 306, 350);
        if (spec.tail) { g.fillStyle = '#8A7BE8'; g.beginPath(); g.moveTo(560, 560); g.quadraticCurveTo(690, 540, 720, 640); g.quadraticCurveTo(640, 610, 600, 660); g.closePath(); g.fill(); } return; }
      if (spec.custom === 'crumbs') { g.fillStyle = '#CFDAEA'; g.fillRect(0, 96, w, h); g.fillStyle = '#2F5FB8'; g.fillRect(0, 96, w, 14); g.fillStyle = '#fff'; g.fillText('DƯỚI SÀN, CẠNH TỦ', 36, 50); g.fillStyle = '#2B3550'; g.fillRect(40, 140, 220, 330); g.fillStyle = '#4B6FC8'; g.fillRect(52, 152, 196, 306); g.fillStyle = '#F2D8A8'; for (let i = 0; i < 26; i++) { g.beginPath(); g.arc(400 + (i * 97 % 420), 480 + (i * 53 % 190), 5 + (i % 4) * 2, 0, 7); g.fill(); } return; }
      g.fillText(spec.title, 36, 50); g.fillStyle = '#2A3A66'; g.font = `600 44px ${FONT}`; const rh = 96, y0 = 150;
      spec.rows.forEach((r, i) => { if (i === spec.hi) { g.fillStyle = '#CFE3FF'; g.fillRect(24, y0 + i * rh - 44, w - 48, rh - 8); g.fillStyle = '#2A3A66'; } g.font = `${i ? 600 : 800} 44px ${FONT}`; const cx = r.length > 2 ? [60, 360, 700, w] : [60, 470, w]; r.forEach((cell, k) => g.fillText(cell, cx[k], y0 + i * rh, cx[k + 1] - cx[k] - 30)); g.fillStyle = '#C0CFE6'; g.fillRect(24, y0 + i * rh + 44, w - 48, 3); g.fillStyle = '#2A3A66'; });
    });
  }
  async function envIns(kind, tod, E0) {
    const S = skyAndSun(tod); S.sun.follow(V3(0, 0, 0));
    const back = new THREE.Mesh(new THREE.PlaneGeometry(80, 60), new THREE.MeshBasicMaterial({ map: canvasTex(8, 256, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#9CB8E8'); gr.addColorStop(1, '#DDE8F8'); g.fillStyle = gr; g.fillRect(0, 0, w, h); }) })); back.position.set(0, 0, -6); scene.add(back); S.sky.visible = false;
    return { ...S, anim: (t) => { } };
  }

  function dyn(id) {
    const p = parse(id); if (!p) return null;
    if (p.ins) return insShot(p.ins);
    const kind = LOCS[p.loc], tod = p.loc === 'BED' ? 'dusk' : 'morning';
    return { dof: 0.00045, env: [kind === 'corridor' || kind === 'library' || kind === 'guard' || kind === 'bedroom' || kind === 'gym' ? 'int:' + kind : 'class', tod], fov: 40, dyn: p, async setup(E) {
      const lay = LAY[p.loc](E); const A = {}; const ids = Object.keys(lay);
      for (const k of ids) { const [x, z, tx, tz, sit] = lay[k]; const a = mk(k); const ry = face(x, z, tx, tz); if (sit) sitAt(a, x, 0, z, ry); else { a.root.position.set(x, 0, z); a.root.rotation.y = ry; } a.baseFace = (k === 'tin' && p.loc === 'CLS') ? 'deadpan' : 'neutral'; a.setFace(a.baseFace); A[k] = a; }
      const extras = p.loc === 'CLS' ? crowd(E, (() => { const out = []; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { if ((i < 2 && j === 3)) continue; out.push([E.xs[i], E.zs[j] + E.seatDz, E.xs[i], -20, 1]); } return out; })(), 21) : p.loc === 'LBF' ? crowd(E, [[12, 7, 22, 12], [12, 1, 22, 12], [10, 4, 22, 12]], 5) : p.loc === 'COR' ? crowd(E, [[28, 2, 20, 3], [31, 3, 20, 3], [-30, 2, -20, 3]], 8) : [];
      if (E.ceil && ['CLS'].includes(p.loc) && Q_top()) E.ceil.visible = false;
      if (E.trolley) { E.trolley.visible = p.loc === 'LBF'; if (p.loc === 'LBF') E.trolley.userData.cloth.visible = true; }
      const head = (a) => { const v = new THREE.Vector3(); a.head.getWorldPosition(v); return v; };
      const w1 = A[p.w1], w2 = A[p.w2]; const BD = BOUNDS[p.loc];
      // keep the camera inside the room: pull it toward the target until it fits, and widen the lens a little when pulled in
      const others = () => Object.values(A);
      const desks = false ? E.xs.flatMap(x => E.zs.map(z => [x, z + 1.0])) : [];
      const lockedDeg = {}; let shotMood = null;
      const place = (pos, tgt, fov, ignore = [], comp = null) => { const inside = (q) => Math.abs(q.x) < BD[0] && Math.abs(q.z) < BD[1] && q.y > 1.2 && q.y < BD[2];
        const clear = (q, a) => { const ax = a.root.position.x, az = a.root.position.z, dx = tgt.x - q.x, dz = tgt.z - q.z, L = dx * dx + dz * dz || 1; const u = Math.max(0, Math.min(1, ((ax - q.x) * dx + (az - q.z) * dz) / L)); return Math.hypot(q.x + dx * u - ax, q.z + dz * u - az) > ((p.cam === 'MED' || p.cam === 'CU') ? 2.5 : 1.6) || u > 0.92 || q.y > a.root.position.y + 9; };
        const OB = p.loc === 'LBF' ? [[22, 12, 4.8]] : p.loc === 'LIB' ? [[-1, -10, 3.2], [4, -10, 3.2], [9, -10, 3.2]] : p.loc === 'EQP' ? [[-6, -8, 5.6]] : [];
        const obClear = (q) => OB.every(([ox, oz, r]) => { if (Math.hypot(tgt.x - ox, tgt.z - oz) < r + 1) return Math.hypot(q.x - ox, q.z - oz) > r; const dx = tgt.x - q.x, dz = tgt.z - q.z, L = dx * dx + dz * dz || 1; const u = Math.max(0, Math.min(1, ((ox - q.x) * dx + (oz - q.z) * dz) / L)); return Math.hypot(q.x + dx * u - ox, q.z + dz * u - oz) > r || u > 0.97; });
        const free = (q) => obClear(q) && others().every(a => ignore.includes(a) || clear(q, a)) && others().every(a => ignore.includes(a) || Math.hypot(a.root.position.x - q.x, a.root.position.z - q.z) > ((p.loc === "GRD" || p.loc === "BED" || p.loc === "COR") ? 1.5 : 2.3) || q.y > a.root.position.y + 9) && !desks.some(([x, z]) => Math.abs(q.x - x) < 1.9 && Math.abs(q.z - z) < 2.9 && q.y < 4.4);
        if (p.loc === 'CLS') pos = pos.clone().setY(Math.max(pos.y, 5.4));
        const d0 = pos.clone().sub(tgt); const L0 = d0.length() || 1; let best = null;
        const kmin = Math.max(0.35, Math.min(0.8, (p.cam === "CU" ? 5.5 : 7.5) / L0));
        const tryAll = (strict) => { for (const deg of (lockedDeg[p.cam + p.loc] !== undefined ? [lockedDeg[p.cam + p.loc]] : [0, 20, -20, 40, -40, 65, -65, 90, -90, 120, -120])) { const r = deg * Math.PI / 180, cs = Math.cos(r), sn = Math.sin(r); const d = V3(d0.x * cs - d0.z * sn, d0.y, d0.x * sn + d0.z * cs);
          for (let k = 1; k >= kmin - 1e-6; k -= 0.02) { const q = tgt.clone().addScaledVector(d, k); if (inside(q) && (strict ? free(q) : (obClear(q) && others().every(a => ignore.includes(a) || clear(q, a))))) { const sc = k - Math.abs(deg) / 140; if (!best || sc > best.sc) best = { k, q, sc, deg }; break; } } } };
        tryAll(true); if (!best) tryAll(false);
        if (best && best.deg !== undefined && lockedDeg[p.cam + p.loc] === undefined) lockedDeg[p.cam + p.loc] = best.deg;   // keep the same side for the whole shot: no camera jumps
        if (!best) for (const deg of [0, 30, -30, 60, -60, 90, -90, 135, -135, 180]) { const r = deg * Math.PI / 180, cs = Math.cos(r), sn = Math.sin(r); const d = V3(d0.x * cs - d0.z * sn, d0.y, d0.x * sn + d0.z * cs); for (let k = 0.7; k > 0.12; k -= 0.05) { const q = tgt.clone().addScaledVector(d, k); if (inside(q)) { best = { k, q, sc: 0 }; break; } } if (best) break; }
        let q = best ? best.q : tgt.clone().add(V3(0, 1.5, 0)); let k = best ? best.k : 0.3; q.x = Math.max(-BD[0] + 0.8, Math.min(BD[0] - 0.8, q.x)); q.z = Math.max(-BD[1] + 0.8, Math.min(BD[1] - 0.8, q.z)); q.y = Math.max(1.5, Math.min(BD[2] - 0.5, q.y));
        // never end up inside / on top of the subject: keep a minimum lens distance
        const dmin = p.cam === "CU" ? (["GRD", "BED", "COR"].includes(p.loc) ? 6.4 : 4.8) : 6.4, cur0 = q.clone().sub(tgt); if (cur0.length() < dmin) { const q2 = tgt.clone().addScaledVector(cur0.normalize(), dmin); if (inside(q2)) q = q2; else { q = tgt.clone().add(V3(cur0.x, 0, cur0.z).normalize().multiplyScalar(dmin)); q.y = Math.max(q.y, tgt.y + 1.2); } }
        q.x = Math.max(-BD[0] + 0.8, Math.min(BD[0] - 0.8, q.x)); q.z = Math.max(-BD[1] + 0.8, Math.min(BD[1] - 0.8, q.z)); q.y = Math.max(1.5, Math.min(BD[2] - 0.5, q.y));
        camera.fov = fov * (k < 1 ? 1 + (1 - k) * 0.8 : 1);
        // composition: eyes on the upper third, and lead room on the side the subject is looking to
        if (comp) { const dist = q.distanceTo(tgt), fh = 2 * dist * Math.tan(camera.fov * Math.PI / 360); const look = tgt.clone(); look.y -= fh * comp.third;
          const view = tgt.clone().sub(q); view.y = 0; view.normalize(); const sr = V3(-view.z, 0, view.x); look.addScaledVector(sr, sr.dot(comp.fwd) * fh * comp.lead); camAt(q, look); }
        else camAt(q, tgt); };
      const preset = (name) => (p.loc === 'LBF' ? (name === 'WIDE2' ? { p: [26, 9, -9], l: [16, 4.5, 8], fov: 52 } : { p: [6, 9, -9], l: [21, 4.5, 7], fov: 52 }) : null) || (E.cams && (E.cams[name.toLowerCase()] || (name === 'WIDE2' && E.cams.wide && { ...E.cams.wide, p: [-E.cams.wide.p[0], E.cams.wide.p[1], E.cams.wide.p[2]] }))) || (p.loc === 'CLS' ? (name === 'WIDE2' ? { p: [-17, 9.2, -11.5], l: [3, 3.2, 8], fov: 60 } : { p: [17, 9, 13.2], l: [-2, 3.4, -6.5], fov: 62 }) : null);
      const SEATED = (a) => !!a._sit;
      const mvs = (MOVES[p.loc] || []).map(m => ({ ...m, a: A[m.who] })).filter(m => m.a);
      const lineT = (i) => { const L = c.spkLines().find(l => l.line === i); return L ? L.s : 0; };
      const wrap = (x) => Math.atan2(Math.sin(x), Math.cos(x));
      return (t) => {
        const T = t + c.capT0(); const cur = speakerAt(t); const sid = cur ? SPK2ID[cur.spk] : null; const lineK = cur ? T - cur.s : 0;
        // scripted movement (walking in / out), derived from film time so cuts stay continuous
        const moving = new Set();
        for (const m of mvs) { const t0 = lineT(m.line) + (m.delay || 0), u = (T - t0) / m.dur; const q = Math.min(1, Math.max(0, u)); const sm = q * q * (3 - 2 * q) * 0 + q;
          const x = lerp(m.from[0], m.to[0], sm), z = lerp(m.from[1], m.to[1], sm); m.a.root.position.set(x, 0, z);
          if (u > 0 && u < 1) { moving.add(m.who); m.a.root.rotation.y = Math.atan2(m.to[0] - m.from[0], m.to[1] - m.from[1]); m.a._walk = T * 9; } else if (u >= 1) m.a.root.rotation.y = m.ry ?? m.a.root.rotation.y; else m.a.root.rotation.y = m.a._ry0 ?? m.a.root.rotation.y; }
        for (const [k, a] of Object.entries(A)) { const on = sid === k, seated = SEATED(a); if (a._ry0 === undefined) a._ry0 = a.root.rotation.y;
          const ex = on ? (cur.expr || 'neutral') : a.baseFace; const mv = on ? c.mouthAt(cur.line, T) : -1; const mk = ex + '#' + mv; if (a._ex !== mk) { a.setFace(ex, mv); a._ex = mk; }
          let o = { ...ACT.idle(T, 0, a.cfg.ph) }; const gx = on ? gestureFor(cur.expr, cur.act, cur.line, seated) : (seated ? 'desk' : 'idle'); const kk = on ? lineK : 0; o = { ...o, ...ACT[gx](T, kk, a.cfg.ph + cur?.line || 0) };
          if (moving.has(k)) o = { walk: 1, phase: a._walk, armL: 0, armR: 0 };
          // gaze: listeners look at the speaker; the speaker nods a little
          const tgt = (!on && sid && A[sid] && SPK_LOOK.has(cur.spk)) ? A[sid] : null;
          if (tgt && !moving.has(k)) { const dx = tgt.root.position.x - a.root.position.x, dz = tgt.root.position.z - a.root.position.z; const hy = Math.max(-1, Math.min(1, wrap(Math.atan2(dx, dz) - a.root.rotation.y))); o.headY = (o.headY || 0) * 0.3 + hy * 0.85; }
          if (on) { o.headX = (o.headX || 0) + 0.06 * Math.sin(T * 9 + 1); o.headY = (o.headY || 0) + 0.08 * Math.sin(T * 3.3); }
          if (p.cam === 'CU') for (const kk of ['armL', 'armR']) if (o[kk] < 0) o[kk] *= 0.3;   // keep hands out of the lens on close-ups
          a.pose({ breathe: Math.sin(T * 2 * a.cfg.sp + a.cfg.ph), ...o }); if (seated) a.legs.forEach(l => l.rotation.x = -Math.PI / 2); }
        // keep standing named actors from interpenetrating: push overlapping pairs apart (from their fixed base positions, so it never accumulates)
        { const free = Object.entries(A).filter(([k, a]) => !a._sit && !mvs.some(m => m.who === k)); free.forEach(([k, a]) => { if (!a._base) a._base = [a.root.position.x, a.root.position.z]; });
          for (const [k, a] of free) { let px = 0, pz = 0; for (const [k2, b] of free) { if (a === b) continue; const dx = a._base[0] - b._base[0], dz = a._base[1] - b._base[1], d = Math.hypot(dx, dz) || 0.01; if (d < 3.6) { const f = (3.6 - d) / 2; px += dx / d * f; pz += dz / d * f; } } a.root.position.x = a._base[0] + px; a.root.position.z = a._base[1] + pz; } }
        // extras react to the scene: mood from the current line's expression, personal blink rhythm, mouth moves on crowd lines
        const MOOD = { scared: 'scared', surprised: 'surprised', shout: 'surprised', awe: 'awe', cry: 'sad', sad: 'sad', happy: 'happy', smirk: 'happy', suspicious: 'suspicious', thinking: 'thinking', determined: 'determined', embarrassed: 'embarrassed', angry: 'angry', cunning: 'suspicious', wink: 'happy' };
        const mood = (cur && MOOD[cur.expr]) || null, crowdLine = cur && cur.spk === 'Cả lớp';
        extras.forEach((a, i) => { const ph = (T * 0.9 + i * 1.7) % 4.2, blink = ph > 4.08, base = ['neutral', 'happy', 'neutral', 'thinking'][i % 4];
          const ex = blink ? 'shut' : (mood && (i + Math.floor(T / 5)) % 3 !== 0 ? mood : base);
          const mv = crowdLine ? [2, 3, 1, 4][Math.floor(T * 7 + i) % 4] : -1, key = ex + '#' + mv; if (a._fk !== key) { a._fk = key; a.setFace(ex, mv); } });
        extras.forEach((a, i) => { idle(a, T + i); if (SEATED(a)) a.legs.forEach(l => l.rotation.x = -Math.PI / 2); });
        const k = Math.min(1, t / 5), kp = Math.min(1, t / 4); camera.fov = 40;
        if (p.cam === 'WIDE' || p.cam === 'WIDE2') { const c = preset(p.cam); const q = c.p; const e = k * k * (3 - 2 * k); camera.fov = (c.fov || 52) * 0.9; camAt(V3(lerp(q[0], q[0] * 0.95, e), q[1], lerp(q[2], q[2] * 0.95, e)), V3(...c.l)); }
        else if (w1) { const h = head(w1); const fwd = V3(Math.sin(w1.root.rotation.y), 0, Math.cos(w1.root.rotation.y)); const right = V3(fwd.z, 0, -fwd.x);
          if (p.cam === 'CU' || p.cam === 'MED' || p.cam === 'LOW') {
            const RS = { GRD: 0.6, COR: 0.75, BED: 0.65 }[p.loc] || 1, cu = p.cam === 'CU';
            // fixed screen side per character (180-degree rule): the same person is always filmed from the same side
            const sd = ({ tin: 1, bo: -1, mai: -1, hung: 1, thuthu: -1, colan: 1, bactu: -1, cao: 1 })[p.w1] || 1;
            // angle by intent: tense lines get a low, long lens; thoughtful or sad ones a slightly high angle; otherwise a 3/4 at eye level
            const ex = (cur && SPK2ID[cur.spk] === p.w1 && cur.expr) || 'neutral';
            const tense = ['angry', 'suspicious', 'determined', 'shout', 'cunning', 'smirk'].includes(ex), soft = ['sad', 'cry', 'thinking', 'embarrassed', 'scared'].includes(ex);
            if (!shotMood) shotMood = { tense: p.cam === 'LOW' || tense, soft };   // decided once per shot, never changes mid-shot
            const u = Math.min(1, t / 5), ease = u * u * (3 - 2 * u);
            const d = (cu ? lerp(10.2, 9.0, ease) : lerp(15.5, 13.6, ease)) * RS; const fv = cu ? (shotMood.tense ? 23 : 26) : (shotMood.tense ? 28 : 31);
            const ang = cu ? 0.5 : 0.68;   // radians off the face: a true three-quarter view
            const dir = fwd.clone().multiplyScalar(Math.cos(ang)).addScaledVector(right, sd * Math.sin(ang));
            const pos = p.loc === 'LBF' ? h.clone().addScaledVector(right, -d * 0.85).addScaledVector(fwd, d * 0.35) : h.clone().addScaledVector(dir, d);
            pos.y += shotMood.tense ? -1.3 : shotMood.soft ? 1.1 : 0.15;
            camera.fov = fv; place(pos, h.clone().add(V3(0, -0.1, 0)), fv, [w1], { third: cu ? 0.13 : 0.17, lead: cu ? 0.1 : 0.07, fwd }); }
          else if (p.cam === 'TRACK') { const a = 0.55 + t * 0.07, sd = p.w1 === 'bo' || p.w1 === 'mai' ? -1 : 1; const pos = h.clone().add(V3(Math.sin(sd * a + w1.root.rotation.y) * 12, 0.2, Math.cos(sd * a + w1.root.rotation.y) * 12)); camera.fov = 30; place(pos, h, 30, [w1], { third: 0.15, lead: 0.07, fwd }); }
          else if ((p.cam === 'OTS' || p.cam === 'TWO') && w2) { const h2 = head(w2); const dir = h.clone().sub(h2); dir.y = 0; dir.normalize(); const rt = V3(dir.z, 0, -dir.x);
            if (p.cam === 'OTS') { const pos = h2.clone().addScaledVector(dir, -5.2).addScaledVector(rt, 2.7); pos.y += 0.5; place(pos, h.clone().add(V3(0, -0.2, 0)), 28, [w1, w2], { third: 0.14, lead: 0.05, fwd }); }
            else { const mid = h.clone().add(h2).multiplyScalar(0.5); const dist = lerp(16, 12, kp) * ({ GRD: 0.6, COR: 0.7, BED: 0.6 }[p.loc] || 1); const pos = p.loc === 'COR' ? mid.clone().add(V3(-9, 0.8, 5.5)) : mid.clone().addScaledVector(rt, dist); pos.y += 0.6; place(pos, mid, 36, [w1, w2]); } }
        }
        // declutter: hide background extras that stand between the lens and the subject (no popping on named actors)
        if (extras.length && p.cam !== 'WIDE' && p.cam !== 'WIDE2' && w1) { const cp = camera.position, tp = head(w1), dx = tp.x - cp.x, dz = tp.z - cp.z, L = dx * dx + dz * dz || 1;
          for (const e of extras) { const ex = e.root.position.x, ez = e.root.position.z; const u = ((ex - cp.x) * dx + (ez - cp.z) * dz) / L; const lat = Math.hypot(cp.x + dx * u - ex, cp.z + dz * u - ez); e.root.visible = (t < 0.04 || e.root.visible) && !(u > -0.1 && u < 1.05 && lat < 3.2) && Math.hypot(ex - cp.x, ez - cp.z) > 2.5; } }
        if (E.deskGroups && p.cam !== 'WIDE' && p.cam !== 'WIDE2' && w1) { const cp = camera.position, tp = head(w1), dx = tp.x - cp.x, dz = tp.z - cp.z, L = dx * dx + dz * dz || 1; const named = Object.values(A);
          for (const g of E.deskGroups) { const gx = g.position.x, gz = g.position.z; const own = named.some(a => Math.abs(a.root.position.x - gx) < 1.5 && Math.abs(a.root.position.z - (gz + E.seatDz)) < 2); const u = ((gx - cp.x) * dx + (gz - cp.z) * dz) / L; const lat = Math.hypot(cp.x + dx * u - gx, cp.z + dz * u - gz); g.visible = own || (t < 0.04 || g.visible) && !((u > -0.1 && u < 1.0 && lat < 2.0 && cp.y < 9) || Math.hypot(gx - cp.x, gz + 1 - cp.z) < 3.4)   ; } }
        if (E.trolley && p.loc === 'LBF' && p.cam !== 'WIDE' && p.cam !== 'WIDE2' && Math.hypot(camera.position.x - 22, camera.position.z - 12) < 15) E.trolley.visible = false;   // cloth never fills the lens in close shots
        // handheld feel + focus on the subject (shallow depth of field for close shots)
        if (p.cam !== 'WIDE' && p.cam !== 'WIDE2') { const sw = 0   /* handheld sway off: it made thin lines shimmer */ * 0.035 * (p.cam === 'CU' ? 1 : 0.6); camera.position.x += Math.sin(T * 1.3) * sw; camera.position.y += Math.sin(T * 1.7 + 1) * sw; camera.updateMatrixWorld(); }
        const pst = c.getPost(); if (pst && pst.bokeh && (w1 || p.cam === 'WIDE')) { const f = (w1 ? head(w1) : V3(0, 5, 0)).distanceTo(camera.position); pst.bokeh.uniforms['focus'].value = f; }
        // manga marks on strong expressions (first 1.1 s of the line)
        if (cur && sid && A[sid] && MARK[cur.expr] && (t + c.capT0()) - cur.s < 1.1 && p.cam !== 'WIDE' && p.cam !== 'WIDE2') { const h = head(A[sid]).clone().add(V3(0.4, 2.0, 0)); h.project(camera); const ph = Math.min(1, ((t + c.capT0()) - cur.s) / 0.15);
          if (h.z < 1) c.setFx([{ type: 'mark', t0: -1, t1: 1e9, x: (h.x + 1) / 2, y: (1 - h.y) / 2, text: MARK[cur.expr], size: 0.1 * ph }]); else c.setFx(null); } else c.setFx(null);
      };
    } };
  }
  const Q_top = () => false;

  function insShot(name) {
    if (name === 'keylog') return { env: ['int:guard', 'morning'], fov: 34, async setup(E) { const cc = E.cams.log; return (t) => { const k = Math.min(1, t / 4); camera.fov = lerp(40, 28, k); camAt(V3(lerp(cc.p[0] + 1, cc.p[0], k), lerp(cc.p[1] + 2, cc.p[1], k), cc.p[2]), V3(...cc.l)); c.setFx([{ type: 'clue', t0: 0.8, t1: 5, x: 0.5, y: 0.62, r: 0.1, label: 'Cô Lan, 9:40?' }, { type: 'sparkle', t0: 0.8, t1: 5, x: 0.5, y: 0.6 }]); }; } };
    if (name === 'meeting') return { env: ['int:corridor', 'morning'], fov: 36, async setup(E) { const cc = E.cams.board; return (t) => { const k = Math.min(1, t / 4); camera.fov = lerp(68, 58, k); camAt(V3(...cc.p), V3(...cc.l)); c.setFx([{ type: 'clue', t0: 0.6, t1: 5, x: 0.5, y: 0.5, r: 0.12, label: 'Cô Lan đang họp, lầu ba' }]); }; } };
    if (name === 'gift' || name === 'foxtail') return { env: ['ins', 'noon'], fov: 30, async setup(E) { const g = new THREE.Group(); scene.add(g);
      if (name === 'gift') { const bx = new THREE.Mesh(new THREE.BoxGeometry(4, 2.6, 4), new THREE.MeshStandardMaterial({ color: '#2F6BD8' })); bx.position.y = 1.3; const lid = new THREE.Mesh(new THREE.BoxGeometry(4.3, 0.7, 4.3), new THREE.MeshStandardMaterial({ color: '#4C7DE0' })); lid.position.y = 2.95; g.add(bx, lid);
        const rb = new THREE.MeshStandardMaterial({ color: '#FFFFFF' }); for (const [sx, sz] of [[4.4, 0.7], [0.7, 4.4]]) { const r = new THREE.Mesh(new THREE.BoxGeometry(sx, 2.7, sz), rb); r.position.y = 1.35; g.add(r); } for (const s of [-1, 1]) { const lp = new THREE.Mesh(new THREE.TorusGeometry(0.9, 0.34, 10, 24), rb); lp.position.set(s * 0.95, 3.7, 0); lp.rotation.y = Math.PI / 2 * 0 ; lp.rotation.z = s * 0.4; g.add(lp); } const kn = new THREE.Mesh(new THREE.SphereGeometry(0.45, 12, 10), rb); kn.position.y = 3.6; g.add(kn); }
      else { const cl = new THREE.Mesh(new RoundedPlane(), new THREE.MeshStandardMaterial({ color: '#8A7BE8', side: THREE.DoubleSide })); cl.position.y = 0.15; g.add(cl); const bg = new THREE.Mesh(new THREE.BoxGeometry(9, 0.3, 6), new THREE.MeshStandardMaterial({ color: '#D7E3F4' })); bg.position.y = -0.15; g.add(bg); }
      return (t) => { g.rotation.y = t * 0.6; camera.fov = 30; camAt(V3(0, lerp(5.5, 4.5, Math.min(1, t / 4)), lerp(13, 10, Math.min(1, t / 4))), V3(0, 1.6, 0)); c.setFx(name === 'foxtail' ? [{ type: 'burst', t0: 0.3, t1: 1.1, x: 0.5, y: 0.35, text: '!', size: 0.2 }] : [{ type: 'sparkle', t0: 0, t1: 9, x: 0.5, y: 0.45 }]); }; } };
    const spec = CARDS[name]; if (!spec) return null;
    return { env: ['ins', 'noon'], fov: 28, async setup(E) { const tex = drawCard(spec); const card = new THREE.Mesh(new THREE.PlaneGeometry(12, 9), new THREE.MeshBasicMaterial({ map: tex, color: '#D4D8E0' })); card.position.set(0, 0, 0); card.rotation.x = -0.1; scene.add(card);
      const edge = new THREE.Mesh(new THREE.BoxGeometry(12.3, 9.3, 0.2), new THREE.MeshStandardMaterial({ color: '#2A3A66' })); edge.position.z = -0.14; edge.rotation.x = -0.1; scene.add(edge);
      return (t) => { const k = Math.min(1, t / 5); camera.fov = 30; camAt(V3(lerp(-1.5, 0.5, k), lerp(1.2, 0.2, k), lerp(26, 19, k)), V3(0, 0, 0));
        const fx = []; for (const r of (spec.rows ? [] : spec.rings || [])) fx.push({ type: 'clue', t0: r.t0, t1: 99, x: 0.5 + (r.u - 0.5) * 0.9, y: 0.5 + (r.v - 0.5) * 0.9, r: r.r * 0.8, label: r.label }); if ((spec.rings || []).length && !spec.rows) fx.push({ type: 'sparkle', t0: 0.6, t1: 99, x: 0.5, y: 0.5, spread: 0.7 }); c.setFx(fx); }; } };
  }
  function RoundedPlane() { const s = new THREE.Shape(); s.moveTo(-4, 0); s.quadraticCurveTo(0, 3.5, 4, 0.6); s.quadraticCurveTo(1.5, -0.4, 0.3, -2.4); s.quadraticCurveTo(-1.5, -0.4, -4, 0); const g = new THREE.ShapeGeometry(s); g.rotateX(-Math.PI / 2); return g; }
  return { dyn, envInterior, envIns };
}
