"""RechenFlitzer – komponiert die Hintergrund-Lieder als MIDI (Melodie, Akkorde, Bass, Schlagzeug,
Strophe/Refrain/Bridge) und rendert sie mit FluidSynth + FluidR3_GM (MIT-Lizenz) zu nahtlos loopenden .m4a-Dateien.
Aufruf: /workspace/.venv-torch/bin/python tools/music/compose.py  (braucht fluidsynth, ffmpeg, mido, numpy)"""
import random, subprocess, os, json, wave
import numpy as np
import mido

TPB = 480; E = TPB // 2; S16 = TPB // 4
SF2 = '/usr/share/sounds/sf2/FluidR3_GM.sf2'
OUT = os.path.join(os.path.dirname(__file__), '..', '..', 'music')
MAJ = [0, 2, 4, 5, 7, 9, 11]

# Rhythmen für 2-Takt-Phrasen (Achtel-Raster, 16 Schritte): (start, dauer)
RHY = {
 'a': [(0,2),(2,1),(3,1),(4,2),(6,2),(8,1),(9,1),(10,2),(12,4)],
 'b': [(0,1),(1,1),(2,2),(4,1),(5,1),(6,2),(8,3),(11,1),(12,4)],
 'c': [(0,3),(3,1),(4,2),(6,1),(7,1),(8,2),(10,2),(12,2),(14,2)],
 'd': [(0,1),(1,2),(3,1),(4,1),(5,2),(7,1),(8,2),(10,1),(11,3),(14,2)],
 'e': [(2,1),(3,1),(4,2),(6,2),(8,1),(9,1),(10,1),(11,1),(12,3)],
 'f': [(0,2),(2,2),(4,1),(5,1),(6,1),(7,1),(8,2),(10,2),(12,4)],
 'g': [(0,1),(1,1),(2,1),(3,1),(4,2),(6,1),(7,1),(8,1),(9,1),(10,2),(12,2),(14,2)],
}
CAD = [(0,2),(2,2),(4,2),(6,2),(8,8)]  # Schluss-Phrase: lange Endnote

