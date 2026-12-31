"""Make the voiceover for one part and the per-slide durations the renderers use.

Usage: python3 tts/voice.py parts/ptNN.json build/ptNN/voice
Writes <out>.wav and <out>-durs.json. Each slide lasts as long as its spoken line (plus padding).
"""
import json, os, re, sys
import numpy as np, soundfile as sf
from kokoro_onnx import Kokoro

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MODELS = os.environ.get('MODELS', os.path.join(ROOT, 'models'))
VOICE, LEAD, MIN, FPS = 'am_michael', 0.15, 1.7, 30
SPEED = float(os.environ.get('SPEED', '1.1')); TAIL = float(os.environ.get('TAIL', '0.45'))
# How some on-screen text should be read aloud.
SAY = {'xX_ShadowSlayer_Xx': 'Shadow Slayer', 'drive-thru': 'drive through',
       '$100 bill': 'hundred dollar bill', '$5 order': 'five dollar order'}

def slides_of(raw):
    sl = raw['slides'] if isinstance(raw, dict) else raw
    return sl, [s[0] if isinstance(s, list) else s['t'] for s in sl]

def spoken(t):
    t = t.replace('<br>', ' ').replace('*', '')
    t = re.sub(r"[^\w\s\.\,\?\!'’“”\"…:;\-–/&%$]", '', t)
    t = t.replace('…', '...').replace('“', '"').replace('”', '"').replace('’', "'")
    t = re.sub(r'\s+', ' ', t).strip()
    for a, b in SAY.items(): t = t.replace(a, b)
    return t

# Acting by mood for skit lines: pitch (1 = normal), bend (pitch rise or fall towards the end of the line),
# pace, drive (shouting). A slide can override any of them: "pitch", "bend", "pace", "drive".
MOODS = {'shock': (1.13, .16, 1.04, 2.6), 'angry': (1.06, .10, 1.06, 2.2), 'happy': (1.09, .08, 1.05, 1.2),
         'sad': (1.03, -.16, .90, 1.0), 'flat': (.94, -.07, 1.0, 1.0), 'smug': (.96, -.08, .92, 1.0)}

def cast_for(s):
    """Voice, speed, accent and base pitch for a skit line; other formats keep the plain narrator."""
    if not isinstance(s, dict) or 'scene' not in s: return VOICE, SPEED, 'en-us', 1
    c = json.load(open(os.path.join(ROOT, 'renderers', 'skit-cast.json')))
    who = c.get(s.get('cast', s['scene']), {}).get(s.get('who')) or c['narrator']
    v = s.get('voice', who['voice'])
    return v, s.get('speed', who['speed']), 'en-gb' if v[0] == 'b' else 'en-us', who.get('pitch', 1)

def perform(k, text, s, v, sp, lang, base):
    """Say a skit line with its mood: change the pitch over the line, keep its length, add shout."""
    p, bend, pace, drive = MOODS.get(s.get('mood'), (1.05, .06, 1.0, 1.2))
    p, bend = s.get('pitch', p) * base, s.get('bend', bend)
    pace, drive = s.get('pace', pace), s.get('drive', drive)
    a, sr = k.create(text, voice=v, speed=float(np.clip(sp * pace / p, .5, 2)), lang=lang)
    nz = np.where(np.abs(a) > .01)[0]
    if len(nz): a = a[max(0, nz[0] - 300):nz[-1] + 600]
    # read the clip at a changing rate: faster = higher
    x = np.linspace(-1, 1, len(a)); rate = p * (1 + bend * np.clip(x, -.6, 1))
    pos = [0.0]; i = 0.0; grid = np.arange(len(a))
    while i < len(a) - 1:
        n = 240; r = rate[int(i)]; pos.extend((i + r * np.arange(1, n + 1)).tolist()); i += r * n
    pos = np.array(pos); a = np.interp(pos[pos < len(a) - 1], grid, a)
    a = a / max(1e-6, np.abs(a).max())
    if drive > 1: a = np.tanh(a * drive) / np.tanh(drive)
    return a.astype(np.float32), sr

