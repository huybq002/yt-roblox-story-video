"""Procedural music beds + SFX for the series (no downloads, no licences): writes <cache>/sfx/<key>.mp3 for mix.py.
usage: python synth_audio.py [outdir]     keys: m_mystery m_tension m_resolve  whoosh hit sting ding bell phone heartbeat footsteps page knock murmur room
All sounds are original synthesis (additive/FM pads, filtered noise)."""
import sys, os, subprocess, numpy as np
SR = 44100; OUT = sys.argv[1] if len(sys.argv) > 1 else os.path.expanduser('~/.cache/roblox-story-video/sfx')
import imageio_ffmpeg; FF = imageio_ffmpeg.get_ffmpeg_exe(); os.makedirs(OUT, exist_ok=True)
rng = np.random.default_rng(7)
t_ = lambda d: np.arange(int(d * SR)) / SR
def env(n, a=0.01, r=0.2): e = np.ones(n); na, nr = int(a * SR), int(r * SR); e[:na] = np.linspace(0, 1, max(na, 1)); e[-nr:] = np.linspace(1, 0, max(nr, 1)) if nr else e[-nr:]; return e
def lp(x, fc):   # one-pole low-pass
    a = np.exp(-2 * np.pi * fc / SR); y = np.empty_like(x); s = 0.0
    for i in range(len(x)): s = (1 - a) * x[i] + a * s; y[i] = s
    return y
def lp_fast(x, fc):
    from numpy.fft import rfft, irfft; X = rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR); X *= 1 / (1 + (f / fc) ** 4); return irfft(X, len(x))
def hp_fast(x, fc):
    from numpy.fft import rfft, irfft; X = rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR); X *= (f / fc) ** 2 / (1 + (f / fc) ** 2); return irfft(X, len(x))
def tone(f, d, harm=(1, .4, .2), a=0.02, r=0.3, vib=0.0):
    t = t_(d); ph = 2 * np.pi * f * t + (vib * np.sin(2 * np.pi * 5 * t) if vib else 0); y = sum(h * np.sin(ph * (k + 1)) for k, h in enumerate(harm)); return y * env(len(t), a, r)
def midi(m): return 440 * 2 ** ((m - 69) / 12)
def save(key, y, peak=0.8):
    y = np.asarray(y, dtype=float); y = y / (np.abs(y).max() + 1e-9) * peak
    if y.ndim == 1: y = np.stack([y, y], 1)
    raw = (y * 32767).astype('<i2').tobytes(); p = subprocess.run([FF, '-y', '-loglevel', 'error', '-f', 's16le', '-ar', str(SR), '-ac', '2', '-i', '-', '-b:a', '160k', os.path.join(OUT, key + '.mp3')], input=raw, capture_output=True)
    print(key, len(y) / SR, 's', 'ok' if p.returncode == 0 else p.stderr[-200:])
def place(buf, snd, at, g=1.0):
    i = int(at * SR); n = min(len(snd), len(buf) - i)
    if n > 0: buf[i:i + n] += snd[:n] * g
def reverb(x, wet=0.25):
    out = x.copy()
    for d, g in [(0.037, .5), (0.071, .4), (0.113, .3), (0.171, .22)]: k = int(d * SR); out[k:] += x[:-k] * g * wet * 2
    return out
# ---- music: 168 s, 4 bars of chords repeating (loop-safe length), tempo 84 (mystery) / 92 (tension) / 76 (resolve)
def bed(kind, dur=170):
    n = int(dur * SR); L = np.zeros(n); R = np.zeros(n)
    if kind == 'mystery': bpm, prog, scale = 84, [[57, 60, 64], [53, 57, 60], [48, 52, 55], [55, 59, 62]], [69, 72, 74, 76, 79]
    elif kind == 'tension': bpm, prog, scale = 92, [[45, 48, 52], [46, 50, 53], [45, 48, 52], [44, 47, 51]], [69, 71, 72, 75]
    else: bpm, prog, scale = 76, [[48, 52, 55], [53, 57, 60], [55, 59, 62], [48, 52, 55]], [72, 76, 79, 81, 84]
    beat = 60 / bpm; bar = 4 * beat; nb = int(dur / bar) + 1
    for b in range(nb):
        ch = prog[b % 4]; at = b * bar
        for k, m in enumerate(ch):   # soft pad (detuned pair)
            pad = tone(midi(m - 12), bar + 0.8, (1, .35, .12), a=0.5, r=0.9, vib=0.0) * 0.5 + tone(midi(m - 12) * 1.004, bar + 0.8, (1, .3), a=0.5, r=0.9) * 0.4
            place(L, pad, at, 0.16 + 0.03 * k); place(R, pad, at, 0.16 + 0.03 * (2 - k))
        bass = tone(midi(ch[0] - 24), bar, (1, .5, .2), a=0.03, r=0.5); place(L, bass, at, 0.32); place(R, bass, at, 0.32)
        if kind == 'tension':
            for q in range(8): h = tone(midi(ch[0] - 12), beat * .45, (1, .6), a=0.005, r=0.2) * (0.5 if q % 2 else 0.8); place(L, h, at + q * beat / 2, 0.2); place(R, h, at + q * beat / 2, 0.2)
            hit = (rng.normal(size=int(.35 * SR)) * np.exp(-t_(.35) * 18)); hit = lp_fast(hit, 220); place(L, hit, at, 0.5); place(R, hit, at, 0.5)
        else:
            rs = np.random.default_rng(b * 3 + (1 if kind == 'mystery' else 2))
            for q in range(8):   # sparse pluck arpeggio
                if rs.random() < (0.62 if kind == 'mystery' else 0.45):
                    m = int(rs.choice(scale)); p = tone(midi(m), beat * 1.4, (1, .5, .25, .1), a=0.004, r=1.0) * np.exp(-t_(beat * 1.4) * 2.8); p = reverb(p, .5)
                    place(L, p, at + q * beat / 2, 0.16 * (0.6 + 0.4 * rs.random())); place(R, p, at + q * beat / 2 + 0.006, 0.16 * (0.6 + 0.4 * rs.random()))
    L, R = L[:n], R[:n]; fade = int(2 * SR); f = np.ones(n); f[:fade] = np.linspace(0, 1, fade); f[-fade:] = np.linspace(1, 0, fade); return np.stack([L * f, R * f], 1)
