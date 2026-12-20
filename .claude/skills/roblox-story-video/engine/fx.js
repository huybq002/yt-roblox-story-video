// Manga / anime overlay effects drawn on a 2D canvas above the 3D frame (cool palette: navy ink + white).
// Usage in a shot: fx: [{ type:'speed', t0:0.5, t1:1.5 }, ...]  ->  Fx.render(list, t)
// types: speed (radial speed lines), focus (converging "aha" lines), burst (impact starburst + word), tone (halftone corner),
//        mark ('!' or '?' above a point), sweat (drop), sparkle, clue (hand-drawn circle + label), dark (dramatic shade + vertical hatch), zoomblur
const cv = document.createElement('canvas'); cv.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:1';
document.body.appendChild(cv); const g = cv.getContext('2d');
const INK = '#1B2A5C', ICE = '#EAF4FF', ACC = '#35B6C9', FONT = "'Be Vietnam Pro',system-ui,sans-serif";
const ease = (x) => 1 - Math.pow(1 - Math.min(1, Math.max(0, x)), 3);
const hash = (n) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
function fit() { const d = window.devicePixelRatio || 1, w = innerWidth, h = innerHeight; if (cv.width !== w * d) { cv.width = w * d; cv.height = h * d; } g.setTransform(d, 0, 0, d, 0, 0); return [w, h]; }
const P = (o, W, H) => [(o.x ?? 0.5) * W, (o.y ?? 0.5) * H];

