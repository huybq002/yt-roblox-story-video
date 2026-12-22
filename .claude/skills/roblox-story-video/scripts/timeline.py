"""shots.json + words.json -> film_timeline.json, film_words.json (captions), voice_final.wav.
usage: python timeline.py <project>
shots.json: {"voice": {"pitch": 2, "lead": 1.0, "tail": 7.0, "pauses": [[line, sec], ...]},
             "shots": [[ID, line, word?, {"tod":..,"sub":..}?], ...]}   first shot starts at 0."""
import sys, json, os, subprocess
import shutil
P = sys.argv[1]
try:
    import imageio_ffmpeg; FF = imageio_ffmpeg.get_ffmpeg_exe()
except ImportError: FF = shutil.which('ffmpeg')
CAT = json.load(open(os.path.join(os.path.dirname(__file__), '..', 'engine', 'shots_catalog.json')))
cfg = json.load(open(os.path.join(P, 'shots.json'))); V = cfg['voice']
W = json.load(open(os.path.join(P, 'words.json'))); words = W['words']
lend = {}; lstart = {}
for w in words: lend[w['line']] = w['e']; lstart.setdefault(w['line'], w['s'])
PRE = W.get('prebuilt', False)  # voice_vieneu.py already baked lead/pauses into the times and wrote voice_final.wav
INS = [] if PRE else sorted((lend[l], d) for l, d in V.get('pauses', []))
lead = 0.0 if PRE else V.get('lead', 1.0)
out = lambda v: lead + v + sum(d for at, d in INS if v > at - 1e-6)
END = round(out(W['duration']) + V.get('tail', 6.0), 3)
T = []
for i, sh in enumerate(cfg['shots']):
    sid = sh[0]; opts = next((x for x in sh[1:] if isinstance(x, dict)), {}); nums = [x for x in sh[1:] if not isinstance(x, dict)]
    import re
    if sid not in CAT and re.match(r'^((CLS|COR|LIB|LBF|GRD|BED|EQP)_(WIDE2?|CU|MED|OTS|TWO|LOW|TRACK)(_[a-z]+){0,2}|INS_[a-z0-9]+)$', sid): CAT[sid] = {'page': 'film', 'sub': 1, 'dur': [1.5, 7]}   # stage.js data-driven shot
    if sid not in CAT: sys.exit(f'unknown shot {sid} (see references/shots.md)')
    if i == 0: st = 0.0
    else:
        line = nums[0]; wi = nums[1] if len(nums) > 1 else 0
        lw = [w for w in words if w['line'] == line]; st = out(lw[min(wi, len(lw) - 1)]['s']) - 0.12
    c = CAT[sid]; T.append({'key': f'{i:02d}_{sid}', 'id': sid, 'page': c['page'], 'sub': opts.get('sub', c['sub']), 'tod': opts.get('tod', ''), 'start': round(st, 3)})
for i, s in enumerate(T):
    s['dur'] = round((T[i + 1]['start'] if i + 1 < len(T) else END) - s['start'], 3)
    lo, hi = CAT[s['id']]['dur']
    flag = '  <-- shorter than template' if s['dur'] < lo - 0.3 else '  <-- longer than template' if s['dur'] > hi + 0.5 else ''
    print(f"{s['key']:8s}{s['start']:7.2f} +{s['dur']:5.2f}{flag}")
json.dump(T, open(os.path.join(P, 'film_timeline.json'), 'w'), indent=0)
cap = []
for i, w in enumerate(words):
    s = out(w['s']); cap.append([round(s, 3), w['w'].replace('"', '').strip()] + ([w['spk']] if 'spk' in w else []))
    nxt = out(words[i + 1]['s']) if i + 1 < len(words) else s + 1.5
    if nxt - out(w['e']) > 0.5: cap.append([round(out(w['e']) + 0.25, 3), ''])
json.dump(cap, open(os.path.join(P, 'film_words.json'), 'w'), ensure_ascii=False)
json.dump({'end': END, 'starts': {s['key']: s['start'] for s in T}, 'lines': {str(l): round(out(t), 3) for l, t in lstart.items()}}, open(os.path.join(P, 'timing.json'), 'w'))
if PRE: print(f'END {END}s  shots {len(T)}  (prebuilt multi-voice)'); sys.exit(0)
# voice: pitch shift (kid timbre), dramatic pauses, lead-in, loudness -16 LUFS
f = 2 ** (V.get('pitch', 2) / 12); cuts = [0] + [a for a, _ in INS] + [None]
fc = f"[0:a]asetrate={44100*f:.0f},aresample=44100,atempo={1/f:.6f},highpass=f=70,acompressor=threshold=-20dB:ratio=3:attack=5:release=80,asplit={len(cuts)-1}" + ''.join(f'[s{i}]' for i in range(len(cuts) - 1)) + ';'
parts = []
for i in range(len(cuts) - 1):
    fc += f"[s{i}]atrim=start={cuts[i]}" + (f":end={cuts[i+1]}" if cuts[i + 1] else '') + f",asetpts=PTS-STARTPTS[p{i}];"; parts.append(f'[p{i}]')
    if i < len(INS): fc += f"aevalsrc=0:d={INS[i][1]}:s=44100:c=stereo[z{i}];"; parts.append(f'[z{i}]')
fc += f"aevalsrc=0:d={lead}:s=44100:c=stereo[ld];[ld]{''.join(parts)}concat=n={len(parts)+1}:v=0:a=1,loudnorm=I=-16:TP=-1.5:LRA=11[o]"
subprocess.run([FF, '-y', '-loglevel', 'error', '-i', os.path.join(P, 'voice.mp3'), '-filter_complex', fc, '-map', '[o]', '-ar', '44100', os.path.join(P, 'voice_final.wav')], check=True)
print(f'END {END}s  shots {len(T)}')
