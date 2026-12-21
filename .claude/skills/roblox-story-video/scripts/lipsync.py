#!/usr/bin/env python3
"""Lip-sync track for the film: voice_final.wav + film_speakers.json -> film_mouth.json.
  python3 lipsync.py <project_dir>
Mouth shapes (as drawn by character.js): 0 closed, 1 small open, 2 half open, 3 wide open, 4 round (o/u).
Two sources:
  * Rhubarb Lip Sync (https://github.com/DanielSWolf/rhubarb-lip-sync) when the binary is found (env RHUBARB or PATH). It is run on every line
    with `-r phonetic` (language independent) and its A-H/X cues are mapped to the five shapes above.
  * otherwise a built-in envelope analyser (loudness + spectral centre per 33 ms frame); good enough for Vietnamese, no dependencies but numpy.
Output: {"fps": 30, "lines": {"<line idx>": "0012330..."}}   character i = mouth shape at (film time - line start) * fps.
"""
import json, os, shutil, subprocess, sys, tempfile, wave
import numpy as np

P = sys.argv[1] if len(sys.argv) > 1 else '.'
FPS = 30
FF = shutil.which('ffmpeg') or '/usr/bin/ffmpeg'
RB = os.environ.get('RHUBARB') or shutil.which('rhubarb')
SR = 16000

spk = json.load(open(os.path.join(P, 'film_speakers.json')))
raw = subprocess.run([FF, '-v', 'error', '-i', os.path.join(P, 'voice_final.wav'), '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
A = np.frombuffer(raw, dtype=np.float32)
RBMAP = {'A': 0, 'B': 1, 'C': 2, 'D': 3, 'E': 4, 'F': 4, 'G': 1, 'H': 2, 'X': 0}


def envelope(seg):
    hop, win = SR // FPS, int(SR * 0.04)
    n = max(1, len(seg) // hop)
    rms, cen = np.zeros(n), np.zeros(n)
    fr = np.fft.rfftfreq(win, 1 / SR)
    for i in range(n):
        x = seg[i * hop:i * hop + win]
        if len(x) < win: x = np.pad(x, (0, win - len(x)))
        rms[i] = np.sqrt(np.mean(x * x) + 1e-12)
        m = np.abs(np.fft.rfft(x * np.hanning(win)))
        cen[i] = (fr * m).sum() / (m.sum() + 1e-9)
    db = 20 * np.log10(rms + 1e-6); ref = np.percentile(db, 97); lvl = np.clip((db - (ref - 24)) / 24, 0, 1)
    lvl = np.convolve(lvl, [0.25, 0.5, 0.25], mode='same')
    out = np.zeros(n, dtype=int)
    for i in range(n):
        v = lvl[i]; k = 0 if v < 0.3 else 1 if v < 0.55 else 2 if v < 0.82 else 3
        if k >= 2 and cen[i] < 600: k = 4
        out[i] = k
    return out


def rhubarb(seg, path):
    with wave.open(path, 'wb') as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.clip(seg, -1, 1) * 32767).astype('<i2').tobytes())
    r = subprocess.run([RB, '-f', 'json', '-r', 'phonetic', '--machineReadable', path], capture_output=True, text=True)
    cues = json.loads(r.stdout)['mouthCues']; n = max(1, int(len(seg) / SR * FPS)); out = np.zeros(n, dtype=int)
    for c in cues:
        out[int(c['start'] * FPS):min(n, int(c['end'] * FPS) + 1)] = RBMAP.get(c['value'], 0)
    return out


lines = {}; tmp = tempfile.mkdtemp(); src = 'rhubarb' if RB else 'envelope'
for L in spk['lines']:
    seg = A[int(L['s'] * SR):int((L['e'] + 0.15) * SR)]
    if len(seg) < SR // 10: continue
    try: v = rhubarb(seg, os.path.join(tmp, 'l.wav')) if RB else envelope(seg)
    except Exception as e: print('rhubarb failed on line', L['line'], e); v = envelope(seg)
    lines[str(L['line'])] = ''.join(map(str, v))
json.dump({'fps': FPS, 'source': src, 'lines': lines}, open(os.path.join(P, 'film_mouth.json'), 'w'))
print(f'film_mouth.json: {len(lines)} lines via {src}')