def sfx(name, sr):
    """Small synthesised sounds. All made here, nothing sampled."""
    T = lambda d: np.arange(int(sr * d)) / sr
    rng = np.random.default_rng(7); t = T(.5)
    if name == 'ding': return (np.sin(2*np.pi*1760*t) + .5*np.sin(2*np.pi*3520*t)) * np.exp(-9*t) * .16
    if name == 'beep': return np.sin(2*np.pi*980*t) * (t < .11) * .14
    if name == 'thud': return np.sin(2*np.pi*(110*t - 60*t*t)) * np.exp(-14*t) * .5
    if name == 'boing': return np.sin(2*np.pi*(260*t + 9*np.sin(2*np.pi*11*t)*np.exp(-3*t))) * np.exp(-6*t) * .3
    if name == 'pop': t = T(.12); return np.sin(2*np.pi*(400*t + 3500*t*t)) * np.exp(-30*t) * .4
    if name == 'scratch':
        t = T(.38); f = 500 + 1500*np.abs(np.sin(2*np.pi*4.5*t)); n = np.interp(np.cumsum(f)/sr*9, np.arange(9000), rng.uniform(-1, 1, 9000))
        return n * np.sin(np.pi*np.clip(t/.38, 0, 1)) * .32
    if name == 'crash':
        t = T(.9); g = sum(np.sin(2*np.pi*f*t + f) for f in (2130, 2870, 3610, 4790, 5930)) / 5
        return (g*np.exp(-7*t) + rng.normal(0, .5, len(t))*np.exp(-16*t)) * .4
    if name == 'sting':   # dun dun DUNNN
        t = T(1.3); o = np.zeros(len(t))
        for st, f, d in ((0, 147, .16), (.2, 147, .16), (.4, 104, .9)):
            m = (t >= st) & (t < st + d); u = t[m] - st
            o[m] = sum(np.sin(2*np.pi*f*h*u)/h for h in (1, 2, 3, 4, 5)) * np.minimum(1, u*80) * np.exp(-2.2*u)
        return o * .26
    if name == 'crickets':
        t = T(1.5); return np.sin(2*np.pi*4300*t) * (np.sin(2*np.pi*32*t) > 0) * ((t % .5) < .24) * .09
    if name == 'tada':
        t = T(.9); o = np.zeros(len(t))
        for st, d in ((0, .12), (.15, .75)):
            m = (t >= st) & (t < st + d); u = t[m] - st
            o[m] = sum(np.sin(2*np.pi*f*h*u)/h for f in (523, 659, 784) for h in (1, 2, 3)) * np.minimum(1, u*90) * np.exp(-3*u)
        return o * .1
    return np.zeros(1)

def pluck(f, d, sr, kind):
    t = np.arange(int(d * sr)) / sr
    if kind == 'bass': return (np.sin(2*np.pi*f*t) + .4*np.sin(4*np.pi*f*t)) * np.exp(-7*t)
    if kind == 'hat': return np.random.default_rng(3).normal(0, 1, len(t)) * np.exp(-90*t) * .25
    return (np.sin(2*np.pi*f*t) + .35*np.sin(6*np.pi*f*t)) * np.exp(-9*t) * .7

