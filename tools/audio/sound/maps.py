"""The Meridian's and Drydock's own sound: python3 maps.py <folder of recordings>
Four 32 s beds (two places on each map) and maps.ogg, the single sounds MapSound
places round them. Everything starts from a recording. Sources are in SOURCES.md."""
import sys, os
from concurrent.futures import ThreadPoolExecutor
from dsp import *

RAW = sys.argv[1]
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../../Canopy/Source/assets')
LOOP = 32 * SR
dice = np.random.default_rng(1226)


def rec(code, clean=0.0, low=40):
    path = next(os.path.join(RAW, f) for f in sorted(os.listdir(RAW)) if f.startswith(code))
    x = band(load(path), low)
    return denoise(x, hiss_profile(x, .08), clean, .12) if clean else x


def round_and_round(x, start, n=LOOP, join=1.5):
    """n samples from anywhere in x, joined end to end without a seam."""
    j = int(join * SR)
    piece = len(x) - j
    out = np.zeros(n + j)
    at, src = 0, int(start * SR) % max(1, piece)
    t = np.linspace(0, np.pi / 2, j)
    while at < n + j:
        take = np.resize(x, len(x))[src:]
        if len(take) < 3 * j:
            src = 0
            continue
        take = take.copy()
        if at:
            take[:j] *= np.sin(t)
        take[-j:] *= np.cos(t)
        m = min(len(take), n + j - at)
        out[at:at + m] += take[:m]
        at += len(take) - j
        src = 0
    head = out[:j] * np.sin(t) + out[n:n + j] * np.cos(t)
    out = out[:n]
    out[:j] = head
    return out


def layer(x, gain, wide=.6, points=(), rate=1.0):
    """A recording as a stereo bed: each ear hears a different stretch of it."""
    x = speed(x, rate) if rate != 1 else x
    x = eq(x, *points) if points else x
    # A bump in a long recording would come round every 32 s: hold it down.
    e = envelope(x, 180)
    x = x * np.minimum(1, 1.5 * np.median(e) / np.maximum(e, 1e-9))
    x = x / (np.sqrt(np.mean(x * x)) + 1e-9)
    a, b = round_and_round(x, 0), round_and_round(x, len(x) / SR * .47)
    return amp(gain) * np.stack([a + (1 - wide) * b, b + (1 - wide) * a], 1) / np.sqrt(1 + (1 - wide) ** 2)


def hall(x, seconds, dark, wet):
    """A big room round a stereo bed, wrapped so the loop still joins."""
    n = int(seconds * 1.6 * SR)
    t = np.arange(n) / SR
    out = x.copy()
    for c in (0, 1):
        ir = band(dice.standard_normal(n) * np.exp(-6.9 * t / seconds), 120, dark)
        ir /= np.sqrt((ir ** 2).sum())
        out[:, c] += wet * np.fft.irfft(np.fft.rfft(x[:, c]) * np.fft.rfft(ir, len(x)), len(x))
    return out


