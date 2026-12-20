"""Multi-voice dialogue with VieNeu-TTS (local, offline, no browser/ancavn). One TTS call per script line, so every line has an exact duration
and no Whisper alignment is needed.
usage: python voice_vieneu.py <project> [--list]   (lines are cached by text+voice, re-running only regenerates what changed)
project files:
  script.txt   one line per utterance:  `Tín: [smirk] Tôi biết ai lấy hộp quà rồi.`   (Speaker: text). A leading `[word]` after the colon is an
               expression hint, kept in film_speakers.json (shots can read it); emotion cues `[cười] [thở dài] [hắng giọng]` are passed to VieNeu.
               ElevenLabs-style tags are mapped: [chuckles]/[laughs]->[cười], [sighs]->[thở dài]; the rest are dropped. A line without a speaker -> "Dẫn".
  voices.json  {"Tín": {"voice": "Hải Đăng", "pitch": 2, "gain": 0, "color": "#7CC8FF"}, "Con Cáo": {"voice": "Thiện Minh", "pitch": -2, ...}, ...}
               optional per speaker: "ref": "voices/ref_tin.wav" + "ref_text": "..." for voice cloning (3-5 s clip), "speed".
  shots.json   voice: {"lead": 1.0, "tail": 7.0, "gap": 0.28, "pauses": [[line, sec], ...]}  (pauses are baked into the audio here)
outputs: voice_final.wav (48 kHz -> 44.1 kHz, -16 LUFS), words.json (line/word times, speaker), film_speakers.json, voices/L###.wav cache.
Then set "prebuilt": true under shots.json voice so timeline.py skips its own voice processing (the shots.json voice block still gives tail)."""
import sys, os, re, json, hashlib, subprocess, shutil
import numpy as np
P = sys.argv[1]; args = sys.argv[2:]
FF = shutil.which('ffmpeg') or __import__('imageio_ffmpeg').get_ffmpeg_exe()
SR = 48000
MAP = {'chuckles': '[cười]', 'laughs': '[cười]', 'laughing': '[cười]', 'sighs': '[thở dài]', 'clears throat': '[hắng giọng]'}

def parse(path):
    out = []
    for raw in open(path, encoding='utf-8').read().strip().split('\n'):
        if not raw.strip() or raw.lstrip().startswith('#'): continue   # blank lines and # comments (act/scene markers) are skipped
        m = re.match(r'^\s*([^:\[\]]{1,24}):\s*(.*)$', raw); spk, txt = (m.group(1).strip(), m.group(2)) if m else ('Dẫn', raw.strip())
        expr = act = None; m2 = re.match(r'^\[([a-z_]*)(?:\+([a-z_]+))?\]\s*', txt)   # [expr], [expr+act], [+act]
        if m2 and (m2.group(1) in EXPR or not m2.group(1)): expr = m2.group(1) or None; act = m2.group(2); txt = txt[m2.end():]
        def tag(mm):
            k = mm.group(1).lower(); return MAP.get(k, mm.group(0) if mm.group(0) in ('[cười]', '[thở dài]', '[hắng giọng]') else '')
        txt = re.sub(r'\[([^\]]+)\]', tag, txt); txt = re.sub(r'\s+', ' ', txt).strip()
        out.append({'spk': spk, 'text': txt, 'expr': expr, 'act': act})
    return out
EXPR = {'neutral','happy','surprised','scared','determined','singing','shout','shut','sleep','panting','smirk','suspicious','thinking','sad','cry','angry','embarrassed','wink','cunning','deadpan','awe'}

def trim(a, thr=0.012, pad=int(0.04 * SR)):
    idx = np.where(np.abs(a) > thr)[0]
    return a[max(0, idx[0] - pad): idx[-1] + pad] if len(idx) else a

