"""Bullet impacts, breaking glass and near misses: python3 impacts.py
Layers the CC0 recordings already in Canopy/Source/assets (steps, maps) with
generated parts. All glass is generated (sums of short ringing modes), because
the project has no glass recording. Writes impacts.ogg and impacts.json."""
import json, os, subprocess
import numpy as np

SR = 44100
A = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../../Canopy/Source/assets')
dice = np.random.default_rng(2290)


def load(name):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', os.path.join(A, name + '.ogg'), '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).astype(float), json.load(open(os.path.join(A, name + '.json')))


BANKS = {k: load(k) for k in ('steps', 'maps')}


def take(bank, name, i, rate=1.0, length=None):
    x, index = BANKS[bank]
    cuts = index[name]
    at, n = cuts[i % len(cuts)]
    s = x[int(at * SR):int((at + n) * SR)]
    s = np.interp(np.arange(0, len(s) - 1, rate), np.arange(len(s)), s)
    # Start on the hit itself.
    e = np.abs(s)
    s = s[max(0, int(np.argmax(e > .3 * e.max())) - 60):]
    if length:
        s = s[:int(length * SR)] * fade(min(len(s), int(length * SR)))
    return s / (np.abs(s).max() + 1e-9)


def fade(n, p=1.5):
    return np.linspace(1, 0, n) ** p


def band(x, lo, hi):
    f = np.fft.rfft(x)
    w = np.fft.rfftfreq(len(x), 1 / SR)
    return np.fft.irfft(f / (1 + (lo / np.maximum(w, 1)) ** 4) / (1 + (w / hi) ** 4), len(x))


def noise(sec, decay, lo, hi):
    n = int(sec * SR)
    x = band(dice.standard_normal(n), lo, hi) * np.exp(-np.arange(n) / SR / decay)
    return x / (np.abs(x).max() + 1e-9)


def ping(f, decay, sec=None):
    n = int((sec or decay * 6) * SR)
    t = np.arange(n) / SR
    return np.sin(2 * np.pi * f * t + dice.uniform(0, 6)) * np.exp(-t / decay) * np.minimum(1, t / .0003)


def put(out, x, at, g):
    i = int(at * SR)
    n = min(len(x), len(out) - i)
    if n > 0:
        out[i:i + n] += g * x[:n]


def modes(f0, ratios, decay):
    out = np.zeros(int(decay * 6 * SR))
    for k, r in enumerate(ratios):
        put(out, ping(f0 * r, decay / (1 + .5 * k)), 0, 1 / (1 + .6 * k))
    return out / np.abs(out).max()


PLATE = (1, 1.59, 2.14, 2.65, 3.5)


def shard(lo=2300, hi=8200):
    return modes(np.exp(dice.uniform(np.log(lo), np.log(hi))), PLATE[:3], dice.uniform(.012, .06))


def tinkle(out, n, start, spread, g, lo=2300):
    for _ in range(n):
        at = start + dice.exponential(spread)
        k = g * dice.uniform(.15, 1) ** 1.6
        s = shard(lo)
        put(out, s, at, k)
        # A piece bounces two or three times, each sooner and softer.
        gap = dice.uniform(.05, .11)
        for _ in range(dice.integers(0, 3)):
            at += gap
            gap *= .6
            k *= .5
            put(out, s, at, k)


def crackle(out, n, start, spread, g, lo=900, hi=5200):
    for _ in range(n):
        put(out, noise(.03, dice.uniform(.001, .006), lo, hi), start + dice.exponential(spread), g * dice.uniform(.2, 1))


def new(sec):
    return np.zeros(int(sec * SR))


def click(lo=1500, hi=14000):
    return noise(.03, .0022, lo, hi)


def hit_stone(i):
    o = new(.6)
    put(o, click(), 0, .9)
    put(o, noise(.2, .022, 500, 6000), .001, .8)
    put(o, take('steps', 'stone', i, 1.35, .2), 0, .6)
    put(o, take('steps', 'gravelRun', i, 1.5), .05, .42)
    put(o, take('steps', 'gravel', i + 2, 1.7, .3), .14, .2)
    return o


def hit_metal(i):
    o = new(.8)
    put(o, click(2000), 0, .8)
    put(o, take('maps', 'clank', i * 2, 1.7 + .12 * i, .55), 0, .7)
    put(o, take('steps', 'metal', i, 1.8, .2), 0, .5)
    put(o, modes(dice.uniform(1300, 2300), (1, 1.47, 2.09, 2.56, 3.39), .085), 0, .4)
    return o


def hit_wood(i):
    o = new(.5)
    put(o, noise(.05, .004, 700, 7000), 0, .8)
    put(o, take('steps', 'wood', i * 2, 1.25), 0, .9)
    put(o, ping(dice.uniform(210, 330), .03), 0, .5)
    crackle(o, 14, .01, .05, .5)
    return o


def hit_plaster(i):
    o = new(.6)
    put(o, noise(.12, .02, 160, 2400), 0, 1)
    put(o, ping(dice.uniform(130, 180), .03), 0, .5)
    put(o, take('steps', 'dirtRun', i, 1.2), .004, .6)
    put(o, take('steps', 'gravelRun', i + 1, 1.8), .08, .3)
    return o


def hit_tile(i):
    o = new(.6)
    put(o, click(2500), 0, 1)
    put(o, take('steps', 'tile', i, 1.7, .15), 0, .6)
    put(o, modes(dice.uniform(2100, 3000), PLATE, .022), 0, .55)
    tinkle(o, 6, .04, .1, .22, 3000)
    put(o, take('steps', 'gravelRun', i, 1.9), .06, .22)
    return o