def music(scene, n, sr):
    """An original little loop for each set: bouncy (fast), waltz (fine), swing (casual)."""
    hz = lambda m: 440 * 2 ** ((m - 69) / 12)
    bpm, beats, ch = {'fast': (150, 4, [(48, 64, 67), (45, 60, 64), (41, 60, 65), (43, 62, 67)]),
                      'fine': (150, 3, [(48, 64, 67), (43, 62, 65), (45, 60, 64), (43, 59, 65)]),
                      'casual': (124, 4, [(43, 59, 65), (48, 58, 64), (43, 59, 65), (50, 60, 66)])}.get(scene, (150, 4, [(48, 64, 67), (43, 62, 65)]))
    q = 60 / bpm; o = np.zeros(n + sr); b = 0
    while b * q * sr < n:
        c = ch[(b // beats) % len(ch)]; k = b % beats; at = lambda x: int((b + x) * q * sr)
        def add(x, w):
            i = at(x); w = w[:max(0, len(o) - i)]; o[i:i + len(w)] += w
        if k == 0 or (beats == 4 and k == 2): add(0, pluck(hz(c[0] - (0 if k == 0 else 5)), .35, sr, 'bass'))
        else: add(0, pluck(hz(c[1]), .2, sr, 'p')); add(0, pluck(hz(c[2]), .2, sr, 'p'))
        if scene == 'fast': add(.5, pluck(hz(c[1 + b % 2] + 12), .15, sr, 'p') * .5); add(.5, pluck(0, .08, sr, 'hat'))
        if scene == 'casual': add(.66, pluck(0, .08, sr, 'hat'))
        b += 1
    return o[:n] * .085

def main(src, out):
    os.makedirs(os.path.dirname(out) or '.', exist_ok=True)
    k = Kokoro(os.path.join(MODELS, 'kokoro.onnx'), os.path.join(MODELS, 'voices.bin'))
    sl, texts = slides_of(json.load(open(src)))
    durs, clips, sr = [], [], 24000
    for s, t in zip(sl, texts):
        v, sp, lang, base = cast_for(s); skit = isinstance(s, dict) and 'scene' in s
        if skit: a, sr = perform(k, spoken(s.get('say', t)), s, v, sp, lang, base)
        else: a, sr = k.create(spoken(t), voice=v, speed=sp, lang=lang)
        nz = np.where(np.abs(a) > 0.01)[0]
        if len(nz): a = a[max(0, nz[0] - 300):nz[-1] + 600]
        if skit: a = a * s.get('gain', .8)
        d = max(len(a) / sr + LEAD + s.get('tail', .22), 1.0) if skit else max(len(a) / sr + LEAD + TAIL, MIN)
        if isinstance(s, dict) and s.get('ready'): d = max(d, 1.8)
        durs.append(round(d * FPS) / FPS); clips.append(a)
    track = np.zeros(int((sum(durs) + 0.5) * sr), dtype=np.float32); t0 = 0
    for d, a in zip(durs, clips):
        i = int((t0 + LEAD) * sr); track[i:i + len(a)] += a; t0 += d
    # loudness per frame, so skit characters can move their mouths in time
    n = sr // FPS; env = [float(np.sqrt(np.mean(track[i:i+n]**2))) for i in range(0, len(track) - n, n)]
    json.dump([round(e, 3) for e in env], open(out + '-env.json', 'w')); t0 = 0
    for s, d in zip(sl, durs):
        if isinstance(s, dict) and s.get('sfx'):
            f = sfx(s['sfx'], sr); i = int(t0 * sr); track[i:i + len(f)] += f[:len(track) - i]
        t0 += d
    # music under skits: restarts with each set; "hush": true leaves a silent beat for the joke
    if any(isinstance(s, dict) and 'scene' in s for s in sl):
        t0 = 0; prev = None; st = 0
        for s, d in zip(sl, durs):
            if s['scene'] != prev: st, prev = t0, s['scene']
            if not s.get('hush'):
                i, o, n = int(t0 * sr), int((t0 - st) * sr), int(d * sr); m = music(prev, o + n, sr)[o:o + n]
                f = min(600, n // 2); m[:f] *= np.linspace(0, 1, f); m[-f:] *= np.linspace(1, 0, f)
                track[i:i + n] += m[:len(track) - i]
            t0 += d
    track = track / max(1e-6, np.abs(track).max()) * 0.89
    sf.write(out + '.wav', track, sr); json.dump(durs, open(out + '-durs.json', 'w'))
    print(f'{src}: {len(durs)} slides, {sum(durs):.1f}s')

if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2])
