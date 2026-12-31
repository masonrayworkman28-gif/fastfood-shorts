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

def cast_for(s):
    """Voice, speed and accent for a skit line (renderers/skit-cast.json); other formats keep the narrator."""
    if not isinstance(s, dict) or 'scene' not in s: return VOICE, SPEED, 'en-us'
    c = json.load(open(os.path.join(ROOT, 'renderers', 'skit-cast.json')))
    who = c.get(s['scene'], {}).get(s.get('who')) or c['narrator']
    v = s.get('voice', who['voice'])
    return v, s.get('speed', who['speed']), 'en-gb' if v[0] == 'b' else 'en-us'

def sfx(name, sr):
    """Tiny synthesised sounds for skits: ding, beep, thud."""
    t = np.arange(int(sr * 0.5)) / sr
    if name == 'ding': return (np.sin(2*np.pi*1760*t) + .5*np.sin(2*np.pi*3520*t)) * np.exp(-9*t) * .16
    if name == 'beep': return np.sin(2*np.pi*980*t) * (t < .11) * .14
    if name == 'thud': return np.sin(2*np.pi*(110*t - 60*t*t)) * np.exp(-14*t) * .5
    return np.zeros(1)

def main(src, out):
    os.makedirs(os.path.dirname(out) or '.', exist_ok=True)
    k = Kokoro(os.path.join(MODELS, 'kokoro.onnx'), os.path.join(MODELS, 'voices.bin'))
    sl, texts = slides_of(json.load(open(src)))
    durs, clips, sr = [], [], 24000
    for s, t in zip(sl, texts):
        v, sp, lang = cast_for(s)
        a, sr = k.create(spoken(s.get('say', t) if isinstance(s, dict) else t), voice=v, speed=sp, lang=lang)
        nz = np.where(np.abs(a) > 0.01)[0]
        if len(nz): a = a[max(0, nz[0] - 300):nz[-1] + 600]
        skit = isinstance(s, dict) and 'scene' in s
        if skit: a = a / max(1e-6, np.abs(a).max()) * .85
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
    track = track / max(1e-6, np.abs(track).max()) * 0.89
    sf.write(out + '.wav', track, sr); json.dump(durs, open(out + '-durs.json', 'w'))
    print(f'{src}: {len(durs)} slides, {sum(durs):.1f}s')

if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2])