def hit_dirt(i):
    o = new(.45)
    put(o, noise(.2, .03, 90, 1500), 0, 1)
    put(o, take('steps', 'dirt', i, 1.1, .3), 0, .7)
    return o


def hit_glass(i):
    o = new(.5)
    put(o, click(3000), 0, 1)
    put(o, modes(dice.uniform(2500, 3800), PLATE, .03), 0, .6)
    crackle(o, 9, .004, .02, .5, 4000, 14000)
    tinkle(o, 5, .06, .11, .2, 3500)
    return o


def glass_break(i):
    o = new(1.7)
    put(o, noise(.3, .035, 1400, 13000), 0, 1)
    put(o, modes(dice.uniform(900, 1400), PLATE, .05), 0, .5)
    tinkle(o, 60, 0, .07, .5, 1700)
    tinkle(o, 34, .28, .24, .34)
    return o


def glass_fall(i):
    o = new(1.1)
    tinkle(o, 24, 0, .17, .6)
    return o


def glass_step(i):
    o = new(.4)
    crackle(o, 34, 0, .05, .6, 3200, 13000)
    tinkle(o, 9, 0, .06, .35, 3600)
    put(o, take('steps', 'gravel', i, 1.45, .22), 0, .45)
    return o


def wood_break(i):
    o = new(1.1)
    put(o, noise(.1, .012, 400, 6500), 0, 1)
    for k in range(5):
        put(o, take('steps', 'wood', i * 3 + k, .8 + .14 * k), [0, .03, .19, .34, .52][k] + dice.uniform(0, .04), [1, .7, .5, .4, .28][k])
    put(o, take('maps', 'creak', i, 2.3, .4), .02, .35)
    crackle(o, 46, 0, .11, .7)
    return o


def plaster_break(i):
    o = new(1.1)
    put(o, noise(.25, .045, 110, 1900), 0, 1)
    for k in range(4):
        put(o, take('steps', 'gravelRun', i + k, 1 + .15 * k), .05 + .14 * k + dice.uniform(0, .04), .6 - .11 * k)
    put(o, take('steps', 'dirt', i, .8), .01, .7)
    return o


def crack(i):
    # The shock front of a round going past faster than sound.
    o = new(.3)
    w = int(SR * dice.uniform(.00028, .00042))
    o[8:8 + w] += np.linspace(1, -1, w)
    o = band(o, 900, 16000)
    o /= np.abs(o).max()
    put(o, noise(.25, .018, 1200, 9000), .0006, .34)
    put(o, noise(.25, .06, 500, 3000), .004, .1)
    return o


def whiz(i):
    n = int(.32 * SR)
    t = np.arange(n) / SR
    x = np.zeros(n)
    src = dice.standard_normal(n)
    y1 = y2 = 0.0
    f0 = dice.uniform(3000, 3900)
    f1 = dice.uniform(900, 1300)
    fr = f1 + (f0 - f1) / (1 + np.exp((t - .11) * 46))
    for k in range(n):
        w = 2 * np.pi * fr[k] / SR
        r = .985
        y = src[k] + 2 * r * np.cos(w) * y1 - r * r * y2
        y2, y1 = y1, y
        x[k] = y
    return x * np.exp(-((t - .11) / .062) ** 2)


def ricochet(i):
    n = int(.6 * SR)
    t = np.arange(n) / SR
    f = dice.uniform(1000, 1500) * (1 + 1.4 * np.exp(-t * 5))
    ph = 2 * np.pi * np.cumsum(f * (1 + .012 * np.sin(2 * np.pi * dice.uniform(34, 52) * t))) / SR
    x = (np.sin(ph) + .35 * np.sin(2.01 * ph)) * np.exp(-t * 6.5) * np.minimum(1, t / .012)
    o = new(.6)
    put(o, x, .006, .5)
    put(o, noise(.5, .1, 1800, 7000), 0, .25)
    put(o, click(2500), 0, .6)
    return o


JOBS = dict(hitStone=(hit_stone, 6), hitMetal=(hit_metal, 6), hitWood=(hit_wood, 6), hitPlaster=(hit_plaster, 5), hitTile=(hit_tile, 4),
            hitDirt=(hit_dirt, 5), hitGlass=(hit_glass, 4), glassBreak=(glass_break, 4), glassFall=(glass_fall, 4), glassStep=(glass_step, 6),
            woodBreak=(wood_break, 4), plasterBreak=(plaster_break, 4), crack=(crack, 5), whiz=(whiz, 5), ricochet=(ricochet, 5))

out, index, at = [], {}, 0.0
for name, (make, n) in JOBS.items():
    index[name] = []
    for i in range(n):
        x = make(i)
        tail = int(.03 * SR)
        x[-tail:] *= fade(tail)
        x = .8 * np.tanh(1.3 * x / np.abs(x).max()) / np.tanh(1.3)
        out += [x, np.zeros(int(.06 * SR))]
        index[name].append([round(at, 4), round(len(x) / SR, 4)])
        at += len(x) / SR + .06 - (.06 * SR - int(.06 * SR)) / SR
y = np.concatenate(out).astype(np.float32)
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-c:a', 'libopus', '-b:a', '80k', '-ac', '1', os.path.join(A, 'impacts.ogg')], input=y.tobytes(), check=True)
json.dump(index, open(os.path.join(A, 'impacts.json'), 'w'), separators=(',', ':'))
print('%.1f s, %d sounds' % (len(y) / SR, sum(map(len, index.values()))))
