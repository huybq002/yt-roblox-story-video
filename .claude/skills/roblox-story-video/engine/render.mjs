// Render one shot of a project with headless Chrome.
// node render.mjs <SHOT> still|clip proj=<project dir> page=film|scene [t=1.2] [t0=12.3] [dur=3] [fps=30] [sub=2] [tod=noon] [look=anime|classic] out=<path rel. to proj>
// look: also settable with env LOOK=anime (default classic). pal=clear|soft|cream (env PAL) picks the anime palette (default clear).
// Files are served from the project dir first (cast.json, film_words.json), then from this engine dir.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import puppeteer from 'puppeteer-core';

const ENGINE = path.dirname(new URL(import.meta.url).pathname);
const [shot = 'A', mode = 'still', ...rest] = process.argv.slice(2);
const o = Object.fromEntries(rest.map(s => { const i = s.indexOf('='); return [s.slice(0, i), s.slice(i + 1)]; }));
const PROJ = path.resolve(o.proj || '.');
const W = +(o.w || 1920), H = +(o.h || 1080);
const types = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json' };
const server = http.createServer((req, res) => {
  const rel = decodeURIComponent(req.url.split('?')[0]);
  for (const base of [PROJ, ENGINE]) {
    const p = path.join(base, rel);
    if (p.startsWith(base) && fs.existsSync(p) && fs.statSync(p).isFile()) { res.writeHead(200, { 'Content-Type': types[path.extname(p)] || 'application/octet-stream' }); return fs.createReadStream(p).pipe(res); }
  }
  res.writeHead(404); res.end();
});
await new Promise(r => server.listen(0, r));
const browser = await puppeteer.launch({
  executablePath: process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: 'new',
  // macOS: Metal GPU. Linux (cloud): software GL via SwiftShader, sandbox off (runs as root in a container). Extra flags: CHROME_ARGS="--a --b".
  args: [...(process.platform === 'darwin' ? ['--use-angle=metal', '--enable-gpu'] : ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-webgl']),
    '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader', `--window-size=${W},${H}`, ...(process.env.CHROME_ARGS ? process.env.CHROME_ARGS.split(' ') : [])],
});
const page = await browser.newPage();
page.on('pageerror', e => console.log('[pageerror]', e.message));
await page.setViewport({ width: W, height: H, deviceScaleFactor: 1 });
const q = new URLSearchParams({ shot, ...(o.t0 ? { t0: o.t0 } : {}), ...(o.caps ? { caps: o.caps } : {}), ...(o.tod ? { tod: o.tod } : {}), ...(o.pr ? { pr: o.pr } : {}), ...(o.ao ? { ao: o.ao } : {}),  ...(o.msaa ? { msaa: o.msaa } : {}), ...(o.e ? { e: o.e } : {}), ...(o.who ? { who: o.who } : {}), ...((o.look || process.env.LOOK) ? { look: o.look || process.env.LOOK } : {}), ...((o.pal || process.env.PAL) ? { pal: o.pal || process.env.PAL } : {}) });
await page.goto(`http://localhost:${server.address().port}/${o.page || 'film'}.html?${q}`, { waitUntil: 'load' });
await page.waitForFunction('window.ready === true', { timeout: 180000 });
const shoot = async (t, file) => { await page.evaluate(t => window.renderAt(t), t); if (process.env.DBG) console.log("DBG", JSON.stringify(await page.evaluate(() => window.__dbg))); await page.screenshot({ path: file, type: 'jpeg', quality: 93 }); };
const out = path.join(PROJ, o.out || `out/${shot}`);
if (mode === 'still') { fs.mkdirSync(path.dirname(out), { recursive: true }); await shoot(+(o.t || 0), out); }
else {
  const dur = +(o.dur || 3), fps = +(o.fps || 30), sub = +(o.sub || 1);
  fs.rmSync(out, { recursive: true, force: true }); fs.mkdirSync(out, { recursive: true });
  const n = Math.round(dur * fps * sub);
  for (let i = 0; i < n; i++) await shoot(i / (fps * sub), path.join(out, `f_${String(i).padStart(5, '0')}.jpg`));
  console.log(`done ${shot} ${n} frames`);
}
await browser.close(); server.close();