function rays(W, H, { cx, cy, n, inner, color, seed, wmin, wmax, outer }) {
  g.fillStyle = color; const R = outer || Math.hypot(W, H);
  for (let i = 0; i < n; i++) { const a = (i + hash(i + seed) * 0.8) / n * Math.PI * 2, w = wmin + hash(i * 3 + seed) * (wmax - wmin), r0 = inner * (0.8 + hash(i * 5 + seed) * 0.6);
    g.beginPath(); g.moveTo(cx + Math.cos(a - w) * R, cy + Math.sin(a - w) * R); g.lineTo(cx + Math.cos(a + w) * R, cy + Math.sin(a + w) * R); g.lineTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0); g.closePath(); g.fill(); }
}
const T = {
  speed(e, W, H, k, t) { const f = Math.floor(t * 18); g.globalAlpha = 0.85 * Math.min(1, k * 6, (1 - k) * 6 + 0.2); const [cx, cy] = P(e, W, H); rays(W, H, { cx, cy, n: 70, inner: Math.min(W, H) * 0.42, color: INK, seed: f * 13, wmin: 0.004, wmax: 0.016 }); g.globalAlpha = 1; },
  focus(e, W, H, k, t) { const [cx, cy] = P(e, W, H), f = Math.floor(t * 20); g.globalAlpha = 0.9 * Math.min(1, k * 5); rays(W, H, { cx, cy, n: 90, inner: Math.min(W, H) * (0.3 + 0.1 * Math.sin(t * 30)), color: ICE, seed: f * 7, wmin: 0.002, wmax: 0.01 }); g.globalAlpha = 1; },
  burst(e, W, H, k) { const [cx, cy] = P(e, W, H), s = (e.size || 0.28) * Math.min(W, H) * (0.6 + 0.4 * ease(k * 4)), n = 18; const a0 = hash(e.t0 * 9) * 6; g.save(); g.translate(cx, cy); g.rotate(a0 * 0.05);
    g.beginPath(); for (let i = 0; i < n * 2; i++) { const a = i / (n * 2) * Math.PI * 2, r = i % 2 ? s * 0.62 : s * (0.95 + hash(i + e.t0 * 5) * 0.35); g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.closePath();
    g.fillStyle = INK; g.lineWidth = s * 0.07; g.strokeStyle = INK; g.save(); g.translate(s * 0.05, s * 0.05); g.fill(); g.restore(); g.fillStyle = ICE; g.strokeStyle = INK; g.fill(); g.stroke();
    if (e.text) { g.rotate(-0.12); g.font = `900 ${s * 0.42}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = s * 0.1; g.strokeStyle = ICE; g.strokeText(e.text, 0, 0); g.fillStyle = e.color || '#2F6BD8'; g.fillText(e.text, 0, 0); } g.restore(); },
  tone(e, W, H, k) { const step = e.step || 16, c = P(e, W, H), rad = (e.r || 0.55) * Math.min(W, H); g.fillStyle = INK; g.globalAlpha = 0.55 * Math.min(1, k * 5);
    for (let y = 0; y < H + step; y += step) for (let x = ((y / step) % 2) * step / 2; x < W + step; x += step) { const d = Math.hypot(x - c[0], y - c[1]) / rad; if (d < 1) continue; const r = Math.min(step * 0.5, (d - 1) * step * 0.9); if (r > 0.4) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); } } g.globalAlpha = 1; },
  mark(e, W, H, k) { const [x, y] = P(e, W, H), s = (e.size || 0.14) * Math.min(W, H), pop = ease(k * 5) * (1 + 0.12 * Math.sin(k * 20)); g.save(); g.translate(x, y - (1 - ease(k * 5)) * s * 0.3); g.scale(pop, pop); g.font = `900 ${s}px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
    g.lineWidth = s * 0.28; g.strokeStyle = INK; g.strokeText(e.text || '!', 0, 0); g.fillStyle = e.color || '#7CC8FF'; g.fillText(e.text || '!', 0, 0); g.restore(); },
  sweat(e, W, H, k) { const [x, y] = P(e, W, H), s = (e.size || 0.05) * Math.min(W, H), dy = k * s * 1.2; g.save(); g.translate(x, y + dy); g.globalAlpha = Math.min(1, (1 - k) * 3);
    g.beginPath(); g.moveTo(0, -s); g.bezierCurveTo(s * 0.9, 0, s * 0.7, s * 0.9, 0, s * 0.9); g.bezierCurveTo(-s * 0.7, s * 0.9, -s * 0.9, 0, 0, -s); g.fillStyle = '#9FD8FF'; g.fill(); g.lineWidth = s * 0.16; g.strokeStyle = INK; g.stroke(); g.fillStyle = '#fff'; g.beginPath(); g.arc(-s * 0.25, s * 0.15, s * 0.14, 0, 7); g.fill(); g.restore(); },
  sparkle(e, W, H, k, t) { const n = e.n || 8; for (let i = 0; i < n; i++) { const x = (e.x ?? 0.5) * W + (hash(i + 1) - 0.5) * (e.spread || 0.5) * W, y = (e.y ?? 0.5) * H + (hash(i + 9) - 0.5) * (e.spread || 0.5) * H * 0.7, ph = (t * 1.6 + hash(i + 3) * 3) % 1, s = (0.012 + hash(i + 5) * 0.022) * Math.min(W, H) * Math.sin(ph * Math.PI); if (s <= 0) continue;
    g.save(); g.translate(x, y); g.beginPath(); for (let q = 0; q < 8; q++) { const a = q * Math.PI / 4, r = q % 2 ? s * 0.28 : s; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.closePath(); g.fillStyle = '#fff'; g.fill(); g.lineWidth = 2; g.strokeStyle = ACC; g.stroke(); g.restore(); } },
  clue(e, W, H, k) { const [x, y] = P(e, W, H), r = (e.r || 0.1) * Math.min(W, H), p = ease(k * 3); g.save(); g.lineCap = 'round'; g.lineWidth = Math.max(5, r * 0.08);
    for (const [col, off] of [[INK, 4], [e.color || ACC, 0]]) { g.strokeStyle = col; g.beginPath(); const steps = 60, end = Math.floor(steps * p * 1.08); for (let i = 0; i <= end; i++) { const a = -1.2 + i / steps * Math.PI * 2, rr = r * (1 + 0.06 * Math.sin(a * 2 + 1) + (i / steps) * 0.08); const px = x + Math.cos(a) * rr * 1.15 + off, py = y + Math.sin(a) * rr + off; i ? g.lineTo(px, py) : g.moveTo(px, py); } g.stroke(); }
    if (e.label && p > 0.7) { const a = ease((p - 0.7) / 0.3), fs = r * 0.42; g.globalAlpha = a; g.font = `800 ${fs}px ${FONT}`; g.textAlign = 'left'; g.textBaseline = 'middle'; const w = g.measureText(e.label).width, bx = x + r * 1.1, by = y - r * 1.3;
      g.fillStyle = INK; g.fillRect(bx - 12 + 5, by - fs * 0.75 + 5, w + 24, fs * 1.5); g.fillStyle = ICE; g.fillRect(bx - 12, by - fs * 0.75, w + 24, fs * 1.5); g.fillStyle = INK; g.fillText(e.label, bx, by); g.strokeStyle = INK; g.beginPath(); g.moveTo(bx - 12, by + fs * 0.75); g.lineTo(x + r * 0.7, y - r * 0.7); g.stroke(); } g.restore(); },
  dark(e, W, H, k) { const a = Math.min(1, k * 6, (1 - k) * 6 + 0.3); const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, `rgba(20,30,80,${0.7 * a})`); gr.addColorStop(0.55, `rgba(20,30,80,${0.15 * a})`); gr.addColorStop(1, `rgba(20,30,80,${0.5 * a})`); g.fillStyle = gr; g.fillRect(0, 0, W, H);
    g.strokeStyle = `rgba(10,16,50,${0.5 * a})`; g.lineWidth = 3; for (let x = 0; x < W; x += 26) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H * (0.3 + 0.25 * hash(x))); g.stroke(); } },
};
export function render(list, t) {
  const [W, H] = fit(); g.clearRect(0, 0, W, H); if (!list) return;
  for (const e of list) { if (t < e.t0 || t > e.t1) continue; const k = (t - e.t0) / Math.max(0.001, e.t1 - e.t0); T[e.type]?.(e, W, H, k, t); }
}