def bed(name, layers, room=None, target=-21):
    x = sum(layers)
    if room:
        x = hall(x, *room)
    x = np.stack([np.tanh(1.2 * c) / 1.2 for c in (x * amp(target) / np.sqrt(np.mean(x * x))).T], 1)
    seam = np.abs(x[0] - x[-1]).max() / np.abs(np.diff(x[:, 0])).max()
    path = f'{OUT}/amb_{name}.ogg'
    encode(x, path, 72)
    print(name, 'rms %.1f' % db(np.sqrt(np.mean(x * x))), 'peak %.2f' % np.abs(x).max(), 'seam %.2f' % seam, os.path.getsize(path) // 1000, 'KB')


def events(code, keep, shortest, longest, clean=.9, split=.25, points=(), rate=1.0, target=-16, low=60):
    """The separate sounds in a recording, loudest and cleanest first."""
    x = rec(code, clean, low)
    e = db(envelope(x, 25)[::480])
    gate = max(np.percentile(e, 20) + 9, np.percentile(e, 98) - 30)
    on = np.nonzero(e > gate)[0]
    if not len(on):
        return []
    runs = np.split(on, np.nonzero(np.diff(on) > split * 100)[0] + 1)
    found = []
    for r in runs:
        a, n = max(0, r[0] - 3) * 480, (r[-1] - r[0] + 12) * 480
        if n >= shortest * SR:
            y = x[a:a + min(n, int(longest * SR))]
            found.append((e[r].max() - gate, a, y))
    found.sort(key=lambda f: -f[0])
    out = []
    for _, a, y in sorted(found[:keep], key=lambda f: f[1]):
        y = eq(y, *points) if points else y
        y = speed(y, rate) if rate != 1 else y
        out.append(level(fade(y, .008, min(.5, len(y) / SR * .3)), target, 80))
    print(code, len(runs), 'found', len(out), 'kept', [round(len(y) / SR, 1) for y in out])
    return out


def steady(code, start, seconds, points=(), clean=.5, target=-20):
    x = rec(code, clean)
    x = eq(x, *points) if points else x
    return [level(round_and_round(x[int(start * SR):], 0, int(seconds * SR), .5), target, 400)]


if __name__ == '__main__':
    far = [(100, 0), (600, 0), (1800, -9), (5000, -26)]
    jobs = {
     # The Meridian: wind through a broken glass roof, a stone hall under it, the
     # jungle outside; the terrace is out in that jungle.
     'meridian': lambda: bed('meridian', [layer(rec('R22-15'), -3, .8, [(60, -6), (200, 0), (1200, 3), (5000, 9)]), layer(rec('R22-12'), -11, .7, rate=.84),
        layer(rec('R25-01', .5), -9, .9, far)], (2.6, 3200, .55), -23),
     'meridian2': lambda: bed('meridian2', [layer(rec('R25-01', .5), 0, .9, [(100, -8), (400, 0), (6000, 4)]), layer(rec('R01-61', .5), -11, 1, [(300, 0), (2000, 0), (6000, -6)]),
        layer(rec('R22-15'), -9, .9, [(60, -8), (300, 0)])], None, -23),
     # Drydock: a cold wind over the deck and slow water past the gate; below, the
     # hull working, a mains hum and the water that never quite drains.
     'drydock': lambda: bed('drydock', [layer(rec('R03-03'), 0, .9, [(60, -6), (200, 0), (1500, 3), (5000, 9)]), layer(rec('R27-27'), -7, .9, rate=.9),
        layer(rec('R23-40'), -9, .9, [(200, 0), (900, -3), (3000, -14)])], None, -23),
     'drydock2': lambda: bed('drydock2', [layer(rec('R28-03'), 0, .7, [(60, 2), (300, 0), (1500, -4), (5000, -18)], .7), layer(rec('R21-41'), -13, .3, [(60, 4), (400, 0), (1500, -14)]),
        layer(rec('R23-36'), -10, .9, [(100, -4), (500, 0), (3000, -6)])], (2.2, 2400, .8), -23)}
    single = {
     'drip': lambda: events('R01-18', 9, .03, .3, .9, .06, [(200, -12), (600, 0)], 1, -18, 200),
     'creak': lambda: events('R04-51', 4, .25, 2.2) + events('R23-02', 3, .25, 2.2) + events('R29-31', 4, .3, 2.2),
     'door': lambda: events('R09-15', 4, .4, 3.2) + events('R26-05', 3, .6, 3.6),
     'groan': lambda: events('R29-47', 4, .8, 4.5, .8, .35, [(60, 3), (400, 0), (2000, -6)], .55) + events('R16-30', 2, .5, 4, .8, .35, [(60, 3), (500, 0), (3000, -8)], .5) + events('R16-42', 4, .8, 4.5, .8, .3, [(100, 0), (800, 0), (3000, -10)], .5),
     'chain': lambda: events('R16-33', 6, .3, 1.8),
     'clank': lambda: events('R27-37', 5, .1, 1.6) + events('R15-07', 4, .1, 1.6) + events('R16-34', 3, .1, 1.6),
     'horn': lambda: events('R24-21', 5, 1.5, 6.5, .7, .5, [(80, 2), (400, 0), (1500, -8), (4000, -22)], .8, -16),
     'bird': lambda: events('R01-61', 7, .2, 2.4, .8, .2, [(300, -14), (900, 0)], 1, -18, 300),
     'wind': lambda: [level(fade(rec('R22-14')[int(a * SR):int((a + 6) * SR)], 1.6, 2.4), -18, 300) for a in (3, 12, 22)],
     'hum': lambda: steady('R21-41', 5, 6, [(60, 3), (300, 0), (1500, 0)]),
     'trickle': lambda: steady('R23-37', 10.8, 4.4, [(200, -12), (700, 0)]),
     'lap': lambda: steady('R23-11', 1, 12, [(80, -4), (300, 0)])}
    with ThreadPoolExecutor(6) as pool:
        beds = [pool.submit(j) for j in jobs.values()]
        got = {k: pool.submit(j) for k, j in single.items()}
        [b.result() for b in beds]
        sprite({k: v.result() for k, v in got.items()}, f'{OUT}/maps.ogg', 72)