for k in ('mystery', 'tension', 'resolve'): save('m_' + k, bed(k), 0.7)
# ---- SFX
def noise(d): return rng.normal(size=int(d * SR))
x = noise(1.4) * np.sin(np.pi * t_(1.4) / 1.4) ** 2; x = hp_fast(lp_fast(x, 5500), 400); save('whoosh', x * (np.linspace(.3, 1, len(x))), 0.7)
t = t_(1.6); h = np.sin(2 * np.pi * 52 * t * np.exp(-t * 1.2)) * np.exp(-t * 3.2) + lp_fast(noise(1.6), 300) * np.exp(-t * 6) * 0.8; save('hit', h, 0.9)
t = t_(1.4); st = sum(np.sin(2 * np.pi * f * t) * np.exp(-t * 2.2) for f in (466, 494, 659, 698)) * 0.3 + lp_fast(noise(1.4), 900) * np.exp(-t * 5) * 0.4; save('sting', reverb(st, .6), 0.8)
t = t_(1.5); d = (np.sin(2 * np.pi * 1318 * t) + 0.5 * np.sin(2 * np.pi * 1976 * t) + 0.25 * np.sin(2 * np.pi * 2637 * t)) * np.exp(-t * 4.2); d[int(.14 * SR):] += 0.0; save('ding', reverb(d, .5), 0.6)
t = t_(3.6); b = np.zeros(len(t))
for k in range(18): b += np.sin(2 * np.pi * 1180 * t) * (0.5 + 0.5 * np.sin(2 * np.pi * 22 * t)) * ((t > k * 0.19) & (t < k * 0.19 + 0.1)) * 0.0
bell = sum(np.sin(2 * np.pi * f * t + 3 * np.sin(2 * np.pi * f * 1.41 * t) * np.exp(-t * 3)) * a for f, a in ((880, 1), (1320, .6), (1760, .35))) * np.exp(-t * 0.9) * (0.6 + 0.4 * np.sign(np.sin(2 * np.pi * 14 * t))); save('bell', bell, 0.55)
t = t_(1.2); ph = np.zeros(len(t)); buz = np.sin(2 * np.pi * 160 * t) * ((t % 0.3) < 0.14) * ((t < 0.6) | (t > 0.75)); buz = hp_fast(buz + 0.4 * np.sin(2 * np.pi * 320 * t) * ((t % 0.3) < 0.14), 60); save('phone', buz * 0.9, 0.6)
t = t_(6.0); hb = np.zeros(len(t))
for k in range(8):
    for off, g in ((0, 1), (0.22, 0.7)): i = int((k * 0.72 + off) * SR); n = int(.2 * SR); tt = t_(.2); hb[i:i + n] += (np.sin(2 * np.pi * 58 * tt) * np.exp(-tt * 22))[:max(0, min(n, len(hb) - i))] * g if i < len(hb) else 0
save('heartbeat', hb, 0.9)
t = t_(5.0); fs = np.zeros(len(t))
for k in range(9): i = int((0.2 + k * 0.5) * SR); n = int(.12 * SR); step = lp_fast(noise(.12), 900) * np.exp(-t_(.12) * 35); fs[i:i + n] += step[:max(0, min(n, len(fs) - i))] * (0.8 + 0.2 * (k % 2)) if i < len(fs) else 0
save('footsteps', fs, 0.8)
t = t_(0.9); pg = hp_fast(noise(.9), 1800) * (np.exp(-t * 7) * (0.5 + 0.5 * np.sin(2 * np.pi * 17 * t))); save('page', pg, 0.5)
t = t_(1.1); kn = np.zeros(len(t))
for k, off in enumerate((0.0, 0.25, 0.5)): i = int(off * SR); tt = t_(.2); kn[i:i + len(tt)] += (np.sin(2 * np.pi * 180 * tt) + 0.6 * lp_fast(noise(.2), 600)) * np.exp(-tt * 26)
save('knock', kn, 0.8)
t = t_(8.0); mu = lp_fast(noise(8.0), 2200) * (0.55 + 0.45 * np.sin(2 * np.pi * 3.1 * t) * np.sin(2 * np.pi * 0.7 * t + 1)); mu = hp_fast(mu, 180) * (0.8 + 0.2 * np.sin(2 * np.pi * 5.3 * t)); save('murmur', mu, 0.6)
t = t_(30.0); rm = lp_fast(noise(30.0), 380) * 0.9 + lp_fast(noise(30.0), 3000) * 0.04; save('room', rm, 0.35)