def ff_filter(a, filt):
    p = subprocess.run([FF, '-loglevel', 'error', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-af', filt, '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-'], input=a.astype('<f4').tobytes(), capture_output=True, check=True)
    return np.frombuffer(p.stdout, dtype='<f4')

def main():
    cfg = json.load(open(os.path.join(P, 'shots.json'))) if os.path.exists(os.path.join(P, 'shots.json')) else {}
    V = cfg.get('voice', {}); lead = V.get('lead', 1.0); gap = V.get('gap', 0.28); pauses = {int(l): d for l, d in V.get('pauses', [])}
    if '--list' in args:
        from vieneu import Vieneu
        for lab, vid in Vieneu().list_preset_voices(): print(lab, vid)
        return
    voices = json.load(open(os.path.join(P, 'voices.json')))
    lines = parse(os.path.join(P, 'script.txt'))
    miss = sorted({l['spk'] for l in lines} - set(voices))
    if miss: sys.exit(f'voices.json has no entry for: {miss}')
    from vieneu import Vieneu
    vn = Vieneu(); os.makedirs(os.path.join(P, 'voices'), exist_ok=True)
    clips = []
    for i, l in enumerate(lines):
        c = voices[l['spk']]; key = hashlib.md5(json.dumps([l['text'], c.get('voice'), c.get('ref'), c.get('speed'), c.get('pitch', 0), c.get('gain', 0)], ensure_ascii=False).encode()).hexdigest()[:10]
        f = os.path.join(P, 'voices', f'L{i:03d}_{key}.npy')
        if os.path.exists(f): a = np.load(f)
        else:
            kw = {'voice': c['voice']} if c.get('voice') and not c.get('ref') else {}
            if c.get('ref'): kw = {'ref_audio': os.path.join(P, c['ref']), 'ref_text': c.get('ref_text', '')}
            if c.get('speed'): kw['speed'] = c['speed']
            a = np.asarray(vn.infer(l['text'], **kw), dtype=np.float32).reshape(-1); a = trim(a)
            if c.get('pitch'):
                r = 2 ** (c['pitch'] / 12); a = ff_filter(a, f'asetrate={SR*r:.0f},aresample={SR},atempo={1/r:.6f}')
            if c.get('gain'): a = a * 10 ** (c['gain'] / 20)
            np.save(f, a.astype(np.float32))
        clips.append(a); print(f"L{i:<3d} {l['spk']:<10s} {len(a)/SR:5.2f}s  {l['text'][:50]}")
    # assemble: lead + clips with gaps + pauses; word times spread by character weight inside each clip
    buf = [np.zeros(int(lead * SR), np.float32)]; t = lead; words = []; spk_ranges = []
    for i, (l, a) in enumerate(zip(lines, clips)):
        s0 = t; buf.append(a); t += len(a) / SR
        toks = l['text'].split(); wts = np.array([len(re.sub(r'\[[^\]]*\]', '', w)) + 2 for w in toks], float); wts /= wts.sum(); acc = 0
        for w, wt in zip(toks, wts):
            if re.fullmatch(r'\[[^\]]*\]', w): continue
            words.append({'line': i, 'w': w, 's': round(s0 + acc * (t - s0), 3), 'e': round(s0 + (acc + wt) * (t - s0), 3), 'spk': l['spk']}); acc += wt
        spk_ranges.append({'line': i, 'spk': l['spk'], 's': round(s0, 3), 'e': round(t, 3), 'expr': l['expr'], 'act': l['act']})
        g = pauses.get(i, 0) + (gap if i + 1 < len(lines) else 0.0)
        if i + 1 < len(lines) and lines[i + 1]['spk'] == l['spk']: g = pauses.get(i, 0) + gap * 0.65
        buf.append(np.zeros(int(g * SR), np.float32)); t += g
    audio = np.concatenate(buf); raw = os.path.join(P, 'voice_raw.f32')
    out = ff_filter(audio, 'highpass=f=70,acompressor=threshold=-20dB:ratio=3:attack=5:release=80,loudnorm=I=-16:TP=-1.5:LRA=11')
    subprocess.run([FF, '-y', '-loglevel', 'error', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-ar', '44100', '-ac', '2', os.path.join(P, 'voice_final.wav')], input=out.astype('<f4').tobytes(), check=True)
    dur = round(len(out) / SR, 3)
    json.dump({'duration': round(words[-1]['e'], 3), 'prebuilt': True, 'words': words}, open(os.path.join(P, 'words.json'), 'w'), ensure_ascii=False)
    json.dump({'colors': {k: v.get('color', '#FFFFFF') for k, v in voices.items()}, 'lines': spk_ranges}, open(os.path.join(P, 'film_speakers.json'), 'w'), ensure_ascii=False)
    print(f'voice_final.wav {dur}s, {len(lines)} lines, {len(words)} words')
main()
