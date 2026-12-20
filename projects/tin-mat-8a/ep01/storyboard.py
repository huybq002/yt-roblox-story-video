"""Auto-storyboard for episode 1: script.txt (+ beat map below) -> shots.json.   usage: python storyboard.py
Dialogue lines cut between close-ups / over-the-shoulder / two-shots / mediums of the speaker; narration ("Tín kể") cuts between close-up,
wide, orbit and inserts (INS_*). Long lines are split into two or three shots. Shot IDs are data-driven (see engine/stage.js)."""
import json, re, os
HERE = os.path.dirname(os.path.abspath(__file__))
lines = []
for raw in open(os.path.join(HERE, 'script.txt'), encoding='utf-8').read().split('\n'):
    if not raw.strip() or raw.startswith('#'): continue
    m = re.match(r'^([^:\[\]]{1,24}):\s*(?:\[([a-z_]*)(?:\+[a-z_]+)?\]\s*)?(.*)$', raw); lines.append((m.group(1).strip(), m.group(2), m.group(3)))
ID = {'Tín': 'tin', 'Tín kể': 'tin', 'Bơ': 'bo', 'Mai': 'mai', 'Hùng': 'hung', 'Cô Thủ Thư': 'thuthu', 'Cô Lan': 'colan'}
# (first line, last line, location, time of day)   location: CLS COR LIB LBF GRD BED SCH(establishing only)
BLOCKS = [(0, 6, 'CLS', 'morning'), (7, 7, 'SCH', 'noon'), (8, 24, 'CLS', 'morning'), (25, 52, 'CLS', 'morning'), (53, 56, 'COR', 'morning'), (57, 59, 'GRD', 'morning'),
          (60, 65, 'COR', 'morning'), (66, 78, 'GRD', 'morning'), (79, 96, 'LIB', 'morning'), (97, 106, 'COR', 'morning'), (107, 126, 'LBF', 'morning'), (127, 134, 'BED', 'dusk'), (135, 135, 'SCH', 'dusk')]
HAS = {'CLS': {'tin', 'bo', 'mai', 'hung'}, 'COR': {'tin', 'mai', 'bo', 'hung'}, 'LIB': {'tin', 'thuthu'}, 'LBF': {'tin', 'mai', 'bo', 'hung', 'thuthu', 'colan'}, 'GRD': {'tin', 'mai'}, 'BED': {'tin'}}
# forced shots: line -> [(shot id, word index or 0, tod?)]   (these replace the automatic choice from that word on)
FORCE = {7: [('SCH1', 0)], 8: [('SCH2', 0), ('CLS_MED_tin', 9)], 19: [('INS_gift', 0), ('CLS_CU_tin', 8)], 34: [('CLS_CU_tin', 0)], 35: [('INS_tip', 0)], 39: [('CLS_MED_hung', 0), ('INS_crumbs', 7)],
         48: [('INS_timetable', 0)], 49: [], 57: [('GRD_WIDE', 0)], 58: [('INS_keylog', 0)], 61: [('INS_meeting', 0)], 63: [('INS_hand', 0)], 64: [], 65: [('INS_tear', 0)], 85: [('LIB_OTS_tin_thuthu', 0), ('INS_trolleylog', 6)],
         90: [('INS_foxtail', 0)], 92: [('INS_tear', 0)], 109: [('LBF_CU_mai', 0), ('INS_gift', 3)], 124: [('LBF_WIDE2', 0)], 127: [('BED_WIDE', 0)], 128: [('INS_caopost', 0)], 129: [('INS_caopost', 0)], 130: [('BED_CU_tin', 0)],
         132: [('CITY1', 0, 'dusk')], 133: [('BED_TRACK_tin', 0)], 134: [('BED_CU_tin', 0)]}
PAUSES = [[7, 0.6], [35, 0.5], [73, 0.8], [94, 0.6], [126, 0.8], [134, 1.0]]
shots = []; last = None; bidx = {}
def emit(sid, line, w=0, tod=None):
    global last
    if sid == last: return
    opts = {}
    if tod: opts['tod'] = tod
    shots.append([sid, line, w] + ([opts] if opts else [])); last = sid
for (a, b, loc, tod) in BLOCKS:
    n = 0; prev = None
    for i in range(a, b + 1):
        spk, expr, text = lines[i]; who = ID.get(spk); words = text.split(); nw = len(words)
        if i in FORCE:
            for f in FORCE[i]: emit(f[0], i, f[1], f[2] if len(f) > 2 else None)
            if FORCE[i]:
                if who and who in HAS.get(loc, ()): prev = who
                continue
        if loc == 'SCH': emit('SCH1' if tod == 'noon' else 'SCH2', i, 0, tod); continue
        here = HAS[loc]; narr = (spk == 'Tín kể'); suffix = '' if loc in ('LIB', 'LBF', 'GRD') or True else ''
        def pick(k):
            nonlocal_n = n + k
            if who and who in here and not narr:
                p = prev if (prev and prev != who and prev in here) else None
                seq = [f'{loc}_OTS_{who}_{p}' if p else f'{loc}_CU_{who}', f'{loc}_CU_{who}', f'{loc}_TWO_{who}_{p}' if p else f'{loc}_MED_{who}', f'{loc}_CU_{who}', f'{loc}_MED_{who}']
                if expr in ('scared', 'surprised', 'shout', 'awe', 'cry', 'angry'): seq = [f'{loc}_CU_{who}'] + seq
                return seq[nplus(nonlocal_n) % len(seq)]
            if narr and 'tin' in here:
                seq = [f'{loc}_CU_tin', f'{loc}_WIDE', f'{loc}_MED_tin', f'{loc}_TRACK_tin', f'{loc}_WIDE2']
                if expr in ('scared', 'surprised', 'suspicious', 'thinking', 'determined', 'smirk', 'deadpan'): seq = [f'{loc}_CU_tin'] + seq[1:]
                return seq[nplus(nonlocal_n) % len(seq)]
            return f'{loc}_WIDE' if nonlocal_n % 2 == 0 else f'{loc}_WIDE2'
        nplus = lambda x: x
        emit(pick(0), i, 0)
        if nw > 22: emit(pick(1), i, nw // 3); emit(pick(2), i, 2 * nw // 3)
        elif nw > 12: emit(pick(1), i, nw // 2)
        n += 2 if nw > 12 else 1
        if who and who in here: prev = who
# the first shot starts at 0 without an anchor
shots[0] = [shots[0][0]]
cfg = {'voice': {'prebuilt': True, 'lead': 1.0, 'tail': 5.0, 'gap': 0.28, 'pauses': PAUSES}, 'shots': shots}
json.dump(cfg, open(os.path.join(HERE, 'shots.json'), 'w'), ensure_ascii=False, indent=0)
from collections import Counter
print(len(shots), 'shots;', Counter(s[0].split('_')[0] for s in shots).most_common())
