"""Whisper the voice-over and align it to script.txt (correct spelling) -> words.json.
usage: python align.py <project>   (needs <project>/voice.mp3 and <project>/script.txt)
Prints one line per script line: index, start-end, first words. Lines are the units shots anchor to."""
import sys, json, re, difflib, unicodedata, subprocess, os
import mlx_whisper, imageio_ffmpeg
P = sys.argv[1]; FF = imageio_ffmpeg.get_ffmpeg_exe()
wav = os.path.join(P, 'voice_16k.wav')
subprocess.run([FF, '-y', '-loglevel', 'error', '-i', os.path.join(P, 'voice.mp3'), '-ac', '1', '-ar', '16000', wav], check=True)
r = mlx_whisper.transcribe(wav, path_or_hf_repo='mlx-community/whisper-large-v3-turbo', word_timestamps=True, language='vi')
ww = [w for s in r['segments'] for w in s['words']]
norm = lambda s: unicodedata.normalize('NFC', re.sub(r'[^\w]', '', s.lower()))
lines = [re.sub(r'\[[a-z_ ]+\]\s*', '', l).strip() for l in open(os.path.join(P, 'script.txt'), encoding='utf-8').read().strip().split('\n') if l.strip()]
sw = [(li, tok) for li, l in enumerate(lines) for tok in l.split()]
a = [norm(t) for _, t in sw]; b = [norm(w['word']) for w in ww]
times = [None] * len(a)
for tag, i1, i2, j1, j2 in difflib.SequenceMatcher(None, a, b, autojunk=False).get_opcodes():
    if tag == 'equal':
        for k in range(i2 - i1): times[i1 + k] = (ww[j1 + k]['start'], ww[j1 + k]['end'])
    elif j2 > j1:  # numbers ("80" vs "tám mươi") and mishearings: spread the span evenly
        s0, e0 = ww[j1]['start'], ww[j2 - 1]['end']; n = i2 - i1
        for k in range(n): times[i1 + k] = (s0 + (e0 - s0) * k / n, s0 + (e0 - s0) * (k + 1) / n)
for i in range(len(times)):
    if times[i] is None: p = next((times[j] for j in range(i - 1, -1, -1) if times[j]), (0, 0)); times[i] = (p[1], p[1] + 0.2)
out = [{'line': li, 'w': tok, 's': round(t[0], 3), 'e': round(t[1], 3)} for (li, tok), t in zip(sw, times)]
json.dump({'duration': round(ww[-1]['end'], 3), 'words': out}, open(os.path.join(P, 'words.json'), 'w'), ensure_ascii=False)
for li, l in enumerate(lines):
    ws = [o for o in out if o['line'] == li]; print(f"L{li:<3d}{ws[0]['s']:7.2f}-{ws[-1]['e']:7.2f}  {l[:60]}")
