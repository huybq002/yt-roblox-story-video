"""cues.json -> mix_final.wav (voice + ducked music + SFX).
usage: python mix.py <project>
cues.json: {"music": [[file, at, end, gain_dB, src_start, fade_in, fade_out], ...],
            "sfx":   [[file, at, dur, gain_dB, src_start?, fade_in?, fade_out?], ...]}
at/end: seconds, "ID+off" (first shot with that id), "#KEY+off" (shot key e.g. #07_P3), "L12+off" (voice line start), "END-off"."""
import sys, json, os, re, subprocess
import imageio_ffmpeg
P = sys.argv[1]; FF = imageio_ffmpeg.get_ffmpeg_exe(); SFX = os.path.expanduser('~/.cache/roblox-story-video/sfx')
T = json.load(open(os.path.join(P, 'timing.json'))); TL = json.load(open(os.path.join(P, 'film_timeline.json'))); END = T['end']
def at(x):
    if isinstance(x, (int, float)): return float(x)
    m = re.match(r'^(#?[\w]+?|END)([+-][\d.]+)?$', x); base, off = m.group(1), float(m.group(2) or 0)
    if base == 'END': return END + off
    if base.startswith('#'): return T['starts'][base[1:]] + off
    if re.match(r'^L\d+$', base): return T['lines'][base[1:]] + off
    return next(s['start'] for s in TL if s['id'] == base) + off
C = json.load(open(os.path.join(P, 'cues.json')))
ins = ['-i', os.path.join(P, 'voice_final.wav')]; fc = []; mus = []; sfx = []
rows = [('m', f, at(a), at(e) - at(a), g, s, fi, fo) for f, a, e, g, s, fi, fo in C['music']]
rows += [('s', c[0], at(c[1]), c[2], c[3], *(list(c[4:]) + [0, 0, 0.3][len(c) - 4:])) for c in C['sfx']]
for i, (kind, f, t0, d, g, ss, fi, fo) in enumerate(rows):
    ins += ['-ss', str(ss), '-t', str(d), '-i', os.path.join(SFX, f + '.mp3')]; k = i + 1
    fc.append(f"[{k}:a]aformat=sample_rates=44100:channel_layouts=stereo,volume={g}dB,afade=t=in:d={fi},afade=t=out:st={max(0, d - fo)}:d={fo},adelay={int(t0*1000)}|{int(t0*1000)}[a{k}]")
    (mus if kind == 'm' else sfx).append(f'[a{k}]')
fc.append(f"{''.join(mus)}amix=inputs={len(mus)}:normalize=0[mus]" if len(mus) > 1 else f"{mus[0]}anull[mus]")
fc.append("[0:a]asplit=2[v1][v2]")
fc.append("[mus][v1]sidechaincompress=threshold=0.03:ratio=6:attack=20:release=350[musd]")
fc.append(f"{''.join(sfx)}amix=inputs={len(sfx)}:normalize=0[sfx]" if len(sfx) > 1 else f"{sfx[0]}anull[sfx]")
fc.append(f"[v2][musd][sfx]amix=inputs=3:normalize=0,apad,atrim=end={END},alimiter=limit=0.9[out]")
subprocess.run([FF, '-y', '-loglevel', 'error', *ins, '-filter_complex', ';'.join(fc), '-map', '[out]', '-ar', '44100', os.path.join(P, 'mix_final.wav')], check=True)
print('mix ok', END, 's')