class Song:
    def __init__(s, spec):
        s.sp = spec; s.rng = random.Random(spec['seed']); s.key = spec['key']; s.tracks = {}
        s.ev = []  # (tick, type, ch, a, b)
    def note(s, ch, tick, dur, pitch, vel):
        vel = max(1, min(127, int(vel + s.rng.uniform(-6, 6))))
        sw = s.sp.get('swing', 0)
        def swing(t):  # Achtel-Offbeats nach hinten schieben
            if sw and (t % TPB) == E: return t + int(E * (sw - 0.5) * 2 * 0.5)
            return t
        t0 = swing(tick); t1 = max(t0 + 20, swing(tick + dur) - 12)
        s.ev.append((t0, 1, ch, pitch, vel)); s.ev.append((t1, 0, ch, pitch, 0))
    def scale_pitch(s, deg, octv=0):  # Skalen-Stufe (0-basiert, beliebig) -> MIDI
        o, d = divmod(deg, 7); return s.key + 12 * (o + octv) + MAJ[d]
    def chord_degs(s, ch):  # Akkordstufe 1..7 -> Skalenstufen der Dreiklangstöne
        r = ch - 1; return [r, r + 2, r + 4]
    def chord_pcs(s, ch):
        return set((s.scale_pitch(d)) % 12 for d in s.chord_degs(ch))

    # ---------- Melodie ----------
    def phrase(s, rhythm, chords2, center, prev, contour, cad=False):
        notes = []; scale = [p for p in range(center - 14, center + 15) if (p - s.key) % 12 in MAJ]
        for i, (st, du) in enumerate(rhythm):
            bar = st // 8; chord = chords2[min(bar, len(chords2) - 1)]; pcs = s.chord_pcs(chord)
            strong = st % 4 == 0 or du >= 3
            target = center + contour(i / max(1, len(rhythm) - 1))
            if cad and i == len(rhythm) - 1:
                cands = [p for p in scale if p % 12 == (s.scale_pitch(chord - 1)) % 12]
                p = min(cands, key=lambda p: abs(p - prev) + 0.3 * abs(p - center))
            elif strong:
                cands = [p for p in scale if p % 12 in pcs and abs(p - prev) <= 7]
                if not cands: cands = [p for p in scale if p % 12 in pcs]
                p = min(cands, key=lambda p: abs(p - target) * 0.6 + abs(p - prev) * 0.5 + s.rng.random() * 2)
            else:
                idx = min(range(len(scale)), key=lambda k: abs(scale[k] - prev))
                step = 1 if target > prev else -1
                if s.rng.random() < 0.25: step = -step
                if s.rng.random() < 0.2: step *= 2
                p = scale[max(0, min(len(scale) - 1, idx + step))]
            notes.append((st, du, p)); prev = p
        return notes, prev
    def refit(s, notes, chords2):  # gleiche Rhythmik/Kontur auf neue Akkorde anpassen
        out = []
        for st, du, p in notes:
            chord = chords2[min(st // 8, len(chords2) - 1)]; pcs = s.chord_pcs(chord)
            if st % 4 == 0 and p % 12 not in pcs:
                p = min([q for q in range(p - 4, p + 5) if q % 12 in pcs], key=lambda q: abs(q - p))
            out.append((st, du, p))
        return out
    def melody8(s, chords, center, rA, rB, arch=7):
        up = lambda x: arch * (1 - abs(2 * x - 1)) - 2
        down = lambda x: 3 - 6 * x
        A, prev = s.phrase(RHY[rA], chords[0:2], center, center, up)
        A2 = s.refit(A, chords[2:4]) if s.rng.random() < 0.6 else [(st, du, p + 2) for st, du, p in s.refit(A, chords[2:4])]
        A2 = s.refit(A2, chords[2:4])
        B, prev = s.phrase(RHY[rB], chords[4:6], center + 2, A2[-1][2], up)
        C, _ = s.phrase(CAD if s.rng.random() < 0.5 else RHY[rA][:-1] + [(12, 4)], chords[6:8], center, B[-1][2], down, cad=True)
        return [(0, A), (2, A2), (4, B), (6, C)]

    # ---------- Spuren ----------
    def put_melody(s, ch, bar0, mel, vel, octv=0):
        for b, ph in mel:
            for st, du, p in ph:
                s.note(ch, (bar0 + b) * 4 * TPB + st * E, du * E, p + 12 * octv, vel)
    def comp(s, ch, bar0, chords, style, vel):
        for i, c in enumerate(chords):
            t = (bar0 + i) * 4 * TPB; degs = s.chord_degs(c)
            v = [s.scale_pitch(d, 0) for d in degs]
            v = sorted([(p - s.key) % 12 + s.key + 12 if (p - s.key) % 12 < 5 else (p - s.key) % 12 + s.key for p in v])
            v = [p + 0 for p in v]
            if style == 'stabs':
                for st in (1, 3, 5, 7): [s.note(ch, t + st * E, E - 30, p, vel) for p in v]
            elif style == 'piano':
                [s.note(ch, t, 2 * TPB - 30, p, vel) for p in [v[0] - 12] + v]
                for st in (5, 7): [s.note(ch, t + st * E, E, p, vel - 15) for p in v]
            elif style == 'arp':
                seq = [v[0], v[1], v[2], v[1] + 12 if False else v[0] + 12, v[2], v[1], v[0] + 12, v[2]]
                for k in range(8): s.note(ch, t + k * E, E + 60, seq[k], vel - (0 if k % 2 == 0 else 12))
            elif style == 'strum':
                pat = [(0, 2), (3, 1), (4, 1), (5, 1), (6, 2)]
                for st, du in pat:
                    for j, p in enumerate(v + [v[0] + 12]): s.note(ch, t + st * E + j * 18, du * E - 20, p, vel - (10 if st % 2 else 0))
            elif style == 'waltz':  # 'Umpa' im 4/4
                for st in (2, 6): [s.note(ch, t + st * E, E, p, vel) for p in v]
                for st in (3, 7): [s.note(ch, t + st * E, E - 40, p, vel - 18) for p in v]
    def pad(s, ch, bar0, chords, vel):
        for i, c in enumerate(chords):
            t = (bar0 + i) * 4 * TPB
            for d in s.chord_degs(c): s.note(ch, t, 4 * TPB - 20, s.scale_pitch(d, 0), vel)
    def bass(s, ch, bar0, chords, style, vel):
        for i, c in enumerate(chords):
            t = (bar0 + i) * 4 * TPB; r = s.scale_pitch(c - 1, -2); f = s.scale_pitch(c - 1 + 4, -2)
            nxt = chords[(i + 1) % len(chords)]; nr = s.scale_pitch(nxt - 1, -2)
            if style == 'pop': pat = [(0, 2, r), (3, 1, r), (4, 2, f), (6, 1, r + 12), (7, 1, nr + (1 if nr < r else -1) if nr != r else f)]
            elif style == 'walk': pat = [(0, 2, r), (2, 2, s.scale_pitch(c - 1 + 2, -2)), (4, 2, f), (6, 2, nr - 1 if nr > r else nr + 2)]
            elif style == 'oct': pat = [(k, 1, r if k % 2 == 0 else r + 12) for k in range(8)]
            elif style == 'two': pat = [(0, 3, r), (4, 3, f)]
            else: pat = [(0, 4, r), (4, 4, f)]
            for st, du, p in pat: s.note(ch, t + st * E, du * E - 20, p, vel)
    def drums(s, bar0, nbars, style, vel, fill=True, crash=True):
        P = {  # 16tel-Raster: Kick, Snare, HiHat
         'pop':   ('x...x...x...x...', '....x.......x...', 'x.x.x.x.x.x.x.x.'),
         'four':  ('x...x...x...x...', '....x.......x...', '..x...x...x...x.'),
         'funk':  ('x.....x...x.....', '....x.......x..x', 'xxxxxxxxxxxxxxxx'),
         'march': ('x.......x.......', '....x..x....x.x.', 'x.x.x.x.x.x.x.x.'),
         'soft':  ('x.........x.....', '....x.......x...', 'x...x...x...x...'),
         'shuf':  ('x.....x.x.......', '....x.......x...', 'x..xx..xx..xx..x'),
        }[style]
        for b in range(nbars):
            t = (bar0 + b) * 4 * TPB; last = fill and b == nbars - 1
            if crash and b == 0: s.note(9, t, TPB, 49, vel)
            for k in range(16):
                if last and k >= 12:
                    s.note(9, t + k * S16, S16, [38, 45, 47, 50][k - 12] if style != 'soft' else 38, vel - 10 + (k - 12) * 4); continue
                if P[0][k] == 'x': s.note(9, t + k * S16, S16, 36, vel)
                if P[1][k] == 'x': s.note(9, t + k * S16, S16, 38 if style != 'soft' else 37, vel - 5)
                if P[2][k] == 'x': s.note(9, t + k * S16, S16, 42, vel - 25 + (8 if k % 4 == 0 else 0))
            if s.sp.get('perc'): 
                for k in range(0, 16, 2): s.note(9, t + k * S16, S16, s.sp['perc'], vel - 30 + (10 if k % 4 == 2 else 0))

    def build(s):
        sp = s.sp; L, Pd, B, C, CM, D = 0, 1, 2, 3, 4, 5  # Kanäle
        center = s.key + 12 + sp.get('mel_oct', 0) * 12
        verse = s.melody8(sp['verse'], center, sp['rv'][0], sp['rv'][1])
        chorus = s.melody8(sp['chorus'], center + 4, sp['rc'][0], sp['rc'][1], arch=9)
        # Refrain-Hook: Takte 5-6 = Takte 1-2 (Wiedererkennung)
        chorus[2] = (4, s.refit(chorus[0][1], sp['chorus'][4:6]))
        bridge = s.melody8(sp['bridge'], center + 2, sp['rv'][1], sp['rc'][0], arch=5)
        bar = 0; plan = []
        def sec(kind, chords, mel=None, lead=L, vel=96, dstyle=sp['drums'], dvel=90, padv=0, counter=False):
            nonlocal bar
            n = len(chords)
            if mel: s.put_melody(lead, bar, mel, vel)
            if counter and mel: s.put_melody(CM, bar, [(b, [(st, du, p - (3 if (p - s.key) % 12 in (4, 11) else 4)) for st, du, p in ph]) for b, ph in mel], vel - 35)
            s.comp(C, bar, chords, sp['comp'], sp.get('compv', 70))
            s.bass(B, bar, chords, sp['bass'], 92)
            if padv: s.pad(Pd, bar, chords, padv)
            if dstyle: s.drums(bar, n, dstyle, dvel)
            plan.append((kind, bar, n)); bar += n
        intro = sp['verse'][:4]
        sec('intro', intro, dstyle=sp.get('intro_drums', 'soft'), dvel=70, padv=55)
        sec('verse', sp['verse'], verse, vel=92)
        sec('chorus', sp['chorus'], chorus, vel=104, padv=58, counter=True)
        sec('verse', sp['verse'], verse, lead=CM if sp.get('swap') else L, vel=94, padv=45)
        sec('chorus', sp['chorus'], chorus, vel=106, padv=60, counter=True)
        sec('bridge', sp['bridge'], bridge, lead=CM, vel=90, padv=62, dstyle=sp.get('bridge_drums', 'soft'), dvel=78)
        sec('chorus', sp['chorus'], chorus, vel=108, padv=62, counter=True)
        s.bars = bar; return s
    def save(s, path):
        sp = s.sp; mid = mido.MidiFile(ticks_per_beat=TPB); tr = mido.MidiTrack(); mid.tracks.append(tr)
        tr.append(mido.MetaMessage('set_tempo', tempo=mido.bpm2tempo(sp['bpm'])))
        progs = sp['inst']  # lead, pad, bass, comp, counter
        vols = sp.get('vols', [100, 60, 100, 80, 85])
        for ch, (pg, vo) in enumerate(zip(progs, vols)):
            tr.append(mido.Message('program_change', channel=ch, program=pg))
            tr.append(mido.Message('control_change', channel=ch, control=7, value=vo))
            tr.append(mido.Message('control_change', channel=ch, control=10, value=[64, 50, 64, 78, 40][ch]))
            tr.append(mido.Message('control_change', channel=ch, control=91, value=[50, 70, 20, 45, 55][ch]))
        tr.append(mido.Message('control_change', channel=9, control=7, value=sp.get('drumvol', 88)))
        tr.append(mido.Message('control_change', channel=9, control=91, value=30))
        now = 0
        for t, typ, ch, a, b in sorted(s.ev, key=lambda e: (e[0], e[1])):
            msg = mido.Message('note_on' if typ else 'note_off', channel=ch, note=a, velocity=b)
            tr.append(msg.copy(time=t - now)); now = t
        endt = s.bars * 4 * TPB + TPB * 8
        tr.append(mido.MetaMessage('end_of_track', time=endt - now))
        mid.save(path)

SONGS = [
 dict(id='sonnenschein', title='Sonnenschein-Sprint', seed=11, bpm=124, key=60, inst=[12, 89, 33, 0, 9], comp='stabs', bass='pop', drums='pop',
      verse=[1,5,6,4,1,5,4,5], chorus=[4,5,3,6,4,5,1,1], bridge=[6,4,1,5,6,4,2,5], rv='ad', rc='dg', compv=62),
 dict(id='wolkenreise', title='Wolkenreise', seed=23, bpm=100, key=61, inst=[73, 48, 32, 46, 71], comp='arp', bass='two', drums='soft', intro_drums=None,
      verse=[1,6,4,5,1,6,2,5], chorus=[4,1,5,6,4,1,2,5], bridge=[6,3,4,1,6,3,2,5], rv='cf', rc='ab', compv=66, swap=True),
 dict(id='piratenhafen', title='Piratenhafen', seed=37, bpm=132, key=62, inst=[21, 48, 32, 25, 72], comp='waltz', bass='two', drums='march', swing=0.68, perc=54,
      verse=[1,4,1,5,1,4,5,1], chorus=[4,1,5,1,4,1,5,1], bridge=[6,5,4,5,6,5,4,5], rv='ga', rc='fd', compv=64),
 dict(id='weltraum', title='Weltraum-Hüpfer', seed=41, bpm=118, key=57, inst=[80, 89, 38, 81, 98], comp='arp', bass='oct', drums='four',
      verse=[1,1,4,4,6,6,5,5], chorus=[4,5,6,1,4,5,1,1], bridge=[2,5,1,6,2,5,4,5], rv='bd', rc='ga', compv=52, vols=[78, 62, 96, 58, 75], mel_oct=0),
 dict(id='froschteich', title='Froschteich-Funk', seed=53, bpm=108, key=58, inst=[7, 61, 36, 4, 56], comp='stabs', bass='walk', drums='shuf', swing=0.62,
      verse=[1,4,1,5,1,4,2,5], chorus=[4,4,1,6,2,5,1,1], bridge=[4,3,2,5,4,3,2,5], rv='ed', rc='bg', compv=66),
 dict(id='winterzauber', title='Winterzauber', seed=67, bpm=96, key=62, inst=[8, 49, 32, 45, 10], comp='waltz', bass='two', drums='soft', perc=83, intro_drums=None,
      verse=[1,6,2,5,1,6,4,5], chorus=[4,5,3,6,2,5,1,1], bridge=[6,2,5,1,6,2,4,5], rv='cf', rc='ad', compv=70, swap=True),
 dict(id='werkstatt', title='Werkstatt-Groove', seed=79, bpm=116, key=63, inst=[78, 52, 33, 24, 11], comp='strum', bass='pop', drums='pop', perc=70,
      verse=[1,5,4,1,1,5,4,5], chorus=[6,4,1,5,6,4,5,5], bridge=[4,5,6,1,4,5,2,5], rv='ga', rc='dc', compv=72),
]

def render(sp):
    os.makedirs(OUT, exist_ok=True); tmp = '/tmp/rfmusic'; os.makedirs(tmp, exist_ok=True)
    s = Song(sp).build(); mid = f'{tmp}/{sp["id"]}.mid'; s.save(mid)
    wav = f'{tmp}/{sp["id"]}.wav'
    subprocess.run(['fluidsynth', '-ni', '-q', '-g', '0.55', '-r', '44100', '-F', wav, SF2, mid], check=True, capture_output=True)
    with wave.open(wav) as w: n = w.getnframes(); ch = w.getnchannels(); x = np.frombuffer(w.readframes(n), dtype=np.int16).reshape(-1, ch).astype(np.float32)
    L = int(round(s.bars * 4 * 60 / sp['bpm'] * 44100))
    tail = x[L:]; y = x[:L].copy(); k = min(len(tail), L); y[:k] += tail[:k]  # Hall-Ausklang an den Anfang -> nahtlose Schleife
    y *= (0.89 * 32767) / max(1, np.abs(y).max())
    fixed = f'{tmp}/{sp["id"]}_loop.wav'
    with wave.open(fixed, 'wb') as w: w.setnchannels(2); w.setsampwidth(2); w.setframerate(44100); w.writeframes(y.astype(np.int16).tobytes())
    out = os.path.join(OUT, sp['id'] + '.m4a')
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', fixed, '-c:a', 'aac', '-b:a', '40k', '-movflags', '+faststart', out], check=True)
    return dict(id=sp['id'], title=sp['title'], bpm=sp['bpm'], bars=s.bars, seconds=round(L / 44100, 3), bytes=os.path.getsize(out))

if __name__ == '__main__':
    meta = [render(sp) for sp in SONGS]
    json.dump(meta, open(os.path.join(OUT, 'songs.json'), 'w'), ensure_ascii=False, indent=1)
    for m in meta: print(m)
    print('gesamt KB', sum(m['bytes'] for m in meta) // 1024)
